// Love Letter (2019 edition) rules. No graphics, no strategy: the screen and the simulations both run on this.
// A Game holds everything, hidden cards included. Players must only ever be given view(p).

export const NAMES = ['Spy', 'Guard', 'Priest', 'Baron', 'Handmaid', 'Prince', 'Chancellor', 'King', 'Countess', 'Princess'];
export const COPIES = [2, 6, 2, 2, 2, 2, 2, 1, 1, 1];
export const TOKENS_TO_WIN = [0, 0, 6, 5, 4, 3, 3];
export const NOBODY = 7;                       // "no target" in an encoded move
export const PLAY = 0, CHANCELLOR = 1, ROUND_OVER = 2, GAME_OVER = 3;
const SPY = 0, GUARD = 1, PRIEST = 2, BARON = 3, HANDMAID = 4, PRINCE = 5, CHANC = 6, KING = 7, COUNTESS = 8, PRINCESS = 9;
const MAXP = 6, DECK = 32;                     // 21 cards plus the ones Chancellors put back

// A move is one small number: card | target << 4 | guess << 8.
// In the CHANCELLOR phase: keep | first returned << 4 | second returned << 8 (15 = none).
export const move = (card, target = NOBODY, guess = 0) => card | target << 4 | guess << 8;
export const cardOf = m => m & 15, targetOf = m => m >> 4 & 15, guessOf = m => m >> 8 & 15;

export function rng(seed) {                    // mulberry32
  let a = seed >>> 0;
  return () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const mix = (a, b) => Math.imul(a ^ b + 0x9E3779B9, 0x85EBCA6B) ^ a >>> 13;

export class Game {
  constructor(n, seed = 1) {
    if (!(n >= 2 && n <= 6)) throw new RangeError('Love Letter needs 2 to 6 players');
    this.n = n; this.seed = seed; this.round = 0; this.phase = ROUND_OVER;
    this.first = Math.floor(rng(mix(seed, -1))() * n);
    this.tokens = new Uint8Array(MAXP);
    this.hand = new Int8Array(MAXP); this.alive = new Uint8Array(MAXP);
    this.shield = new Uint8Array(MAXP); this.spy = new Uint8Array(MAXP);
    this.last = new Int8Array(MAXP);           // last card each player put down
    this.deck = new Int8Array(DECK); this.top = 0; this.end = 0; this.aside = -1; this.faceUp = [];
    this.shown = new Uint8Array(10);           // how many of each card lie face up
    this.turn = 0; this.drawn = -1; this.drawnAt = -1; this.options = [];
    this.winners = 0; this.spyBonus = -1;
    // What each player has legitimately learned. know[p*6+q]: the card p knows q holds, or -1.
    this.know = new Int8Array(MAXP * MAXP);
    this.knowDeck = new Int8Array(MAXP * DECK);  // cards p put on the bottom, by position
    this.saw = new Uint8Array(MAXP * MAXP);      // public: p was shown the card q still holds
    this.ruledOut = new Uint16Array(MAXP);       // public: cards q cannot be holding, as bits
    this.onEvent = null;                         // (event) => void; event.seenBy lists who may see event.secret
  }

  copyFrom(g) {
    this.n = g.n; this.seed = g.seed; this.round = g.round; this.phase = g.phase; this.first = g.first;
    for (const k of ['tokens', 'hand', 'alive', 'shield', 'spy', 'last', 'deck', 'shown', 'know', 'knowDeck', 'saw', 'ruledOut']) this[k].set(g[k]);
    this.top = g.top; this.end = g.end; this.aside = g.aside; this.faceUp = g.faceUp.slice();
    this.turn = g.turn; this.drawn = g.drawn; this.drawnAt = g.drawnAt; this.options = g.options.slice();
    this.winners = g.winners; this.spyBonus = g.spyBonus;
    return this;
  }

  emit(type, data) { if (this.onEvent) this.onEvent({ type, ...data }); }

  startRound() {
    if (this.phase !== ROUND_OVER) throw new Error('the round is not over');
    this.round++;
    const cards = COPIES.flatMap((c, v) => Array(c).fill(v)), r = rng(mix(this.seed, this.round));
    for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
    return this.deal(cards);
  }

  deal(cards) {                                // split out so tests can stack the deck
    this.deck.set(cards); this.end = cards.length; this.top = 0;
    this.shown.fill(0); this.spy.fill(0); this.shield.fill(0); this.last.fill(-1);
    this.know.fill(-1); this.knowDeck.fill(-1); this.saw.fill(0); this.ruledOut.fill(0);
    this.winners = 0; this.spyBonus = -1; this.options = [];
    this.aside = this.deck[this.top++];
    this.faceUp = [];
    if (this.n === 2) for (let i = 0; i < 3; i++) { const c = this.deck[this.top++]; this.faceUp.push(c); this.shown[c]++; }
    for (let p = 0; p < MAXP; p++) { this.alive[p] = p < this.n ? 1 : 0; this.hand[p] = p < this.n ? this.deck[this.top++] : -1; }
    if (this.onEvent) {
      this.emit('deal', { first: this.first, faceUp: this.faceUp.slice() });
      for (let p = 0; p < this.n; p++) this.emit('hand', { player: p, secret: this.hand[p], seenBy: [p] });
    }
    this.phase = PLAY; this.beginTurn(this.first);
    return this;
  }

  beginTurn(p) {
    this.turn = p; this.shield[p] = 0;
    this.drawnAt = this.top; this.drawn = this.deck[this.top++];
    this.emit('draw', { player: p, secret: this.drawn, seenBy: [p] });
  }

  canTarget(q) { return this.alive[q] && !this.shield[q] && q !== this.turn; }

  legalMoves() {
    const out = [];
    if (this.phase === CHANCELLOR) {
      const o = this.options;
      for (let i = 0; i < o.length; i++) {
        if (o.indexOf(o[i]) !== i) continue;
        const rest = o.filter((_, j) => j !== i);
        out.push(o[i] | rest[0] << 4 | (rest.length > 1 ? rest[1] : 15) << 8);
        if (rest.length > 1 && rest[0] !== rest[1]) out.push(o[i] | rest[1] << 4 | rest[0] << 8);
      }
      return out;
    }
    if (this.phase !== PLAY) return out;
    const a = this.hand[this.turn], b = this.drawn;
    if ((a === COUNTESS && (b === KING || b === PRINCE)) || (b === COUNTESS && (a === KING || a === PRINCE))) return [move(COUNTESS)];
    this.movesFor(a, out);
    if (b !== a) this.movesFor(b, out);
    return out;
  }

  movesFor(c, out) {
    if (c === GUARD || c === PRIEST || c === BARON || c === KING || c === PRINCE) {
      let any = c === PRINCE;
      if (c === PRINCE) out.push(move(c, this.turn));
      for (let q = 0; q < this.n; q++) if (this.canTarget(q)) {
        any = true;
        if (c === GUARD) { for (let v = 0; v < 10; v++) if (v !== GUARD) out.push(move(c, q, v)); } else out.push(move(c, q));
      }
      if (!any) out.push(move(c));             // everyone is protected: played with no effect
    } else out.push(move(c));
  }

  act(m) {
    if (this.phase === CHANCELLOR) return this.returnCards(m);
    if (this.phase !== PLAY) throw new Error('no move to make now');
    const t = this.turn, c = m & 15, q = m >> 4 & 15, v = m >> 8 & 15;
    if (c !== this.drawn) { this.hand[t] = this.drawn; this.unsee(t); }
    this.drawn = -1;
    this.notePlay(t, c);
    this.shown[c]++; this.last[t] = c;
    this.emit('play', { player: t, card: c, target: q === NOBODY ? null : q, guess: c === GUARD && q !== NOBODY ? v : null });
    switch (c) {
      case SPY: this.spy[t] = 1; break;
      case HANDMAID: this.shield[t] = 1; break;
      case PRINCESS: this.knockOut(t); break;
      case CHANC: if (this.lookAtDeck()) return; break;
      case PRINCE: this.redraw(q); break;
      case GUARD: case PRIEST: case BARON: case KING:
        if (q === NOBODY) this.emit('fizzle', { player: t, card: c }); else this.aim(c, t, q, v);
    }
    this.endTurn();
  }

  aim(c, t, q, v) {
    const h = this.hand, k = this.know;
    if (c === GUARD) {
      const hit = h[q] === v;
      this.emit('guess', { player: t, target: q, guess: v, hit });
      if (hit) this.knockOut(q); else this.ruledOut[q] |= 1 << v;
    } else if (c === PRIEST) {
      k[t * MAXP + q] = h[q]; this.saw[t * MAXP + q] = 1;
      this.emit('peek', { player: t, target: q, secret: h[q], seenBy: [t] });
    } else if (c === BARON) {
      const out = h[t] === h[q] ? -1 : h[t] < h[q] ? t : q;
      this.emit('compare', { player: t, target: q, out, secret: [h[t], h[q]], seenBy: [t, q] });
      if (out < 0) { k[t * MAXP + q] = h[q]; k[q * MAXP + t] = h[t]; this.saw[t * MAXP + q] = this.saw[q * MAXP + t] = 1; }
      else { const w = out === t ? q : t, low = h[out]; this.knockOut(out); this.ruledOut[w] |= (2 << low) - 1; }
    } else {
      [h[t], h[q]] = [h[q], h[t]];
      for (let p = 0; p < this.n; p++) { const a = p * MAXP + t, b = p * MAXP + q; [k[a], k[b]] = [k[b], k[a]]; [this.saw[a], this.saw[b]] = [this.saw[b], this.saw[a]]; }
      k[t * MAXP + q] = h[q]; k[q * MAXP + t] = h[t]; this.saw[t * MAXP + q] = this.saw[q * MAXP + t] = 1;
      [this.ruledOut[t], this.ruledOut[q]] = [this.ruledOut[q], this.ruledOut[t]];
      this.emit('trade', { player: t, target: q, secret: [h[t], h[q]], seenBy: [t, q] });
    }
  }

  // Seeing card c go down tells the table something about the card player t kept.
  notePlay(t, c) {
    for (let p = 0; p < this.n; p++) {
      if (p === t) continue;
      const i = p * MAXP + t, drew = this.knowDeck[p * DECK + this.drawnAt];
      if (drew >= 0) { if (c !== drew) this.know[i] = drew; }
      else if (this.know[i] === c) this.know[i] = -1;
    }
    // Playing a card already ruled out means it was the new one, so the old one stayed. Otherwise start over.
    if (!(this.ruledOut[t] >> c & 1)) this.ruledOut[t] = 0;
    if (c === KING || c === PRINCE) this.ruledOut[t] |= 1 << COUNTESS;
  }

  unsee(q) { for (let p = 0; p < this.n; p++) this.saw[p * MAXP + q] = 0; }

  knockOut(p) {
    const c = this.hand[p]; this.alive[p] = 0; this.hand[p] = -1; this.shown[c]++;
    this.emit('out', { player: p, card: c });
  }

  redraw(q) {
    const c = this.hand[q]; this.shown[c]++;
    if (c === SPY) this.spy[q] = 1;
    this.emit('discard', { player: q, card: c });
    this.ruledOut[q] = 0; this.unsee(q);
    if (c === PRINCESS) { this.alive[q] = 0; this.hand[q] = -1; this.emit('out', { player: q, card: null }); return; }
    const fromDeck = this.top < this.end, at = this.top;
    this.hand[q] = fromDeck ? this.deck[this.top++] : this.aside;
    if (!fromDeck) this.aside = -1;
    for (let p = 0; p < this.n; p++) this.know[p * MAXP + q] = fromDeck ? this.knowDeck[p * DECK + at] : -1;
    this.emit('redraw', { player: q, from: fromDeck ? 'deck' : 'aside', secret: this.hand[q], seenBy: [q] });
  }

  lookAtDeck() {
    const t = this.turn, k = Math.min(2, this.end - this.top);
    if (!k) { this.emit('fizzle', { player: t, card: CHANC }); return false; }
    this.options = [this.hand[t]];
    for (let i = 0; i < k; i++) this.options.push(this.deck[this.top++]);
    this.phase = CHANCELLOR;
    this.emit('options', { player: t, count: k, secret: this.options.slice(), seenBy: [t] });
    return true;
  }

  returnCards(m) {
    const t = this.turn, back = [m >> 4 & 15]; if ((m >> 8 & 15) !== 15) back.push(m >> 8 & 15);
    this.hand[t] = m & 15; this.options = []; this.ruledOut[t] = 0; this.unsee(t);
    for (let p = 0; p < this.n; p++) if (p !== t) this.know[p * MAXP + t] = -1;
    for (const c of back) { this.knowDeck[t * DECK + this.end] = c; this.deck[this.end++] = c; }
    this.phase = PLAY;
    this.emit('return', { player: t, count: back.length, secret: { keep: m & 15, back }, seenBy: [t] });
    this.endTurn();
  }

  endTurn() {
    let left = 0; for (let p = 0; p < this.n; p++) left += this.alive[p];
    if (left === 1 || this.top >= this.end) return this.endRound(left);
    let p = this.turn; do p = (p + 1) % this.n; while (!this.alive[p]);
    this.beginTurn(p);
  }

  endRound(left) {
    let best = -1, spies = 0;
    for (let p = 0; p < this.n; p++) if (this.alive[p]) {
      if (this.hand[p] > best) best = this.hand[p];
      if (this.spy[p]) { spies++; this.spyBonus = p; }
    }
    if (spies !== 1) this.spyBonus = -1;
    const won = [];
    for (let p = 0; p < this.n; p++) if (this.alive[p] && this.hand[p] === best) { won.push(p); this.winners |= 1 << p; this.tokens[p]++; }
    if (this.spyBonus >= 0) this.tokens[this.spyBonus]++;
    // Ties: a random tied player starts the next round
    this.first = won[won.length > 1 ? Math.floor(rng(mix(this.seed, ~this.round))() * won.length) : 0];
    this.phase = this.champions().length ? GAME_OVER : ROUND_OVER;
    this.emit('roundEnd', { reason: left === 1 ? 'last player' : 'deck', hands: left === 1 ? null : [...this.hand.slice(0, this.n)], winners: won, spyBonus: this.spyBonus, tokens: [...this.tokens.slice(0, this.n)] });
    if (this.phase === GAME_OVER) this.emit('gameEnd', { champions: this.champions() });
  }

  champions() { const out = []; for (let p = 0; p < this.n; p++) if (this.tokens[p] >= TOKENS_TO_WIN[this.n]) out.push(p); return out; }

  // Everything player p may use, and nothing else. unseen[] counts cards p cannot account for:
  // other hands p does not know, the deck, and the set-aside card.
  view(p) {
    const n = this.n, mine = this.turn === p, unseen = new Array(10), known = new Array(n), alive = new Array(n), shield = new Array(n), spy = new Array(n), last = new Array(n), ruledOut = new Array(n), seenMe = new Array(n);
    for (let v = 0; v < 10; v++) unseen[v] = COPIES[v] - this.shown[v];
    if (mine && this.phase === CHANCELLOR) for (const c of this.options) unseen[c]--;
    else { if (this.hand[p] >= 0) unseen[this.hand[p]]--; if (mine && this.drawn >= 0) unseen[this.drawn]--; }
    for (let q = 0; q < n; q++) {
      alive[q] = this.alive[q]; shield[q] = this.shield[q]; spy[q] = this.spy[q]; last[q] = this.last[q]; ruledOut[q] = this.ruledOut[q];
      known[q] = q !== p && alive[q] ? this.know[p * MAXP + q] : -1;
      if (known[q] >= 0) unseen[known[q]]--;
      seenMe[q] = alive[q] && this.saw[q * MAXP + p];
    }
    const bottom = [];                         // [how many cards lie above it, card] for cards p put back
    for (let i = this.top; i < this.end; i++) { const c = this.knowDeck[p * DECK + i]; if (c >= 0) { bottom.push([i - this.top, c]); unseen[c]--; } }
    return { me: p, n, phase: this.phase, turn: this.turn, hand: this.hand[p], drawn: mine ? this.drawn : -1, options: mine ? this.options.slice() : [],
      deckLeft: this.end - this.top, asideLeft: this.aside >= 0, faceUp: this.faceUp, shown: this.shown.slice(), unseen, known, alive, shield, spy, last, ruledOut, seenMe, bottom,
      tokens: this.tokens.slice(0, n), goal: TOKENS_TO_WIN[n] };
  }
}

// An event as player p is allowed to see it.
export function redact(event, p) {
  if (!event.seenBy || event.seenBy.includes(p)) return event;
  const { secret, ...rest } = event; return rest;
}
