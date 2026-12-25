"""Builds the board for "Who Killed Uncle Mortimer?" from its paintings.
   python3 board.py <folder of paintings> <folder to write to>
The squares come from board.json, which test.js writes from games/mortimer/map.js: change the map there, not here."""
import json, os, random, sys
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageFont, ImageOps
SRC, OUT = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
B = json.load(open(os.path.join(HERE, "board.json")))
C, F = 66, 46                                   # a square, and the wooden frame round the edge
W, H = B["W"] * C + 2 * F, B["H"] * C + 2 * F
random.seed(7)
pic = lambda n: Image.open(f"{SRC}/{n}.jpg").convert("RGB")
def cover(im, w, h, trim=0):
    iw, ih = im.size; im = im.crop((iw * trim, ih * trim, iw * (1 - trim), ih * (1 - trim))); iw, ih = im.size
    s = max(w / iw, h / ih); a, b = w / s, h / s
    return im.resize((w, h), Image.LANCZOS, box=((iw - a) / 2, (ih - b) / 2, (iw + a) / 2, (ih + b) / 2))
def box(b): return F + b[0] * C, F + b[1] * C, F + (b[0] + b[2]) * C, F + (b[1] + b[3]) * C
inside = lambda x, y, b: b[0] <= x < b[0] + b[2] and b[1] <= y < b[1] + b[3]
areas = [r["box"] for r in B["ROOMS"].values()] + [B["HALL"]]
floor = lambda x, y: 0 <= x < B["W"] and 0 <= y < B["H"] and not any(inside(x, y, b) for b in areas)

wood = cover(pic("wood"), W, H)
board = ImageEnhance.Brightness(wood).enhance(.75)
# ---- the squares: each one cut from a different bit of the same old stone
FLOOR = {"slate": ((64, 68, 78), (47, 50, 59)), "wine": ((112, 44, 46), (90, 33, 37)), "oxblood": ((72, 27, 25), (51, 18, 18)), "walnut": ((118, 78, 48), (94, 60, 36))}[os.environ.get("FLOOR", "oxblood")]  # the two colours of the hallway squares
stone = ImageOps.grayscale(pic("tile")).resize((1400, 1400), Image.LANCZOS)
starts = {tuple(s["start"]): s["col"] for s in B["SUSPECTS"].values()}
bevel = Image.new("L", (C, C), 0); d = ImageDraw.Draw(bevel); d.rounded_rectangle((2, 2, C - 3, C - 3), 5, fill=255)
hi = Image.new("RGBA", (C, C)); d = ImageDraw.Draw(hi)
for i in range(3): d.line((4, 3 + i, C - 5, 3 + i), fill=(255, 250, 225, 60 - i * 18)); d.line((3 + i, 4, 3 + i, C - 5), fill=(255, 250, 225, 42 - i * 13)); d.line((4, C - 4 - i, C - 5, C - 4 - i), fill=(50, 25, 5, 120 - i * 35)); d.line((C - 4 - i, 4, C - 4 - i, C - 5), fill=(50, 25, 5, 100 - i * 30))
d0 = ImageDraw.Draw(board)
for y in range(B["H"]):
    for x in range(B["W"]):
        if not floor(x, y): continue
        X, Y = F + x * C, F + y * C
        d0.rectangle((X, Y, X + C - 1, Y + C - 1), fill=(150, 112, 58))
        ox, oy = random.randrange(1400 - C), random.randrange(1400 - C)
        t = stone.crop((ox, oy, ox + C, oy + C)).rotate(90 * random.randrange(4))
        c = FLOOR[(x + y) % 2]; v = random.uniform(.93, 1.07); t = ImageOps.colorize(ImageOps.autocontrast(t, 1), tuple(int(a * v * .5) for a in c), tuple(min(255, int(a * v * 1.45)) for a in c), tuple(int(a * v) for a in c))
        if (x, y) in starts:
            t = Image.blend(t, Image.new("RGB", t.size, starts[(x, y)]), .78)
        t.paste(hi, (0, 0), hi); board.paste(t, (X, Y), bevel)
# ---- the rooms, with thick walls that throw a shadow on the squares
WALL = 9
shade = Image.new("L", (W, H), 0); d = ImageDraw.Draw(shade)
for b in areas: x0, y0, x1, y1 = box(b); d.rectangle((x0 + 4, y0 + 8, x1 + 8, y1 + 14), fill=190)
board.paste((12, 6, 3), (0, 0), shade.filter(ImageFilter.GaussianBlur(9)))
def room(name, b, trim=.035, lift=1.12):
    x0, y0, x1, y1 = box(b); w, h = x1 - x0, y1 - y0
    im = ImageEnhance.Color(ImageEnhance.Brightness(cover(pic(name), w - 2 * WALL, h - 2 * WALL, trim)).enhance(lift)).enhance(1.12)
    d = ImageDraw.Draw(board)
    d.rectangle((x0, y0, x1 - 1, y1 - 1), fill=(30, 17, 10)); d.rectangle((x0 + 1, y0 + 1, x1 - 2, y1 - 2), outline=(196, 150, 78), width=2); d.rectangle((x0 + WALL - 2, y0 + WALL - 2, x1 - WALL + 1, y1 - WALL + 1), outline=(120, 82, 38), width=2)
    # the walls shade the edge of the floor
    m = Image.new("L", im.size, 255); ImageDraw.Draw(m).rectangle((7, 9, im.width - 6, im.height - 5), fill=0); m = m.filter(ImageFilter.GaussianBlur(9)).point(lambda v: int(v * .7))
    im.paste((8, 4, 2), (0, 0), m); board.paste(im, (x0 + WALL, y0 + WALL))
for k, r in B["ROOMS"].items(): room("top_" + k, r["box"])
room("top_hall", B["HALL"], .02, 1.1)
# ---- the doors: a gap in the wall with a lit threshold, and an arrow of light on the floor
def door(x, y, side):
    X, Y = F + x * C, F + y * C; g = 12; L = C - 2 * g; o = WALL + 3
    r = {"left": (X - o, Y + g, X + 3, Y + g + L), "right": (X + C - 3, Y + g, X + C + o, Y + g + L), "up": (X + g, Y - o, X + g + L, Y + 3), "down": (X + g, Y + C - 3, X + g + L, Y + C + o)}[side]
    glow = Image.new("L", (W, H), 0); q = ImageDraw.Draw(glow); q.rectangle((r[0] - 8, r[1] - 8, r[2] + 8, r[3] + 8), fill=170)
    s = (max(0, r[0] - 60), max(0, r[1] - 60), min(W, r[2] + 60), min(H, r[3] + 60)); gl = glow.crop(s).filter(ImageFilter.GaussianBlur(13)); board.paste((255, 190, 90), s[:2], gl)
    d = ImageDraw.Draw(board); d.rectangle(r, fill=(250, 196, 104)); d.rectangle(r, outline=(84, 48, 16), width=2)
    for px, py in ([(r[0], r[1]), (r[0], r[3]), (r[2], r[1]), (r[2], r[3])]): d.ellipse((px - 5, py - 5, px + 5, py + 5), fill=(214, 164, 84), outline=(60, 34, 12))
    cx, cy = X + C / 2, Y + C / 2; a = {"left": [(-15, 0), (6, -13), (6, 13)], "right": [(15, 0), (-6, -13), (-6, 13)], "up": [(0, -15), (-13, 6), (13, 6)], "down": [(0, 15), (-13, -6), (13, -6)]}[side]
    d.polygon([(cx + p, cy + q2) for p, q2 in a], fill=(255, 205, 110), outline=(60, 34, 12))
for r in B["ROOMS"].values():
    for x, y, s in r["doors"]: door(x, y, s)
# ---- the secret passages: a trapdoor in the corner of the room, steps going down into the dark
for k, r in B["ROOMS"].items():
    if not r.get("secret"): continue
    x0, y0, x1, y1 = box(r["box"]); s = 62; left, top = r["box"][0] == 0, r["box"][1] == 0; X = x0 + WALL + 3 if left else x1 - WALL - 3 - s; Y = y0 + WALL + 3 if top else y1 - WALL - 3 - s
    d = ImageDraw.Draw(board); d.rectangle((X, Y, X + s, Y + s), fill=(92, 58, 28), outline=(214, 164, 84), width=3)
    for i in range(6): v = 120 - i * 22; d.rectangle((X + 6 + i * 3, Y + 6 + i * 9, X + s - 6 - i * 3, Y + 6 + i * 9 + 8), fill=(v, int(v * .7), int(v * .42)))
# ---- the name plates
font = ImageFont.truetype(f"{SRC}/IMFellEnglishSC.ttf", 34)
for k, r in B["ROOMS"].items():
    x0, y0, x1, y1 = box(r["box"]); t = r["name"]; d = ImageDraw.Draw(board); w = d.textlength(t, font=font) + 40; cx = (x0 + x1) / 2; y = y1 - WALL - 62
    sh = Image.new("L", (int(w) + 40, 86), 0); ImageDraw.Draw(sh).rounded_rectangle((20, 22, w + 20, 68), 8, fill=230); board.paste((5, 2, 0), (int(cx - w / 2 - 17), int(y - 16)), sh.filter(ImageFilter.GaussianBlur(7)))
    d.rounded_rectangle((cx - w / 2, y, cx + w / 2, y + 46), 7, fill=(28, 16, 9), outline=(214, 164, 84), width=3); d.text((cx, y + 21), t, font=font, fill=(255, 226, 164), anchor="mm")
# ---- the frame
fr = ImageEnhance.Brightness(cover(pic("wood"), W, H)).enhance(1.25); m = Image.new("L", (W, H), 255); ImageDraw.Draw(m).rectangle((F - 6, F - 6, W - F + 5, H - F + 5), fill=0); board.paste(fr, (0, 0), m)
d = ImageDraw.Draw(board)
for i, c in [(3, (214, 164, 84)), (F - 9, (214, 164, 84)), (F - 6, (60, 34, 12))]: d.rectangle((i, i, W - 1 - i, H - 1 - i), outline=c, width=3)
for x in (F / 2, W - F / 2):
    for y in (F / 2, H - F / 2): d.regular_polygon((x, y, 13), 4, fill=(214, 164, 84), outline=(60, 34, 12))
os.makedirs(OUT, exist_ok=True); board.save(f"{OUT}/board.webp", quality=86, method=6); print("board", board.size, os.path.getsize(f"{OUT}/board.webp") // 1024, "KB")
