/* The TV page: joins the phones to the rules (rules.js), draws what isn't the board itself, and plays the sounds.
 * The board and everyone on it are drawn by board.js. This page is in charge: phones only ask, and draw what they're sent. */
{
"use strict";
const $ = id => document.getElementById(id), esc = PR.esc, R = FairRules, SAVE = "funfair.v1", PREF = "funfair.prefs", USED = "funfair.used", MAXP = R.MAX, CH = Object.keys(Fair.CHARS);
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (_) { return null; } };
const prefs = Object.assign({ len: "standard" }, store(PREF)), demo = Math.min(MAXP, +PR.params.get("demo") || 0), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SAY = R.WORDS, fx = Fair.fx, voice = Fair.voice;
// ?follow=123456: a second TV in another house. It draws whatever the main TV sends and is in charge of nothing.
const FOLLOW = PR.cleanTvCode(PR.params.get("follow")), WATCH = FOLLOW.length === 6;
const W = FairWatch(); // what the phones are up to in a mini-game
let room = null, G = null, shown = "", lastK = -1;
const S = () => G.S, plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/* ================= maps ================= */
// Each map is the same game with its own board, words (themes.js) and mini-games. The one in use goes with the game: it is in S.map.
const MAPS = { funfair: window.FairMap || window.RoughMap, galaxy: window.GalaxyMap }, ABOUT = { funfair: ["Funfair", "A day out at the fair"], galaxy: ["Galaxy", "Four worlds, joined by rockets"] }, boards = {};
let map = null, B = null, mapId = "";
function useMap(id) {
  if (!MAPS[id]) id = "funfair"; if (id === mapId) return; mapId = id; map = MAPS[id]; const theme = map.theme || ""; Fair.dress(theme); R.dress(theme); GameTitle.use(ABOUT[id][0]); document.body.classList.toggle("space", theme === "space");
  if (B) B.on(false); B = boards[id] = boards[id] || FairBoard($("cv"), map); B.on(true); $("joinHd").textContent = SAY.join; $("startBtn").textContent = SAY.open;
}
function pickMap(id) { const s = S(); if (!MAPS[id] || id === mapId || s.screen !== "lobby") return; prefs.map = id; store(PREF, prefs); s.map = id; boot(s); s.players.forEach(p => { p.at = map.start; }); fit(); fx("whoosh"); lastK = -1; sync(); }

/* ================= state ================= */
function lobby(keep) { return { v: 1, gid: Math.random().toString(36).slice(2, 9), screen: "lobby", map: mapId, len: prefs.len, captain: keep ? keep.captain : null, kicked: keep ? keep.kicked : [], order: [], traps: {}, booths: [], phase: "", k: 0, d: {}, rem: 0, total: 0, paused: false, winners: [], awards: [],
  players: keep ? keep.players.filter(p => p.on || R.isBot(p.id)).map(p => Object.assign(G.newPlayer(p.id, p.name, p.char, p.col), { on: p.on, easy: p.easy })) : [] }; }
function boot(state) { useMap(state ? state.map : PR.params.get("map") || prefs.map); G = R.create({ map, minis: Fair.games.filter(d => !d.off && Fair.inTheme(d)), say: heard, recent: (store(USED) || []).slice(-24), demo: !!demo, S: state }); if (!state) G.S = lobby(); }
function save() { if (WATCH || PR.params.get("solo")) return; S().at = Date.now(); store(SAVE, S()); }
// What the phones need, and no more: they get this every time something changes.
function publish() {
  if (!room || WATCH) return; mirror(); const s = S(), g = s.mg, c = s.screen === "game" ? G.cur() : null;
  room.send({ game: "funfair", gid: s.gid, ts: Date.now(), screen: s.screen, map: mapId, len: s.len, captain: s.captain, kicked: s.kicked, full: s.players.length >= MAXP && !(s.screen === "lobby" && s.players.some(p => R.isBot(p.id))), paused: s.paused, phase: s.phase, k: s.k, d: s.d, rem: Math.max(0, Math.round(s.rem)), total: s.total, round: s.round, rounds: s.rounds, turn: c ? c.id : null, far: c && map.nodes[c.at] ? G.far(c.at) : 0, price: c ? G.priceFor(c) : 15,
    players: s.players.map(p => ({ id: p.id, name: p.name, char: p.char, on: p.on, easy: p.easy, tokens: p.tokens, tickets: p.tickets, items: p.items, slow: p.slow, dice: p.dice, half: p.half })),
    mg: g && { m: g.m, id: g.id, seed: g.seed, who: g.who, duel: g.duel, ready: g.ready, done: Object.keys(g.done), tab: g.tab, says: G.def().live ? g.says : undefined }, winners: s.winners, awards: s.awards });
}
const sync = () => { save(); draw(); publish(); };
// For a second TV: the whole state, and what has just happened so it makes the same noises. Sent once everything in this go is done.
let news = [], mirroring = false; function mirror(what, d) { if (WATCH || !room || !room.watching) return; if (what) news.push([what, d]); if (mirroring) return; mirroring = true; queueMicrotask(() => { mirroring = false; const ev = news; news = []; const tp = W.unsent(); if (room.mirror(tp.length ? ev.concat([["tape", tp]]) : ev) !== false) W.sent(tp.length); }); }

/* ================= phones ================= */
const byId = id => S().players.find(p => p.id === id), cleanName = n => String(n || "").replace(/\s+/g, " ").trim().slice(0, 14) || "Player";
function uniqueName(n, id) { let name = n, k = 2; while (S().players.some(p => p.id !== id && p.name.toLowerCase() === name.toLowerCase())) name = n.slice(0, 11) + " " + k++; return name; }
// The captain is the first to have joined whose phone is on, so they get it back after a dropout.
function fixCaptain() { const s = S(), real = s.players.filter(p => !R.isBot(p.id)), c = real.find(p => p.on) || real.find(p => p.id === s.captain) || real[0]; s.captain = c ? c.id : null; }
const freeChar = () => { const l = CH.filter(c => !S().players.some(p => p.char === c)); return l[Math.floor(Math.random() * l.length)] || CH[0]; };
// Bots are ordinary players that rules.js plays for: added from an empty seat on the TV or by the captain, to make up the numbers.
// They give way to people. In the lobby a new phone gets a bot's place, or the character it was using; once a game is on, somebody new can take a bot over.
const BOTS = ["Barry", "Sheila", "Trevor", "Maureen", "Kev", "Doris", "Nigel", "Brenda"], lastBot = () => S().players.filter(p => R.isBot(p.id)).pop(), anyone = () => S().players.some(p => !R.isBot(p.id));
function addBot() { const s = S(), l = BOTS.filter(n => !s.players.some(p => p.name === n + " Bot")); if (s.screen !== "lobby" || s.players.length >= MAXP) return; addPlayer({ id: "bot-" + Math.random().toString(36).slice(2, 9), name: l[Math.floor(Math.random() * l.length)] + " Bot" }); fixCaptain(); sync(); }
function dropBot() { const s = S(), b = lastBot(); if (s.screen !== "lobby" || !b) return; s.players = s.players.filter(p => p !== b); fx("pop"); sync(); }
function addPlayer(m) {
  const s = S(); if (s.players.length >= MAXP && s.screen === "lobby" && lastBot() && !R.isBot(m.id)) { const b = lastBot(); s.players = s.players.filter(p => p !== b); toast(`${b.name} has made room for ${cleanName(m.name)}`); }
  if (s.players.length >= MAXP) return; const ch = CH.includes(m.char) && !s.players.some(p => p.char === m.char) ? m.char : freeChar(), p = G.newPlayer(m.id, uniqueName(cleanName(m.name), m.id), ch, Fair.CHARS[ch].col);
  if (s.screen === "game") { G.join(p); toast(`${p.name} ${SAY.joined}`); } else s.players.push(p); heard("joined", { char: ch });
}
let soonT = 0; // live team games: pass on what the phones said, twice a second at most
function onPhone(m) {
  const s = S(); if (s.kicked.includes(m.id)) return publish(); const p = byId(m.id);
  if (p && m.t !== "bye" && m.t !== "drop" && !p.on) { p.on = true; if (["live", "act"].includes(m.t)) publish(); }
  if (m.t === "live" || m.t === "act" || m.t === "tab" || m.t === "done") { const k = s.k; if (m.t === "live") { if (m.tp && s.phase === "mg" && s.mg && s.mg.m === m.m && s.mg.who.includes(m.id)) W.feed(m.id, m.m, s.mg, m.tp, room && room.watching); if (G.act(m.id, m) && !soonT) soonT = setTimeout(() => { soonT = 0; publish(); }, 400); return; } if (G.act(m.id, m) && s.k === k) sync(); else if (S().k !== k) sync(); return; }
  if (m.t === "join") { if (p) { if (s.screen === "lobby") p.name = uniqueName(cleanName(m.name), p.id); } else if (s.screen !== "game" || !s.players.some(x => !x.on)) addPlayer(m); } // mid-game it may be somebody coming back on another phone, so their phone asks first
  else if (m.t === "new") { if (!p) addPlayer(m); }
  else if (m.t === "claim") { const c = byId(m.pid), bot = c && R.isBot(c.id), was = c && c.name; if (!c || (c.on && !bot) || p) return publish(); if (bot) c.name = uniqueName(cleanName(m.name), c.id); c.on = true; G.S = JSON.parse(JSON.stringify(s).split(JSON.stringify(c.id)).join(JSON.stringify(m.id))); toast(bot ? `${c.name} has taken over from ${was}` : `${c.name} is back`); }
  else if (m.t === "char") { if (!p || s.screen !== "lobby" || !CH.includes(m.c)) return publish(); const q = s.players.find(x => x.char === m.c); if (q && !R.isBot(q.id)) return publish(); if (q) { q.char = p.char; q.col = p.col; } p.char = m.c; p.col = Fair.CHARS[m.c].col; heard("newchar", { char: m.c }); }
  else if (m.t === "easy") { if (!p || s.screen !== "lobby") return publish(); setEasy(p, m.v); }
  else if (m.t === "bye") { if (!p) return; if (s.screen === "lobby") s.players = s.players.filter(x => x !== p); else p.on = false; }
  else if (m.t === "drop") { if (!p) return; p.on = false; }
  else if (m.t === "cap") { fixCaptain(); if (m.id === S().captain) command(m.a, m); return; }
  else return;
  fixCaptain(); const real = S().players.filter(x => !R.isBot(x.id)); if (S().paused === "nophones" && real.some(x => x.on)) setPaused(false); else if (S().screen === "game" && !demo && !S().paused && real.length && !real.some(x => x.on)) setPaused("nophones");
  sync();
}
// Easier mini-games, for little ones: chosen on their own phone in the lobby, or from the menu on the TV at any time.
function setEasy(p, v) { p.easy = v ? 1 : 0; toast(v ? `Easier mini-games for ${p.name}: slower, with a head start` : `${p.name} is back to the usual mini-games`); }
// Buttons on the captain's phone and on the TV both come through here.
function command(a, m = {}) {
  if (WATCH) return;
  const s = S();
  if (s.screen === "lobby") { if (a === "len" && R.LENGTHS[m.len]) { s.len = prefs.len = m.len; store(PREF, prefs); fx("tap"); sync(); } else if (a === "map") pickMap(m.map); else if (a === "start") startGame(); else if (a === "bot") addBot(); else if (a === "unbot") dropBot(); }
  else if (s.screen === "game") { if (a === "pause") setPaused("user"); else if (a === "resume") setPaused(false); else if (a === "next") { if (s.paused) setPaused(false); if (s.phase !== "mg" || s.total - s.rem > 4000) { G.next(); sync(); } } else if (a === "end") { G.finish(); sync(); } }
  else { if (a === "again") startGame(); else if (a === "new") toLobby(); }
}
function setPaused(v) { const s = S(); if (s.screen !== "game" || s.paused === v) return; s.paused = v; if (!v) { lastT = performance.now(); G.redo(); } band(); sync(); if (!document.querySelector("#menuOv.on,#qrOv.on")) TVNav.autofocus(v ? $("pauseOv") : $("host")); }
function kick(id) { const s = S(); s.kicked = s.kicked.concat(id).slice(-40); if (s.screen === "game") G.leave(id); else s.players = s.players.filter(p => p.id !== id); fixCaptain(); if (S().screen !== "lobby" && !anyone()) return toLobby(); sync(); }
function startGame() { const s = S(); if (s.players.length < 2 || !anyone()) return; wipe(() => { G.start(s.len); S().gid = Math.random().toString(36).slice(2, 9); lastK = -1; B.cut(); keepAwake(); sync(); TVNav.autofocus($("host")); }); }
function toLobby() { wipe(() => { G.S = lobby(S()); fixCaptain(); lastK = -1; B.cut(); sync(); TVNav.autofocus($("lobby")); }); }
// A big top opens and closes between one place and another.
let wiping = 0; function wipe(then) { mirror("wipe"); if (calm) return then(); if (wiping) return; wiping = 1; const w = $("wipe"); w.classList.add("go"); fx("whoosh"); setTimeout(then, 440); setTimeout(() => { w.classList.remove("go"); wiping = 0; }, 920); }

/* ================= sound ================= */
let steps = 0;
function heard(what, d) { // something happened in the rules
  if (what !== "phase") mirror(what, d); B.say(what, d); const p = d.id && byId(d.id), ch = p && p.char, space = Fair.theme === "space";
  switch (what) {
    case "joined": fx("join"); setTimeout(() => voice(d.char, "yay"), 250); break; case "newchar": fx("pop"); voice(d.char, "yay"); break;
    case "turn": steps = 0; voice(ch, "go"); break;
    case "rolled": fx("ff-dice"); if (d.n >= 9) setTimeout(() => voice(ch, "yay"), 350); break;
    case "step": if (d.fly) { voice(ch, "go"); setTimeout(() => fx("sp-launch"), 350); setTimeout(() => fx("sp-land"), 2750); break; } fx("tap", { rate: .9 + Math.min(12, steps++) * .05 }); fx("ff-tiptoe", { vol: .7 }); break;
    case "tokens": if (d.n > 0) fx(d.n > 6 ? "coins" : "coin"); else { fx("ff-clunk"); if (d.why === "bin" || d.why === "banana") setTimeout(() => voice(ch, "aww"), 300); } break;
    case "item": fx({ sauce: "ff-squirt", flake: "ff-crunch", balloon: space ? "sp-ufo" : "ff-whee", banana: "ff-splat", mallet: "whoosh", hook: "ff-spin", cups: "ff-cup", drum: "drumroll-short" }[d.item] || "pop"); break;
    case "hit": { const v = byId(d.on); setTimeout(() => { fx(d.safe ? "ff-squeak" : d.item === "mallet" ? "ff-whack" : d.item === "cups" ? "ff-cup" : "ff-rope"); setTimeout(() => voice((d.safe ? v : v || p).char, d.safe ? "yay" : "aww"), 350); }, 1450); break; }
    case "shield": fx("ff-squeak"); break;
    case "slip": fx(d.safe ? "ff-squeak" : "slide-whistle"); if (!d.safe) setTimeout(() => { fx("ff-splat"); voice(ch, "aww"); }, 500); break;
    case "short": fx("wrong", { vol: .5 }); break;
    case "ticket": fx("cash"); fx("ff-ticket"); setTimeout(() => { voice(ch, "yay"); fx("cheer"); }, 700); break;
    case "booth": fx("ff-tannoy"); setTimeout(() => fx("ff-hop"), 2050); break;
    case "land": ({ helter: () => { fx("whoosh"); setTimeout(() => { fx(space ? "sp-worm" : "ff-whee"); voice(ch, "go"); }, 1050); setTimeout(() => fx(space ? "sp-worm" : "slide-whistle", space ? { rate: 1.2 } : {}), 3500); setTimeout(() => fx(space ? "sp-boing" : "boing"), 4950); }, wheel: () => { fx("drumroll-short"); setTimeout(() => { fx("ff-motor"); fx("ff-whee"); }, 2800); }, stall: () => fx("ff-bell"), tent: () => fx(space ? "sp-ufo" : "ff-door"), showdown: () => fx("klaxon"), bin: () => space ? fx("sp-hole") : fx("ff-crash", { vol: .6 }) }[d.type] || (() => {}))(); break;
    case "swap": fx("boing"); break;
    case "event": fx(d.bad ? "trombone" : "sparkle"); setTimeout(() => voice(ch, d.bad ? "aww" : "yay"), 500); break;
    case "passing": fx("ff-bell"); break; case "laughs": fx("drumroll-short"); for (let i = 0; i < d.n; i++) setTimeout(() => { if (S().phase === "laughs" && !S().paused) fx("pop"); }, 900 + i * R.T.laugh); setTimeout(() => { if (S().phase === "laughs") fx("ff-tada"); }, 900 + d.n * R.T.laugh); break;
    case "bought": fx("cash"); voice(ch, "yay"); break;
    case "duel": fx("ff-gavel"); setTimeout(() => voice(byId(d.a).char, "go"), 700); setTimeout(() => voice(byId(d.b).char, "go"), 1700); break;
    case "used": { if (WATCH) break; const l = (store(USED) || []).concat(d.id).slice(-60); store(USED, l); break; }
    case "ready": fx("pop"); break; case "finished": fx("ff-clink"); break;
    case "mgres": fx(d.team === 0 ? "aww" : "cheer"); d.win.slice(0, 2).forEach((id, i) => setTimeout(() => { const q = byId(id); if (q) voice(q.char, "yay"); }, 900 + i * 500)); break;
    case "duelres": fx(d.win ? "cheer" : "aww"); if (d.win) setTimeout(() => { const q = byId(d.win); if (q) voice(q.char, "yay"); }, 700); break;
    case "cash": fx("coins"); break; case "award": fx("drumroll-short"); setTimeout(() => fx("ff-tada"), 1700); break;
    case "final": Fair.music(null); fx("fanfare"); setTimeout(() => fx("cheer-big"), 900); setTimeout(() => S().winners.forEach((id, i) => setTimeout(() => { const q = byId(id); if (q) voice(q.char, "yay"); }, i * 600)), 1800); break;
  }
}
// The band: one tune for the board, a faster one for the last rounds, and each mini-game's own.
function band() { const s = S(); let n = "ff-board"; const board = s.screen !== "game" || !["mg", "mgpick", "mghow", "mgres", "duelres"].includes(s.phase); const quiet = !board || s.paused, sky = Fair.theme === "space"; Fair.layer("ff-crowd", quiet || sky ? 0 : .5); Fair.layer("sp-air", quiet || !sky ? 0 : .5); if (s.screen === "game") { const d = G.def(); if (d && s.phase === "mg") n = d.music; else if (s.mg && s.mg.duel) n = "ff-tense"; else if (["mgpick", "mghow", "mgres"].includes(s.phase)) n = "ff-silly"; else if (s.phase === "award" || s.phase === "cash") n = "ff-tense"; else if (s.phase === "laughs") n = "ff-silly"; else n = G.final() ? "ff-chase" : ["ff-board", "ff-jolly"][Math.floor(Math.max(0, s.round - 1) / 2) % 2]; } else if (s.screen === "final") n = "ff-march"; Fair.music(s.paused ? null : n); }
function soundLabel() { const t = "Sound: " + (Fair.soundOn ? "on" : "off"); $("mSound").textContent = t; $("lSound").textContent = t; }
$("lSpeed").onclick = () => FairSpeed.show(); $("mSpeed").onclick = () => { FairSpeed.show(); closeMenu(); }; $("mSound").onclick = $("lSound").onclick = () => { Fair.unlock(); Fair.setSound(!Fair.soundOn); soundLabel(); band(); };
["pointerdown", "keydown"].forEach(e => addEventListener(e, () => { Fair.unlock(); setTimeout(band, 200); }, { passive: true }));

/* ================= drawing ================= */
function fit() { document.documentElement.style.fontSize = Math.max(8, Math.min(innerWidth / 64, innerHeight / 48)) + "px"; const r = parseFloat(document.documentElement.style.fontSize); B.inset(S && G && S().screen === "game" ? 0 : 0, r * 5); }
addEventListener("resize", fit);
const img = (n, alt = "") => `<img src="art/${n}.webp" alt="${alt}">`;
const chr = (c, pose = "idle") => { const loop = !calm && (pose === "happy" || pose === "walk"); return `<span class="im ${loop ? "loop" : "still"}" ${pose === "walk" ? 'style="animation:none;"' : ""} data-c="${c}"></span>`.replace("data-c", `style="background-image:url(art/c-${c}-${loop ? "cheer" : pose}.webp)" data-c`); };
const icon = d => { const n = d.menuIcon || d.icon; return /-(pole|walk|bw|cheer)$/.test(n) ? `<span class="im loop" style="background-image:url(art/${n}.webp)"></span>` : img(n); };
const ord = n => n + (["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || "th"), score = (n, d) => d.unit[0] === "%" ? n + d.unit : `${n} ${n === 1 ? d.unit.replace(/s$/, "") : d.unit}`;
const rank = p => 1 + S().players.filter(q => q.tickets > p.tickets || (q.tickets === p.tickets && q.tokens > p.tokens)).length, PLACE = ["", "#e8a800", "#8f94a8", "#b8742f"];
const names = l => l.map(id => (byId(id) || {}).name).filter(Boolean).join(", ").replace(/, ([^,]*)$/, " and $1");
function set(el, html) { if (el._h !== html) { el._h = html; el.innerHTML = html; } }
function setNet(state, txt) { $("netDot").className = "dot " + state; $("netTxt").textContent = txt; }
function drawJoin() { if (!room) return; room.qr($("qr")); room.qr($("cqr")); $("joinUrl").textContent = PR.joinText(); $("roomCode").textContent = $("cCode").textContent = room.code; }

function drawLobby() {
  const s = S(), seats = Array.from({ length: MAXP }, (_, i) => s.players[i]);
  set($("players"), seats.map(p => p ? `<div class="seat${p.on ? "" : " off"}" style="--c:${p.col}">${p.id === s.captain ? '<span class="cp">Captain</span>' : ""}<button type="button" data-kick="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">×</button>${p.easy ? '<span class="ez">Easier</span>' : ""}${chr(p.char, "happy")}<b>${esc(p.name)}</b></div>` : WATCH ? '<div class="seat none">Free place</div>' : '<button type="button" class="seat none" data-bot="1"><span>Free place</span><em>+ Add a bot</em></button>').join(""));
  set($("maps"), Object.keys(MAPS).map(k => `<button type="button" data-map="${k}" aria-pressed="${k === mapId}"><i style="background-image:url(art/map-${k}.webp)"></i><span>${ABOUT[k][0]}<small>${ABOUT[k][1]}</small></span></button>`).join(""));
  set($("lens"), Object.entries(R.LENGTHS).map(([k, l]) => `<button type="button" data-len="${k}" aria-pressed="${s.len === k}">${l.name}<small>${l.n} rounds, about ${l.mins} minutes</small></button>`).join(""));
  const n = s.players.length; if (WATCH) { $("startNote").textContent = "The game starts from the main TV, or the captain's phone."; return; } $("startBtn").disabled = n < 2 || !anyone(); $("startNote").textContent = !anyone() ? "2 to 6 players. First to join is the captain." : n < 2 ? "One more player, or add a bot, and we're off." : "The captain can start from their phone too.";
}
let named = "";
function drawCards() {
  const s = S(), c = G.cur(), mini = ["mgpick", "mghow", "mg", "mgres", "order", "round", "cash", "award", "laughs"].includes(s.phase); if (s.phase === "intro") return set($("cards"), "");
  $("cards").classList.toggle("many", s.order.length > 4); $("host").parentNode.classList.toggle("busy", s.phase === "mg" && !!G.def().tv); $("cards").classList.toggle("down", s.phase === "round" || (s.phase === "mg" && !!G.def().tv)); const fitName = (t, n) => Math.min(1.2, (n > 4 ? 11.6 : 12.6) / t.length).toFixed(2); // a long name gets smaller, never cut off
  set($("cards"), s.order.map(byId).filter(Boolean).map(p => { const r = rank(p); return `<div class="card pl${!mini && c === p ? " now" : ""}${p.on || R.isBot(p.id) ? "" : " off"}"><i style="--c:${PLACE[r] || "#5a6bb8"}">${r}</i>${chr(p.char, "idle")}<b style="font-size:${fitName(p.name, s.order.length)}rem">${esc(p.name)}</b><div class="n">${img("ticket", "Tickets")}<span>${p.tickets}</span>${img("token", "Tokens")}<span>${p.tokens}</span></div><div class="it">${p.items.map(k => img(R.ITEMS[k].pic, R.ITEMS[k].name)).join("")}${p.half ? '<small>Half price!</small>' : ""}</div></div>`; }).join(""));
  if (named !== $("cards")._h + innerWidth) { named = $("cards")._h + innerWidth; document.querySelectorAll("#cards .pl b").forEach(b => { const k = b.clientWidth - parseFloat(getComputedStyle(b).paddingRight), r = document.createRange(); r.selectNodeContents(b); const w = r.getBoundingClientRect().width; if (w > k && k > 0) b.style.fontSize = Math.max(.55, parseFloat(b.style.fontSize) * k / w * .98).toFixed(2) + "rem"; }); }
}
const cap = (h, p) => `<div><h2>${h}</h2>${p ? `<br><p>${p}</p>` : ""}</div>`;
function caption() { // the words at the top while the board is showing
  const s = S(), d = s.d, p = G.cur(), n = p && esc(p.name), it = d.item && R.ITEMS[d.item], x = !p;
  if (x) return ""; const bot = R.isBot(p.id) || !p.on, near = G.far(p.at);
  switch (s.phase) {
    case "intro": { const i = Math.min(4, Math.floor((1 - s.rem / s.total) * 5)); return [cap(SAY.hello, "Everyone's here for the golden tickets."), cap(SAY.start, SAY.startWhat), cap(`Get to a ${SAY.booth}`, `A golden ticket costs ${R.PRICE} tokens. You buy it ${SAY.passing}.`), cap("There are always two open", SAY.moves), cap("Most golden tickets wins!", "Win tokens in the mini-game at the end of every round.")][i]; }
    case "turn": return cap(`${n}'s turn`, bot ? "" : d.dice > 1 ? "Tap your phone to stop both dice!" : p.tokens >= G.priceFor(p) ? `${plural(near, "step")} to a golden ticket. Tap your phone to stop the dice!` : "Tap your phone to stop the dice!");
    case "pickn": return cap(n, "Pick any number you like."); case "target": return cap(it.name, `Who is ${n} going to pick?`);
    case "item": { const v = d.on && byId(d.on); return cap(it.name + "!", d.item === "sauce" ? `${n} gets two dice.` : d.item === "balloon" ? `${SAY.balloon} ${n} is off to the ${SAY.booth}.` : d.item === "drum" ? `Everybody else pays ${n} 2 tokens ${SAY.drum}.` : d.item === "banana" ? `${n} ${SAY.banana}` : !v ? "" : s.rem > s.total * .56 ? `${n} is after ${esc(v.name)}!` : d.safe ? `${esc(v.name)}'s ${R.ITEMS.duck.name} got in the way!` : d.item === "cups" ? `${n} and ${esc(v.name)} have swapped places!` : d.item === "mallet" ? `${n} bonked ${esc(v.name)}! Their next roll is only 1 to 3.` : `${n} hooked ${plural(d.n, "token")} off ${esc(v.name)}!`); }
    case "fork": return cap("Which way?", bot ? "" : `${n}, ${SAY.fork}`);
    case "ticket": return cap("A golden ticket!", `${n} now has ${p.tickets}.`); case "booth": return cap(SAY.Booth, "There's a new place to buy tickets.");
    case "slip": return cap("Whoops!", d.by && byId(d.by) ? `${n} slipped on ${esc(byId(d.by).name)}'s ${SAY.slip}.` : `${n} slipped on ${SAY.slip === "banana skin" ? "a " : ""}${SAY.slip}.`);
    case "land": return d.type === "bin" ? cap(d.safe ? "Phew!" : SAY.bin, d.safe ? `${n}'s ${R.ITEMS.duck.name} kept the tokens safe.` : d.n ? `${n} dropped ${plural(-d.n, "token")} ${SAY.binned}.` : `${n} had nothing to lose.`) : "";
    case "slide": return cap(SAY.slide, `${SAY.slid} ${n}!`); case "wheel": { const v = byId(d.with); return cap(SAY.wheel, v ? `${n} is swapping places with ${s.rem < s.total * .72 ? esc(v.name) : "…"}` : ""); }
    case "stall": return cap(SAY.stall, bot ? `${n} is having a look.` : d.pass ? `${n} can buy something on the way past.` : `${n}, anything take your fancy?`); case "bought": return cap(it.name, `${n} bought one. ${it.what}`);
    case "tent": return cap(SAY.tent, `What's in there, ${n}?`); case "versus": return cap("Showdown!", `Who will ${n} challenge?`);
  } return "";
}
function reel() { const s = S(), l = s.d.reel.map(id => Fair.byId[id]); return `<div class="card"><div class="awn"></div><div class="in"><h2>Time for a mini-game!</h2></div><div class="reel"><div class="strip" id="strip">${l.map(d => `<div class="g">${icon(d)}${esc(d.name)}</div>`).join("")}</div></div><div class="in"><h2 id="won" style="visibility:hidden;color:var(--red);font-size:2.6rem">${esc(G.def().name)}</h2></div></div>`; }
function how() {
  const s = S(), d = G.def(), g = s.mg, duel = g.duel, demo = FairDemo.has(d); const who = g.who.map(byId).filter(Boolean), chips = (l, ok) => `<div class="rdy">${l.map(p => `<span class="${ok(p) ? "y" : ""}">${esc(p.name)}</span>`).join("")}</div>`, fans = duel ? s.players.filter(p => !g.who.includes(p.id) && !R.isBot(p.id)) : [];
  return `${demo ? '<div class="demo"><b>How it looks</b><div id="demo"></div></div>' : ""}<div class="card${demo ? " by" : ""}"><div class="awn"></div><div class="in"><div class="how"><div class="pic">${icon(d)}</div><div><h2>${esc(d.name)}</h2>${d.how.map(t => `<p>${esc(t)}</p>`).join("")}</div></div>${chips(who, p => g.ready[p.id] || R.isBot(p.id) || !p.on)}<div class="vote"><b id="voteN"></b><div><p>${fans.length ? "Who's going to win? Pick on your phone for 3 tokens, or we'll pick for you." : "Tap “I'm ready” on your phone. It starts by itself when the clock runs out."}</p>${fans.length ? chips(fans, p => duel.backs[p.id]) : ""}</div></div></div></div>`;
}
// The clock on a showdown's vote, with a tick for each of the last five seconds.
// Time left, so that nobody holds the game up without knowing: before every mini-game, and for the last ten seconds of somebody's turn.
let ticked = 0; const CHOOSING = ["turn", "target", "pickn", "fork", "stall", "versus"];
function voteClock() {
  const s = S(), how = s.screen === "game" && s.phase === "mghow", p = s.screen === "game" && CHOOSING.includes(s.phase) && G.cur(), n = Math.max(0, Math.ceil(s.rem / 1000)), turn = !!p && p.on && !R.isBot(p.id) && n > 0 && n <= 10 && !s.paused, el = how ? $("voteN") : $("turnN"); $("turnN").classList.toggle("on", turn);
  if (turn) { const h = $("cap").querySelector("h2"); if (h) { const r = document.createRange(); r.selectNodeContents(h); el.style.left = Math.min(r.getBoundingClientRect().right + innerHeight * .015, $("host").getBoundingClientRect().left - el.offsetWidth - 6) + "px"; } } // beside whose turn it is, well away from the numbers on the dice
  if (!el || !(how || turn) || el.textContent === String(n)) return; el.textContent = n; el.classList.toggle("low", n <= 5); if (n && n <= 5 && !s.paused && ticked !== s.k + n / 10) { ticked = s.k + n / 10; fx("tick"); }
}
function rows(d, l) { return `<div class="res${l.length > 4 ? " many" : ""}">${l.map((r, i) => `<div class="r${r.one ? " one" : ""}" style="animation-delay:${.25 + (l.length - i) * .3}s"><span class="badge" style="--c:${PLACE[r.at] || "#5a6bb8"}">${r.lab || ord(r.at)}</span>${chr(r.p.char, r.one ? "happy" : "idle")}<b>${esc(r.p.name)}${r.gift ? ` ${img(R.ITEMS[r.gift].pic, R.ITEMS[r.gift].name)}` : ""}</b><em>${r.boost ? "<small>with head start</small> " : ""}${r.mid || ""}</em><span class="t">${r.end || ""}</span></div>`).join("")}</div>`; }
function drawPanel() {
  const s = S(), d = s.d, el = $("panel"), g = s.mg, df = g && G.def(); let h = "", dim = true; const mg = $("mg"), on = ["mg", "mgres", "duelres"].includes(s.phase) && g; mg.classList.toggle("hide", !on);
  if (on) { const bg = `url(art/bg-${{ kiosk: "fair", cab: "bigtop", table: "stallbg" }[df.bg] || df.bg || "fair"}.webp)`; if (mg.dataset.b !== bg) { mg.dataset.b = bg; mg.style.backgroundImage = bg; } if (s.phase === "mg" && df.tv) set(mg, '<div class="veil"></div>' + W.html(g, df, byId, chr, esc, R.isBot)); else if (s.phase === "mg") set(mg, `<div class="veil"></div><div class="row">${g.who.map(byId).filter(Boolean).map(p => `<div class="w" style="--c:${p.col}"><div class="sc" data-s="${esc(p.id)}"></div>${chr(p.char, "idle")}<div class="bx" data-r="${esc(p.id)}"><div class="st" data-t="${esc(p.id)}">${esc(p.name)}</div></div></div>`).join("")}</div>${df.group ? `<div class="pic">${icon(df)}</div>` : ""}`); else set(mg, '<div class="veil"></div>'); }
  switch (s.phase) {
    case "order": h = `<div class="card"><div class="awn"></div><div class="in"><h2 style="margin-bottom:1rem">Here's the running order</h2><div class="line">${s.order.map(byId).filter(Boolean).map((p, i) => `<div class="w" style="animation:in .4s ${i * .45}s backwards"><span class="badge">${ord(i + 1)}</span>${chr(p.char, "happy")}<b>${esc(p.name)}</b></div>`).join("")}</div></div></div>`; break;
    case "round": dim = false; h = `<div class="big">${s.round === s.rounds ? "Last round!" : `Round ${s.round}`}<small>${d.double ? SAY.double : `of ${s.rounds}`}</small></div>`; break;
    case "mgpick": h = reel(); break; case "mghow": h = how(); break;
    case "laughs": h = `<div class="card"><div class="awn"></div><div class="in"><h2>And finally, the funny awards!</h2><div class="laughs${d.l.length > 4 ? " many" : ""}">${d.l.map(([id, t, why], i) => [byId(id), t, why, i]).filter(x => x[0]).map(([p, t, why, i]) => `<div style="animation-delay:${.9 + i * R.T.laugh / 1000}s">${chr(p.char, "happy")}<div><b>${esc(t)}</b><p><u>${esc(p.name)}</u> ${esc(why)}</p></div></div>`).join("")}</div></div></div>`; break;
    case "duel": h = `<div class="vs">${[d.a, d.b].map(byId).filter(Boolean).map(p => `<div class="w">${chr(p.char, "go")}<div class="nm">${esc(p.name)}</div></div>`).join('<div class="big">VS<small>Showdown!</small></div>')}</div>`; break;
    case "mgres": if (d.off) { h = `<div class="card"><div class="awn"></div><div class="in"><h2>Called off!</h2><p style="font-size:1.6rem;margin-top:.6rem">Something went wrong with that one. 3 tokens each, and on we go.</p></div></div>`; break; } { const l = Object.keys(d.res).map(byId).filter(Boolean).sort((a, b) => d.at[a.id] - d.at[b.id]).map(p => ({ p, at: d.at[p.id], one: d.team == null ? d.at[p.id] === 1 : !!d.team, boost: d.boost && d.boost.includes(p.id), gift: d.gift && d.gift.id === p.id && d.gift.item, lab: d.team == null ? "" : d.team ? "✓" : "✗", mid: d.team != null || df.noScore && !df.group ? "" : score(d.res[p.id], df), end: `+${d.won[p.id]} ${img("token")}` })), some = l.some(r => !r.one); h = `<div class="card"><div class="awn"></div><div class="in"><h2 style="margin-bottom:.8rem">${d.team == null ? esc(df.name) : d.team ? "You all did it!" : "So close!"}</h2>${rows(df, l)}${some && d.team == null ? `<p style="margin-top:.7rem">${esc(names(l.filter(r => r.one).map(r => r.p.id)))} ${l.filter(r => r.one).length > 1 ? "get" : "gets"} a bonus dice next turn.${d.gift && byId(d.gift.id) ? ` ${esc(byId(d.gift.id).name)} gets the ${R.ITEMS[d.gift.item].name} to catch up.` : ""}</p>` : ""}</div></div>`; break; }
    case "duelres": { const l = [g.duel.a, g.duel.b].map(byId).filter(Boolean).sort((a, b) => d.res[b.id] - d.res[a.id]).map((p, i) => ({ p, at: d.win ? i + 1 : 1, one: d.win === p.id, boost: d.boost && d.boost.includes(p.id), mid: df.noScore && !df.group ? "" : score(d.res[p.id], df), end: d.win ? (i ? (d.n ? `\u2212${d.n}` : "0") : `+${Math.max(5, d.n)}`) + " " + img("token") : `+3 ${img("token")}` })); h = `<div class="card"><div class="awn"></div><div class="in"><h2 style="margin-bottom:.8rem">${d.win ? esc(byId(d.win).name) + " wins the showdown!" : "It's a draw!"}</h2>${rows(df, l)}${d.right.length ? `<p style="margin-top:.7rem">${esc(names(d.right))} backed the winner: 3 tokens each.</p>` : ""}</div></div>`; break; }
    case "stall": dim = false; h = `<div class="card" style="align-self:flex-end"><div class="awn"></div><div class="in"><div class="goods">${d.goods.map(k => { const i = R.ITEMS[k]; return `<div>${img(i.pic)}<b>${i.name}</b>${i.what}<span>${i.price} ${img("token")}</span></div>`; }).join("")}</div></div></div>`; break;
    case "event": { const v = d.on && byId(d.on), l = d.lost && R.ITEMS[d.lost], i = d.item && R.ITEMS[d.item]; dim = false; h = `<div class="card" style="align-self:flex-start;margin-top:3rem"><div class="in evt">${img(d.pic)}<div>${esc(d.t)}${d.safe ? `<small>${v ? esc(v.name) + "'s" : "Your"} ${R.ITEMS.duck.name} stopped it!</small>` : l ? `<small>Lost: ${l.name}</small>` : i ? `<small>You got: ${i.name}. ${i.what}</small>` : v ? `<small>${esc(v.name)}!</small>` : ""}</div></div></div>`; break; }
    case "cash": h = `<div class="card"><div class="awn"></div><div class="in"><h2>${SAY.closing}</h2><p style="margin:.4rem 0 .8rem;font-size:1.4rem">Every ${R.CASH} tokens you've kept makes one more golden ticket.</p>${rows(null, G.rich().map(p => ({ p, at: rank(p), one: d.got[p.id] > 0, mid: d.got[p.id] ? "+" + plural(d.got[p.id], "ticket") : "", end: `${p.tickets} ${img("ticket")}` })))}</div></div>`; break;
    case "award": { const a = s.awards[d.i], A = R.AWARDS.find(x => x.id === a.id); h = `<div class="card"><div class="awn"></div><div class="in"><p style="font-size:1.5rem">A bonus golden ticket for the</p><h2 style="font-size:3.2rem;color:var(--red);margin:.3rem 0">${A.name}</h2><p style="font-size:1.5rem">who ${A.why}</p><div class="line" style="--w:12rem;margin-top:.8rem">${a.who.map(byId).filter(Boolean).map(p => `<div class="w" style="width:16rem;animation:in .5s 1.7s backwards">${chr(p.char, "happy")}<b style="font:400 2rem/1.1 var(--head)">${esc(p.name)}</b><span>${plural(a.n, A.unit)}</span></div>`).join("")}</div></div></div>`; break; }
  }
  el.classList.toggle("on", !!h); el.classList.toggle("dim", dim && !on); set(el, h);
  if (s.phase === "mgpick" && lastK !== s.k) { const st = $("strip"), rem = parseFloat(getComputedStyle(document.documentElement).fontSize); st.style.transform = `translateX(${8 * rem}px)`; requestAnimationFrame(() => requestAnimationFrame(() => { st.style.transform = `translateX(${(14 - 12 * 5) * rem}px)`; })); for (let i = 0; i < 6; i++) setTimeout(() => fx("tick"), 180 + i * i * 85); const k = s.k; setTimeout(() => { if (S().k === k && $("won")) { $("won").style.visibility = ""; $("won").style.animation = "in .4s"; fx("fanfare"); } }, calm ? 0 : 3300); }
}
function liveScores() { // while a mini-game is on
  const s = S(), g = s.mg, d = G.def(); if (s.phase !== "mg" || !g) return; const v = id => W.score(id) != null ? W.score(id) : g.done[id] != null ? g.done[id] : g.live[id] != null ? g.live[id] : R.isBot(id) && !d.group ? Math.round((d.bot[0] + (d.bot[1] - d.bot[0]) * g.skill[id]) * Math.max(0, Math.min(1, (s.total - s.rem - 6000) / Math.max(20000, d.secs * 1000)))) : 0, top = Math.max(1, ...g.who.map(v));
  g.who.forEach(id => { const q = s => document.querySelector(`#mg [data-${s}="${CSS.escape(id)}"]`), n = v(id), sc = q("s"); if (!sc) return; const t = d.group ? "" : String(n); if (sc.textContent !== t) sc.textContent = t; if (q("r")) q("r").style.height = 3.6 + (d.group ? 0 : Math.max(0, n / Math.max(top, d.bot ? d.bot[1] * .7 : 1)) * 12) + "rem"; if (d.tv && !d.group) sc.closest(".win").classList.toggle("lead", n > 0 && n === Math.max(...g.who.map(v))); const p = byId(id), fin = g.done[id] != null; q("t").classList.toggle("y", fin); q("t").textContent = p ? p.name + (fin ? " \u2713" : "") : ""; });
}
function drawFinal() {
  const s = S(), l = G.rich(), w = s.winners, top = l.slice(0, 3), spot = [1, 0, 2].filter(i => top[i]), H = [14, 10.5, 8];
  set($("ftop"), `<h2 class="pop" style="font-size:4.2rem;-webkit-text-stroke-width:.9rem">${w.length > 1 ? "It's a draw!" : esc((byId(w[0]) || {}).name || "Nobody") + " wins!"}</h2>`);
  set($("pod"), spot.map(i => { const p = top[i], win = w.includes(p.id); return `<div class="w${i === 0 ? " first" : ""}" style="animation:in .5s ${(2 - i) * .7 + .3}s backwards">${chr(p.char, win ? "happy" : "idle")}<div class="nm" style="font-size:${Math.min(i ? 1.8 : 2.6, (i ? 19 : 24) / Math.max(4, p.name.length))}rem">${esc(p.name)}</div><div class="st" style="height:${H[i]}rem;--c1:${["#e8a800", "#8f94a8", "#b8742f"][i]};margin-top:.3rem"><div>${p.tickets} ${img("ticket")}</div><div style="margin-top:.4rem;font-size:1.1rem">${p.tokens} ${img("token")}</div></div></div>`; }).join(""));
  set($("rest"), l.slice(3).map((p, i) => `<div class="card">${ord(i + 4)} ${esc(p.name)} ${p.tickets} ${img("ticket")}</div>`).join(""));
}
function draw() {
  const s = S(), scr = s.screen; if (shown !== scr) { shown = scr; B.clear();["lobby", "game", "final"].forEach(x => $(x).classList.toggle("on", x === scr)); fit(); if (scr === "final") confetti(140); if (scr !== "game") ["menuOv"].forEach(i => $(i).classList.remove("on")); }
  if (scr === "lobby") drawLobby(); else if (scr === "final") drawFinal(); else {
    set($("rnd"), s.round > s.rounds ? SAY.closed : s.round && s.phase !== "intro" ? `Round ${s.round} of ${s.rounds}${G.final() ? "<small>Double tokens!</small>" : ""}` : ""); set($("cap"), ["mg"].includes(s.phase) ? (G.def().tv ? h => cap(h).replace("<h2>", `<h2 style="white-space:nowrap;font-size:${Math.min(2.9, 38 / G.def().name.length).toFixed(2)}rem">`) : cap)(esc(G.def().name), s.mg.duel ? "Showdown! Eyes on your phones." : "Eyes on your phone!") : caption()); drawCards(); drawPanel(); voteClock(); liveScores();
  }
  if (s.k !== lastK || lastS !== scr) { lastK = s.k; lastS = scr; band(); }
  $("pauseOv").classList.toggle("on", !!s.paused && scr === "game" && !document.querySelector("#menuOv.on,#qrOv.on")); $("pauseTxt").textContent = WATCH ? "The main TV is paused." : s.paused === "nophones" ? "Every phone has gone. Wake one up to carry on." : s.paused === "back" ? "Your game is just as you left it." : "Back in a moment.";
}
let lastS = "";
function confetti(n) { if (calm) return; const cols = ["#e2342d", "#ffc42e", "#3fae49", "#2f8df5", "#ff5fa8", "#fff"]; for (let i = 0; i < n; i++) { const d = document.createElement("i"); d.className = "conf"; d.style.left = Math.random() * 100 + "vw"; d.style.background = cols[i % cols.length]; d.style.animationDuration = 2.6 + Math.random() * 2.6 + "s"; d.style.animationDelay = Math.random() * 3 + "s"; document.body.appendChild(d); setTimeout(() => d.remove(), 8800); } }
function toast(t) { mirror("toast", { t }); const el = $("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2800); }

/* ================= clock ================= */
let lastT = performance.now(), sent = 0, capped = 0, scored = 0;
function tick(now) {
  const dt = Math.min(250, now - lastT); lastT = now; const s = S(), k = s.k; if (s.screen !== "game" || s.paused) return dt;
  if (WATCH) { if (!live) return 0; s.rem = Math.max(0, s.rem - dt); if (now - capped > 250) { capped = now; if (["intro", "wheel", "item"].includes(s.phase)) set($("cap"), caption()); voteClock(); liveScores(); } return dt; }
  if (G.tick(dt)) { const q = S(); if (q.phase === "step" && q.k !== k) { draw(); } else sync(); } // phones don't need every step
  else if (now - capped > 250) { capped = now; if (["intro", "wheel", "item"].includes(s.phase)) set($("cap"), caption()); voteClock(); liveScores(); if (s.phase === "mg" && now - scored > (W.unsent().length ? 500 : 1000)) { scored = now; mirror(); } if (now - sent > 5000) { sent = now; save(); if (s.phase === "mghow") publish(); } }
  return dt;
}
let painted = 0; // when the board was last drawn
function frame(now) {
  requestAnimationFrame(frame); const dt = tick(now), s = S(), cv = $("cv"), covered = s.screen === "game" && ["mg", "mgres", "duelres"].includes(s.phase); FairSpeed.tick(dt, s.screen === "lobby" ? "Start page" : covered ? "Mini-games" : "Board"); FairDemo.frame(now, s.screen === "game" && ["mgpick", "duel", "mghow"].includes(s.phase) && G.def(), s, draw); W.frame(now, s.screen === "game" && s.phase === "mg" && s.mg, s.paused);
  if (cv.hidden !== covered) cv.hidden = covered; if (covered) { painted = now; return B.clear(); } // a mini-game covers the whole board, so the TV needn't paint it underneath
  const calm = s.screen === "lobby" || FairDemo.on; if (calm && now - painted < 25) return; const gap = Math.min(calm ? 100 : 60, now - painted); painted = now; // only drifting by behind the start page or a how-to-play demo: 30 pictures a second is plenty
  B.frame(s, s.rem, s.paused ? 0 : gap / 1000, calm);
}
setInterval(() => { if (document.hidden && performance.now() - lastT > 200) tick(performance.now()); }, 250);

/* ================= TV buttons ================= */
const openOv = id => { $(id).classList.add("on"); draw(); TVNav.autofocus($(id)); }, closeOv = id => { $(id).classList.remove("on"); draw(); if (S().screen === "game") TVNav.autofocus($("host")); };
$("lens").onclick = e => { const b = e.target.closest("[data-len]"); if (b) command("len", { len: b.dataset.len }); };
$("maps").onclick = e => { const b = e.target.closest("[data-map]"), keys = !e.detail; if (!b) return; command("map", { map: b.dataset.map }); if (keys) TVNav.focus(document.querySelector(`#maps [data-map="${b.dataset.map}"]`)); };
$("players").onclick = e => {
  const b = e.target.closest("button"), keys = !e.detail; if (!b) return; if (b.dataset.kick) kick(b.dataset.kick); else addBot();
  if (keys && !document.contains(b)) TVNav.focus(document.querySelector("#players [data-bot]") || $("startBtn")); // pressed with keys or the remote: that seat has been redrawn, so the highlight needs somewhere to be
};
$("startBtn").onclick = () => startGame(); $("newRoomBtn").onclick = () => { const s = S(); s.players = []; s.captain = null; s.kicked = []; room.newRoom(); drawJoin(); drawTv(); sync(); };
$("hPause").onclick = () => command(S().paused ? "resume" : "pause"); $("hNext").onclick = () => command("next"); $("pGo").onclick = () => command("resume");
let menuPaused = false;
function menu() { menuPaused = !WATCH && !S().paused; if (menuPaused) setPaused("user"); $("mSkip").disabled = !S().mg || ["mgres", "duelres"].includes(S().phase); drawMenuPlayers(); openOv("menuOv"); }
function closeMenu() { closeOv("menuOv"); if (menuPaused) setPaused(false); menuPaused = false; }
const drawMenuPlayers = () => { $("mPlayers").innerHTML = S().players.map(p => `<div class="prow"><span>${esc(p.name)}${p.on || R.isBot(p.id) ? "" : ", phone offline (playing by itself)"}</span>${R.isBot(p.id) ? "" : `<button type="button" data-easy="${esc(p.id)}" aria-pressed="${!!p.easy}">Easier games: ${p.easy ? "on" : "off"}</button>`}<button type="button" data-kick="${esc(p.id)}">Remove</button></div>`).join(""); };
$("hMenu").onclick = menu; $("mClose").onclick = closeMenu;
$("mPlayers").onclick = e => { const z = e.target.closest("[data-easy]"), q = z && byId(z.dataset.easy); if (q) { setEasy(q, !q.easy); drawMenuPlayers(); sync(); if (!e.detail) TVNav.focus(document.querySelector(`#mPlayers [data-easy="${CSS.escape(q.id)}"]`)); return; } const b = e.target.closest("[data-kick]"); if (!b) return; kick(b.dataset.kick); if (S().screen !== "game") closeOv("menuOv"); else drawMenuPlayers(); };
$("mSkip").onclick = () => { closeOv("menuOv"); menuPaused = false; G.skipMini(); setPaused(false); sync(); };
$("mEnd").onclick = () => { closeOv("menuOv"); menuPaused = false; S().paused = false; G.finish(); sync(); }; $("mQuit").onclick = () => { closeOv("menuOv"); menuPaused = false; toLobby(); };
$("mQr").onclick = () => { $("menuOv").classList.remove("on"); room.qr($("qr2")); $("qrTxt").textContent = `${PR.joinText()}, code ${room.code}`; openOv("qrOv"); }; $("qrClose").onclick = () => { closeOv("qrOv"); if (menuPaused) setPaused(false); menuPaused = false; };
$("againBtn").onclick = startGame; $("lobbyBtn").onclick = toLobby;
addEventListener("tvback", e => { if ($("menuOv").classList.contains("on")) closeMenu(); else if ($("qrOv").classList.contains("on")) $("qrClose").click(); else if ($("tvOv").classList.contains("on")) $("tvClose").click(); else if (S().screen === "game") menu(); else return; e.preventDefault(); });
addEventListener("keydown", e => { if (S().screen !== "game" || document.querySelector("#menuOv.on,#qrOv.on")) return; const k = e.key.toLowerCase(); if (k === "p") command(S().paused ? "resume" : "pause"); else if (k === "n") command("next"); else if (k === "m") menu(); });
let wake = null; async function keepAwake() { try { if (navigator.wakeLock && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } } catch (_) {} }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && (WATCH || S().screen === "game")) keepAwake(); });

/* ================= a second TV ================= */
// On the main TV: a small button in the lobby shows the code to type on the other one.
let tvStep = 0; function drawTv() { if (!room || WATCH) return; const c = room.tvCode, n = room.watching; $("tvPick").classList.toggle("hide", tvStep > 0); $("tvShow").classList.toggle("hide", !tvStep); $("tvCode").textContent = c.slice(0, 3) + " " + c.slice(3); $("tvUrl").textContent = PR.tvText(); $("tvNote").textContent = n ? `Connected: ${plural(n, "other TV")}.` : "Nobody has typed it in yet."; $("tvBtn").textContent = n ? "Second TV: on" : "Second TV"; }
$("tvBtn").onclick = () => { tvStep = room.watching ? 1 : 0; drawTv(); openOv("tvOv"); }; $("tvMake").onclick = () => { room.makeTvCode(); tvStep = 1; drawTv(); TVNav.autofocus($("tvOv")); }; $("tvClose").onclick = $("tvX").onclick = () => { $("tvOv").classList.remove("on"); TVNav.autofocus($("lobby")); };
{ const u = new URL("tv/", PR.ROOT); if (PR.params.get("broker")) u.searchParams.set("broker", PR.params.get("broker")); $("tvLink").href = $("fLeave").href = $("mLeave").href = u; }
// On the second TV: take the main one's state, then act out what just happened.
let live = false, started = false, trouble = "wait";
const TROUBLE = { wait: ["Finding the main TV…", ""], none: ["Can't find that TV", "Check the code on the main TV, and that the game is still open there."], offline: ["Can't get online", "Check the Wi-Fi. It will keep trying."], lost: ["Lost the main TV", "It will carry on by itself when it comes back."], ended: ["The main TV has closed the room", "Ask for the new code, then type it in."] };
function followed(d, late = 0) { // late: ms since this should have shown
  if (d.game !== "funfair" || !d.S || !Array.isArray(d.S.players) || d.S.players.some(p => !CH.includes(p.char))) return;
  const was = live && S(), s = d.S; if (was && was.k === s.k && was.phase === s.phase && was.gid === s.gid && s.screen === was.screen && Math.abs(was.rem - s.rem) < 400) s.rem = was.rem; // small delays on the way don't make it jump
  else if (s.screen === "game" && !s.paused) s.rem = Math.max(0, s.rem + Math.min(250, performance.now() - lastT) - late); // the next tick takes off the time since the last one
  const moved = (s.map || "funfair") !== mapId; if (moved) { boot(s); fit(); } G.S = s; if (moved || !was || was.gid !== s.gid) { lastK = -1; B.cut(); }
  const code = PR.cleanCode(d.room); if (!room || room.code !== code) { room = { code, qr(el) { el.innerHTML = PR.qrSVG(PR.joinLink(code, d.b | 0)); } }; drawJoin(); }
  live = true; (d.ev || []).forEach(([what, x]) => { if (!started && what !== "tape") return; if (what === "tape") x.forEach(([id, m, tp]) => S().mg && W.feed(id, m, S().mg, tp)); else if (what === "wipe") wipe(() => {}); else if (what === "toast") toast(x.t); else heard(what, x || {}); }); draw();
}
function followStatus(s) { trouble = s; live = s === "on"; setNet(live ? "on" : "wait", live ? "Following the main TV" : "Not connected"); drawFollow(); if (!live) Fair.music(null); else band(); }
function drawFollow() { const ok = live && started, t = TROUBLE[trouble]; $("fTitle").textContent = t ? t[0] : "You're in!"; $("fTxt").textContent = t ? t[1] : "This screen now follows the main TV. Join in on your own phones, with the QR code or room code."; $("fGo").classList.toggle("hide", !!t); $("fLeave").classList.toggle("hide", !t); const was = $("followOv").classList.contains("on"); $("followOv").classList.toggle("on", !ok); if (!ok) TVNav.autofocus($("followOv")); else if (was) TVNav.autofocus($(S().screen === "game" ? "host" : S().screen)); }
$("fGo").onclick = () => { started = true; Fair.unlock(); keepAwake(); drawFollow(); lastK = -1; draw(); };

/* ================= start ================= */
const old = WATCH || demo || PR.params.get("solo") ? null : store(SAVE); boot(null);
// A game that was left part way through comes back paused, behind the "Carry on or start fresh?" question.
// The lobby keeps its players after a refresh, and so does the winner's screen.
if (old && old.v === 1 && (old.screen === "game" || (Date.now() - (old.at || 0) < 6 * 3600e3 && (old.screen === "lobby" || PRResume.reloaded))) && old.players.every(p => (MAPS[old.map] || MAPS.funfair).nodes[p.at])) { old.players.forEach(p => p.on = R.isBot(p.id)); if (old.screen === "game") old.paused = "back"; boot(old); }
else if (old) save(); // a finished game is done with
soundLabel(); draw(); fit();
if (WATCH) { document.body.classList.add("follow"); drawFollow(); PR.follow({ code: FOLLOW, onData: followed, onStatus: followStatus }); }
else if (demo) { for (let i = 0; i < demo; i++) onPhone({ t: "join", id: "bot-" + i, name: ["Barry", "Sheila", "Trev", "Maureen", "Kev", "Doris"][i] }); G.start(PR.params.get("len") || "short"); draw(); }
else { room = PR.host({ key: PR.params.get("solo") ? "funfair-solo" : "funfair", onMessage: onPhone, peek: S, onStatus: setNet, mirror: () => ({ game: "funfair", S: S() }), onWatch: n => { W.again(); drawTv(); if (S().screen === "lobby" && n) toast("Second TV connected"); }, onReady: () => { drawJoin(); publish(); } }); drawJoin(); TVNav.autofocus(); }
if (old && S() === old && old.screen === "game") PRResume.ask({ where: old.round ? `round ${old.round} of ${old.rounds}` : "", who: old.players.map(p => p.name), at: old.at,
  look: { bg: "#2f8df5", card: "#fff6e0", ink: "#1d2a6b", go: "#e2342d", goInk: "#fff", font: '"Baloo 2",system-ui,sans-serif' },
  watch: () => [S().gid, S().screen, S().phase, S().paused],
  carry() { keepAwake(); command("resume"); }, fresh() { S().players = S().players.filter(p => p.on && !R.isBot(p.id)); toLobby(); } });
requestAnimationFrame(frame);
// solo.html: the TV and a phone together on one phone, with pretend players.
const soloPage = +PR.params.get("solo") || 0; if (soloPage) { document.body.classList.add("solo"); if (R.LENGTHS[PR.params.get("len")]) S().len = PR.params.get("len"); if (S().screen !== "lobby" || S().players.length) { G.S = lobby(); S().len = PR.params.get("len") || "short"; draw(); } }
function solo(n) { ["Barry", "Sheila", "Trev", "Maureen", "Kev"].slice(0, n).forEach((name, i) => addPlayer({ id: "bot-" + i, name })); fixCaptain(); sync(); }
window.__fair = { solo, join: onPhone, sync: draw, get S() { return S(); }, get G() { return G; }, command, get B() { return B; }, get map() { return map; }, W }; // for tests
}
