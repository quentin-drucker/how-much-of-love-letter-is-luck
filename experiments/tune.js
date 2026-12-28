// Evolves strategy weights for each player count: sample 80 weight lists, keep the best 16, narrow in, repeat.
// Rivals are drawn from all the named styles plus the current champion, so it cannot specialize against one.
import { writeFileSync } from 'node:fs';
import { match, pct } from './sim.js';
import { BALANCED, vec, FEATURES } from '../src/engine/players.js';
import { rng } from '../src/engine/game.js';
const r = rng(2026), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const STYLES = ['balanced', 'aggressive', 'defensive', 'highCard', 'spyHunter', 'balanced'], POP = 80, KEEP = 16, GENS = 30;
const out = [null, null];
for (let n = 2; n <= 6; n++) {
  let mean = vec(BALANCED), sd = mean.map((_, i) => FEATURES[i] === 'tell' ? 2 : .4), seed = 10_000_000 * n;
  for (let gen = 0; gen < GENS; gen++) {
    // Half the tables: named styles. Half: copies of the current champion.
    const tables = [0, 1, 2, 3].map(t => Array.from({ length: n - 1 }, () => t % 2 ? mean.slice() : STYLES[Math.floor(r() * STYLES.length)]));
    const pop = Array.from({ length: POP }, (_, i) => i ? mean.map((m, k) => FEATURES[k] === 'tell' ? Math.max(.2, m + sd[k] * gauss()) : m + sd[k] * gauss()) : mean.slice());
    const games = gen < 20 ? 1500 : 4000; seed += 100_000;
    const fit = await Promise.all(pop.map(async w => (await Promise.all(tables.map((t, j) => match({ n, seats: [w, ...t], games, seed: seed + j * 10_000 })))).reduce((a, m) => a + m.win[0], 0) / 4));
    const best = fit.map((f, i) => [f, i]).sort((a, b) => b[0] - a[0]).slice(0, KEEP).map(x => pop[x[1]]);
    mean = mean.map((_, k) => best.reduce((a, w) => a + w[k], 0) / KEEP);
    sd = mean.map((m, k) => Math.sqrt(best.reduce((a, w) => a + (w[k] - m) ** 2, 0) / KEEP) * .9 + sd[k] * .1 + .01);
    if (gen % 10 === 9) console.log(`n=${n} gen ${gen + 1}: best ${pct(Math.max(...fit))}, champion ${pct(fit[0])}`);
  }
  out.push(mean.map(x => +x.toFixed(3)));
}
writeFileSync(new URL('../src/engine/tuned.js', import.meta.url), `// Made by experiments/tune.js. One list per player count, in the order of FEATURES in players.js:\n// ${FEATURES.join(', ')}\nexport const TUNED = ${JSON.stringify(out).replaceAll('],', '],\n  ')};\n`);
