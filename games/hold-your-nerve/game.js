/* Hold Your Nerve, the TV side. The TV runs the whole game on timers; phones only send taps.
   Every step of the game is a phase with a clock (see PHASES). When the clock runs out, advance()
   moves on, so pausing and picking up after a refresh work the same way everywhere. */
{
const $ = id => document.getElementById(id);
const esc = PR.esc, A = NerveArt;
const ROUNDS = 5, POINTS = [1, 2, 3, 5, 8], MAXP = 12;
const SAVE = "nerve.game", PREF = "nerve.prefs";
const LETTERS = "ABCD";
const COLS = ["#d62f4b", "#2f73dd", "#e0a018", "#159a6c", "#8d4fd1", "#ef7421", "#0fa3b8", "#e0529c", "#6f9c1f", "#8a5a3c", "#5f6fd6", "#7b8598"];
// How long each phase lasts, in ms.
const PHASES = { intro: 17000, round: 4200, q: 15000, lock: 1500, reveal: 4800, decide: 10000, fate: 3800, board: 9000 };
// Which questions sit on each step of the ladder: [ages, difficulties], easiest first.
const MIXES = {
  kids: { label: "Kids", sub: "Easy, for little ones", steps: [["k", 1], ["k", 1], ["kf", 1], ["f", 1], ["k", 2]] },
  family: { label: "Family", sub: "Something for everyone", steps: [["kf", 1], ["f", 1], ["f", 2], ["f", 2], ["a", 2]] },
  adults: { label: "Grown-ups", sub: "Gets properly hard", steps: [["f", 1], ["f", 2], ["a", 2], ["a", 3], ["a", 3]] },
  all: { label: "Everything", sub: "Kids' stuff to fiendish", steps: [["k", 1], ["f", 1], ["f", 2], ["a", 2], ["a", 3]] }
};
const potAt = r => POINTS.slice(0, r + 1).reduce((a, b) => a + b, 0);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pts = n => `${n} point${n === 1 ? "" : "s"}`;
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (_) { return null; } };
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; // only decoration checks this, never the game

const prefs = Object.assign({ mix: "family", sound: true }, store(PREF) || {});
if (!MIXES[prefs.mix]) prefs.mix = "family";
let S = null, room = null, bankReady = false;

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
  join() { run([660, 990], .08, .14); }, tap() { tone(700, 0, .05); }, tick() { tone(1200, 0, .05, "square", .05); },
  right() { run([784, 988, 1319], .09, .35); }, wrong() { tone(150, 0, .5, "sawtooth", .12, 100); }, cash() { run([1319, 1760], .08, .3); },
  drum() { for (let i = 0; i < 10; i++) tone(100, i * .07, .06, "triangle", .2); }, whoosh() { tone(900, 0, .4, "sawtooth", .05, 120); },
  start() { run([523, 659, 784, 1047], .11, .25); }, last() { tone(110, 0, 1.2, "sine", .25, 60); }, beat() { tone(60, 0, .2, "sine", .3); tone(55, .25, .25, "sine", .25); },
  top() { run([523, 659, 784, 1047, 1319], .1, .3); }, win() { run([523, 659, 784, 1047], .14, .5); }, gasp() {}, clap() {}
};
const snd = PartyAudio.create({ pack: "quizmaster", ctx: ac, on: () => soundOn, synth: SFX, map: {
  join: "join", tap: "tap", tick: "tick", right: "right", wrong: "wrong", cash: ["cash", "coins"], drum: "drumroll-short", whoosh: ["whoosh", "aww"],
  start: "fanfare", last: "low-hit", beat: "heartbeat", top: ["level-up", "cheer-big"], win: ["fanfare", "cheer-big"], gasp: "gasp", clap: "applause"
} });
function soundLabel() { const t = snd.label().replace("no announcer", "no quizmaster"); $("mSound").textContent = t; $("lSound").textContent = t; }
function cycleSound() { ac(); snd.cycle(v => { soundOn = v; prefs.sound = v; store(PREF, prefs); }); soundLabel(); SFX.tap(); }
$("mSound").onclick = cycleSound; $("lSound").onclick = cycleSound;
// Browsers keep a page silent until someone touches it.
function soundNote() { const blocked = soundOn && (!AC || AC.state !== "running"); if (S && S.screen === "lobby" && blocked) $("startNote").dataset.mute = "1"; else delete $("startNote").dataset.mute; if (S && S.screen === "lobby") lobbyNote(); }
["pointerdown", "keydown"].forEach(e => addEventListener(e, () => { ac(); setTimeout(soundNote, 300); }, { passive: true }));

/* The quizmaster: his line, the words in his speech bubble and his face all come from here, so the
   game reads the same with the sound off. */
let talkSeq = 0, offT = null, mouthT = null;
const MOOD = { welcome: "calm", intro: "calm", round: "calm", "last-round": "sly", "last-rung": "sly", question: "calm", sure: "sly", banked: "sly", brave: "wow", lost: "sour", wiped: "sour", wrong: "sour", nobody: "sour", top: "wow", right: "calm", all: "wow", scores: "calm", win: "wow", draw: "sour" };
const butlers = () => document.querySelectorAll(".butler");
const mood = m => butlers().forEach(b => b.dataset.mood = m);
function hushBubble() { talkSeq++; clearTimeout(offT); $("bubble").classList.add("off"); $("fbubble").classList.add("off"); butlers().forEach(b => b.classList.remove("talking")); }
function speak(cue, { p = 2, delay = 0, chance = 1, only } = {}) {
  if (Math.random() > chance) return;
  const seq = ++talkSeq;
  setTimeout(() => {
    if (seq !== talkSeq || !S || S.paused) return;
    let l = snd.line(cue); if (!l) return;
    for (let i = 0; only && !only.test(l.text) && i < 9; i++) l = snd.line(cue);
    mood(MOOD[cue] || "calm");
    const talk = ms => { butlers().forEach(b => b.classList.add("talking")); clearTimeout(mouthT); mouthT = setTimeout(() => butlers().forEach(b => b.classList.remove("talking")), ms); };
    const el = S.screen === "final" ? $("fbubble") : $("bubble");
    el.textContent = l.text; el.classList.remove("off");
    talk(500 + l.text.length * 45);
    snd.say(cue, { p, n: l.n, onStart: talk });
    clearTimeout(offT); offT = setTimeout(() => el.classList.add("off"), 2600 + l.text.length * 55);
  }, delay);
}

/* ================= state ================= */
function fresh(keep) {
  return { v: 1, gid: Math.random().toString(36).slice(2, 9), screen: "lobby", mix: prefs.mix, captain: keep ? keep.captain : null, kicked: keep ? keep.kicked : [],
    players: keep ? keep.players.map(p => ({ ...p, score: 0, st: "in", got: 0 })) : [],
    round: 0, rung: 0, phase: "", rem: 0, total: 0, paused: false, q: null, opts: [], correct: -1, qn: 0, ans: {}, dec: {}, res: null, asked: [], cats: [] };
}
const byId = id => S.players.find(p => p.id === id);
const alive = () => S.players.filter(p => p.st === "in");
function save() { S.at = Date.now(); store(SAVE, S); }
function publish() {
  if (!room || !S) return;
  const reveal = S.phase === "reveal", showQ = ["q", "lock", "reveal"].includes(S.phase);
  room.send({
    game: "nerve", gid: S.gid, ts: Date.now(), screen: S.screen, mix: S.mix, captain: S.captain, kicked: S.kicked, full: S.players.length >= MAXP,
    players: S.players.map(p => ({ id: p.id, name: p.name, col: p.col, score: p.score, on: p.on, st: p.st, got: p.got })),
    round: S.round, rounds: ROUNDS, rung: S.rung, points: POINTS, phase: S.phase, paused: S.paused, rem: Math.max(0, Math.round(S.rem)), total: S.total,
    q: S.q && showQ ? { n: S.qn, text: S.q.q, opts: S.opts } : null, qn: S.qn,
    answered: Object.keys(S.ans), decided: Object.keys(S.dec), choices: S.phase === "fate" ? S.dec : null,
    correct: reveal ? S.correct : -1, res: reveal ? S.res : null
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
  const p = { id: m.id, name: uniqueName(cleanName(m.name), m.id), col: COLS.find(c => !used.includes(c)) || COLS[0], score: 0, on: true, st: S.screen === "game" ? "wait" : "in", got: 0 };
  S.players.push(p);
  // Nobody has answered anything yet, so a latecomer can still play this round.
  if (S.screen === "game" && ["intro", "round"].includes(S.phase)) p.st = "in";
  SFX.join();
  if (S.screen !== "lobby") toast(`${p.name} has joined${p.st === "wait" ? ", in from the next round" : ""}`);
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
    [S.ans, S.dec, S.res || {}].forEach(o => { if (o[c.id]) { o[m.id] = o[c.id]; delete o[c.id]; } });
    if (S.captain === c.id) S.captain = m.id;
    c.id = m.id; c.on = true;
  } else if (m.t === "bye") {
    if (!p) return;
    if (S.screen === "lobby") S.players = S.players.filter(x => x !== p); else p.on = false;
  } else if (m.t === "drop") { if (!p) return; p.on = false; }
  else if (m.t === "ans") {
    // Answers already on their way when the clock ran out still count.
    const open = S.phase === "q" || (S.phase === "lock" && S.rem > 500);
    if (!p || p.st !== "in" || S.paused || !open || m.n !== S.qn || S.ans[p.id] || !(m.o >= 0 && m.o < 4)) return;
    S.ans[p.id] = { o: m.o | 0 }; SFX.tap(); hurry();
  } else if (m.t === "dec") {
    if (!p || p.st !== "in" || S.paused || S.phase !== "decide" || m.n !== S.qn || S.dec[p.id] || !["bank", "go"].includes(m.d)) return;
    S.dec[p.id] = m.d; SFX.tap(); hurry();
  } else if (m.t === "cap") { fixCaptain(); if (m.id === S.captain) command(m.a, m); return; }
  else return;
  fixCaptain();
  if (S.paused === "nophones" && S.players.some(x => x.on)) setPaused(false);
  else if (m.t === "drop" || m.t === "bye") hurry();
  sync();
}
// Once everyone who can answer has, don't make them wait for the clock.
function hurry() {
  const done = S.phase === "q" ? S.ans : S.phase === "decide" ? S.dec : null;
  if (!done || S.screen !== "game") return;
  const live = alive().filter(p => p.on);
  if (live.length && live.every(p => done[p.id])) S.rem = Math.min(S.rem, 700);
}
// Buttons on the captain's phone and on the TV both come through here.
function command(a, m = {}) {
  if (S.screen === "lobby") {
    if (a === "mix" && MIXES[m.mix]) { S.mix = prefs.mix = m.mix; store(PREF, prefs); sync(); }
    else if (a === "start") startGame();
  } else if (S.screen === "game") {
    if (a === "pause") setPaused("user");
    else if (a === "resume") setPaused(false);
    else if (a === "next" && !["q", "lock", "decide"].includes(S.phase)) { if (S.paused) setPaused(false); S.rem = 0; }
    else if (a === "next") { if (!S.paused) S.rem = Math.min(S.rem, 300); }
    else if (a === "skip") swapQuestion();
    else if (a === "end") finish();
  } else if (S.screen === "final") {
    if (a === "again") startGame();
    else if (a === "new") toLobby();
  }
}
function setPaused(v) {
  if (S.screen !== "game" || S.paused === v) return;
  S.paused = v;
  if (v) { snd.hush(); hushBubble(); snd.ambience(null); } else { lastT = performance.now(); beds(); }
  sync();
  if (v) TVNav.autofocus($("main"));
}
function kick(id) {
  S.players = S.players.filter(p => p.id !== id); S.kicked = S.kicked.concat(id).slice(-40);
  [S.ans, S.dec].forEach(o => delete o[id]);
  fixCaptain(); hurry();
  if (!S.players.length && S.screen !== "lobby") { toLobby(); return; }
  sync();
}

/* ================= the game ================= */
let starting = false;
async function startGame() {
  if (starting || !S.players.length || S.screen === "game") return;
  if (!bankReady) {
    starting = true;
    try { await QBank.load(); bankReady = true; } catch (_) { toast("Couldn't load the questions. Check the Wi-Fi and refresh the page."); return; } finally { starting = false; }
    if (!S.players.length || S.screen === "game") return;
  }
  const { asked } = S;
  S = fresh(S); S.asked = asked; S.screen = "game";
  keepAwake(); SFX.start(); enter("intro");
  speak("welcome", { p: 3, delay: 1200 });
  setTimeout(() => { if (S.phase === "intro") speak("intro", { p: 3 }); }, 7500);
}
function enter(phase, ms) {
  S.phase = phase; S.total = S.rem = ms || PHASES[phase]; lastT = performance.now(); lastSec = -1;
  beds(); sync();
  if (S.paused) return;
  TVNav.autofocus($("host"));
}
// Background sound: a low pulse while a question is up.
const beds = () => snd.ambience(S.screen === "game" && S.phase === "q" ? "tension" : null);

function advance() {
  const ph = S.phase;
  if (ph === "intro") startRound();
  else if (ph === "round") ask();
  else if (ph === "q") { S.res = null; enter("lock"); snd.hush(); hushBubble(); SFX.drum(); }
  else if (ph === "lock") reveal();
  else if (ph === "reveal") { if (!alive().length || S.rung === POINTS.length - 1) board(); else decide(); }
  else if (ph === "decide") fate();
  else if (ph === "fate") { if (alive().length) { S.rung++; ask(); } else board(); }
  else if (ph === "board") { if (S.round >= ROUNDS) finish(); else startRound(); }
}
function startRound() {
  S.round++; S.rung = 0; S.cats = []; S.q = null; S.ans = {}; S.dec = {}; S.res = null;
  S.players.forEach(p => { p.st = "in"; p.got = 0; });
  enter("round"); SFX.last();
  if (S.round > 1) speak(S.round === ROUNDS ? "last-round" : "round", { p: 3, delay: 500 });
}
function chooseQuestion() {
  const [ages, diff] = (MIXES[S.mix] || MIXES.family).steps[S.rung], f = { ages: [...ages], diffs: [diff] };
  let list = QBank.pick(8, { ...f, exclude: S.asked });
  if (!list.length) list = QBank.pick(8, f);
  // A different subject each time, where possible.
  return list.find(q => !S.cats.includes(q.c)) || list[0];
}
function ask() {
  if (!S.players.some(p => p.on)) S.paused = "nophones";
  const q = chooseQuestion(), { opts, correct } = QBank.options(q);
  S.q = { id: q.id, q: q.q, c: q.c }; S.opts = opts; S.correct = correct; S.qn++; S.cats.push(q.c);
  S.asked = S.asked.concat(q.id).slice(-600); QBank.markUsed(q.id);
  S.ans = {}; S.dec = {}; S.res = null;
  enter("q");
  if (S.rung === POINTS.length - 1) { SFX.last(); speak("last-rung", { p: 2, delay: 400 }); }
  else speak("question", { p: 1, delay: 300, chance: .4 });
}
// Swap a dud question for another from the same step. Nobody gains or loses.
function swapQuestion() {
  if (S.screen !== "game" || !["q", "lock"].includes(S.phase)) return;
  if (S.paused) setPaused(false);
  S.cats.pop(); ask(); toast("Here's a different question");
}
function reveal() {
  const was = alive(), pot = S.rung ? potAt(S.rung - 1) : 0;
  S.res = {};
  was.forEach(p => { const a = S.ans[p.id], ok = !!a && a.o === S.correct; S.res[p.id] = { o: a ? a.o : -1, ok, lost: ok ? 0 : pot }; });
  const right = was.filter(p => S.res[p.id].ok), wrong = was.filter(p => !S.res[p.id].ok), top = S.rung === POINTS.length - 1;
  wrong.forEach(p => { p.st = "out"; p.got = 0; });
  if (top) right.forEach(p => { p.st = "bank"; p.got = potAt(S.rung); p.score += p.got; }); // the top of the ladder banks itself
  enter("reveal", top || !right.length ? 6200 : PHASES.reveal);
  if (right.length) (top ? SFX.top : SFX.right)(); else SFX.wrong();
  if (wrong.length) setTimeout(() => SFX.whoosh(), 650);
  if (top && right.length) confetti(70);
  const cue = !right.length ? (pot ? (was.length > 1 ? "wiped" : "lost") : was.length > 1 ? "nobody" : "wrong")
    : top ? "top" : wrong.length ? (pot ? "lost" : "wrong") : was.length > 2 && Math.random() < .5 ? "all" : "right";
  speak(cue, { p: 2, delay: wrong.length ? 1300 : 900 });
}
function decide() { enter("decide"); SFX.beat(); speak("sure", { p: 3, delay: 500 }); }
function fate() {
  const pot = potAt(S.rung), live = alive();
  live.forEach(p => { if (!S.dec[p.id]) S.dec[p.id] = "bank"; }); // no tap keeps the points safe
  const banked = live.filter(p => S.dec[p.id] === "bank");
  banked.forEach(p => { p.st = "bank"; p.got = pot; p.score += pot; });
  enter("fate");
  if (banked.length) setTimeout(() => SFX.cash(), 450); else SFX.gasp();
  speak(banked.length ? "banked" : "brave", { p: 2, delay: 900 });
}
function board() {
  enter("board"); SFX.clap();
  if (S.round < ROUNDS) speak("scores", { p: 1, delay: 700, chance: .8 });
}
const ranking = () => S.players.slice().sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
function finish() {
  S.screen = "final"; S.phase = ""; S.paused = false; hushBubble(); snd.ambience(null); sync();
  const r = ranking(), top = r[0] ? r[0].score : 0, tie = r.filter(p => p.score === top).length > 1;
  if (top) { SFX.win(); confetti(150); }
  if (top) speak(tie ? "draw" : "win", { p: 3, delay: 1800, only: tie ? /tiresome/ : null }); else speak("nobody", { p: 3, delay: 800 });
  TVNav.autofocus($("final"));
}
function toLobby() { snd.hush(); hushBubble(); const { asked } = S; S = fresh(S); S.asked = asked; S.players = S.players.filter(p => p.on); fixCaptain(); snd.ambience(null); sync(); TVNav.autofocus($("lobby")); }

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
    if ((S.phase === "q" || S.phase === "decide") && sec <= 3) SFX.tick();
    if (S.phase === "decide" && sec === 5) SFX.beat();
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
function draw() {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("on", s.id === S.screen));
  if (S.screen === "lobby") drawLobby(); else if (S.screen === "game") drawGame(); else drawFinal();
}
const seen = new Set();
function lobbyNote() {
  const cap = byId(S.captain);
  $("startNote").innerHTML = ($("startNote").dataset.mute ? "🔇 Tap the screen once for sound.<br>" : "") +
    (S.players.length ? `<b>${esc(cap ? cap.name : "")}</b> is the captain and can start the show from their phone.` : "One phone each, or one per team. The first to join is the captain.");
}
function drawLobby() {
  const n = S.players.length, ae = document.activeElement, had = ae && ae.dataset ? ae.dataset : {}, hk = had.kick, hm = had.mix;
  $("pcount").textContent = n ? `${n} of ${MAXP}` : "";
  $("players").className = n > 8 ? "many" : "";
  $("players").innerHTML = n ? S.players.map(p => `<div class="pl${p.on ? "" : " off"}"${seen.has(p.id) ? ' style="animation:none"' : ""}>${A.pawn(p.col, initial(p))}<b>${esc(p.name)}</b><small>${p.on ? p.id === S.captain ? "★ Captain" : "&nbsp;" : "Phone offline"}</small><button type="button" data-kick="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">×</button></div>`).join("")
    : `<div class="empty">Waiting for contestants<small>Point your phone camera at the code</small></div>`;
  S.players.forEach(p => seen.add(p.id));
  $("mix").innerHTML = Object.entries(MIXES).map(([k, m]) => `<button type="button" data-mix="${k}" aria-pressed="${S.mix === k}">${m.label}<small>${m.sub}</small></button>`).join("");
  $("startBtn").disabled = !n;
  lobbyNote();
  const back = hm ? document.querySelector(`[data-mix="${hm}"]`) : hk ? document.querySelector("[data-kick]") : null;
  if (back) TVNav.focus(back);
}
const clockHTML = ink => `<div class="clock" id="clock"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#0d1531"/><circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="9"/><circle id="arc" cx="50" cy="50" r="40" fill="none" stroke="#ffdf96" stroke-width="9" stroke-dasharray="251.3"/></svg><b id="clockN"></b></div>`;
function drawClock() {
  const c = $("clock"); if (!c) return;
  const left = S.phase === "lock" ? 0 : Math.max(0, S.rem), low = left <= 5000;
  $("arc").setAttribute("stroke-dashoffset", (251.3 * (1 - left / (S.total || 1))).toFixed(1)); $("arc").setAttribute("stroke", low ? "#ff5b72" : "#ffdf96");
  const t = String(Math.ceil(left / 1000)); if ($("clockN").textContent !== t) $("clockN").textContent = t;
  c.classList.toggle("low", low);
}
let mainKey = "";
function drawGame() {
  $("roundTxt").textContent = S.round ? `Round ${S.round} of ${ROUNDS}` : "How to play";
  $("pips").innerHTML = Array.from({ length: ROUNDS }, (_, i) => `<i class="${i + 1 < S.round ? "done" : i + 1 === S.round ? "now" : ""}"></i>`).join("");
  $("hPause").style.color = S.paused ? "var(--gold)" : ""; $("hFlag").disabled = !S.q; $("hNext").disabled = !!S.paused;
  drawLadder(); drawMain(); drawSlots();
}
function drawLadder() {
  const live = ["q", "lock", "reveal", "decide", "fate"].includes(S.phase);
  const passed = S.phase === "decide" || S.phase === "fate" || (S.phase === "reveal" && Object.values(S.res || {}).some(r => r.ok)) ? S.rung : S.rung - 1;
  const pot = live && passed >= 0 ? potAt(passed) : 0;
  $("ladder").innerHTML = POINTS.map((p, i) => `<div class="rung ${!live ? "" : i <= passed ? "done" : i === S.rung ? "now" : ""}">${p}<small>${p === 1 ? "point" : "points"}</small></div>`).reverse().join("") + `<div class="pot">At stake<b>${pot}</b></div>`;
}
const nameList = l => `<div class="names${l.length > 5 ? " many" : ""}">${l.map(p => `<span style="--c:${p.col}">${esc(p.name)}</span>`).join("")}</div>`;
function drawMain() {
  const ph = S.phase, el = $("main"), key = [S.gid, S.round, S.qn, ph].join();
  const fresh = key !== mainKey; mainKey = key;
  let h = "";
  if (ph === "intro") h = `<div class="steps3">
      <div class="frame step">${A.stairs()}<h3>Climb</h3><p>Five questions, each one harder and worth more. Answer on your phone.</p></div>
      <div class="frame step">${A.vault().replace('class="vault', 'class="open vault')}<h3>Bank</h3><p>Got it right? Bank your points and they're safe, but you sit out the round.</p></div>
      <div class="frame step">${A.pawn("#d62f4b", "!")}<h3>Or risk it</h3><p>Keep going for more. One wrong answer and you lose everything not banked.</p></div></div>`;
  else if (ph === "round") h = `<div class="frame plate"><h2>${S.round === ROUNDS ? "Final round" : "Round " + S.round}</h2><p>${S.round === 1 ? "Up to 19 points if you make it to the top" : "Everybody's back in"}</p></div>`;
  else if (ph === "q" || ph === "lock" || ph === "reveal") {
    const rev = ph === "reveal", worth = POINTS[S.rung];
    h = `<div class="qcard"><div class="meta">For ${pts(worth)} · ${esc(S.q.c)}</div><div class="qt${S.q.q.length > 78 ? " long" : ""}">${esc(S.q.q)}</div>${rev ? "" : clockHTML()}</div>
      <div class="opts">${S.opts.map((o, i) => `<div class="opt${o.length > 28 ? " lg" : ""}${rev ? i === S.correct ? " yes" : " no" : ""}"><i>${LETTERS[i]}</i><span>${esc(o)}</span>${rev ? `<div class="pickers">${S.players.filter(p => S.res[p.id] && S.res[p.id].o === i).map(p => `<u style="--c:${p.col}">${initial(p)}</u>`).join("")}</div>` : ""}</div>`).join("")}</div>`;
  } else if (ph === "decide" || ph === "fate") {
    const pot = potAt(S.rung), next = POINTS[S.rung + 1], f = ph === "fate";
    const b = S.players.filter(p => S.dec[p.id] === "bank"), g = S.players.filter(p => S.dec[p.id] === "go");
    h = `<div class="choice"><div class="frame side b">${A.vault()}<h2>${f ? b.length ? "Banked" : "Nobody banked" : "Bank"}</h2>${f ? b.length ? `<p>${pts(pot)} each, safe</p>` + nameList(b) : "" : `<p>Keep your ${pts(pot)}<br>and sit out the round</p>`}</div>
      <div class="frame side g">${A.stairs()}<h2>${f ? g.length ? "Going on" : "Nobody risked it" : "Keep going"}</h2>${f ? g.length ? `<p>${pts(pot)} at risk</p>` + nameList(g) : "" : `<p>Next one is worth ${next} more.<br>Get it wrong and lose the lot.</p>`}</div>${f ? "" : clockHTML()}</div>`;
  } else if (ph === "board") {
    const r = ranking(), rows = r.length > 6 ? Math.ceil(r.length / 2) : r.length; let place = 0, prev = null;
    h = `<div class="frame board"><h2>Scores after round ${S.round}</h2><div class="rows" style="--r:${rows}">${r.map((p, i) => { if (p.score !== prev) { place = i + 1; prev = p.score; } return `<div class="row${place === 1 && p.score ? " first" : ""}" style="--c:${p.col}"><em>${place}</em><span>${esc(p.name)}</span><small class="${p.got ? "" : "z"}">${p.got ? "+" + p.got : p.st === "out" ? "nothing" : ""}</small><b>${p.score}</b></div>`; }).join("")}</div></div>`;
  }
  // Mid-phase updates (someone answered) don't touch this panel, so nothing on it flickers.
  const pk = String(S.paused);
  if (fresh || el.dataset.p !== pk) {
    el.dataset.p = pk;
    el.innerHTML = h + (S.paused ? `<div id="pausedBox"><h2>Paused</h2><p>${S.paused === "nophones" ? "Waiting for a phone to come back" : esc(S.paused === "back" ? "Picking up where you left off" : "Take your time")}</p><div><button type="button" class="go" data-cmd="resume" data-tvfirst>Carry on</button><button type="button" data-cmd="end">End game</button></div></div>` : "");
    if (ph === "fate" && Object.values(S.dec).includes("bank")) setTimeout(() => el.querySelector(".vault")?.classList.add("open"), 60);
  }
  drawClock();
}
$("main").addEventListener("click", e => { const b = e.target.closest("[data-cmd]"); if (b) { ac(); command(b.dataset.cmd); } });

let slotKey = "";
function drawSlots() {
  const el = $("slots"), key = S.gid + S.players.map(p => p.id + p.name).join();
  if (key !== slotKey) {
    slotKey = key; el.className = (S.players.length > 8 ? "many " : "") + (S.players.some(p => p.name.length > (S.players.length > 8 ? 6 : 11)) ? "two" : "");
    el.innerHTML = S.players.map(p => `<div class="slot"><div class="box"><div class="spot"></div><div class="hole"></div><div class="fig">${A.pawn(p.col, initial(p))}</div>${A.coins(4)}</div><b><span>${esc(p.name)}</span></b><em></em></div>`).join("");
  }
  const ph = S.phase, pot = S.rung ? potAt(S.rung - 1) : 0, many = S.players.length > 8;
  S.players.forEach((p, i) => {
    const s = el.children[i], r = S.res && S.res[p.id], em = s.querySelector("em");
    let t = "", ok = false;
    if (!p.on) t = p.st === "bank" ? `Banked ${p.got}` : "Phone off";
    else if (p.st === "bank") t = `Banked ${p.got}`;
    else if (p.st === "out") t = r && ph === "reveal" && r.lost ? `Lost ${r.lost}` : "Out";
    else if (p.st === "wait") t = "Next round";
    else if (ph === "q" || ph === "lock") { ok = !!S.ans[p.id]; t = ok ? "✓ Locked in" : ph === "lock" ? "No answer" : pot ? `${pot} at stake` : "Thinking"; }
    else if (ph === "reveal") { ok = true; t = "✓ Right"; }
    else if (ph === "decide") { ok = !!S.dec[p.id]; t = ok ? "✓ Decided" : "Deciding"; }
    else if (ph === "fate") t = "Still in";
    else t = `${p.score} pt${p.score === 1 ? "" : "s"}`;
    if (ph === "board") t = `${p.score} pt${p.score === 1 ? "" : "s"}`;
    if (many) t = t.replace("✓ Right", "✓").replace(/Banked (\d+)/, "$1 safe").replace("✓ Locked in", "✓ In").replace("✓ Decided", "✓ In").replace(/Thinking|Deciding|\d+ at stake/, "…").replace("No answer", "None").replace("Phone off", "Offline").replace("Next round", "Next");
    const cls = ["slot", p.st, p.on ? "" : "off", ph === "reveal" && p.st === "in" ? "hop" : ""].filter(Boolean).join(" ");
    if (s.className !== cls) s.className = cls;
    if (em.textContent !== t) em.textContent = t;
    em.className = ok ? "ok" : "";
  });
}
const longest = n => Math.max(...(n.match(/[^\s-]+-?/g) || [""]).map(w => w.length)); // the longest bit of a name that can't wrap
function drawFinal() {
  const r = ranking(), top = r[0] ? r[0].score : 0, champs = top ? r.filter(p => p.score === top) : [];
  $("finalLead").textContent = !top ? "Nobody scored a single point" : champs.length > 1 ? "It's a tie at the top" : "Tonight's winner";
  const place = p => 1 + r.filter(x => x.score > p.score).length;
  // Everyone tied for first stands on the top step, up to three.
  const three = top ? r.slice(0, 3) : [];
  const order = three.length === 3 ? [three[1], three[0], three[2]] : three.length === 2 ? [three[0], three[1]] : three;
  const H = { 1: "8.5rem", 2: "6.8rem", 3: "5.2rem" };
  $("podium").className = "podium" + (champs.length > 1 ? " tie" : "");
  $("podium").innerHTML = A.butler() + order.map(p => { const n = place(p); return `<div class="pod p${n}">${n === 1 && champs.length === 1 ? `<img class="trophy" src="../../live/trophy.svg" alt="">` : ""}${A.pawn(p.col, initial(p))}<div class="who" style="--w:${longest(p.name)}">${esc(p.name)}</div><div class="blk" style="--h:${H[n]}"><b>${p.score}</b>${p.score === 1 ? "point" : "points"}</div></div>`; }).join("");
  $("rest").innerHTML = r.slice(three.length).map(p => `<span style="--c:${p.col}">${place(p)}. ${esc(p.name)}<b>${p.score}</b></span>`).join("");
}
function confetti(n) {
  if (calm) return;
  const cols = ["#ffdf96", "#e0ac50", "#c4213a", "#fbf4e2", "#2f73dd"];
  for (let i = 0; i < n; i++) {
    const d = document.createElement("i"); d.className = "conf"; d.style.left = Math.random() * 100 + "vw"; d.style.background = cols[i % cols.length];
    d.style.animationDuration = 2.4 + Math.random() * 2.4 + "s"; d.style.animationDelay = Math.random() * .8 + "s";
    document.body.appendChild(d); setTimeout(() => d.remove(), 6200);
  }
}
function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2800); }

/* ================= TV buttons ================= */
const openOv = id => { $(id).classList.add("on"); TVNav.autofocus($(id)); }, closeOv = id => { $(id).classList.remove("on"); if (S.screen === "game") TVNav.autofocus($(S.paused ? "main" : "host")); };
$("mix").onclick = e => { const b = e.target.closest("[data-mix]"); if (b) { SFX.tap(); command("mix", { mix: b.dataset.mix }); } };
$("players").onclick = e => { const b = e.target.closest("[data-kick]"); if (b) kick(b.dataset.kick); };
$("startBtn").onclick = () => { ac(); startGame(); };
$("newRoomBtn").onclick = () => { S.players = []; S.captain = null; S.kicked = []; room.newRoom(); drawJoin(); sync(); };
$("hPause").onclick = () => command(S.paused ? "resume" : "pause");
$("hNext").onclick = () => command("next");
let menuPaused = false;
function menu() {
  menuPaused = !S.paused; if (menuPaused) setPaused("user");
  $("mSkip").disabled = !["q", "lock"].includes(S.phase); drawMenuPlayers(); openOv("menuOv");
}
function closeMenu() { closeOv("menuOv"); if (menuPaused) setPaused(false); menuPaused = false; }
const drawMenuPlayers = () => { $("mPlayers").innerHTML = S.players.map(p => `<div class="prow"><span>${esc(p.name)} · ${p.score}${p.on ? "" : " · phone offline"}</span><button type="button" data-kick="${esc(p.id)}">Remove</button></div>`).join(""); };
$("hMenu").onclick = menu; $("mClose").onclick = closeMenu;
$("mPlayers").onclick = e => { const b = e.target.closest("[data-kick]"); if (!b) return; kick(b.dataset.kick); if (S.screen !== "game") closeOv("menuOv"); else drawMenuPlayers(); };
$("mSkip").onclick = () => { closeMenu(); command("skip"); };
$("mEnd").onclick = () => { closeOv("menuOv"); menuPaused = false; finish(); };
$("mQuit").onclick = () => { closeOv("menuOv"); menuPaused = false; toLobby(); };
$("mQr").onclick = () => { closeOv("menuOv"); room.qr($("qr2")); $("qrTxt").textContent = `${room.text()} · code ${room.code}`; openOv("qrOv"); };
$("qrClose").onclick = () => { closeOv("qrOv"); if (menuPaused) setPaused(false); menuPaused = false; };
let flagPaused = false;
$("hFlag").onclick = () => { if (!S.q) return; flagPaused = !S.paused; if (flagPaused) setPaused("user"); $("flagQ").textContent = S.q.q; openOv("flagOv"); };
const closeFlag = () => { closeOv("flagOv"); if (flagPaused) setPaused(false); flagPaused = false; };
$("flagCancel").onclick = closeFlag;
$("flagWhy").onclick = async e => {
  const b = e.target.closest("[data-r]"); if (!b) return;
  const live = ["q", "lock"].includes(S.phase); QBank.flag(S.q.id, b.dataset.r); closeFlag();
  if (live) swapQuestion(); else toast("Flagged. It won't come up again on this device.");
};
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

$("set").innerHTML = A.stage() + A.column().replace('class="column', 'class="column l') + A.column().replace('class="column', 'class="column r');
$("lobbyButler").innerHTML = A.butler(); $("gameButler").innerHTML = A.butler(); // one each: they share nothing, so hiding one is safe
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
QBank.load().then(() => { bankReady = true; }).catch(() => {});
soundLabel(); draw(); soundNote();
room = PR.host({ key: "nerve", onMessage: onPhone, peek: () => S, onStatus: setNet, onReady: () => { drawJoin(); publish(); } });
drawJoin(); TVNav.autofocus();
if (S.screen === "game") PRResume.ask({ where: S.round ? `round ${S.round} of ${ROUNDS}` : "", who: S.players.map(p => p.name), at: old.at,
  look: { bg: "#0a1024", card: "#16204a", ink: "#fff3cf", go: "#e0ac50", goInk: "#22160a", font: "Jost,system-ui,sans-serif" },
  watch: () => [S.gid, S.screen, S.phase, S.paused],
  carry() { ac(); keepAwake(); if (S.paused) command("resume"); }, fresh() { ac(); toLobby(); } });
window.__nerve = { get S() { return S; }, command, setRem: n => { S.rem = n; } }; // for tests
}
