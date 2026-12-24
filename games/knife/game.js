/* "Who's Got the Knife?" on the TV: joins the phones to the rules (rules.js) and draws the night. Built on Murder at Gallows End's page.
 * Everything is drawn from V, the public view, on the main TV and a second one alike. Only the main TV has S, with the killer's
 * name in it. Draw code that touches S would work here and give secrets away on nobody's screen but yours: keep it out of
 * everything below "drawing". There is no picture of the house: every screen is whatever the room needs to look at just then. */
{
"use strict";
const $ = id => document.getElementById(id), esc = PR.esc, R = KnifeRules, T = KnifeWords, F = WillWords.PEOPLE, GM = WillGames, SOLO = PR.params.has("solo") /* inside solo.html: the TV and a phone together on one phone */, SAVE = SOLO ? "knife.solo" : "knife.v1", PREF = "knife.prefs", USED = "knife.used", KEY = "pr.knife.tvkey", MAXP = R.MAX, CH = R.PEOPLE;
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (_) { return null; } };
const prefs = Object.assign({ sound: true }, store(PREF)), FOLLOW = PR.cleanTvCode(PR.params.get("follow")), WATCH = FOLLOW.length === 6, demo = Math.min(MAXP, +PR.params.get("demo") || 0);
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
let room = null, G = null, V = null, tvPub = null, live = false, started = !WATCH;
const S = () => G.S;

/* ================= state ================= */
const lobby = keep => ({ v: 1, gid: Math.random().toString(36).slice(2, 9), screen: "lobby", captain: keep ? keep.captain : null, kicked: keep ? keep.kicked : [], k: 0, paused: false, players: keep ? keep.players.filter(p => p.on || R.isBot(p.id)).map(p => Object.assign(G.newPlayer(p.id, p.name, p.char), { on: p.on, pub: p.pub })) : [] });
function boot(state) { G = R.create({ minis: GM.list, recent: store(USED) || [], say: happened, S: state, busy: () => started && KnifeSound.busy(room && room.watching ? 1500 : 500) /* a second TV hears it about a second later */ }); if (!state) G.S = lobby(); }
function save() { if (WATCH || demo || PRResume.open) return; S().at = Date.now(); store(SAVE, S()); }
function view() { const o = G.pub(), s = S(); o.gid = s.gid; o.captain = s.captain; o.why = s.paused; o.how = s.screen === "lobby" ? s.how : null; return o; }

// What the phones need. Each player's secrets are locked to their own phone before they leave this page.
const cards = {}, sentPlain = {}; let dirty = false, busy = false, lastSend = 0;
function publish() { if (WATCH || !room) return; dirty = true; if (!busy) pump(); }
async function pump() {
  busy = true;
  while (dirty) {
    const gap = 160 - (Date.now() - lastSend); if (gap > 0) await new Promise(ok => setTimeout(ok, gap)); // a relay takes ten messages a second at most
    dirty = false; lastSend = Date.now(); const s = S(), o = Object.assign({ game: "knife", ts: Date.now(), kicked: s.kicked, full: s.players.length >= MAXP && !(s.screen === "lobby" && s.players.some(p => R.isBot(p.id))), tvKey: tvPub, cards: {} }, view());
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
  else if (s.screen === "game") { if (a === "pause") setPaused("user"); else if (a === "resume") setPaused(false); else if (a === "next") { if (s.paused) return setPaused(false); if (s.phase === "mg") return; skip(); } else if (a === "end") endNow(); }
  else { if (a === "again") startGame(); else if (a === "new") toLobby(); }
}
// Skipping never costs anybody their choice: it lets whoever hasn't chosen have one picked for them.
function skip() { S().rem = 0; G.tick(0); sync(); }
function endNow() { toLobby(); }
function setPaused(v) { const s = S(); if (s.screen !== "game" || s.paused === v) return; s.paused = v; if (!v) lastT = performance.now(); sync(); if (!document.querySelector("#menuOv.on,#qrOv.on,#tvOv.on")) TVNav.autofocus(v ? $("pauseOv") : $("host")); }
function kick(id) { const s = S(), p = byId(id); if (!p) return; s.kicked = s.kicked.concat(id).slice(-40); if (s.screen === "game") { const b = botId(); p.name = p.name.slice(0, 10) + " Bot"; swapId(id, b); } else s.players = s.players.filter(x => x.id !== id); fixCaptain(); if (S().screen !== "lobby" && !anyone()) return toLobby(); sync(); }
// How to play, a picture at a time. i: which one, -1 to close it, "hold" to pause it.
const HOW = KnifeLines.HOWTO, howMs = i => (window.KnifeSnd && KnifeSnd["ledger/k-how-" + i] || HOW[i][1].length * 65) + 1500;
function how(i) { const s = S(), h = s.how; if (s.screen !== "lobby") return; if (i === "hold") { if (h) h.hold = !h.hold; } else if (i === "next" || i === "back") return h && how(h.i + (i === "next" ? 1 : -1)); else { i = i | 0; s.how = i < 0 || i >= HOW.length ? null : { i, rem: howMs(i), hold: false }; } sync(); }
function startGame() { const s = S(); if (s.players.length < R.MIN || !anyone()) return; s.how = null; G.start(); S().gid = Math.random().toString(36).slice(2, 9); lastK = -1; keepAwake(); sync(); TVNav.autofocus($("host")); }
function toLobby() { G.S = lobby(S()); fixCaptain(); lastK = -1; sync(); TVNav.autofocus($("lobby")); }

/* ================= sound ================= */
// Something happened, in the rules or on this page. d is public, so it can go to the second TV as it is.
function happened(what, d = {}) { if (what === "used") { if (!WATCH) store(USED, (store(USED) || []).filter(x => x !== d.id).concat(d.id).slice(-20)); return; } if (what !== "phase") mirror(what, d); if (window.KnifeSound) KnifeSound.heard(what, d, V); }
const soundLabel = () => { const t = "Sound: " + (prefs.sound ? "on" : "off"); $("lSound").textContent = $("mSound").textContent = t; };
$("lSound").onclick = $("mSound").onclick = () => { prefs.sound = !prefs.sound; store(PREF, prefs); if (window.KnifeSound) KnifeSound.set(prefs.sound); soundLabel(); };

/* ================= drawing: from V only ================= */
// Words in class "sy" are also written out under the picture when somebody plays alone on a phone (solo.html).
const ART = "../thewill/art/", OLD = "../gallowsend/art/", ours = c => c in T.STAFF, first = ["chauffeur", "housemaid"], from = c => !ours(c) ? ART : first.includes(c) ? OLD : "art/", crime = c => `${first.includes(c) ? OLD : "art/"}s-${c}.webp`;
const face = c => `background-image:url(${from(c)}f-${c}.webp)`, port = c => `background-image:url(${from(c)}p-${c}.webp)`, small = c => `background-image:url(${OLD}w-${c}.webp)`, /* in rows: a quarter of the memory */ pic = u => `background-image:url(${u})`;
function set(e, h) { if (e._h !== h) { e._h = h; e.innerHTML = h; } }
const P = id => V.players.find(p => p.id === id) || { name: "Somebody", char: "ledger" }, title = c => ours(c) ? T.STAFF[c].name : F[c].name, nm = id => esc(P(id).name), and = l => l.join(", ").replace(/, ([^,]*)$/, " and $1"), names = l => and(l.map(nm)), gone = () => V.total - V.rem;
const SHOW = KnifeSound.SHOW;
function fit() { document.documentElement.style.fontSize = Math.max(7, Math.min(innerWidth / 64, innerHeight / 38.4)) + "px"; }
addEventListener("resize", fit);

function drawJoin() { if (!room) return; room.qr($("qr")); $("joinUrl").textContent = PR.joinText(); $("roomCode").textContent = room.code; }
let howAt = "";
function drawHow() {
  const h = V.how, e = $("how"), key = h ? h.i + "/" + !!h.hold : ""; if (key === howAt) return; const was = howAt; howAt = key; e.classList.toggle("on", !!h); if (window.KnifeSound && started) KnifeSound.how(h && !h.hold ? h.i : -1); if (!h) { set(e.firstChild, ""); if (was && !WATCH) TVNav.autofocus($("lobby")); return; }
  const art = n => (n.startsWith("art/s-") ? crime(n.slice(6)) : n + ".webp"); set(e.firstChild, `<div class="now" style="${pic(art(HOW[h.i][0]))}"></div>`); if (h.i + 1 < HOW.length) new Image().src = art(HOW[h.i + 1][0]); const p = e.querySelector("p"); set(p, `<span>${esc(WillLines.plain(HOW[h.i][1]))}</span>`); $("howN").textContent = `${h.i + 1} of ${HOW.length}`; $("howBack").disabled = !h.i; $("howPause").textContent = h.hold ? "Carry on" : "Pause"; $("howNext").textContent = h.i === HOW.length - 1 ? "Done" : "Next"; if (!was && !WATCH) TVNav.autofocus(e);
}
function drawLobby() {
  const n = V.players.length, plan = R.PLAN[Math.max(R.MIN, n)];
  set($("seats"), Array.from({ length: MAXP }, (_, i) => V.players[i]).map(p => p ? `<div class="seat${p.on ? "" : " off"}"><span class="pic" style="${port(p.char)}"></span>${p.id === V.captain ? '<span class="cp">Captain</span>' : ""}<button type="button" class="x" data-kick="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">×</button><b>${esc(p.name)}</b><small>${esc(title(p.char))}</small></div>` : WATCH ? '<div class="seat none">Free place</div>' : '<button type="button" class="seat none" data-bot="1"><span>Free place</span><em>+ Add a bot</em></button>').join(""));
  drawHow(); const real = V.players.some(p => !R.isBot(p.id)); $("startBtn").disabled = n < R.MIN || !real; $("startNote").innerHTML = WATCH ? "The night starts from the main TV, or the captain’s phone." : !real ? "4 to 8 grown-ups. First to join is captain." : n < R.MIN ? `${plural(R.MIN - n, "more player")} needed. Bots will do.` : `<b>${plural(n, "player")}: ${plan.rounds} rounds, about ${plan.mins} minutes.</b><br>Best with four or more real people.`;
}

/* ---------- the screens ---------- */
const say = (h, p, clk) => `<div><h2><span class="sy">${h}</span>${clk ? '<span class="clk" id="clk"></span>' : ""}</h2>${p ? `<p class="sy">${p}</p>` : ""}</div>`;
function caption() {
  const d = V.d; switch (V.phase) {
    case "check": return say(d.fresh && V.round > 1 ? "Somebody else has the knife" : "Look at your phone", d.fresh ? "It says if you’re the killer. Show nobody." : "Everybody checks, every time. Show nobody.", 1);
    case "talk": return say(d.ok ? "It worked. By luck?" : "Accident, or not?", "Argue it out loud, then tap Done on your phone.", 1);
    case "vote": return say("Who has the knife?", `If ${Math.floor(V.players.length / 2) + 1} of you agree, they have to show who they are.`, 1);
  } return "";
}
// Who has been saved and who hasn't, all night long: the nearest thing there is to a score until dawn.
const tallyRow = () => `<div class="staff">${V.staff.map((x, i) => x ? `<div class="${x.end || "now"}"><span class="pic" style="${face(x.char)}"></span><small>${x.end === "saved" ? "Saved" : x.end === "dead" ? "Dead" : "In danger"}</small></div>` : `<div class="dark"><span class="pic">?</span><small>Round ${i + 1}</small></div>`).join("")}</div>`;
// Everybody's portrait. Not them: unmasked already, so everybody knows it isn't.
const line = (extra = () => "") => `<div class="faces n${V.players.length}">${V.players.map(p => `<div class="${p.clear ? "clear" : ""}${p.on || R.isBot(p.id) ? "" : " off"}"><span class="pic" style="${small(p.char)}"></span><b>${esc(p.name)}</b>${p.clear ? '<em>Not them</em>' : ""}${extra(p)}</div>`).join("")}</div>`;
const ticked = p => V.wait.includes(p.id) ? "" : '<span class="ok">✓</span>';
// What the bots have to say, one at a time.
function chat() { const d = V.d, i = Math.floor((gone() - 1200) / 4200), s = gone() > 1200 && (d.said || [])[i]; return s ? `<div class="chat"><i style="${face(P(s.who).char)}"></i><span class="sy"><b>${nm(s.who)}:</b> ${esc(T.said(s, P(s.at).name))}</span></div>` : ""; }
const votes = d => { const order = Object.entries(d.v).sort((a, b) => (a[1] === d.who) - (b[1] === d.who)), l = [...new Set(order.map(x => x[1]))].sort((a, b) => (a === R.NOBODY) - (b === R.NOBODY)); return `<div class="tally n${l.length}">${l.map(t => `<div>${t === R.NOBODY ? '<span class="pic none">?</span><b>Not sure</b>' : `<span class="pic" style="${small(P(t).char)}"></span><b>${nm(t)}</b>`}<div class="vs">${order.map(([v, q], i) => q === t ? `<i style="${face(P(v).char)};animation-delay:${(SHOW.vote + i * SHOW.each) / 1000}s"></i>` : "").join("")}</div></div>`).join("")}</div>`; };
function stage() {
  const d = V.d, g = V.mg && GM.byId[V.mg.id], c = d.who && T.STAFF[d.who];
  switch (V.phase) {
    case "intro": { // Miss Ledger, and then the lot of you: one of these people has a knife
      const at = KnifeSound.saying(), i = Math.max(0, Math.min(2, at < 0 ? Math.floor(gone() / V.total * 3) || 0 : at)), h = `<h2 class="sy">${esc(WillLines.plain(i ? KnifeLines.LEDGER["k-intro"][i - 1] : WillLines.LEDGER.intro[0]))}</h2>`;
      return `<div class="full lock dark" style="${pic(OLD + "wall.webp")}">${i ? `<div class="txt mid suspects">${h}${line()}</div>` : `<div class="danger saved plain"><span class="pic" style="${port("ledger")}"></span><div><p class="gld">Miss Ledger, solicitor</p>${h}</div></div>`}</div>`; }
    case "danger": return `<div class="full lock dark" style="${pic(OLD + "wall.webp")}"><div class="danger"><span class="pic" style="${port(d.who)}"></span><div><p class="red">${V.round === V.rounds ? "The last one before dawn" : "In danger"}</p><h2 class="sy">${esc(c.name)}</h2><p class="sy">${esc(c.who)}</p><p class="sy">Play this one well, together, and ${c.he.toLowerCase()} lives.</p></div></div>${tallyRow()}</div>`;
    case "check": return `<div class="full lock dark" style="${pic(OLD + "wall.webp")}"><div class="txt mid low">${line(ticked)}</div></div>`;
    case "mghow": return `<canvas></canvas><div class="howto"><div><h2>${esc(g.name)}</h2>${g.how.map(t => `<p>${esc(t)}</p>`).join("")}</div><p>${V.wait.length && V.wait.length < V.players.length ? `Waiting for ${V.wait.length > 3 ? V.wait.length + " of you" : names(V.wait)}` : "Tap “I’m ready” on your phone"}<br><b class="big" id="clk"></b></p></div><p class="eg">Example</p>`;
    case "mg": return '<canvas></canvas><div class="big" id="go"></div>';
    case "fate": return d.ok ? `<div class="full lock dark" style="${pic(OLD + "wall.webp")}"><div class="danger saved"><span class="pic" style="${port(d.who)}"></span><div><p class="grn">You did it</p><h2 class="sy">${esc(c.name)} lives</h2><p class="sy">Everybody did their bit. Or the killer let you have that one.</p></div></div>${tallyRow()}</div>` : `<div class="full crime" style="${pic(crime(d.who))}"><div class="txt"><h2 class="sy">${esc(c.name)} is dead</h2><p class="sy">${esc(c.dead)} So was that an accident, or did somebody do it on purpose?</p></div></div>`;
    case "talk": return `<canvas></canvas><div class="veil"></div>${chat()}`;
    case "vote": return `<div class="full lock dark" style="${pic(OLD + "wall.webp")}"><div class="txt mid low">${line(ticked)}</div></div>`;
    case "reveal": { const n = Object.keys(d.v).length, t = gone(), w = d.who && P(d.who); if (t < SHOW.out(n)) return `<div class="full lock dark" style="${pic(OLD + "wall.webp")}"><div class="txt mid"><h2 class="sy">${t > SHOW.hush(n) ? d.who ? `${nm(d.who)} is…` : "And that means…" : "The votes are in"}</h2>${votes(d)}</div></div>`;
      if (!d.who) return `<div class="full lock dark" style="${pic(ART + "how-12.webp")}"><div class="txt"><h2 class="sy">You can’t agree</h2><p class="sy">It takes ${d.need} of you. The killer keeps the knife, and nobody has to show who they are.</p></div></div>`;
      return d.caught ? `<div class="full mask" style="${pic(`${OLD}k-${w.char}.webp`)}"><div class="txt"><p class="sy">You got them</p><h2 class="sy">${nm(d.who)} had the knife</h2><p class="sy">${d.last ? "Just in time for dawn." : "Not any more. Somebody else is about to pick it up, and it could be any of the others."}</p></div></div>` : `<div class="full lock dark" style="${pic(OLD + "wall.webp")}"><div class="danger saved"><span class="pic" style="${port(w.char)}"></span><div><p class="grn">You got it wrong</p><h2 class="sy">${nm(d.who)} is innocent</h2><p class="sy">${d.last ? "And now it’s dawn." : "Nobody can vote for them again until this killer is caught."}</p></div></div></div>`; }
    case "truth": return `<div class="full lock dark" style="${pic(OLD + "wall.webp")}"><div class="txt mid"><h2 class="sy">Who had the knife?</h2><table class="tru${d.l.length > 5 ? " tight" : ""}">${d.l.map((x, i) => `<tr style="animation-delay:${.6 + i * 2.2}s"><td><i style="${face(x.who)}"></i></td><td><b>${esc(title(x.who))}</b><small>${esc(GM.byId[x.id].name)}</small></td><td class="${x.ok ? "y" : "n"}">${x.ok ? "Saved" : "Dead"}</td><td><i style="${face(P(x.killer).char)}"></i></td><td><b>${nm(x.killer)}</b><small>had the knife</small></td><td class="${x.caught ? "y" : ""}">${x.caught ? "Caught" : x.out ? `You blamed ${nm(x.out)}` : "Nobody was unmasked"}</td></tr>`).join("")}</table></div></div>`;
  } return "";
}
function drawStage() { if (V.screen !== "game") return; const h = stage(), e = $("stage"); e.classList.toggle("on", !!h); $("game").classList.toggle("mini", ["mg", "mghow"].includes(V.phase)); $("game").classList.add("full"); set(e, h); }
function drawFinal() {
  const d = V.d, top = d.l.filter(x => x.n === d.l[0].n), w = P(d.l[0].id); $("final").firstElementChild.style.cssText = top[0].knife ? pic(`${OLD}k-${w.char}.webp`) : `background:url(${from(w.char)}p-${w.char}.webp) 88% 30%/auto 78% no-repeat,url(${OLD}wall.webp) center/cover`;
  set($("fin"), `<div class="end"><p>${d.saved ? plural(d.saved, "life", "lives") : "No lives"} saved, ${d.dead || "none"} lost, and the killer ${d.caught ? "caught " + (["", "once", "twice"][d.caught] || d.caught + " times") : "never caught"}</p><h2>${names(top.map(x => x.id))} ${top.length > 1 ? "win" : "wins"}</h2><table class="pts${d.l.length > 6 ? " tight" : ""}">${d.l.map(x => `<tr><td><i style="${face(P(x.id).char)}"></i></td><td><b>${nm(x.id)}</b></td><td>${x.knife ? `killer for ${plural(x.knife, "round")}` : "never the killer"}</td><td><b>${x.n}</b></td></tr>`).join("")}</table></div>`);
}

let shown = "", lastK = -1, hushed = false;
function draw() {
  if (!WATCH) V = view(); if (!V) return; const scr = V.screen, ph = V.phase; document.body.dataset.ph = scr === "game" ? ph : scr; if (shown !== scr) { shown = scr; ["lobby", "game", "final"].forEach(x => $(x).classList.toggle("on", x === scr)); if (scr !== "game") $("menuOv").classList.remove("on"); fit(); }
  if (scr === "lobby") drawLobby(); else if (scr === "final") drawFinal(); else {
    set($("when"), V.round && ph !== "truth" ? `${V.round === V.rounds ? "Last round" : `Round ${V.round} of ${V.rounds}`}` : ""); set($("cap"), caption()); drawStage(); clock();
    // Have the murder scene in the browser's cache, still packed, so it appears at once if it's needed.
    if (ph === "danger" && V.k !== lastK) fetch(crime(V.d.who)).catch(() => {});
  }
  if (V.k !== lastK) { lastK = V.k; if (started) KnifeSound.phase(V); } else if (started && !!V.paused !== hushed) KnifeSound.heard("paused", {}, V); hushed = !!V.paused;
  $("pauseOv").classList.toggle("on", !!V.paused && scr === "game" && !PRResume.open && !document.querySelector("#menuOv.on,#qrOv.on,#tvOv.on")); document.body.classList.toggle("paused", !!V.paused); $("pauseTxt").textContent = WATCH ? "The main TV is paused." : V.why === "nophones" ? "Every phone has gone. Wake one up to carry on." : V.why === "back" ? "The night is just as you left it." : "Nobody move.";
}
let saidTen = -1;
function clock() {
  const n = Math.max(0, Math.ceil(V.rem / 1000)), e = $("clk"); if (e && e.textContent !== String(n)) { e.textContent = n; e.classList.toggle("low", n <= 10); if (n && n <= 5 && !V.paused) KnifeSound.tick(n); }
  if (V.phase === "talk" && n === 10 && saidTen !== V.k) { saidTen = V.k; KnifeSound.ten(); }
  if (V.phase === "mg" && $("go")) { const g = gone(); $("go").textContent = g < 3000 ? 3 - Math.floor(g / 1000) : ""; }
}
function toast(t) { mirror("toast", { t }); const e = $("toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 2800); }

// The mini-games' pictures are let go of after each one. Kept for a whole night, they came to 100 MB.
let pics = {}; GM.pic = n => { let p = pics[n]; if (!p) { p = pics[n] = new Image(); p.decoding = "async"; p.src = GM.base + "art/" + n + ".webp"; } return p.complete && p.naturalWidth ? p : null; };
const dropPics = () => { for (const n in pics) { pics[n].removeAttribute("src"); delete pics[n]; } };
// Mini-games paint in a space 1600 by 900. Before each one the same painter plays a made-up example, with nobody trying to ruin it. While
// everybody argues it paints the end of the game they have just played, which is what they are arguing about.
let mgDraw = null, mgKey = "", ex = null, painted = 0;
function paintMini(now) {
  const on = V && V.screen === "game" && ["mg", "mghow", "talk"].includes(V.phase), cv = on && $("stage").querySelector("canvas"); if (!cv) { if (mgDraw) dropPics(); mgDraw = ex = null; mgKey = ""; return; } if (now - painted < 30) return; const dt = Math.min(100, now - painted); painted = now;
  const d = GM.byId[V.mg.id], key = V.phase + V.k, folk_ = V.mg.who.map(id => ({ name: P(id).name, char: P(id).char, dead: P(id).dead })); if (key !== mgKey) { mgKey = key; mgDraw = d.tv(folk_); ex = null; if (V.phase === "mghow") { const cast = CH.slice(0, 4).map(c => ({ name: F[c].name, char: c })), k = GM.kit(4, GM.random(7), { foe: () => false, norm: () => 0 }); mgDraw = d.tv(cast); ex = { d, k, M: d.begin(k) }; } }
  const w = innerWidth, h = innerHeight, r = Math.min(1.5, devicePixelRatio || 1); if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
  const c = cv.getContext("2d"), top = ex ? .86 : 1, s = Math.min(cv.width / 1600, cv.height * top / 900); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#0d0806"; c.fillRect(0, 0, cv.width, cv.height); c.setTransform(s, 0, 0, s, (cv.width - 1600 * s) / 2, (cv.height * top - 900 * s) / 2); c.save(); c.beginPath(); c.rect(0, 0, 1600, 900); c.clip();
  if (ex) { if (!V.paused) for (let i = 0; i < 2; i++) ex.d.tick(ex.M, dt, ex.k); if (ex.d.over(ex.M)) ex.M = ex.d.begin(ex.k); mgDraw(c, ex.d.pub(ex.M), dt * 2); }
  else if (V.phase === "talk") mgDraw(c, V.d.end, V.paused ? 0 : dt); else { const M = WATCH ? V.mg.M : S().mg && S().mg.M ? d.pub(S().mg.M) : null; if (M) mgDraw(c, M, V.paused ? 0 : dt); } c.restore();
}

/* ================= clock ================= */
let lastT = performance.now(), capped = 0, saved = 0, told = 0;
function tick(now) {
  const dt = Math.min(1000, now - lastT); lastT = now; if (!WATCH && V && V.screen === "lobby" && S().how && !S().how.hold && (S().how.rem -= dt) <= 0 && (S().how.rem < -8000 || !KnifeSound.busy())) return how("next"); if (!V || V.screen !== "game") return;
  if (V.paused) { return; }
  if (WATCH) { if (!live) return; V.rem = Math.max(0, V.rem - dt); }
  else { const s = S(), k = s.k, changed = G.tick(dt); if (S().k !== k) sync(); else if (changed) { if (s.phase === "mg") { if (now - told > 330) { told = now; publish(); mirror(); } else late = true; } else sync(); } V.rem = Math.max(0, S().rem); if (late && now - told > 330) { late = false; told = now; publish(); mirror(); } if (s.phase === "mg" && now - told > 900) { told = now; publish(); mirror(); } if (now - saved > 5000) { saved = now; save(); } }
  if (now - capped > 200) { capped = now; drawStage(); clock(); }
}
let late = false;
let framed = 0; $("lSpeed").onclick = () => WillSpeed.show(); $("mSpeed").onclick = () => { WillSpeed.show(); closeMenu(); };
function frame(now) { requestAnimationFrame(frame); if (V) WillSpeed.tick(now - framed, V.screen === "lobby" ? V.how ? "How to play" : "Start page" : ["mg", "mghow", "talk"].includes(V.phase) ? "Mini-games" : "Pictures"); framed = now; tick(now); paintMini(now); }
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
$("mEnd").onclick = () => { menuPaused = false; $("menuOv").classList.remove("on"); S().paused = false; dawnNow(); }; $("mQuit").onclick = () => { menuPaused = false; $("menuOv").classList.remove("on"); toLobby(); };
// Straight to dawn, so a night cut short still says who had the knife.
function dawnNow() { G.dawn(); sync(); }
$("mTv").onclick = () => { $("menuOv").classList.remove("on"); $("tvBtn").onclick(); }; $("mQr").onclick = () => { $("menuOv").classList.remove("on"); room.qr($("qr2")); $("qrTxt").textContent = `${PR.joinText()}, code ${room.code}`; openOv("qrOv"); }; $("qrClose").onclick = () => { closeOv("qrOv"); if (menuPaused) setPaused(false); menuPaused = false; };
$("againBtn").onclick = startGame; $("lobbyBtn").onclick = toLobby;
addEventListener("tvback", e => { if (V && V.how && !WATCH) how(-1); else if ($("menuOv").classList.contains("on")) closeMenu(); else if ($("qrOv").classList.contains("on")) $("qrClose").click(); else if ($("tvOv").classList.contains("on")) $("tvClose").click(); else if (V && V.screen === "game") menu(); else return; e.preventDefault(); });
addEventListener("keydown", e => { if (WATCH || !V || V.screen !== "game" || document.querySelector(".ov.on:not(#pauseOv)")) return; const k = e.key.toLowerCase(); if (k === "p") command(S().paused ? "resume" : "pause"); else if (k === "n") command("next"); else if (k === "m") menu(); });
let wake = null; async function keepAwake() { try { if (navigator.wakeLock && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } } catch (_) {} }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && V && V.screen === "game") keepAwake(); });
["pointerdown", "keydown"].forEach(n => addEventListener(n, () => window.KnifeSound && KnifeSound.unlock(), { passive: true }));

/* ================= a second TV ================= */
let tvStep = 0; function drawTv() { if (!room || WATCH) return; const c = room.tvCode, n = room.watching; $("tvPick").classList.toggle("hide", tvStep > 0); $("tvShow").classList.toggle("hide", !tvStep); $("tvCode").textContent = c.slice(0, 3) + " " + c.slice(3); $("tvUrl").textContent = PR.tvText(); $("tvNote").textContent = n ? `Connected: ${plural(n, "other TV")}.` : "Nobody has typed it in yet."; $("tvBtn").textContent = n ? "Second TV: on" : "Second TV"; }
$("tvBtn").onclick = () => { tvStep = room.watching ? 1 : 0; drawTv(); openOv("tvOv"); }; $("tvMake").onclick = () => { room.makeTvCode(); tvStep = 1; drawTv(); TVNav.autofocus($("tvOv")); }; $("tvClose").onclick = $("tvX").onclick = () => { closeOv("tvOv"); if (menuPaused) setPaused(false); menuPaused = false; };
{ const u = new URL("tv/", PR.ROOT); if (PR.params.get("broker")) u.searchParams.set("broker", PR.params.get("broker")); $("tvLink").href = $("fLeave").href = u; }
const TROUBLE = { wait: ["Finding the main TV…", ""], none: ["Can’t find that TV", "Check the code on the main TV, and that the game is still open there."], offline: ["Can’t get online", "Check the Wi-Fi. It will keep trying."], lost: ["Lost the main TV", "It will carry on by itself when it comes back."], ended: ["The main TV has closed the room", "Ask for the new code, then type it in."] }; let trouble = "wait";
function followed(d, late_ = 0) {
  const n = d.V; if (d.game !== "knife" || !n || !Array.isArray(n.players) || n.players.some(p => !CH.includes(p.char)) || (n.mg && !Object.hasOwn(GM.byId, n.mg.id))) return; const was = V; if (was && was.k === n.k && was.gid === n.gid && Math.abs(was.rem - n.rem) < 400) n.rem = was.rem; else if (n.screen === "game" && !n.paused) n.rem = Math.max(0, n.rem - late_); V = n;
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
  else WillSecret.keys(KEY).then(k => { tvPub = k.pub; room = PR.host({ key: SOLO ? "knife-solo" : "knife", onMessage: onPhone, onStatus(s, t) { $("netDot").className = "dot " + s; $("netTxt").textContent = t; }, mirror: () => ({ game: "knife", V: view() }), onWatch(n) { drawTv(); if (S().screen === "lobby" && n) toast("Second TV connected"); }, onReady() { drawJoin(); publish(); } }); drawJoin(); TVNav.autofocus(); });
}
if (SOLO) document.body.classList.add("solo"); else if (old && S() === old && old.screen === "game") PRResume.ask({ what: "night", where: old.round ? `round ${old.round} of ${old.rounds}` : "the start", who: old.players.map(p => p.name), at: old.at, look: { bg: "#0d0806", card: "#ead9b4", ink: "#2a1a10", go: "#a8131b", goInk: "#fff3dc", font: '"EB Garamond","IM Fell English",Georgia,serif' }, watch: () => [S().gid, S().screen, S().phase, S().paused], carry() { keepAwake(); command("resume"); }, fresh() { S().players = S().players.filter(p => p.on && !R.isBot(p.id)); toLobby(); } });
requestAnimationFrame(frame);
window.__knife = { join: onPhone, command, reset() { S().players = []; toLobby(); }, get room() { return room && room.code; }, get S() { return S(); }, get G() { return G; }, get V() { return V; }, draw: sync, view }; // for tests
}
