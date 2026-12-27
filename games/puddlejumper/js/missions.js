// flying missions as data. each step: say (gus), goal (hud), tick -> progress 0..1. strict = "prove it" (checkride-size tolerances, no hints)
import { tele, D2R, FT, KT, newState, papi } from './fdm.js';
const near = (v, t, tol) => Math.abs(v - t) <= tol;
const hold = (sec, ok) => ({ init: m => m.v.h = 0, tick: (m, dt) => { m.v.h = Math.max(0, m.v.h + (ok(m.t, m) ? dt : -dt * .7)); return m.v.h / sec; } });
const air = (ft, kt, o = {}) => newState({ y: ft / FT, V: kt / KT, ...o });

export function gatePath(n, turn, dy, start) {            // rings that snake ahead of the plane
  const g = []; let { x, y, z } = start, h = 0;
  for (let i = 0; i < n; i++) {
    h += i ? turn[i % turn.length] * D2R : 0; x += Math.sin(h) * 750; z -= Math.cos(h) * 750; y += dy[i % dy.length];
    g.push({ x, y, z, h });
  }
  return g;
}
const gates = r => ({
  tick(m) {
    const g = m.gates[m.gi]; if (!g) return 1;
    const dx = m.s.x - g.x, dy = m.s.y - g.y, dz = m.s.z - g.z, past = dx * Math.sin(g.h) - dz * Math.cos(g.h);
    if (past > 0) { if (Math.hypot(dx, dy, dz) < r + 12) m.ok('ring'); else m.slip('missed a ring', 'stick'); m.gi++; }
    return m.gi / m.gates.length;
  }
});
const steep = (dir, S) => ({
  goal: `45° ${dir > 0 ? 'right' : 'left'} bank, all the way around`,
  init(m) { m.v.turn = 0; m.v.last = m.s.psi; m.v.alt = m.t.ft; m.v.h0 = m.s.psi; m.v.bad = 0; },
  tick(m, dt) {
    const d = m.s.psi - m.v.last; m.v.last = m.s.psi;
    const b = m.t.bank * dir, inBank = near(b, 45, S ? 5 : 12);
    if (b > 20) m.v.turn += d * dir;
    if (m.v.turn > .5 && m.v.turn < 5.7) { m.v.bad += inBank ? 0 : dt; if (m.v.bad > 3) { m.v.bad = 0; m.slip('bank wandered from 45°', 'turns'); } }
    if (!near(m.t.ft, m.v.alt, S ? 100 : 150)) { m.slip('altitude slid off', 'turns'); m.v.alt = m.t.ft; }
    return Math.min(.97, m.v.turn / (Math.PI * 2)) + (m.v.turn > 6.0 && Math.abs(m.t.bank) < 8 ? 1 : 0);
  }
});
// power-on version: full power, nose way up, like climbing out too steep
const powerStall = S => [
  { say: 'Now the sneaky kind: full power, like climbing out too steep. Raise the nose and keep raising it.', goal: 'full power, pull until she lets go', tick: m => m.s.thr < .85 ? 0 : m.s.stalled ? 1 : Math.min(.9, m.t.aoa / 16) },
  stallSteps(S)[2]];
const stallSteps = S => [
  { say: 'Throttle to idle. Hold her level as she slows... keep raising the nose.', goal: 'idle power, hold altitude, let her slow', tick: m => m.s.thr < .1 ? (m.t.kt < 62 ? 1 : (85 - m.t.kt) / 23) : 0 },
  { say: 'Keep pulling. Hear the horn? The wing is running out of angle...', goal: 'pull until she stalls', init: m => m.v.top = m.t.ft,
    tick: m => { m.v.top = Math.max(m.v.top, m.t.ft); return m.s.stalled ? 1 : Math.min(.9, m.t.aoa / 16); } },
  { say: 'STALL! Push! Lower the nose, wings level, full power!', goal: 'nose down → full power → fly away', init: m => { m.v.low = m.t.ft; m.v.top = m.t.ft; },
    tick: m => { m.v.low = Math.min(m.v.low, m.t.ft); const ok = m.t.aoa < 11 && m.s.thr > .85 && m.t.fpm > 0 && m.t.kt > 55;
      if (ok) { const lost = m.v.top - m.v.low; m.note = `lost only ${Math.round(lost)} ft`; if (lost > (S ? 300 : 500)) m.slip(`lost ${Math.round(lost)} ft`, 'stall'); return 1; }
      return Math.min(.9, m.t.kt / 70 * (m.t.aoa < 14 ? 1 : .4)); } },
];
const landSteps = S => [
  { say: S ? 'Your airplane. Put her on 36.' : 'Two red, two white: just right. All red? Too low. All white? Too high. Flaps out!', goal: 'flaps out, ride the lights, 65 knots',
    init: m => { m.v.off = 0; m.target = { x: 0, y: 4, z: 330 }; },
    tick(m, dt) {
      if (m.s.z < 700 || m.s.ground || m.s.y < 12) return 1;
      const p = papi(m.s), ok = p > 0 && p < 4 && near(m.t.kt, 65, S ? 8 : 12);
      m.v.off += ok ? 0 : dt; if (m.v.off > (S ? 12 : 22)) { m.v.off = 0; m.slip('approach wasn\'t steady', 'landing'); }
      return Math.min(.95, (3600 - m.s.z) / 2900);
    } },
  { say: 'Over the grass: power off, then raise the nose a little and let her float down.', goal: 'power off, gently raise the nose, touch softly',
    tick(m) {
      if (!m.s.ground) return m.s.z < -480 ? (m.s.crashed = 'long', 0) : .4;
      const t = m.s.touch; m.note = `touched at ${Math.round(t.fpm)} ft/min`;
      if (!t.on) m.slip('missed the pavement', 'landing');
      if (t.fpm > (S ? 350 : 500)) m.slip('ooh, firm one', 'landing');
      return 1;
    } },
  { say: 'Down! Hold the brakes and steer straight.', goal: 'brake to a stop', tick: m => { m.target = null; return m.s.V < 1.5 ? 1 : .5; } },
];
const takeoffSteps = S => [
  { say: 'Full power. Steer down the middle.', goal: 'throttle all the way up', tick: m => Math.min(m.s.thr / .95, 1) },
  { say: 'At 55 knots, ease the nose up. Don\'t yank her off.', goal: '55 knots → raise the nose', tick(m) {
    if (Math.abs(m.s.x) > 14 && m.s.ground && !m.v.off) { m.v.off = 1; m.slip('off the pavement', 'takeoff'); }
    return m.s.ground ? Math.min(.95, m.t.kt / 60) : m.t.ft > 25 ? 1 : .96; } },
  { say: 'Nose sets speed now. 74 knots gives the most height per minute.', goal: 'climb at 74 knots', ...hold(S ? 12 : 8, t => near(t.kt, 74, S ? 7 : 10) && t.fpm > 200) },
];
const level = (ft, kt, sec, S, say) => ({ say, goal: `${ft} ft at ${kt} knots`, ...hold(sec, t => near(t.ft, ft, S ? 100 : 150) && near(t.kt, kt, S ? 6 : 9)) });

export const MISSIONS = {
  stick: S => { const s = air(1500, 95, { z: 2800 }); return { s, eq: 'lift', arrows: !S,
    gates: gatePath(S ? 9 : 6, S ? [0, 32, -36, -30, 34] : [0, 18, -24, 22, -18], S ? [0, 25, -25, 20] : [10, 15, -10, -12], { x: 0, y: s.y, z: s.z }),
    steps: [{ say: 'She goes where the nose goes. Tilt to turn, ease back to climb. Follow the rings!', goal: 'fly through the rings', ...gates(S ? 36 : 50) }] }; },
  power: S => ({ s: air(2000, 85, { z: 2500 }), eq: 'lift', arrows: !S, steps: [
    level(2000, 100, S ? 10 : 6, S, 'More power wants to climb. Nudge the nose down and stay level.'),
    level(2000, 65, S ? 10 : 6, S, 'Now slow down, same height. Less speed, so the wing needs more... what?'),
    level(2000, 95, S ? 8 : 5, S, 'See how high the nose was? Slow = big angle. Speed back up!')] }),
  takeoff: S => ({ s: newState({ ground: true, y: 0, z: 470, V: 0, thr: 0, th: 0 }), eq: 'climb', arrows: false,
    steps: [...takeoffSteps(S), { say: 'Look at you! Keep going.', goal: 'reach 800 ft', tick: m => m.t.ft / 800 }] }),
  stall: S => ({ s: air(3000, 85, { z: 2000 }), eq: 'aoa', arrows: !S, steps: [...stallSteps(S), { say: 'Again, and lose less height this time.', goal: 'level off, settle down', ...hold(3, t => Math.abs(t.fpm) < 500 && t.kt > 70) }, ...powerStall(S)] }),
  turns: S => ({ s: air(2000, 100, { thr: .68 }), eq: 'turn', arrows: !S, steps: [
    { say: 'Tilt her to 45° and hold. Lift is leaning sideways now, so you need extra: ease back, add a touch of power.', ...steep(-1, S) },
    { say: 'Lovely. Other way!', ...steep(1, S) }] }),
  glide: S => ({ s: air(S ? 1700 : 2100, 85, { z: S ? 4600 : 4300, x: S ? 900 : 0, thr: 0, engine: false }), eq: 'glide', arrows: false, dead: true, steps: [
    { say: 'Engine quit! First: 66 knots, her best glide. Don\'t stretch it.', goal: 'pitch for 66 knots', ...hold(5, t => near(t.kt, 66, S ? 6 : 9)) },
    { say: 'Now pick a spot. Runway\'s right there. Flaps only once you\'re sure you\'ll make it.', goal: 'glide to the island and land', init: m => m.target = { x: 0, y: 4, z: 330 },
      tick(m) { if (!m.s.ground) return Math.min(.9, (4600 - m.s.z) / 4600);
        m.note = m.s.touch.on ? 'right on the runway!' : 'safe in a field'; if (S && !m.s.touch.on) m.slip('missed the runway', 'glide'); return 1; } },
    { say: 'Everybody\'s fine. Brakes!', goal: 'stop', tick: m => m.s.V < 1.5 ? 1 : .5 }] }),
  landing: S => ({ s: air(570, 75, { z: 3600, thr: .3, x: S ? 180 : 0 }), eq: 'land', arrows: false, steps: landSteps(S) }),
  slow: S => ({ s: air(2500, 80, { z: 2500, thr: .45 }), eq: 'aoa', arrows: !S, steps: [
    { say: 'Slow her to 55, same height. Nose up bit by bit, then power to stop the sink.', goal: '2500 ft at 55 knots', ...hold(S ? 12 : 7, t => near(t.ft, 2500, S ? 100 : 170) && t.kt > 51 && t.kt < (S ? 62 : 66)) },
    { say: 'Feel how mushy? Now a gentle turn. Too much bank and she quits.', goal: 'turn right to 090 at 55 knots', init: m => m.v.b = 0,
      tick(m, dt) { if (m.t.kt > 70) { m.v.b += dt; if (m.v.b > 3) { m.v.b = 0; m.slip('sped up', 'slow'); } } if (!near(m.t.ft, 2500, S ? 150 : 250)) { m.v.b += dt; if (m.v.b > 3) { m.v.b = 0; m.slip('height wandered', 'slow'); } }
        return near(m.t.hdg, 90, 10) && Math.abs(m.t.bank) < 6 ? 1 : Math.min(.95, m.t.hdg / 90); } },
    { say: 'Good. Power up, nose down, back to normal.', goal: '2500 ft at 90 knots', ...hold(4, t => near(t.ft, 2500, S ? 120 : 200) && near(t.kt, 90, 12)) }] }),
  goaround: S => ({ s: air(400, 66, { z: 2650, flaps: 3, thr: .42, gam: -.05 }), eq: 'climb', arrows: false, steps: [
    { say: 'Nice and steady. Looking good...', goal: 'fly the approach', tick: m => m.t.ft < (S ? 60 : 95) ? 1 : (400 - m.t.ft) / 300 },
    { say: 'COW ON THE RUNWAY! Full power, nose up a bit, go!', goal: 'full power → climb', init: m => { m.v.c = 0; m.events.push(['cow']); },
      tick(m, dt) { m.v.c += dt; if (m.v.c > (S ? 3 : 5) && m.s.thr < .9 && !m.v.late) { m.v.late = 1; m.slip('waited too long', 'goaround'); } if (m.s.ground) m.slip('touched down', 'goaround'), m.v.c = -99; if (m.s.flaps === 0 && m.t.kt < 65 && !m.v.dump) { m.v.dump = 1; m.slip('dumped the flaps', 'goaround'); } return m.s.thr > .9 && m.t.fpm > 200 ? 1 : .4; } },
    { say: 'Climbing! Now flaps up, one notch at a time.', goal: 'flaps to 0°, climb to 700 ft', tick(m) { return m.s.flaps > 0 ? .3 : m.t.ft / 700; } }] }),
  circle: S => { const T = { x: 1300, y: 25, z: 900 }, R = 600; return { s: air(900, 90, { x: T.x - R, z: T.z, thr: .6, wind: [S ? 9 : 6.5, 0] }), eq: 'turn', arrows: false, pole: { ...T, r: R }, steps: [
    { say: 'Wind from the left. Keep the tree the same distance off your right wing, all the way around.', goal: 'circle the tree, follow the ring', init: m => { m.v.ang = 0; m.v.la = Math.atan2(m.s.x - T.x, -(m.s.z - T.z)); m.v.bad = 0; },
      tick(m, dt) { const a = Math.atan2(m.s.x - T.x, -(m.s.z - T.z)); let d = a - m.v.la; d = Math.atan2(Math.sin(d), Math.cos(d)); m.v.la = a; m.v.ang += d; const e = Math.hypot(m.s.x - T.x, m.s.z - T.z) - R, tol = S ? 110 : 170;
        if (Math.abs(e) > tol || !near(m.t.ft, 900, S ? 100 : 170)) { m.v.bad += dt; if (m.v.bad > 5) { m.v.bad = 0; m.slip(Math.abs(e) > tol ? (e > 0 ? 'drifted out' : 'drifted in') : 'height wandered', 'circle'); } } return m.v.ang / 6.2; } }] }; },
  hood: S => { const att = (m, phi, gam, V) => { m.s.phi = phi * D2R; m.s.gam = gam * D2R; m.s.th = m.s.gam + .03; m.s.V = V; m.events.push(['jolt']); }; return { s: air(3000, 95, { thr: .62 }), eq: null, arrows: false, fog: true, steps: [
    { say: 'Gone! Nothing but white. Small moves. Wings level, trust the gauges.', goal: 'hold 3000 ft, heading 360', ...hold(S ? 12 : 7, t => near(t.ft, 3000, 200) && Math.cos(t.hdg * D2R) > .966) },
    { say: 'Gentle turn right to 090. Peek at every gauge, not just one.', goal: 'turn to heading 090', ...hold(3, t => near(t.hdg, 90, S ? 10 : 15) && Math.abs(t.bank) < 8) },
    { say: 'Climb to 3,300 and stop there.', goal: 'climb to 3300 ft', ...hold(3, t => near(t.ft, 3300, S ? 100 : 160)) },
    { say: 'I closed my eyes and... oops. We\'re diving! Power back, wings level, THEN ease up.', goal: 'power idle → wings level → ease up', init: m => { att(m, 52, -14, 62); m.v.of = 0; }, tick(m) { if (m.t.kt > 150 && !m.v.of) { m.v.of = 1; m.slip('went too fast', 'hood'); } return Math.abs(m.t.bank) < 10 && m.t.fpm > -400 && m.t.kt < 135 ? 1 : .4; } },
    { say: 'Now the other way: nose way up, slowing! Full power, nose down, level.', goal: 'full power → nose down → wings level', init: m => att(m, -32, 22, 36), tick: m => Math.abs(m.t.bank) < 10 && Math.abs(m.t.fpm) < 700 && m.t.kt > 65 ? 1 : .4 },
    { say: 'Best trick of all: turn around, go back where it was clear.', goal: 'turn to heading 270', ...hold(2, t => near(t.hdg, 270, 14) && Math.abs(t.bank) < 10) }] }; },
  dive: S => ({ s: air(5000, 100, { z: 1500, thr: .65 }), eq: 'turn', arrows: false, steps: [
    { say: 'Smoke! Power idle, bank 30 to 45, nose down. Stay out of the yellow arc!', goal: 'get to 1500 ft, fast', init: m => { m.v.t = 0; m.v.f = 0; m.v.b = 0; },
      tick(m, dt) { m.v.t += dt; m.v.f += m.t.kt > 130 ? dt : 0; if (m.v.f > 3) { m.v.f = 0; m.slip('into the yellow arc', 'dive'); } const b = Math.abs(m.t.bank); m.v.b += m.v.t > 6 && m.t.ft > 2000 && (b < 22 || b > 52) ? dt : 0; if (m.v.b > 6) { m.v.b = 0; m.slip('keep 30 to 45° of bank', 'dive'); }
        if (m.v.t > (S ? 130 : 170) && !m.v.sl) { m.v.sl = 1; m.slip('too slow getting down', 'dive'); } return m.t.ft < 1750 ? 1 : (5000 - m.t.ft) / 3400; } },
    { say: 'Level off now. Power back up.', goal: 'level at 1500 ft', ...hold(3, t => near(t.ft, 1500, S ? 150 : 250) && Math.abs(t.fpm) < 500 && Math.abs(t.bank) < 12) }] }),
  checkride: () => { const S = true; return { s: newState({ ground: true, y: 0, z: 470, V: 0, thr: 0, th: 0 }), eq: null, arrows: false, steps: [
    ...takeoffSteps(S), { say: 'Take us up to two thousand.', goal: 'climb to 2000 ft', tick: m => m.t.ft / 1950 },
    level(2000, 95, 6, S, 'Level off and settle.'), { say: 'Steep turn to the left, please.', ...steep(-1, S) },
    { say: 'Now climb for the stall. Height is safety.', goal: 'climb to 3000 ft', tick: m => m.t.ft / 2950 }, ...stallSteps(S),
    { say: 'Nice. Take us home. Follow the arrow to the big ring.', goal: 'fly to the ring south of the runway, heading north',
      init: m => { m.gates = [{ x: 0, y: 190, z: 4000, h: 0 }]; m.gi = 0; m.target = m.gates[0]; },
      tick: m => { const g = m.gates[0], d = Math.hypot(m.s.x - g.x, m.s.z - g.z); const ok = d < 160 && m.t.ft < 1100 && Math.cos(m.s.psi) > .8; if (ok) m.gi = 1; return ok ? 1 : Math.max(0, .9 - d / 12000); } },
    ...landSteps(S)] }; },
};
export function start(id, strict) {
  const d = MISSIONS[id](strict);
  const m = { id, strict, ...d, i: 0, gi: 0, gates: d.gates || [], v: {}, slips: [], events: [], time: 0, note: '', done: false, p: 0, target: null };
  m.t = tele(m.s);
  m.slip = (text, skill) => { m.slips.push({ text, skill }); m.events.push(['slip', text]); };
  m.ok = k => m.events.push([k]);
  m.begin = () => { const st = m.steps[m.i]; st.init && st.init(m); m.events.push(['step', st]); };
  m.begin(); return m;
}
export function tickMission(m, dt) {
  if (m.done) return;
  m.time += dt; m.t = tele(m.s);
  if (m.s.crashed) { m.done = true; m.failed = m.s.crashed; m.slips.push({ text: 'crash', skill: 'landing' }); return; }
  if (m.s.stalled && !m.v.st && !['stall'].includes(m.id) && !(m.id === 'hood' && /nose down/.test(m.steps[m.i].goal)) && !(m.id === 'checkride' && /stall|fly away/.test(m.steps[m.i].goal))) m.slip('stalled!', 'stall');
  m.v.st = m.s.stalled;
  m.p = m.steps[m.i].tick(m, dt);
  if (m.s.crashed) return;
  if (m.p >= 1) { m.i++; if (m.i >= m.steps.length) m.done = true; else { m.events.push(['good']); m.begin(); } }
}
export const score = m => m.failed ? .2 : Math.max(.3, 1 - m.slips.length * (m.strict ? .17 : .12));
