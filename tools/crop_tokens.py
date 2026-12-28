"""Cut the favor tokens out of the token photo -> references/tokens (transparent background).

Outlines were read off close-ups by hand: the wax is glossy and shaded, which fools automatic
rim detection. They are ellipses because the camera also sees a little of each token's side.
"""
import os
import cv2, numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = 420  # half the crop, px
# crop center in the raw photo; then, in the upright crop: ellipse center x, y and radii x, y
TOKENS = [((1443,703), (418,422,341,328)), ((937,2159), (422,414,327,337)), ((3247,1715), (429,375,329,355)), ((2899,2424), (433,406,325,349))]
if __name__ == "__main__":
    im = cv2.imread(f"{ROOT}/references/photos/reference-card-back-with-tokens.jpg", cv2.IMREAD_COLOR | cv2.IMREAD_IGNORE_ORIENTATION)
    os.makedirs(f"{ROOT}/references/tokens", exist_ok=True)
    yy, xx = np.mgrid[0:2*S, 0:2*S]
    for k, ((x, y), (cx, cy, rx, ry)) in enumerate(TOKENS, 1):
        c = cv2.rotate(cv2.copyMakeBorder(im, S, S, S, S, cv2.BORDER_CONSTANT)[y:y+2*S, x:x+2*S], cv2.ROTATE_90_CLOCKWISE)
        a = np.clip((1-np.hypot((xx-cx)/rx, (yy-cy)/ry))*min(rx, ry)+.5, 0, 1)
        out = cv2.warpAffine(np.dstack([c, (a*255).astype(np.uint8)]), np.float32([[1,0,S-cx],[0,1,S-cy]]), (2*S, 2*S))
        cv2.imwrite(f"{ROOT}/references/tokens/token-{k}.png", out); cv2.imwrite(f"{ROOT}/references/tokens/token-{k}-context.png", c)
