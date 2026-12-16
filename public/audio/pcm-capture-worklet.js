class SergeantPcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.noiseFloor = 0.008;
    this.gain = 1;
    this.hangoverFrames = 0;
    this.attackFrames = 0;
    this.speaking = false;
    this.previousInput = 0;
    this.previousOutput = 0;
    this.muted = false;
    const cutoffHz = 80;
    const timeConstant = 1 / (2 * Math.PI * cutoffHz);
    this.highPassAlpha = timeConstant / (timeConstant + (1 / sampleRate));
    // Deepgram works well with 20 ms streaming frames. AudioWorklet renders
    // much smaller 128-sample blocks, so batch them to avoid hundreds of tiny
    // WebSocket messages per second.
    this.networkFrame = new Int16Array(Math.round(sampleRate * 0.02));
    this.networkFrameLength = 0;
    this.port.onmessage = (event) => {
      if (event.data?.type !== 'mute') return;
      this.muted = event.data.muted === true;
      this.speaking = false;
      this.attackFrames = 0;
      this.hangoverFrames = 0;
      this.networkFrame = new Int16Array(Math.round(sampleRate * 0.02));
      this.networkFrameLength = 0;
      if (!this.muted) this.noiseFloor = 0.008;
    };
  }

  process(inputs) {
    const channel = inputs[0]?.[0];
    if (!channel?.length) return true;
    if (this.muted) return true;
    const filtered = new Float32Array(channel.length);
    let energy = 0;
    for (let index = 0; index < channel.length; index += 1) {
      const input = channel[index];
      const output = this.highPassAlpha * (this.previousOutput + input - this.previousInput);
      this.previousInput = input;
      this.previousOutput = output;
      filtered[index] = output;
      energy += output * output;
    }

    const rms = Math.sqrt(energy / channel.length);
    const threshold = Math.max(0.006, Math.min(0.035, this.noiseFloor * 2.4));
    const speechDetected = rms > threshold;
    if (speechDetected) {
      this.attackFrames += 1;
      if (this.speaking || this.attackFrames >= Math.ceil((sampleRate * 0.08) / channel.length)) {
        this.hangoverFrames = Math.ceil((sampleRate * 0.42) / channel.length);
      }
    } else if (this.hangoverFrames > 0) {
      this.attackFrames = 0;
      this.hangoverFrames -= 1;
    } else {
      this.attackFrames = 0;
      this.noiseFloor = (this.noiseFloor * 0.985) + (Math.min(rms, 0.04) * 0.015);
    }

    // Keep a little room tone instead of hard-zeroing frames. This preserves
    // natural word endings while substantially reducing fans and keyboard hum.
    const targetGain = speechDetected || this.hangoverFrames > 0 ? 1 : 0.12;
    const speaking = this.speaking
      ? speechDetected || this.hangoverFrames > 0
      : this.attackFrames >= Math.ceil((sampleRate * 0.08) / channel.length);
    if (speaking !== this.speaking) {
      this.speaking = speaking;
      this.port.postMessage({ type: speaking ? 'speech_start' : 'speech_end' });
    }
    const smoothing = targetGain > this.gain ? 0.38 : 0.08;
    const pcm = new Int16Array(channel.length);
    for (let index = 0; index < filtered.length; index += 1) {
      this.gain += (targetGain - this.gain) * smoothing;
      const sample = Math.max(-1, Math.min(1, filtered[index] * this.gain));
      pcm[index] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
    }
    for (let index = 0; index < pcm.length; index += 1) {
      this.networkFrame[this.networkFrameLength] = pcm[index];
      this.networkFrameLength += 1;
      if (this.networkFrameLength === this.networkFrame.length) {
        const frame = this.networkFrame;
        this.networkFrame = new Int16Array(frame.length);
        this.networkFrameLength = 0;
        this.port.postMessage(frame.buffer, [frame.buffer]);
      }
    }
    return true;
  }
}

registerProcessor('sergeant-pcm-capture', SergeantPcmCaptureProcessor);
