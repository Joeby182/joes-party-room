"""Who Killed Uncle Mortimer?: records the narrator and the effects with ElevenLabs, and packs them for the game.
   OUT=<folder for the originals> python3 voices.py lines | fx | pack     (the key comes from the network, never from here)
Only records what is new or changed: keep.json remembers the words behind every file. cost.log keeps a tally in credits.
The music and most of the effects are The Will's (tools/thewill-art/voices.py), copied into games/mortimer/snd so this game stands on its own."""
import sys, os, json, subprocess, hashlib, re, time, shutil, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor as Pool
ROOT = os.path.abspath(__file__).rsplit('/tools/', 1)[0]; OUT = os.environ.get('OUT', '/tmp/mortimer-snd'); SND = ROOT + '/games/mortimer/snd'
VOICE = 'pbVD3LqiqlzGqszOvKuT'; HOW = '[cold, precise, dryly amused] '
FX = dict(
 dice=(1.8, "Two ivory dice shaken in a leather cup and thrown onto a wooden table, a clear rattle and then settling"),
 card=(.7, "One stiff playing card dealt quickly onto a wooden table, a crisp flick and slap"),
 step=(1, "One loud close-up click of a wooden chess piece placed firmly on a wooden board, dry, no reverb"),
 passage=(2.6, "A hidden stone door grinds open behind wood panelling, then quick footsteps echo away down stone steps"),
 nope=(1, "Two loud close-up low knocks on a hollow wooden block, quick, dry, falling in pitch"))
OLD = dict(fx="bell chime door gavel paper ready sting thunder won".split(), music="theme creep win".split())
def post(url, body, f, name):
    rq = urllib.request.Request('https://api.elevenlabs.io/v1/' + url, json.dumps(body).encode(), {'xi-api-key': 'x', 'content-type': 'application/json'})
    for go in range(3):
        try:
            with urllib.request.urlopen(rq, timeout=200) as r: open(f, 'wb').write(r.read()); open(OUT + '/cost.log', 'a').write(f"{name} {r.headers.get('character-cost') or 0}\n"); return True
        except urllib.error.HTTPError as e:
            if e.code != 429 or go == 2: print(name, e.code, e.read().decode()[:300]); return False
            time.sleep(4 + go * 6)
        except Exception as e: print(name, repr(e)); return False
def lines(): return [(f'{c}-{i}', t) for c, l in json.loads(subprocess.run(['node', '-e', 'console.log(JSON.stringify(require(process.argv[1]).LINES))', ROOT + '/games/mortimer/lines.js'], capture_output=True, text=True, check=True).stdout).items() for i, t in enumerate(l)]
def run(kind):
    os.makedirs(OUT + '/fx', exist_ok=True); kf = OUT + '/keep.json'; keep = json.load(open(kf)) if os.path.exists(kf) else {}
    if kind == 'lines': J = [(n, hashlib.md5((VOICE + HOW + t).encode()).hexdigest(), f'text-to-speech/{VOICE}?output_format=mp3_44100_128', dict(text=HOW + t, model_id='eleven_v3', language_code='en', voice_settings=dict(stability=.5))) for n, t in lines()]
    else: J = [('fx/' + n, hashlib.md5(repr(v).encode()).hexdigest(), 'sound-generation?output_format=mp3_44100_128', dict(text=v[1], duration_seconds=v[0], prompt_influence=.45, model_id='eleven_text_to_sound_v2')) for n, v in FX.items()]
    J = [j for j in J if keep.get(j[0]) != j[1] or not os.path.exists(f'{OUT}/{j[0]}.mp3')]; print(len(J), 'to record')
    def one(j):
        if post(j[2], j[3], f'{OUT}/{j[0]}.mp3', j[0]): keep[j[0]] = j[1]
    with Pool(3) as p: list(p.map(one, J))
    json.dump(keep, open(kf, 'w'), indent=0); print('credits', sum(int(float(l.split()[1])) for l in open(OUT + '/cost.log')))
def ms(f): return round(float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout) * 1000)
def pack():
    shutil.rmtree(SND, ignore_errors=True); os.makedirs(SND + '/fx'); os.makedirs(SND + '/music');
    # Trimmed at the front, turned round, and trimmed again. As one chain of filters it hangs on some files, so it takes two goes.
    trim = 'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=%s,areverse'
    def one(a):
        n, f = a; t = f'{OUT}/{n}.tmp.wav'; ff = ['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i']
        subprocess.run([*ff, f'{OUT}/{n}.mp3', '-af', trim % .03, t], check=True, timeout=40); subprocess.run([*ff, t, '-af', trim % .08 + f, '-ac', '1', '-ar', '44100', '-b:a', '64k', f'{SND}/{n}.mp3'], check=True, timeout=40); os.remove(t)
    with Pool(4) as p: list(p.map(one, [(n, ',loudnorm=I=-17:TP=-2') for n, _ in lines()] + [('fx/' + n, ',volume=1.2,alimiter=limit=.8') for n in FX]))
    for k, l in OLD.items():
        for n in l: shutil.copy(f'{ROOT}/games/thewill/snd/{k}/{n}.mp3', f'{SND}/{k}/{n}.mp3')
    all_ = [n for n, _ in lines()] + ['fx/' + n for n in [*FX, *OLD['fx']]] + ['music/' + n for n in OLD['music']]
    open(SND + '/list.js', 'w').write('/* Made by tools/mortimer-art/voices.py pack. Every recording and how long it lasts, in ms. */\nwindow.MortimerSnd = ' + json.dumps({n: ms(f'{SND}/{n}.mp3') for n in all_}, separators=(',', ':')) + ';\n')
if __name__ == '__main__': pack() if sys.argv[1] == 'pack' else run(sys.argv[1])
