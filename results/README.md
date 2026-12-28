# Results, first run (December 27, 2026)

All numbers come from `data.json`, written by `node experiments/run.js` (23 minutes; seeds from 500,000,000, never used for tuning).
Plus or minus is a 95% interval with replays of one deck counted as one observation. The plan was written first: `../experiments/README.md`.

## Luck or skill?

Games won by one strong player (evolved weights) at a table of casual players, who know the rules but do not count cards:

| Players | Fair share | Strong among casual | Strong among random |
|---|---|---|---|
| 2 | 50.0% | 84.9% | 95.6% |
| 3 | 33.3% | 71.4% | 91.0% |
| 4 | 25.0% | 53.7% | 81.1% |
| 5 | 20.0% | 37.1% | 64.5% |
| 6 | 16.7% | 27.3% | 52.7% |

Intervals are 0.3 points or less. In a single two-player round the strong player beats the casual one only 66.7% of the time.

The same two-player deal played twice with the players swapped (200,000 deals):

| Pair | Same chair won both times | Strong player won both | Other player won both |
|---|---|---|---|
| strong v casual | 50.3% | 40.7% | 8.6% |
| strong v balanced | 67.2% | 18.5% | 14.2% |
| strong v strong | 89.0% | 5.5% | 5.4% |

The last row is not 100% because equal options are chosen at random. The casual player also makes random choices, so its row includes some of that noise.

## Styles

Games won as a multiple of the fair share, at tables filled at random from all nine styles:

| Style | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|
| evolved mix | 1.32 | 1.47 | 1.49 | 1.43 | 1.46 |
| Spy-chasing | 1.25 | 1.33 | 1.32 | 1.27 | 1.26 |
| balanced | 1.25 | 1.29 | 1.25 | 1.21 | 1.19 |
| greedy (keeps the high card) | 1.19 | 1.19 | 1.19 | 1.22 | 1.25 |
| defensive | 1.14 | 1.22 | 1.19 | 1.10 | 1.02 |
| aggressive | 1.00 | 0.91 | 0.95 | 0.98 | 1.00 |
| low-profile | 1.00 | 1.00 | 0.96 | 0.86 | 0.75 |
| casual | 0.60 | 0.47 | 0.52 | 0.68 | 0.80 |
| random | 0.25 | 0.11 | 0.13 | 0.23 | 0.28 |

Looking ahead beats the evolved mix given enough thought: 1,000 imagined playouts per option won 56.7% ± 1.2 with 2 players and 34.3% ± 1.1 with 4 (fair: 25%). With 30 playouts it was worse than the evolved mix.

## Inside rounds (equal evolved players, 1,000,000 rounds per player count)

| | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|
| Fair share | 50.0% | 33.3% | 25.0% | 20.0% | 16.7% |
| Rounds won when dealt the Princess | 55.9% | 30.9% | 29.2% | 46.3% | 63.1% |
| Rounds won when dealt a Baron | 56.9% | 31.8% | 19.7% | 13.1% | 9.9% |
| Rounds won by the first seat | 53.8% | 34.2% | 25.2% | 20.6% | 18.2% |
| Rounds won by the last seat | 46.2% | 32.6% | 24.5% | 19.5% | 14.4% |
| Rounds that reach the end of the deck | 4% | 18% | 55% | 88% | 99% |
| Countess player holds the King or a Prince | 63% | 48% | 68% | 73% | 74% |
| ...what card counting alone would suggest | 18% | 17% | 19% | 19% | 17% |

- **Guard guesses** hit 10 to 13% on the first turn and 48 to 72% by the last turns seen. Casual players stay near 9%.
- **Spy:** refusing to play Spies costs 7.5 points of games won with 2 players and 7.0 with 3. Valuing them above the evolved weight changed nothing measurable.
- **Handmaid:** avoiding her costs 5.5 points with 2 or 4 players and 7.5 with 3. Overvaluing her costs 0.1 to 0.5.
- **Openings:** `openings` in the data holds every first-turn option for all 52 opening hands, by player count. With 2 players, a Baron beside a Handmaid or higher is the strongest opening play; with a Spy in hand, playing the Spy is best except beside a Prince.

## Limits

- "Best" means best of what was tested, not proven optimal. The evolved mix and the look-ahead player are lower bounds on good play.
- Styles are hand-set examples. Another "aggressive" player could do better or worse.
- Opening values assume everyone plays like the evolved mix afterward. Which card a first-turn Guard should name is mostly too close to call.
- No player bluffs on purpose, and nobody has been checked against real people.
