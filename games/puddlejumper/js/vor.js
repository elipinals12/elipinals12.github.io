// VOR toy: a lighthouse for radios. drag the plane or turn the dial, and watch the needle.
const R = Math.PI / 180, wrap = a => ((a + 540) % 360) - 180, p3 = v => String(((Math.round(v) - 1 + 360) % 360) + 1).padStart(3, '0');
// radial you're on + dial setting -> what the gauge shows. needle -1..1, right is +
export const cdi = (radial, obs) => { const d = wrap(radial - obs), from = Math.abs(d) < 90; const off = Math.abs(Math.abs(d) - 90) < 8; return { flag: off ? '' : from ? 'FROM' : 'TO', n: Math.max(-1, Math.min(1, (from ? -d : wrap(radial - obs - 180)) / 10)) }; };
const pick = a => a[Math.random() * a.length | 0];
export function vor(k, S) {
  const T = [[0, 90, 'FROM'], [0, 270, 'FROM'], [0, 180, 'TO'], [1], [1], [0, pick([30, 60, 120, 210, 300]), 'TO'], [2], [2]], L = S ? T.slice(3) : T; let i = -1, pts = 0, rad = 40, dist = .6, obs = 0, hide = false, lock = false, hold = 0, t0 = 0, grab = '', G = null, goal = null;
  const next = () => { if (++i >= L.length) return k.end(pts / L.length); const [ty, o, f] = L[i]; lock = false; hold = 0; t0 = k.t; hide = false; k.choices([]); goal = ty; k.bar(i / L.length); dist = .62;
    if (ty === 0) { obs = o; hide = S; rad = (f === 'TO' ? o + 180 : o) + pick([-1, 1]) * (70 + Math.random() * 40); k.say(i === 0 && !S ? 'The station shoots out 360 beams. Drag the plane onto beam 090.' : f === 'TO' ? `Now fly ${p3(o)} TO the station. Where must you be?` : `Get on the ${p3(o)} beam, needle centered, FROM.`); k.want = f; }
    if (ty === 1) { rad = Math.round(Math.random() * 35) * 10; obs = (rad + 100 + Math.random() * 90) % 360; hide = true; k.say('Fog! Turn the dial until the needle centers with FROM. That number is your beam.'); k.want = 'FROM'; }
    if (ty === 2) { obs = Math.round(Math.random() * 35) * 10; const to = Math.random() < .5, side = pick([-1, 1]); rad = obs + (to ? 180 : 0) + side * 7; hide = true; const c = cdi(rad, obs); k.say(`You're heading ${p3(obs)}, needle is ${c.n > 0 ? 'right' : 'left'}. Which way back?`); k.choices(['Turn left', 'Turn right'], j => { if (lock) return; const ok = (j === 1) === (c.n > 0); win(ok, ok ? 'Yes! Chase the needle.' : 'Chase the needle! It points at the course.'); }); } };
  const win = (ok, s) => { lock = true; hide = false; k.choices([]); ok ? k.good() : k.bad(); pts += ok ? (goal === 2 ? 1 : k.t - t0 < (S ? 14 : 25) ? 1 : .75) : 0; k.say(s); setTimeout(() => !k.dead && next(), 2300); };
  next(); k.eq = () => { const c = cdi(rad, obs); return [['Dial', 1, p3(obs)], '+', [c.flag || 'OFF', 1, ''], '→', ['Beam', 1, hide ? '?' : p3(rad)]]; };
  k.draw = (g, W, H, dt) => {
    const tall = H > W * 1.05, top = 225, bot = tall ? 40 : 60, r = tall ? Math.min(W * .42, (H - top - bot - 40) / 4) : Math.min(W * .22, (H - top - bot) * .47), A = tall ? [W / 2, top + r + 8] : [W * .28, top + r + 8], B = tall ? [W / 2, top + r * 3 + 44] : [W * .72, top + r + 8]; G = { A, B, r };
    if (k.press && !lock) grab = Math.hypot(k.x - A[0], k.y - A[1]) < r * 1.15 && goal === 0 ? 'p' : Math.hypot(k.x - B[0], k.y - B[1]) < r * 1.2 && goal === 1 ? 'd' : ''; if (!k.down) { grab = ''; k.pa = null; }
    if (grab === 'p') { rad = (Math.atan2(k.x - A[0], A[1] - k.y) / R + 360) % 360; dist = Math.max(.3, Math.min(.92, Math.hypot(k.x - A[0], k.y - A[1]) / r)); }
    if (grab === 'd') { const a = Math.atan2(k.y - B[1], k.x - B[0]) / R; if (k.pa != null) obs = (obs - wrap(a - k.pa) + 720) % 360; k.pa = a; }
    const c = cdi(rad, obs); if (!lock && goal !== 2) { hold = c.flag === k.want && Math.abs(c.n) < .22 ? hold + dt : 0; if (hold > .6) win(true, goal === 1 ? `Centered! You're on beam ${p3(obs)}.` : k.want === 'TO' ? `Yes! Flying ${p3(obs)} takes you there. You sit on beam ${p3(obs + 180)}.` : 'That\'s it. FROM means you\'re on the number.'); }
    g.fillStyle = '#d9f0ff'; g.fillRect(0, 0, W, H);
    // map
    g.save(); g.beginPath(); g.arc(...A, r, 0, 7); g.fillStyle = '#bfe6b8'; g.fill(); g.clip(); g.strokeStyle = 'rgba(59,91,255,.18)'; g.lineWidth = 2; for (let a = 0; a < 360; a += 10) { g.beginPath(); g.moveTo(...A); g.lineTo(A[0] + Math.sin(a * R) * r, A[1] - Math.cos(a * R) * r); g.stroke(); }
    const pulse = k.t % 2 / 2; g.strokeStyle = `rgba(59,91,255,${.4 * (1 - pulse)})`; g.lineWidth = 4; g.beginPath(); g.arc(...A, r * pulse, 0, 7); g.stroke();
    if (!hide) { g.lineWidth = 5; g.strokeStyle = '#ff5c8a'; g.beginPath(); g.moveTo(A[0] - Math.sin(obs * R) * r, A[1] + Math.cos(obs * R) * r); g.lineTo(A[0] + Math.sin(obs * R) * r, A[1] - Math.cos(obs * R) * r); g.stroke(); }
    g.restore(); for (let a = 0; a < 360; a += 30) k.text(a ? a / 10 : 'N', A[0] + Math.sin(a * R) * r * .9, A[1] - Math.cos(a * R) * r * .9 + 5, 14, '#24305e'); k.text('🗼', A[0], A[1] + 10, 30, '#24305e');
    if (hide) { g.fillStyle = 'rgba(235,245,252,.93)'; g.beginPath(); g.arc(...A, r * .82, 0, 7); g.fill(); k.text(goal === 0 ? 'no peeking' : '🌫️', A[0], A[1] + 6, goal === 0 ? 18 : 40, '#6b7ba6'); }
    if (!hide || goal === 0) { g.save(); g.translate(A[0] + Math.sin(rad * R) * r * dist, A[1] - Math.cos(rad * R) * r * dist); g.fillStyle = 'rgba(255,210,63,.55)'; g.beginPath(); g.arc(0, 0, 25, 0, 7); g.fill(); g.rotate(obs * R); g.fillStyle = '#24305e'; g.beginPath(); g.moveTo(0, -19); g.lineTo(4, -5); g.lineTo(19, 2); g.lineTo(19, 7); g.lineTo(4, 4); g.lineTo(3, 13); g.lineTo(8, 18); g.lineTo(-8, 18); g.lineTo(-3, 13); g.lineTo(-4, 4); g.lineTo(-19, 7); g.lineTo(-19, 2); g.lineTo(-4, -5); g.fill(); g.restore(); }
    // gauge
    g.fillStyle = '#1b2238'; g.beginPath(); g.arc(...B, r, 0, 7); g.fill(); g.save(); g.translate(...B); g.rotate(-obs * R); for (let a = 0; a < 360; a += 10) { g.save(); g.rotate(a * R); g.fillStyle = '#fff'; g.fillRect(-1, -r * .97, 2, a % 30 ? 7 : 12); if (a % 30 === 0) k.text(a ? a / 10 : 'N', 0, -r * .76, r * .13, '#fff'); g.restore(); } g.restore();
    g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(B[0], B[1] - r * .98); g.lineTo(B[0] - 9, B[1] - r * 1.1); g.lineTo(B[0] + 9, B[1] - r * 1.1); g.fill();
    for (let j = -5; j <= 5; j++) { g.fillStyle = '#8b97bd'; g.beginPath(); g.arc(B[0] + j * r * .1, B[1], j ? 2.5 : 5, 0, 7); g.fill(); } k.nx = (k.nx ?? c.n) + (c.n - (k.nx ?? c.n)) * Math.min(1, dt * 7); g.strokeStyle = c.flag ? '#fff' : '#ff5c8a'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(B[0] + k.nx * r * .5, B[1] - r * .45); g.lineTo(B[0] + k.nx * r * .5, B[1] + r * .45); g.stroke();
    k.text(c.flag || 'OFF', B[0] + r * .33, B[1] + r * .33, r * .14, c.flag ? '#ffd23f' : '#ff5c8a'); if (goal === 1 && !lock) k.text('↻ spin me', B[0], B[1] + r + 24, 16, '#24305e');
  };
}
