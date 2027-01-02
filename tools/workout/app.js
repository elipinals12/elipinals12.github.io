// ===== workout · grow every day =====
// Paste your deployed Apps Script web-app URL here (see backend.gs). Empty = local mode (this device only).
const API_URL = 'https://script.google.com/macros/s/AKfycbzyLTRnN85QJCZTxPsD2Olwyd5xtXyYWrdtmW7FYGiZ_zw9NLAdolWA-lFPOmbxg2t2Ew/exec';

// ---------- tiny utils ----------
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s??'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ymd = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
// a day ends at 4am, not midnight: late-night sessions count for the night they belong to
const DAY_CUT_H = 4;
const dayOf = ms => ymd(new Date(ms - DAY_CUT_H * 36e5));
const today = () => dayOf(Date.now());
const pdate = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const addDays = (s, n) => { const d = pdate(s); d.setDate(d.getDate()+n); return ymd(d); };
const dayDiff = (a, b) => Math.round((pdate(b) - pdate(a)) / 864e5);
const uid = () => 'v2' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmtT = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60; return h ? `${h}:${String(m).padStart(2,'0')}:${String(x).padStart(2,'0')}` : `${m}:${String(x).padStart(2,'0')}`; };
const fmtDur = s => { s = Math.round(s); if (s < 60) return s+'s'; const m = Math.round(s/60); return m < 60 ? m+'m' : `${Math.floor(m/60)}h ${m%60}m`; };
const r1 = n => Math.round(n*10)/10;
const sum = a => a.reduce((x, y) => x + (+y || 0), 0);
const pick = a => a[Math.floor(Math.random()*a.length)];

// ---------- targets ----------
function tgt(lv) {
  const t = lv.t; let m;
  if ((m = t.match(/^mi([\d.]+)@([\d.]+)$/))) return {kind:'run', sets:1, mi:+m[1], min:+m[2]};
  if ((m = t.match(/^x(\d+)$/))) return {kind:'sprint', sets:1, cnt:+m[1]};
  m = t.match(/^(\d+)x(\d+)(s?)(\/s)?$/);
  return {kind: m[3] ? 'hold' : 'reps', sets:+m[1], val:+m[2], side:!!m[4]};
}
function tgtStr(t) {
  if (t.kind === 'run') return `${t.mi} mi in ≤ ${t.min} min`;
  if (t.kind === 'sprint') return `${t.cnt} sprints`;
  return `${t.sets} × ${t.val}${t.kind==='hold'?'s':''}${t.side?' / side':''}`;
}
const unitOf = t => t.kind === 'hold' ? 's' : t.kind === 'reps' ? ' reps' : '';
const famMus = (f, lv) => lv?.mus || f.mus;

// ---------- data layer ----------
const LS_USER = 'wk_user';
const DB = {
  local: !API_URL,
  _ldb() { try { return JSON.parse(localStorage.wk_localdb || '{}'); } catch { return {}; } },
  _lsave(d) { localStorage.wk_localdb = JSON.stringify(d); },
  async get(params) {
    if (this.local) return this._lget(params);
    const r = await fetch(API_URL + '?' + new URLSearchParams(params));
    return r.json();
  },
  async post(body) {
    if (this.local) return this._lpost(body);
    const r = await fetch(API_URL, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(body)});
    return r.json();
  },
  _lget(p) {
    const d = this._ldb(), u = d[p.u];
    if (p.action === 'check') return {exists: !!u};
    if (p.action === 'load') return u ? {ok:1, ...u} : {error:'no user'};
  },
  _lpost(b) {
    const d = this._ldb();
    if (b.action === 'create') { if (d[b.u]) return {error:'taken'}; d[b.u] = {created: Date.now(), prefs:{}, state:{}, logs:[], sessions:[]}; }
    else if (!d[b.u]) return {error:'no user'};
    else if (b.action === 'logs') d[b.u].logs.push(...b.rows);
    else if (b.action === 'session') d[b.u].sessions.push(b.row);
    else if (b.action === 'state') { d[b.u].state = b.state; d[b.u].prefs = b.prefs; }
    this._lsave(d); return {ok:1};
  },
  // write queue: survives reloads/offline, flushed in order
  q: [],
  qKey() { return 'wk_q_' + U.user; },
  push(op) { this.q.push(op); this.qSave(); this.flush(); },
  qSave() { localStorage[this.qKey()] = JSON.stringify(this.q); syncDot(); },
  qLoad() { try { this.q = JSON.parse(localStorage[this.qKey()] || '[]'); } catch { this.q = []; } },
  busy: false,
  async flush() {
    if (this.busy || !this.q.length) return syncDot();
    this.busy = true; syncDot();
    try {
      while (this.q.length) {
        const op = this.q[0];
        // collapse consecutive state saves: only the latest matters
        if (op.action === 'state' && this.q.slice(1).some(o => o.action === 'state')) { this.q.shift(); this.qSave(); continue; }
        const r = await this.post({...op, u: U.user});
        if (r?.error) console.warn('db', r.error);
        this.q.shift(); this.qSave();
      }
    } catch (e) { setTimeout(() => this.flush(), 6000); }
    this.busy = false; syncDot();
  },
};
function syncDot() {
  const el = $('#sync'); if (!el) return;
  el.className = DB.local ? 'local' : DB.q.length ? 'pending' : 'ok';
  el.title = DB.local ? 'local mode: saved on this device only' : DB.q.length ? `syncing ${DB.q.length}…` : 'synced';
}
window.addEventListener('online', () => DB.flush());

// ---------- user model ----------
let U = null; // {user, prefs, state:{levels, active, lvh}, logs, sessions}
const P = () => U.prefs;
// Sheets sometimes turns '2026-12-07' into a full date string: force back to YYYY-MM-DD
const normDate = d => { if (d == null || /^\d{4}-\d\d-\d\d$/.test(d)) return d; const t = new Date(d); return isNaN(t) ? d : ymd(t); };
const dedupe = (a) => { const s = new Set(); return a.filter(x => x && !s.has(x.id) && s.add(x.id)); };

async function loadUser(name) {
  const r = await DB.get({action:'load', u:name});
  if (r.error) throw new Error(r.error);
  U = { user: name,
    prefs: {stretch: true, sound: true, name: 'Guy', ...(r.prefs || {})},
    state: loadState(r.state || {}),
    // timestamps are the truth: a set's day = when it was done, a workout's day = when it was finished (rest days only have a date)
    logs: dedupe((r.logs || []).map(numify)).map(l => ({...l, date: +l.ts ? dayOf(+l.ts) : normDate(l.date)})),
    sessions: dedupe(r.sessions || []).map(s => ({...s, date: s.kind === 'w' && +s.end ? dayOf(+s.end) : normDate(s.date), n:+s.n, work:+s.work||0, str:+s.str||0})).sort((a,b)=>a.n-b.n) };
  U.state.lvh.forEach(h => h.date = normDate(h.date));
  U.sessions.forEach(s => s.work = trimWork(s));
  DB.qLoad();
  // merge unsent writes so nothing disappears while offline
  for (const op of DB.q) {
    if (op.action === 'logs') U.logs.push(...op.rows.filter(r => !U.logs.some(l => l.id === r.id)).map(r => ({...r})));
    if (op.action === 'session' && !U.sessions.some(s => s.id === op.row.id)) U.sessions.push(op.row);
    if (op.action === 'state') { U.state = loadState(op.state); U.prefs = {...U.prefs, ...op.prefs}; }
  }
  U.sessions.sort((a,b) => a.n - b.n);
  U.logs = U.logs.map(normLog).filter(l => FAM[l.fam]);
  healLevels();
  regradeLevels();
  saveState();
  localStorage[LS_USER] = name;
  DB.flush();
}
// ---- stable level keys: memory uses positions, storage uses keys (see top of data.js) ----
const keyAt = (fid, i) => FAM[fid]?.lv[i]?.k;
const tnum = t => +(String(t).match(/[\d.]+(?=s?(\/s)?$)|[\d.]+$/) || [0])[0];
function idxOf(fid, key) {
  const lv = FAM[fid]?.lv; if (!lv || key == null) return 0;
  key = String(key);
  for (let hop = 0; hop < 5 && ALIASES[fid]?.[key]; hop++) key = ALIASES[fid][key];
  let i = lv.findIndex(l => l.k === key); if (i >= 0) return i;
  const at = key.indexOf('@'), mv = key.slice(0, at), t = key.slice(at + 1);
  const same = lv.map((l, j) => [l, j]).filter(([l]) => l.k.slice(0, l.k.indexOf('@')) === mv);
  if (same.length) { // same move, nearest target (round down)
    const v = tnum(t); let best = same[0];
    for (const x of same) if (tnum(x[0].t) <= v) best = x;
    return best[1];
  }
  return 0;
}
// old saves stored positions in older ladders: translate via frozen snapshots
const legacyKey = (fid, i, ver) => LEGACY[ver]?.[fid]?.[+i];
function toIdx(fid, v, ver) { return /^\d+$/.test(String(v)) ? idxOf(fid, legacyKey(fid, v, ver)) : idxOf(fid, v); }
function loadState(st) {
  const ver = st.v === 3 ? null : st.v === 2 ? 'v2' : 'v1';
  const out = {...st, levels: {}, lvh: []};
  for (const f in st.levels || {}) if (FAM[f]) out.levels[f] = toIdx(f, st.levels[f], ver);
  out.lvh = (st.lvh || []).filter(h => FAM[h.f]).map(h => ({f: h.f, l: toIdx(h.f, h.k ?? h.l, ver), date: h.date}));
  if (st.active) {
    out.active = {...st.active, items: st.active.items.filter(it => FAM[it.f]).map(it => ({...it, l: toIdx(it.f, it.k ?? it.l, ver)}))};
    if (out.active.i > out.active.items.length) out.active.i = out.active.items.length;
  }
  // one-time: bridge walkouts at 3x8 were too hard as a starting point
  if (ver && /^bridge-walkouts@/.test(keyAt('ham', out.levels.ham) || '')) out.levels.ham = idxOf('ham', 'bridge-walkouts@3x3');
  if (ver) out.active?.items.forEach(it => { if (it.f === 'ham' && /^bridge-walkouts@/.test(keyAt('ham', it.l))) it.l = idxOf('ham', 'bridge-walkouts@3x3'); });
  out.v = 3;
  return out;
}
// a family with no saved level but logged sets (state got overwritten): rebuild it from the logs
function healLevels() {
  for (const f of FAMILIES) {
    if (U.state.levels[f.id] != null) continue;
    const max = f.lv.length - 1; let best = null;
    for (const row of U.logs) {
      if (row.fam !== f.id || row.mode !== 'r' || !f.lv[row.lvl]) continue;
      best = Math.max(best ?? 0, Math.min(climb(f, row.lvl, dayRows(f, row, row.lvl)), max));
    }
    if (best) U.state.levels[f.id] = best;
  }
}
function dumpState(st) {
  const o = JSON.parse(JSON.stringify(st));
  o.levels = Object.fromEntries(Object.entries(st.levels).map(([f, i]) => [f, keyAt(f, i)]));
  o.lvh = st.lvh.map(h => ({f: h.f, k: keyAt(h.f, h.l), date: h.date}));
  if (o.active) o.active.items.forEach(it => it.k = keyAt(it.f, it.l));
  o.v = 3; return o;
}
function normLog(l) {
  if (!FAM[l.fam] || l.lvl == null || l.lvl === '') return l;
  l.lvl = toIdx(l.fam, l.lvl, String(l.id).startsWith('v2') ? 'v2' : 'v1');
  return l;
}
const lvLabel = lv => `${lv.n} · ${tgtStr(tgt(lv))}`;
function numify(l) { for (const k of ['set','reps','secs','mi','min','cnt','ts']) if (l[k] !== '' && l[k] != null) l[k] = +l[k]; else delete l[k]; return l; }

// queued immediately (survives reload); the flusher collapses bursts into one write
function saveState() {
  const a = U.state.active;
  if (a) { a.ST = ST ? {...ST} : null; a.REST = REST; a.lastAct = Date.now(); } // timers survive reloads
  DB.push({action:'state', state: dumpState(U.state), prefs: {...U.prefs}}); }
function addLogs(rows) { U.logs.push(...rows); DB.push({action:'logs', rows: rows.map(r => ({...r, lvl: keyAt(r.fam, r.lvl)}))}); }
function addSession(row) { U.sessions.push(row); DB.push({action:'session', row}); }

// ---------- cycle / streak ----------
const nextN = () => U.sessions.length ? Math.max(...U.sessions.map(s => s.n)) + 1 : 0;
const slotAt = n => CYCLE[((n % CYCLE.length) + CYCLE.length) % CYCLE.length];
const lastDate = () => U.sessions.length ? U.sessions[U.sessions.length-1].date : null;
const weekAB = n => (Math.floor(n/7) % 2) ? 'B' : 'A';

// rest slots are used up by the calendar: one per day, starting the day after the last completed slot
function advanceRest() {
  // a finished workout whose summary was never dismissed: clear it
  if (U.state.active?.phase === 'summary' && $('#flow').hidden) { U.state.active = null; saveState(); }
  if (U.state.active) return;
  const t = today();
  let ld = lastDate(), n = nextN(), changed = false;
  while (ld && ld < t && DAYS[slotAt(n)].rest) {
    const d = addDays(ld, 1);
    addSession({id: uid(), date: d, n, day: 'REST', kind: 'r', start: '', end: '', work: 0, str: 0});
    ld = d; n++; changed = true;
  }
  return changed;
}
const canTrainToday = () => !lastDate() || lastDate() < today();

function streakInfo() {
  const dates = new Set(U.sessions.map(s => s.date));
  const t = today();
  let cur = 0, d = dates.has(t) ? t : addDays(t, -1);
  while (dates.has(d)) { cur++; d = addDays(d, -1); }
  const sorted = [...dates].sort();
  let best = 0, run = 0, prev = null;
  for (const x of sorted) { run = prev && dayDiff(prev, x) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = x; }
  return {cur, best, todayDone: dates.has(t), dates};
}
const MILESTONES = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 250, 365, 500, 730, 1000];

// ---------- levels ----------
const lvlOf = fid => Math.min(U.state.levels[fid] ?? 0, FAM[fid].lv.length - 1);
const exOf = (fid, l = lvlOf(fid)) => FAM[fid].lv[l];
// sets that belong together for level checks: a routine workout's sets (even across midnight), else one day of extra sets
const grp = x => x.mode === 'r' && x.sid ? 'w:' + x.sid : 'd:' + x.date;
function setsByDate(fid, l) {
  const by = {};
  for (const x of U.logs) if (x.fam === fid && x.lvl === l) (by[grp(x)] ||= []).push(x);
  return by;
}
// does one logged set (or run) hit the goal
function rowMeets(t, r) {
  if (t.kind === 'run') return r.mi >= t.mi && r.min > 0 && r.min <= t.min;
  if (t.kind === 'sprint') return r.cnt >= t.cnt;
  return (t.kind === 'hold' ? r.secs : r.reps) >= t.val;
}
// a level passes only on a full workout of it in one day: every set of the target at/above the goal (run/sprint: 1 set)
const sessionMeets = (t, rows) => rows.filter(r => rowMeets(t, r)).length >= t.sets;
// the sets done together with row (same workout, or same day for extras) of the same move at or below level l
const dayRows = (f, row, l) => { const g = grp(row); return U.logs.filter(x => x.fam === f.id && grp(x) === g && f.lv[x.lvl] && f.lv[x.lvl].o === f.lv[l].o && x.lvl <= l); };
// level reached from l by one day's rows: passes l, then keeps climbing same-move steps the rows also pass
function climb(f, l, rows) {
  const max = f.lv.length - 1, o = f.lv[l].o;
  if (l >= max || !sessionMeets(tgt(f.lv[l]), rows)) return l;
  l++; while (l < max && f.lv[l].o === o && sessionMeets(tgt(f.lv[l]), rows)) l++;
  return l;
}
// one-time: levels earned by a single good set get re-checked under the full-sets rule (never raises a level)
function regradeLevels() {
  if (U.state.setRule) return;
  for (const f of FAMILIES) {
    const cur = U.state.levels[f.id], hist = U.state.lvh.filter(h => h.f === f.id);
    if (cur == null || !hist.length || hist[hist.length - 1].l !== cur) continue; // last change wasn't an auto level-up
    let lv = 0;
    for (const r of U.logs) if (r.fam === f.id && f.lv[r.lvl]) lv = Math.max(lv, r.lvl, climb(f, r.lvl, dayRows(f, r, r.lvl)));
    lv = Math.min(lv, cur);
    if (lv < cur) { U.state.levels[f.id] = lv; U.state.lvh = U.state.lvh.filter(h => h.f !== f.id || h.l <= lv); }
  }
  U.state.setRule = 1;
}
const QUAL_NEEDED = 1;
function goalRule(t) {
  if (t.kind === 'run') return `one run of <b>${t.mi} mi</b> in <b>${t.min} min</b> or less`;
  if (t.kind === 'sprint') return `finish <b>${t.cnt} sprints</b>`;
  return `<b>all ${t.sets} sets</b> at <b>${t.val}${t.kind === 'hold' ? 's' : ' reps'}</b>${t.side ? ' each side' : ''}`;
}
function lvlRule(fid, l = lvlOf(fid)) {
  const f = FAM[fid], t = tgt(f.lv[l]), nx = f.lv[l + 1];
  if (!nx) return `<div class="lvrule max">★ max level: just keep owning it</div>`;
  if (nx.o === f.lv[l].o) { const nt = tgt(nx), why = nt.kind === 'hold' ? 'longer hold' : nt.kind === 'run' ? (nt.mi > t.mi ? 'longer run' : 'faster') : nt.kind === 'sprint' ? 'more sprints' : nt.sets > t.sets ? 'more sets' : 'more reps';
    return `<div class="lvrule">⬆ <span>level up: ${goalRule(t)} → next: <b class="nx">${tgtStr(nt)}</b> <span class="mut">(${why})</span></span></div>`; }
  return `<div class="lvrule">⬆ <span>level up: ${goalRule(t)} → unlocks <b class="nx">${esc(nx.n)}</b></span></div>`;
}
function levelProgress(fid, l = lvlOf(fid)) {
  const t = tgt(exOf(fid, l)), by = setsByDate(fid, l), dates = Object.keys(by);
  const qual = dates.filter(d => sessionMeets(t, by[d])).length;
  // best session score 0..1
  let best = 0, bestVals = [];
  for (const d of dates) {
    const rows = by[d]; let sc, vals;
    if (t.kind === 'run') { const r = rows.reduce((a, b) => (b.mi/t.mi) > (a?.mi/t.mi||0) ? b : a, null);
      sc = r ? Math.min(1, r.mi/t.mi) * Math.min(1, t.min/Math.max(r.min, .1)) : 0; vals = r ? [`${r.mi} mi / ${r1(r.min)} min`] : []; }
    else if (t.kind === 'sprint') { const c = Math.max(...rows.map(r => r.cnt||0)); sc = Math.min(1, c/t.cnt); vals = [c + ' sprints']; }
    else { const k = t.kind === 'hold' ? 'secs' : 'reps'; const v = Math.max(...rows.map(r => r[k]||0));
      sc = Math.min(1, v / t.val); vals = [v + (t.kind === 'hold' ? 's' : ' reps')]; }
    if (sc >= best) { best = sc; bestVals = vals; }
  }
  return {t, qual, best, bestVals, sessions: dates.length, max: l >= FAM[fid].lv.length - 1};
}
// row = the set just logged: passes the current level, and keeps climbing steps of the same move it also beats
function checkLevelUp(fid, row) {
  const f = FAM[fid], start = lvlOf(fid), max = f.lv.length - 1;
  if (start >= max) return null;
  // a set of the same move counts even if today's workout started a step lower
  const sameMove = row && f.lv[row.lvl] && f.lv[row.lvl].o === f.lv[start].o && row.lvl <= start;
  if (row && !sameMove) return null;
  const l = row ? climb(f, start, dayRows(f, row, start)) : levelProgress(fid, start).qual >= QUAL_NEEDED ? start + 1 : start;
  if (l === start) return null;
  U.state.levels[fid] = l;
  U.state.lvh.push({f: fid, l, date: today()});
  saveState();
  return {fid, from: lvLabel(f.lv[start]), to: lvLabel(f.lv[l]), l, jump: l - start, newMove: f.lv[l].o !== f.lv[start].o};
}
function lastVals(fid, l) {
  const rows = U.logs.filter(x => x.fam === fid && x.lvl === l);
  if (!rows.length) return null;
  const g = grp(rows[rows.length-1]);
  return rows.filter(r => grp(r) === g);
}

// ---------- stretch picks for a day ----------
function dayMuscles(items) {
  const w = {};
  for (const it of items) { const f = FAM[it.f], m = famMus(f, f.lv[it.l]);
    m.p.forEach(x => w[x] = (w[x]||0) + 2); m.s.forEach(x => w[x] = (w[x]||0) + 1); }
  return w;
}
function pickStretches(items, dyn, n) {
  const w = dayMuscles(items);
  return STRETCHES.filter(s => !!s.dyn === dyn && s.lvl <= 2)
    .map(s => ({s, sc: sum(s.mus.map(m => w[m]||0)) / Math.sqrt(s.mus.length)}))
    .filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, n).map(x => x.s.id);
}
const dayItems = key => DAYS[key].items.map(f => ({f, l: lvlOf(f)}));

// ---------- fx: sound, confetti, flash, toast ----------
let AC;
function tone(freq, dur = .12, type = 'square', vol = .06, when = 0) {
  if (!P()?.sound) return;
  try {
    AC ||= new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  } catch {}
}
const SFX = {
  tick: () => tone(880, .05, 'sine', .04),
  go: () => { tone(523, .1); tone(784, .15, 'square', .06, .1); },
  set: () => { tone(659, .08); tone(988, .14, 'square', .06, .08); },
  done: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, .16, 'square', .06, i * .11)),
  level: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .12, 'triangle', .08, i * .08)),
  beep: () => { tone(1047, .25, 'sine', .09); },
  switch: () => { tone(700, .1, 'sine', .07); tone(700, .1, 'sine', .07, .18); },
};
const buzz = p => navigator.vibrate?.(p);

const FX = (() => {
  const cv = document.createElement('canvas'); cv.id = 'fx'; let ctx, parts = [], raf;
  const COLORS = ['#c6ff3d', '#ff7a2f', '#4aa8ff', '#ff5a6e', '#ffb02e', '#a98bff', '#fff'];
  function size() { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; }
  function loop() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    const k = devicePixelRatio;
    parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 40);
    for (const p of parts) {
      p.vy += p.g; p.vx *= .99; p.vy *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life--;
      ctx.save(); ctx.globalAlpha = Math.min(1, p.life / 30); ctx.translate(p.x * k, p.y * k); ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      if (p.s === 'c') { ctx.beginPath(); ctx.arc(0, 0, p.w * k / 2, 0, 7); ctx.fill(); }
      else ctx.fillRect(-p.w * k / 2, -p.h * k / 2, p.w * k, p.h * k);
      ctx.restore();
    }
    if (parts.length) raf = requestAnimationFrame(loop); else { raf = null; ctx.clearRect(0, 0, cv.width, cv.height); }
  }
  function add(o) { if (!ctx) { document.body.appendChild(cv); ctx = cv.getContext('2d'); size(); addEventListener('resize', size); } parts.push(o); if (!raf) raf = requestAnimationFrame(loop); }
  return {
    burst(x, y, n = 30, pow = 7, cols = COLORS) {
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = pow * (.4 + Math.random());
        add({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - pow * .4, g: .22, r: 0, vr: (Math.random() - .5) * .4,
          w: 4 + Math.random() * 5, h: 3 + Math.random() * 4, c: pick(cols), s: Math.random() < .3 ? 'c' : 'r', life: 70 + Math.random() * 50}); }
    },
    rain(n = 160) {
      for (let i = 0; i < n; i++) add({x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * .8, vx: (Math.random() - .5) * 2, vy: 2 + Math.random() * 3,
        g: .05, r: Math.random() * 6, vr: (Math.random() - .5) * .3, w: 5 + Math.random() * 6, h: 3 + Math.random() * 5, c: pick(COLORS), s: Math.random() < .25 ? 'c' : 'r', life: 400});
    },
    big() { const w = innerWidth, h = innerHeight; this.burst(w * .2, h * .7, 70, 13); this.burst(w * .8, h * .7, 70, 13); setTimeout(() => this.burst(w / 2, h * .45, 90, 15), 250); this.rain(180); },
  };
})();
function flash(color = 'var(--acc)', strong = false) {
  const d = document.createElement('div'); d.className = 'flash' + (strong ? ' strong' : ''); d.style.background = color;
  document.body.appendChild(d); setTimeout(() => d.remove(), strong ? 1100 : 600);
}
function toast(html, cls = '') {
  const d = document.createElement('div'); d.className = 'toast ' + cls; d.innerHTML = html;
  const T = $('#toasts'); while (T.children.length > 1) T.firstChild.remove(); T.appendChild(d); setTimeout(() => d.classList.add('out'), 1800); setTimeout(() => d.remove(), 2300);
}
const HYPE = ['nice!', 'clean set', 'strong', 'let\'s go', 'beast', 'smooth', 'yes!', 'growing', 'locked in', 'that\'s it'];
function burstFrom(el, n = 26) { const r = el?.getBoundingClientRect(); FX.burst(r ? r.left + r.width/2 : innerWidth/2, r ? r.top + r.height/2 : innerHeight/2, n, 6); }

function halfwayFx() {
  SFX.level(); buzz([50, 40, 50, 40, 120]); flash('#4aa8ff', true); FX.big();
  const d = document.createElement('div'); d.className = 'lvlup half';
  d.innerHTML = `<div class="lvlup-in"><div class="lu-k">HALFWAY!</div><div class="lu-to">${pick(['over the hump', 'downhill from here', 'the hard half is done', 'you\'re cooking'])}</div><div class="lu-sub">keep going, ${esc(P().name)}.</div></div>`;
  d.onclick = () => d.remove(); document.body.appendChild(d); setTimeout(() => d.remove(), 3200);
}
function levelUpFx(lu) {
  SFX.level(); buzz([60, 40, 60, 40, 160]); flash('var(--acc)', true); FX.big();
  const d = document.createElement('div'); d.className = 'lvlup';
  d.innerHTML = `<div class="lvlup-in"><div class="lu-badge">🏆 achievement unlocked</div><div class="lu-k">${lu.newMove ? 'NEW MOVE' : 'LEVEL UP'}</div><div class="lu-n">lvl ${lu.l}${lu.jump > 1 ? ` · +${lu.jump} levels at once!` : ''}</div><div class="lu-from">${esc(lu.from)}</div><div class="lu-arrow">↓</div><div class="lu-to">${esc(lu.to)}</div><div class="lu-sub">${esc(P().name)}, you\'re growing.</div></div>`;
  d.onclick = () => d.remove(); document.body.appendChild(d); setTimeout(() => d.remove(), 3800);
}

// ---------- modal ----------
function modal(html, cls = '') {
  closeModal();
  const m = document.createElement('div'); m.id = 'modal'; m.className = cls;
  m.innerHTML = `<div class="sheet"><button class="x" data-act="close">✕</button>${html}</div>`;
  m.addEventListener('click', e => { if (e.target === m) closeModal(); });
  document.body.appendChild(m); requestAnimationFrame(() => m.classList.add('in'));
  return m;
}
function closeModal() { $('#modal')?.remove(); }

// ---------- shared bits ----------
const catTag = c => `<span class="tag" style="--c:${CATS[c].c}">${CATS[c].n}</span>`;
// animated demo (ExerciseDB gif, hotlinked) over the 2-frame photo; photo shows if the gif fails
const GIF_URL = id => `https://static.exercisedb.dev/media/${id}.gif`;
function media(name, img) {
  const g = GIFS[name];
  if (!g) return flip(img);
  return `<div class="flip gif">${img ? `<img src="img/${img}_0.jpg" alt="" loading="lazy">` : ''}<img class="g" src="${GIF_URL(g)}" alt="${name} demo" onerror="this.remove()"></div>`;
}
function flip(img, cls = '') {
  return img ? `<div class="flip ${cls}"><img src="img/${img}_0.jpg" alt="" loading="lazy"><img src="img/${img}_1.jpg" alt="" loading="lazy"></div>` : '';
}
const ytLink = q => `https://www.youtube.com/results?search_query=${encodeURIComponent(q + ' exercise proper form')}`;
const musList = m => `<div class="muslist">${m.p.map(x => `<span class="mp">${MUSCLES[x].n}</span>`).join('')}${m.s.map(x => `<span class="ms">${MUSCLES[x].n}</span>`).join('')}</div>`;

function exDetail(fid, l = lvlOf(fid), opts = {}) {
  const f = FAM[fid], lv = f.lv[l], t = tgt(lv), m = famMus(f, lv), cur = lvlOf(fid);
  const pr = levelProgress(fid, l);
  return `<div class="exd">
    <div class="exd-top">${catTag(f.cat)}<span class="mut">${esc(f.n)} · lvl ${l}${l === cur ? ' · current' : ''}</span></div>
    <div class="lvnav"><button data-act="rung" data-f="${fid}" data-l="${l - 1}" ${l ? '' : 'disabled'}>‹ prev</button><span>level <b>${l}</b>/${f.lv.length - 1} · ${l < cur ? '✓ done' : l === cur ? '● current' : '🔒 locked'}</span><button data-act="rung" data-f="${fid}" data-l="${l + 1}" ${l < f.lv.length - 1 ? '' : 'disabled'}>next ›</button></div>
    <h2>${esc(lv.n)}</h2>
    ${l === cur ? lvlRule(fid, l) : `<div class="exd-tgt">goal <b>${tgtStr(t)}</b></div>`}
    <div class="exd-media">${media(lv.n, lv.img) || `<div class="noimg">no photo yet<br><a href="${ytLink(lv.n)}" target="_blank" rel="noopener">▶ watch a demo</a></div>`}<div class="exd-body">${bodySVG({p: m.p, s: m.s})}</div></div>
    <p class="how">${esc(lv.how)}</p>
    <p class="cue">“${esc(lv.cue)}”</p>
    ${musList(m)}
    <a class="yt" href="${ytLink(lv.n)}" target="_blank" rel="noopener">▶ watch demos on YouTube</a>
    ${opts.noLadder ? '' : `<div class="ladder-h">ladder</div><div class="ladder">${f.lv.map((x, i) => `<button class="rung ${i === l ? 'sel' : ''} ${i < cur ? 'past' : ''} ${i === cur ? 'cur' : ''}" data-act="rung" data-f="${fid}" data-l="${i}"><span>${i}</span><em>${x.step ? '' : esc(x.n)}</em><small>${tgtStr(tgt(x))}</small></button>`).join('')}</div>
    ${l !== cur ? `<button class="btn ghost" data-act="setlvl" data-f="${fid}" data-l="${l}">make this my level</button>` : ''}`}
  </div>`;
}
function openEx(fid, l) { modal(exDetail(fid, l)); }

// ---------- app shell / tabs ----------
let TAB = 'today';
function go(tab) {
  TAB = tab;
  $$('.tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  render(); scrollTo(0, 0);
}
function render() {
  if (!U) return;
  $('#who').textContent = U.user;
  const v = $('#view');
  if (TAB === 'today') v.innerHTML = renderToday();
  if (TAB === 'grow') v.innerHTML = renderGrow();
  if (TAB === 'stretch') v.innerHTML = renderStretch();
  if (TAB === 'lib') v.innerHTML = renderLib();
  if (TAB === 'grow') growAfter();
}

// ---------- DAY SUMMARY (the memorize-and-go list) ----------
const stretchLine = ids => ids.map(id => { const x = STR[id]; return `${esc(x.n)} ${x.secs}s${x.side ? '/side' : ''}`; }).join(' · ');
// one exercise: exact amount up front, tap to unfold how-to. levels = your current ones
function dayRow(fid, i) {
  const f = FAM[fid], lv = exOf(fid), t = tgt(lv);
  return `<details class="dsrow" style="--c:${CATS[f.cat].c}"><summary><i>${i + 1}</i><b>${esc(lv.n)}</b><em>${tgtStr(t)}</em></summary>
    <p>${esc(lv.how)}</p><p class="mut">“${esc(lv.cue)}”${t.kind === 'run' || t.kind === 'sprint' ? '' : ` · rest ${fmtT(f.rest || 45)}`}</p></details>`;
}
// when = label like 'today' / 'tomorrow'; startable = it's the next workout in the cycle
function openDay(key, when = '', startable = false) {
  const D = DAYS[key], items = dayItems(key);
  if (D.rest) return modal(`<div class="dsum" style="--dc:${D.c}"><div class="st-k">${esc(when)}</div><h2>REST</h2><p class="mut">${esc(D.blurb)}</p></div>`);
  const e = estDay(key, items), st = P().stretch;
  modal(`<div class="dsum" style="--dc:${D.c}"><div class="st-k">${esc(when)}</div><h2>${dayLabel(key)}</h2>
    <div class="mut small">${esc(D.blurb)} · ~${fmtDur(e.s)}</div>
    ${st ? `<p class="dsstr"><b>warmup</b> ${stretchLine(pickStretches(items, true, 5))}</p>` : ''}
    <div class="dslist">${items.map((it, i) => dayRow(it.f, i)).join('')}</div>
    ${st ? `<p class="dsstr"><b>cooldown</b> ${stretchLine(pickStretches(items, false, 6))}</p>` : ''}
    ${startable ? `<button class="btn big go" data-act="start">start guided ▸</button>` : ''}</div>`);
}

// ---------- TODAY ----------
const GREET = GREETINGS[Math.floor(Math.random() * GREETINGS.length)]; // new one each visit
// time estimates: per exercise = sets × your usual gap between its sets (else rest + ~35s/set); day = avg of the last 3 of that day
function estFam(fid, sets) {
  const f = FAM[fid], t = tgt(f.lv[lvlOf(fid)]);
  if (t.kind === 'run') return t.min * 60;
  const gaps = [], by = {};
  for (const l of U.logs) if (l.fam === fid && l.mode === 'r' && l.ts) (by[l.sid] ||= []).push(l.ts);
  for (const ts of Object.values(by)) { ts.sort((a, b) => a - b); for (let i = 1; i < ts.length; i++) { const g = (ts[i] - ts[i - 1]) / 1000; if (g > 5 && g < 600) gaps.push(g); } }
  const per = gaps.length >= 2 ? avg(gaps.slice(-9)) : (f.rest || 45) + (t.kind === 'hold' ? t.val * (t.side ? 2 : 1) : 35);
  return per * (t.kind === 'sprint' ? 1 : sets);
}
function estDay(key, items) {
  const past = workouts().filter(s => s.day === key && s.work > 0).slice(-3);
  if (past.length) return {s: avg(past.map(s => s.work)), how: `avg of last ${past.length}`};
  return {s: sum(items.map(it => estFam(it.f, tgt(FAM[it.f].lv[it.l]).sets))), how: 'rough guess'};
}
function upNext(n0, count) {
  const out = []; let n = n0;
  for (let i = 0; i < count; i++, n++) out.push(slotAt(n));
  return out;
}
function renderToday() {
  advanceRest();
  const st = streakInfo(), A = U.state.active;
  const n = nextN(), key = slotAt(n), D = DAYS[key];
  let head = `<div class="hi">${esc(GREET.replace('{n}', P().name))}</div><div class="streakchip ${st.cur ? 'lit' : ''}">${flameSVG(18)}<b>${st.cur}</b> day streak</div>`;
  let main = '';

  if (A) {
    const AD = DAYS[A.day], total = sum(A.items.map(i => i.sets)), done = sum(Object.values(A.done).map(x => x.length));
    main = `<div class="daycard" style="--dc:${AD.c}">
      <div class="dc-k">${A.pausedAt ? '❚❚ paused' : 'in progress'} · ${A.date === today() ? 'today' : 'started ' + A.date}</div>
      <div class="dc-n">${AD.n}</div>
      <div class="pbar"><i style="width:${total ? done/total*100 : 0}%"></i></div>
      <div class="mut">${done}/${total} sets · <span data-clock="work"></span></div>
      <button class="btn big" data-act="resume">resume ▸</button></div>`;
  } else if (!canTrainToday()) {
    const last = U.sessions[U.sessions.length - 1], LD = DAYS[last.day];
    const nx = upNext(n, 1)[0];
    main = last.kind === 'r'
      ? `<div class="daycard rest" style="--dc:${LD.c}"><div class="dc-k">today</div><div class="dc-n">REST</div><div class="dc-b">recover. grow.</div>
         <p class="mut">rest days keep the streak alive. muscles grow now, not during the workout.</p><div class="mut" data-act="day" data-k="${nx}" data-w="tomorrow">tomorrow → <b style="color:${DAYS[nx].c}">${DAYS[nx].n}</b> ›</div></div>`
      : `<div class="daycard done" style="--dc:${LD.c}"><div class="dc-k">today ✓ complete</div><div class="dc-n">${LD.n}</div>
         <div class="donestats">${fmtDur(last.work)} · ${U.logs.filter(l => l.sid === last.id).length} sets</div>
         <p class="mut">done for today. that's how you grow.</p><div class="mut" data-act="day" data-k="${nx}" data-w="tomorrow">tomorrow → <b style="color:${DAYS[nx].c}">${DAYS[nx].n}</b> ›</div>
         ${DAYS[nx].rest ? '' : `<button class="btn ghost small" data-act="start">or start ${DAYS[nx].n} now ▸</button>`}</div>`;
  } else {
    const items = dayItems(key);
    const mus = dayMuscles(items), maxw = Math.max(...Object.values(mus));
    const heat = Object.fromEntries(Object.entries(mus).map(([k, v]) => [k, v / maxw]));
    main = `<div class="daycard" style="--dc:${D.c}">
      <div class="dc-k">day ${n + 1} · week ${weekAB(n)} · ${(n % 7) + 1}/7</div>
      <div class="dc-n">${D.n}</div><div class="dc-b">${D.blurb}</div>
      <button class="btn ghost small" data-act="day" data-k="${key}" data-w="today" data-s="1">☰ full list</button>
      ${(() => { const e = estDay(key, items); return `<div class="est">⏱ ~${fmtDur(e.s)} <span>est · ${e.how}</span></div>`; })()}
      <div class="dc-grid"><div class="dc-body">${bodySVG({heat, color: D.c})}</div>
      <ol class="dc-list">${items.map(it => { const f = FAM[it.f], lv = f.lv[it.l];
        return `<li data-act="ex" data-f="${it.f}"><i style="background:${CATS[f.cat].c}"></i><span>${esc(lv.n)}</span><em>${tgtStr(tgt(lv))}<small>~${fmtDur(estFam(it.f, tgt(lv).sets))}</small></em></li>`; }).join('')}</ol></div>
      <div class="lvhint">⬆ hit every set of an exercise's goal in one day → it levels up. tap any exercise to see what's next.</div>
      <label class="chk"><input type="checkbox" data-act="pref" data-k="stretch" ${P().stretch ? 'checked' : ''}><span></span>add stretches <em>(warmup ${pickStretches(items, true, 5).length} + cooldown ${pickStretches(items, false, 6).length})</em></label>
      <button class="btn big go" data-act="start">start ${D.n} ▸</button>
    </div>`;
  }
  const nx = upNext(n + (A || canTrainToday() ? 1 : 0), 4);
  const when = i => i === 0 ? (A || canTrainToday() ? 'next' : 'tomorrow') : '+' + (i + 1);
  const strip = `<div class="h3">up next <span class="mut">· tap for list</span></div><div class="upnext">${nx.map((k, i) => `<button style="--dc:${DAYS[k].c}" data-act="day" data-k="${k}" data-w="${when(i)}"${i === 0 && !A && !canTrainToday() ? ' data-s="1"' : ''}><b>${DAYS[k].n}</b><span>${when(i)}</span></button>`).join('')}</div>`;
  return `<section class="today">${head}${main}${strip}
    <button class="btn ghost small" data-act="free">+ log extra</button>
    <p class="mut tiny center">the cycle never skips: miss a day and it waits for you.</p></section>`;
}

// ---------- WORKOUT FLOW ----------
let ST = null; // per-set ephemeral timer {t0, el, run, cd}
let REST = null; // {until}
function startWorkout() {
  const n = nextN(), key = slotAt(n);
  const items = dayItems(key).map(it => ({...it, sets: tgt(FAM[it.f].lv[it.l]).sets}));
  U.state.active = {id: uid(), n, day: key, date: today(), items, i: 0, done: {}, skip: [], lvups: [],
    phase: P().stretch ? 'warm' : 'work', t0: P().stretch ? null : Date.now(), warm: P().stretch ? pickStretches(items, true, 5) : [],
    cool: P().stretch ? pickStretches(items, false, 6) : [], si: 0, st0: P().stretch ? Date.now() : null, ss: 0};
  ST = null; if (U.state.active.phase === 'work') autoSetTimer();
  saveState(); SFX.go(); buzz(40);
  openFlow();
}
function openFlow() { document.body.classList.add('flowing'); $('#flow').hidden = false; ST = A().ST || null; REST = A().REST || null; renderFlow(); }
// ---- idle: a gap with no activity longer than IDLE is a break, not workout time ----
const IDLE = 20 * 60e3;
// old sessions: drop long gaps between start, logged sets, end (e.g. fell asleep mid-workout)
function trimWork(s) {
  const ts = [+s.start, +s.end, ...U.logs.filter(l => l.sid === s.id).map(l => +l.ts)].filter(x => x > 0).sort((a, b) => a - b);
  if (ts.length < 2) return s.work;
  let span = ts.at(-1) - ts[0];
  for (let i = 1; i < ts.length; i++) if (ts[i] - ts[i - 1] > IDLE) span -= ts[i] - ts[i - 1];
  return Math.min(s.work, Math.round(span / 1000));
}
// running workout: cut long gaps already inside it (shift t0 forward)
function trimActive(a) {
  if (!a?.t0 || a.phase === 'summary') return;
  const end = a.pausedAt || Date.now(), w = trimWork({id: a.id, start: a.t0, end, work: (end - a.t0) / 1000});
  a.t0 = end - w * 1000;
  if (a.work != null) a.work = Math.min(a.work, w);
}
// last moment we know the user was doing something: a tap/save, a logged set, or a timer they started
function lastAlive(a) {
  return Math.max(a.lastAct || 0, ...U.logs.filter(l => l.sid === a.id).map(l => l.ts || 0),
    REST?.until || 0, ST?.cd ? ST.t0 + ST.cd * 1000 : 0, a.st0 || 0) || Date.now();
}
// ---- pause: freeze every clock by shifting their start times on resume ----
function pauseW(at = Date.now()) { const a = A(); if (!a || a.pausedAt || a.phase === 'summary') return; a.pausedAt = at; saveState(); }
function resumeW() {
  const a = A(); if (!a?.pausedAt) return;
  const d = Date.now() - a.pausedAt;
  if (a.t0) a.t0 += d; if (a.st0) a.st0 += d;
  if (ST?.t0) ST.t0 += d; if (REST) REST.until += d;
  a.pausedAt = null; saveState(); SFX.go();
}
function flowPaused() {
  return `<div class="fpause"><div class="fk">paused</div><div class="pz">❚❚</div>
    <div class="bigclock" data-clock="work"></div><p class="mut">all timers frozen. take your time.</p>
    <button class="btn big go" data-act="unpause">▶ resume</button></div>`;
}
function closeFlow() { document.body.classList.remove('flowing'); $('#flow').hidden = true; render(); }

const A = () => U.state.active;
function curItem() { const a = A(); return a.items[a.i]; }
function doneOf(f) { return A().done[f] ||= []; }
function flowProgress() { const a = A(); const tot = sum(a.items.map(i => i.sets)); const d = sum(Object.values(a.done).map(x => x.length)) + sum(a.skip.map(f => Math.max(0, a.items.find(i => i.f === f).sets - (a.done[f]?.length || 0)))); return {tot, d}; }

function renderFlow() {
  const a = A(), D = DAYS[a.day], el = $('#flow');
  const {tot, d} = flowProgress();
  const top = `<div class="ftop" style="--dc:${D.c}">
    <button class="fbtn" data-act="minimize" title="minimize">▾</button>
    <div class="ftitle"><b>${D.n}</b><span>${a.phase === 'warm' ? 'warmup · <span data-clock="stretch"></span>' : a.phase === 'cool' ? 'cooldown · <span data-clock="stretch"></span>' : '<span data-clock="work"></span>'}</span></div>
    <div class="frt">${a.phase !== 'summary' ? `<button class="fbtn ${a.pausedAt ? 'on' : ''}" data-act="${a.pausedAt ? 'unpause' : 'pause'}" title="pause">${a.pausedAt ? '▶' : '❚❚'}</button>` : ''}<button class="fbtn" data-act="fmenu" title="menu">⋯</button></div></div>
    <div class="fprog"><i style="width:${tot ? d / tot * 100 : 0}%"></i><span>${Math.round(tot ? d / tot * 100 : 0)}%</span></div>`;
  let body = '';
  if (a.pausedAt) body = flowPaused();
  else if (a.phase === 'warm' || a.phase === 'cool') body = flowStretch();
  else if (a.phase === 'end') return endWork(); // old saved state
  else if (a.phase === 'summary') body = flowSummary();
  else if (REST) body = flowRest();
  else body = flowSet();
  el.innerHTML = top + `<div class="fbody">${body}</div>`;
  tick();
}

function flowStretch() {
  const a = A(), list = a.phase === 'warm' ? a.warm : a.cool, s = STR[list[a.si]];
  if (!s) return '';
  const secs = s.secs * (s.side ? 2 : 1);
  return `<div class="fstretch">
    <div class="fk">${a.phase === 'warm' ? 'warmup' : 'cooldown'} ${a.si + 1}/${list.length}${s.dyn ? ' · dynamic' : ''}</div>
    <h2>${esc(s.n)}</h2>
    <div class="exd-media">${media(s.n, s.img)}<div class="exd-body">${bodySVG({p: s.mus})}</div></div>
    <p class="how">${esc(s.how)}</p>
    <div class="ring" data-ring="${secs}" data-side="${s.side ? 1 : 0}"><span data-cd>${secs}</span><small>${s.side ? s.secs + 's each side' : 'seconds'}</small></div>
    <div class="row">
      ${ST?.run ? '' : `<button class="btn big" data-act="sgo">▶ start</button>`}
      <button class="btn ${ST?.run ? 'big' : 'ghost'}" data-act="snext">${a.si + 1 < list.length ? 'next ▸' : a.phase === 'warm' ? 'start workout ▸' : 'finish ▸'}</button>
    </div>
    <button class="link" data-act="sskip">skip ${a.phase === 'warm' ? 'warmup' : 'cooldown'}</button>
  </div>`;
}
function stretchNext(skipAll) {
  const a = A(), list = a.phase === 'warm' ? a.warm : a.cool;
  ST = null;
  if (!skipAll && a.si + 1 < list.length) { a.si++; saveState(); return renderFlow(); }
  a.ss += (Date.now() - a.st0) / 1000; a.st0 = null; a.si = 0;
  if (a.phase === 'warm') { a.phase = 'work'; a.t0 = Date.now(); autoSetTimer(); SFX.go(); }
  else { finishSession(); return; }
  saveState(); renderFlow();
}

function flowSet() {
  const a = A(), it = curItem(), f = FAM[it.f], lv = f.lv[it.l], t = tgt(lv), m = famMus(f, lv);
  const dn = doneOf(it.f), si = dn.length, last = lastVals(it.f, it.l);
  const nextIt = a.items[a.i + 1];
  let input = '';
  if (t.kind === 'reps') {
    const pre = dn[si - 1]?.reps ?? last?.[si]?.reps ?? last?.[0]?.reps ?? t.val;
    input = `<div class="stepper"><button data-act="dec">−</button><input id="val" type="number" inputmode="numeric" value="${pre}" min="0"><button data-act="inc">+</button></div>
      <div class="unit">reps${t.side ? ' (each side)' : ''} · goal ${t.val}</div>
      <button class="stimer ${ST?.run ? 'run' : ''}" data-act="stimer">${ST?.run ? '■' : '▶'} set timer <span data-clock="set">${ST ? fmtT(ST.el || 0) : '0:00'}</span></button>
      <button class="btn big go" data-act="logset">✓ log set ${si + 1}</button>`;
  } else if (t.kind === 'hold') {
    input = ST?.manual
      ? `<div class="stepper"><button data-act="dec">−</button><input id="val" type="number" inputmode="numeric" value="${t.val}"><button data-act="inc">+</button></div><div class="unit">seconds${t.side ? ' (each side)' : ''}</div><button class="btn big go" data-act="logset">✓ log set ${si + 1}</button>`
      : `<div class="ring ${ST?.run ? 'run' : ''}" data-ring="${t.val}"><span data-cd>${ST?.run ? '' : t.val}</span><small>hold${t.side ? ' · each side' : ''}</small></div>
      ${ST?.run ? `<button class="btn big" data-act="holdstop">■ stop early</button>` : `<button class="btn big go" data-act="holdgo">▶ start ${t.val}s hold</button>`}
      <button class="link" data-act="manual">enter time manually${ST?.run ? ' (ignores timer)' : ''}</button>`;
  } else {
    const preMi = last?.[0]?.mi ?? t.mi ?? 1;
    const goal = `<div class="unit">${t.kind === 'sprint' ? 'goal ' + t.cnt + ' sprints' : `goal ${t.mi} mi in ≤ ${t.min} min`}</div>`;
    const sprintIn = t.kind === 'sprint' ? `<label>sprints<input id="cnt" type="number" inputmode="numeric" value="${t.cnt}"></label>` : '';
    if (ST?.stopped) // timer used: time is recorded automatically, only distance left
      input = `<div class="stopwatch done"><span>${fmtT(ST.el)}</span><small>time recorded ✓</small></div>
         <div class="runin"><label>miles<input id="mi" type="number" inputmode="decimal" step="0.1" value="${preMi}"></label>${sprintIn}</div>${goal}
         <button class="btn big go" data-act="logrun">✓ log ${f.n}</button>
         <button class="link" data-act="manual">enter time manually instead</button>`;
    else if (ST?.manual) // manual entry: any running timer is ignored
      input = `<div class="runin"><label>miles<input id="mi" type="number" inputmode="decimal" step="0.1" value="${preMi}"></label>
         <label>minutes<input id="min" type="number" inputmode="decimal" step="0.1"></label>${sprintIn}</div>${goal}
         <button class="btn big go" data-act="logrun">✓ log ${f.n}</button>
         <button class="link" data-act="rungo">use the timer instead</button>`;
    else
      input = `<div class="stopwatch"><span data-clock="set">${fmtT(ST?.el || 0)}</span><small>${ST?.run ? 'running… go!' : 'tap start when you head out'}</small></div>
         ${ST?.run ? `<button class="btn big" data-act="runstop">■ stop</button>` : `<button class="btn big go" data-act="rungo">▶ start ${f.n}</button>`}${goal}
         <button class="link" data-act="manual">enter manually${ST?.run ? ' (ignores timer)' : ''}</button>`;
  }
  return `<div class="fset">
    <div class="fk">${catTag(f.cat)} exercise ${a.i + 1}/${a.items.length}</div>
    <h2 class="fname">${esc(lv.n)}</h2>
    <div class="fsub">${t.kind === 'run' || t.kind === 'sprint' ? tgtStr(t) : `set <b>${si + 1}</b> of ${it.sets} · ${tgtStr(t)}`} · lvl ${it.l}</div>
    ${it.l === lvlOf(it.f) ? lvlRule(it.f, it.l) : `<div class="lvrule max">🏆 level passed today: next workout steps up</div>`}
    <div class="dots">${Array.from({length: it.sets}, (_, k) => `<i class="${k < si ? 'on' : k === si ? 'now' : ''}">${dn[k] ? (dn[k].reps ?? dn[k].secs ?? '✓') : ''}</i>`).join('')}</div>
    <div class="fmid"><div class="fbody-fig" data-act="how">${bodySVG({p: m.p, s: m.s})}</div>
      <button class="howbtn" data-act="how">how? ▾</button></div>
    <div class="howbox" hidden>${exDetail(it.f, it.l, {noLadder: true})}</div>
    ${input}
    <div class="xrow"><button class="link" data-act="skipex">skip exercise</button>${nextIt ? `<span class="mut small">next: ${esc(FAM[nextIt.f].lv[nextIt.l].n)}</span>` : ''}</div>
  </div>`;
}

function flowRest() {
  const a = A(), it = curItem();
  const nx = it ? FAM[it.f].lv[it.l] : null, dn = it ? doneOf(it.f).length : 0;
  return `<div class="frest">
    <div class="fk">rest</div>
    <div class="ring rest" data-ring="${REST.total}"><span data-cd></span><small>breathe</small></div>
    <div class="hype">${pick(HYPE)}</div>
    ${nx ? `<div class="mut">up next</div><div class="nxt">${esc(nx.n)}${tgt(nx).kind === 'reps' || tgt(nx).kind === 'hold' ? ` · set ${dn + 1}` : ''}</div>
      <button class="howbtn inline" data-act="how">how? ▾</button><div class="howbox" hidden>${exDetail(it.f, it.l, {noLadder: true})}</div>` : ''}
    <button class="btn big" data-act="restskip">skip rest ▸</button>
    <div class="row small"><button class="link" data-act="rest+">+15s</button></div>
  </div>`;
}

function flowSummary() {
  const a = A(), s = U.sessions.find(x => x.id === a.id), D = DAYS[a.day];
  const rows = U.logs.filter(l => l.sid === a.id), st = streakInfo();
  const reps = sum(rows.map(r => r.reps)), secs = sum(rows.map(r => r.secs)), mi = sum(rows.map(r => r.mi));
  const nxm = MILESTONES.find(x => x > st.cur);
  return `<div class="fsum" style="--dc:${D.c}">
    <div class="fk">complete · nice work, ${esc(P().name)}</div>
    <h2 class="sumname">${D.n}</h2>
    <div class="sumstreak">${flameSVG(54)}<div><b class="countup" data-to="${st.cur}">${st.cur}</b><span>day streak</span></div></div>
    ${nxm ? `<div class="mut small">${nxm - st.cur} to the ${nxm}-day milestone</div>` : ''}
    <div class="tiles">
      <div><b>${fmtDur(s?.work || 0)}</b><span>workout</span></div>
      <div><b>${rows.length}</b><span>sets</span></div>
      ${reps ? `<div><b>${reps}</b><span>reps</span></div>` : ''}
      ${secs ? `<div><b>${fmtDur(secs)}</b><span>held</span></div>` : ''}
      ${mi ? `<div><b>${r1(mi)}</b><span>miles</span></div>` : ''}
      ${s?.str ? `<div><b>${fmtDur(s.str)}</b><span>stretching</span></div>` : ''}
    </div>
    ${a.lvups.length ? `<div class="lvlist"><div class="h3">level ups</div>${a.lvups.map(l => `<div>⬆ <b>${esc(l.to)}</b> <span class="mut">(lvl ${l.l})</span></div>`).join('')}</div>` : ''}
    <button class="btn big go" data-act="sumdone">done ✓</button>
  </div>`;
}

function afterSetLogged(btn) {
  const a = A(), it = curItem(), dn = doneOf(it.f);
  SFX.set(); buzz(30); burstFrom(btn); flash(CATS[FAM[it.f].cat].c);
  toast(`<b>${pick(HYPE)}</b>`);
  ST = null;
  const lu = checkLevelUp(it.f, U.logs[U.logs.length - 1]);
  if (lu) { a.lvups.push(lu); setTimeout(() => levelUpFx(lu), 400); }
  if (dn.length >= it.sets) a.i++;
  const pr = flowProgress();
  if (!a.half && pr.tot && pr.d / pr.tot >= .5 && pr.d < pr.tot) { a.half = 1; setTimeout(halfwayFx, 500); }
  saveState();
  if (a.i >= a.items.length) { flash('var(--acc)', true); FX.burst(innerWidth / 2, innerHeight / 2, 60, 10); return endWork(); }
  const f = FAM[(curItem()).f], restS = FAM[it.f].rest;
  if (restS && !f.run) { REST = {total: restS, until: Date.now() + restS * 1000}; saveState(); }
  renderFlow();
}
function logRow(extra) {
  const a = A(), it = curItem();
  return {id: uid(), ts: Date.now(), date: today(), sid: a.id, mode: 'r', day: a.day, fam: it.f, lvl: it.l, set: doneOf(it.f).length + 1, ...extra};
}
function doLogSet(btn) {
  const it = curItem(), t = tgt(FAM[it.f].lv[it.l]);
  const v = Math.max(0, Math.round(+$('#val').value || 0));
  const row = logRow(t.kind === 'hold' ? {secs: v} : {reps: v, ...(ST?.el ? {secs: Math.round(ST.el)} : {})});
  doneOf(it.f).push({reps: row.reps, secs: row.secs});
  addLogs([row]); afterSetLogged(btn);
}
function doLogHold(secs, btn) {
  const it = curItem(); const row = logRow({secs: Math.round(secs)});
  doneOf(it.f).push({secs: row.secs}); addLogs([row]); afterSetLogged(btn);
}
function doLogRun(btn) {
  const it = curItem(), t = tgt(FAM[it.f].lv[it.l]);
  const mi = +$('#mi').value || 0, min = ST?.stopped ? ST.el / 60 : (+$('#min')?.value || 0), cnt = t.kind === 'sprint' ? (+$('#cnt').value || 0) : undefined;
  if (!mi && !min && !cnt) return toast('enter miles or minutes', 'warn');
  const row = logRow({mi, min: Math.round(min * 100) / 100, secs: Math.round(min * 60), ...(cnt != null ? {cnt} : {})});
  doneOf(it.f).push({mi}); addLogs([row]); afterSetLogged(btn);
}
function skipEx() {
  const a = A(), it = curItem();
  if (!confirm(`skip ${FAM[it.f].lv[it.l].n}?`)) return;
  a.skip.push(it.f); a.i++; ST = null; REST = null;
  if (a.i >= a.items.length) return endWork();
  saveState(); renderFlow();
}
function endWork() {
  const a = A();
  a.work = Math.round((Date.now() - a.t0) / 1000);
  if (a.cool.length) { a.phase = 'cool'; a.si = 0; a.st0 = Date.now(); saveState(); SFX.go(); return renderFlow(); }
  finishSession();
}
function finishSession() {
  const a = A();
  if (a.work == null) a.work = a.t0 ? Math.round((Date.now() - a.t0) / 1000) : 0;
  if (a.t0) a.work = trimWork({id: a.id, start: a.t0, end: Date.now(), work: a.work});
  addSession({id: a.id, date: today(), n: a.n, day: a.day, kind: 'w', start: a.t0 || '', end: Date.now(), work: a.work, str: Math.round(a.ss)});
  a.phase = 'summary'; saveState();
  SFX.done(); buzz([80, 50, 80, 50, 250]); flash('var(--acc)', true); FX.big(); setTimeout(() => FX.big(), 900);
  renderFlow(); countUps();
}
function endEarly() {
  const a = A();
  if (a.pausedAt) resumeW();
  if (!confirm('end workout now? it still counts as done.')) return;
  if (a.phase === 'warm') { a.ss += (Date.now() - a.st0) / 1000; a.t0 ||= Date.now(); }
  if (a.phase === 'cool') { a.ss += (Date.now() - a.st0) / 1000; return finishSession(); }
  a.work = a.t0 ? Math.round((Date.now() - a.t0) / 1000) : 0;
  finishSession();
}
function cancelWorkout() {
  if (!confirm('cancel this workout? logged sets stay, but the day won\'t count.')) return;
  U.state.active = null; saveState(); closeFlow();
}

// ---------- ticking clocks ----------
// rep sets: the set timer starts on its own the moment rest ends (or the workout starts)
function autoSetTimer() {
  const a = A(), it = a?.phase === 'work' && curItem();
  if (it && tgt(FAM[it.f].lv[it.l]).kind === 'reps') ST = {t0: Date.now(), el: 0, run: true};
}
function timerDone() {
  const d = ST?.done;
  if (d === 'hold') doLogHold(ST.val, $('.ring'));
  else if (d === 'stretch') { toast('<b>next ▸</b>'); setTimeout(() => A() && stretchNext(), 900); }
}
function tick() {
  let a = U?.state.active;
  if (a && !a.pausedAt && a.phase !== 'summary' && !(ST?.run && ST.long)) {
    const la = lastAlive(a);
    if (Date.now() - la > IDLE) { pauseW(la); if (!$('#flow').hidden) renderFlow(); }
  }
  const now = a?.pausedAt || Date.now();
  if (a && !a.pausedAt && !$('#flow').hidden) localStorage.wk_beat = Date.now();
  $$('[data-clock="work"]').forEach(e => e.textContent = a?.t0 ? fmtT(((a.work != null && a.phase !== 'work' && a.phase !== 'end') ? a.work * 1000 : now - a.t0) / 1000) : '0:00');
  $$('[data-clock="stretch"]').forEach(e => e.textContent = a ? fmtT(a.ss + (a.st0 ? (now - a.st0) / 1000 : 0)) : '');
  if (a?.pausedAt) return;
  if (ST?.run) {
    ST.el = (now - ST.t0) / 1000;
    $$('[data-clock="set"]').forEach(e => e.textContent = fmtT(ST.el));
    const ring = $('[data-ring]');
    if (ring && ST.cd) {
      const left = ST.cd - ST.el; ring.querySelector('[data-cd]').textContent = Math.max(0, Math.ceil(left));
      ring.style.setProperty('--p', Math.min(1, ST.el / ST.cd));
      if (ST.side && !ST.switched && left <= ST.cd / 2) { ST.switched = 1; SFX.switch(); buzz([40, 60, 40]); toast('switch sides'); }
      const sec = Math.ceil(left);
      if (sec <= 3 && sec > 0 && ST.lastBeep !== sec) { ST.lastBeep = sec; SFX.tick(); }
      if (left <= 0) { ST.run = false; SFX.beep(); buzz(200); timerDone(); }
    }
  }
  if (REST) {
    const left = (REST.until - now) / 1000, ring = $('.ring.rest');
    if (ring) { ring.querySelector('[data-cd]').textContent = fmtT(Math.max(0, left)); ring.style.setProperty('--p', 1 - Math.max(0, left) / REST.total); }
    const sec = Math.ceil(left);
    if (sec <= 3 && sec > 0 && REST.lastBeep !== sec) { REST.lastBeep = sec; SFX.tick(); }
    if (left <= 0) { REST = null; autoSetTimer(); SFX.go(); buzz(80); saveState(); renderFlow(); }
  }
}
setInterval(tick, 200);

// ---------- free log ----------
let FREE = {cat: 'push', f: null};
function openFree(fid) {
  if (fid) { FREE.f = fid; FREE.cat = FAM[fid].cat; }
  const fams = FAMILIES.filter(f => f.cat === FREE.cat);
  if (!FREE.f || FAM[FREE.f].cat !== FREE.cat) FREE.f = fams[0].id;
  const f = FAM[FREE.f], l = FREE.l ?? lvlOf(f.id), lv = f.lv[l], t = tgt(lv);
  const inp = t.kind === 'run' || t.kind === 'sprint'
    ? `<div class="runin"><label>miles<input id="fmi" type="number" inputmode="decimal" step="0.1" value="${t.mi || ''}"></label><label>minutes<input id="fmin" type="number" inputmode="decimal" step="0.1"></label>${t.kind === 'sprint' ? `<label>sprints<input id="fcnt" type="number" value="${t.cnt}"></label>` : ''}</div>`
    : `<div class="stepper"><button data-act="fdec">−</button><input id="fval" type="number" inputmode="numeric" value="${t.val}"><button data-act="finc">+</button></div><div class="unit">${t.kind === 'hold' ? 'seconds' : 'reps'}${t.side ? ' (each side)' : ''}</div>`;
  const today_ = U.logs.filter(x => x.mode === 'f' && x.date === today() && x.fam === f.id && x.lvl === l);
  modal(`<div class="free">
    <h2>log extra</h2><p class="mut small">counts toward exercise stats and level-ups. streak = routine only.</p>
    <div class="chips">${Object.entries(CATS).map(([k, c]) => `<button class="chip ${k === FREE.cat ? 'on' : ''}" style="--c:${c.c}" data-act="fcat" data-c="${k}">${c.n}</button>`).join('')}</div>
    <select id="ffam">${fams.map(x => `<option value="${x.id}" ${x.id === f.id ? 'selected' : ''}>${esc(x.n)} → ${esc(x.lv[lvlOf(x.id)].n)}</option>`).join('')}</select>
    <div class="flvl"><button data-act="flvl" data-d="-1">◀</button><div><b>${esc(lv.n)}</b><span>lvl ${l}${l === lvlOf(f.id) ? ' · current' : ''} · goal ${tgtStr(t)}</span></div><button data-act="flvl" data-d="1">▶</button></div>
    ${inp}
    <button class="btn big go" data-act="flog">✓ log${today_.length ? ' (' + (today_.length + 1) + ')' : ''}</button>
    <button class="link" data-act="ex" data-f="${f.id}" data-l="${l}">how to do it</button>
  </div>`, 'free');
}
function freeLog(btn) {
  const f = FAM[FREE.f], l = FREE.l ?? lvlOf(f.id), t = tgt(f.lv[l]);
  const prev = U.logs.filter(x => x.mode === 'f' && x.date === today() && x.fam === f.id && x.lvl === l).length;
  let row = {id: uid(), ts: Date.now(), date: today(), sid: 'free', mode: 'f', day: '', fam: f.id, lvl: l, set: prev + 1};
  if (t.kind === 'run' || t.kind === 'sprint') { const mi = +$('#fmi').value || 0, min = +$('#fmin').value || 0; if (!mi && !min) return toast('enter miles or minutes', 'warn');
    Object.assign(row, {mi, min, secs: Math.round(min * 60)}); if (t.kind === 'sprint') row.cnt = +$('#fcnt').value || 0; }
  else { const v = Math.max(0, Math.round(+$('#fval').value || 0)); row[t.kind === 'hold' ? 'secs' : 'reps'] = v; }
  addLogs([row]); SFX.set(); buzz(30); burstFrom(btn); toast(`<b>logged</b> ${esc(f.lv[l].n)}`);
  if (FREE.l == null || FREE.l === lvlOf(f.id)) { const lu = checkLevelUp(f.id, row); if (lu) { FREE.l = null; setTimeout(() => levelUpFx(lu), 300); } }
  openFree(); if (TAB === 'grow') render();
}

// ---------- GROW ----------
let GF = 'all', GOPEN = null;
function flameSVG(s) {
  return `<svg class="flame" width="${s}" height="${s}" viewBox="0 0 24 24"><path d="M12 2c1 4-3 5.5-3 9.5 0 1.8 1.2 3 2.5 3-1-2 1-3.5 1.5-6 2.2 2 4 4.4 4 7.5A6.9 6.9 0 0 1 12 23a7 7 0 0 1-7-7c0-5 4-7.5 4-11 1 .8 1.8 2 2 3 .8-2 1-4 1-6z" fill="url(#fg)"/><defs><linearGradient id="fg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff3d2e"/><stop offset=".6" stop-color="#ff7a2f"/><stop offset="1" stop-color="#ffd23d"/></linearGradient></defs></svg>`;
}
// ---- charts (hand-rolled svg) ----
function lineChart(pts, o = {}) {
  if (!pts.length) return '<div class="empty small">no data yet</div>';
  const W = o.w || 320, H = o.h || 120, pad = {l: 28, r: 8, t: 10, b: 18};
  const ys = pts.map(p => p.y), ymin = o.zero ? 0 : Math.min(...ys), ymax = Math.max(...ys, ymin + 1);
  const xs = pts.map((_, i) => i), xmax = Math.max(1, pts.length - 1);
  const X = i => pad.l + (W - pad.l - pad.r) * (i / xmax), Y = v => H - pad.b - (H - pad.t - pad.b) * ((v - ymin) / (ymax - ymin || 1));
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(p.y).toFixed(1)}`).join(' ');
  const area = d + ` L${X(xmax)} ${H - pad.b} L${X(0)} ${H - pad.b} Z`;
  const c = o.color || 'var(--acc)', gid = 'g' + uid();
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".35"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>
    <line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(ymax)}" y2="${Y(ymax)}" class="grid"/><line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(ymin)}" y2="${Y(ymin)}" class="grid"/>
    <text x="${pad.l - 4}" y="${Y(ymax) + 3}" class="ax" text-anchor="end">${r1(ymax)}</text><text x="${pad.l - 4}" y="${Y(ymin) + 3}" class="ax" text-anchor="end">${r1(ymin)}</text>
    <path d="${area}" fill="url(#${gid})"/><path d="${d}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" class="draw"/>
    ${pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.y)}" r="${p.mark ? 4 : 2.4}" fill="${p.mark ? 'var(--fire)' : c}"><title>${esc(p.label || '')} ${r1(p.y)}${o.unit || ''}</title></circle>`).join('')}
    <text x="${pad.l}" y="${H - 4}" class="ax">${esc(pts[0].label || '')}</text><text x="${W - pad.r}" y="${H - 4}" class="ax" text-anchor="end">${esc(pts[pts.length - 1].label || '')}</text>
  </svg>`;
}
function barChart(bars, o = {}) {
  if (!bars.length) return '<div class="empty small">no data yet</div>';
  const W = o.w || 320, H = o.h || 120, pad = {l: 28, r: 4, t: 10, b: 18};
  const max = Math.max(...bars.map(b => b.y), 1), bw = (W - pad.l - pad.r) / bars.length;
  const Y = v => (H - pad.t - pad.b) * (v / max);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
    <line x1="${pad.l}" x2="${W - pad.r}" y1="${pad.t}" y2="${pad.t}" class="grid"/><text x="${pad.l - 4}" y="${pad.t + 3}" class="ax" text-anchor="end">${o.fmt ? o.fmt(max) : r1(max)}</text>
    ${bars.map((b, i) => `<rect class="bar" style="animation-delay:${i * 25}ms" x="${(pad.l + i * bw + bw * .15).toFixed(1)}" y="${(H - pad.b - Y(b.y)).toFixed(1)}" width="${(bw * .7).toFixed(1)}" height="${Y(b.y).toFixed(1)}" rx="2" fill="${b.c || o.color || 'var(--acc)'}"><title>${esc(b.label || '')}: ${o.fmt ? o.fmt(b.y) : r1(b.y)}</title></rect>`).join('')}
    <text x="${pad.l}" y="${H - 4}" class="ax">${esc(bars[0].label || '')}</text><text x="${W - pad.r}" y="${H - 4}" class="ax" text-anchor="end">${esc(bars[bars.length - 1].label || '')}</text>
  </svg>`;
}
const shortD = s => { const d = pdate(s); return `${d.getMonth() + 1}/${d.getDate()}`; };

function famSeries(fid) {
  // per date: best set value (reps/secs/mi) normalized vs goal of that level → "% of goal", and raw
  const by = {};
  for (const x of U.logs) if (x.fam === fid) (by[x.date] ||= []).push(x);
  const lvChanges = new Set(U.state.lvh.filter(h => h.f === fid).map(h => h.date));
  return Object.keys(by).sort().map(d => {
    const rows = by[d], l = Math.max(...rows.map(r => r.lvl)), t = tgt(FAM[fid].lv[l]);
    const top = rows.filter(r => r.lvl === l);
    let y;
    if (t.kind === 'run') y = Math.max(...top.map(r => r.mi || 0));
    else if (t.kind === 'sprint') y = Math.max(...top.map(r => r.cnt || 0));
    else y = Math.max(...top.map(r => r[t.kind === 'hold' ? 'secs' : 'reps'] || 0));
    const vol = sum(rows.map(r => r.reps || r.secs || r.mi || 0));
    return {d, label: shortD(d), y, l, vol, mark: lvChanges.has(d)};
  });
}

// ---- stats helpers ----
const workouts = () => U.sessions.filter(s => s.kind === 'w');
function sessStats(s) {
  const L = U.logs.filter(l => l.sid === s.id);
  return {s, date: s.date, day: s.day, time: s.work || 0, sets: L.length, reps: sum(L.map(l => l.reps || 0)),
    hold: sum(L.filter(l => l.reps == null && !l.mi).map(l => l.secs || 0)), mi: sum(L.map(l => l.mi || 0))};
}
const avg = a => a.length ? sum(a) / a.length : 0;
// recent half vs earlier half (max 5 each) → % change chip
function trendChip(vals) {
  if (vals.length < 4) return '';
  const h = Math.min(5, Math.floor(vals.length / 2)), now = avg(vals.slice(-h)), was = avg(vals.slice(-2 * h, -h));
  if (!was) return '';
  const p = Math.round((now - was) / was * 100);
  return `<i class="tr ${p > 0 ? 'up' : p < 0 ? 'dn' : ''}">${p > 0 ? '▲' : p < 0 ? '▼' : '•'} ${Math.abs(p)}%</i>`;
}
const legendFrac = fid => { const f = FAM[fid], l = lvlOf(fid), n = f.lv.length - 1, pr = levelProgress(fid, l); return pr.max || !n ? 1 : Math.min(1, (l + (pr.best || 0)) / n); };
const dayLabel = k => k === 'SUMA' ? 'SUMMIT A' : k === 'SUMB' ? 'SUMMIT B' : DAYS[k].n;
const METRICS = {time: {n: 'time', u: 'min', f: x => x.time / 60, fmt: v => Math.round(v) + 'm'}, sets: {n: 'sets', f: x => x.sets}, reps: {n: 'reps', f: x => x.reps}, hold: {n: 'hold', u: 's', f: x => x.hold, fmt: v => fmtDur(v)}};
// weighted sets per muscle (primary 1, secondary .5) for logs passing a filter
function muscleLoad(filter = () => true) {
  const h = {};
  for (const l of U.logs) { if (!filter(l)) continue; const f = FAM[l.fam]; if (!f) continue; const m = famMus(f, f.lv[l.lvl]);
    m.p.forEach(x => h[x] = (h[x] || 0) + 1); m.s.forEach(x => h[x] = (h[x] || 0) + .5); }
  return h;
}
const bar = (frac, c) => `<div class="mbar" style="--c:${c}"><i style="width:${Math.round(frac * 100)}%"></i></div>`;

// ---------- GROW ----------
let GLENS = 'days', GMET = 'time', GLEG = false, GSORT = 'progress', GM = null;
function renderGrow() {
  const st = streakInfo(), W = workouts(), S = W.map(sessStats);
  const nxm = MILESTONES.find(x => x > st.cur) || st.cur + 100, pm = [...MILESTONES].reverse().find(x => x <= st.cur) || 0;
  const t = today();
  const tot = {time: sum(S.map(x => x.time)), sets: sum(S.map(x => x.sets)), reps: sum(U.logs.map(l => l.reps || 0)),
    hold: sum(U.logs.filter(l => l.reps == null && !l.mi).map(l => l.secs || 0)), mi: sum(U.logs.map(l => l.mi || 0))};
  const lvUps = U.state.lvh.length, legendAll = avg(FAMILIES.map(f => legendFrac(f.id)));
  // calendar 18 weeks
  const weeks = 18, start = addDays(t, -(weeks * 7 - 1) - pdate(t).getDay());
  let cal = '';
  for (let w = 0; w < weeks + 1; w++) { cal += '<div>'; for (let k = 0; k < 7; k++) { const d = addDays(start, w * 7 + k); if (d > t) { cal += '<i class="fut"></i>'; continue; }
    const s = U.sessions.find(x => x.date === d), fr = U.logs.some(l => l.date === d && l.mode === 'f');
    cal += `<i class="${s ? s.kind === 'w' ? 'w' : 'r' : fr ? 'f' : ''}" style="${s?.kind === 'w' ? `--dc:${DAYS[s.day].c}` : ''}" title="${d}${s ? ' · ' + DAYS[s.day].n : ''}"></i>`; } cal += '</div>'; }
  // per-workout trend chart (switchable metric)
  const M = METRICS[GMET], last = S.slice(-30);
  const mbars = last.map(x => ({y: M.f(x), label: shortD(x.date), c: DAYS[x.day].c}));
  const per = k => avg(S.map(METRICS[k].f)), perTr = k => trendChip(S.map(METRICS[k].f));
  // road to legend: closest first
  const legs = FAMILIES.map(f => ({f, frac: legendFrac(f.id)})).sort((a, b) => b.frac - a.frac);
  const legRows = (GLEG ? legs : legs.slice(0, 5)).map(x => `<div class="lg-r" style="--c:${CATS[x.f.cat].c}" data-act="gstat" data-f="${x.f.id}"><span>${esc(x.f.lv[x.f.lv.length - 1].n)}</span><div class="lg-b"><i style="width:${x.frac * 100}%"></i></div><b>${x.frac >= 1 ? '★' : Math.round(x.frac * 100) + '%'}</b></div>`).join('');
  const hasRuns = U.logs.some(l => FAM[l.fam]?.run && l.mi);
  const lenses = ['days', 'muscles', 'moves', ...(hasRuns ? ['runs'] : [])];
  return `<section class="grow">
    <div class="hero ${st.cur ? 'lit' : ''}">
      <div class="hero-row"><div class="hero-flame">${flameSVG(54)}</div><div><div class="hero-num countup" data-to="${st.cur}">${st.cur}</div><div class="hero-lab">day streak</div></div></div>
      <div class="hero-sub">${st.cur ? (st.todayDone ? 'today locked in ✓' : 'train today to keep it alive') : 'start your routine to light the fire'} · best ${st.best}</div>
      <div class="ms"><div class="ms-bar"><i style="width:${(st.cur - pm) / (nxm - pm) * 100}%"></i></div><div class="ms-t"><span>${pm || 0}</span><span>next: ${nxm} days</span></div></div>
    </div>
    <div class="kpis">
      <div><b class="countup" data-to="${W.length}">${W.length}</b><span>workouts</span></div>
      <div><b>${fmtDur(tot.time)}</b><span>trained</span></div>
      <div><b class="countup" data-to="${tot.sets}">${tot.sets}</b><span>sets</span></div>
      <div><b class="countup" data-to="${tot.reps}">${tot.reps}</b><span>reps</span></div>
      <div><b>${fmtDur(tot.hold)}</b><span>held</span></div>
      <div><b class="countup" data-to="${lvUps}">${lvUps}</b><span>level ups</span></div>
    </div>
    <div class="panel">
      <div class="ph"><span>per workout</span><span class="mut">avg · trend vs earlier</span></div>
      <div class="avgs">${Object.keys(METRICS).map(k => `<button class="avg ${GMET === k ? 'on' : ''}" data-act="gmet" data-m="${k}"><b>${k === 'time' ? fmtDur(per(k) * 60) : k === 'hold' ? fmtDur(per(k)) : Math.round(per(k))}</b><span>${METRICS[k].n}</span>${perTr(k)}</button>`).join('')}</div>
      ${barChart(mbars, {fmt: M.fmt, h: 130})}
      <div class="mut tiny center">last ${last.length} workouts · tap a stat to switch · colored by day</div>
    </div>
    <div class="panel">
      <div class="ph"><span>road to legend</span><span class="mut">${Math.round(legendAll * 100)}% overall · ${legs.filter(x => x.frac >= 1).length}/${legs.length} mastered</span></div>
      <div class="lg-all">${bar(legendAll, 'var(--acc)')}</div>
      <div class="legends">${legRows}</div>
      <button class="link more" data-act="gleg">${GLEG ? 'show less' : `show all ${legs.length}`}</button>
    </div>
    <div class="panel"><div class="ph"><span>consistency</span><span class="mut">18 weeks</span></div><div class="cal">${cal}</div><div class="legend"><i class="w"></i>workout <i class="r"></i>rest <i class="f"></i>extra</div></div>
    <div class="h2">explore</div>
    <div class="seg">${lenses.map(k => `<button class="${GLENS === k ? 'on' : ''}" data-act="glens" data-l="${k}">${k}</button>`).join('')}</div>
    <div class="lens">${GLENS === 'days' ? lensDays(S) : GLENS === 'muscles' ? lensMuscles() : GLENS === 'runs' ? lensRuns() : lensMoves()}</div>
  </section>`;
}
function lensDays(S) {
  const keys = Object.keys(DAYS).filter(k => !DAYS[k].rest);
  return `<div class="dtiles">${keys.map(k => { const D = DAYS[k], ss = S.filter(x => x.day === k);
    return `<button class="dtile" style="--dc:${D.c}" data-act="gday" data-k="${k}"><b>${dayLabel(k)}</b><span>${ss.length}× · ${ss.length ? fmtDur(avg(ss.map(x => x.time))) + ' avg' : 'not yet'}</span>${trendChip(ss.map(x => x.reps))}</button>`; }).join('')}</div>
    <p class="mut tiny center">tap a day for its history and progress</p>`;
}
function lensMuscles() {
  const cut = addDays(today(), -29), load = muscleLoad(l => l.date >= cut), mx = Math.max(1, ...Object.values(load));
  const heat = Object.fromEntries(Object.entries(load).map(([k, v]) => [k, v / mx]));
  const ranked = Object.keys(MUSCLES).map(m => [m, load[m] || 0]).sort((a, b) => b[1] - a[1]);
  const cold = ranked.filter(x => !x[1]);
  return `<div class="mfig">${bodySVG({heat, click: true})}</div>
    <p class="mut tiny center">last 30 days · tap a muscle</p>
    <div class="mrank">${ranked.filter(x => x[1]).slice(0, 8).map(([m, v]) => `<div class="lrow" data-act="gmus" data-m="${m}"><span>${MUSCLES[m].n}</span>${bar(v / mx, 'var(--acc)')}<b>${r1(v)}</b></div>`).join('') || '<div class="empty small">no sets in the last 30 days</div>'}</div>
    ${cold.length && U.logs.length ? `<div class="mut tiny">untrained lately: ${cold.map(([m]) => `<button class="link" data-act="gmus" data-m="${m}">${MUSCLES[m].n}</button>`).join(', ')}</div>` : ''}`;
}
function lensMoves() {
  const cnt = {}; U.logs.forEach(l => cnt[l.fam] = (cnt[l.fam] || 0) + 1);
  const lastD = {}; U.logs.forEach(l => { if (!lastD[l.fam] || l.date > lastD[l.fam]) lastD[l.fam] = l.date; });
  let fs = FAMILIES.filter(f => GF === 'all' || f.cat === GF);
  const sorts = {progress: (a, b) => legendFrac(b.id) - legendFrac(a.id), trained: (a, b) => (cnt[b.id] || 0) - (cnt[a.id] || 0),
    recent: (a, b) => (lastD[b.id] || '').localeCompare(lastD[a.id] || ''), az: (a, b) => a.n.localeCompare(b.n)};
  fs = [...fs].sort(sorts[GSORT]);
  return `<div class="chips">${['all', ...Object.keys(CATS)].map(k => `<button class="chip ${GF === k ? 'on' : ''}" style="--c:${CATS[k]?.c || 'var(--acc)'}" data-act="gf" data-c="${k}">${CATS[k]?.n || 'all'}</button>`).join('')}</div>
    <div class="sortrow"><span class="mut tiny">sort</span>${Object.keys(sorts).map(k => `<button class="link ${GSORT === k ? 'on' : ''}" data-act="gsort" data-s="${k}">${k === 'az' ? 'a–z' : k}</button>`).join('')}</div>
    <div class="mrank">${fs.map(f => { const l = lvlOf(f.id);
      return `<div class="xrow" style="--c:${CATS[f.cat].c}" data-act="gstat" data-f="${f.id}"><div><b>${esc(f.lv[l].n)}</b><span>${esc(f.n)} · lvl ${l}/${f.lv.length - 1}${cnt[f.id] ? ` · ${cnt[f.id]} sets` : ''}</span></div>${bar(legendFrac(f.id), CATS[f.cat].c)}</div>`; }).join('')}</div>`;
}
function lensRuns() {
  const runs = U.logs.filter(l => FAM[l.fam]?.run && l.mi), t = today();
  const wk = {}; runs.forEach(r => { const d = pdate(r.date); d.setDate(d.getDate() - d.getDay()); const k = ymd(d); wk[k] = (wk[k] || 0) + r.mi; });
  const runBars = Array.from({length: 12}, (_, i) => { const d = pdate(t); d.setDate(d.getDate() - d.getDay() - (11 - i) * 7); const k = ymd(d); return {y: wk[k] || 0, label: shortD(k)}; });
  const paces = runs.filter(r => r.min && !FAM[r.fam].sprint).map(r => ({y: r.min / r.mi, label: shortD(r.date)}));
  return `<div class="kpis three"><div><b>${r1(sum(runs.map(r => r.mi)))}</b><span>miles</span></div><div><b>${runs.length}</b><span>runs</span></div><div><b>${paces.length ? r1(Math.min(...paces.map(p => p.y))) : '–'}</b><span>best pace</span></div></div>
    <div class="h3">miles per week</div>${barChart(runBars, {color: CATS.run.c})}
    <div class="h3">pace (min/mi) · lower = faster</div>${lineChart(paces, {color: CATS.run.c})}`;
}
// ---- drill-down sheets ----
function openDayStats(k) {
  const D = DAYS[k], S = workouts().filter(s => s.day === k).map(sessStats);
  const pts = key => S.map(x => ({y: METRICS[key].f(x), label: shortD(x.date)}));
  const fams = D.items.map(fid => { const f = FAM[fid], mine = U.logs.filter(l => l.fam === fid && S.some(x => x.s.id === l.sid));
    const from = mine.length ? Math.min(...mine.map(l => l.lvl)) : lvlOf(fid), now = lvlOf(fid);
    return `<div class="xrow" style="--c:${CATS[f.cat].c}" data-act="gstat" data-f="${fid}"><div><b>${esc(f.lv[now].n)}</b><span>${esc(f.n)} · lvl ${now}${now > from ? ` <em class="up">+${now - from}</em>` : ''}</span></div>${bar(legendFrac(fid), CATS[f.cat].c)}</div>`; }).join('');
  modal(`<div class="stat" style="--dc:${D.c}"><div class="st-k">day</div><h2 class="st-n">${dayLabel(k)}</h2><div class="mut small">${esc(D.blurb)}</div>
    <div class="kpis"><div><b>${S.length}</b><span>times</span></div><div><b>${fmtDur(avg(S.map(x => x.time)))}</b><span>avg time</span></div><div><b>${Math.round(avg(S.map(x => x.sets)))}</b><span>avg sets</span></div>
      <div><b>${Math.round(avg(S.map(x => x.reps)))}</b><span>avg reps</span>${trendChip(S.map(x => x.reps))}</div><div><b>${S.length ? shortD(S[S.length - 1].date) : '–'}</b><span>last</span></div><div><b>${fmtDur(sum(S.map(x => x.time)))}</b><span>total</span></div></div>
    ${S.length > 1 ? `<div class="h3">reps per session</div>${lineChart(pts('reps'), {color: D.c, zero: true})}<div class="h3">time per session (min)</div>${barChart(pts('time'), {color: D.c, fmt: v => Math.round(v) + 'm'})}` : `<div class="empty small">${S.length ? 'one session so far: charts appear after the next' : 'not trained yet'}</div>`}
    <div class="h3">exercises · progress to legend</div><div class="mrank">${fams}</div></div>`);
}
function openMuscleStats(m) {
  const t = today(), w = {};
  const load = muscleLoad(), mine = U.logs.filter(l => { const f = FAM[l.fam]; if (!f) return false; const mm = famMus(f, f.lv[l.lvl]); return mm.p.includes(m) || mm.s.includes(m); });
  for (const l of mine) { const f = FAM[l.fam], mm = famMus(f, f.lv[l.lvl]); const d = pdate(l.date); d.setDate(d.getDate() - d.getDay()); const k = ymd(d); w[k] = (w[k] || 0) + (mm.p.includes(m) ? 1 : .5); }
  const wb = Array.from({length: 12}, (_, i) => { const d = pdate(t); d.setDate(d.getDate() - d.getDay() - (11 - i) * 7); const k = ymd(d); return {y: w[k] || 0, label: shortD(k)}; });
  const fams = FAMILIES.filter(f => f.mus.p.includes(m) || f.mus.s.includes(m) || f.lv.some(l => l.mus?.p.includes(m)))
    .sort((a, b) => (b.mus.p.includes(m) ? 1 : 0) - (a.mus.p.includes(m) ? 1 : 0));
  modal(`<div class="stat"><div class="st-k">muscle</div><h2 class="st-n">${MUSCLES[m].n}</h2>
    <div class="mfig small">${bodySVG({p: [m]})}</div>
    <div class="kpis three"><div><b>${r1(load[m] || 0)}</b><span>sets ever</span></div><div><b>${r1(sum(wb.slice(-4).map(x => x.y)))}</b><span>last 4 wks</span></div><div><b>${fams.length}</b><span>ladders</span></div></div>
    <div class="h3">sets per week (secondary = ½)</div>${barChart(wb)}
    <div class="h3">ladders that train it</div><div class="mrank">${fams.map(f => { const l = lvlOf(f.id);
      return `<div class="xrow" style="--c:${CATS[f.cat].c}" data-act="gstat" data-f="${f.id}"><div><b>${esc(f.lv[l].n)}</b><span>${esc(f.n)} · ${f.mus.p.includes(m) ? 'primary' : 'secondary'}</span></div>${bar(legendFrac(f.id), CATS[f.cat].c)}</div>`; }).join('')}</div></div>`);
}
function openFamStats(fid) {
  const f = FAM[fid], l = lvlOf(fid), lv = f.lv[l], ser = famSeries(fid), pr = levelProgress(fid, l), c = CATS[f.cat].c;
  const rows = U.logs.filter(x => x.fam === fid), hist = U.state.lvh.filter(h => h.f === fid).slice().reverse();
  modal(`<div class="stat" style="--dc:${c}"><div class="exd-top">${catTag(f.cat)}<span class="mut">${esc(f.n)} · lvl ${l}/${f.lv.length - 1}</span></div>
    <h2 class="st-n">${esc(lv.n)}</h2>
    <div class="ladderdots" style="--c:${c}">${f.lv.map((_, i) => `<i class="${i < l ? 'on' : i === l ? 'now' : ''}"></i>`).join('')}</div>
    ${lvlRule(fid, l)}
    <div class="kpis"><div><b>${rows.length}</b><span>sets</span></div><div><b>${new Set(rows.map(r => r.date)).size}</b><span>days</span></div>
      <div><b>${Math.round(legendFrac(fid) * 100)}%</b><span>to legend</span></div><div><b>${hist.length}</b><span>level ups</span></div>
      <div><b>${sum(rows.map(r => r.reps || 0))}</b><span>reps</span></div><div><b>${fmtDur(sum(rows.filter(r => r.reps == null && !r.mi).map(r => r.secs || 0)))}</b><span>held</span></div></div>
    <div class="mut tiny">legend: <b>${esc(f.lv[f.lv.length - 1].n)}</b>${pr.sessions ? ` · best at this level: ${pr.bestVals.join(', ')}` : ''}</div>
    ${ser.length ? `<div class="h3">best set per day <span class="mut">(orange = level up)</span></div>${lineChart(ser, {unit: pr.t.kind === 'hold' ? 's' : '', color: c})}
    <div class="h3">volume per day</div>${barChart(ser.map(s => ({y: s.vol, label: s.label})), {color: c})}` : '<div class="empty small">not trained yet</div>'}
    ${hist.length ? `<div class="h3">level-up history</div><div class="hist">${hist.slice(0, 12).map(h => `<div><span>${shortD(h.date)}</span><b>${esc(lvLabel(f.lv[h.l]))}</b></div>`).join('')}</div>` : ''}
    <div class="row"><button class="btn ghost small" data-act="ex" data-f="${fid}">how to + ladder</button><button class="btn ghost small" data-act="free" data-f="${fid}">+ log extra</button></div></div>`);
}

// ---------- LIBRARY ----------
let LIB = {q: '', m: null, cat: 'all', sort: 'ladder', view: 'ladders'};
const libMatch = f => {
  if (LIB.cat !== 'all' && f.cat !== LIB.cat) return false;
  if (LIB.m && !(f.mus.p.includes(LIB.m) || f.mus.s.includes(LIB.m) || f.lv.some(l => l.mus && (l.mus.p.includes(LIB.m) || l.mus.s.includes(LIB.m))))) return false;
  return true;
};
function libList() {
  const q = LIB.q.trim().toLowerCase(), cnt = {}; U.logs.forEach(l => cnt[l.fam] = (cnt[l.fam] || 0) + 1);
  const fs = FAMILIES.filter(libMatch);
  if (LIB.view === 'days') return libDays(fs, q, cnt);
  if (LIB.view === 'ladders') {
    let list = fs.filter(f => !q || (f.n + ' ' + f.lv.map(l => l.n).join(' ')).toLowerCase().includes(q));
    const sorts = {ladder: null, az: (a, b) => a.n.localeCompare(b.n), progress: (a, b) => legendFrac(b.id) - legendFrac(a.id), trained: (a, b) => (cnt[b.id] || 0) - (cnt[a.id] || 0), longest: (a, b) => b.lv.length - a.lv.length};
    if (sorts[LIB.sort]) list = [...list].sort(sorts[LIB.sort]);
    return list.map(f => { const l = lvlOf(f.id), moves = new Set(f.lv.map(x => x.o)).size;
      return `<div class="librow" style="--c:${CATS[f.cat].c}" data-act="lib" data-f="${f.id}" data-l="${l}">
        <div class="lr-t"><b>${esc(f.n)}</b><span>${moves} moves · ${f.lv.length} levels · now: ${esc(f.lv[l].n)}</span><span class="lr-top">→ ${esc(f.lv[f.lv.length - 1].n)}</span></div>
        ${bar(legendFrac(f.id), CATS[f.cat].c)}</div>`; }).join('') || '<div class="empty">nothing matches</div>';
  }
  // every distinct move
  let mv = [];
  for (const f of fs) { const cur = lvlOf(f.id); const seen = new Map();
    f.lv.forEach((x, i) => { if (!seen.has(x.o)) seen.set(x.o, {f, i, n: x.n, last: i, steps: []}); const e = seen.get(x.o); e.last = i; e.steps.push(tgtStr(tgt(x))); });
    for (const e of seen.values()) mv.push({...e, st: e.last < cur ? 'done' : e.i <= cur ? 'cur' : 'locked', logs: U.logs.filter(l => l.fam === f.id && l.lvl >= e.i && l.lvl <= e.last).length}); }
  if (q) mv = mv.filter(e => (e.n + ' ' + e.f.n).toLowerCase().includes(q));
  const rank = {cur: 0, done: 1, locked: 2};
  const sorts = {ladder: null, az: (a, b) => a.n.localeCompare(b.n), progress: (a, b) => rank[a.st] - rank[b.st], trained: (a, b) => b.logs - a.logs, longest: (a, b) => b.steps.length - a.steps.length};
  if (sorts[LIB.sort]) mv = [...mv].sort(sorts[LIB.sort]);
  return mv.map(e => `<div class="librow mv ${e.st}" style="--c:${CATS[e.f.cat].c}" data-act="lib" data-f="${e.f.id}" data-l="${e.st === 'cur' ? lvlOf(e.f.id) : e.i}">
    <div class="lr-t"><b>${esc(e.n)}</b><span>${esc(e.f.n)} · ${e.steps.length > 1 ? `${e.steps[0]} → ${e.steps[e.steps.length - 1]}` : e.steps[0]}</span></div>
    <i class="st">${e.st === 'done' ? '✓' : e.st === 'cur' ? '●' : '🔒'}</i></div>`).join('') || '<div class="empty">nothing matches</div>';
}
// day by day, in cycle order; the next one up is marked and open
function libDays(fs, q, cnt) {
  const ok = new Set(fs.map(f => f.id)), next = U.state.active?.day || upNextWorkout();
  const sorts = {az: (a, b) => exOf(a).n.localeCompare(exOf(b).n), progress: (a, b) => legendFrac(b) - legendFrac(a), trained: (a, b) => (cnt[b] || 0) - (cnt[a] || 0), longest: (a, b) => FAM[b].lv.length - FAM[a].lv.length};
  return [...new Set(CYCLE)].filter(k => !DAYS[k].rest).map(k => {
    let ids = DAYS[k].items.filter(id => ok.has(id) && (!q || (dayLabel(k) + ' ' + FAM[id].n + ' ' + exOf(id).n).toLowerCase().includes(q)));
    if (sorts[LIB.sort]) ids = [...ids].sort(sorts[LIB.sort]);
    return ids.length ? `<div class="libday" style="--dc:${DAYS[k].c}">
      <button data-act="day" data-k="${k}" data-w="${k === next ? 'next up' : ''}"><b>${dayLabel(k)}</b><span>${k === next ? 'next up · ' : ''}full list ›</span></button>
      ${ids.map(id => { const f = FAM[id], lv = exOf(id);
        return `<div class="librow" style="--c:${CATS[f.cat].c}" data-act="lib" data-f="${id}" data-l="${lvlOf(id)}"><div class="lr-t"><b>${esc(lv.n)}</b><span>${esc(f.n)}</span></div><em>${tgtStr(tgt(lv))}</em></div>`; }).join('')}</div>` : '';
  }).join('') || '<div class="empty">nothing matches</div>';
}
// first non-rest slot from where you are in the cycle
const upNextWorkout = () => upNext(nextN(), CYCLE.length).find(k => !DAYS[k].rest);
function renderLib() {
  const total = sum(FAMILIES.map(f => new Set(f.lv.map(x => x.o)).size));
  return `<section class="lib">
    <div class="h2">library</div>
    <p class="mut small">${FAMILIES.length} ladders · ${total} moves · ${sum(FAMILIES.map(f => f.lv.length))} levels. tap the body to filter by muscle.</p>
    <input id="libq" class="libq" type="search" placeholder="search moves…" value="${esc(LIB.q)}" autocomplete="off">
    <div class="libtop"><div class="mfig">${bodySVG({p: LIB.m ? [LIB.m] : [], click: true})}</div>
      <div class="libctl">
        <div class="seg small">${['ladders', 'moves', 'days'].map(v => `<button class="${LIB.view === v ? 'on' : ''}" data-act="libview" data-v="${v}">${v}</button>`).join('')}</div>
        <label class="lsel">sort <select id="libsort">${['ladder', 'progress', 'trained', 'az', 'longest'].map(s => `<option value="${s}" ${LIB.sort === s ? 'selected' : ''}>${s === 'az' ? 'a–z' : s === 'ladder' ? 'default' : s}</option>`).join('')}</select></label>
        ${LIB.m ? `<div class="libm">${MUSCLES[LIB.m].n} <button class="link" data-act="libm">✕</button></div>` : ''}
      </div></div>
    <div class="chips">${['all', ...Object.keys(CATS)].map(k => `<button class="chip ${LIB.cat === k ? 'on' : ''}" style="--c:${CATS[k]?.c || 'var(--acc)'}" data-act="libcat" data-c="${k}">${CATS[k]?.n || 'all'}</button>`).join('')}</div>
    <div id="liblist" class="liblist">${libList()}</div>
  </section>`;
}

function countUps() {
  $$('.countup').forEach(el => {
    const to = +el.dataset.to; if (!to) return; const t0 = performance.now(), dur = Math.min(1400, 400 + to * 20);
    const f = now => { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(to * e); if (p < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
}
function growAfter() { countUps(); }

// ---------- STRETCH ----------
let SF = {m: null, area: null};
function renderStretch() {
  let list = STRETCHES;
  if (SF.m) list = list.filter(s => s.mus.includes(SF.m));
  if (SF.area) list = list.filter(s => s.area === SF.area);
  const groups = AREAS.map(a => [a, list.filter(s => s.area === a)]).filter(g => g[1].length);
  const sel = SF.m ? [SF.m] : SF.area ? [...new Set(STRETCHES.filter(s => s.area === SF.area).flatMap(s => s.mus))] : [];
  return `<section class="stretch">
    <div class="h2">stretch</div>
    <p class="mut small">tap the body or pick an area. levels: <b class="lv1">●</b> easy <b class="lv2">●</b> medium <b class="lv3">●</b> deep</p>
    <div class="sfig">${bodySVG({p: sel, click: true, color: '#a98bff'})}</div>
    ${SF.m ? `<div class="sel">${MUSCLES[SF.m].n} <button class="link" data-act="sclear">clear ✕</button></div>` : ''}
    <div class="chips">${AREAS.map(a => `<button class="chip ${SF.area === a ? 'on' : ''}" data-act="sarea" data-a="${a}">${a}</button>`).join('')}</div>
    ${groups.map(([a, ss]) => `<div class="h3">${a}</div><div class="slist">${ss.map(s => `<div class="scard" data-act="sopen" data-s="${s.id}">
      <div class="sc-fig">${bodySVG({p: s.mus, views: 'both', color: '#a98bff'})}</div>
      <div class="sc-t"><b>${esc(s.n)}</b><span><i class="lv${s.lvl}">●</i> ${['', 'easy', 'medium', 'deep'][s.lvl]} · ${s.secs}s${s.side ? ' / side' : ''}${s.dyn ? ' · dynamic' : ''}</span></div></div>`).join('')}</div>`).join('') || '<div class="empty">nothing here</div>'}
  </section>`;
}
function openStretch(id) {
  const s = STR[id];
  modal(`<div class="exd"><div class="exd-top"><span class="tag" style="--c:#a98bff">${s.area}</span><span class="mut"><i class="lv${s.lvl}">●</i> ${['', 'easy', 'medium', 'deep'][s.lvl]}${s.dyn ? ' · dynamic (warmup)' : ' · static (cooldown)'}</span></div>
    <h2>${esc(s.n)}</h2><div class="exd-tgt">hold <b>${s.secs}s${s.side ? ' each side' : ''}</b></div>
    <div class="exd-media">${media(s.n, s.img) || `<div class="noimg"><a href="${ytLink(s.n + ' stretch')}" target="_blank" rel="noopener">▶ watch a demo</a></div>`}<div class="exd-body">${bodySVG({p: s.mus, color: '#a98bff'})}</div></div>
    <p class="how">${esc(s.how)}</p>${musList({p: s.mus, s: []})}
    <a class="yt" href="${ytLink(s.n + ' stretch')}" target="_blank" rel="noopener">▶ watch demos on YouTube</a></div>`);
}

// ---------- settings ----------
function openSettings() {
  modal(`<div class="settings"><h2>settings</h2>
    <div class="srow"><span>username</span><b>${esc(U.user)}</b></div>
    <label class="srow"><span>name</span><input id="realname" class="sname" maxlength="30" value="${esc(P().name)}"></label>
    <label class="chk"><input type="checkbox" data-act="pref" data-k="stretch" ${P().stretch ? 'checked' : ''}><span></span>warmup + cooldown stretches in routine</label>
    <label class="chk"><input type="checkbox" data-act="pref" data-k="sound" ${P().sound ? 'checked' : ''}><span></span>sounds</label>
    <button class="btn ghost" data-act="logout">switch user</button>
    <div class="h3">legacy</div>
    <a class="btn ghost" href="legacy/regimen/">bodyweight regimen v1 (printable)</a>
    <a class="btn ghost" href="legacy/timer/">interval timer</a>
    <p class="mut tiny">${DB.local ? 'local mode: data lives on this device only.' : 'data is stored publicly by username: no passwords, anyone with your name can see/log.'} demo gifs: ExerciseDB (exercisedb.dev). demo images: free-exercise-db (public domain), Everkinetic + wger.de contributors (CC BY-SA), see <a href="img/CREDITS.md">credits</a>.</p>
  </div>`);
}

// ---------- onboarding ----------
function renderLogin(mode) {
  document.body.classList.add('login');
  $('#login').hidden = false;
  $('#login').innerHTML = `<div class="lg">
    <img src="favicon.svg" class="lg-icon" alt="">
    <h1>workout</h1><p class="lg-sub">grow every day.</p>
    ${!mode ? `<button class="btn big go" data-act="lmode" data-m="new">new user</button><button class="btn big ghost" data-act="lmode" data-m="load">load existing user</button>`
    : `<form id="lform"><input id="lname" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" placeholder="${mode === 'new' ? 'pick a username' : 'your username'}" autofocus>${mode === 'new' ? '<input id="lreal" class="lreal" autocomplete="given-name" maxlength="30" placeholder="your name (what should we call you?)">' : ''}
       <div id="lerr" class="err"></div>
       <button class="btn big go" type="submit">${mode === 'new' ? 'create' : 'load'} ▸</button></form>
       <button class="link" data-act="lmode" data-m="">← back</button>`}
    ${DB.local ? '<p class="mut tiny">local mode: no server set, data stays on this device.</p>' : ''}
  </div>`;
  const form = $('#lform');
  if (form) form.onsubmit = async e => {
    e.preventDefault();
    const name = $('#lname').value.trim().toLowerCase(), err = $('#lerr'), btn = form.querySelector('button');
    if (!/^[a-z0-9_.-]{3,20}$/.test(name)) return err.textContent = '3–20 chars: letters, numbers, _ . -';
    btn.disabled = true; err.textContent = '';
    try {
      const c = await DB.get({action: 'check', u: name});
      if (mode === 'new') { if (c.exists) throw new Error('taken, pick another'); const r = await DB.post({action: 'create', u: name}); if (r.error) throw new Error(r.error === 'taken' ? 'taken, pick another' : r.error); }
      else if (!c.exists) throw new Error('no user with that name');
      await loadUser(name);
      if (mode === 'new') { U.prefs.name = ($('#lreal')?.value.trim() || 'Guy').slice(0, 30); saveState(); }
      enter();
      if (mode === 'new') { FX.big(); SFX.done(); toast(`<b>welcome, ${esc(U.prefs.name)}.</b> let's grow.`); }
    } catch (x) { err.textContent = x.message || 'network error'; btn.disabled = false; }
  };
}
function enter() {
  document.body.classList.remove('login'); $('#login').hidden = true; $('#app').hidden = false;
  advanceRest();
  // app was closed/crashed mid-workout: pause at the last moment we know it was alive
  const a = U.state.active;
  trimActive(a);
  if (a && !a.pausedAt && a.phase !== 'summary') { const la = lastAlive(a), beat = Math.max(+localStorage.wk_beat || 0, la); pauseW(Math.min(Date.now(), beat - la > IDLE ? la : beat)); }
  go(TAB);
  syncDot();
}

// ---------- events ----------
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act, d = b.dataset;
  const muEl = e.target.closest('.body.clickable .mu');
  switch (act) {
    case 'close': closeModal(); break;
    case 'tab': go(d.tab); break;
    case 'settings': openSettings(); break;
    case 'logout': localStorage.removeItem(LS_USER); location.reload(); break;
    case 'lmode': renderLogin(d.m); break;
    case 'ex': openEx(d.f, d.l != null ? +d.l : undefined); break;
    case 'rung': openEx(d.f, +d.l); break;
    case 'setlvl': U.state.levels[d.f] = +d.l; saveState(); toast('level set'); openEx(d.f, +d.l); render(); break;
    case 'pref': break; // handled on change
    case 'start': closeModal(); startWorkout(); break;
    case 'resume': openFlow(); break;
    case 'minimize': closeFlow(); break;
    case 'fmenu': modal(`<div class="settings"><h2>workout</h2>
        <button class="btn ghost" data-act="endearly">end workout now (counts)</button>
        ${A().phase === 'work' ? `<button class="btn ghost" data-act="skipex2">skip current exercise</button>` : ''}
        <button class="btn ghost danger" data-act="cancelw">cancel workout</button></div>`); break;
    case 'endearly': closeModal(); endEarly(); break;
    case 'skipex2': closeModal(); skipEx(); break;
    case 'cancelw': closeModal(); cancelWorkout(); break;
    case 'how': { const hb = $('.howbox'); if (hb) { hb.hidden = !hb.hidden; $('.howbtn').textContent = hb.hidden ? 'how? ▾' : 'hide ▴'; } break; }
    case 'inc': case 'dec': { const i = $('#val'); i.value = Math.max(0, (+i.value || 0) + (act === 'inc' ? 1 : -1)); buzz(8); break; }
    case 'finc': case 'fdec': { const i = $('#fval'); i.value = Math.max(0, (+i.value || 0) + (act === 'finc' ? 1 : -1)); break; }
    case 'stimer': if (ST?.run) { ST.run = false; } else { ST = {t0: Date.now(), el: 0, run: true}; SFX.go(); } b.classList.toggle('run', !!ST.run); b.firstChild.textContent = (ST.run ? '■' : '▶') + ' set timer '; saveState(); break;
    case 'logset': doLogSet(b); break;
    case 'holdgo': { const it = curItem(), t = tgt(FAM[it.f].lv[it.l]); ST = {t0: Date.now(), el: 0, run: true, cd: t.val * (t.side ? 2 : 1), side: t.side, done: 'hold', val: t.val}; SFX.go(); buzz(40); saveState(); renderFlow(); break; }
    case 'holdstop': { const s = ST.el / (ST.side ? 2 : 1); ST.run = false; doLogHold(s, b); break; }
    case 'manual': ST = {manual: true}; saveState(); renderFlow(); break;
    case 'rungo': ST = {t0: Date.now(), el: 0, run: true, long: 1}; SFX.go(); buzz(40); saveState(); renderFlow(); break;
    case 'pause': pauseW(); renderFlow(); break;
    case 'unpause': resumeW(); renderFlow(); break;
    case 'runstop': ST.run = false; ST.stopped = true; SFX.beep(); saveState(); renderFlow(); break;
    case 'logrun': doLogRun(b); break;
    case 'restskip': REST = null; autoSetTimer(); saveState(); renderFlow(); break;
    case 'rest+': REST.until += 15000; REST.total += 15; saveState(); break;
    case 'skipex': skipEx(); break;
    case 'endwork': endWork(); break;
    case 'sumdone': U.state.active = null; saveState(); closeFlow(); break;
    case 'sgo': { const a = A(), s = STR[(a.phase === 'warm' ? a.warm : a.cool)[a.si]]; ST = {t0: Date.now(), el: 0, run: true, cd: s.secs * (s.side ? 2 : 1), side: !!s.side, done: 'stretch'}; SFX.go(); saveState(); renderFlow(); break; }
    case 'snext': stretchNext(); break;
    case 'sskip': stretchNext(true); break;
    case 'free': closeModal(); FREE.l = null; openFree(d.f); break;
    case 'fcat': FREE.cat = d.c; FREE.f = null; FREE.l = null; openFree(); break;
    case 'flvl': { const f = FAM[FREE.f]; FREE.l = Math.max(0, Math.min(f.lv.length - 1, (FREE.l ?? lvlOf(f.id)) + +d.d)); openFree(); break; }
    case 'flog': freeLog(b); break;
    case 'gf': GF = d.c; GOPEN = null; render(); break;
    case 'gopen': openFamStats(d.f); break;
    case 'gstat': openFamStats(d.f); break;
    case 'gday': openDayStats(d.k); break;
    case 'gmus': openMuscleStats(d.m); break;
    case 'gmet': GMET = d.m; render(); break;
    case 'gleg': GLEG = !GLEG; render(); break;
    case 'glens': GLENS = d.l; render(); break;
    case 'gsort': GSORT = d.s; render(); break;
    case 'lib': openEx(d.f, +d.l); break;
    case 'day': openDay(d.k, d.w, !!d.s); break;
    case 'libview': LIB.view = d.v; render(); break;
    case 'libcat': LIB.cat = d.c; render(); break;
    case 'libm': LIB.m = null; render(); break;
    case 'sarea': SF.area = SF.area === d.a ? null : d.a; SF.m = null; render(); break;
    case 'sclear': SF = {m: null, area: null}; render(); break;
    case 'sopen': openStretch(d.s); break;
  }
});
document.addEventListener('click', e => {
  const mu = e.target.closest('.body.clickable .mu'); if (!mu) return;
  const m = mu.dataset.m;
  if (TAB === 'lib') { LIB.m = LIB.m === m ? null : m; return render(); }
  if (TAB === 'grow') return openMuscleStats(m);
  SF = {m: SF.m === m ? null : m, area: null}; render();
});
document.addEventListener('input', e => { if (e.target.id === 'libq') { LIB.q = e.target.value; $('#liblist').innerHTML = libList(); } });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'libsort') { LIB.sort = t.value; $('#liblist').innerHTML = libList(); }
  if (t.dataset.act === 'pref') { U.prefs[t.dataset.k] = t.checked; saveState(); if (TAB === 'today' && !$('#modal')) render(); }
  if (t.id === 'realname') { U.prefs.name = t.value.trim().slice(0, 30) || 'Guy'; t.value = U.prefs.name; saveState(); toast('name saved'); render(); }
  if (t.id === 'ffam') { FREE.f = t.value; FREE.l = null; openFree(); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && U && $('#flow').hidden && advanceRest()) render(); });
// a tab/device left in the background may hold old data: re-load from the server before it can overwrite newer saves
let awayAt = 0, refreshing = false;
async function refreshIfStale() {
  if (!U || DB.local || refreshing || !awayAt || Date.now() - awayAt < 5 * 60e3) { awayAt = 0; return; }
  awayAt = 0; refreshing = true;
  const flowOpen = !$('#flow').hidden;
  try { await DB.flush(); await loadUser(U.user); if (U.state.active && flowOpen) openFlow(); else { if (flowOpen) closeFlow(); render(); } } catch {}
  refreshing = false;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) awayAt = Date.now(); else refreshIfStale(); });
addEventListener('blur', () => { awayAt ||= Date.now(); });
addEventListener('focus', refreshIfStale);
// closing the tab/browser pauses the workout; beacon makes sure the server hears it
addEventListener('pagehide', () => {
  const a = U?.state.active; if (!a || a.pausedAt || a.phase === 'summary') return;
  pauseW();
  if (!DB.local && navigator.sendBeacon) try { navigator.sendBeacon(API_URL, new Blob([JSON.stringify({action: 'state', u: U.user, state: dumpState(U.state), prefs: U.prefs})], {type: 'text/plain'})); } catch {}
});
// midnight rollover
let lastDay = today();
setInterval(() => { if (U && today() !== lastDay) { lastDay = today(); if (advanceRest() || TAB === 'today') render(); } }, 30000);

// ---------- boot ----------
(async function boot() {
  const name = localStorage[LS_USER];
  if (!name) return renderLogin();
  $('#app').hidden = false; $('#view').innerHTML = '<div class="loading">loading…</div>';
  try { await loadUser(name); enter(); }
  catch (e) { $('#app').hidden = true; renderLogin(); const er = document.createElement('p'); er.className = 'err center'; er.textContent = 'couldn\'t load "' + name + '": ' + e.message; $('#login .lg').appendChild(er); }
})();
