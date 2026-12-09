// Scenario checks across all presets. Exits non-zero on failure.
'use strict';
const { makeSim, wav, levels, PRESETS } = require('./sim.js');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };
const f0 = (x) => x.toFixed(0), f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2);
const out = process.argv[2];

for (const P of PRESETS) {
  console.log(`\n== ${P.title}`);
  // --- start, idle, free rev, limiter, lift-off
  let s = makeSim(P.id);
  console.log('   Tpeak', f0(s.proc.Tpeak), 'Nm');
  s.send({ t: 'key' });
  let peak = 0, startT = null;
  s.run(4, (q) => { const r = q.st().rpm; peak = Math.max(peak, r); if (startT === null && !q.st().starter && r > 500) startT = q.t; });
  check(startT !== null && startT > 0.3 && startT < 1.5, `starts in ${startT && f2(startT)} s`);
  check(peak > P.idle + 100 && peak < P.idle + 1000, `start flare peak ${f0(peak)} rpm`);
  s.run(4);
  let rs = s.log.filter(l => l.t > 7).map(l => l.rpm);
  let mn = Math.min(...rs), mx = Math.max(...rs);
  const tol = 60 + 120 * P.sound.cam;
  check(Math.abs(mn - P.idle) < tol && Math.abs(mx - P.idle) < tol, `idle ${f0(mn)}–${f0(mx)} rpm (target ${P.idle})`);
  const idleLv = levels(s, 6, 8);
  s.input(1); let tLim = null;
  s.run(2.5, (q) => { if (tLim === null && q.st().cut) tLim = q.t - 8; });
  check(tLim !== null && tLim < 2.5, `free rev idle->limiter ${tLim && f2(tLim)} s`);
  rs = s.log.filter(l => l.t > 9.2 && l.t < 10).map(l => l.rpm);
  check(Math.max(...rs) < P.limit + 250 && Math.min(...rs) > P.limit - 600, `limiter bounce ${f0(Math.min(...rs))}–${f0(Math.max(...rs))}`);
  const limLv = levels(s, 9.2, 10);
  s.input(0); let lo = 1e9, tIdle = null;
  s.run(4, (q) => { const r = q.st().rpm; if (q.t > 10.3) lo = Math.min(lo, r); if (tIdle === null && r < P.idle + 100) tIdle = q.t - 10; });
  check(lo > P.idle - 200 && !s.st().stalled, `lift-off: min ${f0(lo)} rpm, back to idle in ${tIdle && f2(tIdle)} s`);
  const pops = s.proc.popsSeen;
  console.log(`   levels: idle rms ${f1(idleLv.rmsDb)} dB pk ${f2(idleLv.peak)} | limiter rms ${f1(limLv.rmsDb)} dB pk ${f2(limLv.peak)}`);
  if (out) wav(`${out}-${P.id}-rev.wav`, s.audio);

  // --- auto-clutch launch, shift through the box
  s = makeSim(P.id); s.send({ t: 'key' }); s.run(3);
  s.send({ t: 'shift', d: 1 }); s.run(0.3);
  check(s.st().gear === 1 && s.st().kmh < 0.5, `into 1st at standstill, no creep (${f2(s.st().kmh)} km/h)`);
  s.input(1);
  const half = P.car.vmax / 2;
  let t100 = null, shifts = [], t0 = s.t, stall = false;
  s.run(60, (q) => {
    const st = q.st();
    if (t100 === null && st.kmh >= half) t100 = q.t - t0;
    if (st.stalled) stall = true;
    if (!st.shifting && st.gear === st.target && st.rpm > P.redline - 100 && st.gear < P.car.gears.length && st.locked) {
      shifts.push(`${st.gear}@${f0(st.kmh)}`); q.send({ t: 'shift', d: 1 });
    }
  });
  const top = s.st();
  check(!stall, 'no stall during launch');
  check(t100 !== null && t100 > 1.5 && t100 < 20, `0-${f0(half)} km/h ${t100 && f1(t100)} s`);
  check(top.gear >= P.car.gears.length - 2 && top.kmh > P.car.vmax * 0.7, `reached top gears, ${f0(top.kmh)} km/h @ ${f0(top.rpm)} rpm`);
  console.log('   shifts', shifts.join(' '));
  // brake to a stop from top gear without touching the clutch: auto-clutch must open
  s.input(0, 1); stall = false; let tStop = null; t0 = s.t;
  s.run(20, (q) => { if (q.st().stalled) stall = true; if (tStop === null && Math.abs(q.st().kmh) < 0.1) tStop = q.t - t0; });
  check(!stall && Math.abs(s.st().rpm - P.idle) < 120 + 150 * P.sound.cam, `braked to stop in ${tStop && f1(tStop)} s, still idling at ${f0(s.st().rpm)}`);
  if (out) wav(`${out}-${P.id}-drive.wav`, s.audio);

  // --- downshift rev-match: cruise in 4th, downshift to 3rd while off throttle (3rd lands at ~65% of the limit)
  s = makeSim(P.id); s.send({ t: 'key' }); s.run(3);
  s.proc.gear = 4; s.proc.mode = 'closed'; s.proc.v = 0.62 * P.limit / 9.5493 * P.car.rw / s.proc.ratio(3); s.proc.omega = s.proc.v * s.proc.ratio(4) / P.car.rw; s.proc.locked = true;
  s.input(0.25); s.run(1);
  s.input(0); s.run(0.3);
  const before = s.st().rpm; s.send({ t: 'shift', d: -1 });
  let maxSlipTorque = 0; s.run(0.6, (q) => { if (!q.proc.locked && q.proc.gear === 3) maxSlipTorque = Math.max(maxSlipTorque, Math.abs(q.proc.Tcl)); });
  const after = s.st(), want = s.proc.gearRpm(3);
  check(after.gear === 3 && Math.abs(after.rpm - want) < 60 && maxSlipTorque < 0.6 * s.proc.Tcap, `4->3 downshift: ${f0(before)} -> ${f0(after.rpm)} rpm (road ${f0(want)}), max slip torque ${f0(maxSlipTorque)} Nm`);

  // --- manual clutch: dump at idle in 1st -> stall; proper launch -> no stall
  s = makeSim(P.id, { auto: false }); s.send({ t: 'key' }); s.run(3);
  s.input(0, 0, 1); s.run(0.3); s.send({ t: 'shift', d: 1 }); s.run(0.2);
  check(s.st().gear === 1, 'manual: clutch in, 1st engaged');
  s.input(0, 0, 0); s.proc.clp = 0; s.run(2);
  if (P.car.mass > 500) check(s.st().stalled, `manual: clutch dump at idle stalls (rpm ${f0(s.st().rpm)})`);
  s = makeSim(P.id, { auto: false }); s.send({ t: 'key' }); s.run(3);
  s.input(0, 0, 1); s.run(0.3); s.send({ t: 'shift', d: 1 }); s.run(0.2);
  stall = false;
  s.input(0.45, 0, 1); s.run(0.4);
  s.input(0.45, 0, 0); s.run(4, (q) => { if (q.st().stalled) stall = true; });
  check(!stall && s.st().kmh > 8 && s.st().locked, `manual: throttle + clutch release pulls away (${f0(s.st().kmh)} km/h, ${f0(s.st().rpm)} rpm)`);
  s.input(0.45, 0, 0); s.send({ t: 'shift', d: 1 }); s.run(0.5);
  check(s.st().gear === 1 && s.msgs.some(m => m.t === 'deny' && m.why === 'clutch'), 'manual: shifting without clutch grinds and is refused');

  // --- reverse
  s = makeSim(P.id); s.send({ t: 'key' }); s.run(3);
  s.send({ t: 'shift', d: -1 }); s.run(0.3);
  check(s.st().gear === -1, 'reverse selected at standstill');
  s.input(0.4); s.run(3);
  check(s.st().kmh < -2, `reversing at ${f1(s.st().kmh)} km/h`);
  s.input(0); s.send({ t: 'shift', d: 1 }); s.run(0.2);
  check(s.msgs.some(m => m.why === 'moving') || s.st().gear === 0, 'R->N while rolling is allowed (N)');
  s.send({ t: 'shift', d: 1 }); s.run(0.2);
  check(s.st().gear !== 1 || s.st().kmh > -3.6, '1st refused while rolling backwards');
}
console.log(fails.length ? `\n${fails.length} FAILED` : '\nall ok');
process.exit(fails.length ? 1 : 0);
