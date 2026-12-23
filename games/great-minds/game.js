/* Great Minds, the TV side. The TV runs the whole game on timers; phones only send what was typed or tapped.
   Every step of the game is a phase with a clock (see PHASES). When the clock runs out, advance()
   moves on, so pausing and picking up after a refresh work the same way everywhere. */
{
const $ = id => document.getElementById(id);
const esc = PR.esc, A = MindsArt;
const ROUNDS = 10, MINP = 2, MAXP = 12, MAXLEN = 24, COLS = 24; // COLS: letters across the flip-board
const SAVE = "minds.game", PREF = "minds.prefs", USED = "minds.used";
const COLOURS = ["#e8503a", "#2f7fd6", "#e0a018", "#1f9a78", "#9a55cf", "#ef7f21", "#17a2b8", "#e0559a", "#77a022", "#a8683c", "#5f6fd6", "#8d97a3"];
// How long each phase lasts, in ms. reveal is worked out from how many answers there are.
const PHASES = { intro: 15000, round: 3400, q: 30000, lock: 2000, reveal: 0, check: 14000, scores: 7000 };
const FIRST = 1100, STEP = 2100, AFTER = 2600; // the reveal: first row, gap between rows, pause at the end
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pts = n => `${n} point${n === 1 ? "" : "s"}`;
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (_) { return null; } };
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; // only decoration checks this, never the game

const prefs = Object.assign({ sound: true }, store(PREF) || {});
let S = null, room = null, PROMPTS = null;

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
  flap() { tone(220, 0, .04, "square", .08); }, flaps() { for (let i = 0; i < 14; i++) tone(180 + (i % 3) * 40, i * .08, .04, "square", .06); },
  theme() { run([523, 659, 784, 1047], .11, .3); }, sting() { run([523, 784, 1047], .1, .25); }, ding() { run([1047, 1319], .08, .3); },
  stop() { tone(196, 0, .5, "sawtooth", .1); }, ooh() {}, aww() {}, laugh() {}, cheer() {}, clap() {},
  win() { run([523, 659, 784, 1047], .14, .5); }, dud() { run([311, 294, 277, 262], .28, .3, "sawtooth", .08); }, drum() { for (let i = 0; i < 10; i++) tone(100, i * .07, .06, "triangle", .2); }
};
const snd = PartyAudio.create({ pack: "host", ctx: ac, on: () => soundOn, synth: SFX, map: {
  join: "join", tap: "tap", tick: "tick", flap: "flap", flaps: "flap-run", theme: "disco-theme", sting: "disco-sting", ding: "right-soft", stop: "klaxon",
  ooh: "ooh", aww: "aww", laugh: "laugh", cheer: "cheer", clap: "applause", win: ["disco-theme", "cheer-big"], dud: "trombone", drum: "drumroll-short"
} });
function soundLabel() { const t = snd.label().replace("no announcer", "no host"); $("mSound").textContent = t; $("lSound").textContent = t; }
function cycleSound() { ac(); snd.cycle(v => { soundOn = v; prefs.sound = v; store(PREF, prefs); }); soundLabel(); SFX.tap(); }
$("mSound").onclick = cycleSound; $("lSound").onclick = cycleSound;
// Browsers keep a page silent until someone touches it.
let muted = false;
function soundNote() { muted = soundOn && (!AC || AC.state !== "running"); if (S && S.screen === "lobby") lobbyNote(); }
["pointerdown", "keydown"].forEach(e => addEventListener(e, () => { ac(); setTimeout(soundNote, 300); }, { passive: true }));

/* The host: his line, the words in his speech bubble and his face all come from here, so the game
   reads the same with the sound off. */
let talkSeq = 0, offT = null, mouthT = null;
const MOOD = { "minds-none": "oops", "minds-alone": "oops", nobody: "oops", "minds-all": "wow", "minds-match": "wow", win: "wow", "minds-win": "wow", final: "wow" };
const hosts = () => document.querySelectorAll(".host-m");
const mood = m => hosts().forEach(h => h.dataset.mood = m);
function hushBubble() { talkSeq++; clearTimeout(offT); $("bubble").classList.add("off"); hosts().forEach(h => h.classList.remove("talking")); }
function speak(cue, { p = 2, delay = 0, chance = 1, only } = {}) {
  if (Math.random() > chance) return;
  const seq = ++talkSeq;
  setTimeout(() => {
    if (seq !== talkSeq || !S || S.paused) return;
    let l = snd.line(cue); if (!l) return;
    for (let i = 0; only && !only.test(l.text) && i < 25; i++) l = snd.line(cue);
    mood(MOOD[cue] || "happy");
    const talk = ms => { hosts().forEach(h => h.classList.add("talking")); clearTimeout(mouthT); mouthT = setTimeout(() => hosts().forEach(h => h.classList.remove("talking")), ms); };
    const el = $("bubble"); el.textContent = l.text; el.classList.remove("off");
    talk(500 + l.text.length * 45);
    snd.say(cue, { p, n: l.n, onStart: talk });
    clearTimeout(offT); offT = setTimeout(() => el.classList.add("off"), 2600 + l.text.length * 55);
  }, delay);
}

/* ================= state =================
   Players have an id (their phone) and a k (their seat number). Answers and points hang off k, so
   someone can come back on a different phone and keep them. */
function fresh(keep) {
  return { v: 1, gid: Math.random().toString(36).slice(2, 9), screen: "lobby", captain: keep ? keep.captain : null, kicked: keep ? keep.kicked : [], nextK: keep ? keep.nextK : 1,
    players: keep ? keep.players.map(p => ({ ...p, score: 0, got: 0, solo: 0 })) : [],
    round: 0, phase: "", rem: 0, total: 0, paused: false, q: null, qn: 0, ans: {}, groups: [], shown: 0, pairs: {}, cats: [] };
}
const online = () => S.players.filter(p => p.on);
const byId = id => S.players.find(p => p.id === id), byK = k => S.players.find(p => p.k === k);
const worth = g => (g.ks.length - 1) * (S.round >= ROUNDS ? 2 : 1);
const matched = () => S.groups.filter(g => g.ks.length > 1), solos = () => S.groups.filter(g => g.ks.length < 2);
// The reveal turns over one matched answer at a time, then all the lonely ones together.
const steps = () => matched().length + (solos().length ? 1 : 0);
const isShown = g => { const i = matched().indexOf(g); return i >= 0 ? i < S.shown : S.shown >= steps(); };
function save() { S.at = Date.now(); store(SAVE, S); }
function publish() {
  if (!room || !S) return;
  const open = ["reveal", "check", "scores"].includes(S.phase);
  room.send({
    game: "minds", gid: S.gid, ts: Date.now(), screen: S.screen, captain: S.captain, kicked: S.kicked, full: S.players.length >= MAXP, min: MINP, maxlen: MAXLEN,
    players: S.players.map(p => ({ id: p.id, k: p.k, name: p.name, col: p.col, score: p.score, on: p.on, got: p.got })),
    round: S.round, rounds: ROUNDS, phase: S.phase, paused: S.paused, rem: Math.max(0, Math.round(S.rem)), total: S.total,
    q: S.q && S.phase !== "round" ? S.q.text : null, qn: S.qn, answered: S.players.filter(p => S.ans[p.k]).map(p => p.id),
    groups: open ? S.groups.filter(isShown).map(g => ({ label: g.label, ks: g.ks, forms: g.forms.length, pts: worth(g) })) : [], done: S.shown >= steps()
  });
}
const sync = () => { save(); draw(); publish(); };

/* ================= phones ================= */
const cleanName = n => String(n || "").replace(/\s+/g, " ").trim().slice(0, 16) || "Player";
const cleanAnswer = t => String(t || "").replace(/\s+/g, " ").trim().slice(0, MAXLEN);
function uniqueName(n, id) { let name = n, i = 2; while (S.players.some(p => p.id !== id && p.name.toLowerCase() === name.toLowerCase())) name = n.slice(0, 13) + " " + i++; return name; }
// The captain is the first to have joined whose phone is on, so they get it back after a dropout.
function fixCaptain() { const c = S.players.find(p => p.on) || byId(S.captain) || S.players[0]; S.captain = c ? c.id : null; }
function addPlayer(m) {
  if (S.players.length >= MAXP) return;
  const used = S.players.map(p => p.col);
  const p = { id: m.id, k: S.nextK++, name: uniqueName(cleanName(m.name), m.id), col: COLOURS.find(c => !used.includes(c)) || COLOURS[0], score: 0, got: 0, solo: 0, on: true };
  S.players.push(p); SFX.join();
  if (S.screen !== "lobby") toast(`${p.name} has joined`);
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
    if (S.captain === c.id) S.captain = m.id;
    c.id = m.id; c.on = true;
  } else if (m.t === "bye") {
    if (!p) return;
    if (S.screen === "lobby") S.players = S.players.filter(x => x !== p); else p.on = false;
  } else if (m.t === "drop") { if (!p) return; p.on = false; }
  else if (m.t === "ans") {
    // Whatever is typed when the clock runs out is sent by the phone, so it lands during the lock.
    const open = S.phase === "q" || (S.phase === "lock" && S.rem > 300), text = cleanAnswer(m.text);
    if (!p || S.paused || !open || m.n !== S.qn || !/[\p{L}\p{N}]/u.test(text)) return;
    if (!S.ans[p.k]) SFX.tap();
    S.ans[p.k] = text; hurry();
  } else if (m.t === "edit") {
    if (!p || S.paused || S.phase !== "q" || m.n !== S.qn) return;
    delete S.ans[p.k];
  } else if (m.t === "cap") { fixCaptain(); if (m.id === S.captain) command(m.a, m); return; }
  else return;
  fixCaptain();
  if (S.paused === "nophones" && S.players.some(x => x.on)) setPaused(false);
  else if (m.t === "drop" || m.t === "bye") hurry();
  sync();
}
// Once everyone has answered, don't make them wait for the clock.
function hurry() {
  if (S.screen !== "game" || S.phase !== "q") return;
  const live = S.players.filter(p => p.on);
  if (live.length && live.every(p => S.ans[p.k])) S.rem = Math.min(S.rem, 1200);
}
// Buttons on the captain's phone and on the TV both come through here.
function command(a, m = {}) {
  if (S.screen === "lobby") { if (a === "start") startGame(); }
  else if (S.screen === "game") {
    if (a === "pause") setPaused("user");
    else if (a === "resume") setPaused(false);
    else if (a === "next") {
      if (S.paused) setPaused(false);
      if (S.phase === "q") S.rem = Math.min(S.rem, 300);
      else if (S.phase === "reveal" && S.shown < steps()) { while (S.shown < steps()) S.shown++; S.rem = Math.min(S.rem, AFTER); drawn = ""; sync(); }
      else if (S.phase !== "lock") S.rem = 0;
    }
    else if (a === "join") joinAnswers(m.x, m.y);
    else if (a === "split") splitAnswer(m.x);
    else if (a === "hold") { if (S.phase === "check") { S.rem = Math.max(S.rem, PHASES.check); publish(); } }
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
  const p = byId(id); if (!p) return;
  S.players = S.players.filter(x => x !== p); S.kicked = S.kicked.concat(id).slice(-40);
  delete S.ans[p.k];
  const all = steps(), done = S.shown >= all;
  S.groups.forEach(g => { g.forms.forEach(f => f.ks = f.ks.filter(k => k !== p.k)); g.forms = g.forms.filter(f => f.ks.length); });
  S.groups = MindMatch.tidy(S.groups.filter(g => g.forms.length));
  S.shown = done ? steps() : Math.min(S.shown, steps());
  fixCaptain(); hurry();
  if (!S.players.length && S.screen !== "lobby") { toLobby(); return; }
  sync();
}

/* ================= the questions ================= */
async function loadPrompts() {
  if (PROMPTS) return;
  const r = await fetch("prompts.txt", { cache: "no-cache" }); if (!r.ok) throw 0;
  let cat = ""; const list = [];
  (await r.text()).split(/\r?\n/).forEach(l => { l = l.trim(); if (l.startsWith("##")) cat = l.slice(2).trim(); else if (l && l[0] !== "#") list.push({ text: l, cat }); });
  if (!list.length) throw 0;
  PROMPTS = list;
}
// One nobody has had on this TV, and a different subject each time where possible.
function choosePrompt() {
  let used = new Set(store(USED) || []), left = PROMPTS.filter(p => !used.has(p.text));
  if (!left.length) { used = new Set(); left = PROMPTS.filter(p => !S.q || p.text !== S.q.text); }
  const pool = left.filter(p => !S.cats.includes(p.cat)), p = shuffle(pool.length ? pool : left)[0];
  store(USED, [...used, p.text]); S.cats = S.cats.concat(p.cat).slice(-12);
  return { text: p.text };
}

/* ================= the game ================= */
let starting = false;
async function startGame() {
  if (starting || online().length < MINP || S.screen === "game") return;
  starting = true;
  try { await Promise.all([loadPrompts(), MindMatch.load()]); } catch (_) { toast("Couldn't load the questions. Check the Wi-Fi and refresh the page."); return; } finally { starting = false; }
  if (online().length < MINP || S.screen === "game") return;
  const { cats } = S;
  S = fresh(S); S.cats = cats; S.screen = "game"; S.players = online();
  keepAwake(); SFX.theme(); enter("intro");
  speak("welcome", { p: 3, delay: 3600 });
  setTimeout(() => { if (S.phase === "intro") speak("minds-intro", { p: 3 }); }, 8200);
}
function enter(phase, ms) {
  S.phase = phase; S.total = S.rem = ms || PHASES[phase]; lastT = performance.now(); lastSec = -1;
  beds(); sync();
  if (!S.paused) TVNav.autofocus($("host"));
}
const beds = () => snd.ambience(S.screen === "game" && S.phase === "q" ? "disco-think" : null);

function advance() {
  const ph = S.phase;
  if (ph === "intro") startRound();
  else if (ph === "round") ask();
  else if (ph === "q") { enter("lock"); snd.hush(); hushBubble(); SFX.stop(); speak("timeup", { p: 2, delay: 350 }); }
  else if (ph === "lock") reveal();
  // Only worth asking the captain if there are two answers that could be the same.
  else if (ph === "reveal") { if (S.groups.length > 1) { enter("check"); speak("minds-same", { p: 1, delay: 300, chance: S.round < 3 ? 1 : .4 }); } else scores(); }
  else if (ph === "check") scores();
  else if (ph === "scores") { if (S.round >= ROUNDS) finish(); else startRound(); }
}
function startRound() {
  S.round++; S.q = null; S.ans = {}; S.groups = []; S.shown = 0;
  S.players.forEach(p => p.got = 0);
  const last = S.round >= ROUNDS;
  hushBubble(); mood("happy");
  enter("round", last ? 4600 : 0); SFX.sting();
  if (last) speak("final", { p: 3, delay: 500, only: /Double/ });
  else speak("round", { p: 3, delay: 400, only: new RegExp("Round " + ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][S.round - 1] + "!") });
}
function ask() {
  if (!S.players.some(p => p.on)) S.paused = "nophones";
  S.q = choosePrompt(); S.qn++; S.ans = {}; S.groups = []; S.shown = 0;
  enter("q"); SFX.flap();
  speak("minds-type", { p: 1, delay: 2500, chance: .6 });
}
// Swap a dud question for another. Nobody gains or loses.
function swapQuestion() {
  if (S.screen !== "game" || !["q", "lock"].includes(S.phase)) return;
  if (S.paused) setPaused(false);
  ask(); toast("Here's a different one");
}
function reveal() {
  S.groups = MindMatch.group(S.players.filter(p => S.ans[p.k]).map(p => ({ k: p.k, text: S.ans[p.k] })));
  S.shown = 0;
  enter("reveal", FIRST + Math.max(0, steps() - 1) * STEP + AFTER);
  if (!S.groups.length) { SFX.dud(); speak("nobody", { p: 2, delay: 700 }); return; }
  SFX.drum(); speak(matched().length ? "minds-top" : "reveal", { p: 2 });
}
// Turn over the next row. Called from the clock, so it pauses with everything else.
function showNext() {
  const i = S.shown++, m = matched(), g = m[i], alone = i >= m.length;
  const flip = g ? [g] : solos();
  drawn = ""; draw(flip); publish(); SFX.flaps();
  const all = g && g.ks.length === S.players.length && g.ks.length > 2;
  setTimeout(() => {
    if (alone) { m.length ? SFX.laugh() : SFX.aww(); return; }
    SFX.ding(); all ? SFX.cheer() : i === 0 ? SFX.ooh() : SFX.clap();
  }, 950);
  if (all) speak("minds-all", { p: 3, delay: 1300 });
  else if (alone) speak(m.length ? "minds-alone" : "minds-none", { p: 2, delay: 1300, chance: m.length ? .6 : 1 });
  else if (i === 0) speak("minds-match", { p: 2, delay: 1500, chance: .8 });
}
/* The captain settles arguments: join two answers that mean the same, or pull apart two that don't. */
const find = label => S.groups.find(g => g.label === label);
function joinAnswers(x, y) {
  const a = find(x), b = find(y);
  if (S.phase !== "check" || S.paused || !a || !b || a === b) return;
  a.forms.push(...b.forms); S.groups = MindMatch.tidy(S.groups.filter(g => g !== b));
  ruled([a]);
}
function splitAnswer(x) {
  const g = find(x);
  if (S.phase !== "check" || S.paused || !g || g.forms.length < 2) return;
  const parts = g.forms.map(f => ({ forms: [f] }));
  S.groups = MindMatch.tidy(S.groups.filter(o => o !== g).concat(parts));
  ruled(parts);
}
function ruled(flip) { S.shown = steps(); S.rem = Math.max(S.rem, 9000); drawn = ""; save(); draw(flip); publish(); SFX.flaps(); setTimeout(() => SFX.ding(), 900); }

function scores() {
  S.groups.forEach(g => {
    g.ks.forEach(k => { const p = byK(k); if (!p) return; p.got = worth(g); p.score += p.got; if (g.ks.length < 2) p.solo++; });
    // Who thinks alike, for the prize at the end.
    g.ks.forEach(a => g.ks.forEach(b => { if (a < b) S.pairs[a + "-" + b] = (S.pairs[a + "-" + b] || 0) + 1; }));
  });
  const before = leader(p => p.score - p.got), after = leader(p => p.score);
  enter("scores"); SFX.flaps();
  if (S.round < ROUNDS) { if (S.round > 1 && after && before && after !== before) speak("lead", { p: 2, delay: 900 }); else speak("scores", { p: 1, delay: 700, chance: .6 }); }
}
function leader(f) { const top = Math.max(...S.players.map(f)), l = S.players.filter(p => f(p) === top); return top > 0 && l.length === 1 ? l[0].k : null; }
const ranking = () => S.players.slice().sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
function finish() {
  S.screen = "final"; S.phase = ""; S.paused = false; hushBubble(); snd.ambience(null); sync();
  const r = ranking(), top = r[0] ? r[0].score : 0, tie = r.filter(p => p.score === top).length > 1;
  if (top) { SFX.win(); confetti(140); mood("wow"); snd.say(tie ? "draw" : Math.random() < .5 ? "win" : "minds-win", { p: 3, delay: 4300, ...(tie ? { n: 0 } : {}) }); } else { SFX.dud(); mood("oops"); }
  TVNav.autofocus($("final"));
}
function toLobby() { snd.hush(); hushBubble(); const { cats } = S; S = fresh(S); S.cats = cats; S.players = S.players.filter(p => p.on); fixCaptain(); snd.ambience(null); mood("happy"); sync(); TVNav.autofocus($("lobby")); }

/* ================= clock ================= */
let lastT = performance.now(), lastSec = -1, lastSend = 0;
setInterval(() => {
  const now = performance.now(), dt = now - lastT; lastT = now;
  if (!S || S.screen !== "game" || S.paused) return;
  S.rem -= dt;
  if (S.phase === "reveal" && S.shown < steps() && S.total - S.rem >= FIRST + S.shown * STEP) showNext();
  if (S.rem <= 0) { S.rem = 0; advance(); return; }
  drawClock();
  const sec = Math.ceil(S.rem / 1000);
  if (sec !== lastSec) {
    lastSec = sec;
    if (S.phase === "q" && sec === 10 && S.rem > 9000) speak("hurry", { p: 2, only: /Ten/ });
    if (S.phase === "q" && sec <= 5) SFX.tick();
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
function draw(flip) {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("on", s.id === S.screen));
  if (S.screen === "lobby") drawLobby(); else if (S.screen === "game") drawGame(flip); else drawFinal();
}
const seen = new Set();
function lobbyNote() {
  const cap = byId(S.captain), n = online().length;
  $("startNote").innerHTML = (muted ? "🔇 Tap the screen once for sound.<br>" : "") +
    (n >= MINP ? `<b>${esc(cap ? cap.name : "")}</b> is the captain and can start the show from their phone.` : n ? "One more to go. It's best with four or more." : "One phone each. The first to join is the captain.");
}
function drawLobby() {
  const n = S.players.length, ae = document.activeElement, hk = ae && ae.dataset && ae.dataset.kick;
  $("pcount").textContent = n ? `${n} of ${MAXP}` : "";
  $("players").className = n > 8 ? "many" : "";
  $("players").innerHTML = n ? S.players.map(p => `<div class="pl${p.on ? "" : " off"}"${seen.has(p.id) ? ' style="animation:none"' : ""}>${A.bulb(p.col, initial(p))}<b>${esc(p.name)}</b><small>${p.on ? p.id === S.captain ? "★ Captain" : "&nbsp;" : "Phone offline"}</small><button type="button" data-kick="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">×</button></div>`).join("")
    : `<div class="empty">Waiting for some great minds<small>Point your phone camera at the code</small></div>`;
  S.players.forEach(p => seen.add(p.id));
  $("startBtn").disabled = online().length < MINP;
  lobbyNote();
  if (hk) { const b = document.querySelector("[data-kick]"); if (b) TVNav.focus(b); }
}
const clockHTML = `<div class="clock" id="clock"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#2a0f05"/><circle cx="50" cy="50" r="40" fill="none" stroke="#6b2a10" stroke-width="10"/><circle id="arc" cx="50" cy="50" r="40" fill="none" stroke="#f2a922" stroke-width="10" stroke-dasharray="251.3"/></svg><b id="clockN"></b></div>`;
function drawClock() {
  const c = $("clock"); if (!c) return;
  const left = S.phase === "lock" ? 0 : Math.max(0, S.rem), low = left <= 5000;
  $("arc").setAttribute("stroke-dashoffset", (251.3 * (1 - left / (S.total || 1))).toFixed(1)); $("arc").setAttribute("stroke", low ? "#ff5a36" : "#f2a922");
  const t = String(Math.ceil(left / 1000)); if ($("clockN").textContent !== t) $("clockN").textContent = t;
  c.classList.toggle("low", low);
}

/* The flip-board. Each letter is a flap that clacks through a few others before it lands. */
const LET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const flapsHTML = (text, cols) => Array.from({ length: cols }, (_, i) => `<i class="fl" style="font-style:normal">${esc(text[i] || "")}</i>`).join("");
const chars = s => [...s.toUpperCase()].slice(0, COLS);
function flipTo(el, delay = 0) {
  const cells = [...el.querySelectorAll(".fl")], want = cells.map(c => c.textContent);
  cells.forEach((c, i) => {
    let left = 5 + Math.floor(Math.random() * 4) + Math.floor(i / 3);
    if (!want[i]) left = Math.min(left, 4 + i % 3);
    c.textContent = "";
    const next = () => {
      if (!c.isConnected) return;
      left--;
      c.textContent = left > 0 ? (/\d/.test(want[i]) ? String(left % 10) : LET[Math.floor(Math.random() * 26)]) : want[i];
      if (c.animate) c.animate([{ transform: "perspective(8rem) rotateX(-75deg)", filter: "brightness(.5)" }, { transform: "none", filter: "none" }], { duration: 62, easing: "ease-out" });
      if (left > 0) setTimeout(next, 68);
    };
    setTimeout(next, delay + i * 12);
  });
}
const chip = p => p ? `<span style="--c:${p.col}">${esc(p.name)}</span>` : "";
function boardHTML() {
  const m = matched(), s = solos(), n = m.length, soloRows = Math.ceil(s.length / 4);
  // Fewer answers, bigger letters.
  const room = 20.5 - soloRows * 4.45 - (s.length ? 1.7 : 0), each = n ? room / n - .5 : 0, tight = each < 4.2;
  const fh = tight ? Math.max(1.7, Math.min(2.5, each - .75)) : Math.min(3.5, each - 2.4);
  return `<div class="panel board"><div class="btitle"><h2>${esc(S.q.text)}</h2><span>${S.phase === "check" && byId(S.captain) ? `★ ${esc(byId(S.captain).name)} is checking for matches` : S.round >= ROUNDS ? "Double points" : ""}</span></div><div class="rowsbox${tight && n ? " tight" : ""}" style="--fh:${fh.toFixed(2)}rem;--rg:${n > 4 ? ".35rem" : ".6rem"}">` +
    (S.groups.length ? "" : `<div class="nobody">Nobody answered!</div>`) +
    m.map((g, i) => { const on = i < S.shown; return `<div class="brow${on ? " on" : ""}" data-g="${esc(g.label)}"><div class="flaps">${flapsHTML(on ? chars(g.label) : [], COLS)}</div><div class="cnt"><i class="fl" style="font-style:normal">${on ? g.ks.length : ""}</i><small><u>said it</u><br>+${worth(g)} <u>each</u></small></div><div class="names">${g.ks.map(k => chip(byK(k))).join("")}</div></div>`; }).join("") +
    (s.length ? `<div class="sololab">${n ? "All on their own" : "No matches at all"}</div><div class="solos${s.length === 3 ? " three" : ""}">${s.map(g => { const on = isShown(g), p = byK(g.ks[0]), L = g.label.length; return `<div class="solo${on ? " on" : ""}" data-g="${esc(g.label)}" style="--c:${p ? p.col : "#888"}"><b class="${L > 18 ? "xs" : L > 13 ? "s" : ""}">${on ? esc(g.label) : ""}</b><span><i></i>${esc(p ? p.name : "")}</span></div>`; }).join("")}</div>` : "") + `</div></div>`;
}
function scoresHTML() {
  const r = ranking(), rows = r.length > 6 ? Math.ceil(r.length / 2) : r.length; let place = 0, prev = null;
  return `<div class="panel board"><div class="btitle"><h2>${S.round >= ROUNDS ? "Final scores" : `Scores after round ${S.round}`}</h2></div><div class="srows" style="--r:${rows}">${r.map((p, i) => {
    if (p.score !== prev) { place = i + 1; prev = p.score; }
    return `<div class="srow${place === 1 && p.score ? " first" : ""}" style="--c:${p.col}"><em>${place}</em><span>${esc(p.name)}</span><small class="${p.got ? "" : "z"}">+${p.got}</small><div class="pts">${flapsHTML([...String(p.score).padStart(r[0].score > 99 ? 3 : 2, " ")].map(c => c.trim()), r[0].score > 99 ? 3 : 2)}</div></div>`;
  }).join("")}</div></div>`;
}
let drawn = "";
function drawGame(flip) {
  const ph = S.phase;
  $("roundTxt").textContent = S.round ? `Round ${S.round} of ${ROUNDS}` : "How to play";
  $("pips").innerHTML = Array.from({ length: ROUNDS }, (_, i) => `<i class="${i + 1 < S.round ? "done" : i + 1 === S.round ? "now" : ""}"></i>`).join("");
  $("hPause").style.color = S.paused ? "#ffd766" : ""; $("hNext").disabled = !!S.paused;
  // Someone answering or joining doesn't redraw the big panel, so nothing on it flickers.
  const board = ph === "reveal" || ph === "check", el = $("main");
  const key = [S.gid, S.round, S.qn, ph === "lock" ? "q" : board ? "board" : ph, S.paused, ph === "check" ? S.captain : "", board ? S.shown + S.groups.map(g => g.label + g.ks).join() : ""].join("|");
  if (key !== drawn) {
    const flipScores = ph === "scores" && !drawn.includes("|scores|");
    drawn = key;
    let h = "";
    if (ph === "intro") h = `<div class="steps3">
      <div class="panel step">${A.steps.ask()}<h3>One question</h3><p>Everybody gets the same one, and there are no wrong answers.</p></div>
      <div class="panel step">${A.steps.type()}<h3>One answer</h3><p>Type what you think everyone else will say. You've got 30 seconds.</p></div>
      <div class="panel step">${A.steps.match()}<h3>Match to score</h3><p>Get a point for every other person who said the same as you.</p></div></div>`;
    else if (ph === "round") h = S.round >= ROUNDS ? `<div class="panel plate dbl"><h2>Double points!</h2><p>The last round is worth twice as much</p></div>` : `<div class="panel plate"><h2>Round ${S.round}</h2><p>Think like everybody else</p></div>`;
    else if (ph === "q" || ph === "lock") h = `<div class="panel telly"><div class="glass"><div class="qt${S.q.text.length > 42 ? " long" : ""}">${esc(S.q.text)}</div><div class="hint">Type what you think everyone else will say</div></div><div class="knobs">${clockHTML}<div class="inn"><b id="innN"></b>answers in</div><div class="grille"></div></div></div>`;
    else if (board) h = boardHTML();
    else if (ph === "scores") h = scoresHTML();
    el.innerHTML = h + (S.paused ? `<div id="pausedBox" class="panel"><h2>Paused</h2><p>${S.paused === "nophones" ? "Waiting for a phone to come back" : S.paused === "back" ? "Picking up where you left off" : "Take your time"}</p><div><button type="button" class="go" data-cmd="resume" data-tvfirst>Carry on</button><button type="button" data-cmd="end">End game</button></div></div>` : "");
    if (flip) flip.forEach(g => { const r = [...el.querySelectorAll("[data-g]")].find(x => x.dataset.g === g.label); if (!r) return; if (r.classList.contains("solo")) flipSolo(r.querySelector("b")); else flipTo(r); });
    if (flipScores) flipTo(el);
  }
  if ($("innN")) $("innN").textContent = `${S.players.filter(p => S.ans[p.k]).length}/${S.players.filter(p => p.on || S.ans[p.k]).length}`;
  drawClock(); drawSlots();
}
function flipSolo(b) {
  const want = b.textContent; let left = 9;
  const next = () => {
    if (!b.isConnected) return;
    left--; b.textContent = left > 0 ? [...want].map(c => c === " " ? " " : LET[Math.floor(Math.random() * 26)]).join("") : want;
    if (b.animate) b.animate([{ transform: "perspective(8rem) rotateX(-75deg)" }, { transform: "none" }], { duration: 72 });
    if (left > 0) setTimeout(next, 80);
  };
  next();
}
$("main").addEventListener("click", e => { const b = e.target.closest("[data-cmd]"); if (b) { ac(); command(b.dataset.cmd); } });

let slotKey = "";
function drawSlots() {
  const el = $("slots"), key = S.gid + S.players.map(p => p.id + p.name).join();
  if (key !== slotKey) {
    slotKey = key; el.className = S.players.length > 8 ? "many" : "";
    el.innerHTML = S.players.map(p => `<div class="slot">${A.bulb(p.col, initial(p))}<b>${esc(p.name)}</b><em></em></div>`).join("");
  }
  const ph = S.phase, many = S.players.length > 8;
  S.players.forEach((p, i) => {
    const s = el.children[i], em = s.querySelector("em"), g = S.groups.find(g => g.ks.includes(p.k)), up = g && isShown(g);
    let t = `${p.score} pt${p.score === 1 ? "" : "s"}`, cls = "", tag = "";
    if (ph === "q" || ph === "lock") {
      if (S.ans[p.k]) { t = many ? "✓ In" : "✓ Answered"; tag = "ok"; } else { t = !p.on ? (many ? "Offline" : "Phone off") : ph === "lock" ? (many ? "None" : "No answer") : many ? "…" : "Thinking"; cls = ph === "q" ? "think" : ""; }
    } else if (ph === "reveal" || ph === "check") {
      if (up) { cls = g.ks.length > 1 ? "lit" : "dark"; t = g.ks.length > 1 ? `+${worth(g)}` : many ? "0" : "No match"; tag = g.ks.length > 1 ? "gain" : ""; }
      else if (!g && S.shown >= steps()) { cls = "dark"; t = many ? "None" : "No answer"; }
    } else if (ph === "scores" && p.got) cls = "lit";
    const c = ["slot", cls, p.on ? "" : "off"].filter(Boolean).join(" ");
    if (s.className !== c) s.className = c;
    if (em.textContent !== t) em.textContent = t;
    em.className = tag;
  });
}
// Two little prizes at the end: who thinks most alike, and who thinks like nobody else.
function awards() {
  const best = Object.entries(S.pairs).filter(([k]) => k.split("-").every(x => byK(+x))).sort((a, b) => b[1] - a[1])[0], out = [];
  if (best && best[1] > 1 && S.players.length > 2) { const [a, b] = best[0].split("-").map(x => esc(byK(+x).name)); out.push(["Two peas in a pod", `${a} and ${b} matched ${best[1]} times`]); }
  const lone = S.players.slice().sort((a, b) => b.solo - a.solo), l = lone[0];
  if (l && l.solo > 1 && (!lone[1] || lone[1].solo < l.solo)) out.push(["One of a kind", `${esc(l.name)} gave ${l.solo} answers nobody else did`]);
  return out;
}
const longest = n => Math.max(...(n.match(/[^\s-]+-?/g) || [""]).map(w => w.length)); // the longest bit of a name that can't wrap
function drawFinal() {
  const r = ranking(), top = r[0] ? r[0].score : 0, champs = top ? r.filter(p => p.score === top) : [];
  $("finalLead").textContent = !top ? "Not a single match all night!" : champs.length > 1 ? "It's a tie at the top!" : "Tonight's greatest mind";
  const place = p => 1 + r.filter(x => x.score > p.score).length;
  const three = top ? r.slice(0, 3) : [];
  const order = three.length === 3 ? [three[1], three[0], three[2]] : three;
  const H = { 1: "9.4rem", 2: "7.6rem", 3: "6.4rem" }, mine = document.querySelector("#podium .host-m");
  $("podium").className = "podium" + (champs.length > 1 ? " tie" : "");
  $("podium").innerHTML = A.host() + order.map(p => { const n = place(p); return `<div class="pod p${n}${n === 1 ? " lit" : ""}">${A.bulb(p.col, initial(p))}<div class="who" style="--w:${longest(p.name)}">${esc(p.name)}</div><div class="blk" style="--h:${H[n]}"><b>${p.score}</b>${p.score === 1 ? "point" : "points"}</div></div>`; }).join("");
  $("podium").querySelector(".host-m").dataset.mood = mine ? mine.dataset.mood : top ? "wow" : "oops";
  $("rest").innerHTML = r.slice(three.length).map(p => `<span style="--c:${p.col}">${place(p)}. ${esc(p.name)}<b>${p.score}</b></span>`).join("");
  $("awards").innerHTML = awards().map(([h, t]) => `<div class="panel award"><h3>${h}</h3><p>${t}</p></div>`).join("");
}
function confetti(n) {
  if (calm) return;
  const cols = ["#f7e3b0", "#f2a922", "#e8701f", "#b83a12", "#1f8a7d"];
  for (let i = 0; i < n; i++) {
    const d = document.createElement("i"); d.className = "conf"; d.style.left = Math.random() * 100 + "vw"; d.style.background = cols[i % cols.length];
    d.style.animationDuration = 2.4 + Math.random() * 2.4 + "s"; d.style.animationDelay = Math.random() * .8 + "s";
    document.body.appendChild(d); setTimeout(() => d.remove(), 6200);
  }
}
function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2800); }

/* ================= TV buttons ================= */
const openOv = id => { $(id).classList.add("on"); TVNav.autofocus($(id)); }, closeOv = id => { $(id).classList.remove("on"); if (S.screen === "game") TVNav.autofocus($(S.paused ? "main" : "host")); };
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

$("set").innerHTML = A.stage();
$("lobbyHost").innerHTML = A.host(); $("gameHost").innerHTML = A.host();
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
Promise.all([loadPrompts(), MindMatch.load()]).catch(() => {});
soundLabel(); draw(); soundNote();
room = PR.host({ key: "minds", onMessage: onPhone, peek: () => S, onStatus: setNet, onReady: () => { drawJoin(); publish(); } });
drawJoin(); TVNav.autofocus();
if (S.screen === "game") PRResume.ask({ where: S.round ? `round ${S.round} of ${ROUNDS}` : "", who: S.players.map(p => p.name), at: old.at,
  look: { bg: "#4d1c0a", card: "#2a0f05", ink: "#fbeecb", go: "#f2a922", goInk: "#2a0f05", font: "Rubik,system-ui,sans-serif" },
  watch: () => [S.gid, S.screen, S.phase, S.paused],
  carry() { ac(); keepAwake(); if (S.paused) command("resume"); }, fresh() { ac(); toLobby(); } });
window.__minds = { get S() { return S; }, command, setRem: n => { S.rem = n; } }; // for tests
}
