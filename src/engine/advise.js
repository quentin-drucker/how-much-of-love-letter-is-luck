// Advice for a person: what to play, who may hold what, and who is winning. Same rules as the computer players:
// advise() and situation() work only from what one seat may know. odds() is for spectators, who see every hand.
import { Game, COPIES, NAMES, TOKENS_TO_WIN, PLAY, CHANCELLOR, ROUND_OVER } from './game.js';
import { PLAYERS, imagine, load, playOut } from './players.js';

// Tries every option on the same imagined deals. Call run() until satisfied; the weaker options stop early.
export function advise(v, moves, random) {
  const g = new Game(2), all = moves.map(m => ({ m, sum: 0, wins: 0, n: 0 })); let live = all, deals = 0;
  const best = () => live = live.slice().sort((a, b) => b.sum / b.n - a.sum / a.n);
  return {
    run(k) {
      for (; k > 0; k--) {
        const deal = imagine(v, random); deals++;
        for (const o of live) { load(g, v, deal); g.act(o.m); o.sum += playOut(g, v, PLAYERS.tuned, random); o.wins += g.winners >> v.me & 1; o.n++; }
        if (deals === 200 && live.length > 8) best().length = 8;
      }
      return best().map(o => ({ move: o.m, win: o.wins / o.n, value: o.sum / o.n }));
    },
    get deals() { return deals; },
  };
}

// Each player's chance of winning the round when all hands are open but the deck is not
export function odds(game, random, playouts = 240) {
  const g = new Game(game.n), out = new Array(game.n).fill(0);
  for (let i = 0; i < playouts; i++) {
    g.copyFrom(game); g.knowDeck.fill(-1);
    for (let a = g.end - 1; a > g.top; a--) { const b = g.top + Math.floor(random() * (a - g.top + 1)); [g.deck[a], g.deck[b]] = [g.deck[b], g.deck[a]]; }
    while (g.phase < ROUND_OVER) g.act(PLAYERS.tuned(g.view(g.turn), g.legalMoves(), random));
    let k = 0; for (let p = 0; p < g.n; p++) k += g.winners >> p & 1; for (let p = 0; p < g.n; p++) out[p] += (g.winners >> p & 1) / k / playouts;
  }
  return out;
}

// A real table, as its owner describes it, turned into the view a computer player gets.
// hand: the 2 cards to choose from (up to 3 when keep is true: a Chancellor's choice). seen[c]: cards c lying face up.
// rivals, in turn order: { out, shield, spy, known, not, sawMe }; known and not are cards or -1.
export function situation({ hand, seen, spy = false, keep = false, rivals }) {
  const n = rivals.length + 1, bad = error => ({ error });
  if (hand.length < 2) return bad(keep ? 'Add the cards you are choosing from.' : 'Add the two cards you are choosing between.');
  if (rivals.every(r => r.out)) return bad('Everyone else is out, so you have won the round.');
  const unseen = COPIES.map((c, v) => c - seen[v]), take = c => { unseen[c]--; };
  hand.forEach(take); for (const r of rivals) if (!r.out && r.known >= 0) take(r.known);
  const over = unseen.findIndex(x => x < 0); if (over >= 0) return bad(`That is more copies of the ${NAMES[over]} than the deck has (${COPIES[over]}).`);
  if (n === 2 && seen.reduce((a, b) => a + b) < 3) return bad('With two players, three cards start face up. Add them to the cards on the table.');
  const alive = [1, ...rivals.map(r => r.out ? 0 : 1)], deckLeft = 20 - seen.reduce((a, b) => a + b) - rivals.filter(r => !r.out).length - hand.length;
  if (deckLeft < 0) return bad('That is more cards than the deck has. Check the cards face up.');
  const of = (mine, f) => [mine, ...rivals.map(f)];
  const view = { me: 0, n, phase: keep ? CHANCELLOR : PLAY, turn: 0, hand: hand[0], drawn: keep ? -1 : hand[1], options: keep ? hand.slice() : [], deckLeft, asideLeft: true, faceUp: [], shown: seen.slice(), unseen,
    known: of(-1, r => r.out ? -1 : r.known ?? -1), alive, shield: of(0, r => +!!r.shield), spy: of(+spy, r => +!!r.spy), last: of(-1, () => -1), ruledOut: of(0, r => r.not >= 0 ? 1 << r.not : 0), seenMe: of(0, r => !r.out && !!r.sawMe), bottom: [], tokens: new Array(n).fill(0), goal: TOKENS_TO_WIN[n] };
  const g = new Game(2); load(g, view, imagine(view, Math.random));
  return { view, moves: g.legalMoves() };
}
