# workout

A no-build, no-framework calisthenics tracker. Plain HTML/CSS/JS served from GitHub Pages, with a Google Sheet as the database. Every exercise lives on a **ladder** that climbs from beginner to a legendary skill (one-arm push-up, planche, front lever, muscle-up, freestanding handstand push-up…). You do the day's workout, hit every set of the goal in one day, and that exercise levels up.

Exercise content (moves, steps, cues, targets) lives in `data.js` and is not repeated here. This doc covers structure and design.

## Files

| file | what |
|---|---|
| `index.html` | shell: header, `#view` (tab content), `#flow` (full-screen workout), tab bar, script tags |
| `app.js` | all app logic: data layer, state, levels, today/grow/stretch tabs, workout flow, timers, fx, events, boot |
| `data.js` | all content: muscles, categories, exercise families + ladders, progression steps, routine (days + cycle), stretches, demo image/gif maps |
| `body.js` | front/back SVG body figure with highlightable muscle regions (used for heat maps and per-move muscle views) |
| `greetings.js` | 100 random greetings for the today tab (`{n}` = name) |
| `legacy.js` | frozen snapshots of old ladders, used only to translate very old saved level numbers into level keys |
| `app.css` | all styles; dark, mobile-first |
| `backend.gs` | Google Apps Script web app (paste into a Sheet, deploy, put the URL in `API_URL` at the top of `app.js`) |
| `img/` | 2-frame demo photos (`Name_0.jpg`, `Name_1.jpg`), credits in `img/CREDITS.md` |
| `legacy/` | the old regimen page and p5 timer, kept for reference |

Script order: `data.js` → `body.js` → `legacy.js` → `app.js`, all plain globals (`app.js` last).

## Data model

### Content (`data.js`)

- **MUSCLES**: ~35 muscle ids (`chest_m`, `lats`, `fore_f`, …) shared by exercises, stretches and the body figure.
- **CATS**: push / pull / posture / core / legs / run, each with a color used everywhere.
- **FAMILIES**: one family = one ladder for one job (e.g. `pullup`, `planche`, `calf`). A family has `id`, name, category, rest seconds, primary/secondary muscles, and `lv`: an ordered list of moves built with `L(name, target, how, cue, img?, muscles?)`.
- **PROG**: per family, per move, the rep/time **steps** separated by `|` (e.g. `'3x5|3x8|3x12'`). At load every move is expanded into one level per step, so a family's levels look like `move A 3x5 → move A 3x8 → move A 3x12 → move B 3x5 …`. `''` drops a move.
- **Target codes**: `3x12` reps · `3x12/s` reps per side · `3x30s` hold · `3x30s/s` hold per side · `mi1.5@16` run ≥1.5 mi in ≤16 min · `x8` sprints.
- **Level keys**: each level gets a stable key `move-name-slug@target` (e.g. `push-ups@3x15`). **Progress is saved by key, never by position**, so ladders can be edited freely:
  - add/remove/reorder moves and steps: saved levels find themselves again by key;
  - a missing key lands on the nearest step of the same move, else the family's first level;
  - renaming a move or changing a target: add an entry to `ALIASES` (old key → new key);
  - a new family starts everyone at its first level.
- **DAYS / CYCLE**: named days (COLOSSUS, TITAN, IRONCLAD, SUMMIT A/B, ODYSSEY, REST) list which families they train. `CYCLE` is a 14-slot sequence (week A + week B). Day names always render uppercase.
- **STRETCHES**: `S(id, name, area, level, dynamic?, secs, perSide, muscles, how, img)`. Dynamic ones are warmup candidates, static ones cooldown.
- **IMG_EXTRA / GIFS**: name → demo photo / ExerciseDB gif id for moves without their own.

### User data (Google Sheet)

Three tabs, created automatically, every cell stored as **text** (Sheets otherwise turns `2026-12-07` into a date; the client also normalizes any date it gets back):

- `users`: `user, created, prefs (JSON), state (JSON)`
- `logs`: one row per logged set: `id, ts, date, sid (session id or 'free'), mode (r=routine, f=free), day, fam, lvl (level key), set, reps, secs, mi, min, cnt`
- `sessions`: one row per finished workout or auto rest day: `id, date, n (cycle position), day, kind (w/r), start, end, work (s), str (stretch s)`

`state` holds `levels` (family → level key), `lvh` (level-up history), and `active` (the in-progress workout, including running timers, so a reload resumes exactly where you were).

No passwords: a username is the whole identity, and data is readable by anyone who knows it. Empty `API_URL` = **local mode** (localStorage only).

### Sync layer (`DB` in app.js)

- Every write (`logs`, `session`, `state`) goes into a **queue persisted in localStorage** and flushes in order; offline writes survive reloads and retry every 6 s. Consecutive `state` writes collapse to the latest.
- On load, still-queued writes are merged into the fetched data so nothing disappears while offline.
- **Stale-tab guard**: a tab or device that comes back after ≥5 min in the background reloads from the server before it can save, so old data never overwrites newer progress.
- **Self-heal**: if a family has logged sets but no saved level (state got overwritten), its level is rebuilt from the logs.
- Old saves that stored level *positions* are translated through `legacy.js` snapshots into keys.

## How the routine works

- **Position, not calendar**: the next workout is `CYCLE[count of sessions % 14]`. Your week is anchored to whenever you actually train. Take a long break and the cycle simply resumes where you left off, which becomes your new offset.
- **Rest days auto-fill**: when a date passes and the next slot is REST, a rest session is written for that date, so rest days keep the streak alive.
- **Day boundary is 4am** (`DAY_CUT_H`): a session done at 1am counts for the previous day.
- A workout is dated by the day it **started**. One workout per day. After finishing, the done card offers "start NEXT now" if you want to train again.
- **Streak** = consecutive dates with a session (workout or rest).

## Leveling

- A day's list = each family on that day at your current level.
- **Full sets → level up** (`QUAL_NEEDED = 1`): one day where every set of the target (e.g. all 3 of 3x15) meets its reps/secs (runs/sprints: 1 set) advances you. Sets that already beat later steps of the same move jumps straight past them. Moving to a new move happens one level at a time.
- Each move climbs its rep/time steps before switching to the harder move, so the ramp stays gradual.
- The grow tab's **road to legend** card shows, for every family, progress toward its top move.

## Workout flow (`#flow`)

Phases: `warm` (optional dynamic stretches) → `work` → `cool` (optional static stretches) → `summary`.

- **Rep sets**: a set timer auto-starts; enter reps and log.
- **Holds**: a countdown ring runs to the target and logs it automatically at zero (it doesn't go past the target, so later sets stay fresh).
- **Runs/sprints**: enter miles/minutes or use the run timer.
- **Rest** timer between sets (per-family seconds, +15 s button), with sound, vibration and confetti on logs and level-ups.
- Logging the **last set (or skipping the last exercise) ends the workout automatically**: cooldown if stretches are on, else the summary.
- The workout can be minimized, paused, ended early or cancelled from the ⋯ menu.

### Time tracking (pauses and breaks)

Workout time only counts active time:

- **Manual pause** freezes every clock; on resume all start times shift forward by the paused span.
- **Closing the tab/app** pauses immediately (with `sendBeacon` so the server hears it).
- **Idle auto-pause**: 20 min (`IDLE`) with no activity (no tap/save, logged set, or running rest/hold/stretch timer) pauses the workout, backdated to the last activity, so falling asleep mid-workout doesn't count. Run timers are exempt.
- **Reopening** a crashed/closed workout pauses it at the last moment it was known alive.
- **Retro-trim**: gaps over 20 min between start, logged sets and end are cut from both running and finished sessions.

## Tabs

- **today**: streak chip and today's day card: body heat map, exercise list, stretch toggle and start. Shows a **time estimate** for the day (average of the last 3 sessions of that day, otherwise a rough guess from sets × rest) and for each exercise (your usual gap between its sets × sets). Up-next strip; tapping a day (or **☰ full list**) opens its summary: every exercise with exact target at your level, stretches, and **start guided** for the next one. Tapping the logo returns here.
- **grow**: built as an overview with drill-downs, so nothing shows until you ask for it.
  - Overview: streak hero, lifetime totals, **per workout** averages (time / sets / reps / hold) with trend vs earlier sessions. Tapping one switches the per-workout chart. Then road to legend (closest 5, expandable) and an 18-week consistency calendar.
  - **Explore** lenses: *days* (tile per day type), *muscles* (30-day heat body + ranking, untrained list), *moves* (every ladder, filter by category, sort by progress / trained / recent / a–z), *runs* (if any).
  - Tapping anything opens a stats sheet: a **day** (sessions, averages, reps/time per session, each exercise's levels gained on that day), a **muscle** (weekly sets, ladders that train it), or an **exercise** (ladder position, % to legend, best-set and volume charts, level-up history).
- **library**: the whole database. Search, filter by muscle (tap the body) or category, sort, and switch between *days* (each day's exercises in cycle order), *ladders* (one row per family, with current move, legend move and progress) and *moves* (every distinct move, with done / current / locked status). Tap to open a move, then step through the ladder with ‹ prev / next ›. Any level can be set as yours.
- **stretch**: browse all stretches by area or muscle.

## Demos

Each move's how-to shows, in order of preference: an animated **ExerciseDB gif** (hotlinked from `static.exercisedb.dev`), else the 2-frame **photo flip** from `img/`, else a link to YouTube. A gif that fails to load falls back to the photo. Every how-to also links to YouTube demos.

## Editing safely

- Change content only in `data.js`; follow the rules in its header comment.
- When adding a move to an existing family, also add its steps to `PROG` (one entry per move, in order); a family's `PROG` must have as many entries as its `lv`.
- Changing `CYCLE` length shifts everyone's position (position = count % length). Changing which families a day trains is always safe.
- `backend.gs` changes need a redeploy (Deploy → Manage deployments → edit → new version) to take effect.

## Run locally

Any static server, e.g. `python3 -m http.server -d tools/workout`. Set `API_URL = ''` for local mode.
