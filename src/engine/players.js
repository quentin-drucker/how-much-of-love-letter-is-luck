// Computer players. Each is (view, moves, random) => move and sees only what Game.view() allows.
import { TUNED } from './tuned.js';
import { Game, COPIES, NOBODY, CHANCELLOR, PLAY, move } from './game.js';

// What q may hold, as probabilities: every unaccounted-for card is equally likely, minus the ones ruled out.
// tell > 1 leans toward King and Prince for someone whose last card was the Countess.
export function belief(v, q, tell = 1) {
  const b = new Array(10).fill(0);
  if (v.known[q] >= 0) { b[v.known[q]] = 1; return b; }
  let sum = 0;
  for (let c = 0; c < 10; c++) if (!(v.ruledOut[q] >> c & 1)) { b[c] = v.unseen[c]; if (tell !== 1 && v.last[q] === 8 && (c === 5 || c === 7)) b[c] *= tell; sum += b[c]; }
  if (sum) for (let c = 0; c < 10; c++) b[c] /= sum;
  return b;
}

// One scoring rule, many temperaments: a strategy is a list of weights for these considerations.
export const FEATURES = ['knockOut', 'risk', 'peek', 'handmaid', 'keepHighLate', 'keepHighEarly', 'princessEarly', 'spy', 'chancellor',
  'kingGain', 'countess', 'hitLeader', 'princeHitHigh', 'princeSelf', 'keepGuard', 'exposed', 'baron', 'keepHandmaid', 'keepSpy', 'tell'];
const I = Object.fromEntries(FEATURES.map((f, i) => [f, i]));
const vec = o => FEATURES.map(f => o[f] ?? 0);

export function weighted(w) {
  const choose = (v, moves, random) => {
    if (moves.length === 1) return moves[0];
    let alive = 0; for (let q = 0; q < v.n; q++) alive += v.alive[q];
    const late = 1 / (1 + v.deckLeft / alive), avg = mean(v.unseen);
    const seen = v.seenMe.some(Boolean);
    const spyTaken = v.spy.some((s, q) => s && q !== v.me && v.alive[q]);
    const keepScore = k => {
      let s = k / 9 * (w[I.keepHighLate] * late + w[I.keepHighEarly] * (1 - late));
      if (k === 9) s += w[I.princessEarly] * (1 - late);
      else if (k === 1) s += w[I.keepGuard] * (1 - late);
      else if (k === 4) s += w[I.keepHandmaid] * (1 - late);
      else if (k === 0) s += w[I.keepSpy] * (1 - late);
      return s;
    };
    const beliefs = []; const about = q => beliefs[q] ??= belief(v, q, w[I.tell]);
    let best = -Infinity, pick = moves[0], ties = 1;
    for (const m of moves) {
      let s;
      if (v.phase === CHANCELLOR) s = keepScore(m & 15);
      else {
        const c = m & 15, q = m >> 4 & 15, k = c === v.hand ? v.drawn : v.hand;
        s = keepScore(k);
        if (seen && k === v.hand) s += w[I.exposed];
        if (q !== NOBODY && q !== v.me) s += w[I.hitLeader] * v.tokens[q] / v.goal;
        if (c === 0) { if (!v.spy[v.me] && !spyTaken) s += w[I.spy]; }
        else if (c === 4) s += w[I.handmaid];
        else if (c === 6) { if (v.deckLeft) s += w[I.chancellor]; }
        else if (c === 8) s += w[I.countess];
        else if (c === 9) s += 10 * w[I.risk];
        else if (c === 5 && q === v.me) s += k === 9 ? 10 * w[I.risk] : w[I.princeSelf] * (avg - k) / 9;
        else if (q !== NOBODY) {
          const b = about(q);
          if (c === 1) s += w[I.knockOut] * b[m >> 8 & 15];
          else if (c === 2) { let sure = 0; for (const x of b) sure += x * x; s += w[I.peek] * (1 - sure); }
          else if (c === 3) { let win = 0, lose = 0; for (let x = 0; x < 10; x++) if (x < k) win += b[x]; else if (x > k) lose += b[x]; s += w[I.baron] + w[I.knockOut] * win + w[I.risk] * lose; }
          else { let e = 0; for (let x = 0; x < 10; x++) e += x * b[x]; if (c === 5) s += w[I.knockOut] * b[9] + w[I.princeHitHigh] * (e - avg) / 9; else s += w[I.kingGain] * (e - k) / 9; }
        }
      }
      if (s > best + 1e-9) { best = s; pick = m; ties = 1; } else if (s > best - 1e-9 && random() * ++ties < 1) pick = m;
    }
    return pick;
  };
  choose.weights = w;
  return choose;
}
function mean(u) { let s = 0, n = 0; for (let c = 0; c < 10; c++) { s += c * u[c]; n += u[c]; } return n ? s / n : 4; }

// Counts cards and plays the odds. The base the other temperaments bend away from.
export const BALANCED = { knockOut: 1, risk: -1, peek: .2, handmaid: .25, keepHighLate: .5, keepHighEarly: .05, princessEarly: -.2, spy: .15, chancellor: .15,
  kingGain: .3, countess: 0, hitLeader: .1, princeHitHigh: .3, princeSelf: .3, keepGuard: .05, exposed: -.3, baron: 0, keepHandmaid: .05, keepSpy: 0, tell: 2 };
const style = o => weighted(vec({ ...BALANCED, ...o }));

// Weights evolved separately for each number of players (experiments/tune.js)
const evolved = TUNED.map(w => w && weighted(w));
function tuned(v, moves, r) { return evolved[v.n](v, moves, r); }

const random = (v, moves, r) => moves[Math.floor(r() * moves.length)];
// Plays like someone's first evening: never throws away the Princess, but does not track what has been played.
const casual = (v, moves, r) => {
  const ok = moves.filter(m => v.phase === CHANCELLOR || ((m & 15) !== 9 && !((m & 15) === 5 && (m >> 4 & 15) === v.me && (v.hand === 9 || v.drawn === 9))
    && !((m & 15) === 3 && Math.max(v.hand === 3 ? v.drawn : v.hand, 0) < 5)));
  const use = ok.length ? ok : moves;
  if (v.phase === CHANCELLOR) return use.reduce((a, b) => (b & 15) > (a & 15) ? b : a);
  const cards = [...new Set(use.map(m => m & 15))], c = cards[Math.floor(r() * cards.length)], mine = use.filter(m => (m & 15) === c);
  return mine[Math.floor(r() * mine.length)];
};

// Thinks ahead: deals out the unseen cards in many plausible ways, plays each option to the end of the
// round with balanced players in every seat, and picks the option that earns the most.
export function thinker(playouts = 300, inner = tuned) {
  const g = new Game(2);
  return (v, moves, r) => {
    if (moves.length === 1) return moves[0];
    const live = moves.map(m => ({ m, sum: 0, n: 0 })); let pool = live;
    // Halving: spread the budget evenly, drop the worse half, repeat
    const rounds = Math.max(1, Math.ceil(Math.log2(live.length))), share = playouts / rounds;
    for (let k = 0; k < rounds; k++) {
      for (let i = 0, reps = Math.max(1, Math.round(share / pool.length)); i < reps; i++) {
        const deal = imagine(v, r);
        for (const o of pool) { load(g, v, deal); g.act(o.m); o.sum += playOut(g, v, inner, r); o.n++; }
      }
      pool = pool.slice().sort((a, b) => b.sum / b.n - a.sum / a.n).slice(0, Math.max(1, Math.ceil(pool.length / 2)));
    }
    return pool[0].m;
  };
}
export function playOut(g, v, inner, r) {
  const before = v.tokens;
  while (g.phase === PLAY || g.phase === CHANCELLOR) g.act(inner(g.view(g.turn), g.legalMoves(), r));
  let others = 0; for (let q = 0; q < v.n; q++) if (q !== v.me) others += g.tokens[q] - before[q];
  return g.tokens[v.me] - before[v.me] - others / (v.n - 1);
}
// A random arrangement of the cards v cannot see that agrees with everything v knows.
export function imagine(v, r) {
  const cards = []; for (let c = 0; c < 10; c++) for (let i = 0; i < v.unseen[c]; i++) cards.push(c);
  const hands = v.known.slice(), need = [];
  for (let q = 0; q < v.n; q++) if (q !== v.me && v.alive[q] && hands[q] < 0) need.push(q);
  for (let tries = 0; ; tries++) {
    for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = cards[i]; cards[i] = cards[j]; cards[j] = t; }
    if (tries > 200 || need.every((q, i) => !(v.ruledOut[q] >> cards[i] & 1))) break;  // rare contradictions: accept after 200 tries
  }
  need.forEach((q, i) => { hands[q] = cards[i]; });
  const rest = cards.slice(need.length), aside = v.asideLeft ? rest.pop() : -1, deck = [], put = new Map(v.bottom);
  for (let i = 0; i < v.deckLeft; i++) deck.push(put.has(i) ? put.get(i) : rest.pop());
  return { hands, deck, aside };
}
export function load(g, v, d) {
  const me = v.me;
  g.n = v.n; g.phase = v.phase; g.turn = v.turn; g.seed = 1; g.round = 1; g.onEvent = null;
  g.know.fill(-1); g.knowDeck.fill(-1); g.saw.fill(0); g.alive.fill(0); g.hand.fill(-1);
  for (let q = 0; q < v.n; q++) {
    g.tokens[q] = v.tokens[q]; g.alive[q] = v.alive[q]; g.shield[q] = v.shield[q]; g.spy[q] = v.spy[q]; g.last[q] = v.last[q]; g.ruledOut[q] = v.ruledOut[q];
    g.hand[q] = q === me ? v.hand : v.alive[q] ? d.hands[q] : -1;
    if (v.known[q] >= 0) g.know[me * 6 + q] = v.known[q];
    if (v.seenMe[q]) { g.know[q * 6 + me] = v.hand; g.saw[q * 6 + me] = 1; }
  }
  for (let c = 0; c < 10; c++) g.shown[c] = v.shown[c];
  g.top = 1; g.end = 1 + d.deck.length; for (let i = 0; i < d.deck.length; i++) g.deck[i + 1] = d.deck[i];
  for (const [i, c] of v.bottom) g.knowDeck[me * 32 + i + 1] = c;
  g.aside = d.aside; g.drawn = v.drawn; g.drawnAt = 0; g.options = v.options.slice(); g.winners = 0; g.spyBonus = -1;
}

export const PLAYERS = {
  random,                                                       // any legal move
  casual,                                                       // sensible, but does not count cards
  balanced: style({}),                                          // counts cards, plays the odds
  aggressive: style({ knockOut: 1.6, risk: -.4, handmaid: 0, peek: .05, keepGuard: .25, baron: .3, princeHitHigh: .5, hitLeader: .3 }),
  defensive: style({ risk: -2, handmaid: .8, peek: .35, chancellor: .4, baron: -.5, keepGuard: 0, exposed: -.8, princessEarly: -.4, keepHandmaid: .3 }),
  highCard: style({ keepHighLate: 2.5, keepHighEarly: 2, princessEarly: 0 }),          // greedy: always sits on the highest card
  lowProfile: style({ keepHighEarly: -.6, princessEarly: -1, countess: .4, chancellor: .3 }),  // sheds high cards until late
  spyHunter: style({ spy: 1.5, keepSpy: -.3 }),
  tuned,                                                        // evolved balance of all of the above
};
export { style, vec, COPIES };
