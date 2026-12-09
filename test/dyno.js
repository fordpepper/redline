// Holds the engine at fixed rpm under a given throttle and writes WAV segments for spectral checks.
// node test/dyno.js presetId outprefix
'use strict';
const { makeSim, wav } = require('./sim.js');
const [id, pre] = process.argv.slice(2);
const s = makeSim(id); s.send({ t: 'key' }); s.run(3);
const orig = s.proc.physics.bind(s.proc);
let hold = null;
s.proc.physics = (dt) => { orig(dt); if (hold) s.proc.omega = hold / 60 * 2 * Math.PI; };
const points = [[1500, 1], [3000, 1], [4500, 1], [6000, 1], [3000, 0.15], [4500, 0]];
const marks = [];
for (const [rpm, thr] of points) {
  hold = rpm; s.input(thr); s.run(0.8); const t0 = s.t; s.run(1.2); marks.push([rpm, thr, t0, s.t]);
}
wav(pre + '-' + id + '-dyno.wav', s.audio);
console.log(JSON.stringify(marks));
