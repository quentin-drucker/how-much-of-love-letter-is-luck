# Simulation plan

Written before the main runs. All players use `src/engine/game.js` and see only what a person in their seat could see.

**Main question:** how much of Love Letter is luck, and how much is skill?

**Main measure:** share of full games won (a shared win is split), compared with the fair share, 1 / number of players.

| Question | Test | Measure |
|---|---|---|
| Luck or skill? | One strong player among casual ones; the same deal played twice with the chairs swapped | games won; how often the same chair wins both times |
| Which temperament is best? | Every style against every other, and at randomly mixed tables, 2 to 6 players | games won against the fair share |
| Is a balance better than an extreme? | Weights evolved from scratch for each player count, then tested on new games | games won |
| Best Guard guess? Best opening? | Look-ahead search on every possible first turn | expected tokens per option |
| Does holding the Princess early help? | Rounds sorted by starting card, which is dealt at random | rounds won |
| What does the Countess give away? | What her player really held | share holding the King or a Prince |
| Is the Spy worth it? | Same player with the Spy considered more or less | games won |
| Turn order, player count? | Equal players | rounds won by seat |

**Fairness:** each deal is replayed with the strategies moved around all the chairs. Uncertainty (plus or minus, 95%) treats
those replays as one observation.

**Separate games for tuning and testing:** tuning uses seeds from 10,000,000; everything reported uses seeds from 500,000,000.

**Limits known in advance:** "best" means best of the strategies tested, not proven optimal. The search player assumes its
rivals play like the tuned player and ignores most bluffing. Real people may behave differently.
