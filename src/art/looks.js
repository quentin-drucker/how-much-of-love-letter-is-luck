// Four ways to make the same ten cards, all drawn in code: cut paper, block print, stained glass, embroidery.
// Each gives { face(v), back(), guide }, and paper also gives layers(v): the sheets of one card with their heights.
import '@fontsource/grenze-gotisch/700.css'; import '@fontsource/im-fell-double-pica/400.css'; import '@fontsource/im-fell-double-pica-sc/400.css'; import '@fontsource/metamorphous/400.css'; import '@fontsource/jacquard-24/400.css'; import '@fontsource/alegreya/500.css'; import '@fontsource/alegreya/600.css';
import { FIGURES, RULES, SHORT, FINE, frill } from './figures.js';
import { NAMES, COPIES } from '../engine/game.js';

export const W = 1000, H = 1397, CORNER = 50;
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, jit = a => (rnd() - .5) * 2 * a, start = v => { seed = 7 + v * 101; };
const make = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const svg = document.createElementNS('http://www.w3.org/2000/svg', 'path'), HEART = 'M0 34 C-14 18 -40 4 -36 -18 C-33 -38 -8 -40 0 -20 C8 -40 33 -38 36 -18 C40 4 14 18 0 34 Z';
const boxes = new Map(), paths = new Map(), shape = d => paths.get(d) ?? (paths.set(d, new Path2D(d)), paths.get(d));
const box = d => { if (boxes.has(d)) return boxes.get(d); svg.setAttribute('d', d); const L = svg.getTotalLength(), b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i <= 80; i++) { const p = svg.getPointAtLength(L * i / 80); b[0] = Math.min(b[0], p.x); b[1] = Math.min(b[1], p.y); b[2] = Math.max(b[2], p.x); b[3] = Math.max(b[3], p.y); } boxes.set(d, b); return b; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = a => '#' + a.map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join(''), shift = (h, k) => hex(rgb(h).map(x => x + k)), vivid = (h, k) => { const c = rgb(h), m = (c[0] + c[1] + c[2]) / 3; return hex(c.map(x => m + (x - m) * k)); };
// Paper tooth, kept to what is already painted
let noise = null;
function grain(g, w, h, amount, soft = 1) {
  if (!noise) { const [c, n] = make(1024, 1024), d = n.createImageData(1024, 1024); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 255; } n.putImageData(d, 0, 0); noise = c; }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'overlay'; g.globalAlpha = amount; const p = g.createPattern(noise, 'repeat'); p.setTransform(new DOMMatrix().scale(soft)); g.fillStyle = p; g.fillRect(0, 0, w, h); g.restore();
}
function text(g, t, x, y, font, color, align = 'center', max = 1e9) { g.font = font; const w = g.measureText(t).width; if (w > max) g.font = font.replace(/([\d.]+)px/, (_, n) => `${n * max / w}px`); g.fillStyle = color; g.textAlign = align; g.fillText(t, x, y); }
const rules = (g, v, y, step, font, color) => { const l = RULES[v], y0 = y + (3 - l.length) * step / 2; l.forEach((t, i) => text(g, t, 500, y0 + i * step, font, color)); };
const scallop = (cx, cy, r, n, a) => { const p = new Path2D(); for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; p.moveTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r); p.arc(cx + Math.cos(t) * r, cy + Math.sin(t) * r, a, 0, 7); } p.moveTo(cx + r, cy); p.arc(cx, cy, r, 0, 7); p.plain = n > 1; return p; };
const envelope = (g, draw) => { const p = (k, d) => draw(k, new Path2D(d), d); p('paper', 'M180 470 L820 470 L820 930 L180 930 Z'); p('paper2', 'M180 930 L440 690 L560 690 L820 930 Z'); p('paper3', 'M180 470 L820 470 L500 760 Z'); };
const size = b => Math.min(b[2] - b[0], b[3] - b[1]);

// ---------- Paper theater
const CREAM = '#fff3dc', PAPER = { gold: '#f3b64a', wood: '#8a4b3a', steel: '#8fb3c9', steel2: '#b9d2da', plume: '#e4573f', plume2: '#f58a5b', paper: CREAM, paper2: '#f2dfbd', wax: '#c8283c', leaf: '#4b8b57', leaf2: '#76ad68', fur: '#fff8ea', fur2: '#e8dfcf', dark: '#1a1833', lip: '#b8433f', white: '#fffaf0' };
function sheet(g, path, color, depth, dir = 1) {
  g.save(); if (depth) { g.shadowColor = 'rgba(8,10,36,.5)'; g.shadowBlur = depth * 2.1; g.shadowOffsetX = depth * .55 * dir; g.shadowOffsetY = depth; } g.fillStyle = color; g.fill(path); g.restore(); if (path.plain || !depth) return;
  g.save(); g.clip(path); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.34)'; g.translate(1, 1.6); g.stroke(path); g.restore();
}
const moved = (d, m) => { const p = new Path2D(); p.addPath(shape(d), m); return p; };
const SCENE = new DOMMatrix().translate(20, 150).scale(.96), FIGURE = new DOMMatrix().translate(20, 150).scale(.96).translate(500, 1000).scale(1.07).translate(-500, -1000);
const drawPaper = v => (g, levels) => { const { shapes, tint } = FIGURES[v]; for (const [l, m, d] of shapes) if (levels.includes(l)) { const s = size(box(d)); sheet(g, moved(d, l > 1 ? FIGURE : SCENE), tint[m] ?? PAPER[m], FINE.has(m) || s < 14 ? 0 : l === 0 ? 10 : Math.min(15, 3 + s * .07)); } };
// From the back of the little stage to the front, with heights in centimeters
const SHEETS = [
  [0, (g, v, draw) => { const F = FIGURES[v]; g.fillStyle = F.sky; g.fillRect(0, 0, W, H); if (F.night) { g.fillStyle = '#ffe9b8'; for (let i = 0; i < 46; i++) { g.beginPath(); g.arc(rnd() * W, 120 + rnd() * 560, 2 + rnd() * 3.6, 0, 7); g.fill(); } } draw(g, [0]); }],
  [.13, (g, v, draw) => draw(g, [1])],
  [.28, (g, v) => {
    const arch = (m, top) => { const p = new Path2D(), o = new Path2D(); p.moveTo(m, H + 90); p.lineTo(m, top + 170); p.bezierCurveTo(m, top + 40, W * .3, top, W / 2, top - 10); p.bezierCurveTo(W * .7, top, W - m, top + 40, W - m, top + 170); p.lineTo(W - m, H + 90); p.closePath(); o.rect(-60, -60, W + 120, H + 120); o.addPath(p); return o; };
    for (const [m, t, col] of [[62, 176, FIGURES[v].deep], [42, 140, FIGURES[v].accent], [22, 104, '#f3b64a']]) { g.save(); g.shadowColor = 'rgba(8,10,36,.55)'; g.shadowBlur = 24; g.shadowOffsetY = 12; g.fillStyle = col; g.fill(arch(m, t), 'evenodd'); g.restore(); }
  }],
  [.46, (g, v, draw) => draw(g, [2])], [.62, (g, v, draw) => draw(g, [3])], [.8, (g, v, draw) => draw(g, [4])],
  [.96, (g, v) => {
    const F = FIGURES[v], hill = (y, col, d) => { const p = new Path2D(), n = 7, w = (W + 80) / n; p.moveTo(-40, H + 40); p.lineTo(-40, y); for (let i = 0; i < n; i++) p.arc(-40 + w * (i + .5), y, w / 2, Math.PI, 0); p.lineTo(W + 40, H + 40); p.closePath(); sheet(g, p, col, d, -.4); };
    hill(1092, F.accent, 18); hill(1122, CREAM, 16); sheet(g, shape('M120 1022 L250 1022 L250 1138 L120 1138 L158 1080 Z M880 1022 L750 1022 L750 1138 L880 1138 L842 1080 Z'), F.deep, 10); sheet(g, shape('M210 990 L790 990 L790 1108 L210 1108 Z'), F.accent, 14);
    text(g, NAMES[v], 500, 1080, '700 104px "Grenze Gotisch"', CREAM, 'center', 540); rules(g, v, 1200, 58, '500 48px Alegreya', '#232a55');
    sheet(g, scallop(150, 150, 92, 14, 25), CREAM, 14); sheet(g, scallop(150, 150, 76, 1, 0), F.accent, 5); text(g, String(v), 150, 202, '700 160px "Grenze Gotisch"', CREAM);
  }]];
function paperSheet(v, i) { start(v * 9 + i); const [c, g] = make(); g.save(); g.beginPath(); g.roundRect(0, 0, W, H, CORNER); g.clip(); SHEETS[i][1](g, v, drawPaper(v)); g.restore(); if (!i) { grain(g, W, H, .16); grain(g, W, H, .1, 5); } else { g.globalCompositeOperation = 'source-atop'; const [t, k] = make(); k.drawImage(c, 0, 0); grain(k, W, H, .16); grain(k, W, H, .1, 5); g.drawImage(t, 0, 0); g.globalCompositeOperation = 'source-over'; } return c; }
function paperFace(v) { const [c, g] = make(); SHEETS.forEach((_, i) => g.drawImage(paperSheet(v, i), 0, 0)); return c; }
// One card's sheets, each cropped to what is on it
function paperLayers(v) {
  return SHEETS.map(([z], i) => { const c = paperSheet(v, i); if (!i) return { canvas: c, x: 0, y: 0, z }; const [s, q] = make(100, 140); q.drawImage(c, 0, 0, 100, 140); const d = q.getImageData(0, 0, 100, 140).data; let l = 100, t = 140, r = 0, b = 0; for (let y = 0; y < 140; y++) for (let x = 0; x < 100; x++) if (d[(y * 100 + x) * 4 + 3]) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
    const x = Math.max(0, l - 1) * 10, y = Math.floor(Math.max(0, t - 1) * H / 140), w = Math.min(W, (r + 2) * 10) - x, h = Math.min(H, Math.ceil((b + 2) * H / 140)) - y, [o, g] = make(w, h); g.drawImage(c, -x, -y); return { canvas: o, x, y, z }; });
}
function paperBack() {
  const [c, g] = make(); g.fillStyle = '#f3b64a'; g.fillRect(0, 0, W, H); const rows = ['#e4573f', '#c8283c', '#31457f', '#1b2a63'];
  rows.forEach((col, i) => { const p = new Path2D(), m = 44 + i * 44, r = 32; const w = W - 2 * m, h = H - 2 * m, nx = 10 - i, ny = 15 - i; p.rect(m, m, w, h); for (let k = 0; k <= nx; k++) for (const y of [m, H - m]) { p.moveTo(m + w * k / nx + r, y); p.arc(m + w * k / nx, y, r, 0, 7); } for (let k = 0; k <= ny; k++) for (const x of [m, W - m]) { p.moveTo(x + r, m + h * k / ny); p.arc(x, m + h * k / ny, r, 0, 7); } p.plain = true; sheet(g, p, col, 12); });
  g.fillStyle = '#ffe9b8'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(240 + rnd() * 520, 260 + rnd() * 880, 2 + rnd() * 3, 0, 7); g.fill(); }
  sheet(g, scallop(500, 700, 300, 1, 0), '#ffd98a', 14); envelope(g, (k, p) => sheet(g, p, { paper: '#f2dfbd', paper2: '#fff3dc', paper3: '#fff8e8' }[k], 11)); const h = new Path2D(); h.addPath(new Path2D(HEART), new DOMMatrix().translate(500, 750).scale(2.2)); sheet(g, h, '#c8283c', 9); grain(g, W, H, .16); return c;
}

// ---------- Block print
const INK = '#14264a', ROSE = '#e2496b', STOCK = '#eef0ea';
// Engraved lines that swell toward the shaded side
function hatch(g, path, b, { step = 11, bow = .0007, from = .1, to = .95, tilt = 0, color = INK, flip = false }) {
  g.save(); g.clip(path); g.fillStyle = color; const cx = (b[0] + b[2]) / 2, w = b[2] - b[0] || 1;
  for (let y = b[1] - 80; y < b[3] + 80; y += step) { const up = [], dn = []; for (let x = b[0] - 6; x <= b[2] + 6; x += 9) { let t = (x - b[0]) / w; if (flip) t = 1 - t; const k = from + (to - from) * Math.max(0, t) ** 1.5, th = step * .5 * Math.max(0, k) * (1 + jit(.09)), yy = y + bow * (x - cx) ** 2 + tilt * (x - cx); up.push([x, yy - th]); dn.push([x, yy + th]); } g.beginPath(); for (const [x, y] of up) g.lineTo(x, y); for (const [x, y] of dn.reverse()) g.lineTo(x, y); g.fill(); }
  g.restore();
}
function worn(g, n) { g.fillStyle = STOCK; for (let i = 0; i < n; i++) { g.globalAlpha = .25 + rnd() * .6; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, .5 + rnd() * 2.4, .4 + rnd() * 1.2, rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
const DARKNESS = [0, .1, .22, .32];
function printFace(v) {
  start(v); const [c, g] = make(), F = FIGURES[v], tone = DARKNESS[[1, 0, 2, 0, 0, 1, 3, 1, 0, 3][v]]; g.fillStyle = STOCK; g.fillRect(0, 0, W, H);
  g.save(); g.beginPath(); g.rect(56, 56, W - 112, 940); g.clip(); g.translate(50, 100); g.scale(.9, .9);
  const disc = F.shapes[0][2]; g.fillStyle = INK; g.fillRect(-60, -80, 1130, 1180); g.fillStyle = STOCK;
  g.strokeStyle = STOCK; g.lineCap = 'round'; for (let i = 0; i < 150; i++) { const a = i / 150 * Math.PI * 2 + jit(.006), r0 = 292 + (i % 2) * 22, r1 = r0 + 90 + (i % 5 === 0 ? 330 : i % 2 ? 60 : 170) + jit(25); g.beginPath(); g.lineWidth = 5.5; g.moveTo(500 + Math.cos(a) * r0, 365 + Math.sin(a) * r0); g.lineTo(500 + Math.cos(a) * (r0 + r1) / 2, 365 + Math.sin(a) * (r0 + r1) / 2); g.stroke(); g.lineWidth = 2.4; g.lineTo(500 + Math.cos(a) * r1, 365 + Math.sin(a) * r1); g.stroke(); }
  g.fill(shape(disc)); hatch(g, shape(disc), box(disc), { step: 26, bow: 0, from: .02, to: .3, color: ROSE });
  for (const [l, m, d] of F.shapes) {
    if (l === 0) continue; const p = shape(d), b = box(d), s = size(b), flip = l > 1 && b[0] + b[2] < 880, line = Math.max(2.5, Math.min(7, s * .11));
    const fill = (col, off) => { g.save(); if (off) g.translate(5, -4); g.fillStyle = col; g.fill(p); g.restore(); }, edge = () => { g.strokeStyle = INK; g.lineWidth = line; g.lineJoin = 'round'; g.stroke(p); }, cut = o => { fill(STOCK); if (s > 16) hatch(g, p, b, { flip, ...o }); edge(); };
    if (m === 'dark' || m === 'nose' || m === 'brow') { if (tone && m === 'dark' && s > 9) { g.strokeStyle = STOCK; g.lineWidth = 9; g.stroke(p); } fill(INK); } else if (m === 'white') fill(STOCK); else if (m === 'lip' || m === 'blush') { if (m === 'lip' || !tone) { g.globalAlpha = m === 'lip' ? 1 : .55; fill(ROSE); g.globalAlpha = 1; } }
    else if (m === 'stone') cut({ step: 27, bow: 0, from: .5, to: .84, flip: b[0] > 500 }); else if (m === 'stone2') cut({ step: 17, bow: 0, from: .35, to: .8, flip: b[0] > 500 }); else if (m === 'wood') { fill(INK); }
    else if (m === 'plume' || m === 'wax' || m === 'cloth' && l > 0) { fill(STOCK); fill(ROSE, s > 60); if (s > 60) hatch(g, p, b, { step: 15, bow: m === 'plume' ? .0016 : .0004, tilt: m === 'plume' ? -.35 : .2, from: -.05, to: .75, flip }); edge(); }
    else if (m === 'plume2') { fill(STOCK); hatch(g, p, b, { step: 12, bow: .0016, tilt: -.4, from: .05, to: .6, color: ROSE }); edge(); }
    else if (m === 'gold') cut({ step: 9, from: .2, to: .9 }); else if (m === 'cloth2') cut({ step: 13, bow: .0004, tilt: -.25, from: .3, to: .95 }); else if (m === 'cloth3') { fill(INK); if (s > 40) hatch(g, p, b, { step: 15, bow: .0006, from: .02, to: .4, color: STOCK, flip: !flip }); }
    else if (m === 'leaf') cut({ step: 10, bow: .002, from: .45, to: 1 }); else if (m === 'leaf2') cut({ step: 9, tilt: .4, from: .1, to: .8 });
    else if (m === 'paper' || m === 'fur') cut({ step: 14, bow: 0, from: -.3, to: .22 }); else if (m === 'paper2' || m === 'fur2') cut({ step: 14, bow: .001, tilt: -.19, from: .02, to: .42 });
    else if (m === 'skin') cut({ step: 9, bow: .0012, from: tone - .16, to: tone + .3 }); else if (m === 'skin2') cut({ step: 9, bow: .0012, from: tone + .15, to: tone + .5 });
    else if (m === 'hair' || m === 'hair2') { const pale = parseInt(F.tint.hair.slice(1, 3), 16) > 120 && v !== 4; if (pale) cut({ step: 11, bow: .003, tilt: .5, from: m === 'hair2' ? -.1 : .1, to: .6 }); else if (v === 4) { fill(STOCK); hatch(g, p, b, { step: 10, bow: .003, tilt: .5, from: .3, to: 1, flip }); edge(); } else { fill(INK); if (s > 30) hatch(g, p, b, { step: 14, bow: .004, tilt: .4, from: m === 'hair2' ? .4 : .02, to: .26, color: STOCK, flip: !flip }); } }
    else cut({ step: m === 'steel2' ? 10 : 13, from: -.12, to: 1.02, bow: .0009 });
  }
  g.restore();
  g.strokeStyle = INK; g.lineWidth = 12; g.strokeRect(50, 50, W - 100, 946); g.lineWidth = 3; g.strokeRect(34, 34, W - 68, H - 68);
  g.fillStyle = STOCK; g.fillRect(50, 50, 176, 196); g.strokeStyle = INK; g.lineWidth = 12; g.strokeRect(50, 50, 176, 196); text(g, String(v), 143, 208, '190px "IM Fell Double Pica"', ROSE); text(g, String(v), 138, 212, '190px "IM Fell Double Pica"', INK);
  const f = '156px "IM Fell Double Pica SC"'; text(g, NAMES[v], 504, 1134, f, ROSE, 'center', 640); const w = g.measureText(NAMES[v]).width; text(g, NAMES[v], 500, 1138, f, INK, 'center', 640); if (w < 560) for (const x of [130, 790]) { g.fillRect(x, 1086, 80, 5); g.fillRect(x, 1098, 80, 2); }
  rules(g, v, 1212, 56, '51px "IM Fell Double Pica"', INK); worn(g, 2600); grain(g, W, H, .1); return c;
}
function printBack() {
  const [c, g] = make(); g.fillStyle = STOCK; g.fillRect(0, 0, W, H); g.fillStyle = INK; g.fillRect(50, 50, W - 100, H - 100); const h = new Path2D(HEART), s = 104;
  for (let j = 0; j < 14; j++) for (let i = 0; i < 9; i++) { const x = 84 + i * s + (j % 2 ? 0 : s / 2), y = 104 + j * 92; if (x > W - 80 || y > H - 70 || Math.abs(x - 500) < 392 && Math.abs(y - 700) < 296) continue; const p = new Path2D(); p.addPath(h, new DOMMatrix().translate(x, y).scale(.78, (j % 2 ? -.78 : .78))); g.fillStyle = STOCK; g.fill(p); g.save(); g.translate(4, -3); hatch(g, p, [x - 30, y - 30, x + 30, y + 30], { step: 8, bow: 0, from: .35, to: 1, color: ROSE }); g.restore(); }
  g.fillStyle = INK; g.fillRect(150, 440, 700, 520); g.lineWidth = 8; envelope(g, (k, p, d) => { g.fillStyle = STOCK; g.fill(p); hatch(g, p, box(d), { step: 14, bow: 0, tilt: k === 'paper3' ? .12 : -.1, from: 0, to: k === 'paper3' ? .3 : .6 }); g.strokeStyle = INK; g.stroke(p); }); const q = new Path2D(); q.addPath(h, new DOMMatrix().translate(500, 750).scale(2.3)); g.fillStyle = STOCK; g.fill(q); g.save(); g.translate(5, -4); g.fillStyle = ROSE; g.fill(q); g.restore(); g.stroke(q);
  g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(34, 34, W - 68, H - 68); worn(g, 3600); grain(g, W, H, .1); return c;
}

// ---------- Stained glass
const GLASS = { gold: '#ffb52e', wood: '#a65a24', steel: '#5fb8dc', steel2: '#a9e2ee', dark: '#0d0a14', plume: '#e8263f', plume2: '#ff6a3c', paper: '#fff0c4', paper2: '#ffdf9a', wax: '#e0143c', leaf: '#1f9a4c', leaf2: '#6cc748', fur: '#fff6de', fur2: '#dcd2e6', lip: '#c21a38', white: '#fff6de' };
function pane(g, p, color, b, cuts = 0, vary = 58) {
  g.save(); g.clip(p); const [r0, g0, b0] = rgb(color); g.fillStyle = color; g.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
  const w = b[2] - b[0], h = b[3] - b[1]; for (let i = 0; i < 16; i++) { const x = b[0] + rnd() * w, y = b[1] + rnd() * h, r = 30 + rnd() * Math.max(w, h) * .35, k = jit(vary), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${[r0 + k, g0 + k, b0 + k].map(v => Math.max(0, Math.min(255, v | 0)))},.55)`); q.addColorStop(1, vary < 30 ? `rgba(${r0},${g0},${b0},0)` : 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(b[0], b[1], w, h); }
  g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 2; for (let i = 0; i < w * h / 9000; i++) { const x = b[0] + rnd() * w, y = b[1] + rnd() * h; g.beginPath(); g.arc(x, y, 3 + rnd() * 9, rnd() * 6, rnd() * 6); g.stroke(); }
  g.strokeStyle = '#0c0a10'; g.lineWidth = 9; for (let i = 1; i <= cuts; i++) { const y = b[1] + h * i / (cuts + 1) + jit(14); g.beginPath(); g.moveTo(b[0], y + jit(26)); g.lineTo(b[2], y + jit(26)); g.stroke(); } g.restore();
}
const lead = (g, p, w = 12) => { g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#0c0a10'; g.lineWidth = w; g.stroke(p); g.strokeStyle = 'rgba(150,150,172,.55)'; g.lineWidth = w * .2; g.stroke(p); };
function glassFace(v) {
  start(v); const [c, g] = make(), F = FIGURES[v], hue = m => F.tint[m] ? vivid(F.tint[m], /skin|nose|blush/.test(m) ? 1.15 : 1.6) : GLASS[m], sky = vivid(F.sky, F.night ? 1.9 : 1.5), accent = vivid(F.accent, 1.45); g.fillStyle = '#0c0a10'; g.fillRect(0, 0, W, H); const win = new Path2D('M62 1010 L62 470 C62 250 260 110 500 52 C740 110 938 250 938 470 L938 1010 Z');
  g.save(); g.clip(win); g.translate(30, 120); g.scale(.94, .94);
  pane(g, scallop(500, 365, 280, 1, 0), sky, [220, 85, 780, 645], 0, 34);
  const n = 22, cx = 500, cy = 365; for (let i = 0; i < n; i++) for (const [r0, r1, k] of [[270, 520, 0], [520, 1100, 1]]) { const a = (i + k * .5) / n * 6.2832, b = (i + 1 + k * .5) / n * 6.2832, at = (t, r) => [cx + Math.cos(t) * r, cy + Math.sin(t) * r], q4 = [at(a, r0), at(a, r1), at(b, r1), at(b, r0)], q = new Path2D('M' + q4.map(p => p.join(' ')).join(' L') + ' Z'); pane(g, q, shift(sky, [18, 44, 4, 30][(i * 3 + k) % 4]), [Math.min(...q4.map(p => p[0])), Math.min(...q4.map(p => p[1])), Math.max(...q4.map(p => p[0])), Math.max(...q4.map(p => p[1]))], 0, 34); lead(g, q, 10); }
  for (const [l, m, d] of F.shapes) {
    const p = shape(d), b = box(d), s = size(b); if (FINE.has(m)) { if (m !== 'blush') { g.fillStyle = m === 'nose' || m === 'brow' ? '#0c0a10' : GLASS[m]; g.fill(p); } continue; }
    pane(g, p, hue(m), b, m === 'stone' && b[3] - b[1] > 500 ? 5 : 0, /skin/.test(m) ? 26 : 58);
    if (!l) { g.save(); g.clip(p); for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 6.2832; lead(g, new Path2D(`M500 365 L${500 + Math.cos(a) * 280} ${365 + Math.sin(a) * 280}`), 8); } g.restore(); } lead(g, p, Math.max(3.5, Math.min(11, s * .13)));
  }
  g.restore(); lead(g, win, 22);
  for (const [d, col] of [['M62 420 L62 62 L440 62 C250 110 100 240 62 420 Z', vivid(F.deep, 1.7)], ['M938 420 L938 62 L560 62 C750 110 900 240 938 420 Z', vivid(F.deep, 1.7)], ['M62 1034 L938 1034 L938 1150 L62 1150 Z', shift(accent, -34)], ['M62 1170 L938 1170 L938 1340 L62 1340 Z', '#fff1cf']]) { const p = new Path2D(d); pane(g, p, col, box(d), 0, col === '#fff1cf' ? 14 : 34); lead(g, p, 14); }
  const ro = scallop(150, 150, 98, 1, 0); pane(g, ro, shift(accent, -34), [40, 40, 260, 260], 0, 34); lead(g, ro, 18); text(g, String(v), 148, 202, '148px Metamorphous', '#fff3c4', 'center', 130); const rr = new Path2D(); rr.addPath(new Path2D(HEART), new DOMMatrix().translate(850, 158).scale(1.7)); pane(g, rr, '#e0143c', [780, 80, 920, 230]); lead(g, rr, 11);
  text(g, NAMES[v], 500, 1121, '88px Metamorphous', '#fff3c4', 'center', 800); rules(g, v, 1222, 48, '600 44px Alegreya', '#1a1020'); return c;
}
function glassBack() {
  const [c, g] = make(); g.fillStyle = '#0c0a10'; g.fillRect(0, 0, W, H); const col = ['#1a3fae', '#c21a38', '#1f8a62', '#7a2aa8'], cx = 500, cy = 698;
  for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) { const x = 50 + i * 180, y = 50 + j * 185.3, p = new Path2D(`M${x + 90} ${y} L${x + 180} ${y + 92} L${x + 90} ${y + 185} L${x} ${y + 92} Z`), q = new Path2D(); q.rect(x, y, 180, 185); pane(g, q, col[2 + (i + j) % 2], [x, y, x + 180, y + 185]); lead(g, q, 10); pane(g, p, col[(i + j) % 2], [x, y, x + 180, y + 185]); lead(g, p, 10); }
  const disc = scallop(cx, cy, 392, 1, 0); pane(g, disc, '#1b2f8e', [108, 306, 892, 1090]); lead(g, disc, 20);
  for (const [n, r, a, cl] of [[12, 306, 70, '#ffb52e'], [12, 196, 46, '#e0143c']]) for (let i = 0; i < n; i++) { const t = i / n * 6.2832, x = cx + Math.cos(t) * r, y = cy + Math.sin(t) * r, p = scallop(x, y, a, 1, 0); pane(g, p, cl, [x - a, y - a, x + a, y + a]); lead(g, p, 11); }
  const h = new Path2D(); h.addPath(new Path2D(HEART), new DOMMatrix().translate(cx, cy).scale(3.3)); pane(g, h, '#ff3a56', [380, 560, 620, 820]); lead(g, h, 15); return c;
}

// ---------- Embroidery
const THREAD = { gold: '#d9a23a', wood: '#7a4a2c', steel: '#9fb0b8', steel2: '#cfd8d6', dark: '#1d1a2a', plume: '#c23b4e', plume2: '#e58a86', paper: '#f6ecd2', paper2: '#e6d3a6', wax: '#a8182c', leaf: '#4f7a4c', leaf2: '#8aa968', fur: '#f8f1e0', fur2: '#ddd2bd', lip: '#a8323c', white: '#f8f1e0' };
const LAY = { disc: .5, stone: 0, stone2: 1.57, gold: .4, wood: 1.57, steel: 1.5, steel2: .8, cloth: 1.35, cloth2: .5, cloth3: 1.9, plume: .7, plume2: .4, paper: -.18, paper2: .9, fur: 1.2, fur2: 1.7, skin: 1.45, skin2: .2, hair: 1.75, hair2: 1.4, leaf: .9, leaf2: .3 };
function linen(g, w, h, base, a = 13) { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 5) for (let x = 0; x < w; x += 5) { const over = (x / 5 + y / 5) % 2; g.fillStyle = shift(base, (over ? 8 : -10) + jit(a)); g.fillRect(x, y, over ? 5 : 4, over ? 4 : 5); } }
function stitch(g, x, y, a, l, w, color) { const dx = Math.cos(a) * l / 2, dy = Math.sin(a) * l / 2; g.lineCap = 'round'; for (const [o, c, k] of [[1.6, 'rgba(20,12,20,.35)', w + .8], [0, color, w], [-w * .22, 'rgba(255,255,255,.22)', w * .32]]) { g.strokeStyle = c; g.lineWidth = k; g.beginPath(); g.moveTo(x - dx + o * .5, y - dy + o); g.lineTo(x + dx + o * .5, y + dy + o); g.stroke(); } }
function sew(g, p, b, color, a = 1.2, l = 30, w = 5.2) { const ca = Math.cos(a), sa = Math.sin(a), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, r = Math.hypot(b[2] - b[0], b[3] - b[1]) / 2 + l; g.save(); g.fillStyle = shift(color, -38); g.fill(p); g.clip(p); for (let v = -r, row = 0; v < r; v += w * .84, row++) for (let u = -r + (row % 3) * l / 3; u < r; u += l * .94) { const x = cx + u * ca - v * sa, y = cy + u * sa + v * ca; if (x < b[0] - l || x > b[2] + l || y < b[1] - l || y > b[3] + l) continue; const t = (x - b[0]) / (b[2] - b[0] || 1); stitch(g, x, y, a + jit(.05), l, w, shift(color, 16 - 34 * t + jit(11))); } g.restore(); }
function along(g, d, color, l = 17, w = 6.5, m = null) { svg.setAttribute('d', d); const L = svg.getTotalLength(); for (let s = 0; s < L; s += l * .72) { const p = svg.getPointAtLength(s), q = svg.getPointAtLength(Math.min(L, s + 3)); if (Math.hypot(q.x - p.x, q.y - p.y) > 9) continue; stitch(g, p.x, p.y, Math.atan2(q.y - p.y, q.x - p.x) + .16, l, w, shift(color, jit(9))); } }
function vine(g, d, leaf, gap = 62) { along(g, d, '#5d7a4c', 16, 6); svg.setAttribute('d', d); const L = svg.getTotalLength(); let i = 0; for (let s = gap / 2; s < L - 10; s += gap, i++) { const p = svg.getPointAtLength(s), q = svg.getPointAtLength(s + 2), a = Math.atan2(q.y - p.y, q.x - p.x), side = i % 2 ? 1 : -1; if (i % 4 === 3) { for (let k = 0; k < 10; k++) stitch(g, p.x + Math.cos(k * .628) * 11, p.y + Math.sin(k * .628) * 11, k * .628, 17, 7, shift(leaf, jit(16))); stitch(g, p.x, p.y, 0, 5, 11, '#e2b04a'); } else for (let k = -3; k <= 3; k++) stitch(g, p.x + Math.cos(a + side * 1.05) * (15 + Math.abs(k)), p.y + Math.sin(a + side * 1.05) * (15 + Math.abs(k)), a + side * 1.05 + k * .13, 24, 4.4, shift('#7c9a62', jit(18) - k * 5)); } }
function clothFace(v) {
  start(v); const [c, g] = make(), F = FIGURES[v], accent = vivid(F.accent, .85); linen(g, W, H, '#e9e0cc'); const frame = 'M130 1000 L130 330 C130 180 300 120 500 120 C700 120 870 180 870 330 L870 1000 Z', fp = new Path2D(frame); g.save(); g.clip(fp);
  sew(g, fp, [130, 120, 870, 1000], vivid(F.sky, .8), 0, 38, 5.6); g.translate(70, 160); g.scale(.86, .86);
  if (F.night) for (let i = 0; i < 26; i++) { const x = rnd() * 1000, y = rnd() * 560; for (let k = 0; k < 4; k++) stitch(g, x, y, k * .785, 20, 3.4, '#f3e6c0'); }
  for (const [l, m, d] of F.shapes) { const p = shape(d), b = box(d), s = size(b), col = F.tint[m] ? vivid(F.tint[m], .85) : THREAD[m]; if (FINE.has(m) || s < 22) { if (m === 'blush') g.globalAlpha = .6; g.fillStyle = shift(col, m === 'nose' ? -30 : 0); g.fill(p); g.globalAlpha = 1; if (s > 14 || m === 'brow') { g.save(); g.clip(p); for (let y = b[1]; y < b[3]; y += 4) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(b[0], y, b[2] - b[0], 1.4); } g.restore(); } continue; }
    sew(g, p, b, col, LAY[m] ?? 1.2, Math.min(32, 12 + (b[2] - b[0]) * .2)); along(g, d, shift(col, l ? -62 : 26), l ? 14 : 20, Math.max(2.6, Math.min(4.6, s * .08))); } g.restore();
  along(g, frame, '#d9a23a', 20, 9.5); vine(g, 'M84 1010 C44 860 118 740 76 600 C44 470 104 380 74 270', accent); vine(g, 'M916 1010 C956 860 882 740 924 600 C956 470 896 380 926 270 C930 150 860 90 740 78 C640 66 560 88 470 70 C400 58 330 74 276 86', accent);
  const tag = new Path2D(), dark = shift(accent, -40); tag.roundRect(80, 1040, 840, 296, 10); g.save(); g.shadowColor = 'rgba(40,25,20,.5)'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.fillStyle = '#f8f2e2'; g.fill(tag); g.restore(); g.save(); g.clip(tag); g.globalAlpha = .5; for (let y = 1040; y < 1340; y += 4) { g.fillStyle = y % 8 ? '#f0e8d3' : '#fffaf0'; g.fillRect(80, y, 840, 2); } g.restore(); for (let x = 98; x < 912; x += 26) for (const y of [1054, 1322]) stitch(g, x, y, 0, 15, 4, dark); for (let y = 1066; y < 1316; y += 26) for (const x of [94, 906]) stitch(g, x, y, 1.57, 15, 4, dark);
  text(g, NAMES[v], 500, 1142, '112px "Jacquard 24"', dark, 'center', 760); rules(g, v, 1196, 50, '500 46px Alegreya', '#2b2028');
  sew(g, scallop(150, 158, 92, 1, 0), [58, 66, 242, 250], dark, .8, 28, 5.6); along(g, 'M242 158 C242 209 201 250 150 250 C99 250 58 209 58 158 C58 107 99 66 150 66 C201 66 242 107 242 158 Z', '#d9a23a', 18, 9); text(g, String(v), 150, 210, '172px "Jacquard 24"', '#f8f1e0'); return c;
}
function clothBack() {
  const [c, g] = make(); linen(g, W, H, '#8d2036', 9); const h = new Path2D(); h.addPath(new Path2D(HEART), new DOMMatrix().translate(500, 750).scale(2.4)); vine(g, 'M500 90 C250 60 60 200 90 420 C120 620 60 800 90 980 C100 1200 260 1330 500 1306 C740 1330 900 1200 910 980 C940 800 880 620 910 420 C940 200 750 60 500 90 Z', '#efc7b4', 66);
  envelope(g, (k, p, d) => { sew(g, p, box(d), { paper: '#d9c79c', paper2: '#e9dcba', paper3: '#f6ecd2' }[k], { paper: 1.57, paper2: 0, paper3: .74 }[k], 32, 5.6); along(g, d, '#b08a3c', 18, 7); }); sew(g, h, [410, 650, 590, 840], '#c2293f', .7, 26, 5.6); return c;
}

// ---------- What every card does, on one card
function guide({ bg, ink, soft, num, name, body, frame }) {
  start(3); const [c, g] = make(); bg(g); frame?.(g); text(g, 'What every card does', 500, 150, name(68), num, 'center', 760);
  for (let i = 0; i < 10; i++) { const v = 9 - i, y = 246 + i * 109; text(g, String(v), 128, y + 24, name(82), num); text(g, NAMES[v], 190, y, name(50), ink, 'left', 480); text(g, `${COPIES[v]} in the deck`, 884, y, body(35), soft, 'right'); text(g, SHORT[v], 190, y + 44, body(40), ink, 'left', 694); }
  grain(g, W, H, .08); return c;
}
const flat = col => g => { g.fillStyle = col; g.fillRect(0, 0, W, H); }, inset = (g, m, r) => { const p = new Path2D(); p.roundRect(m, m, W - 2 * m, H - 2 * m, r); return p; };
// The favor token of each look: wax or thread colors and a heart
const seal = (body, field, line, heart = line) => ({ body, draw(g, s, relief) { const c = s / 2; if (!relief) { g.fillStyle = field; g.beginPath(); g.arc(c, c, s * .48, 0, 7); g.fill(); } g.strokeStyle = line; g.lineWidth = s * .022; g.beginPath(); g.arc(c, c, s * .43, 0, 7); g.stroke(); g.translate(c, c); g.fillStyle = line; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832; g.beginPath(); g.arc(Math.cos(a) * s * .365, Math.sin(a) * s * .365, s * .017, 0, 7); g.fill(); } g.fillStyle = heart; g.scale(s / 150, s / 150); g.fill(shape(HEART)); g.setTransform(1, 0, 0, 1, 0, 0); } });
export const DRAWN = {
  paper: { face: paperFace, back: () => (start(1), paperBack()), layers: paperLayers, edge: CREAM, token: seal('#c8322a', '#e4573f', CREAM), guide: () => guide({ bg: flat('#e4573f'), frame: g => { sheet(g, inset(g, 26, 40), '#f3b64a', 10); sheet(g, inset(g, 48, 34), CREAM, 10); }, ink: '#232a55', soft: '#68608a', num: '#c43d28', name: n => `700 ${n}px "Grenze Gotisch"`, body: n => `500 ${n}px Alegreya` }) },
  print: { face: printFace, back: () => (start(1), printBack()), edge: STOCK, token: seal('#14264a', '#14264a', STOCK, ROSE), guide: () => guide({ bg: flat(STOCK), frame: g => { g.strokeStyle = INK; g.lineWidth = 10; g.strokeRect(46, 46, W - 92, H - 92); g.lineWidth = 3; g.strokeRect(30, 30, W - 60, H - 60); }, ink: INK, soft: '#4a5672', num: '#c42f52', name: n => `${n}px "IM Fell Double Pica SC"`, body: n => `${n}px "IM Fell Double Pica"` }) },
  glass: { face: glassFace, back: () => (start(1), glassBack()), edge: '#17151d', glow: true, token: seal('#3a1030', '#8e1030', '#ffb52e', '#ff4a62'), guide: () => guide({ bg: flat('#0c0a10'), frame: g => { const p = inset(g, 50, 20); pane(g, p, '#fff1cf', [50, 50, 950, 1347], 0, 12); lead(g, p, 18); }, ink: '#1a1020', soft: '#5a4a5c', num: '#a01230', name: n => `${n * .82}px Metamorphous`, body: n => `600 ${n}px Alegreya` }) },
  stitch: { face: clothFace, back: () => (start(1), clothBack()), edge: '#d9cdb4', token: seal('#8d2036', '#a8182c', '#efd9a0'), guide: () => guide({ bg: g => linen(g, W, H, '#f1e9d6', 6), frame: g => along(g, 'M50 50 L950 50 L950 1347 L50 1347 Z', '#a8182c', 24, 8), ink: '#2b2028', soft: '#6d5a58', num: '#8d1526', name: n => `${n * 1.08}px "Jacquard 24"`, body: n => `500 ${n}px Alegreya` }) },
};
export const fonts = () => Promise.all(['700 90px "Grenze Gotisch"', '90px "IM Fell Double Pica"', '90px "IM Fell Double Pica SC"', '90px Metamorphous', '90px "Jacquard 24"', '500 50px Alegreya', '600 50px Alegreya'].map(x => document.fonts.load(x)));
export { make, grain, linen, vine, jit, rnd, start, along, shift };
