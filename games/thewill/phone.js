// The Will on the phones. Loaded by play/index.html, which calls TheWill.render(ctx) every time the TV sends something new.
// One job per screen. S is what everybody may see; X is this player's own secrets, which only this phone can unlock (secret.js).
// Nothing here may look different for the killer from across a room: same layout, same colours, same number of taps.
window.TheWill = (function () {
  const BASE = new URL("./", document.currentScript.src).href, KEY = "pr.will.key";
  const FILES = ["words.js", "rules.js", "secret.js", "games.js", "minis/nightcap.js", "minis/ring-finger.js", "minis/stitch.js", "minis/seance.js", "minis/carving.js", "minis/bury.js", "minis/signature.js", "minis/safe.js", "minis/floorboards.js", "minis/last-words.js"];
  const css = `
body.will{background:#0d0806 radial-gradient(ellipse at 50% 0,#33200f,#0d0806 70%) fixed;color:#ead9b4;font-family:"Alegreya Sans",system-ui,sans-serif}
body.will .wrap{padding:10px 16px 14px;gap:9px}body.will .who{font-size:19px}body.will .status{font-size:13px;color:#a8926b}body.will #leaveBtn{background:none;border:1.5px solid #6d4d2a;color:#c9b48d;border-radius:8px}body.will #leaveBtn.armed{background:#a8131b;color:#fff}
.tw{display:flex;flex-direction:column;gap:10px;flex:1;text-align:center;font-size:18px;line-height:1.25}.tw>*{flex-shrink:0}.tw .sp{flex:1}.tw p{margin:0}
.tw .hd{font:400 31px/1.05 "EB Garamond","IM Fell English",Georgia,serif;color:#fff3dc;margin:0;overflow-wrap:anywhere}.tw .hd.xl{font-size:42px}.tw .soft{color:#c9b48d;font-size:17px}
.tw button{font:700 19px/1.15 "Alegreya Sans",system-ui;color:#ead9b4;background:#2c1b10;border:1.5px solid #8a6335;border-radius:9px;min-height:54px;padding:8px 12px;touch-action:manipulation;cursor:pointer}.tw button:active{background:#4a2f18}.tw button:disabled{opacity:.4}
.tw button.go{background:#a8131b;border-color:#e0563f;color:#fff3dc;font:400 25px/1.1 "EB Garamond","IM Fell English",Georgia,serif;min-height:66px}.tw button.sel,.tw button[aria-pressed=true]{background:#efb94f;color:#2a1a10;border-color:#fff3dc}
.tw .port{align-self:center;width:min(58vw,30vh);aspect-ratio:4/5;border-radius:8px;background:#120c09 50% 20%/cover;box-shadow:0 0 30px #000}.tw .port.sm{width:min(34vw,19vh)}
.tw .paper{background:linear-gradient(#f4e7c9,#dcc695);color:#2a1a10;border-radius:6px;padding:14px 16px;box-shadow:0 6px 22px rgba(0,0,0,.6);display:grid;gap:8px;text-align:center}.tw .paper .q{font:italic 400 24px/1.2 "EB Garamond","IM Fell English",Georgia,serif;color:#7a0d12}
.tw .grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.tw .grid.three{grid-template-columns:repeat(3,1fr)}.tw .grid button{min-height:58px;font-size:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px}.tw .grid small{font-weight:500;font-size:14.5px;opacity:.85}.tw .grid .z{border-color:#efb94f;box-shadow:inset 0 0 14px rgba(239,185,79,.3)}.tw .grid .z.sel{box-shadow:none}.tw .grid .z small{color:#efb94f;font-weight:700;opacity:1}.tw .grid .z.sel small{color:#5a1208}
.tw .list{display:grid;gap:8px}.tw .list button{display:flex;align-items:center;gap:11px;text-align:left;min-height:56px;padding:4px 12px 4px 6px;font-size:20px}.tw .list i,.tw .f{width:46px;height:46px;border-radius:50%;background:#120c09 center/cover;flex:none}.tw .list span{flex:1;overflow:hidden;text-overflow:ellipsis}.tw .list small{display:block;font-weight:500;font-size:14.5px;opacity:.85;line-height:1.15}
.tw .list.two{grid-template-columns:1fr 1fr}.tw .list.two button{font-size:17px;gap:8px}
.tw .big3{display:grid;gap:10px}.tw .big3 button{min-height:min(15vh,104px);font:400 29px/1 "EB Garamond","IM Fell English",Georgia,serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}.tw .big3 small{font:500 16px/1.15 "Alegreya Sans"}
.tw .chars{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}.tw .chars button{padding:0 0 4px;min-height:0;overflow:hidden;font-size:14px;line-height:1.1;border-radius:8px}.tw .chars i{display:block;width:100%;aspect-ratio:1;background:center/cover;margin-bottom:3px}.tw .chars button.gone{filter:grayscale(1);opacity:.35}
.tw .th{flex:none;width:58px;height:58px;border-radius:7px;background-color:#0b0908;box-shadow:0 0 0 1.5px #6d4d2a}.tw .ln.pic{display:flex;gap:11px;align-items:center;text-align:left}.tw .ln.pic span{flex:1}
#twSay{display:grid;gap:4px;align-content:start;min-height:84px;padding:2px 0 8px;font:400 22px/1.15 "EB Garamond","IM Fell English",Georgia,serif;color:#ead9b4}#twSay b{font-weight:400;font-size:27px;color:#fff3dc}#twSay i{color:#efb94f}#twSay small{font:500 16.5px/1.25 "Alegreya Sans",system-ui;display:block}
@media (max-height:600px){body.will .wrap{padding:6px 14px 8px;gap:5px}.tw{gap:7px!important}.tw .hd{font-size:23px!important}.tw .hd.xl{font-size:30px!important}.tw p{font-size:15.5px!important;line-height:1.18!important}.tw button{min-height:44px!important;font-size:17px}.tw .cap2{padding-top:6px;gap:6px}.tw .cap2 button,.tw .pk button{min-height:38px!important}.tw .grid button{min-height:41px!important}}
@media (max-height:700px){.tw .grid{gap:6px}.tw .grid button{min-height:46px!important;padding:3px 5px}.tw .news{padding:6px 10px;font-size:16px}}
.tw .pk{display:grid;grid-template-columns:1fr 50px;gap:8px}.tw .pk button{min-height:48px;font-size:17px;padding:4px}
.tw .r2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.tw .r3{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}.tw .r3 button{font-size:16px;padding:4px;line-height:1.1}.tw .r3 small{display:block;font-weight:500;font-size:13px}.tw .bots{display:grid;grid-template-columns:56px 1fr 56px;align-items:center;font-size:18px}.tw .bots button{min-height:44px;font-size:24px;padding:0}
.tw .news{background:rgba(239,185,79,.12);border:1px solid #8a6335;border-radius:8px;padding:9px 12px;font-size:18px;display:grid;gap:6px}.tw .news b{color:#efb94f}
.tw .clk{position:fixed;top:10px;right:calc(max(0px,50vw - 240px) + 112px);font:400 25px/1.3 "EB Garamond","IM Fell English",Georgia,serif;color:#efb94f;z-index:5}.tw .clk.low{color:#ff6b55}
.tw.dim{opacity:.62;filter:saturate(.5)}.tw .cap2{border-top:1px solid #4d351c;padding-top:9px;display:grid;gap:8px}
#twSheet{position:fixed;inset:0;z-index:70;background:rgba(6,4,3,.96);color:#ead9b4;overflow:auto;padding:16px;font-family:"Alegreya Sans",system-ui}#twSheet .tw{max-width:480px;margin:0 auto;min-height:100%}#twSheet h3{font:400 23px/1.1 "EB Garamond","IM Fell English",Georgia,serif;color:#efb94f;margin:6px 0 0;text-align:left}#twSheet .ln{text-align:left;border-left:3px solid #6d4d2a;padding:2px 0 2px 10px;font-size:17px}#twSheet .ln.off{opacity:.5;text-decoration:line-through}
#twSheet .sus{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}#twSheet .sus button{padding:0 0 3px;font-size:13.5px;min-height:0;overflow:hidden;position:relative}#twSheet .sus i{display:block;width:100%;aspect-ratio:1;background:center/cover}#twSheet .sus .out i{filter:grayscale(1) brightness(.45)}#twSheet .sus .out:before{content:"✗";position:absolute;left:0;right:0;top:6px;font-size:44px;line-height:1.2;color:#e0563f;z-index:1}
#twBreath{position:fixed;inset:0;z-index:80;background:#050303;touch-action:none;-webkit-user-select:none;user-select:none}#twBreath canvas{width:100%;height:100%;display:block}
#twMini{position:fixed;inset:0;z-index:60;background:#0d0806;padding:12px 16px calc(12px + env(safe-area-inset-bottom));touch-action:none;-webkit-user-select:none;user-select:none;color:#ead9b4;font:500 18px/1.25 "Alegreya Sans",system-ui;text-align:center}#twMini>div{height:100%;max-width:560px;margin:0 auto;display:flex;flex-direction:column;gap:10px}#twMini p{margin:0}#twMini .hd{font:400 32px/1.05 "EB Garamond","IM Fell English",Georgia,serif;color:#fff3dc}#twMini .sub{color:#c9b48d;min-height:2.4em}
#twMini button{font:400 40px/1 "EB Garamond","IM Fell English",Georgia,serif;color:#fff3dc;background:#2c1b10;border:2px solid #8a6335;border-radius:12px;touch-action:none}#twMini .nc .gl{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:12px;max-height:560px}#twMini .nc .gl button{touch-action:manipulation}#twMini .gl .sel{background:#efb94f;color:#2a1a10}#twMini .gl button:disabled:not(.sel){opacity:.35}
#twMini .rf .pull{flex:1;max-height:420px;margin:auto 0;width:100%;background:radial-gradient(circle,color-mix(in srgb,#d4145a calc(var(--hot,0)*100%),#6b4417),#1a0c06);font-size:34px}#twMini .rf .pull.on{border-color:#ff6b55;transform:scale(.97)}#twMini .rf .pull:disabled{opacity:.5}
#twMini .st canvas{flex:1;width:100%;min-height:0;max-height:62vh;border-radius:8px;touch-action:none}#twMini .count{position:absolute;inset:0;display:grid;place-content:center;font:400 130px/1 "EB Garamond","IM Fell English",Georgia,serif;color:#efb94f;background:#0d0806;max-width:none}#twMini .hide{display:none}
@media (max-height:620px){.tw{gap:7px}.tw .hd{font-size:26px}.tw .hd.xl{font-size:34px}.tw .port{width:min(48vw,23vh)}.tw .grid button{min-height:47px;font-size:16.5px;padding:3px}.tw .list button{min-height:47px;font-size:18px}.tw .list i,.tw .f{width:38px;height:38px}.tw .paper{padding:10px 12px;gap:5px}.tw .paper .q{font-size:21px}.tw .big3 button{min-height:70px;font-size:25px}.tw button.go{min-height:54px;font-size:22px}.tw .chars i{aspect-ratio:1.25}.tw .pk button{min-height:42px}.tw .r3 button{min-height:44px}}
@media (min-width:640px) and (max-height:640px) and (orientation:landscape){.tw .grid{grid-template-columns:repeat(3,1fr)}.tw .list,.tw .list.two{grid-template-columns:repeat(3,1fr)}.tw .big3{grid-template-columns:repeat(3,1fr)}.tw .chars{grid-template-columns:repeat(8,1fr)}#twMini .nc .gl{grid-template-columns:repeat(4,1fr)}}
@media (min-width:700px) and (min-height:700px){body.will .wrap{max-width:680px}.tw .clk{right:calc(max(0px,50vw - 340px) + 112px);font-size:36px}.tw .list i,.tw .f{width:58px;height:58px}.tw .chars button,.tw .grid small{font-size:18px}.tw{font-size:25px;gap:16px}.tw .hd{font-size:46px}.tw .hd.xl{font-size:62px}.tw .soft,.tw .sub{font-size:25px}.tw button{font-size:27px;min-height:76px}.tw button.go{font-size:35px;min-height:92px}.tw .grid button,.tw .list button{font-size:26px;min-height:76px}.tw .news{font-size:24px}.tw .paper .q{font-size:32px}#twSheet .tw{max-width:680px}#twSheet h3{font-size:32px}#twSheet .ln{font-size:24px}}
`;
  let ctx = null, X = null, tvKey = null, opened = "", loading = null, bound = false, key = "", L = {}, timer = 0, lastKeySend = 0, breath = null, mini = null, sheet = "", armed = false, ticked = "";
  const $ = id => document.getElementById(id), esc = s => PR.esc(s), buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  function load() {
    if (loading) return loading; const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s); const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@500;700;800&family=IM+Fell+English:ital@0;1&display=swap"; document.head.appendChild(l); const m = l.cloneNode(); m.href = "https://fonts.googleapis.com/css2?family=EB+Garamond:wght@500&display=swap&text=0123456789%C2%A3%2C"; document.head.appendChild(m); // only the figures
    const one = f => new Promise((ok, no) => { const e = document.createElement("script"); e.src = BASE + f; e.onload = ok; e.onerror = () => { e.remove(); no(); }; document.head.appendChild(e); });
    return loading = FILES.reduce((p, f) => p.then(() => one(f)), Promise.resolve()).then(() => { WillGames.base = BASE; ready = true; if (ctx) render(ctx); }).catch(() => { loading = null; setTimeout(() => ctx && load(), 2500); });
  }
  let ready = false;
  // In solo.html the TV is just above, too small to read, so that page writes what the TV says in #twSay.
  let SOLO = false; try { SOLO = parent !== window && !!parent.__solo; } catch (_) {}
  let hereAt = 0, hereT = 0;
  function render(c) {
    ctx = c; document.body.className = "will"; load(); if (!bound) { bound = true; document.addEventListener("click", click); }
    if (!ready) { $("game").innerHTML = '<div class="tw"><div class="sp"></div><p class="hd">Lighting the candles…</p><div class="sp"></div></div>'; key = ""; return; }
    const { S, me } = c, p = S.players.find(x => x.id === me.id), card = S.cards && S.cards[me.id];
    // The relay can report an old, dead link as lost just after this phone has come back on a new one. If the TV thinks we've gone, say we haven't.
    // The TV may have paused and gone quiet because of it, so keep saying it until it listens.
    clearTimeout(hereT); if (p && !p.on) { if (Date.now() - hereAt > 1500) { hereAt = Date.now(); c.send({ t: "join", name: me.name }); } hereT = setTimeout(() => ctx && render(ctx), 2000); }
    // Hand the TV the key to lock this phone's secrets with, until they start arriving.
    if (p && (!card || tvKey !== (S.tvKey || {}).x) && Date.now() - lastKeySend > 2000) { lastKeySend = Date.now(); tvKey = (S.tvKey || {}).x; WillSecret.keys(KEY).then(k => ctx && ctx.send({ t: "key", pub: k.pub })).catch(() => {}); }
    if (card && card !== opened && S.tvKey) { const now = card; WillSecret.open(KEY, S.tvKey, card).then(x => { if (!ctx) return; opened = now; X = x; draw(); }).catch(() => { if (Date.now() - lastKeySend > 2000) tvKey = null; }); if (S.screen === "game" && (!X || X.k !== S.k)) return; } // wait the few thousandths of a second it takes, so nothing out of date flashes up
    draw();
  }

  /* ---------- bits ---------- */
  const P = id => ctx.S.players.find(p => p.id === id) || { name: "Somebody", char: "ledger" }, nm = id => esc(P(id).name), W = () => WillWords, R = () => WillRules, gbp = n => WillWords.gbp(n);
  const face = (c, dead) => `background-image:url(${BASE}art/${dead ? "fg" : "f"}-${c}.webp)`, port = (c, how = "p") => `<div class="port" style="background-image:url(${BASE}art/${how}-${c}.webp)"></div>`;
  const thing = (sheet, i, rows) => `<i class="th" style="background-image:url(${BASE}art/${sheet}.webp);background-size:400% ${rows * 100}%;background-position:${i % 4 / 3 * 100}% ${Math.floor(i / 4) / (rows - 1) * 100}%"></i>`;
  const btn = (a, t, v, cls = "", more = "") => `<button type="button" data-a="${a}"${v != null ? ` data-v="${esc(v)}"` : ""} class="${cls}" ${more}>${t}</button>`;
  const people = (a, l, sel, extra = () => "") => `<div class="list${l.length > 4 ? " two" : ""}">${l.map(id => btn(a, `<i style="${face(P(id).char, P(id).dead)}"></i><span>${nm(id)}${extra(id)}</span>`, id, sel === id ? "sel" : "")).join("")}</div>`;
  const mid = (...a) => `<div class="sp"></div>${a.join("")}<div class="sp"></div>`, secretOf = (id, s) => esc(W().PEOPLE[P(id).char].secrets[s]);
  const wish = w => esc(R().WISHES[w.id].text(w, id => P(id).name, w.of)), rest = id => ctx.S.players.map(p => p.id).filter(x => x !== id);
  const pocket = help => `<div class="pk">${btn("pocket", "Your pocket")}${btn("help", "?", help, "", 'aria-label="What is this?"')}</div>${captain()}`;
  const captain = () => ctx.S.captain === ctx.me.id ? `<div class="cap2"><div class="r2">${btn("cap", "Pause", "pause")}${btn("cap", "Skip on", "next")}</div></div>` : "";
  // What has just happened to you, in words. Only this phone ever knows.
  function news(n) {
    switch (n.t) {
      case "got": return n.kind === "cash" ? `You got <b>${gbp(n.n)}</b>${n.of > 1 ? ", your share" : ""}.` : n.kind === "seal" ? n.sold ? `The seal was sold and split. You got <b>${gbp(n.n)}</b>.` : "You got a <b>wax seal</b>." : `You got ${n.of > 1 ? "a share of " : ""}the <b>${W().HEIRS[n.id].toLowerCase()}</b>. Is it real? You’ll find out at dawn.`;
      case "clue": return n.how === "haunt" ? "You read their <b>clue</b> over their shoulder. It’s in your pocket." : "You found a <b>clue</b> to who the killer is. It’s in your pocket."; case "shown": return `${nm(n.from)} showed you a <b>clue</b>. It’s in your pocket.`; case "showed": return `You showed ${nm(n.to)} a clue.`;
      case "robbed": return `<b>${nm(n.who)}</b> stole it.`; case "clash": return "Two thieves grabbed it, so nobody got it."; case "dirt": return `You found out about ${nm(n.who)}: <i>“${secretOf(n.who, n.s)}”</i> Use it for blackmail.`;
      case "held": return `Somebody else wrote to ${nm(n.who)} first. Your letter will keep.`; case "paid": return `${nm(n.who)} paid up. You made <b>${gbp(n.n)}</b>.`; case "refused": return `${nm(n.who)} didn’t pay you.`; case "new": return `You have a new dirty secret: <i>“${secretOf(ctx.me.id, n.s)}”</i>`;
      case "cold": return `Something cold took <b>${gbp(n.n)}</b> from your pocket.`; case "haunted": return `You took <b>${gbp(n.n)}</b> from ${nm(n.who)}.`; case "gift": return `${nm(n.from)} gave you <b>${gbp(n.n)}</b>.`; case "gave": return `You gave ${nm(n.to)} ${gbp(n.n)}.`;
      case "killed": return `It’s done. You took <b>${gbp(n.n)}</b> from ${nm(n.who)}.`; case "missed": return `${nm(n.who)} was too steady for you.`; case "died": return `You’ve been murdered, and <b>${gbp(n.n)}</b> is missing. You carry on as a ghost.`;
    } return "";
  }
  const fresh = () => { const l = (X.notes || []).filter(n => n.h === ctx.S.hour && n.i > (L.read || 0)); return l.length ? `<div class="news">${l.slice(-3).map(n => `<p>${news(n)}</p>`).join("")}</div>` : ""; };

  /* ---------- screens ---------- */
  const TIMED = ["card", "where", "choose", "post", "reply", "name", "vote", "mghow"];
  function draw() {
    const { S, me } = ctx, p = S.players.find(x => x.id === me.id); if (L.gid !== S.gid) L = { gid: S.gid }; if (L.k !== S.k) { L.k = S.k; L.sub = ""; L.got = 0; L.pick = undefined; armed = false; if (sheet !== "pocket" || !R().TALK.includes(S.phase)) close(); if (S.screen === "game" && p && !S.paused && TIMED.includes(S.phase) && S.phase !== "name" && X && X.need) buzz([60, 50, 60]); }
    breathing(S, p); minis(S, p); const h = S.screen === "game" && p && !X ? mid('<p class="hd">Unlocking your secrets…</p>') : view(S, p), k = h; if (k === key) return; key = k; $("who").textContent = p ? p.name : me.name;
    $("game").innerHTML = `<div class="tw${S.screen === "game" && R().TALK.includes(S.phase) && !L.sub && !S.paused ? " dim" : ""}">${h}</div>`; clearInterval(timer); if ($("twClk")) { clock(); timer = setInterval(clock, 250); }
  }
  function clock() { const e = $("twClk"); if (!e || !ctx) return; const n = Math.max(0, Math.ceil((ctx.S.rem - (Date.now() - ctx.gotAt)) / 1000)); e.textContent = n; e.classList.toggle("low", n <= 10); const now = ctx.S.k + "/" + n; if (n && n <= 5 && ticked !== now && X && X.need && !X.got) { ticked = now; buzz(35); } }
  const clk = '<div class="clk" id="twClk" role="timer"></div>';
  function view(S, p) {
    const isCap = S.captain === ctx.me.id, d = S.d || {}, ph = S.phase, id = ctx.me.id;
    if (!p) { if (S.screen === "lobby") return mid(S.full ? '<p class="hd">The house is full</p><p class="soft">Eight at a time. Watch on the TV.</p>' : '<p class="hd">Letting you in…</p>'); const off = S.players.filter(x => !x.on && !R().isBot(x.id)), bots = S.players.filter(x => R().isBot(x.id)); return `<p class="hd">The night has started</p>${off.length ? `<p>Were you already playing? Tap your name.</p>${people("claim", off.map(x => x.id))}` : ""}${bots.length ? `<p>You can take over from a bot, secrets and all.</p>${people("claim", bots.map(x => x.id))}` : ""}<div class="sp"></div>${off.length || bots.length ? "" : '<p class="soft">Every seat is taken. Watch on the TV.</p>'}`; }
    if (S.screen === "lobby") {
      const n = S.players.length, bots = S.players.filter(x => R().isBot(x.id)).length;
      if (S.how) return (SOLO ? '<div id="twSay"></div><div class="sp"></div>' : mid('<p class="hd xl">Watch the TV</p>', "<p>Miss Ledger is explaining the game.</p>")) + (isCap ? `<div class="cap2"><div class="r2">${btn("how", "Back", "back", "", S.how.i ? "" : "disabled")}${btn("how", "Next", "next", "go")}</div><div class="r2">${btn("how", S.how.hold ? "Carry on" : "Pause", "hold")}${btn("how", "Close", -1)}</div></div>` : "");
      return `<p class="hd">Who will you be?</p><div class="chars">${R().PEOPLE.map(c => { const o = S.players.find(x => x.char === c), gone = o && o !== p && !R().isBot(o.id); return btn("char", `<i style="${face(c)}"></i>${W().PEOPLE[c].name}`, c, gone ? "gone" : "", `aria-pressed="${p.char === c}" ${gone ? "disabled" : ""}`); }).join("")}</div><p class="soft">${W().PEOPLE[p.char].who}</p><div class="sp"></div>${isCap ? `<div class="cap2"><div class="bots">${btn("cap", "−", "unbot", "", bots ? "" : "disabled")}<span>${bots === 1 ? "1 bot" : `${bots || "No"} bots`}</span>${btn("cap", "+", "bot", "", n >= 8 ? "disabled" : "")}</div><div class="r3">${Object.entries(R().LENGTHS).map(([k, l]) => btn("len", `${l.name.replace(" night", "")}<small>${l.mins} mins</small>`, k, "", `aria-pressed="${S.len === k}"`)).join("")}</div>${btn("cap", n < 4 ? `${4 - n} more needed. Add a bot?` : "Begin the night", "start", "go", n < 4 ? "disabled" : "")}${btn("how", "How to play", 0)}</div>` : `<p>${nm(S.captain)} starts the night when everybody’s in.</p>`}`;
    }
    if (S.screen === "final") { const at = d.res.length - d.res.findIndex(r => r.id === id), r = d.res.find(x => x.id === id), won = d.winners.includes(id); return mid(`<p class="hd xl">${won ? "It’s all yours" : `You came ${at}${["", "st", "nd", "rd"][at] || "th"}`}</p>`, port(p.char, p.dead ? "g" : "p"), `<p class="hd">${gbp(r.total)}</p>`) + (isCap ? `<div class="cap2"><div class="r2">${btn("cap", "Play again", "again", "go")}${btn("cap", "Start page", "new")}</div></div>` : ""); }
    if (S.paused) return mid('<p class="hd xl">Paused</p>') + (isCap ? btn("cap", "Carry on", "resume", "go") : "");

    const me = X, wait = (h, t = "", help = "wait") => (SOLO ? '<div id="twSay"></div>' : "") + mid(SOLO && /TV|^Good evening/.test(h) ? "" : `<p class="hd">${h}</p>`, t && !(SOLO && /TV/.test(t)) ? `<p>${t}</p>` : "", fresh(), p.dead && !["vote", "accuse"].includes(ph) ? '<p class="soft">You’re a ghost.</p>' : "") + pocket(help), chosen = me.got;
    switch (ph) {
      case "intro": return wait("Good evening", "Miss Ledger is on the TV.");
      case "card": {
        if (L.step == null) return clk + mid(`<p>You are</p><p class="hd xl">${W().PEOPLE[p.char].name}</p>`, port(p.char), `<p>${W().PEOPLE[p.char].who}</p>`) + btn("step", "Nobody looking? Show me", 1, "go");
        if (L.step < 2) return clk + mid(`<div class="paper"><p>${me.kill ? "It was you. <b>You killed Mortimer.</b> Don’t get caught." : "It wasn’t you. <b>You didn’t kill Mortimer.</b> Find out who did."}</p></div>`, `<div class="paper"><p>Your dirty secret</p><p class="q">“${secretOf(id, me.sec)}”</p><p>If somebody finds out, they can blackmail you. It’s got nothing to do with the murder.</p></div>`) + btn("step", "Next", 2, "go");
        return clk + `<p class="hd">Pick a wish</p><p class="soft">Make it come true by dawn for ${gbp(5000)}. Tell nobody.</p><div class="sp"></div>` + (me.offer || [me.wish]).map((w, i) => btn("act", wish(w), i, chosen && L.pick === i || me.wish && !me.offer ? "sel" : "", me.wish && chosen ? "disabled" : "")).join("") + `<div class="sp"></div>${chosen ? '<p class="soft">Waiting for the others…</p>' : ""}${btn("help", "?", "card")}`;
      }
      case "hour": case "die": return wait("Watch the TV");
      case "where": {
        const go = me.go || [], z = r => S.now[r], order = go.slice().sort((a, b) => !!z(b) - !!z(a)), now = L.pick !== undefined ? L.pick : me.to; const label = { cash: q => gbp(q.n), seal: () => "Wax seal", clue: () => "Clue", heir: () => "Heirloom" };
        return `${clk}<p class="hd">Where to?</p>${fresh()}<div class="grid${order.length > 8 ? " three" : ""}">${order.map(r => btn("act", `${R().ROOMS[r].short || R().ROOMS[r].name}<small>${z(r) ? label[z(r).kind](z(r)) : r === p.at ? "stay here" : S.soon.includes(r) ? "prize next hour" : "dark"}</small>`, r, (z(r) ? "z " : "") + (now === r ? "sel" : ""))).join("")}</div><div class="sp"></div>${now ? '<p class="soft">You can change your mind until everybody’s ready.</p>' : ""}${pocket("where")}`;
      }
      case "move": return wait("Off you creep", "Watch the TV.");
      case "talk": case "inquest": case "accuse": {
        if (L.sub) return give(S, p); const with_ = ph === "talk" && d.rooms.includes(p.at) ? S.players.filter(q => q.at === p.at && q !== p && !q.dead).map(q => q.id) : [], sus = ph === "inquest" && d.near.includes(id);
        const h = ph === "talk" ? p.dead ? ["Haunt the room", "Say what you like. You’re dead."] : with_.length ? [`Talk to ${with_.map(nm).join(", ").replace(/, ([^,]*)$/, " and $1")}`, "Out loud. Then you choose: share, steal or snoop."] : ["Listen in", "Heckle if you like."] : ph === "inquest" ? d.who === id ? ["You speak first", d.away ? "Who do you think came for you?" : "Who do you think did it?"] : sus ? ["You’re a suspect", "Say why you were so close."] : ["Ask them questions", "The suspects are on the TV."] : ["Who did it?", "Point the finger, or plead your innocence."];
        return mid(`<p class="hd">${h[0]}</p><p>${h[1]}</p>`, fresh()) + (L.got ? '<p class="soft">Done. Waiting for the others…</p>' : "") + `<div class="r2">${btn("sub", "Give", "who")}${btn("act", "Done", "", L.got ? "sel" : "")}</div>` + pocket(ph === "talk" ? "talk" : ph);
      }
      case "choose": {
        const l = S.players.filter(q => q.at === p.at && !q.dead && q.id !== id).map(q => q.id);
        if (p.dead) return me.need ? `${clk}<p class="hd">Who will you haunt?</p><div class="sp"></div>${people("who", l, L.pick || me.haunt)}<div class="sp"></div>${pocket("haunt")}` : wait("Watch the TV", me.haunt ? `You’re haunting ${nm(me.haunt)}.` : "There’s nobody here to haunt.");
        if (!me.need) return wait("Watch the TV", S.now[p.at] ? "You’re on your own. It’s all yours." : "It’s dark in here, and quiet."); if (chosen || L.got) return wait("Chosen", "Keep a straight face.");
        if (L.sub === "snoop") return `${clk}<p class="hd">Whose secret do you want?</p><div class="sp"></div>${people("snoop", l)}<div class="sp"></div>${btn("sub", "Back", "")}`; const z = S.now[p.at], what = { cash: gbp(z.n || 0), seal: "a wax seal", clue: "a clue", heir: "an heirloom" }[z.kind];
        return `${clk}<p class="hd">For ${what}</p><p class="soft">With ${l.map(nm).join(", ").replace(/, ([^,]*)$/, " and $1")}</p><div class="sp"></div><div class="big3">${btn("act", `Share<small>${z.kind === "clue" ? "Everybody who shares sees it" : "Split it with anybody else who shares"}</small>`, "share")}${btn("act", "Steal<small>Take it all, unless somebody else steals too</small>", "steal")}${btn(l.length > 1 ? "sub" : "snoop", "Snoop<small>Give it up, and learn a dirty secret</small>", l.length > 1 ? "snoop" : l[0])}</div><div class="sp"></div>${pocket("choose")}`;
      }
      case "took": return wait("Watch the TV");
      case "post": {
        if (L.sub === "plant") return `${clk}<p class="hd">Who should the clue point at?</p><p class="soft">The next clue anybody finds will name them, and not you.</p><div class="sp"></div>${people("plant", rest(id).filter(q => !P(q).dead))}<div class="sp"></div>${btn("sub", "Back", "")}`;
        const l = me.can || []; return `${clk}<p class="hd">${l.length ? "Send a letter?" : "Nothing to post"}</p>${fresh()}<p class="soft">${l.length ? `Demand ${gbp(2000)}. They won’t be told it was you.` : "Snoop on somebody to find out their secret."}</p><div class="sp"></div>${l.length ? people("send", l, L.pick, q => `<small>${secretOf(q, me.dirt.find(x => x[0] === q && !x[2] && x[3])[1])}</small>`) : ""}${me.plant ? btn("sub", "Plant a false clue", "plant") : ""}${btn("act", l.length ? "Not tonight" : "Done", "none", chosen && !L.pick ? "sel" : "")}<div class="sp"></div>${pocket("post")}`;
      }
      case "reply": {
        if (me.letter == null) return wait("No post for you", "Lucky."); if (chosen || L.got) return wait("Answered", "Keep a straight face.");
        if (L.sub === "name") return `${clk}<p class="hd">Who sent it?</p><p class="soft">Get it right and they pay you. Get it wrong and it’s read out.</p><div class="sp"></div>${people("blame", rest(id))}<div class="sp"></div>${btn("sub", "Back", "")}`;
        return `${clk}<div class="sp"></div><div class="paper"><p class="q">“${secretOf(id, me.letter)}”</p><p>Two thousand pounds, or everybody hears about it. <b>A friend.</b></p></div><div class="sp"></div>${btn("act", me.cash < 2000 ? `Pay ${gbp(2000)} (you can’t afford it)` : `Pay ${gbp(2000)}`, "pay", "", me.cash < 2000 ? "disabled" : "")}${btn("act", "Publish and be damned", "no")}${btn("sub", "I know who sent this", "name")}${pocket("reply")}`;
      }
      case "told": return d.who === id && !d.named ? wait("Well, now they know", "") : wait("Watch the TV");
      case "dark": return mid('<p class="hd">Ssh</p>');
      case "name": { // the same screen for everybody. Only the small print, after a tap, is different
        const v = L.pick !== undefined ? L.pick : null, r = me.reach && me.reach.find(q => q[0] === v), note = v === null ? "Tap a name. Don’t say a word." : v === "" ? "Nobody, then." : me.reach ? r ? `Close enough. ${r[1]} would be suspects.` : "Too far away tonight. Pick again." : "Noted.";
        return `${clk}<p class="hd">Pick a name</p><p class="soft">${me.kill ? "Who do you want dead?" : "Who do you suspect?"} ${note}</p><div class="sp"></div>${people("name", rest(id), v)}${btn("name", "Nobody", "", v === "" ? "sel" : "")}<div class="sp"></div>`;
      }
      case "breath": return mid('<p class="hd">Hold your breath</p>'); case "lights": if (d.who === id) return mid(`<p class="hd xl">${d.away ? "That was close" : "You’re dead"}</p>`, port(p.char, d.away ? "h" : "dead"), `<p>${d.away ? "They got away in the dark. You’re bleeding, but breathing." : "You carry on as a ghost. Go anywhere, and haunt whoever you like."}</p>`) + pocket("wait"); return wait("Watch the TV");
      case "vote": { const v = L.pick || me.pick; return `${clk}<p class="hd">Who killed Mortimer?</p><div class="sp"></div>${people("vote", rest(id), v)}<div class="sp"></div>${pocket("vote")}`; }
      case "mgpick": return wait("Time for a game", "Watch the TV.");
      case "mghow": { const g = WillGames.byId[S.mg.id]; return `${clk}${mid(`<p class="hd xl">${esc(g.name)}</p>`, ...g.how.map(t => `<p>${esc(t)}</p>`))}${chosen || L.got ? '<p class="soft">Waiting for the others…</p>' : btn("act", "I’m ready", "", "go")}${pocket("mini")}`; }
      case "mg": return mid("<p>Back in a moment…</p>"); case "mgres": { const w = d.win[id]; return wait(w.at === 1 ? "You won!" : w.at === 2 ? "Second" : w.pity ? "Last" : "Not this time", w.seals ? `+${w.seals} wax seal${w.seals > 1 ? "s" : ""}` : w.pity ? `${gbp(w.pity)}, out of pity.` : ""); }
      case "unmask": return wait("Watch the TV"); case "wishes": { const w = d.l.find(x => x.id === id); return wait(w.ok ? "Your wish came true" : "Your wish didn’t come true", w.ok ? `+${gbp(5000)}` : ""); }
      default: return wait("Watch the TV");
    }
  }
  // Slipping somebody money or a clue while everybody talks.
  function give(S, p) {
    if (L.sub === "who") return `<p class="hd">Give to who?</p><div class="sp"></div>${people("to", rest(ctx.me.id))}<div class="sp"></div>${btn("sub", "Back", "")}`; const c = X.clues || [];
    return `<p class="hd">Give ${nm(L.to)}…</p><p class="soft">You have ${gbp(X.cash)}. The TV won’t say anything.</p><div class="sp"></div><div class="r3">${[500, 1000, 2000].map(n => btn("cash", gbp(n), n, "", X.cash < n ? "disabled" : "")).join("")}</div>${c.length ? `<p>or let them see a clue</p><div class="list">${c.slice(-4).map(q => btn("clue", `<span>${W().CLUE[q[2]]}<small>${q[1].map(i => esc((S.players[i] || {}).name)).join(", ")}</small></span>`, q[0])).join("")}</div>` : ""}<div class="sp"></div>${btn("sub", "Back", "who")}`;
  }

  /* ---------- your pocket ---------- */
  function open(kind, h) { close(); sheet = kind; const e = document.createElement("div"); e.id = "twSheet"; e.innerHTML = `<div class="tw">${h}</div>`; document.body.appendChild(e); }
  function close() { const e = $("twSheet"); if (e) e.remove(); sheet = ""; }
  function pocketView() {
    const { S, me } = ctx, p = P(me.id), w = X.wish, live = (X.dirt || []).filter(d => d[3]);
    return `<p class="hd">Your pocket</p><p>${gbp(X.cash)} in cash and ${p.seals} wax seal${p.seals === 1 ? "" : "s"}${X.kill ? ". You did it" : ""}.</p>${w ? `<h3>Your wish</h3><p class="ln">${wish(w)}${w.n != null && w.of > 1 ? ` <b>${Math.min(w.n, w.of)} of ${w.of}</b>` : ""}</p>` : ""}
      <h3>Who killed Mortimer?</h3><p class="soft" style="text-align:left">Tap to cross people off.</p><div class="sus">${S.players.map((q, i) => q.id === me.id ? "" : btn("cross", `<i style="${face(q.char, q.dead)}"></i>${esc(q.name)}`, q.id, (X.x || []).includes(i) ? "out" : "")).join("")}</div>
      ${(X.clues || []).length ? `<h3>Clues, to find the killer</h3><p class="soft" style="text-align:left">The killer is one of the names on every clue, though one clue a night may be a fake. See whose name keeps coming up.</p>${X.clues.map(c => `<p class="ln pic">${thing("clues", c[2], 3)}<span>${W().CLUE[c[2]]}: <b>${c[1].map(i => esc((S.players[i] || {}).name)).join(", ")}</b>${c[4] === "shown" ? ` (from ${nm(c[5])})` : ""}</span></p>`).join("")}` : ""}
      ${(X.heir || []).length ? `<h3>Heirlooms</h3>${X.heir.map(h => `<p class="ln pic">${thing("heirs", h[0], 4)}<span>${W().HEIRS[h[0]]}${h[1] > 1 ? `, a share of 1 in ${h[1]}` : ""}</span></p>`).join("")}` : ""}${live.length ? `<h3>Secrets, for blackmail</h3><p class="soft" style="text-align:left">Worth money when the post goes. They don’t tell you who the killer is.</p>${live.map(d => `<p class="ln${d[2] ? " off" : ""}">${nm(d[0])}: “${secretOf(d[0], d[1])}”</p>`).join("")}` : ""}
      <h3>Your dirty secret</h3><p class="ln">“${secretOf(me.id, X.sec)}”</p><div class="sp"></div>${btn("close", "Close", null, "go")}`;
  }

  /* ---------- taps ---------- */
  function click(e) {
    if (!ctx || document.body.className !== "will") return; const b = e.target.closest(".tw [data-a]"); if (!b || b.disabled) return; const a = b.dataset.a, v = b.dataset.v, S = ctx.S, act = o => { ctx.send(Object.assign({ t: "act", k: S.k }, o)); buzz(20); }, again = () => { key = ""; draw(); };
    switch (a) {
      case "char": ctx.send({ t: "char", c: v }); break; case "claim": ctx.send({ t: "claim", pid: v, name: ctx.me.name }); break; case "how": ctx.send({ t: "cap", a: "how", i: isNaN(v) ? v : +v }); break; case "len": ctx.send({ t: "cap", a: "len", len: v }); break; case "cap": ctx.send({ t: "cap", a: v }); break;
      case "step": L.step = +v; again(); break; case "sub": L.sub = v; again(); break; case "help": open("help", mid(`<div class="paper"><p style="font-size:21px">${W().HELP[v] || W().HELP.wait}</p></div>`) + btn("close", "Got it", null, "go")); break; case "pocket": open("pocket", pocketView()); break; case "close": close(); break;
      case "cross": { const i = S.players.findIndex(p => p.id === v); X.x = X.x.includes(i) ? X.x.filter(x => x !== i) : X.x.concat(i); b.classList.toggle("out"); ctx.send({ t: "act", a: "cross", who: v }); break; }
      case "act": if (S.phase === "card") { L.pick = +v; act({ v: +v }); } else { if (S.phase === "where") L.pick = v; else if (S.phase !== "post") L.got = 1; if (S.phase === "post") L.pick = undefined; act({ v }); } again(); break;
      case "who": L.pick = v; act({ who: v }); again(); break; case "snoop": L.got = 1; L.sub = ""; act({ v: "snoop", who: v }); again(); break; case "send": L.pick = v; act({ v: "send", who: v }); again(); break; case "plant": act({ v: "plant", who: v }); L.sub = ""; X.plant = 0; again(); break; case "blame": L.got = 1; L.sub = ""; act({ v: "name", who: v }); again(); break;
      case "name": L.pick = v; act({ who: v || null }); again(); break; case "vote": L.pick = v; act({ who: v }); again(); break;
      case "to": L.to = v; L.sub = "what"; again(); break; case "cash": act({ a: "give", to: L.to, n: +v }); L.sub = ""; again(); break; case "clue": act({ a: "give", to: L.to, clue: v }); L.sub = ""; again(); break;
    }
  }

  /* ---------- Hold Your Breath ---------- */
  // A light drifts about slowly and your finger has to stay on it. The same drift and the same length for everybody.
  const COUNT = 3000, HOLD = 11500;
  function breathing(S, p) {
    const on = p && S.screen === "game" && S.phase === "breath" && !S.paused; if (!on) { if (breath) { breath.el.remove(); breath = null; } return; } if (breath) return;
    const el = document.createElement("div"); el.id = "twBreath"; el.innerHTML = "<canvas></canvas>"; document.body.appendChild(el); const b = breath = { el, x: 0, y: 0, down: false, sum: 0, t: 0, sent: false, last: performance.now() }, cv = el.firstChild, c = cv.getContext("2d"), k = S.k, r = Math.min(2, devicePixelRatio || 1), gone0 = S.total - S.rem + (Date.now() - ctx.gotAt), t0 = performance.now() - gone0; let w = 0, h = 0;
    const pt = e => { b.x = e.clientX; b.y = e.clientY; }; el.addEventListener("pointerdown", e => { e.preventDefault(); b.down = true; pt(e); }); el.addEventListener("pointermove", e => { if (b.down) pt(e); }); ["pointerup", "pointercancel"].forEach(n => el.addEventListener(n, () => { b.down = false; }));
    const at = t => { const s = t / 1000, m = Math.min(w, h), g = Math.min(1, s / 3); return [w / 2 + (Math.sin(s * .83) * .2 + Math.sin(s * 1.71 + 1) * .09 - .076) * m * g, h / 2 + (Math.sin(s * .67 + 2) * .2 - .182 + Math.cos(s * 1.43) * .09 - .09) * m * g]; };
    (function frame(now) {
      if (breath !== b) return; requestAnimationFrame(frame); if (w !== innerWidth || h !== innerHeight) { w = innerWidth; h = innerHeight; cv.width = w * r; cv.height = h * r; } now = performance.now(); const t = now - t0 - COUNT, dt = Math.min(100, now - b.last); b.last = now; c.setTransform(r, 0, 0, r, 0, 0); c.fillStyle = "#050303"; c.fillRect(0, 0, w, h); const [x, y] = at(Math.max(0, Math.min(t, HOLD))), R0 = Math.min(w, h) * .15, d = b.down ? Math.hypot(b.x - x, b.y - y) / Math.min(w, h) : 1, good = Math.max(0, 1 - Math.max(0, d - .02) / .2);
      if (t > 0 && t < HOLD) { b.t += dt; b.sum += good * dt; } const pulse = 1 + Math.sin(now / 900) * .06, g = c.createRadialGradient(x, y, 0, x, y, R0 * 1.9 * pulse); g.addColorStop(0, b.down ? "rgba(255,214,140,.95)" : "rgba(180,140,80,.7)"); g.addColorStop(.45, "rgba(200,120,40,.35)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.beginPath(); c.arc(x, y, R0 * pulse, 0, 7); c.lineWidth = 3; c.strokeStyle = "rgba(255,225,170,.6)"; c.stroke();
      c.textAlign = "center"; c.fillStyle = "#c9b48d"; c.font = '26px "EB Garamond","IM Fell English",Georgia,serif'; c.fillText(t < 0 ? "Put your finger on the light" : t < HOLD ? b.down ? "Stay with it" : "Finger on the light" : "Breathe", w / 2, h * .1); if (t < 0) { c.fillStyle = "#2a1a10"; c.font = '64px "EB Garamond","IM Fell English",Georgia,serif'; c.fillText(Math.ceil(-t / 1000), x, y + 22); }
      if (t >= HOLD && !b.sent) { b.sent = true; ctx.send({ t: "act", a: "breath", k, v: Math.round(b.sum / HOLD * 1000) / 10 }); }
    })();
  }

  /* ---------- mini-games ---------- */
  function minis(S, p) {
    const on = p && S.screen === "game" && S.phase === "mg" && !S.paused && S.mg && S.mg.M, seat = on ? S.mg.who.indexOf(p.id) : -1; if (!on || seat < 0) { if (mini) { mini.v.end(); mini.el.remove(); mini = null; } return; }
    if (!mini || mini.k !== S.k) { if (mini) { mini.v.end(); mini.el.remove(); } const el = document.createElement("div"); el.id = "twMini"; document.body.appendChild(el); const k = S.k, who = S.mg.who.map(id => ({ name: P(id).name, char: P(id).char })); mini = { k, el, v: WillGames.byId[S.mg.id].phone(el, { seat, who, buzz, fx() {}, send: m => ctx && ctx.send(Object.assign({}, m, { t: "act", k })) }) }; const left = 3000 - (S.total - S.rem + Date.now() - ctx.gotAt); if (left > 200) { const n = document.createElement("div"); n.className = "count"; el.appendChild(n); const end = Date.now() + left, tick = () => { const q = Math.ceil((end - Date.now()) / 1000); if (q <= 0 || !el.isConnected) return n.remove(); n.textContent = q; setTimeout(tick, 100); }; tick(); } }
    mini.v.draw(S.mg.M, X && X.k === S.k ? X.mg : null);
  }
  function reset() { ctx = null; X = null; key = ""; opened = ""; tvKey = null; L = {}; clearInterval(timer); close(); if (breath) { breath.el.remove(); breath = null; } if (mini) { mini.v.end(); mini.el.remove(); mini = null; } }
  return { render, reset, get X() { return X; } };
})();
