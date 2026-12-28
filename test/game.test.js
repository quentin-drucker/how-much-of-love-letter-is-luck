import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, COPIES, move, redact, PLAY, CHANCELLOR, ROUND_OVER, GAME_OVER, TOKENS_TO_WIN, NOBODY, rng } from '../src/engine/game.js';

// Stack the deck: aside, [3 face up if two players], one hand each, then the draw pile. Player 0 starts.
function stacked(hands, pile, { aside = 1, faceUp = [1, 1, 1], tokens } = {}) {
  const g = new Game(hands.length); g.first = 0; if (tokens) g.tokens.set(tokens);
  g.log = []; g.onEvent = e => g.log.push(e);
  return g.deal([aside, ...(hands.length === 2 ? faceUp : []), ...hands, ...pile]);
}
const has = (g, type) => g.log.some(e => e.type === type);

test('the deck has the 21 cards of the 2019 edition', () => {
  assert.equal(COPIES.reduce((a, b) => a + b), 21); assert.deepEqual(COPIES, [2, 6, 2, 2, 2, 2, 2, 1, 1, 1]);
  assert.deepEqual(TOKENS_TO_WIN.slice(2), [6, 5, 4, 3, 3]);
});
test('setup: one card aside, and three face up only with two players', () => {
  for (let n = 2; n <= 6; n++) {
    const g = new Game(n, 5).startRound();
    assert.equal(g.faceUp.length, n === 2 ? 3 : 0); assert.equal(g.end - g.top, 21 - 1 - (n === 2 ? 3 : 0) - n - 1);
  }
});
test('Guard: a right guess knocks out, a wrong one does not, Guard cannot be named', () => {
  let g = stacked([1, 5, 4], [2, 1, 1, 1]);
  assert(!g.legalMoves().some(m => (m & 15) === 1 && (m >> 4 & 15) !== NOBODY && (m >> 8 & 15) === 1));
  g.act(move(1, 1, 5)); assert.equal(g.alive[1], 0); assert.equal(g.turn, 2);
  g = stacked([1, 5, 4], [2, 1, 1, 1]); g.act(move(1, 1, 4)); assert.equal(g.alive[1], 1);
});
test('Priest shows the card to the player who used it and nobody else', () => {
  const g = stacked([2, 9, 4], [3, 1, 1, 1]); g.act(move(2, 1));
  const e = g.log.find(e => e.type === 'peek');
  assert.equal(redact(e, 0).secret, 9); assert.equal('secret' in redact(e, 1), false); assert.equal('secret' in redact(e, 2), false);
  assert.equal(g.know[1], 9); assert.equal(g.view(2).known[1], -1);
});
test('Baron: the lower card is out either way round, and a tie does nothing', () => {
  let g = stacked([3, 5, 4], [7, 1, 1]); g.act(move(3, 1)); assert.equal(g.alive[1], 0);
  g = stacked([3, 5, 4], [2, 1, 1]); g.act(move(3, 1)); assert.equal(g.alive[0], 0); assert.equal(g.turn, 1);
  g = stacked([3, 5, 4], [5, 1, 1]); g.act(move(3, 1)); assert.deepEqual([...g.alive.slice(0, 3)], [1, 1, 1]);
});
test('everyone else protected by Handmaids: Guard, Priest, Baron, King fizzle; the Prince must hit yourself', () => {
  for (const c of [1, 2, 3, 7, 5]) {
    const g = stacked([c, 4, 4], [4, 1, 1, 0, 1, 1, 1]);
    g.act(move(4)); g.act(move(4)); g.act(move(4));   // 0, 1 and 2 each play a Handmaid
    assert.equal(g.turn, 0); assert.equal(g.shield[0], 0, 'your own protection ends on your turn');
    const mine = g.legalMoves().filter(m => (m & 15) === c);
    assert.deepEqual(mine, [c === 5 ? move(5, 0) : move(c)]);
    g.act(mine[0]); assert.deepEqual([...g.alive.slice(0, 3)], [1, 1, 1]); assert.equal(has(g, 'fizzle'), c !== 5);
  }
});
test('Prince on yourself: discard and redraw; a discarded Spy counts', () => {
  const g = stacked([5, 2, 3], [0, 7, 1, 1]); g.act(move(5, 0));
  assert.equal(g.hand[0], 7); assert.equal(g.spy[0], 1); assert.equal(g.shown[0], 1);
});
test('Prince on the Princess: out, with no new card', () => {
  const g = stacked([5, 9, 3], [1, 1, 1, 1]); const left = g.end - g.top; g.act(move(5, 1));
  assert.equal(g.alive[1], 0); assert.equal(g.end - g.top, left - 1, 'only the next player drew');
});
test('Prince with an empty deck: the player takes the set-aside card', () => {
  const g = stacked([5, 2, 3], [1], { aside: 8 }); g.act(move(5, 1));
  assert.equal(g.phase, ROUND_OVER); assert.equal(g.hand[1], 8); assert.deepEqual(g.log.find(e => e.type === 'roundEnd').winners, [1]);
});
test('Chancellor: two cards, one card, or none left', () => {
  let g = stacked([6, 2, 3], [1, 7, 0, 1, 1]); g.act(move(6)); assert.equal(g.phase, CHANCELLOR); assert.deepEqual(g.options, [1, 7, 0]);
  assert.equal(g.legalMoves().length, 6);
  g.act(7 | 0 << 4 | 1 << 8); assert.equal(g.hand[0], 7); assert.deepEqual([...g.deck.slice(g.end - 2, g.end)], [0, 1]);
  g = stacked([6, 2, 3], [1, 7]); g.act(move(6)); assert.deepEqual(g.options, [1, 7]); assert.equal(g.legalMoves().length, 2);
  g.act(7 | 1 << 4 | 15 << 8); assert.equal(g.phase, PLAY); assert.equal(g.turn, 1); assert.equal(g.drawn, 1);
  g = stacked([6, 2, 3], [1]); g.act(move(6)); assert(has(g, 'fizzle')); assert.equal(g.phase, ROUND_OVER);
});
test('Countess: forced with the King or a Prince, optional otherwise', () => {
  for (const c of [5, 7]) for (const [a, b] of [[c, 8], [8, c]]) assert.deepEqual(stacked([a, 2, 3], [b, 1, 1]).legalMoves(), [move(8)]);
  assert(stacked([8, 2, 3], [6, 1, 1]).legalMoves().length > 1);
});
test('King trades hands, and both players know what they gave away', () => {
  const g = stacked([7, 2, 3], [9, 1, 1, 1]); g.act(move(7, 1));
  assert.equal(g.hand[0], 2); assert.equal(g.hand[1], 9); assert.equal(g.view(0).known[1], 9); assert.equal(g.view(1).known[0], 2); assert.equal(g.view(2).known[1], -1);
});
test('Princess: playing it puts you out', () => { const g = stacked([9, 2, 3], [1, 1, 1]); g.act(move(9)); assert.equal(g.alive[0], 0); });
test('deck runs out: highest card wins; tied players all score', () => {
  const g = stacked([1, 6, 2], [6]); g.act(move(1, 2, 9));
  assert.deepEqual([...g.tokens.slice(0, 3)], [1, 1, 0]); assert([0, 1].includes(g.first));
});
test('Spy bonus: only if one player still in the round used a Spy, on top of the win', () => {
  let g = stacked([0, 5, 2], [7]); g.act(move(0)); assert.deepEqual([...g.tokens.slice(0, 3)], [2, 0, 0], 'winner with the only Spy gets two');
  g = stacked([0, 9, 2], [7]); g.act(move(0)); assert.deepEqual([...g.tokens.slice(0, 3)], [1, 1, 0], 'loser with the only Spy still gets one');
  g = stacked([0, 0, 2], [3, 4]); g.act(move(0)); g.act(move(0)); assert.equal(g.spyBonus, -1, 'two players with a Spy cancel out');
  g = stacked([0, 0, 2], [0, 4]); // both Spies in one hand still give one token
  g.act(move(0)); g.spy[0] = 1; g.act(move(4)); assert.equal(g.tokens[0], 1);
  g = stacked([0, 3, 9], [1, 5, 1, 1]); g.act(move(0)); g.act(move(3, 0)); assert.equal(g.alive[0], 0);
  g.act(move(1, 1, 5)); assert.equal(g.spyBonus, -1, 'a Spy played by someone knocked out does not count');
});
test('several players can win the game at once', () => {
  const g = stacked([1, 6, 2], [6], { tokens: [4, 4, 0] }); g.act(move(1, 2, 9)); assert.equal(g.phase, GAME_OVER); assert.deepEqual(g.champions(), [0, 1]);
});
test('10,000 random games: cards are conserved, views never contradict or leak the truth, every game ends', () => {
  const r = rng(99);
  for (let i = 0; i < 10000; i++) {
    const g = new Game(2 + i % 5, i); let turns = 0;
    while (g.phase !== GAME_OVER) {
      if (g.phase === ROUND_OVER) { g.startRound(); continue; }
      const all = [...COPIES].map((c, v) => c - g.shown[v]);
      for (let k = g.top; k < g.end; k++) all[g.deck[k]]--;
      if (g.aside >= 0) all[g.aside]--;
      if (g.phase === CHANCELLOR) { for (const c of g.options) all[c]--; } else if (g.drawn >= 0) all[g.drawn]--;
      for (let p = 0; p < g.n; p++) if (g.alive[p] && !(g.phase === CHANCELLOR && p === g.turn)) all[g.hand[p]]--;
      assert(all.every(x => x === 0), 'a card was lost or duplicated');
      for (let p = 0; p < g.n; p++) if (g.alive[p]) {
        const v = g.view(p); assert(v.unseen.every(x => x >= 0));
        for (let q = 0; q < g.n; q++) if (q !== p && g.alive[q] && !(g.phase === CHANCELLOR && q === g.turn)) {
          if (v.known[q] >= 0) assert.equal(v.known[q], g.hand[q]);
          assert(!(v.ruledOut[q] >> g.hand[q] & 1), 'ruled out a card the player really holds');
        }
        if (p !== g.turn) { assert.equal(v.drawn, -1); assert.equal(v.options.length, 0); }
      }
      const ms = g.legalMoves(); g.act(ms[Math.floor(r() * ms.length)]); assert(++turns < 2000);
    }
  }
});
test('every kind of player finishes games legally, and deals imagined by the thinker fit what it knows', async () => {
  const { PLAYERS, thinker, imagine } = await import('../src/engine/players.js');
  const kinds = [...Object.values(PLAYERS), thinker(20)], r = rng(7);
  for (let i = 0; i < 300; i++) {
    const g = new Game(2 + i % 5, i);
    while (g.phase !== GAME_OVER) {
      if (g.phase === ROUND_OVER) { g.startRound(); continue; }
      const v = g.view(g.turn), ms = g.legalMoves(), d = imagine(v, r), left = v.unseen.slice();
      for (let q = 0; q < g.n; q++) if (q !== v.me && v.alive[q] && v.known[q] < 0) left[d.hands[q]]--;
      const put = new Map(v.bottom); d.deck.forEach((c, k) => { if (!put.has(k)) left[c]--; }); if (d.aside >= 0) left[d.aside]--;
      assert(left.every(x => x === 0), 'imagined deal must use exactly the unseen cards');
      const m = kinds[(i + g.turn) % kinds.length](v, ms, r); assert(ms.includes(m)); g.act(m);
    }
  }
});
