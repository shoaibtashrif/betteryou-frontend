class SergeantPcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.noiseFloor = 0.012;
    this.gain = 0;
    this.hangoverFrames = 0;
    this.attackFrames = 0;
    this.unmuteBlankFrames = 0;
    this.speaking = false;
    this.previousInput = 0;
    this.previousOutput = 0;
    this.muted = false;
    // 100 Hz high-pass removes AC/fan rumble, desk bumps, and mic handling thumps.
    const cutoffHz = 100;
    const timeConstant = 1 / (2 * Math.PI * cutoffHz);
    this.highPassAlpha = timeConstant / (timeConstant + (1 / sampleRate));
    // Deepgram works well with 20 ms streaming frames. AudioWorklet renders
    // 128-sample blocks, so batch them to avoid hundreds of tiny WS frames/sec.
    this.networkFrame = new Int16Array(Math.round(sampleRate * 0.02));
    this.networkFrameLength = 0;
    this.port.onmessage = (event) => {
      if (event.data?.type !== 'mute') return;
      const nextMuted = event.data.muted === true;
      this.muted = nextMuted;
      this.speaking = false;
      this.attackFrames = 0;
      this.hangoverFrames = 0;
      this.gain = 0;
      this.networkFrame = new Int16Array(Math.round(sampleRate * 0.02));
      this.networkFrameLength = 0;
      if (!nextMuted) {
        // Ignore ~200 ms of click/tap transient right after unmuting and
        // re-seed the noise floor so background hum does not immediately fire VAD.
        this.unmuteBlankFrames = Math.ceil((sampleRate * 0.2) / 128);
        this.noiseFloor = 0.012;
      }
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
    if (this.unmuteBlankFrames > 0) {
      this.unmuteBlankFrames -= 1;
      this.noiseFloor = (this.noiseFloor * 0.9) + (Math.min(rms, 0.05) * 0.1);
      return true;
    }

    // Adaptive noise gate: reject fans, keyboard clicks, and distant background chatter.
    const threshold = Math.max(0.015, Math.min(0.06, this.noiseFloor * 2.8));
    const speechDetected = rms > threshold;
    const attackRequired = Math.ceil((sampleRate * 0.12) / channel.length);
    if (speechDetected) {
      this.attackFrames += 1;
      if (this.speaking || this.attackFrames >= attackRequired) {
        this.hangoverFrames = Math.ceil((sampleRate * 0.45) / channel.length);
      }
    } else if (this.hangoverFrames > 0) {
      this.attackFrames = 0;
      this.hangoverFrames -= 1;
    } else {
      this.attackFrames = 0;
      this.noiseFloor = (this.noiseFloor * 0.99) + (Math.min(rms, 0.05) * 0.01);
    }

    const gateOpen = this.speaking
      ? speechDetected || this.hangoverFrames > 0
      : this.attackFrames >= attackRequired;
    if (gateOpen !== this.speaking) {
      this.speaking = gateOpen;
      this.port.postMessage({ type: gateOpen ? 'speech_start' : 'speech_end' });
    }

    // Attenuate closed gate cleanly to true silence (0.0) with a smooth ramp so
    // word endings stay natural while background noise never leaks to Deepgram.
    const targetGain = gateOpen ? 1 : 0;
    const smoothing = targetGain > this.gain ? 0.35 : 0.06;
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
