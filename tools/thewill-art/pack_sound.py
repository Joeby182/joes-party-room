"""Trims, evens out and shrinks the recordings, and writes games/thewill/snd/list.js: every sound the game can ask for, with its length in ms."""
import os, glob, json, subprocess
from concurrent.futures import ThreadPoolExecutor as Pool
import numpy as np
SR = 44100
# How loud each kind sits, in dB below full. Voices on top, music underneath.
LEVEL = dict(voice=-19, fx=-20, loop=-27, music=-24)
def read(f, ch): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, ch).copy()
def go(OUT, SND, FX, MUSIC):
    fs = sorted(glob.glob(OUT + '/*/*.mp3')); odd = []
    def one(f):
        n = os.path.relpath(f, OUT)[:-4]; k = n.split('/')[0]; kind = 'music' if k == 'music' else 'fx' if k == 'fx' else 'voice'; loop = kind == 'fx' and len(FX[n[3:]]) > 2; stereo = kind == 'music'
        o = f'{SND}/{n}.mp3'
        a = read(f, 2 if stereo else 1); m = np.abs(a).max(1); w = SR // 100; e = np.sqrt(np.mean(m[:len(m) // w * w].reshape(-1, w) ** 2, 1)); loud = np.nonzero(e > max(e.max() * (.02 if kind == 'voice' else .008), 1e-4))[0]
        if not len(loud): odd.append(n + ' is silent'); return n, 0
        if not loop and kind != 'music': a = a[max(0, loud[0] * w - w * 3):min(len(a), loud[-1] * w + w * (14 if kind == 'voice' else 8))]
        act = e[e > e.max() * .12]; g = 10 ** (LEVEL['loop' if loop else kind] / 20) / max(1e-5, float(np.sqrt(np.mean(act ** 2)))); a = a * g; pk = np.abs(a).max(); a = np.where(np.abs(a) > .7, np.sign(a) * (.7 + .28 * np.tanh((np.abs(a) - .7) / .28)), a) if pk > .7 else a
        if not loop: q = min(len(a) // 2, w * 2); a[:q // 4] *= np.linspace(0, 1, q // 4)[:, None]; a[-q:] *= np.linspace(1, 0, q)[:, None]
        os.makedirs(os.path.dirname(o), exist_ok=True); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(a.shape[1]), '-i', '-', '-b:a', '112k' if stereo else '64k', o], input=a.astype(np.float32).tobytes(), check=True)
        return n, round(len(a) / SR * 1000)
    with Pool(4) as p: r = dict(p.map(one, fs))
    open(SND + '/list.js', 'w').write('/* Made by tools/thewill-art/voices.py pack. Every recording and how long it lasts, in ms. */\nwindow.WillSnd = ' + json.dumps(r, separators=(',', ':')) + ';\n')
    print(len(r), 'packed', round(sum(os.path.getsize(f) for f in glob.glob(SND + '/*/*.mp3')) / 1e6, 1), 'MB', odd)
