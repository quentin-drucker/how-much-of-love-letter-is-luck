// A real table, entered by hand, judged by the same adviser as the game
import { put, el, pct } from './site.js';
import { NAMES, COPIES, CHANCELLOR, rng } from '../engine/game.js';
import { belief } from '../engine/players.js';
import { situation, advise } from '../engine/advise.js';
import { describe } from '../table/story.js';

const $ = s => document.querySelector(s), blank = () => ({ out: false, shield: false, spy: false, known: -1, not: -1, sawMe: false });
const fresh = () => ({ n: 3, hand: Array(10).fill(0), seen: Array(10).fill(0), keep: false, spy: false, rivals: Array.from({ length: 5 }, blank) });
let S = fresh(), job = 0;
const sum = a => a.reduce((x, y) => x + y), name = q => `Rival ${q}`;

for (let n = 2; n <= 6; n++) $('#players').append(el('label', {}, el('input', { type: 'radio', name: 'n', value: n, onchange: () => { S.n = n; show(); } }), String(n)));
// Ten cards; press one to add a copy, or take it back
function strip(id, key, most) {
  const cells = NAMES.map((t, v) => {
    const c = el('canvas'), add = el('button', { type: 'button', className: 'add' }, c), less = el('button', { type: 'button', className: 'less', textContent: '−', ariaLabel: `Remove one ${t}` }), b = el('b'), box = el('div', {}, add, b, el('small', { textContent: t }), less);
    add.onclick = () => { S[key][v]++; show(); }; less.onclick = () => { S[key][v]--; show(); if (!S[key][v]) add.focus(); }; $(id).append(box); return { box, add, b, c };
  });
  return () => cells.forEach(({ box, add, b }, v) => { const k = S[key][v]; box.classList.toggle('on', k > 0); b.hidden = !k; b.textContent = k; add.disabled = S.hand[v] + S.seen[v] >= COPIES[v] || sum(S[key]) >= most(); add.ariaLabel = `Add a ${NAMES[v]}, ${k} so far`; });
}
const drawHand = strip('#hand', 'hand', () => S.keep ? 3 : 2), drawSeen = strip('#seen', 'seen', () => 21);
$('#keep').onchange = e => { S.keep = e.target.checked; if (!S.keep && sum(S.hand) > 2) S.hand.fill(0); show(); };
$('#spy').onchange = e => { S.spy = e.target.checked; show(); };
$('#clear').onclick = () => { S = { ...fresh(), n: S.n }; show(true); };
$('#example').onclick = () => { S = { ...fresh(), n: 4, hand: [0, 1, 0, 0, 0, 0, 0, 1, 0, 0], seen: [1, 3, 1, 1, 0, 1, 0, 0, 1, 0] }; S.rivals[0].spy = true; Object.assign(S.rivals[1], { not: 9 }); S.rivals[2].out = true; show(true); };

function drawRivals() {
  $('#rivals').replaceChildren(...S.rivals.slice(0, S.n - 1).map((r, i) => {
    const pick = (label, key, opts, of = x => +x) => { const s = el('select', { onchange: e => { r[key] = of(e.target.value); show(); } }, ...opts.map(([v, t]) => el('option', { value: v, textContent: t }))); s.value = r[key]; return el('label', {}, label, s); };
    const check = (label, key) => el('label', { className: 'check' }, el('input', { type: 'checkbox', checked: r[key], onchange: e => { r[key] = e.target.checked; show(); } }), label), cards = NAMES.map((t, v) => [v, t]);
    const state = el('select', { onchange: e => { r.out = e.target.value === 'out'; r.shield = e.target.value === 'safe'; show(true); } }, ...[['in', 'Still in'], ['safe', 'Protected by a Handmaid'], ['out', 'Out']].map(([v, t]) => el('option', { value: v, textContent: t }))); state.value = r.out ? 'out' : r.shield ? 'safe' : 'in';
    return el('div', { className: `rival ${r.out ? 'out' : ''}` }, el('h3', { textContent: name(i + 1) }), el('label', {}, 'Status', state), pick('I know they hold', 'known', [[-1, 'Not sure'], ...cards]), pick('Wrong Guard guess', 'not', [[-1, 'None'], ...cards.filter(c => c[0] !== 1)]), check('Has used a Spy', 'spy'), check('Has seen my card', 'sawMe'));
  }));
}
const chance = (t, p) => { const li = el('li', { className: 'chance' }, el('span', { textContent: t }), el('span', { textContent: pct(p) })); li.style.setProperty('--p', p); return li; };
function show(all) {
  document.querySelectorAll('[name=n]').forEach(i => { i.checked = +i.value === S.n; }); $('#keep').checked = S.keep; $('#spy').checked = S.spy; drawHand(); drawSeen(); if (all || $('#rivals').children.length !== S.n - 1) drawRivals();
  $('#hand-help').textContent = S.keep ? 'All the cards you are choosing from: your own and the ones you drew.' : 'The card you were holding and the one you just drew.';
  $('#seen-help').textContent = `Every card played or discarded this round, by anyone, you included.${S.n === 2 ? ' Add the three cards set out face up at the start.' : ''}`;
  judge();
}
async function judge() {
  const id = ++job, hand = S.hand.flatMap((k, v) => Array(k).fill(v)), s = situation({ hand, seen: S.seen, spy: S.spy, keep: S.keep, rivals: S.rivals.slice(0, S.n - 1) }), out = $('#result'); $('#count').replaceChildren();
  if (s.error) return out.replaceChildren(el('h2', { textContent: 'Your best moves' }), el('p', { textContent: s.error }));
  const v = s.view, a = advise(v, s.moves, rng(7)), list = el('ol'), note = el('p', { textContent: 'Thinking…' }), likely = el('ul');
  $('#count').append(el('p', { textContent: v.deckLeft ? `To check your entries: the deck should have ${v.deckLeft} card${v.deckLeft === 1 ? '' : 's'} left.` : 'To check your entries: the deck should be empty, so this is the last turn.' }));
  for (let q = 1; q < v.n; q++) if (v.alive[q]) { const b = belief(v, q), top = [...b.keys()].sort((x, y) => b[y] - b[x]).slice(0, 4).filter(c => b[c]); likely.append(el('li', { textContent: `${name(q)}: ${v.known[q] >= 0 ? `${NAMES[v.known[q]]}, for certain` : top.map(c => `${NAMES[c]} ${pct(b[c])}`).join(', ')}` })); }
  out.replaceChildren(el('h2', { textContent: 'Your best moves' }), note, list, el('h2', { textContent: 'What they may hold' }), el('p', { textContent: 'By counting the cards you can see.' }), likely);
  const names = ['you', ...S.rivals.map((_, i) => name(i + 1))];
  for (let k = 0; k < 16; k++) { await new Promise(r => setTimeout(r)); if (id !== job) return; const best = a.run(250); list.replaceChildren(...best.slice(0, 5).map(o => chance(describe(o.move, v.phase === CHANCELLOR, names), o.win))); note.textContent = `Your chance to win the round, over ${a.deals.toLocaleString('en-US')} imagined deals. The order also counts the Spy’s extra token.`; }
}
show(true);
for (let v = 0; v < 10; v++) for (const s of ['#hand', '#seen']) await put($(s).children[v].querySelector('canvas'), v, 190);
pageReady();
