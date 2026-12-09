// redline — engine, clutch, gearbox and car physics plus exhaust sound synthesis.
// Runs inside an AudioWorklet so physics and sound share one sample-accurate clock.
// Inputs arrive as port messages; state goes back to the page about 30 times a second.
'use strict';

const TAU = Math.PI * 2;
const TO_RPM = 60 / TAU;     // rad/s -> rpm
const PH = 32;               // audio samples per physics step (~0.7 ms)
const G = 9.81;
const EVO = 130;             // exhaust valve opens, deg after firing TDC
const EXD = 240;             // exhaust event length, deg
const IVO = 350;             // intake valve opens, deg after firing TDC
const IND = 230;             // intake event length, deg
const STALL_RPM = 280;
const ADN = 1e-18;           // keeps filter states out of the subnormal range during silence
const IDLE_KP = 0.00012, IDLE_KI = 0.00025;

function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
function approach(x, t, d) { return x < t ? Math.min(t, x + d) : Math.max(t, x - d); }
function table(t, x) {
  if (x <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) {
    if (x <= t[i][0]) {
      const a = t[i - 1], b = t[i];
      return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
    }
  }
  return t[t.length - 1][1];
}
// Coulomb friction: reduce |x| by d, never crossing zero.
function fric(x, d) { return x > d ? x - d : x < -d ? x + d : 0; }

// RBJ biquad, transposed direct form II.
class Biquad {
  constructor(sr, type, f, q, db) { this.sr = sr; this.z1 = 0; this.z2 = 0; this.set(type, f, q, db || 0); }
  set(type, f, q, db) {
    const w = TAU * Math.min(f, this.sr * 0.45) / this.sr, cs = Math.cos(w), al = Math.sin(w) / (2 * q);
    const A = Math.pow(10, db / 40);
    let b0, b1, b2, a0, a1, a2;
    if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
    else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
    else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
    else if (type === 'peak') { b0 = 1 + al * A; b1 = -2 * cs; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cs; a2 = 1 - al / A; }
    else { // low shelf
      const s = 2 * Math.sqrt(A) * al;
      b0 = A * ((A + 1) - (A - 1) * cs + s); b1 = 2 * A * ((A - 1) - (A + 1) * cs); b2 = A * ((A + 1) - (A - 1) * cs - s);
      a0 = (A + 1) + (A - 1) * cs + s; a1 = -2 * ((A - 1) + (A + 1) * cs); a2 = (A + 1) + (A - 1) * cs - s;
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0;
  }
  run(x) {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }
}

// Exhaust pipe as a two-way waveguide. Pressure waves travel to the open end, part of them
// reflects back inverted (mostly lows), and what gets through is what you hear.
class Pipe {
  constructor(sr, len, c, rTail, rEng) {
    this.n = Math.max(2, Math.round(len / c * sr));
    this.fwd = new Float32Array(this.n); this.bwd = new Float32Array(this.n); this.i = 0;
    this.rT = rTail; this.rE = rEng; this.lpT = 0; this.lpE = 0;
    this.kT = 1 - Math.exp(-TAU * 1400 / sr); this.kE = 1 - Math.exp(-TAU * 3000 / sr);
  }
  step(x) {
    const i = this.i, f = this.fwd[i], b = this.bwd[i];
    this.lpT += this.kT * (f - this.lpT);
    this.lpE += this.kE * (b - this.lpE);
    const refl = -this.rT * this.lpT;
    this.fwd[i] = x + this.rE * this.lpE;
    this.bwd[i] = refl;
    this.i = i + 1 === this.n ? 0 : i + 1;
    return f + refl;
  }
}

const Base = typeof AudioWorkletProcessor !== 'undefined' ? AudioWorkletProcessor
  : class { constructor() { this.port = { postMessage() {}, onmessage: null }; } };

class EngineProcessor extends Base {
  constructor(options) {
    super(options);
    const o = (options && options.processorOptions) || {};
    this.sr = sampleRate;
    this.seed = (o.seed >>> 0) || 0x2545f491;
    this.autoClutch = o.autoClutch !== false;
    this.tgt = { throttle: 0, brake: 0, clutch: 0 };
    this.port.onmessage = (e) => this.onMessage(e.data);
    this.reportEvery = Math.round(this.sr / 30);
    this.reportCount = 0;
    this.load(o.preset);
  }

  rand() { let x = this.seed; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.seed = x >>> 0; return this.seed / 4294967296; }
  wn() { return this.rand() * 2 - 1; }
  gauss() { return (this.rand() + this.rand() + this.rand() - 1.5) * 2; }

  load(p) {
    this.p = p;
    const sr = this.sr, s = p.sound, nc = p.fire.length;
    this.nc = nc;
    this.nb = Math.max.apply(null, p.bank) + 1;
    this.exd = s.exd || EXD; this.decay = s.decay || 5; this.riseScale = s.rise || 1;
    this.cam = s.cam || 0; this.popRate = s.popRate === undefined ? 9 : s.popRate;
    this.pan = [];
    for (let b = 0; b < this.nb; b++) {
      const pos = this.nb === 1 ? 0 : (2 * b / (this.nb - 1) - 1) * s.pan;   // -1 left .. 1 right
      this.pan.push(this.nb === 1 ? [1, 1] : [0.75 - 0.35 * pos, 0.75 + 0.35 * pos]);
    }
    this.exStart = p.fire.map(f => (f + EVO) % 720);
    this.inStart = p.fire.map(f => (f + IVO) % 720);
    this.trim = p.fire.map(() => 1 + (this.rand() - 0.5) * 0.08);   // cylinder-to-cylinder spread
    this.dly = p.runner.map(ms => Math.max(0, Math.round(ms * 1e-3 * sr)));
    this.S = new Float64Array(nc); this.cnt = new Float64Array(nc); this.riseK = new Float64Array(nc).fill(1);
    this.prevA = new Float64Array(nc);
    this.inj = []; this.pipes = []; this.bpN = []; this.mfl = []; this.popEnv = new Float64Array(this.nb);
    this.env = new Float64Array(this.nb);
    for (let b = 0; b < this.nb; b++) {
      this.inj.push(new Float32Array(4096));
      this.pipes.push(new Pipe(sr, s.pipe[b] || s.pipe[0], s.c, s.rTail, s.rEng));
      this.bpN.push(new Biquad(sr, 'bp', 1800, 0.7));
      this.mfl.push([new Biquad(sr, 'hp', 32, 0.7), new Biquad(sr, 'ls', s.body, 0.7, s.bodyDb),
                     new Biquad(sr, 'lp', s.tone, 0.8), new Biquad(sr, 'lp', s.tone * 2.2, 0.7)]);
    }
    this.injW = 0;
    this.radLp = new Float64Array(this.nb); this.radK = 1 - Math.exp(-TAU * 60 / sr);
    this.inHp = new Biquad(sr, 'hp', 50, 0.7); this.inRes = new Biquad(sr, 'peak', s.intakeF, 2, 9);
    this.inLp = new Biquad(sr, 'lp', 2500, 0.7); this.inNoise = new Biquad(sr, 'bp', 1500, 0.9);
    this.mechHp = new Biquad(sr, 'hp', 4000, 0.7);
    this.popBp = new Biquad(sr, 'bp', 900, 0.7);
    this.roadLp = new Biquad(sr, 'lp', 450, 0.7); this.windBp = new Biquad(sr, 'bp', 700, 0.5);
    this.grindBp = new Biquad(sr, 'bp', 2800, 2);
    this.outHp = [new Biquad(sr, 'hp', 20, 0.7), new Biquad(sr, 'hp', 20, 0.7)];
    this.tick = 0; this.tickK = Math.exp(-1 / (0.0007 * sr));
    this.popK = Math.exp(-1 / (0.0025 * sr)); this.popDirect = 0; this.popDK = Math.exp(-1 / (0.007 * sr));
    this.stPh = 0; this.stEnv = 0; this.whPh = 0; this.grindPh = 0;
    // turbo and diesel extras
    this.spool = 0; this.bovEnv = 0; this.flutEnv = 0; this.flutPh = 0; this.tbPh = 0; this.bovArmed = false;
    this.bovK = Math.exp(-1 / (0.32 * sr)); this.flutK = Math.exp(-1 / (0.45 * sr));
    this.bovBp = new Biquad(sr, 'bp', 1900, 0.6); this.flutBp = new Biquad(sr, 'bp', 650, 1.2);
    this.whooshBp = new Biquad(sr, 'bp', 2600, 1.2);
    this.knock = 0; this.knockK = Math.exp(-1 / (0.0012 * sr)); this.knockBp = new Biquad(sr, 'bp', 3200, 1.5);
    this.fuel = 0; this.lopePh = 0;
    // engine
    this.theta = 0; this.omega = 0; this.omegaPrev = 0; this.phCount = 0; this.rpmRate = 0; this.lastRpm = 0;
    for (let k = 0; k < nc; k++) { let a = -this.exStart[k]; if (a < 0) a += 720; this.prevA[k] = a; }
    this.ign = false; this.starter = false; this.starterT = 0; this.catchT = 0.5; this.flareT = 0;
    this.map = 1; this.plate = 0; this.idleI = p.diesel ? 0.14 : 0.05; this.idleAir = this.idleI;
    this.fuelCut = false; this.decelCut = false; this.burn = false; this.popT = 0; this.pops = 0;
    this.thr = 0; this.brk = 0; this.clp = 0;
    this.Te = 0; this.Tcl = 0; this.clutchE = 1;
    // drivetrain
    this.gear = 0; this.v = 0; this.locked = false; this.eAuto = 1; this.mode = 'launch';
    this.shift = null; this.pending = null; this.grindT = 0;
    // peak brake torque, used for clutch capacity and gear-whine scaling
    const vf = p.disp * 1e-3 / ((p.stroke === 2 ? 2 : 4) * Math.PI) * 1e5;   // Nm per bar of mean effective pressure
    const boostMax = 1 + (p.turbo ? p.turbo.boost : 0);
    let tp = 0;
    for (let r = 500; r <= p.limit; r += 50) {
      const N = r / 1000;
      const full = p.diesel ? boostMax : (boostMax - 0.12) / 0.88;
      tp = Math.max(tp, vf * (p.imep * table(p.ve, r) * full - p.fric * (0.8 + 0.12 * N + 0.025 * N * N)));
    }
    this.Tpeak = tp; this.Tcap = 1.8 * tp; this.vf = vf;
  }

  onMessage(m) {
    switch (m.t) {
      case 'in':
        this.tgt.throttle = clamp(+m.throttle || 0, 0, 1);
        this.tgt.brake = clamp(+m.brake || 0, 0, 1);
        this.tgt.clutch = clamp(+m.clutch || 0, 0, 1);
        break;
      case 'shift': this.requestGear((this.shift ? this.shift.to : this.pending ? this.pending.to : this.gear) + m.d); break;
      case 'gear': this.requestGear(m.g); break;
      case 'key': this.key(); break;
      case 'auto':
        this.autoClutch = !!m.on; this.shift = null; this.pending = null; this.mode = 'launch';
        this.eAuto = this.gear === 0 || this.locked ? 1 : 0;
        if (!this.autoClutch && this.gear !== 0 && !this.locked && this.eUser() > 0.3) this.gear = 0;  // don't stall on the switch
        break;
      case 'preset': this.load(m.preset); if (m.start) this.key(); break;
    }
  }

  key() {
    const rpm = this.omega * TO_RPM;
    if (this.ign && (this.starter || rpm > STALL_RPM)) { this.ign = false; this.starter = false; return; }
    this.ign = true; this.starter = true; this.starterT = 0; this.catchT = 0.35 + this.rand() * 0.35;
  }

  ratio(g) {
    const c = this.p.car;
    return g > 0 ? c.gears[g - 1] * c.final : g < 0 ? -c.rev * c.final : 0;
  }
  gearRpm(g) { return Math.abs(this.v * this.ratio(g) / this.p.car.rw) * TO_RPM; }
  eUser() { return clamp((0.9 - this.clp) / 0.65, 0, 1); }

  deny(why) { this.port.postMessage({ t: 'deny', why }); }

  requestGear(to) {
    const p = this.p, n = p.car.gears.length;
    const cur = this.shift ? this.shift.to : this.pending ? this.pending.to : this.gear;
    if (to < -1 || to > n || to === cur) return this.deny('end');
    if (to === -1 && Math.abs(this.v) > 1) return this.deny('moving');
    if (to >= 1 && this.v < -1) return this.deny('moving');
    if (this.autoClutch) {
      if (to >= 1 && this.gearRpm(to) > p.limit + 300) return this.deny('overrev');
      const down = to >= 1 && this.gearRpm(to) > this.omega * TO_RPM + 200;   // needs a rev-matching blip
      if (this.shift && this.shift.phase === 0) { this.shift.to = to; this.shift.down = down; }
      else this.shift = { to, down, phase: 0, t: 0 };
      return;
    }
    // manual clutch: going to neutral always works, anything else needs the pedal down
    if (to === 0 || this.eUser() <= 0.3) { this.gear = to; this.locked = false; this.pending = null; }
    else this.pending = { to, t: 0 };   // clutch may be on its way down; wait briefly
  }

  // Rev-match throttle for a downshift.
  blip(rpm, g) {
    const tr = this.gearRpm(g), ahead = rpm + this.rpmRate * 0.07;   // where the revs will be once the throttle closes
    return ahead < tr - 50 ? clamp((tr - ahead) / 600 + 0.1, 0, 1) : 0;
  }

  autoClutchStep(dt, rpm, pedal) {
    const p = this.p, s = this.shift;
    if (s) {
      s.t += dt;
      if (s.phase === 0) {
        this.eAuto = Math.max(0, this.eAuto - dt / 0.07);
        pedal = s.down ? Math.max(pedal, this.eAuto < 0.5 ? this.blip(rpm, s.to) : 0) : 0;
        if (this.eAuto <= 0) {
          this.gear = s.to; this.locked = false;
          if (s.to <= 0 || this.gearRpm(s.to) < p.idle + 300) { this.shift = null; this.mode = 'launch'; }
          else { s.phase = 1; s.t = 0; }
        }
        return pedal;
      }
      const T = s.down ? 0.28 : 0.2;
      this.eAuto = Math.min(1, this.eAuto + dt / T);
      pedal = s.down ? Math.max(pedal, this.locked ? 0 : this.blip(rpm, s.to)) : pedal * Math.min(1, s.t / T);
      if (this.eAuto >= 1) { this.shift = null; this.mode = 'closed'; }
      return pedal;
    }
    let eT = 1;
    if (this.gear !== 0) {
      if (this.mode === 'closed' && (rpm < p.idle - 50 || (this.brk > 0.1 && rpm < p.idle + 250))) this.mode = 'launch';
      if (this.mode === 'launch') {
        eT = clamp((rpm - p.idle - 250) / 1400, 0, 1);
        if (this.brk > 0.1 && rpm < p.idle + 400) eT = 0;
        if (this.locked && rpm > p.idle + 150 && eT > 0) this.mode = 'closed';
      }
    }
    this.eAuto = approach(this.eAuto, eT, dt * (eT > this.eAuto ? 3 : 15));
    return pedal;
  }

  physics(dt) {
    const p = this.p, c = p.car;
    this.thr = approach(this.thr, this.tgt.throttle, dt * 14);
    this.brk = approach(this.brk, this.tgt.brake, dt * 7);
    this.clp = approach(this.clp, this.tgt.clutch, dt * (this.tgt.clutch > this.clp ? 12 : 2.8));
    const rpm = this.omega * TO_RPM;
    this.rpmRate += ((rpm - this.lastRpm) / dt - this.rpmRate) * Math.min(1, dt / 0.02);
    this.lastRpm = rpm;

    if (this.pending) {
      this.pending.t += dt;
      if (this.eUser() <= 0.3) { this.gear = this.pending.to; this.locked = false; this.pending = null; }
      else if (this.pending.t > 0.25) { this.pending = null; this.grindT = 0.35; this.deny('clutch'); }
    }
    if (this.grindT > 0) this.grindT -= dt;

    if (this.starter) {
      this.starterT += dt;
      if (this.burn && rpm > Math.min(550, p.idle * 0.85)) { this.starter = false; this.flareT = 1; }
      else if (this.starterT > 3) this.starter = false;
    }
    if (this.flareT > 0) this.flareT -= dt / 2.5;

    const pedal = this.autoClutch ? this.autoClutchStep(dt, rpm, this.thr) : this.thr;
    this.plate += (pedal - this.plate) * Math.min(1, dt / 0.03);

    const canFire = this.ign && (this.starter ? this.starterT > this.catchT && rpm > 100 : rpm > STALL_RPM);
    if (rpm > p.limit) this.fuelCut = true; else if (rpm < p.limit - 250) this.fuelCut = false;
    if (canFire && this.plate < 0.02 && rpm > p.idle + 900) {
      if (!this.decelCut && rpm > 2500) this.popT = 0.8 + this.rand();
      this.decelCut = true;
    } else if (this.decelCut && (this.plate >= 0.02 || rpm < p.idle + 500 || !canFire)) this.decelCut = false;
    if (this.popT > 0) this.popT -= dt;
    this.burn = canFire && !this.fuelCut && !this.decelCut;

    // idle speed control (PI on the idle air valve), with a short flare after start-up
    const target = p.idle + 400 * Math.max(0, this.flareT);
    if (this.ign && (this.starter ? this.starterT > this.catchT && rpm > 100 : rpm > STALL_RPM)) {
      const err = target - rpm, g = p.diesel ? 5 : 1;               // fuel moves torque less sharply than throttle
      if (Math.abs(err) < 400 && this.plate < 0.05 && !this.decelCut) this.idleI = clamp(this.idleI + err * IDLE_KI * g * dt, 0, 0.3);
      this.idleAir = clamp(this.idleI + err * IDLE_KP * g, 0, 0.35);
    } else this.idleAir = this.idleI;

    // petrol: throttle opening; diesel: fuel quantity (no throttle, the manifold stays at ambient or boost)
    const eff = this.idleAir + (1 - this.idleAir) * this.plate;
    this.fuel = eff;

    // turbo: exhaust energy spins it up, a snapped-shut throttle dumps boost through the blow-off valve
    let boost = 1;
    if (p.turbo) {
      const T = p.turbo, load = this.burn ? (p.diesel ? eff : this.plate) : 0;
      const tgt = clamp((rpm - T.onset) / (p.limit * 0.35), 0, 1) * clamp(load * 1.4, 0, 1);
      this.spool += (tgt - this.spool) * Math.min(1, dt / (tgt > this.spool ? T.lag : 1.2));
      if (pedal > 0.5) this.bovArmed = true;
      else if (this.bovArmed && pedal < 0.1) {
        this.bovArmed = false;
        if (this.spool > 0.3 && T.bov !== 'none') {
          if (T.bov === 'flutter') this.flutEnv = this.spool; else this.bovEnv = this.spool;
          this.spool *= 0.6;
        }
      }
      boost = 1 + T.boost * this.spool;
    }

    // manifold pressure (bar): throttle flow vs. engine pumping, with a filling lag
    let mapT;
    if (p.diesel) mapT = boost;
    else { const A = 13.6 * Math.pow(eff, 2.3) + 1e-9; mapT = clamp(A / (A + 0.06 * rpm / 1000), 0.1, 1) * boost; }
    this.map += (mapT - this.map) * Math.min(1, dt / clamp(90 / Math.max(rpm, 1), 0.015, 0.15));

    // torque from mean effective pressures (bar -> Nm via displacement)
    const N = rpm / 1000;
    let imep = 0;
    if (this.burn) {
      imep = p.imep * table(p.ve, rpm) * (p.diesel ? eff * this.map : Math.max(0, (this.map - 0.12) / 0.88));
      if (this.cam > 0 && this.plate < 0.1) {                      // long-duration cam: the idle lopes
        this.lopePh += dt * TAU * 1.6;
        imep *= 1 + this.cam * 0.12 * Math.sin(this.lopePh) * clamp(1 - (rpm - p.idle) / 1500, 0, 1);
      }
    }
    const loss = this.vf * (p.fric * (0.8 + 0.12 * N + 0.025 * N * N) + Math.max(0, 1 - this.map) * 0.95) * Math.min(1, rpm / 60);
    const Tst = this.starter ? Math.max(0, 3 * this.vf * (p.diesel ? 1.4 : 1) * (1 - rpm / 350)) : 0;
    const Te = this.vf * imep - loss + Tst;
    this.Te = Te - Tst;

    // clutch, gearbox, car
    const R = this.ratio(this.gear), rw = c.rw, m = c.mass;
    const mEff = m + 4 * 1.1 / (rw * rw);                       // car + wheel inertia
    const Fdrag = 0.5 * 1.2 * c.cda * this.v * Math.abs(this.v);
    const Ffric = c.crr * m * G + this.brk * 1.0 * m * G;        // rolling resistance + brakes
    const e = Math.min(this.eUser(), this.autoClutch ? this.eAuto : 1);
    const cap = this.Tcap * e * e;
    this.clutchE = e;
    const Je = p.inertia;
    let we = this.omega;
    if (R === 0 || cap <= 0) {
      this.locked = false; this.Tcl = 0;
      we += Te / Je * dt;
      this.v = fric(this.v - Fdrag / mEff * dt, Ffric / mEff * dt);
    } else {
      const Jv = mEff * rw * rw / (R * R) + 0.02;
      const Td = Fdrag * rw / R, Tf = Ffric * rw / Math.abs(R);
      let win = this.v * R / rw, done = false;
      if (this.locked) {
        const Jt = Je + Jv;
        const w = fric(we + (Te - Td) / Jt * dt, Tf / Jt * dt);
        const Tcl = Te - Je * (w - we) / dt;
        if (Math.abs(Tcl) <= cap && w >= 0) { we = win = w; this.Tcl = Tcl; done = true; }
        else this.locked = false;
      }
      if (!done) {
        const dw = we - win;
        const sg = dw > 1e-9 ? 1 : dw < -1e-9 ? -1 : (Te / Je + Td / Jv >= 0 ? 1 : -1);
        const Tcl = sg * cap;
        let we2 = we + (Te - Tcl) / Je * dt;
        let win2 = fric(win + (Tcl - Td) / Jv * dt, Tf / Jv * dt);
        if ((we2 - win2) * sg <= 0) {
          const w = (Je * we2 + Jv * win2) / (Je + Jv);
          if (w >= 0) { we2 = win2 = w; this.locked = true; }
        }
        we = Math.max(0, we2); win = win2; this.Tcl = Tcl;
      }
      this.v = win * rw / R;
    }
    this.omega = Math.max(0, we);
    this.intakeAmp = this.map * (0.3 + 0.7 * this.plate);
  }

  startEvent(k) {
    const b = this.p.bank[k];
    let s;
    const p = this.p, rpm = this.omega * TO_RPM;
    const mc = Math.min(this.map, 1), boosted = Math.max(0, this.map - 1);   // a turbine muffles: boost adds a little
    if (this.burn) {
      const idleness = clamp(1 - (rpm - p.idle) / 2000, 0, 1);
      const cv = 0.04 + 0.1 * (1 - mc) + this.cam * 0.3 * idleness;   // combustion varies more at light load
      if (p.diesel) {
        s = (0.3 + 0.7 * this.fuel) * (1 + 0.3 * boosted);
        this.riseK[k] = 1 / (this.sr * 0.00012);
        this.knock = 0.6 + 0.6 * (1 - this.fuel);                // diesel clatter: loudest light and idle
      } else {
        s = (0.08 + 0.92 * Math.pow(mc, 1.2)) * (1 + 0.25 * boosted);
        this.riseK[k] = 1 / (this.sr * (0.00022 + 0.0005 * (1 - mc)) * this.riseScale);
      }
      s *= this.trim[k] * (1 + cv * this.gauss());
    } else {
      s = 0.1 + 0.12 * mc;                                      // compression only, no combustion
      this.riseK[k] = 1 / (this.sr * 0.0006);
      // afterfire: unburnt fuel lighting off in the hot exhaust, a few times a second
      const perSec = this.popT > 0 ? this.popRate * Math.min(1, this.popT) : this.fuelCut ? this.popRate / 3 : 0;
      if (this.ign && perSec > 0 && this.rand() < perSec / Math.max(1, rpm / 120 * this.nc)) {
        this.popEnv[b] = 0.6 + 0.6 * this.rand(); this.popDirect = 0.5 + 0.7 * this.rand();
        this.pops++;
      }
    }
    this.S[k] = s; this.cnt[k] = 0;
    this.tick += 1;
  }

  sample(om, out) {
    const p = this.p, s = p.sound, sr = this.sr, nc = this.nc, nb = this.nb;
    const rpm = om * TO_RPM;
    // crank speed ripple: big compression pulses while cranking, a little lumpiness at idle
    const ripple = this.burn ? 0.03 * clamp(1 - (rpm - p.idle) / 1500, 0, 1) : 0.35 * clamp(1 - rpm / 600, 0, 1);
    let dth = om * (180 / Math.PI) / sr * (1 + ripple * Math.sin(this.theta * nc * Math.PI / 360));
    this.theta += dth; if (this.theta >= 720) this.theta -= 720;

    const W = this.injW, M = 4095;
    for (let b = 0; b < nb; b++) this.env[b] = 0;
    let intake = 0;
    for (let k = 0; k < nc; k++) {
      let a = this.theta - this.exStart[k]; if (a < 0) a += 720;
      if (a < this.prevA[k]) this.startEvent(k);
      this.prevA[k] = a;
      if (a < this.exd) {
        const v = this.S[k] * (1 - Math.exp(-(++this.cnt[k]) * this.riseK[k])) * Math.exp(-this.decay * a / this.exd);
        const b = p.bank[k];
        this.inj[b][(W + this.dly[k]) & M] += v;
        this.env[b] += v;
      }
      let q = this.theta - this.inStart[k]; if (q < 0) q += 720;
      if (q < IND) intake += Math.sin(Math.PI * q / IND);
    }
    this.injW = (W + 1) & M;

    let L = 0, Rr = 0;
    for (let b = 0; b < nb; b++) {
      let x = this.inj[b][W]; this.inj[b][W] = 0;
      x += this.bpN[b].run(this.wn()) * this.env[b] * s.turb;
      if (this.popEnv[b] > 1e-4) { x += this.popEnv[b] * (1.2 + 1.5 * this.wn()); this.popEnv[b] *= this.popK; }
      let y = this.pipes[b].step(x + ADN);
      this.radLp[b] += this.radK * (y - this.radLp[b]); y -= this.radLp[b];   // radiation: lows radiate weakly
      const f = this.mfl[b];
      y = f[3].run(f[2].run(f[1].run(f[0].run(y))));
      L += y * this.pan[b][0]; Rr += y * this.pan[b][1];
    }

    // intake: piston suction through the airbox resonance, plus induction roar with the throttle open
    const ia = this.intakeAmp * s.intake;
    let mono = this.inLp.run(this.inRes.run(this.inHp.run(intake * ia * 0.6 + ADN)))
             + this.inNoise.run(this.wn()) * intake * ia * this.plate * clamp(rpm / 3000, 0, 1.4) * 0.35;
    // valvetrain ticks
    this.tick = this.tick > 1e-6 ? this.tick * this.tickK : 0;
    mono += this.mechHp.run(this.wn()) * (this.tick * 0.03 + 0.004 * rpm / p.limit) * s.mech;
    // tailpipe crack from an afterfire
    if (this.popDirect > 1e-4) { mono += this.popBp.run(this.wn()) * this.popDirect; this.popDirect *= this.popDK; }
    // starter motor
    this.stEnv += ((this.starter ? 1 : 0) - this.stEnv) * 0.002;
    if (this.stEnv < 1e-6) this.stEnv = 0;
    if (this.stEnv > 1e-4) {
      this.stPh += Math.max(rpm, 30) / 60 * 13 / sr; this.stPh -= Math.floor(this.stPh);
      const sp = this.stPh;
      mono += this.stEnv * (0.05 * Math.sin(TAU * sp * 11) + 0.035 * (2 * sp - 1) + 0.01 * this.wn());
    }
    // turbo: whistle rising with shaft speed, intake whoosh, blow-off valve or compressor flutter
    if (p.turbo) {
      const T = p.turbo, sp = this.spool;
      if (sp > 1e-3) {
        this.tbPh += (2200 + 6500 * sp) / sr; this.tbPh -= Math.floor(this.tbPh);
        mono += T.whistle * sp * sp * (0.012 * Math.sin(TAU * this.tbPh) + 0.05 * this.plate * this.whooshBp.run(this.wn()));
      }
      if (this.bovEnv > 1e-4) { mono += this.bovBp.run(this.wn()) * this.bovEnv * 0.45; this.bovEnv *= this.bovK; }
      if (this.flutEnv > 1e-4) {
        this.flutPh += 17 / sr; this.flutPh -= Math.floor(this.flutPh);
        mono += this.flutBp.run(this.wn()) * this.flutEnv * (this.flutPh < 0.45 ? 0.9 : 0.12); this.flutEnv *= this.flutK;
      }
    }
    if (this.knock > 1e-4) { mono += this.knockBp.run(this.wn()) * this.knock * 0.12 * s.mech; this.knock *= this.knockK; }
    // gearbox whine (straight-cut reverse is the loud one), road and wind
    const v = Math.abs(this.v);
    if (this.gear !== 0 && this.clutchE > 0.5 && v > 0.3) {
      const win = Math.abs(this.v * this.ratio(this.gear) / p.car.rw);
      this.whPh += win / TAU * 23 / sr; this.whPh -= Math.floor(this.whPh);
      const amp = (this.gear < 0 ? 0.03 : 0.004) * clamp(win / 300, 0, 1) * (0.4 + Math.abs(this.Tcl) / this.Tpeak);
      mono += amp * (Math.sin(TAU * this.whPh) + 0.3 * Math.sin(2 * TAU * this.whPh));
    }
    if (v > 0.2) {
      mono += this.roadLp.run(this.wn()) * 0.03 * Math.min(v / 40, 1.5);
      mono += this.windBp.run(this.wn()) * 0.03 * (v / 50) * (v / 50);
    }
    // gear grind
    if (this.grindT > 0) {
      this.grindPh += 47 / sr; this.grindPh -= Math.floor(this.grindPh);
      mono += this.grindBp.run(this.wn()) * 0.5 * Math.min(1, this.grindT * 6) * (this.grindPh < 0.5 ? 1 : 0.3);
    }

    const g = 1.1 * s.gain;
    L = this.outHp[0].run((L + mono) * g + ADN); Rr = this.outHp[1].run((Rr + mono) * g + ADN);
    out[0] = L / Math.sqrt(1 + L * L); out[1] = Rr / Math.sqrt(1 + Rr * Rr);   // soft clip
  }

  process(inputs, outputs) {
    const o = outputs[0], L = o[0], R = o[1] || o[0], n = L.length, out = this._o || (this._o = [0, 0]);
    for (let i = 0; i < n; i++) {
      if (this.phCount === 0) { this.omegaPrev = this.omega; this.physics(PH / this.sr); }
      const om = this.omegaPrev + (this.omega - this.omegaPrev) * (this.phCount / PH);
      this.phCount = this.phCount + 1 === PH ? 0 : this.phCount + 1;
      this.sample(om, out);
      L[i] = out[0]; R[i] = out[1];
    }
    if ((this.reportCount += n) >= this.reportEvery) { this.reportCount = 0; this.port.postMessage(this.state()); }
    return true;
  }

  state() {
    const rpm = this.omega * TO_RPM;
    return {
      t: 's', rpm, kmh: this.v * 3.6, gear: this.gear,
      target: this.shift ? this.shift.to : this.gear,
      thr: this.plate, pedal: this.thr, brk: this.brk, clutch: 1 - this.clutchE, map: this.map,
      torque: this.Te, kw: this.Te * this.omega / 1000, ign: this.ign, starter: this.starter,
      stalled: this.ign && !this.starter && rpm < STALL_RPM, cut: this.fuelCut && this.ign,
      locked: this.locked, slipping: this.gear !== 0 && !this.locked && this.clutchE > 0.02,
      shifting: !!this.shift, auto: this.autoClutch, tpeak: this.Tpeak, pops: this.pops, spool: this.spool
    };
  }
}

if (typeof registerProcessor === 'function') registerProcessor('redline-engine', EngineProcessor);
else if (typeof module !== 'undefined') module.exports = { EngineProcessor };
