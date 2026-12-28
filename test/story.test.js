import test from 'node:test'; import assert from 'node:assert/strict';
import { Game, ROUND_OVER, redact, rng } from '../src/engine/game.js';
import { PLAYERS } from '../src/engine/players.js';
import { tell, describe } from '../src/table/story.js';

test('every event the player may see becomes a clean sentence, and hidden cards stay out of it', () => {
  const names = ['You', 'Isolde', 'Corvin', 'Mirabel', 'Osric', 'Thessaly'], quiet = new Set(['hand', 'draw']);
  for (let i = 0; i < 1500; i++) {
    const n = 2 + i % 5, g = new Game(n, i), r = rng(i);
    g.onEvent = e => {
      const s = redact(e, 0), text = tell(s, names); if (e.seenBy && !e.seenBy.includes(0)) assert.equal('secret' in s, false);
      if (!quiet.has(e.type)) { assert.match(text, /^[A-Z].*[.!]$/, e.type); assert.doesNotMatch(text, /undefined|null|NaN|You (is|has|plays|does|discards|draws)\b/); }
      if (e.type === 'peek' && !e.seenBy.includes(0)) assert.doesNotMatch(text, /holding/);
    };
    g.startRound(); while (g.phase < ROUND_OVER) g.act(PLAYERS.random(g.view(g.turn), g.legalMoves(), r));
  }
});

test('a spectator reads names, never "you", and every move can be described', () => {
  const names = ['Rosalind', 'Isolde', 'Corvin', 'Mirabel', 'Osric', 'Thessaly'];
  for (let i = 0; i < 600; i++) {
    const n = 2 + i % 5, g = new Game(n, i), r = rng(i);
    g.onEvent = e => { if (e.type !== 'hand' && e.type !== 'draw') { const t = tell(e, names, -1); assert.match(t, /^[A-Z].*[.!]$/, e.type); assert.doesNotMatch(t, /undefined|null|NaN|\byou/i); } };
    g.startRound(); while (g.phase < ROUND_OVER) { for (const m of g.legalMoves()) assert.doesNotMatch(describe(m, g.phase === 1, names, g.turn), /undefined/); g.act(PLAYERS.random(g.view(g.turn), g.legalMoves(), r)); }
  }
});
