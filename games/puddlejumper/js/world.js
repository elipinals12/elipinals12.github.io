// the 3d bits: puddle island, the plane, rings, force arrows, camera
import * as THREE from 'three';
import { ISLAND, papi } from './fdm.js';
const rnd = (() => { let a = 7; return (lo, hi) => { a = (a * 16807) % 2147483647; return lo + (a / 2147483647) * (hi - lo); }; })();   // same island every time
const V3 = THREE.Vector3;

export function makeWorld(canvas) {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
  const scene = new THREE.Scene(), HAZE = 0xd8efff; scene.fog = new THREE.Fog(HAZE, 2500, 13000);
  const camera = new THREE.PerspectiveCamera(60, 1, .5, 30000);
  scene.add(new THREE.HemisphereLight(0xeaf5ff, 0xa9c98f, 1.7)); const sun = new THREE.DirectionalLight(0xfff0d6, 2.2); sun.position.set(-.5, 1, .35); scene.add(sun);
  const ramp = new THREE.DataTexture(new Uint8Array([120, 185, 235, 255]), 4, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
  const toon = (c, o = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: ramp, ...o }), flat = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
  const add = (geo, mat, x, y, z, sx = 1, sy = sx, sz = sx, par = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); par.add(m); return m; };
  const SPH = new THREE.SphereGeometry(1, 18, 12), BOX = new THREE.BoxGeometry(1, 1, 1), CONE = new THREE.ConeGeometry(1, 1, 7), CYL = new THREE.CylinderGeometry(1, 1, 1, 14);

  const sky = add(new THREE.SphereGeometry(20000, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;void main(){vec3 c=mix(vec3(.72,.88,1.),vec3(.2,.5,.95),smoothstep(0.,.6,p.y));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }), 0, 0, 0);
  const sea = add(new THREE.CircleGeometry(19000, 40), toon(0x4fb8e8), 0, -4, 0); sea.rotation.x = -Math.PI / 2;

  // island: patchwork fields painted on a canvas (1 px = ~3.5 m). doubles as ground reference
  const N = 2048, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), k = N / (ISLAND * 2), px = x => N / 2 + x * k;
  g.fillStyle = '#8fd077'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 230; i++) { const s = rnd(60, 190); g.fillStyle = ['#a8dc84', '#7cc36b', '#c9e08a', '#e9d98a', '#94d49a', '#b5cf70'][rnd(0, 6) | 0]; g.save(); g.translate(rnd(0, N), rnd(0, N)); g.rotate(rnd(-.15, .15)); g.fillRect(-s / 2, -s / 2, s, s * .8); g.strokeStyle = 'rgba(80,130,60,.25)'; g.lineWidth = 2; for (let q = -s / 2; q < s / 2; q += 9) { g.beginPath(); g.moveTo(q, -s / 2); g.lineTo(q, s * .3); g.stroke(); } g.restore(); }
  g.strokeStyle = '#f3e6bf'; g.lineWidth = 6; for (const [a, b, c, d] of [[0, 1150, N, 760], [600, 0, 900, N], [1500, 0, 1330, N]]) { g.beginPath(); g.moveTo(a, b); g.bezierCurveTo((a + c) / 2, b, (a + c) / 2, d, c, d); g.stroke(); }
  g.fillStyle = '#8fd077'; g.fillRect(px(-120), px(-650), 240 * k, 1300 * k); g.fillStyle = '#5fb9e6'; g.beginPath(); g.ellipse(px(1500), px(-900), 150, 90, .4, 0, 7); g.fill();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const isl = add(new THREE.CircleGeometry(ISLAND, 72), new THREE.MeshLambertMaterial({ map: tex }), 0, -.25, 0); isl.rotation.x = -Math.PI / 2;
  const beach = add(new THREE.CircleGeometry(ISLAND + 90, 72), toon(0xffe9b0), 0, -2, 0); beach.rotation.x = -Math.PI / 2;

  // runway 36
  const rc = document.createElement('canvas'); rc.width = 128; rc.height = 4096; const r = rc.getContext('2d'); r.fillStyle = '#626b86'; r.fillRect(0, 0, 128, 4096); r.fillStyle = '#fff';
  for (let y = 420; y < 3700; y += 150) r.fillRect(61, y, 6, 85); r.fillRect(4, 0, 3, 4096); r.fillRect(121, 0, 3, 4096); for (let i = 0; i < 8; i++) r.fillRect(12 + i * 14 + (i > 3 ? 4 : 0), 3930, 7, 130);
  r.fillRect(28, 3240, 20, 170); r.fillRect(80, 3240, 20, 170); r.font = '700 72px sans-serif'; r.textAlign = 'center'; r.save(); r.translate(64, 3900); r.scale(1, 2); r.fillText('36', 0, 0); r.restore(); r.save(); r.translate(64, 60); r.rotate(Math.PI); r.scale(1, 2); r.fillText('18', 0, 0); r.restore();
  const rt = new THREE.CanvasTexture(rc); rt.colorSpace = THREE.SRGBColorSpace; rt.anisotropy = 16;
  const rw = add(new THREE.PlaneGeometry(28, 1000), new THREE.MeshLambertMaterial({ map: rt, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 0, .1, 0); rw.rotation.x = -Math.PI / 2;
  const red = new THREE.Color(0xff2848), white = new THREE.Color(0xffffff);
  const lamps = [0, 1, 2, 3].map(i => { const m = add(SPH, flat(0xffffff, { fog: false }), -26 - i * 7, 2, 330, 2); return m; });

  // trees + houses, instanced. keep the runway and approach clear
  const M4 = new THREE.Matrix4(), Qn = new THREE.Quaternion(), clear = (x, z) => Math.abs(x) < 110 && Math.abs(z) < 1500;
  const spots = (n, R) => { const o = []; while (o.length < n) { const a = rnd(0, 6.28), d = Math.sqrt(rnd(0, 1)) * R, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z)) o.push([x, z, rnd(.7, 1.5)]); } return o; };
  const inst = (geo, mat, list, f) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((p, i) => m.setMatrixAt(i, f(p))); m.frustumCulled = false; scene.add(m); };
  const at = (x, y, z, a, b, c) => M4.compose(new V3(x, y, z), Qn, new V3(a, b, c)).clone();
  const tr = spots(small ? 900 : 1700, ISLAND - 60); inst(CONE, toon(0x3f9d62), tr, ([x, z, s]) => at(x, 9 * s, z, 6 * s, 15 * s, 6 * s)); inst(CYL, toon(0x9b6a47), tr, ([x, z, s]) => at(x, 1.5 * s, z, 1.2 * s, 4 * s, 1.2 * s));
  const hs = spots(110, ISLAND - 300); inst(BOX, toon(0xfff4e0), hs, ([x, z, s]) => at(x, 4 * s, z, 13 * s, 8 * s, 11 * s)); Qn.setFromAxisAngle(new V3(0, 1, 0), Math.PI / 4); inst(new THREE.ConeGeometry(1, 1, 4), toon(0xff7d6b), hs, ([x, z, s]) => at(x, 11 * s, z, 11 * s, 7 * s, 11 * s)); Qn.identity();
  add(BOX, toon(0xff5c8a), 90, 9, 180, 40, 18, 50); add(CYL, toon(0xffffff), 90, 16, 110, 5, 32, 5); add(CYL, toon(0x9fe0ff), 90, 35, 110, 9, 8, 9);   // hangar + tower
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28 + rnd(-.1, .1), d = rnd(7000, 11000), h = rnd(400, 1100); add(CONE, toon(i % 2 ? 0x8fb8d8 : 0x7fc5a5), Math.cos(a) * d, h / 2 - 20, Math.sin(a) * d, h * 1.3, h, h * 1.3); }
  const cm = toon(0xffffff, { emissive: 0x99aabb }), clouds = []; for (let i = 0; i < 34; i++) { const c = new THREE.Group(); for (let j = 0; j < 5; j++) add(SPH, cm, (j - 2) * 55, rnd(-8, 22), rnd(-30, 30), rnd(45, 80), rnd(28, 46), rnd(40, 65), c); const a = rnd(0, 6.28), d = rnd(1500, 9000); c.position.set(Math.cos(a) * d, rnd(1250, 1800), Math.sin(a) * d); scene.add(c); clouds.push(c); }

  // puddle, the plane. nose = -z
  const plane = new THREE.Group(), body = new THREE.Group(); plane.add(body); scene.add(plane); plane.rotation.order = 'YXZ';
  const Y = toon(0xffd23f), PK = toon(0xff5c8a), W = toon(0xffffff), K = toon(0x24305e), GL = toon(0xbfe9ff), OR = toon(0xff9a3c), b = (...a) => add(...a, body);
  add(SPH, Y, 0, 0, -.3, 1.05, 1, 2.6, body); add(CONE, Y, 0, .12, 2.7, .72, 3.4, .72, body).rotation.x = Math.PI / 2; add(SPH, GL, 0, .72, -.35, .82, .72, 1.15, body);
  add(BOX, PK, 0, 1.38, -.4, 11, .17, 1.55, body); for (const s of [-1, 1]) { add(SPH, PK, s * 5.5, 1.38, -.4, .4, .1, .78, body); add(SPH, W, s * .42, .28, -2.45, .3, .34, .2, body); add(SPH, K, s * .42, .28, -2.62, .15, .19, .1, body); add(SPH, PK, s * .72, -.12, -2.18, .2, .12, .1, body);
    add(CYL, K, s * 1.05, -1.35, -.2, .38, .22, .38, body).rotation.z = Math.PI / 2; add(BOX, W, s * .75, -.95, -.2, .1, .8, .2, body).rotation.z = s * .6; }
  const flaps = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 1.9, 1.36, .35); body.add(p); add(BOX, W, 0, 0, .25, 2.3, .1, .55, p); return p; });
  const ail = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 4.2, 1.38, .35); body.add(p); add(BOX, Y, 0, 0, .2, 2, .1, .42, p); return p; });
  add(CYL, K, 0, -1.35, -1.9, .3, .2, .3, body).rotation.z = Math.PI / 2; const elev = add(BOX, PK, 0, .35, 4.05, 3.6, .12, .8, body); add(BOX, PK, 0, 1.05, 4.05, .14, 1.5, .9, body);
  add(SPH, W, 0, .72, -.75, .27, .3, .27, body); add(CONE, OR, 0, .72, -1.1, .1, .3, .1, body).rotation.x = -Math.PI / 2; add(SPH, W, 0, 1.0, -.75, .2, .2, .2, body);
  const prop = new THREE.Group(); prop.position.set(0, 0, -2.95); body.add(prop); add(SPH, PK, 0, 0, 0, .24, .24, .3, prop); add(BOX, K, 0, 0, 0, 2.9, .2, .06, prop); const disc = add(new THREE.CircleGeometry(1.5, 24), flat(0xffffff, { transparent: true, opacity: .25, side: THREE.DoubleSide, depthWrite: false }), 0, 0, -.03, 1, 1, 1, prop);
  const shade = add(new THREE.CircleGeometry(1, 20), flat(0x203050, { transparent: true, opacity: .28, depthWrite: false }), 0, .2, 0, 4); shade.rotation.x = -Math.PI / 2; shade.renderOrder = 2;

  const A = {}; for (const [n, c] of [['L', 0x17a673], ['W', 0xff5c8a], ['T', 0x3b5bff], ['D', 0xff9a3c]]) { const p = new THREE.Group(), mt = flat(c, { depthTest: false, transparent: true, opacity: .9, fog: false }); const s = add(CYL, mt, 0, .5, 0, .16, 1, .16, p), h = add(CONE, mt, 0, 1, 0, .45, .9, .45, p); s.renderOrder = h.renderOrder = 5; p.s = s; p.h = h; scene.add(p); A[n] = p; }
  const setArrow = (p, dir, len) => { p.visible = len > .15; p.position.copy(plane.position); p.quaternion.setFromUnitVectors(new V3(0, 1, 0), dir); p.s.scale.y = len; p.s.position.y = len / 2; p.h.position.y = len + .4; };
  const ringG = new THREE.TorusGeometry(1, .07, 10, 36), rings = [];

  const pole = new THREE.Group(); scene.add(pole); pole.visible = false; add(CYL, flat(0xff5c8a, { transparent: true, opacity: .55, fog: false }), 0, 120, 0, 7, 240, 7, pole); add(CONE, toon(0x2e8b57), 0, 45, 0, 30, 90, 30, pole); const loop = add(new THREE.TorusGeometry(1, .012, 6, 90), flat(0xffd23f, { fog: false }), 0, 3, 0, 1, 1, 1, pole); loop.rotation.x = Math.PI / 2;
  const cow = new THREE.Group(); cow.visible = false; scene.add(cow); add(BOX, toon(0xffffff), 0, 3, 0, 6, 3, 3, cow); add(BOX, toon(0x24305e), 1, 3.2, 0, 2, 2.8, 3.1, cow); add(BOX, toon(0xffffff), 4, 4.5, 0, 2, 2, 2, cow); add(SPH, toon(0xffb3c6), 5, 4, 0, .8, .7, 1, cow); for (const a of [-2, 2]) for (const b of [-1, 1]) add(BOX, toon(0x24305e), a, .8, b, .7, 1.6, .7, cow); cow.position.set(0, 0, 330); cow.scale.setScalar(4);
  const FOG = [scene.fog.near, scene.fog.far];
  // confetti / feathers / splash
  const PN = 260, pp = new Float32Array(PN * 3).fill(-9999), pc = new Float32Array(PN * 3), pv = Array.from({ length: PN }, () => [0, 0, 0, 0]); const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 1.1, vertexColors: true })); pts.frustumCulled = false; scene.add(pts); let pi = 0; const tc = new THREE.Color();
  const burst = (s, cols, n = 40) => { for (let i = 0; i < n; i++) { pi = (pi + 1) % PN; pp.set([s.x, s.y + 1, s.z], pi * 3); tc.set(cols[i % cols.length]); pc.set([tc.r, tc.g, tc.b], pi * 3); const f = s.V * .8; pv[pi] = [Math.sin(s.psi) * f + (Math.random() - .5) * 22, Math.random() * 16, -Math.cos(s.psi) * f + (Math.random() - .5) * 22, 1.5]; } pg.attributes.color.needsUpdate = true; };

  let first = true; const look = new V3(), camP = new V3(), tmp = new V3(), up = new V3(0, 1, 0);
  const api = {
    renderer, scene, camera, burst, reset() { first = true; }, view: 0,
    gates(list) { rings.forEach(x => scene.remove(x)); rings.length = 0; list.forEach(q => { const m = add(ringG, flat(0xffd23f, { fog: false }), q.x, q.y, q.z, q.r || 45); m.rotation.y = -q.h; rings.push(m); }); },
    pole(p) { pole.visible = !!p; if (p) { pole.position.set(p.x, 0, p.z); loop.scale.set(p.r, p.r, 40); } }, cow(v) { cow.visible = v; },
    fog(v) { scene.fog.near = v ? 1 : FOG[0]; scene.fog.far = v ? 60 : FOG[1]; scene.fog.color.set(v ? 0xe6ecf2 : HAZE); sky.visible = !v; scene.background = v ? new THREE.Color(0xe6ecf2) : null; },
    size() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 74 : 60; if (w < h) camera.setViewOffset(w, h, 0, h * .17, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); },
    project(p) { tmp.set(p.x, p.y, p.z).project(camera); const behind = tmp.z > 1; return { x: (behind ? -tmp.x : tmp.x), y: behind ? -1 : tmp.y, behind }; },
    render(s, c, dt, t, o = {}) {
      plane.position.set(s.x, s.y + 1.7, s.z); plane.rotation.set(s.th, -s.psi, -s.phi); if (s.stalled) { plane.position.y += Math.sin(t * 50) * .08; plane.rotation.z += Math.sin(t * 37) * .015; }
      prop.rotation.z += (s.engine ? 8 + s.thr * 45 : s.V * .08) * dt; disc.visible = s.engine; flaps.forEach(f => f.rotation.x += (s.flaps * .22 - f.rotation.x) * Math.min(1, dt * 4)); ail[0].rotation.x = -c.roll * .4; ail[1].rotation.x = c.roll * .4; elev.rotation.x = -c.pitch * .3;
      shade.position.set(s.x, .25, s.z); shade.scale.setScalar(4 + s.y * .015); shade.material.opacity = Math.max(0, .3 - s.y / 1500); shade.visible = Math.hypot(s.x, s.z) < ISLAND;
      sea.position.x = sky.position.x = s.x; sea.position.z = sky.position.z = s.z; clouds.forEach((q, i) => { q.position.x += dt * (3 + i % 4); if (q.position.x > 9500) q.position.x = -9500; });
      const w = papi(s); lamps.forEach((l, i) => { l.material.color.copy(i < 4 - w ? red : white); l.scale.setScalar(Math.max(1.5, camera.position.distanceTo(l.position) * .004)); });
      rings.forEach((m, i) => { const cur = i === o.gi; m.visible = i >= o.gi; m.material.color.set(cur ? 0xff5c8a : 0xffe9a0); if (cur) m.scale.setScalar(45 + Math.sin(t * 5) * 2); });
      const f = new V3(Math.sin(s.psi) * Math.cos(s.gam), Math.sin(s.gam), -Math.cos(s.psi) * Math.cos(s.gam)), show = o.arrows && !api.view, z = 3.6 / s.W;
      if (show) { const rt = new V3(Math.cos(s.psi), 0, Math.sin(s.psi)), u = new V3().crossVectors(rt, f).normalize().multiplyScalar(Math.cos(s.phi)).addScaledVector(rt, Math.sin(s.phi)).normalize(); setArrow(A.L, u, s.L * z); setArrow(A.W, new V3(0, -1, 0), 3.6); setArrow(A.T, f, s.T * z * 6); setArrow(A.D, f.clone().negate(), s.D * z * 6); } else for (const n in A) A[n].visible = false;
      body.visible = !api.view;
      if (api.view) { camera.position.copy(plane.position).add(tmp.set(0, .9, 0)); camera.rotation.order = 'YXZ'; camera.rotation.copy(plane.rotation); first = true; }
      else {
        const back = o.orbit ? new V3(Math.sin(t * .12) * 20, 5, Math.cos(t * .12) * 20) : new V3(-Math.sin(s.psi) * 17, 4.6 - Math.sin(s.gam) * 9, Math.cos(s.psi) * 17); camP.copy(plane.position).add(back); camP.y = Math.max(2, camP.y);
        const e = first ? 1 : 1 - Math.exp(-dt * 5); if (first) { api.off = back.clone(); first = false; } else api.off.lerp(back, e); camera.position.copy(plane.position).add(api.off); camera.position.y = Math.max(2, camera.position.y); look.copy(plane.position).addScaledVector(f, o.orbit ? 0 : 26); look.y += o.orbit ? 0 : 1.5; camera.up.copy(up); camera.lookAt(look); if (!o.orbit) camera.rotateZ(-s.phi * .25);
      }
      for (let i = 0; i < PN; i++) { const q = pv[i]; if (q[3] <= 0) continue; q[3] -= dt; q[1] -= 14 * dt; for (let a = 0; a < 3; a++) pp[i * 3 + a] = q[3] > 0 ? pp[i * 3 + a] + q[a] * dt : -9999; } pg.attributes.position.needsUpdate = true;
      renderer.render(scene, camera);
    },
  };
  api.size(); return api;
}
