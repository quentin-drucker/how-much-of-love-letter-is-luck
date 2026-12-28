"""references/flat -> references/cards: line the set up, even out the light, round the corners.

Light: every character card has the same printed frame, so whatever differs between two photos of
the frame is lighting, not ink. A smooth color field (quadratic in x, y) is solved for all ten photos
at once from the frame only, then divided out. The phone also pushed contrast and saturation harder
in the warmer photos, so each photo also gets one contrast exponent per channel. The frame's ink
color is learned from the three most neutral photos, then every photo is regressed against it. The illustrations never influence the correction.
Assumed, not measured (there is no gray card in the photos): the name plate and text panel are the
same warm white, PAPER below.
"""
import glob, os
from concurrent.futures import ThreadPoolExecutor
import cv2, numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, CELL = 1512, 2112, 24
PAPER = (240, 232, 212)          # sRGB, name plate and text panel
REF_PAPER = (228, 216, 188)      # sRGB, plain parchment of the reference card
RADIUS = 76

lin = lambda s: np.where(s <= .04045, s/12.92, ((s+.055)/1.055)**2.4)
srgb = lambda l: np.where(l <= .0031308, l*12.92, 1.055*np.maximum(l, 1e-9)**(1/2.4)-.055)
load = lambda p: lin(cv2.imread(p)[..., ::-1].astype(np.float32)/255)

def basis(x, y, deg=2):
    x, y = 2*x-1, 2*y-1
    return np.stack([x**i*y**j for i in range(deg+1) for j in range(deg+1-i)], -1)

def register(imgs):
    """Shift/tilt each card so its printed frame matches the median of the set."""
    half = [cv2.resize(i, (W//2, H//2), interpolation=cv2.INTER_AREA) for i in imgs]
    clahe = cv2.createCLAHE(3, (8, 8))
    g = [clahe.apply(cv2.cvtColor(h, cv2.COLOR_BGR2GRAY)) for h in half]
    mask = np.full((H//2, W//2), 255, np.uint8)
    mask[165:775, 50:706] = 0; mask[815:985, 60:696] = 0; mask[45:150, 270:600] = 0; mask[60:230, 40:230] = 0
    mask[:8] = mask[-8:] = 0; mask[:, :8] = mask[:, -8:] = 0
    M = [np.eye(3, dtype=np.float32) for _ in imgs]
    for _ in range(2):
        warped = [cv2.warpPerspective(a, m, (W//2, H//2), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP) for a, m in zip(g, M)]
        ref = np.median(warped, 0).astype(np.uint8)
        with ThreadPoolExecutor(5) as ex:
            fits = list(ex.map(lambda am: cv2.findTransformECC(ref, am[0], am[1], cv2.MOTION_HOMOGRAPHY, (3, 60, 1e-5), mask, 5), zip(g, M)))
        M = [f[1] for f in fits]
    print("  frame match", *[f"{f[0]:.2f}" for f in fits])
    D = np.diag([2., 2., 1.])
    return [cv2.warpPerspective(i, D@m@np.linalg.inv(D), (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE) for i, m in zip(imgs, M)]

def shape(inset=0):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); r = RADIUS-inset
    dx = np.maximum(np.abs(xx-(W-1)/2)-(W/2-RADIUS), 0); dy = np.maximum(np.abs(yy-(H-1)/2)-(H/2-RADIUS), 0)
    return np.clip(r-np.hypot(dx, dy)+.5, 0, 1)

def finish(l, path):
    """Linear image -> PNG. The outermost ring (table light bleeding over the cut edge) is refilled from just inside."""
    out = (np.clip(srgb(l), 0, 1)*255).round().astype(np.uint8)[..., ::-1].copy()
    inside = shape(14) >= .5
    _, lab = cv2.distanceTransformWithLabels((~inside).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    lut = np.zeros((lab.max()+1, 3), np.uint8); lut[lab[inside]] = out[inside]
    out[~inside] = lut[lab[~inside]]
    out[~inside] = cv2.GaussianBlur(out, (0, 0), 5)[~inside]
    cv2.imwrite(path, np.dstack([out, (shape()*255).astype(np.uint8)]))

def cells(l, q):
    """Per 1 mm cell, the q-th percentile color: the paper, ignoring lettering."""
    a = l[:H//CELL*CELL, :W//CELL*CELL].reshape(H//CELL, CELL, W//CELL, CELL, 3).transpose(0,2,1,3,4).reshape(H//CELL, W//CELL, -1, 3)
    return np.percentile(a, q, axis=2)

def main():
    os.makedirs(f"{ROOT}/references/cards", exist_ok=True)
    names = sorted(os.path.basename(p)[:-4] for p in glob.glob(f"{ROOT}/references/flat/[0-9]-*.png"))
    regs = register([cv2.imread(f"{ROOT}/references/flat/{n}.png") for n in names])
    L = [lin(r[..., ::-1].astype(np.float32)/255) for r in regs]
    cy, cx = np.mgrid[0:H//CELL, 0:W//CELL]; X, Y = (cx+.5)*CELL, (cy+.5)*CELL
    paper = ((X>580)&(X<1200)&(Y>150)&(Y<275)) | ((X>190)&(X<1320)&(Y>1690)&(Y<1960))
    picture = (X>75)&(X<1440)&(Y>300)&(Y<1660)&~((X<520)&(Y<620))
    logp = [np.log(np.maximum(cells(l, 75), 1e-4)) for l in L]; logm = [np.log(np.maximum(cells(l, 50), 1e-4)) for l in L]
    # The medallion's maroon is the same ink on every card; use it wherever no digit reaches
    maroon = (np.hypot(X-272, Y-272) < 185) & (np.max([m[..., 1] for m in logm], 0) < np.log(lin(np.array(48/255.))))
    medal = (X<520)&(Y<620)&~maroon
    edge = (cx>0)&(cy>0)&(cx<W//CELL-1)&(cy<H//CELL-1)
    corner = (np.minimum(X, W-X)<70)&(np.minimum(Y, H-Y)<70)
    frame = edge & ~picture & ~medal & ~corner & ~((X>190)&(X<1320)&(Y>1660)&(Y<1970)) & ~((X>500)&(X<1250)&(Y>120)&(Y<300))
    side = frame & ((X<60)|(X>W-60))
    pj, fj = np.argwhere(paper), np.argwhere(frame); nf, nb, n = len(fj), 6, len(names)
    fid = {tuple(p): k for k, p in enumerate(fj)}
    B = basis(X/W, Y/H)
    target = np.log(lin(np.array(PAPER)/255.))
    # The plain parchment border is the same left and right, and (weakly) all the way down
    pairs, w = [], []
    sj = [tuple(p) for p in np.argwhere(side)]
    for r, c in sj:
        m = (r, W//CELL-1-c)
        if m in fid and c < m[1]: pairs.append((fid[(r, c)], fid[m])); w.append(3.)
        if (r+12, c) in fid and side[r+12, c]: pairs.append((fid[(r, c)], fid[(r+12, c)])); w.append(1.)
    pairs, w = np.array(pairs), np.array(w)
    def huber(A, b, w0, cut=.06):
        wt = w0
        for _ in range(6):
            AtW = A.T*wt; x = np.linalg.solve(AtW@A+1e-3*np.eye(A.shape[1]), AtW@b); res = np.abs(A@x-b)
            wt = w0/np.maximum(1, res/cut)
        return x, res
    # 1. Ink color of the frame (log, per cell), from the neutral photos: log(photo) = light + ink
    neutral = [i for i, nm in enumerate(names) if nm in ("0-spy", "1-guard", "2-priest")]; nn = len(neutral)
    A, b, w0 = [], [], []
    for k, i in enumerate(neutral):
        a = np.zeros((len(pj), nn*nb+nf)); a[:, k*nb:(k+1)*nb] = B[paper]; A.append(a); b.append(logp[i][paper]-target); w0.append(np.full(len(pj), 3.))
        a = np.zeros((nf, nn*nb+nf)); a[:, k*nb:(k+1)*nb] = B[frame]; a[np.arange(nf), nn*nb+np.arange(nf)] = 1; A.append(a); b.append(logm[i][frame]); w0.append(np.ones(nf))
    a = np.zeros((len(pairs), nn*nb+nf)); k = np.arange(len(pairs)); a[k, nn*nb+pairs[:,0]] = 1; a[k, nn*nb+pairs[:,1]] = -1
    A.append(a); b.append(np.zeros((len(pairs), 3))); w0.append(w)
    A, b, w0 = np.vstack(A), np.vstack(b), np.concatenate(w0)
    ink = np.stack([huber(A, b[:, c], w0)[0][nn*nb:] for c in range(3)], 1)
    # 2. Every photo: log(photo) = light + contrast * ink
    light, contrast = np.zeros((n, nb, 3)), np.zeros((n, 3))
    for i, nm in enumerate(names):
        rs = []
        for c in range(3):
            A = np.vstack([np.c_[B[paper], np.full(len(pj), target[c])], np.c_[B[frame], ink[:, c]]])
            x, res = huber(A, np.r_[logp[i][paper][:, c], logm[i][frame][:, c]], np.r_[np.full(len(pj), 3.), np.ones(nf)], .1)
            light[i, :, c], contrast[i, c] = x[:nb], x[nb]; rs.append(np.median(res))
        print(f"  {nm:14s} contrast R {contrast[i,0]:.2f} G {contrast[i,1]:.2f} B {contrast[i,2]:.2f}   leftover {100*np.mean(rs):.0f}%")
    yy, xx = np.mgrid[0:H:8, 0:W:8]; Bs = basis(xx/W, yy/H)
    ex, jobs = ThreadPoolExecutor(5), []
    for i, name in enumerate(names):
        f = cv2.resize(np.exp(Bs@light[i]).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
        jobs.append(ex.submit(finish, (np.maximum(L[i], 1e-4)/f)**(1/contrast[i]).astype(np.float32), f"{ROOT}/references/cards/{name}.png"))
    for j in jobs: j.result()
    # Reference card: plain parchment everywhere, so the paper itself shows the light
    l = load(f"{ROOT}/references/flat/reference-card.png"); lc = np.log(np.maximum(cells(l, 75), 1e-4))
    ok = edge & ~corner; Bq = basis(X/W, Y/H, 4)[ok]; wt = np.ones((ok.sum(), 3)); C = np.zeros((Bq.shape[1], 3)); t = np.log(lin(np.array(REF_PAPER)/255.))
    for _ in range(6):
        for c in range(3):
            C[:, c] = np.linalg.solve((Bq.T*wt[:, c])@Bq, (Bq.T*wt[:, c])@(lc[ok][:, c]-t[c])); wt[:, c] = 1/np.maximum(1, np.abs(Bq@C[:, c]-(lc[ok][:, c]-t[c]))/.04)
    finish(l/cv2.resize(np.exp(basis(xx/W, yy/H, 4)@C).astype(np.float32), (W, H)), f"{ROOT}/references/cards/reference-card.png")

if __name__ == "__main__": main()
