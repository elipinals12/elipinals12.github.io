(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const { pieceSVG, STYLES, PALETTES } = window.PIECES;
const { sqName, colorOf } = Chess;

// ---------- themes ----------
const BOARDS = {
  midnight: ['Midnight', '#a4acec', '#5d51a8'], twilight: ['Twilight', '#7f88cc', '#433a80'], dusk: ['Dusk', '#5a6390', '#2e3458'],
  ocean: ['Ocean', '#b7d3ee', '#4675a8'], violet: ['Violet', '#d4c4f6', '#8566cc'], lavender: ['Lavender', '#ece4ff', '#a993d6'],
  arctic: ['Arctic', '#e8f1fa', '#8fb0d4'], slate: ['Slate', '#b3bccb', '#5b6679'], graphite: ['Graphite', '#70707e', '#3b3b46'],
  wood: ['Wood', '#f0d9b5', '#b58863'], walnut: ['Walnut', '#d8b48a', '#7a5232'], tournament: ['Tournament', '#eeeed2', '#769656'],
  forest: ['Forest', '#cfe0bd', '#5b8a52'], aqua: ['Aqua', '#c8f1ec', '#3f9e96'], coral: ['Coral', '#f8d8cc', '#d2786b'],
  rose: ['Rose', '#f6d9e4', '#b8668e'], cherry: ['Cherry', '#f3d2d2', '#9c3445'], sand: ['Sand', '#efe1b8', '#c4a46a'],
  sunset: ['Sunset', '#ffd6a8', '#c4688a'], mono: ['Mono', '#d6d6d6', '#6a6a6a'], paper: ['Paper', '#ffffff', '#c4c4cc'],
  neon: ['Neon grid', '#1f1f3d', '#111128'], matrix: ['Terminal', '#16301f', '#0a1a10'], candy: ['Candy', '#ffe0f0', '#9ad8ff'],
};
const BGS = {
  nebula: ['Nebula', 'radial-gradient(1100px 800px at 15% 0%, #26266e 0%, transparent 60%), radial-gradient(900px 700px at 100% 100%, #45207a 0%, transparent 60%), #0c0c1d'],
  deep: ['Deep', '#0e1020'], black: ['Black', '#000'], charcoal: ['Charcoal', '#18181b'],
  aurora: ['Aurora', 'linear-gradient(160deg,#03222b,#0f2050 45%,#3a1458)'],
  synth: ['Synthwave', 'linear-gradient(180deg,#14042a,#3b0a5e 55%,#7a1660)'],
  ocean: ['Ocean', 'linear-gradient(180deg,#021a2e,#064068)'], ember: ['Ember', 'radial-gradient(circle at 50% 120%, #6a200c, #140606 62%)'],
  forest: ['Forest', 'linear-gradient(160deg,#07160f,#14361f)'], plum: ['Plum', 'linear-gradient(160deg,#1a0b1f,#43184a)'],
  sunrise: ['Sunrise', 'linear-gradient(170deg,#2b1a3f,#7a3b5a 60%,#c8775a)'], steel: ['Steel', 'linear-gradient(160deg,#1c222b,#323d4d)'],
  grid: ['Grid', 'linear-gradient(#ffffff0a 1px, transparent 1px) 0 0/28px 28px, linear-gradient(90deg,#ffffff0a 1px, transparent 1px) 0 0/28px 28px, #0b0b18'],
  dots: ['Dots', 'radial-gradient(#ffffff18 1px, transparent 1.6px) 0 0/18px 18px, #101022'],
  carbon: ['Carbon', 'repeating-linear-gradient(45deg,#141418 0 6px,#1b1b21 6px 12px)'],
  mist: ['Mist', 'linear-gradient(160deg,#c9d1ea,#e7dff3)'], cream: ['Cream', '#e9e3d6'],
};
const FINISHES = { flat: 'Flat', glossy: 'Glossy', grain: 'Grain', inset: 'Inset' };
const LAYOUTS = { face: 'Face to face', white: 'All facing down', rotate: 'Flip each turn' };
const LAYOUT_HINT = { face: 'phone flat between you; each side\'s pieces face its player', white: 'one viewpoint, White at the bottom', rotate: 'board turns to whoever is moving' };
const coarse = matchMedia('(pointer:coarse)').matches;
const DEFAULTS = {
  board: 'midnight', pieces: 'classic', palette: 'crisp', bg: 'nebula', finish: 'flat', rounded: true, coords: true,
  legal: true, last: true, sound: true, anim: true, shadow: true, timers: true, pscale: 92,
  layout: coarse ? 'face' : 'white', wName: 'White', bName: 'Black',
};
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
let S = Object.assign({}, DEFAULTS, store.get('chess.settings', {}));
const saveS = () => store.set('chess.settings', S);

// ---------- state ----------
let chess, times, turnStart, result, startedAt;
let view = null;        // ply index shown in review (null = latest)
let explore = null;     // Chess for side lines after the game
let manualFlip = false;
let sel = -1, targets = new Map(), drag = null, promo = null, anim = null;
let modalFlip = false;

function newGame() {
  chess = new Chess(); times = []; turnStart = Date.now(); result = null; startedAt = new Date().toISOString();
  view = null; explore = null; sel = -1; targets.clear();
  saveGame(); closeModal(); render();
}
function saveGame() {
  store.set('chess.game', {
    moves: chess.history.map(h => [h.from, h.to, h.promo]), times, result, startedAt,
    elapsed: Date.now() - turnStart,
  });
}
function loadGame() {
  const g = store.get('chess.game', null);
  chess = new Chess(); times = []; result = null; startedAt = new Date().toISOString(); turnStart = Date.now();
  if (!g) return;
  for (const [f, t, p] of g.moves) if (!chess.move({ from: f, to: t, promo: p })) break;
  times = (g.times || []).slice(0, chess.history.length);
  while (times.length < chess.history.length) times.push(0);
  result = g.result || null; startedAt = g.startedAt || startedAt;
  turnStart = Date.now() - Math.min(g.elapsed || 0, 36e5);
}

// ---------- helpers ----------
const live = () => !result && !explore && view === null;
const nPly = () => chess.history.length;
const viewPly = () => (view === null ? nPly() : view);
function shown() {
  if (explore) return explore;
  if (view === null || view >= nPly()) return chess;
  if (shown.c && shown.c.k === view && shown.c.g === chess) return shown.c.ch;
  const t = new Chess(); t._restore(chess.history[view].snap); t.history = []; t.reps = {};
  shown.c = { k: view, g: chess, ch: t };
  return t;
}
function lastMove() {
  if (explore && explore.history.length) return explore.history[explore.history.length - 1];
  const k = explore ? explore.baseView : viewPly();
  return k > 0 ? chess.history[k - 1] : null;
}
function geom() {
  let flip = manualFlip;
  if (S.layout === 'rotate' && live() && chess.turn === 'b') flip = !flip;
  return { flip, top: flip ? 'w' : 'b', bot: flip ? 'b' : 'w' };
}
const toScreen = (sq, flip) => flip ? [7 - (sq & 7), sq >> 3] : [sq & 7, 7 - (sq >> 3)];
const fromScreen = (c, r, flip) => flip ? r * 8 + (7 - c) : (7 - r) * 8 + c;
const fmtClock = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const fmtShort = ms => ms < 60000 ? (ms / 1000).toFixed(ms < 10000 ? 1 : 0) + 's' : fmtClock(ms);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nameOf = c => (c === 'w' ? S.wName : S.bName) || (c === 'w' ? 'White' : 'Black');
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

// ---------- theme ----------
function applyTheme() {
  const r = document.documentElement.style, b = BOARDS[S.board] || BOARDS.midnight;
  r.setProperty('--light', b[1]); r.setProperty('--dark', b[2]);
  r.setProperty('--ps', S.pscale / 100);
  document.body.style.background = (BGS[S.bg] || BGS.nebula)[1];
  document.body.style.backgroundAttachment = 'fixed';
  const bd = $('#board');
  bd.className = 'fin-' + S.finish + (S.rounded ? ' rounded' : '') + (S.shadow ? ' shadow' : '') + (S.anim ? '' : ' noanim');
}

// ---------- sound ----------
let ac;
function sfx(kind) {
  if (!S.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime;
    const out = ac.createBiquadFilter(); out.type = 'lowpass'; out.frequency.value = 1400; out.connect(ac.destination);
    // soft rounded boop: sine with gentle attack, slight pitch drop, smooth decay
    const boop = (at, freq, dur, vol, drop = 0.8) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, at); o.frequency.exponentialRampToValueAtTime(freq * drop, at + dur);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(g).connect(out); o.start(at); o.stop(at + dur + 0.05);
    };
    if (kind === 'move') boop(t, 330, 0.16, 0.22);
    else if (kind === 'capture') { boop(t, 260, 0.2, 0.26); boop(t + 0.07, 196, 0.22, 0.2); }
    else if (kind === 'check') { boop(t, 392, 0.2, 0.18, 0.95); boop(t + 0.13, 494, 0.26, 0.16, 0.95); }
    else if (kind === 'end') [262, 330, 392, 523].forEach((f, i) => boop(t + i * 0.11, f, 0.6, 0.14, 1));
    else if (kind === 'draw') [392, 349, 330].forEach((f, i) => boop(t + i * 0.14, f, 0.5, 0.14, 1));
  } catch {}
}
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };

// ---------- board build ----------
const boardEl = $('#board'), sqEl = $('#squares'), pcEl = $('#pieces');
for (let i = 0; i < 64; i++) sqEl.appendChild(document.createElement('div'));

function renderBoard() {
  const pos = shown(), { flip, top } = geom(), lm = S.last ? lastMove() : null;
  const chk = pos.inCheck() ? pos.kingSq(pos.turn) : -1;
  const kids = sqEl.children;
  for (let i = 0; i < 64; i++) {
    const r = i >> 3, c = i & 7, sq = fromScreen(c, r, flip), el = kids[i];
    let cls = 'sq ' + (((sq & 7) + (sq >> 3)) % 2 ? 'l' : 'd');
    if (lm && (lm.from === sq || lm.to === sq)) cls += ' last';
    if (sq === sel) cls += ' sel';
    if (sq === chk) cls += ' chk';
    if (S.legal && targets.has(sq)) cls += pos.board[sq] || targets.get(sq).flag === 'ep' ? ' cap' : ' tgt';
    if (drag && drag.over === sq) cls += ' hover';
    el.className = cls;
    el.dataset.sq = sq;
    let co = '';
    if (S.coords) {
      if (r === 7) co += `<span class="cf">${'abcdefgh'[sq & 7]}</span>`;
      if (c === 0) co += `<span class="cr">${(sq >> 3) + 1}</span>`;
    }
    if (el._co !== co) { el.innerHTML = co; el._co = co; }
  }
  const faceRot = S.layout === 'face';
  let h = '';
  for (let sq = 0; sq < 64; sq++) {
    const p = pos.board[sq];
    if (!p) continue;
    const [c, r] = toScreen(sq, flip), rot = faceRot && colorOf(p) === top;
    h += `<div class="pc" data-sq="${sq}" style="transform:translate(${c * 100}%,${r * 100}%)"><div class="pi${rot ? ' rot' : ''}">${pieceSVG(S.pieces, S.palette, p)}</div></div>`;
  }
  pcEl.innerHTML = h;
  if (anim && S.anim) {
    for (const [from, to] of anim) {
      const el = pcEl.querySelector(`.pc[data-sq="${to}"]`);
      if (!el) continue;
      const [fc, fr] = toScreen(from, flip), [tc, tr] = toScreen(to, flip);
      el.style.zIndex = 3;
      el.animate([{ transform: `translate(${fc * 100}%,${fr * 100}%)` }, { transform: `translate(${tc * 100}%,${tr * 100}%)` }],
        { duration: 170, easing: 'cubic-bezier(.25,.8,.25,1)' });
    }
  }
  anim = null;
}

// ---------- bars ----------
function material(board) {
  const cnt = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
  let score = 0;
  for (const p of board) {
    if (!p) continue;
    const t = p.toLowerCase(), c = colorOf(p);
    if (t !== 'k') cnt[c][t]++;
    score += (c === 'w' ? 1 : -1) * VAL[t];
  }
  return { cnt, score };
}
function capsHTML(by, cnt, score) {
  // pieces `by` has captured = opponent's missing from start
  const opp = by === 'w' ? 'b' : 'w', start = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  let h = '';
  for (const t of ['q', 'r', 'b', 'n', 'p']) {
    const miss = Math.max(0, start[t] - cnt[opp][t]);
    for (let i = 0; i < miss; i++) h += `<i>${pieceSVG(S.pieces, S.palette, opp === 'w' ? t.toUpperCase() : t)}</i>`;
  }
  const adv = by === 'w' ? score : -score;
  return h + (adv > 0 ? `<em>+${adv}</em>` : '');
}
function playerTotal(c) {
  const k = viewPly(); let s = 0;
  for (let i = 0; i < Math.min(k, times.length); i++) if ((i % 2 === 0) === (c === 'w')) s += times[i];
  return s;
}
const ICON = {
  undo: '<svg viewBox="0 0 24 24" fill="none"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  first: '<svg viewBox="0 0 24 24"><path d="M6 5v14M18 5l-9 7 9 7z"/></svg>',
  prev: '<svg viewBox="0 0 24 24"><path d="M16 5l-9 7 9 7z"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M8 5l9 7-9 7z"/></svg>',
  last: '<svg viewBox="0 0 24 24"><path d="M18 5v14M6 5l9 7-9 7z"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 20V10M9.3 20V4M14.6 20v-8M20 20V7"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6"/></svg>',
};
function renderBars() {
  const pos = shown(), { top, bot } = geom(), m = material(pos.board);
  const face = S.layout === 'face';
  for (const [el, c, isTop] of [[$('#barTop'), top, true], [$('#barBot'), bot, false]]) {
    const active = !result && !explore && view === null && chess.turn === c;
    el.className = 'bar' + (active ? ' on' : '') + (isTop && face ? ' flip' : '') + (pos.turn === c && pos.inCheck() ? ' check' : '');
    const turnMs = active ? Date.now() - turnStart : 0;
    el.innerHTML = `<div class="who"><i class="dot ${c}"></i><span class="nm">${esc(nameOf(c))}</span></div>
      <div class="caps">${capsHTML(c, m.cnt, m.score)}</div>
      ${S.timers ? `<div class="clock"><b class="turnT">${active ? fmtClock(turnMs) : ''}</b><small>${fmtClock(playerTotal(c) + turnMs)}</small></div>` : ''}
      ${!result && nPly() ? `<button class="ib" data-act="undo" aria-label="take back">${ICON.undo}</button>` : ''}
      <button class="ib" data-act="new" aria-label="new game" ${nPly() && !result ? 'data-confirm="new?"' : ''}>${ICON.plus}</button>
      <button class="ib" data-act="menu" data-side="${isTop ? 'top' : 'bot'}" aria-label="menu">${ICON.menu}</button>`;
    el._c = c;
  }
}
setInterval(() => {
  if (!live() || !S.timers) return;
  for (const el of [$('#barTop'), $('#barBot')]) {
    if (el._c !== chess.turn) continue;
    const ms = Date.now() - turnStart;
    const b = el.querySelector('.turnT'), sm = el.querySelector('.clock small');
    if (b) b.textContent = fmtClock(ms);
    if (sm) sm.textContent = fmtClock(playerTotal(chess.turn) + ms);
  }
}, 250);

// ---------- move list / review ----------
function movesHTML() {
  let h = '';
  chess.history.forEach((m, i) => {
    if (i % 2 === 0) h += `<span class="num">${i / 2 + 1}.</span>`;
    h += `<button class="mv${!explore && viewPly() === i + 1 ? ' cur' : ''}" data-act="goto" data-ply="${i + 1}">${m.san}</button>`;
  });
  if (result) h += `<span class="res">${result.result}</span>`;
  return h || '<span class="empty">no moves yet</span>';
}
function navHTML() {
  const k = viewPly(), n = nPly();
  let lbl;
  if (explore) lbl = `<button class="chip ex" data-act="unexplore">↩ back to game</button>`;
  else if (k === 0) lbl = '<span class="lbl">start</span>';
  else { const m = chess.history[k - 1]; lbl = `<span class="lbl">${Math.ceil(k / 2)}${k % 2 ? '.' : '...'} ${m.san}<small>${fmtShort(times[k - 1] || 0)}</small></span>`; }
  return `<button class="ib" data-act="first" ${k === 0 && !explore ? 'disabled' : ''}>${ICON.first}</button>
    <button class="ib" data-act="prev" ${k === 0 && !explore ? 'disabled' : ''}>${ICON.prev}</button>${lbl}
    <button class="ib" data-act="next" ${k >= n || explore ? 'disabled' : ''}>${ICON.next}</button>
    <button class="ib" data-act="last" ${k >= n && !explore ? 'disabled' : ''}>${ICON.last}</button>
    <button class="ib" data-act="stats" aria-label="stats">${ICON.chart}</button>
    <button class="ib" data-act="export" aria-label="export">${ICON.share}</button>`;
}
function renderSide() {
  const land = $('#app').classList.contains('land');
  const rv = $('#review');
  rv.hidden = !result || land;
  if (result && !land) {
    rv.innerHTML = `<div class="strip">${movesHTML()}</div><div class="nav">${navHTML()}</div>`;
    const cur = rv.querySelector('.mv.cur'); if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  if (land) {
    $('#moves').innerHTML = movesHTML();
    $('#sideStatus').textContent = result ? `${result.result} · ${result.reason}` : `${nameOf(chess.turn)} to move`;
    $('#sideNav').innerHTML = result ? `<div class="nav">${navHTML()}</div>` : '';
    $('#sideGraph').innerHTML = result && nPly() ? graphHTML() : '';
    const cur = $('#moves .mv.cur'); if (cur) cur.scrollIntoView({ block: 'nearest' });
    else $('#moves').scrollTop = 1e6;
  }
}
function setView(k) {
  explore = null;
  view = Math.max(0, Math.min(nPly(), k));
  if (view === nPly()) view = null;
  sel = -1; targets.clear();
  render();
}

// ---------- layout ----------
function layout() {
  const W = innerWidth, H = innerHeight;
  const land = W > H * 1.2 && W >= 640;
  $('#app').classList.toggle('land', land);
  $('#app').classList.toggle('narrow', W < 560);
  renderSide();
  const main = $('#main'), cs = getComputedStyle(main);
  let availH = main.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const availW = main.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const gap = parseFloat(cs.rowGap) || 0;
  for (const el of main.children) if (el.id !== 'stage' && !el.hidden) availH -= el.offsetHeight + gap;
  const sz = Math.max(160, Math.floor(Math.min(availW, availH) / 8) * 8);
  document.documentElement.style.setProperty('--sz', sz + 'px');
}

function render() {
  applyTheme();
  renderBoard(); renderBars(); layout();
}

// ---------- interaction ----------
function select(sq) {
  sel = sq; targets.clear();
  if (sq >= 0) {
    const pos = shown();
    for (const m of pos.moves(sq)) {
      targets.set(m.to, m);
      if (m.flag === 'castleK') targets.set(m.to + 1, m);
      if (m.flag === 'castleQ') targets.set(m.to - 2, m);
    }
  }
  renderBoard();
}
const interactive = () => !promo && $('#modal').hidden && (result || explore || view === null);

function sqAt(e) {
  const r = boardEl.getBoundingClientRect();
  const c = Math.floor((e.clientX - r.left) / (r.width / 8)), rr = Math.floor((e.clientY - r.top) / (r.height / 8));
  if (c < 0 || c > 7 || rr < 0 || rr > 7) return -1;
  return fromScreen(c, rr, geom().flip);
}
boardEl.addEventListener('pointerdown', e => {
  if (!interactive() || (e.button && e.button !== 0)) return;
  unlockAudio(); keepAwake();
  const sq = sqAt(e); if (sq < 0) return;
  const pos = shown(), p = pos.board[sq];
  const own = p && colorOf(p) === pos.turn;
  if (sel >= 0 && targets.has(sq) && !(own && !isCastleRook(sq))) { attempt(sel, sq); return; }
  if (own) {
    const was = sel === sq;
    select(sq);
    const el = pcEl.querySelector(`.pc[data-sq="${sq}"]`);
    drag = { sq, x: e.clientX, y: e.clientY, el, moved: false, was, over: -1, touch: e.pointerType !== 'mouse' };
    try { boardEl.setPointerCapture(e.pointerId); } catch {}
    e.preventDefault();
  } else if (sel >= 0) { select(-1); }
});
function isCastleRook(sq) { const m = targets.get(sq); return m && m.to !== sq; }
boardEl.addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
  if (!drag.moved) { drag.moved = true; drag.el && drag.el.classList.add('drag'); }
  const r = boardEl.getBoundingClientRect(), s = r.width / 8;
  let x = e.clientX - r.left - s / 2, y = e.clientY - r.top - s / 2;
  if (drag.touch) { const rot = drag.el && drag.el.querySelector('.pi.rot'); y += (rot ? 1 : -1) * s * 0.35; }
  if (drag.el) drag.el.style.transform = `translate(${x}px,${y}px)`;
  const over = sqAt(e);
  if (over !== drag.over) {
    const prev = sqEl.querySelector('.hover'); if (prev) prev.classList.remove('hover');
    drag.over = over;
    if (over >= 0 && targets.has(over)) { const el = sqEl.querySelector(`[data-sq="${over}"]`); if (el) el.classList.add('hover'); }
  }
});
function endDrag(e, cancel) {
  if (!drag) return;
  const d = drag; drag = null;
  if (!d.moved) { if (d.was) select(-1); return; }
  const to = cancel ? -1 : sqAt(e);
  if (to >= 0 && to !== d.sq && targets.has(to)) attempt(d.sq, to, true);
  else renderBoard();
}
boardEl.addEventListener('pointerup', e => endDrag(e));
boardEl.addEventListener('pointercancel', e => endDrag(e, true));
boardEl.addEventListener('contextmenu', e => e.preventDefault());

function attempt(from, to, dragged) {
  const m = targets.get(to);
  if (!m) return;
  to = m.to;
  if (m.promo) { askPromo(from, to, dragged); return; }
  play(from, to, '', dragged);
}

function play(from, to, pr, dragged) {
  let target;
  if (live()) target = chess;
  else {
    if (!explore) { const base = viewPly(); explore = new Chess(shown().fen()); explore.baseView = base; }
    target = explore;
  }
  const rec = target.move({ from, to, promo: pr || undefined });
  if (!rec) { select(-1); return; }
  sel = -1; targets.clear();
  if (!dragged) anim = [[from, to]];
  else anim = [];
  if (rec.flag === 'castleK') anim.push([to + 1, to - 1]);
  if (rec.flag === 'castleQ') anim.push([to - 2, to + 1]);
  const st = target.status(), check = target.inCheck();
  sfx(check ? 'check' : rec.captured ? 'capture' : 'move');
  buzz(rec.captured ? 18 : 8);
  if (target === chess) {
    times.push(Date.now() - turnStart);
    turnStart = Date.now();
    if (st.over) { finish(st.result, st.reason); return; }
    saveGame();
    if (check) flash('check', 'Check!', `${nameOf(chess.turn)}'s king is attacked`);
  } else if (st.over) flash(st.reason === 'checkmate' ? 'mate' : 'draw', st.reason === 'checkmate' ? 'Checkmate' : 'Draw', st.reason);
  else if (check) flash('check', 'Check!');
  render();
}

// promotion picker
function askPromo(from, to, dragged) {
  const pos = shown(), white = pos.turn === 'w', { flip, top } = geom();
  const [c, r] = toScreen(to, flip), dir = r === 0 ? 1 : -1;
  const rot = S.layout === 'face' && (white ? 'w' : 'b') === top;
  promo = { from, to, dragged };
  let h = '<div class="promo-bg" data-act="promoCancel"></div>';
  ['q', 'n', 'r', 'b'].forEach((t, i) => {
    h += `<button class="promo" data-act="promo" data-p="${t}" style="transform:translate(${c * 100}%,${(r + dir * i) * 100}%)"><div class="pi${rot ? ' rot' : ''}">${pieceSVG(S.pieces, S.palette, white ? t.toUpperCase() : t)}</div></button>`;
  });
  const layer = document.createElement('div');
  layer.id = 'promoLayer'; layer.innerHTML = h;
  boardEl.appendChild(layer);
  renderBoard();
}
function closePromo() { promo = null; const l = $('#promoLayer'); if (l) l.remove(); }

// ---------- game end ----------
function finish(res, reason) {
  result = { result: res, reason };
  view = null; explore = null; sel = -1; targets.clear();
  saveGame(); addPast();
  sfx(res === '1/2-1/2' ? 'draw' : 'end'); buzz([20, 40, 20]);
  const kind = reason === 'checkmate' ? 'mate' : res === '1/2-1/2' ? 'draw' : 'resign';
  flash(kind, headline(), subline());
  render();
  setTimeout(() => { if (result && $('#modal').hidden) showEnd(); }, reason === 'checkmate' ? 1100 : 700);
}
function headline() {
  if (!result) return '';
  const r = result.reason;
  if (r === 'checkmate') return 'Checkmate';
  if (r === 'stalemate') return 'Stalemate';
  if (r.endsWith('resigns')) return r[0].toUpperCase() + r.slice(1);
  return 'Draw';
}
function subline() {
  if (!result) return '';
  if (result.result === '1-0') return `${nameOf('w')} wins`;
  if (result.result === '0-1') return `${nameOf('b')} wins`;
  return result.reason === 'stalemate' ? 'Draw' : 'by ' + result.reason;
}
function resign(c) { if (!live()) return; finish(c === 'w' ? '0-1' : '1-0', `${nameOf(c)} resigns`); }

// ---------- alerts ----------
function flash(kind, title, sub) {
  const wrap = $('#alerts');
  const place = () => { const r = boardEl.getBoundingClientRect(); Object.assign(wrap.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); };
  place(); requestAnimationFrame(place);
  wrap.innerHTML = '';
  const spots = S.layout === 'face' ? ['top', 'bot'] : ['mid'];
  for (const s of spots) {
    const el = document.createElement('div');
    el.className = `al ${kind} ${s}`;
    el.innerHTML = `<b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`;
    wrap.appendChild(el);
  }
  clearTimeout(flash.t);
  flash.t = setTimeout(() => wrap.querySelectorAll('.al').forEach(a => a.classList.add('out')), kind === 'check' ? 1300 : 2200);
}

// ---------- modal ----------
function openModal(html, opts = {}) {
  const m = $('#modal'), box = $('#modalBox');
  box.className = opts.cls || '';
  box.innerHTML = html;
  m.classList.toggle('flip', !!opts.flip);
  m.hidden = false;
  modalFlip = !!opts.flip;
  m.onclick = e => { if (e.target === m) closeModal(); };
}
function closeModal() { $('#modal').hidden = true; $('#modalBox').innerHTML = ''; }

function showMenu(fromTop) {
  const flip = fromTop && S.layout === 'face';
  const n = nPly(), L = live();
  const b = (act, label, extra = '') => `<button class="mi" data-act="${act}" ${extra}>${label}</button>`;
  let h = `<div class="mhead"><b>chess</b><button class="x" data-act="close">✕</button></div>`;
  if (n) { h += '<h4>Game</h4><div class="mgrid">' + b('review', result ? 'Review' : 'Move list') + b('stats', 'Move times') + b('export', 'Export PGN') + b('past', 'Past games') + '</div>'; }
  h += '<h4>App</h4><div class="mgrid">' + b('custom', 'Customize') + b('help', 'How to play') + (n ? '' : b('past', 'Past games'))
    + (document.fullscreenEnabled ? b('fs', document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen') : '') + '</div>';
  if (L && n) {
    h += `<div class="mgrid danger">${b('draw', 'Agree draw', 'data-confirm="Tap again: draw"')}${b('resignW', esc(nameOf('w')) + ' resigns', 'data-confirm="Tap again to resign"')}${b('resignB', esc(nameOf('b')) + ' resigns', 'data-confirm="Tap again to resign"')}</div>`;
  }
  openModal(h, { flip, cls: 'menu' });
}

function showEnd() {
  if (!result) return;
  const kind = result.reason === 'checkmate' ? 'mate' : result.result === '1/2-1/2' ? 'draw' : 'resign';
  const mirror = S.layout === 'face' ? `<div class="mirror ${kind}"><b>${esc(headline())}</b><small>${esc(subline())}</small></div>` : '';
  openModal(`${mirror}<div class="endc ${kind}"><b>${esc(headline())}</b><small>${esc(subline())}</small>
    <div class="endstats">${Math.ceil(nPly() / 2)} moves · ${fmtClock(times.reduce((a, b) => a + b, 0))}</div>
    <div class="mgrid">
      <button class="mi" data-act="close">Review</button><button class="mi" data-act="stats">Move times</button>
      <button class="mi" data-act="export">Export PGN</button><button class="mi pri" data-act="new">New game</button>
    </div></div>`, { cls: 'end' });
}

// ---------- stats / graph ----------
function graphHTML(big) {
  const n = nPly(); if (!n) return '';
  const W = Math.max(n * 10, 300), H = big ? 200 : 140, mid = H / 2, max = Math.max(1000, ...times);
  const bw = W / n;
  let bars = '';
  times.forEach((t, i) => {
    const h = Math.max(1.5, (t / max) * (mid - 8)), w = i % 2 === 0;
    const x = i * bw + bw * 0.12, cur = viewPly() === i + 1 && !explore;
    bars += `<rect class="gb ${w ? 'w' : 'b'}${cur ? ' cur' : ''}" data-act="goto" data-ply="${i + 1}" x="${x.toFixed(1)}" y="${(w ? mid - h : mid).toFixed(1)}" width="${(bw * 0.76).toFixed(1)}" height="${h.toFixed(1)}" rx="1.5"><title>${Math.floor(i / 2) + 1}${w ? '.' : '...'} ${chess.history[i].san} · ${fmtShort(t)}</title></rect>`;
  });
  const all = c => times.filter((_, i) => (i % 2 === 0) === (c === 'w'));
  const sum = a => a.reduce((x, y) => x + y, 0);
  const row = c => { const a = all(c), s = sum(a), mi = a.indexOf(Math.max(...a)); const ply = c === 'w' ? mi * 2 : mi * 2 + 1;
    return `<div class="gs ${c}"><i class="dot ${c}"></i><b>${esc(nameOf(c))}</b><span>total ${fmtClock(s)}</span><span>avg ${fmtShort(a.length ? s / a.length : 0)}</span>${a.length ? `<span>longest ${fmtShort(a[mi])} (${chess.history[ply].san})</span>` : ''}</div>`; };
  return `<div class="graph"><div class="gscroll"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="none">
    <line x1="0" x2="${W}" y1="${mid}" y2="${mid}" class="gaxis"/>${bars}</svg></div>
    <div class="gleg"><span>▲ ${esc(nameOf('w'))}</span><span>max ${fmtShort(max)}</span><span>▼ ${esc(nameOf('b'))}</span></div>${row('w')}${row('b')}</div>`;
}
function showStats() {
  openModal(`<div class="mhead"><b>Move times</b><button class="x" data-act="close">✕</button></div>${graphHTML(true)}<p class="hint">tap a bar to jump to that move</p>`, { cls: 'stats' });
  const sc = $('#modalBox .gscroll'); if (sc) sc.scrollLeft = 1e6;
}

// ---------- PGN ----------
function pgnText(withTimes) {
  const d = new Date(startedAt);
  const ds = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  const h = { Event: 'Casual game', Site: 'Local, over the board', Date: ds, Round: '-', White: nameOf('w'), Black: nameOf('b'), Result: result ? result.result : '*' };
  const comments = withTimes ? times.map(t => `[%emt ${fmtEmt(t)}]`) : null;
  let pgn = chess.pgn(h, { comments });
  if (result && result.reason !== 'checkmate') {
    // note how it ended as a final comment (lichess shows it)
    pgn = pgn.replace(/(\S+)\n$/, `{ ${result.reason} } $1\n`);
  }
  return pgn;
}
function fmtEmt(ms) { const s = Math.round(ms / 1000); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
function showExport(pgnOverride) {
  const wt = !!S.pgnTimes;
  const pgn = pgnOverride || pgnText(wt);
  openModal(`<div class="mhead"><b>Export PGN</b><button class="x" data-act="close">✕</button></div>
    <textarea id="pgn" readonly spellcheck="false">${esc(pgn)}</textarea>
    ${pgnOverride ? '' : `<label class="tog"><input type="checkbox" data-act="pgnTimes" ${wt ? 'checked' : ''}> include move times</label>`}
    <div class="mgrid">
      <button class="mi pri" data-act="copy">Copy</button><button class="mi" data-act="download">Download .pgn</button>
      ${navigator.share ? '<button class="mi" data-act="share">Share</button>' : ''}
      <a class="mi" href="https://lichess.org/paste" target="_blank" rel="noopener">Open lichess import</a>
    </div>
    <p class="hint">Lichess study: open a study → <b>+</b> add chapter → <b>PGN</b> tab → paste. Or paste at lichess.org/paste to import as a game.</p>`, { cls: 'export' });
}

// ---------- past games ----------
function addPast() {
  const past = store.get('chess.past', []);
  past.unshift({ moves: chess.history.map(h => [h.from, h.to, h.promo]), times: times.slice(), result, startedAt, w: nameOf('w'), b: nameOf('b'), pgn: pgnText(false) });
  store.set('chess.past', past.slice(0, 40));
}
function showPast() {
  const past = store.get('chess.past', []);
  let h = `<div class="mhead"><b>Past games</b><button class="x" data-act="close">✕</button></div>`;
  if (!past.length) h += '<p class="hint">finished games show up here</p>';
  h += '<div class="plist">' + past.map((g, i) => {
    const d = new Date(g.startedAt);
    return `<div class="prow"><button class="pmain" data-act="loadPast" data-i="${i}"><b>${esc(g.w)} vs ${esc(g.b)}</b><span>${g.result.result} · ${esc(g.result.reason)} · ${Math.ceil(g.moves.length / 2)} moves</span><small>${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</small></button><button class="ib" data-act="pastPgn" data-i="${i}">${ICON.share}</button></div>`;
  }).join('') + '</div>';
  openModal(h, { cls: 'past' });
}
function loadPast(i) {
  const g = store.get('chess.past', [])[i]; if (!g) return;
  chess = new Chess();
  for (const [f, t, p] of g.moves) chess.move({ from: f, to: t, promo: p });
  times = g.times.slice(); result = g.result; startedAt = g.startedAt;
  S.wName = g.w; S.bName = g.b; saveS();
  view = 0; explore = null; sel = -1; targets.clear();
  saveGame(); closeModal(); render();
}

// ---------- customize ----------
let cTab = 'view';
const SAMPLE = (() => { const c = new Chess('r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 1'); return c.board; })();
function miniBoard(board, extraCls = '') {
  let h = `<div class="mini ${extraCls}">`;
  for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) {
    const sq = r * 8 + f, p = board[sq];
    h += `<div class="sq ${(f + r) % 2 ? 'l' : 'd'}">${p ? pieceSVG(S.pieces, S.palette, p) : ''}</div>`;
  }
  return h + '</div>';
}
function showCustom(flip) {
  if (flip !== undefined) showCustom.flip = flip;
  const tabs = { view: 'View', board: 'Board', pieces: 'Pieces', bg: 'Background', play: 'Play' };
  let h = `<div class="mhead"><b>Customize</b><button class="x" data-act="close">✕</button></div>
    <div class="cprev">${miniBoard(SAMPLE, 'fin-' + S.finish + (S.rounded ? ' rounded' : '') + (S.shadow ? ' shadow' : ''))}</div>
    <div class="tabs">${Object.entries(tabs).map(([k, v]) => `<button data-act="ctab" data-t="${k}" class="${cTab === k ? 'on' : ''}">${v}</button>`).join('')}</div><div class="cbody">`;
  const sw = (key, val, inner, label) => `<button class="sw${S[key] === val ? ' on' : ''}" data-act="set" data-k="${key}" data-v="${val}">${inner}<span>${label}</span></button>`;
  if (cTab === 'board') {
    h += '<div class="swgrid">' + Object.entries(BOARDS).map(([k, [n, l, d]]) => sw('board', k, `<i class="chk4" style="--l:${l};--d:${d}"><i></i><i></i><i></i><i></i></i>`, n)).join('') + '</div>';
    h += '<h4>Finish</h4><div class="seg">' + Object.entries(FINISHES).map(([k, n]) => `<button data-act="set" data-k="finish" data-v="${k}" class="${S.finish === k ? 'on' : ''}">${n}</button>`).join('') + '</div>';
    h += tog('rounded', 'Rounded corners') + tog('coords', 'Coordinates') + tog('last', 'Highlight last move') + tog('legal', 'Show legal moves');
  } else if (cTab === 'pieces') {
    const b = BOARDS[S.board];
    h += '<h4>Style</h4><div class="swgrid">' + Object.entries(STYLES).map(([k, st]) => sw('pieces', k, `<i class="pp" style="--l:${b[1]};--d:${b[2]}"><i>${pieceSVG(k, S.palette, 'N')}</i><i>${pieceSVG(k, S.palette, 'q')}</i></i>`, st.name)).join('') + '</div>';
    h += '<h4>Colors</h4><div class="swgrid">' + Object.entries(PALETTES).map(([k, p]) => sw('palette', k, `<i class="pp" style="--l:${b[1]};--d:${b[2]}"><i>${pieceSVG(S.pieces, k, 'K')}</i><i>${pieceSVG(S.pieces, k, 'k')}</i></i>`, p.name)).join('') + '</div>';
    h += `<h4>Size</h4><div class="seg">${[80, 86, 92, 98].map(v => `<button data-act="set" data-k="pscale" data-v="${v}" class="${+S.pscale === v ? 'on' : ''}">${{ 80: 'S', 86: 'M', 92: 'L', 98: 'XL' }[v]}</button>`).join('')}</div>`;
    h += tog('shadow', 'Piece shadow');
  } else if (cTab === 'view') {
    h += '<h4>View</h4><div class="seg col">' + Object.entries(LAYOUTS).map(([k, n]) => `<button data-act="set" data-k="layout" data-v="${k}" class="${S.layout === k ? 'on' : ''}">${n}<small class="sub">${LAYOUT_HINT[k]}</small></button>`).join('') + '</div>';
    h += `<button class="mi" data-act="flip">Flip board</button>`;
  } else if (cTab === 'bg') {
    h += '<div class="swgrid">' + Object.entries(BGS).map(([k, [n, css]]) => sw('bg', k, `<i class="bgs" style="background:${css}"></i>`, n)).join('') + '</div>';
  } else {
    h += tog('sound', 'Sounds') + tog('anim', 'Animations') + tog('timers', 'Move timers');
    h += `<h4>Players</h4><div class="names"><label><i class="dot w"></i><input data-name="wName" value="${esc(S.wName)}" maxlength="24"></label><label><i class="dot b"></i><input data-name="bName" value="${esc(S.bName)}" maxlength="24"></label></div>`;
    h += `<button class="mi" data-act="resetTheme" data-confirm="Tap again to reset">Reset all to default</button>`;
  }
  h += '</div>';
  const sc = $('#modalBox .cbody'), top = sc ? sc.scrollTop : 0;
  openModal(h, { cls: 'custom', flip: showCustom.flip });
  const nb = $('#modalBox .cbody'); if (nb && sc) nb.scrollTop = top;
}
const tog = (k, label) => `<label class="tog"><input type="checkbox" data-act="toggle" data-k="${k}" ${S[k] ? 'checked' : ''}> ${label}</label>`;

// ---------- help ----------
function showHelp() {
  openModal(`<div class="mhead"><b>How to play</b><button class="x" data-act="close">✕</button></div><div class="help">
  <p>Two players, White moves first, then take turns. Goal: <b>checkmate</b> the enemy king — it's attacked and has no escape.</p>
  <h4>Pieces</h4><ul>
  <li>${pi('K')}<b>King</b> one square any direction. Can never move into check.</li>
  <li>${pi('Q')}<b>Queen</b> any distance straight or diagonal.</li>
  <li>${pi('R')}<b>Rook</b> any distance straight.</li>
  <li>${pi('B')}<b>Bishop</b> any distance diagonal.</li>
  <li>${pi('N')}<b>Knight</b> L-shape (2+1), jumps over pieces.</li>
  <li>${pi('P')}<b>Pawn</b> one forward (two on its first move), captures one diagonally forward.</li></ul>
  <h4>Special moves</h4><ul>
  <li><b>Castling</b> king moves two toward a rook, rook hops over. Only if neither moved, nothing between, and king isn't in, passing through, or landing in check.</li>
  <li><b>En passant</b> a pawn that just moved two squares can be captured by an enemy pawn beside it, as if it moved one — only on the very next move.</li>
  <li><b>Promotion</b> a pawn reaching the far end becomes a queen, rook, bishop or knight.</li></ul>
  <h4>Check &amp; endings</h4><ul>
  <li><b>Check</b> king attacked; you must get out of it.</li>
  <li><b>Checkmate</b> in check with no legal move: game over.</li>
  <li><b>Stalemate</b> not in check but no legal move: draw.</li>
  <li><b>Draws</b> also by threefold repetition, 50 moves each with no capture or pawn move, insufficient material, or agreement.</li></ul>
  <h4>This app</h4><ul>
  <li>Tap a piece then a square, or drag. Dots = legal moves. Drop king on its rook to castle.</li>
  <li>⋯ menu: new game, take back, resign/draw, customize, export PGN for lichess.</li>
  <li>After a game: step through moves, see move times, play out side lines.</li></ul></div>`, { cls: 'help' });
}
const pi = p => `<i class="hp">${pieceSVG(S.pieces, S.palette, p)}</i>`;

// ---------- actions ----------
const actions = {
  menu: el => showMenu(el.dataset.side === 'top'),
  close: closeModal,
  new: () => newGame(),
  undo: () => {
    if (!live() || !nPly()) return;
    chess.undo(); const t = times.pop() || 0; turnStart = Date.now() - t;
    sel = -1; targets.clear(); saveGame(); closeModal(); render();
  },
  review: () => { closeModal(); if (!result) { showMoveList(); return; } setView(0); },
  stats: showStats,
  export: () => showExport(),
  custom: () => showCustom(modalFlip),
  view: el => { const ks = Object.keys(LAYOUTS); S.layout = ks[(ks.indexOf(S.layout) + 1) % ks.length]; saveS(); render(); el.textContent = 'View: ' + LAYOUTS[S.layout]; },
  flip: () => { manualFlip = !manualFlip; render(); },
  past: showPast,
  help: showHelp,
  fs: () => { closeModal(); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); },
  draw: () => { closeModal(); if (live()) finish('1/2-1/2', 'agreement'); },
  resignW: () => { closeModal(); resign('w'); },
  resignB: () => { closeModal(); resign('b'); },
  first: () => explore ? setView(explore.baseView) && 0 : setView(0),
  prev: () => {
    if (explore) { explore.undo(); if (!explore.history.length) { const b = explore.baseView; explore = null; setView(b); } else render(); return; }
    setView(viewPly() - 1);
  },
  next: () => setView(viewPly() + 1),
  last: () => setView(nPly()),
  goto: el => { const inModal = el.closest('#modal'); setView(+el.dataset.ply); if (inModal && el.tagName === 'rect') closeModal(); else if (inModal) closeModal(); },
  unexplore: () => { const b = explore.baseView; explore = null; setView(b); },
  promo: el => { const p = promo; closePromo(); play(p.from, p.to, el.dataset.p, p.dragged); },
  promoCancel: () => { closePromo(); select(-1); },
  copy: el => { const t = $('#pgn'); copyText(t.value).then(ok => { el.textContent = ok ? 'Copied ✓' : 'Select & copy'; if (!ok) { t.focus(); t.select(); } }); },
  download: () => { const blob = new Blob([$('#pgn').value], { type: 'application/x-chess-pgn' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `chess-${new Date(startedAt).toISOString().slice(0, 10)}.pgn`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); },
  share: () => navigator.share({ title: 'chess game', text: $('#pgn').value }).catch(() => {}),
  pgnTimes: el => { S.pgnTimes = el.checked; saveS(); $('#pgn').value = pgnText(S.pgnTimes); },
  loadPast: el => loadPast(+el.dataset.i),
  pastPgn: el => { const g = store.get('chess.past', [])[+el.dataset.i]; if (g) showExport(g.pgn); },
  ctab: el => { cTab = el.dataset.t; const sc = $('#modalBox .cbody'); if (sc) sc.scrollTop = 0; showCustom(); $('#modalBox .cbody').scrollTop = 0; },
  set: el => { const k = el.dataset.k; S[k] = typeof DEFAULTS[k] === 'number' ? +el.dataset.v : el.dataset.v; saveS(); render(); showCustom(); },
  toggle: el => { S[el.dataset.k] = el.checked; saveS(); render(); showCustom(); },
  resetTheme: () => { const n = { wName: S.wName, bName: S.bName }; S = Object.assign({}, DEFAULTS, n); saveS(); render(); showCustom(); },
};
function showMoveList() {
  openModal(`<div class="mhead"><b>Moves</b><button class="x" data-act="close">✕</button></div><div class="mlist">${movesHTML()}</div><p class="hint">step through moves after the game ends</p>`, { cls: 'moves' });
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch {}
  try { const ta = $('#pgn'); ta.focus(); ta.select(); return document.execCommand('copy'); } catch { return false; }
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const act = el.dataset.act;
  if (act === 'toggle' || act === 'pgnTimes') return; // handled on change
  if (el.dataset.confirm && !el.classList.contains('arm')) {
    el.classList.add('arm'); el._lbl = el.innerHTML; el.textContent = el.dataset.confirm;
    setTimeout(() => { if (el.isConnected) { el.classList.remove('arm'); el.innerHTML = el._lbl; } }, 2500);
    return;
  }
  if (actions[act]) actions[act](el, e);
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.act === 'toggle' || el.dataset.act === 'pgnTimes') actions[el.dataset.act](el);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.name) { S[el.dataset.name] = el.value.slice(0, 24); saveS(); renderBars(); }
});
document.addEventListener('keydown', e => {
  if (e.target.matches('input,textarea')) return;
  if (e.key === 'Escape') { if (promo) actions.promoCancel(); else closeModal(); }
  if (!$('#modal').hidden) return;
  if (result) {
    if (e.key === 'ArrowLeft') actions.prev();
    if (e.key === 'ArrowRight') actions.next();
    if (e.key === 'ArrowUp' || e.key === 'Home') actions.first();
    if (e.key === 'ArrowDown' || e.key === 'End') actions.last();
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') actions.undo();
});

// ---------- misc ----------
let audioUnlocked = false;
function unlockAudio() { if (audioUnlocked || !S.sound) return; audioUnlocked = true; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} }
let wake = null;
async function keepAwake() { try { if (!wake && navigator.wakeLock && !result) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => (wake = null)); } } catch {} }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveGame();
});
addEventListener('pagehide', saveGame);
addEventListener('resize', () => { layout(); });
if (window.visualViewport) visualViewport.addEventListener('resize', layout);

loadGame();
render();
requestAnimationFrame(layout);
if (result) setView(nPly());
})();
