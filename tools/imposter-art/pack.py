"""Cuts the paintings for Find the Imposter out of their green background and dyes the scarf in each player's colour.
   python3 pack.py <folder of paintings> <folder to write to>
   python3 pack.py - <folder to write to> <folder of dice frames>      The paintings: sheep, shifty, happy, sad, wolf, caught, day, night, bale, logo (.jpg)"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
from concurrent.futures import ProcessPoolExecutor
SRC, OUT = sys.argv[1], sys.argv[2]
# The same twelve, in the same order, as COLOURS in art.js.
COLOURS = ["#e5412d", "#2f7fd6", "#e0a018", "#1f9a78", "#9a55cf", "#e0559a", "#ef7f21", "#17a2b8", "#7a9a1c", "#a8683c", "#5f6fd6", "#6f7988"]
# What to cut from each 2048 square painting (left, top, right, bottom), and the rows the scarf is in.
BOX = {"sheep": (464, 230, 1584, 1930), "wolf": (404, 170, 1644, 1930)}
SCARF = {"sheep": (840, 1400), "wolf": (800, 1300)}
SCALE = .34
def key(im):
    """Takes the green off, and its glow off the edges."""
    a = np.asarray(im.convert("RGB")).astype(np.int32); r, g, b = a[..., 0], a[..., 1], a[..., 2]; k = g - np.maximum(r, b)
    al = np.clip(255 - (k - 24) * 255 // 110, 0, 255).astype(np.uint8); out = a.copy(); out[..., 1] = g - np.clip(k, 0, None)
    return np.dstack([np.clip(out, 0, 255).astype(np.uint8), al])
def dye(a, col, rows, laughing=False):
    """The scarf is painted pure red. Everything that red in the scarf's rows becomes the player's colour, keeping its light and shade."""
    c = np.array([int(col[i:i + 2], 16) for i in (1, 3, 5)], np.float32); p = a[rows[0]:rows[1], :, :3].astype(np.float32); r, o = p[..., 0], np.maximum(p[..., 1], p[..., 2])
    m = np.clip(((r - o) / np.maximum(r, 1) - .42) / .22, 0, 1)[..., None]; v = (r / 178)[..., None]
    if laughing: m[:905 - rows[0], 920:1130] = 0  # leaves the tongue alone
    new = np.where(v < 1, c * v, c + (255 - c) * (v - 1) * .8); out = a.copy(); out[rows[0]:rows[1], :, :3] = np.clip(p * (1 - m) + new * m, 0, 255); return out
def dice(folder):
    """dice.py's frames, side by side: the tumble (24 frames) and the faces (A B C D ? or 1 2 3 4 ?)."""
    for k, faces in (("letters", "ABCDq"), ("numbers", "1234q")):
        for n, names, size in ((f"dice-{k}", [f"roll{i:02}" for i in range(24)], 200), (f"face-{k}", list(faces), 260)):
            out = Image.new("RGBA", (size * len(names), size))
            for i, f in enumerate(names):
                m = Image.open(f"{folder}/{k}-{f}.png"); c = m.width * .16; m = m.resize((size, size), Image.LANCZOS, box=(c, c, m.width - c, m.width - c)); a = m.getchannel("A"); m = ImageEnhance.Brightness(m.convert("RGB")).enhance(1.17); m.putalpha(a); out.paste(m, (i * size, 0))
            out.save(f"{OUT}/{n}.webp", quality=84, method=6)
def job(j):
    n, i = j; kind = "wolf" if n in ("wolf", "caught") else "sheep"; x0, y0, x1, y1 = BOX[kind]
    a = key(Image.open(f"{SRC}/{n}.jpg")); im = Image.fromarray(dye(a, COLOURS[i], SCARF[kind], n == "happy")).crop((x0, y0, x1, y1)).resize((round((x1 - x0) * SCALE), round((y1 - y0) * SCALE)), Image.LANCZOS)
    w, h = im.size; s = Image.new("L", im.size, 0); ImageDraw.Draw(s).ellipse((w * .2, h * .945, w * .8, h * .992), fill=130); s = s.filter(ImageFilter.GaussianBlur(h * .012))
    out = Image.merge("RGBA", [Image.new("L", im.size, v) for v in (10, 18, 10)] + [s]); out.alpha_composite(im); out.save(f"{OUT}/{n}-{i}.webp", quality=84, method=6)
if __name__ == "__main__":
    if len(sys.argv) > 3: dice(sys.argv[3]); sys.exit()
    have = [n for n in ("sheep", "shifty", "happy", "sad", "wolf", "caught") if os.path.exists(f"{SRC}/{n}.jpg")]
    with ProcessPoolExecutor(4) as e: list(e.map(job, [(n, i) for n in have for i in range(12)]))
    for n in ("day", "night"): Image.open(f"{SRC}/{n}.jpg").convert("RGB").resize((1920, 1080), Image.LANCZOS).save(f"{OUT}/{n}.webp", quality=82, method=6)
    b = Image.open(f"{SRC}/bale.jpg").convert("RGB"); w, h = b.size; b.crop((int(w * .012), int(h * .03), int(w * .988), int(h * .97))).resize((520, 288), Image.LANCZOS).save(f"{OUT}/bale.webp", quality=80, method=6)
    l = Image.fromarray(key(Image.open(f"{SRC}/logo.jpg"))); l = l.crop(l.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()); l.thumbnail((1100, 1100), Image.LANCZOS); l.save(f"{OUT}/logo.webp", quality=88, method=6); print(l.size)
