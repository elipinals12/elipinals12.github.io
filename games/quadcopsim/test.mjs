// bots race every map, outrun cops, and the flight model gets checked. run: node test.mjs (needs node 20.6+, grabs three.js once)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { register } from 'node:module';
const f = path.join(os.tmpdir(), 'three-0.160.0.mjs');
if (!fs.existsSync(f)) { const r = await fetch('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'); if (!r.ok) throw Error('three.js download failed'); fs.writeFileSync(f, await r.text()); }
register('data:text/javascript,' + encodeURIComponent(`export const resolve=(s,c,n)=>s==='three'?{url:${JSON.stringify(pathToFileURL(f).href)},shortCircuit:true}:/quadcopsim\\/js\\/.*\\.js$/.test(new URL(s,c.parentURL).href)?{url:new URL(s,c.parentURL).href,format:'module',shortCircuit:true}:n(s,c)`));
const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ addColorStop() {} }) }); globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
const THREE = await import('three'), { Sim, DIFF, FOOT, hoverThr } = await import('./js/sim.js'), { makeWorld, MAPS } = await import('./js/world.js'), { makeCops, cap } = await import('./js/cops.js'), { DRONES, tune, buildDrone, payout, mult, levelOf, xpFor } = await import('./js/drones.js'), { makeCoins } = await import('./js/coins.js');
let bad = 0; const check = (ok, t) => { if (!ok) { bad++; console.log('FAIL', t); } else console.log('ok  ', t); };
const DT = 1 / 120, V = THREE.Vector3, air = { contacts: () => [] }, st = o => ({ t: 0, y: 0, p: 0, r: 0, thr: 0, ...o });
const fly = (diff, s, secs, sim, w = air) => { if (!sim) { sim = new Sim; sim.d = DIFF[diff]; sim.reset(new V(0, 50, 0), 0, true); } for (let i = 0; i < secs / DT; i++) sim.step(DT, s, w); return sim; };
const floor = { contacts: p => p.y < FOOT ? [{ n: new V(0, 1, 0), depth: FOOT - p.y }] : [] };

{ let s = fly('easy', st({ p: 1 }), 3); check(s.vel.z < -7 && Math.abs(s.vel.x) < .1, 'pitch up arrow flies toward the nose'); s = fly('easy', st(), 3, s); check(s.vel.length() < .2, 'easy brakes itself');
  s = fly('easy', st({ r: 1 }), 2); check(s.vel.x > 5, 'roll right goes right'); s = fly('easy', st({ y: 1 }), .5); check(s.yaw() < -.3, 'yaw right turns clockwise'); s = fly('easy', st({ t: 1 }), 2); check(s.vel.y > 3, 'climb climbs'); }
for (const d of ['medium', 'hard']) check(Math.abs(fly(d, st({ thr: hoverThr(DIFF[d]) }), 3).vel.y) < .2, d + ' hover throttle hovers');
{ let s = fly('medium', st({ p: 1, thr: .6 }), 1); s = fly('medium', st({ thr: .6 }), 1, s); check(s.up().y > .99 && s.vel.length() > 2, 'medium levels but keeps drifting'); s = fly('hard', st({ r: 1, thr: .4 }), .25); const u = s.up().y; s = fly('hard', st({ thr: .4 }), 1, s); check(u < .8 && s.up().y < .8, 'hard keeps its tilt'); }
{ const drop = h => { const s = new Sim; s.d = DIFF.medium; s.reset(new V(0, h, 0), 0, true); return fly('medium', st(), 3, s, floor); }; check(drop(8).crashed, 'a hard drop crashes'); const s = drop(.5); check(!s.crashed && s.grounded, 'a soft drop lands'); }

{ let old = 0; for (const [k, d] of Object.entries(DRONES)) { // each drone hovers, tops out in line with its speed, lands without breaking
    const go = (diff, s, secs) => { const m = new Sim; m.size = d.size; m.d = tune(diff, k); m.reset(new V(0, 200, 0), 0, true); return fly(diff, s, secs, m); }, v = go('easy', st({ p: 1 }), 8).vel.length(), m = tune('medium', k), h = Math.abs(go('medium', st({ thr: hoverThr(m) }), 3).vel.y);
    const l = new Sim; l.size = d.size; l.d = m; l.reset(new V(0, .5 + FOOT * d.size, 0), 0, true); const g = { contacts: (p, n, r, f) => p.y < f ? [{ n: new V(0, 1, 0), depth: f - p.y }] : [] }; fly('medium', st(), 2, l, g);
    check(Math.abs(v - 9 * d.speed) < 1.6 && h < .2 && l.grounded && d.cost >= old && buildDrone(k).props.length >= 4, `${d.name}: ${(v * 3.6).toFixed(0)} km/h on easy, hovers, lands`); old = d.cost; }
  check(payout(0, 0, 'easy', 0) === 0 && payout(100, 10, 'easy', 0) > payout(150, 0, 'easy', 0) && mult(999) === 3 && levelOf(xpFor(7)) === 7 && levelOf(xpFor(7) - 1) === 6, 'coins boost pay, levels line up'); }

const scene = new THREE.Scene, world = makeWorld(scene);
const only = process.argv.slice(2); // node test.mjs city woods = just those
for (const id in MAPS) {
  if (only.length && !only.includes(id)) continue;
  for (const d in DIFF) { world.build(id, DIFF[d], true); const s = world.start.clone(); s.y += FOOT; world.focus(s); check(world.gates.every(g => !world.blocked(g.c, world.nearOf(g.c), 1)) && !world.blocked(s.clone().setY(s.y + 2)), `${id} ${d}: pad and ${world.gates.length} gates are clear`); }
  world.build(id, DIFF.easy, true); const sim = new Sim; sim.d = DIFF.easy; sim.reset(world.start.clone().setY(world.start.y + FOOT), world.yaw, false);
  let gi = 0, stage = 0, t = 0, crashes = 0; const q = new V, last = new V;
  for (; t < 500 && gi < world.gates.length && !crashes; t += DT) { // line up in front of the gate, then go through
    const G = world.gates[gi], p = sim.pos, A = G.c.clone().addScaledVector(G.n, -11); if (!stage && p.distanceTo(A) < 3) stage = 1; const T = stage ? G.c.clone().addScaledVector(G.n, 8) : A, dx = T.x - p.x, dz = T.z - p.z, h = Math.hypot(dx, dz); let need = T.y;
    if (!stage && h > 14) for (let i = 2; i < h && i < 30; i += 4) need = Math.max(need, (id === 'canyon' ? world.ground(p.x + dx / h * i, p.z + dz / h * i) : world.surface(q.set(p.x + dx / h * i, 500, p.z + dz / h * i))) + 3.5);
    let a = Math.atan2(-dx, -dz) - sim.yaw(); a = Math.atan2(Math.sin(a), Math.cos(a)); const e = need - p.y; last.copy(p); world.focus(p);
    if (sim.step(DT, st({ y: Math.max(-1, Math.min(1, -a * 3)), t: Math.max(-1, Math.min(1, e)), p: Math.abs(a) < .25 && Math.abs(e) < 2.5 ? (stage ? 1 : Math.min(1, h / 12)) : 0 }), world)) crashes++;
    const b0 = last.sub(G.c).dot(G.n), b1 = p.clone().sub(G.c).dot(G.n); if (b0 * b1 <= 0 && p.distanceTo(G.c) < G.R) { gi++; stage = 0; }
  }
  check(gi === world.gates.length, `${id}: bot finishes the race (${gi}/${world.gates.length}, ${t.toFixed(0)} s)`);

  const gold = makeCoins(new THREE.Scene, world); gold.build('race'); const inRace = gold.list.length; gold.build('free'); check(inRace >= world.gates.length && gold.list.length > 40 && gold.list.every(c => !world.blocked(c.p, world.nearOf(c.p), 1)), `${id}: ${inRace} race coins, ${gold.list.length} loose ones, none buried`);
  world.build(id, DIFF.easy, false); const cops = makeCops(scene, world), seen = new Set; cops.clear(); sim.reset(world.start.clone().setY(world.start.y + 9), 0, true); let most = 0, early = 0, hits = 0, nan = 0;
  for (t = 0; t < 130; t += 1 / 60) { world.focus(sim.pos); cops.update(1 / 60, t, sim, 'easy', { hit: () => { hits++; return true; }, kill() {} }); cops.list.forEach(c => { seen.add(c.type); if (!isFinite(c.pos.lengthSq() + c.v.lengthSq())) nan++; }); most = Math.max(most, cops.list.length); if (t < 15) early = most; }
  check(!nan && hits > 0 && early <= cap(15) && most > early && most <= 14 && seen.size >= 4, `${id}: cops ramp ${early} to ${most}, types ${[...seen].join(' ')}`); cops.clear();
}
console.log(bad ? bad + ' failed' : 'all good'); process.exit(bad ? 1 : 0);
