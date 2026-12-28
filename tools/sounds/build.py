#!/usr/bin/env python3
"""Turns the raw takes (tools/sounds/raw) into the small files the site plays, and writes
sounds/manifest.json and sounds/README.md (the catalogue). Needs ffmpeg.   python3 tools/sounds/build.py"""
import hashlib, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
RAW, OUT = os.path.join(HERE, "raw"), os.path.join(ROOT, "sounds")
load = lambda f: json.load(open(os.path.join(HERE, f), encoding="utf8"))
effects, lines, library = load("effects.json"), load("lines.json"), load("lines-library.json")
# Which effects each game loads. A game built on a library character can list its own here.
PACKS = {
    "derby": "right wrong aww tick race-bell starter cheer hooves bray bugle klaxon win-jingle cheer-big tap",
    "sayowt": "join round-bell pop boing slide-whistle party-horn cheer-big trombone tick wrong tap whoosh fanfare drumroll",
    "imposter": "join tick tap whoosh sting gasp aww drumroll-short right-soft cheer applause trombone cheer-big fi-baa fi-howl fi-theme",
    "chase": "card-slide card-shuffle chip tick chime chips-lose low-hit out-hit win-casino cheer-big",
    "higher": "card-place card-shuffle chip tick drumroll-short chime right-soft chips-lose low-hit out-hit win-casino cheer-big",
    "quizmaster": "join tap tick right wrong aww gasp ooh cash coins heartbeat drumroll-short whoosh low-hit out-hit level-up fanfare cheer-big applause",
    "commentator": "join tap tick wrong aww ooh cheer cheer-big applause stadium stadium-clap stadium-roar hooter floodlight reel-click crowd-hey match-theme match-sting flap-run whistle goal drumroll-short trombone",
    "lastlight": "join tap tick heartbeat gasp applause cheer-big ll-theme ll-think ll-hurry ll-final ll-sting ll-stop ll-answer ll-lamp-off ll-lamp-on ll-wave ll-safe ll-pot ll-pass ll-win ll-crowd ll-relief",
    "moreless": "tap tick heartbeat gasp ooh laugh applause cheer cheer-big aww drumroll-short ml-theme ml-think ml-final ml-roll ml-land ml-more ml-less ml-lock ml-right ml-life ml-out ml-slide ml-spare ml-harder ml-join ml-win",
    "funfair": "join tap tick right wrong whoosh boing coin coins cash cheer fanfare klaxon whistle slide-whistle trombone drumroll-short splash scream camera pop door-creak chip dice sparkle aww cheer-big ff-board ff-crowd ff-ticket ff-dice ff-tada ff-hop ff-bell ff-whack ff-splosh ff-rattle ff-splat ff-meow ff-coconut ff-tear ff-sweets ff-smash ff-creak ff-whee ff-gavel ff-crash ff-skid ff-can ff-pump ff-squeak ff-bang ff-coo ff-squirt ff-crunch ff-scoop ff-cup ff-motor ff-clunk ff-cannon ff-rope ff-zap ff-penny ff-plate ff-wobble ff-spin ff-clink ff-tannoy ff-snort ff-hey ff-tiptoe ff-door ff-boo ch-duck-yay ch-duck-aww ch-duck-go ch-coconut-yay ch-coconut-aww ch-coconut-go ch-floss-yay ch-floss-aww ch-floss-go ch-toffee-yay ch-toffee-aww ch-toffee-go ch-teddy-yay ch-teddy-aww ch-teddy-go ch-rat-yay ch-rat-aww ch-rat-go ch-whippy-yay ch-whippy-aww ch-whippy-go ch-balloon-yay ch-balloon-aww ch-balloon-go ch-alien-yay ch-alien-aww ch-alien-go ch-spaceman-yay ch-spaceman-aww ch-spaceman-go ch-robot-yay ch-robot-aww ch-robot-go ch-moon-yay ch-moon-aww ch-moon-go ch-star-yay ch-star-aww ch-star-go ch-cow-yay ch-cow-aww ch-cow-go ch-rocket-yay ch-rocket-aww ch-rocket-go ch-blob-yay ch-blob-aww ch-blob-go ff-jolly ff-silly ff-tense ff-chase ff-waltz ff-march ff-sneak",
    "galaxy": "sp-launch sp-land sp-worm sp-hole sp-ufo sp-laser sp-slime sp-boing sp-moo sp-moocross sp-milk sp-board sp-air sp-jaunt sp-dash xt-snore xt-stir xt-roar xt-pull xt-ow xt-chomp xt-crack xt-quake xt-bonk",
    "host": "join tap tick wrong aww ooh laugh gasp cheer flap flap-run disco-theme disco-sting right-soft low-hit drumroll-short klaxon trombone cheer-big applause",
}
def loudness(src, pre):
    e = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-af", pre + "apad=whole_dur=1,ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+|-inf) LUFS", e)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", e)[-1])
def make(job):
    src, dst, target, trim, rate, chans = job
    if os.path.exists(dst) and os.path.getmtime(dst) > os.path.getmtime(src): return
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    # Cut the silence at both ends so a sound starts the moment it is asked for.
    cut = "silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.01,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.06,areverse," if trim else ""
    i, peak = loudness(src, "")
    if peak < -35: sys.exit(f"{src} is close to silent: delete it and record it again")
    i, _ = loudness(src, cut)
    gain = max(-24, min(30, target - i))
    af = f"{cut}volume={gain:.1f}dB,alimiter=limit=0.84:level=false"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-af", af, "-ac", str(chans), "-ar", "44100", "-b:a", rate, "-map_metadata", "-1", dst], check=True)
jobs, man, missing = [], {"packs": {k: v.split() for k, v in PACKS.items()}, "fx": {}, "voice": {}}, []
for name, d in effects.items():
    files = []
    for i in range(1, d.get("takes", 1) + 1):
        src = f"{RAW}/fx/{name}-{i}.mp3"; rel = f"fx/{name}-{i}.mp3"
        if os.path.exists(src): jobs.append((src, f"{OUT}/{rel}", -18, not d.get("loop"), "80k" if d.get("ambience") else "96k", 1))
        elif not os.path.exists(f"{OUT}/{rel}"): missing.append(rel); continue
        files.append(rel)
    if files: man["fx"][name] = {"files": files, "vol": d.get("vol", 1), **({"wobble": d["wobble"]} if d.get("wobble") else {})}
for pack, d in {**lines, **library}.items():
    man["voice"][pack] = {}
    if d.get("captions"): man.setdefault("text", {})[pack] = d["cues"]  # the words, for games that show them on screen
    for cue, texts in d["cues"].items():
        out = []
        for n, text in enumerate(texts, 1):
            src = f"{RAW}/voice/{pack}/{cue}-{hashlib.sha1(text.encode()).hexdigest()[:10]}.mp3"; rel = f"voice/{pack}/{cue}-{n}.mp3"
            if os.path.exists(src): jobs.append((src, f"{OUT}/{rel}", -16, True, "64k", 1))
            elif not os.path.exists(f"{OUT}/{rel}"): missing.append(rel); continue
            out.append(rel)
        man["voice"][pack][cue] = out
with ThreadPoolExecutor(4) as ex: list(ex.map(make, jobs))
json.dump(man, open(f"{OUT}/manifest.json", "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
count = lambda d: sum(len(t) for t in d["cues"].values())
md = ["# Sounds", "", "Everything here was made for this site with ElevenLabs (December 2026). Generated by `tools/sounds/build.py`, so edit the scripts there, not this file.", "",
  "To use sounds in a new game, load `live/audio.js` and pick a character:", "", "```js", 'const snd = PartyAudio.create({ pack: "host", ctx: ac, on: () => soundOn });',
  'snd.say("welcome", { p: 3 });   // a random line, no repeats until all are used', 'snd.fx("applause");             // list the effects the game uses under PACKS in build.py so they preload', 'snd.ambience("casino");         // loops quietly; ambience(null) stops it', "```", "",
  "Keep lines generic: no player names, questions or answers.", ""]
for title, group in (("Characters for future games", library), ("Characters in the current games", lines)):
    md += [f"## {title}", ""]
    for k, d in group.items():
        md += [f"### `{k}` ({count(d)} lines)", "", d["who"], ""] + [f"- **{c}**: " + " / ".join(t) for c, t in d["cues"].items()] + [""]
md += ["## Effects", "", "| Name | Takes | What it is |", "| --- | --- | --- |"] + [f"| `{k}` | {len(man['fx'][k]['files'])} | {d['prompt']}{' (loops)' if d.get('loop') else ''} |" for k, d in effects.items() if k in man["fx"]]
open(f"{OUT}/README.md", "w", encoding="utf8").write("\n".join(md) + "\n")
print(len(jobs), "files;", "missing:", missing or "none")
