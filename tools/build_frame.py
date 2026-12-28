"""references/cards -> public/art: the printed frame as clean artwork, the digits as vectors, one picture per character.

All ten cards share one frame. Lined up with each other and merged, ten noisy photos give one clean
image with more detail than any of them, and whatever varies between cards (picture, digit,
lettering) separates from what does not. Painted edges are then crisped along their direction.
"""
import os
from concurrent.futures import ThreadPoolExecutor
import cv2, numpy as np, vtracer
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f"{ROOT}/public/art"
W, H = 1512, 2112
CARDS = ["0-spy","1-guard","2-priest","3-baron","4-handmaid","5-prince","6-chancellor","7-king","8-countess","9-princess"]
TALL, SHORT = [0,1,3,4,5,6], [2,7,8,9]                 # picture height; four cards have the text panel 74 px lower
# Frame per (picture height, dots on the left edge): which cards show it
FRAMES = {"tall-2gold": (TALL, [0,6]), "tall-6": (TALL, [1]), "tall-2": (TALL, [3,4,5]), "short-2": (SHORT, [2]), "short-1": (SHORT, [7,8,9])}
DOTS = (slice(520, 1080), slice(20, 112))

def grow(m, r): return cv2.dilate(m.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*r+1, 2*r+1))) > 0
def largest(m, seed=None):
    n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8)); return lab == (lab[seed] if seed else 1+st[1:, 4].argmax())

def settle(I, ref, window):
    """Nudge each card by a smooth local shift so its frame sits exactly on ref (paper stretches a little)."""
    g = lambda i: cv2.GaussianBlur(cv2.cvtColor(np.clip(i, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY), (0, 0), 1.5)
    r = g(ref); k = (~window).astype(np.float32)*np.minimum(np.hypot(cv2.Sobel(r, cv2.CV_32F, 1, 0), cv2.Sobel(r, cv2.CV_32F, 0, 1)), 200)
    small = lambda a: cv2.resize(a, (W//4, H//4), interpolation=cv2.INTER_AREA); den = cv2.GaussianBlur(small(k), (0, 0), 12)+1e-3
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    def one(i):
        f = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM).calc(r, g(i), None)
        kk = k*(np.hypot(f[..., 0], f[..., 1]) < 6)
        d = cv2.GaussianBlur(small(kk), (0, 0), 12)+1e-3
        f = np.dstack([cv2.resize(cv2.GaussianBlur(small(f[..., c]*kk), (0, 0), 12)/d, (W, H), interpolation=cv2.INTER_CUBIC) for c in (0, 1)])
        return cv2.remap(i, xx+f[..., 0], yy+f[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    with ThreadPoolExecutor(5) as ex: return np.stack(list(ex.map(one, I)))

def paper(stack, ok):
    """Per pixel, the average of only those cards where bare background shows; tiny gaps are blurred in."""
    w = cv2.GaussianBlur(np.moveaxis(ok, 0, -1).astype(np.float32), (0, 0), 1.2)**4; w = np.moveaxis(w, -1, 0)[..., None]
    n = w.sum(0); m = (stack*w).sum(0)/np.maximum(n, 1e-6); k = np.minimum(n, 1)
    return cv2.GaussianBlur(m*k, (0, 0), 14)/np.maximum(cv2.GaussianBlur(k[..., 0], (0, 0), 14), 1e-4)[..., None]

def heal(f, good, soft=7):
    """Fill everything not good from its surroundings, near ones first, with paper grain borrowed from a mirrored spot."""
    q = good.astype(np.float32); out = np.zeros_like(f); w = np.zeros((H, W, 1), np.float32)
    for sigma in (12, 40, 120, 400):
        small = cv2.resize(np.dstack([f*q[..., None], q]), (W//4, H//4), interpolation=cv2.INTER_AREA)
        b = cv2.resize(cv2.GaussianBlur(small, (0, 0), sigma/4), (W, H), interpolation=cv2.INTER_CUBIC); k = np.clip(b[..., 3:]*8, 0, 1)*(1-w)
        out += b[..., :3]/np.maximum(b[..., 3:], 1e-3)*k; w += k
    grain = (f-cv2.GaussianBlur(f, (0, 0), soft)); clean = cv2.erode(good.astype(np.uint8), np.ones((25, 25), np.uint8)) > 0; g = np.zeros_like(f); need = np.ones((H, W), bool)
    for flip in (1, 0, -1):
        c = cv2.flip(clean.astype(np.uint8), flip) > 0; use = need & c; g[use] = cv2.flip(grain, flip)[use]; need &= ~c
    m = cv2.GaussianBlur((~good).astype(np.float32), (0, 0), 5)[..., None]; m = np.maximum(m, (~good)[..., None])
    return f*(1-m)+(out+np.clip(g, -10, 10))*m

def crisp(img):
    """Sharpen, then push color to the nearer side of each edge along the brush strokes (coherence shock filter)."""
    flat = cv2.GaussianBlur(img, (0, 0), 2); img = cv2.addWeighted(img, 1.9, cv2.GaussianBlur(img, (0, 0), 2.2), -.9, 0).clip(0, 255).astype(np.uint8); soft = img
    for _ in range(3):
        g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY); e = cv2.cornerEigenValsAndVecs(g, 11, 3).reshape(H, W, 3, 2); x, y = e[..., 1, 0], e[..., 1, 1]
        gxx, gxy, gyy = cv2.Sobel(g, cv2.CV_32F, 2, 0, ksize=5), cv2.Sobel(g, cv2.CV_32F, 1, 1, ksize=5), cv2.Sobel(g, cv2.CV_32F, 0, 2, ksize=5)
        v = x*x*gxx+2*x*y*gxy+y*y*gyy; k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
        img = np.where((v < 0)[..., None], cv2.dilate(img, k), cv2.erode(img, k))
        img = cv2.addWeighted(soft, .45, img, .55, 0)
    g = flat.mean(-1); e = cv2.GaussianBlur(np.hypot(cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1)), (0, 0), 5)
    k = np.clip((e-5)/12, 0, 1)[..., None]                                             # only where there is something to sharpen
    return (img*k+flat*(1-k)).clip(0, 255).astype(np.uint8)

def main():
    os.makedirs(f"{OUT}/characters", exist_ok=True)
    raw = [cv2.imread(f"{ROOT}/references/cards/{c}.png", cv2.IMREAD_UNCHANGED) for c in CARDS]
    I = np.stack([r[..., :3] for r in raw]).astype(np.float32); edge = raw[0][..., 3]
    # Line everything up, comparing each card with the others of its layout
    win0 = np.zeros((H, W), bool); win0[310:1500, 90:1425] = True; win0[95:450, 100:445] = True; win0[110:290, 540:1260] = True
    for _ in range(2):
        for idx, dy in ((TALL, 0), (SHORT, 74)):
            ref = np.median(I, 0); own = np.median(I[idx], 0); ref[1380:] = own[1380:]
            w = win0.copy(); w[1500:1510+dy, 90:1425] = True; w[1640+dy:1980, 140:1375] = True; I[idx] = settle(I[idx], ref, w)
    lum = I.mean(-1); hole, base = {}, {}
    both = np.concatenate([I[TALL], np.roll(I[SHORT], -74, 1)])                    # text panel ornament lined up
    spread = lambda A: cv2.GaussianBlur(np.sort(A.std(0), -1)[..., -1], (0, 0), 1.3)
    s10, sB = spread(I), spread(both)
    top, bot = np.median(I, 0), np.median(both, 0)
    for key, idx, dy in (("tall", TALL, 0), ("short", SHORT, 74)):
        img, sd = top.copy(), s10.copy(); own = np.median(I[idx], 0); img[1380:] = own[1380:]; sd[1380:] = spread(I[idx])[1380:]
        img[1430+dy:1660+dy, 200:1312] = bot[1430:1660, 200:1312]; sd[1430+dy:1660+dy, 60:1450] = sB[1430:1660, 60:1450]
        win = np.zeros((H, W), bool); win[195:1600+dy, 74:1440] = True
        h = cv2.morphologyEx(((sd > 15) & win).astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))) > 0
        h = largest(cv2.morphologyEx(h.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))) > 0)
        n, lab, st, _ = cv2.connectedComponentsWithStats((~h).astype(np.uint8)); keep = lab[5, 5]
        h |= lab != keep                                                               # islands belong to the picture
        hole[key] = cv2.GaussianBlur(h.astype(np.float32), (0, 0), 2)
        # Bare name plate, text panel and medallion, seen between the letters of the ten cards
        for ys, xs, src, ok in ((slice(120, 290), slice(540, 1260), I, lum > 185), (slice(1632+dy, 1975), slice(180, 1335), I[idx], lum[idx] > 200), (slice(95, 450), slice(100, 445), I, lum < 62)):
            A = src[:, ys, xs]; p = paper(A, np.stack([cv2.erode(o.astype(np.uint8), np.ones((9, 9), np.uint8)) for o in ok[:, ys, xs]]))
            m = np.zeros(p.shape[:2], np.float32)
            if ys.start == 95: m[grow(s10[ys, xs] > 20, 6) & (np.hypot(*(np.mgrid[ys, xs]-np.array([270, 272])[:, None, None])) < 150)] = 1
            else: m[14:-14, 14:-14] = 1
            m = cv2.GaussianBlur(m, (0, 0), 5)[..., None]; img[ys, xs] = img[ys, xs]*(1-m)+p*m
        base[key] = img
    a = edge/255.
    def frame(kv):
        name, (idx, dots) = kv; key = name.split("-")[0]; img = base[key].copy(); img[DOTS] = np.median(I[dots], 0)[DOTS]
        gap = hole[key].copy(); count = 6 if name.endswith("6") else int(name.split("-")[1][0])
        for n in range(count): cv2.circle(gap, (82, 590+round(71.4*n)), 22, 0, -1, cv2.LINE_AA)      # the copy dots poke into the picture
        ring = np.ones((H, W), np.float32); ring[18:-18, 18:-18] = 0; ring = cv2.GaussianBlur(ring, (0, 0), 5)[..., None]
        img = img*(1-ring)+cv2.GaussianBlur(img, (0, 0), 14)*ring
        cv2.imwrite(f"{OUT}/frame-{name}.webp", np.dstack([crisp(img), (a*(1-gap)*255).astype(np.uint8)]), [cv2.IMWRITE_WEBP_QUALITY, 95]); return name
    def digit(d):
        crop = I[d][95:455, 95:450]; lum = crop[..., 1]; k = largest(grow(cv2.GaussianBlur(lum, (0, 0), 1.2) > 118, 0) & grow(np.hypot(*np.mgrid[-180:180, -178:177]) < 168, 0))
        k = cv2.GaussianBlur(cv2.resize(k.astype(np.float32), None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC), (0, 0), 8) > .5
        px = np.dstack([np.where(k, 0, 255).astype(np.uint8)]*3+[np.full(k.shape, 255, np.uint8)])
        svg = vtracer.convert_pixels(px.tobytes(), px.shape[1], px.shape[0], vtracer.Config(clustering="bw", filter_speckle=40, corner_threshold=50, length_threshold=8, path_precision=1))
        open(f"{OUT}/digit-{d}.svg", "w").write(svg.replace("#000000", "#F1E0A0")); return d
    def picture(c):
        i = CARDS.index(c); y1 = 1590+(74 if i in SHORT else 0)                                       # the window's bounding box; the frame covers the rest
        cv2.imwrite(f"{OUT}/characters/{c}.webp", I[i][190:y1, 70:1444], [cv2.IMWRITE_WEBP_QUALITY, 94]); return c
    def blank_reference():
        i = cv2.imread(f"{ROOT}/references/cards/reference-card.png", cv2.IMREAD_UNCHANGED); f = i[..., :3].astype(np.float32); l = f.mean(-1)
        local = cv2.GaussianBlur(l, (0, 0), 40); ink = grow((l < local-14) & (i[..., 3] > 200), 9); ink[:20] = ink[-20:] = 1; ink[:, :20] = ink[:, -20:] = 1
        out = heal(cv2.GaussianBlur(f, (0, 0), 1.5), ~ink)
        cv2.imwrite(f"{OUT}/parchment.webp", np.dstack([out.clip(0, 255).astype(np.uint8), i[..., 3]]), [cv2.IMWRITE_WEBP_QUALITY, 93])
    def back():
        f = cv2.imread(f"{ROOT}/references/flat/reference-card-back-with-tokens.png").astype(np.float32); k = np.ones((H, W), np.uint8)
        for x, y, r in ((314, 180, 300), (1390, 548, 290), (120, 1622, 300), (644, 1850, 300)): cv2.circle(k, (x, y), r, 0, -1)
        k[:16] = k[-16:] = 0; k[:, :16] = k[:, -16:] = 0
        seal = np.zeros((H, W), np.uint8); cv2.ellipse(seal, (710, 1030), (590, 560), 0, 0, 360, 1, -1)
        paper_ok = (cv2.erode(k, np.ones((61, 61), np.uint8)) > 0) & (seal == 0) & (cv2.GaussianBlur(f, (0, 0), 5).mean(-1) > 95)
        f = crisp(f).astype(np.float32); out = heal(f, paper_ok, 45); m = cv2.GaussianBlur((k == 0).astype(np.float32), (0, 0), 9)[..., None]
        out = f*(1-m)+out*m
        cv2.imwrite(f"{OUT}/back.webp", np.dstack([out.clip(0, 255).astype(np.uint8), edge]), [cv2.IMWRITE_WEBP_QUALITY, 94])
    jobs = [blank_reference, back]
    with ThreadPoolExecutor(6) as ex: [*ex.map(lambda f: f(), jobs), *ex.map(frame, FRAMES.items()), *ex.map(digit, range(10)), *ex.map(picture, CARDS)]
    for k in hole: cv2.imwrite(f"{ROOT}/references/review/window-{k}.png", (hole[k]*255).astype(np.uint8))
if __name__ == "__main__": main()
