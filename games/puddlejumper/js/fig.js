// shows a real FAA figure: drag, pinch, wheel, tap. draws the "look here" line on top.
import { D } from './figdata.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function figure(host, figs, onTap) {
  host.innerHTML = '<div class="figI"></div><div class="figZ"><button aria-label="zoom in">+</button><button aria-label="zoom out">−</button></div>'; const inner = host.firstChild, S = figs.map(n => D.size[n]);
  // every picture gets the same height, side by side. units: first picture is 1000 wide
  const H = 1000 * S[0][1] / S[0][0], ws = S.map(s => H * s[0] / s[1]), W = ws.reduce((a, b) => a + b, 0); let x = 0, y = 0, z = 1, fit = 1, anim = 0; let touched = false, start = null, moved = 0; const P = new Map();
  inner.style.cssText = `width:${W}px;height:${H}px`; figs.forEach((n, i) => { const im = new Image(); im.src = `fig/${n}.webp`; im.alt = 'FAA figure ' + n; im.draggable = false; im.style.cssText = `width:${ws[i]}px;height:${H}px`; inner.append(im); });
  const NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', `0 0 ${W} ${H}`); inner.append(sv);
  const put = () => { const w = host.clientWidth, h = host.clientHeight, a = W * z, b = H * z; x = a <= w ? (w - a) / 2 : clamp(x, w - a, 0); y = b <= h ? (h - b) / 2 : clamp(y, h - b, 0); inner.style.transition = anim ? 'transform .7s cubic-bezier(.3,0,.2,1)' : 'none'; inner.style.transform = `translate(${x}px,${y}px) scale(${z})`; anim = 0; };
  const zoom = (k, cx, cy) => { touched = true; const n = clamp(z * k, fit * .98, Math.max(fit, 2.2)); x = cx - (cx - x) * n / z; y = cy - (cy - y) * n / z; z = n; put(); };
  const mid = () => [host.clientWidth / 2, host.clientHeight / 2];
  // go to a spot (0..1 of the first picture) at a given zoom, in screen px per unit
  const go = (u, v, s, soft) => { if (soft) touched = true; else start = [u, v, s]; z = clamp(s, fit, 2.2); const [a, b] = mid(); x = a - u * 1000 * z; y = b - v * H * z; anim = soft; put(); };
  const reset = () => { fit = Math.min(host.clientWidth / W, host.clientHeight / H); z = fit; x = y = 0; put(); }; reset();
  // the panel resizes once the answers load, so refit until somebody moves the picture
  const ro = new ResizeObserver(() => { if (!inner.isConnected) return ro.disconnect(); const k = [x, y]; if (!touched) reset(); else { [x, y] = k; fit = Math.min(host.clientWidth / W, host.clientHeight / H); z = Math.max(z, fit); put(); } if (!touched && start) go(...start); }); ro.observe(host); 
  const at = e => { const r = host.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  host.onpointerdown = e => { if (e.target.tagName === 'BUTTON') return; P.set(e.pointerId, at(e)); if (P.size === 1) moved = 0; host.setPointerCapture(e.pointerId); };
  host.onpointermove = e => { const o = P.get(e.pointerId); if (!o) return; const n = at(e); if (P.size === 2) { const q = [...P].find(([i]) => i !== e.pointerId)[1], d0 = Math.hypot(o[0] - q[0], o[1] - q[1]), d1 = Math.hypot(n[0] - q[0], n[1] - q[1]); moved = 99; x += (n[0] - o[0]) / 2; y += (n[1] - o[1]) / 2; P.set(e.pointerId, n); zoom(d1 / Math.max(d0, 1), (n[0] + q[0]) / 2, (n[1] + q[1]) / 2); return; } moved += Math.hypot(n[0] - o[0], n[1] - o[1]); if (moved > 8) { touched = true; x += n[0] - o[0]; y += n[1] - o[1]; put(); } P.set(e.pointerId, n); };
  host.onpointerup = host.onpointercancel = e => { const o = P.get(e.pointerId); P.delete(e.pointerId); if (!o || moved > 8 || e.type === 'pointercancel') return; const u = (o[0] - x) / z / 1000, v = (o[1] - y) / z / H; if (onTap) onTap(u, v, z); };
  host.ondblclick = e => { if (!onTap && e.target.tagName !== 'BUTTON') zoom(2, ...at(e)); }; host.onwheel = e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0016), ...at(e)); };
  const [zi, zo] = host.lastChild.children; zi.onclick = () => zoom(1.5, ...mid()); zo.onclick = () => zoom(1 / 1.5, ...mid());
  const el = (t, a) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); sv.append(n); return n; };
  return { reset, go, get z() { return z; }, H,
    mark(m, c = '#ff2d75') { if (!m) return; const s = 1 / Math.max(z, .3);
      if (m.at) el('circle', { cx: m.at[0] * 1000, cy: m.at[1] * H, r: 30 * Math.max(1, s * .8), class: 'mk', stroke: c, 'stroke-width': 5 * s });
      if (m.path) { const p = m.path.map(q => [q[0] * 1000, q[1] * H]), l = el('path', { d: 'M' + p.map(q => q.join(' ')).join('L'), class: 'mk ln', stroke: c, 'stroke-width': 4 * s, pathLength: 1 }), e = p[p.length - 1]; l.style.strokeDasharray = 1; el('circle', { cx: e[0], cy: e[1], r: 9 * s, fill: c, class: 'dot' }); } },
    near: (a, u, v) => Math.hypot((a[0] - u) * 1000, (a[1] - v) * H) };
}
