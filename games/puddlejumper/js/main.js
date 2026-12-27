// glue: map screen, flying loop, mini game kit, question balloons, result card
import { step, newState, tele, clamp, D2R, slope } from './fdm.js';
import { SKILLS, CHAPTERS, BANK } from './skills.js';
import { Mastery } from './mastery.js';
import { start, tickMission, score } from './missions.js';
import { MINIS } from './minis.js';
import { figure } from './fig.js';
import { FINDS, PAPERS, paperSet, paperMix } from './papers.js';
import { ORAL } from './oral.js';
import { makeWorld } from './world.js';
const $ = id => document.getElementById(id), touch = matchMedia('(pointer:coarse)').matches;
let mem = {}; const store = (() => { try { localStorage.getItem('x'); return localStorage; } catch (e) { return { getItem: k => mem[k] || null, setItem: (k, v) => mem[k] = v }; } })();
const M = new Mastery(SKILLS, BANK, store), world = makeWorld($('gl')), by = id => M.sk[id];
const opt = { inv: false, snd: true, ...JSON.parse(store.getItem('puddlejumper-opt') || '{}') }, saveOpt = () => { try { store.setItem('puddlejumper-opt', JSON.stringify(opt)); } catch (e) {} };

// ---------- sound: tiny synth, no files ----------
let ac, eng, engG, horn; const wake = () => { if (ac) { ac.state === 'suspended' && ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; eng = ac.createOscillator(); eng.type = 'sawtooth'; engG = ac.createGain(); engG.gain.value = 0; eng.connect(f).connect(engG).connect(ac.destination); eng.start(); const h = ac.createOscillator(); h.type = 'square'; h.frequency.value = 520; horn = ac.createGain(); horn.gain.value = 0; h.connect(horn).connect(ac.destination); h.start(); } catch (e) {} };
addEventListener('pointerdown', wake); addEventListener('keydown', wake);
const beep = (fs, d = .11, type = 'triangle', v = .12) => { if (!ac || !opt.snd) return; fs.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * d * .8; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d * 1.6); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d * 1.7); }); };
const sfx = { good: () => beep([523, 659, 784]), bad: () => beep([220, 165], .14, 'square', .05), blip: () => beep([660]), ring: () => beep([880, 1175], .08), honk: () => beep([310, 260], .12, 'sawtooth', .05), win: () => beep([523, 659, 784, 1047, 1319], .13) };

// ---------- gus + equation strip ----------
let sayT; const say = (t, ms = 0) => { $('gus').classList.remove('hop'); void $('gus').offsetWidth; $('gus').classList.add('hop', 'on'); $('gusT').textContent = t; clearTimeout(sayT); if (ms) sayT = setTimeout(hush, ms); }, hush = () => $('gus').classList.remove('on');
// chips are [symbol, size, live value]. bigger = that part is doing more right now
let eqKey = ''; const showEq = parts => { const el = $('eq'); if (!parts) { el.classList.remove('on'); eqKey = ''; return; } el.classList.add('on'); const key = parts.map(p => Array.isArray(p) ? '#' : p).join('|'); if (key !== eqKey) { eqKey = key; el.innerHTML = parts.map(p => Array.isArray(p) ? '<span class="chip"><b></b><i></i></span>' : `<span class="op">${p}</span>`).join(''); }
  const ch = el.querySelectorAll('.chip'); parts.filter(Array.isArray).forEach((p, i) => { const b = ch[i].firstChild, l = ch[i].lastChild, h = String(p[0]); if (b.dataset.h !== h) { b.innerHTML = h; b.dataset.h = h; } const v = String(p[2]); if (l.textContent !== v) l.textContent = v; ch[i].style.setProperty('--k', clamp(.72 + p[1] * .28, .72, 1.7).toFixed(2)); }); };
const EQ = {
  lift: (s, t) => ['Lift', '=', ['½ρ', 1, 'air'], ['V²', (s.V / 45) ** 2, t.kt.toFixed(0) + ' kt'], ['S', 1, 'wing'], ['C<sub>L</sub>', s.CL * 1.4, t.aoa.toFixed(0) + '° angle'], '=', [(s.L / s.W).toFixed(2) + ' × weight', s.L / s.W, t.fpm > 150 ? 'climbing' : t.fpm < -150 ? 'sinking' : 'level']],
  climb: (s, t) => ['Climb', '=', '(', ['Thrust', s.T / 1600, 'push'], '−', ['Drag', s.D / 1100, 'pull'], ')', '×', ['V', s.V / 38, t.kt.toFixed(0) + ' kt'], '÷', ['Weight', 1, '']],
  aoa: (s, t) => ['Angle of attack', '=', ['nose', 1, t.pitch.toFixed(0) + '°'], '−', ['path', 1, (s.gam / D2R).toFixed(0) + '°'], '=', [t.aoa.toFixed(0) + '°', t.aoa / 9, t.aoa > 16 ? 'STALL!' : 'stalls at 16°']],
  turn: (s, t) => { const n = 1 / Math.cos(s.phi); return ['g', '=', '1 ÷', ['cos(bank)', 1, Math.abs(t.bank).toFixed(0) + '°'], '=', [n.toFixed(2), n, 'g needed'], '→ stall', '=', ['50 × √g', n, (50 * Math.sqrt(n)).toFixed(0) + ' kt']]; },
  glide: (s, t) => ['Reach', '≈', ['height', Math.min(2, t.ft / 1000), Math.round(t.ft / 10) * 10 + ' ft'], '×', ['L/D', s.L / s.D / 9, Math.max(0, s.L / s.D).toFixed(1)], '=', [(s.y * Math.max(0, s.L / s.D) / 1852).toFixed(1) + ' nm', 1, 'no wind']],
  land: (s, t) => ['Path', '=', ['height', 1, Math.round(t.ft / 10) * 10 + ' ft'], '÷', ['distance', 1, (Math.max(0, s.z - 330) / 1852).toFixed(1) + ' nm'], '=', [clamp(slope(s), 0, 20).toFixed(1) + '°', 1, 'want 3°']],
};

// ---------- instruments ----------
const pc = $('panel'), pg = pc.getContext('2d'); let pw = 0;
function panel(s, t) {
  const n = 4, d = innerWidth < 640 ? Math.min(82, (innerWidth - 24) / 4.2) : 118, w = d * n + 24, h = d + 6, r = Math.min(devicePixelRatio, 2); if (pw !== w) { pw = w; pc.width = w * r; pc.height = h * r; pc.style.width = w + 'px'; pc.style.height = h + 'px'; }
  const g = pg; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); const R = d / 2, u = d / 118;
  const dial = i => { g.save(); g.translate(R + 3 + i * (d + 6), R + 3); g.fillStyle = '#1d2748'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, R - 1, 0, 7); g.fill(); g.stroke(); }, txt = (x, y, q, z, c = '#fff') => { g.fillStyle = c; g.font = `600 ${z * u}px Fredoka,sans-serif`; g.textAlign = 'center'; g.fillText(q, x * u, y * u); };
  const needle = a => { g.strokeStyle = '#ffd23f'; g.lineWidth = 4 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a) * 40 * u, -Math.cos(a) * 40 * u); g.stroke(); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, 0, 5 * u, 0, 7); g.fill(); };
  dial(0); const A = k => (clamp(k, 30, 180) - 30) / 150 * 4.9 - 2.45, arc = (a, b, c, q) => { g.strokeStyle = c; g.lineWidth = 5 * u; g.beginPath(); g.arc(0, 0, q * u, A(a) - Math.PI / 2, A(b) - Math.PI / 2); g.stroke(); }; arc(43, 85, '#fff', 44); arc(50, 129, '#2fd07f', 51); arc(129, 163, '#ffd23f', 51); arc(162, 165, '#ff2848', 50); for (const q of [40, 80, 120, 160]) txt(Math.sin(A(q)) * 31, -Math.cos(A(q)) * 31 + 4, q, 11, '#b8c4ea'); txt(0, 26, Math.round(t.kt), 17); txt(0, 37, 'knots', 9, '#b8c4ea'); needle(A(t.kt)); g.restore();
  dial(1); g.beginPath(); g.arc(0, 0, R - 3, 0, 7); g.clip(); g.save(); g.rotate(-s.phi); const py = t.pitch * 1.5 * u; g.fillStyle = '#58b8ff'; g.fillRect(-R * 2, -R * 3, R * 4, R * 3 + py); g.fillStyle = '#a5744a'; g.fillRect(-R * 2, py, R * 4, R * 4); g.fillStyle = '#fff'; g.fillRect(-R * 2, py - 1, R * 4, 2); for (const q of [-20, -10, 10, 20]) g.fillRect(-12 * u, py - q * 1.5 * u, 24 * u, 1.5); g.restore(); g.fillStyle = '#ffd23f'; g.fillRect(-32 * u, -2, 20 * u, 4); g.fillRect(12 * u, -2, 20 * u, 4); g.beginPath(); g.arc(0, 0, 3 * u, 0, 7); g.fill(); txt(0, 47, Math.abs(Math.round(t.bank)) + '° bank', 11); g.restore();
  dial(2); txt(0, -30, 'feet', 10, '#b8c4ea'); txt(0, 4, (Math.round(Math.max(0, t.ft) / 10) * 10).toLocaleString(), 25); const v = Math.round(t.fpm / 50) * 50; txt(0, 28, (v > 0 ? '▲ ' : v < 0 ? '▼ ' : '') + Math.abs(v), 14, v > 0 ? '#7df0b5' : v < 0 ? '#ff9db7' : '#fff'); txt(0, 41, 'per min', 9, '#b8c4ea'); g.restore();
  dial(3); g.save(); g.rotate(-s.psi); for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); txt(0, -38, ['N', 3, 6, 'E', 12, 15, 'S', 21, 24, 'W', 30, 33][i], i % 3 ? 10 : 14, i % 3 ? '#b8c4ea' : '#ffd23f'); g.restore(); } g.restore(); g.fillStyle = '#ff5c8a'; g.beginPath(); g.moveTo(0, -20 * u); g.lineTo(9 * u, 10 * u); g.lineTo(-9 * u, 10 * u); g.fill(); txt(0, 28, String(Math.round(t.hdg) % 360 || 360).padStart(3, '0') + '°', 14); g.restore();
}

// ---------- input ----------
const keys = {}, inp = { pitch: 0, roll: 0, jx: 0, jy: 0, brake: false }; let mode = 'map', cur = null, mini = null, paused = false;
addEventListener('keydown', e => { if (e.repeat && !/Arrow/.test(e.key)) return; keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true; if (/^Arrow| /.test(e.key) && (mode === 'fly' || mode === 'mini')) e.preventDefault(); if (mode === 'fly') { const k = e.key.toLowerCase(); if (k === 'f') flap(1); if (k === 'r' || k === 'v') flap(-1); if (k === 'c') flipView(); if (k === 'p') pause(); } if (e.key === 'Escape') { if (mode === 'fly' && !paused) pause(); else if ($('sheet').classList.contains('on')) closeSheet(); } });
addEventListener('keyup', e => { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (mode === 'fly' && !paused && !AUTO) pause(); });
const flapT = () => $('flapB').textContent = 'flaps ' + cur.m.s.flaps * 10 + '° ▼', flap = d => { if (!cur) return; cur.m.s.flaps = clamp(cur.m.s.flaps + d, 0, 3); flapT(); sfx.blip(); };
$('flapB').onclick = () => flap(1); $('flapU').onclick = () => flap(-1); const flipView = () => { if (cur?.m.fog) say('Nothing to see out there. Gauges!', 2500); else world.view ^= 1; }; $('viewB').onclick = flipView; $('brakeB').onpointerdown = () => inp.brake = true; for (const e of ['pointerup', 'pointercancel', 'pointerleave']) $('brakeB').addEventListener(e, () => inp.brake = false);
const drag = (el, f, end) => { let id = null; el.addEventListener('pointerdown', e => { id = e.pointerId; el.setPointerCapture(id); f(e); }); el.addEventListener('pointermove', e => { if (e.pointerId === id) f(e); }); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => { if (e.pointerId === id) { id = null; end && end(); } }); };
drag($('stick'), e => { const b = $('stick').getBoundingClientRect(), r = b.width / 2, x = clamp((e.clientX - b.left - r) / (r * .75), -1, 1), y = clamp((e.clientY - b.top - r) / (r * .75), -1, 1); const c = v => Math.sign(v) * Math.max(0, Math.abs(v) - .12) / .88; inp.jx = c(x); inp.jy = c(y); $('nub').style.transform = `translate(${x * r * .55}px,${y * r * .55}px)`; }, () => { inp.jx = inp.jy = 0; $('nub').style.transform = ''; });
drag($('thr'), e => { if (!cur || cur.m.dead) return; const b = $('thr').getBoundingClientRect(); cur.m.s.thr = clamp((b.bottom - 14 - e.clientY) / (b.height - 28), 0, 1); });
function readStick(dt, s) {
  const inv = opt.inv ? -1 : 1, kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), ky = ((keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0)) * inv, tx = clamp(kx + inp.jx, -1, 1), ty = clamp(ky + inp.jy * inv, -1, 1), e = 1 - Math.exp(-dt * 7);
  inp.roll += (tx - inp.roll) * e; inp.pitch += (ty - inp.pitch) * e; if (Math.abs(inp.roll) < .02) inp.roll = 0; if (Math.abs(inp.pitch) < .02) inp.pitch = 0; if (!cur.m.dead) s.thr = clamp(s.thr + ((keys.w || keys.Shift ? 1 : 0) - (keys.s || keys.Control ? 1 : 0)) * dt * .6, 0, 1); s.brake = inp.brake || !!keys.b || !!keys[' '];
}

// ---------- flying ----------
const AUTO = new URLSearchParams(location.search).get('auto');
function fly(id, strict) { return new Promise(done => {
  mode = 'fly'; paused = false; const m = start(id, strict); cur = { m, done, t: 0, end: 0 }; world.reset(); world.view = m.fog ? 1 : 0; world.gates(m.gates); world.pole(m.pole); world.cow(false); world.fog(m.fog); inp.pitch = inp.roll = inp.jx = inp.jy = 0; flapT(); document.body.className = 'fly' + (touch ? ' touch' : '') + (m.dead ? ' dead' : ''); $('flash').classList.remove('on');
  $('keys').classList.toggle('on', !touch); setTimeout(() => $('keys').classList.remove('on'), 14000); if (strict && id !== 'checkride') say('No hints this time. Show me!', 4000);
}); }
function onEvents(m) { for (const [k, a] of m.events.splice(0)) {
  if (k === 'step') { $('goalT').textContent = a.goal; if (!m.strict || m.id === 'checkride' || m.i === 0) say(a.say, 9000); if (m.gates.length) world.gates(m.gates); } if (k === 'cow') { world.cow(true); sfx.bad(); } if (k === 'jolt') { sfx.honk(); $('gl').animate([{ filter: 'brightness(0)' }, { filter: 'none' }], 900); } if (k === 'good') { sfx.good(); flash('✓'); } if (k === 'ring') { sfx.ring(); world.burst(m.s, [0xffd23f, 0xff5c8a, 0xffffff], 24); } if (k === 'slip') { sfx.honk(); flash(a, 1); } } }
let flT; const flash = (t, bad) => { const f = $('flash'); f.textContent = t; f.className = 'on' + (bad ? ' bad' : ''); clearTimeout(flT); flT = setTimeout(() => f.className = '', bad ? 1700 : 800); };
const pause = () => { if (!cur) return; paused = !paused; $('pause').classList.toggle('on', paused); };
$('pauseB').onclick = pause; $('resume').onclick = pause; $('quit').onclick = () => { $('pause').classList.remove('on'); if (cur) { const c = cur; cur = null; c.done(null); } };
function stepFly(dt, t) {
  const { m } = cur, s = m.s; if (!paused && !cur.end) { readStick(dt, s); if (AUTO && window.__auto) window.__auto(m, inp); cur.acc = Math.min(.1, (cur.acc || 0) + dt); while (cur.acc > 1 / 120) { cur.acc -= 1 / 120; step(s, inp, 1 / 120); tickMission(m, 1 / 120); if (m.done) break; } onEvents(m);
    if (m.done) { cur.end = t + (m.failed ? 1.6 : 1.1); if (m.failed) { sfx.bad(); world.burst(s, m.failed === 'splash' ? [0x9fe0ff, 0xffffff] : [0xffffff, 0xffd23f, 0xffe9a0], 90); flash({ splash: 'SPLASH!', bonk: 'BONK!', long: 'ran out of runway!' }[m.failed], 1); } else { sfx.win(); world.burst(s, [0xffd23f, 0xff5c8a, 0x3b5bff, 0x17a673], 80); } } }
  world.render(s, inp, paused ? 0 : dt, t, { arrows: m.arrows, gi: m.gi }); panel(s, m.t); showEq(m.eq && EQ[m.eq] ? EQ[m.eq](s, m.t) : null);
  $('goalB').style.transform = `scaleX(${clamp(m.p, 0, 1)})`; $('thrF').style.height = s.thr * 100 + '%'; $('thrT').textContent = m.dead ? 'zzz' : Math.round(s.thr * 100) + '%'; $('brakeB').style.display = s.ground ? '' : 'none';
  const tg = m.gates[m.gi] || m.target, ptr = $('ptr'); if (tg) { const q = world.project(tg), on = !q.behind && Math.abs(q.x) < .9 && Math.abs(q.y) < .8; const a = Math.atan2(-q.y, q.x), r = Math.min(innerWidth, innerHeight) * .32; ptr.style.display = on ? 'none' : ''; ptr.style.transform = `translate(${innerWidth / 2 + Math.cos(a) * r - 20}px,${innerHeight * .46 + Math.sin(a) * r * .8 - 20}px) rotate(${a}rad)`; } else ptr.style.display = 'none';
  if (ac && engG) { const on = opt.snd && !paused; engG.gain.setTargetAtTime(on ? (s.engine ? .035 + s.thr * .05 : .008) : 0, ac.currentTime, .1); eng.frequency.setTargetAtTime(s.engine ? 48 + s.thr * 55 + s.V * .3 : 30 + s.V * .3, ac.currentTime, .15); horn.gain.setTargetAtTime(on && !s.ground && m.t.aoa > 12.5 ? .025 : 0, ac.currentTime, .03); }
  if (cur && cur.end && t > cur.end) { const c = cur; cur = null; c.done({ score: score(m), slips: m.slips, failed: m.failed, note: m.note }); }
}

// ---------- mini game kit ----------
function play(id, strict) { return new Promise(done => {
  mode = 'mini'; document.body.className = 'mini'; const cv = $('cv'), g = cv.getContext('2d'); $('choices').innerHTML = ''; $('goalT').textContent = by(id).name; const over = r => { if (kit.dead) return; kit.dead = true; $('choices').innerHTML = ''; mini = null; done(r); };
  const kit = { x: innerWidth / 2, y: innerHeight / 2, down: false, press: false, hover: false, dragged: false, t: 0, key: keys, dead: false, say: s => say(s), good: sfx.good, bad: sfx.bad, blip: sfx.blip, bar: p => $('goalB').style.transform = `scaleX(${clamp(p, 0, 1)})`,
    text(s, x, y, z, c) { g.font = `600 ${z}px Fredoka,sans-serif`; g.textAlign = 'center'; g.fillStyle = c; g.fillText(s, x, y); },
    choices(list, f) { $('choices').innerHTML = ''; list.forEach((c, i) => { const b = document.createElement('button'); b.className = 'bub'; b.textContent = c; b.style.animationDelay = i * .06 + 's'; b.onclick = () => f(i); $('choices').append(b); }); }, button(t, f) { kit.choices([t], f); $('choices').firstChild.classList.add('go'); }, end: sc => { sfx.win(); setTimeout(() => over({ score: clamp(sc, 0, 1), slips: [] }), 700); kit.draw = kit.draw || (() => {}); kit.fin = true; } };
  kit.quit = () => over(null); MINIS[id](kit, strict); mini = { kit, cv, g };
}); }
{ const cv = $('cv'), pos = e => { if (!mini) return; mini.kit.x = e.clientX; mini.kit.y = e.clientY; }; cv.addEventListener('pointerdown', e => { if (!mini) return; pos(e); mini.kit.down = mini.kit.press = true; mini.kit.dragged = true; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { pos(e); if (mini && e.pointerType === 'mouse') mini.kit.hover = true; }); for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { if (!mini) return; mini.kit.down = false; mini.kit.up && mini.kit.up(); }); }
$('miniX').onclick = () => mini && mini.kit.quit();
function stepMini(dt) { const { kit, cv, g } = mini, r = Math.min(devicePixelRatio, 2), W = innerWidth, H = innerHeight; if (cv.width !== W * r || cv.height !== H * r) { cv.width = W * r; cv.height = H * r; } g.setTransform(r, 0, 0, r, 0, 0); if (kit.fin) return; kit.t += dt; kit.draw(g, W, H, dt); if (kit.fin || !mini) return; showEq(kit.eq ? kit.eq() : null); kit.press = false; }

// ---------- question balloons ----------
let popRun = 0;
// q.fig = show the real FAA figure. q.at = tap the spot instead of picking an answer
async function balloons(qs, exam) { let right = 0, n = 0; const me = ++popRun; mode = 'pop'; showEq(null); hush();
  for (const q of qs) { if (me !== popRun) return null; const isF = !!q.fig; document.body.className = isF ? 'pop fig' : 'pop'; $('popC').textContent = qs.length > 2 ? `${++n} / ${qs.length}` : ''; $('popQ').textContent = q.q; $('popWhy').textContent = ''; $('popN').textContent = 'Next'; $('popN').style.visibility = 'hidden'; const box = $('balloons'); box.innerHTML = ''; $('figB').innerHTML = '';
    await new Promise(next => { let F, done = false, tries = 0; const go = () => { if (F) F = null; next(); };
      const finish = (ok, why) => { done = true; right += ok; ok ? sfx.good() : sfx.bad(); $('popWhy').textContent = why; $('popN').style.visibility = ''; $('popN').focus({ preventScroll: true }); $('popN').onclick = go; };
      const show = m => { if (!F || !m) return; const p = m.at ? [m.at] : m.path, z = m.at ? Math.max(F.z, D_big(q.fig[0]) ? .95 : .7) : F.z; F.go(p.reduce((a, c) => a + c[0], 0) / p.length, p.reduce((a, c) => a + c[1], 0) / p.length, z, true); F.mark(m); };
      if (isF) { F = figure($('figB'), q.fig, q.at && ((u, v) => { if (done) return; const d = F.near(q.at, u, v); if (d < 48) { F.mark({ at: q.at }, '#17a673'); finish(tries < 2 ? 1 : .5, q.why); } else if (++tries > 3) { show({ at: q.at }); finish(0, 'Here! ' + q.why); } else { sfx.bad(); const e = q.at[0] - u, s = (q.at[1] - v) * F.H / 1000; $('popWhy').textContent = `${d < 150 ? 'Warmer!' : 'Cold.'} Try ${Math.abs(s) > Math.abs(e) ? (s > 0 ? 'lower' : 'higher') : e > 0 ? 'more right' : 'more left'}.`; } }));
        // big charts: start close to the right area, unless it's an exam
        if (!q.at && !exam && q.mark?.at && D_big(q.fig[0])) F.go(q.mark.at[0], q.mark.at[1], Math.max(F.z, .7)); }
      if (q.at) { $('popWhy').textContent = 'Zoom in, then tap it.'; return; }
      const opts = [q.a, ...q.wrong].sort(() => Math.random() - .5); opts.forEach((o, i) => { const b = document.createElement('button'); b.className = 'balloon b' + i; b.innerHTML = '<span></span>'; b.firstChild.textContent = o; b.onclick = () => { if (done) return; const ok = o === q.a; M.answer(q, ok);
        if (exam) { done = true; right += ok; (exam[q.skill] ??= [0, 0])[1]++; exam[q.skill][0] += ok; if (!ok) (exam.miss ??= []).push(q); sfx.blip(); go(); return; }
        b.classList.add(ok ? 'yes' : 'no'); [...box.children].forEach((c, j) => { if (c !== b) c.classList.add(opts[j] === q.a ? 'yes' : 'fly'); }); finish(ok, (ok ? '' : 'Nope! ') + q.why); show(q.mark); }; box.append(b); }); }); }
  $('figB').innerHTML = ''; return right; }
const D_big = n => n >= 20 && n <= 26 || n === 78 || n === 31 || n === 52;
// paper skills: fresh questions on the real figures. charts start as a treasure hunt
async function paper(id, strict) { const n = strict ? 7 : 5, qs = paperSet(M, id, n); if (id === 'chart') { const f = [...FINDS].sort(() => Math.random() - .5); qs.splice(0, 2, ...f.slice(0, 2)); } const r = await balloons(qs); return r === null ? null : { score: r / qs.length, slips: [] }; }

// ---------- one run: play → a couple of balloons → stars ----------
async function run(id, strict) {
  closeSheet(); $('map').classList.remove('on'); const sk = by(id); wake(); const r = await (sk.kind === 'fly' ? fly : sk.kind === 'paper' ? paper : play)(id, strict); quiet(); if (!r) return sk.kind === 'paper' ? 0 : showMap();
  for (const sl of new Set(r.slips.map(x => x.skill))) if (sl && sl !== id) M.ding(sl);
  let sc = r.score; if (!r.failed && sk.kind !== 'paper') { const big = id === 'checkride', pool = big ? SKILLS.map(s => s.id) : [id, ...sk.needs], n = big ? 10 : strict ? 4 : 2, main = M.pick(big ? n : n - 1, big ? pool : [id]), qs = big ? main : [...main, ...M.pick(1, sk.needs.filter(x => M.get(x).n), new Set(main.map(q => q.id)))]; if (qs.length < n && !big) qs.push(...M.pick(n - qs.length, [id], new Set(qs.map(q => q.id)))); const right = await balloons(qs); if (right === null) return; if (qs.length) sc = sc * .75 + right / qs.length * .25; }
  const cred = M.done(id, sc, strict); showResult(id, strict, r, sc, cred);
}
function quiet() { hush(); showEq(null); $('keys').classList.remove('on'); if (ac && engG) { engG.gain.setTargetAtTime(0, ac.currentTime, .1); horn.gain.setTargetAtTime(0, ac.currentTime, .02); } }
function showResult(id, strict, r, sc, cred) {
  mode = 'map'; document.body.className = 'res'; const sk = by(id), st = M.stars(id), ok = sc >= .6; sheet(`<div class="stars">${[1, 2, 3].map(i => `<span class="${st >= i ? 'on' : ''}" style="animation-delay:${i * .15}s">★</span>`).join('')}</div><h2>${r.failed ? { splash: 'Soggy goose!', bonk: 'Bonk!', long: 'Out of runway!' }[r.failed] : ok ? (id === 'checkride' ? 'Captain material!' : strict ? 'Proved it!' : 'Nailed it!') : 'Almost!'}</h2>
  <p class="bigidea">${sk.big}</p>${r.note ? `<p class="dim">${r.note}</p>` : ''}${r.slips.length ? `<p class="dim">Work on: ${[...new Set(r.slips.map(x => x.text))].join(', ')}</p>` : ''}${cred.length ? `<p class="dim">Also credited: ${cred.map(c => by(c).icon + ' ' + by(c).name).join(', ')}</p>` : ''}
  <div class="btns"><button class="btn go" id="rNext">${ok ? 'Next ➜' : 'Again!'}</button><button class="btn" id="rAlt">${ok ? 'Again' : 'Map'}</button>${ok ? '<button class="btn" id="rMap">Map</button>' : ''}</div>`);
  $('rNext').onclick = () => ok ? showMap(true) : run(id, strict); $('rAlt').onclick = () => ok ? run(id, strict) : showMap(); if ($('rMap')) $('rMap').onclick = () => showMap();
}

// ---------- map ----------
const sheet = h => { $('sheetC').innerHTML = h; $('sheet').classList.add('on'); }, closeSheet = () => $('sheet').classList.remove('on');
$('sheet').onclick = e => { if (e.target === $('sheet') && document.body.className !== 'res') closeSheet(); };
function openSkill(id, why) { const s = by(id), needs = s.needs.filter(n => M.stars(n) < 1); sheet(`<div class="ico">${s.icon}</div><h2>${s.name}</h2><p>${s.why}</p>${why ? `<p class="tag">${why}</p>` : needs.length ? `<p class="dim">Builds on ${needs.map(n => by(n).icon + ' ' + by(n).name).join(', ')}. Jump in anyway if you like.</p>` : ''}<div class="btns"><button class="btn go" id="sGo">${s.kind === 'fly' ? 'Fly it' : 'Play it'}</button>${id === 'checkride' ? '' : '<button class="btn hot" id="sPr">⚡ Prove it</button>'}</div><p class="dim tiny">${id === 'checkride' ? 'About 10 minutes, start to finish.' : 'Know this already? Prove it: harder, no hints, and you skip everything under it.'}</p>`); $('sGo').onclick = () => run(id, id === 'checkride'); if ($('sPr')) $('sPr').onclick = () => run(id, true); }
function showMap(next) {
  mode = 'map'; document.body.className = 'home'; closeSheet(); world.gates([]); world.pole(null); world.cow(false); world.fog(false); world.reset(); world.view = 0; quiet(); $('map').classList.add('on'); const nx = M.next(); $('path').innerHTML = '';
  CHAPTERS.forEach(([n, d], c) => { const row = document.createElement('div'); row.className = 'chap'; row.innerHTML = `<h3>${n}<small>${d}</small></h3><div class="nodes"></div>`; SKILLS.filter(s => s.ch === c).forEach(s => { const b = document.createElement('button'), st = M.stars(s.id); b.className = 'node' + (st ? ' got' : '') + (M.due(s.id) ? ' due' : '') + (nx.skill.id === s.id ? ' next' : '') + (M.ready(s.id) || st ? '' : ' far'); b.dataset.id = s.id; b.style.setProperty('--m', M.level(s.id)); b.innerHTML = `<span class="orb">${s.icon}</span><span class="nm">${s.name}</span><span class="st">${'★'.repeat(st)}<i>${'★'.repeat(3 - st)}</i></span>`; b.onclick = () => openSkill(s.id); row.lastChild.append(b); }); $('path').append(row); });
  $('pct').textContent = Math.round(M.overall() * 100) + '%'; $('pctB').style.transform = `scaleX(${M.overall()})`; const fresh = !Object.keys(M.d.s).length; $('goBtn').textContent = fresh ? 'Start flying' : `Next: ${nx.skill.name}`; $('goBtn').onclick = () => fresh ? run('lift', false) : openSkill(nx.skill.id, nx.why); $('popBtn').style.display = fresh ? 'none' : ''; requestAnimationFrame(lines); if (next) openSkill(nx.skill.id, nx.why);
}
function lines() { const sv = $('lines'), o = $('path').getBoundingClientRect(); sv.setAttribute('width', o.width); sv.setAttribute('height', o.height); const c = id => { const b = document.querySelector(`[data-id=${id}] .orb`).getBoundingClientRect(); return [b.left + b.width / 2 - o.left, b.top + b.height / 2 - o.top]; }; sv.innerHTML = SKILLS.flatMap(s => s.needs.map(n => { const [x, y] = c(n), [a, b] = c(s.id), m = (y + b) / 2, lit = M.stars(n) > 0; return !lit && !M.ready(s.id) ? '' : `<path d="M${x} ${y}C${x} ${m} ${a} ${m} ${a} ${b}" class="${lit ? 'lit' : ''}"/>`; })).join(''); }
$('popBtn').onclick = async () => { const ids = SKILLS.map(s => s.id).filter(i => M.get(i).n); $('map').classList.remove('on'); wake(); const qs = M.pick(6, ids.length ? ids : ['lift']); const n = await balloons(qs); if (n === null) return; showMap(); say(`${n} of ${qs.length}. ${n === qs.length ? 'Honk honk!' : 'The missed ones will float back.'}`, 5000); };
$('popX').onclick = () => { popRun++; world.reset(); showMap(); };
// mock written: 60 questions like the real one, about 18 on figures, 70% passes, no peeking at answers until the end
const over = (h, f) => { document.body.className = 'res'; sheet(h); $('rNext').onclick = f; };
$('mockBtn').onclick = async () => { $('map').classList.remove('on'); wake(); const ex = {}, F = paperMix(M), qs = [...BANK.filter(q => !PAPERS.includes(q.skill)).sort(() => Math.random() - .5).slice(0, 60 - F.length), ...F].sort(() => Math.random() - .5), n = await balloons(qs, ex); if (n === null) return; const miss = ex.miss || []; delete ex.miss; const p = Math.round(n / qs.length * 100), weak = Object.entries(ex).filter(([, [a, b]]) => a / b < .7).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 5); p >= 70 ? sfx.win() : sfx.bad();
  over(`<div class="ico">${p >= 70 ? '🎉' : '🥚'}</div><h2>${p}%</h2><p class="bigidea">${p >= 90 ? 'Honk! Way over the bar.' : p >= 70 ? 'That passes. 70 is the bar.' : 'Not hatched yet. 70 passes.'}</p>${weak.length ? `<p class="dim">Play these again: ${weak.map(([s]) => by(s).icon + ' ' + by(s).name).join(', ')}</p>` : ''}<div class="btns">${miss.length ? `<button class="btn go" id="rMiss">Fix my ${miss.length}</button>` : ''}<button class="btn" id="rNext">Map</button></div>`, () => showMap()); if ($('rMiss')) $('rMiss').onclick = async () => { closeSheet(); if (await balloons(miss) !== null) showMap(); }; };
// oral exam: talk out loud, reveal the points, tick what you said
$('oralBtn').onclick = async () => { $('map').classList.remove('on'); wake(); const me = ++popRun, seen = JSON.parse(store.getItem('puddlejumper-oral') || '{}'), qs = ORAL.map((q, i) => [seen[i] ?? -1, Math.random(), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 6).map(x => x[2]); let got = 0, all = 0; mode = 'pop'; showEq(null); hush();
  for (const [n, i] of qs.entries()) { const { q, pts } = ORAL[i]; document.body.className = 'pop oral'; $('popC').textContent = `${n + 1} / ${qs.length}`; $('popQ').textContent = q; $('figB').innerHTML = '<div class="exam">🪿</div>'; $('popWhy').textContent = 'Say it out loud, like I\'m sitting here.'; const box = $('balloons'), N = $('popN'); box.innerHTML = ''; N.style.visibility = ''; N.textContent = 'Done talking';
    await new Promise(r => N.onclick = r); if (me !== popRun) return; sfx.blip(); $('popWhy').textContent = 'Tap what you said.'; pts.forEach(t => { const b = document.createElement('button'); b.className = 'tick'; b.textContent = t; b.setAttribute('aria-pressed', 'false'); b.onclick = () => { b.setAttribute('aria-pressed', b.classList.toggle('on')); sfx.blip(); }; box.append(b); }); N.textContent = 'Next';
    await new Promise(r => N.onclick = r); if (me !== popRun) return; const k = box.querySelectorAll('.on').length; got += k; all += pts.length; seen[i] = k / pts.length; try { store.setItem('puddlejumper-oral', JSON.stringify(seen)); } catch (e) {} }
  const p = Math.round(got / all * 100); p >= 70 ? sfx.win() : sfx.bad(); over(`<div class="ico">🪿</div><h2>${p >= 80 ? 'I\'d sign that!' : p >= 60 ? 'Getting there' : 'Honk. Again!'}</h2><p class="bigidea">You hit ${got} of ${all} points.</p><p class="dim">Weak answers come back first. In the real one you may look things up, just know where.</p><div class="btns"><button class="btn go" id="rNext">Map</button></div>`, () => showMap()); };
const optUI = () => { $('sndB').textContent = opt.snd ? '🔊' : '🔇'; $('invB').textContent = opt.inv ? '↑ = nose up' : '↑ = nose down'; }; $('sndB').onclick = () => { opt.snd = !opt.snd; saveOpt(); optUI(); }; $('invB').onclick = () => { opt.inv = !opt.inv; saveOpt(); optUI(); }; optUI();

// ---------- loop ----------
const idle = newState({ y: 420, V: 48, x: 700, z: 500 }); let last = 0, sizeKey = '';
function frame(ms) { requestAnimationFrame(frame); const t = ms / 1000, dt = Math.min(.05, t - last || .016); last = t; const k = innerWidth + 'x' + innerHeight; if (k !== sizeKey) { sizeKey = k; world.size(); if (mode === 'map' && $('map').classList.contains('on')) lines(); }
  if (mode === 'fly' && cur) stepFly(dt, t); else if (mode === 'mini' && mini) stepMini(dt); else { const p = { pitch: clamp((420 - idle.y) * .004 - idle.gam * 2, -.3, .3), roll: clamp((.35 - idle.phi) * 2, -.5, .5) }; step(idle, p, dt); idle.thr = .7; world.render(idle, p, dt, t, { orbit: true, gi: 0 }); } }
if (AUTO) window.__pj = { M, run, get cur() { return cur; }, get mini() { return mini; }, tele };
showMap(); requestAnimationFrame(frame); $('boot').remove();
