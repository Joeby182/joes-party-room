/* "Who Killed Uncle Mortimer?": music, effects and the narrator, on the TV. It is only ever told what the TV shows (V and public events).
 * MortimerSound.phase(V, same): a new part of the game (same: only paused or carried on). heard(what): something happened.
 * busy(): somebody is still speaking, so the rules hold on. hush(), set(on), unlock(). Which version of a line plays goes by V.k, so two TVs agree. */
(function () {
"use strict";
const LINES = MortimerLines.LINES, LEN = window.MortimerSnd || {}, at = n => "snd/" + n + ".mp3", has = n => !!LEN[n]; let on = true, ac = null, bus = null, V = null;
function ctx() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return null; } const lim = ac.createDynamicsCompressor(); lim.threshold.value = -7; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .2; lim.connect(ac.destination); const g = v => { const x = ac.createGain(); x.gain.value = v; x.connect(lim); return x; }; bus = { voice: g(1), fx: g(.9), bed: g(1) }; } return ac; }
const ready = () => on && ctx() && ac.state === "running", ramp = (p, v, s) => { p.cancelScheduledValues(ac.currentTime); p.setTargetAtTime(v, ac.currentTime, s / 3); };
// Every recording here is short, so once fetched it's kept (still packed). Only the effects stay unpacked.
const files = new Map(), kept = new Map();
const load = n => { if (!files.has(n)) files.set(n, fetch(at(n)).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { files.delete(n); return null; })); return files.get(n); };
async function buffer(n) { if (kept.has(n)) return kept.get(n); const b = await load(n); if (!b) return null; const p = new Promise(r => { const q = ac.decodeAudioData(b.slice(0), r, () => r(null)); if (q && q.catch) q.catch(() => {}); }); if (n.startsWith("fx/")) kept.set(n, p); return p; }
let era = 0;
async function fx(name, vol = 1, delay = 0) { const n = "fx/" + name, e = era; if (!has(n) || !ready()) return; const when = ac.currentTime + delay / 1000, b = await buffer(n); if (!b || !ready() || (delay && e !== era)) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(bus.fx); s.start(Math.max(when, ac.currentTime)); }

/* ---------- music ---------- */
let tune = null;
function music(name, vol) {
  if (tune && tune.name === name && ready()) return ramp(tune.g.gain, vol, 1); if (tune) { const t = tune; tune = null; ramp(t.g.gain, 0, 1.2); setTimeout(() => { t.a.pause(); t.a.removeAttribute("src"); t.a.load(); t.g.disconnect(); }, 1500); }
  if (!name || !has("music/" + name) || !ready()) return; const a = new Audio(at("music/" + name)), g = ac.createGain(); a.loop = name !== "win"; g.gain.value = 0; ac.createMediaElementSource(a).connect(g); g.connect(bus.bed); tune = { name, a, g }; const p = a.play(); if (p && p.catch) p.catch(() => { if (tune && tune.a === a) tune = null; }); ramp(g.gain, vol, 1.5);
}
function bed() { if (!V) return; if (!on || V.paused) return music("", 0); if (V.screen === "lobby") music("theme", .8); else if (V.screen === "final") music("win", 1); else music("creep", V.phase === "accused" ? .35 : .8); }

/* ---------- the narrator ---------- */
const queue = []; let now = null, timer = 0, ended = -1e9;
function say(cue, wait = 0) { const l = LINES[cue]; if (!l) return; const n = `${cue}-${(V ? V.k : 0) % l.length}`; if (!has(n) || !ready()) return; load(n); queue.push({ n, at: performance.now() + wait }); next(); }
async function next() {
  if (now || !queue.length) return; const j = queue[0], hold = j.at - performance.now(); clearTimeout(timer); if (hold > 5) { timer = setTimeout(next, hold); return; } queue.shift(); const me = now = { j }, b = ready() ? await buffer(j.n) : null; if (now !== me) return; if (!b || !ready()) { now = null; return next(); }
  const s = me.s = ac.createBufferSource(), g = me.g = ac.createGain(); s.buffer = b; s.connect(g); g.connect(bus.voice); s.start(); ramp(bus.bed.gain, .4, .2); ramp(bus.fx.gain, .6, .2);
  me.t = setTimeout(() => { if (now !== me) return; now = null; ended = performance.now(); if (!queue.length) loud(); next(); }, b.duration * 1000 + 60);
}
const loud = () => { if (ac && bus) { ramp(bus.bed.gain, 1, .8); ramp(bus.fx.gain, .9, .4); } };
function hush() { era++; queue.length = 0; ended = -1e9; clearTimeout(timer); if (!now) return; const m = now; now = null; clearTimeout(m.t); if (m.g) { ramp(m.g.gain, 0, .1); try { m.s.stop(ac.currentTime + .15); } catch (_) {} } loud(); }
const busy = () => ready() && (!!now || !!queue.length || performance.now() - ended < 350);
const three = (d, wait) => { say("who-" + d.s, wait); say("in-" + d.r); say("with-" + d.w); };

/* ---------- the game ---------- */
function phase(v, same) {
  V = v; bed(); if (V.paused) return hush(); if (same) return; const d = V.d || {}; if (V.screen !== "lobby") hush();
  if (V.screen === "final") { fx("bell", .7); if (d.how === "last") say("last", 900); return; } if (V.screen !== "game") return;
  switch (V.phase) {
    case "deal": fx("thunder", .9); say("deal", 700); [3, 4.6, 6.2].forEach(t => fx("card", 1, t * 1000)); for (let i = 0; i < 18; i += 2) fx("card", .5, 8600 + i * 160); break;
    case "first": fx("dice", .9); say("first", 500); break; case "turn": fx("chime", .3); break; case "rolling": fx("dice", 1); break;
    case "walk": if (d.secret) { fx("passage", 1); say("secret", 500); } else d.path.slice(1).forEach((_, i) => fx("step", .55, 150 + i * MortimerRules.T.step)); break;
    case "ask": fx("door", .8); break; case "claim": fx("paper", .8, 1100); three(d, 1400); break; case "answer": fx("ready", .7); break; case "pass": fx("nope", .6, 350); break; case "shown": fx("card", 1); break;
    case "none": fx("sting", .9); say("none", 1000); break; case "accused": fx("gavel", 1); say("accuse", 500); three(d, 0); say("open", 300); break;
    case "right": fx("won", 1); fx("thunder", .7, 200); say("right", 900); break; case "wrong": fx("sting", 1); say("wrong", 1100); break;
  }
}
function heard(what) { if (what === "joined" && V && V.screen === "lobby") { fx("bell", .3); if (!now && !queue.length) say("welcome", 300); } else if (what === "char") fx("ready", .8); }
window.MortimerSound = { phase, heard, busy, hush, set(v) { on = v; if (!on) hush(); if (V && ac) bed(); }, unlock() { if (!ctx()) return; if (ac.state !== "running") ac.resume().then(bed).catch(() => {}); else if (!tune) bed(); }, get state() { return { on, ac: ac && ac.state, tune: tune && tune.name, now: now && now.j.n, queue: queue.length }; } };
})();
