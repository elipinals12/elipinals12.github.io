# Puddle Jumper

Learn to fly by flying. Free, no ads, open source. Play: [atlib.boo/games/puddlejumper](https://atlib.boo/games/puddlejumper/)

**Goal:** a game that gets someone ready for the US private pilot tests (written, oral, flight) through intuition instead of memorizing. A study buddy, not a replacement for a flight instructor or real flight hours.

## How it teaches

- **Do it first, name it after.** Fly the thing, then pop a couple of question balloons about it.
- **Live equations.** Each part of the formula grows and shrinks with what the plane is doing right now.
- **Everything builds.** Skills form a web, and later flights need earlier ones. Slip on an old skill and it comes back.
- **Start anywhere.** Nothing is locked. "Prove it" is harder, has no hints, and credits everything underneath.
- **Skills get rusty.** Stars fade with time, faster if you only passed once.

## What's in it

| Chapter | Flights | Mini games |
|---|---|---|
| Air | rings, fast & slow, takeoff | hold up a goose (lift) |
| Edge | stalls, steep turns | |
| Home | engine out, landing | crab walk (wind) |
| Brains | | weight & balance, weather codes, cloud clearance, night lights, radio |
| Checkride | one full flight, no hints | |

**Not covered yet:** cross-country planning and charts, fuel and performance tables, aircraft systems, medical factors, most regulations, airspace in depth, ground reference maneuvers, short/soft field work, a full-size question bank and mock written test.

## Controls

Arrows = stick (up = nose down, like a real yoke, flippable) · W/S = power · F = flaps · B = brakes · C = view · P = pause. Touch: on-screen stick and throttle.

## Code

No build step. Needs a web server (ES modules), e.g. `python3 -m http.server` from the repo root.

```
js/fdm.js       flight physics. lift, drag, thrust, weight. stall speed and glide are results, not lookups
js/missions.js  flying missions as data: what gus says, the goal, how progress is measured
js/minis.js     2D mini games
js/skills.js    skill map + question balloons   <- easiest place to contribute
js/mastery.js   what you know, what's rusty, what's next (saved in localStorage)
js/world.js     three.js island, plane, camera
js/main.js      map, HUD, input, sound, glue
test.mjs        autopilot flies every mission:  node test.mjs
```

Speeds are for Puddle, a made-up plane close to a Cessna 172. In a real airplane, use its own handbook.
