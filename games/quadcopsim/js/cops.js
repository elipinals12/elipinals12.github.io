// quad cops: bigger drones that hunt you. more, faster and tougher the longer you last
import * as THREE from 'three';
import { makeDrone } from './world.js';
import { clamp, RAD } from './sim.js';
const V = THREE.Vector3;
// size, speed vs REF, turning, hp, look-ahead secs, first star level, shot gap
export const TYPES = {
  patrol:      { size: 2,   v: .82, acc: 9,  hp: 1, see: .35, lvl: 1, c: 0xf2f5f8 },
  interceptor: { size: 1.7, v: 1.12, acc: 8, hp: 1, see: .55, lvl: 2, c: 0x2b62e0 },
  heavy:       { size: 3.6, v: .74, acc: 7,  hp: 3, see: .7,  lvl: 3, c: 0x2a323b },
  gunner:      { size: 2.4, v: .8,  acc: 9,  hp: 2, see: .7,  lvl: 4, c: 0x7a3fc4, gap: 3 },
  boss:        { size: 6,   v: .7,  acc: 7,  hp: 7, see: .9,  lvl: 6, c: 0x14181d, gap: 1.6 },
};
export const REF = { easy: 9.5, medium: 14, hard: 20 };
export const STAR = 20; // seconds per star
export const cap = t => Math.min(14, 2 + Math.floor(t / 12));

export function makeCops(scene, world) {
  const C = { list: [], shots: [], bits: [], near: 1e9, level: 1 };
  const red = new THREE.MeshBasicMaterial, blue = new THREE.MeshBasicMaterial, bar = new THREE.BoxGeometry(.09, .05, .07), proto = {};
  for (const k in TYPES) { const g = proto[k] = makeDrone(TYPES[k].c); [[red, -.05], [blue, .05]].forEach(([m, x]) => { const o = new THREE.Mesh(bar, m); o.position.set(x, .125, .02); g.add(o); }); }
  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, '#fff'); f.addColorStop(.25, 'rgba(255,255,255,.55)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const glow = [0xff1a1a, 0x2a6bff].map(color => new THREE.SpriteMaterial({ map: halo, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  for (const k in proto) glow.forEach((m, i) => { const o = new THREE.Sprite(m); o.position.set(i ? .08 : -.08, .15, .02); o.scale.setScalar(.85); proto[k].add(o); });
  const lamp = new THREE.PointLight(0xff0000, 0, 45, 1.4); scene.add(lamp); // nearest cop lights up the scenery
  const ball = new THREE.SphereGeometry(.35, 10, 8), ballM = new THREE.MeshBasicMaterial({ color: 0xffe14a }), chip = new THREE.BoxGeometry(.4, .4, .4), chipM = [0xff7a2a, 0xffd23f, 0x39434d].map(c => new THREE.MeshBasicMaterial({ color: c }));
  let wait = 0;
  const drop = (l, i) => { scene.remove(l[i].mesh); l.splice(i, 1); };
  C.clear = () => { for (const l of [C.list, C.shots, C.bits]) while (l.length) drop(l, 0); C.near = 1e9; C.level = 1; lamp.intensity = 0; wait = 2.5; };
  C.boom = (p, size) => { for (let i = 0; i < 9 + size * 3 && C.bits.length < 140; i++) { const mesh = new THREE.Mesh(chip, chipM[i % 3]); mesh.position.copy(p); mesh.scale.setScalar(.4 + Math.random() * size * .3); scene.add(mesh); C.bits.push({ mesh, v: new V().randomDirection().multiplyScalar(4 + Math.random() * 5 * Math.sqrt(size)), life: .6 + Math.random() * .6 }); } };
  C.add = (type, pos) => { const T = TYPES[type], src = proto[type], mesh = src.clone(); mesh.props = src.props.map(p => mesh.children[src.children.indexOf(p)]); mesh.scale.setScalar(T.size); mesh.position.copy(pos); scene.add(mesh); const c = { type, T, mesh, pos: mesh.position, v: new V, hp: T.hp, r: T.size * .42, near: [], scan: 0, gap: T.gap || 0, hurt: 0, yaw: 0 }; C.list.push(c); return c; };
  const spawn = (p, v) => {
    const open = Object.keys(TYPES).filter(k => TYPES[k].lvl <= C.level && !(k === 'boss' && C.list.some(c => c.type === k))), type = open[Math.floor(Math.random() ** .75 * open.length)];
    for (let i = 0; i < 8; i++) { const a = Math.random() * 6.283, r = 60 + Math.random() * 25, q = new V(p.x + v.x * 1.5 + Math.cos(a) * r, 0, p.z + v.z * 1.5 + Math.sin(a) * r), l = world.nearOf(q); q.y = 500; q.y = Math.max(world.surface(q, l) + 6 + TYPES[type].size, p.y + 4); if (!world.blocked(q, l)) return C.add(type, q); }
  };
  const des = new V, d = new V, probe = new V;

  // cb.hit(dir, dmg) you got rammed or shot, cb.kill(cop) one wrecked near you
  C.update = (dt, time, sim, diff, cb) => {
    const ref = REF[diff] * (1 + .04 * time / STAR), blink = (performance.now() / 200 | 0) % 2; glow[0].opacity = blink ? 1 : .06; glow[1].opacity = blink ? .06 : 1; lamp.color.set(blink ? 0xff2020 : 0x2f6bff); red.color.set(blink ? 0xff2020 : 0x400808); blue.color.set(blink ? 0x081040 : 0x3a7bff);
    C.level = Math.min(6, 1 + Math.floor(time / STAR)); C.near = 1e9;
    if ((wait -= dt) <= 0 && C.list.length < cap(time)) { spawn(sim.pos, sim.vel); wait = Math.max(.7, 3 - time / 45); }
    for (let i = C.list.length - 1; i >= 0; i--) {
      const c = C.list[i], T = c.T; d.copy(sim.pos).sub(c.pos); const dist = d.length(); if (dist < C.near) { C.near = dist; lamp.position.copy(c.pos); lamp.position.y += T.size * .3; } c.hurt -= dt;
      if (dist > 190) { drop(C.list, i); continue; }
      if ((c.scan -= dt) <= 0) { c.near = world.nearOf(c.pos); c.scan = .3; }
      des.copy(d).addScaledVector(sim.vel, Math.min(1.1, dist / ref * .6)).normalize(); // lead you
      probe.copy(c.pos).addScaledVector(c.v, T.see); if (world.blocked(probe, c.near, c.r)) des.y += 1.6;
      const floor = Math.max(world.ground(probe.x, probe.z), world.map.water ? 0 : -99) + c.r + .8; if (probe.y < floor) des.y += (floor - probe.y) * .6;
      for (const o of C.list) if (o !== c) { probe.copy(c.pos).sub(o.pos); const l = probe.length(), m = (c.r + o.r) * 1.7; if (l < m && l > .01) des.addScaledVector(probe, .7 / l); }
      des.normalize().multiplyScalar(ref * T.v).sub(c.v).clampLength(0, T.acc * ref / 12 * dt); c.v.add(des); c.pos.addScaledVector(c.v, dt);
      let slam = 0; for (const k of world.contacts(c.pos, c.near, c.r)) { const vn = c.v.dot(k.n); c.pos.addScaledVector(k.n, k.depth); if (vn < 0) { slam = Math.max(slam, -vn); c.v.addScaledVector(k.n, -vn * 1.5); } }
      for (const o of C.list) if (o !== c) { probe.copy(c.pos).sub(o.pos); const l = probe.length(); if (l < (c.r + o.r) * .8 && l > .01) { const vn = c.v.clone().sub(o.v).dot(probe) / l; if (vn < 0) { slam = Math.max(slam, -vn); c.v.addScaledVector(probe, -vn / l); o.v.addScaledVector(probe, vn / l); if (-vn > 4.5 && o.hurt <= 0) { o.hp--; o.hurt = .5; } } } }
      if (slam > 4.5 && c.hurt <= 0) { c.hp--; c.hurt = .5; C.boom(c.pos, .6); }
      if (dist < c.r + .08 + RAD * sim.size && !sim.crashed && cb.hit(d.clone().normalize(), c)) { c.v.addScaledVector(d, -9 / Math.max(dist, .3)); if (T.hp === 1) c.hp = 0; }
      if (T.gap && (c.gap -= dt) <= 0 && dist < 60 && dist > 6) {
        c.gap = T.gap; const sp = ref * 1.7, to = sim.pos.clone().addScaledVector(sim.vel, dist / sp * .8).sub(c.pos).normalize(), mesh = new THREE.Mesh(ball, ballM); mesh.position.copy(c.pos).addScaledVector(to, c.r + .5); scene.add(mesh); C.shots.push({ mesh, v: to.multiplyScalar(sp), life: 4 });
      }
      if (c.hp <= 0) { C.boom(c.pos, T.size); cb.kill(c, dist); C.list.splice(C.list.indexOf(c), 1); scene.remove(c.mesh); continue; }
      const yaw = Math.atan2(-d.x, -d.z), cs = Math.cos(yaw), sn = Math.sin(yaw); c.mesh.rotation.set(clamp((c.v.x * sn + c.v.z * cs) * .03, -.6, .6), yaw, clamp(-(c.v.x * cs - c.v.z * sn) * .03, -.6, .6)); c.mesh.props.forEach(p => { p.rotation.y += p.dir * dt * 60; });
    }
    for (let i = C.shots.length - 1; i >= 0; i--) { const s = C.shots[i], p = s.mesh.position; p.addScaledVector(s.v, dt); s.life -= dt; const h = p.distanceTo(sim.pos) < .53 + RAD * sim.size && !sim.crashed; if (h) cb.hit(s.v.clone().normalize()); if (h || s.life < 0 || p.y < world.ground(p.x, p.z) || (p.distanceTo(sim.pos) < 14 && world.blocked(p, undefined, .05))) drop(C.shots, i); }
    lamp.intensity = C.near < 80 ? 160 : 0; C.debris(dt);
  };
  C.debris = dt => { for (let i = C.bits.length - 1; i >= 0; i--) { const b = C.bits[i]; b.v.y -= 9 * dt; b.mesh.position.addScaledVector(b.v, dt); b.mesh.rotation.x += dt * 8; if ((b.life -= dt) < 0) drop(C.bits, i); } };
  return C;
}
