"""Makes the sounds of the game and the trailer: python tools/sounds.py [folder of sound.py]. Writes sounds/*.wav (not in the repository) and the game's copies in public/sounds/.
Needs the two recordings credited in the README in sounds/source/. Both have people talking in places: only the clean moments below are used."""
import sys
from pathlib import Path
sys.path.insert(0, sys.argv[1] if len(sys.argv) > 1 else str(Path.home() / ".claude/skills/sound-design/scripts"))
import numpy as np
from sound import *

seed(1719); HERE = Path(__file__).parent.parent / "sounds"; SR = 48000
P, C = load(HERE / "source/R19-10-Sheet of Paper Movement and Crumple.wav", mono=True), load(HERE / "source/R17-43-Card Game.wav", mono=True)
cut = lambda a, t, u, i=.004, o=.03: (lambda x: x / abs(x).max())(fade(hp(a[int(t * SR):int(u * SR)], 140), i, o))
FLICKS = [cut(P, 6.10, 6.42, .01, .1), cut(P, 10.05, 10.40, .01, .1), cut(P, 18.73, 18.90, .004, .05), cut(P, 21.95, 22.17, .02, .06)]
SNAPS = [cut(P, t, t + .045, .001, .03) for t in (13.013, 13.071, 13.112, 13.150)] + [cut(C, t, t + .06, .001, .04) for t in (55.535, 34.878, 16.635)]
pick = lambda a: a[int(dice.integers(len(a)))]
soft = lambda a, hz=5200: bell(lp(a, hz), 3400, -5)

def deal(size=1.0):       # a card slides off the deck and lands on cloth
    m = Mix(.5); f = pick(FLICKS); m.put(soft(speed(f, 1.5 / size * dice.uniform(.93, 1.08)), 4600), .0, .55)
    m.put(soft(vary(pick(SNAPS), pick(SNAPS)), 4200), .085, .6); m.put(lp(strike("card", .8, .2, .45), 900), .088, .30); return m.b
def slide():              # one card drawn across the table
    m = Mix(.5); m.put(soft(speed(FLICKS[1], .92), 3800), 0, .7); return fade(m.b, .03, .12)
def place():              # and laid down on purpose
    m = Mix(.5); m.put(soft(speed(pick(FLICKS), 1.7), 3600), 0, .3); m.put(soft(speed(SNAPS[4], .8), 3400), .05, .8); m.put(lp(strike("hollow wood", .9, .15, .5), 500), .052, .5); return m.b
def stamp():              # a seal pressed into warm wax: weight, a little give, no click
    m = Mix(.9); m.put(lp(drive(strike("hollow wood", 2.2, .1, .8), 1.6), 420), .02, 1); m.put(lp(speed(SNAPS[4], .45), 1500), .02, .5); m.put(lp(speed(FLICKS[0], .55), 1300), .07, .22); return m.b
def token():              # a wooden heart drops: 0, then two bounces, timed like the picture
    m = Mix(1.0)
    for t, g in ((0, 1), (.197, .34), (.303, .14)): m.put(lp(strike("wood", .7, .35, .4 + .4 * g, 3, on="hollow wood"), 2600), t, g)
    return m.b
def riffle(n=30, long=.75):   # both halves of a deck falling into each other
    m = Mix(long + .3); t = 0
    for i in range(n): t = long * (i / n) ** 1.12 + dice.uniform(0, .008); m.put(soft(speed(vary(pick(SNAPS), pick(SNAPS)), dice.uniform(1.0, 1.35)), 4800), t, .35 + .4 * np.sin(np.pi * (i + 2) / (n + 4)) * dice.uniform(.6, 1), dice.uniform(-.35, .35))
    m.put(soft(speed(FLICKS[3], .5), 2600), .05, .16); return m.b
def bridge(): m = Mix(.8); m.put(soft(speed(FLICKS[3], .62), 3600), 0, .8); m.put(soft(speed(FLICKS[0], .8), 3000), .16, .35); return m.b
def letter(): m = Mix(1.4); m.put(soft(speed(FLICKS[1], .6), 3600), 0, .6, -.2); m.put(soft(speed(FLICKS[3], .5), 3200), .42, .55, .15); m.put(soft(P[int(13.2 * SR):int(13.55 * SR)] * 2.2, 3000), .8, .35, .1); return fade(m.b, .05, .4)

def pluck(midi, secs=2.6, hard=.5):   # a gut string: two slightly different courses, darker as it fades
    out = np.zeros(int(secs * SR))
    for d, g in ((0, 1), (dice.uniform(1.5, 4) / 1200, .7)):
        hz = 440 * 2 ** ((midi - 69) / 12 + d); n = SR / hz; k = int(n - .5); fr = n - .5 - k; x = lp(np.r_[dice.normal(size=k + 1), np.zeros(SR // 10)], 900 + 2600 * hard)[:k + 1]; x -= x.mean(); at = int(k * .18); x = x - .7 * np.roll(x, at)
        y = np.zeros(out.size + 2); y[1:k + 2] = x; keep = .9975 - .0011 * max(0, (midi - 50) / 24); a = y.tolist()
        for i in range(k + 3, len(a)): a[i] += keep * .5 * ((1 - fr) * (a[i - k] + a[i - k - 1]) + fr * (a[i - k - 1] + a[i - k - 2]))
        out += g * np.array(a)[1:out.size + 1]
    return fade(lp(hp(out / abs(out).max(), 60), 3600), .003, .3)
BAR = 1.875
def folia():              # La Folia, a dance pattern of the 1600s; the plucked figures are made for this film
    chord = {"Dm": (38, 57, 62, 65, 69), "A": (45, 57, 61, 64, 69), "C": (48, 55, 60, 64, 67), "F": (41, 57, 60, 65, 69), "D": (38, 57, 62, 66, 69)}
    bars, top = "Dm A Dm C F C Dm A Dm A Dm C F C A D".split(), [74, 73, 74, 76, 77, 76, 74, 73, 74, 73, 74, 76, 77, 76, 73, 74]
    m = Mix(BAR * 16 + 4); beat = BAR / 3; bank = {}
    def note(n, t, g, pan):
        if (n, g > .5) not in bank: bank[n, g > .5] = pluck(n, 3.2 if n < 50 else 2.4, .35 + .3 * (g > .5))
        m.put(bank[n, g > .5], max(0, t + dice.uniform(-.008, .012)), g * dice.uniform(.88, 1.06), pan)
    for i, (c, hi) in enumerate(zip(bars, top)):
        t, (b, *mid) = i * BAR, chord[c]; note(b, t, .8, -.15); note(hi, t + .015, .62, .2)
        if i == 15:
            for k, n in enumerate([50, *mid, 74, 78]): note(n, t + .06 + k * .075, .55, -.3 + k * .1)
            break
        run = [(1, mid[1]), (1.5, mid[2]), (2, mid[3])] if i < 4 else [(.5, mid[0]), (1, mid[1]), (1.5, mid[2]), (2, mid[3]), (2.5, mid[1])]
        for q, n in run: note(n, t + q * beat, .4, .1 * np.sin(q * 2))
        if i >= 8: note(hi - 12 + (3 if c in ("Dm",) else 4), t + 1.5 * beat, .34, .35); note(hi, t + 1.5 * beat, .42, .25)
        if i >= 12: note(b + 12, t + 2 * beat, .4, -.2)
    return m.b

R = lambda b: room(b, .45, .14, 3600)
if __name__ == "__main__":
    for i in range(6): save(HERE / f"deal-{i}.wav", R(deal()), loud=-21)
    save(HERE / "slide.wav", R(slide()), loud=-26); save(HERE / "place.wav", R(place()), loud=-20); save(HERE / "stamp.wav", R(stamp()), loud=-15); save(HERE / "token.wav", R(token()), loud=-18)
    save(HERE / "riffle.wav", R(riffle()), loud=-21); save(HERE / "bridge.wav", R(bridge()), loud=-26); save(HERE / "letter.wav", R(letter()), loud=-23)
    save(HERE / "folia.wav", room(folia(), 1.3, .2, 3200), loud=-20)
    for name in [f"deal-{i}" for i in range(6)] + ["slide", "place", "stamp", "token", "riffle", "letter"]: convert(HERE / f"{name}.wav", HERE.parent / f"public/sounds/{name}.mp3")
