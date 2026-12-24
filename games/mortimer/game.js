/* "Who Killed Uncle Mortimer?" on the TV: joins the phones to the rules (rules.js) and draws the table.
 * Everything is drawn from V, the public view, on the main TV and a second one alike. Only the main TV has S, with everybody's cards and
 * the answer in it, so keep S out of everything below "drawing". The board is one picture (tools/mortimer-art/board.py); what moves is on top. */
{
"use strict";
const $ = id => document.getElementById(id), esc = PR.esc, R = MortimerRules, M = MortimerMap, L = MortimerLines, Snd = MortimerSound, SAVE = "mortimer.v1", PREF = "mortimer.prefs", KEY = "pr.mortimer.tvkey", CH = R.WHO;
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (_) { return null; } };
const prefs = Object.assign({ sound: true }, store(PREF)), FOLLOW = PR.cleanTvCode(PR.params.get("follow")), WATCH = FOLLOW.length === 6;
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`, art = n => `background-image:url(art/${n}.webp)`, card = c => art("c-" + c), face = c => art("f-" + c), col = c => `--col:${M.SUSPECTS[c].col}`;
let room = null, G = null, V = null, tvPub = null, live = false, started = !WATCH;
const S = () => G.S;

/* ================= state ================= */
const newGid = () => Math.random().toString(36).slice(2, 9);
const lobby = keep => ({ v: 1, gid: newGid(), screen: "lobby", captain: keep ? keep.captain : null, kicked: keep ? keep.kicked : [], k: 0, paused: false, players: keep ? keep.players.filter(p => p.on || R.isBot(p.id)).map(p => Object.assign(G.newPlayer(p.id, p.name, p.char), { on: p.on, pub: p.pub })) : [] });
function boot(state) { G = R.create({ S: state, say: happened, busy: () => started && Snd.busy() }); if (!state) G.S = lobby(); }
function save() { if (WATCH || PRResume.open) return; S().at = Date.now(); store(SAVE, S()); }
function view() { const o = G.pub(), s = S(); o.gid = s.gid; o.captain = s.captain; return o; }

// What the phones need. Each player's cards are locked to their own phone before they leave this page.
const cards = {}, sentPlain = {}; let dirty = false, busy = false, lastSend = 0;
function publish() { if (WATCH || !room) return; dirty = true; if (!busy) pump(); }
async function pump() {
  busy = true;
  while (dirty) {
    const gap = 160 - (Date.now() - lastSend); if (gap > 0) await new Promise(ok => setTimeout(ok, gap)); // a relay takes ten messages a second at most
    dirty = false; lastSend = Date.now(); const s = S(), k = s.k, o = Object.assign({ game: "mortimer", ts: Date.now(), kicked: s.kicked, full: s.players.length >= R.MAX && !(s.screen === "lobby" && s.players.some(p => R.isBot(p.id))), tvKey: tvPub, cards: {} }, view());
    for (const p of s.players) if (p.pub && !R.isBot(p.id)) { const x = Object.assign(G.priv(p.id), { gid: s.gid }), plain = p.pub.x + JSON.stringify(x); if (sentPlain[p.id] !== plain) { try { cards[p.id] = await PRSecret.lock(KEY, p.pub, x); sentPlain[p.id] = plain; } catch (_) {} } if (cards[p.id]) o.cards[p.id] = cards[p.id]; }
    if (S().k !== k || S().gid !== s.gid) { dirty = true; continue; } room.send(o);
  }
  busy = false;
}
const sync = () => { save(); draw(); publish(); mirror(); };
// For a second TV: the public view and what has just happened, never S.
let news = [], mirroring = false; function mirror(what, d) { if (WATCH || !room || !room.watching) return; if (what) news.push([what, d]); if (mirroring) return; mirroring = true; queueMicrotask(() => { mirroring = false; const ev = news; news = []; room.mirror(ev); }); }

/* ================= phones ================= */
const byId = id => S().players.find(p => p.id === id), cleanName = n => String(n || "").replace(/\s+/g, " ").trim().slice(0, 14) || "Player";
function uniqueName(n, id) { let name = n, k = 2; while (S().players.some(p => p.id !== id && p.name.toLowerCase() === name.toLowerCase())) name = n.slice(0, 11) + " " + k++; return name; }
// The captain is the first to have joined whose phone is on, so they get it back after a dropout.
function fixCaptain() { const s = S(), real = s.players.filter(p => !R.isBot(p.id)), c = real.find(p => p.on) || real.find(p => p.id === s.captain) || real[0]; s.captain = c ? c.id : null; }
const freeChar = () => { const l = CH.filter(c => !S().players.some(p => p.char === c)); return l[Math.floor(Math.random() * l.length)] || CH[0]; };
const BOTS = ["Barry", "Sheila", "Trevor", "Maureen", "Kev", "Doris", "Nigel", "Brenda"], lastBot = () => S().players.filter(p => R.isBot(p.id)).pop(), anyone = () => S().players.some(p => !R.isBot(p.id)), botId = () => "bot-" + newGid();
function addBot() { const s = S(), l = BOTS.filter(n => !s.players.some(p => p.name === n + " Bot")); if (s.screen !== "lobby" || s.players.length >= R.MAX) return; addPlayer({ id: botId(), name: l[Math.floor(Math.random() * l.length)] + " Bot" }); fixCaptain(); sync(); }
function dropBot() { const s = S(), b = lastBot(); if (s.screen !== "lobby" || !b) return; s.players = s.players.filter(p => p !== b); sync(); }
function addPlayer(m) {
  const s = S(); if (s.screen !== "lobby") return; if (s.players.length >= R.MAX && lastBot() && !R.isBot(m.id)) { const b = lastBot(); s.players = s.players.filter(p => p !== b); toast(`${b.name} has made room for ${cleanName(m.name)}`); } if (s.players.length >= R.MAX) return;
  s.players.push(G.newPlayer(m.id, uniqueName(cleanName(m.name), m.id), freeChar())); happened("joined", {});
}
// A seat changes hands: everything about it, cards and all, goes with the new id.
function swapId(from, to) { const g = JSON.stringify(from), n = JSON.stringify(to); G.S = JSON.parse(JSON.stringify(S()).split(g).join(n)); delete cards[from]; delete sentPlain[from]; delete sentPlain[to]; }
function onPhone(m) {
  const s = S(); if (s.kicked.includes(m.id)) return publish(); const p = byId(m.id); let back = false;
  if (p && m.t !== "bye" && m.t !== "drop" && !p.on) { p.on = true; back = true; if (s.paused === "nophones") setPaused(false); } // a tap wakes the game as well as a "join" does
  if (m.t === "act") { if ((m.gid === s.gid && G.act(m.id, m)) || back) sync(); else publish(); return; }
  if (m.t === "key") { if (!p || !PRSecret.goodKey(m.pub)) return; p.pub = { x: m.pub.x, y: m.pub.y }; delete sentPlain[p.id]; return sync(); }
  if (m.t === "join") { if (p) { if (s.screen === "lobby") p.name = uniqueName(cleanName(m.name), p.id); } else if (s.screen === "lobby") addPlayer(m); }
  else if (m.t === "claim") { const c = byId(m.pid), bot = c && R.isBot(c.id), was = c && c.name; if (!c || (c.on && !bot) || p || typeof m.id !== "string") return publish(); if (bot) c.name = uniqueName(cleanName(m.name), c.id); c.on = true; delete c.pub; swapId(c.id, m.id); toast(bot ? `${cleanName(m.name)} has taken over from ${was}` : `${was} is back`); }
  else if (m.t === "char") { if (!p || s.screen !== "lobby" || !CH.includes(m.c)) return publish(); const q = s.players.find(x => x.char === m.c); if (q && !R.isBot(q.id)) return publish(); if (q) q.char = p.char; p.char = m.c; happened("char", {}); }
  else if (m.t === "bye") { if (!p) return; if (s.screen === "lobby") s.players = s.players.filter(x => x !== p); else p.on = false; }
  else if (m.t === "drop") { if (!p) return; p.on = false; }
  else if (m.t === "cap") { fixCaptain(); if (m.id === S().captain) command(m.a); return; }
  else return;
  fixCaptain(); const real = S().players.filter(x => !R.isBot(x.id)); if (S().paused === "nophones" && real.some(x => x.on)) setPaused(false); else if (S().screen === "game" && !S().paused && real.length && !real.some(x => x.on)) setPaused("nophones");
  sync();
}
// Buttons on the captain's phone and on the TV both come through here.
function command(a) {
  if (WATCH) return; const s = S();
  if (s.screen === "lobby") { if (a === "start") startGame(); else if (a === "bot") addBot(); else if (a === "unbot") dropBot(); }
  else if (s.screen === "game") { if (a === "pause") setPaused("user"); else if (a === "resume") setPaused(false); else if (a === "next") { if (s.paused) return setPaused(false); Snd.hush(); G.skip(); sync(); } else if (a === "end") toLobby(); }
  else if (a === "again") startGame(); else if (a === "new") toLobby();
}
function setPaused(v) { const s = S(); if (s.screen !== "game" || s.paused === v) return; s.paused = v; if (!v) lastT = performance.now(); sync(); if (!document.querySelector("#menuOv.on,#qrOv.on,#tvOv.on")) TVNav.autofocus(v ? $("pauseOv") : $("host")); }
function kick(id) { const s = S(), p = byId(id); if (!p) return; s.kicked = s.kicked.concat(id).slice(-40); if (s.screen === "game") { const b = botId(); p.name = p.name.slice(0, 10) + " Bot"; swapId(id, b); } else s.players = s.players.filter(x => x.id !== id); fixCaptain(); if (S().screen !== "lobby" && !anyone()) return toLobby(); sync(); }
// gid is new every time, so nothing a phone remembers from the last game can get into this one.
function startGame() { const s = S(); if (s.players.length < R.MIN || !anyone()) return; s.gid = newGid(); G.start(); S().shown = null; S().show = null; lastK = ""; keepAwake(); sync(); TVNav.autofocus($("host")); }
function toLobby() { G.S = lobby(S()); fixCaptain(); lastK = ""; sync(); TVNav.autofocus($("lobby")); }
function openEnvelope() { const s = S(); s.paused = false; s.k++; s.screen = "final"; s.need = null; s.d = { win: null, how: "stopped", truth: s.truth }; sync(); TVNav.autofocus($("final")); }

/* ================= sound ================= */
function happened(what, d = {}) { if (what !== "phase") mirror(what, d); Snd.heard(what, d); }
const soundLabel = () => { $("lSound").textContent = $("mSound").textContent = "Sound: " + (prefs.sound ? "on" : "off"); };
$("lSound").onclick = $("mSound").onclick = () => { prefs.sound = !prefs.sound; store(PREF, prefs); Snd.set(prefs.sound); soundLabel(); };

/* ================= drawing: from V only ================= */
function set(e, h) { if (e._h !== h) { e._h = h; e.innerHTML = h; } }
const P = id => V.players.find(p => p.id === id) || { name: "Somebody", char: "rupert" }, nm = id => esc(P(id).name), the = c => R.nameOf(c);
const die = n => { const on = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n]; return `<div class="die">${Array.from({ length: 9 }, (_, i) => `<i${on.includes(i) ? ' class="o"' : ""}></i>`).join("")}</div>`; };
function fit() {
  const w = innerWidth, h = innerHeight, low = w / h < 1.56, r = 1940 / 1412, bw = low ? Math.min(w, h * .82 * r) : Math.min(w * .775, h * r); document.documentElement.classList.toggle("low", low);
  document.documentElement.style.fontSize = Math.max(7, low ? Math.min(w / 50, h / 40) : Math.min(w / 80, h / 45)) + "px"; $("board").style.setProperty("--bw", bw + "px"); $("board").style.setProperty("--bh", bw / r + "px");
}
addEventListener("resize", fit);
function drawJoin() { if (!room) return; room.qr($("qr")); $("joinUrl").textContent = PR.joinText(); $("roomCode").textContent = room.code; }
function drawLobby() {
  const n = V.players.length, real = V.players.some(p => !R.isBot(p.id));
  set($("seats"), Array.from({ length: R.MAX }, (_, i) => V.players[i]).map(p => p ? `<div class="seat${p.on ? "" : " off"}"><span class="pic" style="${card(p.char)}"></span>${p.id === V.captain ? '<span class="cp">Captain</span>' : ""}<button type="button" class="x" data-kick="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">×</button><b>${esc(p.name)}</b></div>` : WATCH ? '<div class="seat none"><span class="pic"></span><b>&nbsp;</b></div>' : '<button type="button" class="seat none" data-bot="1"><span class="pic">Free seat<em>+ Add a bot</em></span><b>&nbsp;</b></button>').join(""));
  $("startBtn").disabled = n < R.MIN || !real; $("startNote").textContent = WATCH ? "The game starts from the main TV, or the captain’s phone." : !real ? "3 to 6 players. The first to join is the captain." : n < R.MIN ? `${plural(R.MIN - n, "more player")} needed. Bots will do.` : `${plural(n, "player")}. Ready when you are.`;
}

/* ---------- the board ---------- */
const X = x => (46 + x * 66) / 19.4 + "%", Y = y => (46 + y * 66) / 14.12 + "%"; // a place on the board, in squares, as a share of the picture
const row = (n, i, mid, gap) => mid + (i - (n - 1) / 2) * gap;
// Where everybody stands. In a room they line up below the weapons, in two rows if there are more than three.
function places(at) {
  const out = {}, inRoom = {}; CH.forEach(c => { const a = at[c]; if (a === "hall" || M.ROOMS[a]) (inRoom[a] = inRoom[a] || []).push(c); else { const [x, y] = a.split(",").map(Number); out[c] = [x + .5, y + .5]; } });
  for (const [a, l] of Object.entries(inRoom)) { if (a === "hall") { l.forEach((c, i) => { out[c] = [[10.6, 17.4, 11.8, 16.2, 10.9, 17.1][i], i < 4 ? 11 : 12.2]; }); continue; } const b = M.ROOMS[a].box, mid = b[0] + b[2] / 2, y = b[1] + b[3] - 1.5, back = l.length > 3 ? l.slice(0, l.length >> 1) : [], front = l.slice(back.length); back.forEach((c, i) => { out[c] = [row(back.length, i, mid + .55, 1.35), y - 1.15]; }); front.forEach((c, i) => { out[c] = [row(front.length, i, mid, 1.35), y]; }); }
  return out;
}
function tokens(at) { const l = {}, out = {}; R.WITH.forEach(w => (l[at[w]] = l[at[w]] || []).push(w)); for (const [r, ws] of Object.entries(l)) { const b = M.ROOMS[r].box; ws.forEach((w, i) => { out[w] = [row(ws.length, i, b[0] + b[2] / 2, Math.min(1.1, (b[2] - 2.4) / ws.length)), b[1] + .95]; }); } return out; }
const pcs = {};
function piece(id, html, x, y, cls) { let e = pcs[id]; if (!e) { e = pcs[id] = document.createElement("div"); e.innerHTML = html; $("pieces").appendChild(e); } const c = "pc " + cls, l = X(x), t = Y(y), z = cls.startsWith("wp") || cls === "env" ? 1 : 10 + Math.round(y * 4); if (e._c !== c) e.className = e._c = c; if (e._l !== l || e._t !== t) { e._l = l; e._t = t; e.style.left = l; e.style.top = t; e.style.zIndex = z; } }
function drawBoard() {
  const at = Object.assign({}, V.pieces), d = V.d, walking = V.phase === "walk", me = P(d.who || d.at).char; let step = false, gone = false;
  if (walking) { const i = Math.max(0, Math.min(d.path.length - 1, d.secret ? (V.gone > 1000 ? 1 : 0) : Math.floor((V.gone - 150) / R.T.step) + 1)); at[me] = d.path[i]; step = !d.secret && i > 0 && !M.ROOMS[d.path[i]]; gone = d.secret && V.gone > 350 && V.gone < 1500; }
  const pl = places(at), tk = tokens(V.weapons), turn = V.phase === "deal" || V.phase === "first" ? null : P(V.turn).char;
  CH.forEach(c => piece(c, `<img src="art/m-${c}.webp" alt="">`, ...pl[c], [c === turn ? "me" : "", V.players.some(p => p.char === c) ? "" : "idle", c === me && step ? "step" : "", c === me && gone ? "gone" : ""].filter(Boolean).join(" ")));
  R.WITH.forEach(w => piece("w-" + w, `<img src="art/t-${w}.webp" alt="">`, ...tk[w], "wp"));
  [-14, 0, 14].forEach((r, i) => piece("e" + i, `<img src="art/c-back.webp" alt="" style="--r:${r}deg">`, 13.98 + (i - 1) * .55, 10.35 + Math.abs(i - 1) * .1, "env"));
  // Where the dice can take them.
  let g = ""; if (V.phase === "move") { const seen = M.reach(V.pieces[me], a => CH.some(c => c !== me && V.pieces[c] === a)); for (const [a, s] of Object.entries(seen)) { if (!s.n || s.n > d.n) continue; const r = M.ROOMS[a]; if (r) g += `<b style="left:${X(r.box[0])};top:${Y(r.box[1])};width:${r.box[2] * 66 / 19.4}%;height:${r.box[3] * 66 / 14.12}%"></b>`; else { const [x, y] = a.split(",").map(Number); g += `<i style="left:${X(x + .5)};top:${Y(y + .5)}"></i>`; } } } set($("glow"), g);
}

/* ---------- beside it ---------- */
const PLAN = {
  deal: () => ["Uncle Mortimer is dead", "Dealing the cards"], first: d => [`${P(d.first).name} goes first`, "Highest roll starts"],
  turn: d => [`${P(d.who).name}’s turn`, R.isBot(d.who) ? "Thinking…" : "Roll the dice, on your phone"], rolling: d => [P(d.who).name, "Rolling…"], move: d => [P(d.who).name, `Rolled ${d.n}. Which way?`], stuck: d => [P(d.who).name, "Can’t get past anybody"],
  walk: d => [P(d.who).name, d.secret ? "Through the secret passage" : "On the move"], ask: d => [P(d.who).name, `In the ${the(d.r)}. Who do they suspect?`], end: d => [P(d.who).name, "Finished, or ready to accuse?"],
};
function drawPanel() {
  const d = V.d, f = PLAN[V.phase] || (x => [P(x.who).name, V.phase === "accused" || V.phase === "right" || V.phase === "wrong" ? "Is accusing" : "Is asking"]), [a, b] = f(d), who = V.phase === "deal" ? null : V.phase === "first" ? d.first : V.turn;
  set($("turn"), `<div class="tc" style="${card(who ? P(who).char : "back")}"></div><h2>${esc(a)}</h2><p>${esc(b)}</p>${V.phase === "move" ? `<div class="dice">${d.dice.map(die).join("")}</div>` : ""}`);
  set($("folk"), V.players.map(p => `<div class="fk${p.id === who ? " on" : ""}${p.out ? " out" : ""}" style="${col(p.char)}"><i style="${face(p.char)}"></i><b>${esc(p.name)}</b><small>${p.out ? "Out" : !p.on && !R.isBot(p.id) ? "Phone off" : plural(p.n, "card")}</small></div>`).join(""));
}

/* ---------- over it ---------- */
const trio = (d, c = "") => `<div class="cards">${[d.s, d.r, d.w].map(x => `<div class="cd ${c}" style="${card(x)}"></div>`).join("")}</div>`;
const flips = (t, w) => `<div class="cards">${[t.who, t.where, t.with].map((x, i) => `<div class="flip" style="--w:${w + i * .9}s"><i style="${card(x)}"></i><i style="${card("back")}"></i></div>`).join("")}</div>`;
// Everybody who gets asked, in order, going round from the asker.
function round(d) {
  const n = V.players.length, i = V.players.findIndex(p => p.id === d.who), l = Array.from({ length: n - 1 }, (_, k) => V.players[(i + 1 + k) % n]);
  return `<div class="row">${l.map(p => { const no = d.no.includes(p.id), has = d.from === p.id, now = d.at === p.id && V.phase === "answer"; return `<div class="wt${no || has ? " did" : ""}${now ? " now" : ""}${has ? " has now" : ""}" style="${col(p.char)}"><i style="${face(p.char)}"></i><b>${esc(p.name)}</b><em>${no ? "Nothing" : has ? "Has one" : now ? "Has one…" : "&nbsp;"}</em></div>`; }).join("")}</div>`;
}
function stage() {
  const d = V.d, say = `${nm(d.who)}: <b>${esc(the(d.s) || "")}</b>, in the <b>${esc(the(d.r) || "")}</b>, with the <b>${esc(the(d.w) || "")}</b>`;
  switch (V.phase) {
    case "deal": return ["dark", `<div class="dealt">${["Who?", "Where?", "What with?"].map((t, i) => `<div class="d3" style="--x:${25 + i * 25}%;--w:${3 + i * 1.6}s"><i></i><b>${t}</b></div>`).join("")}${Array.from({ length: 18 }, (_, i) => `<div class="d1" style="--w:${8.6 + i * .16}s;--y:${20 + (i % V.players.length) * (60 / V.players.length)}%"></div>`).join("")}<h2>Who killed Uncle Mortimer?</h2></div>`];
    case "first": return ["dark", `<div class="q"><h2>Who goes first?</h2><div class="rolls">${V.players.map(p => `<div class="${p.id === d.first ? "top" : ""}"><span class="pic" style="${col(p.char)};${face(p.char)}"></span>${esc(p.name)}<div class="dice" style="--d:4rem">${die(d.n[p.id])}</div></div>`).join("")}</div></div>`];
    case "rolling": return ["", `<div class="dice roll${V.gone > 1300 ? " still" : ""}">${d.dice.map(n => die(V.gone > 1300 ? n : 1 + Math.floor(V.gone / 110 + n) % 6)).join("")}</div>`];
    case "claim": return V.gone < 1300 ? null : ["dark", `<div class="q"><h2>Was it…?</h2>${trio(d, "in")}<p class="sub">${say}</p></div>`];
    case "pass": case "answer": return ["dark", `<div class="q"><h2>Who can show ${nm(d.who)} a card?</h2>${trio(d)}${round(d)}</div>`];
    case "shown": return ["dark", `<div class="q"><h2>${nm(d.from)} has shown ${nm(d.who)} a card</h2>${trio(d)}${round(d)}</div>`];
    case "none": return ["red", `<div class="q"><h2>Nobody can show a card!</h2>${trio(d, "lit")}${round(d)}</div>`];
    case "accused": return ["red", `<div class="q"><h2>${nm(d.who)} is accusing!</h2>${trio(d, V.gone > 4200 ? "shake" : "in")}<p class="sub">${V.gone > 4200 ? "Looking in the envelope…" : say}</p></div>`];
    case "right": return ["dark", `<div class="q"><h2>${nm(d.who)} is right!</h2>${trio(d, "lit")}<p class="sub">${say}</p></div>`];
    case "wrong": return ["red", `<div class="q"><h2>${nm(d.who)} is wrong!</h2>${trio(d)}<p class="sub">They’re out, but they still have to show their cards.</p></div>`];
  } return null;
}
function drawStage() { const s = stage(), e = $("stage"); if (!s) { e.className = ""; return; } e.className = "on " + s[0]; set(e, s[1]); }
function drawFinal() {
  const d = V.d, w = d.win && P(d.win), t = d.truth; set($("fin"), `${w ? `<h2>${esc(w.name)} wins!</h2><p>${d.how === "last" ? "Everybody else got it wrong." : "They worked it out first."}</p>` : "<h2>Here’s what happened</h2>"}${flips(t, w && d.how === "solved" ? 0 : .8)}<p>It was <b>${the(t.who)}</b>, in the <b>${the(t.where)}</b>, with the <b>${the(t.with)}</b>.</p>`);
}

let lastK = "";
function draw() {
  if (!WATCH) V = view(); if (!V) return; ["lobby", "game", "final"].forEach(s => $(s).classList.toggle("on", V.screen === s));
  const key = V.gid + "/" + V.screen + "/" + V.k; if (V.screen === "lobby") drawLobby(); else if (V.screen === "game") { drawBoard(); drawPanel(); drawStage(); } else drawFinal();
  $("pauseOv").classList.toggle("on", V.screen === "game" && !!V.paused && !document.querySelector("#menuOv.on,#qrOv.on,#tvOv.on")); $("pauseTxt").textContent = V.paused === "nophones" ? "Every phone has gone. Wake one up to carry on." : V.paused === "back" ? "The game is just as you left it." : "Nobody look at anybody’s phone.";
  if (key !== lastK || V.paused !== draw.p) { const same = key === lastK; lastK = key; draw.p = V.paused; if (started) Snd.phase(V, same); if (V.screen === "final" && !same && !WATCH) TVNav.autofocus($("final")); }
}
function toast(t) { mirror("toast", { t }); const e = $("toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 2800); }

/* ================= clock ================= */
let lastT = performance.now(), drawn = 0, saved = 0;
function tick(now) {
  const dt = Math.min(1000, now - lastT); lastT = now; if (!V || V.screen !== "game" || V.paused || PRResume.open) return;
  if (WATCH) { if (live) V.gone += dt; } else { const k = S().k, was = S().screen; G.tick(dt); if (S().k !== k || S().screen !== was) return sync(); V.gone = S().gone; if (now - saved > 5000) { saved = now; save(); } }
  if (now - drawn > 60) { drawn = now; if (V.phase === "walk") drawBoard(); else if (["rolling", "claim", "accused"].includes(V.phase)) drawStage(); }
}
function frame(now) { requestAnimationFrame(frame); tick(now); }
setInterval(() => { if (document.hidden && performance.now() - lastT > 200) tick(performance.now()); }, 250);

/* ================= TV buttons ================= */
const openOv = id => { $(id).classList.add("on"); draw(); TVNav.autofocus($(id)); }, closeOv = id => { $(id).classList.remove("on"); draw(); TVNav.autofocus($(V.screen === "game" ? "host" : V.screen)); };
$("seats").onclick = e => { const b = e.target.closest("button"), keys = !e.detail; if (!b) return; if (b.dataset.kick) kick(b.dataset.kick); else addBot(); if (keys && !document.contains(b)) TVNav.focus(document.querySelector("#seats [data-bot]") || $("startBtn")); };
$("startBtn").onclick = startGame; $("newRoomBtn").onclick = () => { const s = S(); s.players = []; s.captain = null; s.kicked = []; room.newRoom(); drawJoin(); drawTv(); sync(); };
$("howTxt").innerHTML = L.HOW.map((t, i) => `<p data-n="${i + 1}">${t}</p>`).join(""); $("howBtn").onclick = () => openOv("howOv"); $("howClose").onclick = () => closeOv("howOv");
$("hPause").onclick = () => command(S().paused ? "resume" : "pause"); $("hNext").onclick = () => command("next"); $("pGo").onclick = () => command("resume");
let menuPaused = false; const unpause = () => { if (menuPaused) setPaused(false); menuPaused = false; };
function menu() { menuPaused = !S().paused; if (menuPaused) setPaused("user"); drawMenu(); openOv("menuOv"); } function closeMenu() { $("menuOv").classList.remove("on"); unpause(); closeOv("menuOv"); }
const drawMenu = () => { $("mPlayers").innerHTML = V.players.map(p => `<div class="prow"><span>${esc(p.name)}${p.on || R.isBot(p.id) ? "" : ", phone off (a bot is playing)"}</span>${R.isBot(p.id) ? "" : `<button type="button" data-kick="${esc(p.id)}">Remove</button>`}</div>`).join(""); };
$("hMenu").onclick = menu; $("mClose").onclick = closeMenu; $("mPlayers").onclick = e => { const b = e.target.closest("[data-kick]"); if (!b) return; kick(b.dataset.kick); if (S().screen === "game") drawMenu(); else $("menuOv").classList.remove("on"); };
$("mEnd").onclick = () => { menuPaused = false; $("menuOv").classList.remove("on"); openEnvelope(); }; $("mQuit").onclick = () => { menuPaused = false; $("menuOv").classList.remove("on"); toLobby(); };
$("mTv").onclick = () => { $("menuOv").classList.remove("on"); $("tvBtn").onclick(); }; $("mQr").onclick = () => { $("menuOv").classList.remove("on"); room.qr($("qr2")); $("qrTxt").textContent = `${PR.joinText()}, code ${room.code}`; openOv("qrOv"); }; $("qrClose").onclick = () => { closeOv("qrOv"); unpause(); };
$("againBtn").onclick = startGame; $("lobbyBtn").onclick = toLobby;
addEventListener("tvback", e => { const on = id => $(id).classList.contains("on"); if (on("menuOv")) closeMenu(); else if (on("qrOv")) $("qrClose").click(); else if (on("howOv")) $("howClose").click(); else if (on("tvOv")) $("tvClose").click(); else if (V && V.screen === "game" && !WATCH) menu(); else return; e.preventDefault(); });
addEventListener("keydown", e => { if (WATCH || !V || V.screen !== "game" || document.querySelector(".ov.on:not(#pauseOv)")) return; const k = e.key.toLowerCase(); if (k === "p") command(S().paused ? "resume" : "pause"); else if (k === "n") command("next"); else if (k === "m") menu(); });
let wake = null; async function keepAwake() { try { if (navigator.wakeLock && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } } catch (_) {} }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && V && V.screen === "game") keepAwake(); });
["pointerdown", "keydown"].forEach(n => addEventListener(n, () => Snd.unlock(), { passive: true }));

/* ================= a second TV ================= */
let tvStep = 0; function drawTv() { if (!room || WATCH) return; const c = room.tvCode, n = room.watching; $("tvPick").classList.toggle("hide", tvStep > 0); $("tvShow").classList.toggle("hide", !tvStep); $("tvCode").textContent = c.slice(0, 3) + " " + c.slice(3); $("tvUrl").textContent = PR.tvText(); $("tvNote").textContent = n ? `Connected: ${plural(n, "other TV")}.` : "Nobody has typed it in yet."; $("tvBtn").textContent = n ? "Second TV: on" : "Second TV"; }
$("tvBtn").onclick = () => { tvStep = room.watching ? 1 : 0; drawTv(); openOv("tvOv"); }; $("tvMake").onclick = () => { room.makeTvCode(); tvStep = 1; drawTv(); TVNav.autofocus($("tvOv")); }; $("tvClose").onclick = $("tvX").onclick = () => { closeOv("tvOv"); unpause(); };
{ const u = new URL("tv/", PR.ROOT); if (PR.params.get("broker")) u.searchParams.set("broker", PR.params.get("broker")); $("tvLink").href = $("fLeave").href = u; }
const TROUBLE = { wait: ["Finding the main TV…", ""], none: ["Can’t find that TV", "Check the code on the main TV, and that the game is still open there."], offline: ["Can’t get online", "Check the Wi-Fi. It will keep trying."], lost: ["Lost the main TV", "It will carry on by itself when it comes back."], ended: ["The main TV has closed the room", "Ask for the new code, then type it in."] }; let trouble = "wait";
function followed(d, late = 0) {
  const n = d.V; if (d.game !== "mortimer" || !n || !Array.isArray(n.players) || n.players.some(p => !CH.includes(p.char))) return; if (V && V.k === n.k && V.gid === n.gid && Math.abs(V.gone - n.gone) < 400) n.gone = V.gone; else if (n.screen === "game" && !n.paused) n.gone += late; V = n;
  const code = PR.cleanCode(d.room); if (!room || room.code !== code) { room = { code, qr(e) { e.innerHTML = PR.qrSVG(PR.joinLink(code, d.b | 0)); } }; drawJoin(); }
  live = true; if (started) (d.ev || []).forEach(([what, x]) => { if (what === "toast") toast(x.t); else happened(what, x || {}); }); draw();
}
function followStatus(s) { trouble = s; live = s === "on"; $("netDot").className = "dot " + (live ? "on" : "wait"); $("netTxt").textContent = live ? "Following the main TV" : "Not connected"; drawFollow(); }
function drawFollow() { const ok = live && started, t = TROUBLE[trouble]; $("fTitle").textContent = t ? t[0] : "You’re in!"; $("fTxt").textContent = t ? t[1] : "This screen now follows the main TV. Join in on your own phones, with the QR code or room code."; $("fGo").classList.toggle("hide", !!t); $("fLeave").classList.toggle("hide", !t); $("followOv").classList.toggle("on", !ok); if (!ok) TVNav.autofocus($("followOv")); }
$("fGo").onclick = () => { started = true; keepAwake(); drawFollow(); lastK = ""; draw(); };

/* ================= start ================= */
const old = WATCH ? null : store(SAVE); boot(null);
if (old && old.v === 1 && (old.screen === "game" || (Date.now() - (old.at || 0) < 6 * 3600e3 && (old.screen === "lobby" || PRResume.reloaded)))) { old.players.forEach(p => { p.on = R.isBot(p.id); }); if (old.screen === "game") old.paused = "back"; boot(old); }
Snd.set(prefs.sound); soundLabel(); fit();
if (WATCH) { document.body.classList.add("follow"); drawFollow(); PR.follow({ code: FOLLOW, onData: followed, onStatus: followStatus }); }
else {
  draw(); PRSecret.keys(KEY).then(k => { tvPub = k.pub; room = PR.host({ key: "mortimer", onMessage: onPhone, peek: S, onStatus(s, t) { $("netDot").className = "dot " + s; $("netTxt").textContent = t; }, mirror: () => ({ game: "mortimer", V: view() }), onWatch(n) { drawTv(); if (S().screen === "lobby" && n) toast("Second TV connected"); }, onReady() { drawJoin(); publish(); } }); drawJoin(); TVNav.autofocus(); });
}
if (old && S() === old && old.screen === "game") PRResume.ask({ what: "game", where: `round ${old.round}`, who: old.players.map(p => p.name), at: old.at, look: { bg: "#120a07", card: "#f3e3c3", ink: "#2a1a10", go: "#a8131b", goInk: "#fff3dc", font: '"EB Garamond","IM Fell English",Georgia,serif' }, watch: () => [S().gid, S().screen, S().phase, S().paused].join(), carry() { keepAwake(); command("resume"); }, fresh() { S().players = S().players.filter(p => p.on && !R.isBot(p.id)); toLobby(); } });
requestAnimationFrame(frame);
window.__mortimer = { join: onPhone, command, get room() { return room && room.code; }, get S() { return S(); }, get G() { return G; }, get V() { return V; }, draw: sync }; // for tests
}
