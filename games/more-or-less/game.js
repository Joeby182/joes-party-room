/* More or Less, the TV side. The TV runs the whole game on timers; phones only send taps.
   Every step is a phase with a clock (see PHASES). When the clock runs out, advance() moves on, so
   pausing and picking up after a refresh work the same way everywhere. */
{
const $ = id => document.getElementById(id);
const esc = PR.esc, A = MoreArt, F = MoreFacts;
const LIVES = 3, MAXP = 12, MAXQ = 30, HARDER = 6;
const SAVE = "moreless.game", PREF = "moreless.prefs", USED = "moreless.used";
const COLS = ["#e0344b", "#2673e6", "#d98a00", "#12996b", "#8e4be0", "#f0641e", "#0a9bb8", "#dd4aa0", "#5f961a", "#96603a", "#5a68dc", "#738096"];
// How long each phase lasts, in ms.
const PHASES = { intro: 14000, first: 5500, ask: 15000, lock: 1800, spin: 3900, result: 5600, slide: 1150 };
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (_) { return null; } };
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; // only decoration checks this, never the game
const plural = (n, w, ws = w + "s") => `${n} ${n === 1 ? w : ws}`;

const prefs = Object.assign({ level: "family", sound: true }, store(PREF) || {});
if (!F.LEVELS[prefs.level]) prefs.level = "family";
let S = null, room = null, facts = null;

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
const run = (fs, step, dur, type, vol) => fs.forEach((f, i) => tone(f, i * step, dur, type, vol));
// Simple tones, only heard if a recording is missing or still loading.
const SFX = {
  join() { run([660, 990], .08, .14); }, tap() { tone(700, 0, .05); }, lock() { tone(520, 0, .08, "square", .06); }, tick() { tone(1200, 0, .05, "square", .05); },
  theme() { run([392, 523, 659, 784], .11, .25); }, roll() { for (let i = 0; i < 26; i++) tone(300 + i * 14, i * .1, .05, "square", .04); }, land() { tone(120, 0, .2, "triangle", .3); },
  more() { run([523, 659, 784, 1047], .08, .25); }, less() { run([784, 622, 494, 330], .08, .25); }, right() { run([784, 1175], .09, .25); }, life() { tone(400, 0, .35, "sawtooth", .08, 120); },
  out() { tone(300, 0, .8, "sawtooth", .1, 60); }, slide() { tone(200, 0, .3, "sawtooth", .04, 500); }, spare() { run([330, 440], .15, .3); }, harder() { run([330, 392, 494], .09, .2); },
  win() { run([523, 659, 784, 1047], .14, .5); }, laugh() {}, gasp() {}, clap() {}
};
const snd = PartyAudio.create({ pack: "moreless", ctx: ac, on: () => soundOn, synth: SFX, map: {
  join: "ml-join", tap: "tap", lock: "ml-lock", tick: "tick", theme: "ml-theme", roll: "ml-roll", land: "ml-land", more: "ml-more", less: "ml-less", right: "ml-right", life: "ml-life", out: "ml-out",
  slide: "ml-slide", spare: "ml-spare", harder: "ml-harder", win: ["ml-win", "cheer-big"], laugh: "laugh", gasp: "gasp", clap: "applause"
} });
function soundLabel() { const t = snd.label().replace("no announcer", "no host"); $("mSound").textContent = t; $("lSound").textContent = t; }
function cycleSound() { ac(); snd.cycle(v => { soundOn = v; prefs.sound = v; store(PREF, prefs); }); soundLabel(); SFX.tap(); }
$("mSound").onclick = cycleSound; $("lSound").onclick = cycleSound;
// Browsers keep a page silent until someone touches it.
function soundNote() { const blocked = soundOn && (!AC || AC.state !== "running"); if (S && S.screen === "lobby" && blocked) $("startNote").dataset.mute = "1"; else delete $("startNote").dataset.mute; if (S && S.screen === "lobby") lobbyNote(); }
["pointerdown", "keydown"].forEach(e => addEventListener(e, () => { ac(); setTimeout(soundNote, 300); }, { passive: true }));
// Sounds and cues that come a moment into a phase. Moving on, or pausing, drops the ones still waiting.
let later = [];
const soon = (fn, ms) => later.push(setTimeout(fn, ms));
const dropLater = () => { later.forEach(clearTimeout); later = []; };

/* The host's line and its words at the top of the screen, so the game reads the same with the sound off. */
let talkSeq = 0, offT = null;
function hushBubble() { talkSeq++; clearTimeout(offT); $("bubble").classList.add("off"); $("fbubble").classList.add("off"); }
function speak(cue, { p = 2, delay = 0, chance = 1 } = {}) {
  if (Math.random() > chance) return;
  const seq = ++talkSeq;
  soon(() => {
    if (seq !== talkSeq || !S || S.paused) return;
    const l = snd.line(cue); if (!l) return;
    const el = S.screen === "final" ? $("fbubble") : $("bubble");
    el.textContent = l.text; el.classList.remove("off");
    snd.say(cue, { p, n: l.n });
    clearTimeout(offT); offT = setTimeout(() => el.classList.add("off"), 2400 + l.text.length * 55);
  }, delay);
}

/* ================= state ================= */
function fresh(keep) {
  return { v: 1, gid: Math.random().toString(36).slice(2, 9), screen: "lobby", level: prefs.level, captain: keep ? keep.captain : null, kicked: keep ? keep.kicked : [],
    players: keep ? keep.players.map(p => newLife({ id: p.id, name: p.name, col: p.col, on: p.on })) : [],
    phase: "", rem: 0, total: 0, paused: false, a: null, b: null, qn: 0, ans: {}, res: null, spared: false, cats: [], solo: false, two: false, winners: [], best: [] };
}
// st: "in" still has lives, "out" has lost them, "late" joined too late to win. Everyone keeps guessing.
const newLife = p => Object.assign(p, { lives: LIVES, st: "in", right: 0, last: 0, miss: 0 });
const byId = id => S.players.find(p => p.id === id);
const alive = () => S.players.filter(p => p.st === "in");
function save() { S.at = Date.now(); store(SAVE, S); }
const card = f => f && { label: f.label, pic: f.pic, col: f.col };
function publish() {
  if (!room || !S) return;
  const known = S.phase === "result"; // the number stays secret until then
  room.send({
    game: "moreless", gid: S.gid, ts: Date.now(), screen: S.screen, level: S.level, captain: S.captain, kicked: S.kicked, full: S.players.length >= MAXP,
    players: S.players.map(p => ({ id: p.id, name: p.name, col: p.col, on: p.on, st: p.st, lives: p.lives, right: p.right, last: p.last })), lives: LIVES,
    phase: S.phase, paused: S.paused, rem: Math.max(0, Math.round(S.rem)), total: S.total, qn: S.qn, solo: S.solo,
    a: S.a && { ...card(S.a), num: F.digits(S.a, S.a.v), under: F.under(S.a) }, b: S.b && { ...card(S.b), ...(known ? { num: F.digits(S.b, S.b.v), under: F.under(S.b) } : {}) },
    answered: Object.keys(S.ans), res: known ? S.res : null, spared: known && S.spared, winners: S.winners, best: S.best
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
  const used = S.players.map(p => p.col);
  const p = newLife({ id: m.id, name: uniqueName(cleanName(m.name), m.id), col: COLS.find(c => !used.includes(c)) || COLS[0], on: true });
  // In the first few questions a latecomer still gets a full set of lives.
  if (S.screen === "game" && (S.qn > 3 || S.solo)) { p.st = "late"; p.lives = 0; }
  S.players.push(p); SFX.join();
  if (S.screen !== "lobby") toast(`${p.name} has joined${p.st === "late" ? ", playing for best of the rest" : ""}`);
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
    [S.ans, S.res || {}].forEach(o => { if (o[c.id]) { o[m.id] = o[c.id]; delete o[c.id]; } });
    [S.winners, S.best].forEach(l => { const i = l.indexOf(c.id); if (i >= 0) l[i] = m.id; });
    if (S.captain === c.id) S.captain = m.id;
    c.id = m.id; c.on = true;
  } else if (m.t === "bye") {
    if (!p) return;
    if (S.screen === "lobby") S.players = S.players.filter(x => x !== p); else p.on = false;
  } else if (m.t === "drop") { if (!p) return; p.on = false; }
  else if (m.t === "ans") {
    // Answers already on their way when the clock ran out still count.
    const open = S.phase === "ask" || (S.phase === "lock" && S.rem > PHASES.lock - 800);
    if (!p || S.paused || !open || m.n !== S.qn || S.ans[p.id] || !["more", "less"].includes(m.d)) return;
    S.ans[p.id] = m.d; SFX.lock(); hurry();
  } else if (m.t === "cap") { fixCaptain(); if (m.id === S.captain) command(m.a, m); return; }
  else return;
  fixCaptain();
  if (S.paused === "nophones" && S.players.some(x => x.on)) setPaused(false);
  else if (m.t === "drop" || m.t === "bye") hurry();
  sync();
}
// Once everyone with a phone on has answered, don't make them wait for the clock.
function hurry() {
  if (S.screen !== "game" || S.phase !== "ask") return;
  const live = S.players.filter(p => p.on);
  if (live.length && live.every(p => S.ans[p.id])) S.rem = Math.min(S.rem, 500);
}
// Buttons on the captain's phone and on the TV both come through here.
function command(a, m = {}) {
  if (S.screen === "lobby") {
    if (a === "level" && F.LEVELS[m.level]) { S.level = prefs.level = m.level; store(PREF, prefs); sync(); }
    else if (a === "start") startGame();
  } else if (S.screen === "game") {
    if (a === "pause") setPaused("user");
    else if (a === "resume") setPaused(false);
    else if (a === "next") { if (S.paused) setPaused(false); S.rem = Math.min(S.rem, 100); }
    else if (a === "skip") swap();
    else if (a === "end") finish();
  } else if (S.screen === "final") {
    if (a === "again") startGame();
    else if (a === "new") toLobby();
  }
}
function setPaused(v) {
  if (S.screen !== "game" || S.paused === v) return;
  S.paused = v;
  if (v) { dropLater(); snd.hush(); hushBubble(); snd.ambience(null); } else { lastT = performance.now(); beds(); }
  sync();
  TVNav.autofocus(v ? $("cover") : $("host"));
}
function kick(id) {
  S.players = S.players.filter(p => p.id !== id); S.kicked = S.kicked.concat(id).slice(-40); delete S.ans[id];
  fixCaptain(); hurry();
  if (!S.players.length && S.screen !== "lobby") { toLobby(); return; }
  sync();
}

/* ================= the game ================= */
const used = () => store(USED) || [];
function use(f) { let u = used().filter(x => x !== f.id).concat(f.id); if (u.length > facts.length * .8) u = u.slice(-Math.floor(facts.length * .4)); store(USED, u); }
const loadFacts = () => fetch("facts.txt", { cache: "no-cache" }).then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => { facts = F.parse(t); });
let starting = false;
async function startGame() {
  if (starting || !S.players.length || S.screen === "game") return;
  if (!facts) {
    starting = true;
    try { await loadFacts(); } catch (_) { toast("Couldn't load the numbers. Check the Wi-Fi and refresh the page."); return; } finally { starting = false; }
    if (!S.players.length || S.screen === "game") return;
  }
  const again = S.screen === "final";
  dropLater(); hushBubble(); S = fresh(S); S.screen = "game"; S.solo = S.players.length === 1;
  keepAwake(); SFX.theme();
  S.a = F.first(facts, S.level, used()); use(S.a); S.cats = [S.a.cat];
  if (again) { enter("first"); speak("first", { p: 3, delay: 500 }); }
  else { enter("intro"); speak("welcome", { p: 3, delay: 1500 }); introRules(); }
}
function introRules() { soon(() => speak("rules", { p: 3 }), 6800); }
function enter(phase, ms) {
  S.phase = phase; S.total = S.rem = ms || PHASES[phase]; lastT = performance.now(); lastSec = -1;
  beds(); sync();
  if (!S.paused) TVNav.autofocus($("host"));
}
const beds = () => snd.ambience(S.screen === "game" && ["ask", "lock"].includes(S.phase) ? S.two ? "ml-final" : "ml-think" : null);

function advance() {
  const ph = S.phase;
  dropLater();
  if (ph === "intro") { enter("first"); speak("first", { p: 3, delay: 300 }); }
  else if (ph === "first") nextQuestion();
  else if (ph === "ask") { enter("lock"); snd.hush(); hushBubble(); speak("reveal", { p: 2, delay: 200 }); }
  else if (ph === "lock") { enter("spin"); SFX.roll(); soon(() => SFX.land(), PHASES.spin - 250); }
  else if (ph === "spin") result();
  else if (ph === "result") { if (over()) finish(); else nextQuestion(); }
  else if (ph === "slide") ask();
}
const over = () => S.solo ? !alive().length : alive().length <= 1 || S.qn >= MAXQ;
function draw1() { const f = F.pick(facts, S.level, S.a, S.qn, used(), S.cats); use(f); S.cats.push(f.cat); return f; }
function nextQuestion() {
  if (!S.players.some(p => p.on)) S.paused = "nophones";
  S.was = S.b ? S.a : null; if (S.b) S.a = S.b; // what was the answer is now the number to beat
  S.qn++; S.ans = {}; S.res = null; S.spared = false; S.b = draw1();
  enter("slide"); SFX.slide();
}
function ask() {
  S.was = null; enter("ask");
  if (S.qn === HARDER && S.level !== "fiendish") { SFX.harder(); speak("harder", { p: 2, delay: 700 }); }
  else if (!S.solo && alive().length === 2 && !S.two) { S.two = true; beds(); SFX.gasp(); speak("final", { p: 3, delay: 500 }); }
  else if (alive().some(p => p.lives === 1) && Math.random() < .22) speak("last-life", { p: 1, delay: 500 });
  else speak("ask", { p: 1, delay: 500, chance: S.qn < 3 ? 1 : .6 });
}
// Swap a dud question for another. Nobody gains or loses.
function swap() {
  if (S.screen !== "game" || !["ask", "lock"].includes(S.phase)) return;
  dropLater(); S.cats.pop(); S.b = draw1(); S.ans = {}; S.qn++;
  if (S.paused) S.paused = false;
  enter("ask"); toast("Here's a different one");
}
function result() {
  const dir = S.b.v > S.a.v ? "more" : "less", was = alive(), res = S.res = { dir, p: {} };
  let wrongIn = [], outs = [];
  S.players.forEach(p => {
    const pick = S.ans[p.id] || "", ok = pick === dir;
    if (ok) { p.right++; p.miss = 0; }
    // One question missed because a phone dropped off is forgiven, but only one in a row.
    const free = !ok && !pick && !p.on && !p.miss;
    if (!ok && !pick && !p.on) p.miss++;
    res.p[p.id] = { pick, ok, lost: false };
    if (p.st === "in" && !ok && !free) wrongIn.push(p);
  });
  const dead = wrongIn.filter(p => p.lives === 1);
  // If that would knock out everyone left, nobody loses anything and the game goes on.
  S.spared = !S.solo && was.length > 1 && dead.length === was.length;
  if (!S.spared) wrongIn.forEach(p => { p.lives--; res.p[p.id].lost = true; if (!p.lives) { p.st = "out"; p.last = S.qn; res.p[p.id].out = true; outs.push(p); } });
  was.forEach(p => { if (p.st === "in") p.last = S.qn; });
  const ends = over(), right = S.players.filter(p => res.p[p.id].ok).length, n = S.players.length;
  enter("result", ends ? 4600 : outs.length || S.spared ? 6400 : PHASES.result);
  SFX[dir](); speak(dir, { p: 3 });
  soon(() => {
    if (wrongIn.length && !S.spared) SFX.life(); else if (right) SFX.right();
    if (S.spared) SFX.spare(); else if (outs.length) soon(() => SFX.out(), 500);
    if (n > 1 && !right) SFX.laugh(); else if (n > 2 && right === n) SFX.clap();
  }, 1500);
  if (ends) return;
  const cue = S.spared ? "spared" : outs.length > 1 ? "outs" : outs.length ? "out" : n < 2 ? null : !right ? "nobody" : right === n ? "all" : n > 2 && right === 1 ? "lone" : n > 2 && right === n - 1 ? "one" : "some";
  if (cue) speak2(cue, 2100, S.spared || outs.length || !right ? 1 : cue === "some" ? .45 : .7);
}
// A second line in the same phase, after "It's more!" has been said.
function speak2(cue, ms, chance) { soon(() => speak(cue, { p: 3, chance }), ms); }
function finish() {
  const live = alive();
  dropLater(); S.screen = "final"; S.phase = ""; S.paused = false; hushBubble(); snd.ambience(null);
  const top = live.length ? Math.max(...live.map(p => p.lives)) : 0;
  let w = S.solo ? S.players.slice(0, 1) : live.filter(p => p.lives === top);
  // Still level after the last question: whoever got more right takes it.
  if (w.length > 1) { const r = Math.max(...w.map(p => p.right)); w = w.filter(p => p.right === r); }
  S.winners = w.map(p => p.id);
  const rest = S.players.filter(p => !S.winners.includes(p.id)), br = Math.max(0, ...rest.map(p => p.right));
  S.best = rest.length > 1 && br ? rest.filter(p => p.right === br).map(p => p.id) : [];
  sync();
  SFX.win(); confetti(150);
  speak(S.solo ? "solo" : S.winners.length === 1 ? "win" : "draw", { p: 3, delay: 1500 });
  if (!S.solo) speak2("scores", 7500, 1);
  TVNav.autofocus($("final"));
}
function toLobby() { dropLater(); snd.hush(); hushBubble(); S = fresh(S); S.players = S.players.filter(p => p.on); fixCaptain(); snd.ambience(null); sync(); TVNav.autofocus($("lobby")); }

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
    if (S.phase === "ask" && sec <= 5) SFX.tick();
    if (S.phase === "ask" && sec === 5) speak("hurry", { p: 2 });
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
const chip = p => `<span class="ini">${initial(p)}</span>`;
function draw() {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("on", s.id === S.screen));
  if (S.screen === "lobby") drawLobby(); else if (S.screen === "game") drawGame(); else drawFinal();
}
const seen = new Set();
function lobbyNote() {
  const cap = byId(S.captain);
  $("startNote").innerHTML = ($("startNote").dataset.mute ? "Tap the screen once for sound.<br>" : "") +
    (S.players.length ? `<b>${esc(cap ? cap.name : "")}</b> is the captain and can start the game from their phone.` : "One phone each, or one per team. The first to join is the captain.");
}
function drawLobby() {
  const n = S.players.length, ae = document.activeElement, had = ae && ae.dataset ? ae.dataset : {}, hk = had.kick, hl = had.level;
  $("pcount").textContent = n ? `${n} of ${MAXP}` : "";
  $("players").innerHTML = n ? S.players.map(p => `<div class="pl${p.on ? "" : " off"}" style="--c:${p.col}${seen.has(p.id) ? ";animation:none" : ""}">${chip(p)}<span><b>${esc(p.name)}</b>${!p.on ? "<small>Phone offline</small>" : p.id === S.captain ? "<small>Captain</small>" : ""}</span><button type="button" data-kick="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">×</button></div>`).join("")
    : `<div class="empty">Waiting for players<small>Point your phone camera at the code</small></div>`;
  $("players").className = n > 9 ? "many" : "";
  S.players.forEach(p => seen.add(p.id));
  $("mix").innerHTML = Object.entries(F.LEVELS).map(([k, m]) => `<button type="button" data-level="${k}" aria-pressed="${S.level === k}">${m.label}<small>${m.sub}</small></button>`).join("");
  $("startBtn").disabled = !n;
  lobbyNote();
  const back = hl ? document.querySelector(`[data-level="${hl}"]`) : hk ? document.querySelector("[data-kick]") : null;
  if (back) TVNav.focus(back);
}
function drawClock() {
  const c = $("clock"), on = S.screen === "game" && S.phase === "ask";
  c.classList.toggle("off", !on); if (!on) return;
  const left = Math.max(0, S.rem), low = left <= 5000;
  $("arc").setAttribute("stroke-dashoffset", (251.3 * (1 - left / (S.total || 1))).toFixed(1)); $("arc").setAttribute("stroke", low ? "#ff4b5c" : "#fff");
  const t = String(Math.ceil(left / 1000)); if ($("clockN").textContent !== t) $("clockN").textContent = t;
  c.classList.toggle("low", low);
}
// One half of the screen. mode: "num" shows the number, "ask" the two plates, "spin" an empty drum to roll.
function half(f, mode) {
  if (!f) return `<div class="half" style="--c:#262134"></div>`;
  return `<div class="half" data-m="${mode}" style="--c:${f.col}"><img class="pic" src="pics/${f.pic}.webp" alt=""><h2 class="${f.label.length > 38 ? "long" : ""}">${esc(f.label)}</h2>` +
    (mode === "ask" ? `<div class="plates"><div class="plate m">${A.arrow("more")}MORE</div><div class="plate l">${A.arrow("less")}LESS</div></div><div class="tally"></div>`
      : `${A.drum()}<div class="und">${mode === "num" ? esc(F.under(f)) : ""}</div>`) + `<div class="note">${mode === "num" && f === S.b && S.phase === "result" ? esc(f.note) : ""}</div></div>`;
}
function drawTally() {
  const el = $("track").querySelector(".tally"), said = d => Object.values(S.ans).filter(x => x === d).length;
  if (el) el.textContent = S.phase === "lock" && S.players.length > 1 ? `${plural(said("more"), "says", "say")} more, ${plural(said("less"), "says", "say")} less` : "";
}
let stageKey = "", stopRoll = null;
function drawGame() {
  $("cnt").innerHTML = S.qn ? `Number <b>${S.qn}</b>` : "";
  $("hPause").style.color = S.paused ? "var(--red)" : ""; $("hNext").disabled = !!S.paused;
  drawStage(); drawTally(); drawCover(); drawSlots(); drawClock();
}
function drawStage() {
  const ph = S.phase, key = [S.gid, S.qn, ph].join(), tr = $("track");
  if (key === stageKey) return; // answers coming in don't touch this, so nothing on it flickers
  stageKey = key;
  if (stopRoll) { stopRoll(); stopRoll = null; }
  if (ph === "intro") { tr.innerHTML = ""; $("verdict").className = ""; return; }
  tr.className = "";
  const put = (el, f) => { const d = el && el.querySelector(".drum"); if (d) A.set(d, F.digits(f, f.v), f.v, !Number.isInteger(f.v)); };
  if (ph === "first") tr.innerHTML = half(S.a, "num") + half(null) + half(null);
  else if (ph === "slide") tr.innerHTML = S.was ? half(S.was, "num") + half(S.a, "num") + half(S.b, "ask") : half(S.a, "num") + half(S.b, "ask") + half(null);
  else tr.innerHTML = half(S.a, "num") + half(S.b, ph === "ask" || ph === "lock" ? "ask" : ph === "spin" ? "spin" : "num");
  const h = tr.children;
  if (ph === "slide" && S.was) { put(h[0], S.was); put(h[1], S.a); void tr.offsetWidth; tr.className = "go"; }
  else put(h[0], S.a);
  if (ph === "slide" && !S.was) { h[1].style.transform = "translateX(100%)"; void h[1].offsetWidth; h[1].style.transition = "transform .9s cubic-bezier(.7,0,.18,1)"; h[1].style.transform = ""; }
  if (ph === "spin") { const d = h[1].querySelector(".drum"); A.set(d, F.digits(S.b, S.a.v), S.a.v, !Number.isInteger(S.b.v)); stopRoll = A.roll(d, S.b, S.a.v, Math.max(200, S.rem - 250)); }
  if (ph === "result") put(h[1], S.b);
  const v = $("verdict"); v.className = "";
  if (ph === "result") { v.innerHTML = A.arrow(S.res.dir) + S.res.dir.toUpperCase(); void v.offsetWidth; v.className = `${S.res.dir} on`; }
}
let coverKey = "";
function drawCover() {
  const key = S.paused ? "p" + S.paused : S.phase === "intro" ? "how" : "";
  if (key === coverKey) return; coverKey = key;
  $("cover").innerHTML = S.paused ? `<div class="full"><h2>Paused</h2><p>${S.paused === "nophones" ? "Waiting for a phone to come back" : S.paused === "back" ? "Picking up where you left off" : "Take your time"}</p><div class="r"><button type="button" class="go" data-cmd="resume" data-tvfirst>Carry on</button><button type="button" data-cmd="end">End game</button></div></div>`
    : S.phase === "intro" ? `<div class="full"><div class="how">
      <div style="--c:#0b77b3"><img src="pics/1f411.webp" alt=""><h3>See a number</h3><p>Then something new comes along.</p></div>
      <div style="--c:#cf2468"><div class="pp"><div class="plate m">${A.arrow("more")}MORE</div><div class="plate l">${A.arrow("less")}LESS</div></div><h3>More or less?</h3><p>Is its number bigger or smaller? Only the numbers count, not the units.</p></div>
      <div style="--c:#6a3bcb">${A.hearts(2, 3)}<h3>Three lives</h3><p>A wrong guess, or no guess, costs one. Last one standing wins.</p></div></div></div>` : "";
}
$("cover").addEventListener("click", e => { const b = e.target.closest("[data-cmd]"); if (b) { ac(); command(b.dataset.cmd); } });

let slotKey = "";
function drawSlots() {
  const el = $("slots"), key = S.gid + S.players.map(p => p.id + p.name).join(), ph = S.phase, many = S.players.length > 8;
  if (key !== slotKey) {
    slotKey = key; el.className = many ? "many" : "";
    el.innerHTML = S.players.map(p => `<div class="slot" style="--c:${p.col}"><div class="top">${chip(p)}<span class="nm">${esc(p.name)}</span></div><div class="mid"></div><em></em></div>`).join("");
  }
  S.players.forEach((p, i) => {
    const s = el.children[i], r = ph === "result" && S.res && S.res.p[p.id], dead = p.st !== "in" && !(r && r.out), tick = !!S.ans[p.id];
    const cls = ["slot", dead ? "dead" : "", p.on ? "" : "off", tick && (ph === "ask" || ph === "lock") ? "in" : "", r ? r.ok ? "ok" : "bad" : ""].filter(Boolean).join(" ");
    if (s.className !== cls) s.className = cls;
    const mid = dead ? `<span class="nm">${p.right} right</span>` : A.hearts(p.lives, LIVES), m = s.querySelector(".mid");
    if (m.dataset.h !== mid) { m.dataset.h = mid; m.innerHTML = mid; if (r && r.lost) m.querySelectorAll("svg")[p.lives]?.classList.add("pop"); }
    let t = "";
    if (r) t = r.pick ? A.arrow(r.pick) + (r.out ? "Out!" : many ? "" : r.pick === "more" ? "More" : "Less") : r.out ? "Out!" : many ? "None" : "No answer";
    else if (!p.on) t = many ? "Offline" : "Phone offline";
    else if (ph === "ask" || ph === "lock") t = tick ? "Locked in" : ph === "lock" ? "No answer" : "Thinking";
    else if (dead) t = p.st === "late" ? "Joined late" : "Still guessing";
    else if (p.lives === 1) t = "Last life";
    if (many) t = t.replace("Locked in", "In").replace("No answer", "None").replace("Thinking", "…").replace("Still guessing", "Out").replace("Joined late", "Late");
    const em = s.querySelector("em"); if (em.dataset.h !== t) { em.dataset.h = t; em.innerHTML = t; }
  });
}
function drawFinal() {
  const w = S.winners.map(byId).filter(Boolean), names = w.map(p => p.name).join(", ").replace(/, ([^,]*)$/, " and $1"), one = w.length === 1;
  $("final").style.setProperty("--c", one && !S.solo ? w[0].col : "#6a3bcb");
  $("champ").style.setProperty("--w", Math.max(5, ...names.split(/\s+/).map(x => x.length)) * (names.length > 34 ? 2.1 : names.length > 18 ? 1.5 : 1.12));
  $("champ").innerHTML = `<img src="pics/1f3c6.webp" alt=""><div><p>${S.solo ? "You got" : !w.length ? "Nobody left standing" : one ? "Last one standing" : "It's a draw between"}</p><h2>${S.solo && w[0] ? `${w[0].right} right` : esc(names) || "No winner"}</h2>${S.solo ? "" : one ? `<p>${w[0].right} right out of ${S.qn}, with ${w[0].lives ? plural(w[0].lives, "life", "lives") + " left" : "no lives left"}</p>` : ""}</div>`;
  const rest = S.players.filter(p => !S.winners.includes(p.id)).sort((a, b) => S.best.includes(b.id) - S.best.includes(a.id) || b.last - a.last || b.right - a.right);
  $("tbl").style.setProperty("--k", rest.length > 6 ? 3 : Math.min(2, rest.length) || 1);
  $("tbl").innerHTML = rest.map(p => `<div class="${S.best.includes(p.id) ? "rest" : ""}" style="--c:${p.col}">${chip(p)}<span>${esc(p.name)}</span><small>${S.best.includes(p.id) ? "Best of the rest, " : ""}${p.right} right</small></div>`).join("");
}
function confetti(n) {
  if (calm) return;
  const cols = ["#fff", "#ff4b5c", "#ffc53d", "#35d07f", "#2673e6"];
  for (let i = 0; i < n; i++) {
    const d = document.createElement("i"); d.className = "conf"; d.style.left = Math.random() * 100 + "vw"; d.style.background = cols[i % cols.length];
    d.style.animationDuration = 2.4 + Math.random() * 2.4 + "s"; d.style.animationDelay = Math.random() * .8 + "s";
    document.body.appendChild(d); setTimeout(() => d.remove(), 6200);
  }
}
function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2800); }

/* ================= TV buttons ================= */
const openOv = id => { $(id).classList.add("on"); TVNav.autofocus($(id)); }, closeOv = id => { $(id).classList.remove("on"); if (S.screen === "game") TVNav.autofocus($(S.paused ? "cover" : "host")); };
$("mix").onclick = e => { const b = e.target.closest("[data-level]"); if (b) { SFX.tap(); command("level", { level: b.dataset.level }); } };
$("players").onclick = e => { const b = e.target.closest("[data-kick]"); if (b) kick(b.dataset.kick); };
$("startBtn").onclick = () => { ac(); startGame(); };
$("newRoomBtn").onclick = () => { S.players = []; S.captain = null; S.kicked = []; room.newRoom(); drawJoin(); sync(); };
$("hPause").onclick = () => command(S.paused ? "resume" : "pause");
$("hNext").onclick = () => command("next");
let menuPaused = false;
function menu() {
  menuPaused = !S.paused; if (menuPaused) setPaused("user");
  $("mSkip").disabled = !["ask", "lock"].includes(S.phase); drawMenuPlayers(); openOv("menuOv");
}
function closeMenu() { closeOv("menuOv"); if (menuPaused) setPaused(false); menuPaused = false; }
const drawMenuPlayers = () => { $("mPlayers").innerHTML = S.players.map(p => `<div class="prow"><span>${esc(p.name)}, ${p.st === "in" ? plural(p.lives, "life", "lives") : "out"}${p.on ? "" : ", phone offline"}</span><button type="button" data-kick="${esc(p.id)}">Remove</button></div>`).join(""); };
$("hMenu").onclick = menu; $("mClose").onclick = closeMenu;
$("mPlayers").onclick = e => { const b = e.target.closest("[data-kick]"); if (!b) return; kick(b.dataset.kick); if (S.screen !== "game") closeOv("menuOv"); else drawMenuPlayers(); };
$("mSkip").onclick = () => { closeOv("menuOv"); menuPaused = false; command("skip"); };
$("mEnd").onclick = () => { closeOv("menuOv"); menuPaused = false; finish(); };
$("mQuit").onclick = () => { closeOv("menuOv"); menuPaused = false; toLobby(); };
$("mQr").onclick = () => { closeOv("menuOv"); room.qr($("qr2")); $("qrTxt").textContent = `${room.text()}, code ${room.code}`; openOv("qrOv"); };
$("qrClose").onclick = () => { closeOv("qrOv"); if (menuPaused) setPaused(false); menuPaused = false; };
$("againBtn").onclick = () => { ac(); startGame(); };
$("lobbyBtn").onclick = toLobby;
addEventListener("tvback", e => {
  if ($("menuOv").classList.contains("on")) closeMenu(); else if ($("qrOv").classList.contains("on")) $("qrClose").click(); else if (S.screen === "game") menu(); else return;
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
loadFacts().catch(() => {});
soundLabel(); draw(); soundNote();
room = PR.host({ key: "moreless", onMessage: onPhone, peek: () => S, onStatus: setNet, onReady: () => { drawJoin(); publish(); } });
drawJoin(); TVNav.autofocus();
if (S.screen === "game") PRResume.ask({ where: S.qn ? `question ${S.qn}` : "", who: S.players.map(p => p.name), at: old.at,
  look: { bg: "#16131f", card: "#262134", ink: "#fff", go: "#fff", goInk: "#16131f", font: 'Archivo,"Arial Black",system-ui,sans-serif' },
  watch: () => [S.gid, S.screen, S.phase, S.paused],
  carry() { ac(); keepAwake(); if (S.paused) command("resume"); }, fresh() { ac(); toLobby(); } });
window.__more = { get S() { return S; }, command, setRem: n => { S.rem = n; } }; // for tests
}
