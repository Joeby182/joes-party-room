// Murder at Gallows End on the phones. Loaded by play/index.html, which calls Gallows.render(ctx) every time the TV sends something.
// One job per screen. S is what everybody may see; X is this player's own secrets, which only this phone can unlock (secret.js).
// Nothing here may look different for the killer from across a room: same layout, same colours, same number of taps. Where the
// killer's screen says something else, it's in the small print, and the small print is about as long for everybody.
window.Gallows = (function () {
  const BASE = new URL("./", document.currentScript.src).href, WILL = new URL("../thewill/", BASE).href, KEY = "pr.gallows.key";
  const FILES = ["words.js", "secret.js", "games.js"].concat("nightcap ring-finger stitch seance carving bury signature safe floorboards last-words".split(" ").map(m => "minis/" + m + ".js")).map(f => WILL + f).concat(BASE + "words.js", BASE + "rules.js");
  const css = `
body.gallows{background:#0d0806 radial-gradient(ellipse at 50% 0,#33200f,#0d0806 70%) fixed;color:#ead9b4;font-family:"Alegreya Sans",system-ui,sans-serif}
body.gallows .wrap{padding:10px 16px 14px;gap:9px}body.gallows .who{font-size:19px}body.gallows .status{font-size:13px;color:#a8926b}body.gallows #leaveBtn{background:none;border:1.5px solid #6d4d2a;color:#c9b48d;border-radius:8px}body.gallows #leaveBtn.armed{background:#a8131b;color:#fff}
.ge{display:flex;flex-direction:column;gap:10px;flex:1;text-align:center;font-size:18px;line-height:1.25}.ge>*{flex-shrink:0}.ge .sp{flex:1}.ge p{margin:0}
.ge .hd{font:400 31px/1.05 "EB Garamond","IM Fell English",Georgia,serif;color:#fff3dc;margin:0;overflow-wrap:anywhere}.ge .hd.xl{font-size:42px}.ge .soft{color:#c9b48d;font-size:17px}
.ge button{font:700 19px/1.15 "Alegreya Sans",system-ui;color:#ead9b4;background:#2c1b10;border:1.5px solid #8a6335;border-radius:9px;min-height:54px;padding:8px 12px;touch-action:manipulation;cursor:pointer}.ge button:active{background:#4a2f18}.ge button:disabled{opacity:.4}
.ge button.go{background:#a8131b;border-color:#e0563f;color:#fff3dc;font:400 25px/1.1 "EB Garamond","IM Fell English",Georgia,serif;min-height:66px}.ge button.sel,.ge button[aria-pressed=true]{background:#efb94f;color:#2a1a10;border-color:#fff3dc}
.ge .port{align-self:center;width:min(58vw,30vh);aspect-ratio:4/5;border-radius:8px;background:#120c09 50% 20%/cover;box-shadow:0 0 30px #000}.ge .port.sm{width:min(34vw,19vh)}
.ge .paper{background:linear-gradient(#f4e7c9,#dcc695);color:#2a1a10;border-radius:6px;padding:14px 16px;box-shadow:0 6px 22px rgba(0,0,0,.6);display:grid;gap:8px;text-align:center}.ge .paper .q{font:italic 400 24px/1.2 "EB Garamond","IM Fell English",Georgia,serif;color:#7a0d12}
.ge .list{display:grid;gap:8px}.ge .list button{display:flex;align-items:center;gap:11px;text-align:left;min-height:56px;padding:4px 12px 4px 6px;font-size:20px}.ge .list i,.ge .f{width:46px;height:46px;border-radius:50%;background:#120c09 center/cover;flex:none}.ge .list span{flex:1;overflow:hidden;text-overflow:ellipsis}.ge .list small{display:block;font-weight:500;font-size:14.5px;opacity:.85;line-height:1.15}
.ge .list.two{grid-template-columns:1fr 1fr}.ge .list.two button{font-size:17px;gap:8px}
.ge .chars{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}.ge .chars button{padding:0 0 4px;min-height:0;overflow:hidden;font-size:14px;line-height:1.1;border-radius:8px}.ge .chars i{display:block;width:100%;aspect-ratio:1;background:center/cover;margin-bottom:3px}.ge .chars button.gone{filter:grayscale(1);opacity:.35}
#geSay{display:grid;gap:4px;align-content:start;min-height:84px;padding:2px 0 8px;font:400 22px/1.15 "EB Garamond","IM Fell English",Georgia,serif;color:#ead9b4}#geSay b{font-weight:400;font-size:27px;color:#fff3dc}#geSay i{color:#efb94f}#geSay small{font:500 16.5px/1.25 "Alegreya Sans",system-ui;display:block}
@media (max-height:600px){body.gallows .wrap{padding:6px 14px 8px;gap:5px}.ge{gap:7px!important}.ge .hd{font-size:23px!important}.ge .hd.xl{font-size:30px!important}.ge p{font-size:15.5px!important;line-height:1.18!important}.ge button{min-height:44px!important;font-size:17px}.ge .cap2{padding-top:6px;gap:6px}.ge .cap2 button,.ge .pk button{min-height:38px!important}.ge .grid button{min-height:41px!important}}
@media (max-height:700px){.ge .grid{gap:6px}.ge .grid button{min-height:46px!important;padding:3px 5px}.ge .news{padding:6px 10px;font-size:16px}}
.ge .pk{display:grid;grid-template-columns:1fr 50px;gap:8px}.ge .pk button{min-height:48px;font-size:17px;padding:4px}
.ge .r2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ge .r3{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}.ge .r3 button{font-size:16px;padding:4px;line-height:1.1}.ge .r3 small{display:block;font-weight:500;font-size:13px}.ge .bots{display:grid;grid-template-columns:56px 1fr 56px;align-items:center;font-size:18px}.ge .bots button{min-height:44px;font-size:24px;padding:0}
.ge .news{background:rgba(239,185,79,.12);border:1px solid #8a6335;border-radius:8px;padding:9px 12px;font-size:18px;display:grid;gap:6px}.ge .news b{color:#efb94f}.ge .news .sum{border-top:1px solid #8a6335;padding-top:6px}.ge button small{font-weight:500;font-size:15px;line-height:1.15}.ge>button small{display:block}.ge .pk b{font:400 21px/1 "EB Garamond","IM Fell English",Georgia,serif;color:#efb94f}
.ge .clk{position:fixed;top:10px;right:calc(max(0px,50vw - 240px) + 112px);font:400 25px/1.3 "EB Garamond","IM Fell English",Georgia,serif;color:#efb94f;z-index:5}.ge .clk.low{color:#ff6b55}
.ge.dim{opacity:.62;filter:saturate(.5)}.ge .cap2{border-top:1px solid #4d351c;padding-top:9px;display:grid;gap:8px}
#geSheet{position:fixed;inset:0;z-index:70;background:rgba(6,4,3,.96);color:#ead9b4;overflow:auto;padding:16px;font-family:"Alegreya Sans",system-ui}#geSheet .ge{max-width:480px;margin:0 auto;min-height:100%}#geSheet h3{font:400 23px/1.1 "EB Garamond","IM Fell English",Georgia,serif;color:#efb94f;margin:6px 0 0;text-align:left}#geSheet .ln{text-align:left;border-left:3px solid #6d4d2a;padding:2px 0 2px 10px;font-size:17px}#geSheet .ln.off{opacity:.5;text-decoration:line-through}
#twMini{position:fixed;inset:0;z-index:60;background:#0d0806;padding:12px 16px calc(12px + env(safe-area-inset-bottom));touch-action:none;-webkit-user-select:none;user-select:none;color:#ead9b4;font:500 18px/1.25 "Alegreya Sans",system-ui;text-align:center}#twMini>div{height:100%;max-width:560px;margin:0 auto;display:flex;flex-direction:column;gap:10px}#twMini p{margin:0}#twMini .hd{font:400 32px/1.05 "EB Garamond","IM Fell English",Georgia,serif;color:#fff3dc}#twMini .sub{color:#c9b48d;min-height:2.4em}
#twMini button{font:400 40px/1 "EB Garamond","IM Fell English",Georgia,serif;color:#fff3dc;background:#2c1b10;border:2px solid #8a6335;border-radius:12px;touch-action:none}#twMini .nc .gl{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:12px;max-height:560px}#twMini .nc .gl button{touch-action:manipulation}#twMini .gl .sel{background:#efb94f;color:#2a1a10}#twMini .gl button:disabled:not(.sel){opacity:.35}
#twMini .rf .pull{flex:1;max-height:420px;margin:auto 0;width:100%;background:radial-gradient(circle,color-mix(in srgb,#d4145a calc(var(--hot,0)*100%),#6b4417),#1a0c06);font-size:34px}#twMini .rf .pull.on{border-color:#ff6b55;transform:scale(.97)}#twMini .rf .pull:disabled{opacity:.5}
#twMini .st canvas{flex:1;width:100%;min-height:0;max-height:62vh;border-radius:8px;touch-action:none}#twMini .count{position:absolute;inset:0;display:grid;place-content:center;font:400 130px/1 "EB Garamond","IM Fell English",Georgia,serif;color:#efb94f;background:#0d0806;max-width:none}#twMini .hide{display:none}
@media (max-height:620px){.ge{gap:7px}.ge .hd{font-size:26px}.ge .hd.xl{font-size:34px}.ge .port{width:min(48vw,23vh)}.ge .grid button{min-height:47px;font-size:16.5px;padding:3px}.ge .list button{min-height:47px;font-size:18px}.ge .list i,.ge .f{width:38px;height:38px}.ge .paper{padding:10px 12px;gap:5px}.ge .paper .q{font-size:21px}.ge .big3 button{min-height:70px;font-size:25px}.ge button.go{min-height:54px;font-size:22px}.ge .chars i{aspect-ratio:1.25}.ge .pk button{min-height:42px}.ge .news{padding:5px 9px;font-size:16.5px;gap:3px}.ge .news~.why{display:none}.ge>button.sh{min-height:46px;padding:3px 10px;font-size:18px;line-height:1.1}.ge>button.sh small{font-size:14px}.ge .r3 button{min-height:44px}}
@media (min-width:640px) and (max-height:640px) and (orientation:landscape){.ge .grid{grid-template-columns:repeat(3,1fr)}.ge .list,.ge .list.two{grid-template-columns:repeat(3,1fr)}.ge .big3{grid-template-columns:repeat(3,1fr)}.ge .chars{grid-template-columns:repeat(8,1fr)}#twMini .nc .gl{grid-template-columns:repeat(4,1fr)}}
@media (min-width:700px) and (min-height:700px){body.gallows .wrap{max-width:680px}.ge .clk{right:calc(max(0px,50vw - 340px) + 112px);font-size:36px}.ge .list i,.ge .f{width:58px;height:58px}.ge .chars button,.ge .grid small{font-size:18px}.ge{font-size:25px;gap:16px}.ge .hd{font-size:46px}.ge .hd.xl{font-size:62px}.ge .soft,.ge .sub{font-size:25px}.ge button{font-size:27px;min-height:76px}.ge button.go{font-size:35px;min-height:92px}.ge .grid button,.ge .list button{font-size:26px;min-height:76px}.ge .news{font-size:24px}.ge .paper .q{font-size:32px}#geSheet .ge{max-width:680px}#geSheet h3{font-size:32px}#geSheet .ln{font-size:24px}}
.ge .pick2{display:grid;gap:8px}.ge .pick2.two{grid-template-columns:1fr 1fr}.ge .found{font:italic 400 25px/1.15 "EB Garamond","IM Fell English",Georgia,serif;color:#7a0d12}.ge .found.lt{color:#efb94f;font-size:22px}.ge .role{font:400 min(13vw,52px)/1 "EB Garamond","IM Fell English",Georgia,serif!important;color:#2a1a10}.ge .slot{min-height:58px;display:grid;align-content:center}.ge .paper b{font-weight:800}
.ge .cast{display:grid;gap:8px;text-align:left}.ge .cast>div{display:flex;gap:11px;align-items:center;font-size:16.5px;line-height:1.2}.ge .cast b{font:400 21px/1.05 "EB Garamond","IM Fell English",Georgia,serif;color:#fff3dc}.ge .cast .dead{opacity:.45}.ge .cast .f{width:62px;height:62px}
@media (max-height:620px){.ge .slot{min-height:46px}.ge .found{font-size:21px}.ge .found.lt{font-size:18px}}
@media (min-width:700px) and (min-height:700px){.ge .cast>div{font-size:23px}.ge .cast b,.ge .found.lt{font-size:30px}.ge .found{font-size:34px}.ge .slot{min-height:90px}}
@media (min-width:640px) and (max-height:640px) and (orientation:landscape){.ge .pick2,.ge .pick2.two{grid-template-columns:repeat(3,1fr)}}
`;
  let ctx = null, X = null, tvKey = null, opened = "", loading = null, bound = false, ready = false, key = "", L = {}, timer = 0, lastKeySend = 0, mini = null, sheet = "", ticked = "", hereAt = 0, hereT = 0;
  const $ = id => document.getElementById(id), esc = s => PR.esc(s), buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  function load() {
    if (loading) return loading; const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s); const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@500;700;800&family=IM+Fell+English:ital@0;1&display=swap"; document.head.appendChild(l); const m = l.cloneNode(); m.href = "https://fonts.googleapis.com/css2?family=EB+Garamond:wght@500&display=swap&text=0123456789%C2%A3%2C"; document.head.appendChild(m); // only the figures
    const one = f => new Promise((ok, no) => { const e = document.createElement("script"); e.src = f; e.onload = ok; e.onerror = () => { e.remove(); no(); }; document.head.appendChild(e); });
    return loading = FILES.reduce((p, f) => p.then(() => one(f)), Promise.resolve()).then(() => { WillGames.base = WILL; ready = true; if (ctx) render(ctx); }).catch(() => { loading = null; setTimeout(() => ctx && load(), 2500); });
  }
  // In solo.html the TV is just above, too small to read, so that page writes what the TV says in #geSay.
  let SOLO = false; try { SOLO = parent !== window && !!parent.__solo; } catch (_) {}
  function render(c) {
    ctx = c; document.body.className = "gallows"; load(); if (!bound) { bound = true; document.addEventListener("click", click); }
    if (!ready) { $("game").innerHTML = '<div class="ge"><div class="sp"></div><p class="hd">Lighting the candles…</p><div class="sp"></div></div>'; key = ""; return; }
    const { S, me } = c, p = S.players.find(x => x.id === me.id), card = S.cards && S.cards[me.id];
    // The relay can report an old, dead link as lost just after this phone has come back on a new one. If the TV thinks we've gone, say we haven't.
    // The TV may have paused and gone quiet because of it, so keep saying it until it listens.
    clearTimeout(hereT); if (p && !p.on) { if (Date.now() - hereAt > 1500) { hereAt = Date.now(); c.send({ t: "join", name: me.name }); } hereT = setTimeout(() => ctx && render(ctx), 2000); }
    // Hand the TV the key to lock this phone's secrets with, until they start arriving.
    if (p && (!card || tvKey !== (S.tvKey || {}).x) && Date.now() - lastKeySend > 2000) { lastKeySend = Date.now(); tvKey = (S.tvKey || {}).x; WillSecret.keys(KEY).then(k => ctx && ctx.send({ t: "key", pub: k.pub })).catch(() => {}); }
    if (card && card !== opened && S.tvKey) { const now = card; WillSecret.open(KEY, S.tvKey, card).then(x => { if (!ctx || x.kill == null && ctx.S.screen === "game") return; /* an old one, from before the night began */ opened = now; X = x; draw(); }).catch(() => { if (Date.now() - lastKeySend > 2000) tvKey = null; }); if (S.screen === "game" && (!X || X.k !== S.k)) return; } // wait the few thousandths of a second it takes, so nothing out of date flashes up
    draw();
  }

  /* ---------- bits ---------- */
  const F = c => WillWords.PEOPLE[c] || GallowsWords.STAFF[c] || { name: "Somebody" }, G = () => GallowsWords, R = () => GallowsRules, P = id => ctx.S.players.find(p => p.id === id) || (ctx.S.spare || []).find(p => p.id === id) || { name: "Somebody", char: "ledger" };
  const nm = id => esc(P(id).name || F(P(id).char).name), and = l => l.join(", ").replace(/, ([^,]*)$/, " and $1"), pic = (k, c) => `background-image:url(${c in G().STAFF ? BASE : WILL}art/${k}-${c}.webp)`, port = c => `<div class="port" style="${pic("p", c)}"></div>`;
  const btn = (a, t, v, cls = "", more = "") => `<button type="button" data-a="${a}"${v != null ? ` data-v="${esc(v)}"` : ""} class="${cls}" ${more}>${t}</button>`;
  const people = (a, l, sel, note) => `<div class="list${l.length > 4 ? " two" : ""}">${l.map(id => btn(a, `<i style="${pic("f", P(id).char)}"></i><span>${nm(id)}${note ? `<small>${note(id)}</small>` : ""}</span>`, id, [].concat(sel).includes(id) ? "sel" : "")).join("")}</div>`;
  const mid = (...a) => `<div class="sp"></div>${a.join("")}<div class="sp"></div>`, living = () => ctx.S.players.filter(p => !p.dead).map(p => p.id), rest = () => living().filter(x => x !== ctx.me.id), char = id => { const n = F(P(id).char).name; return P(id).name ? n : "Not a suspect"; };
  const captain = () => ctx.S.captain === ctx.me.id ? `<div class="cap2"><div class="r2">${btn("cap", "Pause", "pause")}${btn("cap", "Skip on", "next")}</div></div>` : "";
  const foot = help => `<div class="pk">${btn("notes", "My notes")}${btn("help", "?", help, "", 'aria-label="What is this?"')}</div>${captain()}`;
  const clue = (out, r) => G().clue(ctx.S, out, r), isnt = out => `It wasn’t ${out.map(nm).join(" or ")}`;

  /* ---------- screens ---------- */
  const TIMED = ["card", "name", "guess", "read", "vote", "plead", "final", "mghow"];
  function draw() {
    const { S, me } = ctx, p = S.players.find(x => x.id === me.id); if (L.gid !== S.gid) L = { gid: S.gid }; if (L.k !== S.k) { L.k = S.k; L.step = 0; L.got = 0; L.pick = undefined; L.two = null; if (sheet !== "notes" || !R().TALK.includes(S.phase)) close(); if (S.screen === "game" && p && !S.paused && TIMED.includes(S.phase) && S.phase !== "name" && X && X.need) buzz([60, 50, 60]); }
    minis(S, p); const h = S.screen === "game" && p && !X ? mid('<p class="hd">Unlocking your secrets…</p>') : view(S, p); if (h === key) return; key = h; $("who").textContent = p ? p.name : me.name;
    $("game").innerHTML = `<div class="ge">${h}</div>`; clearInterval(timer); if ($("geClk")) { clock(); timer = setInterval(clock, 250); }
  }
  function clock() { const e = $("geClk"); if (!e || !ctx) return; const n = Math.max(0, Math.ceil((ctx.S.rem - (ctx.S.paused ? 0 : Date.now() - ctx.gotAt)) / 1000)); e.textContent = n; e.classList.toggle("low", n <= 10); const now = ctx.S.k + "/" + n; if (n && n <= 5 && ticked !== now && X && X.need && !X.got) { ticked = now; buzz(35); } }
  const clk = '<div class="clk" id="geClk" role="timer"></div>';
  function view(S, p) {
    const isCap = S.captain === ctx.me.id, d = S.d || {}, ph = S.phase, id = ctx.me.id;
    if (!p) { if (S.screen === "lobby") return mid(S.full ? '<p class="hd">The house is full</p><p class="soft">Eight at a time. Watch on the TV.</p>' : '<p class="hd">Letting you in…</p>'); const off = S.players.filter(x => !x.on && !R().isBot(x.id)), bots = S.players.filter(x => R().isBot(x.id)); return `<p class="hd">The night has started</p>${off.length ? `<p>Were you already playing? Tap your name.</p>${people("claim", off.map(x => x.id))}` : ""}${bots.length ? `<p>You can take over from a bot, secrets and all.</p>${people("claim", bots.map(x => x.id))}` : ""}<div class="sp"></div>${off.length || bots.length ? "" : '<p class="soft">Every seat is taken. Watch on the TV.</p>'}`; }
    if (S.screen === "lobby") {
      const n = S.players.length, bots = S.players.filter(x => R().isBot(x.id)).length, plan = R().PLAN[Math.max(4, n)];
      if (S.how) return (SOLO ? '<div id="geSay"></div><div class="sp"></div>' : mid('<p class="hd xl">Watch the TV</p>', "<p>Miss Ledger is explaining the game.</p>")) + (isCap ? `<div class="cap2"><div class="r2">${btn("how", "Back", "back", "", S.how.i ? "" : "disabled")}${btn("how", "Next", "next", "go")}</div><div class="r2">${btn("how", S.how.hold ? "Carry on" : "Pause", "hold")}${btn("how", "Close", -1)}</div></div>` : "");
      return `<p class="hd">Who will you be?</p><div class="chars">${R().PEOPLE.map(c => { const o = S.players.find(x => x.char === c), gone = o && o !== p && !R().isBot(o.id); return btn("char", `<i style="${pic("f", c)}"></i>${F(c).name}`, c, gone ? "gone" : "", `aria-pressed="${p.char === c}" ${gone ? "disabled" : ""}`); }).join("")}</div><p class="soft">${F(p.char).who}</p><div class="sp"></div>${isCap ? `<div class="cap2"><div class="bots">${btn("cap", "−", "unbot", "", bots ? "" : "disabled")}<span>${bots === 1 ? "1 bot" : `${bots || "No"} bots`}</span>${btn("cap", "+", "bot", "", n >= 8 ? "disabled" : "")}</div>${n < 4 ? "" : `<p class="soft">${n} players, about ${plan.mins} minutes</p>`}${btn("cap", n < 4 ? `${4 - n} more needed. Add a bot?` : "Begin the night", "start", "go", n < 4 ? "disabled" : "")}${btn("how", "How to play", 0)}</div>` : `<p>${nm(S.captain)} starts the night when everybody’s in.</p>`}`;
    }
    if (S.screen === "final") { const k = d.killer === id, h = k ? d.caught ? "You were caught" : "You got away with it" : d.caught ? "You win" : "The killer wins"; return mid(`<p class="hd xl">${h}</p>`, port(P(d.killer).char), `<p>${k ? d.caught ? "They’ll never trust you again." : "Not one word of remorse. Lovely." : `It was ${nm(d.killer)}${d.v[id] === d.killer ? ", and you knew it." : p.dead ? "." : ", and you voted for " + nm(d.v[id]) + "."}`}</p>`) + (isCap ? `<div class="cap2"><div class="r2">${btn("cap", "Play again", "again", "go")}${btn("cap", "Start page", "new")}</div></div>` : ""); }
    if (S.paused) return mid('<p class="hd xl">Paused</p>') + (isCap ? btn("cap", "Carry on", "resume", "go") : "");
    const me = X, wait = (h, t = "", help = "wait") => (SOLO ? '<div id="geSay"></div>' : "") + mid(SOLO && /TV/.test(h) ? "" : `<p class="hd">${h}</p>`, t ? `<p>${t}</p>` : "") + foot(help), chosen = me.got || L.got;
    if (p.dead) return ph === "body" && d.who === id ? mid('<p class="hd xl">You’re dead</p>', port(p.char), "<p>You’re out. Watch the TV, and don’t tell anybody what you know.</p>") + captain() : (SOLO ? '<div id="geSay"></div>' : "") + mid('<p class="hd">You’re dead</p>', `<p>${SOLO ? "You’re out, but stay and see who did it." : "Watch the TV. Not a word about what you know."}</p>`) + captain();
    switch (ph) {
      case "intro": return wait("Watch the TV");
      case "card": {
        if (!L.step && !chosen) return clk + mid("<p>You are</p>", `<p class="hd xl">${F(p.char).name}</p>`, port(p.char), `<p>${F(p.char).who}</p>`) + btn("step", "Nobody looking? Show me", 1, "go");
        return clk + mid(`<div class="paper"><p>You are</p><p class="role">${me.kill ? "the killer" : "innocent"}</p><p>${me.kill ? "Every night you pick who dies. Lie about the clues, and don’t get named at dawn." : "One of the others is the killer. Win the games, get the clues, and work out who."}</p></div>`, '<p class="soft">Show nobody, whatever it says.</p>') + (chosen ? '<p class="soft">Waiting for the others…</p>' : btn("act", "Got it", "", "go"));
      }
      case "hour": case "mgpick": case "cellar": case "unmask": case "truth": return wait("Watch the TV"); case "dark": return mid('<p class="hd">Ssh</p>');
      case "name": { const v = L.pick !== undefined ? L.pick : me.pick; // the same screen for everybody. Only the small print is different
        return `${clk}<p class="hd">Tap a name</p><p class="soft">${me.kill ? "Who do you want dead tonight?" : "Who do you think dies tonight?"} Don’t say a word.</p><div class="sp"></div>${people("name", d.can.filter(x => x !== id), v, char)}<div class="sp"></div><p class="soft">${v ? "You can change your mind." : "Everybody has to tap one."}</p>`; }
      case "body": return wait("Watch the TV");
      case "mghow": { const g = WillGames.byId[S.mg.id]; return `${clk}${mid(`<p class="hd xl">${esc(g.name)}</p>`, ...g.how.map(t => `<p>${esc(t)}</p>`), p.locked ? '<p class="soft">You’re in the cellar, so you can’t open the envelope. Stop the others.</p>' : "")}${chosen ? '<p class="soft">Waiting for the others…</p>' : btn("act", "I’m ready", "", "go")}${foot("mini")}`; }
      case "mg": return mid("<p>Back in a moment…</p>"); case "mgres": { const at = d.l.findIndex(x => x.id === id) + 1; return wait(at === 1 ? "You won!" : `You came ${at}${["", "st", "nd", "rd"][at] || "th"}`); }
      case "guess": { // the killer, close enough behind, is writing the clue. Everybody else is only guessing
        const two = L.two || me.pick || [], done = two.length === 2, e = done && clue(two, S.round); return `${clk}<p class="hd">Which two will it rule out?</p><p class="soft">${me.forge ? "Pick two. You got to it first, so that’s what it will say." : "Pick two. It’s only a guess, and nobody will see it."}</p><div class="sp"></div>${people("two", d.can, two)}<div class="slot">${e ? `<p class="found lt">${e.found}</p>` : ""}</div><div class="sp"></div>${chosen && done ? '<p class="soft">Waiting for the others…</p>' : btn("send2", "That’s my guess", "", "go", done ? "" : "disabled")}`; }
      case "read": {
        if (d.by !== id) return wait(`Watch ${nm(d.by)}’s face`, SOLO ? "" : "Then listen to what they say."); if (chosen || !me.clue) return wait("On the wall it goes");
        const e = clue(me.clue, S.round); if (!L.step) return clk + mid(`<p class="soft">${esc(G().found(S, S.round))}</p>`, `<div class="paper"><p class="found">${e.found}</p><p>${e.why}.</p><p style="font-size:23px"><b>${isnt(me.clue)}.</b></p></div>`, "<p>Now tell everybody. The truth, or a lie.</p>") + btn("step", "Next", 1, "go") + btn("help", "?", "read");
        const two = L.two || me.clue, done = two.length === 2, t = done && clue(two, S.round); return `${clk}<p class="hd">Who did you clear?</p><p class="soft">Tap the two names you want on the wall. Say this out loud:</p><div class="paper"><p class="found">${t ? t.found : "…"}</p><p>${t ? `${t.why}. <b>${isnt(two)}.</b>` : "Pick two names."}</p></div><div class="sp"></div>${people("two", d.can, two)}<div class="sp"></div>${btn("send2", "That’s what it said", "", "go", done ? "" : "disabled")}`; }
      case "claim": return wait(d.by === id ? "Keep a straight face" : "Do you believe it?");
      case "talk": return wait("Who’s lying?", chosen ? "Waiting for the others…" : "Say it out loud.", "talk").replace('<div class="pk">', (chosen ? "" : btn("act", "Done talking", "", "go")) + '<div class="pk">');
      case "vote": case "final": { const v = L.pick || me.pick, end = ph === "final"; return `${clk}<p class="hd">${end ? "Who is the killer?" : "Who goes in the cellar?"}</p><p class="soft">${end ? "This is the only vote that counts." : "Pick whoever you trust the least."}</p><div class="sp"></div>${people("vote", rest(), v, char)}<div class="sp"></div>${foot(end ? "final" : "vote")}`; }
      case "plead": return d.who === id ? clk + mid('<p class="hd xl">Your last word</p>', "<p>Who did it? Say it to the room.</p>") + (chosen ? "" : btn("act", "I’ve said it", "", "go")) + foot("final") : wait(`Listen to ${nm(d.who)}`, "", "final");
      default: return wait("Watch the TV");
    }
  }

  /* ---------- notes ---------- */
  function open(kind, h) { close(); sheet = kind; const e = document.createElement("div"); e.id = "geSheet"; e.innerHTML = `<div class="ge">${h}</div>`; document.body.appendChild(e); }
  function close() { const e = $("geSheet"); if (e) e.remove(); sheet = ""; }
  function notes() {
    const { S } = ctx, saw = X.saw || [];
    return `<p class="hd">My notes</p><h3>${X.kill ? "You are the killer" : "You are innocent"}</h3><p class="ln">${X.kill ? "Don’t get named at dawn." : "Work out who the killer is, and name them at dawn."}</p>${saw.length ? `<h3>Clues only you saw</h3>${saw.map(c => `<p class="ln">Round ${c.r}: ${isnt(c.out)}.${c.mine ? " You wrote it." : ""}</p>`).join("")}` : ""}${(S.claims || []).length ? `<h3>What people have said</h3>${S.claims.map(c => `<p class="ln">${nm(c.by)}: “${esc(clue(c.out, c.r).found)}. ${isnt(c.out)}.”</p>`).join("")}` : ""}<h3>Who’s who</h3><div class="cast">${S.players.map(p => `<div class="${p.dead ? "dead" : ""}"><i class="f" style="${pic("f", p.char)}"></i><span><b>${esc(p.name)}, ${F(p.char).name}</b><br>${G().FACTS[p.char].l.join(". ")}.</span></div>`).join("")}</div><div class="sp"></div>${btn("close", "Close", null, "go")}`;
  }

  /* ---------- taps ---------- */
  function click(e) {
    if (!ctx || document.body.className !== "gallows") return; const b = e.target.closest(".ge [data-a]"); if (!b || b.disabled) return; const a = b.dataset.a, v = b.dataset.v, S = ctx.S, act = o => { ctx.send(Object.assign({ t: "act", k: S.k }, o)); buzz(20); }, again = () => { key = ""; draw(); };
    switch (a) {
      case "char": ctx.send({ t: "char", c: v }); break; case "claim": ctx.send({ t: "claim", pid: v, name: ctx.me.name }); break; case "how": ctx.send({ t: "cap", a: "how", i: isNaN(v) ? v : +v }); break; case "cap": ctx.send({ t: "cap", a: v }); break;
      case "step": L.step = +v; again(); break; case "help": open("help", mid(`<div class="paper"><p style="font-size:21px">${G().HELP[v] || G().HELP.wait}</p></div>`) + btn("close", "Got it", null, "go")); break; case "notes": if (X && X.kill != null) open("notes", notes()); break; case "close": close(); break;
      case "act": L.got = 1; act({}); again(); break; case "name": case "vote": L.pick = v; act({ who: v }); again(); break;
      // Two names: a third tap replaces the older one, so there's never anything to undo.
      case "two": { const now = L.two || (S.phase === "read" ? X.clue : X.pick) || []; L.two = now.includes(v) ? now.filter(x => x !== v) : now.concat(v).slice(-2); L.got = 0; if (S.phase === "guess" && X.got && L.two.length === 2) act({ v: L.two }); again(); break; }
      case "send2": { const two = L.two || (S.phase === "read" ? X.clue : X.pick); if (!two || two.length !== 2) break; L.two = two; L.got = 1; act({ v: two }); again(); break; }
    }
  }

  /* ---------- mini-games ---------- */
  function minis(S, p) {
    const on = p && S.screen === "game" && S.phase === "mg" && !S.paused && S.mg && S.mg.M, seat = on ? S.mg.who.indexOf(p.id) : -1; if (!on || seat < 0) { if (mini) { mini.v.end(); mini.el.remove(); mini = null; } return; }
    if (!mini || mini.k !== S.k) { if (mini) { mini.v.end(); mini.el.remove(); } const el = document.createElement("div"); el.id = "twMini"; document.body.appendChild(el); const k = S.k, who = S.mg.who.map(id => ({ name: P(id).name, char: P(id).char })); mini = { k, el, v: WillGames.byId[S.mg.id].phone(el, { seat, who, buzz, fx() {}, send: m => ctx && ctx.send(Object.assign({}, m, { t: "act", k })) }) }; const left = 3000 - (S.total - S.rem + Date.now() - ctx.gotAt); if (left > 200) { const n = document.createElement("div"); n.className = "count"; el.appendChild(n); const end = Date.now() + left, tick = () => { const q = Math.ceil((end - Date.now()) / 1000); if (q <= 0 || !el.isConnected) return n.remove(); n.textContent = q; setTimeout(tick, 100); }; tick(); } }
    mini.v.draw(S.mg.M, X && X.k === S.k ? X.mg : null);
  }
  function reset() { ctx = null; X = null; key = ""; opened = ""; tvKey = null; L = {}; clearInterval(timer); clearTimeout(hereT); close(); if (mini) { mini.v.end(); mini.el.remove(); mini = null; } }
  return { render, reset, get X() { return X; } };
})();
