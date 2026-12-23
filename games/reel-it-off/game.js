/* Reel It Off, the TV side. One person keeps score, on a phone or on the buttons along the bottom of this page.
   Both send the same commands to command(). Phases with a time in PHASES run on the clock; the rest wait
   for the scorer, because a team needs to be sat down and ready before its 30 seconds start. */
{
const $ = id => document.getElementById(id);
const esc = PR.esc, A = ReelArt;
const TURNS = 3, LAST = TURNS + 1, TARGET = 8, MINT = 2, MAXT = 6;
const SAVE = "reel.game", PREF = "reel.prefs", USED = "reel.used";
const PHASES = { flip: 4200, play: 30000, horn: 2200 };
const COLOURS = [["#e23b3b", "Reds"], ["#2f7df0", "Blues"], ["#f2c21d", "Yellows"], ["#23ad58", "Greens"], ["#9a5be8", "Purples"], ["#f5822a", "Oranges"]];
// Which list each round's categories come from, so every team gets the same difficulty. The last round has its own.
const LEVELS = { easy: ["Easy", ["Easy", "Easy", "Easy"]], mixed: ["Mixed", ["Easy", "Medium", "Tricky"]], tricky: ["Tricky", ["Medium", "Tricky", "Tricky"]] };
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (_) { return null; } };
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; // only decoration checks this, never the game
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const prefs = Object.assign({ sound: true, level: "mixed" }, store(PREF) || {});
let S = null, room = null, CATS = null;

/* ================= sound ================= */
let AC = null, soundOn = prefs.sound;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) {} } if (AC && AC.state !== "running") AC.resume().catch(() => {}); return AC; }
function tone(f, t0, dur, type = "triangle", vol = .12) {
  if (!soundOn) return; const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
  o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .02);
}
const run = (fs, step, dur, type, vol) => fs.forEach((f, i) => tone(f, i * step, dur, type, vol));
// Simple tones, only heard if a recording is missing or still loading.
const SFX = {
  join() { run([660, 990], .08, .14); }, tap() { tone(700, 0, .05); }, tick() { tone(1200, 0, .05, "square", .05); },
  click() { tone(320, 0, .05, "square", .1); }, hey() {}, flip() { for (let i = 0; i < 8; i++) tone(180 + (i % 3) * 40, i * .06, .04, "square", .06); },
  whistle() { tone(2300, 0, .35, "square", .05); }, hooter() { run([155, 196, 233], 0, 1.4, "sawtooth", .1); }, lights() { tone(70, 0, .3, "square", .15); },
  theme() { run([392, 523, 659, 784, 1047], .12, .35); }, sting() { run([523, 784], .1, .3); }, goal() { run([523, 659, 784], .07, .4); },
  cheer() {}, clap() {}, aww() { run([330, 247], .2, .4); }, dud() { run([311, 294, 277, 262], .28, .3, "sawtooth", .08); }, win() { run([523, 659, 784, 1047], .14, .5); }
};
const snd = PartyAudio.create({ pack: "commentator", ctx: ac, on: () => soundOn, synth: SFX, map: {
  join: "join", tap: "tap", tick: "tick", click: "reel-click", hey: "crowd-hey", flip: "flap-run", whistle: "whistle", hooter: "hooter", lights: "floodlight",
  theme: "match-theme", sting: "match-sting", goal: "goal", cheer: "cheer-big", clap: "applause", aww: "aww", dud: "trombone", win: ["match-theme", "goal", "cheer-big"]
} });
function soundLabel() { const t = snd.label().replace("announcer", "commentator"); $("mSound").textContent = t; $("lSound").textContent = t; }
function cycleSound() { ac(); snd.cycle(v => { soundOn = v; prefs.sound = v; store(PREF, prefs); }); soundLabel(); SFX.tap(); }
$("mSound").onclick = cycleSound; $("lSound").onclick = cycleSound;
["pointerdown", "keydown"].forEach(e => addEventListener(e, () => { ac(); setTimeout(lobbyNote, 300); }, { passive: true }));

/* The crowd, seen and heard: both get bigger with every answer. */
const stadium = A.stadium($("stadium"), { lite: TVNav.isTV, calm });
let roar = 0; // an extra burst for the big moments, which dies down by itself
function crowd() {
  if (!S) return;
  const t = team(), n = S.count, on = S.screen === "game" && ["play", "horn", "result"].includes(S.phase), party = S.screen === "final";
  const col = party ? (ranking()[0] || {}).col : t && S.screen === "game" && !["how", "table", "dbl"].includes(S.phase) ? t.col : null;
  if (S.paused) stadium.set({ energy: .05 });
  else if (party) stadium.set({ fill: 1, energy: 1, col });
  else if (on) stadium.set({ fill: .22 + .78 * Math.min(1, n / 12), energy: S.phase === "result" && !roar ? .15 : .18 + .82 * Math.min(1, n / 12), col });
  else stadium.set({ fill: S.screen === "lobby" ? .5 : .22, energy: .12, ...(col ? { col } : {}) });
  const q = S.paused, live = on && S.phase !== "result";
  snd.layer("stadium", q ? .06 : .2);
  snd.layer("stadium-clap", !q && live ? Math.min(1, n / 7) * .3 : 0);
  snd.layer("stadium-roar", q ? 0 : Math.max(roar * .5, live ? Math.min(1, Math.max(0, n - 4) / 8) * .4 : 0));
}
function burst(ms) { roar = 1; crowd(); clearTimeout(burst.t); burst.t = setTimeout(() => { roar = 0; crowd(); }, ms); }

/* The commentator. His words go on screen too, so the game reads the same with the sound off. */
let talkSeq = 0, offT = null, mouthT = null;
function hush() { talkSeq++; snd.hush(); clearTimeout(offT); $("say").classList.add("off"); $("say").classList.remove("talking"); }
function speak(cue, { p = 2, delay = 0, chance = 1 } = {}) {
  if (Math.random() > chance) return;
  const seq = ++talkSeq;
  setTimeout(() => {
    if (seq !== talkSeq || !S || S.paused || S.screen !== "game") return;
    const l = snd.line(cue); if (!l) return;
    const talk = ms => { $("say").classList.add("talking"); clearTimeout(mouthT); mouthT = setTimeout(() => $("say").classList.remove("talking"), ms); };
    $("sayTxt").textContent = l.text; $("say").classList.remove("off"); talk(400 + l.text.length * 45);
    snd.say(cue, { p, n: l.n, onStart: talk });
    clearTimeout(offT); offT = setTimeout(() => $("say").classList.add("off"), 2200 + l.text.length * 50);
  }, delay);
}

/* ================= state =================
   step goes up with every phase and tid with every new category, so a late or doubled tap from a phone
   can't press the next button or score for the next team. */
const newTeam = teams => { const [col, cn] = COLOURS.find(c => !teams.some(t => t.col === c[0])); return { k: 1 + Math.max(0, ...teams.map(t => t.k)), name: "The " + cn, col, score: 0, log: [] }; };
function fresh(keep) {
  let teams = keep ? keep.teams.map(t => ({ ...t, score: 0, log: [] })) : [];
  while (teams.length < MINT) teams = teams.concat(newTeam(teams));
  return { v: 1, gid: Math.random().toString(36).slice(2, 9), screen: "lobby", level: keep ? keep.level : prefs.level, teams,
    captain: keep ? keep.captain : null, phones: keep ? keep.phones : [], seqs: keep ? keep.seqs : {}, local: keep ? keep.local : false,
    round: 0, order: [], turn: 0, phase: "", step: 0, tid: 0, rem: 0, total: 0, paused: false, cat: null, seen: [], count: 0, best: null };
}
const byK = k => S.teams.find(t => t.k === k), team = () => byK(S.order[S.turn]);
const scorer = () => S.phones.find(p => p.id === S.captain), phoneScoring = () => { const p = scorer(); return !!(p && p.on && !S.local); };
const dbl = () => S.round === LAST, made = () => S.count >= TARGET;
const after = () => { const t = team(); return !t ? 0 : dbl() ? made() ? (t.score + S.count) * 2 : t.score : t.score + S.count; };
const ranking = () => S.teams.slice().sort((a, b) => b.score - a.score || a.k - b.k);
function save() { S.at = Date.now(); store(SAVE, S); }
function publish() {
  if (!room || !S) return;
  const p = scorer();
  room.send({
    game: "reel", gid: S.gid, ts: Date.now(), screen: S.screen, captain: S.captain, scorer: p ? { name: p.name, on: p.on } : null, phones: S.phones.map(x => x.id),
    level: S.level, levels: Object.entries(LEVELS).map(([k, v]) => [k, v[0]]), min: MINT, max: MAXT, target: TARGET,
    teams: S.teams.map(t => ({ k: t.k, name: t.name, col: t.col, score: t.score })), up: S.order[S.turn], next: nextName(),
    round: S.round, turns: TURNS, last: dbl(), phase: S.phase, step: S.step, tid: S.tid, paused: S.paused, rem: Math.max(0, Math.round(S.rem)), total: S.total,
    cat: S.cat && ["flip", "play", "horn", "result"].includes(S.phase) ? S.cat : null, count: S.count, seq: S.seqs[S.captain] || 0, after: after()
  });
}
const sync = () => { save(); draw(); publish(); };
// What the button after a turn leads to.
const nextName = () => S.turn + 1 < S.order.length ? byK(S.order[S.turn + 1]).name : dbl() ? "the winners" : "the scores";

/* ================= phones ================= */
const cleanName = n => String(n || "").replace(/\s+/g, " ").trim().slice(0, 16);
function onPhone(m) {
  if (!S) return;
  let p = S.phones.find(x => x.id === m.id);
  if (m.t === "join") {
    if (!p) { p = { id: m.id }; S.phones = S.phones.slice(-30).concat(p); }
    p.name = cleanName(m.name) || "Someone"; p.on = true;
    // The first phone keeps score. If it drops out it gets the job back, unless someone takes over.
    if (!S.captain) { S.captain = p.id; SFX.join(); if (S.screen !== "lobby") toast(`${p.name} is keeping score`); }
  } else if (!p) { publish(); return; }
  else if (m.t === "bye") { S.phones = S.phones.filter(x => x !== p); if (S.captain === p.id) S.captain = null; }
  else if (m.t === "drop") p.on = false;
  else if (m.t === "take") { p.on = true; S.captain = p.id; S.local = false; SFX.join(); toast(`${p.name} is keeping score`); }
  else if (m.t === "cap") {
    p.on = true;
    if (m.id !== S.captain) { publish(); return; }
    if (m.a === "tally") {
      if (!(m.seq > (S.seqs[m.id] || 0))) return;
      S.seqs[m.id] = m.seq;
      if (m.tid !== S.tid || !tally(m.d)) publish();
    } else if (m.a === "next" ? m.step === S.step : true) command(m.a, m); else publish();
    return;
  } else return;
  sync();
}

/* ================= commands, from the phone or this page ================= */
let entered = 0;
function command(a, m = {}) {
  if (S.screen === "lobby") {
    if (a === "start") startGame();
    else if (a === "addteam") { if (S.teams.length < MAXT) { S.teams.push(newTeam(S.teams)); SFX.tap(); sync(); } }
    else if (a === "delteam") { if (S.teams.length > MINT) { S.teams = S.teams.filter(t => t.k !== +m.k); SFX.tap(); sync(); } }
    else if (a === "name") { const t = byK(+m.k); if (t) { t.name = cleanName(m.text) || "The " + COLOURS.find(c => c[0] === t.col)[1]; sync(); } }
    else if (a === "level" && LEVELS[m.v]) { S.level = prefs.level = m.v; store(PREF, prefs); SFX.tap(); sync(); }
  } else if (S.screen === "game") {
    if (a === "pause") setPaused("user");
    else if (a === "resume") setPaused(false);
    else if (a === "swap") swap();
    else if (a === "end") finish(true);
    else if (a === "next" && !S.paused && performance.now() - entered > 450) next();
  } else if (a === "again") startGame();
  else if (a === "new") toLobby();
}
function tally(d) {
  if (S.screen !== "game" || S.paused || !["play", "horn", "result"].includes(S.phase)) return false;
  const was = S.count, live = S.phase !== "result";
  S.count = Math.max(0, Math.min(99, was + (d > 0 ? 1 : -1)));
  if (S.count === was) return false;
  lastAdd = S.rem; SFX.click();
  if (d > 0 && live) {
    stadium.kick();
    if (S.count > 2) SFX.hey();
    if (dbl() && S.count === TARGET) { SFX.goal(); burst(3500); speak("reel-eight", { p: 3 }); }
    else if (S.count === 10) { SFX.goal(); burst(2500); speak("reel-ten", { p: 2 }); }
    else if (S.count === 5 && !dbl()) speak("reel-five", { p: 1, chance: .5 });
  }
  save(); draw(); publish(); crowd();
  return true;
}
function setPaused(v) {
  if (S.screen !== "game" || S.paused === v || (v && !PHASES[S.phase])) return;
  S.paused = v; lastT = performance.now();
  if (v) hush();
  crowd(); sync(); focusBar();
}

/* ================= the categories ================= */
async function loadCats() {
  if (CATS) return;
  const r = await fetch("categories.txt", { cache: "no-cache" }); if (!r.ok) throw 0;
  const c = {}; let h = "";
  (await r.text()).split(/\r?\n/).forEach(l => { l = l.trim(); if (l.startsWith("##")) c[h = l.slice(2).trim()] = []; else if (l && l[0] !== "#" && c[h]) c[h].push(l); });
  if (!["Easy", "Medium", "Tricky", "Double or Bust"].every(k => c[k] && c[k].length)) throw 0;
  CATS = c;
}
// Never twice in a game, and not again on this TV until the whole list has been used.
function chooseCat() {
  const list = CATS[dbl() ? "Double or Bust" : LEVELS[S.level][1][S.round - 1]], unseen = list.filter(c => !S.seen.includes(c));
  let used = store(USED) || [], pool = unseen.filter(c => !used.includes(c));
  if (!pool.length) { used = used.filter(c => !list.includes(c)); pool = unseen.length ? unseen : list; }
  const c = shuffle(pool)[0];
  store(USED, used.concat(c)); S.seen.push(c);
  return c;
}

/* ================= the game ================= */
let starting = false, lastAdd = 0, quiet = false;
async function startGame() {
  if (starting || S.screen === "game") return;
  starting = true;
  try { await loadCats(); } catch (_) { toast("Couldn't load the categories. Check the Wi-Fi and refresh the page."); return; } finally { starting = false; }
  S = fresh(S); S.screen = "game"; S.order = S.teams.map(t => t.k);
  keepAwake(); stadium.lightsOn(); SFX.lights(); setTimeout(() => SFX.theme(), 500);
  enter("how"); speak("welcome", { p: 3, delay: 5200 });
}
function enter(phase) {
  S.phase = phase; S.step++; S.total = S.rem = PHASES[phase] || 0; S.paused = false; lastT = entered = performance.now(); lastSec = -1;
  crowd(); sync(); focusBar();
}
function next() {
  const ph = S.phase; hush();
  if (ph === "how") { S.round = 1; S.turn = 0; up(); }
  else if (ph === "up") flip();
  else if (ph === "flip") play();
  else if (ph === "result") {
    commit();
    if (S.turn + 1 < S.order.length) { S.turn++; up(); }
    else if (dbl()) finish();
    else { enter("table"); SFX.sting(); speak("reel-table", { p: 2, delay: 1200 }); }
  } else if (ph === "table") {
    S.round++; S.turn = 0;
    if (dbl()) {
      S.order = ranking().reverse().map(t => t.k); // the leaders go last, with everything to lose
      enter("dbl"); stadium.lightsOn(); SFX.lights(); setTimeout(() => SFX.sting(), 500); speak("reel-double-intro", { p: 3, delay: 1800 });
    } else up();
  } else if (ph === "dbl") up();
}
function up() { S.count = 0; S.cat = null; enter("up"); SFX.sting(); speak("reel-up", { p: 2, delay: 900, chance: S.round === 1 ? 1 : .6 }); }
function flip() { S.cat = chooseCat(); S.count = 0; S.tid++; enter("flip"); SFX.flip(); }
function play() { quiet = false; lastAdd = PHASES.play; enter("play"); SFX.whistle(); }
function swap() { if (!["flip", "play"].includes(S.phase)) return; hush(); flip(); toast("Here's a different one"); }
function result() {
  enter("result");
  const n = S.count, best = S.best ? S.best.n : 0;
  if (dbl()) {
    if (made()) { SFX.cheer(); burst(4000); speak(n > best && best ? "reel-best" : "reel-great", { p: 2, delay: 600 }); }
    else { SFX.dud(); setTimeout(() => SFX.aww(), 1200); speak("reel-bust", { p: 3, delay: 900 }); }
  } else if (n >= 8 || (best && n > best && n > 5)) { SFX.cheer(); burst(4000); speak(best && n > best ? "reel-best" : "reel-great", { p: 2, delay: 600 }); }
  else if (n <= 2) { SFX.aww(); speak("reel-poor", { p: 2, delay: 900 }); }
  else { SFX.clap(); speak("reel-fair", { p: 2, delay: 900, chance: .8 }); }
}
function commit() {
  const t = team(); if (!t) return;
  t.score = after(); t.log[S.round - 1] = dbl() ? made() ? "×2" : "Bust" : S.count;
  if (S.count > (S.best ? S.best.n : 0)) S.best = { n: S.count, k: t.k };
}
function finish(early) {
  // Ending early keeps what the team in the middle of a turn has scored. A half-played Double or Bust doesn't count.
  if (early && (S.phase === "result" || (!dbl() && ["play", "horn"].includes(S.phase)))) commit();
  hush(); S.screen = "final"; S.phase = ""; S.paused = false; S.step++; crowd(); sync();
  if (ranking()[0].score) { SFX.win(); burst(9000); confetti(140); const l = snd.line("reel-win"); if (l) snd.say("reel-win", { p: 3, delay: 4200, n: l.n }); }
  TVNav.autofocus($("final"));
}
function toLobby() { hush(); S = fresh(S); crowd(); sync(); TVNav.autofocus($("lobby")); }
// A team that has to go home early. The others carry on without them.
function dropTeam(k) {
  if (S.teams.length <= MINT) return;
  const i = S.order.indexOf(k), current = i === S.turn && ["up", "flip", "play", "horn", "result"].includes(S.phase);
  S.teams = S.teams.filter(t => t.k !== k); S.order = S.order.filter(x => x !== k);
  if (S.best && S.best.k === k) S.best = null;
  if (i >= 0 && i < S.turn) S.turn--;
  if (!current) { S.turn = Math.min(S.turn, S.order.length - 1); sync(); return; }
  menuPaused = false; hush();
  if (S.turn < S.order.length) up();
  else { S.turn = S.order.length - 1; if (dbl()) finish(); else enter("table"); }
}

/* ================= clock ================= */
let lastT = performance.now(), lastSec = -1, lastSend = 0;
setInterval(() => {
  const now = performance.now(), dt = now - lastT; lastT = now;
  if (!S || S.screen !== "game" || S.paused || !PHASES[S.phase]) return;
  S.rem -= dt;
  if (S.rem <= 0) {
    S.rem = 0;
    if (S.phase === "flip") play();
    else if (S.phase === "play") { hush(); enter("horn"); SFX.hooter(); speak("reel-over", { p: 2, delay: 900, chance: .7 }); }
    else result();
    return;
  }
  const sec = Math.ceil(S.rem / 1000);
  if (sec === lastSec) return;
  lastSec = sec; drawClock();
  if (S.phase === "flip" && sec <= 3) SFX.tick();
  if (S.phase === "play") {
    if (sec === 10) speak("reel-ten-left", { p: 2 });
    else if (sec <= 5) SFX.tick();
    else if (!quiet && sec > 12 && lastAdd - S.rem > 7000) { quiet = true; speak("reel-quiet", { p: 1 }); }
  }
  if (Date.now() - lastSend > 4000) { lastSend = Date.now(); save(); publish(); }
}, 100);

/* ================= drawing ================= */
function fit() { document.documentElement.style.fontSize = Math.max(8, Math.min(innerWidth / 64, innerHeight / 48)) + "px"; place(); }
// Tell the stadium where the pitch starts and what the page covers up.
function place() {
  if (!S) return;
  const scr = $(S.screen), edge = scr.querySelector("[data-floor]"), box = el => { const r = el.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom) }; };
  stadium.layout({ rem: parseFloat(getComputedStyle(document.documentElement).fontSize), floor: edge ? edge.getBoundingClientRect().top : innerHeight * .86, hide: [...scr.querySelectorAll("[data-solid]")].filter(e => e.offsetWidth).map(box) });
}
addEventListener("resize", fit);
function setNet(state, txt) { $("netDot").className = "dot " + state; $("netTxt").textContent = txt; }
function drawJoin() {
  if (!room) return;
  $("roomCode").textContent = $("cCode").textContent = room.code; $("joinUrl").innerHTML = $("cUrl").innerHTML = esc(room.text()).replace(/\//g, "/<wbr>");
  room.qr($("qr")); room.qr($("cqr"));
}
function draw() {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("on", s.id === S.screen));
  if (S.screen === "lobby") drawLobby(); else if (S.screen === "game") drawGame(); else drawFinal();
  place();
}
function lobbyNote() {
  if (!S || S.screen !== "lobby") return;
  const quietPage = soundOn && (!AC || AC.state !== "running"), p = scorer();
  $("startNote").innerHTML = quietPage ? "Tap the screen once for sound" : p && p.on ? `${esc(p.name)} can start it from their phone too` : `${S.teams.length} teams, about ${Math.round(S.teams.length * 3.6 + 2)} minutes`;
}
let lobbyKey = "";
function drawLobby() {
  const p = scorer(), key = S.gid + S.teams.map(t => t.k).join();
  $("joinBox").classList.toggle("has", !!(p && p.on));
  $("scorerTxt").innerHTML = p ? p.on ? `<b>${esc(p.name)}</b> is keeping score` : `${esc(p.name)}'s phone has dropped out` : "";
  // The boxes are only rebuilt when a team comes or goes, so nobody loses their place while typing.
  if (key !== lobbyKey) {
    lobbyKey = key;
    $("teams").innerHTML = S.teams.map(t => `<div class="tm" style="--c:${t.col}">${A.shirt(t.col)}<input data-name="${t.k}" maxlength="16" aria-label="Team name" autocomplete="off" enterkeyhint="done"><button type="button" class="x" data-del="${t.k}" aria-label="Remove this team" ${S.teams.length <= MINT ? "disabled" : ""}>×</button></div>`).join("") +
      (S.teams.length < MAXT ? `<button type="button" class="tm add" id="addTeam">+ Add a team</button>` : "");
  }
  $("teams").querySelectorAll("input").forEach(i => { if (i !== document.activeElement) i.value = byK(+i.dataset.name).name; });
  $("levels").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.level === S.level));
  lobbyNote();
}
const teamName = t => t ? esc(t.name) : "";
function drawClock() {
  const sec = S.phase === "play" ? Math.ceil(S.rem / 1000) : S.phase === "horn" || S.phase === "result" ? 0 : 30;
  if (drawClock.was !== sec) {
    drawClock.was = sec; $("clock").innerHTML = A.digits(sec); $("clock").classList.toggle("low", S.phase === "play" && sec <= 10);
    [...$("lamps").children].forEach((l, i) => { const c = i < sec ? sec <= 10 ? "low" : "on" : ""; if (l.className !== c) l.className = c; });
  }
  if (S.phase === "flip") { const n = Math.ceil(S.rem / 1000), el = $("mid").querySelector(".three"), t = n > 3 ? "" : String(n); if (el && el.textContent !== t) { el.textContent = t; if (el.animate && t) el.animate([{ transform: "scale(1.7)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "ease-out" }); } }
}
// The counter wheels. Each is a long strip of digits that rolls to the one it wants, the short way round.
function setWheel(w, d) {
  if (w._d === d) return;
  const strip = w.firstElementChild;
  if (w._d == null) w._at = 10 + d;
  else {
    let by = (d - w._d + 10) % 10; if (by > 5) by -= 10;
    if (w._at + by < 1 || w._at + by > 28) { w._at = 10 + w._d; strip.style.transition = "none"; strip.style.transform = `translateY(${-w._at}em)`; void strip.offsetHeight; }
    w._at += by; strip.style.transition = "";
  }
  w._d = d; strip.style.transform = `translateY(${-w._at}em)`;
}
function setCount(n) { const [a, b] = $("count").children; setWheel(a, Math.floor(n / 10)); setWheel(b, n % 10); $("count").setAttribute("aria-label", n + " so far"); }

const btn = (a, t, cls = "", more = "") => `<button type="button" data-cmd="${a}" class="${cls}" ${more}>${t}</button>`;
function barHTML() {
  const ph = S.phase, go = t => btn("next", t, "go", "data-tvfirst");
  if (S.paused) return btn("resume", "Carry on ▶︎", "go", "data-tvfirst") + btn("swap", "Swap the category", "side") + btn("end", "End the game", "side");
  if (ph === "how") return go("Let's play ▶︎");
  if (ph === "up") return go("Start the clock ▶︎");
  if (ph === "flip") return btn("swap", "Swap the category", "wide", "data-tvfirst");
  if (ph === "play" || ph === "horn") return btn("undo", "Undo", "side") + btn("add", "+1", "go plus", "data-tvfirst") + btn("pause", "Pause", "side", ph === "horn" ? "disabled" : "");
  if (ph === "result") return btn("undo", "−1", "sm") + btn("add", "+1", "sm") + go(`Next: ${esc(nextName())} ▶︎`);
  if (ph === "table") return go(S.round === TURNS ? "On to Double or Bust ▶︎" : `On to round ${S.round + 1} ▶︎`);
  return go("Let's go ▶︎");
}
function focusBar() { if (!S || S.screen !== "game") return; TVNav.autofocus($("bar").offsetWidth ? $("bar") : $("host")); }
const best = () => S.best && byK(S.best.k) ? `<small>To beat</small><b>${S.best.n}</b><small>${teamName(byK(S.best.k))}</small>` : `<small>First to set</small><small>the score to beat</small>`;
function midHTML() {
  const ph = S.phase, t = team();
  if (ph === "flip") return `<b class="three"></b>`;
  if (ph === "result") {
    if (dbl()) return made() ? `<b class="word">Doubled!</b><small>${t.score} + ${S.count}, times two</small><b class="tot">${after()}</b>` : `<b class="word bust">Bust!</b><small>Still on</small><b class="tot">${t.score}</b>`;
    return `<small>Total</small><b class="tot">${after()}</b><small>${t.score ? `${t.score} + ${S.count}` : "&nbsp;"}</small>`;
  }
  if (dbl()) return `<small>${ph === "up" ? `Get ${TARGET} to double` : made() ? "Double!" : `${TARGET - S.count} more to double`}</small><div class="pips">${Array.from({ length: TARGET }, (_, i) => `<i class="${i < S.count ? "on" : ""}"></i>`).join("")}</div><small>${ph === "up" ? `Now on ${t.score}` : "&nbsp;"}</small>`;
  return best();
}
function tableHTML() {
  let place = 0, prev = null;
  return `<h2>${S.round === TURNS ? "Before Double or Bust" : `After round ${S.round}`}</h2><table class="${S.teams.length > 4 ? "full" : ""}"><thead><tr><th></th><th></th><th class="l">Team</th>${Array.from({ length: TURNS }, (_, i) => `<th>R${i + 1}</th>`).join("")}<th>Total</th></tr></thead><tbody>${ranking().map((t, i) => {
    if (t.score !== prev) { place = i + 1; prev = t.score; }
    return `<tr style="--c:${t.col};--i:${i}"><td>${place}</td><td>${A.shirt(t.col)}</td><td class="l">${teamName(t)}</td>${Array.from({ length: TURNS }, (_, r) => `<td class="d">${t.log[r] ?? "–"}</td>`).join("")}<td class="t">${t.score}</td></tr>`;
  }).join("")}</tbody></table>`;
}
const set = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
function drawGame() {
  const ph = S.phase, t = team(), sheet = ["how", "table", "dbl"].includes(ph);
  $("roundTxt").textContent = S.round === 0 ? "How to play" : dbl() ? "Double or Bust" : `Round ${S.round} of ${TURNS}`;
  $("pips").innerHTML = Array.from({ length: LAST }, (_, i) => `<i class="${i + 1 < S.round ? "done" : i + 1 === S.round ? "now" : ""}${i === TURNS ? " x2" : ""}"></i>`).join("");
  const own = !phoneScoring(), p = scorer();
  $("hPause").disabled = !PHASES[ph] || ph === "horn"; $("hPause").classList.toggle("lit", !!S.paused);
  $("bar").classList.toggle("hide", !own); $("corner").classList.toggle("hide", !own || !!S.local);
  $("who").classList.toggle("hide", own); $("who").innerHTML = own ? "" : `<b>${esc(p.name)}</b> is keeping score`;
  if (own) set($("bar"), barHTML());
  $("sheet").classList.toggle("hide", !sheet); $("play").classList.toggle("hide", sheet);
  if (ph === "how") set($("sheet"), `<h2>Shout it out!</h2><div class="how">
    <div>${A.steps.flip}<h3>A category flips over</h3><p>You've got 30 seconds. The whole team can shout.</p></div>
    <div>${A.steps.shout}<h3>A point for each one</h3><p>Name as many as you can. Repeats don't count.</p></div>
    <div>${A.steps.dbl}<h3>Then Double or Bust</h3><p>${TURNS} turns each, then one last go to double your score.</p></div></div>`);
  else if (ph === "table") set($("sheet"), tableHTML());
  else if (ph === "dbl") set($("sheet"), `<h2 class="big">Double or Bust</h2><div class="how two"><div class="ok"><b>${TARGET} or more</b><p>Your whole score doubles</p></div><div class="no"><b>${TARGET - 1} or fewer</b><p>You get nothing for this round</p></div></div><p class="note">One turn each. ${teamName(byK(S.order[0]))} go first, and the leaders go last.</p>`);
  else if (t) {
    $("play").style.setProperty("--c", t.col); set($("tShirt"), A.shirt(t.col));
    $("tName").textContent = t.name; $("tInfo").textContent = dbl() ? "Double or Bust" : `Turn ${S.round} of ${TURNS}`;
    const shown = ph !== "up";
    $("card").classList.toggle("flipped", shown);
    // The words stay on the back until the card has turned away again.
    if (shown) { const L = S.cat.length; $("catTxt").textContent = S.cat; $("catTxt").className = L > 40 ? "xs" : L > 28 ? "s" : ""; }
    $("catFront").textContent = "You're up!";
    set($("mid"), midHTML()); $("mid").className = dbl() && ph !== "result" ? "dbl" : "";
    setCount(S.count); drawClock.was = null; drawClock();
    $("play").classList.toggle("over", ph === "horn");
  }
  set($("paused"), S.paused ? `<h2>Paused</h2><p>${S.paused === "back" ? "Picking up where you left off" : own ? "Take your time" : `${esc(p.name)} can carry on from their phone`}</p>` : ""); $("paused").classList.toggle("hide", !S.paused);
  const showUp = !sheet;
  set($("hoard"), S.teams.map(x => `<div class="hd${showUp && t === x ? " now" : ""}" style="--c:${x.col}"><span>${teamName(x)}</span><b>${x.score}</b></div>`).join(""));
}
function drawFinal() {
  const r = ranking(), top = r[0].score; $("final").classList.toggle("tight", r.length > 4);
  const champs = r.filter(t => t.score === top);
  $("finalLead").textContent = !top ? "Nobody scored a thing!" : champs.length > 1 ? "It's a draw at the top!" : "Champions!";
  $("champ").innerHTML = champs.slice(0, 3).map(t => `<div style="--c:${t.col}">${A.shirt(t.col)}<b>${teamName(t)}</b></div>`).join(""); $("champ").className = champs.length > 1 ? "many" : "";
  const b = S.best && byK(S.best.k);
  $("finalTable").innerHTML = `<table class="${r.length > 4 ? "full" : ""}"><tbody>${r.map(t => `<tr style="--c:${t.col}"><td>${1 + r.filter(x => x.score > t.score).length}</td><td>${A.shirt(t.col)}</td><td class="l">${teamName(t)}</td><td class="d">${t.log[TURNS] === "×2" ? "Doubled" : t.log[TURNS] || ""}</td><td class="t">${t.score}</td></tr>`).join("")}</tbody></table>${b ? `<p>Best turn: <b>${S.best.n}</b> by ${teamName(b)}</p>` : ""}`;
}
function confetti(n) {
  if (calm) return;
  const cols = [ranking()[0].col, "#ffffff", "#ffb52b"];
  for (let i = 0; i < n; i++) {
    const d = document.createElement("i"); d.className = "conf"; d.style.left = Math.random() * 100 + "vw"; d.style.background = cols[i % cols.length];
    d.style.animationDuration = 2.4 + Math.random() * 2.4 + "s"; d.style.animationDelay = Math.random() * .8 + "s";
    document.body.appendChild(d); setTimeout(() => d.remove(), 6200);
  }
}
function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2800); }

/* ================= buttons on this page ================= */
// +1 counts the moment it is touched, so quick taps with two thumbs all land. A remote or keyboard sends a click instead.
const press = b => { const a = b.dataset.cmd; ac(); if (a === "add") tally(1); else if (a === "undo") tally(-1); else if (a === "end") openOv("endOv"); else command(a); };
$("bar").addEventListener("pointerdown", e => { const b = e.target.closest("[data-cmd=add]"); if (b && !b.disabled) { b._touched = Date.now(); press(b); } });
$("bar").addEventListener("click", e => { const b = e.target.closest("[data-cmd]"); if (b && !(b.dataset.cmd === "add" && Date.now() - (b._touched || 0) < 1500 && e.detail)) press(b); });
$("teams").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if (b.id === "addTeam") command("addteam"); else if (b.dataset.del) command("delteam", { k: b.dataset.del }); });
$("teams").addEventListener("focusin", e => { if (e.target.dataset.name) e.target.select(); });
$("teams").addEventListener("change", e => { if (e.target.dataset.name) { command("name", { k: e.target.dataset.name, text: e.target.value }); e.target.value = byK(+e.target.dataset.name).name; } });
$("teams").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.dataset.name) e.target.blur(); });
$("levels").innerHTML = Object.entries(LEVELS).map(([k, v]) => `<button type="button" data-level="${k}">${v[0]}</button>`).join("");
$("levels").onclick = e => { const b = e.target.closest("[data-level]"); if (b) command("level", { v: b.dataset.level }); };
$("startBtn").onclick = () => { ac(); command("start"); };
$("newRoomBtn").onclick = () => { S.phones = []; S.captain = null; room.newRoom(); drawJoin(); sync(); };
const openOv = id => { $(id).classList.add("on"); TVNav.autofocus($(id)); }, closeOv = id => { $(id).classList.remove("on"); focusBar(); };
let menuPaused = false;
function menu() {
  menuPaused = !S.paused && !!PHASES[S.phase] && S.phase !== "horn"; if (menuPaused) setPaused("user");
  $("mSwap").disabled = !["flip", "play"].includes(S.phase); drawMenu(); openOv("menuOv");
}
function drawMenu() {
  const p = scorer();
  $("mLocal").textContent = phoneScoring() ? "Score on this screen" : "Score from a phone"; $("mLocal").classList.toggle("hide", !(p && p.on));
  $("mTeams").innerHTML = S.teams.map(t => `<div class="prow" style="--c:${t.col}"><span>${teamName(t)}</span><button type="button" data-drop="${t.k}" ${S.teams.length <= MINT ? "disabled" : ""}>Remove</button></div>`).join("");
}
function closeMenu() { closeOv("menuOv"); if (menuPaused) setPaused(false); menuPaused = false; }
$("hMenu").onclick = menu; $("hPause").onclick = () => command(S.paused ? "resume" : "pause"); $("mClose").onclick = closeMenu;
$("mLocal").onclick = () => { S.local = phoneScoring(); closeMenu(); sync(); focusBar(); };
$("mSwap").onclick = () => { closeMenu(); command("swap"); };
$("mEnd").onclick = () => { closeOv("menuOv"); menuPaused = false; finish(true); };
$("mQuit").onclick = () => { closeOv("menuOv"); menuPaused = false; toLobby(); };
$("mTeams").onclick = e => { const b = e.target.closest("[data-drop]"); if (!b) return; closeMenu(); dropTeam(+b.dataset.drop); };
$("mQr").onclick = () => { closeOv("menuOv"); room.qr($("qr2")); $("qrTxt").textContent = `${room.text()} · code ${room.code}`; openOv("qrOv"); };
$("qrClose").onclick = () => { closeOv("qrOv"); if (menuPaused) setPaused(false); menuPaused = false; };
$("endNo").onclick = () => closeOv("endOv"); $("endYes").onclick = () => { closeOv("endOv"); finish(true); };
$("againBtn").onclick = () => { ac(); command("again"); }; $("lobbyBtn").onclick = () => command("new");
addEventListener("tvback", e => {
  if ($("menuOv").classList.contains("on")) closeMenu(); else if ($("qrOv").classList.contains("on")) $("qrClose").click(); else if ($("endOv").classList.contains("on")) closeOv("endOv"); else if (S.screen === "game") menu(); else return;
  e.preventDefault();
});
addEventListener("keydown", e => {
  if (S.screen !== "game" || document.querySelector(".ov.on") || e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === "p") command(S.paused ? "resume" : "pause"); else if (k === "m") menu(); else if (k === "backspace") tally(-1); else if (k === "+" || k === "=") tally(1);
  else if (k === " " && !(document.activeElement && document.activeElement.matches("button"))) { e.preventDefault(); if (["play", "horn"].includes(S.phase)) tally(1); else command(S.paused ? "resume" : "next"); }
});

/* ================= keep awake, start ================= */
let wake = null;
async function keepAwake() { try { if (navigator.wakeLock && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } } catch (_) {} }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S && S.screen === "game") keepAwake(); });

$("bigLogo").innerHTML = A.logo(); $("smallLogo").innerHTML = A.logo(); // one each: their colours are looked up by id
$("sayPic").innerHTML = A.commentator();
$("lamps").innerHTML = "<i></i>".repeat(30);
$("count").innerHTML = `<div class="wheel"><div>${"<i>0</i><i>1</i><i>2</i><i>3</i><i>4</i><i>5</i><i>6</i><i>7</i><i>8</i><i>9</i>".repeat(3)}</div></div>`.repeat(2);
S = fresh();
const old = store(SAVE);
// A game that was left part way through comes back paused, behind the "Carry on or start fresh?" question.
// The lobby keeps its players after a refresh, and so does the winner's screen.
const recent = old && Date.now() - (old.at || 0) < 6 * 3600e3;
if (old && old.v === 1 && (old.screen === "game" || (recent && (old.screen === "lobby" || PRResume.reloaded)))) {
  S = old; S.phones.forEach(p => p.on = false);
  if (S.screen === "game" && PHASES[S.phase]) { if (S.phase === "horn") { S.phase = "result"; S.rem = 0; } else S.paused = "back"; }
} else if (old) save(); // a finished game is done with
lastAdd = S.rem;
loadCats().catch(() => {});
soundLabel(); draw(); fit(); crowd();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
room = PR.host({ key: "reel", onMessage: onPhone, onStatus: setNet, onReady: () => { drawJoin(); publish(); } });
drawJoin(); TVNav.autofocus();
if (S.screen === "game") PRResume.ask({ where: S.round > TURNS ? "the Double or Bust final" : S.round ? `turn ${S.round} of ${TURNS}` : "", who: S.teams.map(t => t.name), at: old.at,
  look: { bg: "#050b1c", card: "#0f1a33", ink: "#f4f7ff", go: "#ffb52b", goInk: "#1a0d00", font: '"Saira Condensed","Arial Narrow",sans-serif' },
  watch: () => [S.gid, S.screen, S.phase, S.paused],
  carry() { ac(); keepAwake(); if (S.paused) command("resume"); }, fresh() { ac(); S.teams = []; toLobby(); } });
window.__reel = { get S() { return S; }, command, tally, setRem: n => { S.rem = n; } }; // for tests
}
