// the hangar: what you can fly, and how it changes the flight model
import * as THREE from 'three';
import { makeDrone } from './world.js';
import { DIFF } from './sim.js';
// size 1 = 5 inch quad. tough = how hard you can hit things. all others are multipliers too, except hull
export const DRONES = {
  whoop:   { name: 'Tiny whoop', cost: 0,     size: .6,  speed: .9,  turn: 1.25, hull: 3,  tough: 1,    paint: 0x27c4d9, blurb: 'Palm sized, ducted, forgiving.' },
  five:    { name: 'Freestyle 5"', cost: 300, size: 1,   speed: 1.05, turn: 1.1, hull: 4,  tough: 1.1,  paint: 0xff5a14, blurb: 'The classic do-everything quad.' },
  racer:   { name: 'Racer',      cost: 1000,  size: .9,  speed: 1.3, turn: 1.4,  hull: 3,  tough: 1.1,  paint: 0xffd21f, blurb: 'Light and quick. Do not hit things.' },
  cine:    { name: 'Cinelifter', cost: 2200,  size: 1.7, speed: 1.15, turn: .9,  hull: 6,  tough: 1.5,  paint: 0x8a5cf0, blurb: 'Hauls a real camera. Shrugs off trees.' },
  jet:     { name: 'Jet quad',   cost: 5000,  size: 1.4, speed: 1.65, turn: 1.15, hull: 5, tough: 1.4,  paint: 0xe0263c, blurb: 'Someone bolted turbines to it.' },
  cargo:   { name: 'Cargo X8',   cost: 9000,  size: 2.6, speed: 1.3, turn: .85,  hull: 9,  tough: 2,    paint: 0x3f9a5a, blurb: 'Eight props and a crate. A flying brick.' },
  manned:  { name: 'Sky rider',  cost: 18000, size: 3.6, speed: 1.6, turn: 1,    hull: 12, tough: 2.4,  paint: 0xf2f5f8, blurb: 'Human sized, because you are sitting in it.' },
};
export function tune(diff, id, chase) {
  const b = DIFF[diff], d = DRONES[id], o = { ...b, hit: b.hit * d.tough, yaw: b.yaw * Math.sqrt(d.turn), turn: d.turn, drag: 1 / (d.speed * d.speed) };
  if (b.gps) { o.vmax = (chase ? 14 : 9) * d.speed; o.climb = (chase ? 7 : 4) * d.speed; o.tilt = Math.min(48, (chase ? 34 : 24) + Math.max(0, d.speed - 1) * 20); } else { o.twr = b.twr * Math.sqrt(d.speed); if (b.rate) o.rate = b.rate * Math.sqrt(d.turn); }
  return o;
}
// pilot level from everything ever earned. each level pays 5% more
export const levelOf = xp => 1 + Math.floor(Math.sqrt(xp / 120)), xpFor = l => 120 * (l - 1) ** 2, bonus = l => 1 + .05 * (l - 1);
export const PAY = { easy: 1, medium: 1.6, hard: 2.5 }, COIN = 5, mult = n => Math.min(3, 1 + n * .04);
export const payout = (base, coins, diff, xp) => Math.round((base + coins * COIN) * mult(coins) * PAY[diff] * bonus(levelOf(xp)));

export function buildDrone(id) {
  const d = DRONES[id], g = makeDrone(d.paint), L = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o }), add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
  const paint = L(d.paint, { emissive: d.paint, emissiveIntensity: .15 }), blk = L(0x1e262e), box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cor = f => [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => f(x * .3, z * .3, x, z));
  if (id === 'whoop') { cor((x, z) => add(new THREE.CylinderGeometry(.225, .21, .1, 24, 1, true), L(d.paint, { side: THREE.DoubleSide }), x, .08, z)); add(new THREE.SphereGeometry(.13, 16, 10, 0, 6.3, 0, 1.6), paint, 0, .05, 0); }
  if (id === 'racer') { add(new THREE.ConeGeometry(.09, .42, 4), paint, 0, .06, -.3, -Math.PI / 2, Math.PI / 4); add(box(.02, .16, .16), paint, 0, .15, .2); cor((x, z) => add(box(.05, .1, .12), paint, x, 0, z)); }
  if (id === 'cine') { add(new THREE.SphereGeometry(.1, 16, 12), blk, 0, -.14, -.16); add(new THREE.CylinderGeometry(.05, .06, .09, 14), L(0x7fb7e6), 0, -.14, -.27, Math.PI / 2); add(box(.16, .1, .3), blk, 0, .14, .03); for (const x of [-.17, .17]) { add(box(.02, .02, .5), blk, x, -.2, 0); add(box(.02, .2, .02), blk, x * .8, -.1, .12); add(box(.02, .2, .02), blk, x * .8, -.1, -.12); } }
  if (id === 'jet') { for (const x of [-.14, .14]) { add(new THREE.CylinderGeometry(.075, .06, .44, 16), L(0xb9c4cd), x, .04, .16, Math.PI / 2); add(new THREE.ConeGeometry(.05, .3, 12), new THREE.MeshBasicMaterial({ color: 0x59b8ff, transparent: true, opacity: .8 }), x, .04, .52, Math.PI / 2); add(new THREE.CylinderGeometry(.06, .06, .02, 16), new THREE.MeshBasicMaterial({ color: 0xffb14a }), x, .04, .385, Math.PI / 2); add(box(.02, .16, .16), paint, x * 1.3, .16, .3, 0, 0, -x * 2); } add(new THREE.ConeGeometry(.1, .36, 16), paint, 0, .03, -.32, -Math.PI / 2); }
  if (id === 'cargo') { add(box(.34, .2, .4), L(0xb98a55), 0, -.13, 0); add(box(.35, .03, .05), paint, 0, -.13, -.1); add(box(.35, .21, .03), paint, 0, -.13, .1); cor((x, z, a, b) => { const p = new THREE.Group; p.position.set(x, -.06, z); p.dir = -a * b; const m = new THREE.Mesh(box(.38, .008, .035), paint); m.castShadow = true; p.add(m); p.disc = new THREE.Mesh(new THREE.CircleGeometry(.2, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide })); p.add(p.disc); g.add(p); g.props.push(p); }); }
  if (id === 'manned') { // seat, rider, roll bar
    const suit = L(0x2b62e0), skin = L(0xf2b98d); add(box(.2, .05, .2), blk, 0, .08, .06); add(box(.2, .22, .04), blk, 0, .18, .16, -.15); add(new THREE.CapsuleGeometry(.065, .13, 4, 10), suit, 0, .2, .08); add(new THREE.SphereGeometry(.06, 14, 10), paint, 0, .36, .07); add(box(.09, .035, .03), blk, 0, .36, .02); add(new THREE.SphereGeometry(.03, 8, 6), skin, 0, .305, .06);
    for (const x of [-.045, .045]) { add(box(.045, .045, .2), suit, x, .13, -.03); add(box(.04, .13, .04), suit, x, .07, -.13); add(box(.03, .03, .16), suit, x * 2, .22, -.01, .35); } add(new THREE.TorusGeometry(.17, .012, 8, 24, Math.PI), L(0x8b98a3), 0, .28, .16); add(box(.3, .1, .16), paint, 0, .06, -.24); for (const x of [-.2, .2]) add(box(.03, .03, .62), blk, x, -.12, 0);
  }
  g.scale.setScalar(d.size); return g;
}
