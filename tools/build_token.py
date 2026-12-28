"""references/tokens -> public/art/token-gold.svg: the gold design, merged from four photographed tokens and traced."""
import os
import cv2, numpy as np, vtracer
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = [cv2.imread(f"{ROOT}/references/tokens/token-{n}.png", cv2.IMREAD_UNCHANGED)[..., :3].astype(np.float32) for n in (1, 2, 3, 4)]
yy, xx = np.mgrid[0:840, 0:840]
def ink(t):                                                    # gold reflects green, wax does not, however each is lit
    t = cv2.GaussianBlur(t, (0, 0), 1.2); return np.clip(t[..., 1]/(t[..., 2]+25)*1.5-.45, 0, 1)*(np.hypot(xx-420, yy-425) < 290)
def fit(g):                                                    # centre and size of the gold ring
    y, x = np.nonzero(g > .5); (cx, cy), (w, h), _ = cv2.minAreaRect(np.c_[x, y].astype(np.float32)); lo, hi = np.percentile(x, [1, 99]), np.percentile(y, [1, 99]); return lo.mean(), hi.mean(), np.ptp(lo)/2, np.ptp(hi)/2
R, merged, col = 300, [], []                                   # put the ring on a 300 px radius circle in a 840 px square
G = [ink(t) for t in T]; ref = None
for t, g in zip(T[1:]+T[:1], G[1:]+G[:1]):
    cx, cy, rx, ry = fit(g); M = np.float32([[rx/R, 0, cx-420*rx/R], [0, ry/R, cy-420*ry/R]])
    warp = lambda a, M: cv2.warpAffine(a, M, (840, 840), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
    if ref is None: ref = warp(g, M)
    else:
        best = max(((cv2.matchTemplate(ref[100:740, 100:740], warp(g, (M @ np.vstack([cv2.getRotationMatrix2D((420, 420), a, 1), [0, 0, 1]])).astype(np.float32))[100:740, 100:740], cv2.TM_CCOEFF_NORMED)[0, 0], a) for a in np.arange(-15, 15.1, .5)))
        M = (M @ np.vstack([cv2.getRotationMatrix2D((420, 420), best[1], 1), [0, 0, 1]])).astype(np.float32)
        cc, M = cv2.findTransformECC(ref.astype(np.float32), g.astype(np.float32), M, cv2.MOTION_AFFINE, (3, 200, 1e-6), None, 5); print(f"rotated {best[1]:+.1f} deg, match {cc:.2f}")
    merged.append(warp(g, M)); col.append(warp(t, M))
m = np.mean(merged, 0).astype(np.float32); cv2.imwrite(f"{ROOT}/references/review/token-merged.png", np.median(col, 0).clip(0, 255).astype(np.uint8))
l = np.median(col, 0).astype(np.float32)[..., 1]                # brightness of the merged design, against its surroundings
l = cv2.GaussianBlur(cv2.resize(l, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC), (0, 0), 3)
Y, X = np.mgrid[0:3360, 0:3360]
s = cv2.resize(l, (840, 840), interpolation=cv2.INTER_AREA); k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))
mid = cv2.GaussianBlur(cv2.dilate(s, k)*.5+cv2.erode(s, k)*.5, (0, 0), 6)                    # halfway between nearby gold and nearby wax
gold = (l > cv2.resize(mid, (3360, 3360))) & (l > 70) & (cv2.resize(cv2.dilate(m, np.ones((5, 5))), (3360, 3360)) > .3) & (np.hypot(X-1680, Y-1680) < 1300)
px = np.dstack([np.where(gold, 0, 255).astype(np.uint8)]*3+[np.full(gold.shape, 255, np.uint8)])
svg = vtracer.convert_pixels(px.tobytes(), 3360, 3360, vtracer.Config(clustering="bw", filter_speckle=30, corner_threshold=70, length_threshold=6, path_precision=1))
open(f"{ROOT}/public/art/token-gold.svg", "w").write(svg.replace("#000000", "#E9D08A"))
cv2.imwrite(f"{ROOT}/references/review/token-ink.png", np.where(gold[::2, ::2], 235, 40).astype(np.uint8))
