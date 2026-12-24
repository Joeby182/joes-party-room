// Funfair phone screens. Loaded by play/index.html, which calls Funfair.render(ctx) every time the TV sends new state.
// One job per screen: roll, choose, get ready, or play. The mini-games themselves run here, on the phone, with engine.js.
window.Funfair = (function () {
  const BASE = new URL("./", document.currentScript.src).href, ROOT = new URL("../../", BASE).href;
  const css = `
body.fair{background:#8fd4f7 linear-gradient(#5fbdf2,#c9ecfb 55%,#8bd46a 55.2%,#5fbf4a) fixed;color:#1d2a6b;font-family:"Baloo 2",Fredoka,system-ui,sans-serif}
body.fair .wrap{padding:12px 16px 14px;gap:10px}
body.fair .top,body.fair .status{color:#1d2a6b}body.fair .who{font-size:20px}body.fair .status{font-size:14px;font-weight:700}
body.fair #leaveBtn{background:#fff6e0;border:3px solid #1d2a6b;color:#1d2a6b;font-weight:800}body.fair #leaveBtn.armed{background:#e2342d;color:#fff}
body.fair.space{background:#4a22b8 linear-gradient(#2a1272,#5b2cc9 45%,#c2459e) fixed}body.fair.space .top,body.fair.space .status,body.fair.space .ff>p,body.fair.space .ff .bots{color:#fff}body.fair.space #leaveBtn{color:#1d2a6b}body.fair.space #leaveBtn.armed{color:#fff}body.fair.space .ff .cap{border-color:rgba(255,255,255,.4)}body.fair.space .ff p.hint.now{color:#1d2a6b}
.ff{display:flex;flex-direction:column;gap:10px;flex:1;text-align:center}
.ff>*{flex-shrink:0}.ff .sp{flex:1}.ff p{margin:0;font-weight:700;font-size:19px;line-height:1.2}
.ff .hd{font:400 30px/1.05 Chango,"Arial Black",system-ui;color:#fff;-webkit-text-stroke:7px #1d2a6b;paint-order:stroke fill;margin:0;overflow-wrap:anywhere}
.ff .hd.xl{font-size:42px;-webkit-text-stroke-width:9px}
.ff .box{background:#fff6e0;border:4px solid #1d2a6b;border-radius:22px;padding:12px 14px;box-shadow:0 6px 0 rgba(29,42,107,.5);display:grid;gap:8px}
.ff button{font:800 19px/1.15 "Baloo 2",system-ui;color:#1d2a6b;background:#fff;border:4px solid #1d2a6b;border-radius:18px;min-height:54px;padding:8px 12px;box-shadow:0 5px 0 #1d2a6b;touch-action:manipulation;cursor:pointer}
.ff button:active{transform:translateY(4px);box-shadow:0 1px 0 #1d2a6b}.ff button:disabled{opacity:.45}
.ff button.go{background:#e2342d;color:#fff;font:400 26px/1.1 Chango,system-ui;min-height:68px}
.ff button.no{background:#fff6e0}
.ff .chars{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.ff .chars button{padding:2px 0 4px;font-size:15px;min-height:0;border-width:3px;border-radius:16px;background:#fff;line-height:1}.ff .chars img{width:100%;display:block;aspect-ratio:1;object-fit:contain}@media(max-height:620px){.ff .chars img{height:min(7.8vh,18vw);aspect-ratio:auto}.ff .cap.lob~button.go,.ff .cap.lob button.go{min-height:56px}.ff .cap.lob.lob{gap:5px;padding-top:5px}.ff .cap.lob.lob .r button{font-size:15px;line-height:1.05;padding-left:4px;padding-right:4px}}
.ff .tabs{display:grid;grid-template-columns:1fr 1fr 1.25fr;gap:7px}.ff .tabs button.ez{font-size:15px;line-height:1.05;border-style:dashed;padding:1px 2px}.ff .tabs button.ez[aria-pressed=true]{background:#3fae49;border-style:solid}.ff .tabs button{min-height:36px;padding:1px 8px;font-size:17px;border-width:3px}.ff .cap.lob{gap:7px;padding-top:7px}.ff .cap.lob .bots button,.ff .cap.lob .r button{min-height:40px;padding-top:2px;padding-bottom:2px}.ff .tabs button[aria-pressed=true]{background:#1d2a6b;color:#fff}
.ff .chars button[aria-pressed=true]{background:#ffc42e}.ff .chars button.gone{filter:grayscale(1);opacity:.4}
.ff .me{align-self:center;width:min(56vw,28vh,240px);aspect-ratio:1;object-fit:contain;animation:ffb 2.4s ease-in-out infinite;transform-origin:50% 92%}
@keyframes ffb{50%{transform:scale(1.025,.965)}}
.ff .me.sm{width:min(30vw,15vh,130px)}.ff .rows.tight{gap:4px}.ff .rows.tight div{padding:0 12px}.ff .rows.tight img.f{height:28px}@media(max-height:600px){.ff .me.sm{width:min(22vw,11vh)}.ff .rows.tight{gap:3px}.ff .rows.tight div{font-size:16px;padding:0 10px}.ff .rows.tight img.f{height:23px}}
.ff .purse{display:flex;justify-content:center;gap:10px}.ff .purse span{display:inline-flex;align-items:center;gap:6px;background:#fff6e0;border:3px solid #1d2a6b;border-radius:30px;padding:2px 14px;font:400 23px/1.4 Chango,system-ui}.ff .purse img{height:26px}
.ff .dice{display:flex;gap:16px;justify-content:center;flex:1 1 auto;align-items:center;min-height:150px;max-height:340px}
.ff button.die{flex:0 1 auto;width:min(56vw,30vh,250px);aspect-ratio:1;font:400 min(30vw,16vh,130px)/1 Chango,system-ui;border-radius:24%;border-width:7px;background:linear-gradient(#fff,#ffe2b0);box-shadow:0 12px 0 #1d2a6b;padding:0;opacity:1}
.ff .two2 button.die{width:min(41vw,27vh,200px);font-size:min(22vw,14vh,100px)}.ff button.die.b{background:linear-gradient(#ffe07a,#ffb60f)}
.ff button.die.st{transform:translateY(10px);box-shadow:0 2px 0 #1d2a6b;background:#3fae49;color:#fff}
.ff .items{display:grid;gap:8px}.ff .items button{display:grid;grid-template-columns:46px 1fr auto;gap:10px;align-items:center;text-align:left;padding:5px 12px 5px 8px;font-size:18px;line-height:1.1;min-height:58px;border-width:3px}
.ff .items img{width:46px;height:42px;object-fit:contain}.ff .items small{display:block;font-size:14.5px;font-weight:700;opacity:.85;line-height:1.15}.ff .items em{font:400 21px/1 Chango,system-ui;display:flex;align-items:center;gap:4px}.ff .items button[data-item] em{background:#e2342d;color:#fff;border-radius:12px;padding:8px 10px;font-size:17px}.ff .items em img{width:22px;height:22px}
.ff .items div.it{display:grid;grid-template-columns:40px 1fr;gap:10px;align-items:center;text-align:left;background:#fff6e0;border:3px solid #1d2a6b;border-radius:16px;padding:4px 10px;font-weight:800;font-size:17px;line-height:1.1}.ff .items div.it img{width:38px;height:36px}
.ff .who2{display:grid;gap:9px}.ff .who2 button{display:flex;align-items:center;gap:12px;font-size:23px;padding:2px 14px 2px 8px;min-height:66px}.ff .who2 img.f{width:58px;height:58px}.ff .who2 span{flex:1;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ff .who2 em{font:400 17px/1 Chango,system-ui;display:flex;gap:4px;align-items:center}.ff .who2 em img{height:20px}
.ff .nums{display:grid;grid-template-columns:repeat(5,1fr);gap:9px}.ff .nums button{font:400 27px/1 Chango,system-ui;min-height:64px;padding:0}.ff .nums .hit{background:#ffc42e}
.ff .ways{display:grid;grid-template-columns:1fr 1fr;gap:12px;flex:1;max-height:340px;min-height:180px}.ff .ways button{color:#fff;font-size:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px}.ff .ways svg{width:min(26vw,15vh);height:auto}.ff .ways b{font:400 22px/1.05 Chango,system-ui}.ff .ways em{font-style:normal;font-weight:800;font-size:23px;line-height:1.1}.ff .ways small{display:block;font-size:16px}.ff .ways i{display:block;height:48px}.ff .ways i img{height:100%}
.ff .clk{align-self:center;display:grid;place-items:center;width:92px;height:92px;border-radius:50%;border:5px solid #1d2a6b;background:#ffc42e;font:400 44px/1 Chango,system-ui}.ff .clk.low{background:#e2342d;color:#fff;animation:ffClk 1s infinite}@keyframes ffClk{0%{transform:scale(1.12)}40%{transform:none}}.ff .clk.s{width:58px;height:58px;font-size:27px;border-width:4px}.ff .clk.t{position:fixed;top:4px;right:94px;width:40px;height:40px;font-size:20px;border-width:3px;z-index:5}.ff .clk.off{display:none}
.ff .im{align-self:center;justify-self:center;height:min(20vh,150px);max-width:70%;object-fit:contain}
.ff .im.l{display:inline-block;aspect-ratio:1;background:0 0/auto 100% no-repeat}
.ff p.hint{font-size:16px;line-height:1.15}.ff p.hint.now{animation:ffHint .9s;background:#ffc42e;border-radius:12px}@keyframes ffHint{0%,60%{transform:none}10%,30%,50%{transform:translateX(-7px)}20%,40%{transform:translateX(7px)}}
.ff .cap{border-top:3px dashed rgba(29,42,107,.35);padding-top:9px;display:grid;gap:8px}.ff .cap .r{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ff .bots{display:grid;grid-template-columns:62px 1fr 62px;align-items:center;text-align:center;font-weight:800;font-size:20px;color:#1d2a6b}.ff .cap .bots button{font:400 28px/1 Chango,system-ui;min-height:48px;padding:0}.ff .cap .r3{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}.ff .cap button{min-height:50px;font-size:17px;border-width:3px}.ff .cap button.go{font-size:23px;min-height:62px}.ff .cap button[aria-pressed=true]{background:#ffc42e}.ff .cap small{font-weight:700;display:block;font-size:13px}
.ff .rows{display:grid;gap:6px}.ff .rows div{display:flex;align-items:center;gap:10px;background:#fff6e0;border:3px solid #1d2a6b;border-radius:14px;padding:2px 12px;font-weight:800;font-size:18px}.ff .rows span{flex:1;text-align:left}.ff .rows .mine{background:#ffc42e}.ff .rows img{height:22px}.ff .rows img.f{height:38px}
#ffPlay{position:fixed;inset:0;padding:0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);z-index:60;background:#1d2a6b;touch-action:none;display:grid;justify-content:center;align-content:safe center;-webkit-user-select:none;user-select:none}#ffPlay canvas{display:block;touch-action:none}
@media (max-width:350px){.ff .cap .r3 button{font-size:14.5px;padding:6px 2px}}
@media (max-height:600px){.ff .box .im{height:14vh}.ff .clk.s{width:48px;height:48px;font-size:22px}}
@media (max-height:640px){.ff .me{width:min(46vw,22vh)}.ff .items div.it small{font-size:13.5px}body.fair .wrap{padding:8px 12px 10px;gap:7px}.ff{gap:8px}.ff .hd{font-size:25px}.ff .hd.xl{font-size:34px}.ff p{font-size:17px}.ff button.go{min-height:58px;font-size:23px}.ff .dice{min-height:120px}.ff .items button{min-height:50px}.ff .dice.lo{min-height:84px}.ff .lo:not(.two2) button.die{width:min(44vw,25vh);font-size:min(24vw,13vh)}.ff .items button small{font-size:13px}.ff .items button{padding-top:3px;padding-bottom:3px}.ff .nums button{min-height:54px}.ff .who2 button{min-height:54px;font-size:20px}.ff .who2 img.f{width:46px;height:46px}.ff .chars{gap:6px}.ff .chars img{width:74%;margin:0 auto}.ff .cap button{min-height:46px}.ff .cap button.go{min-height:52px}}
`;
  const FILES = ["live/audio.js", "games/funfair/engine.js", "games/funfair/minis/1-stalls.js", "games/funfair/minis/2-tents.js", "games/funfair/minis/3-rides.js", "games/funfair/minis/4-big-top.js", "games/funfair/minis/5-late-arrivals.js", "games/funfair/minis/6-pass-the-pump.js", "games/funfair/minis/7-space.js", "games/funfair/minis/8-space-tv.js", "games/funfair/minis/9-galaxy-shows.js", "games/funfair/rules.js", "games/funfair/themes.js"];
  let ctx = null, key = "", loading = null, bound = false, endArmed = false, spin = null, face = [], stopped = [], sent = "", play = null, sure = 0, late = 0, deaf = 0, wasPh = "", turnKey = "", ticked = "", wantTab = null, onMap = "", gid = "", tab = -1; // tab: which eight characters are showing, the fair's (0) or space's (1)
  const $ = id => document.getElementById(id), esc = s => PR.esc(s), buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  const img = (n, cls = "") => `<img ${cls ? `class="${cls}" ` : ""}src="${BASE}art/${n}.webp" alt="">`, plural = (n, one) => `${n} ${n === 1 ? one : one + "s"}`, ord = n => n + (["th", "st", "nd", "rd"][n > 3 ? 0 : n] || "th");

  // The engine and the mini-games are only fetched by phones that join this game.
  function load() {
    if (loading) return loading;
    const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s); const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Chango&family=Baloo+2:wght@600;700;800&display=swap"; document.head.appendChild(l);
    const one = f => new Promise((ok, no) => { const e = document.createElement("script"); e.src = ROOT + f; e.onload = ok; e.onerror = () => { e.remove(); no(); }; document.head.appendChild(e); });
    return loading = FILES.reduce((p, f) => p.then(() => f.includes("audio") && window.PartyAudio ? 0 : one(f)), Promise.resolve()).then(() => { if (ctx) { key = ""; draw(); } }).catch(() => { loading = null; setTimeout(() => ctx && load(), 2500); });
  }

  function render(c) {
    ctx = c; const space = c.S.map === "galaxy"; document.body.className = space ? "fair space" : "fair"; load(); if (!bound) { bound = true; $("game").addEventListener("click", click); $("game").addEventListener("pointerdown", down); }
    if (!window.FairRules || !FairRules.dress) { $("game").innerHTML = '<div class="ff"><div class="sp"></div><p class="hd">Getting ready…</p><div class="sp"></div></div>'; key = ""; return; }
    draw();
  }
  function draw() {
    if (onMap !== ctx.S.map) { const theme = ctx.S.map === "galaxy" ? "space" : ""; onMap = ctx.S.map; Fair.dress(theme); FairRules.dress(theme); key = ""; } // the words and mini-games of the map being played
    const { S, me } = ctx, p = S.players.find(x => x.id === me.id), mine = S.turn === me.id && S.screen === "game";
    if (gid !== S.gid) { gid = S.gid; if (play) end(); late = 0; sent = ""; stopped = []; turnKey = ticked = ""; endArmed = false; } // the counting starts again in every new game
    if (!S.paused) { /* a second tap is only good for this screen */ }
    mini(S, p);
    const mg = S.mg, k = JSON.stringify([S.screen, S.phase, S.k, S.paused, S.captain, endArmed, S.players.map(x => [x.id, x.name, x.char, x.on, x.easy, x.tokens, x.tickets, x.items]), mg && [mg.id, mg.ready, mg.done, mg.duel], S.len, S.map, tab, sent, S.full, sure]);
    if (k === key) return; key = k; if (wasPh !== S.phase) { wasPh = S.phase; deaf = Math.max(deaf, Date.now() + 250); } const now = S.k + S.phase; if (mine && S.phase === "turn" && turnKey !== now && !S.paused) { turnKey = now; buzz([80, 60, 80]); Fair.fx("ff-bell"); }
    if (S.phase === "mghow" && mg && mg.duel && p && !mg.who.includes(p.id) && !mg.duel.backs[p.id] && turnKey !== now && !S.paused) { turnKey = now; buzz([80, 60, 80]); Fair.fx("ff-bell"); } // time to pick a winner
    $("who").textContent = p ? p.name : me.name; const h = view(S, p, mine); clearInterval(spin); spin = null; $("game").innerHTML = `<div class="ff">${h}${mine && p && !S.paused && CHOOSING.includes(S.phase) && sent !== S.k + S.phase ? '<div class="clk t off" id="clk" role="timer"></div>' : ""}</div>`; if ($("die0")) dice(S); if ($("clk")) { clock(); spin = setInterval(clock, 200); }
  }
  // Time left before a mini-game starts, or for the last ten seconds of your turn (then it's played for you). Anybody it is waiting for gets a tick and a buzz for each of the last five.
  const CHOOSING = ["turn", "target", "pickn", "fork", "stall", "versus"];
  function clock() {
    const el = $("clk"), { S, me } = ctx; if (!el) return; const n = Math.max(0, Math.ceil((S.rem - (Date.now() - ctx.gotAt)) / 1000)); el.textContent = n; el.classList.toggle("low", n <= 5); el.classList.toggle("off", S.phase !== "mghow" && n > 10); const waiting = S.phase !== "mghow" || (S.mg.who.includes(me.id) ? !S.mg.ready[me.id] : S.mg.duel && !S.mg.duel.backs[me.id]);
    const now = S.k + "/" + n; if (n && n <= 5 && ticked !== now && waiting) { ticked = now; Fair.fx("tick"); buzz(40); }
  }

  /* ---------- the mini-game itself ---------- */
  function mini(S, p) {
    const g = S.mg, i = g ? g.who.indexOf(ctx.me.id) : -1; if (g && i >= 0 && ["mgpick", "duel", "mghow"].includes(S.phase)) crew(S, g, i);
    const on = p && g && i >= 0 && S.phase === "mg" && !S.paused && !g.done.includes(p.id) && !(play && play.m === g.m && play.over);
    if (play && (S.phase !== "mg" || !g || g.m !== play.m)) { if (play.over && !play.gone) play.gone = 1; end(); }
    if (S.paused && play && !play.over) return end(true);
    // A phone that comes to a group game late would hold everyone up, so it sits this one out and the TV plays that seat.
    if (on && !play && Fair.byId[g.id].group && late !== g.m && (g.tab || S.total - S.rem > 6000)) late = g.m;
    if (on && !play && late !== g.m) start(S, g, i);
    if (play && wantTab && g && g.tab && g.tab.r >= wantTab.r) { const w = wantTab; wantTab = null; w.cb(g.who.map((_, s) => g.tab.r === w.r && g.tab.all[s] != null ? g.tab.all[s] : w.bots[s] != null ? w.bots[s] : w.v)); }
  }
  // Everyone in the game, this phone's player first, then round the seats.
  function crew(S, g, i) {
    const n = g.who.length, d = Fair.byId[g.id]; if (!d) return []; const l = g.who.map((_, k) => S.players.find(x => x.id === g.who[(i + k) % n]) || { name: "Gone", char: "duck" }).map((q, k) => ({ name: q.name, char: q.char, col: (Fair.CHARS[q.char] || {}).col, bot: k ? 1 : 0 }));
    if (crew.got !== g.id + g.seed) { crew.got = g.id + g.seed; Fair.ready(d, l); } return l;
  }
  async function start(S, g, i) {
    const d = Fair.byId[g.id], l = crew(S, g, i), me = play = { m: g.m, over: false }, n = l.length, send = ctx.send; if (!d) return;
    const el = document.createElement("div"); el.id = "ffPlay"; el.innerHTML = "<canvas></canvas>"; document.body.appendChild(el); me.el = el; el.addEventListener("pointerdown", () => Fair.unlock()); if (document.activeElement) document.activeElement.blur(); if (window.ResizeObserver) new ResizeObserver(size).observe(el); size(); await Fair.ready(d, l); if (play !== me) return;
    let said, saidAt = 0; const beat = end => { if ((!me.over || end) && ctx) send({ t: "live", m: g.m, v: me.run ? me.run.g ? me.run.g.score : 0 : 0, tp: tape ? tape.more(end === true) : undefined }); }; me.beat = setInterval(() => beat(), d.tv ? 500 : 1000);
    // For the TV to show what's going on: what has happened since last time goes along with the score. See engine.js and watch.js.
    const tape = d.tv ? { r: Math.random().toString(36).slice(2, 8), more(end) { const q = me.run && me.run.take(); if (!q && !end) return; const o = Object.assign({ r: this.r }, q); if (q && !q.n) Object.assign(o, me.run.first, { i, c: l.map(x => [x.name, x.char]) }); if (end) o.end = 1; return o; } } : null;
    const net = { table(r, v, bots, cb) { wantTab = { r, v, bots, cb }; send({ t: "tab", m: g.m, r, v, b: bots }); if (ctx) mini(ctx.S, ctx.S.players.find(x => x.id === ctx.me.id)); }, share(v) { const j = JSON.stringify(v), t = Date.now(); if (j === said || t - saidAt < 250) return; said = j; saidAt = t; send({ t: "live", m: g.m, v: me.run && me.run.g ? me.run.g.score : 0, s: v }); }, heard: s => { const q = ctx && ctx.S.mg; return q && q.says ? q.says[s] : null; } };
    me.run = Fair.run(el.firstChild, d, { players: l, seed: g.seed, seat: i, music: false, tape: d.tv, pace: !d.group && (S.players.find(x => x.id === g.who[i]) || {}).easy ? FairRules.EASY.pace : 1, net: d.group ? net : undefined, safeTop: 0, onDone(r) {
      if (me.over) return; beat(true); me.over = true; me.score = r.score; clearInterval(me.beat); const all = d.group && r.scores ? g.who.map((_, s) => r.scores[(s - i + n) % n]) : undefined, go = () => { if (play === me && ctx) { send({ t: "done", m: g.m, v: r.score, all }); setTimeout(() => { if (play === me && ctx && ctx.S.phase === "mg" && !ctx.S.mg.done.includes(ctx.me.id)) go(); }, 2500); } }; go();
      setTimeout(() => { if (me.run) me.run.stop(); if (me.el) me.el.remove(); me.el = me.run = null; key = ""; deaf = Date.now() + 1000; if (ctx) draw(); }, 1100);
    } });
  }
  function end(again) { const p = play; if (!p) return; clearInterval(p.beat); wantTab = null; if (p.run) p.run.stop(); if (p.el) { p.el.remove(); deaf = Date.now() + 1000; } play = null; key = ""; }
  // Fit the part of the screen you can really see. The box is pinned to that, so it is measured rather than trusting innerHeight, which
  // on Android tablets can include what's behind the browser's bars. Its padding keeps clear of the tablet's own buttons.
  function size() {
    const el = $("ffPlay"); if (!el) return; const q = getComputedStyle(el), v = visualViewport, room = (a, b, c) => Math.min(a, b || a, v && v.scale === 1 ? c : a);
    const w = room(el.clientWidth, innerWidth, v && v.width) - parseFloat(q.paddingLeft) - parseFloat(q.paddingRight), h = room(el.clientHeight, innerHeight, v && v.height) - parseFloat(q.paddingTop) - parseFloat(q.paddingBottom), cw = Math.min(w, h * .66), c = el.firstChild;
    const W = cw + "px", H = Math.min(h, cw * 2.3) + "px"; if (c.style.width === W && c.style.height === H) return; c.style.width = W; c.style.height = H; if (play && play.run && play.run.size) play.run.size();
  }
  addEventListener("resize", size); if (window.visualViewport) visualViewport.addEventListener("resize", size);

  /* ---------- the screens ---------- */
  const arrow = '<svg viewBox="0 0 100 100"><path d="M10 34h42V10l40 40-40 40V66H10z" fill="#fff" stroke="#1d2a6b" stroke-width="7" stroke-linejoin="round"/></svg>';
  const btn = (a, t, cls = "") => `<button type="button" data-cap="${a}" class="${cls}">${t}</button>`;
  const purse = p => `<div class="purse"><span>${img("ticket")}${p.tickets}</span><span>${img("token")}${p.tokens}</span></div>`;
  const face1 = (p, pose = "idle") => img(`c-${p.char}-${pose}`, "me"), mid = (...a) => `<div class="sp"></div>${a.join("")}<div class="sp"></div>`;
  const mineNow = t => t.replace("still has", "still have").replace("their pocket", "your pocket").replace(/^is simply/, "are simply").replace(/^was a joy/, "were a joy"); // "is lovely" to "you are lovely"
  const people = (S, l, act, extra) => `<div class="who2">${l.map(q => `<button type="button" data-${act}="${esc(q.id)}">${img(`c-${q.char}-idle`, "f")}<span>${esc(q.name)}</span>${extra ? extra(q) : ""}</button>`).join("")}</div>`;
  const riches = q => `<em>${q.tickets}${img("ticket")} ${q.tokens}${img("token")}</em>`;
  const icon = d => { const n = d.menuIcon || d.icon, m = /-(pole|walk|bw|cheer)$/.test(n); return m ? `<span class="im l" style="background-image:url(${BASE}art/${n}.webp)"></span>` : img(n, "im"); };

  function view(S, p, mine) {
    const R = FairRules, W = R.WORDS, isCap = S.captain === ctx.me.id, cap = (h, c = "") => isCap ? `<div class="cap ${c}">${h}</div>` : "", d = S.d || {}, by = id => S.players.find(x => x.id === id);
    if (!p) {
      if (S.screen !== "game") return mid(S.full ? `<p class="hd">${W.full}</p><p>6 players at a time. You can join in next time.</p>` : '<p class="hd">Joining…</p>');
      const off = S.players.filter(x => !x.on && !R.isBot(x.id)), bots = S.full ? S.players.filter(x => R.isBot(x.id)) : []; return `<p class="hd">${W.isOpen}</p>${off.length ? `<p>Were you already playing? Tap your name.</p>${people(S, off, "iam")}` : ""}${bots.length ? `<p>All 6 places are taken, but you can take over from a bot.</p>${people(S, bots, "iam", riches)}` : ""}<div class="sp"></div>${S.full ? (bots.length ? "" : "<p>All 6 places are taken.</p>") : '<button type="button" class="go" data-new="1">I\'m new, let me in</button>'}`;
    }
    if (S.screen === "lobby") {
      const all = Object.entries(Fair.CHARS), half = tab < 0 ? +(all.findIndex(([k]) => k === p.char) > 7) : tab, n = S.players.length, L = R.LENGTHS, bots = S.players.filter(x => R.isBot(x.id)).length; return `<p class="hd">Who will you be?</p><div class="tabs">${["Funfair", "Space"].map((t, i) => `<button type="button" data-tab="${i}" aria-pressed="${i === half}">${t}</button>`).join("")}<button type="button" class="ez" data-easy="${p.easy ? 0 : 1}" aria-pressed="${!!p.easy}">${p.easy ? "Easier: on" : "Little one?"}</button></div><div class="chars">${all.slice(half * 8, half * 8 + 8).map(([k, c]) => { const o = S.players.find(x => x.char === k); return `<button type="button" data-char="${k}" aria-pressed="${p.char === k}" class="${o && o !== p && !R.isBot(o.id) ? "gone" : ""}" ${o && o !== p && !R.isBot(o.id) ? "disabled" : ""}>${img(`c-${k}-${p.char === k ? "happy" : "idle"}`)}<span${c.name.length > 9 ? ' style="font-size:.76em;white-space:nowrap;letter-spacing:-.03em"' : ""}>${c.name}</span></button>`; }).join("")}</div><div class="sp"></div>` +
        (isCap ? cap(`<div class="bots">${btn("unbot", "\u2212").replace(">", ` aria-label="Take a bot out" ${bots ? "" : "disabled"}>`)}<span>${bots === 1 ? "1 bot" : `${bots || "No"} bots`}</span>${btn("bot", "+").replace(">", ` aria-label="Add a bot" ${n >= 6 ? "disabled" : ""}>`)}</div><div class="r">${[["funfair", "Funfair"], ["galaxy", "Galaxy"]].map(([k, t]) => `<button type="button" data-cap="map" data-map="${k}" aria-pressed="${(S.map || "funfair") === k}">${t} map</button>`).join("")}</div><div class="r3">${Object.entries(L).map(([k, l]) => `<button type="button" data-cap="len" data-len="${k}" aria-pressed="${S.len === k}">${l.name}<small>${l.mins} mins</small></button>`).join("")}</div><button type="button" class="go" data-cap="start" ${n < 2 ? "disabled" : ""}>${n < 2 ? "Add a player or a bot" : W.open}</button>`, "lob") : `<p>${esc((by(S.captain) || {}).name || "The captain")} starts the game when everyone's in.</p>`);
    }
    if (S.screen === "final") { const l = S.players.slice().sort((a, b) => b.tickets - a.tickets || b.tokens - a.tokens), won = S.winners.includes(p.id), at = 1 + l.filter(q => q.tickets > p.tickets || (q.tickets === p.tickets && q.tokens > p.tokens)).length; return `<p class="hd xl">${won ? "You won!" : `You came ${ord(at)}`}</p>${face1(p, won ? "happy" : "idle").replace('class="me"', 'class="me sm"')}<div class="rows tight">${l.map(q => `<div class="${q === p ? "mine" : ""}">${img(`c-${q.char}-idle`, "f")}<span style="white-space:nowrap;font-size:${Math.min(18, 190 / q.name.length).toFixed(1)}px">${esc(q.name)}</span>${q.tickets} ${img("ticket")}</div>`).join("")}</div><div class="sp"></div>${cap(`<div class="r">${btn("again", "Play again", "go")}${btn("new", "Lobby")}</div>`)}`; }
    if (S.paused) return mid('<p class="hd xl">Paused</p>', face1(p)) + cap(btn("resume", "Carry on", "go") + btn("end", endArmed ? "Tap again to end the game" : "End the game"));

    const ph = S.phase, g = S.mg, df = g && Fair.byId[g.id], q = by(S.turn), pause = cap(btn("pause", "Pause"));
    const usable = p.items.some(k => R.ITEMS[k].use !== "keep"), hint = !usable ? "" : S.turn === p.id && ph === "turn" && d.used ? "One item a turn. Now stop the dice!" : `Use ${p.items.length > 1 ? "these" : "this"} on your turn, before you roll`;
    const things = p.items.length ? `${hint ? `<p class="hint" id="hint">${hint}</p>` : ""}<div class="items">${p.items.map(k => `<div class="it">${img(R.ITEMS[k].pic)}<span>${R.ITEMS[k].name}<small>${R.ITEMS[k].what}</small></span></div>`).join("")}</div>` : "";
    // How everybody's doing, best first.
    const table = `<div class="rows tight">${S.players.slice().sort((a, b) => b.tickets - a.tickets || b.tokens - a.tokens).map(q => `<div class="${q === p ? "mine" : ""}">${img(`c-${q.char}-idle`, "f")}<span style="white-space:nowrap;font-size:${Math.min(18, 190 / q.name.length).toFixed(1)}px">${esc(q.name)}</span>${q.tickets} ${img("ticket")} ${q.tokens} ${img("token")}</div>`).join("")}</div>`;
    const watch = (h, t = "Watch the TV") => `<p class="hd">${h}</p><div class="sp"></div>${p.items.length > 1 || S.players.length > 3 ? face1(p).replace('"me"', '"me sm"') : face1(p)}${things ? purse(p) : ""}<p>${t}</p>${things}<div class="sp"></div>${things ? "" : table}${pause}`;
    if (ph === "intro" || ph === "order") return watch(W.hello, "How to play is on the TV.").replace(pause, cap(btn("skip", "Skip this")));
    if (g && ["mgpick", "duel"].includes(ph)) return watch(ph === "duel" ? (g.who.includes(p.id) ? "You're in a showdown!" : "Showdown!") : "Mini-game time!");
    if (ph === "mghow") {
      const inIt = g.who.includes(p.id), rules = `<div class="box">${icon(df)}<p class="hd">${esc(df.name)}</p>${df.how.map(t => `<p>${esc(t)}</p>`).join("")}</div>`;
      const clk = c => `<div class="clk ${c}" id="clk" role="timer"></div>`;
      if (inIt) return `${rules}<div class="sp"></div>${clk("s")}${g.ready[p.id] ? "<p>Waiting for the others…</p>" : '<button type="button" class="go" data-act="ready" style="min-height:84px">I\'m ready</button>'}`;
      if (g.duel) { const b = g.duel.backs[p.id]; return b ? watch(`You backed ${esc((by(b) || {}).name || "")}`, "3 tokens if they win.") : `<p class="hd">Who's going to win?</p><p>Guess right for 3 tokens.</p><div class="sp"></div>${people(S, g.who.map(by).filter(Boolean), "back")}<div class="sp"></div>${clk("")}<p>Then we'll pick for you</p><div class="sp"></div>`; }
      return watch("Next one's yours", "You joined part-way through, so sit this one out.");
    }
    if (ph === "mg" && late === g.m && g.who.includes(p.id)) return watch("Back in a moment", "You're back in after this one.");
    if (ph === "mg") { const inIt = g.who.includes(p.id), sc = play && play.score; return inIt ? mid(`<p class="hd xl">${g.done.includes(p.id) || (play && play.over) ? "All done!" : "Here we go!"}</p>`, face1(p, "happy"), sc != null && !df.noScore ? `<p class="hd">${sc} ${sc === 1 && !/^%/.test(df.unit) ? df.unit.replace(/s$/, "") : df.unit}</p>` : "", "<p>Waiting for the others…</p>") : g.duel && by(g.duel.backs[p.id]) ? watch(`${(g.duel.luck || {})[p.id] ? "We picked" : "You backed"} ${esc(by(g.duel.backs[p.id]).name)}${(g.duel.luck || {})[p.id] ? " for you" : ""}`, "3 tokens if they win.") : watch("Watch the TV", "Who's going to win?"); }
    if (ph === "mgres" && d.off) return watch("Called off!", "3 tokens each, and on we go.");
    if (ph === "mgres" && d.team != null && d.won[p.id] != null) return `<p class="hd xl">${d.team ? "You all did it!" : "So close!"}</p>${face1(p, d.team ? "happy" : "sad")}<p class="hd">+${plural(d.won[p.id], "token")}</p>${purse(p)}<p>${d.team ? "The same for everybody." : "Better luck next time, crew."}</p><div class="sp"></div>${pause}`;
    if (ph === "mgres" && d.at && d.at[p.id]) { const a = d.at[p.id]; return `<p class="hd xl">${a === 1 ? "You won!" : `You came ${ord(a)}`}</p>${face1(p, a === 1 ? "happy" : a > 2 ? "sad" : "idle")}<p class="hd">+${plural(d.won[p.id], "token")}</p>${purse(p)}${p.dice ? "<p>And a bonus dice on your next turn!</p>" : ""}${d.gift && d.gift.id === p.id ? `<div class="items"><div class="it">${img(R.ITEMS[d.gift.item].pic)}<span>You get the ${R.ITEMS[d.gift.item].name} too!<small>${R.ITEMS[d.gift.item].what}</small></span></div></div>` : ""}<div class="sp"></div>${pause}`; }
    if (ph === "laughs") { const a = (d.l || []).find(x => x[0] === p.id); if (a) return mid(`<p>Your award:</p><p class="hd xl">${esc(a[1])}</p>`, face1(p, "happy"), `<p>You ${esc(mineNow(a[2]))}</p>`); }
    if (ph === "duelres" && g) { const inIt = g.who.includes(p.id), ok = (d.right || []).includes(p.id); return watch(inIt ? (!d.win ? "It's a draw!" : d.win === p.id ? "You won!" : "You lost!") : ok ? "Good guess!" : "Showdown over", ok ? "You backed the winner: 3 tokens." : "Watch the TV"); }
    if (!mine || !["turn", "target", "pickn", "fork", "stall", "versus"].includes(ph)) return watch(mine ? "Your turn" : q && ph !== "cash" && ph !== "award" && ph !== "laughs" && ph !== "round" ? `${esc(q.name)}'s turn` : ph === "round" ? `Round ${S.round}` : "Watch the TV", mine ? "Watch yourself on the TV!" : "Watch the TV");
    if (sent === S.k + ph) return mid('<p class="hd">Right you are!</p>', face1(p, "happy"));

    const others = S.players.filter(x => x !== p);
    if (ph === "turn") {
      const two = (d.dice || 1) > 1, use = d.used ? [] : p.items.map((k, i) => [k, i]).filter(([k]) => R.ITEMS[k].use !== "keep" && !(two && k === "sauce")); // two dice is the most you can roll
      return `<p class="hd xl">Your turn!</p><p>${p.slow ? "You've been bonked! Only 1 to 3 this time." : two ? "Tap each dice to stop it" : "Tap the dice to stop it"}</p>
      <div class="dice${two ? " two2" : ""}${use.length > 1 || (d.used && p.items.length > 1) ? " lo" : ""}"><button type="button" class="die" id="die0" data-die="0" aria-label="Stop the dice">1</button>${two ? '<button type="button" class="die b" id="die1" data-die="1" aria-label="Stop the bonus dice">1</button>' : ""}</div>
      <p>${S.far > 99 ? "" : `${plural(S.far, "step")} to a ${W.booth}. ${p.tokens >= S.price ? "You can afford one!" : `You need ${plural(S.price - p.tokens, "more token")}.`}`.replace(/(\d+) more tokens?/, "$1 more")}</p>${use.length ? `<div class="items">${use.map(([k, i]) => `<button type="button" data-item="${i}"${k === "balloon" && p.tokens < S.price ? ' data-poor="1"' : ""}>${img(R.ITEMS[k].pic)}<span>${R.ITEMS[k].name}<small>${k === "balloon" && p.tokens < S.price ? (sure === S.k ? "You'd get no ticket. Tap again to fly anyway." : "Best saved until you can afford a ticket.") : R.ITEMS[k].what}</small></span><em>${k === "balloon" && sure === S.k ? "Sure?" : "Use"}</em></button>`).join("")}</div>` : d.used ? things : ""}`;
    }
    if (ph === "target") return `<p class="hd">${{ hook: `${R.ITEMS.hook.what.split(" ")[0]} 6 tokens off who?`, cups: "Swap places with who?" }[d.item] || "Bonk who?"}</p><div class="sp"></div>${people(S, others, "to", riches)}<div class="sp"></div>`;
    if (ph === "versus") return `<p class="hd xl">Showdown!</p><p>Who will you challenge? The winner takes up to 8 tokens off the loser.</p><div class="sp"></div>${people(S, others, "to", riches)}<div class="sp"></div>`;
    if (ph === "pickn") return `<p class="hd xl">Pick a number</p><p>${S.far <= 10 ? `The ${W.booth} is ${plural(S.far, "step")} away.` : `The ${W.booth} is ${S.far} steps away.`}</p><div class="sp"></div><div class="nums">${Array.from({ length: 10 }, (_, i) => `<button type="button" data-n="${i + 1}" class="${S.far === i + 1 ? "hit" : ""}">${i + 1}</button>`).join("")}</div><div class="sp"></div>`;
    if (ph === "fork") return `<p class="hd xl">Which way?</p><p>${plural(d.left, "step")} still to go. Same arrows as the TV.</p><div class="ways">${d.ways.map((w, i) => `<button type="button" data-fork="${esc(w.id)}" style="background:${i ? "#2f8df5" : "#e2342d"}"><span style="display:block;transform:rotate(${w.a || 0}deg)">${arrow}</span><b>${w.n || (i ? "Blue" : "Red")}</b>${w.d > 99 ? "" : `<i>${w.d === Math.min(...d.ways.map(o => o.d)) ? img(W.boothPic) : ""}</i><em>${plural(w.d, "step")}<small>to ${w.d === Math.min(...d.ways.map(o => o.d)) ? "the nearest" : "a"} ${W.booth.split(" ").pop()}</small></em>`}</button>`).join("")}</div><div class="sp"></div>`;
    if (ph === "stall") { const full = p.items.length >= 3; return `<p class="hd">${d.pass ? "Buy something on the way?" : "What takes your fancy?"}</p>${purse(p)}${d.pass && p.tokens >= S.price && S.far <= 12 ? `<p>Keep ${S.price} for a golden ticket! It's ${plural(S.far, "step")} away.</p>` : ""}${full ? "<p>Your pockets are full. 3 items is the most you can carry.</p>" : ""}<div class="items">${d.goods.map((k, i) => { const t = R.ITEMS[k]; return `<button type="button" data-buy="${i}" ${full || t.price > p.tokens ? "disabled" : ""}>${img(t.pic)}<span>${t.name}<small>${t.what}</small></span><em>${t.price}${img("token")}</em></button>`; }).join("")}</div><div class="sp"></div><button type="button" class="no" data-buy="-1">${d.pass ? "No thanks, keep going" : "No thanks"}</button>`; }
    return watch("Watch the TV");
  }

  /* ---------- the dice ---------- */
  function dice(S) {
    const p = S.players.find(x => x.id === ctx.me.id), n = S.d.dice || 1, hi = i => i ? 6 : p.slow ? 3 : 10; if (dice.k !== S.k) { dice.k = S.k; stopped = []; } let b = 0;
    const roll = () => { for (let i = 0; i < n; i++) { const el = $("die" + i); if (!el) return; if (stopped[i]) { el.textContent = stopped[i]; el.classList.add("st"); } else { face[i] = 1 + (((face[i] || 0) + (b % 3 ? 1 : 2)) % hi(i)); el.textContent = face[i]; } } b++; }; roll(); spin = setInterval(roll, 75);
  }
  // The number is drawn when the dice is tapped, so quick eyes are no help.
  function down(e) {
    const b = e.target.closest("[data-die]"); if (!b || !ctx || Date.now() < deaf) return; e.preventDefault(); Fair.unlock(); const S = ctx.S, i = +b.dataset.die, p = S.players.find(x => x.id === ctx.me.id), n = S.d.dice || 1; if (S.phase !== "turn" || S.paused || stopped[i] || sent === S.k + "turn") return;
    stopped[i] = 1 + Math.floor(Math.random() * (i ? 6 : p.slow ? 3 : 10)); b.textContent = stopped[i]; b.classList.add("st"); buzz(60); Fair.fx("pop"); if (stopped.filter(Boolean).length < n) return;
    const k = S.k, l = stopped.slice(); setTimeout(() => { if (ctx && ctx.S.k === k) act({ a: "roll", n: l }, true); }, 650);
  }
  function act(m, lock) { const S = ctx.S; ctx.send(Object.assign({ t: "act", k: S.k }, m)); if (lock) { sent = S.k + S.phase; const was = sent; setTimeout(() => { if (sent === was) { sent = ""; key = ""; stopped = []; if (ctx) draw(); } }, 3500); draw(); } }

  // Fingers are often still tapping when the screen changes, so a new screen ignores them for a moment (deaf).
  function click(e) {
    if (!ctx || ctx.S.game !== "funfair" || !window.Fair) return; const b = e.target.closest("button"), hint = $("hint"); if (!b && hint && e.target.closest(".it")) { hint.classList.remove("now"); void hint.offsetWidth; hint.classList.add("now"); buzz([30, 40, 30]); } // tapped an item that can't be used yet: say when it can
    if (!b || b.dataset.die || Date.now() < deaf) return; const d = b.dataset, { send, me } = ctx; Fair.unlock(); buzz(25); if (!d.act) Fair.fx("tap");
    if (d.tab) { tab = +d.tab; draw(); } else if (d.easy) send({ t: "easy", v: +d.easy }); else if (d.char) { send({ t: "char", c: d.char }); Fair.voice(d.char, "yay"); }
    else if (d.iam) send({ t: "claim", pid: d.iam, name: me.name }); else if (d.new) send({ t: "new", name: me.name });
    else if (d.act === "ready") { b.disabled = true; b.textContent = "Ready!"; Fair.fx("pop"); act({ a: "ready" }); }
    else if (d.back) act({ a: "back", id2: d.back }); else if (d.item) { if (d.poor && sure !== ctx.S.k) { sure = ctx.S.k; draw(); return; } act({ a: "item", i: +d.item }, true); } else if (d.to) act({ a: "to", id2: d.to }, true); else if (d.n) act({ a: "n", n: +d.n }, true); else if (d.fork) act({ a: "fork", to: d.fork }, true); else if (d.buy) act({ a: "buy", i: +d.buy }, true);
    else if (d.cap === "skip") act({ a: "skip" });
    else if (d.cap) { if (d.cap === "end" && !endArmed) { endArmed = true; draw(); return; } if (d.cap !== "end") endArmed = false; send({ t: "cap", a: d.cap, len: d.len, map: d.map }); b.disabled = true; setTimeout(() => { b.disabled = false; }, 900); }
  }
  function reset() { clearInterval(spin); if (play) end(); key = ""; onMap = ""; tab = -1; ctx = null; endArmed = false; sent = ""; }
  return { render, reset };
})();
