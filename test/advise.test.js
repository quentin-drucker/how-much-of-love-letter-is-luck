import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, rng, move, cardOf, targetOf, guessOf, PLAY, CHANCELLOR, ROUND_OVER } from '../src/engine/game.js';
import { PLAYERS } from '../src/engine/players.js';
import { advise, odds, situation } from '../src/engine/advise.js';

const seen = o => Array.from({ length: 10 }, (_, c) => o[c] ?? 0), rival = o => ({ known: -1, not: -1, ...o });

test('a real table described by hand gives the same view and moves as the engine', () => {
  let checked = 0, choices = 0; const r = rng(5);
  for (let seed = 1; seed < 400; seed++) {
    const n = 2 + seed % 5, g = new Game(n, seed); g.startRound();
    while (g.phase < ROUND_OVER) {
      const v = g.view(g.turn), t = g.turn, at = k => (t + k) % n, keep = g.phase === CHANCELLOR;
      if (!v.bottom.length && v.asideLeft && !(keep && v.options.length < 3 && v.deckLeft)) {
        const s = situation({ hand: keep ? v.options : [v.hand, v.drawn], seen: v.shown, spy: !!v.spy[t], keep, rivals: Array.from({ length: n - 1 }, (_, i) => { const q = at(i + 1); return { out: !v.alive[q], shield: v.shield[q], spy: v.spy[q], known: v.known[q], not: -1, sawMe: v.seenMe[q] }; }) });
        assert.equal(s.error, undefined); assert.equal(s.view.deckLeft, v.deckLeft); assert.deepEqual(s.view.unseen, v.unseen);
        const turned = keep ? s.moves : s.moves.map(m => move(cardOf(m), targetOf(m) === 7 ? 7 : at(targetOf(m)), guessOf(m)));
        assert.deepEqual(turned.sort(), g.legalMoves().sort()); checked++; choices += keep;
      }
      g.act(PLAYERS.casual(v, g.legalMoves(), r));
    }
  }
  assert.ok(checked > 1000 && choices > 50);
});

test('impossible tables are explained, not guessed at', () => {
  const s = o => situation({ hand: [1, 2], seen: seen({ 1: 3 }), rivals: [rival()], ...o }).error;
  assert.equal(s({}), undefined);
  assert.match(s({ hand: [1] }), /two cards/); assert.match(s({ seen: seen({ 9: 2, 1: 2 }) }), /Princess/); assert.match(s({ seen: seen({}) }), /three cards/);
  assert.match(s({ rivals: [rival({ out: true })] }), /won the round/); assert.match(s({ hand: [9, 2], rivals: [rival({ known: 9 })] }), /Princess/);
  assert.match(s({ seen: [2, 6, 1, 2, 2, 2, 2, 1, 1, 0], hand: [2, 9] }), /more/);
});

test('advice takes a certain win and never throws the Princess away', () => {
  const sure = situation({ hand: [1, 2], seen: seen({ 1: 3 }), rivals: [rival({ known: 7 })] }), a = advise(sure.view, sure.moves, rng(1)).run(300)[0];
  assert.equal(a.move, move(1, 1, 7)); assert.equal(a.win, 1);
  const hold = situation({ hand: [9, 4], seen: seen({ 1: 3 }), rivals: [rival()] });
  assert.equal(cardOf(advise(hold.view, hold.moves, rng(1)).run(200)[0].move), 4);
});

test('odds add up to one, follow the open hands and leave the game alone', () => {
  const g = new Game(4, 11); g.startRound(); const before = JSON.stringify(g), o = odds(g, rng(2), 100);
  assert.ok(Math.abs(o.reduce((a, b) => a + b) - 1) < 1e-9); assert.equal(JSON.stringify(g), before);
});
