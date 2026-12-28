# How Much of Love Letter Is Luck?

**[Open the site](https://quentin-drucker.github.io/how-much-of-love-letter-is-luck/)**: play the card game Love Letter against computer rivals, watch their strategies compete, get advice on a real game, and see what millions of simulated rounds say about luck and skill.

[![Paper cards of the Guard, the Princess and the Countess beside the title](public/preview.jpg)](https://quentin-drucker.github.io/how-much-of-love-letter-is-luck/)

## The short answer

One strong player among casual ones, who know the rules but do not count cards, wins:

| Players | Games won | Fair share |
|---|---|---|
| 2 | 85% | 50% |
| 4 | 54% | 25% |
| 6 | 27% | 17% |

A single round is mostly the deal. Over a whole game skill adds up, more so at a small table. The [results page](https://quentin-drucker.github.io/how-much-of-love-letter-is-luck/results.html) has the charts, [results/](results/README.md) every table, and [experiments/](experiments/README.md) the plan written before the main runs.

## What is on the site

- **Play** against one to five rivals, casual to sharp, on a 3D table. Drag or flick a card onto the table, or lift it with `1` or `2` and press `Enter`, then choose how to use it. `P` pauses, `−` and `+` change the speed, `F` fills the screen. **Advice** ranks your best moves by your chance to win, using only what you could know, and can play one for you.
- **Watch** any mix of ten strategies with open hands, and see every player's chances change. Pause, or step one move at a time.
- **Assess a real game:** enter the cards in front of you and get the best moves for that position.
- **Looks:** paper theater (the default, with cards in real layers), block print, stained glass, embroidery, and photographs of a real deck.

![The table in the paper theater look, with advice open](docs/table.jpg)

## Running it

```
npm install
npm run dev                       # the site, on your computer
npm test                          # rules, tricky cases, advice, no leaked information
node experiments/run.js           # all simulations, about 25 minutes, writes results/data.json
node experiments/run.js 0.004     # a quick trial of the same
node experiments/tune.js          # evolves the strategy weights again
```

Add `?seed=7` to `play.html` to replay the same shuffles. `/tools/looks.html?look=paper` on the development server shows every card of a look.

## How it is built

- `src/engine/`: the rules, the computer players and the adviser. It knows nothing about the visuals, and the site and the simulations run the same code. Players get only `view()`, which holds what a person in that seat could know.
- `src/art/`: one drawing of each character (`figures.js`), made in four styles (`looks.js`), and the 3D token.
- `src/table/`: the game on screen. `src/site/`: the pages around it.
- Every push to `main` is tested, built and deployed by GitHub Actions.

## The real deck

`references/photographs/` holds photographs of the real cards and favor tokens, straightened, cropped and color-corrected. `public/art/photos/` has the smaller copies the game loads. The original photos and working images are not in the repository.

<details><summary>How the photographs were cleaned</summary>

These scripts need the original photos, so they run only on Quentin's computer.

```
python -m venv .venv
.venv/Scripts/python -m pip install opencv-python-headless numpy pillow vtracer
.venv/Scripts/python tools/find_edges.py    # finds the card edges in the photos
.venv/Scripts/python tools/flatten.py       # straightens and crops
.venv/Scripts/python tools/clean_cards.py   # evens out light and color across the set
.venv/Scripts/python tools/crop_tokens.py   # cuts out the tokens
.venv/Scripts/python tools/review_sheet.py  # contact sheets
.venv/Scripts/python tools/build_frame.py   # frames, digits, card back, pictures
.venv/Scripts/python tools/build_token.py   # the token's gold design
```

</details>

## Credits

Love Letter was designed by Seiji Kanai. The 2019 edition is published by Z-Man Games, with illustrations by Andrew Bosley. The name, card art and rules text belong to their owners; the photographs are here for documentation. This is a free, noncommercial fan project with no connection to the publisher.

Typefaces: Grenze Gotisch, Alegreya, IM Fell Double Pica, Metamorphous, Jacquard 24, Pirata One and Cardo, all under the SIL Open Font License. Built with three.js and Vite.
