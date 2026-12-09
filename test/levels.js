// Loudness per engine: idle, and full throttle held at 75% of the limiter. Prints the gain that
// would put full throttle at -20 dB RMS.   node test/levels.js
'use strict';
const { makeSim, PRESETS } = require('./sim.js');
function rms(s, from) {
  let ss = 0, n = 0, pk = 0;
  for (let i = from; i < s.audio.length; i += 2) for (const x of s.audio[i]) { ss += x * x; n++; pk = Math.max(pk, Math.abs(x)); }
  return [10 * Math.log10(ss / n + 1e-20), pk];
}
const out = [];
for (const P of PRESETS) {
  const s = makeSim(P.id); s.send({ t: 'key' }); s.run(4);
  let a = s.audio.length; s.run(2); const [idle, ipk] = rms(s, a);
  const orig = s.proc.physics.bind(s.proc), hold = 0.75 * P.limit;
  s.proc.physics = (dt) => { orig(dt); s.proc.omega = hold / 9.5493; };
  s.input(1); s.run(2.5); a = s.audio.length; s.run(2); const [wot, wpk] = rms(s, a);
  const gain = P.sound.gain * Math.pow(10, (-20 - wot) / 20);
  out.push([P.id, idle, wot, wpk, gain]);
  console.log(`${P.id.padEnd(9)} idle ${idle.toFixed(1).padStart(6)}  wot ${wot.toFixed(1).padStart(6)} pk ${wpk.toFixed(2)}  -> gain ${gain.toFixed(2)}`);
}
if (process.argv[2] === '--json') console.log(JSON.stringify(Object.fromEntries(out.map(r => [r[0], +r[4].toFixed(2)]))));
