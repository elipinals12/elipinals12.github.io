// remembers what you know, per skill and per question. skills fade over time, slips anywhere ding the skill that caused them.
const DAY = 864e5;
export class Mastery {
  constructor(skills, bank, store, now = () => Date.now()) {
    this.sk = Object.fromEntries(skills.map(s => [s.id, s])); this.list = skills; this.bank = bank; this.store = store; this.now = now;
    this.d = { s: {}, q: {} };
    try { const j = JSON.parse(store.getItem('puddlejumper') || 'null'); if (j && j.s && j.q) this.d = j; } catch (e) {}
  }
  save() { try { this.store.setItem('puddlejumper', JSON.stringify(this.d)); } catch (e) {} }
  get(id) { return this.d.s[id] || { m: 0, st: 1, t: 0, n: 0 }; }
  level(id) { const r = this.get(id); return r.n ? r.m * Math.exp(-(this.now() - r.t) / DAY / r.st * .22) : 0; }
  stars(id) { const m = this.get(id).m; return m >= .9 ? 3 : m >= .65 ? 2 : m >= .35 ? 1 : 0; }
  due(id) { const r = this.get(id); return r.n > 0 && (r.m < .35 || this.level(id) < r.m * .8); }
  ready(id) { return this.sk[id].needs.every(n => this.get(n).m >= .35); }
  above(id, out = new Set()) { for (const n of this.sk[id].needs) if (!out.has(n)) { out.add(n); this.above(n, out); } return out; }
  // score 0..1. proving a skill also credits everything under it, so people who already fly can blaze.
  done(id, score, prove) {
    const r = { ...this.get(id) }; r.n++; r.t = this.now();
    if (score >= .6) { r.m = prove ? Math.max(r.m, .7 + .3 * score) : r.m + (score - r.m) * (score > r.m ? .75 : .3); r.st = Math.min(90, r.st * (prove ? 3 : 2)); }
    else { r.m = Math.max(r.m * .75, score * .4); r.st = 1; }
    this.d.s[id] = r;
    const credited = [];
    if (prove && score >= .6) for (const a of this.above(id)) {
      const p = this.get(a); if (p.m < .7) credited.push(a);
      this.d.s[a] = { m: Math.max(p.m, .7), st: Math.max(p.st, 4), t: this.now(), n: p.n + 1 };
    }
    this.save(); return credited;
  }
  ding(id) { const r = this.get(id); if (!r.n) return; this.d.s[id] = { ...r, m: r.m * .85, st: Math.max(1, r.st / 2) }; this.save(); }
  answer(q, ok) {
    const b = this.d.q[q.id] || { b: 0, t: 0 };
    this.d.q[q.id] = { b: ok ? Math.min(6, b.b + 1) : -1, t: this.now() };
    if (!ok) this.ding(q.skill); this.save();
  }
  // missed ones first, then new, then ones that are due. never ask about something not met yet unless asked to
  pick(n, ids, skip = new Set()) {
    const w = q => { const r = this.d.q[q.id]; if (!r) return 2 + Math.random(); if (r.b < 0) return 5 + Math.random();
      const wait = 2 ** r.b; return Math.min(1.9, (this.now() - r.t) / DAY / wait) + Math.random() * .1; };
    return this.bank.filter(q => ids.includes(q.skill) && !skip.has(q.id)).map(q => [w(q), q]).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
  }
  next() {
    const due = this.list.filter(s => this.due(s.id)).sort((a, b) => this.level(a.id) - this.level(b.id))[0];
    if (due) return { skill: due, why: 'getting rusty' };
    const fresh = this.list.find(s => this.stars(s.id) < 1 && this.ready(s.id));
    if (fresh) return { skill: fresh, why: 'you\'re ready' };
    const low = [...this.list].sort((a, b) => this.level(a.id) - this.level(b.id))[0];
    return { skill: low, why: 'polish it' };
  }
  overall() { return this.list.reduce((a, s) => a + this.level(s.id), 0) / this.list.length; }
}
