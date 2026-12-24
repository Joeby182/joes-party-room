/* The Will on the TV: joins the phones to the rules (rules.js) and draws the night.
 * Everything is drawn from V, the public view, on the main TV and a second one alike. Only the main TV has S, with the secrets
 * in it, and only it may read G. Draw code that touches S would work here and give secrets away on nobody's screen but yours:
 * keep it out of everything below "drawing". */
{
"use strict";
const $ = id => document.getElementById(id), esc = PR.esc, R = WillRules, T = WillWords, GM = WillGames, SOLO = PR.params.has("solo") /* inside solo.html: the TV and a phone together on one phone */, SAVE = SOLO ? "thewill.solo" : "thewill.v1", PREF = "thewill.prefs", USED = "thewill.used", KEY = "pr.will.tvkey", MAXP = R.MAX, CH = R.PEOPLE;
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (_) { return null; } };
const prefs = Object.assign({ len: "normal", sound: true, explain: true }, store(PREF)), FOLLOW = PR.cleanTvCode(PR.params.get("follow")), WATCH = FOLLOW.length === 6, demo = Math.min(MAXP, +PR.params.get("demo") || 0);
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
let room = null, G = null, V = null, tvPub = null, live = false, started = !WATCH;
const S = () => G.S;

/* ================= state ================= */
const lobby = keep => ({ v: 1, gid: Math.random().toString(36).slice(2, 9), screen: "lobby", len: prefs.len, captain: keep ? keep.captain : null, kicked: keep ? keep.kicked : [], k: 0, paused: false, players: keep ? keep.players.filter(p => p.on || R.isBot(p.id)).map(p => Object.assign(G.newPlayer(p.id, p.name, p.char), { on: p.on, pub: p.pub })) : [] });
function boot(state) { G = R.create({ minis: GM.list, secrets: 12, recent: store(USED) || [], say: happened, S: state }); if (!state) G.S = lobby(); }
function save() { if (WATCH || demo || PRResume.open) return; S().at = Date.now(); store(SAVE, S()); }
function view() { const o = G.pub(), s = S(); o.gid = s.gid; o.captain = s.captain; o.why = s.paused; o.tip = s.paused === "tip" ? s.tip : null; o.how = s.screen === "lobby" ? s.how : null; return o; }

// What the phones need. Each player's secrets are locked to their own phone before they leave this page.
const cards = {}, sentPlain = {}; let dirty = false, busy = false, lastSend = 0;
function publish() { if (WATCH || !room) return; dirty = true; if (!busy) pump(); }
async function pump() {
  busy = true;
  while (dirty) {
    const gap = 160 - (Date.now() - lastSend); if (gap > 0) await new Promise(ok => setTimeout(ok, gap)); // a relay takes ten messages a second at most
    dirty = false; lastSend = Date.now(); const s = S(), o = Object.assign({ game: "thewill", ts: Date.now(), kicked: s.kicked, full: s.players.length >= MAXP && !(s.screen === "lobby" && s.players.some(p => R.isBot(p.id))), tvKey: tvPub, cards: {} }, view());
    const k = s.k; for (const p of s.players) if (p.pub && !R.isBot(p.id)) { const plain = JSON.stringify([p.pub.x, Object.assign(G.priv(p.id) || {}, { gid: s.gid })]); if (sentPlain[p.id] !== plain) { try { cards[p.id] = await WillSecret.lock(KEY, p.pub, Object.assign(G.priv(p.id) || {}, { gid: s.gid })); sentPlain[p.id] = plain; } catch (_) {} } if (cards[p.id]) o.cards[p.id] = cards[p.id]; }
    if (S().k !== k) { dirty = true; continue; } room.send(o);
  }
  busy = false;
}
const sync = () => { save(); draw(); publish(); mirror(); };
// For a second TV: the public view and what has just happened, never S. Sent once everything in this go is done.
let news = [], mirroring = false; function mirror(what, d) { if (WATCH || !room || !room.watching) return; if (what) news.push([what, d]); if (mirroring) return; mirroring = true; queueMicrotask(() => { mirroring = false; const ev = news; news = []; room.mirror(ev); }); }

/* ================= phones ================= */
const byId = id => S().players.find(p => p.id === id), cleanName = n => String(n || "").replace(/\s+/g, " ").trim().slice(0, 14) || "Player";
function uniqueName(n, id) { let name = n, k = 2; while (S().players.some(p => p.id !== id && p.name.toLowerCase() === name.toLowerCase())) name = n.slice(0, 11) + " " + k++; return name; }
// The captain is the first to have joined whose phone is on, so they get it back after a dropout.
function fixCaptain() { const s = S(), real = s.players.filter(p => !R.isBot(p.id)), c = real.find(p => p.on) || real.find(p => p.id === s.captain) || real[0]; s.captain = c ? c.id : null; }
const freeChar = () => { const l = CH.filter(c => !S().players.some(p => p.char === c)); return l[Math.floor(Math.random() * l.length)] || CH[0]; };
const BOTS = ["Barry", "Sheila", "Trevor", "Maureen", "Kev", "Doris", "Nigel", "Brenda"], lastBot = () => S().players.filter(p => R.isBot(p.id)).pop(), anyone = () => S().players.some(p => !R.isBot(p.id)), botId = () => "bot-" + Math.random().toString(36).slice(2, 9);
function addBot() { const s = S(), l = BOTS.filter(n => !s.players.some(p => p.name === n + " Bot")); if (s.screen !== "lobby" || s.players.length >= MAXP) return; addPlayer({ id: botId(), name: l[Math.floor(Math.random() * l.length)] + " Bot" }); fixCaptain(); sync(); }
function dropBot() { const s = S(), b = lastBot(); if (s.screen !== "lobby" || !b) return; s.players = s.players.filter(p => p !== b); sync(); }
function addPlayer(m) {
  const s = S(); if (s.screen !== "lobby") return; if (s.players.length >= MAXP && lastBot() && !R.isBot(m.id)) { const b = lastBot(); s.players = s.players.filter(p => p !== b); toast(`${b.name} has made room for ${cleanName(m.name)}`); } if (s.players.length >= MAXP) return;
  s.players.push(G.newPlayer(m.id, uniqueName(cleanName(m.name), m.id), freeChar())); happened("joined", {});
}
// A seat changes hands: everything about it, secrets and all, goes with the new id.
function swapId(from, to) { const g = JSON.stringify(from), n = JSON.stringify(to); G.S = JSON.parse(JSON.stringify(S()).split(g).join(n)); delete cards[from]; delete sentPlain[from]; delete sentPlain[to]; }
function onPhone(m) {
  const s = S(); if (s.kicked.includes(m.id)) return publish(); const p = byId(m.id); let back = false;
  if (p && m.t !== "bye" && m.t !== "drop" && !p.on) { p.on = true; back = true; if (s.paused === "nophones") setPaused(false); } // whatever it said first: a tap or a key must wake the night as well as a "join"
  if (m.t === "act") { const k = s.k, did = G.act(m.id, m); if (S().k !== k || back) return sync(); if (did) { if (s.phase === "mg") { if (m.g != null || m.d != null || m.f) publish(); } else sync(); } return; }
  if (m.t === "key") { if (!p || !WillSecret.goodKey(m.pub)) return; p.pub = { x: m.pub.x, y: m.pub.y }; delete sentPlain[p.id]; return sync(); }
  if (m.t === "join") { if (p) { if (s.screen === "lobby") p.name = uniqueName(cleanName(m.name), p.id); } else if (s.screen === "lobby") addPlayer(m); }
  else if (m.t === "claim") { const c = byId(m.pid), bot = c && R.isBot(c.id), was = c && c.name; if (!c || (c.on && !bot) || p || typeof m.id !== "string") return publish(); if (bot) c.name = uniqueName(cleanName(m.name), c.id); c.on = true; delete c.pub; swapId(c.id, m.id); toast(bot ? `${cleanName(m.name)} has taken over from ${was}` : `${was} is back`); }
  else if (m.t === "char") { if (!p || s.screen !== "lobby" || !CH.includes(m.c)) return publish(); const q = s.players.find(x => x.char === m.c); if (q && !R.isBot(q.id)) return publish(); if (q) q.char = p.char; p.char = m.c; happened("char", { char: m.c }); }
  else if (m.t === "bye") { if (!p) return; if (s.screen === "lobby") s.players = s.players.filter(x => x !== p); else p.on = false; }
  else if (m.t === "drop") { if (!p) return; p.on = false; }
  else if (m.t === "cap") { fixCaptain(); if (m.id === S().captain) command(m.a, m); return; }
  else return;
  fixCaptain(); const real = S().players.filter(x => !R.isBot(x.id)); if (S().paused === "nophones" && real.some(x => x.on)) setPaused(false); else if (S().screen === "game" && !demo && !S().paused && real.length && !real.some(x => x.on)) setPaused("nophones");
  sync();
}
// Buttons on the captain's phone and on the TV both come through here.
function command(a, m = {}) {
  if (WATCH) return; const s = S();
  if (s.screen === "lobby") { if (a === "len" && R.LENGTHS[m.len]) { s.len = prefs.len = m.len; store(PREF, prefs); sync(); } else if (a === "start") startGame(); else if (a === "bot") addBot(); else if (a === "unbot") dropBot(); else if (a === "how") how(m.i); }
  else if (s.screen === "game") { if (a === "pause") setPaused("user"); else if (a === "resume") setPaused(false); else if (a === "next") { if (s.paused) return setPaused(false); if (["dark", "name", "breath"].includes(s.phase)) return; if (s.phase === "mg") return; skip(); } else if (a === "tipsoff") { setTeach(false); if (s.paused === "tip") setPaused(false); } else if (a === "end") endNow(); }
  else { if (a === "again") startGame(); else if (a === "new") toLobby(); }
}
// Skipping never costs anybody their choice: it lets whoever hasn't chosen have one picked for them.
function skip() { S().rem = 0; G.tick(0); sync(); }
function endNow() { toLobby(); }
function setPaused(v) { const s = S(); if (s.screen !== "game" || s.paused === v) return; if (s.paused === "tip" && !v) lastK = -1; s.paused = v; if (!v) lastT = performance.now(); sync(); if (!document.querySelector("#menuOv.on,#qrOv.on,#tvOv.on")) TVNav.autofocus(v ? $("pauseOv") : $("host")); }
function kick(id) { const s = S(), p = byId(id); if (!p) return; s.kicked = s.kicked.concat(id).slice(-40); if (s.screen === "game") { const b = botId(); p.name = p.name.slice(0, 10) + " Bot"; swapId(id, b); } else s.players = s.players.filter(x => x.id !== id); fixCaptain(); if (S().screen !== "lobby" && !anyone()) return toLobby(); sync(); }
// How to play, a picture at a time. i: which one, -1 to close it, "hold" to pause it.
const HOW = WillLines.HOWTO, howMs = i => (window.WillSnd && WillSnd["ledger/how-" + i] || HOW[i].length * 65) + 1500;
function how(i) { const s = S(), h = s.how; if (s.screen !== "lobby") return; if (i === "hold") { if (h) h.hold = !h.hold; } else if (i === "next" || i === "back") return h && how(h.i + (i === "next" ? 1 : -1)); else { i = i | 0; s.how = i < 0 || i >= HOW.length ? null : { i, rem: howMs(i), hold: false }; } sync(); }
function startGame() { const s = S(); if (s.players.length < R.MIN || !anyone()) return; s.how = null; G.start(s.len); S().told = []; S().gid = Math.random().toString(36).slice(2, 9); lastK = -1; keepAwake(); sync(); TVNav.autofocus($("host")); }
function toLobby() { G.S = lobby(S()); fixCaptain(); lastK = -1; sync(); TVNav.autofocus($("lobby")); }

// The short explanations (tips.js): the night stops the first time each part of it comes up, unless they're switched off.
const TIP_MS = 26000; let tipRem = 0;
function setTeach(on) { prefs.explain = on; store(PREF, prefs); teachLabel(); }
const teachLabel = () => { $("teachBtn").textContent = "Tips: " + (prefs.explain ? "on" : "off"); };
function explain() {
  const s = S(), d = s.d || {}, told = s.told || (s.told = []); if (!prefs.explain || demo) return false;
  let k = s.phase; if (k === "where" && told.includes("where") && s.players.some(p => p.dead)) k = "haunt"; if (k === "inquest" && !(d.near && d.near.length)) return false; if (k === "choose" && !(d.rooms && d.rooms.length)) return false;
  if (!WillTips.tv[k] || told.includes(k)) return false; told.push(k); s.tip = k; tipRem = TIP_MS; return true;
}

/* ================= sound ================= */
// Something happened, in the rules or on this page. d is public, so it can go to the second TV as it is.
function happened(what, d = {}) { if (what === "used") { if (!WATCH) store(USED, (store(USED) || []).filter(x => x !== d.id).concat(d.id).slice(-20)); return; } if (what !== "phase") mirror(what, d); if (window.WillSound) WillSound.heard(what, d, V); }
const soundLabel = () => { const t = "Sound: " + (prefs.sound ? "on" : "off"); $("lSound").textContent = $("mSound").textContent = t; };
$("lSound").onclick = $("mSound").onclick = () => { prefs.sound = !prefs.sound; store(PREF, prefs); if (window.WillSound) WillSound.set(prefs.sound); soundLabel(); };

/* ================= drawing: from V only ================= */
// Where the rooms are in the picture of the house, out of 1600 by 900.
const BOX = { attic: [385, 128, 1212, 250], bedroom: [297, 262, 622, 442], gallery: [636, 262, 966, 442], study: [980, 262, 1303, 442], library: [297, 470, 622, 660], hall: [636, 468, 966, 662], dining: [980, 470, 1303, 660], kitchen: [303, 680, 617, 872], cellar: [645, 682, 957, 872], crypt: [985, 682, 1297, 872], graveyard: [6, 530, 270, 725], hothouse: [1320, 440, 1512, 665] };
const X = v => v / 16 + "%", Y = v => v / 9 + "%", el = {}, face = (c, dead) => `background-image:url(art/${dead ? "fg" : "f"}-${c}.webp)`, port = (c, how = "p") => `background-image:url(art/${how}-${c}.webp)`, portOf = id => port(P(id).char, P(id).dead ? "g" : "p"), thing = (sheet, i, rows) => `<i class="th" style="background-image:url(art/${sheet}.webp);background-size:400% ${rows * 100}%;background-position:${i % 4 / 3 * 100}% ${Math.floor(i / 4) / (rows - 1) * 100}%"></i>`;
R.PLACES.forEach(r => { const d = el[r] = document.createElement("div"), b = BOX[r]; d.className = "rm open"; d.style.cssText = `left:${X(b[0])};top:${Y(b[1])};width:${X(b[2] - b[0])};height:${Y(b[3] - b[1])}`; $("lit").appendChild(d); });
function set(e, h) { if (e._h !== h) { e._h = h; e.innerHTML = h; } }
const P = id => V.players.find(p => p.id === id) || { name: "Somebody", char: "ledger", seals: 0 }, nm = id => esc(P(id).name), names = l => l.map(nm).join(", ").replace(/, ([^,]*)$/, " and $1"), who = id => T.PEOPLE[P(id).char].name;
const wax = n => (n > 6 ? `<i class="wax"></i><b class="many">× ${n}</b>` : '<i class="wax"></i>'.repeat(n)) || "<small>no seals</small>", KIND = { cash: z => T.gbp(z.n), seal: () => '<i class="wax"></i> Seal', clue: () => "Clue", heir: () => "Heirloom" };
function fit() {
  const f = Math.max(7, Math.min(innerWidth / 64, innerHeight / 38.4)); document.documentElement.style.fontSize = f + "px";
  const top = innerWidth / innerHeight < 1.5 ? 6 * f : 0, h = innerHeight - 6.3 * f - top, w = Math.min(innerWidth, h * 16 / 9), H = $("house"); H.style.width = w + "px"; H.style.height = w * 9 / 16 + "px"; H.style.left = (innerWidth - w) / 2 + "px"; H.style.top = top + (h - w * 9 / 16) / 2 + "px"; H.style.setProperty("--t", w * .041 + "px"); if (V) places(true);
}
addEventListener("resize", fit);

function drawJoin() { if (!room) return; room.qr($("qr")); room.qr($("cqr")); $("joinUrl").textContent = PR.joinText(); $("roomCode").textContent = $("cCode").textContent = room.code; }
let howAt = "";
function drawHow() {
  const h = V.how, e = $("how"), key = h ? h.i + "/" + !!h.hold : ""; if (key === howAt) return; const was = howAt; howAt = key; e.classList.toggle("on", !!h); if (window.WillSound && started) WillSound.how(h && !h.hold ? h.i : -1); if (!h) { set(e.firstChild, ""); if (was && !WATCH) TVNav.autofocus($("lobby")); return; }
  set(e.firstChild, `<div class="now" style="background-image:url(art/how-${h.i}.webp)"></div>`); if (h.i + 1 < HOW.length) new Image().src = `art/how-${h.i + 1}.webp`; const p = e.querySelector("p"); set(p, `<span>${esc(WillLines.plain(HOW[h.i]))}</span>`); $("howN").textContent = `${h.i + 1} of ${HOW.length}`; $("howBack").disabled = !h.i; $("howPause").textContent = h.hold ? "Carry on" : "Pause"; $("howNext").textContent = h.i === HOW.length - 1 ? "Done" : "Next"; if (!was && !WATCH) TVNav.autofocus(e);
}
function drawLobby() {
  const n = V.players.length;
  set($("seats"), Array.from({ length: MAXP }, (_, i) => V.players[i]).map(p => p ? `<div class="seat${p.on ? "" : " off"}"><span class="pic" style="${port(p.char)}"></span>${p.id === V.captain ? '<span class="cp">Captain</span>' : ""}<button type="button" class="x" data-kick="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">×</button><b>${esc(p.name)}</b><small>${esc(T.PEOPLE[p.char].name)}</small></div>` : WATCH ? '<div class="seat none">Free place</div>' : '<button type="button" class="seat none" data-bot="1"><span>Free place</span><em>+ Add a bot</em></button>').join(""));
  set($("lens"), Object.entries(R.LENGTHS).map(([k, l]) => `<button type="button" data-len="${k}" aria-pressed="${V.len === k}">${l.name}<small>${l.hours} hours, about ${l.mins} minutes</small></button>`).join(""));
  drawHow(); const real = V.players.some(p => !R.isBot(p.id)); $("startBtn").disabled = n < R.MIN || !real; $("startNote").textContent = WATCH ? "The night starts from the main TV, or the captain’s phone." : !real ? "4 to 8 adults. First to join is captain." : n < R.MIN ? `${plural(R.MIN - n, "more player")} needed. Bots will do.` : "The captain can start from their phone too.";
}
// Where everybody stands: along the floor of their room, in the order they joined.
const spots = {}, tokens = {};
function spot(room_, i, n) { const b = BOX[room_], w = b[2] - b[0], per = Math.max(1, Math.floor(w / 62)), rows = Math.ceil(n / per), r = Math.floor(i / per), inRow = r === rows - 1 ? n - r * per : per; return [(b[0] + b[2]) / 2 + ((i % per) - (inRow - 1) / 2) * Math.min(68, w / inRow), b[3] - 38 - (rows - 1 - r) * 60]; }
const layout = at => { const o = {}; R.PLACES.forEach(r => { const l = V.players.filter(p => at(p) === r); l.forEach((p, i) => { o[p.id] = spot(r, i, l.length); }); }); return o; };
function way(a, b) { const path = [b]; while (path[0] !== a) { const p = path[0]; path.unshift(R.ROOMS[p].next.find(q => R.DOORS[a][q] === R.DOORS[a][p] - 1)); } return path; }
function places(now) {
  const moving = V.phase === "move" && !now, to = layout(p => p.at);
  V.players.forEach(p => { let t = tokens[p.id]; if (!t) { t = tokens[p.id] = document.createElement("div"); $("tokens").appendChild(t); } t.className = "tk" + (p.dead ? " dead" : "") + (p.hurt ? " hurt" : ""); const f = face(p.char, p.dead); if (t._f !== f) { t._f = f; t.style.cssText += ";" + f; } const a = spots[p.id], b = to[p.id]; t.style.left = X(b[0]); t.style.top = Y(b[1]); spots[p.id] = b;
    if (moving && moved !== V.k && a && V.d.from[p.id] !== p.at && t.animate) { // creeping: through every door on the way. Ghosts drift straight there.
      const path = p.dead ? [V.d.from[p.id], p.at] : way(V.d.from[p.id], p.at), pts = [a].concat(path.slice(1, -1).map(r => [(BOX[r][0] + BOX[r][2]) / 2, BOX[r][3] - 38]), [b]), wait = Math.random() * 900; t.animate(pts.map(q => ({ left: X(q[0]), top: Y(q[1]) })), { duration: Math.min(5200, 1500 * (pts.length - 1) + 700), delay: wait, fill: "backwards", easing: p.dead ? "ease-in-out" : "linear" });
    } });
  Object.keys(tokens).forEach(id => { if (!V.players.some(p => p.id === id)) { tokens[id].remove(); delete tokens[id]; delete spots[id]; } }); if (moving) moved = V.k;
}
let moved = -1;
function drawHouse() {
  const ph = V.phase, prizes = ["die", "where", "move", "talk", "choose"].includes(ph), took = ph === "took" ? V.d.out : [], hot = ["talk", "choose"].includes(ph) ? V.d.rooms : null; $("house").classList.toggle("dim", ["card", "post", "reply", "accuse", "vote", "wishes", "award"].includes(ph));
  let turn = 0; R.PLACES.forEach(r => {
    const z = V.now[r], soon = prizes && !hot && V.soon.includes(r) && !z, o = took.find(x => x.r === r), on = prizes ? !!z && (!hot || hot.includes(r)) : !!o && o.by !== "nobody", e = el[r], q = P; e.className = "rm" + (on ? " on" : soon ? " soon" : prizes || took.length ? "" : " open"); let h = `<span class="nm">${R.ROOMS[r].short || R.ROOMS[r].name}</span>`; if (prizes && z) h += `<span class="z">${KIND[z.kind](z)}</span>`; else if (soon) h += '<span class="z">next hour</span>';
    if (o && o.by !== "nobody") { const w = o.who || [], pr = { cash: T.gbp(o.z.n || 0), seal: "the seal", clue: "the clue", heir: "the heirloom" }[o.z.kind]; h += `<span class="say${r === "graveyard" ? " lft" : r === "hothouse" ? " rgt" : ""}${o.by === "stolen" || o.by === "clash" ? " bad" : ""}" style="animation-delay:${.4 + turn++ * 1.6}s">${o.by === "alone" ? `${nm(w[0])} has ${pr}, all alone` : o.by === "stolen" ? `${nm(w[0])} stole ${pr}!` : o.by === "clash" ? `${names(w)} ${w.length > 2 ? "all" : "both"} grabbed it. Nobody gets it` : "Nobody stole anything"}</span>`; }
    V.seen.filter(s => s.room === r).forEach(s => { h += `<span class="blood" style="left:${s.x || 50}%;top:88%"></span>`; }); set(e, h);
  }); places();
}
function drawCards() {
  const dawn = ["unmask", "wishes", "award", "read"].includes(V.phase), deciding = R.DECIDE.concat(R.TALK, "mghow").includes(V.phase) && !["name", "reply", "post"].includes(V.phase); $("cards").classList.toggle("many", V.players.length > 6);
  set($("cards"), V.players.map(p => { const asked = deciding && (V.phase !== "choose" || P(p.id).dead || (V.d.rooms || []).includes(p.at)) && !(R.TALK.includes(V.phase) && R.isBot(p.id)); return `<div class="pl${p.dead ? " dead" : ""}${p.on || R.isBot(p.id) ? "" : " off"}"><span class="pic" style="${face(p.char, p.dead)}"></span><div><b style="font-size:${Math.min(V.players.length > 6 ? 1.2 : 1.35, (V.players.length > 6 ? 13.5 : V.players.length > 5 ? 11 : 14) / p.name.length).toFixed(2)}rem">${esc(p.name)}</b><div class="w">${wax(p.seals)}</div>${p.stole ? `<small>${p.stole === 1 ? "Stole once" : p.stole === 2 ? "Stole twice" : `Stole ${p.stole} times`}</small>` : ""}</div>${asked && !V.wait.includes(p.id) ? '<span class="ok">✓</span>' : ""}</div>`; }).join(""));
}
const say = (h, p, clk) => `<div><h2>${h}${clk ? '<span class="clk" id="clk"></span>' : ""}</h2>${p ? `<p>${p}</p>` : ""}</div>`;
function caption() {
  const d = V.d, doors = d.doors === 9 ? "Go to any room you like" : `Move up to ${plural(d.doors, "door")}`;
  switch (V.phase) {
    case "card": return say("Look at your phones", "Find out who you are, and pick your wish. Keep your screen to yourself.", 1); case "where": return say("Where are you going?", `${doors}. Choose in secret on your phone.`, 1); case "move": return say("Off they creep");
    case "talk": return say("Talk", "Out loud. Promise whatever you like. Then you choose."); case "choose": return say("Share, steal or snoop?", "Choose in secret on your phone.", 1); case "took": return "";
    case "post": return say("The post is going", "Know something nasty? You can send one letter.", 1); case "reply": return say("The post has come", "Check your phone, and keep a straight face.", 1); case "inquest": return say("The inquest", `${nm(d.who)} speaks first. Then the suspects explain themselves.`); case "accuse": return say("Last accusations", "It’s nearly dawn. Point the finger, or plead your innocence."); case "vote": return say("Who killed Mortimer?", "Vote in secret. Ghosts vote too.", 1);
  } return "";
}
const nearBody = n => n ? `near a body ${n === 1 ? "once" : n === 2 ? "twice" : n + " times"}` : "never near a body";
const folk = (l, f = () => ["", ""]) => `<div class="folk n${l.length}">${l.map((id, i) => { const [cls, txt] = f(id, i); return `<div class="fk ${P(id).dead ? "dead" : ""} ${cls}" style="animation-delay:${i * .15}s"><span class="pic" style="${portOf(id)}"></span><b${l.length > 5 && P(id).name.length > 9 ? ` style="font-size:${(11 / P(id).name.length).toFixed(2)}rem"` : ""}>${nm(id)}</b><span>${txt}</span></div>`; }).join("")}</div>`;
const ledger = p => `<div class="lines"><span class="pic" style="${port("ledger")}"></span><p>${p}</p></div>`;
function panel() {
  const d = V.d, all = V.players.map(p => p.id);
  switch (V.phase) {
    case "intro": { const i = Math.max(0, Math.min(2, Math.floor((1 - V.rem / V.total) * 3) || 0)); return ledger(`<small>Miss Ledger, solicitor</small>${esc(WillLines.plain(WillLines.LEDGER.intro[i]))}`); }
    case "hour": return `<div class="big">${T.L.hour[V.clock]}<small>${V.hour === V.hours ? "The last hour before dawn" : `Hour ${V.hour} of ${V.hours}`}</small><small class="aim">The richest at dawn wins</small></div>`;
    case "die": { const n = d.doors, f = [n, 2, n === 1 ? 3 : 1, 9, 3, 2]; return `<div class="dieBox"><div class="dice"><div class="cube">${f.map(v => v === 9 ? '<i class="any">Any<br>room</i>' : `<i>${v}</i>`).join("")}</div></div><p>${n === 9 ? "Any room you like" : plural(n, "door")}</p></div>`; }
    case "told": return d.named ? `<div class="sheet">${`<h2>${nm(d.who)} knew who sent it</h2><p>It was <b>${nm(d.by)}</b>, who now has to hand over ${T.gbp(d.n)}.</p>`}</div>` : `<div class="lines"><span class="pic" style="${portOf(d.who)}"></span><p><small>${d.wrong ? `${nm(d.who)} blamed ${nm(d.wrong)}. Wrong.` : `${nm(d.who)} wouldn’t pay.`} So here is the secret:</small><i>“${esc(T.PEOPLE[P(d.who).char].secrets[d.s])}”</i><br><small style="margin-top:.8rem">One wax seal lost.</small></p></div>`;
    case "inquest": return `<div><p class="title">These people were close enough to do it</p>${d.near.length ? folk(d.near) : '<p class="under">Nobody. How odd.</p>'}</div>`;
    case "accuse": case "vote": return `<div>${folk(all, id => ["", P(id).dead ? "dead" : P(id).hurt ? "was attacked" : nearBody(V.seen.filter(s => s.near.includes(id)).length)])}</div>`;
    case "unmask": { const late = d.caught && V.total - V.rem > 6000, top = all.slice().sort((a, b) => d.n[b] - d.n[a]); return `<div><p class="title">${late ? `It was ${nm(d.killer)}. Cut out of the will!` : "The votes are in"}</p>${folk(top, id => [late && id === d.killer ? "kill" : "", plural(d.n[id], "vote")])}${late ? `<p class="under">Everybody who got it right makes ${T.gbp(R.RIGHT)}.${V.players.some(p => p.dead) ? ` Every ghost makes ${T.gbp(R.REVENGE)}.` : ""}</p>` : ""}</div>`; }
    case "wishes": return `<div class="sheet${V.players.length > 5 ? " tight" : ""}"><h2>What everybody was really up to</h2><table class="wl">${d.l.map((x, i) => `<tr style="animation-delay:${i * .8}s"><td><b>${nm(x.id)}</b></td><td>${esc(wishText(x.w))}</td><td class="${x.ok ? "y" : "n"}">${x.ok ? "+" + T.gbp(R.WISH) : "no"}</td></tr>`).join("")}</table></div>`;
    case "award": return `<div class="lines"><span class="pic" style="${portOf(d.who)}"></span><p><small>And a special mention</small>${esc(d.name)}<br><small style="margin-top:.8rem;color:var(--paper)">${nm(d.who)} ${esc(d.why)}.</small></p></div>`;
    case "read": { const r = d.r, li = [["Cash", r.cash], [r.cut ? "Wax seals, cancelled" : plural(r.nseals, "wax seal"), r.cut ? r.nseals * R.SEAL : r.seals, r.cut]].concat(r.heirs.map(h => [T.HEIRS[h.id] + (h.of > 1 ? ` (1/${h.of})` : ""), Math.round(h.v / h.of / 100) * 100 || "painted tin", 0, h.id]), r.right ? [["Named the killer", r.right]] : [], r.revenge ? [["Revenge", r.revenge]] : [], r.wish ? [["Secret wish", r.wish]] : []); return `<div class="sheet will"><span class="pic" style="${portOf(r.id)}"></span><div><h2>${d.left ? "To" : "And to"} ${nm(r.id)}</h2><ul>${li.slice(0, 9).map((x, i) => `<li class="${x[2] ? "cut" : ""}" style="animation-delay:${.4 + i * .35}s"><span>${x[3] != null ? thing("heirs", x[3], 4) : ""}${esc(x[0])}</span><span>${typeof x[1] === "number" ? T.gbp(x[1]) : x[1]}</span></li>`).join("")}</ul><div class="tot" style="animation-delay:${.6 + li.length * .35}s">${T.gbp(r.total)}</div></div></div>`; }
    case "mgpick": return `<div class="big">${esc(GM.byId[V.mg.id].name)}<small>${esc(WillLines.plain((WillLines.LEDGER[V.mg.id] || WillLines.LEDGER.pick)[0]).replace(GM.byId[V.mg.id].name + ". ", ""))}</small></div>`;
    case "mgres": return `<div class="sheet${V.players.length > 5 ? " tight" : ""}"><h2>${esc(GM.byId[V.mg.id].name)}</h2><table class="wl">${Object.entries(d.win).sort((a, b) => a[1].at - b[1].at).map(([id, w], i, l) => `<tr style="animation-delay:${(l.length - i) * .35}s"><td><b>${w.at}</b></td><td><span class="pic" style="width:2.6rem;height:2.6rem;border-radius:50%;${face(P(id).char, P(id).dead)}"></span></td><td><b>${nm(id)}</b></td><td>${esc(w.sc || "")}</td><td class="y">${w.seals ? wax(w.seals) : w.pity ? `${T.gbp(w.pity)} out of pity` : ""}</td></tr>`).join("")}</table></div>`;
  } return "";
}
const wishText = w => R.WISHES[w.id].text(w, id => P(id).name, w.of || R.WISHES[w.id].of(w, V));
function drawPanel() { const h = panel(), e = $("panel"); set(e, h); e.classList.toggle("on", !!h); }
// Full screen: the scene of the crime, mini-games, and a killer who gets away with it.
const escaped = () => V.phase === "unmask" && !V.d.caught && V.total - V.rem > 6000;
function drawStage() {
  const d = V.d, e = $("stage"), on = V.phase === "lights" || V.phase === "mg" || V.phase === "mghow" || escaped(); e.classList.toggle("on", on); $("line").classList.toggle("low", escaped()); $("game").classList.toggle("mini", V.phase === "mg" || V.phase === "mghow"); if (!on) return set(e, "");
  if (escaped()) { const p = P(d.killer); return set(e, `<div class="scene got" style="background-image:url(art/m-deathbed.webp)"><div class="in"><span class="pic" style="${port(p.char)}"></span><div><h2>The killer got away with murder</h2><p><b>It was ${esc(p.name)}.</b> ${who(d.killer)} killed Mortimer, and nobody can prove a thing.</p><p class="bonus">${wax(R.AWAY)}<span>+${T.gbp(R.AWAY * R.SEAL)}</span></p></div></div></div>`); }
  if (V.phase === "lights") { if (!d.who) return set(e, `<div class="scene" style="background-image:url(art/r-hall.webp)"><div class="in"><div><h2>Nothing happened</h2><p>Everybody is still breathing. How disappointing.</p></div></div></div>`); const p = P(d.who), r = R.ROOMS[d.room].name; return set(e, `<div class="scene ${d.away ? "near" : "die"}" style="background-image:url(art/r-${d.room}.webp)"><div class="in"><span class="pic" style="${port(p.char, d.away ? "h" : "dead")}"></span><div><h2>${d.away ? `${esc(p.name)} got away` : `${esc(p.name)} is dead`}</h2><p>${d.away ? `Somebody came for ${esc(p.name)} in the ${r.toLowerCase().replace("mortimer", "Mortimer")}. They held their nerve, and lived.` : `In the ${r.toLowerCase().replace("mortimer", "Mortimer")}, in the dark. They’ll be back, but they won’t be breathing.`}</p></div></div></div>`); }
  const g = GM.byId[V.mg.id]; if (V.phase === "mghow") return set(e, `<canvas></canvas><div style="position:absolute;left:0;right:0;bottom:0;padding:1.2rem 3rem 1.4rem;background:linear-gradient(transparent,rgba(8,5,4,.95) 22%);display:flex;gap:2rem;align-items:end"><div style="flex:1"><h2 style="font-size:3.2rem;color:var(--gold)">${esc(g.name)}</h2>${g.how.map(t => `<p style="font-size:1.7rem">${esc(t)}</p>`).join("")}</div><p style="font-size:1.4rem;text-align:right;flex:0 1 20rem">${V.wait.length && V.wait.length < V.players.length ? `Waiting for ${V.wait.length > 3 ? V.wait.length + " of you" : names(V.wait)}` : "Tap “I’m ready” on your phone"}<br><b class="big" id="clk" style="font-size:3.4rem"></b></p></div><p style="position:absolute;left:11rem;top:.9rem;background:var(--blood);padding:.2rem .9rem;border-radius:.25rem;font-weight:800">Example</p>`);
  set(e, '<canvas></canvas><div class="big" id="go" style="position:absolute;inset:0;display:grid;place-content:center;pointer-events:none"></div>');
}
function drawFinal() {
  const d = V.d, l = d.res.slice().reverse(), w = d.winners, top = P(w[0]);
  set($("fin"), `<div class="top"><span class="pic" style="${portOf(w[0])}"></span><div><h2>${w.length > 1 ? names(w) + " share the lot" : `${nm(w[0])} inherits`}</h2><p style="font-size:1.7rem">${top.dead ? "Dead, and richer than ever." : w[0] === d.killer ? "Murder pays." : "Rich, and still breathing."} ${nm(d.killer)} killed Mortimer${d.caught ? " and got caught." : " and got away with it."}</p></div></div><table>${l.map((r, i) => `<tr><td>${i + 1}</td><td><b>${nm(r.id)}</b></td><td>${who(r.id)}${r.id === d.killer ? ", the killer" : P(r.id).dead ? ", murdered" : ""}</td><td>${T.gbp(r.total)}</td></tr>`).join("")}</table>`);
}
let shown = "", lastK = -1, hushed = false;
function draw() {
  if (!WATCH) V = view(); if (!V) return; if (SOLO && V.k !== lastK && V.screen === "game" && !V.paused && window.__tip && window.__tip(V) || !SOLO && !WATCH && V.k !== lastK && V.screen === "game" && !V.paused && explain()) { S().paused = "tip"; V = view(); } // stop to explain, before anything is said
  const scr = V.screen, ph = V.phase; if (shown !== scr) { shown = scr; ["lobby", "game", "final"].forEach(x => $(x).classList.toggle("on", x === scr)); if (scr !== "game") $("menuOv").classList.remove("on"); fit(); }
  if (scr === "lobby") { Object.keys(tokens).forEach(id => { tokens[id].remove(); delete tokens[id]; delete spots[id]; }); drawLobby(); } else if (scr === "final") drawFinal(); else {
    set($("when"), V.hour && !["accuse", "vote", "unmask", "wishes", "award", "read"].includes(ph) ? `${T.hour(V.clock)}<small>Hour ${V.hour} of ${V.hours}</small>` : V.hour ? "Dawn" : ""); set($("cap"), caption()); drawHouse(); drawCards(); drawPanel(); drawStage(); clock();
    const dark = ["dark", "name", "breath"].includes(ph); $("black").classList.toggle("on", dark); if (dark) set($("black"), ph === "dark" ? T.L.dark[0] : ph === "name" ? "Pick a name on your phone." : '<span id="b3"></span>'); candle();
  }
  if (V.k !== lastK) { lastK = V.k; if (window.WillSound && started) WillSound.phase(V); } else if (window.WillSound && started && !!V.paused !== hushed) WillSound.heard("paused", {}, V); hushed = !!V.paused;
  $("pauseOv").classList.toggle("on", !!V.paused && scr === "game" && !PRResume.open && !document.querySelector("#menuOv.on,#qrOv.on,#tvOv.on")); const tip = V.why === "tip" && WillTips.tv[V.tip]; $("pauseOv").classList.toggle("tip", !!tip); if (tip) { set($("tipHead"), tip.h); set($("tipTxt"), tip.b.map(t => `<p>${t}</p>`).join("")); $("tipPic").style.backgroundImage = `url(art/how-${tip.pic}.webp)`; } $("pauseTxt").textContent = WATCH ? "The main TV is paused." : V.why === "nophones" ? "Every phone has gone. Wake one up to carry on." : V.why === "back" ? "The night is just as you left it." : "Nobody move.";
}
function candle() { const on = R.TALK.includes(V.phase); let c = $("candle"); if (!on) { if (c) c.remove(); return; } if (!c) { c = document.createElement("div"); c.id = "candle"; c.innerHTML = '<div class="c"><b></b></div>'; $("game").appendChild(c); } c.style.setProperty("--p", Math.max(0, V.rem / V.total)); c.querySelector("b").textContent = Math.max(0, Math.ceil(V.rem / 1000)); }
let saidTen = -1;
function clock() {
  const n = Math.max(0, Math.ceil(V.rem / 1000)), e = $("clk"); if (e && e.textContent !== String(n)) { e.textContent = n; e.classList.toggle("low", n <= 10); if (n && n <= 5 && !V.paused && window.WillSound) WillSound.tick(n); }
  if (V.phase === "talk" && n === 10 && saidTen !== V.k && window.WillSound) { saidTen = V.k; WillSound.ten(); }
  if (V.phase === "breath" && $("b3")) { const g = V.total - V.rem; $("b3").textContent = g < 3000 ? 3 - Math.floor(g / 1000) : ""; } if (V.phase === "mg" && $("go")) { const g = V.total - V.rem; $("go").textContent = g < 3000 ? 3 - Math.floor(g / 1000) : ""; }
}
function toast(t) { mirror("toast", { t }); const e = $("toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 2800); }

// Mini-games paint in a space 1600 by 900. Before each one the same painter plays a made-up example.
let mgDraw = null, mgKey = "", ex = null, painted = 0;
function paintMini(now) {
  const on = V && V.screen === "game" && (V.phase === "mg" || V.phase === "mghow"), cv = on && $("stage").querySelector("canvas"); if (!cv) { mgDraw = ex = null; mgKey = ""; return; } if (now - painted < 30) return; const dt = Math.min(100, now - painted); painted = now;
  const d = GM.byId[V.mg.id], key = V.phase + V.k, folk_ = V.mg.who.map(id => ({ name: P(id).name, char: P(id).char, dead: P(id).dead })); if (key !== mgKey) { mgKey = key; mgDraw = d.tv(folk_); ex = null; if (V.phase === "mghow") { const cast = CH.slice(0, 4).map(c => ({ name: T.PEOPLE[c].name, char: c })), k = GM.kit(4, GM.random(7)); mgDraw = d.tv(cast); ex = { d, k, M: d.begin(k) }; } }
  const w = innerWidth, h = innerHeight, r = Math.min(1.5, devicePixelRatio || 1); if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
  const c = cv.getContext("2d"), top = ex ? .86 : 1, s = Math.min(cv.width / 1600, cv.height * top / 900); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#0d0806"; c.fillRect(0, 0, cv.width, cv.height); c.setTransform(s, 0, 0, s, (cv.width - 1600 * s) / 2, (cv.height * top - 900 * s) / 2); c.save(); c.beginPath(); c.rect(0, 0, 1600, 900); c.clip();
  if (ex) { if (!V.paused) for (let i = 0; i < 2; i++) ex.d.tick(ex.M, dt, ex.k); if (ex.d.over(ex.M)) ex.M = ex.d.begin(ex.k); mgDraw(c, ex.d.pub(ex.M), dt * 2); }
  else { const M = WATCH ? V.mg.M : S().mg && S().mg.M ? d.pub(S().mg.M) : null; if (M) mgDraw(c, M, V.paused ? 0 : dt); } c.restore();
}

/* ================= clock ================= */
let lastT = performance.now(), capped = 0, saved = 0, told = 0;
function tick(now) {
  const dt = Math.min(1000, now - lastT); lastT = now; if (!WATCH && V && V.screen === "lobby" && S().how && !S().how.hold && (S().how.rem -= dt) <= 0) return how("next"); if (!V || V.screen !== "game") return;
  if (V.paused) { if (!WATCH && !SOLO && S().paused === "tip" && !document.querySelector("#menuOv.on,#qrOv.on,#tvOv.on") && (tipRem -= dt) <= 0) setPaused(anyone() ? false : "nophones"); return; }
  if (WATCH) { if (!live) return; V.rem = Math.max(0, V.rem - dt); }
  else { const s = S(), k = s.k, changed = G.tick(dt); if (S().k !== k) sync(); else if (changed) { if (s.phase === "mg") { if (now - told > 330) { told = now; publish(); mirror(); } else late = true; } else sync(); } V.rem = Math.max(0, S().rem); if (late && now - told > 330) { late = false; told = now; publish(); mirror(); } if (s.phase === "mg" && now - told > 900) { told = now; publish(); mirror(); } if (now - saved > 5000) { saved = now; save(); } }
  if (now - capped > 200) { capped = now; if (["intro", "unmask"].includes(V.phase)) drawPanel(); if (V.phase === "unmask") drawStage(); clock(); candle(); }
}
let late = false;
let framed = 0; $("lSpeed").onclick = () => WillSpeed.show(); $("mSpeed").onclick = () => { WillSpeed.show(); closeMenu(); };
function frame(now) { requestAnimationFrame(frame); if (V) WillSpeed.tick(now - framed, V.screen === "lobby" ? V.how ? "How to play" : "Start page" : ["mg", "mghow"].includes(V.phase) ? "Mini-games" : "House"); framed = now; tick(now); paintMini(now); }
setInterval(() => { if (document.hidden && performance.now() - lastT > 200) tick(performance.now()); }, 250);

/* ================= TV buttons ================= */
const openOv = id => { $(id).classList.add("on"); draw(); TVNav.autofocus($(id)); }, closeOv = id => { $(id).classList.remove("on"); draw(); TVNav.autofocus($(V.screen === "game" ? "host" : V.screen)); };
$("lens").onclick = e => { const b = e.target.closest("[data-len]"), keys = !e.detail; if (!b) return; command("len", { len: b.dataset.len }); if (keys) TVNav.focus(document.querySelector(`#lens [data-len="${b.dataset.len}"]`)); };
$("seats").onclick = e => { const b = e.target.closest("button"), keys = !e.detail; if (!b) return; if (b.dataset.kick) kick(b.dataset.kick); else addBot(); if (keys && !document.contains(b)) TVNav.focus(document.querySelector("#seats [data-bot]") || $("startBtn")); };
$("startBtn").onclick = startGame; $("howBtn").onclick = () => how(0); $("howBack").onclick = () => how("back"); $("howNext").onclick = () => how("next"); $("howPause").onclick = () => how("hold"); $("howStop").onclick = () => how(-1); $("newRoomBtn").onclick = () => { const s = S(); s.players = []; s.captain = null; s.kicked = []; room.newRoom(); drawJoin(); drawTv(); sync(); };
$("hPause").onclick = () => command(S().paused ? "resume" : "pause"); $("hNext").onclick = () => command("next"); $("pGo").onclick = $("tipGo").onclick = () => command("resume"); $("tipOff").onclick = () => command("tipsoff"); $("teachBtn").onclick = () => setTeach(!prefs.explain); teachLabel();
let menuPaused = false;
function menu() { menuPaused = !WATCH && !S().paused; if (menuPaused) setPaused("user"); drawMenu(); openOv("menuOv"); } function closeMenu() { $("menuOv").classList.remove("on"); if (menuPaused) setPaused(false); menuPaused = false; closeOv("menuOv"); }
const drawMenu = () => { $("mPlayers").innerHTML = V.players.map(p => `<div class="prow"><span>${esc(p.name)}${p.on || R.isBot(p.id) ? "" : ", phone offline (a bot is playing)"}</span>${R.isBot(p.id) ? "" : `<button type="button" data-kick="${esc(p.id)}">Remove</button>`}</div>`).join(""); };
$("hMenu").onclick = menu; $("mClose").onclick = closeMenu; $("mPlayers").onclick = e => { const b = e.target.closest("[data-kick]"); if (!b) return; kick(b.dataset.kick); if (S().screen === "game") drawMenu(); };
$("mEnd").onclick = () => { menuPaused = false; $("menuOv").classList.remove("on"); S().paused = false; S().queue = []; dawnNow(); }; $("mQuit").onclick = () => { menuPaused = false; $("menuOv").classList.remove("on"); toLobby(); };
// Straight to the last accusations, so a night cut short still ends with a vote and the will.
function dawnNow() { G.dawn(); sync(); }
$("mTv").onclick = () => { $("menuOv").classList.remove("on"); $("tvBtn").onclick(); }; $("mQr").onclick = () => { $("menuOv").classList.remove("on"); room.qr($("qr2")); $("qrTxt").textContent = `${PR.joinText()}, code ${room.code}`; openOv("qrOv"); }; $("qrClose").onclick = () => { closeOv("qrOv"); if (menuPaused) setPaused(false); menuPaused = false; };
$("againBtn").onclick = startGame; $("lobbyBtn").onclick = toLobby;
addEventListener("tvback", e => { if (V && V.how && !WATCH) how(-1); else if ($("menuOv").classList.contains("on")) closeMenu(); else if ($("qrOv").classList.contains("on")) $("qrClose").click(); else if ($("tvOv").classList.contains("on")) $("tvClose").click(); else if (V && V.screen === "game") menu(); else return; e.preventDefault(); });
addEventListener("keydown", e => { if (WATCH || !V || V.screen !== "game" || document.querySelector(".ov.on:not(#pauseOv)")) return; const k = e.key.toLowerCase(); if (k === "p") command(S().paused ? "resume" : "pause"); else if (k === "n") command("next"); else if (k === "m") menu(); });
let wake = null; async function keepAwake() { try { if (navigator.wakeLock && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } } catch (_) {} }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && V && V.screen === "game") keepAwake(); });
["pointerdown", "keydown"].forEach(n => addEventListener(n, () => window.WillSound && WillSound.unlock(), { passive: true }));

/* ================= a second TV ================= */
let tvStep = 0; function drawTv() { if (!room || WATCH) return; const c = room.tvCode, n = room.watching; $("tvPick").classList.toggle("hide", tvStep > 0); $("tvShow").classList.toggle("hide", !tvStep); $("tvCode").textContent = c.slice(0, 3) + " " + c.slice(3); $("tvUrl").textContent = PR.tvText(); $("tvNote").textContent = n ? `Connected: ${plural(n, "other TV")}.` : "Nobody has typed it in yet."; $("tvBtn").textContent = n ? "Second TV: on" : "Second TV"; }
$("tvBtn").onclick = () => { tvStep = room.watching ? 1 : 0; drawTv(); openOv("tvOv"); }; $("tvMake").onclick = () => { room.makeTvCode(); tvStep = 1; drawTv(); TVNav.autofocus($("tvOv")); }; $("tvClose").onclick = $("tvX").onclick = () => { closeOv("tvOv"); if (menuPaused) setPaused(false); menuPaused = false; };
{ const u = new URL("tv/", PR.ROOT); if (PR.params.get("broker")) u.searchParams.set("broker", PR.params.get("broker")); $("tvLink").href = $("fLeave").href = u; }
const TROUBLE = { wait: ["Finding the main TV…", ""], none: ["Can’t find that TV", "Check the code on the main TV, and that the game is still open there."], offline: ["Can’t get online", "Check the Wi-Fi. It will keep trying."], lost: ["Lost the main TV", "It will carry on by itself when it comes back."], ended: ["The main TV has closed the room", "Ask for the new code, then type it in."] }; let trouble = "wait";
function followed(d, late_ = 0) {
  const n = d.V; if (d.game !== "thewill" || !n || !Array.isArray(n.players) || n.players.some(p => !CH.includes(p.char)) || (n.mg && !Object.hasOwn(GM.byId, n.mg.id))) return; const was = V; if (was && was.k === n.k && was.gid === n.gid && Math.abs(was.rem - n.rem) < 400) n.rem = was.rem; else if (n.screen === "game" && !n.paused) n.rem = Math.max(0, n.rem - late_); if (was && was.k === n.k && n.phase === "move") moved = n.k; V = n;
  const code = PR.cleanCode(d.room); if (!room || room.code !== code) { room = { code, qr(e) { e.innerHTML = PR.qrSVG(PR.joinLink(code, d.b | 0)); } }; drawJoin(); }
  live = true; if (started) (d.ev || []).forEach(([what, x]) => { if (what === "toast") toast(x.t); else happened(what, x || {}); }); draw();
}
function followStatus(s) { trouble = s; live = s === "on"; $("netDot").className = "dot " + (live ? "on" : "wait"); $("netTxt").textContent = live ? "Following the main TV" : "Not connected"; drawFollow(); }
function drawFollow() { const ok = live && started, t = TROUBLE[trouble]; $("fTitle").textContent = t ? t[0] : "You’re in!"; $("fTxt").textContent = t ? t[1] : "This screen now follows the main TV. Join in on your own phones, with the QR code or room code."; $("fGo").classList.toggle("hide", !!t); $("fLeave").classList.toggle("hide", !t); const was = $("followOv").classList.contains("on"); $("followOv").classList.toggle("on", !ok); if (!ok) TVNav.autofocus($("followOv")); else if (was && V) TVNav.autofocus($(V.screen === "game" ? "host" : V.screen)); }
$("fGo").onclick = () => { started = true; keepAwake(); drawFollow(); lastK = -1; draw(); };

/* ================= start ================= */
const old = WATCH || demo ? null : store(SAVE); boot(null);
if (old && old.v === 1 && (old.screen === "game" || (Date.now() - (old.at || 0) < 6 * 3600e3 && (old.screen === "lobby" || PRResume.reloaded)))) { old.players.forEach(p => { p.on = R.isBot(p.id); }); if (old.screen === "game") old.paused = "back"; boot(old); }
soundLabel(); fit(); $("onPhone").querySelector("button").onclick = () => $("onPhone").remove(); if (SOLO || WATCH) $("onPhone").remove();
if (WATCH) { document.body.classList.add("follow"); drawFollow(); PR.follow({ code: FOLLOW, onData: followed, onStatus: followStatus }); }
else {
  draw(); if (demo) { for (let i = 0; i < demo; i++) addPlayer({ id: "bot-" + i, name: BOTS[i] }); G.start(PR.params.get("len") || "short"); draw(); }
  else WillSecret.keys(KEY).then(k => { tvPub = k.pub; room = PR.host({ key: SOLO ? "thewill-solo" : "thewill", onMessage: onPhone, onStatus(s, t) { $("netDot").className = "dot " + s; $("netTxt").textContent = t; }, mirror: () => ({ game: "thewill", V: view() }), onWatch(n) { drawTv(); if (S().screen === "lobby" && n) toast("Second TV connected"); }, onReady() { drawJoin(); publish(); } }); drawJoin(); TVNav.autofocus(); });
}
if (SOLO) document.body.classList.add("solo"); else if (old && S() === old && old.screen === "game") PRResume.ask({ what: "night", where: old.hour ? `hour ${old.hour} of ${old.hours}` : "the start", who: old.players.map(p => p.name), at: old.at, look: { bg: "#0d0806", card: "#ead9b4", ink: "#2a1a10", go: "#a8131b", goInk: "#fff3dc", font: '"EB Garamond","IM Fell English",Georgia,serif' }, watch: () => [S().gid, S().screen, S().phase, S().paused], carry() { keepAwake(); command("resume"); }, fresh() { S().players = S().players.filter(p => p.on && !R.isBot(p.id)); toLobby(); } });
requestAnimationFrame(frame);
window.__will = { join: onPhone, command, reset() { S().players = []; toLobby(); }, get room() { return room && room.code; }, get S() { return S(); }, get G() { return G; }, get V() { return V; }, draw: sync, view }; // for tests
}
