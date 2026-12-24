"""Murder at Gallows End: records its own spoken lines (games/gallowsend/lines.js) with the same voices as The Will, and packs them.
   python voices.py lines [who/cue-0,...] | pack        OUT=folder where the full-quality recordings are kept, with keep.json and cost.log
Only records what is new or changed. Everything else the game plays is The Will's: see tools/thewill-art/voices.py."""
import sys, os, json, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); os.environ.setdefault('OUT', '/tmp/gallows-snd'); sys.path.insert(0, HERE + '/../thewill-art')
import voices as V, pack_sound
ROOT = V.ROOT
def lines():
    d = json.loads(subprocess.run(['node', '-e', 'const m={exports:{}};new Function("module",require("fs").readFileSync(process.argv[1],"utf8"))(m);console.log(JSON.stringify(m.exports.GallowsLines))', ROOT + '/games/gallowsend/lines.js'], capture_output=True, text=True, check=True).stdout)
    return [(w, f'{w}/{c}-{i}', t) for w, g in {**d['LINES'], 'ledger': d['LEDGER']}.items() for c, l in g.items() for i, t in enumerate(l)]
V.lines = lines
if __name__ == '__main__':
    os.makedirs(V.OUT, exist_ok=True); want = sys.argv[2].split(',') if len(sys.argv) > 2 else []
    if sys.argv[1] == 'list': print(sum(len(t) for *_, t in lines()), 'characters,', len(lines()), 'lines')
    elif sys.argv[1] == 'pack': pack_sound.go(V.OUT, ROOT + '/games/gallowsend/snd', {}, {}); f = ROOT + '/games/gallowsend/snd/list.js'; s = open(f).read().replace('WillSnd', 'GallowsSnd').replace('thewill-art', 'gallowsend-art'); open(f, 'w').write(s)
    else: V.run('lines', want)
