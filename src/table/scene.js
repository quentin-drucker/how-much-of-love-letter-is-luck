// The physical table: cloth, cards, tokens, camera and motion. Knows where things lie, not what the rules are.
// A card's value is null until the player at this screen may see it, so nothing hidden is ever in the scene.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { loadLook } from '../art/index.js';
import { ground, groundOf, SETTING } from './grounds.js';
import { makeToken, TOKEN } from '../art/token.js';

const CW = 6.3, CH = 8.8, THICK = .05, FOV = 26, PITCH = 50 * Math.PI / 180;  // centimeters
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, KEYS = matchMedia('(hover: hover)').matches ? 40 : 0;   // room below the hand for its key caps
const UP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const TURN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
const spin = a => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a);
const wobble = (i, k) => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1) * .035;    // hand-laid, but always the same

export async function makeTable(canvas, look) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 5, 600); scene.background = new THREE.Color();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  const air = new THREE.AmbientLight(); scene.add(air);
  const lamp = new THREE.DirectionalLight(); lamp.position.set(-30, 52, 12); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.radius = 5; lamp.shadow.bias = -.0004; lamp.shadow.normalBias = .05;
  Object.assign(lamp.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 5, far: 140 }); scene.add(lamp);

  const tex = c => { let s = c; if (c.width > 1100) { s = document.createElement('canvas'); s.width = 1024; s.height = Math.round(1024 * c.height / c.width); const g = s.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, s.width, s.height); } const t = new THREE.CanvasTexture(s); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
  const blank = new THREE.MeshStandardMaterial({ color: '#d9c79b' }), edge = new THREE.MeshStandardMaterial({ roughness: .8 }), [slab, sheet] = cardShapes();
  const cards = Array.from({ length: 21 }, (_, id) => {
    const o = new THREE.Group(), body = new THREE.Group(), f = new THREE.Mesh(sheet, blank), b = new THREE.Mesh(sheet, blank), s = new THREE.Mesh(slab, edge);
    f.position.z = THICK / 2 + .004; b.position.z = -THICK / 2 - .004; b.quaternion.copy(TURN); s.castShadow = true; for (const m of [f, b, s]) m.receiveShadow = true;
    body.add(f, b, s); o.add(body); scene.add(o); const c = { id, o, body, slab: s, value: null, up: false, tween: null, near: 0, pop: null }; o.userData.card = c; c.front = f; c.rear = b; return c;
  });

  // The look: how everything on the table is made. It can change at any moment of a game.
  let art = null, faces = [], token = null, floor = null, size = '', wanted = null; const parts = new Map();
  const drop = m => { m.map?.dispose(); m.dispose(); };
  async function setLook(id) {
    wanted = id; const next = await loadLook(id), piece = await makeToken(next.token); if (wanted !== id) return false;      // a later choice won
    const paint = c => { const map = tex(c), g = next.glow; return new THREE.MeshStandardMaterial({ map, roughness: g ? .3 : 1, envMapIntensity: .12, ...(g ? { emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .78 } : {}) }); };
    for (const c of cards) flatten(c); for (const p of parts.values()) for (const l of p) { drop(l.material); l.geometry.dispose(); } parts.clear(); faces.forEach(drop); if (art) drop(cards[0].rear.material);
    art = next; faces = art.faces.map(paint); const back = paint(art.back); edge.color.set(art.edge); for (const c of cards) { c.rear.material = back; see(c, c.value); }
    token = piece; T.seats.forEach(s => { s.tokens = s.tokens.map(t => { const n = token.clone(); n.position.copy(t.position); n.rotation.copy(t.rotation); n.visible = t.visible; scene.remove(t); scene.add(n); return n; }); });
    const S = SETTING[groundOf(id)]; scene.background.set(S.bg); scene.environmentIntensity = S.env; lamp.color.set(S.sun[0]); lamp.intensity = S.sun[1]; air.color.set(S.air[0]); air.intensity = S.air[1]; glow.material.color.set(S.glow); cordMat.color.set(S.cord[0]); cordMat.emissive.set(S.cord[1]);
    size = ''; lay(); dirty = true; return true;
  }
  function lay() {                             // the cloth, sized to the places on it
    if (!art) return; const s = portrait ? { w: 58, h: 82, mid: 13 } : { w: 86, h: 50, mid: 0 }, key = `${art.id} ${portrait}`; if (key === size) return; size = key;
    if (floor) { scene.remove(floor); floor.traverse(m => { m.geometry?.dispose(); if (m.material) drop(m.material); }); } floor = ground(groundOf(art.id), renderer, s, art.faces[1]); scene.add(floor);
  }
  // A paper card held up to the player opens into its layers; lying on the table it folds flat again
  function layersOf(v) {
    if (!parts.has(v)) parts.set(v, art.layers(v).map(({ canvas: c, x, y, z }, i) => { const geometry = new THREE.PlaneGeometry(c.width / 1000 * CW, c.height / 1397 * CH); geometry.translate((x + c.width / 2 - 500) / 1000 * CW, (698.5 - y - c.height / 2) / 1397 * CH, 0); return { z, geometry, material: new THREE.MeshStandardMaterial({ map: tex(c), roughness: 1, envMapIntensity: .12, transparent: true, depthWrite: false }), order: i }; }));
    return parts.get(v);
  }
  function flatten(c) { if (c.pop) { c.body.remove(c.pop); c.pop = null; } }
  function raise(c) {
    if (!art?.layers || c.value == null || c.near < .01 || T.show) return flatten(c); const L = layersOf(c.value);
    if (c.pop?.userData.value !== c.value) { flatten(c); c.pop = new THREE.Group(); c.pop.userData.value = c.value; for (const l of L) c.pop.add(new THREE.Mesh(l.geometry, l.material)); c.body.add(c.pop); }
    c.pop.children.forEach((m, i) => { m.position.z = THICK / 2 + .008 + i * .002 + L[i].z * c.near; });
  }
  const see = (c, v) => { c.value = v; c.front.material = v == null ? blank : faces[v]; raise(c); };
  // Cards held up lean a little toward the pointer
  const lean = { x: 0, y: 0, tx: 0, ty: 0 }, tilt = (px, py) => { if (!calm) { lean.tx = px / vw * 2 - 1; lean.ty = py / vh * 2 - 1; } };
  const sway = c => c.body.rotation.set(lean.y * .16 * c.near, lean.x * .26 * c.near, 0);

  // What lies where. Everything on screen follows from this.
  const T = { n: 2, deck: [...cards], aside: null, faceUp: [], seats: [], stage: null, selected: null, hover: null, drag: null, show: true };
  const reset = n => { T.n = n; for (const c of cards) see(c, null); T.deck = [...cards]; T.aside = null; T.faceUp = []; T.stage = T.selected = T.hover = T.drag = null; T.show = false; for (const s of T.seats) for (const t of s.tokens) scene.remove(t); T.seats = Array.from({ length: n }, () => ({ hand: [], discard: [], tokens: [], out: false })); };

  let vw = 1, vh = 1, portrait = false, insets = { top: 0, bottom: 0 };
  const spot = p => {                          // center of a player's place on the cloth
    const r = T.n - 1;
    if (portrait) { if (!p) return [0, 29]; const rows = Math.ceil(r / 2), i = p - 1, solo = r % 2 && i === r - 1; return solo ? [0, 13 - 14.5 * 1 - 14.5 * (rows - 1) + 0] : [i % 2 ? 11.4 : -11.4, 13 - 14.5 - 14.5 * (Math.floor(i / 2))]; }
    if (!p) return [0, 14.5];
    return { 1: [[0, -14.5]], 2: [[-14, -14.5], [14, -14.5]], 3: [[-26, -14.5], [0, -14.5], [26, -14.5]], 4: [[-28, 0], [-13, -14.5], [13, -14.5], [28, 0]], 5: [[-28, 0], [-26, -14.5], [0, -14.5], [26, -14.5], [28, 0]] }[r][p - 1];
  };
  const mid = () => portrait ? 13 : 0;
  const handPx = () => portrait ? Math.min(230, vh * .26) : Math.min(320, vh * .32), low = () => vh - insets.panel - (portrait ? 8 : 18) - KEYS;
  const flat = (x, z, y = 0, up = true, turn = 0) => ({ pos: new THREE.Vector3(x, y + THICK, z), quat: UP.clone().multiply(spin(turn)).multiply(up ? new THREE.Quaternion() : TURN) });
  // Facing the player, sized and placed in screen pixels
  function facing(px, py, tall, turn = 0, up = true) {
    const depth = CH * vh / (2 * Math.tan(FOV * Math.PI / 360) * tall), v = new THREE.Vector3(px / vw * 2 - 1, 1 - py / vh * 2, .5).applyMatrix4(camera.projectionMatrixInverse);
    v.multiplyScalar(depth / -v.z); return { pos: v.applyMatrix4(camera.matrixWorld), quat: camera.quaternion.clone().multiply(spin(turn)).multiply(up ? new THREE.Quaternion() : TURN), near: true };
  }
  function place(c) {
    if (T.show) { const i = c.id, a = (Math.min(i, 9) - 4.5) * .1; if (i < 10 && portrait) return facing(vw * (.14 + .18 * (i % 5)), vh * .09 + (i > 4 ? vw * .21 : 0) + vw * .06, vw * .33, ((i % 5) - 2) * -.04); return i < 10 ? facing(vw / 2 + (i - 4.5) * Math.min(vw * .083, 112), vh * .2 + Math.abs(i - 4.5) ** 2 * 3.2, Math.min(vh * .3, vw * .19), -a * .75) : flat(0, 400, 0, false); }
    if (T.stage?.card === c) { const [x, y] = T.stage.at ?? [.5, portrait ? .67 : .45]; return facing(vw * x, vh * y, Math.min(vh * (T.stage.tall ?? (portrait ? .34 : .37)), vw * .8), 0, T.stage.up !== false); }
    let i = T.deck.indexOf(c);
    if (i >= 0) return flat(deckX(), mid(), (T.deck.length - 1 - i) * (THICK + .012), false, wobble(c.id, 1) * .5);
    if (T.aside === c) return flat(deckX() + (portrait ? 6.9 : 7.4), mid(), 0, false, -.05);
    if ((i = T.faceUp.indexOf(c)) >= 0) return flat(deckX() + (portrait ? 13.6 : 15.6) + i * (portrait ? 2.8 : 6.9), mid(), i * .06, true, wobble(c.id, 2));
    for (let p = 0; p < T.seats.length; p++) {
      const s = T.seats[p], [x, z] = spot(p);
      if ((i = s.discard.indexOf(c)) >= 0) { const k = s.discard.length, left = p ? x - 1.2 : x - 6, room = p ? 9.2 : 15; return flat(left + i * Math.min(2.75, room / Math.max(1, k - 1)), z, .01 + i * .066, true, wobble(c.id, 3)); }
      if ((i = s.hand.indexOf(c)) >= 0) {
        if (p) return flat(x - 8.6 + i * (s.hand.length > 2 ? 1.2 : 2.2), z, .02 + i * .07, c.up, wobble(c.id, 4) + (i ? -.05 : .03));
        const k = s.hand.length, h = portrait && k > 2 ? Math.min(handPx(), (vw - 20) / 3.15 * CH / CW) : handPx(), w = h * CW / CH, sel = T.selected === c, tall = h * (sel ? 1.1 : T.hover === c ? 1.04 : 1);
        return facing(vw / 2 + (i - (k - 1) / 2) * w * 1.05, low() - tall / 2 - (sel ? h * .16 : 0), tall, sel ? 0 : -(i - (k - 1) / 2) * .05, c.up);
      }
    }
    return flat(0, 60, 0, false);
  }
  const deckX = () => T.n === 2 ? (portrait ? -9.5 : -15) : -3.7;
  const tokenPlace = (p, i) => { const [x, z] = spot(p); return p ? new THREE.Vector3(x - 10.6 + i * 2.15, 0, z + 6) : new THREE.Vector3(x - 11.4 - (i % 3) * 2.2, 0, z - .9 + Math.floor(i / 3) * 2.3); };

  // Motion
  // Two clocks: the game's own, which the player can slow or stop, and real time for handling cards
  const live = new Set(); let dirty = true, pace = 1, held = false, clock = 0, then = 0;
  const run = (ms, step, real = false) => new Promise(done => { const t = { step, real, ms: Math.max(1, ms), at: null, end: () => { live.delete(t); done(); } }; live.add(t); });
  const ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
  function fly(c, ms, real = false) {
    if (T.drag === c) return; const wait = 0, to = place(c), from = { pos: c.o.position.clone(), quat: c.o.quaternion.clone(), near: c.near }, near = +(!!to.near && !T.show);
    const far = from.pos.distanceTo(to.pos), turn = from.quat.angleTo(to.quat);
    if (c.to && c.to.pos.distanceTo(to.pos) < .01 && c.to.quat.angleTo(to.quat) < .01) return c.moving;
    c.to = to; if (c.tween) c.tween.stop(); const lift = calm || to.near ? 0 : Math.min(9, far * .16) + (turn > 1 ? 4.5 : 0); let stopped = false;
    c.tween = { stop: () => { stopped = true; } };
    const mine = c.tween, total = ms + wait; c.slab.castShadow = !to.near;
    return c.moving = run(total, t => {
      if (stopped) return true; const k = ease(Math.max(0, Math.min(1, (t * total - wait) / Math.max(1, ms))));
      c.o.position.lerpVectors(from.pos, to.pos, k); c.o.position.y += Math.sin(k * Math.PI) * lift; c.o.quaternion.slerpQuaternions(from.quat, to.quat, k); c.near = from.near + (near - from.near) * k; raise(c); sway(c);
      if (t >= 1 && c.tween === mine) c.tween = null;
    }, real);
  }
  const arrange = (ms = 420, real) => Promise.all(cards.map(c => fly(c, ms, real)));
  // A card in the player's fingers: it follows at once and swings with the movement
  function hold(c, px, py, swing = 0) { c.tween?.stop(); c.tween = c.to = null; const to = facing(px, py, handPx() * 1.08, Math.max(-.35, Math.min(.35, -swing * .25)), true); c.o.position.copy(to.pos); c.o.quaternion.slerp(to.quat, .35); c.near = 1; c.slab.castShadow = false; raise(c); sway(c); dirty = true; }
  const wait = ms => run(ms, () => {});

  async function dropToken(p, delay = 0) {
    const s = T.seats[p], i = s.tokens.length, t = token.clone(), to = tokenPlace(p, i); s.tokens.push(t); scene.add(t); t.rotation.y = wobble(i + p * 7, 5) * 8; t.position.copy(to); t.position.y = 60; t.visible = false;
    await run(delay, () => {}); t.visible = true; const y0 = calm ? .5 : 26, turn = .5;
    // Falls under gravity, bounces twice, each much lower, and rocks to rest
    const hits = [[0, .46, y0], [.46, .7, 1.5], [.7, .83, .35]];
    await run(calm ? 200 : 820, k => {
      let y = 0; for (const [a, b, h] of hits) if (k >= a && k < b) { const u = (k - a) / (b - a); y = a ? h * 4 * u * (1 - u) : h * (1 - u * u); }
      const rock = k > .46 ? Math.sin((k - .46) * 42) * .16 * Math.max(0, 1 - (k - .46) / .5) ** 2 : turn * (1 - k / .46) * .5;
      t.position.set(to.x, y + Math.abs(rock) * TOKEN.radius * .7, to.z); t.rotation.x = rock; t.rotation.z = rock * .6;
    });
  }

  // Forget everything under way: whatever was waiting on it never resumes
  function halt() { live.clear(); for (const c of cards) { c.tween = null; c.to = null; } unthread(); }

  // A bright thread from the player to the one they chose
  let cord = null; const cordMat = new THREE.MeshStandardMaterial({ emissiveIntensity: .7, roughness: .4 });
  async function thread(a, b) {
    unthread(); const A = spot(a), B = spot(b), va = new THREE.Vector3(A[0] + (a ? -4 : 0), .4, A[1] + (a ? 3 : 2)), vb = new THREE.Vector3(B[0] - (b ? 6 : 0), .4, B[1] + (b ? 1 : 2)), m = va.clone().lerp(vb, .5); m.y = 5;
    const geo = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(va, m, vb), 60, .16, 8), end = new THREE.Mesh(new THREE.ConeGeometry(.75, 1.7, 20), cordMat); const count = geo.index.count;
    cord = new THREE.Group(); const line = new THREE.Mesh(geo, cordMat); line.castShadow = true; end.position.copy(vb); end.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(m).normalize()); end.visible = false; cord.add(line, end); scene.add(cord);
    await run(calm ? 1 : 380, k => { geo.setDrawRange(0, Math.floor(k * count / 3) * 3); end.visible = k > .95; });
  }
  function unthread() { if (cord) { cord.children[0].geometry.dispose(); cord.children[1].geometry.dispose(); scene.remove(cord); cord = null; dirty = true; } }

  // The lit place of whoever's turn it is
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowMap(), transparent: true, depthWrite: false, opacity: 0 })); glow.rotation.x = -Math.PI / 2; glow.position.y = .03; scene.add(glow); let lit = -1;
  function light(p) { lit = p; if (p < 0) { glow.material.opacity = 0; dirty = true; return; } const [x, z] = spot(p); glow.scale.set(p ? 28 : 32, p ? 16.5 : 14, 1); glow.position.set(x, .03, z + (p ? .6 : 0)); return run(260, k => { glow.material.opacity = k; }); }

  // Camera: as close as the places, the ribbon on top and the hand below allow
  function fit() {
    vw = innerWidth; vh = innerHeight; portrait = vw < vh * 1.05; const small = vw <= 800;
    insets = { top: small ? 126 : 72, panel: portrait ? 62 : 0 }; insets.bottom = handPx() + insets.panel + KEYS + (portrait ? 14 : 22);
    renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.clearViewOffset();
    const pts = [[-1, 0], [1, 0]].flatMap(([s]) => [...Array(T.n).keys()].flatMap(p => { const [x, z] = spot(p); return [new THREE.Vector3(x + s * (portrait ? 12.6 : 11.4), 0, z - (p ? 6.6 : 4.6)), new THREE.Vector3(x + s * (p ? 11.4 : 14), 0, z + (p ? 7 : 4.8))]; })), box = { l: 0, r: 0, t: 0, b: 0 };
    for (let d = 40; d < 400; d += 2) {
      camera.position.set(0, Math.sin(PITCH) * d, Math.cos(PITCH) * d); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
      const q = pts.map(p => p.clone().project(camera)), X = q.map(v => (v.x + 1) / 2 * vw), Y = q.map(v => (1 - v.y) / 2 * vh); box.l = Math.min(...X); box.r = Math.max(...X); box.t = Math.min(...Y); box.b = Math.max(...Y);
      if (box.r - box.l < vw - (portrait ? 8 : 40) && box.b - box.t < vh - insets.top - insets.bottom) break;
    }
    camera.setViewOffset(vw, vh, (box.l + box.r) / 2 - vw / 2, (box.t + box.b) / 2 - (insets.top + vh - insets.bottom) / 2, vw, vh); camera.updateProjectionMatrix();
    for (const c of cards) { c.to = null; const t = place(c); c.tween?.stop(); c.tween = null; c.o.position.copy(t.pos); c.o.quaternion.copy(t.quat); c.slab.castShadow = !t.near; c.near = +(!!t.near && !T.show); raise(c); sway(c); }
    lay();
    T.seats.forEach((s, p) => s.tokens.forEach((t, i) => t.position.copy(tokenPlace(p, i)))); if (lit >= 0) light(lit); unthread(); dirty = true;
  }
  const toScreen = (x, z) => { const v = new THREE.Vector3(x, 0, z).project(camera); return [(v.x + 1) / 2 * vw, (1 - v.y) / 2 * vh]; };
  const pileAt = k => { const x = deckX() + (k ? portrait ? 6.9 : 7.4 : 0); return toScreen(x, mid() + 5.6); };
  const labelAt = p => { const [x, z] = spot(p); return toScreen(p ? x - 11 : x - (portrait ? 11 : 20), p || portrait ? z - 6.4 : z - 4.4); };

  // Where the hand's key caps, the prompt over the player's place, and the place itself are on screen
  const handAt = (i, k) => { const h = portrait && k > 2 ? Math.min(handPx(), (vw - 20) / 3.15 * CH / CW) : handPx(); return [vw / 2 + (i - (k - 1) / 2) * h * CW / CH * 1.05, low()]; }, handTop = () => low() - handPx();
  const hintAt = () => { const [x, z] = spot(0); return toScreen(portrait ? x + 13 : x, z - 6); };
  const overPlace = (px, py) => { const [x, z] = spot(0), [l, t] = toScreen(x - 14, z - 6), [r, b] = toScreen(x + 14, z + 6); return px > l && px < r && py > t && py < b; };

  const ray = new THREE.Raycaster();
  const at = (px, py) => { ray.setFromCamera(new THREE.Vector2(px / vw * 2 - 1, 1 - py / vh * 2), camera); let o = ray.intersectObjects(cards.map(c => c.o), true)[0]?.object; while (o && !o.userData.card) o = o.parent; return o?.userData.card ?? null; };   // raised layers belong to their card
  const seatAt = (px, py) => { ray.setFromCamera(new THREE.Vector2(px / vw * 2 - 1, 1 - py / vh * 2), camera); const h = new THREE.Vector3(); if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), h)) return -1; for (let p = 1; p < T.n; p++) { const [x, z] = spot(p); if (Math.abs(h.x - x) < 11.4 && Math.abs(h.z - z) < 7) return p; } return -1; };

  renderer.setAnimationLoop(now => {
    const dt = Math.min(100, now - then); then = now; if (!held) clock += dt / pace;
    const leaning = Math.abs(lean.tx - lean.x) + Math.abs(lean.ty - lean.y) > .002 && cards.some(c => c.near > 0);
    if (!live.size && !dirty && !leaning) return; dirty = false; if (leaning) { lean.x += (lean.tx - lean.x) * .14; lean.y += (lean.ty - lean.y) * .14; for (const c of cards) if (c.near) sway(c); }
    for (const t of [...live]) { const time = t.real ? now : clock; t.at ??= time; const k = Math.min(1, (time - t.at) / t.ms); if (t.step(k) || k >= 1) t.end(); }
    renderer.render(scene, camera); if (live.size === 0) dirty = false;
  });
  await setLook(look);
  return { setLook, tilt, layers: v => art.layers?.(v), get art() { return art.faces; }, get guide() { return art.guide; }, T, cards, reset, see, arrange, fly, wait, dropToken, halt, thread, unthread, light, fit, labelAt, pileAt, at, seatAt, refresh: () => { dirty = true; }, setPace: x => { pace = x; }, setHeld: x => { held = x; }, hold, handAt, handTop, hintAt, overPlace, isPortrait: () => portrait };
}

function cardShapes() {
  const r = .317, w = CW / 2, h = CH / 2, s = new THREE.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0); s.lineTo(w, h - r); s.absarc(w - r, h - r, r, 0, Math.PI / 2); s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -h + r); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5);
  const slab = new THREE.ExtrudeGeometry(s, { depth: THICK, bevelEnabled: false, curveSegments: 8 }); slab.translate(0, 0, -THICK / 2);
  const sheet = new THREE.ShapeGeometry(s, 8), p = sheet.attributes.position, uv = sheet.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / CW + .5, p.getY(i) / CH + .5);
  return [slab, sheet];
}
function glowMap() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 320; const g = c.getContext('2d'); g.filter = 'blur(14px)'; g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.roundRect(34, 34, 444, 252, 26); g.fill();
  g.filter = 'none'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3; g.beginPath(); g.roundRect(34, 34, 444, 252, 26); g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
