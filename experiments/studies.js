// Studies that look inside single rounds. Each runs on a worker over [from, to) and returns plain sums.
import { Game, COPIES, rng, PLAY, ROUND_OVER } from '../src/engine/game.js';
import { belief } from '../src/engine/players.js';
import { player } from './sim.js';

const grid = (a, b) => Array.from({ length: a }, () => new Array(b).fill(0));
const finish = (g, ps, r) => { while (g.phase < ROUND_OVER) g.act(ps[g.turn](g.view(g.turn), g.legalMoves(), r)); };
const share = (g, p) => { let k = 0; for (let q = 0; q < g.n; q++) k += g.winners >> q & 1; return (g.winners >> p & 1) / k; };
const seedOf = (seed, i) => Math.imul(seed + i, 0x9E3779B1) >>> 0;

// Random line-ups at one table: which style does best against everything? Full games.
export function mixedTables({ n, styles, seed, from, to }) {
  const out = styles.map(() => [0, 0, 0]);
  for (let i = from; i < to; i++) {
    const g = new Game(n, seedOf(seed, i)), r = rng(seedOf(seed, i) ^ 77), who = Array.from({ length: n }, () => Math.floor(r() * styles.length)), ps = who.map(w => player(styles[w]));
    while (g.phase === ROUND_OVER) { g.startRound(); finish(g, ps, r); }
    const ch = g.champions();
    for (let p = 0; p < n; p++) { const x = ch.includes(p) ? 1 / ch.length : 0, o = out[who[p]]; o[0]++; o[1] += x; o[2] += x * x; }
  }
  return out;
}

// Equal players, single rounds: starting card, seat, guesses, the Countess, the Spy, how rounds end.
export function insideRounds({ n, spec, seed, from, to }) {
  const ps = Array(n).fill(player(spec)), out = { rounds: to - from, start: grid(10, 2), seat: new Array(n).fill(0), end: { deck: 0, last: 0 }, turns: 0, finalCard: new Array(10).fill(0),
    guess: grid(12, 2), named: grid(10, 2), outBy: new Array(10).fill(0), countess: { played: 0, royal: 0, expected: 0, forced: 0 }, spy: { rounds: 0, used: 0, bonus: 0 }, tie: 0 };
  for (let i = from; i < to; i++) {
    const g = new Game(n, seedOf(seed, i)), r = rng(seedOf(seed, i) ^ 77); g.startRound();
    const first = g.first, start = [...g.hand.slice(0, n)]; let turn = 0;
    while (g.phase < ROUND_OVER) {
      const v = g.view(g.turn), ms = g.legalMoves(), m = ps[g.turn](v, ms, r), c = m & 15, q = m >> 4 & 15, playing = g.phase === PLAY;
      let before = 0; for (let p = 0; p < n; p++) before += g.alive[p];
      if (playing) {
        turn++;
        if (c === 1 && q !== 7) { const t = Math.min(11, Math.floor((turn - 1) / n)), hit = g.hand[q] === (m >> 8 & 15) ? 1 : 0; out.guess[t][0]++; out.guess[t][1] += hit; out.named[m >> 8 & 15][0]++; out.named[m >> 8 & 15][1] += hit; }
        if (c === 8) {
          const kept = g.hand[g.turn] === 8 ? g.drawn : g.hand[g.turn]; let w = (g.turn + 1) % n; while (!g.alive[w]) w = (w + 1) % n;
          const b = belief({ ...g.view(w), ruledOut: new Array(n).fill(0) }, g.turn);   // what a rival would think without the tell
          out.countess.played++; out.countess.royal += kept === 5 || kept === 7 ? 1 : 0; out.countess.expected += b[5] + b[7]; out.countess.forced += ms.length === 1 ? 1 : 0;
        }
      }
      g.act(m);
      if (playing) { let after = 0; for (let p = 0; p < n; p++) after += g.alive[p]; out.outBy[c] += before - after; }
    }
    out.turns += turn; let left = 0; for (let p = 0; p < n; p++) left += g.alive[p]; out.end[left === 1 ? 'last' : 'deck']++;
    for (let p = 0; p < n; p++) { const x = share(g, p); out.start[start[p]][0]++; out.start[start[p]][1] += x; out.seat[(p - first + n) % n] += x; if (x) { out.finalCard[g.hand[p]] += x; if (x < 1) out.tie += x; } if (g.spy[p]) out.spy.used++; }
    if (g.spyBonus >= 0) out.spy.bonus++;
  }
  return out;
}

// The same two-player deal played twice with the players swapped. If one chair wins both times, the cards decided it.
export function chairSwap({ a, b, seed, from, to }) {
  const out = { deals: to - from, sameChair: 0, aBoth: 0, bBoth: 0, other: 0 };
  for (let i = from; i < to; i++) {
    const w = [0, 1].map(k => { const g = new Game(2, seedOf(seed, i)), r = rng(seedOf(seed, i) ^ 77 + k); g.startRound(); finish(g, k ? [player(b), player(a)] : [player(a), player(b)], r); return g.winners; });
    if (w[0] === 3 || w[1] === 3) out.other++; else if (w[0] === w[1]) out.sameChair++; else if (w[0] === 1) out.aBoth++; else out.bBoth++;
  }
  return out;
}

// Every option on the very first turn, each tried on the same deals and played out by tuned players.
// Value: tokens earned in the round minus the average rival's.
export function opening({ n, hand, drawn, seed, from, to }) {
  const inner = player('tuned'), g = new Game(n), sums = new Map(), r = rng(seedOf(seed, from));
  const rest = COPIES.flatMap((c, v) => Array(c).fill(v)); rest.splice(rest.indexOf(hand), 1); rest.splice(rest.indexOf(drawn), 1);
  const lead = 1 + (n === 2 ? 3 : 0);
  for (let i = from; i < to; i++) {
    for (let k = rest.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [rest[k], rest[j]] = [rest[j], rest[k]]; }
    const deck = [...rest.slice(0, lead), hand, ...rest.slice(lead, lead + n - 1), drawn, ...rest.slice(lead + n - 1)], base = new Game(n); base.first = 0; base.deal(deck);
    const finishAndScore = key => {
      while (g.phase < ROUND_OVER) g.act(inner(g.view(g.turn), g.legalMoves(), r));
      let others = 0; for (let p = 1; p < n; p++) others += g.tokens[p];
      const x = g.tokens[0] - others / (n - 1), s = sums.get(key) ?? [0, 0, 0]; s[0]++; s[1] += x; s[2] += x * x; sums.set(key, s);
    };
    for (const m of base.legalMoves()) { const q = m >> 4 & 15; if (q > 1 && q !== 7) continue; g.copyFrom(base); g.act(m); finishAndScore(m); }   // rivals are interchangeable on turn one
  }
  return [...sums];
}
