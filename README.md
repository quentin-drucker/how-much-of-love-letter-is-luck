# How Much of Love Letter Is Luck?

A playable digital version of the card game Love Letter (2019 edition, 21 cards, 2 to 6 players), and later a strategy
analysis: how much of the game is luck, and how much is skill?

**Status:** step 1 of 3 done, the reference photos are cleaned up. Next: rebuild the cards and tokens, then the game.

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
| `references/review/` | contact sheets, before and after |

## Rebuilding the cleaned images

```
python -m venv .venv
.venv/Scripts/python -m pip install opencv-python-headless numpy pillow
.venv/Scripts/python tools/find_edges.py    # finds the card edges in the photos
.venv/Scripts/python tools/flatten.py       # straightens and crops
.venv/Scripts/python tools/clean_cards.py   # evens out light and color across the set
.venv/Scripts/python tools/crop_tokens.py   # cuts out the tokens
.venv/Scripts/python tools/review_sheet.py  # contact sheets
```

Love Letter is a trademark of its publisher. This is a personal, noncommercial fan project with no affiliation.
