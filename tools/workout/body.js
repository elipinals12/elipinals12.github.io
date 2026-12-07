// ===== body figure: front + back SVG, muscles highlightable =====
// shapes drawn for the figure's left half (x<60) and mirrored. 'c:' prefix = centered (no mirror).
const BODY_BASE = `
<circle cx="60" cy="16" r="11"/>
<path d="M54 25h12v12H54z"/>
<path class="m" d="M60 35 L48 37 Q37 39 32 46 Q29 52 30 60 L32 66 Q35 70 38 72 L39 92 L41 106 L39 118 Q40 122 46 123 L60 124 Z"/>
<path class="m" d="M31 50 Q26 56 25 66 L22 88 L29 90 L33 70 Z"/>
<path class="m" d="M22 88 L18 114 L24 116 L29 90 Z"/>
<ellipse class="m" cx="20" cy="121" rx="4" ry="6"/>
<path class="m" d="M39 118 L39 160 L42 172 L57 172 L59 160 L59 124 Z"/>
<path class="m" d="M42 172 L42 196 L45 226 L53 226 L56 196 L57 172 Z"/>
<path class="m" d="M45 226 L40 234 Q40 237 44 237 L56 237 L54 226 Z"/>`;

const BODY_FRONT = {
  neck_f:['<path d="M55 27 L60 29 L60 39 L54 37 Z"/>'],
  trap_u:['<path d="M54 35 L44 40 L53 41 Z"/>'],
  delt_f:['<ellipse cx="39" cy="47" rx="4.5" ry="7" transform="rotate(-25 39 47)"/>'],
  delt_s:['<ellipse cx="33" cy="50" rx="3.6" ry="7.5" transform="rotate(15 33 50)"/>'],
  chest_u:['<path d="M44 43 L59 41 L59 48 L42 51 Z"/>'],
  chest_m:['<path d="M42 51 L59 48 L59 56 L43 59 Z"/>'],
  chest_l:['<path d="M43 59 L59 56 L58 63 L47 64 Z"/>'],
  serratus:['<path d="M38 62 L43 63 L43 66 L39 66 Z M38.5 68 L43 68 L43 71 L39 71 Z M39 73 L43 73 L43 76 L39.5 76 Z"/>'],
  biceps:['<ellipse cx="30" cy="66" rx="3.6" ry="9" transform="rotate(12 30 66)"/>'],
  brach:['<ellipse cx="26.2" cy="76" rx="1.8" ry="5" transform="rotate(12 26 76)"/>'],
  fore_f:['<ellipse cx="23.5" cy="101" rx="3.4" ry="11" transform="rotate(12 23.5 101)"/>'],
  abs:['<rect x="52.5" y="66" width="6.8" height="9" rx="2"/><rect x="52.5" y="76.5" width="6.8" height="9" rx="2"/><rect x="52.5" y="87" width="6.8" height="10" rx="2"/>'],
  obl:['<path d="M44 66 L51 67 L51 98 L45 96 L43 82 Z"/>'],
  tva:['<path d="M51 99 L59.5 99 L59.5 112 L53 110 Z"/>'],
  hipflex:['<path d="M45 100 L50 104 L55 120 L48 119 Z"/>'],
  abd:['<path d="M40 104 L45 103 L45 122 L40 118 Z"/>'],
  quad:['<path d="M42 124 Q47 120 53 124 L54 160 Q48 168 43 160 Z"/>'],
  add:['<path d="M55 124 L59 125 L58.5 158 L55 150 Z"/>'],
  tib:['<ellipse cx="47" cy="195" rx="2.6" ry="16"/>'],
  feet:['<path d="M45.5 227 L41 234 L55 234 L53.5 227 Z"/>'],
};
const BODY_BACK = {
  neck_b:['<path d="M55 26 L60 26 L60 38 L54 37 Z"/>'],
  trap_u:['<path d="M60 35 L54 36 L42 42 L60 46 Z"/>'],
  trap_m:['<path d="M60 46 L46 44 L50 54 L60 58 Z"/>'],
  trap_l:['<path d="M60 58 L54 56 L56 78 L60 82 Z"/>'],
  delt_r:['<ellipse cx="38" cy="47" rx="5" ry="6.5" transform="rotate(20 38 47)"/>'],
  delt_s:['<ellipse cx="32.5" cy="51" rx="3" ry="7" transform="rotate(15 32.5 51)"/>'],
  cuff:['<ellipse cx="46" cy="55" rx="4.2" ry="3.6"/>'],
  rhomb:['<path d="M51 48 L55 52 L55 61 L52 58 Z"/>'],
  lats:['<path d="M39 60 L50 61 L55 64 L56 86 L45 92 L41 78 Z"/>'],
  erect:['<rect x="54.5" y="80" width="4.6" height="26" rx="2"/>'],
  triceps:['<ellipse cx="29.5" cy="67" rx="4" ry="10" transform="rotate(12 29.5 67)"/>'],
  fore_e:['<ellipse cx="23.5" cy="101" rx="3.4" ry="11" transform="rotate(12 23.5 101)"/>'],
  glute_m:['<path d="M41 102 L52 101 L52 108 L41 113 Z"/>'],
  glute:['<ellipse cx="51" cy="118" rx="8.5" ry="8.5"/>'],
  ham:['<path d="M43 130 Q49 126 56 130 L55 162 Q49 168 44 160 Z"/>'],
  add:['<path d="M56.5 130 L59 130 L58.5 155 L56.5 150 Z"/>'],
  gastro:['<ellipse cx="48.5" cy="188" rx="5.5" ry="12"/>'],
  soleus:['<ellipse cx="49" cy="207" rx="3.8" ry="8"/>'],
  feet:['<ellipse cx="49" cy="231" rx="4.5" ry="4"/>'],
};

// opts: {p:[], s:[], heat:{id:0..1}, color, click:true, h:px, views:'both'|'front'|'back'}
function bodySVG(opts={}){
  const acc = opts.color || 'var(--acc)';
  const p = new Set(opts.p||[]), s = new Set(opts.s||[]), heat = opts.heat;
  const fill = id => {
    if (heat) { const v = heat[id]||0; return v>0 ? `style="fill:${acc};fill-opacity:${(0.18+0.82*v).toFixed(2)}"` : ''; }
    if (p.has(id)) return `class="on" style="fill:${acc}"`;
    if (s.has(id)) return `class="on2" style="fill:${acc};fill-opacity:.4"`;
    return '';
  };
  const view = (map, dx, label) => {
    let g = `<g transform="translate(${dx},0)"><g class="base">${BODY_BASE}<g transform="translate(120,0) scale(-1,1)">${BODY_BASE}</g></g>`;
    for (const id in map) {
      const sh = map[id].join('');
      const f = fill(id);
      g += `<g class="mu" data-m="${id}" ${f}><title>${MUSCLES[id]?.n||id}</title>${sh}<g transform="translate(120,0) scale(-1,1)">${sh}</g></g>`;
    }
    return g + (opts.labels ? `<text x="60" y="250" class="vlab">${label}</text>` : '') + '</g>';
  };
  const v = opts.views || 'both';
  const parts = [], w = v==='both' ? 240 : 120;
  if (v!=='back') parts.push(view(BODY_FRONT, 0, 'front'));
  if (v!=='front') parts.push(view(BODY_BACK, v==='both'?120:0, 'back'));
  const h = opts.labels ? 256 : 242;
  return `<svg class="body${opts.click?' clickable':''}" viewBox="0 3 ${w} ${h-3}" ${opts.h?`style="height:${opts.h}px"`:''}>${parts.join('')}</svg>`;
}
