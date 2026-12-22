// Great Minds phone screens. Loaded by play/index.html, which calls GreatMinds.render(ctx) every time
// the TV sends new state. One job per screen: type an answer, look at the TV, or (captain) join two answers.
window.GreatMinds = (function () {
  const css = `
body.minds{background:#4d1c0a;background-image:linear-gradient(180deg,#f2a922 0 8px,#e8701f 8px 16px,#b83a12 16px 24px,transparent 24px),radial-gradient(110% 70% at 50% 0%,#a04a1a,transparent 75%);font-family:Rubik,Fredoka,system-ui,sans-serif;color:#fbeecb}
body.minds #playView{padding-top:36px}
.gm{display:flex;flex-direction:column;gap:14px;flex:1}
.gm .sp{flex:1}.gm p{margin:0;text-align:center}
.gm .bulb{height:180px;width:auto;display:block;margin:0 auto}.gm .sm .bulb{height:120px}
.gm .h{font:400 40px/1.08 Shrikhand,Georgia,serif;color:#ffd766;text-align:center}
.gm .t{font-size:21px;font-weight:500;line-height:1.3}
.gm .tv{font-size:22px;font-weight:700;color:#e9c99a}
.gm .clk{display:flex;align-items:center;gap:12px}.gm .clk b{font-size:30px;line-height:1;font-weight:800;color:#ffd766;min-width:42px;text-align:right}
.gm .bar{flex:1;height:14px;background:#2a0f05;overflow:hidden;border-radius:7px}.gm .bar i{display:block;height:100%;background:#f2a922;transform-origin:0 0;transform:scaleX(var(--p,1))}
.gm .low .bar i{background:#ff5a36}.gm .low b{color:#ffb199}
.gm .q{background:#fbeecb;color:#b83a12;border:4px solid #2a0f05;border-radius:22px;padding:14px;font:400 27px/1.15 Shrikhand,Georgia,serif;text-align:center}
.gm input{background:#fffaf0;color:#2a0f05;border:4px solid #f2a922;border-radius:18px;min-height:68px;font-size:26px;font-weight:700;text-align:center;font-family:inherit}
.gm input::placeholder{color:#a5835e;font-weight:500}
.gm button{border-radius:18px;font-family:inherit}
.gm button.big{min-height:72px;font:400 30px Shrikhand,Georgia,serif}
.gm button.go{background:linear-gradient(#ffd766,#f2a922 55%,#df7d16);color:#2a0f05;border:3px solid #fff0bd;box-shadow:0 6px 0 #7a3208}
.gm button.go:active{transform:translateY(4px);box-shadow:0 2px 0 #7a3208}
.gm button.alt{background:none;border:2px solid #e9c99a;font-size:19px;min-height:56px}
.gm .said{background:#160702;border-radius:14px;padding:16px 12px;font-size:28px;font-weight:800;color:#ffd766;text-align:center;overflow-wrap:anywhere;text-transform:uppercase}
.gm .res{padding:20px 16px;text-align:center;font:400 44px/1.05 Shrikhand,Georgia,serif;border-radius:22px}.gm .res small{display:block;font:700 20px/1.3 Rubik,Fredoka,system-ui,sans-serif;margin-top:10px}
.gm .res.ok{background:#1f8a7d;color:#fff}.gm .res.no{background:#2a0f05;color:#fbeecb;font-size:32px}.gm .res.gold{background:linear-gradient(#ffd766,#f2a922);color:#2a0f05}
.gm .cap{border-top:2px solid rgba(242,169,34,.6);padding-top:12px;display:grid;gap:10px}
.gm .cap .ch{font-size:16px;font-weight:700;color:#ffd766;text-align:center}
.gm .cap button:not(.go){background:#3a1407;border:2px solid #f2a922}.gm .cap button{min-height:56px;font-size:20px;font-weight:700}
.gm .cap .r{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.gm .cap button.end{background:none!important;border-color:#ff9a7d!important;color:#ffd3c4;min-height:48px;font-size:17px}
.gm .join{display:grid;gap:10px}
.gm .join div{display:flex;gap:8px}
.gm .join .a{flex:1;display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:62px;font-size:21px;font-weight:700;text-align:left;overflow-wrap:anywhere;line-height:1.1;background:#160702;border:3px solid #8a4417;color:#fbeecb;touch-action:manipulation}
.gm .join .a em{font-style:normal;flex:none;background:#e8701f;color:#fff;border-radius:10px;padding:4px 11px}
.gm .join .a.on{background:#ffd766;color:#2a0f05;border-color:#fff}
.gm .join .x{flex:none;width:92px;padding:4px;font-size:16px;line-height:1.1;background:none;border:2px solid #e9c99a}
.gm .stick{position:sticky;bottom:0;background:linear-gradient(transparent,#4d1c0a 30%);padding:18px 0 12px;margin-bottom:-12px;display:grid}
.gm .who button{display:flex;align-items:center;gap:12px;width:100%;min-height:64px;margin-top:10px;font-size:22px;background:#3a1407;border-color:#f2a922}.gm .who button.go{color:#2a0f05;justify-content:center}.gm .who .dotc{width:26px;height:26px;border-radius:50%;background:var(--c);border:2px solid #fff}
.gm .rows{display:grid;gap:6px}.gm .rows div{display:flex;justify-content:space-between;padding:8px 14px;background:rgba(22,7,2,.6);border-left:9px solid var(--c);border-radius:8px;font-size:19px;font-weight:700}.gm .rows .me{outline:3px solid #ffd766}
/* small phones */
@media (max-height:640px){.gm .cap{gap:8px;padding-top:8px}.gm .cap button{min-height:50px;font-size:18px;padding:8px 10px}.gm .bulb{height:120px}.gm .sm .bulb{height:84px}.gm .h{font-size:34px}.gm .q{font-size:23px;padding:10px}.gm input{min-height:58px}.gm button.big{min-height:60px;font-size:26px}}
`;
  let ctx = null, key = "", timer = null, styled = false, bound = false, endArmed = false, gid = null;
  // What this phone sent, and what is being typed, by question number. pick is the captain's first tap when joining.
  let sent = {}, typing = {}, editing = false, pick = null, late = -1, sentAt = 0;
  const pts = n => `${n} point${n === 1 ? "" : "s"}`;
  const initial = s => { const m = String(s).match(/[\p{L}\p{N}]/u); return m ? m[0].toUpperCase() : "?"; };
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  const ok = t => /[\p{L}\p{N}]/u.test(t || "");
  const box = () => document.getElementById("gmIn");

  function style() {
    if (styled) return; styled = true;
    const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Rubik:wght@500;700;800&family=Shrikhand&display=swap"; document.head.appendChild(l);
  }
  function tick() {
    if (!ctx) return;
    const { S, gotAt } = ctx, left = S.paused ? S.rem : Math.max(0, S.rem - (Date.now() - gotAt)), bar = document.getElementById("gmBar");
    if (bar) {
      bar.style.setProperty("--p", Math.min(1, left / (S.total || 1))); document.getElementById("gmNum").textContent = Math.ceil(left / 1000);
      bar.closest(".clk").classList.toggle("low", left <= 5000);
    }
    // Time's nearly up: send whatever has been typed so far.
    if (S.phase === "q" && !S.paused && left < 350) autoSend();
  }
  function autoSend() {
    const { S } = ctx, t = typing[S.qn];
    if (late === S.qn || !ok(t) || t === sent[S.qn]) return;
    late = S.qn; put(t);
  }
  function put(t) {
    const { S, send } = ctx; t = t.replace(/\s+/g, " ").trim().slice(0, S.maxlen);
    sent[S.qn] = t; typing[S.qn] = t; editing = false; sentAt = Date.now(); send({ t: "ans", n: S.qn, text: t });
  }

  function render(c) {
    style(); ctx = c;
    const { S, me, send, esc } = c, g = c.$("game");
    if (S.gid !== gid) { gid = S.gid; sent = {}; typing = {}; editing = false; pick = null; late = -1; }
    if (!S.paused) endArmed = false;
    if (S.phase !== "q") editing = false;
    if (S.phase !== "check" || !S.groups.some(x => x.label === pick)) pick = null;
    if (S.phase === "lock" && !S.paused) autoSend();
    // If the TV doesn't have this phone's answer (it was paused or offline at that moment), send it again.
    if (S.phase === "q" && !S.paused && !editing && sent[S.qn] && !S.answered.includes(me.id) && Date.now() - sentAt > 1500) { sentAt = Date.now(); send({ t: "ans", n: S.qn, text: sent[S.qn] }); }
    document.body.className = "minds";
    if (!bound) {
      bound = true; g.addEventListener("click", click);
      g.addEventListener("input", e => { if (e.target.id === "gmIn") { typing[ctx.S.qn] = e.target.value; e.target.style.borderColor = ""; } });
      g.addEventListener("submit", e => { if (e.target.id === "gmForm") { e.preventDefault(); submit(); } });
    }
    const p = S.players.find(x => x.id === me.id), h = p ? screen(S, me, esc, p) : stranger(S, esc);
    // Only redraw when something changed, so the keyboard stays up and a tap never lands on a button that moved.
    if (h !== key || !g.querySelector(".gm")) {
      key = h; g.innerHTML = `<div class="gm">${h}</div>`;
      if (box()) { box().value = typing[S.qn] || ""; if (editing) box().focus(); }
    }
    clearInterval(timer); tick(); if (!S.paused) timer = setInterval(tick, 200);
  }
  const mid = (...x) => `<div class="sp"></div>${x.join("")}<div class="sp"></div>`;

  // Not in the game yet: coming back on a different phone, or new?
  function stranger(S, esc) {
    const off = S.players.filter(x => !x.on);
    if (S.screen !== "lobby" && off.length) return mid(`<p class="h">Who are you?</p>`, `<div class="who">${off.map(x => `<button type="button" data-iam="${esc(x.id)}"><span class="dotc" style="--c:${x.col}"></span>${esc(x.name)}</button>`).join("")}${S.full ? "" : `<button type="button" class="go" data-new="1">I'm new</button>`}</div>`);
    if (S.full) return mid(`<p class="h">The game is full</p>`, `<p class="t">Team up with someone who's already in.</p>`);
    return mid(`<p class="h">Joining…</p>`);
  }

  function screen(S, me, esc, p) {
    const isCap = S.captain === me.id, cap = x => isCap && x ? `<div class="cap"><div class="ch">★ You're the captain</div>${x}</div>` : "";
    const btn = (a, t, cls = "") => `<button type="button" class="${cls}" data-cap="${a}">${t}</button>`;
    const bulb = cls => `<div class="${cls || ""}">${MindsArt.bulb(p.col, esc(initial(p.name))).replace(/gb\d+/g, "gbx")}</div>`;
    const look = `<p class="tv">Look at the TV</p>`, name = k => { const x = S.players.find(x => x.k === k); return x ? esc(x.name) : ""; };
    if (S.screen === "lobby") {
      const n = S.players.filter(x => x.on).length;
      return mid(bulb(isCap ? "sm lit" : "lit"), `<p class="h">You're in!</p>`, `<p class="t">${isCap ? n < S.min ? "Waiting for more people to join." : "When everyone has joined, start the show." : "Look at the TV. The show starts soon."}</p>`) + cap(n < S.min ? "" : btn("start", "Start the show", "go"));
    }
    if (S.screen === "final") {
      const r = S.players.slice().sort((a, b) => b.score - a.score), won = p.score > 0 && p.score === r[0].score, place = 1 + r.filter(x => x.score > p.score).length;
      return `<div class="res ${won ? "gold" : "no"}">${won ? "You won!" : `You came ${place}${["th", "st", "nd", "rd"][place > 3 ? 0 : place]}`}<small>${pts(p.score)}</small></div>
        <div class="rows">${r.map(x => `<div class="${x.id === me.id ? "me" : ""}" style="--c:${x.col}"><span>${esc(x.name)}</span><span>${x.score}</span></div>`).join("")}</div><div class="sp"></div>${cap(btn("again", "Play again", "go") + btn("new", "Back to the lobby"))}`;
    }
    if (S.paused) return mid(`<p class="h">Paused</p>`, isCap ? "" : `<p class="tv">Back in a moment</p>`) +
      cap(btn("resume", "Carry on", "go") + (S.phase === "q" ? btn("skip", "Swap this question") : "") + btn("end", endArmed ? "Tap again to end the game" : "End the game", "end"));

    const pause = cap(btn("pause", "❚❚ Pause")), move = cap(`<div class="r">${btn("pause", "❚❚ Pause")}${btn("next", "Move on ▶︎", "go")}</div>`), ph = S.phase;
    if (ph === "intro") return mid(bulb("lit"), `<p class="h">Watch the TV</p>`, `<p class="t">Here's how to play.</p>`) + move;
    if (ph === "round") return mid(bulb(), `<p class="h">${S.round >= S.rounds ? "Double points!" : "Round " + S.round}</p>`, `<p class="t">Get ready.</p>`) + move;
    if (ph === "q" || ph === "lock") {
      const mine = sent[S.qn];
      if (!editing && (mine || S.answered.includes(me.id))) return mid(`<p class="t">You said</p>`, mine ? `<div class="said">${esc(mine)}</div>` : `<p class="h">Answer sent</p>`, look, ph === "q" ? `<button type="button" class="alt" data-edit="1">Change my answer</button>` : "") + pause;
      if (ph === "lock" || !S.q) return mid(`<p class="h">Time's up</p>`, look) + pause;
      return `<div class="clk"><div class="bar"><i id="gmBar"></i></div><b id="gmNum"></b></div><div class="q">${esc(S.q)}</div>
        <form id="gmForm" style="gap:14px"><input id="gmIn" maxlength="${S.maxlen}" placeholder="Type your answer" aria-label="Your answer" autocomplete="off" autocapitalize="sentences" enterkeyhint="send"><button type="submit" class="go big">Send</button></form>
        <p class="t">Say what everyone else will say</p><div class="sp"></div>${pause}`;
    }
    const g = S.groups.find(x => x.ks.includes(p.k));
    if (ph === "check" && isCap && S.groups.length) return `<p class="h" style="font-size:30px">Any the same?</p><p class="t">${pick ? "Now tap the one it matches" : "Tap two answers to join them"}</p>
      <div class="join">${S.groups.map(x => `<div><button type="button" class="a${pick === x.label ? " on" : ""}" data-a="${esc(x.label)}"><span>${esc(x.label)}</span>${x.ks.length > 1 ? `<em>${x.ks.length}</em>` : ""}</button>${x.forms > 1 ? `<button type="button" class="x" data-split="${esc(x.label)}">Pull apart</button>` : ""}</div>`).join("")}</div>
      <div class="sp"></div><div class="stick"><button type="button" class="go big" data-cap="next">All done ▶︎</button></div>`;
    if (ph === "reveal" || ph === "check") {
      const tail = ph === "reveal" ? move : "";
      if (!g) return (S.done && !S.answered.includes(me.id) ? mid(bulb("sm dark"), `<div class="res no">No answer this time</div>`, look) : mid(bulb("think"), look)) + tail;
      if (g.ks.length < 2) return mid(bulb("sm dark"), `<div class="res no">All on your own!<small>Nobody else said ${esc(g.label.toLowerCase())}</small></div>`) + tail;
      return mid(bulb("sm lit"), `<div class="res ok">+${g.pts}<small>You matched with ${g.ks.filter(k => k !== p.k).map(name).filter(Boolean).join(", ").replace(/, ([^,]*)$/, " and $1")}</small></div>`) + tail;
    }
    if (ph === "scores") return mid(`<p class="t">You have</p>`, `<p style="font-weight:800;font-size:84px;line-height:1;color:#ffd766">${p.score}</p>`, `<p class="t">${p.score === 1 ? "point" : "points"}</p>`, look) + move;
    return mid(look) + pause;
  }

  function submit() {
    const { S } = ctx, t = box() ? box().value : "";
    if (S.phase !== "q") return;
    if (!ok(t)) { box().style.borderColor = "#ff5a36"; box().focus(); return; }
    buzz(40); if (box()) box().blur(); put(t); render(ctx);
  }
  function click(e) {
    if (!ctx || ctx.S.game !== "minds") return;
    const { S, me, send } = ctx, b = e.target.closest("button"); if (!b || b.type === "submit") return;
    const d = b.dataset, again = () => render(ctx);
    if (d.edit) { if (S.phase !== "q") return; editing = true; late = -1; delete sent[S.qn]; send({ t: "edit", n: S.qn }); again(); }
    else if (d.a) {
      buzz(30);
      if (!pick) { pick = d.a; send({ t: "cap", a: "hold" }); } else if (pick === d.a) pick = null; else { send({ t: "cap", a: "join", x: pick, y: d.a }); pick = null; }
      again();
    }
    else if (d.split) { buzz(30); pick = null; send({ t: "cap", a: "split", x: d.split }); again(); }
    else if (d.iam) send({ t: "claim", pid: d.iam });
    else if (d.new) send({ t: "new", name: me.name });
    else if (d.cap) {
      if (d.cap === "end" && !endArmed) { endArmed = true; again(); return; } // two taps, so it can't happen by accident
      buzz(30); send({ t: "cap", a: d.cap }); b.disabled = true; setTimeout(() => { b.disabled = false; }, 900);
    }
  }
  function reset() { clearInterval(timer); key = ""; ctx = null; endArmed = false; editing = false; pick = null; }
  return { render, reset };
})();
