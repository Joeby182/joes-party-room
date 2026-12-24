/* Murder at Gallows End on the TV: joins the phones to the rules (rules.js) and draws the night. Built on The Will's page.
 * Everything is drawn from V, the public view, on the main TV and a second one alike. Only the main TV has S, with the killer's
 * name in it. Draw code that touches S would work here and give secrets away on nobody's screen but yours: keep it out of
 * everything below "drawing". The pictures are in art/, and the ones shared with The Will in ../thewill/art/. */
{
"use strict";
const $ = id => document.getElementById(id), esc = PR.esc, R = GallowsRules, T = GallowsWords, F = WillWords.PEOPLE, GM = WillGames, SOLO = PR.params.has("solo") /* inside solo.html: the TV and a phone together on one phone */, SAVE = SOLO ? "gallows.solo" : "gallows.v1", PREF = "gallows.prefs", USED = "gallows.used", KEY = "pr.gallows.tvkey", MAXP = R.MAX, CH = R.PEOPLE;
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (_) { return null; } };
const prefs = Object.assign({ sound: true }, store(PREF)), FOLLOW = PR.cleanTvCode(PR.params.get("follow")), WATCH = FOLLOW.length === 6, demo = Math.min(MAXP, +PR.params.get("demo") || 0);
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
let room = null, G = null, V = null, tvPub = null, live = false, started = !WATCH;
const S = () => G.S;

/* ================= state ================= */
const lobby = keep => ({ v: 1, gid: Math.random().toString(36).slice(2, 9), screen: "lobby", captain: keep ? keep.captain : null, kicked: keep ? keep.kicked : [], k: 0, paused: false, players: keep ? keep.players.filter(p => p.on || R.isBot(p.id)).map(p => Object.assign(G.newPlayer(p.id, p.name, p.char), { on: p.on, pub: p.pub })) : [] });
function boot(state) { G = R.create({ minis: GM.list, recent: store(USED) || [], say: happened, S: state, busy: () => started && GallowsSound.busy(room && room.watching ? 1500 : 500) /* a second TV hears it about a second later */ }); if (!state) G.S = lobby(); }
function save() { if (WATCH || demo || PRResume.open) return; S().at = Date.now(); store(SAVE, S()); }
function view() { const o = G.pub(), s = S(); o.gid = s.gid; o.captain = s.captain; o.why = s.paused; o.how = s.screen === "lobby" ? s.how : null; return o; }

// What the phones need. Each player's secrets are locked to their own phone before they leave this page.
const cards = {}, sentPlain = {}; let dirty = false, busy = false, lastSend = 0;
function publish() { if (WATCH || !room) return; dirty = true; if (!busy) pump(); }
async function pump() {
  busy = true;
  while (dirty) {
    const gap = 160 - (Date.now() - lastSend); if (gap > 0) await new Promise(ok => setTimeout(ok, gap)); // a relay takes ten messages a second at most
    dirty = false; lastSend = Date.now(); const s = S(), o = Object.assign({ game: "gallowsend", ts: Date.now(), kicked: s.kicked, full: s.players.length >= MAXP && !(s.screen === "lobby" && s.players.some(p => R.isBot(p.id))), tvKey: tvPub, cards: {} }, view());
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
  if (s.screen === "lobby") { if (a === "start") startGame(); else if (a === "bot") addBot(); else if (a === "unbot") dropBot(); else if (a === "how") how(m.i); }
  else if (s.screen === "game") { if (a === "pause") setPaused("user"); else if (a === "resume") setPaused(false); else if (a === "next") { if (s.paused) return setPaused(false); if (["dark", "name", "mg"].includes(s.phase)) return; skip(); } else if (a === "end") endNow(); }
  else { if (a === "again") startGame(); else if (a === "new") toLobby(); }
}
// Skipping never costs anybody their choice: it lets whoever hasn't chosen have one picked for them.
function skip() { S().rem = 0; G.tick(0); sync(); }
function endNow() { toLobby(); }
function setPaused(v) { const s = S(); if (s.screen !== "game" || s.paused === v) return; s.paused = v; if (!v) lastT = performance.now(); sync(); if (!document.querySelector("#menuOv.on,#qrOv.on,#tvOv.on")) TVNav.autofocus(v ? $("pauseOv") : $("host")); }
function kick(id) { const s = S(), p = byId(id); if (!p) return; s.kicked = s.kicked.concat(id).slice(-40); if (s.screen === "game") { const b = botId(); p.name = p.name.slice(0, 10) + " Bot"; swapId(id, b); } else s.players = s.players.filter(x => x.id !== id); fixCaptain(); if (S().screen !== "lobby" && !anyone()) return toLobby(); sync(); }
// How to play, a picture at a time. i: which one, -1 to close it, "hold" to pause it.
const HOW = GallowsLines.HOWTO, howMs = i => (window.GallowsSnd && GallowsSnd["ledger/g-how-" + i] || HOW[i][1].length * 65) + 1500;
function how(i) { const s = S(), h = s.how; if (s.screen !== "lobby") return; if (i === "hold") { if (h) h.hold = !h.hold; } else if (i === "next" || i === "back") return h && how(h.i + (i === "next" ? 1 : -1)); else { i = i | 0; s.how = i < 0 || i >= HOW.length ? null : { i, rem: howMs(i), hold: false }; } sync(); }
function startGame() { const s = S(); if (s.players.length < R.MIN || !anyone()) return; s.how = null; G.start(); S().gid = Math.random().toString(36).slice(2, 9); lastK = -1; keepAwake(); sync(); TVNav.autofocus($("host")); }
function toLobby() { G.S = lobby(S()); fixCaptain(); lastK = -1; sync(); TVNav.autofocus($("lobby")); }

/* ================= sound ================= */
// Something happened, in the rules or on this page. d is public, so it can go to the second TV as it is.
function happened(what, d = {}) { if (what === "used") { if (!WATCH) store(USED, (store(USED) || []).filter(x => x !== d.id).concat(d.id).slice(-20)); return; } if (what !== "phase") mirror(what, d); if (window.GallowsSound) GallowsSound.heard(what, d, V); }
const soundLabel = () => { const t = "Sound: " + (prefs.sound ? "on" : "off"); $("lSound").textContent = $("mSound").textContent = t; };
$("lSound").onclick = $("mSound").onclick = () => { prefs.sound = !prefs.sound; store(PREF, prefs); if (window.GallowsSound) GallowsSound.set(prefs.sound); soundLabel(); };

/* ================= drawing: from V only ================= */
// Words in class "sy" are also written out under the picture when somebody plays alone on a phone (solo.html).
const ART = "../thewill/art/", BOX = { attic: [385, 128, 1212, 250], bedroom: [297, 262, 622, 442], gallery: [636, 262, 966, 442], study: [980, 262, 1303, 442], library: [297, 470, 622, 660], hall: [636, 468, 966, 662], dining: [980, 470, 1303, 660], kitchen: [303, 680, 617, 872], cellar: [645, 682, 957, 872], crypt: [985, 682, 1297, 872] }, ROOMS = Object.keys(BOX), BEDS = ROOMS.filter(r => r !== "cellar");
const X = v => v / 16 + "%", Y = v => v / 9 + "%", el = {}, own = c => c in T.STAFF, face = c => `background-image:url(${own(c) ? "art/" : ART}f-${c}.webp)`, port = c => `background-image:url(${own(c) ? "art/" : ART}p-${c}.webp)`, small = c => `background-image:url(art/w-${c}.webp)`, /* on the wall and in rows: a quarter of the memory */ scene = n => `background-image:url(art/${n}.webp)`;
ROOMS.forEach(r => { const d = el[r] = document.createElement("div"), b = BOX[r]; d.className = "rm"; d.style.cssText = `left:${X(b[0])};top:${Y(b[1])};width:${X(b[2] - b[0])};height:${Y(b[3] - b[1])}`; $("lit").appendChild(d); });
function set(e, h) { if (e._h !== h) { e._h = h; e.innerHTML = h; } }
const P = id => V.players.find(p => p.id === id) || V.spare.find(p => p.id === id) || { name: "Somebody", char: "ledger" }, title = c => own(c) ? T.STAFF[c].name : F[c].name, nm = id => esc(P(id).name || title(P(id).char)), and = l => l.join(", ").replace(/, ([^,]*)$/, " and $1"), names = l => and(l.map(nm)), living = () => V.players.filter(p => !p.dead), gone = () => V.total - V.rem;
const SHOW = GallowsSound.SHOW, FULL = ["body", "guess", "read", "claim", "talk", "vote", "cellar", "plead", "final", "unmask", "truth"], WALL = ["claim", "talk", "vote", "plead", "final"];
function fit() {
  const f = Math.max(7, Math.min(innerWidth / 64, innerHeight / 38.4)); document.documentElement.style.fontSize = f + "px";
  const top = innerWidth / innerHeight < 1.5 ? 6 * f : 0, h = innerHeight - 6.3 * f - top, w = Math.min(innerWidth, h * 16 / 9), H = $("house"); H.style.width = w + "px"; H.style.height = w * 9 / 16 + "px"; H.style.left = (innerWidth - w) / 2 + "px"; H.style.top = top + (h - w * 9 / 16) / 2 + "px"; H.style.setProperty("--t", w * .041 + "px");
}
addEventListener("resize", fit);

function drawJoin() { if (!room) return; room.qr($("qr")); room.qr($("cqr")); $("joinUrl").textContent = PR.joinText(); $("roomCode").textContent = $("cCode").textContent = room.code; }
let howAt = "";
function drawHow() {
  const h = V.how, e = $("how"), key = h ? h.i + "/" + !!h.hold : ""; if (key === howAt) return; const was = howAt; howAt = key; e.classList.toggle("on", !!h); if (window.GallowsSound && started) GallowsSound.how(h && !h.hold ? h.i : -1); if (!h) { set(e.firstChild, ""); if (was && !WATCH) TVNav.autofocus($("lobby")); return; }
  set(e.firstChild, `<div class="now" style="background-image:url(${HOW[h.i][0]}.webp)"></div>`); if (h.i + 1 < HOW.length) new Image().src = HOW[h.i + 1][0] + ".webp"; const p = e.querySelector("p"); set(p, `<span>${esc(WillLines.plain(HOW[h.i][1]))}</span>`); $("howN").textContent = `${h.i + 1} of ${HOW.length}`; $("howBack").disabled = !h.i; $("howPause").textContent = h.hold ? "Carry on" : "Pause"; $("howNext").textContent = h.i === HOW.length - 1 ? "Done" : "Next"; if (!was && !WATCH) TVNav.autofocus(e);
}
function drawLobby() {
  const n = V.players.length, plan = R.PLAN[Math.max(R.MIN, n)];
  set($("seats"), Array.from({ length: MAXP }, (_, i) => V.players[i]).map(p => p ? `<div class="seat${p.on ? "" : " off"}"><span class="pic" style="${port(p.char)}"></span>${p.id === V.captain ? '<span class="cp">Captain</span>' : ""}<button type="button" class="x" data-kick="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">×</button><b>${esc(p.name)}</b><small>${esc(title(p.char))}</small></div>` : WATCH ? '<div class="seat none">Free place</div>' : '<button type="button" class="seat none" data-bot="1"><span>Free place</span><em>+ Add a bot</em></button>').join(""));
  drawHow(); const real = V.players.some(p => !R.isBot(p.id)); $("startBtn").disabled = n < R.MIN || !real; $("startNote").innerHTML = WATCH ? "The night starts from the main TV, or the captain’s phone." : !real ? "4 to 8 grown-ups. First to join is captain." : n < R.MIN ? `${plural(R.MIN - n, "more player")} needed. Bots will do.` : `<b>${plural(n, "player")}: ${plan.rounds} rounds, about ${plan.mins} minutes.</b><br>The captain can start from their phone too.`;
}

/* ---------- the house at night ---------- */
// Everybody sleeps in a different room every night. It means nothing at all, and it's the same on both TVs.
const seed = n => { let a = 7; for (const c of V.gid + "/" + n) a = a * 31 + c.charCodeAt(0) >>> 0; return GM.random(a); }, mix = (l, rnd) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const NIGHT = ["dark", "name"]; let tokH = "";
function drawHouse() {
  const night = NIGHT.includes(V.phase), order = mix(ROOMS, seed("lights" + V.round)); $("house").classList.toggle("night", night); $("house").classList.toggle("dim", ["card", "intro", "mgpick", "mgres", "truth"].includes(V.phase));
  ROOMS.forEach(r => { el[r].style.transitionDelay = night ? order.indexOf(r) * .38 + "s" : order.indexOf(r) * .08 + "s"; });
  const who = V.players.concat(V.spare).filter(p => !p.dead), beds = mix(BEDS, seed("beds" + V.round)), at = {}; let i = 0; who.forEach(p => { const r = p.locked ? "cellar" : beds[i++ % beds.length]; (at[r] = at[r] || []).push(p); });
  const h = Object.entries(at).map(([r, l]) => l.map((p, j) => { const b = BOX[r], w = b[2] - b[0]; return `<div class="tk${p.name ? "" : " extra"}${p.locked ? " locked" : ""}" style="left:${X((b[0] + b[2]) / 2 + (j - (l.length - 1) / 2) * Math.min(72, w / l.length))};top:${Y(b[3] - 38)};${face(p.char)}"></div>`; }).join("")).join(""); if (h !== tokH) { tokH = h; $("tokens").innerHTML = h; }
}
// A figure with a lamp goes from room to room while everybody taps a name. It's only for show: where it goes says nothing about who.
function prowl() {
  const e = $("prowler"), on = V.screen === "game" && V.phase === "name"; e.classList.toggle("on", on); if (!on) return; const step = Math.floor(gone() / 2600), t = gone() % 2600, l = mix(ROOMS.filter(r => r !== "attic"), seed("prowl" + V.round)), b = BOX[l[step % l.length]]; e.classList.toggle("in", t > 250 && t < 2200); if (e._s !== step) { e._s = step; e.classList.toggle("flip", step % 2 > 0); Object.assign(e.style, { left: X(b[0] + (b[2] - b[0]) * (.3 + .4 * (step * .37 % 1))), top: Y(b[3] - 4) }); }
}
function drawCards() {
  const asks = R.DECIDE.concat("mghow").includes(V.phase) && V.phase !== "read" && V.phase !== "name"; $("cards").classList.toggle("many", V.players.length > 6);
  set($("cards"), V.players.map(p => `<div class="pl${p.dead ? " out" : ""}${p.on || R.isBot(p.id) ? "" : " off"}"><span class="pic" style="${face(p.char)}"></span><div><b style="font-size:${Math.min(V.players.length > 6 ? 1.2 : 1.35, (V.players.length > 6 ? 13.5 : V.players.length > 5 ? 11 : 14) / p.name.length).toFixed(2)}rem">${esc(p.name)}</b><small>${p.dead ? "Murdered" : p.locked ? V.players.length > 6 ? "Cellar" : "In the cellar" : esc(title(p.char))}</small></div>${asks && !p.dead && !V.wait.includes(p.id) ? '<span class="ok">✓</span>' : ""}</div>`).join(""));
}
const say = (h, p, clk) => `<div><h2><span class="sy">${h}</span>${clk ? '<span class="clk" id="clk"></span>' : ""}</h2>${p ? `<p class="sy">${p}</p>` : ""}</div>`;
function caption() {
  const d = V.d; switch (V.phase) {
    case "card": return say("Look at your phone", "It says who you are, and if you’re the killer. Show nobody.", 1); case "dark": return say("Lights out"); case "name": return say("Everybody tap a name", "Only the killer’s choice counts.", 1);
    case "claim": return say(`${nm(d.by)} says:`, `It wasn’t ${d.out.map(nm).join(" or ")}. Do you believe it?`); case "talk": return say("Who’s lying?", "Argue it out loud, then tap Done on your phone.", 1);
    case "vote": return say("Who goes in the cellar?", "Whoever you lock up can’t open the next envelope.", 1); case "plead": return say(`${nm(d.who)}, who did it?`, "One last word. Then everybody votes.", 1); case "final": return say("Name the killer", `At least ${d.need} of you must get it right. A draw lets them go.`, 1);
  } return "";
}

/* ---------- in front of the house ---------- */
const ledger = p => `<div class="lines"><span class="pic" style="${port("ledger")}"></span><p>${p}</p></div>`;
function panel() {
  const d = V.d;
  switch (V.phase) {
    case "intro": { const at = GallowsSound.saying(), i = Math.max(0, Math.min(2, at < 0 ? Math.floor(gone() / V.total * 3) || 0 : at)); return ledger(`<small>Miss Ledger, solicitor</small><span class="sy">${esc(WillLines.plain(i ? GallowsLines.LEDGER["g-intro"][i - 1] : WillLines.LEDGER.intro[0]))}</span>`); }
    case "card": return `<div class="whos n${V.players.length}">${V.players.map(p => `<div><span class="pic" style="${small(p.char)}"></span><b>${esc(p.name)}</b><em>${esc(title(p.char))}</em>${T.FACTS[p.char].l.map(t => `<small>${esc(t)}</small>`).join("")}</div>`).join("")}</div>`;
    case "hour": return `<div class="big"><span class="sy">${WillWords.L.hour[V.clock]}</span><small class="sy">${V.round === V.rounds ? "The last round before dawn" : `Round ${V.round} of ${V.rounds}`}</small></div>`;
    case "mgpick": return `<div class="big"><span class="sy">${esc(GM.byId[V.mg.id].name)}</span><small class="sy">Win it, and you open the envelope.</small></div>`;
    case "mgres": return `<div class="sheet${d.l.length > 5 ? " tight" : ""}"><h2 class="sy">${nm(d.l[0].id)} won</h2><table class="wl">${d.l.map((w, i, l) => `<tr style="animation-delay:${(l.length - i) * .3}s"><td><b>${i + 1}</b></td><td><span class="pic" style="width:2.6rem;height:2.6rem;border-radius:50%;${face(P(w.id).char)}"></span></td><td><b>${nm(w.id)}</b></td><td>${esc(w.sc || "")}</td></tr>`).join("")}</table></div>`;
  } return "";
}
function drawPanel() { if (V.screen !== "game") return; const h = panel(), e = $("panel"), p = V.phase === "intro" && e.querySelector(".lines p"); if (p) { if (e._h !== h) { e._h = h; p.innerHTML = h.slice(h.indexOf("<p>") + 3, h.lastIndexOf("</p>")); } } else set(e, h); /* her next line changes the words and leaves her picture alone */ e.classList.toggle("on", !!h); }

/* ---------- the evidence wall ---------- */
// A box 64rem by 36rem. Everybody's picture is along the top. Every claim is a note at the bottom, with red string to the two people it lets off.
function wall() {
  const l = V.players, n = l.length, w = Math.min(8, 61 / n - .8), step = w + (n > 6 ? .8 : 1.3), x0 = 32 - (n - 1) * step / 2, ph = w * 1.08, top = 6.3, px = i => x0 + i * step, py = top + ph + 3.1, c = V.claims, m = Math.max(4, Math.min(6, c.length)), nw = 62 / m - .7, nx = i => 32 + (i - (c.length - 1) / 2) * (nw + .7), ny = 21.6, asks = ["vote", "final"].includes(V.phase);
  const strings = c.map((q, i) => q.out.map((id, j) => { const a = nx(i) + (j ? 1.2 : -1.2), b = px(l.findIndex(p => p.id === id)) + ((i % 3) - 1) * .7, y = py + .25, my = (y + ny) / 2 + 1.2, now = V.phase === "claim" && i === c.length - 1; return `<path class="${now ? "now" : ""}${P(id).dead ? " off" : ""}" pathLength="100" d="M${a.toFixed(2)} ${ny + .5}Q${((a + b) / 2).toFixed(2)} ${my.toFixed(2)} ${b.toFixed(2)} ${y.toFixed(2)}"/><circle cx="${b.toFixed(2)}" cy="${y.toFixed(2)}" r=".28"/>`; }).join("")).join("");
  return `<div class="wall"><div class="wbox">${l.map((p, i) => `<div class="ph${p.dead ? " dead" : ""}${p.locked && !p.dead ? " locked" : ""}${V.phase === "plead" && V.d.who === p.id || V.phase === "claim" && V.d.by === p.id ? " hot" : ""}" style="left:${(px(i) - w / 2).toFixed(2)}rem;top:${top}rem;width:${w.toFixed(2)}rem;--r:${[-1.6, 1.1, -.7, 1.8, -1.2, .8, -1.9, 1.3][i]}deg"><span class="pic" style="height:${ph.toFixed(2)}rem;${small(p.char)}"></span><b style="font-size:${Math.min(1.35, w * 1.75 / Math.max(6, p.name.length)).toFixed(2)}rem">${esc(p.name)}</b><small style="font-size:${n > 6 ? .8 : .95}rem">${p.dead ? "Murdered" : p.locked ? "In the cellar" : esc(T.FACTS[p.char].tag)}</small>${asks && !p.dead && !V.wait.includes(p.id) ? '<span class="ok">✓</span>' : ""}</div>`).join("")}
    <svg viewBox="0 0 64 36">${strings}</svg>${c.map((q, i) => { const e = T.clue(V, q.out, q.r), now = V.phase === "claim" && i === c.length - 1; return `<div class="note${now ? " now" : ""}${m > 5 ? " slim" : ""}" style="left:${(nx(i) - nw / 2).toFixed(2)}rem;top:${ny}rem;width:${nw.toFixed(2)}rem;--r:${[1.2, -1, .7, -1.5, 1, -.6][i]}deg"><i style="${face(P(q.by).char)}"></i><small>${nm(q.by)} says:</small><em>${esc(e.found)}</em>${q.out.map(id => `<b style="font-size:${Math.min(m > 5 ? 1.4 : 1.6, (nw - 1.5) * 2 / (P(id).name.length + 4)).toFixed(2)}rem">Not ${nm(id)}</b>`).join("")}${q.pod.length ? `<small class="sw">Swapped by ${q.pod.map(nm).join(" or ")}?</small>` : ""}</div>`; }).join("")}${c.length ? "" : '<p class="none">Nothing on the wall yet.</p>'}</div>${chat()}</div>`;
}
// What the bots have to say, one at a time.
function chat() {
  const d = V.d; let who, t; if (V.phase === "plead" && d.line != null) { who = d.who; t = T.PLEAD[d.line % T.PLEAD.length]; } else if (V.phase === "talk" && d.said.length) { const i = Math.floor((gone() - 1200) / 4200), s = d.said[i]; if (s && gone() > 1200) { who = s.who; t = T.said(s, P(s.at).name); } }
  return t ? `<div class="chat"><i style="${face(P(who).char)}"></i><span class="sy"><b>${nm(who)}:</b> ${esc(t)}</span></div>` : "";
}

/* ---------- full screen ---------- */
const votes = (d, delay, each) => { const order = Object.entries(d.v).sort((a, b) => (a[1] === (d.who || d.killer)) - (b[1] === (d.who || d.killer))), l = [...new Set(order.map(x => x[1]))]; return `<div class="tally n${l.length}">${l.map(t => `<div><span class="pic" style="${small(P(t).char)}"></span><b>${nm(t)}</b><div class="vs">${order.map(([v, q], i) => q === t ? `<i style="${face(P(v).char)};animation-delay:${(delay + i * each) / 1000}s"></i>` : "").join("")}</div></div>`).join("")}</div>`; };
function stage() {
  const d = V.d, g = V.mg && GM.byId[V.mg.id];
  if (WALL.includes(V.phase)) return wall();
  switch (V.phase) {
    case "mghow": return `<canvas></canvas><div style="position:absolute;left:0;right:0;bottom:0;padding:1.2rem 3rem 1.4rem;background:linear-gradient(transparent,rgba(8,5,4,.95) 22%);display:flex;gap:2rem;align-items:end"><div style="flex:1"><h2 style="font-size:3.2rem;color:var(--gold)">${esc(g.name)}</h2>${g.how.map(t => `<p style="font-size:1.7rem">${esc(t)}</p>`).join("")}</div><p style="font-size:1.4rem;text-align:right;flex:0 1 20rem">${V.wait.length && V.wait.length < living().length ? `Waiting for ${V.wait.length > 3 ? V.wait.length + " of you" : names(V.wait)}` : "Tap “I’m ready” on your phone"}<br><b class="big" id="clk" style="font-size:3.4rem"></b></p></div><p style="position:absolute;left:11rem;top:.9rem;background:var(--blood);padding:.2rem .9rem;border-radius:.25rem;font-weight:800">Example</p>`;
    case "mg": return '<canvas></canvas><div class="big" id="go" style="position:absolute;inset:0;display:grid;place-content:center;pointer-events:none"></div>';
    case "body": { const c = P(d.who); return `<div class="full crime" style="${scene("s-" + d.char)}"><div class="txt"><h2 class="sy">${d.player ? `${nm(d.who)} is dead` : `${esc(title(d.char))} is dead`}</h2><p class="sy">${d.player ? `${nm(d.who)} was ${esc(title(c.char))}, and is out of the game. No talking from beyond the grave.` : d.staff ? "Worked here for years. Nobody can remember the name." : "Nobody was playing them. Next time, it could be one of you."}</p></div></div>`; }
    case "guess": case "read": { const read = V.phase === "read", out = V.players.find(p => p.locked); return `<div class="full env" style="${scene("envelope")}"><div class="txt"><span class="pic" style="${port(P(d.by).char)}"></span><div>${read ? `<h2 class="sy">${nm(d.by)} is looking at the clue</h2><p class="sy">Watch their face. Then listen.</p>` : `<h2 class="sy">${nm(d.by)} gets the envelope</h2>${out && d.locked && V.players.some(p => p.id === d.locked) ? `<p>${nm(d.locked)} is in the cellar, and can’t open it.</p>` : ""}<p class="sy">${names(d.pod)} came close behind, and could have swapped what’s in it.</p><p class="sy"><b>Everybody: guess on your phone which two people it will rule out.</b></p>`}<span class="clk" id="clk"></span></div></div></div>`; }
    case "cellar": { const n = Object.keys(d.v).length, shut = gone() > SHOW.slam(n); return shut && d.who ? `<div class="full lock" style="${scene("cellar")}"><div class="cell"><span class="pic" style="${port(P(d.who).char)}"></span></div><div class="txt"><h2 class="sy">${nm(d.who)} is in the cellar</h2><p class="sy">${d.tie ? `It was a draw, so ${nm(d.tie)}, who won the game, decided. ` : ""}They still play the next game, but they can’t open its envelope.</p></div></div>` : `<div class="full lock dark" style="${scene("cellar")}"><div class="txt mid"><h2 class="sy">The votes are in</h2>${votes(d, SHOW.vote, 700)}</div></div>`; }
    case "unmask": { const n = Object.keys(d.v).length, t = gone(); if (t > SHOW.face(n)) { const right = d.n[d.killer] || 0; return `<div class="full mask" style="${scene("k-" + P(d.killer).char)}"><div class="txt"><p class="sy">${d.caught ? "You got it right." : "You got it wrong."}</p><h2 class="sy">It was ${nm(d.killer)}</h2><p class="sy">${d.caught ? `${right} of you named them. The police will be here when the snow melts.` : `${right ? `${right} of you knew, but you needed ${d.need}, with no draw.` : "Not one of you had any idea."} The killer got away with murder.`}</p></div></div>`; } return t > SHOW.mask(n) ? '<div class="full"><div class="big still sy">The killer is…</div></div>' : `<div class="full lock dark" style="${scene("wall")}"><div class="txt mid"><h2 class="sy">The votes are in</h2>${votes(d, 1500, 900)}</div></div>`; }
    case "truth": return `<div class="full lock dark" style="${scene("wall")}"><div class="txt mid"><h2 class="sy">What the clues really said</h2>${truth(d)}</div></div>`;
  } return "";
}
const truth = d => `<table class="tru${d.l.length > 5 ? " tight" : ""}">${d.l.map((x, i) => { const good = !x.lied && !x.forged; return `<tr style="animation-delay:${.6 + i * 2.2}s"><td><i style="${face(P(x.by).char)}"></i></td><td><b>${nm(x.by)}</b><small>Round ${x.r}</small></td><td><small>The real clue</small>Not ${names(x.real).replace(" and ", " or ")}</td><td><small>What they told you</small>Not ${names(x.says).replace(" and ", " or ")}</td><td class="${good ? "y" : "n"}">${x.forged ? `The killer swapped it${x.lied ? ", then it was lied about" : ""}` : x.lied ? x.by === d.killer ? "The killer lied" : "Lied, for no good reason" : "True"}</td></tr>`; }).join("")}</table>`;
function drawStage() { if (V.screen !== "game") return; const h = stage(), e = $("stage"); e.classList.toggle("on", !!h); $("game").classList.toggle("mini", V.phase === "mg" || V.phase === "mghow"); $("game").classList.toggle("full", FULL.includes(V.phase)); $("game").classList.toggle("onwall", WALL.includes(V.phase)); set(e, h); }
function drawFinal() {
  const d = V.d, k = P(d.killer), lies = d.l.filter(x => x.lied || x.forged).length; $("final").firstElementChild.style.cssText = scene("k-" + k.char);
  set($("fin"), `<div class="end"><p>${esc(title(k.char))}, all along</p><h2>${d.caught ? `${esc(k.name)} is caught` : `${esc(k.name)} got away with it`}</h2><p>${d.caught ? `The rest of you win, ${names(V.players.filter(p => p.id !== d.killer).map(p => p.id))}. Even the dead ones.` : `${esc(k.name)} wins. ${lies ? `${plural(lies, "clue")} on that wall ${lies === 1 ? "was" : "were"} false.` : "And every clue on that wall was true."}`}</p></div>`);
}

let shown = "", lastK = -1, hushed = false;
function draw() {
  if (!WATCH) V = view(); if (!V) return; const scr = V.screen, ph = V.phase; document.body.dataset.ph = scr === "game" ? ph : scr; if (shown !== scr) { shown = scr; ["lobby", "game", "final"].forEach(x => $(x).classList.toggle("on", x === scr)); if (scr !== "game") $("menuOv").classList.remove("on"); fit(); }
  if (scr === "lobby") drawLobby(); else if (scr === "final") drawFinal(); else {
    set($("when"), V.round && ph !== "hour" ? ["plead", "final", "unmask", "truth"].includes(ph) ? "Dawn" : `${WillWords.hour(V.clock)}<small>Round ${V.round} of ${V.rounds}</small>` : ""); set($("cap"), caption()); drawHouse(); drawCards(); drawPanel(); drawStage(); prowl(); clock();
    // Have every possible murder scene in the browser's cache, still packed, so the right one appears at once.
    if (ph === "name" && V.k !== lastK) V.d.can.forEach(id => fetch(`art/s-${P(id).char}.webp`).catch(() => {}));
  }
  if (V.k !== lastK) { lastK = V.k; if (started) GallowsSound.phase(V); } else if (started && !!V.paused !== hushed) GallowsSound.heard("paused", {}, V); hushed = !!V.paused;
  $("pauseOv").classList.toggle("on", !!V.paused && scr === "game" && !PRResume.open && !document.querySelector("#menuOv.on,#qrOv.on,#tvOv.on")); document.body.classList.toggle("paused", !!V.paused); $("pauseTxt").textContent = WATCH ? "The main TV is paused." : V.why === "nophones" ? "Every phone has gone. Wake one up to carry on." : V.why === "back" ? "The night is just as you left it." : "Nobody move.";
}
let saidTen = -1;
function clock() {
  const n = Math.max(0, Math.ceil(V.rem / 1000)), e = $("clk"); if (e && e.textContent !== String(n)) { e.textContent = n; e.classList.toggle("low", n <= 10); if (n && n <= 5 && !V.paused) GallowsSound.tick(n); }
  if (V.phase === "talk" && n === 10 && saidTen !== V.k) { saidTen = V.k; GallowsSound.ten(); }
  if (V.phase === "mg" && $("go")) { const g = gone(); $("go").textContent = g < 3000 ? 3 - Math.floor(g / 1000) : ""; }
}
function toast(t) { mirror("toast", { t }); const e = $("toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 2800); }

// The mini-games' pictures are let go of after each one. Kept for a whole night, they came to 100 MB.
let pics = {}; GM.pic = n => { let p = pics[n]; if (!p) { p = pics[n] = new Image(); p.decoding = "async"; p.src = GM.base + "art/" + n + ".webp"; } return p.complete && p.naturalWidth ? p : null; };
const dropPics = () => { for (const n in pics) { pics[n].removeAttribute("src"); delete pics[n]; } };
// Mini-games paint in a space 1600 by 900. Before each one the same painter plays a made-up example.
let mgDraw = null, mgKey = "", ex = null, painted = 0;
function paintMini(now) {
  const on = V && V.screen === "game" && (V.phase === "mg" || V.phase === "mghow"), cv = on && $("stage").querySelector("canvas"); if (!cv) { if (mgDraw) dropPics(); mgDraw = ex = null; mgKey = ""; return; } if (now - painted < 30) return; const dt = Math.min(100, now - painted); painted = now;
  const d = GM.byId[V.mg.id], key = V.phase + V.k, folk_ = V.mg.who.map(id => ({ name: P(id).name, char: P(id).char, dead: P(id).dead })); if (key !== mgKey) { mgKey = key; mgDraw = d.tv(folk_); ex = null; if (V.phase === "mghow") { const cast = CH.slice(0, 4).map(c => ({ name: F[c].name, char: c })), k = GM.kit(4, GM.random(7)); mgDraw = d.tv(cast); ex = { d, k, M: d.begin(k) }; } }
  const w = innerWidth, h = innerHeight, r = Math.min(1.5, devicePixelRatio || 1); if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
  const c = cv.getContext("2d"), top = ex ? .86 : 1, s = Math.min(cv.width / 1600, cv.height * top / 900); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#0d0806"; c.fillRect(0, 0, cv.width, cv.height); c.setTransform(s, 0, 0, s, (cv.width - 1600 * s) / 2, (cv.height * top - 900 * s) / 2); c.save(); c.beginPath(); c.rect(0, 0, 1600, 900); c.clip();
  if (ex) { if (!V.paused) for (let i = 0; i < 2; i++) ex.d.tick(ex.M, dt, ex.k); if (ex.d.over(ex.M)) ex.M = ex.d.begin(ex.k); mgDraw(c, ex.d.pub(ex.M), dt * 2); }
  else { const M = WATCH ? V.mg.M : S().mg && S().mg.M ? d.pub(S().mg.M) : null; if (M) mgDraw(c, M, V.paused ? 0 : dt); } c.restore();
}

/* ================= clock ================= */
let lastT = performance.now(), capped = 0, saved = 0, told = 0;
function tick(now) {
  const dt = Math.min(1000, now - lastT); lastT = now; if (!WATCH && V && V.screen === "lobby" && S().how && !S().how.hold && (S().how.rem -= dt) <= 0 && (S().how.rem < -8000 || !GallowsSound.busy())) return how("next"); if (!V || V.screen !== "game") return;
  if (V.paused) { return; }
  if (WATCH) { if (!live) return; V.rem = Math.max(0, V.rem - dt); }
  else { const s = S(), k = s.k, changed = G.tick(dt); if (S().k !== k) sync(); else if (changed) { if (s.phase === "mg") { if (now - told > 330) { told = now; publish(); mirror(); } else late = true; } else sync(); } V.rem = Math.max(0, S().rem); if (late && now - told > 330) { late = false; told = now; publish(); mirror(); } if (s.phase === "mg" && now - told > 900) { told = now; publish(); mirror(); } if (now - saved > 5000) { saved = now; save(); } }
  if (now - capped > 200) { capped = now; drawPanel(); drawStage(); prowl(); clock(); }
}
let late = false;
let framed = 0; $("lSpeed").onclick = () => WillSpeed.show(); $("mSpeed").onclick = () => { WillSpeed.show(); closeMenu(); };
function frame(now) { requestAnimationFrame(frame); if (V) WillSpeed.tick(now - framed, V.screen === "lobby" ? V.how ? "How to play" : "Start page" : ["mg", "mghow"].includes(V.phase) ? "Mini-games" : "House"); framed = now; tick(now); paintMini(now); }
setInterval(() => { if (document.hidden && performance.now() - lastT > 200) tick(performance.now()); }, 250);

/* ================= TV buttons ================= */
const openOv = id => { $(id).classList.add("on"); draw(); TVNav.autofocus($(id)); }, closeOv = id => { $(id).classList.remove("on"); draw(); TVNav.autofocus($(V.screen === "game" ? "host" : V.screen)); };
$("seats").onclick = e => { const b = e.target.closest("button"), keys = !e.detail; if (!b) return; if (b.dataset.kick) kick(b.dataset.kick); else addBot(); if (keys && !document.contains(b)) TVNav.focus(document.querySelector("#seats [data-bot]") || $("startBtn")); };
$("startBtn").onclick = startGame; $("howBtn").onclick = () => how(0); $("howBack").onclick = () => how("back"); $("howNext").onclick = () => how("next"); $("howPause").onclick = () => how("hold"); $("howStop").onclick = () => how(-1); $("newRoomBtn").onclick = () => { const s = S(); s.players = []; s.captain = null; s.kicked = []; room.newRoom(); drawJoin(); drawTv(); sync(); };
$("hPause").onclick = () => command(S().paused ? "resume" : "pause"); $("hNext").onclick = () => command("next"); $("pGo").onclick = () => command("resume");
let menuPaused = false;
function menu() { menuPaused = !WATCH && !S().paused; if (menuPaused) setPaused("user"); drawMenu(); openOv("menuOv"); } function closeMenu() { $("menuOv").classList.remove("on"); if (menuPaused) setPaused(false); menuPaused = false; closeOv("menuOv"); }
const drawMenu = () => { $("mPlayers").innerHTML = V.players.map(p => `<div class="prow"><span>${esc(p.name)}${p.on || R.isBot(p.id) ? "" : ", phone offline (a bot is playing)"}</span>${R.isBot(p.id) ? "" : `<button type="button" data-kick="${esc(p.id)}">Remove</button>`}</div>`).join(""); };
$("hMenu").onclick = menu; $("mClose").onclick = closeMenu; $("mPlayers").onclick = e => { const b = e.target.closest("[data-kick]"); if (!b) return; kick(b.dataset.kick); if (S().screen === "game") drawMenu(); };
$("mEnd").onclick = () => { menuPaused = false; $("menuOv").classList.remove("on"); S().paused = false; S().queue = []; dawnNow(); }; $("mQuit").onclick = () => { menuPaused = false; $("menuOv").classList.remove("on"); toLobby(); };
// Straight to the last words, so a night cut short still ends with a vote.
function dawnNow() { G.dawn(); sync(); }
$("mTv").onclick = () => { $("menuOv").classList.remove("on"); $("tvBtn").onclick(); }; $("mQr").onclick = () => { $("menuOv").classList.remove("on"); room.qr($("qr2")); $("qrTxt").textContent = `${PR.joinText()}, code ${room.code}`; openOv("qrOv"); }; $("qrClose").onclick = () => { closeOv("qrOv"); if (menuPaused) setPaused(false); menuPaused = false; };
$("againBtn").onclick = startGame; $("lobbyBtn").onclick = toLobby;
addEventListener("tvback", e => { if (V && V.how && !WATCH) how(-1); else if ($("menuOv").classList.contains("on")) closeMenu(); else if ($("qrOv").classList.contains("on")) $("qrClose").click(); else if ($("tvOv").classList.contains("on")) $("tvClose").click(); else if (V && V.screen === "game") menu(); else return; e.preventDefault(); });
addEventListener("keydown", e => { if (WATCH || !V || V.screen !== "game" || document.querySelector(".ov.on:not(#pauseOv)")) return; const k = e.key.toLowerCase(); if (k === "p") command(S().paused ? "resume" : "pause"); else if (k === "n") command("next"); else if (k === "m") menu(); });
let wake = null; async function keepAwake() { try { if (navigator.wakeLock && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } } catch (_) {} }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && V && V.screen === "game") keepAwake(); });
["pointerdown", "keydown"].forEach(n => addEventListener(n, () => window.GallowsSound && GallowsSound.unlock(), { passive: true }));

/* ================= a second TV ================= */
let tvStep = 0; function drawTv() { if (!room || WATCH) return; const c = room.tvCode, n = room.watching; $("tvPick").classList.toggle("hide", tvStep > 0); $("tvShow").classList.toggle("hide", !tvStep); $("tvCode").textContent = c.slice(0, 3) + " " + c.slice(3); $("tvUrl").textContent = PR.tvText(); $("tvNote").textContent = n ? `Connected: ${plural(n, "other TV")}.` : "Nobody has typed it in yet."; $("tvBtn").textContent = n ? "Second TV: on" : "Second TV"; }
$("tvBtn").onclick = () => { tvStep = room.watching ? 1 : 0; drawTv(); openOv("tvOv"); }; $("tvMake").onclick = () => { room.makeTvCode(); tvStep = 1; drawTv(); TVNav.autofocus($("tvOv")); }; $("tvClose").onclick = $("tvX").onclick = () => { closeOv("tvOv"); if (menuPaused) setPaused(false); menuPaused = false; };
{ const u = new URL("tv/", PR.ROOT); if (PR.params.get("broker")) u.searchParams.set("broker", PR.params.get("broker")); $("tvLink").href = $("fLeave").href = u; }
const TROUBLE = { wait: ["Finding the main TV…", ""], none: ["Can’t find that TV", "Check the code on the main TV, and that the game is still open there."], offline: ["Can’t get online", "Check the Wi-Fi. It will keep trying."], lost: ["Lost the main TV", "It will carry on by itself when it comes back."], ended: ["The main TV has closed the room", "Ask for the new code, then type it in."] }; let trouble = "wait";
function followed(d, late_ = 0) {
  const n = d.V; if (d.game !== "gallowsend" || !n || !Array.isArray(n.players) || n.players.some(p => !CH.includes(p.char)) || (n.mg && !Object.hasOwn(GM.byId, n.mg.id))) return; const was = V; if (was && was.k === n.k && was.gid === n.gid && Math.abs(was.rem - n.rem) < 400) n.rem = was.rem; else if (n.screen === "game" && !n.paused) n.rem = Math.max(0, n.rem - late_); V = n;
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
  draw(); if (demo) { for (let i = 0; i < demo; i++) addPlayer({ id: "bot-" + i, name: BOTS[i] }); G.start(); draw(); }
  else WillSecret.keys(KEY).then(k => { tvPub = k.pub; room = PR.host({ key: SOLO ? "gallows-solo" : "gallows", onMessage: onPhone, onStatus(s, t) { $("netDot").className = "dot " + s; $("netTxt").textContent = t; }, mirror: () => ({ game: "gallowsend", V: view() }), onWatch(n) { drawTv(); if (S().screen === "lobby" && n) toast("Second TV connected"); }, onReady() { drawJoin(); publish(); } }); drawJoin(); TVNav.autofocus(); });
}
if (SOLO) document.body.classList.add("solo"); else if (old && S() === old && old.screen === "game") PRResume.ask({ what: "night", where: old.round ? `round ${old.round} of ${old.rounds}` : "the start", who: old.players.map(p => p.name), at: old.at, look: { bg: "#0d0806", card: "#ead9b4", ink: "#2a1a10", go: "#a8131b", goInk: "#fff3dc", font: '"EB Garamond","IM Fell English",Georgia,serif' }, watch: () => [S().gid, S().screen, S().phase, S().paused], carry() { keepAwake(); command("resume"); }, fresh() { S().players = S().players.filter(p => p.on && !R.isBot(p.id)); toLobby(); } });
requestAnimationFrame(frame);
window.__gallows = { join: onPhone, command, reset() { S().players = []; toLobby(); }, get room() { return room && room.code; }, get S() { return S(); }, get G() { return G; }, get V() { return V; }, draw: sync, view }; // for tests
}
