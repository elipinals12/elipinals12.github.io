// 2d toys. each: (kit, strict) => sets kit.draw(dt). kit handles canvas, pointer, text, and scoring.
import { vor } from './vor.js';
import { CARDS } from './cards.js';
const D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const INK = '#24305e', BLUE = '#3b5bff', PINK = '#ff5c8a', GREEN = '#17a673', GOLD = '#ffb52e';
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function plane2d(g, x, y, s, rot = 0, col = '#ffd23f') {      // side view, nose right
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, 46, 19, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-30, -6); g.lineTo(-54, -32); g.lineTo(-42, -32); g.lineTo(-14, -12); g.fill();
  g.fillStyle = '#bfe9ff'; g.beginPath(); g.ellipse(8, -13, 17, 12, 0, Math.PI, 0); g.fill();
  g.fillStyle = PINK; g.beginPath(); g.roundRect(-20, -28, 44, 7, 4); g.fill();
  g.fillStyle = INK; g.beginPath(); g.arc(32, -3, 3.4, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(35, 4, 5, .3, 1.8); g.stroke();
  g.globalAlpha = .5; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(49, 0, 3, 22, 0, 0, 7); g.fill(); g.globalAlpha = 1;
  g.fillStyle = INK; for (const w of [-12, 22]) { g.beginPath(); g.arc(w, 23, 6, 0, 7); g.fill(); }
  g.restore();
}
function arrow(g, x, y, dx, dy, col, w = 6) {
  const l = Math.hypot(dx, dy); if (l < 4) return; const a = Math.atan2(dy, dx), h = Math.min(18, l * .5);
  g.strokeStyle = g.fillStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx - Math.cos(a) * h, y + dy - Math.sin(a) * h); g.stroke();
  g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx - h * Math.cos(a - .5), y + dy - h * Math.sin(a - .5)); g.lineTo(x + dx - h * Math.cos(a + .5), y + dy - h * Math.sin(a + .5)); g.fill();
}
function cloud(g, x, y, r, col = '#fff') { g.fillStyle = col; for (const [a, b, c] of [[-.8, .15, .55], [0, -.15, .8], [.8, .15, .55], [0, .3, .7]]) { g.beginPath(); g.arc(x + a * r, y + b * r, c * r, 0, 7); g.fill(); } }

export const MINIS = {
  ...CARDS, vor,
  // ---- lift: balance L against weight. last round can't be done with angle alone → meet the stall
  lift(k, S) {
    const CL = a => a <= 16 ? .3 + a * .0803 : Math.max(.7, 1.585 - (a - 16) * .1);
    const R = S ? [[95, 1], [62, 1], [110, 1.6], [50, 1]] : [[100, 1], [70, 1], [100, 1.7], [44, 1]];
    let i = 0, a = 0, V = R[0][0], free = false, h = 0, t = 0, drift = 0, stallT = 0;
    const dots = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random() }));
    const intro = ['Drag up and down to tilt the wing. Hold the goose steady!', 'Slower wind. More tilt!', 'He ate a sandwich. Heavier!', 'Super slow. Go on, tilt it all the way...'];
    k.eq = () => { const v2 = (V / 65) ** 2; return ['Lift', '=', ['½ρ', 1, 'air'], ['V²', v2, Math.round(V) + ' kt'], ['S', 1, 'wing'], ['C<sub>L</sub>', CL(a), a.toFixed(0) + '° tilt']]; };
    k.say(intro[0]);
    k.draw = (g, W, H, dt) => {
      t += dt; const w = R[i][1], need = 1.225 * w;
      if (k.down) { a = clamp((H * .62 - k.y) / (H * .4) * 24, -4, 24); if (free) V = clamp(40 + k.x / W * 90, 40, 130); }
      const L = CL(a) * (V / 65) ** 2 / 1.0, r = L / need, st = a > 16, ok = Math.abs(r - 1) < (S ? .06 : .1) && !st;
      g.fillStyle = '#cfeaff'; g.fillRect(0, 0, W, H);
      const cx = W / 2, cy = H * .52, c = Math.min(W * .3, 170), ra = -a * D;
      for (const d of dots) { d.x += V / 65 * dt * .35; if (d.x > 1) { d.x = 0; d.y = Math.random(); }
        let px = d.x * W, py = d.y * H; const rel = (px - cx) / c, near = Math.exp(-((py - cy) ** 2) / 9000);
        if (Math.abs(rel) < 2.2) py += (rel > 0 ? rel * a * 1.7 : -Math.max(0, 1 + rel) * a * .5) * near * (st && py < cy ? -.4 : 1);
        if (st && rel > -.2 && py < cy + 20 && py > cy - 80) { px += Math.sin(t * 19 + d.y * 90) * 9; py += Math.cos(t * 23 + d.x * 70) * 12; }
        g.fillStyle = st && rel > -.2 && near > .4 ? PINK : '#fff'; g.beginPath(); g.ellipse(px, py, 4 + V / 14, 2.5, 0, 0, 7); g.fill(); }
      drift += (clamp((r - 1) * 60, -70, 70) - drift) * dt * 3; const y = cy - drift;
      g.save(); g.translate(cx, y); g.rotate(-ra); g.scale(-1, 1); g.rotate(0); g.restore();
      g.save(); g.translate(cx, y); g.rotate(a * D); g.fillStyle = st ? PINK : BLUE; g.beginPath(); g.moveTo(-c, 0); g.bezierCurveTo(-c * .9, -c * .24, -c * .1, -c * .22, c, 0); g.bezierCurveTo(c * .3, c * .06, -c * .8, c * .1, -c, 0); g.fill(); g.restore();
      g.font = `${Math.round(46 * Math.sqrt(w))}px serif`; g.textAlign = 'center'; g.fillText(w > 1.3 ? '🪿🥪' : '🪿', cx, y - c * .2);
      arrow(g, cx - c * .3, y - 30, 0, -L * 58, GREEN, 9); arrow(g, cx - c * .3, y + 24, 0, need * 58, PINK, 9);
      k.text('LIFT', cx - c * .3, y - 40 - L * 58, 15, GREEN); k.text('WEIGHT', cx - c * .3, y + 44 + need * 58, 15, PINK);
      k.text(st ? 'STALLED: air let go!' : ok ? 'hold it...' : r < 1 ? 'sinking' : 'floating up', cx, H * .16, 26, st ? PINK : ok ? GREEN : INK);
      if (R[i][0] < 52 && !free && a > 16) { stallT += dt; if (stallT > 1.2) { free = true; k.say('See? More tilt stopped working. Only speed can save him: drag right!'); } }
      if (S && R[i][0] < 52) free = true;
      h = ok ? h + dt : Math.max(0, h - dt); k.bar(h / 1.3);
      if (h > 1.3) { h = 0; i++; k.good(); if (i >= R.length) return k.end(S ? clamp(1.25 - t / 80, .5, 1) : 1); free = false; V = R[i][0]; k.say(intro[i]); }
    };
  },
  // ---- crab: aim off so the wind carries you onto the target
  wind(k, S) {
    const N = S ? 6 : 4; let i = -1, pts = 0, hd, wx, fly, p, trail, lock = 0;
    const next = () => { if (++i >= N) return k.end(pts / N); wx = (i % 2 ? 1 : -1) * rnd(S ? 18 : 12, S ? 42 : 32); hd = 0; fly = false; p = [0, 0]; trail = []; k.say(i ? pick(['Again! New wind.', 'Lean into it.']) : 'Drag to aim, let go to fly. The wind will push you!'); };
    next();
    k.eq = () => ['sin(crab)', '=', ['wind', Math.abs(wx) / 25, Math.abs(wx).toFixed(0) + ' kt'], '÷', ['airspeed', 1, '90 kt']];
    k.up = () => { if (!fly && lock <= 0 && k.dragged) fly = true; };
    k.draw = (g, W, H, dt) => {
      lock -= dt; g.fillStyle = '#7fd0f2'; g.fillRect(0, 0, W, H); const x0 = W / 2, y0 = H * .84, y1 = Math.max(H * .3, Math.min(300, H * .42)), u = (y0 - y1);
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; for (let j = 0; j < 26; j++) { const x = ((j * 97 + k.t * wx * 5) % (W + 60) + W + 60) % (W + 60) - 30, y = (j * 61) % H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + wx * .9, y); g.stroke(); }
      g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(x0, y1, 42, 0, 7); g.fill(); g.fillStyle = '#5cc27a'; g.beginPath(); g.arc(x0, y1, 31, 0, 7); g.fill(); g.font = '26px serif'; g.textAlign = 'center'; g.fillText('🌴', x0, y1 + 9);
      g.setLineDash([6, 10]); g.strokeStyle = 'rgba(36,48,94,.35)'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0, y1 + 40); g.stroke(); g.setLineDash([]);
      if (k.down && !fly && lock <= 0) hd = clamp((k.x - x0) / (W * .3) * 35, -45, 45);
      const L = u * .42, hx = Math.sin(hd * D) * L, hy = -Math.cos(hd * D) * L, wl = wx / 90 * L;
      if (!fly) { arrow(g, x0, y0, hx, hy, BLUE, 7); if (!S) { arrow(g, x0 + hx, y0 + hy, wl, 0, '#fff', 7); arrow(g, x0, y0, hx + wl, hy, GREEN, 7); k.text('where you go', x0 + hx + wl, y0 + hy - 14, 14, GREEN); } k.text(`aim ${Math.abs(hd).toFixed(0)}° ${hd < 0 ? 'left' : 'right'}`, x0, y0 + 48, 18, INK); }
      if (fly) { p[0] += (Math.sin(hd * D) + wx / 90) * dt * u * .42; p[1] += Math.cos(hd * D) * dt * u * .42; trail.push([...p]);
        if (p[1] > u) { const e = Math.abs(p[0]) / u, ok = e < (S ? .06 : .09); pts += ok ? 1 : 0; k.say(ok ? 'Bullseye!' : 'Drifted off. Aim more into the wind.'); ok ? k.good() : k.bad(); lock = .6; next(); if (!ok && !S && i < N) k.say('Missed! Aim further into the wind.'); return; } }
      g.fillStyle = '#fff'; for (const q of trail) g.fillRect(x0 + q[0] - 1.5, y0 - q[1] - 1.5, 3, 3);
      g.save(); g.translate(x0 + p[0], y0 - p[1]); g.rotate(hd * D); g.fillStyle = '#ffd23f'; g.beginPath(); g.ellipse(0, 0, 8, 24, 0, 0, 7); g.fill(); g.fillStyle = PINK; g.beginPath(); g.roundRect(-30, -9, 60, 11, 6); g.fill(); g.beginPath(); g.roundRect(-12, 16, 24, 7, 4); g.fill(); g.restore();
      k.text(`${i + 1} / ${N}`, W / 2, 34, 16, INK); k.bar(i / N);
    };
  },
  // ---- weight & balance: drag stuff into seats, keep the balance point in the green
  balance(k, S) {
    const ST = [['front', 37], ['back seat', 73], ['baggage', 95]], EW = 1500, EA = 39, FW = 240, FA = 48, MAX = 2300, LO = 36, HI = 47;
    const SETS = [[['🪿', 170], ['🦆', 120], ['🎒', 40]], [['🪿', 170], ['🐻', 220], ['🦆', 90], ['🧳', 60]], [['🪿', 170], ['🐖', 230], ['🍉', 80], ['🎒', 60], ['🐻', 160]], [['🪿', 180], ['🐻', 250], ['🐻', 200], ['🍉', 90], ['🧳', 50]]];
    const rounds = S ? [2, 3] : [0, 1, 2]; let ri = 0, items, held = null, pts = 0, tries = 0;
    const load = () => { items = SETS[rounds[ri]].map(([e, w], j) => ({ e, w, at: -1, j })); tries = 0; k.say(ri ? 'Too much stuff? You\'re allowed to leave things behind. The goose must fly up front.' : 'Drag everyone aboard. The goose flies, so he sits up front!'); k.button('Go fly!', check); };
    const calc = () => { let w = EW + FW, mo = EW * EA + FW * FA; for (const t of items) if (t.at >= 0) { w += t.w; mo += t.w * ST[t.at][1]; } return { w, cg: mo / w }; };
    const check = () => {
      const { w, cg } = calc(), most = items.reduce((s, t) => s + t.w, 0) + EW + FW <= MAX;
      const msg = items[0].at !== 0 ? 'Who\'s flying?! Goose up front.' : w > MAX ? 'Too heavy! She\'d never climb. Leave something.' : cg > HI ? 'Tail heavy! If she stalls, the nose won\'t drop. Move weight forward.' : cg < LO ? 'Nose heavy! You couldn\'t lift it to land.' : most && items.some(t => t.at < 0) ? 'There\'s room for everyone. Load them all!' : !most && items.filter(t => t.at < 0).length > 2 ? 'You can take more than that!' : null;
      if (msg) { tries++; k.bad(); k.say(msg); return; }
      pts += Math.max(.2, 1 - tries * .3); k.good(); if (++ri >= rounds.length) k.end(pts / rounds.length); else load();
    };
    load();
    k.eq = () => { const { w, cg } = calc(); return ['Balance', '=', ['Σ(weight × arm)', cg / 42, (w * cg / 1000).toFixed(1) + 'k'], '÷', ['Σ weight', w / 2000, Math.round(w) + ' lb'], '=', [cg.toFixed(1) + '″', 1, cg > HI || cg < LO ? 'out!' : 'good']]; };
    k.draw = (g, W, H, dt) => {
      g.fillStyle = '#d9f0ff'; g.fillRect(0, 0, W, H); g.fillStyle = '#9ddc8c'; g.fillRect(0, H * .56, W, H);
      const { w, cg } = calc(), s = Math.min(W / 135, 4.6, H / 130), X = a => W / 2 + (55 - a) * s, py = H * .47, tilt = clamp((cg - 42) * .012, -.16, .16);
      const bx = X(cg);
      g.save(); g.translate(bx, H * .56); g.rotate(-tilt); g.translate(-bx, -H * .56);
      g.fillStyle = '#ffd23f'; g.beginPath(); g.roundRect(X(118), py - 15 * s, 118 * s, 26 * s, 12 * s); g.fill(); g.beginPath(); g.moveTo(X(112), py - 8 * s); g.lineTo(X(124), py - 32 * s); g.lineTo(X(112), py - 32 * s); g.lineTo(X(96), py - 14 * s); g.fill();
      g.fillStyle = PINK; g.beginPath(); g.roundRect(X(68), py - 21 * s, 36 * s, 5 * s, 6); g.fill();
      const box = ST.map(([n, a], j) => { const x = X(a), bw = (j === 0 ? 27 : 20) * s; g.fillStyle = held && Math.abs(k.x - x) < bw / 2 ? '#fff' : 'rgba(255,255,255,.7)'; g.beginPath(); g.roundRect(x - bw / 2, py - 12 * s, bw, 20 * s, 8); g.fill(); k.text(n, x, py + 11 * s + 12, 13, INK); return [x, bw]; });
      ST.forEach((_, j) => { const inn = items.filter(t => t.at === j && t !== held); inn.forEach((t, n) => { t.x = box[j][0] + (n - (inn.length - 1) / 2) * Math.min(34, box[j][1] / inn.length); t.y = py - 1 * s; }); });
      g.restore();
      g.fillStyle = INK; g.beginPath(); g.moveTo(bx, H * .56); g.lineTo(bx - 15, H * .56 + 26); g.lineTo(bx + 15, H * .56 + 26); g.fill();
      const gy = H * .56 + 34; g.fillStyle = '#ffb3c6'; g.fillRect(X(66), gy, X(26) - X(66), 10); g.fillStyle = GREEN; g.fillRect(X(HI), gy, X(LO) - X(HI), 10); g.fillStyle = INK; g.fillRect(bx - 2, gy - 4, 4, 18);
      k.text('tail', X(66) - 20, gy + 10, 13, INK); k.text('nose', X(26) + 22, gy + 10, 13, INK); k.text(`${Math.round(w)} / ${MAX} lb`, W / 2, gy + 36, 18, w > MAX ? PINK : INK);
      const out = items.filter(t => t.at < 0 && t !== held); out.forEach((t, n) => { t.x = W / 2 + (n - (out.length - 1) / 2) * 68; t.y = H * .82; });
      if (k.press) { held = items.find(t => Math.hypot(t.x - k.x, t.y - k.y) < 32) || null; }
      if (held) { held.x = k.x; held.y = k.y; if (!k.down) { const j = box.findIndex(([x, bw]) => Math.abs(k.x - x) < bw / 2 + 6 && Math.abs(k.y - py) < 24 * s); held.at = j; held = null; } }
      for (const t of items) { g.font = '36px serif'; g.textAlign = 'center'; g.fillText(t.e, t.x, t.y + 10); k.text(t.w + ' lb', t.x, t.y + 27, 12, INK); }
      k.bar(ri / rounds.length);
    };
  },
  // ---- weather: a coded report draws a sky. tap the piece, or call the category
  weather(k, S) {
    const N = S ? 9 : 7; let i = -1, pts = 0, m, ask, lock = 0, miss = 0;
    const make = () => {
      const base = pick([3, 6, 9, 14, 22, 28, 35, 60]), cov = pick(['SCT', 'BKN', 'OVC']), vis = base < 10 ? pick([.5, 1, 2, 4]) : pick([2, 4, 6, 10]), dir = pick([9, 18, 27, 36, 23, 5]) * 10, sp = pick([6, 9, 14, 18]), gu = Math.random() < .45 ? sp + 9 : 0, T = pick([4, 12, 19, 27]), dp = vis < 3 ? T - 1 : T - pick([6, 11]);
      const p2 = n => String(Math.abs(n)).padStart(2, '0'), ceil = cov === 'SCT' ? 999 : base, alt = pick([2978, 2992, 3014]);
      const cat = ceil < 5 || vis < 1 ? 'LIFR' : ceil < 10 || vis < 3 ? 'IFR' : ceil <= 30 || vis <= 5 ? 'MVFR' : 'VFR';
      return { base, cov, vis, dir, sp, gu, T, dp, cat, tok: [['KPUD', 'station'], ['221753Z', 'time'], [`${String(dir).padStart(3, '0')}${p2(sp)}${gu ? 'G' + gu : ''}KT`, 'wind'], [(vis === .5 ? '1/2' : vis) + 'SM', 'vis'], ...(vis < 3 ? [['BR', 'mist']] : []), [cov + String(base).padStart(3, '0'), 'clouds'], [`${p2(T)}/${p2(dp)}`, 'temp'], ['A' + alt, 'alt']] };
    };
    const TAP = { wind: 'Tap the wind', vis: 'Tap how far you can see', clouds: 'Tap the clouds', temp: 'Tap temperature / dew point', alt: 'Tap the altimeter setting', time: 'Tap the time (Zulu!)' }, kinds = shuffle(Object.keys(TAP));
    const next = () => { if (++i >= N) return k.end(pts / N); m = make(); miss = 0; ask = i % 2 === 0 && i < 7 ? { tap: kinds[(i / 2) % 6] } : i % 4 === 1 ? { cat: 1 } : { ceil: 1 };
      k.say(ask.tap ? TAP[ask.tap] + '!' : ask.cat ? 'Look at that sky. Good enough for visual flying?' : 'How high is the ceiling? (broken or overcast only)');
      if (ask.cat) k.choices(['VFR: clear', 'MVFR: iffy', 'IFR: nope', 'LIFR: super nope'], j => res(['VFR', 'MVFR', 'IFR', 'LIFR'][j] === m.cat, m.cat));
      if (ask.ceil) { const a = m.cov === 'SCT' ? 'no ceiling' : (m.base * 100).toLocaleString() + ' ft', o = shuffle([...new Set([a, 'no ceiling', (m.base * 1000).toLocaleString() + ' ft', (m.base * 100).toLocaleString() + ' ft'])]); k.choices(o, j => res(o[j] === a, a)); }
    };
    const res = (ok, a) => { if (lock > 0) return; if (ok) { pts += miss ? .4 : 1; k.good(); } else { k.bad(); } lock = ok ? .7 : 2; if (!ok) k.say(`It was ${a}.`); k.choices([]); setTimeout(() => !k.dead && next(), ok ? 700 : 2000); };
    next();
    k.eq = () => ['Ceiling', '=', [m.cov === 'SCT' ? 'none' : m.base, 1, 'code'], '×', ['100', 1, 'ft']];
    k.draw = (g, W, H, dt) => {
      lock -= dt; const gloom = clamp((m.cov === 'OVC' ? .55 : .2) + (m.vis < 3 ? .3 : 0), 0, .8), hz = H * .66;
      const gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, `rgb(${110 + gloom * 70},${185 - gloom * 20},${255 - gloom * 70})`); gr.addColorStop(1, '#e8f5ff'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = '#8fd18a'; g.fillRect(0, hz, W, H);
      const cy = hz - 40 - Math.min(1, m.base / 60) * hz * .6, n = { SCT: 3, BKN: 6, OVC: 12 }[m.cov]; for (let j = 0; j < n; j++) cloud(g, ((j + .5) / n * W + k.t * m.sp) % (W + 160) - 60, cy + (j % 2) * 9, 46, m.cov === 'OVC' ? '#cfd6e4' : '#fff');
      g.fillStyle = '#fff'; g.fillRect(W * .72, hz - 74, 5, 86); const lim = Math.min(1, m.sp / 15); g.save(); g.translate(W * .72 + 3, hz - 70); const wa = -Math.sin(m.dir * D) >= 0 ? 1 : -1; g.scale(wa, 1); g.rotate((1 - lim) * 1.1 + Math.sin(k.t * 6) * .06 * (m.gu ? 2 : 1)); for (let j = 0; j < 4; j++) { g.fillStyle = j % 2 ? '#fff' : '#ff7a3c'; g.fillRect(j * 13, -8 + j, 13, 16 - j * 2); } g.restore();
      [.2, .38, .55].forEach((f, j) => { g.fillStyle = ['#3f9d62', '#6bb381', '#9cc9b0'][j]; g.beginPath(); g.moveTo(W * f - 26, hz + 14 - j * 7); g.lineTo(W * f, hz - 40 + j * 9); g.lineTo(W * f + 26, hz + 14 - j * 7); g.fill(); });
      g.fillStyle = `rgba(232,238,246,${m.vis < 1 ? .82 : m.vis < 3 ? .6 : m.vis < 6 ? .3 : 0})`; g.fillRect(0, 0, W * .66, H);
      g.font = `700 ${W < 600 ? 17 : 22}px ui-monospace,Menlo,Consolas,monospace`; g.textAlign = 'left'; const pad = 12, ws = m.tok.map(t => g.measureText(t[0]).width + pad * 2); let rows = [[]], rw = 0; m.tok.forEach((t, j) => { if (rw + ws[j] > W - 40) { rows.push([]); rw = 0; } rows.at(-1).push(j); rw += ws[j] + 6; });
      rows.forEach((r, ri) => { let x = (W - r.reduce((s, j) => s + ws[j] + 6, -6)) / 2; const y = H * .77 + ri * 48; for (const j of r) { const t = m.tok[j], hov = ask.tap && k.x > x && k.x < x + ws[j] && Math.abs(k.y - y) < 21; g.fillStyle = hov ? '#fff3c4' : '#fff'; g.beginPath(); g.roundRect(x, y - 20, ws[j], 40, 12); g.fill(); g.fillStyle = INK; g.fillText(t[0], x + pad, y + 7);
        if (k.press && hov && lock <= 0) { if (t[1] === ask.tap) res(true); else { miss++; pts -= .15; k.bad(); k.say(`That's the ${{ station: 'airport', time: 'time', wind: 'wind', vis: 'visibility', mist: 'mist', clouds: 'clouds', temp: 'temperature', alt: 'altimeter' }[t[1]]}. ${TAP[ask.tap]}!`); } } x += ws[j] + 6; } });
      k.bar(i / N);
    };
  },
  // ---- cloud clearance: 500 below, 1000 above, 2000 sideways
  clouds(k, S) {
    let y = .5, cl = [], next = 0, hits = 0, inv = 0, t = 0; const T = S ? 45 : 35, ft = 1 / 5200;   // screen height = 5200 ft
    k.say('Stay out of the bubbles! 500 under a cloud, 1,000 over, 2,000 beside.');
    k.eq = () => [['500', .8, 'below'], ['1,000', 1.1, 'above'], ['2,000', 1.4, 'sideways'], '=', '“5-1-2”'];
    k.draw = (g, W, H, dt) => {
      t += dt; inv -= dt; next -= dt; const u = H * ft, sx = u * .55;
      if (next <= 0) { cl.push({ x: W + 2000 * sx + 100, y: Math.random() < .35 ? y : rnd(.12, .88), r: rnd(26, 44) }); next = rnd(1.5, 2.1) - (S ? .35 : 0) - t * .006; }
      if (k.down || k.hover) y += clamp(k.y / H - y, -dt * .75, dt * .75); y = clamp(y + (k.key.ArrowUp ? -dt * .6 : 0) + (k.key.ArrowDown ? dt * .6 : 0), .06, .94);
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#6cb8ff'); gr.addColorStop(1, '#dff3ff'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      const px = W * .22, py = y * H; let hit = null;
      for (const c of cl) { c.x -= dt * (W * .16 + 90); const cy = c.y * H, L = c.x - c.r * 1.3 - 2000 * sx, Rr = c.x + c.r * 1.3 + 2000 * sx, top = cy - c.r - 1000 * u, bot = cy + c.r + 500 * u, inn = px > L && px < Rr && py > top && py < bot;
        if (inn) hit = c; if (!S || inn) { g.fillStyle = inn ? 'rgba(255,92,138,.4)' : 'rgba(255,255,255,.28)'; g.beginPath(); g.roundRect(L, top, Rr - L, bot - top, 16); g.fill(); k.text('1,000', c.x, top + 18, 12, '#fff'); k.text('500', c.x, bot - 7, 12, '#fff'); k.text('2,000', L + 24, cy + 5, 12, '#fff'); } cloud(g, c.x, cy, c.r); }
      cl = cl.filter(c => c.x > -300);
      if (hit && inv <= 0) { hits++; inv = 2.2; k.bad(); k.say(py < hit.y * H ? 'Too close on top! 1,000 above.' : 'Too close! 500 below.'); }
      if (inv <= 0 || (k.t * 8 | 0) % 2) plane2d(g, px, py, .55, clamp((k.y / H - y) * .8, -.3, .3) * (k.down || k.hover ? 1 : 0));
      k.text(`${Math.max(0, Math.ceil(T - t))}s   oops ${hits}`, W / 2, 34, 18, INK); k.bar(t / T);
      if (t >= T) k.end(clamp(1 - hits * (S ? .17 : .12), .2, 1));
    };
  },
  // ---- night lights: read another airplane by colour
  lights(k, S) {
    const N = S ? 10 : 7, VIEW = [['going left', -90], ['coming at you!', 180], ['going right', 90], ['flying away', 0]]; let i = -1, pts = 0, v, rv = 0, last = -1, sx, sy, jig;
    const stars = Array.from({ length: 90 }, () => [Math.random(), Math.random() * .8, Math.random()]);
    const next = () => { if (++i >= N) return k.end(pts / N); do v = Math.random() * 4 | 0; while (v === last); last = v; rv = 0; jig = rnd(-18, 18); sx = rnd(.35, .65); sy = rnd(.28, .45); k.say(i ? 'Which way is that one going?' : 'Red is their left wing. Green is their right. White is the tail. Which way?'); k.choices(VIEW.map(x => x[0]), ans); };
    const ans = j => { const ok = j === v; pts += ok; rv = .01; ok ? k.good() : k.bad(); k.choices([]); k.say((ok ? 'Yes! ' : 'Look again: ') + ['Red side showing: nose points left. It\'s on your right? Give way.', 'Red AND green: nose to nose. Everybody turn right!', 'Green side showing: nose points right.', 'White tail: you\'re behind it. Pass on its right.'][v]); setTimeout(() => !k.dead && next(), ok ? 1900 : 3200); };
    next(); k.eq = () => [['🔴', 1, 'left wing'], ['🟢', 1, 'right wing'], ['⚪', 1, 'tail']];
    k.draw = (g, W, H, dt) => {
      g.fillStyle = '#0c1440'; g.fillRect(0, 0, W, H); for (const s of stars) { g.fillStyle = `rgba(255,255,255,${.3 + .5 * Math.abs(Math.sin(k.t + s[2] * 9))})`; g.fillRect(s[0] * W, s[1] * H, 2, 2); } g.fillStyle = '#070b26'; g.beginPath(); g.ellipse(W / 2, H * 1.1, W * .8, H * .35, 0, 0, 7); g.fill();
      if (rv) rv = Math.min(1, rv + dt * 3); const h = (VIEW[v][1] + jig * (v % 2 ? .3 : 1)) * D, x = W * sx + (v === 0 ? -1 : v === 2 ? 1 : 0) * k.t % 1 * 4, y = H * sy, s = Math.min(W, 600) * .16, fx = Math.sin(h), fy = Math.cos(h);  // fx: nose right, fy: nose away
      const P = (f, r) => [x + (f * fx + r * fy) * s, y - f * fy * s * .12]; const n = P(1, 0), t = P(-1, 0), lw = P(.15, -1), rw = P(.15, 1);
      if (rv) { g.globalAlpha = rv * .9; g.strokeStyle = '#7f8fd6'; g.lineCap = 'round'; g.lineWidth = 16; g.beginPath(); g.moveTo(...n); g.lineTo(...t); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(...lw); g.lineTo(...rw); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(...t); g.lineTo(t[0], t[1] - 24); g.stroke(); g.globalAlpha = 1; }
      const glow = (p, c) => { const r = g.createRadialGradient(...p, 0, ...p, 26); r.addColorStop(0, '#fff'); r.addColorStop(.2, c); r.addColorStop(1, 'transparent'); g.fillStyle = r; g.beginPath(); g.arc(...p, 26, 0, 7); g.fill(); };
      const ang = Math.atan2(fx, fy) / D; // -180..180, 0 = away. wing lights show from ahead to 110° each side, tail light behind
      if (ang <= -70 || ang > 172) glow(lw, '#ff2d4a'); if (ang >= 70 || ang < -172) glow(rw, '#22e07a'); if (Math.abs(ang) < 70) glow(t, '#dfe8ff'); if (v === 1) { glow(lw, '#ff2d4a'); glow(rw, '#22e07a'); }
      if ((k.t * 1.1 % 1) < .12) glow([x, y - 14], '#ff7777'); k.text(`${i + 1} / ${N}`, W / 2, 34, 16, '#fff'); k.bar(i / N);
    };
  },
  // ---- radio: build the call
  radio(k, S) {
    const R = shuffle([
      ['No tower here. You\'re flying alongside runway 36, about to land.', ['Puddle Island traffic', 'yellow Skyhawk 12 Duck', 'left downwind, runway 36', 'Puddle Island'], ['Tower, hello?']],
      ['First call to Goose Tower. You\'re 8 miles south, want to land.', ['Goose Tower', 'Skyhawk 12 Duck', '8 miles south, 2,500 feet', 'landing, with information Bravo'], ['over and out']],
      ['Parked at a towered airport. Ready to roll to the runway.', ['Goose Ground', 'Skyhawk 12 Duck', 'at the south ramp', 'ready to taxi, with information Bravo'], ['Goose Tower']],
      ['Tower: "12 Duck, hold short runway 27." Say it back.', ['Hold short', 'runway 27', '12 Duck'], ['Roger that']],
      ['Engine is out over the lake!', ['Mayday, mayday, mayday', 'Skyhawk 12 Duck', 'engine failure, 5 miles west of Puddle Island', 'landing on the beach, 2 aboard'], ['Um, hi']],
    ]).slice(0, S ? 5 : 4); let i = -1, pts = 0, got, miss, pop = 0;
    const next = () => { if (++i >= R.length) return k.end(pts / R.length); got = []; miss = 0; k.say(R[i][0]); show(); };
    const show = () => { const left = shuffle([...R[i][1].filter(x => !got.includes(x)), ...R[i][2]]); k.choices(left, j => { if (left[j] === R[i][1][got.length]) { got.push(left[j]); pop = 1; k.blip(); if (got.length === R[i][1].length) { pts += Math.max(.2, 1 - miss * .3); k.good(); k.choices([]); setTimeout(() => !k.dead && next(), 1300); } else show(); } else { miss++; k.bad(); k.say(['Who are you calling?', 'Now who are you?', 'Where are you?', 'What do you want?'][R[i][1].length === 3 ? 3 : Math.min(3, got.length)]); } }); };
    next(); k.eq = () => [['Who', 1, 'them'], '→', ['Who', 1, 'you'], '→', ['Where', 1, ''], '→', ['What', 1, '']];
    k.draw = (g, W, H, dt) => {
      pop = Math.max(0, pop - dt * 2); g.fillStyle = '#ffe8c9'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffd59b'; g.beginPath(); g.arc(W * .5, H * .3, Math.min(W, H) * (.34 + pop * .04), 0, 7); g.fill();
      const wide = W > 700; if (wide) { g.font = '64px serif'; g.textAlign = 'center'; g.fillText('🪿', W * .5 - 40, H * .32); g.fillText('🎙️', W * .5 + 34, H * .34); }
      for (let j = 0; j < 3; j++) { g.strokeStyle = `rgba(255,92,138,${pop * (1 - j * .25)})`; g.lineWidth = 5; g.beginPath(); g.arc(W * .5 + 50, H * .27, 30 + j * 18 + (1 - pop) * 14, -1, .6); g.stroke(); }
      got.forEach((t, j) => { const y = (wide ? H * .44 : 250) + j * 34; g.font = '700 17px Fredoka,sans-serif'; const w = Math.min(W - 24, g.measureText(t).width + 30); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(W / 2 - w / 2, y - 15, w, 30, 15); g.fill(); k.text(t, W / 2, y + 6, 17, INK); }); k.bar(i / R.length);
    };
  },
};
