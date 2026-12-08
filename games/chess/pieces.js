// piece sets: shape styles × color palettes, all drawn as inline SVG (45×45)
(function () {
  'use strict';
  const BASE = 'M10.5 39.5h24a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1h-24a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1z';

  // each shape fn gets c = {f: fill, s: stroke, d: detail, w: strokeWidth}
  const P = (d, c, extra) => `<path d="${d}" fill="${c.f}" stroke="${c.s}" stroke-width="${c.w}" stroke-linejoin="round" stroke-linecap="round" ${extra || ''}/>`;
  const L = (d, c, w) => `<path d="${d}" fill="none" stroke="${c.d}" stroke-width="${w || c.w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const C = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.f}" stroke="${c.s}" stroke-width="${c.w}"/>`;
  const DOT = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.d}"/>`;

  const classic = {
    p: c => P('M22.5 9.5c-2.4 0-4.3 1.9-4.3 4.3 0 1 .3 1.9.9 2.6-2.1 1.2-3.5 3.4-3.5 6 0 2.1 1 4 2.5 5.2-3.6 1.4-7.6 4.6-7.6 8h24c0-3.4-4-6.6-7.6-8 1.5-1.2 2.5-3.1 2.5-5.2 0-2.6-1.4-4.8-3.5-6 .6-.7.9-1.6.9-2.6 0-2.4-1.9-4.3-4.3-4.3z', c) + P(BASE, c),
    r: c => P('M12 35.5l2-4h17l2 4z', c) + P('M14.5 31.5v-13h16v13z', c) + P('M11.5 14.5V9h4v2.5h4.5V9h5v2.5h4.5V9h4v5.5l-3 4h-16z', c) + L('M14.5 18.5h16M14.5 31.5h16', c) + P(BASE, c),
    n: c => P('M14 35.5c0-5 2.5-8.5 6.5-11.5l-.6-2.3c-2.2 1.9-4.8 3.6-7.1 4.6-1.9.8-3.8-.2-4.1-1.9-.2-1.2.4-2.4 1.6-3.7 3-3.3 5-7.2 8.2-9.8l-.4-4.4 3.2 2.6 1.9-3.3 1.7 3.6c5.5 1.6 9.5 6.8 9.5 14.4 0 4.6-.6 8.4-1.4 11.7z', c)
      + DOT(17.2, 15.6, 1.3, c) + DOT(10.6, 23.4, .9, c) + L('M25.8 11.8c3.4 2.6 5 7 5 12.2', c, c.w * .8) + P(BASE, c),
    b: c => P('M15 35.5l1.6-4.5h11.8l1.6 4.5z', c) + P('M22.5 8c-1.5 0-2.6 1.2-2.6 2.6 0 .8.3 1.5.9 2-4.6 2.7-7.6 6.8-7.6 11.3 0 2.9 1.3 5.1 3.4 7.1h11.8c2.1-2 3.4-4.2 3.4-7.1 0-4.5-3-8.6-7.6-11.3.6-.5.9-1.2.9-2 0-1.4-1.1-2.6-2.6-2.6z', c)
      + L('M25.8 17.2l-4.3 5.6M17 27h11', c) + P(BASE, c),
    q: c => P('M12.5 35.5l2.8-6.2L10 15l6.6 10.4 1-13.2 4.9 12.7 4.9-12.7 1 13.2L35 15l-5.3 14.3 2.8 6.2z', c)
      + C(10, 13.2, 2.3, c) + C(17.5, 10.6, 2.3, c) + C(22.5, 9.4, 2.3, c) + C(27.5, 10.6, 2.3, c) + C(35, 13.2, 2.3, c)
      + L('M15.3 29.3h14.4M14 32.5h17', c) + P(BASE, c),
    k: c => P('M12.5 35.5l2.6-6.4c-4.5-2.6-7-6.7-5.8-10.4 1.1-3.3 5-4.4 8.1-2.4 2.2 1.4 4 3.8 5.1 6.2 1.1-2.4 2.9-4.8 5.1-6.2 3.1-2 7-.9 8.1 2.4 1.2 3.7-1.3 7.8-5.8 10.4l2.6 6.4z', c)
      + P('M22.5 22.9c-1.7-2.6-2.4-5.3 0-7.6 2.4 2.3 1.7 5 0 7.6z', c)
      + `<path d="M22.5 5v9M18.7 8.8h7.6" stroke="${c.s}" stroke-width="${c.w * 1.6}" stroke-linecap="round"/>`
      + L('M15.1 29.1h14.8M14 32.4h17', c) + P(BASE, c),
  };

  // geometric minimal
  const geo = {
    p: c => C(22.5, 15, 5.5, c) + P('M16 37l3.5-14h6L29 37z', c),
    r: c => P('M13 37V11h5v4h3v-4h3v4h3v-4h5v26z', c) + L('M17 23h11', c),
    n: c => P('M15 37V22l10-12 3 3 4 0-2 6-5 3 5 15z', c) + DOT(24.5, 15.5, 1.5, c),
    b: c => P('M22.5 8C29 14 31 20 31 25a8.5 8.5 0 0 1-17 0c0-5 2-11 8.5-17z', c) + P('M17 37l2.5-5h6l2.5 5z', c) + L('M25.5 18l-5 6', c),
    q: c => P('M12 37l2-22 5 8 3.5-12 3.5 12 5-8 2 22z', c) + L('M14.5 31h16', c),
    k: c => P('M13 37V20h19v17z', c) + `<path d="M22.5 6v12M17 11.5h11" stroke="${c.s}" stroke-width="${c.w * 2}" stroke-linecap="square"/>` + L('M13 30h19', c),
  };

  // outline: line art, minimal fill
  const outline = {};
  for (const k in classic) outline[k] = c => classic[k]({ f: c.f, s: c.s, d: c.s, w: c.w * 1.25 });

  // letters on discs
  const letters = {};
  for (const k of 'prnbqk') letters[k] = c => C(22.5, 22.5, 18, c) + `<text x="22.5" y="23.5" text-anchor="middle" dominant-baseline="middle" font-family="system-ui,Segoe UI,Roboto,Helvetica,Arial,sans-serif" font-weight="800" font-size="21" fill="${c.d}">${k === 'p' ? '' : k.toUpperCase()}</text>` + (k === 'p' ? DOT(22.5, 22.5, 5, c) : '');

  // unicode glyphs (font dependent)
  const G = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  const glyph = {};
  for (const k of 'prnbqk') glyph[k] = c => `<text x="22.5" y="25" text-anchor="middle" dominant-baseline="middle" font-family="'DejaVu Sans','Segoe UI Symbol','Noto Sans Symbols 2','Apple Symbols',serif" font-size="40" fill="${c.f}" stroke="${c.s}" stroke-width="${c.w}" paint-order="stroke" stroke-linejoin="round">${G[k]}︎</text>`;

  // chunky: classic shapes, thick strokes + soft shading
  const chunky = {};
  for (const k in classic) chunky[k] = c => classic[k]({ ...c, w: c.w * 2 });

  const STYLES = {
    classic: { name: 'Classic', set: classic, w: 1.5 },
    chunky: { name: 'Chunky', set: chunky, w: 1.5 },
    outline: { name: 'Line', set: outline, w: 1.5 },
    geo: { name: 'Geometric', set: geo, w: 1.5 },
    letters: { name: 'Letters', set: letters, w: 1.2 },
    glyph: { name: 'Glyph', set: glyph, w: 1.2 },
  };

  // palettes: [white {f,s,d}, black {f,s,d}]
  const PALETTES = {
    crisp: { name: 'Crisp', w: ['#f7f7ff', '#15151f', '#15151f'], b: ['#1c1c28', '#0a0a10', '#c9c9e8'] },
    frost: { name: 'Frost', w: ['#eaf4ff', '#1d2b4a', '#1d2b4a'], b: ['#3b2a6b', '#150c33', '#cdb8ff'] },
    neon: { name: 'Neon', w: ['#0d1b2a', '#5ef0ff', '#5ef0ff'], b: ['#1a0d2a', '#ff5ef0', '#ff5ef0'] },
    ivory: { name: 'Ivory & Ebony', w: ['#fff6e0', '#3a2a14', '#3a2a14'], b: ['#2a1d12', '#120a04', '#e0c79a'] },
    gold: { name: 'Gold & Silver', w: ['#ffd76a', '#5a3d00', '#5a3d00'], b: ['#c9d1dc', '#2c3440', '#2c3440'] },
    candy: { name: 'Candy', w: ['#ffd1e8', '#7a1747', '#7a1747'], b: ['#9be7ff', '#0b4a63', '#0b4a63'] },
    fire: { name: 'Fire & Ice', w: ['#ff8a5c', '#5a1400', '#5a1400'], b: ['#6ac8ff', '#062a4a', '#062a4a'] },
    mint: { name: 'Mint & Plum', w: ['#b8ffd9', '#0c4a2c', '#0c4a2c'], b: ['#5b2a6e', '#240833', '#f0c8ff'] },
    mono: { name: 'Ghost', w: ['#ffffff', '#ffffff', '#888'], b: ['#000000', '#000000', '#777'] },
    royal: { name: 'Royal', w: ['#f2e9ff', '#4b2b8a', '#4b2b8a'], b: ['#1f3a8a', '#0a1640', '#ffd76a'] },
    lime: { name: 'Lime & Coal', w: ['#d8ff5c', '#2a3a00', '#2a3a00'], b: ['#2b2b2b', '#000', '#d8ff5c'] },
  };

  const cache = {};
  function pieceSVG(style, palette, piece) {
    const key = style + palette + piece;
    if (cache[key]) return cache[key];
    const st = STYLES[style] || STYLES.classic, pal = PALETTES[palette] || PALETTES.crisp;
    const white = piece === piece.toUpperCase();
    const [f, s, d] = white ? pal.w : pal.b;
    const inner = st.set[piece.toLowerCase()]({ f, s, d, w: st.w });
    return (cache[key] = `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`);
  }

  window.PIECES = { STYLES, PALETTES, pieceSVG };
})();
