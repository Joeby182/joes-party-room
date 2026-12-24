"""The Will: records the spoken lines, the music and the sound effects with ElevenLabs, and packs them for the game.
   python voices.py lines [who,who] | music [names] | fx [names] | pack        (the key comes from the network, never from here)
Only records what is new or changed: keep.json remembers the words behind every file. cost.log keeps a tally in credits.
OUT is where the full-quality recordings are kept (the project's files), games/thewill/snd is what the game loads."""
import sys, os, json, subprocess, hashlib, re, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor as Pool
ROOT = os.path.abspath(__file__).rsplit('/tools/', 1)[0]; OUT = os.environ.get('OUT', '/tmp/will-snd'); SND = ROOT + '/games/thewill/snd'
VOICE = dict(vivienne='QMSGabqYzk8YAneQYYvR', gideon='BQOei2tk6QCBMHQWPhbj', hester='KFcKSkKkWqMVhCbLkuvh', rupert='6WwXjDDEMyNmFG95zycZ', cassius='RQirksf9cwYYdznttqcq', ivy='LI283TzJcIwSKqsXiH7u', dolores='aAsWcN5jdLdiYG7Hq0YL', tommy='2iDFkWhzZij4MDCakenJ', ledger='pbVD3LqiqlzGqszOvKuT')
# How each of them owns up to a secret when it's read out.
SECRET = dict(vivienne='[bored, unashamed]', gideon='[dry whisper]', hester='[delighted, giggling]', rupert='[hoarse, sheepish]', cassius='[serene, evasive]', ivy='[bright, far too cheerful]', dolores='[plain, caught out]', tommy='[slow, gentle, ashamed]')
MUSIC = dict(
 theme=(75, "Sly, elegant gothic waltz for a dark comedy murder mystery in a decaying English mansion, 1970s Hammer horror film score: harpsichord melody, pizzicato low strings, celesta, distant theremin, a touch of vibraphone and brushed drums. 92 bpm, minor key, playful and sinister. Instrumental, no vocals. Steady energy throughout so it can loop, no big ending."),
 creep=(80, "Very quiet, sparse, creeping background music for tiptoeing round a dark mansion at night: plucked double bass, muted pizzicato, soft clarinet in its low register, a ticking clock, occasional glassy celesta notes and long silences. Darkly comic, 70 bpm, minor key. Instrumental, no vocals. Low, even level throughout so it can loop, no build-up and no ending."),
 game=(70, "Macabre comic tango for a nasty little parlour game: accordion, harpsichord, plucked strings, woodblock, tuba, castanets. 118 bpm, minor key, mischievous, tense and funny. Instrumental, no vocals. Constant energy so it can loop, no ending."),
 dawn=(75, "Mock-solemn reading of a will at dawn: small wheezing church organ, slow cello, sparse funeral bell, a hint of dark comedy. 60 bpm, minor key, grave and dignified, gently rising tension. Instrumental, no vocals. Even level so it can loop, no ending."),
 win=(18, "Short triumphant and wicked finale for a dark comedy: full church organ and brass fanfare turning into a cheeky harpsichord waltz flourish, ends on one big final chord with a church bell. Instrumental, no vocals."))
# name: (seconds, words, loop)
FX = dict(
 house=(20, "Inside an old draughty mansion at night in a snowstorm, low moaning wind outside, distant timber creaks, quiet, no music", 1),
 fire=(15, "Quiet crackling log fire in a stone fireplace with a slow grandfather clock ticking, no music", 1),
 heart=(8, "Deep slow muffled heartbeat, very close, tense, silence around it", 1),
 chime=(3.5, "One deep toll of an old grandfather clock striking the hour, long resonant tail"),
 die=(2.5, "One large heavy bone die thrown and rolling across a wooden table, then settling"),
 creep=(5, "Several people tiptoeing on creaky old floorboards, a door hinge squeaks slowly"),
 light=(1.6, "Candles catching light one after another, soft whoosh and a warm shimmer"),
 coins=(1.6, "A small handful of old heavy coins dropped onto a wooden table"),
 steal=(1.4, "Quick snatch of cloth and jingling coins, a fast sneaky grab"),
 clash=(1.8, "Two people grab the same silver object, a scuffle, metal clatters to the floor"),
 post=(2, "A paper envelope slides under a wooden door and across floorboards"),
 paper=(1.4, "Thick old parchment unfolded sharply, crisp"),
 seal=(1.3, "A heavy wax seal stamp pressed down onto paper on a wooden desk, dull satisfying thud"),
 snuff=(2.2, "A gust of wind blows out a room full of candles, then sudden dead silence"),
 stab=(3, "Horror film murder: a blade drawn, a wet stab, a short muffled cry, a body falls heavily on floorboards"),
 miss=(2.6, "Horror film near miss: a blade swishes through the air, furniture crashes, running footsteps"),
 thunder=(4, "One huge close crack of thunder rolling away over a mansion, dramatic"),
 ghost=(3.5, "An eerie ghostly sigh and icy whoosh passing from one side to the other, shimmering cold air"),
 sting=(2.5, "Short dramatic horror organ stinger, two dissonant chords, comic melodrama"),
 bell=(5, "A single distant funeral church bell toll at dawn, cold air, a few crows"),
 gavel=(1.2, "A solicitor's wooden gavel struck twice on a desk"),
 tick=(.6, "One single dry tick of an old pocket watch"),
 ready=(.7, "A soft single tap of a fountain pen on a wooden desk, tidy confirmation sound"),
 clink=(.9, "Two brandy glasses gently slide and clink on a wooden table"),
 choke=(2.4, "A person gulps a drink, then chokes and splutters comically, glass smashes on the floor"),
 creak=(2.5, "Slow straining creak of tight leather and stretched rope, tension building"),
 snap=(1.8, "A horrible wet crunchy snap and a pop, gory and comic, then a small splat"),
 ring=(1.6, "A gold ring pops free and spins on a wooden table, bright and magical"),
 thread=(1.4, "Needle and thread pulled through thick cloth, one long stitch and a snip of scissors"),
 dig=(1.4, "A spade bites into frozen earth and throws one load of soil"),
 coffin=(1.8, "A spade hits a hollow wooden coffin lid underground, two dull knocks"),
 slice=(1.2, "A carving knife saws through roast meat and one slice drops wetly on a plate"),
 scale=(1.8, "Old brass weighing scales settle, chain rattle and a small ding"),
 rumble=(2.4, "Low distant thunder rumbling, ominous, building slightly"),
 bolt=(2, "A sudden sharp lightning strike crack, very close, startling"),
 door=(1.4, "An old wooden door closes softly with a latch click"),
 pen=(1.6, "A fountain pen nib scratching quickly on thick paper"),
 safeclick=(.9, "One heavy satisfying steel click deep inside an old safe lock"),
 vault=(2.6, "A heavy old iron safe door unlocks and swings open with a long groan"),
 jam=(1.1, "A metal dial jams with an ugly grinding clunk"),
 planchette=(2.2, "A wooden pointer slides slowly across a wooden spirit board and stops, eerie breath"),
 laugh=(2, "A quiet sly ghostly chuckle in an echoing room"),
 won=(2.5, "Short smug victory flourish on harpsichord with a little bell"),
)
def log(n, c): open(OUT + '/cost.log', 'a').write(f'{n} {c}\n')
def post(url, body, f, name):
    rq = urllib.request.Request('https://api.elevenlabs.io/v1/' + url, json.dumps(body).encode(), {'xi-api-key': 'x', 'content-type': 'application/json'})
    for go in range(3):
        try:
            with urllib.request.urlopen(rq, timeout=280) as r: open(f, 'wb').write(r.read()); log(name, r.headers.get('character-cost') or '0'); return True
        except urllib.error.HTTPError as e:
            t = e.read().decode()[:300]
            if e.code != 429 or go == 2: print(name, e.code, t); return False
            __import__('time').sleep(4 + go * 6)
        except Exception as e: print(name, repr(e)); return False
def lines():
    d = json.loads(subprocess.run(['node', '-e', 'const l=require(process.argv[1]).WillLines,w=require(process.argv[2]);console.log(JSON.stringify({L:l.LINES,G:l.LEDGER,P:(w.WillWords||w).PEOPLE,H:l.HOWTO||[]}))', ROOT + '/games/thewill/lines.js', ROOT + '/games/thewill/words.js'], capture_output=True, text=True, check=True).stdout); o = []
    for w, g in {**d['L'], 'ledger': d['G']}.items(): o += [(w, f'{w}/{c}-{i}', t) for c, l in g.items() for i, t in enumerate(l)]
    for w, p in d['P'].items(): o += [(w, f'{w}/secret-{i}', SECRET[w] + ' ' + s.replace('’', "'")) for i, s in enumerate(p['secrets'])]
    return o + [('ledger', f'ledger/how-{i}', t) for i, t in enumerate(d['H'])]
def run(kind, want):
    keep_f = OUT + '/keep.json'; keep = json.load(open(keep_f)) if os.path.exists(keep_f) else {}; J = []
    if kind == 'lines':
        for w, n, t in lines():
            if (want and w not in want and n not in want): continue
            h = hashlib.md5((VOICE[w] + t).encode()).hexdigest()
            # Miss Ledger is always cold, so her direction is added here rather than in every line.
            J.append((n, h, f"text-to-speech/{VOICE[w]}?output_format=mp3_44100_128", dict(text=('[cold, precise] ' if w == 'ledger' else '') + t, model_id='eleven_v3', language_code='en', voice_settings=dict(stability=.5))))
    if kind == 'music': J = [('music/' + n, hashlib.md5(f'{s}{t}'.encode()).hexdigest(), 'music?output_format=mp3_44100_128', dict(prompt=t, music_length_ms=s * 1000, model_id='music_v1', force_instrumental=True)) for n, (s, t) in MUSIC.items() if not want or n in want]
    if kind == 'fx': J = [('fx/' + n, hashlib.md5(repr(v).encode()).hexdigest(), 'sound-generation?output_format=mp3_44100_128', dict(text=v[1], duration_seconds=v[0], prompt_influence=.45, loop=len(v) > 2, model_id='eleven_text_to_sound_v2')) for n, v in FX.items() if not want or n in want]
    J = [j for j in J if keep.get(j[0]) != j[1] or not os.path.exists(f'{OUT}/{j[0]}.mp3')]; print(len(J), 'to record')
    def one(j):
        f = f'{OUT}/{j[0]}.mp3'; os.makedirs(os.path.dirname(f), exist_ok=True)
        if post(j[2], j[3], f, j[0]): keep[j[0]] = j[1]
    with Pool(3) as p: list(p.map(one, J))
    json.dump(keep, open(keep_f, 'w'), indent=0); tally()
def tally(): t = [l.split() for l in open(OUT + '/cost.log')]; print('credits so far', sum(int(float(c)) for _, c in t), 'in', len(t), 'recordings')
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); w = sys.argv[2].split(',') if len(sys.argv) > 2 else []
    run(sys.argv[1], w) if sys.argv[1] != 'pack' else __import__('pack_sound').go(OUT, SND, FX, MUSIC)
