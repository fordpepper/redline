// Random driving for a long time on every preset: nothing may go non-finite or run away.
'use strict';
const { makeSim, PRESETS } = require('./sim.js');
let bad = 0;
for (const P of PRESETS) {
  for (const auto of [true, false]) {
    const s = makeSim(P.id, { auto });
    s.send({ t: 'key' });
    let maxRpm = 0, maxV = 0, stalls = 0, wasStalled = false, worst = 0;
    const r = () => s.proc.rand();
    const t0 = process.hrtime.bigint();
    for (let step = 0; step < 1500; step++) {         // 1500 x 0.2 s = 5 minutes
      const x = r();
      if (x < 0.25) s.input(r() < 0.5 ? 1 : r(), r() < 0.15 ? r() : 0, r() < 0.2 ? 1 : 0);
      else if (x < 0.4) s.send({ t: 'shift', d: r() < 0.6 ? 1 : -1 });
      else if (x < 0.42) s.send({ t: 'gear', g: 0 });
      else if (x < 0.43) s.send({ t: 'auto', on: r() < 0.5 });
      else if (x < 0.45 || (s.st().stalled && x < 0.6)) s.send({ t: 'key' });
      else if (x < 0.46) s.send({ t: 'preset', preset: P, start: true });
      s.run(0.2, (q) => {
        const st = q.proc;
        if (!Number.isFinite(st.omega) || !Number.isFinite(st.v) || !Number.isFinite(st.map)) throw new Error('non-finite state');
        maxRpm = Math.max(maxRpm, st.omega * 60 / 2 / Math.PI); maxV = Math.max(maxV, Math.abs(st.v));
        const stl = q.st().stalled; if (stl && !wasStalled) stalls++; wasStalled = stl;
      });
      s.audio.length = 0;
    }
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    const rt = ms / 300000;
    console.log(`${P.id.padEnd(6)} auto=${auto ? 'on ' : 'off'} max ${maxRpm.toFixed(0)} rpm, ${(maxV * 3.6).toFixed(0)} km/h, stalls ${stalls}, cpu ${(rt * 100).toFixed(2)}% of realtime`);
    if (maxRpm > P.limit + 4000 || maxV > 120) { bad++; console.log('  runaway!'); }
  }
}
process.exit(bad ? 1 : 0);
