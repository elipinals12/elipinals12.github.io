import * as THREE from 'three';
import { Sim, DIFF, FOOT, hoverThr, clamp } from './sim.js';
import { makeWorld, MAPS, EDGE } from './world.js';
import { makeCops } from './cops.js';
import { DRONES, tune, buildDrone, levelOf, xpFor, payout, mult } from './drones.js';
import { makeCoins } from './coins.js';
const $ = id => document.getElementById(id), V = THREE.Vector3, root = document.documentElement, body = document.body, TAU = Math.PI * 2;

// ---------- settings
const S = { mode: 'learn', map: 'meadow', diff: 'easy', mouse: false, sound: true, cam: 0, best: {}, cash: 0, xp: 0, drone: 'whoop', own: ['whoop'], taught: [] };
try { Object.assign(S, JSON.parse(localStorage.getItem('quadcopsim') || '{}')); } catch (e) {}
if (!MAPS[S.map]) S.map = 'meadow'; if (!DIFF[S.diff]) S.diff = 'easy'; S.best ||= {};
for (const k of ['cash', 'xp']) if (!(S[k] >= 0 && isFinite(S[k]))) S[k] = 0; if (!Array.isArray(S.taught)) S.taught = []; S.own = ['whoop', ...(Array.isArray(S.own) ? S.own : []).filter(k => k !== 'whoop' && DRONES[k])]; if (!S.own.includes(S.drone)) S.drone = 'whoop';
const save = () => { try { localStorage.setItem('quadcopsim', JSON.stringify(S)); } catch (e) {} };
const MODES = { learn: 'Tutorial', race: 'Race', cops: 'Quad cops', free: 'Free fly' }, CAMS = ['Chase', 'FPV', 'Pilot on ground'];
if (!MODES[S.mode]) S.mode = 'learn';
const mapId = () => S.mode === 'learn' ? 'meadow' : S.map, bestKey = () => (S.mode === 'cops' ? 'cops-' : '') + S.map + '-' + S.diff, fmt = t => Math.floor(t / 60) + ':' + (t % 60).toFixed(2).padStart(5, '0');

// ---------- leaderboards, one per mode. rows: name, seconds, difficulty, map, (cops wrecked), drone
const stop = () => { if (play && !paused) pause(); }, T2 = r => Leaderboard.time(r[1]);
const boards = window.Leaderboard ? {
  cops: Leaderboard({ sheet: 'quadcopsin', title: () => 'Quad cops, ' + S.diff, order: 'desc', key: false, button: false, onShow: stop, filter: r => r[2] === S.diff, cols: [{ label: 'survived', value: T2 }, { label: 'where', value: r => MAPS[r[3]]?.name || '' }, { label: 'drone', value: r => DRONES[r[5]]?.name || '' }] }),
  race: Leaderboard({ sheet: 'quadracein', title: () => `${MAPS[S.map].name} race, ${S.diff}`, order: 'asc', key: false, button: false, onShow: stop, filter: r => r[2] === S.diff && r[3] === S.map && +r[1] > 0, cols: [{ label: 'time', value: T2 }, { label: 'drone', value: r => DRONES[r[4]]?.name || '' }] }),
} : {};
const board = () => boards[S.mode], lbBusy = () => Object.values(boards).some(b => b.busy);

// ---------- touch: two thumb sticks, played sideways
let TOUCH = matchMedia('(pointer: coarse)').matches; root.classList.toggle('touch', TOUCH);
const sideways = () => !TOUCH || innerWidth > innerHeight;

// ---------- scene
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setPixelRatio(Math.min(devicePixelRatio, TOUCH ? 1.4 : 1.75));
const scene = new THREE.Scene, cam = new THREE.PerspectiveCamera(65, 1, .08, 6000); scene.fog = new THREE.Fog(0xffffff, 250, 1300);
const hemi = new THREE.HemisphereLight(0xffffff, 0x889977, 1), sun = new THREE.DirectionalLight(0xffffff, 2); scene.add(hemi, sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(TOUCH ? 1024 : 2048, TOUCH ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 10, far: 520 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .12;
const skyU = { a: { value: new THREE.Color }, b: { value: new THREE.Color } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,pow(clamp(normalize(p).y*1.5,0.,1.),.6)),1.);\n#include <colorspace_fragment>\n}' }));
sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);
const stars = new THREE.Points(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 900 }, () => { const v = new V().randomDirection(); v.y = Math.abs(v.y); return v.multiplyScalar(4500); })), new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false })); scene.add(stars);
const world = makeWorld(scene), sim = new Sim, cops = makeCops(scene, world), coins = makeCoins(scene, world); let drone;
const head = new THREE.SpotLight(0xe8f2ff, 0, 70, .6, .6, 1.3); head.position.set(0, 0, -.25); head.target.position.set(0, -.8, -5);
function wear(id) {
  if (drone) { scene.remove(drone); drone.remove(head, head.target); drone.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
  drone = buildDrone(id); drone.add(head, head.target); scene.add(drone); sim.size = DRONES[id].size;
}
wear(S.drone);
const flat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });
const blob = new THREE.Mesh(new THREE.RingGeometry(.32, .42, 28).rotateX(-Math.PI / 2), flat(0xffffff, .75)); scene.add(blob); // spot right below you
const beacon = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 60, 32, 1, true), flat(0xff5a14, .35)); beacon.visible = false; scene.add(beacon);

const cell = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, 1.8, 16), new THREE.MeshBasicMaterial({ color: 0x35e07a })); cell.visible = false; scene.add(cell); // battery pickup

let C = {};
function theme(t) {
  root.dataset.theme = t; const dark = t === 'dark', m = world.map; if (!m) return;
  skyU.a.value.set(dark ? 0x060a18 : m.sky[0]); skyU.b.value.set(dark ? 0x25304f : m.sky[1]); scene.fog.color.copy(skyU.b.value); stars.visible = dark;
  hemi.color.set(dark ? 0x8ea6dc : 0xeaf4ff); hemi.groundColor.set(dark ? 0x2a3046 : 0x9a9a80); hemi.intensity = dark ? .75 : 1.5; sun.color.set(dark ? 0xa9c0ff : 0xfff0d8); sun.intensity = dark ? .75 : 2.3; head.intensity = dark ? 45 : 0;
  world.night(dark); const s = getComputedStyle(root); C = Object.fromEntries(['ink', 'soft', 'line', 'hot', 'panel'].map(k => [k, s.getPropertyValue('--' + k).trim()])); $('themeB').textContent = dark ? 'Dark' : 'Light';
}
const flipTheme = () => { S.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; save(); theme(S.theme); };

const hud = $('hud'), g2 = hud.getContext('2d'), safe = {}; let W, H;
function size() { W = innerWidth; H = innerHeight; const cs = getComputedStyle(root); for (const k of ['l', 'r', 'b']) safe[k] = parseFloat(cs.getPropertyValue('--s' + k)) || 0; renderer.setSize(W, H, false); cam.aspect = W / H; const r = Math.min(devicePixelRatio, 2); hud.width = W * r; hud.height = H * r; g2.setTransform(r, 0, 0, r, 0, 0); }
addEventListener('resize', size); size();

// ---------- input
const key = {}, st = { t: 0, y: 0, p: 0, r: 0, thr: 0 }, ms = { x: 0, y: 0 }; let play = false, paused = false;
const USED = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || lbBusy()) return;
  if (e.code === 'KeyL' && !e.repeat) return board()?.show();
  if (e.code === 'KeyT' && !e.repeat) return flipTheme();
  if (e.code === 'KeyN' && !e.repeat) { S.sound = !S.sound; save(); return labels(); }
  if (!play) { if (e.code === 'Escape' && body.classList.contains('hangar')) hangarOut(); return; }
  if (e.code === 'Escape' && !e.repeat) return paused ? ($('veil').dataset.k === 'pause' && resume()) : pause();
  if (paused) return;
  if (USED.has(e.code)) { e.preventDefault(); key[e.code] = true; }
  if (e.repeat) return;
  if (e.code === 'KeyC') nextCam();
  if (e.code === 'KeyR') reset();
  if (e.code === 'KeyM') { S.mouse = !S.mouse; save(); labels(); ms.x = ms.y = 0; S.mouse ? lock() : document.exitPointerLock?.(); say(S.mouse ? 'Mouse on' : 'Mouse off'); }
});
addEventListener('keyup', e => { key[e.code] = false; });
const nextCam = () => { S.cam = (S.cam + 1) % 3; save(); say(CAMS[S.cam]); snap = true; }, reset = () => S.mode === 'cops' ? start() : respawn();
const letGo = () => { for (const k in key) key[k] = false; th.L = th.R = null; };
addEventListener('blur', () => { letGo(); if (play && !paused) pause(); });
const gl = $('gl'), locked = () => document.pointerLockElement === gl;
const lock = () => { if (TOUCH) return; try { gl.requestPointerLock()?.catch?.(() => say('Click to grab the mouse')); } catch (e) {} };
gl.addEventListener('mousedown', () => { if (!play || paused || !S.mouse) return; locked() ? ms.x = ms.y = 0 : lock(); });
addEventListener('mousemove', e => { if (!locked() || paused) return; ms.x += e.movementX / 260; ms.y -= e.movementY / 260; const l = Math.hypot(ms.x, ms.y); if (l > 1) { ms.x /= l; ms.y /= l; } });
let wasLocked = false; document.addEventListener('pointerlockchange', () => { if (wasLocked && !locked() && S.mouse && play && !paused) pause(); wasLocked = locked(); });
addEventListener('wheel', e => { if (play && !paused && !sim.d.gps) st.thr = clamp(st.thr - Math.sign(e.deltaY) * .02, 0, 1); }, { passive: true });

// left half = left stick, right half = right stick. start on the drawn stick or anywhere on that side
const th = { L: null, R: null };
function layout() { const R = TOUCH ? clamp(Math.min(W, H) * .165, 46, 74) : H < 620 ? 38 : 52, y = H - R - 38, off = R * 2 + 26; return TOUCH ? { R, L: [R + 34 + safe.l, H - R - 32 - safe.b], Rt: [W - R - 34 - safe.r, H - R - 32 - safe.b] } : { R, L: [W / 2 - off, y], Rt: [W / 2 + off, y] }; }
gl.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') return; e.preventDefault();
  if (!TOUCH) { TOUCH = true; root.classList.add('touch'); labels(); }
  if (!play || paused) return; const o = layout(), side = e.clientX < W / 2 ? 'L' : 'R'; if (th[side]) return; const [cx, cy] = side === 'L' ? o.L : o.Rt, on = Math.hypot(e.clientX - cx, e.clientY - cy) < o.R * 1.35, manual = side === 'L' && !sim.d.gps;
  th[side] = { id: e.pointerId, R: o.R, x0: on ? cx : e.clientX, y0: on && !manual ? cy : e.clientY, thr: st.thr, x: 0, y: 0 }; try { gl.setPointerCapture(e.pointerId); } catch (e) {} move(e);
});
function move(e) { for (const k of ['L', 'R']) { const t = th[k]; if (!t || t.id !== e.pointerId) continue; let x = (e.clientX - t.x0) / t.R, y = (t.y0 - e.clientY) / t.R; if (k === 'L' && !sim.d.gps) { st.thr = clamp(t.thr + y / 2, 0, 1); t.x = clamp(x, -1, 1); } else { const l = Math.max(1, Math.hypot(x, y)); t.x = x / l; t.y = y / l; } } }
gl.addEventListener('pointermove', move);
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { for (const k of ['L', 'R']) if (th[k]?.id === e.pointerId) th[k] = null; if (e.target.dataset?.a !== 'hover') return; key.Space = false; });
addEventListener('contextmenu', e => { if (TOUCH) e.preventDefault(); }); document.addEventListener('gesturestart', e => e.preventDefault());
$('pads').addEventListener('pointerdown', e => { const a = e.target.dataset.a; if (!a || !play || paused) return; e.preventDefault(); if (a === 'pause') pause(); if (a === 'cam') nextCam(); if (a === 'reset') reset(); if (a === 'hover') key.Space = true; });
document.addEventListener('visibilitychange', () => { if (document.hidden && play && !paused) pause(); });
$('turnM').onclick = () => menu();
async function goWide() { if (!TOUCH) return; try { await root.requestFullscreen?.(); await screen.orientation?.lock?.('landscape'); } catch (e) {} }

function sticks(dt) {
  const k = c => key[c] ? 1 : 0, go = (v, to, up, dn) => { const r = (to && Math.sign(to) !== -Math.sign(v) ? up : dn) * dt; return v + clamp(to - v, -r, r); };
  st.y = go(st.y, k('KeyD') - k('KeyA'), 4, 9); st.t = go(st.t, k('KeyW') - k('KeyS'), 5, 9);
  st.thr = clamp(st.thr + (k('KeyW') - k('KeyS')) * dt * .75, 0, 1); if (key.Space) st.thr += (Math.min(1, hoverThr(sim.d) / Math.sqrt(Math.max(sim.up().y, .5) ** (4 / 3))) - st.thr) * (1 - Math.exp(-dt * 14));
  const dead1 = v => Math.abs(v) < .1 ? 0 : (v - Math.sign(v) * .1) / .9; if (th.L) { st.y = dead1(th.L.x); if (sim.d.gps) st.t = dead1(th.L.y); }
  const kp = k('ArrowUp') - k('ArrowDown'), kr = k('ArrowRight') - k('ArrowLeft');
  if (sim.d.rate) { ms.x *= Math.exp(-dt * 5); ms.y *= Math.exp(-dt * 5); }
  const dz = v => Math.abs(v) < .06 ? 0 : v, on = S.mouse && locked();
  st.kp = go(st.kp || 0, kp, 4.5, 9); st.kr = go(st.kr || 0, kr, 4.5, 9);
  if (th.R) { st.kp = dead1(th.R.y); st.kr = dead1(th.R.x); }
  st.p = clamp(st.kp + (on ? dz(ms.y) : 0), -1, 1); st.r = clamp(st.kr + (on ? dz(ms.x) : 0), -1, 1);
}

// ---------- sound
let au; function sound() {
  if (!au) { try { const x = new (window.AudioContext || window.webkitAudioContext), g = x.createGain(), f = x.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0; f.connect(g).connect(x.destination); au = { x, g, f, o: [0, 1, 2, 3].map(() => { const o = x.createOscillator(); o.type = 'sawtooth'; o.connect(f); o.start(); return o; }) }; } catch (e) { return; } }
  au.x.resume();
}
let siren; function wail() { if (!au) return; if (!siren) { const o = au.x.createOscillator(), g = au.x.createGain(); o.type = 'square'; g.gain.value = 0; o.connect(g).connect(au.f); o.start(); siren = { o, g }; } const t = au.x.currentTime, on = play && !paused && S.sound && S.mode === 'cops' && cops.near < 70; siren.o.frequency.setTargetAtTime((t * 2.2 | 0) % 2 ? 620 : 830, t, .02); siren.g.gain.setTargetAtTime(on ? .05 * (1 - cops.near / 70) : 0, t, .08); }
function hum() { if (!au) return; const t = au.x.currentTime, on = play && !paused && S.sound && !sim.crashed; let a = 0; sim.motors.forEach((m, i) => { a += m / 4; au.o[i].frequency.setTargetAtTime(70 + m * 330 + i * 2.5, t, .04); }); au.f.frequency.setTargetAtTime(500 + a * 1900, t, .05); au.g.gain.setTargetAtTime(on ? .012 + a * .05 : 0, t, .05); }
function beep(f, d = .12, type = 'triangle') { if (!au || !S.sound) return; const o = au.x.createOscillator(), g = au.x.createGain(), t = au.x.currentTime; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(au.x.destination); o.start(); o.stop(t + d); }

// ---------- lessons. go(x) returns progress 0..1; stick = [side, dx, dy] to light up on the hud
const alt = () => sim.pos.y - world.surface(sim.pos), speed = () => sim.vel.length();
let L = null; // live lesson state
const fwd = y => new V(-Math.sin(y), 0, -Math.cos(y)), moved = (f, r) => () => { const d = sim.pos.clone().sub(L.p), F = fwd(L.yaw); return (f * d.dot(F) + r * (d.z * F.x - d.x * F.z)) / 12; };
const mark = (f, r) => { const F = fwd(L.yaw), p = sim.pos.clone().addScaledVector(F, f); p.x -= F.z * r; p.z += F.x * r; L.to = p; beacon.visible = true; beacon.position.set(p.x, world.ground(p.x, p.z) + 28, p.z); };
const reach = () => { const d = Math.hypot(sim.pos.x - L.to.x, sim.pos.z - L.to.z); L.d0 ||= d; return d < 4 ? 1 : clamp(1 - d / L.d0, 0, .97); };
const hold = (ok, s) => dt => (L.n = ok() ? (L.n || 0) + dt : Math.max(0, (L.n || 0) - dt)) / s;
const T = (e, m, h) => ({ easy: e, medium: m, hard: h ?? m });
// same hints, worded for thumbs
const THUMB = [['tap W and S', 'nudge the left stick'], ['tap arrows', 'nudge the right stick'], ['↑ and D together, plus a little →', 'right stick up and left stick right, plus a little roll'], ['↑ and D together', 'right stick up and left stick right together'], ['Same thing with A and ←', 'Same thing to the left'], ['Same thing with A', 'Same thing with left stick left'], ['Tap ', 'Nudge '], ['tap of', 'nudge of'], ['Space sets', 'The Hover button sets'], ['hold ← or →', 'hold the right stick sideways'], ['punch W', 'punch the throttle'], ['ease off with S', 'ease the left stick down'], ['A', 'left stick left', 1], ['D', 'left stick right', 1], ['W', 'left stick up', 1], ['S', 'left stick down', 1], ['↑', 'right stick up'], ['↓', 'right stick down'], ['←', 'right stick left'], ['→', 'right stick right']];
const say4 = t => { if (!TOUCH) return t; for (const [a, b, word] of THUMB) { t = t.replace(new RegExp(word ? '\\b' + a + '\\b' : a, 'gi'.slice(0, word ? 1 : 2)), b); } return t.replace(/(^|[.] )([a-z])/g, (m, a, c) => a + c.toUpperCase()); };
const LESSONS = [
  { t: 'Climb to 5 m', h: T('Hold W. That\'s throttle.', 'Hold W until it lifts. Throttle stays where you leave it.'), stick: ['L', 0, 1], go: () => alt() / 5 },
  { t: 'Hover for 3 seconds', h: T('Let go. It holds itself.', 'Space sets hover throttle. Tap W and S to fix drift.', 'Space sets hover throttle. Tap arrows to stay level.'), go: hold(() => alt() > 1.5 && speed() < 1.6, 3) },
  { t: 'Turn left', h: T('A is yaw. It spins without going anywhere.', 'A is yaw. Keep your height.'), stick: ['L', -1, 0], go: () => L.turn / 1.5 },
  { t: 'Turn right', h: T('D yaws the other way.', 'D yaws the other way.'), stick: ['L', 1, 0], go: () => -L.turn / 1.5 },
  { t: 'Fly forward to the beacon', h: T('↑ tips the nose down. That\'s pitch.', '↑ pitches forward. Tilting loses lift, so add W.', 'Tap ↑ to tilt, let go, and it stays tilted. ↓ levels.'), stick: ['R', 0, 1], init: () => mark(32, 0), go: reach },
  { t: 'Stop', h: T('Let go and it brakes.', 'No brakes. Tilt back with ↓ until you stop.'), go: hold(() => speed() < 1.5 && alt() > .8, 1) },
  { t: 'Back up 12 m', h: T('↓ pitches back.', '↓ pitches back.', 'Small tap of ↓, then ↑ to level.'), stick: ['R', 0, -1], go: moved(-1, 0) },
  { t: 'Slide left 12 m', h: T('← is roll. The nose stays put.', '← is roll. The nose stays put.', 'Tap ← to lean, → to level.'), stick: ['R', -1, 0], go: moved(0, -1) },
  { t: 'Slide right 12 m', h: T('→ rolls right.', '→ rolls right.', 'Tap → to lean, ← to level.'), stick: ['R', 1, 0], go: moved(0, 1) },
  { t: 'Beacon on the right', h: T('↑ and D together make a curve.', '↑ and D together, plus a little →.', 'Lean right, then ↓ pulls you around the turn.'), init: () => mark(18, 24), go: reach },
  { t: 'Beacon on the left', h: T('Same thing with A.', 'Same thing with A and ←.', 'Mirror it.'), init: () => mark(18, -24), go: reach },
  { t: 'Do a flip', only: 'hard', h: T('', '', 'Get above 15 m, punch W, then hold ← or → all the way around.'), stick: ['R', 1, 0], go: () => { const u = sim.up().y; if (u < -.6) L.inv = true; if (sim.crashed) L.inv = false; return L.inv ? (u > .85 ? 1 : .75) : Math.max(0, (1 - u) / 3); } },
  { t: 'Land on the pad', h: T('Fly over the beacon, then hold S.', 'Get over the beacon, then ease off with S. Slow is good.'), stick: ['L', 0, -1], init: () => { L.to = world.start; beacon.visible = true; beacon.position.set(world.start.x, world.start.y + 28, world.start.z); }, go: () => { const d = Math.hypot(sim.pos.x - world.start.x, sim.pos.z - world.start.z); return sim.grounded && d < 4 ? 1 : clamp(1 - d / 60, 0, .8); } },
];
let step = 0, steps = [];
function lesson() { const s = steps[step]; L = { p: sim.pos.clone(), yaw: camYaw = sim.up().y > .3 ? sim.yaw() : camYaw, turn: 0 }; beacon.visible = false; s.init?.(); $('taskT').textContent = s.t; $('taskH').textContent = say4(s.h[S.diff]); }

// ---------- game
let gi = 0, clock = 0, running = false, dead = 0, camYaw = 0, last = new V, flashT, gust = 0;
const say = (t, ms = 1100) => { const f = $('flash'); f.textContent = t; f.classList.add('on'); clearTimeout(flashT); flashT = setTimeout(() => f.classList.remove('on'), ms); };
function build() { world.build(mapId(), DIFF[S.diff], S.mode === 'race' || S.mode === 'free'); theme(root.dataset.theme); paint(); spawnPad(); coins.build(S.mode); }
function spawnPad() { sim.d = tune(S.diff, S.drone, S.mode === 'cops'); sim.reset(world.start.clone().setY(world.start.y + FOOT * sim.size), world.yaw, false); zero(0); }
function zero(thr) { Object.assign(st, { t: 0, y: 0, p: 0, r: 0, kp: 0, kr: 0, thr }); ms.x = ms.y = 0; camYaw = sim.yaw(); last.copy(sim.pos); world.focus(sim.pos); dead = 0; snap = true; }
function paint() { world.gates.forEach((g, i) => { const m = g.mesh.material, k = S.mode === 'free' ? 0 : i - gi; m.opacity = k === 0 ? 1 : k === 1 ? .55 : k < 0 ? .12 : .28; m.color.set(k < 0 ? 0x9fb0bd : world.map.gate); }); }
// quad cops: score is how long you last. batteries add hull
let HULL = 3, hull = 3, wrecks = 0, inv = 0, cells = 0;
function newCell() {
  const p = new V; for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, r = 55 + Math.random() * 50; p.set(sim.pos.x + Math.cos(a) * r, 0, sim.pos.z + Math.sin(a) * r); if (world.map.route) p.x = Math.round(p.x / 64) * 64; if (Math.hypot(p.x, p.z) > 400) continue; const l = world.nearOf(p); p.y = 500; p.y = world.surface(p, l) + 3 + Math.random() * 5; if (!world.blocked(p, l, 2)) break; }
  if (Math.hypot(p.x, p.z) > 400) p.set(world.start.x, world.start.y + 5, world.start.z);
  cell.position.copy(p); cell.visible = true; beacon.visible = true; beacon.material.color.set(0x35e07a); beacon.scale.set(.25, 1, .25); beacon.position.set(p.x, p.y + 27, p.z);
}
function lift(p) { const l = world.nearOf(p), q = new V(p.x, 500, p.z); q.y = Math.max(world.surface(q, l) + 7, Math.min(p.y, 90)); for (let i = 0; i < 20 && world.blocked(q, l, .8); i++) q.y += 2; return q; }
function hurt(why) { if (inv > 0) return false; hull--; inv = 2; beep(90, .4, 'sawtooth'); say(hull > 0 ? why + ', ' + hull + ' hull left' : 'Wrecked'); cops.boom(sim.pos, 1); if (hull <= 0) { sim.crashed = true; sim.w.set(5, 3, 7); dead = 1.6; } return true; }
// money. run = what this flight has made so far, paid out when it ends however it ends
const run = { base: 0, coins: 0 }, usd = n => '$' + Math.floor(n).toLocaleString();
function pay() {
  const n = payout(run.base, run.coins, S.diff, S.xp), c = run.coins, l = levelOf(S.xp); run.base = run.coins = 0; if (!n) return '';
  S.cash += n; S.xp += n; save(); const up = levelOf(S.xp); return `\nEarned ${usd(n)}${c ? `, ${c} coin${c === 1 ? '' : 's'} for ×${mult(c).toFixed(2)}` : ''}.` + (up > l ? `\nLevel ${up}. Everything pays 5% more.` : '');
}
addEventListener('pagehide', () => { pay(); });
function chase(dt) {
  inv -= dt; cell.rotation.y += dt * 2; cell.rotation.z = .4;
  if (hull > 0) { clock += dt; run.base += dt * cops.level * 1.5; }
  const lv = cops.level;
  cops.update(dt, clock, sim, S.diff, {
    hit: (dir, c) => { if (!hurt(c ? 'Rammed' : 'Shot')) return false; sim.vel.addScaledVector(dir, c ? 5 + c.T.size : 4); return true; },
    kill: (c, d) => { beep(130, .25, 'square'); if (d < 70 && hull > 0) { wrecks++; run.base += 12 * c.T.hp; say(c.type + ' down', 800); } },
  });
  if (cops.level > lv) { say('★'.repeat(cops.level)); beep(440, .3, 'square'); }
  if (!sim.crashed && sim.pos.distanceTo(cell.position) < 3.2) { cells++; const fix = hull < HULL; if (fix) hull++; else inv = 4; beep(990, .25); say(fix ? '+1 hull' : 'Hull full, 4 s shield', 800); newCell(); }
}
function busted() {
  const k = bestKey(), old = S.best[k] || 0, rec = clock > old; if (rec) { S.best[k] = clock; save(); }
  const paid = pay(); card('win', 'You lasted ' + fmt(clock), `${wrecks} cop${wrecks === 1 ? '' : 's'} wrecked.\n` + (rec ? 'New best.' : 'Best is ' + fmt(old) + '.') + paid, [['Again', start], ...lbBtn(), ['Menu', menu]]);
  board()?.submit(+clock.toFixed(2), S.diff, S.map, wrecks, S.drone);
}
function start() {
  gi = 0; clock = 0; running = false; play = true; paused = false; letGo(); body.className = S.mode; $('pads').querySelector('[data-a=hover]').hidden = !!DIFF[S.diff].gps; goWide(); $('veil').classList.remove('on'); document.activeElement?.blur(); spawnPad(); paint(); beacon.visible = cell.visible = false; beacon.scale.set(1, 1, 1); beacon.material.color.set(0xff5a14); cops.clear(); pay(); coins.reset(); sound(); if (S.mouse) lock();
  if (S.mode === 'learn') { steps = LESSONS.filter(s => !s.only || s.only === S.diff); step = 0; lesson(); }
  if (S.mode === 'cops') { hull = HULL = DRONES[S.drone].hull; wrecks = cells = 0; inv = 3; sim.reset(lift(world.start), world.yaw, true); zero(hoverThr(sim.d)); newCell(); say('Run'); }
}
function respawn() {
  if (S.mode === 'cops') { if (hull <= 0) return busted(); const p = sim.pos.clone(), l = Math.hypot(p.x, p.z); if (l > EDGE - 80) p.multiplyScalar((EDGE - 120) / l); sim.reset(lift(p), camYaw, true); zero(hoverThr(sim.d)); inv = 2.5; return; }
  if (S.mode === 'race' && gi > 0) { const g = world.gates[gi - 1], n = world.gates[gi].c.clone().sub(g.c); sim.reset(g.c, Math.atan2(-n.x, -n.z), true); zero(hoverThr(sim.d)); }
  else if (S.mode === 'learn' && step > 0) { sim.reset(world.start.clone().setY(world.start.y + 6), world.yaw, true); zero(hoverThr(sim.d)); }
  else spawnPad();
  if (S.mode === 'learn') lesson();
}
function card(k, t, p, btns) { paused = true; letGo(); if (locked()) document.exitPointerLock(); const v = $('veil'); v.dataset.k = k; v.classList.add('on'); $('cardT').textContent = t; $('cardP').textContent = p; $('cardB').replaceChildren(...btns.map(([l, f]) => { const b = document.createElement('button'); b.textContent = l; b.onclick = f; return b; })); $('cardB').firstChild.focus(); }
const keysTxt = 'W S throttle, A D yaw, arrows tilt\nC camera, R reset, M mouse, T theme, N sound';
const pause = () => card('pause', 'Paused', TOUCH ? '' : keysTxt, [['Resume', resume], ['Restart', start], ['Menu', menu]]);
function resume() { paused = false; $('veil').classList.remove('on'); document.activeElement?.blur(); if (S.mouse) lock(); }
function menu() { play = false; paused = false; gi = 0; beacon.visible = cell.visible = false; cops.clear(); pay(); body.className = 'menu'; if (TOUCH && document.fullscreenElement) document.exitFullscreen().catch(() => {}); $('veil').classList.remove('on'); if (locked()) document.exitPointerLock(); spawnPad(); paint(); labels(); $('go').focus(); }
const lbBtn = () => board() ? [['🏆 Leaderboard', () => board().show()]] : [];
const pick = (o) => { Object.assign(S, o); save(); labels(); build(); };
function win() {
  const nd = { easy: 'medium', medium: 'hard' }[S.diff];
  if (S.mode === 'learn') { beep(880, .4); if (!S.taught.includes(S.diff)) { S.taught.push(S.diff); run.base += 100; } return card('win', 'You know the sticks', 'Every quad flies on those four inputs.' + pay(), [['Race the meadow', () => { pick({ mode: 'race', map: 'meadow' }); start(); }], ...(nd ? [['Same lessons on ' + nd, () => { pick({ diff: nd }); start(); }]] : []), ['Menu', menu]]); }
  const k = bestKey(), old = S.best[k], rec = !old || clock < old; if (rec) { S.best[k] = clock; save(); } beep(880, .4); run.base += gi * 6 + (rec ? 40 : 0); const paid = pay();
  card('win', fmt(clock), (rec ? (old ? 'New best, was ' + fmt(old) + '.' : 'First time on the board.') : 'Best is ' + fmt(old) + '.') + paid, [['Again', start], ...lbBtn(), ['Menu', menu]]);
  board()?.submit(+clock.toFixed(2), S.diff, S.map, S.drone);
}

function tick(dt) {
  sticks(dt); world.focus(sim.pos); gust += dt;
  const w = S.mode === 'learn' ? 0 : sim.d.wind * world.map.wind * (.7 + .3 * Math.sin(gust * .7) + .25 * Math.sin(gust * 1.9)); sim.wind.set(w * .8, 0, w * .6);
  const n = Math.max(1, Math.ceil(dt / (1 / 240))); let hit;
  for (let i = 0; i < n; i++) { last.copy(sim.pos); hit = sim.step(dt / n, st, world) || hit; if (L && S.mode === 'learn') L.turn += sim.w.y * dt / n; if (S.mode === 'race' && !sim.crashed) gate(); if (paused) return; }
  if (S.mode === 'cops') { if (hit) { inv = 0; hurt(hit); dead = 1.3; } chase(dt); }
  else if (hit) { say(hit); beep(90, .4, 'sawtooth'); dead = 1.3; }
  const out = Math.hypot(sim.pos.x, sim.pos.z); if (!dead && (out > EDGE || sim.pos.y > 320)) { if (S.mode === 'cops') { inv = 0; hurt('Signal lost'); sim.crashed = true; dead = hull > 0 ? .3 : 1; } else { say('Signal lost'); dead = .01; } } else if (!dead && (out > EDGE - 70 || sim.pos.y > 280)) say('Weak signal, turn back', 300);
  if (S.mode === 'race') { if (!running && !sim.grounded) running = true; if (running) clock += dt; }
  if (S.mode === 'learn' && !sim.crashed) { const p = steps[step].go(dt); $('taskB').style.transform = `scaleX(${clamp(p, 0, 1)})`; if (p >= 1) { beep(660 + step * 25); step++; if (step >= steps.length) return win(); say('Nice', 700); lesson(); } }
  if (!sim.crashed && !paused) { const got = coins.update(dt, sim.pos, 1.7 + .32 * sim.size); if (got) { run.coins += got; beep(1180 + Math.min(run.coins, 25) * 24, .14, 'sine'); } } else coins.update(dt, null, 0);
  if (dead && (dead -= dt) <= 0) respawn();
}
function gate() {
  const g = world.gates[gi]; if (!g) return; const a = last.clone().sub(g.c).dot(g.n), b = sim.pos.clone().sub(g.c).dot(g.n);
  if (a * b > 0 || a === b || sim.pos.distanceTo(g.c) > g.R) return;
  gi++; beep(620 + gi * 20); paint(); if (gi >= world.gates.length) win();
}

// ---------- camera
let snap = true, spin = 0; const look = new V, cp = new V;
function camera(dt) {
  drone.visible = !(play && S.mode === 'cops' && inv > 0 && (performance.now() / 90 | 0) % 2); let fov = 65;
  if (!play) { spin += dt * .07; const s = world.start, near = body.classList.contains('hangar'), r = near ? .55 + sim.size * 1.6 : 34; cp.set(s.x + Math.cos(spin) * r, 0, s.z + Math.sin(spin) * r); cp.y = near ? s.y + .25 + sim.size * .75 : Math.max(world.ground(cp.x, cp.z) + 7, s.y + 13); world.focus(cp); cam.position.copy(cp); look.copy(s); look.y += near ? .2 * sim.size : 5; cam.up.set(0, 1, 0); cam.lookAt(look); const pw = $(near ? 'hangar' : 'menu').offsetWidth, tall = pw > W * .8; cam.setViewOffset(W, H, tall ? 0 : -pw / 2, tall && near ? H * .31 : 0, W, H); snap = true; }
  else {
    cam.clearViewOffset(); if (sim.up().y > .25) { let d = sim.yaw() - camYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); camYaw += d * (1 - Math.exp(-dt * 7)); }
    if (S.cam === 1 && !sim.crashed) { drone.visible = false; fov = 92; cam.position.copy(sim.pos).add(new V(0, .05, -.12).multiplyScalar(sim.size).applyQuaternion(sim.q)); cam.quaternion.copy(sim.q).multiply(new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), sim.d.cam * Math.PI / 180)); }
    else if (S.cam === 2) { const s = world.start, F = fwd(world.yaw); cam.position.set(s.x - F.x * 6, 0, s.z - F.z * 6); cam.position.y = world.ground(cam.position.x, cam.position.z) + 1.75; const d = cam.position.distanceTo(sim.pos); fov = clamp(65 - d * .55, 14, 65); cam.lookAt(sim.pos); }
    else {
      const F = fwd(camYaw), hd = sim.pos.clone(); const z = sim.size, far = 2.2 + z * 1.4; hd.y += .35 * z; const to = hd.clone().addScaledVector(F, -far); to.y += far * (.23 + .05 * z); let k = 1; for (let i = 1; i <= 8; i++) { cp.lerpVectors(hd, to, i / 8); if (world.blocked(cp)) { k = Math.max(.15, (i - 1) / 8); break; } }
      cp.lerpVectors(hd, to, k); cam.position.copy(cp); look.copy(sim.pos).addScaledVector(F, 4); look.y += .3 + z * .25; cam.lookAt(look);
    }
  }
  cam.fov = snap ? fov : cam.fov + (fov - cam.fov) * Math.min(1, dt * 10); snap = false; cam.updateProjectionMatrix();
}

// ---------- hud
const txt = (s, x, y, c = C.ink, f = 15) => { g2.fillStyle = c; g2.font = `600 ${f}px "Saira Semi Condensed", sans-serif`; g2.fillText(s, x, y); };
function stick(cx, cy, R, x, y, keys, names, hint, hov) {
  g2.fillStyle = C.panel; g2.globalAlpha = TOUCH ? .6 : 1; g2.beginPath(); g2.roundRect(cx - R - 24, cy - R - 24, 2 * R + 48, 2 * R + 48, 8); g2.fill(); g2.globalAlpha = 1;
  g2.strokeStyle = C.line; g2.lineWidth = 2; g2.beginPath(); g2.arc(cx, cy, R, 0, TAU); g2.moveTo(cx - R, cy); g2.lineTo(cx + R, cy); g2.moveTo(cx, cy - R); g2.lineTo(cx, cy + R); g2.stroke();
  [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([a, b], i) => txt(keys[i], cx + a * (R + 12), cy + b * (R + 12), C.ink));
  txt(names[0], cx + 5 + names[0].length * 3, cy - R * .62, C.soft, 13); txt(names[1], cx - R * .55, cy - 9, C.soft, 13);
  if (hov != null) { const hy = cy - hov * R; g2.strokeStyle = C.hot; g2.beginPath(); g2.moveTo(cx - 13, hy); g2.lineTo(cx + 13, hy); g2.stroke(); txt('hover', cx + 31, hy + 1, C.hot, 13); }
  if (hint) { const k = (performance.now() / 900) % 1; g2.globalAlpha = 1 - k; g2.strokeStyle = C.hot; g2.lineWidth = 4; g2.beginPath(); g2.arc(cx + hint[1] * R * k, cy - hint[2] * R * k, 13, 0, TAU); g2.stroke(); g2.globalAlpha = 1; }
  const l = Math.max(1, Math.hypot(x, y)), px = cx + x / l * R, py = cy - y / l * R; g2.strokeStyle = C.ink; g2.lineWidth = 5; g2.beginPath(); g2.moveTo(cx, cy); g2.lineTo(px, py); g2.stroke(); g2.fillStyle = C.hot; g2.beginPath(); g2.arc(px, py, 11, 0, TAU); g2.fill();
}
const purse = () => `<small class="gold">${run.coins} coin${run.coins === 1 ? '' : 's'} ×${mult(run.coins).toFixed(2)}</small>`;
const proj = new V, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
function drawHud() {
  g2.clearRect(0, 0, W, H); g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.lineCap = 'round';
  const o = layout(), R = o.R, y = o.L[1], gps = sim.d.gps, hint = S.mode === 'learn' && steps[step]?.stick;
  stick(...o.L, R, st.y, gps ? st.t : st.thr * 2 - 1, TOUCH ? '    ' : 'WSAD', [gps ? 'climb' : 'throttle', 'yaw'], hint && hint[0] === 'L' && hint, gps ? null : hoverThr(sim.d) * 2 - 1);
  stick(...o.Rt, R, st.r, st.p, TOUCH ? '    ' : '↑↓←→', ['pitch', 'roll'], hint && hint[0] === 'R' && hint);
  // motor speeds
  if (!TOUCH) { const mx = W / 2, a = R * .42; g2.fillStyle = C.panel; g2.beginPath(); g2.roundRect(mx - R * .92, y - R - 24, R * 1.84, 2 * R + 48, 8); g2.fill();
  g2.strokeStyle = C.soft; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(mx - a, y - a); g2.lineTo(mx + a, y + a); g2.moveTo(mx + a, y - a); g2.lineTo(mx - a, y + a); g2.stroke(); txt('nose', mx, y - R - 8, C.soft, 13); txt('motors', mx, y + R + 10, C.soft, 13);
  sim.motors.forEach((m, i) => { const x = mx + (i % 2 ? a : -a), z = y + (i > 1 ? a : -a), r = R * .33; g2.fillStyle = C.line; g2.beginPath(); g2.arc(x, z, r, 0, TAU); g2.fill(); g2.fillStyle = C.hot; g2.beginPath(); g2.arc(x, z, r * Math.sqrt(m), 0, TAU); g2.fill(); }); }

  if (S.cam === 1 && !sim.crashed) { // horizon + crosshair
    const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'), f = H / 2 / Math.tan(cam.fov * Math.PI / 360); g2.save(); g2.translate(W / 2, H / 2); g2.strokeStyle = '#fff'; g2.shadowColor = '#000'; g2.shadowBlur = 4; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(-9, 0); g2.lineTo(9, 0); g2.moveTo(0, -9); g2.lineTo(0, 9); g2.stroke();
    if (Math.abs(e.x) < 1.2) { g2.rotate(e.z); const o = Math.tan(e.x) * f; g2.globalAlpha = .8; g2.beginPath(); g2.moveTo(-150, o); g2.lineTo(-45, o); g2.moveTo(45, o); g2.lineTo(150, o); g2.stroke(); } g2.restore();
  }
  // where next
  const to = S.mode === 'race' ? world.gates[gi]?.c : S.mode === 'learn' && beacon.visible ? L.to : S.mode === 'cops' ? cell.position : null;
  if (to) {
    proj.copy(to); if (S.mode === 'learn') proj.y = sim.pos.y; const d = proj.distanceTo(sim.pos); proj.applyMatrix4(cam.matrixWorldInverse); const behind = proj.z > 0; let vx = proj.x, vy = -proj.y; proj.applyMatrix4(cam.projectionMatrix);
    let x = (proj.x + 1) / 2 * W, yy = (1 - proj.y) / 2 * H; const seen = !behind && x > 50 && x < W - 50 && yy > 120 && yy < H - 60; g2.save(); g2.shadowColor = '#000'; g2.shadowBlur = 5;
    if (!seen) { if (!behind) { vx = x - W / 2; vy = yy - H / 2; } const an = Math.atan2(vy, vx || .01), r = Math.min(W, H) * .27; x = W / 2 + Math.cos(an) * r; yy = H / 2 + Math.sin(an) * r; g2.translate(x, yy); g2.rotate(an); g2.fillStyle = S.mode === 'cops' ? '#35e07a' : '#' + world.map.gate.toString(16).padStart(6, '0'); g2.beginPath(); g2.moveTo(24, 0); g2.lineTo(-10, -15); g2.lineTo(-4, 0); g2.lineTo(-10, 15); g2.fill(); g2.rotate(-an); txt(Math.round(d) + ' m', 0, 32, '#fff', 17); }
    else if (d > 12) txt(Math.round(d) + ' m', x, yy, '#fff', 17); g2.restore();
  }
  if (S.mode === 'cops' && cops.near < 45 && !calm) { // siren light washing in from the sides
    const a = .5 * (1 - cops.near / 45), p = Math.sin(performance.now() / 150), w = W * .16; [[0, w, '255,30,30', p], [W, W - w, '50,110,255', -p]].forEach(([x0, x1, c, k]) => { const g = g2.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, `rgba(${c},${a * Math.max(0, k)})`); g.addColorStop(1, `rgba(${c},0)`); g2.fillStyle = g; g2.fillRect(Math.min(x0, x1), 0, w, H); });
  }
  if (S.mode === 'cops') for (const c of cops.list) { // red ticks point at cops you can't see
    proj.copy(c.pos); const d = proj.distanceTo(sim.pos); if (d > 70) continue; proj.applyMatrix4(cam.matrixWorldInverse); const b = proj.z > 0, vx = proj.x, vy = -proj.y; proj.applyMatrix4(cam.projectionMatrix); if (!b && Math.abs(proj.x) < 1 && Math.abs(proj.y) < 1) continue;
    const an = Math.atan2(vy, vx || .01), r = Math.min(W, H) * .36, s = 8 + 14 * (1 - d / 70); g2.save(); g2.translate(W / 2 + Math.cos(an) * r, H * .4 + Math.sin(an) * r * .75); g2.rotate(an); g2.fillStyle = '#ff2b2b'; g2.shadowColor = '#000'; g2.shadowBlur = 4; g2.beginPath(); g2.moveTo(s, 0); g2.lineTo(-s * .4, -s); g2.lineTo(-s * .4, s); g2.fill(); g2.restore();
  }
  const wnd = sim.wind.length(); $('read').textContent = `${Math.max(0, alt() - FOOT * sim.size).toFixed(1)} m high\n${(speed() * 3.6).toFixed(0)} km/h\n${sim.d.name}${wnd > .1 ? '\nwind ' + (wnd * 3.6).toFixed(0) + ' km/h' : ''}`;
  if (S.mode === 'race') $('clock').innerHTML = `${fmt(clock)}<small>gate ${Math.min(gi + 1, world.gates.length)} of ${world.gates.length}</small>${purse()}`; 
  else if (S.mode === 'cops') $('clock').innerHTML = `${fmt(clock)}<small>${'★'.repeat(cops.level)}${'☆'.repeat(6 - cops.level)}</small><small>hull ${'■'.repeat(Math.max(0, hull))}${'□'.repeat(HULL - Math.max(0, hull))}</small>${purse()}`;
  else $('clock').innerHTML = S.mode === 'free' ? purse() : '';
}

// ---------- loop
let prev = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - prev) / 1000); prev = now;
  if (play && !paused && sideways()) tick(dt); else if (!play) coins.update(dt, null, 0);
  drone.position.copy(sim.pos); drone.quaternion.copy(sim.q); drone.props.forEach((p, i) => { const m = paused ? 0 : sim.motors[i]; p.rotation.y += p.dir * m * dt * 95; p.disc.visible = sim.motors[i] > .1; });
  const s = world.surface(sim.pos); blob.position.set(sim.pos.x, s + .08, sim.pos.z); blob.visible = play && S.cam !== 1 && sim.pos.y - s > .5; blob.scale.setScalar(sim.size + (sim.pos.y - s) * .05);
  camera(dt); sky.position.copy(cam.position); stars.position.copy(cam.position);
  const f = play ? sim.pos : world.start; sun.target.position.set(Math.round(f.x / 4) * 4, f.y, Math.round(f.z / 4) * 4); sun.position.copy(sun.target.position).add(cp.set(120, 210, 80)); hum(); wail();
  renderer.render(scene, cam); if (play) drawHud(); requestAnimationFrame(frame);
}

// ---------- menu
function group(id, opts, k) { $(id).replaceChildren(...Object.entries(opts).map(([v, l]) => { const b = document.createElement('button'); b.textContent = l.name || l; b.dataset.v = v; b.onclick = () => { if (S[k] !== v) pick({ [k]: v }); }; return b; })); }
group('modeR', MODES, 'mode'); group('diffR', DIFF, 'diff'); group('mapR', MAPS, 'map');
function labels() {
  for (const [id, v] of [['modeR', S.mode], ['diffR', S.diff], ['mapR', mapId()]]) for (const b of $(id).children) { b.setAttribute('aria-pressed', b.dataset.v === v); b.disabled = id === 'mapR' && S.mode === 'learn' && b.dataset.v !== v; }
  $('diffD').textContent = DIFF[S.diff].desc; $('mouseB').textContent = 'Mouse ' + (S.mouse ? 'on' : 'off'); $('mouseB').setAttribute('aria-pressed', S.mouse); $('soundB').textContent = 'Sound ' + (S.sound ? 'on' : 'off'); $('soundB').setAttribute('aria-pressed', S.sound);
  $('mouseB').hidden = TOUCH; const b = S.best[bestKey()]; $('best').textContent = S.mode === 'race' ? (b ? 'Best ' + fmt(b) : 'No time yet') : S.mode === 'cops' ? 'Outrun the bigger quads. Batteries add hull.' + (b ? ' Best ' + fmt(b) + '.' : '') : '';
  $('lbB').hidden = !board(); const lv = levelOf(S.xp); $('cash').textContent = usd(S.cash); $('lvl').textContent = 'Level ' + lv; $('lvlB').style.transform = `scaleX(${(S.xp - xpFor(lv)) / (xpFor(lv + 1) - xpFor(lv))})`; $('hangB').textContent = 'Hangar: ' + DRONES[S.drone].name;
  $('keys').innerHTML = (TOUCH ? [['Left thumb', (S.diff === 'easy' ? 'up, down' : 'throttle') + ', turn'], ['Right thumb', 'tilt any direction'], ...(S.diff === 'easy' ? [] : [['Hover', 'sets hover throttle']])] : [['W S', S.diff === 'easy' ? 'up, down' : 'throttle'], ['A D', 'yaw, turn left and right'], ['↑ ↓', 'pitch, forward and back'], ['← →', 'roll, slide left and right'], ...(S.mouse ? [['Mouse', 'pitch and roll, click to center']] : []), ...(S.diff === 'easy' ? [] : [['Space', 'hover throttle'], ['Scroll', 'fine throttle']]), ['C', 'camera'], ['R', 'reset'], ...(board() ? [['L', 'leaderboard']] : []), ['Esc', 'pause']]).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
}
$('mouseB').onclick = () => { S.mouse = !S.mouse; save(); labels(); }; $('soundB').onclick = () => { S.sound = !S.sound; save(); labels(); }; $('themeB').onclick = flipTheme; $('lbB').onclick = () => board()?.show(); $('go').onclick = start;
// ---------- hangar: pick a row to see it on the pad, then fly it or buy it
let seen = S.drone;
function hangar(id) {
  if (id !== seen || !body.classList.contains('hangar')) { seen = id; wear(id); spawnPad(); }
  body.className = 'menu hangar'; const top = Math.max(...Object.values(DRONES).map(d => d.speed)), D = DRONES[id], own = S.own.includes(id), short = D.cost - S.cash; $('hCash').textContent = usd(S.cash);
  $('hList').replaceChildren(...Object.entries(DRONES).map(([k, d]) => { const b = document.createElement('button'); b.dataset.v = k; b.setAttribute('aria-pressed', k === id); b.innerHTML = `<b>${d.name}</b><span>${k === S.drone ? 'flying' : S.own.includes(k) ? 'owned' : usd(d.cost)}</span>`; b.onclick = () => { hangar(k); $('hList').querySelector(`[data-v=${k}]`).focus({ preventScroll: true }); }; return b; }));
  $('hInfo').innerHTML = `<p>${D.blurb}</p>` + [['Speed', D.speed / top], ['Agility', D.turn / 1.4], ['Hull', D.hull / 12], ['Toughness', D.tough / 2.4]].map(([n, v]) => `<div class="stat"><span>${n}</span><div class="bar"><i style="transform:scaleX(${v})"></i></div></div>`).join('');
  const b = $('hGo'); b.textContent = own ? 'Fly this one' : short > 0 ? `${usd(short)} short` : 'Buy for ' + usd(D.cost); b.disabled = !own && short > 0;
}
function hangarOut() { if (seen !== S.drone) wear(seen = S.drone); body.className = 'menu'; spawnPad(); labels(); $('hangB').focus(); }
$('hangB').onclick = () => hangar(S.drone); $('hBack').onclick = hangarOut;
$('hGo').onclick = () => { const D = DRONES[seen]; if (!S.own.includes(seen)) { if (S.cash < D.cost) return; S.cash -= D.cost; S.own.push(seen); sound(); beep(990, .4); } S.drone = seen; save(); hangarOut(); };

labels(); build(); requestAnimationFrame(frame);
window.quad = { sim, world, st, S, key, cops, say4, LESSONS, layout, start, cell, renderer, coins, run, DRONES, get state() { return { play, paused, step, steps: steps.length, gi, clock, dead, L, hull, wrecks, inv, cells }; }, tick };
