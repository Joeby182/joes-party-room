/* Murder at Gallows End: music, sounds and voices on the TV. The same player as The Will's (../thewill/sound.js), playing its recordings
 * and a few of our own from snd/. It only ever hears what the TV is told (V and public events), so it can't give a secret away.
 * GallowsSound.phase(V): a new part of the night. heard(what, d, V): something happened. tick(n): last seconds. set(on), unlock().
 * Lines are chosen from V.k, so two TVs in two houses say the same one. A line's words show in a bubble even with the sound off. */
(function () {
"use strict";
const Ln = WillLines, Own = GallowsLines, OWN = window.GallowsSnd || {}, LEN = Object.assign({}, window.WillSnd, OWN), at = n => (OWN[n] ? "snd/" : "../thewill/snd/") + n + ".mp3"; const lines = (who, cue) => who === "ledger" ? Own.LEDGER[cue] || Ln.LEDGER[cue] : (Own.LINES[who] || {})[cue] || (Ln.LINES[who] || {})[cue]; let on = true, ac = null, bus = null, V = null;
const has = n => !!LEN[n], files = new Map(), kept = new Map();
function ctx() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return null; } const lim = ac.createDynamicsCompressor(); lim.threshold.value = -7; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .2; lim.connect(ac.destination); const g = v => { const x = ac.createGain(); x.gain.value = v; x.connect(lim); return x; }; bus = { voice: g(1), fx: g(.9), bed: g(1) }; } return ac; }
const ready = () => on && ctx() && ac.state === "running" ? ac : null, ramp = (p, v, s) => { p.cancelScheduledValues(ac.currentTime); p.setTargetAtTime(v, ac.currentTime, s / 3); };
const load = n => { if (!files.has(n)) files.set(n, fetch(at(n)).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { files.delete(n); return null; })); return files.get(n); };
// Voices are unpacked when they're needed and then let go. The short effects are kept.
async function buffer(n) { if (kept.has(n)) return kept.get(n); const b = await load(n); if (!b) return null; if (!n.startsWith("fx/")) files.delete(n); const p = new Promise(r => { const q = ac.decodeAudioData(b.slice(0), r, () => r(null)); if (q && q.catch) q.catch(() => {}); }); if (n.startsWith("fx/")) { kept.set(n, p); files.delete(n); } return p; }

/* ---------- effects ---------- */
async function fx(name, vol = 1, delay = 0, rate = 1) { const n = "fx/" + name; if (!has(n) || !ready()) return; const at = ac.currentTime + delay / 1000, b = await buffer(n); if (!b || !ready()) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(bus.fx); s.start(Math.max(at, ac.currentTime)); }

/* ---------- the bed: one piece of music, and one loop of the house ---------- */
let tune = null, wantTune = "", wantLoop = "", loop = null;
function music(name, vol = 1) {
  wantTune = name; if (tune && tune.name === name && ready()) return ramp(tune.g.gain, vol, 1); if (tune) { const t = tune; tune = null; ramp(t.g.gain, 0, 1.2); setTimeout(() => { t.a.pause(); t.a.removeAttribute("src"); t.a.load(); t.g.disconnect(); }, 1500); }
  if (!name || !has("music/" + name) || !ready()) return; const a = new Audio(at("music/" + name)), g = ac.createGain(); a.loop = name !== "win"; a.preload = "auto"; g.gain.value = 0; ac.createMediaElementSource(a).connect(g); g.connect(bus.bed); tune = { name, a, g }; const p = a.play(); if (p && p.catch) p.catch(() => { if (tune && tune.a === a) tune = null; }); ramp(g.gain, vol, 1.5);
}
async function bed(name, vol = 1) {
  wantLoop = name; if (loop && loop.name === name && ready()) return ramp(loop.g.gain, vol, .8); if (loop) { const l = loop; loop = null; ramp(l.g.gain, 0, .8); try { l.s.stop(ac.currentTime + 1.2); } catch (_) {} } if (!name || !has("fx/" + name) || !ready()) return;
  const b = await buffer("fx/" + name); if (!b || wantLoop !== name || (loop && loop.name === name) || !ready()) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(bus.bed); s.start(); ramp(g.gain, vol, 1); loop = { name, s, g };
}
const BED = { // music, how loud, loop, how loud
  lobby: ["theme", .9, "", 0], final: ["win", 1, "", 0], talk: ["", 0, "fire", 1.5], dark: ["", 0, "house", 1.4], name: ["", 0, "heart", 2], body: ["", 0, "house", 1], mgpick: ["game", .8, "", 0], mghow: ["game", .6, "", 0], mg: ["game", .75, "", 0], mgres: ["game", .6, "", 0],
  read: ["", 0, "heart", 2], cellar: ["", 0, "house", .8], plead: ["dawn", .55, "", 0], final_: ["dawn", .8, "", 0], unmask: ["", 0, "heart", 3], truth: ["dawn", .7, "", 0] };
function setBed() { if (!V) return; if (!on || V.paused) { music(""); bed(""); return; } const b = BED[V.screen !== "game" ? V.screen : V.phase === "final" ? "final_" : V.phase] || ["creep", .9, "house", .55]; music(b[0], b[1]); bed(b[2], b[3]); }

/* ---------- voices ---------- */
const queue = []; let now = null, last = {}, step = 0, ended = -1e9;
const text = (who, cue, i) => { const l = lines(who, cue); return l && l[i] ? Ln.plain(l[i]) : ""; };
// One of the lines for a cue, never the same one twice running.
function pick(who, cue, salt = 0) { const l = lines(who, cue); if (!l) return null; const key = who + cue; let i = ((V ? V.k : 0) * 7 + salt * 3 + key.length) % l.length; if (l.length > 1 && last[key] === i) i = (i + 1) % l.length; last[key] = i; return i; }
// o.wait: ms to hold on first. o.chat: only if nobody else is talking. o.i: which line. o.id: whose name goes on the bubble. o.quiet: no bubble
function say(who, cue, o = {}) { const i = o.i != null ? o.i : pick(who, cue, o.salt); if (i == null || (o.chat && (now || queue.length))) return; const n = `${who}/${cue}-${i}`; if (has(n) && on && ac) load(n); queue.push({ n, who, id: o.id, at: performance.now() + (o.wait || 0), t: o.quiet || who === "ledger" ? "" : text(who, cue, i) }); next(); }
const led = (cue, o) => say("ledger", cue, o);
let timer = 0;
async function next() {
  if (now || !queue.length) return; const j = queue[0], hold = j.at - performance.now(); clearTimeout(timer); if (hold > 5) { timer = setTimeout(next, hold); return; } queue.shift(); const me = now = { j }; const b = has(j.n) && ready() ? await buffer(j.n) : null; if (now !== me) return;
  let ms = Math.max(1600, j.t.length * 62); if (b && ready()) { const s = me.s = ac.createBufferSource(), g = me.g = ac.createGain(); s.buffer = b; s.connect(g); g.connect(bus.voice); s.start(); step++; ms = b.duration * 1000; ramp(bus.bed.gain, .4, .2); ramp(bus.fx.gain, .6, .2); } else if (!j.t) ms = 0; // nobody hears it, so nobody waits for it
  bubble(j); me.t = setTimeout(() => { if (now === me) { now = null; if (ms) ended = performance.now(); quiet(j); if (!queue.length) loud(); next(); } }, ms + (ms ? 180 : 0));
}
const loud = () => { if (ac && bus) { ramp(bus.bed.gain, 1, .8); ramp(bus.fx.gain, .9, .4); } };
// Is a voice still going? Then the night waits for it (rules.js). Where people are tapping, only the line being said counts, so a quick
// table isn't kept waiting for the next one. tail: how long to leave after the last word.
const ASKS = ["card", "name", "guess", "read", "vote", "final", "mghow", "talk", "plead"];
const busy = (tail = 500) => !!now || (!!queue.length && !ASKS.includes(V && V.phase)) || performance.now() - ended < tail;
// Which of this phase's lines is being said, from 0. -1: nothing can be heard, so go by the clock.
const saying = () => !ready() ? -1 : step ? step - 1 : now || queue.length ? 0 : -1;
function hush() { queue.length = 0; step = 0; ended = -1e9; clearTimeout(timer); if (!now) return; const m = now; now = null; clearTimeout(m.t); if (m.g) { ramp(m.g.gain, 0, .1); try { m.s.stop(ac.currentTime + .15); } catch (_) {} } quiet(m.j); loud(); }
let gone = 0;
function bubble(j) { const e = document.getElementById("line"); if (!e || !j.t) return; clearTimeout(gone); if (e._who !== j.who || !e.lastChild) { e._who = j.who; e.innerHTML = `<i style="background-image:url(../thewill/art/f-${j.who}.webp)"></i><span></span>`; } e.lastChild.textContent = j.t; e.className = "on"; }
function quiet(j) { if (!j.t) return; clearTimeout(gone); gone = setTimeout(() => { const e = document.getElementById("line"); if (e) e.className = ""; }, 500); }

/* ---------- the night ---------- */
const P = id => V.players.find(p => p.id === id), char = id => (P(id) || {}).char;
// When things happen inside a phase. game.js draws to the same times.
const SHOW = { vote: 700, slam: n => 1500 + n * 700, mask: n => 2500 + n * 900, face: n => 5200 + n * 900 };
function phase(v) {
  V = v; setBed(); const d = V.d || {}, n = d.v ? Object.keys(d.v).length : 0; hush(); if (V.screen === "lobby" || V.paused) return;
  switch (V.screen === "final" ? "over" : V.phase) {
    case "intro": fx("thunder", .9); led("intro", { i: 0, wait: 900 }); led("g-intro", { i: 0 }); led("g-intro", { i: 1 }); break; case "card": fx("paper"); led("g-card"); break;
    case "hour": fx("chime"); led("h" + V.clock, { wait: 900 }); if (V.round === 1) led("g-first"); else if (V.round === V.rounds) led("g-lastclue"); break;
    case "dark": fx("snuff"); led("dark", { wait: 1500 }); break; case "name": led("g-name"); break;
    case "body": fx("stab"); fx("thunder", .8, 350); if (!d.staff) say(d.char, "dead", { wait: 2300 }); led(d.staff ? "g-" + d.char : d.player ? "g-player" : "g-spare", { wait: d.staff ? 2600 : 500 }); break;
    case "mgpick": fx("won", .8); led(V.mg.id, { wait: 900 }); break;
    case "mgres": { const l = d.l || []; fx("won", 1, 1200); if (V.k % 3 === 0 && l.length) say(char(l[l.length - 1].id), "lost", { wait: 1200 }); else if (l.length) say(char(l[0].id), "won", { wait: 1800 }); break; }
    case "guess": fx("post"); if (d.locked && V.players.some(p => p.locked)) led("g-locked", { wait: 500 }); else led("g-win", { wait: 500 }); led("g-guess", { wait: 200 }); break;
    case "read": fx("seal"); led("g-read", { wait: 600 }); break; case "claim": fx("paper"); fx("ready", 1, 900); led("g-claim", { wait: 3500 }); break; case "talk": fx("light", .7); led("g-talk", { wait: 300 }); break;
    case "vote": fx("gavel"); led("g-vote", { wait: 500 }); break;
    case "cellar": for (let i = 0; i < n; i++) fx("ready", .9, SHOW.vote + i * 700); if (d.tie) led("g-tie", { wait: SHOW.slam(n) - 1200 }); fx("vault", 1, SHOW.slam(n)); if (d.who) { say(char(d.who), "cellar", { wait: d.tie ? 900 : SHOW.slam(n) + 1300 }); led("g-cellar", { wait: 300 }); } break;
    case "plead": if (d.left === V.players.filter(p => !p.dead).length - 1) { fx("bell"); led("g-plead", { wait: 1000 }); } else fx("ready", .8); break; case "final": fx("bell"); led("g-final", { wait: 900 }); break;
    case "unmask": fx("paper"); led("votes", { wait: 200 }); for (let i = 0; i < n; i++) fx("gavel", .7, 1500 + i * 900); led("g-mask", { wait: SHOW.mask(n) }); fx("sting", 1, SHOW.face(n)); fx("thunder", .8, SHOW.face(n) + 200); led(d.caught ? "g-caught" : "g-away", { wait: SHOW.face(n) + 1800 }); say(char(d.killer), d.caught ? "caught" : "away", { wait: 300 }); break;
    case "truth": fx("paper"); led("g-truth", { wait: 200 }); (d.l || []).forEach((x, i) => fx(x.lied || x.forged ? "sting" : "ready", x.lied || x.forged ? .5 : .8, 2600 + i * 2200)); break;
    case "over": fx("bell", .8); led("g-end", { wait: 1200 }); break;
  }
}
const MINI = { "mg-shuffle": ["clink", 1], "mg-clink": ["clink", .8], "mg-choke": ["choke", 1], "mg-ease": ["creak", .6], "mg-snap": ["snap", 1], "mg-ring": ["ring", 1], "mg-sewn": ["thread", 1], "mg-yourturn": ["ready", .8],
  "mg-buried": ["dig", 1], "mg-coffin": ["coffin", 1], "mg-slice": ["slice", .9], "mg-carved": ["scale", 1], "mg-rumble": ["rumble", 1], "mg-lightning": ["bolt", 1], "mg-caught": ["sting", .9], "mg-home": ["door", .8], "mg-reveal": ["paper", 1], "mg-scratch": ["pen", .8], "mg-vote": ["ready", .9],
  "mg-tumbler": ["safeclick", 1], "mg-bolt": ["safeclick", 1], "mg-door": ["vault", 1], "mg-jam": ["jam", .9], "mg-opened": ["coins", 1], "mg-seance": ["ghost", 1], "mg-chosen": ["planchette", 1], "mg-nobody": ["ghost", .7], "mg-foundout": ["sting", .8], "mg-fooled": ["laugh", 1], "mg-signed": ["seal", 1] };
function heard(what, d, v) {
  V = v || V; if (!V) return; if (MINI[what]) return fx(...MINI[what]);
  if (what === "joined" && V.screen === "lobby") { fx("bell", .35); led("lobby", { chat: 1, salt: V.players.length, wait: 400 }); } else if (what === "char" && d.char) { hush(); fx("ready"); say(d.char, "pick", { salt: V.players.length }); } else if (what === "paused") setBed();
}
function how(i) { hush(); if (i >= 0) { fx("paper", .6); led("g-how", { i, wait: 300 }); } }
window.GallowsSound = { SHOW, phase, busy, saying, how, heard, tick: n => { fx("tick", n < 4 ? 1 : .7); }, ten: () => led("ten", { chat: 1 }), set(v) { on = v; if (!on) hush(); if (ctx()) { setBed(); } }, unlock() { if (!ctx()) return; const go = () => { setBed(); ["tick", "ready", "stab", "thunder"].forEach(n => has("fx/" + n) && buffer("fx/" + n)); }; if (ac.state !== "running") ac.resume().then(go).catch(() => {}); else if (!tune && !loop) go(); }, bed: setBed, get state() { return { on, ac: ac && ac.state, tune: tune && tune.name, loop: loop && loop.name, now: now && now.j.n, queue: queue.length }; } };
})();
