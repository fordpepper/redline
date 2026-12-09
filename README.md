# redline

A modelled engine you can start, rev, clutch and shift, in the browser: **https://fordpepper.github.io/redline/**

There are no samples. An AudioWorklet runs the engine, clutch, gearbox and car physics at audio rate, and it builds the sound from that state:

- **Engine**: torque comes from mean effective pressures (indicated − friction − pumping) scaled by displacement. Manifold pressure follows the throttle with a filling lag. A PI idle controller adds a start-up flare. There is a fuel-cut rev limiter, decel fuel cut on overrun, a starter motor and stalling.
- **Drivetrain**: a friction clutch with lock/slip states, 6 gears plus reverse, and a car with mass, aero drag, rolling resistance and brakes.
- **Auto clutch** (default): it launches from rpm, disengages before a stall and lifts on upshifts. Downshifts get a rev-matching blip, and it refuses a gear that would over-rev. Turn it off to work the clutch yourself. Then you can stall, grind gears and money-shift.
- **Sound**: each cylinder releases an exhaust pulse at its real firing angle. Pulse strength varies from cycle to cycle and follows the load. Header runners of different lengths feed a collector, then a two-way waveguide exhaust pipe, then a muffler. On top of that come intake roar, valvetrain ticks, afterfire pops, starter whine, gear whine (loud in reverse), and road and wind noise.

Engines: cross-plane 5.0 V8 with dual exhaust (the burble), 3.0 straight-six, 2.0 four, 2.5 flat-four with unequal headers (the rumble).

## Controls

| | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Gas | W / ↑ (Shift = half) | RT | Gas pedal (press higher = more) |
| Brake | S / ↓ | LT | Brake pedal |
| Clutch | Space | B | Clutch pedal |
| Shift up / down | E / → , Q / ← | RB or A, LB or X | + / − |
| Neutral | N | Back | N |
| Ignition | I | Y | Key |

## Files

- `index.html`: page, gauges, input
- `engine.js`: AudioWorklet: physics and synthesis
- `presets.js`: engine and car data
- `test/`: offline checks that run the worklet in Node (`node test/drive.js`, `node test/fuzz.js`)
