// One game at the table: asks the engine, shows what happened, asks the player.
import './style.css';
import { Game, NAMES, TOKENS_TO_WIN, NOBODY, PLAY, CHANCELLOR, GAME_OVER, ROUND_OVER, redact, rng, move } from '../engine/game.js';
import { PLAYERS, thinker, belief } from '../engine/players.js';
import { advise, odds } from '../engine/advise.js';
import { view } from '../art/viewer.js';
import { makeTable } from './scene.js';
import { tell, the, describe } from './story.js';
import { LOOKS, available } from '../art/index.js';

const $ = s => document.querySelector(s), ME = 0, CAST = ['You', 'Isolde', 'Corvin', 'Mirabel', 'Osric', 'Thessaly'], HOST = 'Rosalind';
const SKILL = {
  casual: ['Casual', 'Know the rules, but do not count cards', () => PLAYERS.casual],
  careful: ['Careful', 'Count cards, each with their own temperament', p => PLAYERS[['balanced', 'aggressive', 'defensive', 'highCard', 'spyHunter'][p - 1]]],
  sharp: ['Sharp', 'Play out hundreds of possible deals before each move', () => thinker(1000)],
};
// Who can sit at a table you watch
const STYLES = { tuned: 'Evolved mix', sharp: 'Looks ahead', balanced: 'Balanced', aggressive: 'Aggressive', defensive: 'Defensive', highCard: 'Greedy', lowProfile: 'Low-profile', spyHunter: 'Spy-chasing', casual: 'Casual', random: 'Random' };
const query = new URLSearchParams(location.search), saved = JSON.parse(localStorage.getItem('table') ?? '{}');
let table, T, g, names, bots, random, events = [], session = 0, faster = !!saved.faster, hurry = false, ask = null, watching = false, styles = [], paused = false, resume = null;
const sees = p => watching || p === ME, tells = e => tell(e, names, watching ? -1 : ME);

// ---- start screen
const radios = (box, name, opts, on) => box.insertAdjacentHTML('beforeend', opts.map(([v, html]) => `<label><input type="radio" name="${name}" value="${v}" ${v == on ? 'checked' : ''}>${html}</label>`).join(''));
radios($('#f-mode'), 'mode', [['play', '<b>Playing</b>'], ['watch', '<b>Watching</b>']], query.has('watch') ? 'watch' : 'play');
radios($('#f-rivals'), 'rivals', [1, 2, 3, 4, 5].map(k => [k, k]), saved.rivals ?? 3);
radios($('#f-skill'), 'skill', Object.entries(SKILL).map(([k, [t, d]]) => [k, `<b>${t}</b><small>${d}</small>`]), saved.skill ?? 'careful');
[HOST, ...CAST.slice(1)].forEach((n, p) => { const pick = saved.styles?.[p] ?? ['tuned', 'aggressive', 'defensive', 'highCard', 'spyHunter', 'casual'][p]; $('#f-seats').insertAdjacentHTML('beforeend', `<label>${n}<select name="seat${p}">${Object.entries(STYLES).map(([k, t]) => `<option value="${k}" ${k === pick ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`); });
const form = $('#start form'), setUp = () => {
  const w = form.mode.value === 'watch', n = +form.rivals.value + 1; $('#goal').textContent = `First to ${TOKENS_TO_WIN[n]} favor tokens wins.`; $('#f-skill').hidden = w; $('#f-seats').hidden = !w;
  $('#f-rivals legend').textContent = w ? 'Players' : 'Rivals'; form.querySelectorAll('[name=rivals]').forEach(i => { i.nextSibling.textContent = +i.value + w; }); $('#f-seats').querySelectorAll('label').forEach((l, p) => { l.hidden = p >= n; });
};
form.addEventListener('change', setUp); setUp();
form.addEventListener('submit', e => { e.preventDefault(); const rivals = +form.rivals.value, skill = form.skill.value, seats = [0, 1, 2, 3, 4, 5].map(p => form[`seat${p}`].value); remember({ rivals, skill, styles: seats }); play(rivals + 1, skill, form.mode.value === 'watch' ? seats : null); });
const remember = o => { Object.assign(saved, o); localStorage.setItem('table', JSON.stringify(saved)); };

// ---- small helpers
const pace = () => table.setPace(hurry ? .12 : faster ? .5 : 1);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
function say(text, log = true) { if (!text) return; $('#say').textContent = text; if (log) { $('#history ol').append(el('li', { textContent: text })); $('#history').scrollTop = 1e6; } }
const readTime = text => 550 + text.length * 26;
async function tellIt(e, extra = 0) { const t = tells(e); say(t); await table.wait(readTime(t) + extra); }
function panel(...kids) { const p = $('#panel'); p.replaceChildren(...kids); p.hidden = !kids.length; p.classList.remove('center', 'small'); return p; }
const cardButton = (v, extra) => Object.assign(el('button', { type: 'button', className: 'pick-one', ...extra }), { innerHTML: `<i>${v}</i> ${NAMES[v]}` });
const viewCard = v => view(table.art[v], NAMES[v], table.layers(v));

// ---- name tags
let tags = [], piles = [];
function makeTags() { busy(false); $('#labels').replaceChildren(...tags = names.map((n, p) => { const t = el('button', { type: 'button', className: 'seat', tabIndex: -1 }); t.innerHTML = '<b></b><span class="favor"></span><span class="state"></span>'; t.firstChild.textContent = n; t.onclick = () => ask?.target?.(p); return t; }), ...piles = [0, 1].map(() => el('span', { className: 'pile' }))); placeTags(); updateTags(); }
function placeTags() { tags.forEach((t, p) => { const [x, y] = table.labelAt(p); t.style.transform = `translate(${Math.max(4, Math.min(innerWidth - t.offsetWidth - 4, x))}px, ${y}px) translateY(-60%)`; });
  piles.forEach((t, k) => { const [x, y] = table.pileAt(k); t.style.transform = `translate(${x}px, ${y}px) translate(-50%, -30%)`; }); }
const shown = { tokens: [], shield: [], turn: -1 };
function updateTags() {
  const v = g.view(ME), quiet = !events.length;
  tags.forEach((t, p) => {
    const s = T.seats[p]; t.classList.toggle('turn', shown.turn === p); t.classList.toggle('out', s.out);
    t.children[1].textContent = `${shown.tokens[p]} of ${TOKENS_TO_WIN[g.n]}`; t.children[1].title = 'Favor tokens';
    t.children[2].textContent = s.out ? 'Out' : [shown.shield[p] && 'Protected', watching && chances[p] != null && `${Math.round(chances[p] * 100)}% to win`].filter(Boolean).join(', ') || (watching ? '' : quiet && p && g.phase < ROUND_OVER && v.known[p] >= 0 ? `Holds ${the(v.known[p])}` : '');
  });
  const left = T.deck.length; piles[0].textContent = left ? `${left} left` : ''; piles[1].textContent = T.aside ? 'Set aside' : '';
  placeTags();
}

// ---- showing what happened. Every event arrives already stripped of what this player may not see.
const seat = p => T.seats[p], fromDeck = () => T.deck.shift();
const take = (p, value) => {                   // which card leaves a hand: ours by its face, a rival's at random, as no one can tell
  const h = seat(p).hand; let i = sees(p) ? h.findLastIndex(c => c.value === value) : Math.floor(Math.random() * h.length); if (i < 0) i = 0;
  const [c] = h.splice(i, 1); table.see(c, value); c.up = true; return c;
};
const busy = on => $('#labels').classList.toggle('busy', on);     // a card held up covers the middle
const hide = c => { c.up = false; };
const show = {
  async deal(e) {
    $('#history ol').append(el('li', { className: 'round', textContent: `Round ${g.round}` }));
    const keep = T.seats.map(s => s.tokens); T.stage = T.selected = null; T.deck = [...table.cards]; T.aside = null; T.faceUp = [];
    for (const c of table.cards) c.up = false; T.seats.forEach((s, p) => Object.assign(s, { hand: [], discard: [], out: false, tokens: keep[p] })); shown.shield.fill(0); shown.turn = -1; table.light(-1); updateTags();
    await table.arrange(520); for (const c of table.cards) table.see(c, null);
    T.aside = fromDeck(); await table.arrange(300);
    for (const v of e.faceUp) { const c = fromDeck(); table.see(c, v); c.up = true; T.faceUp.push(c); await table.arrange(240); }
    say(`Round ${g.round}. ${tells(e)}`, false); $('#history ol').append(el('li', { textContent: tells(e) }));
  },
  async hand(e) { const c = fromDeck(); if (sees(e.player)) { table.see(c, e.secret); c.up = true; } seat(e.player).hand.push(c); await table.arrange(280); },
  async draw(e) {
    const p = e.player; shown.turn = p; shown.shield[p] = 0; table.light(p); updateTags();
    const c = fromDeck(); if (sees(p)) { table.see(c, e.secret); c.up = true; } seat(p).hand.push(c); updateTags(); await table.arrange(420); if (p) await table.wait(250);
  },
  async play(e) {
    const p = e.player, c = take(p, e.card); T.selected = null; T.stage = { card: c }; busy(true); const text = tells(e); say(text);
    await table.arrange(430); if (e.target != null && e.target !== p) table.thread(p, e.target);
    await table.wait((p ? 700 : 100) + readTime(text)); T.stage = null; busy(false); seat(p).discard.push(c); if (e.card === 4) shown.shield[p] = 1; updateTags(); await table.arrange(420);
  },
  async guess(e) { await tellIt(e, 250); table.unthread(); },
  async peek(e) { await reveal(e, e.target, e.secret, 700); },
  async compare(e) { await reveal(e, e.player === ME ? e.target : e.player, e.secret?.[e.player === ME ? 1 : 0], 900); },
  async trade(e) {
    const a = seat(e.player).hand, b = seat(e.target).hand, x = a[0], y = b[0]; a[0] = y; b[0] = x; if (watching) { await table.arrange(620); await tellIt(e, 300); return table.unthread(); } hide(x); hide(y); await table.arrange(620); table.see(x, null); table.see(y, null);
    if (e.secret) { const mine = seat(ME).hand[0]; table.see(mine, e.secret[e.player === ME ? 0 : 1]); mine.up = true; table.arrange(380); } await tellIt(e, 300); table.unthread();
  },
  async discard(e) { const c = take(e.player, e.card); seat(e.player).discard.push(c); table.arrange(480); await tellIt(e); table.unthread(); },
  async redraw(e) { const c = e.from === 'deck' ? fromDeck() : T.aside; if (e.from !== 'deck') T.aside = null; if (sees(e.player)) { table.see(c, e.secret); c.up = true; } seat(e.player).hand.push(c); table.arrange(420); await tellIt(e); },
  async out(e) { const p = e.player, s = seat(p); if (e.card != null) s.discard.push(take(p, e.card)); s.out = true; shown.shield[p] = 0; updateTags(); table.arrange(520); await tellIt(e, 300); table.unthread(); },
  async options(e) { for (let i = 0; i < e.count; i++) { const c = fromDeck(); if (sees(e.player)) { table.see(c, e.secret[i + 1]); c.up = true; } seat(e.player).hand.push(c); await table.arrange(300); } if (e.player) await tellIt(e); else say(tells(e)); },
  async return(e) {
    const h = seat(e.player).hand, gone = e.secret ? e.secret.back.map(v => h.splice(h.findLastIndex(c => c.value === v), 1)[0]) : h.splice(1, e.count);
    for (const c of gone) { hide(c); T.deck.push(c); } T.selected = null; await table.arrange(520); for (const c of gone) table.see(c, null); await tellIt(e);
  },
  async fizzle(e) { await tellIt(e); },
  async roundEnd(e) {
    chances = [];
    table.unthread(); shown.turn = -1; table.light(-1); hurry = false; pace(); updateTags();
    if (e.hands) { e.hands.forEach((v, p) => { if (v >= 0) { const c = seat(p).hand[0]; table.see(c, v); c.up = true; } }); say('The deck has run out. Everyone shows their card.'); await table.arrange(600); await table.wait(1100); }
    say(tells(e)); await Promise.all(e.winners.map((p, i) => table.dropToken(p, i * 160))); for (const p of e.winners) shown.tokens[p]++; updateTags(); await table.wait(700);
    if (e.spyBonus >= 0) { const s = { type: 'spyBonus', player: e.spyBonus }; say(tells(s)); await table.dropToken(e.spyBonus); shown.tokens[e.spyBonus]++; updateTags(); await table.wait(900); }
    last = e;
  },
  async gameEnd(e) { say(tells(e)); await table.wait(300); },
};
let last = null;
// Someone's card is shown. If we may see it, it comes up to us; otherwise only the sentence tells.
async function reveal(e, p, value, extra) {
  if (value == null) { await tellIt(e, 200); table.unthread(); return; }
  const c = seat(p).hand[0]; table.see(c, value); T.stage = { card: c }; busy(true); await table.arrange(520); await tellIt(e, extra + 700);
  T.stage = null; busy(false); if (!watching) hide(c); await table.arrange(420); if (!watching) table.see(c, null); table.unthread();
}
async function drain(id) { while (events.length) { const e = events.shift(); await show[e.type](e); if (id !== session) return; } if (watching && g.phase < ROUND_OVER) chances = odds(g, guess); updateTags(); counsel(); }

// ---- advice: from your own view only when you play, from the open hands when you watch
let chances = [], thinking = 0; const guess = rng(20261227);
const chance = (text, p, of = 1) => { const li = el('li', { className: 'chance' }, el('span', { textContent: text }), el('span', { textContent: `${Math.round(p * 100)}%` })); li.style.setProperty('--p', p / of); return li; };
async function counsel() {
  const box = $('#advice'), id = ++thinking; if (box.hidden || !g) return;
  if (watching && g.phase >= ROUND_OVER) return box.replaceChildren(el('p', { textContent: 'The chances come back with the next round.' }));
  if (watching) { const order = names.map((_, p) => p).filter(p => T.seats[p] && !seat(p).out).sort((a, b) => chances[b] - chances[a]); return box.replaceChildren(el('h2', { textContent: 'Chance to win this round' }), el('p', { textContent: 'You see every hand, but not the order of the deck.' }), el('ol', {}, ...order.map(p => chance(`${names[p]}, ${STYLES[styles[p]].toLowerCase()}`, chances[p] ?? 0)))); }
  const v = g.view(ME), mine = g.turn === ME && g.phase < ROUND_OVER, likely = el('ul');
  if (g.phase >= ROUND_OVER || !v.alive[ME]) return box.replaceChildren(el('p', { textContent: 'Advice comes back with the next round.' }));
  for (let q = 1; q < v.n; q++) if (v.alive[q]) { const b = belief(v, q), top = [...b.keys()].sort((x, y) => b[y] - b[x]).slice(0, 3).filter(c => b[c]); likely.append(el('li', { textContent: `${names[q]}: ${v.known[q] >= 0 ? `${NAMES[v.known[q]]}, for certain` : top.map(c => `${NAMES[c]} ${Math.round(b[c] * 100)}%`).join(', ')}` })); }
  const hands = [el('h2', { textContent: 'What they may hold' }), el('p', { textContent: 'By counting the cards you have seen.' }), likely], moves = mine ? g.legalMoves() : [];
  if (!mine) return box.replaceChildren(...hands);
  const a = advise(v, moves, guess), list = el('ol'), note = el('p', { textContent: 'Thinking…' }); box.replaceChildren(el('h2', { textContent: 'Your best moves' }), note, list, ...hands);
  for (let k = 0; k < 10; k++) { await new Promise(r => setTimeout(r)); if (id !== thinking) return; const best = a.run(200); list.replaceChildren(...best.slice(0, 4).map(o => chance(describe(o.move, v.phase === CHANCELLOR, names), o.win))); note.textContent = `Your chance to win the round, over ${a.deals.toLocaleString('en-US')} imagined deals.`; }
}

// ---- the player's own move
function choose() {
  return new Promise(done => {
    const moves = g.legalMoves(), hand = seat(ME).hand, playable = new Set(moves.map(m => m & 15)); let card = null, target = null, guess = null;
    const finish = m => { ask = null; tags.forEach(t => { t.classList.remove('pick', 'chosen'); t.tabIndex = -1; }); panel(); done(m); };
    if (g.phase === CHANCELLOR) return chancellor(moves, finish);
    const targetsOf = c => [...new Set(moves.filter(m => (m & 15) === c).map(m => m >> 4 & 15))].filter(q => q !== NOBODY);
    const forced = moves.length === 1 && playable.has(8) && hand.some(c => c.value === 5 || c.value === 7);
    const pick = c => { if (!playable.has(c.value)) return; if (T.selected === c) { T.selected = null; card = null; } else { T.selected = c; card = c.value; } guess = null; const q = card == null ? [] : targetsOf(card); target = q.length === 1 ? q[0] : null; table.arrange(260); draw(); };
    const aim = q => { if (card == null || !targetsOf(card).includes(q)) return; target = q; draw(); };
    const draw = () => {
      const qs = card == null ? [] : targetsOf(card), needs = qs.length > 0, name = q => q === ME ? 'Yourself' : names[q];
      tags.forEach((t, p) => { t.classList.toggle('pick', qs.length > 1 && qs.includes(p)); t.classList.toggle('chosen', needs && target === p); });
      const kids = [];
      if (card == null) {
        kids.push(el('h2', { textContent: 'Your turn' }), el('p', { textContent: forced ? `You hold the ${NAMES[hand.find(c => c.value !== 8).value]}, so you must play the Countess.` : 'Choose a card to play.' }));
        const row = el('div', { className: 'choices' }); for (const c of hand) { const b = cardButton(c.value, { disabled: !playable.has(c.value) }); b.onclick = () => pick(c); row.append(b); } kids.push(row);
      } else {
        kids.push(el('h2', { textContent: `Play the ${NAMES[card]}` }));
        if (card === 9) kids.push(el('p', { textContent: 'Playing the Princess puts you out of the round.' }));
        if (needs && qs.length > 1) { kids.push(el('p', { textContent: 'On whom?' })); const row = el('div', { className: 'choices' }); for (const q of qs) { const b = el('button', { type: 'button', className: 'pick-one', textContent: name(q), ariaPressed: String(q === target) }); b.onclick = () => aim(q); row.append(b); } kids.push(row); }
        else if (needs && target === ME) kids.push(el('p', { textContent: 'Everyone else is protected, so you must choose yourself.' }));
        else if (needs) kids.push(el('p', { textContent: `On ${names[target]}${g.n > 2 ? ', the only player you can choose' : ''}.` }));
        else if ([1, 2, 3, 7].includes(card)) kids.push(el('p', { textContent: 'Everyone else is protected, so it will have no effect.' }));
        if (card === 1 && needs) { kids.push(el('p', { textContent: 'Which card do they hold?' })); const row = el('div', { className: 'choices nine' }); for (let v = 0; v < 10; v++) if (v !== 1) { const b = cardButton(v, { ariaPressed: String(v === guess) }); b.onclick = () => { guess = v; draw(); }; row.append(b); } kids.push(row); }
        const ready = (!needs || target != null) && (card !== 1 || !needs || guess != null), go = el('button', { type: 'button', className: 'wax', disabled: !ready, textContent: card === 1 && ready && needs ? `Name the ${NAMES[guess]}` : `Play the ${NAMES[card]}` });
        go.onclick = () => finish(move(card, needs ? target : NOBODY, guess ?? 0)); const undo = el('button', { type: 'button', className: 'plain', textContent: 'Other card' }); undo.onclick = () => pick(T.selected);
        kids.push(go, undo, reader(card));
      }
      const had = $('#panel').contains(document.activeElement) ? document.activeElement.textContent : null; panel(...kids); if (had) ([...$('#panel').querySelectorAll('button:not(:disabled)')].find(b => b.textContent === had) ?? $('#panel').querySelector('button:not(:disabled)'))?.focus();
    };
    ask = { pick, target: aim }; draw();
  });
}
const reader = v => { const b = press('Read card', 'plain'); b.onclick = () => viewCard(v); return b; };
function chancellor(moves, finish) {
  const hand = seat(ME).hand;
  const pick = c => { T.selected = T.selected === c ? null : c; table.arrange(260); draw(); };
  const draw = () => {
    const kids = [el('h2', { textContent: 'Keep one card' })], c = T.selected;
    if (!c) { const row = el('div', { className: 'choices' }); for (const x of hand) { const b = cardButton(x.value); b.onclick = () => pick(x); row.append(b); } kids.push(el('p', { textContent: `The other${hand.length > 2 ? 's go' : ' goes'} to the bottom of the deck.` }), row); }
    else {
      const ms = moves.filter(m => (m & 15) === c.value); kids[0].textContent = `Keep the ${NAMES[c.value]}`; if (ms.length > 1) kids.push(el('p', { textContent: 'Which of the others goes at the very bottom?' }));
      for (const m of ms) { const low = m >> 8 & 15, b = el('button', { type: 'button', className: 'wax', textContent: ms.length > 1 ? `The ${NAMES[low]}` : `Keep the ${NAMES[c.value]}` }); b.style.marginRight = '8px'; b.onclick = () => finish(m); kids.push(b); }
      const u = el('button', { type: 'button', className: 'plain', textContent: 'Other card' }); u.onclick = () => pick(c); kids.push(u, reader(c.value));
    }
    panel(...kids);
  };
  ask = { pick }; draw();
}
const press = (text, className = 'wax') => el('button', { type: 'button', className, textContent: text });
function summary(over) {
  return new Promise(done => {
    const e = last, rows = el('table'), h = rows.insertRow(); for (const t of ['', 'Final card', 'Favor tokens']) h.append(el('th', { textContent: t }));
    names.forEach((n, p) => { const r = rows.insertRow(); if (e.winners.includes(p)) r.className = 'won'; const c = seat(p).hand[0]; for (const t of [n, seat(p).out ? 'Out' : c?.value != null ? NAMES[c.value] : 'Not shown', `${shown.tokens[p]} of ${TOKENS_TO_WIN[g.n]}`]) r.insertCell().textContent = t; });
    const won = over ? g.champions() : e.winners, title = over ? tells({ type: 'gameEnd', champions: won }) : tells(e), go = press(over ? 'Play again' : 'Deal the next round'), kids = [el('h2', { textContent: title })];
    if (e.spyBonus >= 0) kids.push(el('p', { textContent: tells({ type: 'spyBonus', player: e.spyBonus }) })); kids.push(rows, go); go.onclick = () => { panel(); done(true); };
    if (over) { const b = press('Change the table', 'plain'); b.onclick = () => { panel(); done(false); }; kids.push(b); }
    panel(...kids).classList.add('center'); go.focus({ preventScroll: true });
  });
}

// ---- the game
async function play(n, skill, seats) {
  table.halt(); watching = !!seats; styles = seats ?? []; paused = false; resume?.(); resume = null; chances = [];
  const id = ++session, seed = query.has('seed') ? +query.get('seed') : crypto.getRandomValues(new Uint32Array(1))[0];
  g = new Game(n, seed); names = (watching ? [HOST, ...CAST.slice(1)] : CAST).slice(0, n); random = rng(seed ^ 0x5bd1e995); bots = names.map((_, p) => watching ? styles[p] === 'sharp' ? thinker(1000) : PLAYERS[styles[p]] : p ? SKILL[skill][2](p) : null); events = []; last = null; hurry = false; ask = null;
  g.onEvent = e => events.push(watching ? e : redact(e, ME)); Object.assign(shown, { tokens: Array(n).fill(0), shield: Array(n).fill(0), turn: -1 });
  $('#b-advice').textContent = watching ? 'Chances' : 'Advice'; $('#start').hidden = true; $('#bar').hidden = false; $('#history ol').replaceChildren(); panel(); table.reset(n); pace(); table.fit(); makeTags();
  while (id === session) {
    if (g.phase === GAME_OVER) { const again = await summary(true); if (id !== session) return; return again ? play(n, skill, seats) : home(); }
    if (g.phase === ROUND_OVER) { if (g.round) await summary(false); if (id !== session) return; g.startRound(); }
    else if (!watching && g.turn === ME) { const m = await choose(); if (id !== session) return; g.act(m); }
    else {
      if (watching) { if ($('#panel').hidden) controls(); if (paused) await new Promise(r => { resume = r; }); if (id !== session) return; }
      else if (!hurry && seat(ME).out && $('#panel').hidden) { const b = press('Skip to the end of the round'); b.onclick = () => { hurry = true; pace(); panel(); }; panel(el('p', { textContent: 'You are out until the next round.' }), b); }
      await table.wait(260); if (id !== session) return; g.act(bots[g.turn](g.view(g.turn), g.legalMoves(), random));
    }
    if (g.phase >= ROUND_OVER) panel();
    await drain(id);
  }
}
// Watching: hold the game, or let it go on by one card
function controls() {
  const b = press(paused ? 'Continue' : 'Pause'), go = () => { const r = resume; resume = null; r?.(); }, kids = [b]; b.onclick = () => { paused = !paused; controls(); if (!paused) go(); $('#panel button').focus(); };
  if (paused) { const s = press('Next move', 'plain'); s.onclick = go; kids.push(s); } panel(...kids).classList.add('small');
}
function home() { session++; resume?.(); resume = null; fold('#advice', '#b-advice'); table.halt(); ask = null; panel(); $('#bar').hidden = true; $('#history').hidden = true; $('#b-history').ariaExpanded = 'false'; fold('#looks', '#b-look'); $('#labels').replaceChildren(); tags = []; $('#start').hidden = false; table.unthread(); table.light(-1); table.reset(2); showFan(); }
function showFan() { T.show = true; table.cards.forEach((c, i) => { table.see(c, i < 10 ? i : null); }); table.fit(); }

// ---- buttons, mouse and touch
const fold = (id, button) => { $(id).hidden = true; $(button).ariaExpanded = 'false'; };
const folds = [['#history', '#b-history'], ['#looks', '#b-look'], ['#advice', '#b-advice']], others = id => folds.forEach(f => { if (f[0] !== id) fold(...f); });
$('#b-advice').onclick = e => { others('#advice'); const h = $('#advice'); h.hidden = !h.hidden; e.currentTarget.ariaExpanded = String(!h.hidden); counsel(); };
$('#b-look').onclick = e => { others('#looks'); const h = $('#looks'); h.hidden = !h.hidden; e.currentTarget.ariaExpanded = String(!h.hidden); if (!h.hidden) h.querySelector('input:checked')?.focus(); };
$('#looks').addEventListener('keydown', e => { if (e.key === 'Escape') { fold('#looks', '#b-look'); $('#b-look').focus(); } });
$('#b-history').onclick = e => { others('#history'); const h = $('#history'); h.hidden = !h.hidden; e.currentTarget.ariaExpanded = String(!h.hidden); h.scrollTop = 1e6; };
$('#b-rules').onclick = () => view(table.guide, 'What every card does, in short');
const showPace = () => { $('#b-pace').ariaPressed = String(faster); };
$('#b-pace').onclick = () => { faster = !faster; remember({ faster }); pace(); showPace(); }; showPace();
$('#b-new').onclick = e => { const b = e.currentTarget; if (b.dataset.sure || g.phase === GAME_OVER) { delete b.dataset.sure; b.textContent = 'New game'; return home(); } b.dataset.sure = 1; b.textContent = 'End this game?'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'New game'; }, 3500); };
const canvas = $('#scene');
canvas.addEventListener('click', e => {
  if (!table) return; const c = table.at(e.clientX, e.clientY), p = table.seatAt(e.clientX, e.clientY);
  if (T.show) return c?.value != null && viewCard(c.value);
  if (c && ask && T.seats[ME].hand.includes(c)) return ask.pick(c);
  if (p > 0 && tags[p]?.classList.contains('pick')) return ask.target(p);
  if (c?.value != null && c.up) viewCard(c.value);
});
canvas.addEventListener('pointermove', e => {
  table?.tilt(e.clientX, e.clientY); if (!table || e.pointerType === 'touch') return; const c = table.at(e.clientX, e.clientY), mine = c && ask && T.seats[ME]?.hand.includes(c) ? c : null;
  canvas.style.cursor = mine ? 'pointer' : c?.value != null && c.up || T.show && c?.value != null ? 'zoom-in' : ''; if (mine !== T.hover) { const old = T.hover; T.hover = mine; for (const x of [old, mine]) if (x && T.seats[ME].hand.includes(x) && ask) table.fly(x, 140); }
});
addEventListener('resize', () => { if (table) { table.fit(); if (tags.length) placeTags(); } });

// ---- the look: the same choice on the start screen and during a game
const looks = await available(), first = [query.get('look'), saved.look, 'paper'].find(k => looks.includes(k));
document.querySelectorAll('.looks').forEach((box, i) => { radios(box, `look${i}`, looks.map(k => [k, `<b>${LOOKS[k][0]}</b><small>${LOOKS[k][1]}</small>`]), first); box.addEventListener('change', e => { e.stopPropagation(); wear(e.target.value); }); });
const dress = id => { document.body.dataset.look = id; document.querySelectorAll(`.looks input[value=${id}]`).forEach(r => { r.checked = true; }); };
const legend = t => document.querySelectorAll('.looks legend').forEach(l => { l.textContent = t; });
async function wear(id) { document.body.classList.add('dressing'); legend(`Look (changing to ${LOOKS[id][0].toLowerCase()}…)`); await new Promise(r => setTimeout(r, 30)); if (!await table.setLook(id)) return; document.body.classList.remove('dressing'); legend('Look'); dress(id); remember({ look: id }); if (tags.length) placeTags(); }
dress(first); table = await makeTable(canvas, first); T = table.T; showFan(); if (import.meta.env.DEV) window.debugTable = { T, game: () => g, table };
$('#deal').disabled = false; $('#deal').textContent = 'Deal the cards';
