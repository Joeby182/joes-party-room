// Last Light On phone screens. Loaded by play/index.html, which calls LastLight.render(ctx) every time
// the TV sends new state. A green or red light sits at the top the whole time, with one job underneath.
window.LastLight = (function () {
  const css = `
body.llo{background:#0a0d10;font-family:Lexend,system-ui,sans-serif;color:#f6f1e6}
body.llo.green{background:linear-gradient(#0c3a24,#0a0d10 260px)}body.llo.red{background:linear-gradient(#4a0d13,#0a0d10 260px)}body.llo.gold{background:linear-gradient(#4a3509,#0a0d10 260px)}
body.llo .wrap{padding-top:12px;padding-bottom:12px;gap:10px}body.llo #game{gap:10px!important}body.llo .who{font-size:20px}body.llo .status{font-size:13px}
.ll{display:flex;flex-direction:column;gap:10px;flex:1}.ll .sp{flex:1}.ll p{margin:0;text-align:center}
.ll .state{display:flex;align-items:center;justify-content:center;gap:10px;border-radius:14px;padding:7px 12px;font-size:23px;line-height:1.05;font-weight:700;color:#fff;min-height:52px}
.ll .state small{display:block;font-size:15px;line-height:1.15;font-weight:400}
.ll .lamp{width:38px;height:38px;flex:none}
.ll .green{background:#0f7a45;box-shadow:0 0 0 2px #3df59a,0 0 26px rgba(61,245,154,.45)}.ll .green .glass{fill:#3df59a}.ll .green .halo{fill:#3df59a;opacity:.35}
.ll .red{background:#9c1522;box-shadow:0 0 0 2px #ff5a66,0 0 26px rgba(255,60,74,.4)}.ll .red .glass{fill:#ff3d4a}.ll .red .halo{fill:#ff3d4a;opacity:.35}
.ll .gold{background:#8a6410;box-shadow:0 0 0 2px #ffc961}.ll .gold .glass{fill:#ffc961}.ll .gold .halo{fill:#ffc961;opacity:.35}
.ll .goingout{animation:llout 1.4s steps(1) both}
@keyframes llout{0%,18%,30%,55%{background:#0f7a45}10%,24%,40%,70%{background:#20262b}100%{background:#9c1522}}
.ll .h{font:800 46px/1 "Big Shoulders Display",system-ui,sans-serif;color:#ffc961;text-align:center}
.ll .t{font-size:21px;line-height:1.3}.ll .tv{font-size:21px;color:#c3c9d2}
.ll .clk{display:flex;align-items:center;gap:10px;height:24px}.ll .clk b{font:700 24px/1 Lexend,sans-serif;color:#ffc961;min-width:32px;text-align:right}
.ll .track{flex:1;height:10px;border-radius:5px;background:rgba(255,255,255,.16);overflow:hidden}.ll .track i{display:block;height:100%;background:#ffc961;transform-origin:0 0;transform:scaleX(var(--p,1))}
.ll .low .track i{background:#ff5a66}.ll .low b{color:#ff8a93}
.ll .q{background:#f6f1e6;color:#14171c;border-radius:14px;padding:16px 14px;font-size:25px;line-height:1.24;font-weight:700;text-align:center;display:flex;flex-direction:column;gap:10px;align-items:center}
.ll .pic{display:block;width:100%;height:var(--ph,210px);max-width:calc(var(--ph,210px)*var(--ar));font-family:inherit}
.ll .a{display:grid;gap:10px}.ll .a.two{grid-template-columns:1fr 1fr}.ll .a.tri{grid-template-columns:repeat(3,1fr)}
.ll .a button{min-height:78px;border-radius:14px;border:2px solid #7e8896;background:#262e37;color:#fff;font-size:23px;line-height:1.12;font-weight:700;padding:8px 10px;touch-action:manipulation}
.ll .a button.mine{background:#ffc961;border-color:#fff;color:#14171c;box-shadow:0 0 0 3px #ffc961}
.ll .a button{overflow-wrap:break-word}.ll .note{font-size:17px;line-height:1.2;min-height:20px;color:#dfe4ea}
.ll form{display:grid;gap:10px}.ll input{font-size:28px;text-align:center;font-weight:700;padding:12px;background:#fff;color:#14171c;border:3px solid #ffc961;text-transform:uppercase}
.ll .go{background:#ffc961;color:#14171c;border-color:#ffe3a8;font-size:22px;font-weight:700;min-height:58px;border-radius:14px}
.ll .foot{display:flex;gap:10px}.ll .foot button{flex:1;min-height:50px;font-size:18px;padding:6px 10px;background:none;border:2px solid #7e8896;color:#fff}.ll .foot button.ps{border-color:#6fb3ff;color:#cfe5ff}
.ll .ask{background:#143252;border:2px solid #6fb3ff;border-radius:16px;padding:16px;display:grid;gap:12px;text-align:center;font-size:21px;line-height:1.25}.ll .ask b{font-size:25px}.ll .ask button{min-height:62px;font-size:21px;font-weight:700}.ll .ask .yes{background:#6fb3ff;color:#0a1a2c;border-color:#cfe5ff}
.ll .res{border-radius:16px;padding:14px;text-align:center;font-size:27px;line-height:1.1;font-weight:700;background:#262e37}.ll .res.ok{background:#0f7a45}.ll .res.no{background:#9c1522}.ll .res small{display:block;font-size:19px;line-height:1.25;margin-top:6px;font-weight:400}
.ll .why{background:#f6f1e6;color:#14171c;border-radius:14px;padding:14px;font-size:20px;line-height:1.3;text-align:left}
.ll .big2{flex:1;display:grid;gap:14px;min-height:300px}.ll .big2 button{border-radius:18px;font:800 38px/1 "Big Shoulders Display",system-ui,sans-serif;display:grid;align-content:center;gap:8px}.ll .big2 small{font:400 20px/1.2 Lexend,sans-serif}
.ll .big2 .tk{background:#ffc961;color:#14171c;border-color:#ffe3a8}.ll .big2 .pl{background:#9c1522;color:#fff;border-color:#ff8a93}
.ll .cap{border-top:1px solid rgba(255,201,97,.45);padding-top:10px;display:grid;gap:10px}.ll .cap .ch{font-size:16px;color:#ffc961;text-align:center;font-weight:700}
.ll .iam button.go{background:#ffc961;color:#14171c;border-color:#ffe3a8}.ll .cap button{min-height:54px;font-size:19px;font-weight:700;background:#262e37;border:2px solid #7e8896;color:#fff}.ll .cap button.go{background:#ffc961;color:#14171c;border-color:#ffe3a8}.ll .cap .r{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ll .cap button.end{background:none;border-color:#ff8a93;color:#ffc2c7;min-height:48px;font-size:17px}
.ll .rows{display:grid;gap:6px}.ll .rows div{display:flex;justify-content:space-between;gap:8px;background:rgba(255,255,255,.08);border-left:7px solid var(--c);padding:7px 12px;font-size:18px}.ll .rows .me{outline:2px solid #ffc961}
.ll .iam button{width:100%;min-height:62px;margin-top:10px;font-size:22px;background:#262e37;border-left:12px solid var(--c)}
/* tighter steps, added one at a time until the puzzle fits the screen */
.ll.t1 .q{font-size:21px;padding:10px 12px}.ll.t1 .a button{min-height:60px;font-size:20px}.ll.t1 .why{font-size:18px}.ll.t2 .state{min-height:44px;font-size:20px;padding:4px 10px}.ll.t2 .lamp{width:32px;height:32px}
.ll.t2{gap:7px}.ll.t2 .q{font-size:18px;line-height:1.2;padding:8px 10px;gap:6px}.ll.t2 .a{gap:7px}.ll.t2 .a button{min-height:50px;font-size:19px;padding:5px 8px}.ll.t2 .foot button{min-height:44px;font-size:16px}.ll.t2 .state small{font-size:13px}.ll.t2 .note{font-size:15px}.ll.t2 .why{font-size:17px;padding:10px}.ll.t2 .res{padding:9px;font-size:23px}.ll.t2 .res small{font-size:17px}
.ll.t3 .a:not(.one){grid-template-columns:1fr 1fr}.ll.t3 .a button{font-size:17px}.ll.t3 .q{font-size:17px}.ll.t3 .note{display:none}
@media (max-height:620px){body.llo .status{display:none}body.llo .wrap{padding:8px 14px}body.llo #leaveBtn{min-height:36px!important;padding:4px 12px!important}}`;
  let ctx = null, key = "", timer = null, styled = false, bound = false, endArmed = false, askPass = false, sentAt = 0, qkey = "";
  let mine = {}; // what this phone sent for the current puzzle: { k: count, o: option } or { k, txt: typed }
  const money = n => "£" + n.toLocaleString("en-GB");
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  const mid = (...x) => `<div class="sp"></div>${x.join("")}<div class="sp"></div>`;
  const store = v => { try { if (v === undefined) return JSON.parse(localStorage.getItem("pr.llo")); localStorage.setItem("pr.llo", JSON.stringify(v)); } catch (e) { return null; } };

  function style() {
    if (styled) return; styled = true;
    const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Lexend:wght@400;700&family=Big+Shoulders+Display:wght@800&display=swap"; document.head.appendChild(l);
  }
  function tick() {
    const bar = document.getElementById("llBar"); if (!ctx || !bar) return;
    const { S, gotAt } = ctx, left = S.paused ? S.rem : Math.max(0, S.rem - (Date.now() - gotAt));
    bar.style.setProperty("--p", Math.min(1, left / (S.total || 1))); document.getElementById("llNum").textContent = Math.ceil(left / 1000);
    bar.closest(".clk").classList.toggle("low", left <= 10000);
    // Something typed but not sent still counts when the time runs out.
    const i = document.getElementById("llIn"); if (i && !S.paused && left < 900 && i.value.trim() && i.value.trim() !== mine.txt) answer({ txt: i.value.trim() });
  }
  function render(c) {
    style(); ctx = c;
    const { S, me, esc } = c, g = c.$("game"), p = S.players.find(x => x.id === me.id), qk = S.gid + S.qn;
    if (qk !== qkey) { qkey = qk; askPass = false; const old = store(); mine = old && old.qk === qk ? old.mine : {}; }
    if (!S.paused) endArmed = false;
    if (S.phase !== "q") askPass = false;
    resend(S, c);
    const look = !p || S.screen === "lobby" ? "" : p.st === "in" ? "green" : p.st === "took" ? "gold" : "red";
    document.body.className = "llo " + look;
    if (!bound) { bound = true; g.addEventListener("click", click); g.addEventListener("submit", e => { if (!ctx || ctx.S.game !== "light") return; e.preventDefault(); const i = document.getElementById("llIn"); if (i && i.value.trim()) { answer({ txt: i.value.trim() }); i.blur(); render(ctx); } }); addEventListener("resize", () => { if (ctx) fit(); }); }
    const h = p ? screen(S, me, esc, p) : stranger(S, esc);
    if (h !== key || !g.querySelector(".ll")) {
      const was = document.getElementById("llIn"), typed = was && was.value, had = was && document.activeElement === was;
      key = h; g.innerHTML = `<div class="ll">${h}</div>`;
      const i = document.getElementById("llIn"); if (i) { if (typed && i.dataset.n === was.dataset.n) i.value = typed; if (had) i.focus(); }
      fit();
    }
    clearInterval(timer); tick(); if (!S.paused) timer = setInterval(tick, 200);
  }
  // Shrink the picture, then the text, until the whole puzzle and its buttons are on the screen.
  function fit() {
    const el = document.querySelector(".ll"); if (!el || document.activeElement && document.activeElement.id === "llIn") return;
    const over = () => document.documentElement.scrollHeight - innerHeight, pic = el.querySelector(".pic"); el.className = "ll"; if (pic) pic.style.removeProperty("--ph");
    const shrink = min => { for (let i = 0, o; pic && i < 4 && (o = over()) > 0; i++) pic.style.setProperty("--ph", Math.max(min, pic.getBoundingClientRect().height - o) + "px"); };
    shrink(150);
    const cut = () => [...el.querySelectorAll(".a button")].some(b => b.scrollWidth > b.clientWidth + 1);
    for (const c of ["t1", "t2", "t3"]) { if (over() <= 0 && !cut()) return; el.classList.add(c); shrink(c === "t3" ? 76 : 120); }
  }
  // If the TV doesn't have this phone's latest answer (it was offline for a moment), send it again.
  function resend(S, { me, send }) {
    if (S.phase !== "q" || S.paused || !mine.k || Date.now() - sentAt < 1500 || (S.got[me.id] || 0) >= mine.k || S.passed.includes(me.id)) return;
    sentAt = Date.now(); send({ t: "ans", n: S.qn, ...mine });
  }
  function answer(a) { mine = { k: (mine.k || 0) + 1, ...a }; store({ qk: qkey, mine }); sentAt = Date.now(); buzz(35); ctx.send({ t: "ans", n: ctx.S.qn, ...mine }); }

  function stranger(S, esc) {
    const off = S.players.filter(x => !x.on);
    if (S.screen !== "lobby" && off.length) return mid(`<p class="h">Who are you?</p>`, `<div class="iam">${off.map(x => `<button type="button" data-iam="${esc(x.id)}" style="--c:${x.col}">${esc(x.name)}</button>`).join("")}${S.full ? "" : `<button type="button" class="go" data-new="1">I'm new</button>`}</div>`);
    return S.full ? mid(`<p class="h">The game is full</p>`, `<p class="t">Team up with someone who's already in.</p>`) : mid(`<p class="h">Joining…</p>`);
  }
  function screen(S, me, esc, p) {
    const isCap = S.captain === me.id, ph = S.phase, btn = (a, t, cls = "", more = "") => `<button type="button" class="${cls}" data-cap="${a}" ${more}>${t}</button>`;
    const cap = x => isCap && x ? `<div class="cap"><div class="ch">★ You're the captain</div>${x}</div>` : "";
    const lamp = LightArt.lamp(), just = ph === "lights" && S.res && S.res[me.id] && S.res[me.id].out;
    const state = p.st === "in" ? `<div class="state green">${lamp}<span>You're in</span></div>`
      : p.st === "took" ? `<div class="state gold">${lamp}<span>£10,000 is yours<small>Now you're playing for fun</small></span></div>`
      : `<div class="state red${just ? " goingout" : ""}">${lamp}<span>You're out<small>Playing for Best of the Rest</small></span></div>`;
    if (S.screen === "lobby") return mid(`<div class="state green">${lamp}<span>Your light is on</span></div>`, `<p class="t">${isCap ? "When everyone has joined, start the show." : "Look at the TV. The show starts soon."}</p>`) + cap(btn("start", "Start the show", "go"));
    if (S.screen === "final") return final(S, me, esc, p) + cap(btn("again", "Play again", "go") + btn("new", "Back to the lobby"));
    if (S.paused) return state + mid(`<p class="h">Paused</p>`, isCap ? "" : `<p class="tv">Back in a moment</p>`) + cap(btn("resume", "Carry on", "go")
      + (S.back || []).map(x => btn("back", `Put ${esc(x.name)} back in`, "", `data-pid="${esc(x.id)}"`)).join("") + (ph === "q" ? btn("skip", "Swap this puzzle") : "") + btn("end", endArmed ? "Tap again to end the game" : "End the game", "end"));
    const move = cap(`<div class="r">${btn("pause", "❚❚ Pause")}${btn("next", "Move on ▶︎", "go")}</div>`), look = `<p class="tv">Look at the TV</p>`;
    if (ph === "intro") return state + mid(`<p class="t">Watch the TV to see how it works.</p>`, `<p class="t"><b>Green light:</b> you're in.<br><b>Red light:</b> you're out, but keep playing.</p>`) + move;
    if (ph === "level") return state + mid(`<p class="h" style="font-size:84px">${S.pct}%</p>`, `<p class="t">${S.passOK ? "Get ready." : p.st === "in" && S.step === S.passUntil ? "No more passes from here." : "Get ready."}</p>`) + move;
    if (ph === "q" && S.q) {
      if (S.passed.includes(me.id)) return state + mid(`<p class="h">Pass used</p>`, `<p class="t">Your light is safe. You're through to the next puzzle.</p>`) + cap(btn("pause", "❚❚ Pause"));
      const canPass = p.st === "in" && p.pass && S.passOK;
      if (askPass && canPass) return `${state}${clock()}<div class="sp"></div><div class="ask"><b>Use your only pass?</b><span>You'll stay in, but you can't use it again.</span><button type="button" class="yes" data-pass="yes">Yes, use my pass</button><button type="button" data-pass="no">No, go back</button></div><div class="sp"></div>`;
      const foot = `<div class="foot">${canPass ? `<button type="button" class="ps" data-pass="ask">Use my pass</button>` : ""}${isCap ? btn("pause", "❚❚ Pause") : ""}</div>`;
      const note = mine.k ? `<p class="note">${S.allin ? "Everyone's answered. Last few seconds!" : S.q.opts ? "Got it. You can still change it." : `Sent: <b>${esc(String(mine.txt).toUpperCase())}</b>. You can still change it.`}</p>` : `<p class="note">${S.q.opts ? "Tap your answer" : "Type your answer"}</p>`;
      const two = S.q.opts && S.q.opts.length !== 3 && S.q.opts.every(o => o.length <= 13 && !/\S{10}/.test(o));
      const body = S.q.opts ? `<div class="a ${two ? "two" : S.q.opts.length === 3 && S.q.opts.every(o => o.length < 8) ? "tri" : ""} ${S.q.opts.length === 3 || S.q.opts.some(o => o.length > 30) ? "one" : ""}">${S.q.opts.map((o, i) => `<button type="button" data-o="${i}" class="${mine.o === i ? "mine" : ""}">${esc(o)}</button>`).join("")}</div>`
        : `<form autocomplete="off"><input id="llIn" data-n="${S.qn}" maxlength="24" ${S.q.num ? 'inputmode="numeric"' : 'autocapitalize="characters"'} autocorrect="off" spellcheck="false" aria-label="Your answer" value="${esc(mine.txt || "")}"><button type="submit" class="go">${mine.k ? "Send again" : "Send my answer"}</button></form>`;
      return `${state}${clock()}<div class="q"><span>${esc(S.q.text)}</span>${S.q.pic ? LightPics.draw(S.q.pic) : ""}</div>${note}${body}<div class="sp"></div>${foot}`;
    }
    if (ph === "q" || ph === "lock") return state + mid(`<p class="h">Time's up</p>`, look);
    const r = S.res && S.res[me.id];
    if (ph === "answer" && S.reveal) return `${state}<div class="res ${r && r.ok ? "ok" : r && r.pass ? "" : "no"}">${r && r.ok ? "You got it right!" : r && r.pass ? "You passed" : r && r.said ? "Not this time" : "No answer"}<small>${r && r.said && !r.ok ? `You said ${esc(r.said)}. ` : ""}The answer is <b>${esc(S.reveal.a)}</b></small></div><div class="why">${LightPics.why(S.reveal.w)}</div><div class="sp"></div>${move}`;
    if (ph === "lights") return state + mid(`<p class="h">${p.st === "in" ? "Still in!" : just ? "Lights out" : r && r.ok ? "You got that one" : "Keep going"}</p>`, `<p class="t">${p.st === "in" ? (r && r.pass ? "Your pass kept you safe." : "Your light is still on.") : `You've got ${p.right} right so far. The most right answers wins Best of the Rest.`}</p>`) + move;
    if (ph === "decide") {
      if (p.st !== "in") return state + mid(`<p class="t">The last ones standing are choosing on the TV.</p>`, `<p class="t">You'll still get to play the last puzzle.</p>`) + move;
      const d = S.dec[me.id];
      if (d) return state + mid(`<p class="h">${d === "take" ? "Taking the money" : "Going for it"}</p>`, look) + cap(btn("pause", "❚❚ Pause"));
      return `${state}${clock()}<div class="big2"><button type="button" class="tk" data-d="take">Take £10,000<small>It's yours, and you stop here</small></button><button type="button" class="pl" data-d="play">Play for ${money(S.pot)}<small>Get the last puzzle wrong and you leave with nothing</small></button></div><p class="note">If you don't choose, you'll take the £10,000.</p>`;
    }
    if (ph === "fate") return state + mid(`<p class="h">${p.st === "took" ? "£10,000 safe" : p.st === "in" ? "One puzzle to go" : "Last puzzle"}</p>`, look) + move;
    return state + mid(look) + move;
  }
  const clock = () => `<div class="clk"><div class="track"><i id="llBar"></i></div><b id="llNum"></b></div>`;
  function final(S, me, esc, p) {
    const w = S.end, won = w.win.includes(me.id), took = p.st === "took", best = w.best.includes(me.id);
    const top = won ? ["gold", "Last light on!", `You won ${money(w.share)}`] : took ? ["gold", "£10,000 is yours", `You got ${p.right} right`] : best ? ["gold", "Best of the Rest!", `You got ${p.right} right`] : ["red", "Lights out", `You got ${p.right} right out of ${w.of}`];
    return `<div class="state ${top[0]}">${LightArt.lamp()}<span>${top[1]}<small>${top[2]}</small></span></div><div class="rows">${S.players.slice().sort((a, b) => b.right - a.right).map(x => `<div class="${x.id === me.id ? "me" : ""}" style="--c:${x.col}"><span>${esc(x.name)}</span><span>${x.right} right</span></div>`).join("")}</div><div class="sp"></div>`;
  }
  function click(e) {
    if (!ctx || ctx.S.game !== "light") return;
    const { S, me, send } = ctx, b = e.target.closest("button"); if (!b) return;
    const d = b.dataset, again = () => render(ctx);
    if (d.o !== undefined) { if (S.phase !== "q" || S.paused || mine.o === +d.o) return; answer({ o: +d.o }); again(); }
    else if (d.pass) { askPass = d.pass === "ask"; if (d.pass === "yes") { buzz(60); send({ t: "pass", n: S.qn }); S.passed = S.passed.concat(me.id); } again(); }
    else if (d.d) { if (S.phase !== "decide" || S.dec[me.id]) return; S.dec[me.id] = d.d; buzz(60); send({ t: "dec", n: S.qn, d: d.d }); again(); }
    else if (d.iam) send({ t: "claim", pid: d.iam });
    else if (d.new) send({ t: "new", name: me.name });
    else if (d.cap) {
      if (d.cap === "end" && !endArmed) { endArmed = true; again(); return; }
      buzz(30); send({ t: "cap", a: d.cap, pid: d.pid }); b.disabled = true; setTimeout(() => { b.disabled = false; }, 900);
    }
  }
  function reset() { clearInterval(timer); key = ""; ctx = null; endArmed = askPass = false; }
  return { render, reset };
})();
