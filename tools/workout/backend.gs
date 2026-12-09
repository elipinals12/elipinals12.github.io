// ===== workout backend: Google Apps Script bound to a Google Sheet =====
// Setup:
//  1. New Google Sheet → Extensions → Apps Script → paste this file → save.
//  2. Deploy → New deployment → type: Web app · execute as: Me · who has access: Anyone → Deploy.
//  3. Copy the /exec URL into API_URL at the top of app.js.
// Tabs (users, logs, sessions) are created automatically on first use.

const COLS = {
  users:    ['user', 'created', 'prefs', 'state'],
  logs:     ['user', 'id', 'ts', 'date', 'sid', 'mode', 'day', 'fam', 'lvl', 'set', 'reps', 'secs', 'mi', 'min', 'cnt'],
  sessions: ['user', 'id', 'date', 'n', 'day', 'kind', 'start', 'end', 'work', 'str'],
};

function sh(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(name);
  if (!s) {
    s = ss.insertSheet(name);
    s.getRange(1, 1, 1, COLS[name].length).setValues([COLS[name]]).setFontWeight('bold');
    s.getRange('A:Z').setNumberFormat('@'); // store everything as text: no date/number mangling
    s.setFrozenRows(1);
  }
  return s;
}
const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const norm = u => String(u || '').trim().toLowerCase();
const valid = u => /^[a-z0-9_.-]{3,20}$/.test(u);

function rowsFor(name, u) {
  const s = sh(name), v = s.getDataRange().getValues(), h = v[0], res = [];
  for (let i = 1; i < v.length; i++) if (String(v[i][0]) === u) {
    const o = {}; h.forEach((k, j) => { const x = v[i][j]; if (j && x !== '') o[k] = x instanceof Date ? Utilities.formatDate(x, Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(x); }); res.push(o);
  }
  return res;
}
// one-time cleanup (Run ▸ fixDates in the editor): date = plain yyyy-MM-dd text derived from the timestamps
// sets: when done · workouts: when finished · day ends at 4am · rest days keep their date
function fixDates() {
  const tz = Session.getScriptTimeZone(), CUT = 4 * 36e5;
  const day = ms => Utilities.formatDate(new Date(ms - CUT), tz, 'yyyy-MM-dd');
  const txt = x => x instanceof Date ? Utilities.formatDate(x, tz, 'yyyy-MM-dd') : String(x);
  const fix = (name, f) => {
    const s = sh(name), v = s.getDataRange().getValues(), h = v[0], c = k => h.indexOf(k), di = c('date');
    if (v.length < 2) return;
    const col = v.slice(1).map(r => [f(r, c) || txt(r[di])]);
    s.getRange(2, di + 1, col.length, 1).setNumberFormat('@').setValues(col);
  };
  fix('sessions', (r, c) => String(r[c('kind')]) === 'w' && +r[c('end')] ? day(+r[c('end')]) : '');
  fix('logs', (r, c) => +r[c('ts')] ? day(+r[c('ts')]) : '');
}
function userRow(u) {
  const v = sh('users').getRange('A:A').getValues();
  for (let i = 1; i < v.length; i++) if (String(v[i][0]) === u) return i + 1;
  return 0;
}

function doGet(e) {
  try {
    const p = e.parameter, u = norm(p.u);
    if (p.action === 'check') return out({exists: !!userRow(u)});
    if (p.action === 'load') {
      const r = userRow(u); if (!r) return out({error: 'no user'});
      const row = sh('users').getRange(r, 1, 1, 4).getValues()[0];
      const parse = x => { try { return JSON.parse(x || '{}'); } catch (_) { return {}; } };
      return out({ok: 1, prefs: parse(row[2]), state: parse(row[3]), logs: rowsFor('logs', u), sessions: rowsFor('sessions', u)});
    }
    return out({error: 'bad action'});
  } catch (err) { return out({error: String(err)}); }
}

function doPost(e) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const b = JSON.parse(e.postData.contents), u = norm(b.u);
    if (!valid(u)) return out({error: 'bad username'});
    if (b.action === 'create') {
      if (userRow(u)) return out({error: 'taken'});
      sh('users').appendRow([u, String(Date.now()), '{}', '{}']);
      return out({ok: 1});
    }
    const r = userRow(u); if (!r) return out({error: 'no user'});
    if (b.action === 'logs') {
      const rows = (b.rows || []).slice(0, 200).map(o => COLS.logs.map(k => k === 'user' ? u : (o[k] ?? '') + ''));
      if (rows.length) { const s = sh('logs'); s.getRange(s.getLastRow() + 1, 1, rows.length, COLS.logs.length).setNumberFormat('@').setValues(rows); }
      return out({ok: 1});
    }
    if (b.action === 'session') {
      const o = b.row || {};
      const s = sh('sessions'); s.getRange(s.getLastRow() + 1, 1, 1, COLS.sessions.length).setNumberFormat('@').setValues([COLS.sessions.map(k => k === 'user' ? u : (o[k] ?? '') + '')]); // text: no date mangling
      return out({ok: 1});
    }
    if (b.action === 'state') {
      sh('users').getRange(r, 3, 1, 2).setValues([[JSON.stringify(b.prefs || {}), JSON.stringify(b.state || {})]]);
      return out({ok: 1});
    }
    return out({error: 'bad action'});
  } catch (err) { return out({error: String(err)}); }
  finally { lock.releaseLock(); }
}
