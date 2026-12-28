import { put, face, paper } from './site.js';
import { cardIn, lean, view } from '../art/viewer.js';
import { NAMES, COPIES } from '../engine/game.js';

const L = await paper(), fan = document.querySelector('#fan');
for (const [v, side] of [[1, true], [8, true], [9, false]]) { const c = document.createElement('div'); c.className = `card ${side ? 'side' : 'lead'}`; cardIn(c, await face(v), side ? null : L.layers(v)); fan.append(c); }
addEventListener('pointermove', e => lean(fan, e.clientX / innerWidth - .5, e.clientY / innerHeight - .5));

const deck = document.querySelector('#deck');
for (let v = 0; v < 10; v++) {
  const li = document.createElement('li'), b = document.createElement('button'), c = document.createElement('canvas'), s = document.createElement('span');
  b.ariaLabel = `Enlarge the ${NAMES[v]}`; s.textContent = `${COPIES[v]} in the deck`; b.onclick = async () => view(await face(v), NAMES[v], L.layers(v)); b.append(c); li.append(b, s); deck.append(li);
}
for (let v = 0; v < 10; v++) await put(deck.children[v].querySelector('canvas'), v, 420);
pageReady();
