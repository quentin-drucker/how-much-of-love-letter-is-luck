"""Labeled before/after sheet of every photo -> references/review/contact-sheet.jpg"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageOps
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R = f"{ROOT}/references"
BG, INK, DIM = (44,42,40), (240,235,225), (165,158,148)
def font(s, b=False): return ImageFont.truetype("C:/Windows/Fonts/" + ("georgiab.ttf" if b else "georgia.ttf"), s)
def put(sheet, path, box, turn=False):
    im = Image.open(path)
    if turn: im = im.rotate(-90, expand=True)
    im = ImageOps.contain(im.convert("RGBA"), (box[2], box[3]), Image.LANCZOS)
    sheet.paste(im, (box[0]+(box[2]-im.width)//2, box[1]+(box[3]-im.height)//2), im)
cards = [("0-spy","0 Spy"),("1-guard","1 Guard"),("2-priest","2 Priest"),("3-baron","3 Baron"),("4-handmaid","4 Handmaid"),("5-prince","5 Prince"),
         ("6-chancellor","6 Chancellor"),("7-king","7 King"),("8-countess","8 Countess"),("9-princess","9 Princess"),("reference-card","Reference card")]
cw, ph, ch, gap = 400, 533, 559, 24; bw = cw+gap; bh = ph+ch+100
sheet = Image.new("RGB", (6*bw+gap, 2*bh+90), BG); d = ImageDraw.Draw(sheet)
d.text((gap, 22), "Your photo (top) and the cleaned, cropped card (bottom)", font=font(38, True), fill=INK)
for i, (n, label) in enumerate(cards):
    x, y = gap+i%6*bw, 90+i//6*bh
    d.text((x, y), label, font=font(28, True), fill=INK)
    put(sheet, f"{R}/photos/{n}.jpg", (x, y+42, cw, ph), True); put(sheet, f"{R}/cards/{n}.png", (x, y+42+ph+12, cw, ch))
x, y = gap+5*bw, 90+bh
d.text((x, y), "Favor tokens", font=font(28, True), fill=INK)
put(sheet, f"{R}/photos/reference-card-back-with-tokens.jpg", (x, y+42, cw, ph), True)
for k in range(4): put(sheet, f"{R}/tokens/token-{k+1}.png", (x+k%2*200, y+42+ph+60+k//2*220, 200, 200))
os.makedirs(f"{R}/review", exist_ok=True); sheet.save(f"{R}/review/contact-sheet.jpg", quality=92)
row = Image.new("RGB", (5*(504+gap)+gap, 2*(704+gap)+gap), BG)
for i, (n, _) in enumerate(cards[:10]): put(row, f"{R}/cards/{n}.png", (gap+i%5*(504+gap), gap+i//5*(704+gap), 504, 704))
row.save(f"{R}/review/cleaned-cards.jpg", quality=93)
