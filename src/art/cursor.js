// Cursors and click effects, drawn in the material of each look. Every arrow's tip is at 2,2.
const INK = {                       // fill, outline, accent, highlight
  paper: ['#fff3dc', '#232a55', '#e4573f', '#f3b64a'], print: ['#eef0ea', '#14264a', '#d9798f', '#d9798f'], glass: ['#ffb52e', '#17131d', '#c3203f', '#3f8fd0'],
  stitch: ['#f8f2e2', '#6b2433', '#b3202f', '#5f8a4c'], photo: ['#f4e3bd', '#3d1016', '#a3162c', '#dfba6c'],
};
INK.classic = INK.photo;
const HEART = 'M0 4.6C-7 .2-4.6-5.2-1.6-4.4-.7-4.2 0-3.2 0-2.6 0-3.2.7-4.2 1.6-4.4 4.6-5.2 7 .2 0 4.6Z', STAR = 'M0-5 1.4-1.6 5-1.4 2.2.9 3.1 4.4 0 2.4-3.1 4.4-2.2.9-5-1.4-1.4-1.6Z';
const heart = (x, y, s, fill, line, w = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="${HEART}" fill="${fill}" stroke="${line}" stroke-width="${w / s}"/>`;

const ARROW = {
  paper: ([f, l, a]) => `<path d="M4 5 29 15 18 19 14 30Z" fill="${l}" opacity=".4"/><path d="M2 2 27 12 16 16Z" fill="${f}"/><path d="M2 2 16 16 12 27Z" fill="${a}"/><path d="M2 2 27 12 16 16 12 27Z" fill="none" stroke="${l}" stroke-width="1.5" stroke-linejoin="round"/>`,
  print: ([f, l, a]) => `<path d="M5 5V27L11 21.5 15 30 20 27.5 16 19.5H25Z" fill="${a}"/><path d="M2 2V24L8 18.5 12 27 17 24.5 13 16.5H22Z" fill="${f}" stroke="${l}" stroke-width="2.2" stroke-linejoin="miter"/><path d="M5 10.5 8 13.5M5 14 8 17M5 17.5 6.5 19M10 19 13.5 24" stroke="${l}" stroke-width="1.3"/>`,
  glass: ([f, l, a, h]) => `<path d="M2 2 27 12 20 20 12 27Z" fill="none" stroke="#ffe9b0" stroke-width="4" stroke-linejoin="round"/><path d="M2 2 27 12 15 15Z" fill="${f}"/><path d="M2 2 15 15 12 27Z" fill="${a}"/><path d="M27 12 15 15 12 27 20 20Z" fill="${h}"/><path d="M2 2 27 12 20 20 12 27ZM2 2 15 15 27 12M15 15 12 27M15 15 20 20" fill="none" stroke="${l}" stroke-width="2" stroke-linejoin="round"/><path d="M8 5.8 16 9" stroke="#fff" stroke-width="1.2" opacity=".8" stroke-linecap="round"/>`,
  stitch: ([, l, a]) => { const thread = 'M23 23C32 18 32 30 23 29S9 23 10 30', needle = 'M2 2 18 26Q24 30.5 27 26 30 22 26 18Z'; return `<path d="${thread}" fill="none" stroke="#fff6e4" stroke-width="5" stroke-linecap="round"/><path d="${needle}" fill="none" stroke="#fff6e4" stroke-width="4" stroke-linejoin="round"/><path d="${needle}" fill="#cfd8e3" stroke="${l}" stroke-width="2" stroke-linejoin="round"/><path d="M5 5 20 21" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><path d="M20.5 20.5 23.5 23.5" stroke="${l}" stroke-width="3" stroke-linecap="round"/><path d="${thread}" fill="none" stroke="${a}" stroke-width="2.6" stroke-linecap="round"/>`; },
  photo: ([f, l, a, h]) => { const plume = 'M10 11C9 17 10 20 12 22L14.5 20.5 14 25C16 28 19 29.5 22 30L23 26.5 25.5 30.5 31 31C31 25 30 20 27 16L23.5 17 25.5 13.5C22 10 17 9 11 10Z', nib = 'M2 2 10 6 13 13 6 10Z'; return `<path d="${plume}${nib}" fill="${f}" stroke="${f}" stroke-width="4" stroke-linejoin="round"/><path d="${plume}" fill="${a}" stroke="${l}" stroke-width="1.4" stroke-linejoin="round"/><path d="M10 10 29 29" stroke="${f}" stroke-width="1.7" stroke-linecap="round"/><path d="${nib}" fill="${h}" stroke="${l}" stroke-width="1.5" stroke-linejoin="round"/><path d="M4 4 9 9" stroke="${l}" stroke-width="1"/>`; },
};
ARROW.classic = ARROW.photo;
const OPEN = 'M10 17 8.5 9M14.2 15V5.5M18.5 15 19.5 6.5M22.5 17 24.5 10.5M11 23 5 17.5', SHUT = 'M10.5 17 10 13.5M14.5 15V12M18.5 15V12M22 17 22.5 13.5M11 22 8 19';
const hand = (fingers, look, [f, l, a]) => {
  const all = (c, w, dx = 0) => `<g transform="translate(${dx} ${dx})" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"><path d="${fingers}"/><path d="M13 18.5V23M16.5 18V24M20 18.5V23" stroke-width="${w + 3}"/></g>`;
  return `${look === 'print' || look === 'paper' ? all(a, 6.5, 2) : ''}${all(l, 7)}${all(f, look === 'print' ? 3 : 4)}${look === 'stitch' ? `<path d="M11 24.5Q16.5 28 22 24.5" stroke="${a}" stroke-width="1.5" stroke-dasharray="2.2 1.6" fill="none"/>` : ''}${heart(16.5, 21, .75, a, l, 0)}`;
};
const lens = ([f, l, a, h]) => `<path d="M18.5 18.5 27.5 27.5" stroke="${l}" stroke-width="7" stroke-linecap="round"/><path d="M19.5 19.5 27.5 27.5" stroke="${a}" stroke-width="3.6" stroke-linecap="round"/><circle cx="12" cy="12" r="9" fill="${f}" fill-opacity=".55" stroke="${l}" stroke-width="4.2"/><circle cx="12" cy="12" r="9" fill="none" stroke="${h}" stroke-width="1.6"/><path d="M12 8V16M8 12H16" stroke="${l}" stroke-width="2.2" stroke-linecap="round"/>`;
const css = (art, x, y, fallback) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${art}</svg>`)}") ${x} ${y}, ${fallback}`;
export function setCursor(look) {
  const c = INK[look], arrow = ARROW[look](c), set = (k, v) => document.body.style.setProperty(k, v);
  set('--cur', css(arrow, 2, 2, 'auto')); set('--cur-point', css(arrow + heart(25, 6.5, 1.05, c[2], '#fff6e4', 1.6), 2, 2, 'pointer'));
  set('--cur-grab', css(hand(OPEN, look, c), 16, 17, 'grab')); set('--cur-hold', css(hand(SHUT, look, c), 16, 17, 'grabbing')); set('--cur-zoom', css(lens(c), 12, 12, 'zoom-in'));
}

// ---- click effects: each returns pieces of artwork and how each one moves
const out = (n, near, far, piece) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + Math.random() * .5, d = far * (.7 + Math.random() * .5), x = Math.cos(a), y = Math.sin(a); return [piece(i), { from: `translate(${x * near}px, ${y * near}px) scale(.4)`, mid: `translate(${x * d}px, ${y * d}px) rotate(${Math.random() * 240 - 120}deg)`, to: `translate(${x * d * 1.15}px, ${y * d * 1.15 + 14}px) rotate(${Math.random() * 360 - 180}deg) scale(.7)` }]; });
const stay = art => [art, { from: 'scale(.45)', mid: 'scale(1)', to: 'scale(1.06)' }];
const RAYS = Array.from({ length: 16 }, (_, i) => `<path transform="rotate(${i * 22.5})" d="M-1.3-15 0-${i % 2 ? 23 : 27} 1.3-15Z"/>`).join('');
const BURST = {
  paper: ([f, l, a, h]) => out(9, 4, 30, i => `<g stroke="${l}" stroke-width=".7"><path d="${i % 3 === 1 ? STAR : i % 3 ? 'M-3-3 3-2 2 3-3 2Z' : HEART}" fill="${[a, h, f][i % 3]}"/></g>`),
  print: ([, l, a]) => [stay(`<g fill="${a}" transform="translate(1.5 1.5)">${RAYS}</g><g fill="${l}">${RAYS}</g><path transform="scale(1.9)" d="${HEART}" fill="${a}" stroke="${l}" stroke-width="1.1"/>`)],
  glass: ([f, l, a, h]) => [stay(`<circle r="24" fill="${f}" opacity=".35" style="filter:blur(6px)"/>`), ...out(9, 5, 28, i => `<path d="${['M0-6 4 4-4 3Z', 'M-4-4 5-2 0 5Z', 'M-3-5 4-3 3 5Z'][i % 3]}" fill="${[f, a, h][i % 3]}" stroke="${l}" stroke-width="1.3" stroke-linejoin="round"/>`)],
  stitch: ([f, , a, h]) => Array.from({ length: 10 }, (_, i) => { const at = `rotate(${i * 36}deg) translateY(-17px)`; return [`<path d="${i % 2 ? 'M-3.5 0H3.5' : 'M-3-3 3 3M3-3-3 3'}" stroke="${f}" stroke-width="4.2" stroke-linecap="round"/><path d="${i % 2 ? 'M-3.5 0H3.5' : 'M-3-3 3 3M3-3-3 3'}" stroke="${i % 2 ? h : a}" stroke-width="2.2" stroke-linecap="round"/>`, { from: `${at} scale(0)`, mid: at, to: at, delay: i * 22 }]; }),
  photo: ([, l, a, h]) => [[`<path d="M15-4C18 3 14 12 6 15-1 18-10 15-14 9-18 2-15-8-9-13-2-17 11-15 15-4Z" fill="${a}" stroke="${l}" stroke-width="1"/><circle r="10.5" fill="none" stroke="${l}" stroke-opacity=".5" stroke-width="1.6"/><path transform="scale(1.45)" d="${HEART}" fill="${h}"/>`, { from: 'scale(1.7)', mid: 'scale(1)', to: 'scale(1)' }], ...out(6, 14, 27, () => `<circle r="1.7" fill="${h}"/>`)],
};
BURST.classic = BURST.photo;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export function burst(look, x, y) {
  if (calm.matches) return; const box = document.createElement('div'); box.className = 'burst'; box.ariaHidden = 'true'; box.style.cssText = `position:fixed;left:${x}px;top:${y}px;z-index:9;pointer-events:none`;
  const runs = BURST[look](INK[look]).map(([art, m]) => {
    const p = document.createElement('div'); p.style.cssText = 'position:absolute;left:-32px;top:-32px;width:64px;height:64px'; p.innerHTML = `<svg viewBox="-32 -32 64 64" width="64" height="64" style="display:block;overflow:visible">${art}</svg>`; box.append(p);
    return p.animate([{ transform: m.from, opacity: 0, easing: 'ease-out' }, { opacity: 1, offset: .12 }, { transform: m.mid, opacity: 1, offset: .45 }, { transform: m.to, opacity: 0 }], { duration: 560, delay: m.delay ?? 0, fill: 'both' }).finished;
  });
  (document.querySelector('dialog[open]') ?? document.body).append(box); Promise.allSettled(runs).then(() => box.remove());
}
