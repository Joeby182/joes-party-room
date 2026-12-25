// "Who Killed Uncle Mortimer?" on the phones. Loaded by play/index.html, which calls Mortimer.render(ctx) every time the TV sends something.
// One job per screen. S is what everybody may see; X is this player's own cards, which only this phone can unlock (live/secret.js).
// The notes tick themselves off from X. Marks people add by hand stay on this phone.
window.Mortimer = (function () {
  const BASE = new URL("./", document.currentScript.src).href, KEY = "pr.mortimer.key", MARKS = "pr.mortimer.marks", FILES = [BASE + "../../live/secret.js", BASE + "map.js", BASE + "rules.js", BASE + "lines.js"];
  const T = '"EB Garamond","IM Fell English",Georgia,serif', css = `
body.mort{background:#120a07 radial-gradient(ellipse at 50% 0,#40261a,#120a07 70%) fixed;color:#f3e3c3;font-family:"Alegreya Sans",system-ui,sans-serif}
body.mort .wrap{padding:10px 14px 12px;gap:8px}body.mort .who{font-size:19px}body.mort .status{font-size:13px;color:#b59b72}body.mort #leaveBtn{background:none;border:1.5px solid #6d4d2a;color:#c9b48d;border-radius:8px}body.mort #leaveBtn.armed{background:#a8131b;color:#fff}
.mz{display:flex;flex-direction:column;gap:10px;flex:1;text-align:center;font-size:18px;line-height:1.25}.mz>*{flex-shrink:0}.mz .sp{flex:1}.mz p{margin:0}.mz .hd{font:400 32px/1.05 ${T};color:#ffe2a4;margin:0;overflow-wrap:anywhere;text-wrap:balance}.mz .hd.xl{font-size:42px}.mz .soft{color:#c9b48d;font-size:17px}
.mz button{font:700 19px/1.15 "Alegreya Sans",system-ui;color:#f3e3c3;background:#2a1a10;border:1.5px solid #8a6335;border-radius:10px;min-height:54px;padding:8px 12px;touch-action:manipulation;cursor:pointer}.mz button:active{background:#4a2f18}.mz button:disabled{opacity:.4}
.mz button.go{background:#a8131b;border-color:#e0563f;color:#fff3dc;font:400 26px/1.1 ${T};min-height:70px}.mz button.go.big{min-height:128px;font-size:38px}
.mz .cards{display:flex;flex-wrap:wrap;justify-content:center;gap:9px}.mz .cd{width:29%;max-width:150px;aspect-ratio:3/4;background:center/100% 100% no-repeat;border-radius:7px}.mz .cards.n4 .cd{width:23%;min-width:92px}.mz .cards.one .cd{width:min(66vw,42vh);max-width:none}.mz .cards.three .cd{width:31%}
.mz .cards button{padding:0;min-height:0;border:0;border-radius:9px;background-color:#1d110a}.mz .cards button.cd:active{transform:scale(.97)}.mz .cards.pick .cd{width:44%;max-width:230px}.mz .cards.pick.p1 .cd{width:min(62vw,40vh)}
.mz .g{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}.mz .g button{position:relative;padding:0 0 7px;min-height:0;overflow:hidden;font-size:16px;line-height:1.1;display:flex;flex-direction:column;align-items:center}.mz .g i{display:block;width:100%;aspect-ratio:1/.92;background:50% 0/cover;margin-bottom:6px;flex:none}.mz .g.w i{aspect-ratio:1}
.mz .g button.lit{border-color:#ffcf5a;box-shadow:0 0 0 2px #ffcf5a,0 0 16px rgba(255,190,70,.6)}.mz .g button small{font-weight:500;color:#c9b48d;font-size:14px;margin-top:2px}.mz .g button.lit small{color:#ffcf5a;font-weight:700}.mz .g button.no::after{content:"✕";position:absolute;right:5px;top:5px;width:27px;height:27px;border-radius:50%;background:rgba(18,10,7,.88);color:#ff8a78;font:800 16px/27px system-ui}.mz .g button.no i{filter:grayscale(.85) brightness(.6)}.mz .g button.gone{opacity:.35}.mz .g button[aria-pressed=true]{border-color:#ffcf5a;box-shadow:0 0 0 2px #ffcf5a;color:#ffe2a4}
.mz .r2{display:grid;grid-template-columns:1fr 1fr;gap:9px}.mz .cap2{border-top:1px solid #4d351c;padding-top:9px;display:grid;gap:8px}.mz .bots{display:grid;grid-template-columns:56px 1fr 56px;align-items:center}.mz .bots button{min-height:46px;font-size:24px;padding:0}.mz .cap2 .r2 button{min-height:44px;font-size:17px}
.mz .foot button{min-height:58px;font-size:20px;background:#efd9a6;color:#2a1a10;border-color:#fff3dc}.mz .dice{display:flex;gap:16px;justify-content:center;font:500 64px/1 ${T}}.mz .dice b{width:92px;height:92px;border-radius:18px;background:linear-gradient(145deg,#fffaf0,#e2cf9f);color:#7a0d12;display:grid;place-content:center;font-weight:500}
.mz .word{font:400 24px/1.25 ${T};color:#f3e3c3}.mz .word b{color:#ffe2a4;font-weight:400}
#mzSheet{position:fixed;inset:0;z-index:70;background:#efe0bb linear-gradient(#f6ead0,#e3cf9f);color:#2a1a10;display:flex;flex-direction:column;font-family:"Alegreya Sans",system-ui}#mzSheet .in{flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;width:100%;max-width:520px;margin:0 auto;padding:calc(12px + env(safe-area-inset-top)) 14px 14px}#mzSheet h2{font:400 30px/1.05 ${T};color:#7a0d12;margin:4px 0 2px;text-align:center}#mzSheet h3{font:400 23px/1.1 ${T};color:#7a0d12;margin:14px 0 4px}#mzSheet p{margin:0 0 6px;font-size:16.5px;text-align:center}
#mzSheet .who,#mzSheet .ln{display:grid;grid-template-columns:minmax(0,1fr) repeat(var(--n),var(--w));align-items:stretch;gap:0 4px}#mzSheet .in{--w:min(48px,11.6vw)}#mzSheet .who{position:sticky;top:-1px;z-index:2;background:#f1e2bd;padding:6px 0;border-bottom:2px solid #a8864a}#mzSheet .who span{align-self:end;font:700 16px/1.1 "Alegreya Sans",system-ui;color:#7d6235}#mzSheet .who b{display:block;min-width:0;text-align:center;font-size:13px;line-height:1.15;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#mzSheet .who i{display:block;width:100%;max-width:38px;aspect-ratio:1;margin:0 auto 2px;border-radius:50%;background:center/cover;border:3px solid var(--col)}
#mzSheet .ln{border-bottom:1px solid #c8ae78}#mzSheet .ln button{min-width:0;min-height:44px;margin:0;border:0;border-radius:0;background:none;color:inherit;font:700 19px/1.05 "Alegreya Sans",system-ui;touch-action:manipulation;padding:2px 0}#mzSheet .ln .nm{text-align:left;display:flex;align-items:center;gap:6px}#mzSheet .ln .nm div{min-width:0}#mzSheet .ln .nm small{display:block;font-weight:500;font-size:14px;color:#7d6235;text-decoration:none}#mzSheet .ln .ce{background:rgba(168,134,74,.16);font:800 22px/1 system-ui}#mzSheet .ln .ce.y{color:#1c7a45;background:rgba(28,122,69,.16)}#mzSheet .ln .ce.n{color:#a8131b}#mzSheet .ln .ce.q{color:#8a5a00;background:rgba(214,164,84,.4)}#mzSheet .ln .ce.fix{background:#1c7a45;color:#fff}#mzSheet .ln.x .nm span{color:#9a8458;text-decoration:line-through;text-decoration-thickness:2px}#mzSheet .ln.x .nm::before{content:"✕";color:#a8131b;font:800 18px/1 system-ui}#mzSheet .ln.maybe .nm{background:rgba(214,164,84,.45)}#mzSheet .ln.maybe .nm::before{content:"?";color:#8a5a00;font:800 20px/1 system-ui;padding-left:4px}
#mzSheet .asked{border-left:5px solid var(--col);padding:5px 0 5px 11px;margin:9px 0;font-size:17px;line-height:1.3}#mzSheet .btm{flex:none;background:#d9c28c;padding:9px 14px calc(9px + env(safe-area-inset-bottom));display:flex;gap:9px;justify-content:center}#mzSheet .btm button{flex:1;max-width:250px;min-height:56px;font:700 19px/1.1 "Alegreya Sans",system-ui;border-radius:10px;border:1.5px solid #8a6335;background:#f6ead0;color:#2a1a10;touch-action:manipulation}#mzSheet .btm button.go{background:#a8131b;color:#fff3dc;border-color:#7a0d12}
@media (max-height:640px){.mz{gap:7px}.mz .hd{font-size:26px}.mz .hd.xl{font-size:33px}.mz .g{gap:6px}.mz .g i{aspect-ratio:1/.68;margin-bottom:3px}.mz .g.w i{aspect-ratio:1/.8}.mz .g button{font-size:15px;padding-bottom:4px}.mz button.go{min-height:56px;font-size:23px}.mz button.go.big{min-height:90px;font-size:32px}.mz button{min-height:46px}.mz .foot button{min-height:48px}.mz .word{font-size:20px}}
@media (min-width:700px) and (min-height:700px){body.mort .wrap{max-width:680px}.mz{font-size:24px;gap:16px}.mz .hd{font-size:46px}.mz .hd.xl{font-size:60px}.mz .soft{font-size:23px}.mz button{font-size:26px;min-height:74px}.mz button.go{font-size:36px;min-height:92px}.mz .g button{font-size:23px}.mz .g button small{font-size:19px}.mz .word{font-size:34px}.mz .foot button{font-size:27px}#mzSheet .in{max-width:680px}#mzSheet .in{--w:72px}#mzSheet .ln button{font-size:25px;min-height:54px}#mzSheet .who b{font-size:17px}#mzSheet .who i{max-width:52px}}
/* Short phones: the pictures give way, so the buttons stay on the screen. */
@media (max-width:599px){.mz .g.nine i{aspect-ratio:auto;height:clamp(36px,calc((100vh - 484px)/3),106px);height:clamp(36px,calc((100dvh - 484px)/3),106px)}.mz .cards.pick.p3 .cd{width:min(44%,20.5vh)}.mz .cards.one .cd{width:min(66vw,37vh)}.mz .cards.out .cd{width:min(29%,10.4vh)}}
@media (max-width:599px) and (max-height:640px){.mz .g.nine i{height:clamp(36px,calc((100vh - 436px)/3),80px);height:clamp(36px,calc((100dvh - 436px)/3),80px)}}
@media (min-width:640px) and (max-height:640px) and (orientation:landscape){body.mort .wrap{max-width:none}.mz .g{grid-template-columns:repeat(6,1fr)}.mz .g.nine{grid-template-columns:repeat(9,1fr)}.mz .g i{aspect-ratio:1}.mz .cards.one .cd{width:auto;height:46vh}.mz .cards .cd{width:auto;height:30vh;max-width:none}.mz .cards.pick .cd{height:44vh;width:auto}.mz .cards.three .cd{height:36vh;width:auto}}
`;
  let ctx = null, X = null, tvKey = null, opened = "", loading = null, bound = false, ready = false, key = "", L = {}, lastKeySend = 0, sheet = "", hereAt = 0, hereT = 0, buzzed = "", drawnAt = 0, marks = { gid: "", m: {} };
  const $ = id => document.getElementById(id), esc = s => PR.esc(s), buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  function load() {
    if (loading) return loading; const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s); ["Alegreya+Sans:wght@500;700;800&family=IM+Fell+English&display=swap", "EB+Garamond:wght@500&display=swap&text=0123456789"].forEach(f => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=" + f; document.head.appendChild(l); });
    const one = f => new Promise((ok, no) => { const e = document.createElement("script"); e.src = f; e.onload = ok; e.onerror = () => { e.remove(); no(); }; document.head.appendChild(e); });
    return loading = FILES.reduce((p, f) => p.then(() => one(f)), Promise.resolve()).then(() => { ready = true; if (ctx) render(ctx); }).catch(() => { s.remove(); loading = null; setTimeout(() => ctx && load(), 2500); });
  }
  function render(c) {
    ctx = c; document.body.className = "mort"; load(); if (!bound) { bound = true; document.addEventListener("click", click); }
    if (!ready) { $("game").innerHTML = '<div class="mz"><div class="sp"></div><p class="hd">Shuffling the cards…</p><div class="sp"></div></div>'; key = ""; return; }
    const { S, me } = c, p = S.players.find(x => x.id === me.id), card = S.cards && S.cards[me.id];
    // The relay can report an old, dead link as lost just after this phone has come back on a new one. If the TV thinks we've gone, say we haven't.
    clearTimeout(hereT); if (p && !p.on) { if (Date.now() - hereAt > 1500) { hereAt = Date.now(); c.send({ t: "join", name: me.name }); } hereT = setTimeout(() => ctx && render(ctx), 2000); }
    // Hand the TV the key to lock this phone's cards with, until they start arriving.
    if (p && (!card || tvKey !== (S.tvKey || {}).x) && Date.now() - lastKeySend > 2000) { lastKeySend = Date.now(); tvKey = (S.tvKey || {}).x; PRSecret.keys(KEY).then(k => ctx && ctx.send({ t: "key", pub: k.pub })).catch(() => {}); }
    if (card && card !== opened && S.tvKey) PRSecret.open(KEY, S.tvKey, card).then(x => { if (!ctx || x.gid !== ctx.S.gid) return; opened = card; X = x; draw(); }).catch(() => { if (Date.now() - lastKeySend > 2000) tvKey = null; });
    if (X && X.gid !== S.gid) X = null; // last game's cards
    draw();
  }

  /* ---------- bits ---------- */
  const R = () => MortimerRules, M = () => MortimerMap, P = id => ctx.S.players.find(p => p.id === id) || { name: "Somebody", char: "rupert" }, nm = id => esc(P(id).name), N = c => esc(R().nameOf(c)), art = n => `background-image:url(${BASE}art/${n}.webp)`;
  const btn = (a, t, v, cls = "", more = "") => `<button type="button" data-a="${a}"${v != null ? ` data-v="${esc(v)}"` : ""} class="${cls}" ${more}>${t}</button>`, mid = (...a) => `<div class="sp"></div>${a.join("")}<div class="sp"></div>`;
  const cards = (l, cls = "") => `<div class="cards ${cls || (l.length > 6 ? "n4" : "")}">${l.map(c => `<div class="cd" role="img" aria-label="${N(c)}" style="${art("c-" + c)}"></div>`).join("")}</div>`;
  const thumb = c => { const r = R(); return r.WHO.includes(c) ? art("f-" + c) : r.WITH.includes(c) ? art("s-" + c) : art("s-" + c); };
  const isNo = c => !!X && (X.hand.includes(c) || c in X.seen || marks.m[c] === 1);
  const grid = (a, l, f, cls = "") => `<div class="g ${cls}">${l.map(c => { const o = f(c) || {}; return btn(a, `<i style="${thumb(c)}"></i>${N(c)}${o.t ? `<small>${o.t}</small>` : ""}`, c, `${isNo(c) ? "no " : ""}${o.cls || ""}`, o.more || ""); }).join("")}</div>`;
  const noteBtn = () => btn("notes", "My notes", null, "", 'style="width:100%"');
  const foot = () => { const { S, me } = ctx; return `<div class="foot">${noteBtn()}</div>${S.captain === me.id ? `<div class="cap2"><div class="r2">${btn("cap", "Pause", "pause")}${btn("cap", "Skip on", "next")}</div></div>` : ""}`; };
  const alone = () => `<div class="foot">${noteBtn()}</div>`;
  const said = d => `<p class="word"><b>${N(d.s)}</b>, in the <b>${N(d.r)}</b>, with the <b>${N(d.w)}</b></p>`;

  /* ---------- screens ---------- */
  function draw() {
    const { S, me } = ctx, p = S.players.find(x => x.id === me.id); if (L.gid !== S.gid || L.k !== S.k) { L = { gid: S.gid, k: S.k, sent: 0, step: "", s: null, w: null, r: null } }
    if (marks.gid !== S.gid) { let m = null; try { m = JSON.parse(localStorage.getItem(MARKS)); } catch (_) {} marks = m && m.gid === S.gid ? m : { gid: S.gid, m: {} }; }
    if (S.screen !== "game" && sheet) close(); if (sheet === "notes") notes(); else if (sheet === "asked") asked();
    const at = S.gid + S.k; if (S.screen === "game" && S.need === me.id && !S.paused && buzzed !== at) { buzzed = at; buzz([70, 60, 70]); }
    const h = view(S, p); if (h === key) return; key = h; $("who").textContent = p ? p.name : me.name; $("game").innerHTML = `<div class="mz">${h}</div>`; drawnAt = Date.now();
  }
  function view(S, p) {
    const isCap = S.captain === ctx.me.id, d = S.d || {}, id = ctx.me.id, r = R();
    if (!p) { if (S.screen === "lobby") return mid(S.full ? '<p class="hd">All six seats are taken</p><p class="soft">Team up with somebody, or watch on the TV.</p>' : '<p class="hd">Letting you in…</p>'); const l = S.players.filter(x => !x.on && !r.isBot(x.id)); return mid('<p class="hd">The game has started</p>', l.length ? "<p>Were you playing? Tap your name to carry on.</p>" : '<p class="soft">You can join the next one. Leave this page open.</p>', ...l.map(x => btn("claim", esc(x.name), x.id))); }
    if (S.screen === "lobby") {
      const n = S.players.length, bots = S.players.filter(x => r.isBot(x.id)).length;
      return `<p class="hd">Who will you be?</p><div class="g">${r.WHO.map(c => { const o = S.players.find(x => x.char === c), gone = o && o !== p && !r.isBot(o.id); return btn("char", `<i style="${art("f-" + c)}"></i>${N(c)}`, c, gone ? "gone" : "", `aria-pressed="${p.char === c}" ${gone ? "disabled" : ""}`); }).join("")}</div><p class="soft">${esc(M().SUSPECTS[p.char].who)}</p><div class="sp"></div>${isCap ? `<div class="cap2"><div class="bots">${btn("cap", "−", "unbot", "", bots ? "" : "disabled")}<span>${bots === 1 ? "1 bot" : `${bots || "No"} bots`}</span>${btn("cap", "+", "bot", "", n >= r.MAX ? "disabled" : "")}</div>${btn("cap", n < r.MIN ? `${r.MIN - n} more needed. Add a bot?` : "Start the game", "start", "go", n < r.MIN ? "disabled" : "")}</div>` : `<p>${nm(S.captain)} starts the game.</p>`}`;
    }
    if (S.screen === "final") { const t = d.truth; return mid(`<p class="hd xl">${d.win === id ? "You win!" : d.win ? `${nm(d.win)} wins!` : "The answer was"}</p>`, cards([t.who, t.where, t.with], "three")) + (isCap ? `<div class="cap2"><div class="r2">${btn("cap", "Play again", "again", "go")}${btn("cap", "Start page", "new")}</div></div>` : ""); }
    if (S.paused) return mid('<p class="hd xl">Paused</p>') + (isCap ? btn("cap", "Carry on", "resume", "go") : "") + (X ? alone() : "");
    if (!X) return mid('<p class="hd">Picking up your cards…</p>');
    const mine = S.need === id && !L.sent;
    if (mine && L.step.startsWith("acc")) return accuse();
    if (mine) switch (S.phase) {
      case "turn": return `<p class="hd xl">Your turn!</p><div class="sp"></div>${d.stay ? `<p class="soft">Somebody dragged you into the ${N(S.pieces[p.char])}.</p>${btn("act", "Stay here and ask", "stay", "go")}` : ""}${btn("act", "Roll the dice", "roll", "go big")}${d.secret ? btn("act", `Secret passage to the ${N(d.secret)}`, "secret", "go") : ""}<div class="sp"></div>${btn("step", "Make my accusation", "acc")}${foot()}`;
      case "move": { const seen = M().reach(S.pieces[p.char], a => r.WHO.some(c => c !== p.char && S.pieces[c] === a)), here = S.pieces[p.char], l = r.WHERE.filter(x => x !== here && seen[x]), any = l.some(x => seen[x].n <= d.n);
        return `<p class="hd">You rolled ${d.n}. Where to?</p><p class="soft">${any ? "You can get to the ones that glow. Or head for another." : "Too far for this turn. Pick one to head for."}</p>${grid("go", l, x => { const s = seen[x].n - d.n; return s <= 0 ? { cls: "lit", t: "Go in" } : { t: `${s} short` }; }, "nine")}<div class="sp"></div>${foot()}`; }
      case "ask": if (L.s && L.w) return mid('<p class="hd">Ask everybody?</p>', cards([L.s, d.r, L.w], "three"), said({ s: L.s, w: L.w, r: d.r })) + btn("ask", "Ask it", null, "go") + btn("back", "Change it") + alone();
        return L.s ? `<p class="hd">What with?</p><p class="soft">${N(L.s)}, in the ${N(d.r)}…</p>${grid("w", r.WITH, () => 0, "w")}<p class="soft">✕ means you know it isn’t that one.</p><div class="sp"></div>${btn("back", "Back")}${alone()}` : `<p class="hd">You’re in the ${N(d.r)}. Who did it?</p>${grid("s", r.WHO, () => 0)}<p class="soft">✕ means you know it isn’t them.</p><div class="sp"></div>${foot()}`;
      case "answer": { const l = X.can || []; return mid(`<p class="hd">${l.length > 1 ? `Pick a card to show ${nm(d.who)}` : `Show ${nm(d.who)} this card`}</p>`, `<div class="cards pick p${l.length}">${l.map(c => btn("show", "", c, "cd", `style="${art("c-" + c)}" aria-label="${N(c)}"`)).join("")}</div>`, '<p class="soft">Tap it. Only they will see it.</p>') + alone(); }
      case "shown": if (!X.show) return mid("<p>Turning the card over…</p>"); return mid(`<p class="hd">${nm(X.show.from)} shows you</p>`, cards([X.show.card], "one"), '<p class="soft">It’s ticked off in your notes.</p>') + btn("act", "Got it", "ok", "go") + alone();
      case "end": { const L2 = S.log[S.log.length - 1], none = L2 && L2.who === id && !L2.from && !L2.wrong && L2.r === S.pieces[p.char]; return mid(`<p class="hd">${none ? "Nobody had any of them!" : "Anything else?"}</p>`, none ? "<p>If you don’t hold them yourself, that’s your answer.</p>" : "") + btn("act", "End my turn", "done", "go") + btn("step", "Make my accusation", "acc") + foot(); }
    }
    // Waiting: your own cards, and what's going on.
    const turn = S.turn === id, busy = { deal: "Your cards", first: "Your cards" }[S.phase] || (turn ? { walk: "Off you go", rolling: "Rolling…", accused: "Holding your breath?", none: "Nobody can show you one!", wrong: "Wrong!", right: "You got it!" }[S.phase] || "Watch the TV" : S.phase === "answer" && d.at !== id ? `${nm(d.at)} has a card to show` : `${nm(S.turn)}’s turn`);
    if (p.out && X.truth) return `<p class="hd">You’re out</p><p class="soft">Here’s what really happened. Tell nobody.</p>${cards([X.truth.who, X.truth.where, X.truth.with], "out")}<div class="sp"></div><p>You still have to show your cards.</p>${cards(X.hand, "out")}<div class="sp"></div>${foot()}`;
    return `<p class="hd">${busy}</p>${/^Your/.test(busy) ? "" : '<p class="soft">Your cards</p>'}<div class="sp"></div>${cards(X.hand)}<p class="soft">None of these did it.</p><div class="sp"></div>${foot()}`;
  }
  function accuse() {
    const r = R(), f = { acc: ["Who did it?", r.WHO, "as", ""], acc2: ["Where?", r.WHERE, "ar", "nine"], acc3: ["What with?", r.WITH, "aw", "w"] }[L.step];
    if (!f) return mid('<p class="hd">Are you certain?</p>', cards([L.s, L.r, L.w], "three"), said(L), "<p>You only get one go. If you’re wrong, you’re out.</p>") + btn("accuse", "Accuse them!", null, "go") + btn("step", "No, go back", "") + alone();
    return `<p class="hd">Your accusation. ${f[0]}</p>${grid(f[2], f[1], () => 0, f[3])}<div class="sp"></div>${btn("step", "No, go back", "")}${alone()}`;
  }

  /* ---------- notes ---------- */
  function open(kind) { let e = $("mzSheet"); if (!e) { e = document.createElement("div"); e.id = "mzSheet"; document.body.appendChild(e); } sheet = kind; return e; }
  function close() { const e = $("mzSheet"); if (e) e.remove(); sheet = ""; }
  function fill(e, h) { if (e._h !== h) { e._h = h; const old = e.firstChild, y = old ? old.scrollTop : 0, same = e._k === sheet; e._k = sheet; e.innerHTML = h; if (same) e.firstChild.scrollTop = y; } }
  // The tick sheet: a row for every card, a column for everybody else. What this phone has really seen fills itself in and can't be changed;
  // every other box, and the name of the card, is the player's own to mark. A column goes by character, so it survives a change of phone.
  const CELL = { 1: ["y", "✓", "has it"], 2: ["n", "✕", "hasn’t got it"], 3: ["q", "?", "might have it"] };
  function notes() {
    if (!X) return; const r = R(), { S, me } = ctx, others = S.players.filter(p => p.id !== me.id);
    const line = c => { const mine = X.hand.includes(c), by = X.seen[c], m = marks.m[c], no = mine || by || m === 1;
      return `<div class="ln${no ? " x" : m === 2 ? " maybe" : ""}"><button type="button" class="nm" data-n="${c}"><div><span>${N(c)}</span>${mine ? "<small>yours</small>" : ""}</div></button>${others.map(p => { const fix = by === p.id, v = fix ? 1 : marks.m[c + "|" + p.char], o = CELL[v]; return mine ? "<i></i>" : `<button type="button" class="ce ${o ? o[0] : ""}${fix ? " fix" : ""}" data-n="${c}|${p.char}" aria-label="${N(c)}, ${esc(p.name)}${o ? ": " + o[2] : ""}">${o ? o[1] : ""}</button>`; }).join("")}</div>`; }, left = l => l.filter(c => !isNo(c)).length;
    const part = (t, l) => `<h3>${t} <small style="font:500 16px 'Alegreya Sans',system-ui;color:#7d6235">${left(l)} left</small></h3>${l.map(line).join("")}`;
    fill(open("notes"), `<div class="in" style="--n:${others.length}"><h2>My notes</h2><p>Cards you’re shown tick themselves. Tap a box to mark it ✓, ✕ or ?. Tap a card’s name to cross it off.</p><div class="who"><span>Who has it?</span>${others.map(p => `<b><i style="${art("f-" + p.char)};--col:${M().SUSPECTS[p.char].col}"></i>${esc(p.name.replace(/ Bot$/, ""))}</b>`).join("")}</div>${part("Who?", r.WHO)}${part("What with?", r.WITH)}${part("Where?", r.WHERE)}</div>${bar("asked", "What’s been asked")}`);
  }
  // Notes stay open when it's your turn, so nobody loses their place, but the button says so.
  const bar = (to, t) => `<div class="btm"><button type="button" data-s="${to}">${t}</button><button type="button" class="go" data-s="close">${ctx.S.need === ctx.me.id && !ctx.S.paused ? "You’re needed!" : "Close"}</button></div>`;
  function asked() {
    const l = ctx.S.log.slice().reverse(); fill(open("asked"), `<div class="in"><h2>What’s been asked</h2>${l.length ? l.map(x => `<div class="asked" style="--col:${M().SUSPECTS[P(x.who).char].col}"><b>${x.who === ctx.me.id ? "You" : nm(x.who)}</b> ${x.wrong ? "wrongly accused" : "asked"}: ${N(x.s)}, ${N(x.r)}, ${N(x.w)}.${x.wrong ? "" : ` ${x.no.length ? x.no.map(i => i === ctx.me.id ? "You" : nm(i)).join(", ").replace(/, ([^,]*)$/, " and $1") + " had nothing. " : ""}${x.from ? `<b>${x.from === ctx.me.id ? "You" : nm(x.from)}</b> showed a card.` : x.no.length === ctx.S.players.length - 1 ? "<b>Nobody could show one.</b>" : ""}`}</div>`).join("") : "<p>Nothing yet.</p>"}</div>${bar("notes", "My notes")}`);
  }

  /* ---------- taps ---------- */
  function click(e) {
    if (!ctx || document.body.className !== "mort") return; const t = e.target;
    const s = t.closest("#mzSheet [data-s]"); if (s) { const v = s.dataset.s; if (v === "close") close(); else { sheet = v; v === "notes" ? notes() : asked(); } return; }
    const n = t.closest("#mzSheet [data-n]"); if (n) { const c = n.dataset.n, [card, char] = c.split("|"); if (X.hand.includes(card) || (char ? P(X.seen[card]).char === char && card in X.seen : card in X.seen)) return; marks.m[c] = ((marks.m[c] || 0) + 1) % (char ? 4 : 3); try { localStorage.setItem(MARKS, JSON.stringify(marks)); } catch (_) {} buzz(15); draw(); return; }
    const b = t.closest(".mz [data-a]"); if (!b || b.disabled || (ctx.S.screen === "game" && Date.now() - drawnAt < 350)) return; /* a double tap must not press whatever the next screen has in the same place */ const a = b.dataset.a, v = b.dataset.v, S = ctx.S;
    const act = o => { if (L.sent) return; const k = S.k, gid = S.gid; L.sent = 1; ctx.send(Object.assign({ t: "act", k, gid }, o)); buzz(25); draw(); setTimeout(() => { if (ctx && L.sent && L.k === k && L.gid === gid) { L.sent = 0; draw(); } }, 4000); }; // still here after four seconds: it was lost, so let them tap again
    switch (a) {
      case "char": ctx.send({ t: "char", c: v }); break; case "claim": ctx.send({ t: "claim", pid: v, name: ctx.me.name }); break; case "cap": ctx.send({ t: "cap", a: v }); break; case "notes": notes(); break;
      case "act": act({ a: v }); break; case "go": act({ a: "go", to: v }); break; case "show": act({ a: "show", c: v }); break;
      case "s": L.s = v; draw(); break; case "w": L.w = v; draw(); break; case "back": if (L.w) L.w = null; else L.s = null; draw(); break; case "ask": act({ a: "ask", s: L.s, w: L.w }); break;
      case "step": L.step = v; L.s = L.r = L.w = null; draw(); break; case "as": L.s = v; L.step = "acc2"; draw(); break; case "ar": L.r = v; L.step = "acc3"; draw(); break; case "aw": L.w = v; L.step = "acc4"; draw(); break;
      case "accuse": act({ a: "accuse", s: L.s, w: L.w, r: L.r }); break;
    }
  }
  function reset() { ctx = null; X = null; key = ""; opened = ""; tvKey = null; L = {}; clearTimeout(hereT); close(); }
  return { render, reset, get X() { return X; } };
})();
