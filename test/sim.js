// Offline harness: runs the worklet's processor in Node with scripted driver inputs.
// node test/sim.js [presetId] [scenario] [out.wav]
'use strict';
const path = require('path'), fs = require('fs');
globalThis.sampleRate = +(process.env.SR || 48000);
const PRESETS = require(path.join(__dirname, '..', 'presets.js'));
const { EngineProcessor } = require(path.join(__dirname, '..', 'engine.js'));

function makeSim(id, opts = {}) {
  const preset = PRESETS.find(p => p.id === id);
  const proc = new EngineProcessor({ processorOptions: { preset, seed: 7, autoClutch: opts.auto !== false } });
  const msgs = [];
  proc.port.postMessage = (m) => { if (m.t !== 's') msgs.push(m); };
  const sim = { proc, preset, t: 0, audio: [], msgs, log: [] };
  sim.send = (m) => proc.port.onmessage({ data: m });
  sim.input = (throttle, brake = 0, clutch = 0) => sim.send({ t: 'in', throttle, brake, clutch });
  sim.run = (sec, each) => {
    const n = Math.round(sec * sampleRate / 128);
    for (let i = 0; i < n; i++) {
      const L = new Float32Array(128), R = new Float32Array(128);
      proc.process([], [[L, R]]);
      sim.t += 128 / sampleRate;
      for (let j = 0; j < 128; j++) {
        if (!Number.isFinite(L[j]) || !Number.isFinite(R[j])) throw new Error('non-finite sample at t=' + sim.t.toFixed(3));
      }
      sim.audio.push(L, R);
      if (each) each(sim);
      if (i % 19 === 0) sim.log.push({ ...proc.state(), t: sim.t });
    }
  };
  sim.st = () => proc.state();
  return sim;
}

function wav(file, chunks) {
  const n = chunks.length / 2 * 128, buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sampleRate, 24); buf.writeUInt32LE(sampleRate * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  let o = 44;
  for (let c = 0; c < chunks.length; c += 2) for (let j = 0; j < 128; j++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, chunks[c][j])) * 32767), o); o += 2;
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, chunks[c + 1][j])) * 32767), o); o += 2;
  }
  fs.writeFileSync(file, buf);
}

function levels(sim, t0, t1) {
  const a = Math.floor(t0 * sampleRate / 128), b = Math.floor(t1 * sampleRate / 128);
  let pk = 0, ss = 0, n = 0;
  for (let i = a; i < b; i++) for (const x of sim.audio[2 * i]) { pk = Math.max(pk, Math.abs(x)); ss += x * x; n++; }
  return { peak: pk, rmsDb: 10 * Math.log10(ss / n + 1e-20) };
}

module.exports = { makeSim, wav, levels, PRESETS };
