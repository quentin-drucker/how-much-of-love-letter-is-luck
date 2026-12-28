// The table's sounds: real paper and cards, cut short. Fetched with the page, never the same take twice in a row.
const TAKES = { deal: 6, slide: 1, place: 1, stamp: 1, token: 1, riffle: 1, letter: 1 }, last = {};
const files = Object.fromEntries(Object.entries(TAKES).map(([name, n]) => [name, Array.from({ length: n }, (_, i) => fetch(`./sounds/${n > 1 ? `${name}-${i}` : name}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null))]));
let ctx = null, out = null, on = true, bank = null;
export function wake() {                       // browsers allow sound only after a click
  if (ctx) return ctx.resume(); ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = on ? .5 : 0; out.connect(ctx.destination);
  bank = Object.fromEntries(Object.entries(files).map(([name, all]) => [name, all.map(f => f.then(d => d && ctx.decodeAudioData(d)).catch(() => null))]));
}
export function setSound(x) { on = x; if (out) out.gain.setTargetAtTime(on ? .5 : 0, ctx.currentTime, .02); }
export async function sfx(name, pan = 0) {
  if (!ctx || !on) return; const takes = bank[name], was = last[name] ?? { i: -1, t: -100 }, now = performance.now(); if (now - was.t < 70) return;
  let i = Math.floor(Math.random() * takes.length); if (i === was.i && takes.length > 1) i = (i + 1) % takes.length; last[name] = { i, t: now };
  const data = await takes[i]; if (!data || performance.now() - now > 300) return;      // too late to match the picture
  const s = ctx.createBufferSource(), p = ctx.createStereoPanner(); s.buffer = data; s.playbackRate.value = name === 'token' ? 1 : .96 + Math.random() * .08; p.pan.value = Math.max(-.7, Math.min(.7, pan)); s.connect(p).connect(out); s.start(ctx.currentTime);
}
