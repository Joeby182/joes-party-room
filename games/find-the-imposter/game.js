/* Find the Imposter, the TV side. The TV runs the game; phones only send what was tapped.
   Every step is a phase with a clock (see PHASES). When the clock runs out, advance() moves on, so pausing and picking up
   after a refresh work the same way everywhere. Talking has no clock unless the players ask for one: total 0 means wait.

   Who the imposter is, and which square the word is in, never leave this page in the open. The dice roll on the phones, not here,
   because they point straight at the word. Each phone gets its own result locked with that phone's
   key (live/secret.js), the same size for everyone, and nothing on the TV or on another phone gives it away. */
{
const $ = id => document.getElementById(id);
const esc = PR.esc, A = FlockArt, R = ImposterRules, T = ImposterTopics, { MINP, MAXP } = R;
const SAVE = "fti.game", PREF = "fti.prefs", USED = "fti.used", KEY = "fti.tv";
const LAPS = [1, 2, 3], TALKS = [[0, "No limit"], [120, "2 mins"], [180, "3 mins"], [300, "5 mins"]];
// How long each phase lasts, in ms.
const PHASES = { intro: 22000, pick: 25000, deal: 50000, talk: 0, vote: 60000, tally: 7000, reveal: 9000, unmask: 7500, guess: 45000, answer: 7000, scores: 14000 };
const SUSPENSE = { reveal: 3600, unmask: 2400 }; // how long the sheep shakes before its fleece comes off
const { shuffle } = T, pts = n => `${n} point${n === 1 ? "" : "s"}`;
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (_) { return null; } };
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; // only decoration checks this, never the game

const prefs = Object.assign({ sound: true, laps: 1, talk: 0 }, store(PREF) || {});
const savePrefs = () => store(PREF, prefs);
let S = null, room = null, TOPICS = null, tvPub = null;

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
  baa() { tone(330, 0, .4, "sawtooth", .05, 280); }, tap() { tone(700, 0, .05); }, tick() { tone(1200, 0, .05, "square", .05); }, whoosh() { tone(260, 0, .3, "sawtooth", .04, 1300); },
  theme() { run([392, 494, 587, 784], .12, .3); }, sting() { run([196, 185], .25, .4, "sawtooth", .08); }, drum() { for (let i = 0; i < 24; i++) tone(95, i * .07, .06, "triangle", .2); },
  howl() { tone(300, 0, 1.2, "sawtooth", .08, 620); }, gasp() {}, aww() { run([392, 349], .2, .3); }, cheer() { run([523, 659, 784], .1, .3); }, clap() {}, ding() { run([1047, 1319], .08, .3); },
  dud() { run([311, 294, 277, 262], .28, .3, "sawtooth", .08); }, win() { run([523, 659, 784, 1047], .14, .5); }
};
const snd = PartyAudio.create({ pack: "imposter", voice: false, ctx: ac, on: () => soundOn, synth: SFX, map: {
  baa: "fi-baa", tap: "tap", tick: "tick", whoosh: "whoosh", theme: "fi-theme", sting: "sting", drum: "drumroll-short", howl: "fi-howl", gasp: "gasp", aww: "aww", cheer: "cheer", clap: "applause", ding: "right-soft", dud: "trombone", win: ["fi-theme", "cheer-big"]
} });
function soundLabel() { const t = snd.label(); $("mSound").textContent = t; $("lSound").textContent = t; }
function cycleSound() { ac(); snd.cycle(v => { soundOn = v; prefs.sound = v; savePrefs(); }); soundLabel(); SFX.tap(); }
$("mSound").onclick = cycleSound; $("lSound").onclick = cycleSound;
// Browsers keep a page silent until someone touches it.
let muted = false;
function soundNote() { muted = soundOn && (!AC || AC.state !== "running"); if (S && S.screen === "lobby") lobbyNote(); }
["pointerup", "keydown"].forEach(e => addEventListener(e, () => { ac(); setTimeout(soundNote, 300); }, { passive: true }));

/* ================= state =================
   Players have an id (their phone) and a k (their seat number). Cards, votes and points hang off k, so someone can come back
   on a different phone and keep them. ks is everyone in on this word, in speaking order. wn counts the words dealt. */
function fresh(keep) {
  return { v: 1, gid: Math.random().toString(36).slice(2, 9), screen: "lobby", captain: keep ? keep.captain : null, kicked: keep ? keep.kicked : [], nextK: keep ? keep.nextK : 1,
    players: keep ? keep.players.map(p => ({ ...p, score: 0, got: 0, sly: 0, sharp: 0 })) : [],
    laps: prefs.laps, talk: prefs.talk, lap: 1, started: [], seat: 0, starter: null, wn: 0, seenTopics: [], phase: "", rem: 0, total: 0, paused: false, ...noWord() };
}
const noWord = () => ({ offer: [], topic: "", words: [], word: "", imp: null, ks: [], seen: [], votes: {}, first: {}, cands: [], revote: false, out: null, shown: false, guess: null, spotted: [] });
const byId = id => S.players.find(p => p.id === id), byK = k => S.players.find(p => p.k === k), online = () => S.players.filter(p => p.on);
const nameK = k => (byK(k) || {}).name || "Someone";
const inWord = () => ["deal", "talk", "vote", "tally", "reveal", "unmask", "guess"].includes(S.phase); // cards are out and it isn't settled yet
const unmasked = () => (S.phase === "reveal" && S.shown && S.out === S.imp) || (S.phase === "unmask" && S.shown) || ["guess", "answer", "scores"].includes(S.phase);
const settled = () => S.phase === "answer" || S.phase === "scores";
const wordNo = () => ({ n: S.started.length, of: S.players.filter(p => p.on || S.started.includes(p.k)).length });
function save() { S.at = Date.now(); store(SAVE, S); }

/* What the phones get. Locking a card takes a moment, so only the newest state is ever sent. */
const cards = {}; let pubN = 0; // player id -> { for, text }
async function lockCards() {
  if (!tvPub || !S.word || !inWord()) return {};
  const out = {}, gid = S.gid, wn = S.wn, code = R.square(S.words, S.word), imp = S.imp;
  for (const p of S.players.filter(p => p.pub && S.ks.includes(p.k))) {
    const plain = [p.pub.x, gid, wn, p.k === imp].join("|");
    try { if (!cards[p.id] || cards[p.id].plain !== plain) cards[p.id] = { plain, text: await PRSecret.lock(KEY, p.pub, { g: gid, n: wn, w: p.k === imp ? "" : code }, 128) }; out[p.id] = cards[p.id].text; } catch (_) {}
  }
  return out;
}
async function publish() {
  if (!room || !S) return;
  const n = ++pubN, locked = await lockCards(); if (n !== pubN) return;
  const { n: wordN, of } = wordNo(), after = ["tally", "reveal", "unmask", "guess", "answer", "scores"].includes(S.phase);
  room.send({
    game: "imposter", gid: S.gid, ts: Date.now(), screen: S.screen, captain: S.captain, kicked: S.kicked, full: S.players.length >= MAXP, min: MINP,
    players: S.players.map(p => ({ id: p.id, k: p.k, name: p.name, col: p.col, score: p.score, on: p.on, got: p.got, kf: p.pub ? p.pub.x.slice(0, 12) : "" })),
    laps: S.laps, talk: S.talk, lap: S.lap, wordN, of, wn: S.wn, phase: S.phase, paused: S.paused, rem: Math.max(0, Math.round(S.rem)), total: S.total,
    starter: S.starter, offer: S.phase === "pick" ? S.offer : [], topic: S.topic, ks: S.ks, seen: S.seen, tvKey: tvPub, cards: locked,
    voted: Object.keys(S.votes).map(Number), cands: S.cands, revote: S.revote, shown: S.shown, out: after ? S.out : null, words: S.phase === "guess" ? S.words : [],
    imp: unmasked() ? S.imp : null, guess: settled() ? S.guess : null, word: settled() ? S.word : null
  });
}
const sync = () => { save(); draw(); publish(); };

/* ================= phones ================= */
const cleanName = n => String(n || "").replace(/\s+/g, " ").trim().slice(0, 16) || "Player";
function uniqueName(n, id) { let name = n, i = 2; while (S.players.some(p => p.id !== id && p.name.toLowerCase() === name.toLowerCase())) name = n.slice(0, 13) + " " + i++; return name; }
// The captain is the first to have joined whose phone is on, so they get it back after a dropout.
function fixCaptain() { const c = S.players.find(p => p.on) || byId(S.captain) || S.players[0]; S.captain = c ? c.id : null; }
function addPlayer(m) {
  if (S.players.length >= MAXP) return;
  const used = S.players.map(p => p.col);
  S.players.push({ id: m.id, k: S.nextK++, name: uniqueName(cleanName(m.name), m.id), col: A.COLOURS.find(c => !used.includes(c)) || A.COLOURS[0], score: 0, got: 0, sly: 0, sharp: 0, on: true, pub: null });
  SFX.baa();
  if (S.screen !== "lobby") toast(`${S.players.at(-1).name} has joined`);
}
function onPhone(m) {
  if (!S || S.kicked.includes(m.id)) { publish(); return; }
  const p = byId(m.id), now = m.g === S.gid && m.n === S.wn && !S.paused; // is this about the word being played?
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
    c.id = m.id; c.on = true; c.pub = null;
  } else if (m.t === "key") { if (!p || !PRSecret.goodKey(m.pub)) return; p.pub = { x: m.pub.x, y: m.pub.y }; }
  else if (m.t === "bye") {
    if (!p) return;
    if (S.screen === "lobby") S.players = S.players.filter(x => x !== p); else p.on = false;
  } else if (m.t === "drop") { if (!p) return; p.on = false; }
  else if (m.t === "topic") {
    if (!p || !now || S.phase !== "pick" || p.k !== S.starter || !S.offer[m.i]) return;
    deal(S.offer[m.i]); return;
  } else if (m.t === "seen") {
    if (!p || !now || S.phase !== "deal" || !S.ks.includes(p.k) || S.seen.includes(p.k)) return;
    S.seen.push(p.k); SFX.tap();
  } else if (m.t === "vote") {
    if (!p || !now || S.phase !== "vote" || !!m.r !== S.revote || !S.ks.includes(p.k) || !S.cands.includes(m.v) || m.v === p.k) { publish(); return; }
    if (!S.votes[p.k]) SFX.tap();
    S.votes[p.k] = m.v;
  } else if (m.t === "unvote") { if (!p || !now || S.phase !== "vote") return; delete S.votes[p.k]; }
  else if (m.t === "guess") {
    if (!p || !now || S.phase !== "guess" || p.k !== S.imp || !S.words.includes(m.w)) return;
    S.guess = m.w; answer(); return;
  } else if (m.t === "cap") { fixCaptain(); if (m.id === S.captain) command(m.a, m); return; }
  else return;
  fixCaptain();
  if ((S.paused === "nophones" && online().length) || (S.paused === "few" && online().length >= MINP)) { setPaused(false); return; }
  hurry(); sync();
}
// Once everyone has looked, or voted, don't make them wait for the clock.
function hurry() {
  if (S.screen !== "game") return;
  const live = S.ks.filter(k => (byK(k) || {}).on);
  if (!live.length) return;
  if (S.phase === "deal" && live.every(k => S.seen.includes(k))) S.rem = Math.min(S.rem, 900);
  if (S.phase === "vote" && voters().every(k => S.votes[k])) S.rem = Math.min(S.rem, 1800);
}
// Everyone who can vote: somebody whose only choice is themselves can't.
const voters = () => S.ks.filter(k => (byK(k) || {}).on && S.cands.some(c => c !== k));
// Buttons on the captain's phone and on the TV both come through here.
function command(a, m = {}) {
  if (S.screen === "lobby") {
    if (a === "start") startGame();
    else if (a === "laps" && LAPS.includes(m.x)) { S.laps = prefs.laps = m.x; savePrefs(); sync(); }
    else if (a === "talk" && TALKS.some(t => t[0] === m.x)) { S.talk = prefs.talk = m.x; savePrefs(); sync(); }
  } else if (S.screen === "game") {
    if (a === "pause") setPaused("user");
    else if (a === "resume") setPaused(false);
    else if (a === "next") { if (m.id && m.ph && m.ph !== S.phase) return; if (S.paused) setPaused(false); advance(); } // ph: what the captain's phone was showing, so a late tap can't skip the next step too
    else if (a === "skip") scrap("Here's a different one");
    else if (a === "end") finish();
  } else if (S.screen === "final") {
    if (a === "again") startGame(true);
    else if (a === "new") toLobby();
  }
}
function setPaused(v) {
  if (S.screen !== "game" || S.paused === v) return;
  if (!v && online().length < MINP && S.phase !== "scores") { toast(`It needs at least ${MINP} phones`); if (S.paused === "few") return; }
  S.paused = v;
  if (v) snd.hush(); else lastT = performance.now();
  sync();
  if (v) TVNav.autofocus($("main"));
}
function kick(id) {
  const i = S.players.findIndex(p => p.id === id); if (i < 0) return;
  const p = S.players[i], playing = S.ks.includes(p.k), wasImp = S.imp === p.k, wasStarter = S.starter === p.k;
  S.players.splice(i, 1); S.kicked = S.kicked.concat(id).slice(-40);
  if (i < S.seat) S.seat--;
  S.started = S.started.filter(k => k !== p.k); S.ks = S.ks.filter(k => k !== p.k); S.seen = S.seen.filter(k => k !== p.k); S.cands = S.cands.filter(k => k !== p.k); S.spotted = S.spotted.filter(k => k !== p.k);
  [S.votes, S.first].forEach(v => { delete v[p.k]; Object.keys(v).forEach(k => { if (v[k] === p.k) delete v[k]; }); });
  fixCaptain();
  if (S.screen === "game") {
    if (S.players.length < MINP) { S.players.some(x => x.score) ? finish() : toLobby(); return; }
    if (S.phase === "pick" && wasStarter) { startWord(); return; }
    if (inWord() && playing && (wasImp || S.ks.length < MINP || S.out === p.k)) { scrap("New word: that one's been called off"); return; }
    hurry();
  }
  sync();
}

/* ================= the game ================= */
async function loadTopics() {
  if (TOPICS) return;
  const r = await fetch("topics.txt", { cache: "no-cache" }); if (!r.ok) throw 0;
  const l = T.parse(await r.text()); if (l.length < 3) throw 0; TOPICS = l;
}
const usedBefore = () => Object.assign({ topics: [], words: {} }, store(USED) || {});
let starting = false;
async function startGame(again) {
  if (starting || online().length < MINP || S.screen === "game") return;
  starting = true;
  try { await loadTopics(); } catch (_) { toast("Couldn't load the topics. Check the Wi-Fi and refresh the page."); return; } finally { starting = false; }
  if (online().length < MINP || S.screen === "game") return;
  const { seenTopics } = S;
  S = fresh(S); S.seenTopics = seenTopics; S.screen = "game"; S.players = online();
  S.seat = Math.floor(Math.random() * S.players.length); // anyone could be first, then it goes round
  keepAwake(); SFX.theme();
  if (again) startWord(); else enter("intro");
}
function enter(phase, ms) {
  S.phase = phase; S.total = S.rem = ms ?? PHASES[phase]; lastT = performance.now(); lastSec = -1;
  sync();
  if (!S.paused) TVNav.autofocus($("host"));
}
function advance() {
  const ph = S.phase;
  if (ph === "intro") startWord();
  else if (ph === "pick") deal(shuffle(S.offer)[0]);
  else if (ph === "deal") enter("talk", S.talk * 1000);
  else if (ph === "talk") ballot(S.ks.slice(), false);
  else if (ph === "vote") close();
  else if (ph === "tally") afterTally();
  else if (ph === "reveal" || ph === "unmask") {
    if (!S.shown) show();
    else if (ph === "unmask" || S.out === S.imp) { enter("guess"); SFX.whoosh(); }
    else { S.shown = false; enter("unmask"); SFX.drum(); }
  }
  else if (ph === "guess") answer();
  else if (ph === "answer") scores();
  else if (ph === "scores") startWord();
}
// The next person along starts, picks the topic and speaks first. again: the same person, because the last word was called off.
function startWord(again) {
  if (online().length < MINP) { // wait where the scores go, and carry on from there when enough phones are back
    if (again) { S.started = S.started.filter(k => k !== S.starter); S.seat = Math.max(0, S.players.findIndex(p => p.k === S.starter)); }
    if (S.phase !== "scores") Object.assign(S, noWord());
    S.phase = "scores"; S.total = 1; S.rem = 0; S.paused = "few"; sync(); return;
  }
  let k = again && byK(S.starter) && byK(S.starter).on ? S.starter : R.starter(S.players, S.seat, S.started);
  if (k === null) {
    if (S.lap >= S.laps) { finish(); return; }
    S.lap++; S.started = []; k = R.starter(S.players, S.seat, S.started);
  }
  Object.assign(S, noWord()); S.players.forEach(p => p.got = 0);
  if (!S.started.includes(k)) S.started.push(k);
  S.starter = k; S.seat = (S.players.findIndex(p => p.k === k) + 1) % S.players.length; S.wn++;
  S.offer = T.offer(TOPICS, usedBefore().topics, S.seenTopics);
  S.seenTopics = S.seenTopics.concat(S.offer).slice(-30);
  enter("pick"); SFX.baa();
}
function scrap(why) {
  if (S.screen !== "game" || S.phase === "intro" || settled()) return;
  if (S.paused) { S.paused = false; }
  startWord(true); toast(why);
}
function deal(name) {
  const t = TOPICS.find(t => t.name === name), u = usedBefore(), had = u.words[name] || [], d = T.deal(t, had);
  u.topics = u.topics.filter(x => x !== name).concat(name).slice(-Math.floor(TOPICS.length * .7)); u.words[name] = had.concat(d.word).slice(-10); store(USED, u);
  S.topic = name; S.words = d.words; S.word = d.word;
  S.ks = R.order(S.players, S.starter); S.imp = shuffle(S.ks.filter(k => byK(k).on))[0]; S.seen = [];
  enter("deal"); SFX.whoosh();
}
function ballot(cands, revote) {
  S.first = revote ? S.votes : {}; S.votes = {}; S.cands = cands; S.revote = revote;
  if (!online().length) S.paused = "nophones";
  enter("vote"); SFX.sting();
}
function close() {
  const { top } = R.count(S.votes, S.cands);
  S.out = top.length === 1 ? top[0] : null;
  enter("tally", 3200 + Object.keys(S.votes).length * 350 + (S.out === null ? 1800 : 0)); SFX.whoosh();
}
function afterTally() {
  const { top } = R.count(S.votes, S.cands);
  S.shown = false;
  if (S.out !== null) { enter("reveal"); SFX.drum(); }
  else if (top.length > 1 && !S.revote) ballot(top, true);
  else { enter("unmask"); SFX.drum(); }
}
// The fleece comes off, or it doesn't.
function show() {
  S.shown = true; S.rem = Math.min(S.rem, S.total - SUSPENSE[S.phase]); sync();
  if (S.phase === "unmask") SFX.howl();
  else if (S.out === S.imp) { SFX.howl(); SFX.cheer(); }
  else { SFX.baa(); setTimeout(() => SFX.aww(), 500); }
}
function answer() {
  if (S.phase !== "guess") return;
  enter("answer"); if (S.guess === S.word) { SFX.ding(); SFX.gasp(); } else SFX.dud();
}
function scores() {
  const { pts: got, spotted } = R.points(S), caught = S.out === S.imp;
  S.spotted = spotted;
  S.players.forEach(p => { p.got = got[p.k] || 0; p.score += p.got; if (p.k === S.imp && !caught) p.sly++; if (spotted.includes(p.k)) p.sharp++; });
  enter("scores"); SFX.clap();
}
const ranking = () => S.players.slice().sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
function finish() {
  S.screen = "final"; S.phase = ""; S.paused = false; sync();
  if (S.players.some(p => p.score)) { SFX.win(); woolfall(40); } else SFX.dud();
  TVNav.autofocus($("final"));
}
function toLobby() { snd.hush(); const { seenTopics } = S; S = fresh(S); S.seenTopics = seenTopics; S.players = S.players.filter(p => p.on); fixCaptain(); sync(); TVNav.autofocus($("lobby")); }

/* ================= clock ================= */
let lastT = performance.now(), lastSec = -1, lastSend = 0;
setInterval(() => {
  const now = performance.now(), dt = now - lastT; lastT = now;
  if (!S || S.screen !== "game" || S.paused) return;
  if (Date.now() - lastSend > 5000) { lastSend = Date.now(); save(); publish(); }
  if (!S.total) return; // talking for as long as they like
  S.rem -= dt;
  if (SUSPENSE[S.phase] && !S.shown && S.total - S.rem >= SUSPENSE[S.phase]) { show(); return; }
  if (S.rem <= 0) { S.rem = 0; advance(); return; }
  drawClock();
  const sec = Math.ceil(S.rem / 1000);
  if (sec !== lastSec) { lastSec = sec; if (["vote", "guess", "talk", "pick"].includes(S.phase) && sec <= 5) SFX.tick(); }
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
const sheep = (p, mood) => A.sheep(p.col, initial(p), mood), wolf = (p, mood) => A.wolf(p.col, initial(p), mood);
function draw() {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("on", s.id === S.screen));
  document.body.classList.toggle("night", S.screen === "game" && ["reveal", "unmask"].includes(S.phase));
  if (S.screen === "lobby") drawLobby(); else if (S.screen === "game") drawGame(); else drawFinal();
}
let seenIn = new Set();
function lobbyNote() {
  const cap = byId(S.captain), n = online().length;
  $("startNote").innerHTML = (muted ? "Tap the screen once for sound. " : "") +
    (n >= MINP ? `<b>${esc(cap ? cap.name : "")}</b> is the captain and can start from their phone.` : n ? `${MINP - n} more to go. It's best with five or more.` : "One phone each. Join in the order you're sitting, so turns go round the room.");
}
function drawLobby() {
  const n = S.players.length, ae = document.activeElement, hk = ae && ae.dataset && ae.dataset.kick;
  $("pcount").textContent = n ? `${n} of ${MAXP}` : "";
  A.warm(S.players.map(p => p.col));
  $("players").innerHTML = n ? S.players.map(p => `<div class="pl${p.on ? "" : " off"}${seenIn.has(p.id) ? "" : " new"}">${sheep(p)}<b>${esc(p.name)}</b><small>${p.on ? p.id === S.captain ? "★ Captain" : "&nbsp;" : "Phone offline"}</small><button type="button" data-kick="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">×</button></div>`).join("")
    : `<div class="empty">No sheep yet<small>Point your phone camera at the code to join</small></div>`;
  S.players.forEach(p => seenIn.add(p.id));
  const act = ae && ae.dataset && ae.dataset.set;
  $("segLaps").innerHTML = LAPS.map(l => `<button type="button" data-set="laps:${l}" aria-pressed="${S.laps === l}">${l}</button>`).join("") + `<small>Everyone starts once a round${online().length >= MINP ? `: ${online().length * S.laps} words` : ""}</small>`;
  $("segTalk").innerHTML = TALKS.map(([v, l]) => `<button type="button" data-set="talk:${v}" aria-pressed="${S.talk === v}">${l}</button>`).join("");
  $("startBtn").disabled = online().length < MINP;
  lobbyNote();
  if (act) { const b = document.querySelector(`[data-set="${act}"]`); if (b) TVNav.focus(b); }
  if (hk) { const b = document.querySelector("[data-kick]"); if (b) TVNav.focus(b); }
}
const clockHTML = () => `<div class="clock" id="clock"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="rgba(10,20,17,.8)" stroke="rgba(255,246,222,.18)" stroke-width="13"/><circle id="arc" cx="50" cy="50" r="42" fill="none" stroke="#f0c469" stroke-width="13" stroke-dasharray="263.9"/></svg><b id="clockN"></b></div>`;
function drawClock() {
  const c = $("clock"); if (!c) return;
  const left = Math.max(0, S.rem), low = left <= 10000, s = Math.ceil(left / 1000), t = S.total > 90000 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : String(s);
  $("arc").setAttribute("stroke-dashoffset", (263.9 * (1 - left / (S.total || 1))).toFixed(1)); $("arc").setAttribute("stroke", low ? "#ff8a6e" : "#f0c469");
  if ($("clockN").textContent !== t) $("clockN").textContent = t;
  c.classList.toggle("low", low);
}
const size = w => { const long = Math.max(...w.split(/[\s-]/).map(x => x.length)); return w.length > 19 || long > 12 ? "s" : w.length > 15 || long > 10 ? "m" : ""; };
function boardHTML(sub, clock) {
  const done = S.phase === "answer", hit = S.guess === S.word;
  const ax = t => `<b class="ax">${t}</b>`;
  return `<div class="panel board"><div class="btop"><h2>${esc(S.topic)}</h2><p>${sub}</p>${clock ? clockHTML() : ""}</div><div class="words${done ? " done" : ""}">${ax("")}${[..."ABCD"].map(ax).join("")}${S.words.map((w, i) => `${i % 4 ? "" : ax(1 + i / 4)}<div class="${size(w)}${done && w === S.word ? hit ? " was yes" : " was" : ""}${done && !hit && w === S.guess ? " bad" : ""}">${esc(w)}</div>`).join("")}</div></div>`;
}
const chip = (k, i) => { const p = byK(k); return p ? `<span style="--c:${p.col};--i:${i}">${esc(p.name)}</span>` : ""; };
function tallyHTML() {
  const { rows, top } = R.count(S.votes, S.cands), l = rows.filter(r => r.by.length), n = l.length; let i = 0;
  if (!n) return `<div class="lead"><span class="sign">Nobody voted!</span></div>`;
  return `<div class="panel tally${n > 6 ? " many" : ""}"><h2>${S.out !== null ? "The votes are in" : S.revote ? "Still a tie! Nobody goes out" : "It's a tie! Vote again"}</h2>${l.map(r => { const p = byK(r.k); return `<div class="trow${top.includes(r.k) ? " top" : ""}">${sheep(p, top.includes(r.k) ? "sad" : "")}<b>${esc(p.name)}</b><div class="chips">${r.by.map(k => chip(k, i++)).join("")}</div><div class="n">${r.by.length}</div></div>`; }).join("")}</div>`;
}
function spotHTML() {
  if (S.phase === "reveal") {
    const p = byK(S.out), yes = S.out === S.imp;
    if (!S.shown) return `<div class="spot wait">${sheep(p, "shifty")}<h2>Is it ${esc(p.name)}?</h2><p>The most votes. Let's have that fleece off…</p></div>`;
    return yes ? `<div class="spot out wolf">${wolf(p, "caught")}<h2>${esc(p.name)} is the imposter!</h2><p>Caught. But they still get one guess at the word.</p></div>`
      : `<div class="spot out bad">${sheep(p, "sad")}<h2>${esc(p.name)} is not the imposter</h2><p>Just a sheep. So who was it?</p></div>`;
  }
  if (!S.shown) return `<div class="spot wait"><div style="display:flex;gap:1rem">${S.ks.filter(k => k !== S.out).slice(0, 3).map(k => `<div>${sheep(byK(k), "shifty").replace("<svg", '<svg style="height:20rem"')}</div>`).join("")}</div><h2>The imposter was…</h2></div>`;
  const p = byK(S.imp);
  return `<div class="spot out wolf">${wolf(p)}<h2>${esc(p.name)}!</h2><p>They got away with it. Do they know the word too?</p></div>`;
}
const andList = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l.at(-1);
function scoresHTML() {
  const r = ranking(), rows = r.length > 5 ? Math.ceil(r.length / 2) : r.length, caught = S.out === S.imp; let place = 0, prev = null;
  const who = esc(nameK(S.imp)), sp = S.spotted.map(k => esc(nameK(k)));
  return `<div class="panel scores"><div class="what"><h2>${caught ? `${who} was caught!` : `${who} got away with it!`}</h2>The word was <b>${esc(S.word)}</b>, and ${who} ${S.guess === S.word ? "guessed it" : S.guess ? `guessed ${esc(S.guess)}` : "didn't guess"}. ${sp.length ? `${sp.length > 5 ? `${sp.length} of you` : andList(sp)} voted for the imposter.` : "Nobody voted for the imposter."}</div>
    <div class="srows" style="--r:${rows}">${r.map((p, i) => { if (p.score !== prev) { place = i + 1; prev = p.score; } return `<div class="srow${place === 1 && p.score ? " first" : ""}" style="--c:${p.col}"><em>${place}</em><span>${esc(p.name)}</span>${p.k === S.imp ? "<u>Imposter</u>" : ""}<small>${p.got ? "+" + p.got : ""}</small><i>${p.score}</i></div>`; }).join("")}</div></div>`;
}
let drawn = "";
function drawGame() {
  const ph = S.phase, w = wordNo(), st = byK(S.starter);
  $("roundTxt").textContent = ph === "intro" ? "How to play" : `Round ${S.lap} of ${S.laps}`;
  $("wordTxt").textContent = ph === "intro" ? "It only takes a minute" : `Word ${w.n} of ${w.of}`;
  $("hNext").disabled = !!S.paused;
  // Someone looking, voting or joining doesn't redraw the big panel, so nothing on it flickers.
  const key = [S.gid, S.wn, ph, S.paused, S.revote, S.shown, S.lap].join("|"), el = $("main");
  if (key !== drawn) {
    drawn = key; let h = "";
    if (ph === "intro") h = `<div class="steps">
      <div class="panel step"><div class="pic"><div class="dice2">${A.face("C")}${A.face("2")}</div></div><h3>The dice</h3><p>Roll on your phone to find the secret square on the TV. The imposter only gets question marks.</p></div>
      <div class="panel step"><div class="pic"><div class="say">Garlic!</div></div><h3>Say one word</h3><p>Prove you know it, but don't make it easy. The imposter is listening.</p></div>
      <div class="panel step"><div class="pic">${A.wolf("#e5412d", "?")}</div><h3>Vote</h3><p>Talk it over, then vote on your phone. An imposter who isn't voted out gets 2 points.</p></div>
      <div class="panel step"><div class="pic">${A.sheep("#2f7fd6", "?", "happy")}</div><h3>Points</h3><p>Voted out? 1 point to everyone else. Vote for the imposter, get 1 more. The imposter gets 1 for guessing the word.</p></div></div>`;
    else if (ph === "pick") h = `<div class="pick"><div class="lead sign">${esc(st.name)} is picking the topic<small>They'll go first this time</small></div><div class="three">${S.offer.map(t => `<div class="panel">${esc(t)}</div>`).join("")}</div></div>`;
    else if (ph === "deal") h = boardHTML(`<b>Roll the dice on your phone</b> to find the secret square.`);
    else if (ph === "talk") h = boardHTML(`<b>${esc(nameK(S.ks[0]))} goes first.</b> Say one word each, in order, then talk it over.`, S.total);
    else if (ph === "vote") h = `<div class="ballot"><div class="sign"><div class="lead">${S.revote ? "It's a tie! Vote again" : "Who's the imposter?"}<small>${S.revote ? `Is it ${andList(S.cands.map(k => esc(nameK(k)))).replace(/ and ([^ ].*)$/, " or $1")}?` : "Vote on your phone"}</small></div>${clockHTML()}</div><div class="sign in" id="inN"></div></div>`;
    else if (ph === "tally") h = tallyHTML();
    else if (ph === "reveal" || ph === "unmask") h = spotHTML();
    else if (ph === "guess") h = boardHTML(`<b>${esc(nameK(S.imp))} is guessing the word.</b> No clues, everybody!`, true);
    else if (ph === "answer") h = boardHTML(S.guess === S.word ? `<b>Yes! It was ${esc(S.word)}.</b> A point for ${esc(nameK(S.imp))}.` : `${S.guess ? `${esc(nameK(S.imp))} said ${esc(S.guess)}.` : "No guess."} <b>It was ${esc(S.word)}.</b>`);
    else if (ph === "scores") h = scoresHTML();
    el.innerHTML = h + (S.paused ? `<div id="pausedBox" class="panel"><h2>${S.paused === "few" ? "Waiting for players" : "Paused"}</h2><p>${S.paused === "few" ? `It needs at least ${MINP} phones. It'll carry on by itself.` : S.paused === "nophones" ? "Waiting for a phone to come back" : S.paused === "back" ? "Picking up where you left off" : "Take your time"}</p><div>${S.paused === "few" ? "" : `<button type="button" class="go" data-cmd="resume" data-tvfirst>Carry on</button>`}<button type="button" data-cmd="end"${S.paused === "few" ? " data-tvfirst" : ""}>End the game</button></div></div>` : "");
  }
  if ($("inN")) $("inN").textContent = `${voters().filter(k => S.votes[k]).length} of ${voters().length} votes in`;
  drawClock(); drawFlock();
}
$("main").addEventListener("click", e => { const b = e.target.closest("[data-cmd]"); if (b) { ac(); command(b.dataset.cmd); } });

// Everyone along the front, in speaking order once the cards are out. Each one is only redrawn when it changes.
let flockKey = "";
function drawFlock() {
  const ph = S.phase, el = $("flock"), l = S.ks.length ? S.ks.map(byK).filter(Boolean).concat(S.players.filter(p => !S.ks.includes(p.k))) : S.players;
  const key = S.gid + l.map(p => p.k + p.name).join();
  if (key !== flockKey) { flockKey = key; el.className = l.length > 8 ? "many" : ""; el.innerHTML = l.map(p => `<div class="fl"><i></i><div class="sv"></div><b>${esc(p.name)}</b><em></em></div>`).join(""); }
  l.forEach((p, i) => {
    const d = el.children[i], em = d.querySelector("em"), playing = S.ks.includes(p.k), num = d.querySelector("i"), isImp = unmasked() && p.k === S.imp;
    let t = `${p.score} pt${p.score === 1 ? "" : "s"}`, ok = "", mood = "";
    if (S.ks.length && !playing) t = "Next word";
    else if (!p.on) t = "Phone off";
    else if (ph === "pick") { if (p.k === S.starter) { t = "Picking"; ok = "ok"; } }
    else if (ph === "deal") { const s = S.seen.includes(p.k); t = s ? "✓ Ready" : "Rolling"; ok = s ? "ok" : ""; }
    else if (ph === "talk") t = i === 0 ? "Goes first" : "";
    else if (ph === "vote") { const s = S.votes[p.k]; t = s ? "✓ Voted" : voters().includes(p.k) ? "Voting" : "No vote"; ok = s ? "ok" : ""; }
    else if (ph === "scores" && p.got) { t = "+" + p.got; ok = "ok"; mood = "happy"; }
    else if (["tally", "reveal", "unmask", "guess", "answer"].includes(ph)) t = "";
    const art = isImp ? wolf(p, S.out === S.imp ? "caught" : "") : sheep(p, mood), ak = isImp + mood + S.out;
    if (d.dataset.a !== ak) { d.dataset.a = ak; d.querySelector(".sv").innerHTML = art; }
    const c = ["fl", p.on ? "" : "off", S.ks.length && !playing ? "sit" : "", i === 0 && S.ks.length ? "first" : ""].filter(Boolean).join(" "); if (d.className !== c) d.className = c;
    const n = playing && ["deal", "talk"].includes(ph); num.style.display = n ? "" : "none"; if (n) num.textContent = i + 1;
    if (em.textContent !== t) em.textContent = t; em.className = ok;
  });
}
// Two little prizes at the end.
function awards() {
  const best = f => { const r = S.players.slice().sort((a, b) => b[f] - a[f]); return r[0] && r[0][f] && (!r[1] || r[1][f] < r[0][f]) ? r[0] : null; }, sly = best("sly"), sharp = best("sharp"), out = [];
  if (sly) out.push(["Best sheep's clothing", `${esc(sly.name)} got away with it ${sly.sly === 1 ? "once" : sly.sly === 2 ? "twice" : sly.sly + " times"}`]);
  if (sharp && sharp.sharp > 1) out.push(["Best sheepdog", `${esc(sharp.name)} spotted the imposter ${sharp.sharp === 2 ? "twice" : sharp.sharp + " times"}`]);
  return out;
}
function drawFinal() {
  const r = ranking(), top = r[0] ? r[0].score : 0, champs = top ? r.filter(p => p.score === top) : [];
  $("finalLead").textContent = !top ? "Not a single point all night!" : champs.length > 1 ? "It's a tie at the top!" : `${champs[0].name} wins!`;
  const place = p => 1 + r.filter(x => x.score > p.score).length, three = top ? r.slice(0, Math.max(3, Math.min(5, champs.length))) : [];
  const order = three.length === 3 ? [three[1], three[0], three[2]] : three, H = { 1: "9.2rem", 2: "7.2rem", 3: "6rem" };
  $("podium").innerHTML = order.map(p => { const n = place(p); return `<div class="pod p${n}">${n === 1 ? `<div class="ros">${A.rosette("1st")}</div>` : ""}${sheep(p, n === 1 ? "happy" : "")}<div class="bale" style="--h:${H[n]};--f:${p.name.length > 11 ? 1.1 : 1.35}rem"><span>${esc(p.name)}</span><b>${pts(p.score)}</b></div></div>`; }).join("");
  $("rest").innerHTML = r.slice(three.length).map(p => `<span style="--c:${p.col}">${place(p)}. ${esc(p.name)}: ${p.score}</span>`).join("");
  $("awards").innerHTML = awards().map(([h, t]) => `<div class="panel award"><h3>${h}</h3><p>${t}</p></div>`).join("");
}
function woolfall(n) { // tufts of wool instead of confetti
  if (calm) return;
  for (let i = 0; i < n; i++) {
    const d = document.createElement("i"); d.className = "conf"; d.style.left = Math.random() * 100 + "vw"; d.style.animationDuration = 3.5 + Math.random() * 3 + "s"; d.style.animationDelay = Math.random() * 1.2 + "s";
    document.body.appendChild(d); setTimeout(() => d.remove(), 8000);
  }
}
function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2800); }

/* ================= TV buttons ================= */
const openOv = id => { $(id).classList.add("on"); TVNav.autofocus($(id)); }, closeOv = id => { $(id).classList.remove("on"); if (S.screen === "game") TVNav.autofocus($(S.paused ? "main" : "host")); };
$("players").onclick = e => { const b = e.target.closest("[data-kick]"); if (b) kick(b.dataset.kick); };
document.querySelector(".sets").onclick = e => { const b = e.target.closest("[data-set]"); if (!b) return; const [a, x] = b.dataset.set.split(":"); command(a, { x: +x }); SFX.tap(); };
$("startBtn").onclick = () => { ac(); startGame(); };
$("newRoomBtn").onclick = () => { S.players = []; S.captain = null; S.kicked = []; room.newRoom(); drawJoin(); sync(); };
$("hPause").onclick = () => command(S.paused ? "resume" : "pause");
$("hNext").onclick = () => command("next");
let menuPaused = false;
function menu() {
  menuPaused = !S.paused; if (menuPaused) setPaused("user");
  $("mSkip").disabled = S.phase !== "pick" && !inWord(); drawMenuPlayers(); openOv("menuOv");
}
const unpause = () => { if (menuPaused && S.paused === "user") setPaused(false); menuPaused = false; };
function closeMenu() { closeOv("menuOv"); unpause(); }
const drawMenuPlayers = () => { $("mPlayers").innerHTML = S.players.map(p => `<div class="prow"><span>${esc(p.name)}, ${pts(p.score)}${p.on ? "" : ", phone offline"}</span><button type="button" data-kick="${esc(p.id)}">Remove</button></div>`).join(""); };
$("hMenu").onclick = menu; $("mClose").onclick = closeMenu;
$("mPlayers").onclick = e => { const b = e.target.closest("[data-kick]"); if (!b) return; kick(b.dataset.kick); if (S.screen !== "game") closeOv("menuOv"); else drawMenuPlayers(); };
$("mSkip").onclick = () => { closeMenu(); command("skip"); };
$("mEnd").onclick = () => { closeOv("menuOv"); menuPaused = false; finish(); };
$("mQuit").onclick = () => { closeOv("menuOv"); menuPaused = false; toLobby(); };
$("mQr").onclick = () => { closeOv("menuOv"); room.qr($("qr2")); $("qrTxt").textContent = `${room.text()} and the code ${room.code}`; openOv("qrOv"); };
$("qrClose").onclick = () => { closeOv("qrOv"); unpause(); };
$("againBtn").onclick = () => { ac(); startGame(true); };
$("lobbyBtn").onclick = toLobby;
addEventListener("tvback", e => {
  if ($("menuOv").classList.contains("on")) closeMenu(); else if ($("qrOv").classList.contains("on")) $("qrClose").click(); else if (S.screen === "game") menu(); else return;
  e.preventDefault();
});
addEventListener("keydown", e => {
  if (S.screen !== "game" || document.querySelector(".ov.on")) return;
  const k = e.key.toLowerCase();
  if (k === "p") command(S.paused ? "resume" : "pause"); else if (k === "n" && !S.paused) command("next"); else if (k === "m") menu();
});

/* ================= keep awake, start ================= */
let wake = null;
async function keepAwake() { try { if (navigator.wakeLock && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } } catch (_) {} }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S && S.screen === "game") keepAwake(); });

document.head.appendChild(Object.assign(document.createElement("style"), { textContent: A.LOGOCSS + A.DICECSS }));
$("set").innerHTML = A.field(); $("dusk").innerHTML = A.night(); $("bigLogo").innerHTML = $("smallLogo").innerHTML = A.logo();
$("billA").innerHTML = A.sheep("#2f7fd6", "", "shifty"); $("billB").innerHTML = A.wolf("#e5412d", "");
S = fresh();
const old = store(SAVE);
// A game that was left part way through comes back paused, behind the "Carry on or start fresh?" question.
// The lobby keeps its players after a refresh, and so does the winner's screen.
const recent = old && Date.now() - (old.at || 0) < 6 * 3600e3;
if (old && old.v === 1 && (old.screen === "game" || (recent && (old.screen === "lobby" || PRResume.reloaded)))) {
  S = old; S.players.forEach(p => p.on = false);
  if (S.screen === "game") S.paused = "back";
} else if (old) save(); // a finished game is done with
S.players.forEach(p => seenIn.add(p.id));
loadTopics().catch(() => {});
soundLabel(); draw(); soundNote();
PRSecret.keys(KEY).then(k => { tvPub = k.pub; publish(); }).catch(() => toast("This browser can't keep the cards secret. Try another one."));
room = PR.host({ key: "imposter", onMessage: onPhone, peek: () => S, onStatus: setNet, onReady: () => { drawJoin(); publish(); } });
drawJoin(); TVNav.autofocus();
if (S.screen === "game") PRResume.ask({ where: S.wn ? `round ${S.lap} of ${S.laps}` : "", who: S.players.map(p => p.name), at: old.at,
  look: { bg: "#4b9a45", card: "#fffaf0", ink: "#2b2a3a", go: "#ffd23f", goInk: "#2b2a3a", font: "Figtree,system-ui,sans-serif" },
  watch: () => [S.gid, S.screen, S.phase, S.paused],
  async carry() { ac(); keepAwake(); await loadTopics().catch(() => {}); if (S.paused) { S.paused = false; lastT = performance.now(); sync(); } }, fresh() { ac(); toLobby(); } });
window.__fti = { get S() { return S; }, command, setRem: n => { S.rem = n; } }; // for tests
}
