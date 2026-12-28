// What the cards lie on in each look, and the light over it.
import * as THREE from 'three';
import { make, grain, linen, vine, jit, rnd, start, along, shift } from '../art/looks.js';

// Light, the ring around whoever's turn it is, and the thread to the player they choose
export const SETTING = {
  paper: { bg: '#f3b64a', sun: ['#ffe8c4', 1.85], air: ['#d2d8ff', 1.05], env: .25, glow: '#ffd36b', cord: ['#f58a5b', '#a83a1c'] },
  print: { bg: '#d9d0b8', sun: ['#fff8ec', 1.45], air: ['#ffffff', .95], env: .3, glow: '#eef0ea', cord: ['#e2496b', '#8f1f3b'] },
  glass: { bg: '#08070c', sun: ['#ffcf90', .8], air: ['#8c8cff', .5], env: .2, glow: '#ffb52e', cord: ['#ffb52e', '#c97a10'] },
  stitch: { bg: '#343a4d', sun: ['#ffeedb', 1.8], air: ['#fff4ea', .95], env: .2, glow: '#a8182c', cord: ['#c23b4e', '#6d1020'] },
  velvet: { bg: '#0d2524', sun: ['#ffedd2', 1.7], air: ['#fff6ea', 1.15], env: .4, glow: '#f3cd78', cord: ['#f1c768', '#a8751f'] } };
export const groundOf = id => GROUND[id] ? id : 'velvet';
// size: the cloth in centimeters, and where its middle pile lies
export function ground(id, r, size, face) { const g = new THREE.Group(); start(5); GROUND[id](g, r, size, face); return g; }
const tex = (c, r, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = r.capabilities.getMaxAnisotropy(); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
const floor = (map, w, h, y, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 1, envMapIntensity: .15, ...o })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; return m; };
function slab(w, h, r, d) { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0); s.lineTo(w / 2, h / 2 - r); s.absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2); s.lineTo(-w / 2 + r, h / 2); s.absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI); s.lineTo(-w / 2, -h / 2 + r); s.absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5);
  const body = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 }); body.translate(0, 0, -d / 2); const top = new THREE.ShapeGeometry(s, 8), p = top.attributes.position, uv = top.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return [body, top]; }

const GROUND = {
  paper(scene, r, { w, h }) {
    const [c, g] = make(1024, 1024); g.fillStyle = '#22347a'; g.fillRect(0, 0, 1024, 1024); grain(g, 1024, 1024, .2); grain(g, 1024, 1024, .12, 6); scene.add(floor(tex(c, r, [4, 4]), 260, 260, 0));
    const card = col => new THREE.MeshStandardMaterial({ color: col, roughness: 1, envMapIntensity: .15 });
    // Cut clouds stacked around the edge, each sheet lifted on the last
    const cloud = (n, rad, wob) => { const s = new THREE.Shape(); s.moveTo(-120, -120); s.lineTo(120, -120); s.lineTo(120, 120); s.lineTo(-120, 120); s.closePath(); const h = new THREE.Path(), pts = []; for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, P = a => [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .62 * rad[0], Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .62 * rad[1]], A = P(a0), B = P(a1), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, d = Math.hypot(B[0] - A[0], B[1] - A[1]) / 2, base = Math.atan2(A[1] - my, A[0] - mx); for (let k = 0; k < 14; k++) { const t = base - k / 14 * Math.PI; pts.push(new THREE.Vector2(mx + Math.cos(t) * d * 1, my + Math.sin(t) * d * wob)); } } h.setFromPoints(pts); s.holes.push(h); return new THREE.ExtrudeGeometry(s, { depth: .35, bevelEnabled: false, curveSegments: 6 }); };
    [[30, 0, '#31457f'], [26, 3, '#c8283c'], [23, 6, '#e4573f'], [20, 9.5, '#f58a5b'], [17, 14, '#f3b64a']].map(([n, d, col]) => [n, [w / 2 + 3 + d, h / 2 + 4 + d * .9], col]).forEach(([n, rad, col], i) => { const m = new THREE.Mesh(cloud(n, rad, .8), card(col)); m.rotation.x = -Math.PI / 2; m.position.set(0, .3 + i * 1.15, 0); m.castShadow = m.receiveShadow = true; scene.add(m); });
    for (let i = 0; i < 34; i++) { const s = new THREE.Shape(), R = .35 + rnd() * .5; for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, q = k % 2 ? R * .45 : R; s.lineTo(Math.cos(a) * q, Math.sin(a) * q); } const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: false }), card('#ffd98a')); m.rotation.set(-Math.PI / 2, 0, rnd() * 6); m.position.set(jit(w / 2), -.07, jit(h / 2)); m.castShadow = true; scene.add(m); }
  },
  print(scene, r, { w: cw, h: ch, mid }) {
    const [c, g] = make(2048, 2048); for (let i = 0; i < 6; i++) { const y = i * 342, base = ['#cdbd9f', '#c6b594', '#d3c4a8'][i % 3]; g.fillStyle = base; g.fillRect(0, y, 2048, 342); g.save(); g.beginPath(); g.rect(0, y, 2048, 342); g.clip(); const kx = rnd() * 2048, ky = y + 80 + rnd() * 180; for (let k = 0; k < 90; k++) { const y0 = y + k * 4 + jit(3); g.strokeStyle = `rgba(110,84,50,${.05 + rnd() * .22})`; g.lineWidth = .6 + rnd() * 2; g.beginPath(); for (let x = 0; x <= 2048; x += 32) { const d = Math.exp(-(((x - kx) / 150) ** 2)) * (y0 > ky ? 1 : -1) * Math.max(0, 34 - Math.abs(y0 - ky) * .25); g.lineTo(x, y0 + d + Math.sin(x / 190 + i * 3 + k * .02) * 7); } g.stroke(); } g.fillStyle = 'rgba(90,60,34,.55)'; g.beginPath(); g.ellipse(kx, ky, 30, 13, 0, 0, 7); g.fill(); g.restore(); g.fillStyle = 'rgba(60,42,26,.7)'; g.fillRect(0, y, 2048, 4); } grain(g, 2048, 2048, .12);
    scene.add(floor(tex(c, r, [2.2, 2.2]), 260, 260, -.3));
    const w = Math.round(cw * 26), h = Math.round(ch * 26), my = h / 2 + mid * 26, [m, q] = make(w, h), ink = '#14264a'; q.fillStyle = '#eef0ea'; q.fillRect(0, 0, w, h); q.strokeStyle = ink; q.lineWidth = 12; q.strokeRect(46, 46, w - 92, h - 92); q.lineWidth = 3; q.strokeRect(26, 26, w - 52, h - 52);
    const band = new Path2D(); band.rect(66, 66, w - 132, h - 132); band.rect(132, 132, w - 264, h - 264); q.fillStyle = ink; q.fill(band, 'evenodd'); q.fillRect(142, 142, w - 284, h - 284); const heart = new Path2D('M0 34 C-14 18 -40 4 -36 -18 C-33 -38 -8 -40 0 -20 C8 -40 33 -38 36 -18 C40 4 14 18 0 34 Z');
    const put = (x, y, s) => { const p = new Path2D(); p.addPath(heart, new DOMMatrix().translate(x, y).scale(s)); q.fillStyle = '#eef0ea'; q.fill(p); q.save(); q.translate(3, -2); q.fillStyle = '#e2496b'; q.fill(p); q.restore(); }; const fitted = (len) => len / Math.round(len / 70); for (let x = 99; x < w - 98; x += fitted(w - 198)) for (const y of [99, h - 99]) put(x, y, .52); for (let y = 99 + fitted(h - 198); y < h - 130; y += fitted(h - 198)) for (const x of [99, w - 99]) put(x, y, .52);
    q.strokeStyle = '#eef0ea'; q.lineWidth = 4; for (let i = 0; i < 96; i++) { const a = i / 96 * 6.2832, r0 = 250, r1 = 330 + (i % 2) * 46 + (i % 8 ? 0 : 60); q.beginPath(); q.moveTo(w / 2 + Math.cos(a) * r0, my + Math.sin(a) * r0 * .8); q.lineTo(w / 2 + Math.cos(a) * r1, my + Math.sin(a) * r1 * .8); q.stroke(); } grain(q, w, h, .1);
    const [b, t] = slab(cw, ch, .4, .08), s = new THREE.Mesh(b, new THREE.MeshStandardMaterial({ color: '#eef0ea' })), u = new THREE.Mesh(t, new THREE.MeshStandardMaterial({ map: tex(m, r), roughness: 1, envMapIntensity: .15 })); u.position.z = .045; const o = new THREE.Group(); o.add(s, u); o.rotation.x = -Math.PI / 2; o.position.y = -.04; s.castShadow = u.receiveShadow = true; scene.add(o);
  },
  glass(scene, r, { h }, face) {
    const [c, g] = make(2048, 2048), n = 5, s = 2048 / n; g.fillStyle = '#0b0a10'; g.fillRect(0, 0, 2048, 2048); for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) { const x = i * s + (j % 2) * s / 2, y = j * s, v = 40 + rnd() * 22; g.fillStyle = `rgb(${v},${v},${v + 10})`; g.beginPath(); g.roundRect(x + 7, y + 7, s - 14, s - 14, 18); g.fill(); g.save(); g.clip(); for (let k = 0; k < 26; k++) { const q = g.createRadialGradient(0, 0, 0, 0, 0, 60 + rnd() * 130), z = rnd() > .5 ? 255 : 0; q.addColorStop(0, `rgba(${z},${z},${z},.07)`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(x + rnd() * s, y + rnd() * s); g.fillStyle = q; g.fillRect(-200, -200, 400, 400); g.restore(); } g.restore(); } grain(g, 2048, 2048, .35, 2);
    scene.add(floor(tex(c, r, [4, 4]), 260, 260, 0, { roughness: .72, envMapIntensity: .5 }));
    // Colored light falling through a tall window onto the stone
    const [l, q] = make(1000, 1400); q.filter = 'blur(9px) saturate(1.5) brightness(1.5)'; q.drawImage(face, 62, 52, 876, 960, 60, 60, 880, 1280); q.filter = 'none'; q.globalCompositeOperation = 'destination-in'; const e = q.createRadialGradient(500, 700, 260, 500, 700, 800); e.addColorStop(0, '#000'); e.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = e; q.fillRect(0, 0, 1000, 1400);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 1.1, h * 1.3), new THREE.MeshBasicMaterial({ map: tex(l, r), transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.set(-Math.PI / 2, 0, -.42); m.position.set(-6, .04, -2); scene.add(m);
  },
  stitch(scene, r, { w: cw, h: ch }) {
    const [c, g] = make(1024, 1024); g.fillStyle = '#343a4d'; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 26000; i++) { const x = rnd() * 1024, y = rnd() * 1024, a = rnd() * 6.3, l = 5 + rnd() * 13; g.strokeStyle = shift('#3a4157', jit(24)); g.lineWidth = .8 + rnd(); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + .8) * l * 1.6, y + Math.sin(a + .8) * l * 1.6); g.stroke(); } scene.add(floor(tex(c, r, [7, 7]), 260, 260, -.3));
    const w = Math.round(cw * 30), h = Math.round(ch * 30), [m, q] = make(w, h); linen(q, w, h, '#ddd2bb'); const loop = (k, y) => `M${w / 2} ${y} C${k + 500} ${y - 50} ${k} ${y + 30} ${k + 6} ${y + 190} C${k - 40} ${h * .4} ${k + 50} ${h * .6} ${k + 6} ${h - y - 190} C${k} ${h - y - 30} ${k + 500} ${h - y + 50} ${w / 2} ${h - y} C${w - k - 500} ${h - y + 50} ${w - k} ${h - y - 30} ${w - k - 6} ${h - y - 190} C${w - k + 40} ${h * .6} ${w - k - 50} ${h * .4} ${w - k - 6} ${y + 190} C${w - k} ${y + 30} ${w - k - 500} ${y - 50} ${w / 2} ${y} Z`;
    vine(q, loop(120, 110), '#c23b4e', 74); along(q, `M44 44 L${w - 44} 44 L${w - 44} ${h - 44} L44 ${h - 44} Z`, '#a8182c', 22, 8); along(q, `M62 62 L${w - 62} 62 L${w - 62} ${h - 62} L62 ${h - 62} Z`, '#d9a23a', 16, 5);
    const [b, t] = slab(cw, ch, .5, .16), s = new THREE.Mesh(b, new THREE.MeshStandardMaterial({ color: '#cfc3aa' })), u = new THREE.Mesh(t, new THREE.MeshStandardMaterial({ map: tex(m, r), roughness: 1, envMapIntensity: .15 })); u.position.z = .085; const o = new THREE.Group(); o.add(s, u); o.rotation.x = -Math.PI / 2; o.position.y = -.085; s.castShadow = u.receiveShadow = true; scene.add(o);
  },
  velvet(scene, r) { scene.add(cloth(r), shade()); },
};
// The lamp falls off toward the edges of the cloth
function shade() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 9, 128, 128, 58); r.addColorStop(0, 'rgba(3,12,12,0)'); r.addColorStop(1, 'rgba(3,12,12,.8)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .015; m.renderOrder = -1; return m;
}
// Velvet with a woven ogee pattern
function cloth(renderer) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.fillStyle = '#143634'; g.fillRect(0, 0, S, S);
  const ogee = (x, y) => { g.beginPath(); g.moveTo(x, y - S / 2); g.bezierCurveTo(x + 10, y - S * .3, x + S / 2, y - S * .28, x + S / 2, y); g.bezierCurveTo(x + S / 2, y + S * .28, x + 10, y + S * .3, x, y + S / 2); g.bezierCurveTo(x - 10, y + S * .3, x - S / 2, y + S * .28, x - S / 2, y); g.bezierCurveTo(x - S / 2, y - S * .28, x - 10, y - S * .3, x, y - S / 2); };
  const leaf = (x, y, a, l) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .32, -l * .3, l * .2, -l * .8, 0, -l); g.bezierCurveTo(-l * .2, -l * .8, -l * .32, -l * .3, 0, 0); g.fill(); g.restore(); };
  for (const [x, y] of [[S / 2, S / 2], [0, 0], [S, 0], [0, S], [S, S]]) { ogee(x, y); g.strokeStyle = '#194340'; g.lineWidth = 13; g.stroke(); g.strokeStyle = '#12302f'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#194340'; for (const a of [-.95, -.48, 0, .48, .95]) leaf(x, y + 46, a, 118 - Math.abs(a) * 34); leaf(x, y + 52, Math.PI, 56); }
  const d = g.getImageData(0, 0, S, S); for (let i = 0; i < d.data.length; i += 4) { const n = (Math.random() - .5) * 11; for (let k = 0; k < 3; k++) d.data[i + k] += n; } g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(46, 46); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshPhysicalMaterial({ map: t, roughness: 1, sheen: .25, sheenRoughness: .5, sheenColor: '#2f6a64', envMapIntensity: .1 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}
