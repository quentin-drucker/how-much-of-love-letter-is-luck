"""Find each card's edges in the raw photos (references/photos) -> tools/card_edges.json.

Rough corners are given by hand; each side is then refined to the real card edge by searching
for the paper-to-table step along many lines across it and fitting a gentle curve.
"""
import json, os, sys
import cv2, numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCALE = 4032 / 490 * 1.0661  # rough corners were read off an overview sheet
CELL = 1 / 1.0661
# Order in the photo: top-left, top-right, bottom-right, bottom-left
SEEDS = {
 "0-spy": (0,0,[(32,30),(408,22),(418,302),(28,300)]),
 "1-guard": (500,0,[(510,30),(908,22),(918,306),(510,313)]),
 "2-priest": (1000,0,[(966,46),(1360,30),(1372,314),(966,328)]),
 "3-baron": (1500,0,[(1433,48),(1834,30),(1845,312),(1435,328)]),
 "4-handmaid": (0,700,[(12,693),(430,672),(448,975),(14,992)]),
 "5-prince": (500,700,[(488,680),(918,673),(928,987),(484,988)]),
 "6-chancellor": (1000,700,[(950,683),(1365,678),(1378,985),(943,985)]),
 "7-king": (1500,700,[(1427,692),(1835,682),(1842,978),(1430,984)]),
 "8-countess": (0,1400,[(22,1356),(418,1350),(433,1640),(21,1648)]),
 "9-princess": (500,1400,[(485,1354),(895,1340),(908,1640),(484,1645)]),
 "reference-card": (1000,1400,[(970,1350),(1360,1342),(1367,1622),(968,1627)]),
 "reference-card-back-with-tokens": (1500,1400,[(1490,1378),(1812,1374),(1814,1606),(1489,1608)]),
}

def refine(gray, a, b, centre, reach=75):
    """Points on the true edge between rough corners a and b, as (t, offset) along the outward normal."""
    d = b - a; L = np.hypot(*d); u = d / L; n = np.array([u[1], -u[0]])
    if np.dot(n, centre - a) > 0: n = -n
    ts = np.linspace(.07, .93, 160); off = np.arange(-reach, reach + 1)
    P = a + ts[:, None, None] * d + off[None, :, None] * n
    prof = cv2.remap(gray, P[..., 0].astype(np.float32), P[..., 1].astype(np.float32), cv2.INTER_LINEAR)
    prof = cv2.GaussianBlur(prof, (0, 0), sigmaX=2.5, sigmaY=1.5)
    k = 5; step = prof[:, :-2*k] - prof[:, 2*k:]            # bright inside, dark outside
    score = step / (12 + prof[:, 2*k:])                      # relative, so dim edges count too
    h, w = gray.shape                                       # never lock on to the border of the photo itself
    Q = P[:, 2*k:]; score[(Q[..., 0] < 6) | (Q[..., 1] < 6) | (Q[..., 0] > w-7) | (Q[..., 1] > h-7)] = -1
    Q = P[:, :-2*k]; score[(Q[..., 0] < 6) | (Q[..., 1] < 6) | (Q[..., 0] > w-7) | (Q[..., 1] > h-7)] = -1
    best = off[k + score.argmax(1)].astype(float)
    ok = np.ones(len(ts), bool)
    # RANSAC line, then a quadratic on its inliers
    rng = np.random.default_rng(0); top = 0
    for _ in range(800):
        i, j = rng.choice(len(ts), 2, replace=False)
        if abs(ts[i]-ts[j]) < .2: continue
        m = (best[j]-best[i])/(ts[j]-ts[i]); r = abs(best-(best[i]+m*(ts-ts[i]))) < 7
        if r.sum() > top: top, ok = r.sum(), r
    for _ in range(3):
        c = np.polyfit(ts[ok], best[ok], 2); ok = abs(best-np.polyval(c, ts)) < 4
    res = np.sqrt(np.mean((best[ok]-np.polyval(c, ts[ok]))**2))
    t = np.linspace(0, 1, 101)
    return a + t[:, None]*d + np.polyval(c, t)[:, None]*n, ok.mean(), res, c[0]/4

def meet(p, q):
    """Where two edge curves (polylines, extended) cross."""
    best = None
    def ext(p): return np.vstack([p[0]+(p[0]-p[3])*4, p, p[-1]+(p[-1]-p[-4])*4])
    p, q = ext(p), ext(q)
    for i in range(len(p)-1):
        r = p[i+1]-p[i]; s = q[1:]-q[:-1]; w = q[:-1]-p[i]
        den = r[0]*s[:,1]-r[1]*s[:,0]
        t = (w[:,0]*s[:,1]-w[:,1]*s[:,0])/den; v = (w[:,0]*r[1]-w[:,1]*r[0])/den
        h = np.where((t>=0)&(t<=1)&(v>=0)&(v<=1))[0]
        if len(h): best = p[i]+t[h[0]]*r
    return best

out = {}
for name, (cx, cy, pts) in SEEDS.items():
    im = cv2.imread(f"{ROOT}/references/photos/{name}.jpg", cv2.IMREAD_COLOR | cv2.IMREAD_IGNORE_ORIENTATION)
    gray = im[..., 1:].astype(np.float32).mean(2)  # skip blue: the table has a blue glow
    q = np.array([((x*1.0661-cx), (y*1.0661-cy)) for x, y in pts]) * (4032/490)
    centre = q.mean(0)
    sides = [refine(gray, q[i], q[(i+1)%4], centre) for i in range(4)]
    corners = [meet(sides[i-1][0], sides[i][0]) for i in range(4)]
    print(f"{name:34s}", " ".join(f"in={s[1]:.2f} rms={s[2]:.1f} bow={s[3]:+.1f}" for s in sides), "OK" if all(c is not None for c in corners) else "CORNER MISSING")
    out[name] = {"sides": [s[0].round(2).tolist() for s in sides], "corners": [c.round(2).tolist() for c in corners]}
json.dump(out, open(f"{ROOT}/tools/card_edges.json", "w"))

if len(sys.argv) > 1:  # debug sheet
    W = np.zeros((3*760, 4*1010, 3), np.uint8)
    for i, (name, e) in enumerate(out.items()):
        im = cv2.imread(f"{ROOT}/references/photos/{name}.jpg", cv2.IMREAD_COLOR | cv2.IMREAD_IGNORE_ORIENTATION)
        for s in e["sides"]: cv2.polylines(im, [np.array(s).round().astype(int)], False, (0,255,0), 5)
        for c in e["corners"]: cv2.circle(im, tuple(int(v) for v in c), 22, (0,0,255), 5)
        W[i//4*760:i//4*760+750, i%4*1010:i%4*1010+1000] = cv2.resize(im, (1000,750), interpolation=cv2.INTER_AREA)
    cv2.imwrite(sys.argv[1], W)
