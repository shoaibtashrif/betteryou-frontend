// Zero-allocation Float32Array ring buffer playback worklet (no GC stalls in process())
class SergeantPcmPlaybackProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.capacity = 24000 * 60; // 60s @ 24kHz ring buffer
    this.ring = new Float32Array(this.capacity);
    this.writePos = 0;
    this.readPos = 0;
    this.count = 0;
    this.phase = 0;
    this.sourceRate = 24000;
    this.running = false;
    this.paused = false;
    this.ended = false;
    this.drainedSent = false;
    this.startedOnce = false;
    this.underruns = 0;
    this.bufferTargetMs = 180;
    this.maxBufferedSamples = 0;
    this.fadeInSamplesRemaining = 0;
    this.lastOutputSample = 0;
    this.port.onmessage = (event) => this.handleMessage(event.data);
  }

  resetState() {
    this.writePos = 0;
    this.readPos = 0;
    this.count = 0;
    this.phase = 0;
    this.running = false;
    this.paused = false;
    this.ended = false;
    this.drainedSent = false;
    this.startedOnce = false;
    this.underruns = 0;
    this.bufferTargetMs = 180;
    this.maxBufferedSamples = 0;
    this.fadeInSamplesRemaining = 0;
    this.lastOutputSample = 0;
  }

  handleMessage(message) {
    if (message?.type === 'pause') {
      this.paused = true;
      return;
    }
    if (message?.type === 'resume') {
      this.paused = false;
      return;
    }
    if (message?.type === 'reset') {
      this.resetState();
      return;
    }
    if (message?.type === 'start') {
      this.sourceRate = Number(message.sampleRate) || 24000;
      this.resetState();
      return;
    }
    if (message?.type === 'audio' && message.buffer instanceof ArrayBuffer) {
      const pcm = new Int16Array(message.buffer);
      // Providers can generate minutes of speech faster than real time.
      // Grow before writing rather than dropping the beginning of the reply.
      const required = this.count + pcm.length;
      if (required > this.capacity) {
        const maximum = this.sourceRate * 600;
        if (required > maximum) {
          this.resetState();
          this.port.postMessage({ type: 'overflow' });
          return;
        }
        const capacity = Math.min(maximum, Math.max(required, this.capacity * 2));
        const ring = new Float32Array(capacity);
        for (let i = 0; i < this.count; i += 1) {
          ring[i] = this.ring[(this.readPos + i) % this.capacity];
        }
        this.ring = ring;
        this.capacity = capacity;
        this.readPos = 0;
        this.writePos = this.count;
      }
      const cap = this.capacity;
      for (let i = 0; i < pcm.length; i += 1) {
        this.ring[this.writePos] = pcm[i] / 32768;
        this.writePos = (this.writePos + 1) % cap;
        this.count += 1;
      }
      if (this.count > this.maxBufferedSamples) {
        this.maxBufferedSamples = this.count;
      }
      return;
    }
    if (message?.type === 'end') this.ended = true;
  }

  process(_inputs, outputs) {
    const output = outputs[0]?.[0];
    if (!output) return true;
    output.fill(0);
    // Preserve the read cursor during barge-in confirmation. Never catch up
    // by accelerating buffered speech after an echo candidate is rejected.
    if (this.paused) return true;

    const targetSamples = Math.round(this.sourceRate * (this.bufferTargetMs / 1000));
    if (!this.running && (this.count >= targetSamples || (this.ended && this.count > 1))) {
      const rebuffered = this.startedOnce && !this.ended;
      this.running = true;
      this.startedOnce = true;
      this.fadeInSamplesRemaining = Math.round(sampleRate * 0.008);
      if (rebuffered) {
        this.port.postMessage({
          type: 'rebuffered',
          count: this.underruns,
          bufferedMs: Math.round((this.count / this.sourceRate) * 1000),
          targetMs: this.bufferTargetMs,
        });
      }
    }

    if (this.running) {
      const ratio = this.sourceRate / sampleRate;
      const cap = this.capacity;
      for (let outputIndex = 0; outputIndex < output.length; outputIndex += 1) {
        if (this.count <= 1) {
          this.running = false;
          if (!this.ended) {
            this.underruns += 1;
            this.bufferTargetMs = Math.min(360, 180 + (this.underruns * 40));
            this.port.postMessage({
              type: 'underrun',
              count: this.underruns,
              bufferedMs: 0,
              targetMs: this.bufferTargetMs,
            });
            const fadeLength = Math.min(48, output.length - outputIndex);
            for (let fadeIndex = 0; fadeIndex < fadeLength; fadeIndex += 1) {
              output[outputIndex + fadeIndex] = this.lastOutputSample * (1 - ((fadeIndex + 1) / fadeLength));
            }
          }
          break;
        }
        const first = this.ring[this.readPos];
        const second = this.ring[(this.readPos + 1) % cap];
        let sample = first + ((second - first) * this.phase);
        if (this.fadeInSamplesRemaining > 0) {
          const fadeLength = Math.max(1, Math.round(sampleRate * 0.008));
          sample *= 1 - (this.fadeInSamplesRemaining / fadeLength);
          this.fadeInSamplesRemaining -= 1;
        }
        output[outputIndex] = sample;
        this.lastOutputSample = sample;
        this.phase += ratio;
        while (this.phase >= 1) {
          this.phase -= 1;
          this.readPos = (this.readPos + 1) % cap;
          this.count -= 1;
        }
      }
    }

    if (this.ended && this.count <= 1 && !this.drainedSent) {
      this.drainedSent = true;
      this.port.postMessage({
        type: 'drained',
        underruns: this.underruns,
        maxBufferMs: Math.round((this.maxBufferedSamples / this.sourceRate) * 1000),
      });
    }
    return true;
  }
}

registerProcessor('sergeant-pcm-playback', SergeantPcmPlaybackProcessor);
