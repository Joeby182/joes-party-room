/* Last Light On, the TV side. The TV runs the whole show on timers; phones only send answers.
   Every step is a phase with a clock (see PHASES). When the clock runs out, advance() moves on, so
   pausing and picking up after a refresh work the same way everywhere. */
{
const $ = id => document.getElementById(id);
const esc = PR.esc, A = LightArt, LV = LightPuzzles.LEVELS, LAST = LV.length - 1;
const MAXP = 12, SEATS = 100, EACH = 1000, SAFE = 10000, PASS_UNTIL = LV.length - 3; // no passes on the last three
const SAVE = "light.game", PREF = "light.prefs";
const COLS = ["#d6455a", "#3f86e0", "#dca21f", "#23a373", "#9a62d8", "#ea7a34", "#1fa9bd", "#e066a5", "#7fa82c", "#a5714b", "#7079dd", "#8794a5"];
const PHASES = { intro: 20000, level: 4600, q: 60000, lock: 2300, answer: 9000, lights: 8500, decide: 25000, fate: 5200 };
const LINES = ["l90", "l80", "l70", "l60", "l50", "l40", "l30", "l20", "l15", "l10", "l5", "final-q"];
const money = n => "£" + n.toLocaleString("en-GB");
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (_) { return null; } };
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; // only decoration checks this, never the game
const prefs = Object.assign({ sound: true }, store(PREF) || {});
let S = null, room = null, ready = false;

/* ================= sound ================= */
let AC = null, soundOn = prefs.sound;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) {} } if (AC && AC.state !== "running") AC.resume().catch(() => {}); return AC; }
function tone(f, t0, dur, type = "triangle", vol = .12, slide) {
  if (!soundOn) return; const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .02);
}
const run = (fs, step, dur) => fs.forEach((f, i) => tone(f, i * step, dur));
// Simple tones, only heard if a recording is missing or still loading.
const SFX = {
  join() { run([523, 784], .09, .2); }, tap() { tone(700, 0, .05); }, tick() { tone(1200, 0, .05, "square", .05); }, theme() { run([196, 262, 330, 392, 523], .16, .5); },
  sting() { tone(80, .15, .9, "sine", .3, 45); }, stop() { tone(70, 0, 1.4, "sine", .32, 35); }, answer() { run([523, 659, 988], .08, .5); }, lampOff() { tone(90, 0, .2, "square", .1, 50); }, lampOn() { tone(140, 0, .2, "square", .08, 220); },
  wave() { for (let i = 0; i < 9; i++) tone(95 - i * 4, i * .24, .16, "square", .09); }, safe() { run([659, 880], .1, .5); }, pot() { for (let i = 0; i < 10; i++) tone(700 + i * 50, i * .09, .05); }, pass() { run([440, 660], .1, .2); },
  win() { run([392, 523, 659, 784, 1047], .15, .7); }, relief() {}, gasp() {}, heart() { tone(60, 0, .2, "sine", .3); tone(55, .25, .25, "sine", .25); }
};
const snd = PartyAudio.create({ pack: "lastlight", ctx: ac, on: () => soundOn, synth: SFX, map: {
  join: ["join", "ll-lamp-on"], tap: "tap", tick: "tick", theme: "ll-theme", sting: "ll-sting", stop: "ll-stop", answer: "ll-answer", lampOff: "ll-lamp-off", lampOn: "ll-lamp-on",
  wave: "ll-wave", safe: "ll-safe", pot: "ll-pot", pass: "ll-pass", win: ["ll-win", "cheer-big"], relief: "ll-relief", gasp: "gasp", heart: "heartbeat"
} });
function soundLabel() { const t = snd.label().replace("no announcer", "no host"); $("mSound").textContent = t; $("lSound").textContent = t; }
function cycleSound() { ac(); snd.cycle(v => { soundOn = v; prefs.sound = v; store(PREF, prefs); }); soundLabel(); SFX.tap(); }
$("mSound").onclick = cycleSound; $("lSound").onclick = cycleSound;
function soundNote() { const blocked = soundOn && (!AC || AC.state !== "running"); if (blocked) $("startNote").dataset.mute = "1"; else delete $("startNote").dataset.mute; if (S && S.screen === "lobby") lobbyNote(); }
["pointerdown", "keydown"].forEach(e => addEventListener(e, () => { ac(); setTimeout(soundNote, 300); }, { passive: true }));
// The music under each part of the show. Thinking music gives way to something more urgent near the end.
let bed = "";
function music() {
  const q = S.screen === "game" && !S.paused && S.phase === "q", hot = q && S.rem <= 15000, last = S.step === LAST;
  const want = !q ? S.screen === "game" && !S.paused && S.phase === "decide" ? "ll-final" : "" : last ? "ll-final" : hot ? "ll-hurry" : "ll-think";
  if (want !== bed) { bed = want; ["ll-think", "ll-hurry", "ll-final"].forEach(n => snd.layer(n, n === want ? 1 : 0)); }
  snd.ambience(S.screen === "game" && !S.paused && ["intro", "level", "lights", "fate"].includes(S.phase) ? "ll-crowd" : null);
}

/* The host: his words show at the top of the screen as he says them, so it all works with the sound off. */
let talkSeq = 0, offT = null;
function quiet() { talkSeq++; clearTimeout(offT); $("cap").classList.add("off"); }
function speak(cue, { p = 2, delay = 0, chance = 1 } = {}) {
  if (Math.random() > chance) return;
  const seq = ++talkSeq;
  setTimeout(() => {
    if (seq !== talkSeq || !S || S.paused) return;
    const l = snd.line(cue); if (!l) return;
    const el = $("cap"); el.textContent = l.text; el.classList.remove("off");
    snd.say(cue, { p, n: l.n });
    clearTimeout(offT); offT = setTimeout(() => el.classList.add("off"), 2600 + l.text.length * 60);
  }, delay);
}

/* ================= state ================= */
function fresh(keep) {
  return { v: 1, gid: Math.random().toString(36).slice(2, 9), screen: "lobby", captain: keep ? keep.captain : null, kicked: keep ? keep.kicked : [],
    players: keep ? keep.players.map(p => ({ id: p.id, name: p.name, col: p.col, face: p.face, on: p.on, st: "in", pass: true, right: 0, best: -1, miss: 0 })) : [],
    crowd: [], step: 0, phase: "", rem: 0, total: 0, paused: false, q: null, opts: null, qn: 0, ans: {}, passed: {}, dec: {}, res: null, pot: 0, allin: false, asked: [], kinds: [], tap: 0, end: null };
}
const byId = id => S.players.find(p => p.id === id), alive = () => S.players.filter(p => p.st === "in");
const crowdOn = () => S.crowd.reduce((n, c) => n + c.on, 0), lightsOn = () => crowdOn() + S.players.filter(p => p.st !== "out").length;
function save() { S.at = Date.now(); store(SAVE, S); }
function publish() {
  if (!room || !S) return;
  const shown = ["answer", "lights"].includes(S.phase), res = shown && S.res ? S.res : null;
  room.send({
    game: "light", gid: S.gid, ts: Date.now(), screen: S.screen, captain: S.captain, kicked: S.kicked, full: S.players.length >= MAXP,
    players: S.players.map(p => ({ id: p.id, name: p.name, col: p.col, on: p.on, st: p.st, pass: p.pass, right: p.right })),
    step: S.step, pct: LV[S.step], passOK: S.step < PASS_UNTIL, passUntil: PASS_UNTIL, phase: S.phase, paused: S.paused, rem: Math.max(0, Math.round(S.rem)), total: S.total, qn: S.qn, pot: S.pot,
    q: S.q && S.phase === "q" ? { text: S.q.q, pic: S.q.pic, opts: S.opts, num: !!(S.q.ok && /^\d+$/.test(S.q.a)) } : null,
    got: Object.fromEntries(Object.entries(S.ans).map(([id, a]) => [id, a.k])), passed: Object.keys(S.passed), allin: S.allin, dec: S.dec,
    res, reveal: S.phase === "answer" ? { a: S.q.a, w: S.q.w } : null, end: S.end,
    back: S.paused && res ? S.players.filter(p => (S.res[p.id] || {}).out || (S.phase === "answer" && p.st === "in" && S.res[p.id] && !S.res[p.id].ok && !S.res[p.id].pass)).map(p => ({ id: p.id, name: p.name })) : []
  });
}
const sync = () => { save(); draw(); publish(); };

/* ================= phones ================= */
function cleanName(n) { return String(n || "").replace(/\s+/g, " ").trim().slice(0, 16) || "Player"; }
function uniqueName(n, id) { let name = n, k = 2; while (S.players.some(p => p.id !== id && p.name.toLowerCase() === name.toLowerCase())) name = n.slice(0, 13) + " " + k++; return name; }
// The captain is the first to have joined whose phone is on, so they get it back after a dropout.
function fixCaptain() { const c = S.players.find(p => p.on) || byId(S.captain) || S.players[0]; S.captain = c ? c.id : null; }
function addPlayer(m) {
  if (S.players.length >= MAXP) return;
  const used = S.players.map(p => p.col), early = S.screen !== "game" || (S.step === 0 && ["intro", "level", "q"].includes(S.phase));
  S.players.push({ id: m.id, name: uniqueName(cleanName(m.name), m.id), col: COLS.find(c => !used.includes(c)) || COLS[0], face: Math.floor(Math.random() * 900) + 1, on: true, st: early ? "in" : "out", pass: true, right: 0, best: -1, miss: 0 });
  if (S.screen === "game" && S.crowd.length) { S.crowd.pop(); $("crowd").dataset.n = ""; }
  SFX.join();
  if (S.screen !== "lobby") toast(`${S.players.at(-1).name} has joined${early ? "" : ", playing for Best of the Rest"}`);
}
function onPhone(m) {
  if (!S || S.kicked.includes(m.id)) { publish(); return; }
  const p = byId(m.id);
  if (p && m.t !== "bye" && m.t !== "drop") p.on = true;
  if (m.t === "join") {
    if (p) { if (S.screen === "lobby") p.name = uniqueName(cleanName(m.name), p.id); }
    // Mid-game, someone may be coming back on another phone, so their phone asks who they are first.
    else if (S.screen === "lobby" || !S.players.some(x => !x.on)) addPlayer(m);
  } else if (m.t === "new") { if (!p) addPlayer(m); }
  else if (m.t === "claim") {
    const c = byId(m.pid);
    if (!c || c.on || p) { publish(); return; }
    [S.ans, S.dec, S.passed, S.res || {}].forEach(o => { if (o[c.id]) { o[m.id] = o[c.id]; delete o[c.id]; } });
    if (S.captain === c.id) S.captain = m.id;
    c.id = m.id; c.on = true;
  } else if (m.t === "bye") {
    if (!p) return;
    if (S.screen === "lobby") S.players = S.players.filter(x => x !== p); else p.on = false;
  } else if (m.t === "drop") { if (!p) return; p.on = false; }
  else if (m.t === "ans") {
    // Answers already on their way when the clock ran out still count.
    const open = S.phase === "q" || (S.phase === "lock" && S.rem > 900), old = S.ans[m.id];
    if (!p || S.paused || !open || m.n !== S.qn || S.passed[p.id] || !(m.k > 0) || (old && old.k >= m.k)) return;
    if (S.opts ? !(m.o >= 0 && m.o < S.opts.length) : typeof m.txt !== "string") return;
    S.ans[p.id] = S.opts ? { k: m.k | 0, o: m.o | 0 } : { k: m.k | 0, t: String(m.txt).slice(0, 24) };
    if (!old) SFX.tap();
  } else if (m.t === "pass") {
    if (!p || p.st !== "in" || !p.pass || S.paused || S.phase !== "q" || m.n !== S.qn || S.step >= PASS_UNTIL) { publish(); return; }
    p.pass = false; S.passed[p.id] = 1; delete S.ans[p.id]; SFX.pass(); toast(`${p.name} has used their pass`); speak("pass", { p: 1, delay: 300 });
  } else if (m.t === "dec") {
    if (!p || p.st !== "in" || S.paused || S.phase !== "decide" || S.dec[p.id] || !["take", "play"].includes(m.d)) return;
    S.dec[p.id] = m.d; SFX.tap();
  } else if (m.t === "cap") { fixCaptain(); if (m.id === S.captain) command(m.a, m); return; }
  else return;
  fixCaptain();
  if (S.paused === "nophones" && S.players.some(x => x.on)) setPaused(false);
  hurry(); sync();
}
// Once everyone has answered, they get five more seconds to change their mind.
function hurry() {
  if (S.screen !== "game" || S.paused) return;
  const live = (S.phase === "decide" ? alive() : S.players).filter(p => p.on);
  if (!live.length) return;
  if (S.phase === "q" && !S.allin && live.every(p => S.ans[p.id] || S.passed[p.id])) { S.allin = true; if (S.rem > 6000) { S.rem = 5500; S.total = Math.max(S.total, 1); speak("all-in", { p: 1 }); } }
  else if (S.phase === "decide" && live.every(p => S.dec[p.id])) S.rem = Math.min(S.rem, 900);
}
// Buttons on the captain's phone and on the TV both come through here.
function command(a, m = {}) {
  if (S.screen === "lobby") { if (a === "start") startGame(); }
  else if (S.screen === "game") {
    if (a === "pause") setPaused("user");
    else if (a === "resume") setPaused(false);
    else if (a === "next") { if (S.paused) setPaused(false); S.rem = ["q", "decide"].includes(S.phase) ? Math.min(S.rem, 300) : 0; }
    else if (a === "skip") swapPuzzle();
    else if (a === "back") putBack(m.pid);
    else if (a === "end") finish(true);
  } else if (S.screen === "final") { if (a === "again") startGame(); else if (a === "new") toLobby(); }
}
function setPaused(v) {
  if (S.screen !== "game" || S.paused === v) return;
  S.paused = v;
  if (v) { snd.hush(); quiet(); settle(); } else lastT = performance.now();
  music(); sync();
  if (v) TVNav.autofocus($("panel")); else hurry();
}
function kick(id) {
  S.players = S.players.filter(p => p.id !== id); S.kicked = S.kicked.concat(id).slice(-40);
  [S.ans, S.dec, S.passed].forEach(o => delete o[id]);
  fixCaptain(); hurry();
  if (!S.players.length && S.screen !== "lobby") { toLobby(); return; }
  sync();
}
// For when a marked-wrong answer was fair: their light comes back on.
function putBack(id) {
  const p = byId(id); if (!p) return;
  const r = S.res && S.res[id]; if (r && !r.ok && !r.pass) { r.ok = true; r.out = false; p.right++; p.best = S.step; }
  if (p.st === "out") { p.st = "in"; S.pot = Math.max(0, S.pot - EACH); }
  SFX.lampOn(); toast(`${p.name}'s light is back on`); sync();
}

/* ================= the show ================= */
let starting = false;
async function startGame() {
  if (starting || !S.players.length || S.screen === "game") return;
  if (!ready) {
    starting = true;
    try { await LightPuzzles.load(); ready = true; } catch (_) { toast("Couldn't load the puzzles. Check the Wi-Fi and refresh the page."); return; } finally { starting = false; }
    if (!S.players.length || S.screen === "game") return;
  }
  S = fresh(S); S.screen = "game";
  const n = SEATS - S.players.length, skill = Array.from({ length: n }, (_, i) => (i + .5) / n * 100);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [skill[i], skill[j]] = [skill[j], skill[i]]; }
  S.crowd = skill.map(s => ({ s: Math.round(s), on: 1 }));
  keepAwake(); SFX.theme(); enter("intro");
  speak("welcome", { p: 3, delay: 2600 }); setTimeout(() => { if (S.phase === "intro") speak("rules", { p: 3 }); }, 10500);
}
function enter(phase, ms) {
  S.phase = phase; S.total = S.rem = ms || PHASES[phase]; lastT = performance.now(); lastSec = -1; said = false;
  music(); sync(); TVNav.autofocus($("host"));
}
let said = false;
function advance() {
  const ph = S.phase;
  settle();
  if (ph === "intro") level();
  else if (ph === "level") ask();
  else if (ph === "q") { snd.hush(); quiet(); enter("lock"); SFX.stop(); speak("time", { p: 2, delay: 350, chance: .7 }); }
  else if (ph === "lock") reveal();
  else if (ph === "answer") lights();
  else if (ph === "lights") { if (S.step === LAST) finish(); else { S.step++; if (S.step === LAST && alive().length) decide(); else level(); } }
  else if (ph === "decide") fate();
  else if (ph === "fate") level();
}
function level() {
  S.q = null; S.res = null; S.ans = {}; S.passed = {}; S.allin = false;
  enter("level", S.step === LAST ? 5600 : PHASES.level); SFX.sting(); speak(LINES[S.step], { p: 3, delay: 900 });
}
function ask() {
  if (!S.players.some(p => p.on)) S.paused = "nophones";
  // At most one of the last three has buttons to tap, so nobody can guess their way to the pot.
  const late = S.step >= PASS_UNTIL, q = LightPuzzles.pick(LV[S.step], S.kinds, S.asked, late && S.tap && S.tap !== S.step);
  if (late) { if (!q.ok) S.tap = S.step; else if (S.tap === S.step) S.tap = 0; }
  S.q = q; S.opts = q.ok ? null : LightPuzzles.options(q); S.qn++; S.asked.push(q.id); S.kinds.push(q.kind); LightPuzzles.markUsed(q.id);
  S.ans = {}; S.passed = {}; S.res = null; S.allin = false;
  enter("q"); SFX.lampOn();
}
// Swap a dud puzzle for another from the same level. Anyone who passed on it gets their pass back.
function swapPuzzle() {
  if (S.screen !== "game" || !["q", "lock"].includes(S.phase)) return;
  if (S.paused) setPaused(false);
  Object.keys(S.passed).forEach(id => { const p = byId(id); if (p) p.pass = true; });
  S.kinds.pop(); ask(); toast("Here's a different puzzle");
}
function reveal() {
  S.res = {};
  S.players.forEach(p => {
    const a = S.ans[p.id], pass = !!S.passed[p.id], said = a ? (S.opts ? S.opts[a.o] : a.t) : "", ok = !!a && (S.opts ? said === S.q.a : LightPuzzles.check(S.q, a.t));
    if (ok) { p.right++; p.best = S.step; }
    // One missed puzzle with the phone off is forgiven, in case it was the Wi-Fi.
    p.miss = !a && !pass && !p.on ? p.miss + 1 : 0;
    S.res[p.id] = { ok, pass, said, free: p.miss === 1 };
  });
  enter("answer", Math.min(17000, 6000 + S.q.w.length * 58)); SFX.answer(); speak("answer", { p: 1, delay: 700, chance: .5 });
}
function lights() {
  const was = alive(), before = lightsOn(), oldPot = S.pot, wave = [];
  was.forEach(p => { const r = S.res[p.id]; if (!r.ok && !r.pass && !r.free) { p.st = "out"; r.out = true; } });
  S.crowd.forEach((c, i) => { if (c.on && (S.step >= LAST - 1 || c.s + Math.random() * 12 - 6 > LV[S.step])) { c.on = 0; wave.push(i); } });
  const outs = was.filter(p => p.st === "out"), left = alive();
  S.pot += (wave.length + outs.length) * EACH;
  const start = 1700, waveMs = wave.length > 3 ? 2600 : wave.length ? 900 : 0, own = start + waveMs + 350, gap = 520, end = own + outs.length * gap;
  show = { crowd: new Set(wave), out: new Set(outs.map(p => p.id)), n: before, pot: oldPot, t: [] };
  enter("lights", end + 3600);
  speak("lights", { p: 3, delay: 100 });
  const at = (ms, f) => show.t.push(setTimeout(f, ms)), svg = $("crowd");
  if (wave.length) {
    at(start, () => wave.length > 3 ? SFX.wave() : SFX.lampOff());
    // The dark rolls across the hall from one side, with a bit of raggedness.
    const x = i => { const e = svg.querySelector(`[data-i="${i}"]`); return e ? +e.dataset.x : 0; }, dir = Math.random() < .5;
    wave.forEach(i => at(start + (dir ? x(i) : 1 - x(i)) * waveMs * .85 + Math.random() * waveMs * .15, () => { show.crowd.delete(i); show.n--; const e = svg.querySelector(`[data-i="${i}"]`); if (e) e.classList.add("off"); count(); }));
  }
  outs.forEach((p, k) => at(own + k * gap, () => { show.out.delete(p.id); show.n--; SFX.lampOff(); drawFront(); count(); }));
  at(end + 250, () => {
    const from = oldPot, t0 = performance.now(), n = S.pot;
    if (n > from) { SFX.pot(); const roll = () => { if (!show) return; const u = Math.min(1, (performance.now() - t0) / 1100); show.pot = Math.round((from + (n - from) * u) / EACH) * EACH; $("pot").textContent = money(show.pot); if (u < 1) requestAnimationFrame(roll); }; roll(); }
    if (!outs.length && was.length) { SFX.safe(); SFX.relief(); }
    const cue = !was.length ? "still-dark" : !left.length ? "all-out" : outs.length && left.length === 1 && S.players.length > 1 ? "one-left" : outs.length ? "some" : was.length > 1 ? "everyone" : "pot";
    if (S.step < LAST) speak(cue, { p: 2, delay: 500, chance: cue === "still-dark" || cue === "pot" ? .35 : 1 });
  });
}
// While the lights are going out, this holds what hasn't happened on screen yet.
let show = null;
function settle() { if (!show) return; show.t.forEach(clearTimeout); show = null; draw(); }
function decide() { S.dec = {}; enter("decide"); SFX.heart(); speak("decide", { p: 3, delay: 500 }); }
function fate() {
  alive().forEach(p => { if (!S.dec[p.id]) S.dec[p.id] = "take"; if (S.dec[p.id] === "take") p.st = "took"; }); // no tap keeps the money safe
  enter("fate"); const go = alive().length; if (go) SFX.gasp(); else SFX.safe();
  speak(go ? "gamble" : "took", { p: 2, delay: 700 });
}
function finish(early) {
  settle();
  const won = early ? [] : alive(), rest = S.players.filter(p => p.st === "out" || (early && p.st === "in"));
  // Most right answers wins Best of the Rest. If that's level, whoever solved the hardest puzzle.
  const top = Math.max(0, ...rest.map(p => p.right)), tied = top ? rest.filter(p => p.right === top) : [], hard = Math.max(-1, ...tied.map(p => p.best));
  S.end = { win: won.map(p => p.id), share: won.length ? Math.floor(S.pot / won.length) : 0, best: tied.filter(p => p.best === hard).map(p => p.id), of: S.res ? S.step + 1 : S.step, early: !!early };
  S.screen = "final"; S.phase = ""; S.paused = false; quiet(); music(); sync();
  if (won.length) { SFX.win(); confetti(170); speak("win", { p: 3, delay: 900 }); }
  else { SFX.theme(); if (!early) speak("no-win", { p: 3, delay: 900 }); }
  if (S.end.best.length) setTimeout(() => { if (S.screen === "final") speak("best", { p: 2 }); }, 6500);
  setTimeout(() => { if (S.screen === "final") speak("bye", { p: 1 }); }, 13000);
  TVNav.autofocus($("final"));
}
function toLobby() { snd.hush(); quiet(); settle(); S = fresh(S); S.players = S.players.filter(p => p.on); fixCaptain(); music(); sync(); TVNav.autofocus($("lobby")); }

/* ================= clock ================= */
let lastT = performance.now(), lastSec = -1, lastSend = 0;
setInterval(() => {
  const now = performance.now(), dt = now - lastT; lastT = now;
  if (!S || S.screen !== "game" || S.paused) return;
  S.rem -= dt;
  if (S.rem <= 0) { S.rem = 0; advance(); return; }
  drawClock();
  const sec = Math.ceil(S.rem / 1000);
  if (sec !== lastSec) {
    lastSec = sec;
    if (S.phase === "q" || S.phase === "decide") { music(); if (sec <= 5) SFX.tick(); if (S.phase === "q" && sec === 15 && !said) { said = true; speak("hurry", { p: 1 }); } }
    if (Date.now() - lastSend > 4000) { lastSend = Date.now(); save(); publish(); }
  }
}, 100);

/* ================= drawing ================= */
function fit() { document.documentElement.style.fontSize = Math.max(8, Math.min(innerWidth / 64, innerHeight / 48)) + "px"; }
addEventListener("resize", fit); fit();
function setNet(state, txt) { $("netDot").className = "dot " + state; $("netTxt").textContent = txt; }
function drawJoin() {
  if (!room) return;
  $("roomCode").textContent = $("cCode").textContent = room.code; $("joinUrl").innerHTML = $("cUrl").innerHTML = esc(room.text()).replace(/\//g, "/<wbr>");
  room.qr($("qr")); room.qr($("cqr"));
}
const initial = p => esc((p.name.match(/[\p{L}\p{N}]/u) || ["?"])[0].toUpperCase());
const fig = p => `<div class="fig">${A.seat(p, p.face, initial(p))}</div>`;
function draw() {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("on", s.id === S.screen));
  $("set").className = S.screen === "game" && S.step === LAST ? "final" : "";
  if (S.screen === "lobby") drawLobby(); else if (S.screen === "game") drawGame(); else drawFinal();
}
const seen = new Set();
function lobbyNote() {
  const cap = byId(S.captain);
  $("startNote").innerHTML = ($("startNote").dataset.mute ? "🔇 Tap the screen once for sound.<br>" : "") + (S.players.length ? `<b>${esc(cap ? cap.name : "")}</b> is the captain and can start the show from their phone.` : "One phone each. The first to join is the captain.");
}
function drawLobby() {
  const n = S.players.length, had = (document.activeElement || {}).dataset || {};
  $("pcount").textContent = n ? `${n} of ${MAXP}` : "";
  $("players").innerHTML = n ? S.players.map(p => `<div class="pl${p.on ? "" : " off"}"${seen.has(p.id) ? ' style="animation:none"' : ""}>${fig(p)}<b>${esc(p.name)}</b><small>${p.on ? p.id === S.captain ? "★ Captain" : "&nbsp;" : "Phone offline"}</small><button type="button" data-kick="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">×</button></div>`).join("")
    : `<div class="empty">The seats are empty<small>Point your phone camera at the code to switch your light on</small></div>`;
  S.players.forEach(p => seen.add(p.id));
  $("startBtn").disabled = !n; lobbyNote();
  if (had.kick) { const b = document.querySelector("[data-kick]"); if (b) TVNav.focus(b); }
}
function drawClock() {
  const c = $("timer"); if (!c) return;
  const left = Math.max(0, S.rem), k = Math.ceil(left / 1000 / (S.phase === "q" ? 2 : 1)), low = left <= (S.allin ? 5500 : 10000);
  if (c.dataset.k !== k + "" + low) { c.dataset.k = k + "" + low; [...c.firstChild.children].forEach((e, i) => { e.className = i < k ? "l" : ""; }); c.classList.toggle("low", low); }
  const t = String(Math.ceil(left / 1000)); if (c.lastChild.textContent !== t) c.lastChild.textContent = t;
}
const clock = n => `<div class="timer" id="timer"><div>${"<i></i>".repeat(n)}</div><b></b></div>`;
const count = () => { const c = $("lit"); if (c) { const n = show ? show.n : lightsOn(); c.innerHTML = `<b>${n}</b><span>light${n === 1 ? "" : "s"} still on</span>`; } };
const nameList = l => `<div class="names">${l.map(p => `<span style="--c:${p.col}">${esc(p.name)}</span>`).join("")}</div>`;
let panelKey = "";
function drawGame() {
  $("hPause").style.color = S.paused ? "var(--amber)" : ""; $("hFlag").disabled = !S.q; $("hNext").disabled = !!S.paused;
  $("ladder").innerHTML = LV.map((l, i) => `<div class="rung ${S.phase === "intro" ? "" : i < S.step ? "done" : i === S.step ? "now" : ""}">${l}%</div>`).join("");
  $("pot").textContent = money(show ? show.pot : S.pot);
  drawCrowd(); drawPanel(); drawFront();
}
function drawCrowd() {
  const el = $("crowd"), k = S.gid + S.crowd.length;
  if (el.dataset.n !== k) { el.dataset.n = k; el.innerHTML = A.crowd(S.crowd.length); }
  const kids = el.querySelectorAll(".s"); S.crowd.forEach((c, i) => { if (kids[i]) kids[i].classList.toggle("off", !c.on && !(show && show.crowd.has(i))); });
  $("main").className = S.paused || !["level", "lights", "intro"].includes(S.phase) ? "dim" : S.phase === "lights" ? "" : "half";
}
const size = t => t.length > 200 ? 1.62 : t.length > 150 ? 1.85 : t.length > 105 ? 2.1 : t.length > 70 ? 2.4 : 2.75;
function drawPanel() {
  const ph = S.phase, el = $("panel"), key = [S.gid, S.step, S.qn, ph, S.paused, S.players.length > 1].join();
  if (key === panelKey) return drawClock();
  panelKey = key;
  const lamp = c => `<span style="--c:${c};display:contents">${A.lamp()}</span>`, inn = alive();
  let h = "", cls = "";
  if (ph === "intro") h = `<div class="steps3"><div class="box step"><div class="art">${lamp("var(--green)")}</div><h3>Stay in the light</h3><p>Twelve puzzles, each harder than the last. Answer on your phone.</p></div>
      <div class="box step"><div class="art">${lamp("var(--red)")}</div><h3>One wrong, lights out</h3><p>Then you play on for Best of the Rest: the most right answers wins it.</p></div>
      <div class="box step"><div class="art">${lamp("#6fb3ff")}</div><h3>One pass each</h3><p>Stuck? Use it to stay in. You can't pass on the last three puzzles.</p></div></div>`;
  else if (ph === "level") h = `<div class="bigpct"><b>${LV[S.step]}%</b><p>${S.step === LAST ? "Only 1 person in 100 should get this" : `${LV[S.step]} in 100 people should get this`}</p>${S.step === PASS_UNTIL - 1 ? "<p>Last chance to use your pass</p>" : S.step === PASS_UNTIL ? "<p>No more passes from here</p>" : ""}</div>`;
  else if (["q", "lock", "answer"].includes(ph) && S.q) {
    const q = S.q, pic = q.pic ? LightPics.draw(q.pic) : "", ar = pic ? +/--ar:([\d.]+)/.exec(pic)[1] : 0, wide = ar > 1.9, ans = ph === "answer";
    const fs = size(q.q) - (pic && !wide && q.q.length > 70 ? .2 : 0) - (wide || ans ? .25 : pic ? 0 : -.35);
    cls = ans ? "answer" : "";
    h = `<div class="qcard${wide ? " wide" : ""}" style="--fs:${fs.toFixed(2)}rem"><div class="txt">${esc(q.q)}</div>${pic}</div>` + (ans
      ? `<div class="ans"><div class="a" style="--as:${q.a.length > 28 ? 1.7 : q.a.length > 14 ? 2.2 : 3}rem"><small>The answer</small><b>${esc(q.a)}</b></div><div class="w">${LightPics.why(q.w)}</div></div>`
      : clock(30) + (S.opts ? `<div class="opts${S.opts.length === 3 ? " three" : pic && S.opts.every(o => o.length < 15) ? " four" : ""}">${S.opts.map(o => `<div class="opt${o.length > 24 ? " lg" : ""}">${esc(o)}</div>`).join("")}</div>` : `<div class="typeit">Type your answer on your phone</div>`));
  } else if (ph === "lights") h = `<div class="count" id="lit"></div>`;
  else if (ph === "decide" || ph === "fate") {
    const f = ph === "fate", t = S.players.filter(p => S.dec[p.id] === "take"), g = S.players.filter(p => S.dec[p.id] === "play");
    h = `<div class="choice"><div class="side t"><h2>${f ? t.length ? "Took the money" : "Nobody took it" : "Take " + money(SAFE)}</h2>${f ? nameList(t) : "<p>It's yours to keep, and you stop here.</p>"}</div><div class="side g"><h2>${f ? g.length ? "Playing on" : "Nobody's risking it" : "Play for " + money(S.pot)}</h2>${f ? nameList(g) : "<p>Get the last puzzle right to win it.<br>Get it wrong and you leave with nothing.</p>"}</div></div>${f ? "" : clock(25)}`;
  }
  const why = { nophones: "Waiting for a phone to come back", back: "Picking up where you left off", user: "Take your time" }[S.paused];
  el.className = cls;
  el.innerHTML = h + (S.paused ? `<div id="pausedBox"><h2>Paused</h2><p>${why}</p><div><button type="button" class="go" data-cmd="resume" data-tvfirst>Carry on</button><button type="button" data-cmd="end">End game</button></div></div>` : "");
  count(); drawClock();
}
$("panel").addEventListener("click", e => { const b = e.target.closest("[data-cmd]"); if (b) { ac(); command(b.dataset.cmd); } });
let frontKey = "";
function drawFront() {
  const el = $("front"), key = S.gid + S.players.map(p => p.id + p.name).join();
  if (key !== frontKey) { frontKey = key; el.className = S.players.length > 8 ? "many" : ""; el.innerHTML = S.players.map(p => `<div class="seat">${fig(p)}<b>${esc(p.name)}</b><em></em></div>`).join(""); }
  const ph = S.phase, busy = ph === "q" || ph === "lock";
  el.classList.toggle("low", busy || ph === "answer");
  S.players.forEach((p, i) => {
    const s = el.children[i], em = s.querySelector("em"), out = p.st === "out" && !(show && show.out.has(p.id)), r = S.res && S.res[p.id]; let t, c = "";
    if (busy && S.passed[p.id]) { t = "Passed"; c = "ps"; }
    else if (busy && S.ans[p.id]) { t = "✓ Answered"; c = "ok"; }
    else if (!p.on) t = "Phone off";
    else if (busy) t = ph === "lock" ? "No answer" : "Thinking…";
    else if (ph === "decide" && p.st === "in") { t = S.dec[p.id] ? "✓ Decided" : "Deciding…"; c = S.dec[p.id] ? "ok" : ""; }
    else if (p.st === "took") t = money(SAFE);
    else if (out) t = `Out · ${p.right} right`;
    else { t = r && r.pass && ph === "lights" ? "Pass kept them in" : p.pass && S.step < PASS_UNTIL ? "Still in" : "Still in"; if (S.players.length > 6) t = "Still in"; }
    s.className = ["seat", out ? "out" : p.st === "took" ? "took" : "in", p.on ? "" : "off"].join(" ");
    if (em.textContent !== t) em.textContent = t; em.className = c;
  });
}
function drawFinal() {
  const e = S.end, won = e.win.map(byId).filter(Boolean), took = S.players.filter(p => p.st === "took"), best = e.best.map(byId).filter(Boolean), names = l => l.map(p => esc(p.name)).join(l.length === 2 ? " and " : ", ");
  const stars = won.length ? won : took.length ? took : best, lead = won.length ? (won.length > 1 ? "The last lights on!" : "The last light on!") : took.length ? "Home with the money" : best.length ? "Best of the Rest" : "Lights out for everyone";
  $("finalLead").textContent = lead;
  $("finalSub").textContent = won.length ? (won.length > 1 ? `They share the ${money(S.pot)} pot` : `Solved the 1% puzzle and won the whole pot`) : took.length ? "Nobody beat the 1% puzzle" : best.length ? (e.early ? "Most puzzles solved" : "Nobody's light lasted, but this is the most puzzles solved") : "Nobody solved a puzzle this time";
  $("champs").innerHTML = stars.slice(0, 6).map(p => `<div class="champ">${fig(p)}<b>${esc(p.name)}</b><small>${won.length ? money(e.share) : took.length ? money(SAFE) : p.right + " right"}</small></div>`).join("");
  $("bor").style.display = stars !== best && best.length ? "" : "none"; $("bor").innerHTML = `<b>Best of the Rest:</b> ${names(best)}, with ${best[0] ? best[0].right : 0} right`;
  $("table").style.setProperty("--cols", S.players.length > 6 ? 3 : 2);
  $("table").innerHTML = S.players.length > 1 ? S.players.slice().sort((a, b) => b.right - a.right).map(p => `<div style="--c:${p.col}"><span>${esc(p.name)}</span><span>${p.right} right</span></div>`).join("") : "";
}
function confetti(n) {
  if (calm) return;
  const cols = ["#ffc961", "#fff0c9", "#3df59a", "#ff3d4a", "#6fb3ff"];
  for (let i = 0; i < n; i++) { const d = document.createElement("i"); d.className = "conf"; d.style.left = Math.random() * 100 + "vw"; d.style.background = cols[i % cols.length]; d.style.animationDuration = 2.4 + Math.random() * 2.4 + "s"; d.style.animationDelay = Math.random() * .8 + "s"; document.body.appendChild(d); setTimeout(() => d.remove(), 6200); }
}
function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2800); }

/* ================= TV buttons ================= */
const openOv = id => { $(id).classList.add("on"); TVNav.autofocus($(id)); }, closeOv = id => { $(id).classList.remove("on"); if (S.screen === "game") TVNav.autofocus($(S.paused ? "panel" : "host")); };
$("players").onclick = e => { const b = e.target.closest("[data-kick]"); if (b) kick(b.dataset.kick); };
$("startBtn").onclick = () => { ac(); startGame(); };
$("newRoomBtn").onclick = () => { S.players = []; S.captain = null; S.kicked = []; room.newRoom(); drawJoin(); sync(); };
$("hPause").onclick = () => command(S.paused ? "resume" : "pause");
$("hNext").onclick = () => command("next");
let ovPaused = false;
const hold = () => { ovPaused = !S.paused; if (ovPaused) setPaused("user"); }, release = () => { if (ovPaused) setPaused(false); ovPaused = false; };
function menu() { hold(); $("mSkip").disabled = !["q", "lock"].includes(S.phase); menuPlayers(); openOv("menuOv"); }
function closeMenu() { closeOv("menuOv"); release(); }
const menuPlayers = () => { $("mPlayers").innerHTML = S.players.map(p => `<div class="prow"><span>${esc(p.name)} · ${p.st === "in" ? "in" : p.st === "took" ? "took the money" : "out"}${p.on ? "" : " · phone offline"}</span>${p.st === "out" ? `<button type="button" data-back="${esc(p.id)}">Put back in</button>` : ""}<button type="button" data-kick="${esc(p.id)}">Remove</button></div>`).join(""); };
$("hMenu").onclick = menu; $("mClose").onclick = closeMenu;
$("mPlayers").onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.back) putBack(b.dataset.back); else kick(b.dataset.kick); if (S.screen !== "game") closeOv("menuOv"); else menuPlayers(); };
$("mSkip").onclick = () => { closeMenu(); command("skip"); };
$("mEnd").onclick = () => { closeOv("menuOv"); ovPaused = false; finish(true); };
$("mQuit").onclick = () => { closeOv("menuOv"); ovPaused = false; toLobby(); };
$("mQr").onclick = () => { closeOv("menuOv"); room.qr($("qr2")); $("qrTxt").textContent = `${room.text()} · code ${room.code}`; openOv("qrOv"); };
$("qrClose").onclick = () => { closeOv("qrOv"); release(); };
$("hFlag").onclick = () => { if (!S.q) return; hold(); $("flagQ").textContent = S.q.q; openOv("flagOv"); };
const closeFlag = () => { closeOv("flagOv"); release(); };
$("flagCancel").onclick = closeFlag;
$("flagYes").onclick = () => { const live = ["q", "lock"].includes(S.phase); LightPuzzles.flag(S.q.id); closeFlag(); if (live) swapPuzzle(); else toast("Flagged. It won't come up again on this device."); };
$("againBtn").onclick = () => { ac(); startGame(); };
$("lobbyBtn").onclick = toLobby;
addEventListener("tvback", e => {
  if ($("menuOv").classList.contains("on")) closeMenu(); else if ($("flagOv").classList.contains("on")) closeFlag(); else if ($("qrOv").classList.contains("on")) $("qrClose").click(); else if (S.screen === "game") menu(); else return;
  e.preventDefault();
});
addEventListener("keydown", e => {
  if (S.screen !== "game" || document.querySelector(".ov.on")) return;
  const k = e.key.toLowerCase();
  if (k === "p") command(S.paused ? "resume" : "pause"); else if (k === "n") command("next"); else if (k === "m") menu();
});

/* ================= keep awake, start ================= */
let wake = null;
async function keepAwake() { try { if (navigator.wakeLock && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } } catch (_) {} }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S && S.screen === "game") keepAwake(); });
$("bigLogo").innerHTML = $("smallLogo").innerHTML = A.logo();
S = fresh();
const old = store(SAVE);
// A game that was left part way through comes back paused, behind the "Carry on or start fresh?" question.
// The lobby keeps its players after a refresh, and so does the winner's screen.
const recent = old && Date.now() - (old.at || 0) < 6 * 3600e3;
if (old && old.v === 1 && (old.screen === "game" || (recent && (old.screen === "lobby" || PRResume.reloaded)))) {
  S = old; S.players.forEach(p => p.on = false);
  if (S.screen === "game") S.paused = "back";
} else if (old) save(); // a finished game is done with
LightPuzzles.load().then(() => { ready = true; }).catch(() => {});
soundLabel(); draw(); soundNote();
room = PR.host({ key: "light", onMessage: onPhone, peek: () => S, onStatus: setNet, onReady: () => { drawJoin(); publish(); } });
drawJoin(); TVNav.autofocus();
if (S.screen === "game") PRResume.ask({ where: S.qn ? `question ${S.qn}` : "", who: S.players.map(p => p.name), at: old.at,
  look: { bg: "#07090b", card: "#141a20", ink: "#f6f1e6", go: "#ffc961", goInk: "#14171c", font: "Lexend,system-ui,sans-serif" },
  watch: () => [S.gid, S.screen, S.phase, S.paused],
  carry() { ac(); keepAwake(); if (S.paused) command("resume"); }, fresh() { ac(); toLobby(); } });
window.__light = { get S() { return S; }, command, setRem: n => { S.rem = n; }, enter, draw, sync }; // for tests
}
