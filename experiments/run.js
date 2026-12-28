// All reported simulations. Usage: node experiments/run.js [scale]   (scale 0.02 = smoke test)
import { writeFileSync } from 'node:fs';
import { match, runJob, pct } from './sim.js';
import { TUNED } from '../src/engine/tuned.js';
import { FEATURES } from '../src/engine/players.js';
const scale = +(process.argv[2] ?? 1), N = x => Math.max(40, Math.round(x * scale)), NS = [2, 3, 4, 5, 6];
let seed = 500_000_000; const fresh = () => seed += 5_000_000;
const STYLES = ['random', 'casual', 'balanced', 'aggressive', 'defensive', 'highCard', 'lowProfile', 'spyHunter', 'tuned'];
const add = (a, b) => typeof a === 'number' ? a + b : Array.isArray(a) ? a.map((x, i) => add(x, b[i])) : Object.fromEntries(Object.keys(a).map(k => [k, add(a[k], b[k])]));
async function study(name, args, total, chunks = 40) {
  const size = Math.ceil(total / chunks), s = fresh(), jobs = [];
  for (let a = 0; a < total; a += size) jobs.push(runJob({ study: name, ...args, seed: s, from: a, to: Math.min(total, a + size) }));
  return Promise.all(jobs);
}
const out = { made: new Date().toISOString(), scale }; const t0 = performance.now();
const step = async (name, f) => { const t = performance.now(); out[name] = await f(); console.log(name, ((performance.now() - t) / 1000).toFixed(1) + 's'); };
const vs = (a, b, n, games) => match({ n, seats: [a, ...Array(n - 1).fill(b)], games: N(games), seed: fresh() });

await step('ladder', async () => { const rows = []; for (const n of NS) for (const [a, b] of [['thinker300', 'casual'], ['tuned', 'random'], ['tuned', 'casual'], ['casual', 'random'], ['balanced', 'casual'], ['tuned', 'balanced'], ['thinker300', 'tuned']]) rows.push({ a, b, ...await vs(a, b, n, a[1] === 'h' ? 12000 : 100000) }); return rows; });
await step('duels', async () => { const rows = []; for (const a of STYLES) for (const b of STYLES) if (a < b) rows.push({ a, b, ...await vs(a, b, 2, 100000) }); return rows; });
await step('mixed', async () => { const rows = []; for (const n of NS) { const p = (await study('mixedTables', { n, styles: STYLES }, N(400000))).reduce(add); STYLES.forEach((s, i) => { const [k, w, w2] = p[i], m = w / k; rows.push({ n, style: s, games: k, win: m, edge: m * n, ci: 1.96 * Math.sqrt((w2 / k - m * m) / k) }); }); } return rows; });
await step('inside', async () => { const o = {}; for (const n of NS) o[n] = (await study('insideRounds', { n, spec: 'tuned' }, N(1000000))).reduce(add); return o; });
await step('insideCasual', async () => { const o = {}; for (const n of NS) o[n] = (await study('insideRounds', { n, spec: 'casual' }, N(300000))).reduce(add); return o; });
await step('swap', async () => { const rows = []; for (const [a, b] of [['tuned', 'random'], ['tuned', 'casual'], ['tuned', 'balanced'], ['tuned', 'tuned'], ['thinker300', 'casual']]) rows.push({ a, b, ...(await study('chairSwap', { a, b }, N(a[1] === 'h' ? 10000 : 200000))).reduce(add) }); return rows; });
await step('ablation', async () => { const rows = []; for (const n of NS) for (const [f, vals] of [['spy', [-1, 0, .5, 1, 2]], ['tell', [1]], ['princessEarly', [-2, 0, 2]], ['handmaid', [-1, 2]], ['exposed', [0]], ['hitLeader', [0]]]) for (const x of vals) { const w = TUNED[n].slice(); w[FEATURES.indexOf(f)] = x; rows.push({ feature: f, value: x, tunedValue: TUNED[n][FEATURES.indexOf(f)], ...await match({ n, seats: [w, ...Array(n - 1).fill('tuned')], games: N(100000), seed: fresh() }), seats: undefined }); } return rows; });
await step('thinking', async () => { const rows = []; for (const n of [2, 4]) for (const k of [30, 100, 300, 1000]) rows.push({ playouts: k, ...await vs('thinker' + k, 'tuned', n, k > 300 ? 6000 : 12000) }); return rows; });
await step('openings', async () => { const rows = []; for (const n of NS) for (let a = 0; a < 10; a++) for (let b = a; b < 10; b++) { if (a === b && a > 6) continue; const parts = await study('opening', { n, hand: a, drawn: b }, N(20000), 20), m = new Map(); for (const p of parts) for (const [k, s] of p) m.set(k, m.has(k) ? add(m.get(k), s) : s); rows.push({ n, cards: [a, b], options: [...m].map(([k, [c, x, x2]]) => ({ card: k & 15, target: (k >> 4 & 15) === 7 ? null : (k >> 4 & 15) ? 'rival' : (k & 15) === 5 ? 'self' : null, guess: (k & 15) === 1 ? k >> 8 & 15 : null, value: x / c, se: Math.sqrt((x2 / c - (x / c) ** 2) / c) })).sort((x, y) => y.value - x.value) }); } return rows; });
writeFileSync(new URL(scale === 1 ? '../results/data.json' : '../results/smoke.json', import.meta.url), JSON.stringify(out));
console.log('done in', ((performance.now() - t0) / 1000).toFixed(0) + 's');
