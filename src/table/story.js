// Turns engine events into sentences. Feed it only events already redacted for the person reading.
import { NAMES } from '../engine/game.js';
export const the = c => (c === 9 || c === 8 || c === 7 || c === 6 ? 'the ' : /^[AEIOU]/.test(NAMES[c]) ? 'an ' : 'a ') + NAMES[c];
export const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

// names[reader] is 'You'. A spectator has no seat (reader -1) and sees every card.
export function tell(e, names, reader = 0) {
  const me = p => p === reader, who = p => me(p) ? 'You' : names[p], whom = p => me(p) ? 'you' : names[p], v = (p, you, they) => me(p) ? you : they;
  const p = e.player, q = e.target;
  switch (e.type) {
    case 'deal': return `${me(e.first) ? 'You go' : names[e.first] + ' goes'} first.`;
    case 'play': {
      const on = q == null ? '' : q === p ? v(p, ' on yourself', ' on themselves') : ` on ${whom(q)}`;
      return `${who(p)} ${v(p, 'play', 'plays')} ${the(e.card)}${on}${e.guess != null ? `, naming the ${NAMES[e.guess]}` : ''}.`;
    }
    case 'guess': return e.hit ? `Right! ${who(q)} ${v(q, 'have', 'has')} the ${NAMES[e.guess]}.` : `Wrong. ${who(q)} ${v(q, 'do', 'does')} not have the ${NAMES[e.guess]}.`;
    case 'peek': return reader < 0 ? `${names[p]} looks at ${names[q]}’s ${NAMES[e.secret]}.` : e.secret != null ? `${names[q]} is holding ${the(e.secret)}.` : `${names[p]} looks at ${me(q) ? 'your' : names[q] + '’s'} card.`;
    case 'compare': {
      const seen = reader < 0 ? `${names[p]}’s ${NAMES[e.secret[0]]} against ${names[q]}’s ${NAMES[e.secret[1]]}. ` : e.secret ? `Your ${NAMES[e.secret[me(p) ? 0 : 1]]} against ${names[me(p) ? q : p]}’s ${NAMES[e.secret[me(p) ? 1 : 0]]}. ` : '';
      return seen + (e.out < 0 ? 'The cards are equal, so nobody is out.' : `${who(e.out)} ${v(e.out, 'have', 'has')} the lower card.`);
    }
    case 'trade': return reader < 0 ? `${names[p]} now holds ${the(e.secret[0])}, and ${names[q]} ${the(e.secret[1])}.` : e.secret ? `You give up ${the(e.secret[me(p) ? 1 : 0])} and receive ${the(e.secret[me(p) ? 0 : 1])}.` : `${names[p]} and ${names[q]} trade cards.`;
    case 'discard': return `${who(p)} ${v(p, 'discard', 'discards')} ${the(e.card)}.`;
    case 'redraw': return e.from === 'deck' ? `${who(p)} ${v(p, 'draw', 'draws')} a new card.` : `The deck is empty, so ${whom(p)} ${v(p, 'take', 'takes')} the card set aside at the start.`;
    case 'out': return `${who(p)} ${v(p, 'are', 'is')} out of the round${e.card != null ? `, holding ${the(e.card)}` : ''}.`;
    case 'options': return `${who(p)} ${v(p, 'draw', 'draws')} ${e.count === 1 ? 'the last card' : 'two more cards'}.`;
    case 'return': return `${who(p)} ${v(p, 'put', 'puts')} ${e.count === 1 ? 'one card' : 'two cards'} on the bottom of the deck.`;
    case 'fizzle': return e.card === 6 ? 'The deck is empty, so nothing happens.' : 'Everyone else is protected, so nothing happens.';
    case 'roundEnd': {
      const w = e.winners, verb = w.length === 1 && !me(w[0]) ? 'wins' : 'win';
      const why = e.reason === 'deck' ? (w.length > 1 ? 'with equal highest cards' : 'with the highest card') : 'as the last one left';
      return `${w.includes(reader) ? list(['You', ...w.filter(x => x !== reader).map(x => names[x])]) : list(w.map(x => names[x]))} ${verb} the round ${why}.`;
    }
    case 'spyBonus': return `${who(p)} ${v(p, 'gain', 'gains')} an extra favor token: the only player left who used a Spy.`;
    case 'gameEnd': { const c = e.champions; return `${c.includes(reader) ? list(['You', ...c.filter(x => x !== reader).map(x => names[x])]) : list(c.map(x => names[x]))} ${c.length === 1 && !me(c[0]) ? 'wins' : 'win'} the game!`; }
  }
  return '';
}

// A move in words, for advice. In the Chancellor's choice the move says what to keep and what goes at the very bottom.
export function describe(m, choosing, names, me = 0) {
  const c = m & 15, q = m >> 4 & 15, x = m >> 8 & 15;
  if (choosing) return `Keep the ${NAMES[c]}${x < 15 && x !== q ? `, ${NAMES[x]} at the very bottom` : ''}`;
  return `${NAMES[c]}${q === 7 ? '' : ` on ${q === me ? 'yourself' : names[q]}`}${c === 1 && q !== 7 ? `, naming the ${NAMES[x]}` : ''}`;
}
