// Four ways to print the same Guard. Each look: { face, back, ground, light, ... } drawn entirely in code.
import { S, ORDER, RULE } from './guard.js';
export const W = 1000, H = 1397, R = 50;
const P = Object.fromEntries(Object.entries(S).filter(([, d]) => typeof d === 'string').map(([k, d]) => [k, new Path2D(d)]));
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, jit = a => (rnd() - .5) * 2 * a;
const make = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const probe = make(8, 8)[1], svg = document.createElementNS('http://www.w3.org/2000/svg', 'path');
const HEART = 'M0 34 C-14 18 -40 4 -36 -18 C-33 -38 -8 -40 0 -20 C8 -40 33 -38 36 -18 C40 4 14 18 0 34 Z';
const box = d => { svg.setAttribute('d', d); const L = svg.getTotalLength(), b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i <= 80; i++) { const p = svg.getPointAtLength(L * i / 80); b[0] = Math.min(b[0], p.x); b[1] = Math.min(b[1], p.y); b[2] = Math.max(b[2], p.x); b[3] = Math.max(b[3], p.y); } return b; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), css = a => `rgb(${a.map(x => Math.max(0, Math.min(255, x | 0)))})`, shift = (h, k) => css(rgb(h).map(x => x + k));
function grain(g, w, h, amount, soft = 1) { const [c, n] = make(w / soft | 0, h / soft | 0), d = n.createImageData(c.width, c.height); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + jit(127); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } n.putImageData(d, 0, 0); g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = amount; g.imageSmoothingEnabled = true; g.drawImage(c, 0, 0, w, h); g.restore(); }
const text = (g, t, x, y, font, color, align = 'center') => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(t, x, y); };
const scallop = (cx, cy, r, n, a) => { const p = new Path2D(); for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; p.moveTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r); p.arc(cx + Math.cos(t) * r, cy + Math.sin(t) * r, a, 0, 7); } p.moveTo(cx + r, cy); p.arc(cx, cy, r, 0, 7); p.plain = n > 1; return p; };
const envelope = (g, draw) => { const p = (k, d) => draw(k, new Path2D(d), d); p('paper', 'M180 470 L820 470 L820 930 L180 930 Z'); p('paper2', 'M180 930 L440 690 L560 690 L820 930 Z'); p('paper3', 'M180 470 L820 470 L500 760 Z'); };

// ---------- 1. Paper theater
const PAPER = { stone: '#26356b', gold: '#f3b64a', wood: '#8a4b3a', steel: '#8fb3c9', steel2: '#b9d2da', cloth: '#d8543f', dark: '#141b3d', plume: '#e4573f', plume2: '#f58a5b', paper: '#fff3dc', paper2: '#f2dfbd', wax: '#c8283c' };
function sheet(g, path, color, depth, dir = 1) { g.save(); g.shadowColor = 'rgba(8,10,36,.55)'; g.shadowBlur = depth * 2.1; g.shadowOffsetX = depth * .55 * dir; g.shadowOffsetY = depth; g.fillStyle = color; g.fill(path, 'nonzero'); g.restore(); if (path.plain) return; g.save(); g.clip(path); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.34)'; g.translate(1, 1.6); g.stroke(path); g.restore(); }
const hole = (inner) => { const p = new Path2D(); p.rect(-100, -100, W + 200, H + 200); p.addPath(inner); return p; };
function paperFace() {
  const [c, g] = make(); g.fillStyle = '#1b2a63'; g.fillRect(0, 0, W, H);
  const at = (k, col, d) => { const m = new DOMMatrix().translate(20, 150).scale(.96), p = new Path2D(); p.addPath(P[k], m); sheet(g, p, col, d); };
  g.fillStyle = '#ffe9b8'; for (let i = 0; i < 46; i++) { g.beginPath(); g.arc(rnd() * W, 120 + rnd() * 560, 2 + rnd() * 3.6, 0, 7); g.fill(); }
  at('moon', '#ffd98a', 10); for (const [k, m] of ORDER) at(k, PAPER[m], { stone: 16, steel2: 13, paper: 15, wax: 5, dark: 0, gold: 6, plume: 15 }[m] ?? 9);
  g.fillStyle = PAPER.dark; for (const [x, y] of S.holes) { g.beginPath(); g.arc(20 + x * .96, 150 + y * .96, 5.5, 0, 7); g.fill(); }
  // the tunnel of arches in front
  const arch = (m, top, s) => { const p = new Path2D(), n = 9; p.moveTo(m, H); p.lineTo(m, top + 170); p.bezierCurveTo(m, top + 40, W * .3, top, W / 2, top - 10); p.bezierCurveTo(W * .7, top, W - m, top + 40, W - m, top + 170); p.lineTo(W - m, H); p.closePath(); const o = new Path2D(); o.rect(-60, -60, W + 120, H + 120); o.addPath(p); return o; };
  for (const [m, t, col] of [[62, 176, '#31457f'], [42, 140, '#d9583f'], [22, 104, '#f3b64a']]) { g.save(); g.shadowColor = 'rgba(8,10,36,.6)'; g.shadowBlur = 24; g.shadowOffsetY = 12; g.fillStyle = col; g.fill(arch(m, t), 'evenodd'); g.restore(); }
  const hill = (y, a, col, d) => { const p = new Path2D(); p.moveTo(-40, H + 40); p.lineTo(-40, y); const n = 7, w = (W + 80) / n; for (let i = 0; i < n; i++) p.arc(-40 + w * (i + .5), y, w / 2, Math.PI, 0); p.lineTo(W + 40, H + 40); p.closePath(); sheet(g, p, col, d, -.4); };
  hill(1092, 0, '#d9583f', 18); hill(1122, 0, '#fff3dc', 16);
  const ban = new Path2D('M210 990 L790 990 L790 1108 L210 1108 Z'), tail = new Path2D('M120 1022 L250 1022 L250 1138 L120 1138 L158 1080 Z M880 1022 L750 1022 L750 1138 L880 1138 L842 1080 Z'); sheet(g, tail, '#b93a2e', 10); sheet(g, ban, '#e4573f', 14);
  text(g, 'Guard', 500, 1080, '700 104px "Grenze Gotisch"', '#fff3dc'); RULE.forEach((t, i) => text(g, t, 500, 1200 + i * 58, '500 48px Alegreya', '#232a55'));
  sheet(g, scallop(150, 150, 92, 14, 25), '#fff3dc', 14); sheet(g, scallop(150, 150, 76, 1, 0), '#e4573f', 5); text(g, '1', 150, 202, '700 160px "Grenze Gotisch"', '#fff3dc');
  grain(g, W, H, .16); grain(g, W, H, .1, 5); return c;
}
function paperBack() {
  const [c, g] = make(); g.fillStyle = '#f3b64a'; g.fillRect(0, 0, W, H); const rows = ['#e4573f', '#c8283c', '#31457f', '#1b2a63'];
  rows.forEach((col, i) => { const p = new Path2D(), m = 44 + i * 44, r = 32; const w = W - 2 * m, h = H - 2 * m, nx = 10 - i, ny = 15 - i; p.rect(m, m, w, h); for (let k = 0; k <= nx; k++) for (const y of [m, H - m]) { p.moveTo(m + w * k / nx + r, y); p.arc(m + w * k / nx, y, r, 0, 7); } for (let k = 0; k <= ny; k++) for (const x of [m, W - m]) { p.moveTo(x + r, m + h * k / ny); p.arc(x, m + h * k / ny, r, 0, 7); } p.plain = true; sheet(g, p, col, 12); });
  g.fillStyle = '#ffe9b8'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(240 + rnd() * 520, 260 + rnd() * 880, 2 + rnd() * 3, 0, 7); g.fill(); }
  sheet(g, scallop(500, 700, 300, 1, 0), '#ffd98a', 14); envelope(g, (k, p) => sheet(g, p, { paper: '#f2dfbd', paper2: '#fff3dc', paper3: '#fff8e8' }[k], 11)); const h = new Path2D(); h.addPath(new Path2D(HEART), new DOMMatrix().translate(500, 750).scale(2.2)); sheet(g, h, '#c8283c', 9); grain(g, W, H, .16); return c;
}

// ---------- 2. Block print
const INK = '#14264a', ROSE = '#e2496b', STOCK = '#eef0ea';
// Engraved lines that swell toward the shaded side
function hatch(g, path, b, { step = 11, bow = .0007, from = .1, to = .95, tilt = 0, color = INK, flip = false }) {
  g.save(); g.clip(path); g.fillStyle = color; const cx = (b[0] + b[2]) / 2, w = b[2] - b[0] || 1;
  for (let y = b[1] - 80; y < b[3] + 80; y += step) { const up = [], dn = []; for (let x = b[0] - 6; x <= b[2] + 6; x += 9) { let t = (x - b[0]) / w; if (flip) t = 1 - t; const k = from + (to - from) * Math.max(0, t) ** 1.5, th = step * .5 * Math.max(0, k) * (1 + jit(.09)), yy = y + bow * (x - cx) ** 2 + tilt * (x - cx); up.push([x, yy - th]); dn.push([x, yy + th]); } g.beginPath(); for (const [x, y] of up) g.lineTo(x, y); for (const [x, y] of dn.reverse()) g.lineTo(x, y); g.fill(); }
  g.restore();
}
function worn(g, n) { g.fillStyle = STOCK; for (let i = 0; i < n; i++) { g.globalAlpha = .25 + rnd() * .6; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, .5 + rnd() * 2.4, .4 + rnd() * 1.2, rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
function printFace() {
  const [c, g] = make(); g.fillStyle = STOCK; g.fillRect(0, 0, W, H); const k = .9, ox = 50, oy = 70;
  g.save(); g.beginPath(); g.rect(56, 56, W - 112, 940); g.clip(); g.translate(ox, oy + 30); g.scale(k, k);
  // second ink first, a hair out of register
  g.save(); g.translate(5, -4); g.fillStyle = ROSE; for (const s of ['moon', 'plume', 'seal', 'upperL', 'upperR', 'windowL', 'windowR', 'windowR2']) if (s !== 'moon') g.fill(P[s]); g.restore();
  // night sky: solid ink cut away in rays around the moon
  g.fillStyle = INK; const sky = new Path2D(); sky.rect(-60, -80, 1130, 1180); sky.addPath(P.moon); g.fill(sky, 'evenodd');
  g.save(); g.clip(sky, 'evenodd'); g.strokeStyle = STOCK; g.lineCap = 'round'; for (let i = 0; i < 150; i++) { const a = i / 150 * Math.PI * 2 + jit(.006), r0 = 292 + (i % 2) * 22, r1 = r0 + 90 + (i % 5 === 0 ? 330 : i % 2 ? 60 : 170) + jit(25); g.beginPath(); g.lineWidth = 5.5; g.moveTo(500 + Math.cos(a) * r0, 365 + Math.sin(a) * r0); g.lineTo(500 + Math.cos(a) * (r0 + r1) / 2, 365 + Math.sin(a) * (r0 + r1) / 2); g.stroke(); g.lineWidth = 2.4; g.lineTo(500 + Math.cos(a) * r1, 365 + Math.sin(a) * r1); g.stroke(); } g.restore();
  hatch(g, P.moon, [225, 90, 775, 640], { step: 26, bow: 0, from: .02, to: .3, color: ROSE });
  const cut = (s, o, back = STOCK) => { const p = P[s]; if (back) { g.fillStyle = back; g.fill(p); } if (o) hatch(g, p, box(S[s]), o); g.strokeStyle = INK; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke(p); };
  const solid = (s, col) => { g.save(); if (col === ROSE) g.translate(5, -4); g.fillStyle = col; g.fill(P[s]); g.restore(); };
  for (const [s, m] of ORDER) {
    if (m === 'stone') { cut(s, { step: 27, bow: 0, from: .5, to: .84, flip: s === 'towerR' }); }
    else if (s.startsWith('window') || m === 'wax') { g.fillStyle = STOCK; g.fill(P[s]); solid(s, ROSE); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(P[s]); }
    else if (m === 'plume' || m === 'cloth') { g.fillStyle = STOCK; g.fill(P[s]); solid(s, ROSE); hatch(g, P[s], box(S[s]), { step: 15, bow: m === 'plume' ? .0016 : .0004, tilt: m === 'plume' ? -.35 : .2, from: -.05, to: .75 }); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(P[s]); }
    else if (m === 'plume2') { g.fillStyle = STOCK; g.fill(P[s]); hatch(g, P[s], box(S[s]), { step: 12, bow: .0016, tilt: -.4, from: .05, to: .6, color: ROSE }); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(P[s]); }
    else if (m === 'dark' || m === 'wood') { g.fillStyle = INK; g.fill(P[s]); }
    else if (m === 'gold') cut(s, { step: 9, from: .3, to: .98 }); else if (m === 'paper') cut(s, null); else if (m === 'paper2') cut(s, { step: 14, bow: 0, tilt: -.19, from: .02, to: .3 });
    else cut(s, { step: m === 'steel2' ? 10 : 13, from: -.12, to: 1.02, bow: s === 'body' ? .0011 : .0009, flip: /L$/.test(s) && !/fist/.test(s) });
  }
  g.fillStyle = INK; for (const [x, y] of S.holes) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } g.restore();
  g.strokeStyle = INK; g.lineWidth = 12; g.strokeRect(50, 50, W - 100, 946); g.lineWidth = 3; g.strokeRect(34, 34, W - 68, H - 68);
  g.fillStyle = STOCK; g.fillRect(50, 50, 176, 196); g.strokeStyle = INK; g.lineWidth = 12; g.strokeRect(50, 50, 176, 196); text(g, '1', 143, 208, '190px "IM Fell Double Pica"', ROSE); text(g, '1', 138, 212, '190px "IM Fell Double Pica"', INK);
  text(g, 'Guard', 504, 1134, '156px "IM Fell Double Pica SC"', ROSE); text(g, 'Guard', 500, 1138, '156px "IM Fell Double Pica SC"', INK); g.fillStyle = INK; for (const x of [130, 790]) { g.fillRect(x, 1086, 80, 5); g.fillRect(x, 1098, 80, 2); }
  RULE.forEach((t, i) => text(g, t, 500, 1212 + i * 56, '51px "IM Fell Double Pica"', INK)); worn(g, 2600); grain(g, W, H, .1); return c;
}
function printBack() {
  const [c, g] = make(); g.fillStyle = STOCK; g.fillRect(0, 0, W, H); g.fillStyle = INK; g.fillRect(50, 50, W - 100, H - 100); const h = new Path2D(HEART), s = 104;
  for (let j = 0; j < 14; j++) for (let i = 0; i < 9; i++) { const x = 84 + i * s + (j % 2 ? 0 : s / 2), y = 104 + j * 92; if (x > W - 80 || y > H - 70 || Math.abs(x - 500) < 392 && Math.abs(y - 700) < 296) continue; const p = new Path2D(); p.addPath(h, new DOMMatrix().translate(x, y).scale(.78, (j % 2 ? -.78 : .78))); g.fillStyle = STOCK; g.fill(p); g.save(); g.translate(4, -3); hatch(g, p, [x - 30, y - 30, x + 30, y + 30], { step: 8, bow: 0, from: .35, to: 1, color: ROSE }); g.restore(); }
  g.fillStyle = INK; g.fillRect(150, 440, 700, 520); g.lineWidth = 8; envelope(g, (k, p, d) => { g.fillStyle = STOCK; g.fill(p); hatch(g, p, box(d), { step: 14, bow: 0, tilt: k === 'paper3' ? .12 : -.1, from: 0, to: k === 'paper3' ? .3 : .6 }); g.strokeStyle = INK; g.stroke(p); }); const q = new Path2D(); q.addPath(h, new DOMMatrix().translate(500, 750).scale(2.3)); g.fillStyle = STOCK; g.fill(q); g.save(); g.translate(5, -4); g.fillStyle = ROSE; g.fill(q); g.restore(); g.stroke(q);
  g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(34, 34, W - 68, H - 68); worn(g, 3600); grain(g, W, H, .1); return c;
}

// ---------- 3. Stained glass
const GLASS = { stone: '#3d2a72', gold: '#ffb52e', wood: '#a65a24', steel: '#5fb8dc', steel2: '#a9e2ee', cloth: '#d61f3c', dark: '#0d0a14', plume: '#e8263f', plume2: '#ff6a3c', paper: '#fff0c4', paper2: '#ffdf9a', wax: '#e0143c' };
function pane(g, p, color, b, cuts = 0, vary = 58) {
  g.save(); g.clip(p); const [r0, g0, b0] = rgb(color); g.fillStyle = color; g.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
  const w = b[2] - b[0], h = b[3] - b[1]; for (let i = 0; i < 16; i++) { const x = b[0] + rnd() * w, y = b[1] + rnd() * h, r = 30 + rnd() * Math.max(w, h) * .35, k = jit(vary), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${[r0 + k, g0 + k, b0 + k].map(v => Math.max(0, Math.min(255, v | 0)))},.55)`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(b[0], b[1], w, h); }
  g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 2; for (let i = 0; i < w * h / 9000; i++) { const x = b[0] + rnd() * w, y = b[1] + rnd() * h; g.beginPath(); g.arc(x, y, 3 + rnd() * 9, rnd() * 6, rnd() * 6); g.stroke(); }
  g.strokeStyle = '#0c0a10'; g.lineWidth = 9; for (let i = 1; i <= cuts; i++) { const y = b[1] + h * i / (cuts + 1) + jit(14); g.beginPath(); g.moveTo(b[0], y + jit(26)); g.lineTo(b[2], y + jit(26)); g.stroke(); } g.restore();
}
const lead = (g, p, w = 12) => { g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#0c0a10'; g.lineWidth = w; g.stroke(p); g.strokeStyle = 'rgba(150,150,172,.55)'; g.lineWidth = w * .2; g.stroke(p); };
function glassFace() {
  const [c, g] = make(); g.fillStyle = '#0c0a10'; g.fillRect(0, 0, W, H); const win = new Path2D('M62 1010 L62 470 C62 250 260 110 500 52 C740 110 938 250 938 470 L938 1010 Z');
  g.save(); g.clip(win); g.translate(30, 120); g.scale(.94, .94);
  const n = 22, cx = 500, cy = 365; for (let i = 0; i < n; i++) for (const [r0, r1, k] of [[270, 520, 0], [520, 1100, 1]]) { const a = (i + k * .5) / n * 6.2832, b = (i + 1 + k * .5) / n * 6.2832, q = new Path2D(`M${cx + Math.cos(a) * r0} ${cy + Math.sin(a) * r0} L${cx + Math.cos(a) * r1} ${cy + Math.sin(a) * r1} L${cx + Math.cos(b) * r1} ${cy + Math.sin(b) * r1} L${cx + Math.cos(b) * r0} ${cy + Math.sin(b) * r0} Z`); const xs = [a, b].flatMap(t => [cx + Math.cos(t) * r0, cx + Math.cos(t) * r1]), ys = [a, b].flatMap(t => [cy + Math.sin(t) * r0, cy + Math.sin(t) * r1]); pane(g, q, ['#1a3fae', '#2558d0', '#1b2f8e', '#3a3fb8'][(i * 3 + k) % 4], [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]); lead(g, q, 10); }
  pane(g, P.moon, '#ffd84f', [225, 90, 775, 640]); g.save(); g.clip(P.moon); for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 6.2832; lead(g, new Path2D(`M500 365 L${500 + Math.cos(a) * 280} ${365 + Math.sin(a) * 280}`), 8); } g.restore(); lead(g, P.moon, 13);
  for (const [s, m] of ORDER) { pane(g, P[s], GLASS[m], box(S[s]), m === 'stone' ? 5 : s === 'body' ? 2 : 0); lead(g, P[s], m === 'dark' ? 5 : 11); } lead(g, new Path2D('M500 590 L500 640 M500 800 L500 1000'), 9);
  g.fillStyle = '#0c0a10'; for (const [x, y] of S.holes) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } g.restore(); lead(g, win, 22);
  for (const [d, col] of [['M62 420 L62 62 L440 62 C250 110 100 240 62 420 Z', '#1f8a62'], ['M938 420 L938 62 L560 62 C750 110 900 240 938 420 Z', '#1f8a62'], ['M62 1034 L938 1034 L938 1150 L62 1150 Z', '#c21a38'], ['M62 1170 L938 1170 L938 1340 L62 1340 Z', '#fff1cf']]) { const p = new Path2D(d); pane(g, p, col, box(d), 0, col === '#fff1cf' ? 14 : 58); lead(g, p, 14); }
  const ro = scallop(150, 150, 98, 1, 0); pane(g, ro, '#c21a38', [40, 40, 260, 260]); lead(g, ro, 18); text(g, '1', 148, 202, '148px Metamorphous', '#fff3c4'); const rr = new Path2D(); rr.addPath(new Path2D(HEART), new DOMMatrix().translate(850, 158).scale(1.7)); pane(g, rr, '#e0143c', [780, 80, 920, 230]); lead(g, rr, 11);
  text(g, 'Guard', 500, 1121, '88px Metamorphous', '#fff3c4'); RULE.forEach((t, i) => text(g, t, 500, 1222 + i * 48, '600 44px Alegreya', '#1a1020')); return c;
}
function glassBack() {
  const [c, g] = make(); g.fillStyle = '#0c0a10'; g.fillRect(0, 0, W, H); const col = ['#1a3fae', '#c21a38', '#1f8a62', '#7a2aa8'], cx = 500, cy = 698;
  for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) { const x = 50 + i * 180, y = 50 + j * 185.3, p = new Path2D(`M${x + 90} ${y} L${x + 180} ${y + 92} L${x + 90} ${y + 185} L${x} ${y + 92} Z`), q = new Path2D(); q.rect(x, y, 180, 185); pane(g, q, col[2 + (i + j) % 2], [x, y, x + 180, y + 185]); lead(g, q, 10); pane(g, p, col[(i + j) % 2], [x, y, x + 180, y + 185]); lead(g, p, 10); }
  const disc = scallop(cx, cy, 392, 1, 0); pane(g, disc, '#1b2f8e', [108, 306, 892, 1090]); lead(g, disc, 20);
  for (const [n, r, a, cl] of [[12, 306, 70, '#ffb52e'], [12, 196, 46, '#e0143c']]) for (let i = 0; i < n; i++) { const t = i / n * 6.2832, x = cx + Math.cos(t) * r, y = cy + Math.sin(t) * r, p = scallop(x, y, a, 1, 0); pane(g, p, cl, [x - a, y - a, x + a, y + a]); lead(g, p, 11); }
  const h = new Path2D(); h.addPath(new Path2D(HEART), new DOMMatrix().translate(cx, cy).scale(3.3)); pane(g, h, '#ff3a56', [380, 560, 620, 820]); lead(g, h, 15); return c;
}

// ---------- 4. Embroidery
const THREAD = { stone: '#4b5f8f', gold: '#d9a23a', wood: '#7a4a2c', steel: '#9fb0b8', steel2: '#cfd8d6', cloth: '#b23a4a', dark: '#1d1a2a', plume: '#c23b4e', plume2: '#e58a86', paper: '#f6ecd2', paper2: '#e6d3a6', wax: '#a8182c' };
const ANGLE = { helm: 1.57, body: 1.45, moon: 0, letter: -.18, flap: .9, plume: .7, plume2: .4, pauldronL: 2.3, pauldronR: .8, lameL: .4, lameR: 2.7, upperL: 1.5, upperR: 1.6, foreL: .9, foreR: .5, towerL: 0, towerR: 0, brow: .3, shaft: 1.57, blade: .2 };
function linen(g, w, h, base, a = 13) { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 5) for (let x = 0; x < w; x += 5) { const over = (x / 5 + y / 5) % 2; g.fillStyle = shift(base, (over ? 8 : -10) + jit(a)); g.fillRect(x, y, over ? 5 : 4, over ? 4 : 5); } }
function stitch(g, x, y, a, l, w, color) { const dx = Math.cos(a) * l / 2, dy = Math.sin(a) * l / 2; g.lineCap = 'round'; for (const [o, c, k] of [[1.6, 'rgba(20,12,20,.35)', w + .8], [0, color, w], [-w * .22, 'rgba(255,255,255,.22)', w * .32]]) { g.strokeStyle = c; g.lineWidth = k; g.beginPath(); g.moveTo(x - dx + o * .5, y - dy + o); g.lineTo(x + dx + o * .5, y + dy + o); g.stroke(); } }
function sew(g, p, b, color, a = 1.2, l = 30, w = 5.2) { const ca = Math.cos(a), sa = Math.sin(a), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, r = Math.hypot(b[2] - b[0], b[3] - b[1]) / 2 + l; g.save(); g.fillStyle = shift(color, -38); g.fill(p); g.clip(p); for (let v = -r, row = 0; v < r; v += w * .84, row++) for (let u = -r + (row % 3) * l / 3; u < r; u += l * .94) { const x = cx + u * ca - v * sa, y = cy + u * sa + v * ca; if (x < b[0] - l || x > b[2] + l || y < b[1] - l || y > b[3] + l) continue; const t = (x - b[0]) / (b[2] - b[0] || 1); stitch(g, x, y, a + jit(.05), l, w, shift(color, 16 - 34 * t + jit(11))); } g.restore(); }
function along(g, d, color, l = 17, w = 6.5, m = null) { svg.setAttribute('d', d); const L = svg.getTotalLength(); for (let s = 0; s < L; s += l * .72) { const p = svg.getPointAtLength(s), q = svg.getPointAtLength(Math.min(L, s + 3)); if (Math.hypot(q.x - p.x, q.y - p.y) > 9) continue; stitch(g, p.x, p.y, Math.atan2(q.y - p.y, q.x - p.x) + .16, l, w, shift(color, jit(9))); } }
function vine(g, d, leaf, gap = 62) { along(g, d, '#5d7a4c', 16, 6); svg.setAttribute('d', d); const L = svg.getTotalLength(); let i = 0; for (let s = gap / 2; s < L - 10; s += gap, i++) { const p = svg.getPointAtLength(s), q = svg.getPointAtLength(s + 2), a = Math.atan2(q.y - p.y, q.x - p.x), side = i % 2 ? 1 : -1; if (i % 4 === 3) { for (let k = 0; k < 10; k++) stitch(g, p.x + Math.cos(k * .628) * 11, p.y + Math.sin(k * .628) * 11, k * .628, 17, 7, shift(leaf, jit(16))); stitch(g, p.x, p.y, 0, 5, 11, '#e2b04a'); } else for (let k = -3; k <= 3; k++) stitch(g, p.x + Math.cos(a + side * 1.05) * (15 + Math.abs(k)), p.y + Math.sin(a + side * 1.05) * (15 + Math.abs(k)), a + side * 1.05 + k * .13, 24, 4.4, shift('#7c9a62', jit(18) - k * 5)); } }
function clothFace() {
  const [c, g] = make(); linen(g, W, H, '#e9e0cc'); g.save(); const frame = 'M130 1000 L130 330 C130 180 300 120 500 120 C700 120 870 180 870 330 L870 1000 Z', fp = new Path2D(frame); g.save(); g.clip(fp);
  sew(g, fp, [130, 120, 870, 1000], '#24365e', 0, 38, 5.6); g.translate(70, 160); g.scale(.86, .86);
  for (let i = 0; i < 26; i++) { const x = rnd() * 1000, y = rnd() * 560; for (let k = 0; k < 4; k++) stitch(g, x, y, k * .785, 20, 3.4, '#f3e6c0'); }
  sew(g, P.moon, [225, 90, 775, 640], '#e9c76c', .5, 34, 5.6); along(g, S.moon, '#f6e2a4', 20, 8);
  for (const [s, m] of ORDER) { const b = box(S[s]); sew(g, P[s], b, THREAD[m], ANGLE[s] ?? 1.2, Math.min(32, 12 + (b[2] - b[0]) * .2)); if (m !== 'dark') along(g, S[s], shift2(THREAD[m], -62), 14, 4.6); } for (const [x, y] of S.holes) stitch(g, x, y, 0, 4, 9, '#1d1a2a'); g.restore();
  along(g, frame, '#d9a23a', 20, 9.5); vine(g, 'M84 1010 C44 860 118 740 76 600 C44 470 104 380 74 270', '#c23b4e'); vine(g, 'M916 1010 C956 860 882 740 924 600 C956 470 896 380 926 270 C930 150 860 90 740 78 C640 66 560 88 470 70 C400 58 330 74 276 86', '#c23b4e'); g.restore();
  const tag = new Path2D(); tag.roundRect(80, 1040, 840, 296, 10); g.save(); g.shadowColor = 'rgba(40,25,20,.5)'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.fillStyle = '#f8f2e2'; g.fill(tag); g.restore(); g.save(); g.clip(tag); g.globalAlpha = .5; for (let y = 1040; y < 1340; y += 4) { g.fillStyle = y % 8 ? '#f0e8d3' : '#fffaf0'; g.fillRect(80, y, 840, 2); } g.restore(); for (let x = 98; x < 912; x += 26) for (const y of [1054, 1322]) stitch(g, x, y, 0, 15, 4, '#a8182c'); for (let y = 1066; y < 1316; y += 26) for (const x of [94, 906]) stitch(g, x, y, 1.57, 15, 4, '#a8182c');
  text(g, 'Guard', 500, 1142, '112px "Jacquard 24"', '#8d1526'); RULE.forEach((t, i) => text(g, t, 500, 1196 + i * 50, '500 46px Alegreya', '#2b2028'));
  sew(g, scallop(150, 158, 92, 1, 0), [58, 66, 242, 250], '#a8182c', .8, 28, 5.6); along(g, 'M242 158 C242 209 201 250 150 250 C99 250 58 209 58 158 C58 107 99 66 150 66 C201 66 242 107 242 158 Z', '#d9a23a', 18, 9); const one = 'M126 128 L166 100 L166 214 L186 214 L186 228 L122 228 L122 214 L142 214 L142 136 L130 142 Z'; sew(g, new Path2D(one), box(one), '#f6ecd2', 0, 22, 5); return c;
}
const shift2 = (h, k) => '#' + rgb(h).map(x => Math.max(0, Math.min(255, x + k)).toString(16).padStart(2, '0')).join('');
function clothBack() {
  const [c, g] = make(); linen(g, W, H, '#8d2036', 9); const h = new Path2D(); h.addPath(new Path2D(HEART), new DOMMatrix().translate(500, 750).scale(2.4)); vine(g, 'M500 90 C250 60 60 200 90 420 C120 620 60 800 90 980 C100 1200 260 1330 500 1306 C740 1330 900 1200 910 980 C940 800 880 620 910 420 C940 200 750 60 500 90 Z', '#efc7b4', 66);
  envelope(g, (k, p, d) => { sew(g, p, box(d), { paper: '#d9c79c', paper2: '#e9dcba', paper3: '#f6ecd2' }[k], { paper: 1.57, paper2: 0, paper3: .74 }[k], 32, 5.6); along(g, d, '#b08a3c', 18, 7); }); sew(g, h, [410, 650, 590, 840], '#c2293f', .7, 26, 5.6); g.save(); g.restore(); return c;
}

export const LOOKS = {
  paper: { name: 'Paper theater', line: 'Layers of cut paper, like a tiny stage', face: paperFace, back: paperBack }, print: { name: 'Block print', line: 'Two inks pressed from a carved block', face: printFace, back: printBack },
  glass: { name: 'Stained glass', line: 'Leaded panes, lit from behind', face: glassFace, back: glassBack }, stitch: { name: 'Embroidery', line: 'Thread on linen, stitch by stitch', face: clothFace, back: clothBack } };
export { make, grain, linen, vine, jit, rnd, hatch, pane, lead, sheet, scallop, shift, along };
