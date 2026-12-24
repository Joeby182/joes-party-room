/* The Will: music, sounds and voices on the TV. It only ever hears what the TV is told (V and public events), so it can't give a secret away.
 * WillSound.phase(V): a new part of the night. heard(what, d, V): something happened. tick(n): last seconds. set(on), unlock().
 * Recordings are in snd/, made by tools/thewill-art/voices.py. The music is streamed, never unpacked, because a Fire Stick has 1 GB.
 * Lines are chosen from V.k, so two TVs in two houses say the same one. A line's words show in a bubble even with the sound off. */
(function () {
"use strict";
const R = WillRules, Ln = WillLines, LEN = window.WillSnd || {}, BASE = "snd/"; let on = true, ac = null, bus = null, V = null;
const has = n => !!LEN[n], files = new Map(), kept = new Map();
function ctx() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return null; } const lim = ac.createDynamicsCompressor(); lim.threshold.value = -7; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .2; lim.connect(ac.destination); const g = v => { const x = ac.createGain(); x.gain.value = v; x.connect(lim); return x; }; bus = { voice: g(1), fx: g(.9), bed: g(1) }; } return ac; }
const ready = () => on && ctx() && ac.state === "running" ? ac : null, ramp = (p, v, s) => { p.cancelScheduledValues(ac.currentTime); p.setTargetAtTime(v, ac.currentTime, s / 3); };
const load = n => { if (!files.has(n)) files.set(n, fetch(BASE + n + ".mp3").then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { files.delete(n); return null; })); return files.get(n); };
// Voices are unpacked when they're needed and then let go. The short effects are kept.
async function buffer(n) { if (kept.has(n)) return kept.get(n); const b = await load(n); if (!b) return null; if (!n.startsWith("fx/")) files.delete(n); const p = new Promise(r => { const q = ac.decodeAudioData(b.slice(0), r, () => r(null)); if (q && q.catch) q.catch(() => {}); }); if (n.startsWith("fx/")) { kept.set(n, p); files.delete(n); } return p; }

/* ---------- effects ---------- */
async function fx(name, vol = 1, delay = 0, rate = 1) { const n = "fx/" + name; if (!has(n) || !ready()) return; const at = ac.currentTime + delay / 1000, b = await buffer(n); if (!b || !ready()) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(bus.fx); s.start(Math.max(at, ac.currentTime)); }

/* ---------- the bed: one piece of music, and one loop of the house ---------- */
let tune = null, wantTune = "", wantLoop = "", loop = null;
function music(name, vol = 1) {
  wantTune = name; if (tune && tune.name === name && ready()) return ramp(tune.g.gain, vol, 1); if (tune) { const t = tune; tune = null; ramp(t.g.gain, 0, 1.2); setTimeout(() => { t.a.pause(); t.a.removeAttribute("src"); t.a.load(); t.g.disconnect(); }, 1500); }
  if (!name || !has("music/" + name) || !ready()) return; const a = new Audio(BASE + "music/" + name + ".mp3"), g = ac.createGain(); a.loop = name !== "win"; a.preload = "auto"; g.gain.value = 0; ac.createMediaElementSource(a).connect(g); g.connect(bus.bed); tune = { name, a, g }; const p = a.play(); if (p && p.catch) p.catch(() => { if (tune && tune.a === a) tune = null; }); ramp(g.gain, vol, 1.5);
}
async function bed(name, vol = 1) {
  wantLoop = name; if (loop && loop.name === name && ready()) return ramp(loop.g.gain, vol, .8); if (loop) { const l = loop; loop = null; ramp(l.g.gain, 0, .8); try { l.s.stop(ac.currentTime + 1.2); } catch (_) {} } if (!name || !has("fx/" + name) || !ready()) return;
  const b = await buffer("fx/" + name); if (!b || wantLoop !== name || (loop && loop.name === name) || !ready()) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(bus.bed); s.start(); ramp(g.gain, vol, 1); loop = { name, s, g };
}
const BED = { // music, how loud, loop, how loud
  lobby: ["theme", .9, "", 0], final: ["win", 1, "", 0], talk: ["", 0, "fire", 1.5], inquest: ["", 0, "fire", 1.5], dark: ["", 0, "house", 1.4], name: ["", 0, "house", 1.1], breath: ["", 0, "heart", 3], lights: ["", 0, "house", 1], mgpick: ["game", .8, "", 0], mghow: ["game", .6, "", 0], mg: ["game", .75, "", 0], mgres: ["game", .6, "", 0],
  accuse: ["dawn", .55, "", 0], vote: ["dawn", .8, "", 0], unmask: ["dawn", .7, "", 0], wishes: ["dawn", .7, "", 0], award: ["dawn", .7, "", 0], read: ["dawn", .9, "", 0] };
function setBed() { if (!V) return; if (!on || V.paused) { music(""); bed(""); return; } const b = BED[V.screen === "game" ? V.phase : V.screen] || ["creep", .9, "house", .55]; music(b[0], b[1]); bed(b[2], b[3]); }

/* ---------- voices ---------- */
const queue = []; let now = null, last = {};
const text = (who, cue, i) => { const l = cue === "secret" ? null : (who === "ledger" ? Ln.LEDGER : Ln.LINES[who] || {})[cue]; return l && l[i] ? Ln.plain(l[i]) : ""; };
// One of the lines for a cue, never the same one twice running.
function pick(who, cue, salt = 0) { const l = (who === "ledger" ? Ln.LEDGER : Ln.LINES[who] || {})[cue]; if (!l) return null; const key = who + cue; let i = ((V ? V.k : 0) * 7 + salt * 3 + key.length) % l.length; if (l.length > 1 && last[key] === i) i = (i + 1) % l.length; last[key] = i; return i; }
// o.wait: ms to hold on first. o.chat: only if nobody else is talking. o.i: which line. o.id: whose name goes on the bubble. o.quiet: no bubble
function say(who, cue, o = {}) { const i = o.i != null ? o.i : pick(who, cue, o.salt); if (i == null || (o.chat && (now || queue.length))) return; const n = `${who}/${cue}-${i}`; if (has(n) && on && ac) load(n); queue.push({ n, who, id: o.id, at: performance.now() + (o.wait || 0), t: o.quiet || who === "ledger" ? "" : text(who, cue, i) }); next(); }
const led = (cue, o) => say("ledger", cue, o);
let timer = 0;
async function next() {
  if (now || !queue.length) return; const j = queue[0], hold = j.at - performance.now(); clearTimeout(timer); if (hold > 5) { timer = setTimeout(next, hold); return; } queue.shift(); const me = now = { j }; const b = has(j.n) && ready() ? await buffer(j.n) : null; if (now !== me) return;
  let ms = Math.max(1600, j.t.length * 62); if (b && ready()) { const s = me.s = ac.createBufferSource(), g = me.g = ac.createGain(); s.buffer = b; s.connect(g); g.connect(bus.voice); s.start(); ms = b.duration * 1000; ramp(bus.bed.gain, .4, .2); ramp(bus.fx.gain, .6, .2); } else if (!j.t) ms = 0; // nobody hears it, so nobody waits for it
  bubble(j); me.t = setTimeout(() => { if (now === me) { now = null; quiet(j); if (!queue.length) loud(); next(); } }, ms + (ms ? 180 : 0));
}
const loud = () => { if (ac && bus) { ramp(bus.bed.gain, 1, .8); ramp(bus.fx.gain, .9, .4); } };
function hush() { queue.length = 0; clearTimeout(timer); if (!now) return; const m = now; now = null; clearTimeout(m.t); if (m.g) { ramp(m.g.gain, 0, .1); try { m.s.stop(ac.currentTime + .15); } catch (_) {} } quiet(m.j); loud(); }
let gone = 0;
function bubble(j) { const e = document.getElementById("line"); if (!e || !j.t) return; clearTimeout(gone); const p = V && V.players.find(x => x.char === j.who), dead = p && p.dead; e.innerHTML = `<i style="background-image:url(art/${dead ? "fg" : "f"}-${j.who}.webp)"></i><span></span>`; e.lastChild.textContent = j.t; e.className = "on" + (dead ? " dead" : "") + (document.querySelector("#panel.on .sheet") ? " up" : ""); }
function quiet(j) { if (!j.t) return; clearTimeout(gone); gone = setTimeout(() => { const e = document.getElementById("line"); if (e) e.className = ""; }, 500); }

/* ---------- the night ---------- */
const P = id => V.players.find(p => p.id === id), char = id => (P(id) || {}).char;
function phase(v) {
  V = v; setBed(); const d = V.d || {}, k = V.k, some = V.players[k * 5 % (V.players.length || 1)]; hush(); if (V.screen === "lobby" || V.paused) return;
  switch (V.screen === "final" ? "final" : V.phase) {
    case "intro": fx("thunder", .9); [0, 1, 2].forEach(i => led("intro", { i, wait: i ? 0 : 900 })); break; case "card": fx("paper"); led("card"); break;
    case "hour": fx("chime"); led("h" + V.clock, { wait: 900 }); if (V.hour === V.hours) led("last"); break; case "die": fx("die"); led("die" + d.doors, { wait: 2700 }); break;
    case "where": fx("light", .8); if (k % 2) led("where", { wait: 300 }); break; case "move": fx("creep"); if (some) say(some.char, some.dead ? "ghost" : "move", { wait: 1300 }); if (some && some.dead) fx("ghost", .7); break;
    case "talk": led("talk"); break; case "choose": fx("gavel", .8); led("choose", { wait: 500 }); break; case "took": took(d.out); break;
    case "post": fx("post"); led("post", { wait: 500 }); break; case "reply": fx("paper"); led("reply", { wait: 400 }); break;
    case "told": fx(d.named ? "seal" : "paper"); if (d.named) { led("named", { wait: 300 }); say(char(d.who), "named"); say(char(d.by), "wrong"); } else { led(d.wrong ? "wrong" : "told", { wait: 300 }); say(char(d.who), "secret", { i: d.s, quiet: 1, wait: 300 }); } break;
    case "dark": fx("snuff"); led("dark", { wait: 1500 }); break; case "name": led("name"); break; case "breath": led("breath"); break;
    case "lights": if (!d.who) { fx("light"); led("none", { wait: 900 }); } else if (d.away) { fx("miss"); say(char(d.who), "hurt", { wait: 1900 }); led("escaped", { wait: 400 }); } else { fx("stab"); fx("thunder", .8, 350); say(char(d.who), "dead", { wait: 2300 }); led("died", { wait: 500 }); } break;
    case "inquest": fx("gavel"); led("inquest", { wait: 700 }); say(char(d.who), "inquest", { wait: 300 }); break; case "accuse": fx("bell"); led("accuse", { wait: 1600 }); break; case "vote": fx("gavel"); led("vote", { wait: 500 }); break;
    case "unmask": fx("paper"); led("votes", { wait: 300 }); fx("sting", 1, 6000); led(d.caught ? "caught" : "away", { wait: 7200 }); say(char(d.killer), d.caught ? "caught" : "away", { wait: 300 }); break;
    case "wishes": fx("paper"); led("wishes", { wait: 200 }); break; case "award": fx("seal"); led("award", { wait: 200 }); break;
    case "read": { fx("paper"); const n = V.players.length; if (d.i === 0) { led("read", { wait: 200 }); say(char(d.r.id), "poor", { wait: 1500 }); } else if (!d.left) { led("best", { wait: 200 }); fx("coins", 1, 3200); } else if (n < 6 || d.i % 2) led("next", { wait: 200, salt: d.i }); if (d.left) fx("coins", .8, 2600); break; }
    case "mgpick": fx("won", .8); if (Ln.LEDGER[V.mg.id]) led(V.mg.id, { wait: 900 }); else led("pick", { wait: 900 }); break;
    case "mgres": { const w = Object.entries(d.win || {}), top = w.find(x => x[1].at === 1), low = w.slice().sort((a, b) => b[1].at - a[1].at)[0]; fx("won", 1, 1500); fx("seal", .8, 2600); if (k % 3 === 0 && low) say(char(low[0]), "lost", { wait: 700 }); else if (top) say(char(top[0]), "won", { wait: 3200 }); break; }
    case "final": { const w = P((d.winners || [])[0]); fx("bell", .8); if (w) say(w.char, "rich", { wait: 2600 }); led("final", { wait: 900 }); }
  }
}
function took(out = []) { let i = 0, spoke = 0; out.filter(o => o.by !== "nobody").forEach(o => { const t = 400 + i++ * 1600; fx(o.by === "stolen" ? "steal" : o.by === "clash" ? "clash" : o.z.kind === "cash" ? "coins" : o.z.kind === "seal" ? "seal" : "paper", .9, t); if (spoke > 1) return; const c = char((o.who || [])[0]); if (o.by === "stolen") { spoke += 2; if (V.k % 3) say(c, "stole", { wait: t + 700 }); else led("stole", { wait: t + 700 }); } else if (o.by === "clash") { spoke += 2; if (V.k % 2) say(c, "clash", { wait: t + 800 }); else led("clash", { wait: t + 800 }); } else if (o.by === "alone" && !spoke && !out.some(x => x.by === "stolen" || x.by === "clash")) { spoke = 2; say(c, P(o.who[0]).dead ? "ghost" : "alone", { wait: t + 700 }); } }); }
const MINI = { "mg-shuffle": ["clink", 1], "mg-clink": ["clink", .8], "mg-choke": ["choke", 1], "mg-ease": ["creak", .6], "mg-snap": ["snap", 1], "mg-ring": ["ring", 1], "mg-sewn": ["thread", 1], "mg-yourturn": ["ready", .8],
  "mg-buried": ["dig", 1], "mg-coffin": ["coffin", 1], "mg-slice": ["slice", .9], "mg-carved": ["scale", 1], "mg-rumble": ["rumble", 1], "mg-lightning": ["bolt", 1], "mg-caught": ["sting", .9], "mg-home": ["door", .8], "mg-reveal": ["paper", 1], "mg-scratch": ["pen", .8], "mg-vote": ["ready", .9],
  "mg-tumbler": ["safeclick", 1], "mg-bolt": ["safeclick", 1], "mg-door": ["vault", 1], "mg-jam": ["jam", .9], "mg-opened": ["coins", 1], "mg-seance": ["ghost", 1], "mg-chosen": ["planchette", 1], "mg-nobody": ["ghost", .7], "mg-foundout": ["sting", .8], "mg-fooled": ["laugh", 1], "mg-signed": ["seal", 1] };
function heard(what, d, v) {
  V = v || V; if (!V) return; if (MINI[what]) return fx(...MINI[what]);
  if (what === "joined" && V.screen === "lobby") { fx("bell", .35); led("lobby", { chat: 1, salt: V.players.length, wait: 400 }); } else if (what === "char" && d.char) { hush(); fx("ready"); say(d.char, "pick", { salt: V.players.length }); } else if (what === "ready") fx("ready", .7); else if (what === "paused") setBed();
}
function how(i) { hush(); if (i >= 0) { fx("paper", .6); led("how", { i, wait: 300 }); } }
window.WillSound = { phase, how, heard, tick: n => { fx("tick", n < 4 ? 1 : .7); }, ten: () => led("ten", { chat: 1 }), set(v) { on = v; if (!on) hush(); if (ctx()) { setBed(); } }, unlock() { if (!ctx()) return; const go = () => { setBed(); ["tick", "ready", "coins", "steal"].forEach(n => has("fx/" + n) && buffer("fx/" + n)); }; if (ac.state !== "running") ac.resume().then(go).catch(() => {}); else if (!tune && !loop) go(); }, bed: setBed, get state() { return { on, ac: ac && ac.state, tune: tune && tune.name, loop: loop && loop.name, now: now && now.j.n, queue: queue.length }; } };
})();
