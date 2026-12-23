"""The Will: cuts the full-size paintings up into the small pictures the game loads.
   python pack.py <folder of originals>. The originals live in the project's files, not in the repository."""
import sys, json, math
from PIL import Image, ImageFilter, ImageDraw, ImageChops
import numpy as np
S = sys.argv[1].rstrip('/') + '/'
O = __file__.rsplit('/tools/', 1)[0] + '/games/thewill/art/'
L = Image.LANCZOS
op = lambda n: Image.open(S + n + '.jpg').convert('RGB')
def save(i, n, q=82): i.save(O + n + '.webp', quality=q, method=6, alpha_quality=90)
FACE = dict(vivienne=(.5,.29,.2), gideon=(.47,.27,.2), hester=(.45,.3,.2), rupert=(.5,.29,.2), cassius=(.47,.28,.2), ivy=(.49,.29,.2), dolores=(.5,.3,.22), tommy=(.48,.27,.2))

def people():
    sheet = Image.new('RGB', (1600, 200))
    for i, (n, (x, y, r)) in enumerate(FACE.items()):
        v = n == 'vivienne'
        save(op('viv_dead' if v else 'dead_' + n).resize((800, 1000), L), 'dead-' + n)
        save(op('hurt_' + n).resize((640, 800), L), 'h-' + n)
        g = op('viv_ghost' if v else 'ghost_' + n)
        # Pull the clothes towards the same cold blue, so every ghost belongs to one family.
        a = np.asarray(g.resize((640, 800), L)).astype(np.float32); l = a @ np.array([.3, .59, .11], np.float32)
        cold = np.stack([l * .74, l * .95, l * 1.12], -1); k = .55; a = a * (1 - k) + cold * k
        g = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); save(g, 'g-' + n)
        W, H = g.size; r *= W; f = g.crop((int(x*W-r), int(y*H-r), int(x*W+r), int(y*H+r))).resize((200, 200), L); save(f, 'fg-' + n); sheet.paste(f, (i * 200, 0))
    sheet.save('/tmp/s_fg.jpg')

def things():
    h = op('heirs'); save(h.resize((1024, 1024), L), 'heirs', 80)
    c = op('clues'); save(c.resize((1024, 768), L), 'clues', 80)
    w, hh = c.size[0] / 4, c.size[1] / 3  # the seal: third row, third one along
    s = c.crop((int(2*w), int(2*hh), int(3*w), int(3*hh))); a = np.asarray(s).astype(int); m = (a[..., 0] > 70) & (a[..., 0] > a[..., 1] * 1.7)
    M = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9)); fl = M.copy(); ImageDraw.floodfill(fl, (0, 0), 128); M = fl.point(lambda v: 0 if v == 128 else 255)
    ys, xs = np.nonzero(np.asarray(M.filter(ImageFilter.MinFilter(31))).astype(int)); cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2; r = max(np.ptp(xs), np.ptp(ys)) / 2 + 18
    k = Image.new('L', s.size, 0); ImageDraw.Draw(k).ellipse((cx-r, cy-r, cx+r, cy+r), fill=255); M = ImageChops.multiply(M, k).filter(ImageFilter.GaussianBlur(1.5)); s.putalpha(M); save(s.crop(tuple(int(v) for v in (cx-r, cy-r, cx+r, cy+r))).resize((128, 128), L), 'seal', 88)

def glasses():
    g = op('glasses'); W, H = g.size
    for i, n in enumerate(['glass', 'glass-bad']):
        x0 = [.128, .592][i]; b = g.crop((int(x0*W), int((.17 if i == 0 else .03)*H), int((x0+.28)*W), int(.925*H)))
        a = np.asarray(b).astype(np.float32); al = np.clip((a.max(-1) - 7) / 95, 0, 1); rgb = np.clip(a / np.maximum(al, .06)[..., None], 0, 255)
        o = Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA'); w = 340; save(o.resize((w, round(w * o.height / o.width)), L), n, 84); print(n, o.size, w, round(w * o.height / o.width))
    t = op('table'); save(t.resize((1280, 720), L), 'table')

# Knuckle, tip and half-width of each finger, in the hand picture at 895 wide. Order: little, ring, middle, first, thumb.
FING = [((541, 268), (577, 384), 24), ((496, 292), (507, 446), 24), ((440, 300), (434, 468), 25), ((387, 295), (360, 437), 25), ((366, 214), (281, 296), 27)]
def hand():
    k = 1.43; W, H = 1280, 720; q = W / 895
    bare, st = op('hand_bare').resize((W, H), L), op('hand_stumps').resize((W, H), L); save(bare, 'hand', 86)
    A, B = np.asarray(bare).astype(np.float32), np.asarray(st).astype(np.float32); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); dist = []; meta = []
    for (a, b, r) in FING:
        ax, ay, bx, by = [v * q for v in (*a, *b)]; dx, dy = bx-ax, by-ay; t = np.clip(((xx-ax)*dx + (yy-ay)*dy) / (dx*dx+dy*dy), -.02, 1); dist.append((np.hypot(xx-ax-t*dx, yy-ay-t*dy), ((xx-ax)*dx + (yy-ay)*dy) / (dx*dx+dy*dy)))
    near = np.argmin(np.stack([d[0] for d in dist]), 0)
    diff = Image.fromarray((np.abs(A-B).sum(-1) > 26).astype(np.uint8) * 255).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(6)); diff = np.asarray(diff).astype(np.float32) / 255
    skin = (A[..., 1] / np.maximum(A[..., 0], 1) > .66) & (A.max(-1) > 48)
    for i, (d, t) in enumerate(dist):
        r = FING[i][2] * q
        # The finger by itself.
        m = (d < r) & (skin | (d < r * .74)) & (t > -.02); m = Image.fromarray(m.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(11)).filter(ImageFilter.GaussianBlur(1.6)); m = np.asarray(m).astype(np.float32) * np.clip((t + .02) / .12, 0, 1)
        ys, xs = np.nonzero(m > 20); x0, y0, x1, y1 = xs.min()-2, ys.min()-2, xs.max()+3, ys.max()+3
        f = np.dstack([A, m])[y0:y1, x0:x1]; save(Image.fromarray(f.astype(np.uint8), 'RGBA'), f'fin-{i}', 88)
        l = A.mean(-1, keepdims=True); red = np.concatenate([l * 1.32, l * .42, l * .62], -1) * .8 + A * .2; f = np.dstack([np.clip(red, 0, 255), m])[y0:y1, x0:x1]; save(Image.fromarray(f.astype(np.uint8), 'RGBA'), f'fin-{i}r', 86)
        # What's left once it has come off, and the blood round it.
        cell = np.asarray(Image.fromarray((near == i).astype(np.uint8) * 255).filter(ImageFilter.GaussianBlur(5))).astype(np.float32) / 255; p = diff * cell * np.clip((190 * q / 1.43 - d) / 40, 0, 1) * np.clip((t + .35) / .2, 0, 1); ys, xs = np.nonzero(p > .02); X0, Y0, X1, Y1 = xs.min(), ys.min(), xs.max()+1, ys.max()+1
        save(Image.fromarray(np.dstack([B, p * 255])[Y0:Y1, X0:X1].astype(np.uint8), 'RGBA'), f'stump-{i}', 86)
        z = 1600 / W; (a, b, _) = FING[i]; meta.append(dict(f=[round(v * z) for v in (x0, y0, x1-x0, y1-y0)], s=[round(v * z) for v in (X0, Y0, X1-X0, Y1-Y0)], a=[round(v * 1600 / 895) for v in a], b=[round(v * 1600 / 895) for v in b]))
    print('const SPOT = ' + json.dumps(meta).replace('"', '') + ';')
    g = op('rings'); W0 = g.width; z = W0 / 895; R = Image.new('RGBA', (5 * 160, 130))
    for i, cx in enumerate([106, 276, 447, 618, 788]):
        b = g.crop(tuple(int(v * z) for v in (cx - 76, 190, cx + 76, 190 + 123.5))); a = np.asarray(b).astype(np.float32); h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w] / z; al = np.clip((a.max(-1) - 14) / 22, 0, 1)
        front = 40 + 12 * np.sqrt(np.clip(1 - ((x - 76) / 70) ** 2, 0, 1)); stone = ((x - 76) / 36) ** 2 + ((y - 75) / 53) ** 2 < 1; al *= np.where(stone, 1, np.clip((y - front) / 2, 0, 1))
        R.paste(Image.fromarray(np.dstack([a, al * 255]).astype(np.uint8), 'RGBA').resize((160, 130), L), (i * 160, 0))
    save(R, 'rings', 90)

def flesh():
    save(op('flesh').resize((1120, 630), L), 'flesh', 78)
    w = op('wound'); W, H = w.size; s = w.crop((int(.05*W), int(.41*H), int(.965*W), int(.59*H))).resize((1000, 110), L); a = np.asarray(s).astype(np.float32); y = np.abs(np.arange(110) - 55) / 55
    # Only the wound keeps its full strength: the skin round it melts into whatever is underneath.
    rd = np.clip((a[..., 0] / np.maximum(a[..., 1], 1) - 1.35) / .35, 0, 1); rd = np.asarray(Image.fromarray((rd * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32) / 255; al = np.maximum(rd, .75) * np.clip((1 - y) / .5, 0, 1)[:, None]; save(Image.fromarray(np.dstack([a, al * 255]).astype(np.uint8), 'RGBA'), 'wound', 88)

def how():
    for i in range(18): save(op(f'how-{i}').resize((1280, 720), L), f'how-{i}', 78)

if __name__ == '__main__':
    for f in (sys.argv[2:] or ['people', 'things', 'glasses', 'hand', 'flesh', 'how']): globals()[f]()
