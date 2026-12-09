# redline

A modelled engine you can start, rev, clutch and shift, in the browser: **https://fordpepper.github.io/redline/**

There are no samples. An AudioWorklet runs the engine, clutch, gearbox and car physics at audio rate, and it builds the sound from that state:

- **Engine**: torque comes from mean effective pressures (indicated − friction − pumping) scaled by displacement. Manifold pressure follows the throttle with a filling lag. A PI idle controller adds a start-up flare. There is a fuel-cut rev limiter, decel fuel cut on overrun, a starter motor and stalling.
- **Drivetrain**: a friction clutch with lock/slip states, 6 gears plus reverse, and a car with mass, aero drag, rolling resistance and brakes.
- **Auto clutch** (default): it launches from rpm, disengages before a stall and lifts on upshifts. Downshifts get a rev-matching blip, and it refuses a gear that would over-rev. Turn it off to work the clutch yourself. Then you can stall, grind gears and money-shift.
- **Sound**: each cylinder releases an exhaust pulse at its real firing angle. Pulse strength varies from cycle to cycle and follows the load. Header runners of different lengths feed a collector, then a two-way waveguide exhaust pipe, then a muffler. On top of that come intake roar, valvetrain ticks, afterfire pops, starter whine, gear whine (loud in reverse), and road and wind noise.

28 engines, each in its own little die-cast car (press **G** or click the car to open the garage):

- **Singles and twins**: two-stroke single bubble car, parallel twin, flat-twin, 45° V-twin three-wheeler, two-stroke triple
- **Inline**: turbo triple, 2.0 four, turbo diesel van, turbo five, straight-six, twin-turbo six, 6.7 turbo-diesel pickup, 1930s straight-eight
- **V and W**: 60° V6, odd-fire V6, cross-plane V8, big-block V8 with a lumpy cam and side pipes, twin-turbo V8, flat-plane V8, V10, V12, quad-turbo W16
- **Flat**: air-cooled flat-four, unequal-header boxer, flat-six, flat-twelve
- **Rotary**: twin-rotor and four-rotor

The synthesis also covers two-strokes and rotaries (they fire every revolution), turbos (spool lag, whistle, blow-off valve or compressor flutter), diesels (no throttle, clatter) and long-duration cams (a loping idle). The toy car shakes with the engine, squats under torque, turns its wheels with road speed and spits a flame when the exhaust pops.

## Controls

| | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Gas | W / ↑ (Shift = half) | RT | Gas pedal (press higher = more) |
| Brake | S / ↓ | LT | Brake pedal |
| Clutch | Space | B | Clutch pedal |
| Shift up / down | E / → , Q / ← | RB or A, LB or X | + / − |
| Neutral | N | Back | N |
| Ignition | I | Y | Key |
| Garage | G | | Tap the car |

## Files

- `index.html`: page, gauges, input
- `engine.js`: AudioWorklet: physics and synthesis
- `presets.js`: engine and car data
- `cars.js`: the toy cars (SVG side profiles)
- `test/`: offline checks that run the worklet in Node (`node test/drive.js`, `node test/fuzz.js`, `node test/levels.js`)
