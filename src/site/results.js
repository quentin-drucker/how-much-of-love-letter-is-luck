// Every chart reads results/data.json directly, so a new run of the experiments updates the page.
import { put, el, pct } from './site.js';
import data from '../../results/data.json';
import { NAMES } from '../engine/game.js';

const $ = s => document.querySelector(s), SIZES = [2, 3, 4, 5, 6];
const key = (...items) => el('p', { className: 'key' }, ...items.map(([c, t]) => el('span', {}, el('i', { className: c }), t)));
function pick(box, name, opts, on, change) { $(box).append(...opts.map(([v, t]) => el('label', {}, el('input', { type: 'radio', name, value: v, checked: v === on, onchange: () => change(v) }), String(t)))); change(on); }
function table(head, rows) { const t = el('table'), h = t.createTHead().insertRow(); head.forEach(x => h.append(el('th', { textContent: x }))); const b = t.createTBody(); rows.forEach(r => { const tr = b.insertRow(); r.forEach(x => { tr.insertCell().textContent = x; }); }); return el('details', {}, el('summary', { textContent: 'Show as a table' }), el('div', { className: 'scroll' }, t)); }
// Horizontal bars from a zero line. rows: { name, bars: [[value, blue?]], fair }
function bars(rows, { min = 0, max = 1, text = x => pct(x) }) {
  const at = x => `${(x - min) / (max - min) * 100}%`, set = (e, o) => { for (const k in o) e.style.setProperty(k, o[k]); return e; };
  return el('div', { className: 'bars' }, ...rows.flatMap(r => { const two = r.bars.length > 1; return [el('span', { className: 'name', textContent: r.name }), el('div', { className: 'track' },
    ...r.bars.flatMap(([x, blue], i) => { const lo = Math.min(x, 0), hi = Math.max(x, 0), neg = x < 0 ? 'left' : '', from = r.fair != null && r.fair > x && r.fair - x < (max - min) * .13 ? r.fair : x; return [set(el('span', { className: `bar ${neg} ${blue ? 'blue' : ''} ${two ? `b${i + 1}` : ''}` }), { '--from': at(lo), '--w': `${(hi - lo) / (max - min) * 100}%` }), set(el('span', { className: `num ${neg} ${two ? `n${i + 1}` : ''}`, textContent: text(x) }), { '--from': at(from) })]; }),
    ...r.fair != null ? [set(el('span', { className: 'fair' }), { '--from': at(r.fair) })] : [])]; }));
}

// Strong player among weaker ones
const ladder = (b, n) => data.ladder.find(x => x.a === 'tuned' && x.b === b && x.n === n).win[0];
pick('#p-ladder', 'ladder', [['casual', 'Against casual players'], ['random', 'Against random players'], ['balanced', 'Against card counters']], 'casual', b => $('#c-ladder').replaceChildren(
  bars(SIZES.map(n => ({ name: `${n} players`, bars: [[ladder(b, n)]], fair: 1 / n })), { max: 1.08 }), key(['', 'Games won by the strong player'], ['fair', 'Fair share']), table(['Players', 'Games won', 'Fair share'], SIZES.map(n => [n, pct(ladder(b, n), 1), pct(1 / n, 1)]))));

// The same deal twice
const swaps = [['casual', 'Strong against casual'], ['balanced', 'Strong against a card counter'], ['tuned', 'Strong against strong']].map(([b, t]) => { const s = data.swap.find(x => x.a === 'tuned' && x.b === b); return [t, s.sameChair / s.deals, s.aBoth / s.deals, s.bBoth / s.deals, s.other / s.deals]; });
$('#c-swap').append(el('div', { className: 'bars long' }, ...swaps.flatMap(([t, ...x]) => [el('span', { className: 'name', textContent: t }), el('div', { className: 'stack' }, ...x.slice(0, 3).map(p => { const s = el('span', { textContent: p > .07 ? pct(p) : '', title: pct(p, 1) }); s.style.width = pct(p, 2); return s; }))])),
  key(['quiet', 'Same chair won both'], ['', 'First player won both'], ['blue', 'Second player won both']), table(['Pair', 'Same chair', 'First player', 'Second player', 'Tied round'], swaps.map(([t, ...x]) => [t, ...x.map(p => pct(p, 1))])));

// Styles at mixed tables
const STYLE = { tuned: 'Evolved mix', spyHunter: 'Spy-chasing', balanced: 'Balanced', highCard: 'Greedy', defensive: 'Defensive', aggressive: 'Aggressive', lowProfile: 'Low-profile', casual: 'Casual', random: 'Random' };
const edge = (s, n) => data.mixed.find(x => x.style === s && x.n === n).edge;
pick('#p-style', 'style', SIZES.map(n => [n, `${n} players`]), 2, n => $('#c-style').replaceChildren(
  bars(Object.keys(STYLE).sort((a, b) => edge(b, n) - edge(a, n)).map(s => ({ name: STYLE[s], bars: [[edge(s, n), s !== 'tuned']], fair: 1 })), { max: 1.7, text: x => x.toFixed(2) }), key(['', 'Evolved mix'], ['blue', 'Other styles'], ['fair', 'Fair share']),
  table(['Style', ...SIZES.map(k => `${k} players`)], Object.keys(STYLE).map(s => [STYLE[s], ...SIZES.map(k => edge(s, k).toFixed(2))]))));

// First turn
let size = 2; const A = $('#o-a'), B = $('#o-b'); for (const s of [A, B]) s.append(...NAMES.map((t, v) => el('option', { value: v, textContent: t }))); A.value = 1; B.value = 9;
const label = o => `${NAMES[o.card]}${o.target === 'self' || o.target === 'yourself' ? ' on yourself' : ''}${o.guess != null ? `, naming the ${NAMES[o.guess]}` : ''}`;
function opening() {
  const pair = [+A.value, +B.value].sort((a, b) => a - b), o = data.openings.find(x => x.n === size && x.cards[0] === pair[0] && x.cards[1] === pair[1]), note = $('#o-note');
  [...document.querySelectorAll('.picked canvas')].forEach((c, i) => put(c, +[A, B][i].value, 236));
  if (!o) { $('#c-open').replaceChildren(); note.textContent = `There is only one ${NAMES[pair[0]]} in the deck, so you cannot hold two.`; return; }
  const top = o.options.slice().sort((a, b) => b.value - a.value), rows = top.slice(0, 7);
  $('#c-open').replaceChildren(bars(rows.map((x, i) => ({ name: label(x), bars: [[x.value, i > 0]] })), { min: Math.min(0, ...rows.map(x => x.value)) < 0 ? -1.25 : 0, max: 1.15, text: x => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toFixed(2) }));
  const close = top[1] && top[0].value - top[1].value < 2 * Math.hypot(top[0].se, top[1].se);
  note.textContent = (top.length === 1 ? 'This is your only choice.' : close ? 'The best options are too close to call.' : `${label(top[0])} is clearly best.`) + (top.length > 7 ? ` The ${top.length - 7} weakest options are not shown.` : '');
}
pick('#p-open', 'open', SIZES.map(n => [n, n]), 2, n => { size = n; opening(); }); $('#p-open').setAttribute('role', 'group'); $('#p-open').ariaLabel = 'Players'; A.onchange = B.onchange = opening;

// Starting card
const start = (n, v) => { const [k, w] = data.inside[n].start[v]; return w / k; };
$('#c-start').append(bars(SIZES.map(n => ({ name: `${n} players`, bars: [[start(n, 9)], [start(n, 3), true]], fair: 1 / n })), { max: .75 }), key(['', 'Rounds won when dealt the Princess'], ['blue', 'When dealt a Baron'], ['fair', 'Fair share']),
  table(['Players', ...NAMES], SIZES.map(n => [n, ...NAMES.map((_, v) => pct(start(n, v)))])));

// The Countess
const royal = n => { const c = data.inside[n].countess; return [c.royal / c.played, c.expected / c.played]; };
$('#c-countess').append(bars(SIZES.map(n => ({ name: `${n} players`, bars: [[royal(n)[0]], [royal(n)[1], true]] })), { max: .9 }), key(['', 'Really held the King or a Prince'], ['blue', 'What counting cards would suggest']), table(['Players', 'Really held', 'By counting'], SIZES.map(n => [n, ...royal(n).map(x => pct(x, 1))])));

// Guard guesses by turn
const hits = (d, n) => d[n].guess.filter(x => x[0] > 2000).map(([k, h]) => h / k), tip = $('#tip');
pick('#p-guard', 'guard', SIZES.map(n => [n, `${n} players`]), 2, n => {
  const a = hits(data.inside, n), b = hits(data.insideCasual, n), m = Math.max(a.length, b.length), W = innerWidth < 640 ? 420 : 880, H = 300, x = i => 52 + i * (W - 190) / Math.max(1, m - 1), y = p => 250 - p / .75 * 225;
  const line = (s, c, t) => `<path d="M${s.map((p, i) => `${x(i)} ${y(p)}`).join('L')}" fill="none" stroke="${c}" stroke-width="2.5"/>${s.map((p, i) => `<circle cx="${x(i)}" cy="${y(p)}" r="5" fill="${c}" stroke="#fff3dc" stroke-width="2"/>`).join('')}<text x="${x(s.length - 1) + 12}" y="${y(s.at(-1)) + 5}">${t} ${pct(s.at(-1))}</text>`;
  const step = (W - 190) / Math.max(1, m - 1);
  $('#c-guard').innerHTML = `<svg class="line" viewBox="0 0 ${W} ${H}" role="img" aria-label="Share of Guard guesses that were right, by turn">${[0, .25, .5, .75].map(p => `<line class="grid" x1="52" x2="${W - 130}" y1="${y(p)}" y2="${y(p)}"/><text x="42" y="${y(p) + 5}" text-anchor="end">${pct(p)}</text>`).join('')}${Array.from({ length: m }, (_, i) => `<text x="${x(i)}" y="276" text-anchor="middle">${i ? i + 1 : 'Turn 1'}</text>`).join('')}${line(b, '#2f4aa8', 'Casual')}${line(a, '#c43320', 'Strong')}${Array.from({ length: m }, (_, i) => `<rect class="hit" data-i="${i}" x="${x(i) - step / 2}" y="20" width="${step}" height="235"/>`).join('')}</svg>`;
  $('#c-guard').append(table(['Turn', 'Strong', 'Casual'], Array.from({ length: m }, (_, i) => [i + 1, a[i] != null ? pct(a[i], 1) : 'Too few', b[i] != null ? pct(b[i], 1) : 'Too few'])));
  $('#c-guard').onpointermove = e => { const i = e.target.dataset?.i; tip.hidden = i == null; if (i != null) { tip.textContent = `Turn ${+i + 1}: ${[a[i] != null && `strong ${pct(a[i])}`, b[i] != null && `casual ${pct(b[i])}`].filter(Boolean).join(', ')}`; tip.style.left = `${Math.min(e.clientX, innerWidth - 230)}px`; tip.style.top = `${e.clientY}px`; } };
  $('#c-guard').onpointerleave = () => { tip.hidden = true; };
});
pageReady();
