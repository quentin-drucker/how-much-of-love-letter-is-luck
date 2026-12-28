import { el } from './site.js';
import { view } from '../art/viewer.js';
import { NAMES } from '../engine/game.js';
for (const [f, t] of [...NAMES.map((n, v) => [`${v}-${n.toLowerCase()}`, n]), ['reference-card', 'Reference card']]) {
  const img = el('img', { src: `./art/photos/${f}.webp`, alt: `The printed ${t}`, loading: 'lazy', width: 1080, height: 1509 }), b = el('button', { type: 'button', ariaLabel: `Enlarge: ${t}` }, img);
  img.style.height = 'auto'; b.onclick = async () => { await img.decode(); const c = el('canvas', { width: 1080, height: 1509 }); c.getContext('2d').drawImage(img, 0, 0); view(c, t); };
  document.querySelector('#deck').append(el('li', {}, b, el('span', { textContent: t })));
}
pageReady();
