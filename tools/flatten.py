"""Straighten: raw photo + card_edges.json -> flat, upright card at 24 px/mm (63 x 88 mm)."""
import json, os
import cv2, numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 1512, 2112

def flatten(name, edges):
    im = cv2.imread(f"{ROOT}/references/photos/{name}.jpg", cv2.IMREAD_COLOR | cv2.IMREAD_IGNORE_ORIENTATION)
    TL, TR, BR, BL = [np.array(c) for c in edges["corners"]]           # corners in the photo
    top, right, bottom, left = [np.array(s) for s in edges["sides"]]
    # The photos lie on their side: card top = photo left, card right = photo top, and so on
    quad = np.float32([BL, TL, TR, BR])
    M = cv2.getPerspectiveTransform(np.float32([[0,0],[W,0],[W,H],[0,H]]), quad)
    u, v = np.meshgrid(np.linspace(0, 1, W), np.linspace(0, 1, H))
    def proj(x, y): return cv2.perspectiveTransform(np.stack([x*W, y*H], -1).reshape(-1,1,2).astype(np.float64), M).reshape(*x.shape, 2)
    base = proj(u, v)
    # How far each real, slightly bowed edge is from the straight one, blended across the card
    def bow(curve, a, b, line):
        d = b-a; L = d@d; nrm = np.array([d[1], -d[0]])/np.sqrt(L)
        c = curve if (curve[-1]-curve[0])@d > 0 else curve[::-1]
        t = (c-a)@d/L; o = (c-a)@nrm
        return np.interp((line-a)@d/L, t, o)[:, None]*nrm
    s = np.linspace(0, 1, W); z = np.zeros(W); r = np.linspace(0, 1, H); y = np.zeros(H)
    dt = bow(left, BL, TL, proj(s, z)); db = bow(right, BR, TR, proj(s, z+1))
    dl = bow(bottom, BL, BR, proj(y, r)); dr = bow(top, TL, TR, proj(y+1, r))
    base = base + (1-v)[...,None]*dt[None] + v[...,None]*db[None] + (1-u)[...,None]*dl[:,None] + u[...,None]*dr[:,None]
    aspect = (np.hypot(*(TR-TL))+np.hypot(*(BR-BL)))/(np.hypot(*(BL-TL))+np.hypot(*(BR-TR)))
    m = base.astype(np.float32)
    # photo is ~1.5x larger than the output: sample at 2x, then average down
    m2 = cv2.resize(m, (W*2, H*2), interpolation=cv2.INTER_LINEAR)
    out = cv2.remap(im, m2[...,0], m2[...,1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return cv2.resize(out, (W, H), interpolation=cv2.INTER_AREA), aspect

if __name__ == "__main__":
    from concurrent.futures import ThreadPoolExecutor
    E = json.load(open(f"{ROOT}/tools/card_edges.json")); os.makedirs(f"{ROOT}/references/flat", exist_ok=True)
    def go(n):
        c, a = flatten(n, E[n]); cv2.imwrite(f"{ROOT}/references/flat/{n}.png", c); return f"{n:34s} height/width in photo {a:.3f}"
    with ThreadPoolExecutor(4) as ex: print(*ex.map(go, E), sep="\n")
