// Engines + cars. Shared by the page (gauges, garage, toy cars) and the audio worklet (physics, sound).
//
// fire:   crank angle (deg, 0–720) of each combustion event. Two-strokes and rotaries fire every
//         revolution, so each of their cylinders/rotors appears twice, 360° apart.
// bank:   which exhaust pipe each event feeds (pipes are panned across the stereo field)
// runner: header length from port to collector, as travel time in ms
// stroke: 4, or 2 for two-strokes and rotaries (doubles power strokes per revolution)
// disp:   displacement (L); imep: peak indicated mean effective pressure (bar); ve: volumetric efficiency vs rpm
// turbo:  boost (bar), lag (s), onset (rpm), whistle (level), bov ('valve' | 'flutter' | 'none')
// diesel: unthrottled, load set by fuel; sound.cam: lumpy idle; sound.popRate: afterfire pops per second
// toy:    the little die-cast car: body type, paint, accent, race number
var PRESETS = (function () {
  var alt = function (n) { var a = []; for (var i = 0; i < n; i++) a.push(i % 2); return a; };
  var step = function (n, deg) { var a = []; for (var i = 0; i < n; i++) a.push(i * deg); return a; };
  var fill = function (n, v) { var a = []; for (var i = 0; i < n; i++) a.push(v); return a; };
  var veCurve = function (pk, lim) {
    return [[0, .6], [1000, .72], [Math.max(1500, pk * .5), .87], [pk, 1], [(pk + lim) / 2, .95], [lim, .84], [lim * 1.3, .6]];
  };
  function E(o) {
    var n = o.fire.length;
    var s = { pipe: [2.5], c: 480, rTail: .7, rEng: .5, tone: 2400, body: 110, bodyDb: 4, turb: .5, intake: .2, intakeF: 320,
              mech: .6, pan: .6, gain: 1, exd: 240, decay: 5, rise: 1, cam: 0, popRate: 9 };
    for (var k in o.sound) s[k] = o.sound[k];
    var c = { crr: .012, rev: 3.4 };
    for (var j in o.car) c[j] = o.car[j];
    if (!c.final) c.final = o.redline * Math.PI / 30 * c.rw / (c.gears[c.gears.length - 1] * c.vmax / 3.6 * 1.05);
    var p = { bank: fill(n, 0), runner: fill(n, .45), fric: 1, stroke: 4, ve: veCurve(o.peak || o.redline * .65, o.limit),
              gaugeMax: Math.ceil((o.limit + 600) / 1000) * 1000 };
    for (var m in o) p[m] = o[m];
    p.sound = s; p.car = c;
    return p;
  }
  var G4 = [3.6, 2.1, 1.4, 1.0], G5 = [3.5, 2.1, 1.45, 1.1, 0.88], G6 = [3.6, 2.2, 1.55, 1.2, 0.98, 0.8],
      G7 = [3.2, 2.2, 1.65, 1.3, 1.06, 0.88, 0.72], G8 = [4.7, 3.1, 2.1, 1.67, 1.29, 1.0, 0.84, 0.67];

  var list = [
    // ---------------- singles and twins ----------------
    E({ id: 'single2t', fam: 'twin', title: '0.2 Single two-stroke', sub: 'One cylinder, fires every turn', model: 'Bubble car',
        fire: [0, 360], stroke: 2, disp: 0.2, imep: 6.5, inertia: 0.03, idle: 1200, limit: 6000, redline: 5500, gaugeMax: 7000,
        sound: { pipe: [1.1], rTail: .85, rEng: .78, tone: 3200, body: 160, bodyDb: 2, turb: .7, intake: .3, intakeF: 500, mech: .3, exd: 190, decay: 4, cam: .6, popRate: 4 },
        car: { mass: 360, rw: .22, cda: .45, gears: G4, vmax: 90 }, toy: { type: 'bubble', color: '#e2472f' } }),
    E({ id: 'twin', fam: 'twin', title: '0.5 Parallel twin', sub: '360° crank, air-cooled', model: 'City mini',
        fire: [0, 360], disp: 0.5, imep: 11, inertia: 0.05, idle: 1000, limit: 5500, redline: 5000, gaugeMax: 7000,
        sound: { pipe: [1.6], tone: 2600, intake: .3, mech: .9 },
        car: { mass: 520, rw: .26, cda: .55, gears: G4, vmax: 100 }, toy: { type: 'city', color: '#8fcfc4', accent: '#f4f1e8' } }),
    E({ id: 'flat2', fam: 'twin', title: '0.6 Flat-twin', sub: 'Opposed pistons, air-cooled', model: 'Tin snail',
        fire: [0, 360], disp: 0.6, imep: 10.5, inertia: 0.05, idle: 850, limit: 5800, redline: 5500, gaugeMax: 7000,
        sound: { pipe: [1.8], tone: 2200, intake: .25, mech: 1.0 },
        car: { mass: 600, rw: .3, cda: .7, gears: G4, vmax: 110 }, toy: { type: 'tinsnail', color: '#9aa8b4' } }),
    E({ id: 'vtwin', fam: 'twin', title: '2.0 V-twin', sub: '45°, shared crankpin, uneven beat', model: 'Three-wheeler',
        fire: [0, 405], bank: [0, 1], disp: 2.0, imep: 12, inertia: 0.12, idle: 800, limit: 5500, redline: 5000, gaugeMax: 6000,
        sound: { pipe: [1.4, 1.45], pan: .7, tone: 2000, body: 90, bodyDb: 6, turb: .6, cam: .3 },
        car: { mass: 600, rw: .3, cda: .55, gears: G5, vmax: 185 }, toy: { type: 'threewheeler', color: '#2f6a42', accent: '#e9e2cf' } }),
    E({ id: 'triple2t', fam: 'twin', title: '1.0 Two-stroke triple', sub: 'Three expansion chambers, ring-ding', model: 'Two-stroke saloon',
        fire: [0, 360, 120, 480, 240, 600], bank: [0, 0, 1, 1, 2, 2], runner: fill(6, .3), stroke: 2, disp: 1.0, imep: 7.5,
        inertia: 0.08, idle: 900, limit: 5500, redline: 5000, gaugeMax: 7000,
        sound: { pipe: [1.0, 1.05, 1.1], rTail: .85, rEng: .78, tone: 3000, exd: 190, cam: .5, popRate: 5, intake: .25, mech: .4, pan: .5 },
        car: { mass: 900, rw: .3, cda: .7, gears: G4, vmax: 140 }, toy: { type: 'compact', color: '#f0d46a', accent: '#f6f2e4' } }),

    // ---------------- inline ----------------
    E({ id: 'i3t', fam: 'inline', title: '1.0 Turbo triple', sub: '240° firing, small turbo', model: 'Supermini',
        fire: [0, 240, 480], disp: 1.0, imep: 15, inertia: 0.09, idle: 900, limit: 6500, redline: 6200, gaugeMax: 8000,
        turbo: { boost: .9, lag: .6, onset: 1800, whistle: .8, bov: 'valve' },
        sound: { pipe: [2.0], tone: 2300, intake: .25 },
        car: { mass: 1100, rw: .3, cda: .62, gears: G6, vmax: 195 }, toy: { type: 'supermini', color: '#3d7fd9' } }),
    E({ id: 'i4', fam: 'inline', title: '2.0 Four', sub: 'Rev-happy, big intake roar', model: 'Hot hatch',
        fire: [0, 540, 180, 360], runner: [0.30, 0.50, 0.50, 0.30], disp: 2.0, imep: 16, inertia: 0.12,
        ve: [[0, .6], [1000, .7], [2500, .82], [4500, .95], [6000, 1], [7000, .95], [8500, .75]],
        idle: 850, limit: 7500, redline: 7000, gaugeMax: 9000,
        sound: { pipe: [2.3], tone: 3000, body: 140, bodyDb: 3, turb: .6, intake: .35, intakeF: 380, mech: .7 },
        car: { mass: 1280, rw: .315, cda: .66, gears: [3.31, 2.13, 1.48, 1.12, 0.92, 0.77], rev: 3.1, final: 4.06, vmax: 225 },
        toy: { type: 'hatch', color: '#d6283c', accent: '#f4f1e8' } }),
    E({ id: 'i4d', fam: 'inline', title: '2.0 Turbo diesel', sub: 'Clatter, whistle, no throttle', model: 'Delivery van',
        fire: [0, 540, 180, 360], diesel: true, disp: 2.0, imep: 9, inertia: 0.2, idle: 750, limit: 4600, redline: 4200, gaugeMax: 6000,
        turbo: { boost: 1.4, lag: .9, onset: 1300, whistle: 1.0, bov: 'none' },
        sound: { pipe: [2.8], tone: 1700, mech: .5, intake: .2, popRate: 0 },
        car: { mass: 2100, rw: .34, cda: 1.2, gears: [3.9, 2.1, 1.3, 0.93, 0.73, 0.6], vmax: 160 }, toy: { type: 'van', color: '#efefe9', accent: '#2c6bd1' } }),
    E({ id: 'i5t', fam: 'inline', title: '2.5 Turbo five', sub: '144° firing, the warble', model: 'Five-pot estate',
        fire: [0, 144, 576, 288, 432], disp: 2.5, imep: 14.5, inertia: 0.16, idle: 800, limit: 6800, redline: 6500, gaugeMax: 8000,
        turbo: { boost: 1.0, lag: .7, onset: 2000, whistle: .9, bov: 'valve' },
        sound: { pipe: [2.7], tone: 2300, intake: .25 },
        car: { mass: 1600, rw: .33, cda: .72, gears: G6, vmax: 250 }, toy: { type: 'wagon', color: '#c9a646' } }),
    E({ id: 'i6', fam: 'inline', title: '3.0 Straight-six', sub: 'Smooth, 120° firing', model: 'Sports saloon',
        fire: [0, 480, 240, 600, 120, 360], runner: [0.40, 0.45, 0.50, 0.50, 0.45, 0.40], disp: 3.0, imep: 16.5, inertia: 0.17,
        ve: [[0, .62], [1000, .75], [2500, .9], [4200, 1], [6000, .97], [7200, .88], [9000, .65]],
        idle: 700, limit: 7200, redline: 7000, gaugeMax: 8000,
        sound: { pipe: [2.6], rEng: .5, tone: 2600, body: 110, bodyDb: 4, intake: .22, mech: .6 },
        car: { mass: 1520, rw: .335, cda: .70, gears: [4.11, 2.32, 1.54, 1.18, 1.00, 0.85], rev: 3.7, final: 3.15, vmax: 250 },
        toy: { type: 'sedan', color: '#1f3e7a' } }),
    E({ id: 'i6tt', fam: 'inline', title: '3.0 Twin-turbo six', sub: 'Two turbos, compressor flutter', model: 'Turbo coupe',
        fire: [0, 480, 240, 600, 120, 360], disp: 3.0, imep: 15, inertia: 0.17, idle: 750, limit: 7000, redline: 6800, gaugeMax: 8000,
        turbo: { boost: 1.0, lag: .5, onset: 1800, whistle: .7, bov: 'flutter' },
        sound: { pipe: [2.6], tone: 2200, intake: .25 },
        car: { mass: 1550, rw: .33, cda: .68, gears: [3.83, 2.36, 1.69, 1.31, 1.0, 0.79], vmax: 285 }, toy: { type: 'coupe', color: '#e8e6df', accent: '#c8202c' } }),
    E({ id: 'i6d', fam: 'inline', title: '6.7 Turbo diesel six', sub: 'Big whistle, huge torque', model: 'Pickup',
        fire: [0, 480, 240, 600, 120, 360], diesel: true, disp: 6.7, imep: 9, inertia: 0.9, idle: 700, limit: 3300, redline: 3000, gaugeMax: 4000,
        turbo: { boost: 1.6, lag: 1.1, onset: 1100, whistle: 1.3, bov: 'none' },
        sound: { pipe: [3.2], tone: 1500, body: 80, bodyDb: 6, mech: .7, popRate: 0 },
        car: { mass: 3200, rw: .4, cda: 1.6, gears: [5.4, 3.2, 2.1, 1.5, 1.0, 0.78], vmax: 150 }, toy: { type: 'pickup', color: '#2b4f93' } }),
    E({ id: 'i8', fam: 'inline', title: '5.3 Straight-eight', sub: '1930s, long crank, low revs', model: 'Vintage tourer',
        fire: [0, 180, 450, 630, 270, 90, 540, 360], disp: 5.3, imep: 9, fric: 1.2, inertia: 0.5, idle: 500, limit: 4000, redline: 3600, gaugeMax: 5000,
        sound: { pipe: [3.2], tone: 1500, body: 80, bodyDb: 5, mech: 1.0, intake: .15, cam: .15 },
        car: { mass: 2000, rw: .38, cda: 1.1, gears: [2.9, 1.7, 1.2, 1.0], vmax: 170 }, toy: { type: 'vintage', color: '#1d4434', accent: '#e9dfc4' } }),

    // ---------------- V and W ----------------
    E({ id: 'v6', fam: 'v', title: '3.5 V6', sub: '60°, even firing, dual exhaust', model: 'Roadster',
        fire: step(6, 120), bank: alt(6), disp: 3.5, imep: 15, inertia: 0.16, idle: 700, limit: 7000, redline: 6800, gaugeMax: 8000,
        sound: { pipe: [2.5, 2.6], tone: 2400 },
        car: { mass: 1450, rw: .33, cda: .7, gears: G6, vmax: 260 }, toy: { type: 'roadster', color: '#e5b80b' } }),
    E({ id: 'v6odd', fam: 'v', title: '3.8 Odd-fire V6', sub: '90°, 90/150° intervals', model: 'Off-roader',
        fire: [0, 570, 480, 330, 240, 90], disp: 3.8, imep: 13, inertia: 0.25, idle: 650, limit: 5200, redline: 5000, gaugeMax: 6000,
        sound: { pipe: [2.8], tone: 1900, body: 90, bodyDb: 5 },
        car: { mass: 1900, rw: .38, cda: 1.2, gears: [3.9, 2.3, 1.4, 1.0, 0.79], vmax: 175 }, toy: { type: 'offroad', color: '#6e7f3c' } }),
    E({ id: 'v8', fam: 'v', title: '5.0 V8', sub: 'Cross-plane, dual exhaust burble', model: 'Muscle coupe',
        fire: [0, 630, 270, 180, 450, 360, 540, 90], bank: [0, 1, 0, 1, 0, 1, 0, 1],
        runner: [0.55, 0.62, 0.35, 0.48, 0.42, 0.30, 0.70, 0.80], disp: 5.0, imep: 15.5, inertia: 0.24,
        ve: [[0, .62], [1000, .74], [2000, .84], [3000, .92], [4500, 1], [5800, .97], [7000, .85], [9000, .6]],
        idle: 750, limit: 6900, redline: 6500, gaugeMax: 8000,
        sound: { pipe: [2.7, 2.85], rEng: .55, tone: 2100, body: 90, bodyDb: 5, intake: .12, intakeF: 240, mech: .5 },
        car: { mass: 1720, rw: .345, cda: .78, gears: [2.66, 1.78, 1.30, 1.00, 0.80, 0.63], rev: 2.9, final: 3.55, vmax: 290 },
        toy: { type: 'muscle', color: '#2063c9', accent: '#f4f1e8' } }),
    E({ id: 'v8bb', fam: 'v', title: '7.0 Big-block V8', sub: 'Lumpy cam, side pipes', model: 'Hot rod',
        fire: [0, 630, 270, 180, 450, 360, 540, 90], bank: [0, 1, 0, 1, 0, 1, 0, 1], runner: [0.4, 0.5, 0.3, 0.45, 0.35, 0.3, 0.55, 0.6],
        disp: 7.0, imep: 15, inertia: 0.32, idle: 900, limit: 6500, redline: 6000, gaugeMax: 8000,
        sound: { pipe: [1.0, 1.05], rTail: .75, tone: 2600, body: 80, bodyDb: 6, turb: .7, intake: .3, cam: 1.0, popRate: 14 },
        car: { mass: 1300, rw: .36, cda: .8, gears: [2.5, 1.6, 1.2, 1.0], vmax: 240 }, toy: { type: 'hotrod', color: '#1a1a1e', accent: '#ff7a1a' } }),
    E({ id: 'v8tt', fam: 'v', title: '4.0 Twin-turbo V8', sub: 'Hot-vee turbos, 8 speeds', model: 'Super saloon',
        fire: [0, 630, 270, 180, 450, 360, 540, 90], bank: [0, 1, 0, 1, 0, 1, 0, 1], disp: 4.0, imep: 15, inertia: 0.2,
        idle: 650, limit: 7000, redline: 6800, gaugeMax: 8000,
        turbo: { boost: 1.2, lag: .5, onset: 1800, whistle: .6, bov: 'valve' },
        sound: { pipe: [2.8, 2.9], tone: 1900, popRate: 11 },
        car: { mass: 1950, rw: .35, cda: .72, gears: G8, vmax: 305 }, toy: { type: 'sedan', color: '#3a3d45' } }),
    E({ id: 'v8fp', fam: 'v', title: '3.9 Flat-plane V8', sub: '180° crank, each bank even: a scream', model: 'Mid-engine coupe',
        fire: step(8, 90), bank: alt(8), disp: 3.9, imep: 16, inertia: 0.13, idle: 1000, limit: 8500, redline: 8200, gaugeMax: 10000,
        sound: { pipe: [2.0, 2.0], tone: 3400, intake: .3, turb: .55 },
        car: { mass: 1450, rw: .33, cda: .62, gears: G7, vmax: 320 }, toy: { type: 'midship', color: '#d11f2f' } }),
    E({ id: 'v10', fam: 'v', title: '5.2 V10', sub: '90°, 72° firing', model: 'Supercar',
        fire: step(10, 72), bank: alt(10), disp: 5.2, imep: 16, inertia: 0.17, idle: 900, limit: 8700, redline: 8500, gaugeMax: 10000,
        sound: { pipe: [2.2, 2.2], tone: 3200 },
        car: { mass: 1550, rw: .34, cda: .66, gears: G7, vmax: 325 }, toy: { type: 'supercar', color: '#8ed14a' } }),
    E({ id: 'v12', fam: 'v', title: '6.5 V12', sub: '60°, firing every 60°', model: 'Grand tourer',
        fire: step(12, 60), bank: alt(12), disp: 6.5, imep: 16, inertia: 0.22, idle: 800, limit: 8900, redline: 8500, gaugeMax: 10000,
        sound: { pipe: [2.6, 2.6], tone: 3000 },
        car: { mass: 1700, rw: .35, cda: .7, gears: G7, vmax: 335 }, toy: { type: 'gt', color: '#b9b2a3' } }),
    E({ id: 'w16', fam: 'v', title: '8.0 W16', sub: 'Four turbos, sixteen cylinders', model: 'Hypercar',
        fire: step(16, 45), bank: alt(16), disp: 8.0, imep: 13, inertia: 0.3, idle: 750, limit: 6800, redline: 6500, gaugeMax: 8000,
        turbo: { boost: 1.2, lag: .8, onset: 2200, whistle: .8, bov: 'valve' },
        sound: { pipe: [2.4, 2.4], tone: 2100 },
        car: { mass: 1990, rw: .36, cda: .75, gears: [3.2, 2.2, 1.6, 1.2, 0.95, 0.78, 0.64], vmax: 420 }, toy: { type: 'hypercar', color: '#1f47a8', accent: '#111318' } }),

    // ---------------- flat ----------------
    E({ id: 'flat4ac', fam: 'flat', title: '1.6 Air-cooled flat-four', sub: 'Fan whine, rattly, rear-mounted', model: 'Air-cooled bug',
        fire: [0, 360, 180, 540], disp: 1.6, imep: 10.5, inertia: 0.09, idle: 850, limit: 4800, redline: 4500, gaugeMax: 6000,
        sound: { pipe: [1.4], tone: 2600, mech: 1.2, intake: .2 },
        car: { mass: 850, rw: .32, cda: .75, gears: [3.8, 2.06, 1.26, 0.89], vmax: 135 }, toy: { type: 'bug', color: '#8fc5e6' } }),
    E({ id: 'flat4', fam: 'flat', title: '2.5 Boxer', sub: 'Unequal headers: the rumble', model: 'Rally saloon',
        fire: [0, 360, 180, 540], runner: [2.30, 2.10, 0.40, 0.60], disp: 2.5, imep: 15.5, inertia: 0.16,
        ve: [[0, .6], [1000, .72], [2500, .86], [4000, 1], [5500, .95], [6800, .82], [8500, .6]],
        idle: 750, limit: 6900, redline: 6500, gaugeMax: 8000,
        sound: { pipe: [2.5], rEng: .55, tone: 1900, body: 100, bodyDb: 6, turb: .55, intake: .18, intakeF: 300, mech: .55 },
        car: { mass: 1450, rw: .325, cda: .72, gears: [3.45, 2.33, 1.59, 1.18, 0.97, 0.78], rev: 3.3, final: 3.9, vmax: 230 },
        toy: { type: 'rally', color: '#1c4fa3', accent: '#f2c318', num: '55' } }),
    E({ id: 'flat6', fam: 'flat', title: '3.8 Flat-six', sub: 'Two banks of three, the howl', model: 'Rear-engine sports',
        fire: [0, 240, 480, 360, 600, 120], bank: [0, 0, 0, 1, 1, 1], disp: 3.8, imep: 16, inertia: 0.14,
        idle: 850, limit: 8400, redline: 8000, gaugeMax: 10000,
        sound: { pipe: [2.2, 2.2], tone: 3400, intake: .35, intakeF: 420 },
        car: { mass: 1430, rw: .33, cda: .65, gears: G6, vmax: 315 }, toy: { type: 'rearsport', color: '#3aa69c' } }),
    E({ id: 'flat12', fam: 'flat', title: '4.9 Flat-twelve', sub: '180° V12, firing every 60°', model: 'Wedge supercar',
        fire: step(12, 60), bank: alt(12), disp: 4.9, imep: 15, inertia: 0.2, idle: 900, limit: 7200, redline: 6800, gaugeMax: 8000,
        sound: { pipe: [2.3, 2.3], tone: 3000 },
        car: { mass: 1500, rw: .34, cda: .7, gears: G5, vmax: 290 }, toy: { type: 'wedge', color: '#f1efe8', accent: '#d42a22' } }),

    // ---------------- rotary ----------------
    E({ id: 'rotary2', fam: 'rotary', title: '1.3 Twin-rotor', sub: 'Peripheral ports: brap-brap idle', model: 'Rotary coupe',
        fire: [0, 180, 360, 540], stroke: 2, disp: 1.3, imep: 11, inertia: 0.08, idle: 850, limit: 8500, redline: 8000, gaugeMax: 10000,
        sound: { pipe: [2.3], rTail: .75, tone: 3600, exd: 270, decay: 3.5, rise: .5, cam: .7, popRate: 14, intake: .2, mech: .2 },
        car: { mass: 1250, rw: .31, cda: .65, gears: [3.48, 2.02, 1.39, 1.0, 0.72], vmax: 245 }, toy: { type: 'rotary', color: '#7a2fb0' } }),
    E({ id: 'rotary4', fam: 'rotary', title: '2.6 Four-rotor', sub: 'Endurance racer, 9500 rpm', model: 'Endurance prototype',
        fire: step(8, 90), stroke: 2, disp: 2.6, imep: 13, inertia: 0.1, idle: 1500, limit: 9500, redline: 9000, gaugeMax: 10000,
        sound: { pipe: [1.6], rTail: .8, tone: 4200, exd: 270, decay: 3.5, rise: .5, cam: .5, popRate: 18, intake: .25, mech: .2 },
        car: { mass: 900, rw: .33, cda: .55, gears: [2.6, 1.9, 1.5, 1.2, 1.0], vmax: 340 }, toy: { type: 'prototype', color: '#f07a1c', accent: '#1e9a62', num: '55' } })
  ];
  // Output gain per engine: full throttle levelled with test/levels.js, then set louder or quieter by character.
  var GAIN = { single2t: 0.69, twin: 0.97, flat2: 1.0, vtwin: 1.75, triple2t: 1.22, i3t: 0.62, i4: 1.12, i4d: 0.4, i5t: 0.75, i6: 1.61, i6tt: 0.96, i6d: 0.56, i8: 0.82, v6: 1.56, v6odd: 0.91, v8: 1.4, v8bb: 1.5, v8tt: 0.94, v8fp: 1.37, v10: 1.55, v12: 1.28, w16: 0.71, flat4ac: 0.73, flat4: 1.37, flat6: 1.58, flat12: 1.16, rotary2: 1.42, rotary4: 0.98 };
  list.forEach(function (p) { p.sound.gain = GAIN[p.id] || 1; });
  return list;
})();
var FAMILIES = [
  { id: 'twin', name: 'Singles and twins', tape: '#b8322b' },
  { id: 'inline', name: 'Inline', tape: '#2457b5' },
  { id: 'v', name: 'V and W', tape: '#26262b' },
  { id: 'flat', name: 'Flat', tape: '#2f7a4a' },
  { id: 'rotary', name: 'Rotary', tape: '#7a3ea8' }
];
if (typeof module !== 'undefined') module.exports = PRESETS;
