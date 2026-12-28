// terrains, props, gates, collisions
import * as THREE from 'three';
import { RAD, FOOT, clamp } from './sim.js';
const V = THREE.Vector3, N = 240, SIZE = 1280, CELL = SIZE / N, TAU = Math.PI * 2;
export const EDGE = 540;

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, z, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, z); x = x * 2.03 + 17; z = z * 2.03 + 5; a *= .5; } return s; };
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const loop = r => a => new V(Math.cos(a) * r(a), 0, Math.sin(a) * r(a));
const canR = a => 230 + 55 * Math.sin(3 * a) + 28 * Math.sin(2 * a + 1), canD = a => 165 * Math.cos(3 * a) + 56 * Math.cos(2 * a + 1);
const canyonDist = (x, z) => { const a = Math.atan2(z, x), R = canR(a), s = canD(a) / R; return Math.abs(Math.hypot(x, z) - R) / Math.sqrt(1 + s * s); };
const isles = Array.from({ length: 15 }, (_, i) => { const a = i * 2.4, r = 60 + i * 28; return [Math.cos(a) * r, Math.sin(a) * r, 26 + hash(i, 1) * 34, 12 + hash(i, 2) * 24]; });

export const MAPS = {
  meadow: { name: 'Meadow', sky: [0x3f94e8, 0xd6ecf7], gate: 0xff5a14, wind: 1, n: 10, path: loop(a => 125 + 35 * Math.sin(2 * a)), lift: i => i % 3 * 2,
    h: (x, z) => fbm(x / 90, z / 90, 3) * 9 + smooth(330, 600, Math.hypot(x, z)) * 60 * fbm(x / 120, z / 120), col: (c, h, s, r) => c.setHSL(.25 + r * .04, .45, .36 + r * .1) },
  woods: { name: 'Woods', sky: [0x5b93bd, 0xcfdcd2], gate: 0xff5a14, wind: .4, n: 14, path: loop(a => 170 + 45 * Math.sin(2 * a + 2) + 20 * Math.sin(5 * a)), lift: i => [0, 1.5, 0, 3][i % 4],
    h: (x, z) => fbm(x / 70 + 40, z / 70, 4) * 16 - 5 * (1 - smooth(4, 14, Math.abs(z - 60 * Math.sin(x / 90) - 20))), col: (c, h, s, r) => r > .52 ? c.setHSL(.1, .35, .27 + r * .08) : c.setHSL(.27, .38, .22 + r * .1) },
  mountains: { name: 'Mountains', sky: [0x2f78c9, 0xdfeaf4], gate: 0xff5a14, wind: 1.7, n: 14, path: loop(a => 235 + 60 * Math.sin(3 * a)), lift: i => [2, 8, 4, 14][i % 4],
    h: (x, z) => { const n = 1 - Math.abs(fbm(x / 190 + 3, z / 190, 5) * 2 - .95); const a = Math.atan2(z, x), d = Math.abs(Math.hypot(x, z) - 235 - 60 * Math.sin(3 * a)); return Math.pow(n, 4) * 160 * (.12 + .88 * smooth(15, 120, d)) + fbm(x / 50, z / 50, 3) * 8; },
    col: (c, h, s, r) => h > 78 + r * 22 ? c.set(0xf3f7fb) : s < .8 ? c.setHSL(.07, .08, .36 + r * .12) : c.setHSL(.29, .32, .25 + r * .1) },
  city: { name: 'City', sky: [0x5a9bd8, 0xe9e4dc], gate: 0xff2e88, wind: 1.2, h: () => 0, col: (c, h, s, r) => c.setHSL(.6, .05, .33 + r * .03),
    route: [[0, 4], [0, 2], [2, 2], [2, 0], [1, 0], [1, -2], [-1, -2], [-1, -1], [-3, -1], [-3, 1], [-1, 1], [-1, 3]], lift: i => [0, 5, 14, 22, 9][i % 5] },
  canyon: { name: 'Canyon', sky: [0x4a9be0, 0xf6dcc0], gate: 0x00d5ff, wind: .7, n: 16, path: loop(canR), lift: i => [1, 9, 3, 14][i % 4],
    h: (x, z) => { const d = canyonDist(x, z) + fbm(x / 25, z / 25, 2) * 9 - 4; return 24 * smooth(17, 27, d) + 26 * smooth(32, 44, d) + fbm(x / 60, z / 60, 3) * 7; },
    col: (c, h, s, r) => { const b = Math.sin(h * .75) * .05; return s < .75 ? c.setHSL(.045 + b * .3, .58, .45 + b + r * .05) : c.setHSL(.085, .5, .6 + r * .07); } },
  islands: { name: 'Islands', sky: [0x1f8fe0, 0xd2f1f5], gate: 0xff5a14, wind: 1.5, water: true, n: 12, path: loop(a => 215 + 70 * Math.sin(2 * a + 1)), lift: i => [2, 0, 9, 4][i % 4],
    h: (x, z) => { let h = -9; for (const [a, b, r, t] of isles) { const d = ((x - a) ** 2 + (z - b) ** 2) / (r * r); if (d < 6) h += (t + 9) * Math.exp(-d * 1.3); } return h + fbm(x / 22, z / 22, 3) * 5 - 2; },
    col: (c, h, s, r) => h < 2.2 ? c.setHSL(.12, .55, .74 + r * .05) : s < .72 ? c.setHSL(.09, .12, .45 + r * .1) : c.setHSL(.3, .42, .33 + r * .12) },
};

export function makeWorld(scene) {
  const W = { group: null, gates: [], start: new V, yaw: 0 };
  let H = null, obs = [], near = [], map, seed = 1, winMat = [], glow = [], dark = false;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const lam = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o });

  // height of the drawn triangle, so what you see is what you hit
  W.ground = (x, z) => {
    const gx = clamp((x + SIZE / 2) / CELL, 0, N - .001), gz = clamp((z + SIZE / 2) / CELL, 0, N - .001), i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j;
    const a = H[j * (N + 1) + i], d = H[j * (N + 1) + i + 1], b = H[(j + 1) * (N + 1) + i], c = H[(j + 1) * (N + 1) + i + 1];
    return u + v < 1 ? a + (d - a) * u + (b - a) * v : c + (b - c) * (1 - u) + (d - c) * (1 - v);
  };
  // closest point on obstacle
  const tmp = new V;
  const closest = (o, p) => {
    if (o.t === 'box') return tmp.set(clamp(p.x, o.x - o.hx, o.x + o.hx), clamp(p.y, o.y - o.hy, o.y + o.hy), clamp(p.z, o.z - o.hz, o.z + o.hz));
    if (o.t === 'ring') { tmp.copy(p).sub(o.c); tmp.addScaledVector(o.n, -tmp.dot(o.n)); return tmp.setLength(o.R).add(o.c); }
    if (o.t === 'sph') { tmp.set(p.x - o.x, p.y - o.y, p.z - o.z); return tmp.clampLength(0, o.r).add(o); }
    const dx = p.x - o.x, dz = p.z - o.z, l = Math.hypot(dx, dz), k = l > o.r ? o.r / l : 1;
    return tmp.set(o.x + dx * k, clamp(p.y, o.y0, o.y1), o.z + dz * k);
  };
  const reach = o => o.t === 'box' ? Math.hypot(o.hx, o.hz) : o.t === 'ring' ? o.R : o.r;
  W.nearOf = p => obs.filter(o => { const c = o.c || o; return Math.hypot(c.x - p.x, c.z - p.z) < reach(o) + 14; });
  W.focus = p => { near = W.nearOf(p); };
  W.contacts = (p, list = near, rad = RAD, foot = rad === RAD ? FOOT : rad * .5) => {
    const out = [], g = W.ground(p.x, p.z);
    if (map.water && p.y < foot) out.push({ n: new V(0, 1, 0), depth: foot - p.y, wet: true });
    if (p.y - g < 2 + foot) {
      const e = .6, n = new V(W.ground(p.x - e, p.z) - W.ground(p.x + e, p.z), 2 * e, W.ground(p.x, p.z - e) - W.ground(p.x, p.z + e)).normalize(), dep = (g + foot - p.y) * n.y;
      if (dep > -.004) out.push({ n, depth: Math.max(dep, 0) });
    }
    for (const o of list) {
      const q = closest(o, p), dx = p.x - q.x, dy = p.y - q.y, dz = p.z - q.z, d = Math.hypot(dx, dy, dz), r = (dy > d * .8 ? foot : rad) + (o.t === 'ring' ? .16 : 0);
      if (d < r + .004) out.push(d < 1e-6 ? { n: new V(0, 1, 0), depth: .3 } : { n: new V(dx / d, dy / d, dz / d), depth: Math.max(r - d, 0) });
    }
    return out;
  };
  W.blocked = (p, list = near, rad = .4) => p.y < W.ground(p.x, p.z) + rad * .75 || list.some(o => o.t !== 'ring' && closest(o, p).distanceTo(p) < rad);
  W.surface = (p, list = near) => { let h = Math.max(W.ground(p.x, p.z), map.water ? 0 : -99); for (const o of list) if (o.t === 'box' && Math.abs(p.x - o.x) < o.hx && Math.abs(p.z - o.z) < o.hz && o.y + o.hy < p.y + .1) h = Math.max(h, o.y + o.hy); return h; };

  const put = (geo, mat, x, y, z, solid) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; W.group.add(m); if (solid) obs.push(solid); return m; };
  const box = (mat, x, y, z, sx, sy, sz) => put(new THREE.BoxGeometry(sx, sy, sz), mat, x, y, z, { t: 'box', x, y, z, hx: sx / 2, hy: sy / 2, hz: sz / 2 });
  const cyl = (mat, x, y0, z, r, h, r2 = r) => put(new THREE.CylinderGeometry(r2, r, h, 14), mat, x, y0 + h / 2, z, { t: 'cyl', x, z, r: Math.max(r, r2), y0, y1: y0 + h });
  const inst = (geo, mat, list, f) => { if (!list.length) return; const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D; list.forEach((p, i) => { o.rotation.set(0, p.a, 0); f(o, p); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; W.group.add(m); };

  const pathDist = (x, z) => { let m = 1e9, pts = [W.start, ...W.gates.map(g => g.c)]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1); m = Math.min(m, Math.hypot(x - a.x - dx * t, z - a.z - dz * t)); } return m; };
  const spots = (n, clear, pad, ok) => { const l = []; for (let k = 0; k < n * 12 && l.length < n; k++) { const x = (rand() - .5) * 1100, z = (rand() - .5) * 1100, y = W.ground(x, z); if (Math.hypot(x - W.start.x, z - W.start.z) < pad || pathDist(x, z) < clear) continue; const s = Math.hypot(W.ground(x + 3, z) - y, W.ground(x, z + 3) - y) / 3; if (ok(x, y, z, s)) l.push({ x, y, z, s: .75 + rand() * .7, a: rand() * TAU }); } return l; };

  const trees = (list, green, pine) => {
    inst(new THREE.CylinderGeometry(.22, .34, 3, 6), lam(0x6b4a33), list, (o, p) => { o.position.set(p.x, p.y + 1.2 * p.s, p.z); o.scale.setScalar(p.s); });
    if (pine) for (const [r, h, y] of [[2.5, 4.5, 4], [1.8, 4, 6.4]]) inst(new THREE.ConeGeometry(r, h, 7), lam(green, { flatShading: true }), list, (o, p) => { o.position.set(p.x, p.y + y * p.s, p.z); o.scale.setScalar(p.s); });
    else inst(new THREE.IcosahedronGeometry(2.6, 1), lam(green, { flatShading: true }), list, (o, p) => { o.position.set(p.x, p.y + 4.6 * p.s, p.z); o.scale.setScalar(p.s); });
    for (const p of list) { obs.push({ t: 'cyl', x: p.x, z: p.z, r: .3 * p.s, y0: p.y - 1, y1: p.y + 3 * p.s }); if (pine) obs.push({ t: 'cyl', x: p.x, z: p.z, r: 1.7 * p.s, y0: p.y + 1.9 * p.s, y1: p.y + 5 * p.s }, { t: 'cyl', x: p.x, z: p.z, r: .8 * p.s, y0: p.y + 5 * p.s, y1: p.y + 8 * p.s }); else obs.push({ t: 'sph', x: p.x, y: p.y + 4.6 * p.s, z: p.z, r: 2.4 * p.s }); }
  };
  const rocks = (list, c) => { inst(new THREE.DodecahedronGeometry(1.4, 0), lam(c, { flatShading: true }), list, (o, p) => { o.position.set(p.x, p.y + .3, p.z); o.scale.setScalar(p.s); }); for (const p of list) obs.push({ t: 'sph', x: p.x, y: p.y + .3, z: p.z, r: 1.25 * p.s }); };

  const windows = () => {
    const mk = lit => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = lit ? '#000' : '#fff'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = lit ? (hash(i + 3, j) > .5 ? ['#ffd48a', '#ffe9c4', '#a9cfff'][(i * 3 + j) % 3] : '#05070c') : '#5b7186'; g.fillRect(i * 32 + 6, j * 32 + 7, 20, 18); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    const a = mk(false), b = mk(true); winMat = [0xe8e0d4, 0xc9d3dc, 0xc98f74, 0xa9b4a4].map(c => lam(c, { map: a, emissiveMap: b, emissive: 0xffffff, emissiveIntensity: 0 }));
  };
  const building = (x, z, w, h, d) => {
    const m = box([0], x, h / 2, z, w, h, d), uv = m.geometry.attributes.uv; for (let i = 0; i < 24; i++) { const f = i >> 2; uv.setXY(i, uv.getX(i) * Math.round((f < 2 ? d : w) / 12), uv.getY(i) * Math.round(h / 13)); }
    const s = winMat[Math.floor(rand() * 4)], r = lam(0x6d7680); m.material = [s, s, r, r, s, s];
    if (rand() > .5) box(r, x, h + 1.5, z, w * .3, 3, d * .3);
  };

  const props = {
    meadow() {
      trees(spots(330, 9, 65, (x, y, z, s) => s < .8 && fbm(x / 70 + 9, z / 70) > .43), 0x5d9a3c); rocks(spots(40, 7, 60, () => true), 0x9aa09a);
      const x = -20, z = 10, y = W.ground(x, z), red = lam(0xb5382c), roof = lam(0x4d5560); // fly-through barn
      box(red, x - 7, y + 3, z, .6, 8, 26); box(red, x + 7, y + 3, z, .6, 8, 26); box(roof, x, y + 7.3, z, 16, .7, 28);
      for (let i = 0; i < 12; i++) { const a = rand() * TAU, r = 22 + rand() * 38, bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r; box(lam(0xe0bd5a), bx, W.ground(bx, bz) + .8, bz, 2.2, 1.8, 1.6); }
      [[60, 34, -210, 0xe8473f], [-190, 48, 60, 0xf2b92e], [30, 60, 220, 0x3b7ddd]].forEach(([bx, by, bz, c]) => { const m = put(new THREE.SphereGeometry(9, 20, 14), lam(c, { emissive: c, emissiveIntensity: .12 }), bx, by, bz, { t: 'sph', x: bx, y: by, z: bz, r: 9 }); box(lam(0x7a5230), bx, by - 13, bz, 2.4, 2, 2.4); });
    },
    woods() {
      const l = spots(1250, 6.5, 13, () => true); l.forEach(p => { p.s *= 1.75; }); // tall enough to fly under
      const pine = l.filter((p, i) => i % 5 < 3), leafy = l.filter((p, i) => i % 5 >= 3); trees(pine, 0x2c5a3a, true); trees(leafy.filter((p, i) => i % 4), 0x4c7d35); trees(leafy.filter((p, i) => !(i % 4)), 0xb8702c);
      rocks(spots(130, 5, 12, () => true), 0x7d857c);
      const bark = lam(0x5a4030); spots(45, 5, 14, (x, y, z, s) => s < .5).forEach((p, i) => i % 2 ? box(bark, p.x, p.y + .5, p.z, 9, 1.1, 1.1) : box(bark, p.x, p.y + .5, p.z, 1.1, 1.1, 9)); // fallen logs
      spots(5, 12, 40, (x, y, z, s) => s < .4 && Math.hypot(x, z) < 300).forEach(p => { box(lam(0x6b4b34), p.x, p.y + 1.6, p.z, 8, 5, 6); box(lam(0x37463c), p.x, p.y + 4.4, p.z, 9.4, .6, 7.4); });
    },
    mountains() {
      trees(spots(700, 9, 30, (x, y, z, s) => s < .75 && y < 72), 0x2f5f41, true); rocks(spots(120, 7, 25, () => true), 0x8b9097);
      spots(9, 16, 40, (x, y, z, s) => s < .3 && y < 60).forEach(p => { box(lam(0x7c5437), p.x, p.y + 1.6, p.z, 8, 5, 6); const r = put(new THREE.ConeGeometry(6.4, 3.6, 4), lam(0xeef3f7), p.x, p.y + 5.9, p.z, { t: 'cyl', x: p.x, z: p.z, r: 3.5, y0: p.y + 4, y1: p.y + 7 }); r.rotation.y = Math.PI / 4; });
    },
    city() {
      windows(); const park = (i, j) => (i === -1 && j === 0) || (i === 2 && j === -2) || (i === -3 && j === 2);
      for (let i = -7; i < 7; i++) for (let j = -7; j < 7; j++) {
        const x = (i + .5) * 64, z = (j + .5) * 64, tall = Math.max(0, 1 - Math.hypot(x, z) / 420);
        const base = put(new THREE.BoxGeometry(44, .16, 44), lam(park(i, j) ? 0x6da04a : 0xaeb4b8), x, .08, z); base.castShadow = false; obs.push({ t: 'box', x, y: .08, z, hx: 22, hy: .08, hz: 22 });
        if (park(i, j)) { const l = []; for (let k = 0; k < 14; k++) l.push({ x: x + (rand() - .5) * 36, y: .1, z: z + (rand() - .5) * 36, s: .7 + rand() * .4, a: 0 }); trees(l, 0x4f8c3a); }
        else if (rand() < .55) building(x, z, 38, 14 + rand() * 30 + tall * tall * 95 * rand(), 38);
        else for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) building(x + a * 10.5, z + b * 10.5, 16, 9 + rand() * 24 + tall * 40 * rand(), 16);
      }
      const line = lam(0xe9e6d8), dash = []; for (let i = -7; i <= 7; i++) for (let k = -56; k < 56; k++) if (((k % 8) + 8) % 8 !== 0) dash.push({ x: i * 64, z: k * 8, a: 0 }, { x: k * 8, z: i * 64, a: Math.PI / 2 });
      inst(new THREE.BoxGeometry(.3, .04, 3), line, dash, (o, p) => o.position.set(p.x, .03, p.z));
      for (let k = 0; k < 90; k++) { const s = Math.floor(rand() * 9 - 4) * 64, t = (rand() - .5) * 700, side = rand() < .5 ? -9 : 9, c = lam([0xd8433b, 0xf0f2f4, 0x2b3a4a, 0x3f7fd0, 0xe9b93a][k % 5]), across = rand() < .5, off = ((t % 64) + 64) % 64; if (off < 14 || off > 50) continue; across ? box(c, t, .75, s + side, 4.2, 1.4, 1.9) : box(c, s + side, .75, t, 1.9, 1.4, 4.2); }
      const cr = lam(0xf0b323); box(cr, 0, 35, -32, 2, 70, 2); box(cr, 14, 70, -32, 56, 2, 2); // crane
    },
    canyon() {
      const rock = lam(0xb9633a, { flatShading: true });
      for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU, p = map.path(a), t = map.path(a + .01).sub(p).normalize(), s = i % 2 ? 1 : -1;
        if (i % 4 === 1) { for (let k = -4; k <= 4; k++) { const x = p.x - t.z * k * 7, z = p.z + t.x * k * 7; box(rock, x, 27 - k * k * .25, z, 9, 5, 9); } } // rock arch over the canyon
        else cyl(rock, p.x - t.z * 9.5 * s, W.ground(p.x - t.z * 9.5 * s, p.z + t.x * 9.5 * s) - 2, p.z + t.x * 9.5 * s, 2.6, 13 + rand() * 12, 1.7); }
      const l = spots(170, 6, 14, (x, y, z, s) => s < .3), c = lam(0x4f7f45);
      inst(new THREE.CapsuleGeometry(.4, 3, 3, 8), c, l, (o, p) => { o.position.set(p.x, p.y + 1.6 * p.s, p.z); o.scale.setScalar(p.s); }); l.forEach(p => obs.push({ t: 'cyl', x: p.x, z: p.z, r: .42 * p.s, y0: p.y, y1: p.y + 3.5 * p.s }));
      rocks(spots(110, 6, 14, (x, y, z, s) => s < .5), 0xa8552f);
    },
    islands() {
      const l = spots(230, 7, 22, (x, y, z, s) => y > 1.4 && y < 16 && s < .8);
      inst(new THREE.CylinderGeometry(.16, .28, 6, 6), lam(0x9a7650), l, (o, p) => { o.position.set(p.x, p.y + 2.8 * p.s, p.z); o.scale.setScalar(p.s); });
      const leaf = new THREE.ConeGeometry(2.7, 1.1, 7, 1, true); inst(leaf, lam(0x3f9a4c, { flatShading: true, side: THREE.DoubleSide }), l, (o, p) => { o.position.set(p.x, p.y + 5.9 * p.s, p.z); o.scale.setScalar(p.s); });
      l.forEach(p => obs.push({ t: 'cyl', x: p.x, z: p.z, r: .25 * p.s, y0: p.y, y1: p.y + 5.4 * p.s }, { t: 'cyl', x: p.x, z: p.z, r: 2.1 * p.s, y0: p.y + 5.4 * p.s, y1: p.y + 6.3 * p.s }));
      rocks(spots(70, 6, 20, (x, y) => y > -3), 0x8d918f);
      const [x, z] = isles[1], y = W.ground(x, z); for (let i = 0; i < 5; i++) cyl(lam(i % 2 ? 0xd9402f : 0xf6f6f2), x, y - 1 + i * 5, z, 3 - i * .25, 5, 2.75 - i * .25); // lighthouse
      const lamp = lam(0xfff0b0, { emissive: 0xffe08a }); glow.push(lamp); cyl(lamp, x, y + 24, z, 1.4, 2.4); cyl(lam(0xd9402f), x, y + 26.4, z, 2.2, 1.6, .2);
      for (let i = 0, k = 0; i < 60 && k < 12; i++) { const bx = (rand() - .5) * 800, bz = (rand() - .5) * 800; if (W.ground(bx, bz) > -5 || pathDist(bx, bz) < 8) continue; k++; box(lam(0xf4f4f0), bx, .7, bz, 3, 1.8, 9); box(lam(0x2f4a63), bx, 2.4, bz + 1.5, 2.2, 1.8, 3); }
    },
  };

  W.build = (id, diff, withGates) => {
    if (W.group) { scene.remove(W.group); W.group.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); [].concat(o.material).forEach(m => { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); }); if (o.isInstancedMesh) o.dispose(); }); }
    map = W.map = MAPS[id]; W.group = new THREE.Group; scene.add(W.group); obs = []; near = []; W.gates = []; winMat = []; glow = []; seed = 4242;
    // course: centers + directions first, terrain gets flattened under the pad
    let line = [];
    if (map.route) { const p = map.route.map(([x, z]) => new V(x * 64, 0, z * 64)); for (let i = 1; i < p.length; i++) { const d = p[i].clone().sub(p[i - 1]).normalize(), e = p[i + 1] ? p[i + 1].clone().sub(p[i]).normalize() : d; line.push([p[i - 1].clone().lerp(p[i], .5), d], [p[i], d.clone().add(e).normalize()]); } W.start.copy(p[0]); }
    else { for (let i = 0; i < map.n; i++) { const a = i / map.n * TAU * .97; line.push([map.path(a), map.path(a + .01).sub(map.path(a - .01)).normalize()]); } const r = map.path(0).length(); W.start.copy(map.path(-30 / r)); }
    const S = W.start, d0 = line[0][0].clone().sub(S); W.yaw = Math.atan2(-d0.x, -d0.z);
    const y0 = Math.max(map.h(S.x, S.z), map.water ? 3 : -99), hf = (x, z) => { const k = smooth(8, 26, Math.hypot(x - S.x, z - S.z)); return k ? y0 + (map.h(x, z) - y0) * k : y0; };

    const g = new THREE.PlaneGeometry(SIZE, SIZE, N, N).rotateX(-Math.PI / 2), P = g.attributes.position; H = new Float32Array(P.count); for (let i = 0; i < P.count; i++) P.setY(i, H[i] = hf(P.getX(i), P.getZ(i)));
    const col = new Float32Array(P.count * 3), c = new THREE.Color; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), s = 1 / Math.hypot(1, (hf(x + 2, z) - hf(x - 2, z)) / 4, (hf(x, z + 2) - hf(x, z - 2)) / 4); map.col(c, H[i], s, fbm(x / 14, z / 14, 2)).toArray(col, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const land = new THREE.Mesh(g, lam(0xffffff, { vertexColors: true, flatShading: true })); land.receiveShadow = true; land.castShadow = id !== 'city'; W.group.add(land);
    S.y = W.ground(S.x, S.z);
    if (map.water) { const w = put(new THREE.CircleGeometry(4000, 48).rotateX(-Math.PI / 2), lam(0x1d8fb8, { transparent: true, opacity: .86 }), 0, 0, 0); w.castShadow = false; }
    else { const f = put(new THREE.RingGeometry(SIZE * .45, 5000, 48).rotateX(-Math.PI / 2), lam(map.col(c, 5, 1, .4).getHex()), 0, -1.5, 0); f.castShadow = f.receiveShadow = false; }

    const pad = put(new THREE.CylinderGeometry(2.4, 2.4, .05, 32), lam(0x24313d), S.x, S.y + .01, S.z); pad.castShadow = false;
    const ring = put(new THREE.RingGeometry(1.7, 2, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }), S.x, S.y + .05, S.z); ring.castShadow = false;

    const R = diff.gate, tg = new THREE.TorusGeometry(R, .16, 10, 44);
    if (withGates) line.forEach(([p, n], i) => {
      let top = map.water ? 0 : -99; for (let a = 0; a < 8; a++) top = Math.max(top, W.ground(p.x + Math.cos(a) * R, p.z + Math.sin(a) * R)); top = Math.max(top, W.ground(p.x, p.z));
      const gt = { t: 'ring', c: new V(p.x, top + R + 1.2 + map.lift(i), p.z), n, R }; gt.mesh = put(tg, new THREE.MeshBasicMaterial({ color: map.gate, transparent: true }), gt.c.x, gt.c.y, gt.c.z, gt); gt.mesh.lookAt(gt.c.clone().add(n)); gt.mesh.receiveShadow = false; W.gates.push(gt);
    });
    else W.gates = line.map(([p]) => ({ c: p })); // keep scenery off the same lanes
    props[id](); if (!withGates) W.gates = [];
    W.group.updateMatrixWorld(true); W.night(dark);
  };
  W.night = on => { dark = on; winMat.forEach(m => { m.emissiveIntensity = on ? 1 : 0; }); glow.forEach(m => { m.emissiveIntensity = on ? 1.5 : .3; }); };
  return W;
}

export function makeDrone(paint = 0xff5a14) {
  const g = new THREE.Group, L = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o }), add = (geo, m, x, y, z, p = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const blk = L(0x27323d), org = L(paint, { emissive: paint, emissiveIntensity: .25 }), props = [];
  add(new THREE.BoxGeometry(.2, .09, .36), blk, 0, 0, 0); add(new THREE.BoxGeometry(.14, .06, .24), org, 0, .07, .02); add(new THREE.BoxGeometry(.09, .09, .07), L(0x9fb3c4), 0, .02, -.2);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z], i) => {
    const arm = add(new THREE.BoxGeometry(.045, .03, .46), blk, x * .15, 0, z * .15); arm.rotation.y = x * z * Math.PI / 4;
    add(new THREE.CylinderGeometry(.04, .04, .09, 10), blk, x * .3, .03, z * .3);
    add(new THREE.SphereGeometry(.032, 8, 6), new THREE.MeshBasicMaterial({ color: z < 0 ? 0x5dffb0 : 0xff2a2a }), x * .3, -.03, z * .3); // green nose, red tail
    const p = new THREE.Group; p.position.set(x * .3, .09, z * .3); g.add(p); add(new THREE.BoxGeometry(.38, .008, .035), z < 0 ? org : L(0xdfe7ee), 0, 0, 0, p);
    const disc = add(new THREE.CircleGeometry(.2, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0, p); disc.castShadow = false;
    p.dir = i === 0 || i === 3 ? -1 : 1; p.disc = disc; props.push(p);
  });
  g.props = props; g.rotation.order = 'YXZ'; return g;
}
