// chess rules engine: full legal move gen, castling, en passant, promotion,
// check/mate/stalemate, threefold, 50-move, insufficient material, SAN + PGN.
(function (root) {
  'use strict';
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const FILES = 'abcdefgh';
  const sqName = i => FILES[i & 7] + ((i >> 3) + 1);
  const sqIdx = s => FILES.indexOf(s[0]) + (parseInt(s[1], 10) - 1) * 8;
  const colorOf = p => (p === p.toUpperCase() ? 'w' : 'b');
  const KN = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const KG = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const on = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;

  class Chess {
    constructor(fen) { this.load(fen || START); }

    load(fen) {
      const [pl, turn, cas, ep, hm, fm] = fen.trim().split(/\s+/);
      this.board = new Array(64).fill(null);
      let r = 7, f = 0;
      for (const ch of pl) {
        if (ch === '/') { r--; f = 0; }
        else if (/\d/.test(ch)) f += +ch;
        else { this.board[r * 8 + f] = ch; f++; }
      }
      this.turn = turn || 'w';
      this.castling = { K: false, Q: false, k: false, q: false };
      for (const c of (cas || '-')) if (c in this.castling) this.castling[c] = true;
      this.ep = ep && ep !== '-' ? sqIdx(ep) : -1;
      this.half = +(hm || 0);
      this.full = +(fm || 1);
      this.startFen = fen;
      this.history = []; // {move, san, snap}
      this.reps = {};
      this._bump(1);
    }

    fen() {
      let s = '';
      for (let r = 7; r >= 0; r--) {
        let e = 0;
        for (let f = 0; f < 8; f++) {
          const p = this.board[r * 8 + f];
          if (!p) e++; else { if (e) { s += e; e = 0; } s += p; }
        }
        if (e) s += e;
        if (r) s += '/';
      }
      const c = ['K', 'Q', 'k', 'q'].filter(k => this.castling[k]).join('') || '-';
      return `${s} ${this.turn} ${c} ${this.ep >= 0 ? sqName(this.ep) : '-'} ${this.half} ${this.full}`;
    }

    // repetition key: ep only counts if an en passant capture is actually legal
    posKey() {
      const parts = this.fen().split(' ');
      const epLegal = this.ep >= 0 && this.moves().some(m => m.flag === 'ep');
      return parts[0] + ' ' + parts[1] + ' ' + parts[2] + ' ' + (epLegal ? parts[3] : '-');
    }
    _bump(d) { const k = this.posKey(); this.reps[k] = (this.reps[k] || 0) + d; if (this.reps[k] <= 0) delete this.reps[k]; }

    kingSq(c) { const k = c === 'w' ? 'K' : 'k'; return this.board.indexOf(k); }

    attacked(sq, by) {
      const b = this.board, f0 = sq & 7, r0 = sq >> 3;
      const up = s => (by === 'w' ? s.toUpperCase() : s.toLowerCase());
      // pawns
      const pr = by === 'w' ? r0 - 1 : r0 + 1;
      for (const df of [-1, 1]) if (on(f0 + df, pr) && b[pr * 8 + f0 + df] === up('p')) return true;
      for (const [df, dr] of KN) if (on(f0 + df, r0 + dr) && b[(r0 + dr) * 8 + f0 + df] === up('n')) return true;
      for (const [df, dr] of KG) if (on(f0 + df, r0 + dr) && b[(r0 + dr) * 8 + f0 + df] === up('k')) return true;
      const ray = (dirs, a, c) => {
        for (const [df, dr] of dirs) {
          let f = f0 + df, r = r0 + dr;
          while (on(f, r)) {
            const p = b[r * 8 + f];
            if (p) { if (p === a || p === c) return true; break; }
            f += df; r += dr;
          }
        }
        return false;
      };
      return ray(DIAG, up('b'), up('q')) || ray(ORTH, up('r'), up('q'));
    }

    inCheck(c) { c = c || this.turn; return this.attacked(this.kingSq(c), c === 'w' ? 'b' : 'w'); }

    _pseudo() {
      const b = this.board, me = this.turn, opp = me === 'w' ? 'b' : 'w', out = [];
      const add = (from, to, flag, promo) => out.push({ from, to, piece: b[from], captured: flag === 'ep' ? (me === 'w' ? 'p' : 'P') : b[to], flag: flag || '', promo: promo || '' });
      for (let i = 0; i < 64; i++) {
        const p = b[i];
        if (!p || colorOf(p) !== me) continue;
        const t = p.toLowerCase(), f0 = i & 7, r0 = i >> 3;
        if (t === 'p') {
          const dir = me === 'w' ? 1 : -1, last = me === 'w' ? 7 : 0, home = me === 'w' ? 1 : 6;
          const pushTo = (from, to, cap) => {
            if ((to >> 3) === last) for (const pr of 'qrbn') add(from, to, cap ? 'c' : '', pr);
            else add(from, to, cap ? 'c' : '');
          };
          const one = i + dir * 8;
          if (on(f0, r0 + dir) && !b[one]) {
            pushTo(i, one, false);
            const two = i + dir * 16;
            if (r0 === home && !b[two]) add(i, two, 'double');
          }
          for (const df of [-1, 1]) {
            if (!on(f0 + df, r0 + dir)) continue;
            const to = (r0 + dir) * 8 + f0 + df;
            if (b[to] && colorOf(b[to]) === opp) pushTo(i, to, true);
            else if (to === this.ep) add(i, to, 'ep');
          }
        } else if (t === 'n' || t === 'k') {
          for (const [df, dr] of (t === 'n' ? KN : KG)) {
            if (!on(f0 + df, r0 + dr)) continue;
            const to = (r0 + dr) * 8 + f0 + df;
            if (!b[to]) add(i, to); else if (colorOf(b[to]) === opp) add(i, to, 'c');
          }
          if (t === 'k') {
            const rank = me === 'w' ? 0 : 56, K = me === 'w' ? 'K' : 'k', Q = me === 'w' ? 'Q' : 'q';
            const R = me === 'w' ? 'R' : 'r';
            if (i === rank + 4 && !this.attacked(i, opp)) {
              if (this.castling[K] && b[rank + 7] === R && !b[rank + 5] && !b[rank + 6] &&
                !this.attacked(rank + 5, opp) && !this.attacked(rank + 6, opp)) add(i, rank + 6, 'castleK');
              if (this.castling[Q] && b[rank] === R && !b[rank + 1] && !b[rank + 2] && !b[rank + 3] &&
                !this.attacked(rank + 3, opp) && !this.attacked(rank + 2, opp)) add(i, rank + 2, 'castleQ');
            }
          }
        } else {
          const dirs = t === 'b' ? DIAG : t === 'r' ? ORTH : DIAG.concat(ORTH);
          for (const [df, dr] of dirs) {
            let f = f0 + df, r = r0 + dr;
            while (on(f, r)) {
              const to = r * 8 + f;
              if (!b[to]) add(i, to);
              else { if (colorOf(b[to]) === opp) add(i, to, 'c'); break; }
              f += df; r += dr;
            }
          }
        }
      }
      return out;
    }

    _snap() { return { board: this.board.slice(), turn: this.turn, castling: { ...this.castling }, ep: this.ep, half: this.half, full: this.full }; }
    _restore(s) { this.board = s.board.slice(); this.turn = s.turn; this.castling = { ...s.castling }; this.ep = s.ep; this.half = s.half; this.full = s.full; }

    _apply(m) {
      const b = this.board, me = this.turn;
      b[m.to] = m.promo ? (me === 'w' ? m.promo.toUpperCase() : m.promo) : b[m.from];
      b[m.from] = null;
      if (m.flag === 'ep') b[m.to + (me === 'w' ? -8 : 8)] = null;
      if (m.flag === 'castleK') { b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = null; }
      if (m.flag === 'castleQ') { b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = null; }
      // castling rights
      const kill = sq => {
        if (sq === 0) this.castling.Q = false; if (sq === 7) this.castling.K = false;
        if (sq === 56) this.castling.q = false; if (sq === 63) this.castling.k = false;
        if (sq === 4) this.castling.K = this.castling.Q = false;
        if (sq === 60) this.castling.k = this.castling.q = false;
      };
      kill(m.from); kill(m.to);
      this.ep = m.flag === 'double' ? (m.from + m.to) / 2 : -1;
      this.half = (m.piece.toLowerCase() === 'p' || m.captured) ? 0 : this.half + 1;
      if (me === 'b') this.full++;
      this.turn = me === 'w' ? 'b' : 'w';
    }

    // legal moves (optionally from one square)
    moves(from) {
      const out = [];
      const s = this._snap(), me = this.turn;
      for (const m of this._pseudo()) {
        if (from !== undefined && m.from !== from) continue;
        this._apply(m);
        if (!this.attacked(this.kingSq(me), me === 'w' ? 'b' : 'w')) out.push(m);
        this._restore(s);
      }
      return out;
    }

    san(m) {
      let s;
      const t = m.piece.toLowerCase();
      if (m.flag === 'castleK') s = 'O-O';
      else if (m.flag === 'castleQ') s = 'O-O-O';
      else {
        const cap = !!m.captured;
        if (t === 'p') s = (cap ? FILES[m.from & 7] + 'x' : '') + sqName(m.to) + (m.promo ? '=' + m.promo.toUpperCase() : '');
        else {
          const others = this.moves().filter(o => o.to === m.to && o.from !== m.from && o.piece === m.piece);
          let dis = '';
          if (others.length) {
            const sameF = others.some(o => (o.from & 7) === (m.from & 7));
            const sameR = others.some(o => (o.from >> 3) === (m.from >> 3));
            if (!sameF) dis = FILES[m.from & 7];
            else if (!sameR) dis = String((m.from >> 3) + 1);
            else dis = sqName(m.from);
          }
          s = t.toUpperCase() + dis + (cap ? 'x' : '') + sqName(m.to);
        }
      }
      const snap = this._snap();
      this._apply(m);
      if (this.inCheck()) s += this.moves().length ? '+' : '#';
      this._restore(snap);
      return s;
    }

    // play a legal move: m = {from,to,promo?} (indices). returns record or null
    move(m) {
      const legal = this.moves(m.from).find(x => x.to === m.to && (!x.promo || x.promo === (m.promo || 'q')));
      if (!legal) return null;
      const san = this.san(legal);
      const snap = this._snap();
      this._apply(legal);
      const rec = { ...legal, san, fromSq: sqName(legal.from), toSq: sqName(legal.to), snap };
      this.history.push(rec);
      this._bump(1);
      return rec;
    }

    undo() {
      const rec = this.history.pop();
      if (!rec) return null;
      this._bump(-1);
      this._restore(rec.snap);
      return rec;
    }

    insufficient() {
      const minors = [];
      for (let i = 0; i < 64; i++) {
        const p = this.board[i];
        if (!p) continue;
        const t = p.toLowerCase();
        if (t === 'k') continue;
        if (t === 'p' || t === 'r' || t === 'q') return false;
        minors.push({ t, sqc: ((i & 7) + (i >> 3)) % 2 });
      }
      if (minors.length <= 1) return true;
      if (minors.every(x => x.t === 'b')) return minors.every(x => x.sqc === minors[0].sqc);
      return false;
    }

    // {over, result:'1-0'|'0-1'|'1/2-1/2'|'*', reason}
    status() {
      const legal = this.moves().length;
      if (!legal) {
        if (this.inCheck()) return { over: true, result: this.turn === 'w' ? '0-1' : '1-0', reason: 'checkmate' };
        return { over: true, result: '1/2-1/2', reason: 'stalemate' };
      }
      if (this.insufficient()) return { over: true, result: '1/2-1/2', reason: 'insufficient material' };
      if ((this.reps[this.posKey()] || 0) >= 3) return { over: true, result: '1/2-1/2', reason: 'threefold repetition' };
      if (this.half >= 100) return { over: true, result: '1/2-1/2', reason: '50-move rule' };
      return { over: false, result: '*', reason: '' };
    }

    pgn(headers, opts) {
      opts = opts || {};
      const h = Object.assign({ Event: 'Casual game', Site: '?', Date: '????.??.??', Round: '-', White: 'White', Black: 'Black', Result: '*' }, headers || {});
      if (this.startFen !== START) { h.SetUp = '1'; h.FEN = this.startFen; }
      const tags = Object.entries(h).map(([k, v]) => `[${k} "${String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"]`).join('\n');
      const toks = [];
      const startTurn = this.startFen.split(' ')[1] || 'w';
      let num = +(this.startFen.split(' ')[5] || 1);
      this.history.forEach((r, i) => {
        const white = (i % 2 === 0) === (startTurn === 'w');
        if (white) toks.push(num + '.');
        else if (i === 0) toks.push(num + '...');
        toks.push(r.san);
        if (opts.comments && opts.comments[i]) toks.push('{ ' + opts.comments[i] + ' }');
        if (!white) num++;
      });
      toks.push(h.Result);
      // wrap at ~80 chars
      const lines = []; let line = '';
      for (const t of toks) { if ((line + ' ' + t).trim().length > 79) { lines.push(line.trim()); line = t; } else line += ' ' + t; }
      if (line.trim()) lines.push(line.trim());
      return tags + '\n\n' + lines.join('\n') + '\n';
    }
  }

  Chess.START = START;
  Chess.sqName = sqName;
  Chess.sqIdx = sqIdx;
  Chess.colorOf = colorOf;
  root.Chess = Chess;
  if (typeof module !== 'undefined') module.exports = Chess;
})(typeof window !== 'undefined' ? window : globalThis);
