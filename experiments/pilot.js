import { match, pct } from './sim.js';
const T = performance.now(); const show = async (label, o) => { const t = performance.now(), m = await match(o); console.log(label.padEnd(34), `n=${o.n}`, 'win', m.win.map(pct).join(' '), '±' + pct(m.ci[0]), 'rounds/game', (m.rounds / m.games).toFixed(1), ((performance.now() - t) / 1000).toFixed(1) + 's'); };
for (const s of ['random', 'casual', 'aggressive', 'defensive', 'highCard', 'lowProfile', 'spyHunter', 'thinker100', 'thinker300'])
  for (const n of s.startsWith('t') ? [2, 4] : [2, 4]) await show(`${s} vs balanced`, { n, seats: [s, ...Array(n - 1).fill('balanced')], games: s.startsWith('t') ? 2000 : 20000, seed: 1 });
console.log('total', ((performance.now() - T) / 1000).toFixed(1) + 's');
