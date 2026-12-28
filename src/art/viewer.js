// A card, large. A paper one stands in its real layers and turns with the pointer.
import './viewer.css';
const box = document.createElement('dialog'); box.id = 'viewer'; box.setAttribute('aria-label', 'Card, enlarged'); document.body.append(box);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const copy = (from, style) => { const c = document.createElement('canvas'); c.width = from.width; c.height = from.height; c.getContext('2d').drawImage(from, 0, 0); Object.assign(c.style, style); return c; };
export function cardIn(card, canvas, sheets) {
  if (sheets) for (const { canvas: c, x, y, z } of sheets) card.append(copy(c, { left: `${x / 10}%`, top: `${y / 13.97}%`, width: `${c.width / 10}%`, height: `${c.height / 13.97}%`, transform: `translateZ(calc(var(--h) * ${z / 8.8}))` }));
  else card.append(copy(canvas, { inset: 0, width: '100%', height: '100%' }));
}
export function lean(el, x, y) { if (calm.matches) return; el.style.setProperty('--ry', `${x * 34}deg`); el.style.setProperty('--rx', `${-y * 24}deg`); }
export function view(canvas, label, sheets) {
  const card = document.createElement('div'), x = document.createElement('button'); card.className = 'card'; card.setAttribute('role', 'img'); card.setAttribute('aria-label', label); x.textContent = '×'; x.ariaLabel = 'Close';
  cardIn(card, canvas, sheets); box.replaceChildren(card, x); if (!box.open) box.showModal();
}
box.addEventListener('pointermove', e => lean(box, e.clientX / innerWidth - .5, e.clientY / innerHeight - .5));
box.addEventListener('click', () => box.close());
