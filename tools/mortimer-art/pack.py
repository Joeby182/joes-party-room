"""Cuts the other paintings up for the game: cards, playing pieces, faces, tokens.
   python3 pack.py <folder of paintings> <folder to write to>"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance
from concurrent.futures import ProcessPoolExecutor
SRC, OUT = sys.argv[1], sys.argv[2]
pic = lambda n: Image.open(f"{SRC}/{n}.jpg").convert("RGB")
WEAPONS = {"knife": "Carving Knife", "poison": "Poison", "shovel": "Shovel", "shears": "Shears", "poker": "Fire Poker", "shotgun": "Shotgun"}
ROOMS = {"library": "Library", "chapel": "Chapel", "music": "Music Room", "trophy": "Trophy Room", "study": "Study", "nursery": "Nursery", "hothouse": "Hothouse", "dining": "Dining Room", "kitchen": "Kitchen"}
WHO = {"rupert": "Rupert", "cassius": "Cassius", "hester": "Aunt Hester", "dolores": "Dolores", "ivy": "Nurse Ivy", "vivienne": "Vivienne"}
CW, CH = 540, 720
def key(im, magenta=False):
    """Takes a flat green or magenta background off, and its glow off the edges."""
    a = np.asarray(im).astype(np.int32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    k = np.minimum(r, b) - g if magenta else g - np.maximum(r, b)
    al = np.clip(255 - (k - 30) * 255 // 90, 0, 255).astype(np.uint8); out = a.copy(); sp = np.clip(k, 0, None)
    if magenta: out[..., 0] = r - sp; out[..., 2] = b - sp
    else: out[..., 1] = g - sp
    return Image.fromarray(np.dstack([np.clip(out, 0, 255).astype(np.uint8), al]), "RGBA")
def save(im, n, q=84): im.save(f"{OUT}/{n}.webp", quality=q, method=6)
def frame():
    im = pic("frame"); w, h = im.size; im = im.crop((int(w * .008), int(h * .006), int(w * .992), int(h * .994))).resize((CW, CH), Image.LANCZOS); return key(im)
def card(job):
    n, name = job; fr = frame(); al = np.asarray(fr)[..., 3] < 90; ys, xs = np.where(al[: int(CH * .74)]); x0, x1, y0, y1 = xs.min() - 4, xs.max() + 5, ys.min() - 4, ys.max() + 5
    p = pic(n); w, h = x1 - x0, y1 - y0; s = max(w / p.width, h / p.height); top = {"s": .02, "w": .5, "r": .6}[n[0]]; ch = h / s; y = (p.height - ch) * top; cx = (p.width - w / s) / 2
    out = Image.new("RGB", (CW, CH), (10, 6, 4)); out.paste(ImageEnhance.Brightness(p.resize((w, h), Image.LANCZOS, box=(cx, y, cx + w / s, y + ch))).enhance({"s": 1.08, "w": 1.4, "r": 1.2}[n[0]]), (x0, y0)); out.paste(fr, (0, 0), fr)
    d = ImageDraw.Draw(out); size = 62; f = ImageFont.truetype(f"{SRC}/IMFellEnglishSC.ttf", size)
    while d.textlength(name, font=f) > CW * .68: size -= 2; f = ImageFont.truetype(f"{SRC}/IMFellEnglishSC.ttf", size)
    d.text((CW / 2, CH * .818), name, font=f, fill=(52, 20, 12), anchor="mm"); m = Image.new("L", (CW, CH), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, CW - 1, CH - 1), 22, fill=255); out.putalpha(m); save(out, "c-" + n[2:])
def cut(im): b = im.getchannel("A").point(lambda v: 255 if v > 60 else 0).getbbox(); return im.crop(b)
def parts(im, n):  # splits a row of figures at the empty gaps between them
    cols = np.asarray(im)[..., 3].max(0) > 60; e = np.flatnonzero(np.diff(np.r_[0, cols.astype(int), 0])); l = [(a, b) for a, b in zip(e[::2], e[1::2]) if b - a > 40]; assert len(l) == n, l; return [cut(im.crop((a, 0, b, im.height))) for a, b in l]
def mini(im, n): im.thumbnail((400, 300), Image.LANCZOS); save(im, "m-" + n, 90); print(n, im.size)
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    jobs = [("s_" + k, v) for k, v in WHO.items()] + [("w_" + k, v) for k, v in WEAPONS.items()] + [("r_" + k, v) for k, v in ROOMS.items()]
    with ProcessPoolExecutor(4) as e: list(e.map(card, jobs))
    b = pic("back"); w, h = b.size; b = b.crop((int(w * .012), int(h * .01), int(w * .988), int(h * .99))).resize((CW, CH), Image.LANCZOS); m = Image.new("L", (CW, CH), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, CW - 1, CH - 1), 22, fill=255); b.putalpha(m); save(b, "c-back")
    for n, im in zip(["rupert", "cassius", "hester", "ivy", "vivienne"], parts(key(pic("mini_a")), 5)): mini(im, n)
    mini(cut(key(pic("mini_b"), True)), "dolores")
    t = key(pic("tokens")); w, h = t.size; l = parts(t.crop((0, 0, w, h // 2)), 3) + parts(t.crop((0, h // 2, w, h)), 3)
    for n, im in zip(WEAPONS, l): im.thumbnail((200, 200), Image.LANCZOS); save(im, "t-" + n, 90)
    for n in ["w_" + k for k in WEAPONS] + ["r_" + k for k in ROOMS]:  # small squares of the weapons and rooms, for lists
        p = pic(n); w = p.width * (.9 if n[0] == "w" else 1); x = (p.width - w) / 2; y = (p.height - w) * (.5 if n[0] == "w" else .62); save(ImageEnhance.Brightness(p.resize((240, 240), Image.LANCZOS, box=(x, y, x + w, y + w))).enhance(1.35), "s-" + n[2:])
    for k in WHO:  # faces, for lists
        p = pic("s_" + k); s = {"dolores": (.24, .06, .82), "vivienne": (.26, .04, .82)}.get(k, (.2, .06, .8)); x0, x1 = p.width * s[0], p.width * s[2]; y0 = p.height * s[1]; save(ImageEnhance.Brightness(p.crop((int(x0), int(y0), int(x1), int(y0 + x1 - x0))).resize((220, 220), Image.LANCZOS)).enhance(1.1), "f-" + k)
