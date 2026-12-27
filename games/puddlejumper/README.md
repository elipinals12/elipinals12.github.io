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

39 skills, over 500 questions, plus 11 generators that make new ones from the FAA's own tables, so numbers don't run out.

- **Mock written test:** 60 questions, about 18 on real figures, 70% passes, then fix the ones you missed.
- **Oral exam:** a goose asks 34 examiner-style questions. Answer out loud, tick what you said, weak ones come back.

| Chapter | Flights | Mini games |
|---|---|---|
| Air | rings, fast & slow, takeoff | hold up a goose (lift) |
| Edge | stalls, steep turns, slow flight | |
| Home | engine out, landing, go-around | crab walk (wind) |
| Machine | | engine trouble, lying gauges, hot & high, legal papers, weight & balance |
| Sky | | clouds and storms, weather codes, cloud clearance |
| Trip | circle a tree in wind | airspace, airport signs, trip planning, radio |
| Goose | | how you feel, bad ideas, night illusions, night lights |
| Uh-oh | inside a cloud, emergency descent | emergency steps in order |
| Papers | | VOR toy, chart treasure hunt, tables, graphs, weight & balance, weather reports, airport signs and pages |
| Checkride | one full flight, no hints | |

## Real test figures

The written test hands you a booklet of charts, tables and graphs. `fig/` holds 39 pictures from that booklet (FAA-CT-8080-2H, a US government work in the public domain). Zoom, drag, tap. After an answer, many of them circle the spot or draw the line you should have followed.

`test.mjs` checks the table math against answers from the FAA's published sample test. Some graph answers are read by eye, so they say "about".

## What "covered" means

`acs.json` is the FAA's own private pilot test checklist (FAA-S-ACS-6C, airplane, single-engine land): every knowledge and risk item. Questions are tagged with the items they touch, and `test.mjs` fails if any item has none. Right now all 521 have at least one. That means nothing on the list is skipped. It does not mean every item is covered in full textbook depth.

**Not flown in the game, learn these in the airplane:** short and soft field, forward slip, spins, S-turns and the rectangular course, taxiing, a full cross-country. There is no rudder in the flight model, which most of these need. The game has questions on all of them.

**Still needed to become a pilot:** an instructor, their sign-off for the written test, and at least 40 hours in a real airplane. Nobody has taken the real test off this game yet, so aim for 90% on the mock, not 70.

Facts were checked against FAA handbooks, the AIM and federal regulations in December 2026. Rules change, so check current ones.

## Controls

Arrows = stick (up = nose down, like a real yoke, flippable) · W/S = power · F / R = flaps down / up · B = brakes · C = view · P = pause. Touch: on-screen stick and throttle.

## Code

No build step. Needs a web server (ES modules), e.g. `python3 -m http.server` from the repo root.

```
js/fdm.js       flight physics. lift, drag, thrust, weight. stall speed and glide are results, not lookups
js/missions.js  flying missions as data: what gus says, the goal, how progress is measured
js/minis.js     2D mini games
js/cards.js     picture-round mini games
js/skills.js    skill map + first questions
js/bank.js      the big question bank, one per line   <- easiest place to contribute
js/papers.js    questions on the real figures, and the generators
js/figdata.js   table numbers, figure questions, where things are on each picture
js/fig.js       zoomable figure viewer
js/vor.js       VOR toy
js/oral.js      oral exam questions   <- easy to add to
fig/            the FAA figures
js/mastery.js   what you know, what's rusty, what's next (saved in localStorage)
js/world.js     three.js island, plane, camera
js/main.js      map, HUD, input, sound, glue
test.mjs        autopilot flies every mission, checks FAA coverage and table math:  node test.mjs
```

Speeds are for Puddle, a made-up plane close to a Cessna 172. In a real airplane, use its own handbook.
