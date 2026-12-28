// The looks a player can choose. Each loads to { faces, back, guide, edge, token, layers?, glow? }.
import * as printed from './cards.js';
import { DRAWN, fonts } from './looks.js';
import { NAMES } from '../engine/game.js';

export const LOOKS = {
  paper: ['Paper theater', 'Cut paper in layers'], print: ['Block print', 'Two inks, carved'], glass: ['Stained glass', 'Leaded and lit'], stitch: ['Embroidery', 'Thread on linen'],
  photo: ['The real deck', 'Photos of real cards'], classic: ['Real deck, redrawn', 'Sharpened copy'],
};
// The last one is an unfinished copy whose images are not in the repository, so only the development server offers it
const photo = v => printed.loadArt(`photos/${v}-${NAMES[v].toLowerCase()}.webp`);
export async function available() { const [a, b] = await Promise.all([photo(1), printed.loadArt('back.webp')]); return Object.keys(LOOKS).filter(k => k in DRAWN || k === 'photo' && a && b || k === 'classic' && import.meta.env.DEV && b); }

const breathe = () => new Promise(r => setTimeout(r));
const canvasOf = i => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d'); g.beginPath(); g.roundRect(0, 0, c.width, c.height, c.width * .05); g.clip(); g.drawImage(i, 0, 0); return c; };
export async function loadLook(id) {
  const L = DRAWN[id];
  if (L) { await fonts(); const faces = []; for (let v = 0; v < 10; v++) { faces.push(L.face(v)); await breathe(); } return { id, faces, back: L.back(), guide: L.guide(), edge: L.edge, token: L.token, layers: L.layers, glow: L.glow }; }
  const back = await printed.back(), edge = '#eadfc4';
  if (id === 'classic') return { id, faces: await Promise.all(NAMES.map((_, v) => printed.face(v))), back, guide: await printed.reference(), edge };
  return { id, faces: (await Promise.all(NAMES.map((_, v) => photo(v)))).map(canvasOf), back, guide: canvasOf(await printed.loadArt('photos/reference-card.webp')), edge };
}
