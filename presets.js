// Engine + car presets. Shared by the page (gauges, buttons) and the audio worklet (physics, sound).
//
// fire:   crank angle (deg, 0–720) at which each cylinder fires, in cylinder-number order
// bank:   which exhaust (0 = left pipe, 1 = right pipe) each cylinder feeds
// runner: header length from each port to the collector, as travel time in ms
// disp:   displacement (L); imep: peak indicated mean effective pressure (bar); ve: volumetric efficiency vs rpm
// sound:  pipe lengths (m), muffler cutoff (Hz), bass shelf, flow noise, intake and mechanical levels
var PRESETS = [
  {
    id: 'v8', name: 'V8', title: '5.0 V8', sub: 'Cross-plane, dual exhaust',
    fire: [0, 630, 270, 180, 450, 360, 540, 90],          // 1-8-4-3-6-5-7-2
    bank: [0, 1, 0, 1, 0, 1, 0, 1],                       // odd cylinders left, even right
    runner: [0.55, 0.62, 0.35, 0.48, 0.42, 0.30, 0.70, 0.80],
    disp: 5.0, imep: 15.5, fric: 1.0, inertia: 0.24,
    ve: [[0, .62], [1000, .74], [2000, .84], [3000, .92], [4500, 1], [5800, .97], [7000, .85], [9000, .6]],
    idle: 750, limit: 6900, redline: 6500, gaugeMax: 8000,
    sound: { pipe: [2.7, 2.85], c: 480, rTail: 0.7, rEng: 0.55, tone: 2100, body: 90, bodyDb: 5,
             turb: 0.5, intake: 0.12, intakeF: 240, mech: 0.5, pan: 0.6, gain: 1.6 },
    car: { mass: 1720, rw: 0.345, cda: 0.78, crr: 0.012,
           gears: [2.66, 1.78, 1.30, 1.00, 0.80, 0.63], rev: 2.90, final: 3.55 }
  },
  {
    id: 'i6', name: 'I6', title: '3.0 Straight-six', sub: 'Smooth, 120° firing',
    fire: [0, 480, 240, 600, 120, 360],                   // 1-5-3-6-2-4
    bank: [0, 0, 0, 0, 0, 0],
    runner: [0.40, 0.45, 0.50, 0.50, 0.45, 0.40],
    disp: 3.0, imep: 16.5, fric: 1.0, inertia: 0.17,
    ve: [[0, .62], [1000, .75], [2500, .9], [4200, 1], [6000, .97], [7200, .88], [9000, .65]],
    idle: 700, limit: 7200, redline: 7000, gaugeMax: 8000,
    sound: { pipe: [2.6], c: 480, rTail: 0.7, rEng: 0.5, tone: 2600, body: 110, bodyDb: 4,
             turb: 0.5, intake: 0.22, intakeF: 320, mech: 0.6, pan: 0, gain: 0.9 },
    car: { mass: 1520, rw: 0.335, cda: 0.70, crr: 0.012,
           gears: [4.11, 2.32, 1.54, 1.18, 1.00, 0.85], rev: 3.70, final: 3.15 }
  },
  {
    id: 'i4', name: 'I4', title: '2.0 Four', sub: 'Rev-happy hot hatch',
    fire: [0, 540, 180, 360],                             // 1-3-4-2
    bank: [0, 0, 0, 0],
    runner: [0.30, 0.50, 0.50, 0.30],
    disp: 2.0, imep: 16, fric: 1.0, inertia: 0.12,
    ve: [[0, .6], [1000, .7], [2500, .82], [4500, .95], [6000, 1], [7000, .95], [8500, .75]],
    idle: 850, limit: 7500, redline: 7000, gaugeMax: 9000,
    sound: { pipe: [2.3], c: 480, rTail: 0.7, rEng: 0.5, tone: 3000, body: 140, bodyDb: 3,
             turb: 0.6, intake: 0.35, intakeF: 380, mech: 0.7, pan: 0, gain: 1.0 },
    car: { mass: 1280, rw: 0.315, cda: 0.66, crr: 0.012,
           gears: [3.31, 2.13, 1.48, 1.12, 0.92, 0.77], rev: 3.10, final: 4.06 }
  },
  {
    id: 'flat4', name: 'Flat-4', title: '2.5 Boxer', sub: 'Unequal headers, rumble',
    fire: [0, 360, 180, 540],                             // 1-3-2-4
    bank: [0, 0, 0, 0],
    runner: [2.30, 2.10, 0.40, 0.60],                     // long left runners, short right: the rumble
    disp: 2.5, imep: 15.5, fric: 1.0, inertia: 0.16,
    ve: [[0, .6], [1000, .72], [2500, .86], [4000, 1], [5500, .95], [6800, .82], [8500, .6]],
    idle: 750, limit: 6900, redline: 6500, gaugeMax: 8000,
    sound: { pipe: [2.5], c: 480, rTail: 0.7, rEng: 0.55, tone: 1900, body: 100, bodyDb: 6,
             turb: 0.55, intake: 0.18, intakeF: 300, mech: 0.55, pan: 0, gain: 1.0 },
    car: { mass: 1450, rw: 0.325, cda: 0.72, crr: 0.012,
           gears: [3.45, 2.33, 1.59, 1.18, 0.97, 0.78], rev: 3.30, final: 3.90 }
  }
];
if (typeof module !== 'undefined') module.exports = PRESETS;
