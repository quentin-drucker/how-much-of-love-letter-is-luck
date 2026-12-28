// Draws the printed cards. All artwork is loaded from public/art, so a new look means replacing files there:
//   characters/<value>-<name>.webp   the picture behind each frame's window
//   frame-*.webp, back.webp, parchment.webp, digit-*.svg
import '@fontsource/pirata-one/400.css';
import '@fontsource/cardo/400.css';
import '@fontsource/cardo/700.css';
import { NAMES, COPIES } from '../engine/game.js';

export const W = 1512, H = 2112;               // 63 x 88 mm at 24 px/mm
const WINDOW = { x: 70, y: 190, w: 1374 };     // where the picture sits
const RULES = [
  ['At the end of the round, if you are the', 'only player still in the round who played', 'or discarded a Spy, gain 1 favor token.'],
  ['Choose another player and name a', 'non-Guard card. If that player has that', 'card, they are out of the round.'],
  ['Choose and look at another player’s hand.'],
  ['Choose and secretly compare hands', 'with another player. Whoever has', 'the lower value is out of the round.'],
  ['Until your next turn, other', 'players cannot choose you', 'for their card effects.'],
  ['Choose any player (including', 'yourself). That player discards', 'their hand and redraws.'],
  ['Draw 2 cards. Keep 1 card and', 'put your other 2 on the bottom', 'of the deck in any order.'],
  ['Choose and trade hands', 'with another player.'],
  ['If the King or Prince is in your', 'hand, you must play this card.'],
  ['If you play or discard this card,', 'you are out of the round.'],
];
const SHORT_TEXT = [2, 7, 8, 9];               // these cards have a taller picture and a lower text panel
const FRAME = ['tall-2gold', 'tall-6', 'short-2', 'tall-2', 'tall-2', 'tall-2', 'tall-2gold', 'short-1', 'short-1', 'short-1'];
const REFERENCE = [['Out of the round if you', 'play/discard.'], ['Must play if you have', 'King or Prince.'], ['Trade hands.'], ['Draw & return 2 cards.'], ['Discard a hand & redraw.'],
  ['Immune to other cards', 'until your next turn.'], ['Compare hands.'], ['Look at a hand.'], ['Guess a hand.'], ['Gain favor if no one else', 'plays/discards a Spy.']];
const INK = '#1c1714';

const images = new Map();
const load = file => {
  if (!images.has(file)) images.set(file, new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = `${import.meta.env.BASE_URL}art/${file}`; }));
  return images.get(file);
};
const fonts = Promise.all(['130px "Pirata One"', '64px Cardo', '700 64px Cardo'].map(f => document.fonts.load(f)));
function canvas() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.beginPath(); g.roundRect(0, 0, W, H, 76); g.clip(); g.fillStyle = '#e5d2a4'; g.fillRect(0, 0, W, H); return [c, g];   // plain card if the art is missing
}
function type(g, text, x, y, font, { align = 'center', weight = 0 } = {}) {
  g.font = font; g.textAlign = align; g.fillStyle = g.strokeStyle = INK; g.lineJoin = 'round';
  g.fillText(text, x, y); if (weight) { g.lineWidth = weight; g.strokeText(text, x, y); }
}

export async function face(v) {
  const [c, g] = canvas(), [pic, frame, digit] = await Promise.all([load(`characters/${v}-${NAMES[v].toLowerCase()}.webp`), load(`frame-${FRAME[v]}.webp`), load(`digit-${v}.svg`), fonts]);
  if (pic) g.drawImage(pic, WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.w * pic.height / pic.width);
  if (frame) g.drawImage(frame, 0, 0, W, H);
  if (digit) { g.save(); g.shadowColor = 'rgba(20,2,6,.7)'; g.shadowBlur = 10; g.drawImage(digit, 95, 95, 355, 360); g.restore(); } else type(g, v, 272, 370, '300px "Pirata One"');
  type(g, NAMES[v], 897, 256, '162px "Pirata One"');
  const lines = RULES[v], first = SHORT_TEXT.includes(v) ? (lines.length === 1 ? 1858 : 1803) : 1716;
  lines.forEach((t, i) => type(g, t, 758, first + 88.5 * i, '66px Cardo', { weight: 2.4 }));
  return c;
}

export async function reference() {
  const [c, g] = canvas(), [p] = await Promise.all([load('parchment.webp'), fonts]);
  if (p) g.drawImage(p, 0, 0, W, H);
  const at = [206, 458, 710, 868, 1025, 1188, 1440, 1595, 1757, 1915];
  REFERENCE.forEach((lines, i) => {
    const v = 9 - i, y = at[i]; let x = 78;
    const put = (t, font, w) => { type(g, t, x, y, font, { align: 'left', weight: w }); x += g.measureText(t).width; };
    put(`${v}–`, '700 76px Cardo', 4); put(NAMES[v], '96px "Pirata One"', 2); x += 20; put(`(x${COPIES[v]}): `, '700 70px Cardo', 2); put(lines[0], '71px Cardo', 1.6);
    if (lines[1]) type(g, lines[1], 190, y + 94, '71px Cardo', { align: 'left', weight: 2.4 });
  });
  return c;
}

export async function back() { const [c, g] = canvas(), i = await load('back.webp'); if (i) g.drawImage(i, 0, 0, W, H); return c; }
export const loadArt = load;
