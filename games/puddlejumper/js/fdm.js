// flight model. pure math, no graphics, so tests can fly it headless.
// the stick sets where the nose points; the wing only cares about angle of attack (nose angle minus path angle).
// stall speed, extra lift in turns, best glide etc. fall out of these few lines. only the nose/wing drop in a stall is added by hand.
export const D2R = Math.PI / 180, KT = 1.94384, FT = 3.28084;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const P = { m: 1043, S: 16.2, g: 9.81, CL0: .3, CLa: 4.6, stall: 16 * D2R, CD0: .031, k: .054, power: 85000, maxT: 2300 };
export const ISLAND = 3500, RWY = { half: 500, w: 14, aim: 330 };   // meters. runway 36 runs north (-z) from z=+500

export const rho = y => 1.225 * Math.exp(-y / 9000);
export function liftCoef(a, flaps = 0) {
  const peak = P.CL0 + P.CLa * P.stall, add = flaps * .165;
  if (a <= P.stall) return P.CL0 + P.CLa * a + add;
  return Math.max(.75, peak - (a - P.stall) * 6) + add * .6;          // past the critical angle: air lets go
}
export function newState(o = {}) {
  const s = { x: 0, y: 600, z: 0, V: 50, gam: 0, psi: 0, th: 0, phi: 0, a: 0, thr: .6, flaps: 0, brake: false, engine: true,
    ground: false, crashed: null, touch: null, stalled: false, n: 1, wind: [0, 0], drop: 1, ...o };
  if (!s.ground && o.th === undefined) {                              // start trimmed
    s.a = (P.m * P.g / (.5 * rho(s.y) * s.V * s.V * P.S) - P.CL0 - s.flaps * .165) / P.CLa; s.th = s.a + s.gam;
  }
  forces(s); return s;
}
function forces(s) {
  const q = .5 * rho(s.y) * s.V * s.V;
  s.CL = liftCoef(s.a, s.flaps) * (s.stalled ? .72 : 1);
  let cd = P.CD0 + P.k * s.CL * s.CL + s.flaps * .018 + (s.stalled ? .12 + Math.max(0, s.a - P.stall) * 2 : 0);
  if (s.thr < .05 || !s.engine) cd += .012;                           // windmilling prop drags
  s.L = q * P.S * s.CL; s.D = q * P.S * cd;
  s.T = s.engine ? s.thr * Math.min(P.maxT, P.power / Math.max(s.V, 1)) : 0;
  s.W = P.m * P.g;
}
export function step(s, c, dt) {
  if (s.crashed) return s;
  const { m, g } = P;
  s.stalled = !s.ground && (s.a > P.stall || (s.stalled && s.a > 11 * D2R));   // air re-attaches late, so you must really push
  if (s.ground) {
    s.phi *= Math.exp(-6 * dt);
    s.th = clamp(s.th + (c.pitch * .3 * clamp(s.V / 25, 0, 1) - (c.pitch <= 0 ? .15 : 0)) * dt, 0, 12 * D2R);
    s.a = s.th; forces(s);
    s.psi += c.roll * .45 * clamp(s.V / 8, 0, 1) * clamp(1.4 - s.V / 45, .25, 1) * dt;
    const push = s.T - s.D, fr = (s.brake ? .4 : .025) * Math.max(0, s.W - s.L);
    s.V = Math.max(0, s.V + (push - (s.V > .05 || push > fr ? fr : push)) / m * dt);
    s.gam = 0; s.n = 1;
    s.x += s.V * Math.sin(s.psi) * dt; s.z -= s.V * Math.cos(s.psi) * dt; s.y = 0;
    if (Math.hypot(s.x, s.z) > ISLAND) s.crashed = 'splash';
    if (s.L > s.W * 1.02) { s.ground = false; s.y = .05; s.drop = 1; }
    return s;
  }
  s.th += c.pitch * .3 * dt; s.phi += c.roll * .9 * dt;
  if (s.stalled) { s.th -= .5 * dt; s.phi += s.drop * .35 * dt; }      // nose falls, a wing drops
  else if (!c.roll && Math.abs(s.phi) < 3 * D2R) s.phi *= Math.exp(-1.5 * dt);
  s.phi = clamp(s.phi, -1.3, 1.3); s.th = clamp(s.th, -.7, .6);
  const cb = Math.max(.35, Math.cos(s.phi));
  s.a = clamp((s.th - s.gam) / cb, -.12, .42);
  forces(s);
  s.n = s.L / s.W;
  const V = Math.max(s.V, 8);
  s.V = Math.max(8, s.V + ((s.T * Math.cos(s.a) - s.D) / m - g * Math.sin(s.gam)) * dt);
  s.gam = clamp(s.gam + ((s.L + s.T * Math.sin(s.a)) * Math.cos(s.phi) - s.W * Math.cos(s.gam)) / (m * V) * dt, -1.2, 1.2);
  s.psi += s.L * Math.sin(s.phi) / (m * V * Math.cos(s.gam)) * dt;
  s.x += (s.V * Math.cos(s.gam) * Math.sin(s.psi) + s.wind[0]) * dt;
  s.z += (-s.V * Math.cos(s.gam) * Math.cos(s.psi) + s.wind[1]) * dt;
  s.y += s.V * Math.sin(s.gam) * dt;
  if (s.y <= 0) {
    s.y = 0;
    const sink = -s.V * Math.sin(s.gam);
    const on = Math.abs(s.x) < RWY.w && Math.abs(s.z) < RWY.half + 20;
    s.touch = { fpm: sink * FT * 60, kt: s.V * KT, bank: Math.abs(s.phi) / D2R, on, x: s.x, z: s.z };
    if (Math.hypot(s.x, s.z) > ISLAND) s.crashed = 'splash';
    else if (sink > 4.5 || s.touch.bank > 20 || s.th < -.06) s.crashed = 'bonk';
    else { s.ground = true; s.gam = 0; s.th = Math.max(0, s.th); s.a = s.th; }
  }
  return s;
}
export const tele = s => ({
  kt: s.V * Math.sqrt(rho(s.y) / 1.225) * KT, ft: s.y * FT, fpm: s.ground ? 0 : s.V * Math.sin(s.gam) * FT * 60,
  hdg: ((s.psi / D2R) % 360 + 360) % 360, bank: s.phi / D2R, pitch: s.th / D2R, aoa: s.a / D2R,
});
// how high does the runway look? drives the red/white lights. degrees
export const slope = s => Math.atan2(s.y, Math.max(1, s.z - RWY.aim)) / D2R;
export const papi = s => { const a = slope(s); return a > 3.5 ? 4 : a > 3.17 ? 3 : a > 2.83 ? 2 : a > 2.5 ? 1 : 0; };  // number of white
