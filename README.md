# How Much of Love Letter Is Luck?

A playable digital version of the card game Love Letter (2019 edition, 21 cards, 2 to 6 players), and later a strategy
analysis: how much of the game is luck, and how much is skill?

**Status:** the rules engine, nine computer strategies plus a look-ahead player, the first simulations, and the rebuilt
cards and token, and the playable 3D table are done. The look is still a stand-in: art direction comes next.

**First findings:** see [results/README.md](results/README.md). The plan behind them is in [experiments/README.md](experiments/README.md).

## Playing it

```
npm install
npm run dev
```

Open the address it prints. You play against 1 to 5 computer rivals until someone has enough favor tokens. Click a card in
your hand to choose it, and any face-up card to read it large. Rivals see only what a person in their seat could see, and
cards hidden from you are never drawn, not even underneath. Add `?seed=7` to the address to replay the same shuffles.

## Running the rest

```
npm test                          # rules, tricky cases, no leaked information
node experiments/run.js           # all simulations, about 25 minutes, writes results/data.json
node experiments/run.js 0.004     # quick trial of the same
node experiments/tune.js          # evolves the strategy weights again
npx vite                          # then open /tools/compare.html?cards=0,1,2,3,4,5,6,7,8,9,r,b or /tools/token.html
```

`src/engine/` holds the rules and players and knows nothing about the visuals. `src/art/` draws the cards and the 3D token.
`src/table/` is the game on screen: `scene.js` the table and motion, `main.js` the turns and choices, `story.js` the sentences.

## Where the artwork lives

The card art and rulebook belong to the game's publisher. The photos, and every image made from them, are **not in this
repository** and never have been: `.gitignore` excludes `references/`, `public/art/` and all image files. They exist only
on Quentin's computer, in this project's folder:

| Folder | Contents |
|---|---|
| `references/photos/` | copies of the original photos, renamed, otherwise untouched |
| `references/flat/` | straightened and cropped, colors as photographed |
| `references/cards/` | final cleaned cards, 1512 x 2112, rounded corners, transparent background |
| `references/tokens/` | the four favor tokens, cut out |
| `references/review/` | contact sheets, before and after, recreated cards next to the photos |
| `public/art/` | the rebuilt artwork the game loads: frames, digits, card back, token design, one picture per character in `characters/` |

To change the look, replace files in `public/art/`. Without them the cards still draw, plain, with their text.

## Rebuilding the cleaned images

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

Fonts: Pirata One and Cardo, both under the SIL Open Font License.

Love Letter is a trademark of its publisher. This is a personal, noncommercial fan project with no affiliation.

## Style mockups

`prototypes/looks/` shows one original Guard card and a table in four styles: paper theater, block print, stained glass and embroidery. They are drawn in code, apart from the current favor token, and the game does not use them. Run `npm run dev`, then open `/prototypes/looks/` on that address.
