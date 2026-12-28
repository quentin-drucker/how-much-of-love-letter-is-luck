"""Turn the cleaned card photos in references/cards into the "My real cards" look (public/art/photos, never in git)."""
from pathlib import Path
import cv2
root = Path(__file__).resolve().parent.parent
out = root / "public/art/photos"; out.mkdir(parents=True, exist_ok=True)
for src in sorted((root / "references/cards").glob("*.png")):
    cv2.imwrite(str(out / f"{src.stem}.webp"), cv2.resize(cv2.imread(str(src)), (1080, 1509), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 90])
print(len(list(out.glob("*.webp"))), "photos ready")
