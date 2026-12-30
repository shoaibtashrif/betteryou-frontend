const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const source = readFileSync(require('node:path').join(__dirname, '../public/audio/pcm-playback-worklet.js'), 'utf8');
function processor(rate) {
  let Processor;
  vm.runInNewContext(source, {
    AudioWorkletProcessor: class { constructor() { this.port = { postMessage() {} }; } },
    sampleRate: rate, Float32Array, Int16Array, ArrayBuffer,
    registerProcessor(_name, value) { Processor = value; },
  });
  return new Processor();
}
for (const rate of [24000, 44100, 48000]) {
  test(`24kHz PCM plays at normal duration on ${rate}Hz output`, () => {
    const p = processor(rate);
    p.handleMessage({ type: 'start', sampleRate: 24000 });
    p.handleMessage({ type: 'audio', buffer: new Int16Array(24000).buffer });
    p.handleMessage({ type: 'end' });
    let rendered = 0;
    while (!p.drainedSent && rendered < rate * 2) {
      p.process([], [[new Float32Array(128)]]);
      rendered += 128;
    }
    assert.ok(Math.abs(rendered / rate - 1) < 0.01);
  });
}
test('candidate pauses without consuming or accelerating queued PCM; reset clears pause', () => {
  const p = processor(48000);
  p.handleMessage({ type: 'audio', buffer: new Int16Array(24000).buffer });
  p.process([], [[new Float32Array(128)]]);
  const before = p.count;
  p.handleMessage({ type: 'pause' });
  for (let i = 0; i < 20; i++) p.process([], [[new Float32Array(128)]]);
  assert.equal(p.count, before);
  p.handleMessage({ type: 'resume' });
  p.process([], [[new Float32Array(128)]]);
  assert.equal(p.count, before - 64);
  p.handleMessage({ type: 'pause' });
  p.handleMessage({ type: 'reset' });
  assert.equal(p.count, 0);
  assert.equal(p.paused, false);
});
test('fast provider bursts preserve all buffered speech beyond 60 seconds', () => {
  const p = processor(48000);
  const first = new Int16Array(24000 * 59); first[0] = 1234;
  p.handleMessage({ type: 'audio', buffer: first.buffer });
  p.handleMessage({ type: 'audio', buffer: new Int16Array(24000 * 90).buffer });
  assert.equal(p.count, 24000 * 149);
  assert.equal(p.readPos, 0);
  assert.ok(Math.abs(p.ring[0] - 1234 / 32768) < 1e-8);
});
