// Runs games across all CPU cores. match({ n, seats, games, seed }) plays `games` full games with the named
// strategy in each seat; seats are rotated from game to game so every strategy starts equally often.
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Game, rng, ROUND_OVER, GAME_OVER } from '../src/engine/game.js';
import { PLAYERS, weighted, thinker } from '../src/engine/players.js';

const cache = new Map();
export function player(spec) {                  // 'balanced', 'thinker300', or a list of weights
  const k = JSON.stringify(spec);
  if (!cache.has(k)) cache.set(k, Array.isArray(spec) ? weighted(spec) : PLAYERS[spec] ?? thinker(+/^thinker(\d+)$/.exec(spec)[1]));
  return cache.get(k);
}

// Plays one game; seats[i] is the strategy that sits in chair (i + shift) % n. Returns shares by strategy index.
export function playGame(n, seats, seed, shift) {
  const g = new Game(n, seed), r = rng(seed ^ 0x5bd1e995), at = p => (p - shift + n) % n, wins = new Array(n).fill(0);
  let rounds = 0; const roundWins = new Array(n).fill(0), spies = new Array(n).fill(0);
  while (g.phase !== GAME_OVER) {
    if (g.phase === ROUND_OVER) g.startRound();
    while (g.phase < ROUND_OVER) g.act(seats[at(g.turn)](g.view(g.turn), g.legalMoves(), r));
    rounds++; let k = 0; for (let p = 0; p < n; p++) k += g.winners >> p & 1;
    for (let p = 0; p < n; p++) if (g.winners >> p & 1) roundWins[at(p)] += 1 / k;
    if (g.spyBonus >= 0) spies[at(g.spyBonus)]++;
  }
  const ch = g.champions(); for (const p of ch) wins[at(p)] += 1 / ch.length;   // shared wins are split
  return { wins, roundWins, spies, rounds };
}

function runChunk({ n, seats, seed, from, to }) {
  const ps = seats.map(player), z = () => new Array(n).fill(0), out = { games: to - from, wins: z(), wins2: z(), roundWins: z(), spies: z(), rounds: 0 };
  for (let i = from; i < to; i += n) {          // one deck, played once per rotation: a single observation
    const sum = z();
    for (let k = 0; k < n; k++) {
      const x = playGame(n, ps, Math.imul(seed + i / n, 0x9E3779B1) >>> 0, k);
      for (let s = 0; s < n; s++) { sum[s] += x.wins[s]; out.roundWins[s] += x.roundWins[s]; out.spies[s] += x.spies[s]; }
      out.rounds += x.rounds;
    }
    for (let s = 0; s < n; s++) { out.wins[s] += sum[s]; out.wins2[s] += (sum[s] / n) ** 2; }
  }
  return out;
}

let pool = null; const queue = [];
export function runJob(job) {
  pool ??= Array.from({ length: Math.max(1, availableParallelism() - 4) }, () => {
    const w = new Worker(fileURLToPath(import.meta.url)); w.free = true; w.unref();
    w.on('message', m => { w.job.resolve(m); w.free = true; next(); }); w.on('error', e => { w.job.reject(e); });
    return w;
  });
  return new Promise((resolve, reject) => { queue.push({ job, resolve, reject }); next(); });
}
function next() { for (const w of pool) if (w.free && queue.length) { w.free = false; w.job = queue.shift(); w.ref(); w.postMessage(w.job.job); } else if (w.free) w.unref(); }

export async function match({ n, seats, games, seed }) {
  games = Math.ceil(games / n) * n; const size = Math.max(n, Math.ceil(games / 40 / n) * n), jobs = [];
  for (let a = 0; a < games; a += size) jobs.push(runJob({ n, seats, seed, from: a, to: Math.min(games, a + size) }));
  const parts = await Promise.all(jobs), sum = k => parts.reduce((t, p) => t.map((x, i) => x + p[k][i]), new Array(n).fill(0));
  const wins = sum('wins'), wins2 = sum('wins2'), rounds = parts.reduce((t, p) => t + p.rounds, 0);
  return { n, seats, games, seed, rounds, win: wins.map(x => x / games), ci: wins.map((x, i) => 1.96 * Math.sqrt(Math.max(0, wins2[i] * n / games - (x / games) ** 2) / (games / n))),
    roundWin: sum('roundWins').map(x => x / rounds), spyPerRound: sum('spies').map(x => x / rounds) };
}
export const pct = x => (100 * x).toFixed(1) + '%';

// Other studies live in studies.js and are called by name on the workers.
if (!isMainThread) parentPort.on('message', async job => parentPort.postMessage(job.study ? (await import('./studies.js'))[job.study](job) : runChunk(job)));
