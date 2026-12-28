// flight model. y up, nose = -z, right = +x. sticks: t climb, y yaw right, p forward, r right, all -1..1
import * as THREE from 'three';
const V = THREE.Vector3, Q = THREE.Quaternion, G = 9.81, D = Math.PI / 180;
export const RAD = .32, FOOT = .14; // hit radius, belly height

export const DIFF = {
  easy:   { name: 'Easy',   twr: 2.4, tilt: 24, yaw: 95,  hit: 5,   gate: 5,   wind: 0,   cam: 8,  gps: true, desc: 'Camera drone. Let go of everything and it stops and hovers.' },
  medium: { name: 'Medium', twr: 2.5, tilt: 38, yaw: 140, hit: 4,   gate: 3.6, wind: 1.5, cam: 15, desc: 'Levels itself, but you hold the throttle and it drifts. Some wind.' },
  hard:   { name: 'Hard',   twr: 4,   rate: 330, yaw: 220, hit: 3.2, gate: 2.6, wind: 3, cam: 25, desc: 'Acro. It holds whatever tilt you leave it at, like a real FPV quad. Windy.' },
};
export const hoverThr = d => Math.pow(1 / d.twr, 1 / 1.5);

export class Sim {
  constructor() {
    this.pos = new V; this.vel = new V; this.q = new Q; this.w = new V; this.wind = new V;
    this.motors = [0, 0, 0, 0]; // FL FR BL BR, 0..1
    this.size = 1; this.d = DIFF.easy; this.reset(this.pos, 0, false);
  }
  reset(p, yaw, air) {
    this.pos.copy(p); this.vel.set(0, 0, 0); this.w.set(0, 0, 0); this.q.setFromEuler(new THREE.Euler(0, yaw, 0));
    this.acc = air ? G : 0; this.grounded = !air; this.crashed = false; this.time = 0;
  }
  yaw() { return new THREE.Euler().setFromQuaternion(this.q, 'YXZ').y; }
  up() { return new V(0, 1, 0).applyQuaternion(this.q); }
  // s = sticks + thr (0..1). contact(pos) -> [{n, depth}], water = any wet contact
  step(dt, s, world) {
    const d = this.d, v = this.vel, up = this.up(); this.time += dt;
    let want = 0; const wd = new V;
    if (!this.crashed) {
      if (d.rate) wd.set(-expo(s.p) * d.rate * D, -expo(s.y) * d.yaw * D, -expo(s.r) * d.rate * D);
      else {
        const yaw = this.yaw(); let px = -s.p * d.tilt * D, rz = -s.r * d.tilt * D;
        if (d.gps) { // hold velocity, not tilt
          const c = Math.cos(yaw), n = Math.sin(yaw), vr = v.x * c - v.z * n, vb = v.x * n + v.z * c, m = G * Math.tan(d.tilt * D);
          const ar = clamp((s.r * (d.vmax || 9) - vr) * 1.7, -m, m), ab = clamp((-s.p * (d.vmax || 9) - vb) * 1.7, -m, m);
          px = Math.atan(ab / G); rz = -Math.atan(ar / G);
        }
        if (this.grounded) px = rz = 0;
        const e = this.q.clone().invert().multiply(new Q().setFromEuler(new THREE.Euler(px, yaw, rz, 'YXZ'))), k = (e.w < 0 ? -2 : 2) * 7;
        wd.set(e.x * k, e.y * k, e.z * k).add(new V(0, -s.y * d.yaw * D, 0).applyQuaternion(this.q.clone().invert()));
      }
      if (d.gps) want = this.grounded && s.t < .15 ? 0 : clamp((G + 4 * (s.t * (d.climb || 4) - v.y)) / Math.max(up.y, .5), 0, d.twr * G);
      else want = Math.pow(s.thr, 1.5) * d.twr * G;
      if (this.grounded && want < G * .9) wd.set(0, 0, 0);
      const f = .5 * this.acc / (d.twr * G) + .12, k = .035, a = wd.clone().sub(this.w).multiplyScalar(k).addScaledVector(this.w, k * .3);
      // pitch fwd (-x) = back motors up, roll right (-z) = left motors up, yaw right (-y) = FR + BL up
      this.motors = [a.x - a.z + a.y, a.x + a.z - a.y, -a.x - a.z - a.y, -a.x + a.z + a.y].map(m => want < .3 ? .06 : clamp(f + m, .06, 1));
      this.w.lerp(wd, 1 - Math.exp(-dt * 16 * (d.turn || 1)));
    } else this.motors = [0, 0, 0, 0];
    this.acc += (want - this.acc) * (1 - Math.exp(-dt * 18));

    const air = v.clone().sub(this.wind), sp = air.length();
    if (!this.grounded || this.acc > G * .9) v.addScaledVector(air, -(.12 + .012 * sp) * (d.drag || 1) * dt);
    v.addScaledVector(up, this.acc * dt); v.y -= G * dt;
    this.pos.addScaledVector(v, dt);
    const wl = this.w.length(); if (wl > 1e-5) this.q.multiply(new Q().setFromAxisAngle(this.w.clone().divideScalar(wl), wl * dt)).normalize();

    this.grounded = false; let hit = null;
    for (const c of world.contacts(this.pos, undefined, RAD * this.size, FOOT * this.size)) {
      const vn = v.dot(c.n); this.pos.addScaledVector(c.n, c.depth);
      if (!this.crashed && (c.wet || vn < -d.hit || (c.n.y > .7 && up.y < .5))) hit = c.wet ? 'Splash' : 'Crash';
      if (vn < 0) v.addScaledVector(c.n, -vn * (this.crashed ? 1.35 : 1));
      if (c.n.y > .7) {
        if (this.acc < G * .95 && !this.crashed) { this.grounded = true; this.level(dt); }
        v.x *= Math.exp(-dt * 6); v.z *= Math.exp(-dt * 6);
        if (this.crashed) this.w.multiplyScalar(Math.exp(-dt * 5));
      }
    }
    if (hit) { this.crashed = true; this.w.set(rnd(9), rnd(5), rnd(9)); }
    return hit;
  }
  level(dt) { this.q.slerp(new Q().setFromEuler(new THREE.Euler(0, this.yaw(), 0)), 1 - Math.exp(-dt * 12)); }
}
const rnd = a => (Math.random() * 2 - 1) * a, expo = x => x * (.45 + .55 * x * x);
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
