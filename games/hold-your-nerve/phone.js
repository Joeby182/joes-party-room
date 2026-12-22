// Hold Your Nerve phone screens. Loaded by play/index.html, which calls HoldNerve.render(ctx) every
// time the TV sends new state. One job per screen: answer, or bank / keep going, or look at the TV.
window.HoldNerve = (function () {
  const css = `
body.nerve{background:#0b1226;background-image:radial-gradient(110% 70% at 50% 0%,#2b4386,transparent 72%);font-family:Jost,Fredoka,system-ui,sans-serif}
.hn{display:flex;flex-direction:column;gap:14px;flex:1}
.hn .sp{flex:1}
.hn p{margin:0;text-align:center}
.hn .pawn{height:150px;width:auto;display:block;margin:0 auto}.hn .pawn.sm{height:96px}.hn .pawn.down{transform:rotate(100deg);opacity:.6}
.hn .h{font:400 38px/1.05 Limelight,Georgia,serif;color:#ffdf96;text-align:center}
.hn .t{font-size:21px;font-weight:600;line-height:1.3}
.hn .tv{font-size:22px;font-weight:600;color:#b9c0dc}
.hn .clk{display:flex;align-items:center;gap:12px}.hn .clk b{font:700 32px/1 Jost,Fredoka,system-ui,sans-serif;color:#ffdf96;min-width:44px;text-align:right}
.hn .bar{flex:1;height:12px;background:rgba(255,255,255,.16);overflow:hidden;border-radius:6px}.hn .bar i{display:block;height:100%;background:#e0ac50;transform-origin:0 0;transform:scaleX(var(--p,1))}
.hn .low .bar i{background:#ff5b72}.hn .low b{color:#ff8a9a}
.hn .q{background:#fbf4e2;color:#1a1c2e;border:2px solid #b9822e;box-shadow:inset 0 0 0 3px #fbf4e2,inset 0 0 0 4px #d9a94e;padding:14px 16px;font-size:22px;font-weight:600;line-height:1.22;text-align:center}
.hn .a{display:grid;gap:12px}
.hn .a button{display:flex;align-items:center;gap:14px;text-align:left;min-height:72px;border:2px solid rgba(255,255,255,.4);border-radius:12px;padding:8px 14px 8px 10px;font-size:22px;font-weight:700;line-height:1.12;color:#fff;background:var(--oc);box-shadow:0 5px 0 rgba(0,0,0,.35);touch-action:manipulation}
.hn .a button:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.35)}
.hn .a i{flex:none;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;font:400 28px Limelight,Georgia,serif;background:rgba(8,12,30,.5);border:2px solid rgba(255,255,255,.55)}
.hn .c0{--oc:#b3243f}.hn .c1{--oc:#2459b5}.hn .c2{--oc:#0f7a5a}.hn .c3{--oc:#7142ae}
.hn .lock{align-self:center;width:130px;height:130px;border-radius:50%;display:grid;place-items:center;background:var(--oc);border:4px solid #ffdf96;font:400 74px/1 Limelight,Georgia,serif;color:#fff}
.hn .two{flex:1;display:grid;grid-template-rows:1fr 1fr;gap:16px;min-height:380px}
.hn .two button{border-radius:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font:400 42px/1 Limelight,Georgia,serif;touch-action:manipulation}
.hn .two small{font:600 21px/1.25 Jost,Fredoka,system-ui,sans-serif}
.hn .two .b{background:linear-gradient(#ffe9ae,#e0ac50 65%,#c08a30);color:#22160a;border:3px solid #fff3cf;box-shadow:0 7px 0 #7d4f14}
.hn .two .g{background:linear-gradient(#e0405a,#8f1227);color:#fff;border:3px solid #ffb7c1;box-shadow:0 7px 0 #4d0815}
.hn .two button:active{transform:translateY(4px);box-shadow:none}
.hn .res{padding:20px 16px;text-align:center;font:400 34px/1.1 Limelight,Georgia,serif;border-radius:16px}.hn .res small{display:block;font:600 20px/1.3 Jost,Fredoka,system-ui,sans-serif;margin-top:8px}
.hn .res.ok{background:#1fa37a;color:#fff}.hn .res.gold{background:linear-gradient(#ffe9ae,#dba545);color:#22160a}.hn .res.no{background:#5e1022;border:2px solid #ff5b72;color:#ffe3e7}
.hn .cap{border-top:1px solid rgba(224,172,80,.5);padding-top:12px;display:grid;gap:10px}
.hn .cap .ch{font-size:16px;font-weight:600;color:#ffdf96;text-align:center}
.hn .cap button{min-height:56px;font-size:20px;font-weight:700;background:#18244c;border:2px solid rgba(224,172,80,.6);border-radius:12px}
.hn .cap button.go,.hn button.go{background:linear-gradient(#ffe9ae,#dba545);color:#22160a;border-color:#fff3cf}
.hn .cap button[aria-pressed=true]{background:#c4213a;border-color:#ffb7c1}
.hn .cap .r{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.hn .cap button.end{background:none;border-color:#ff98a7;color:#ffc4cc;min-height:48px;font-size:17px}
.hn .who button{display:flex;align-items:center;gap:12px;width:100%;min-height:64px;margin-top:10px;font-size:22px;background:#18244c}.hn .who .dotc{width:26px;height:26px;border-radius:50%;background:var(--c);border:2px solid #fff}
.hn .rows{display:grid;gap:6px}.hn .rows div{display:flex;justify-content:space-between;padding:8px 14px;background:rgba(255,255,255,.07);border-left:7px solid var(--c);font-size:19px;font-weight:600}.hn .rows .me{outline:2px solid #ffdf96}
/* small phones */
@media (max-height:640px){.hn .cap{gap:8px;padding-top:8px}.hn .cap button{min-height:50px;font-size:18px;padding:8px 10px}.hn .pawn{height:110px}.hn .pawn.sm{height:72px}.hn .h{font-size:32px}.hn .q{font-size:20px;padding:10px 12px}.hn .a{gap:9px}.hn .a button{min-height:60px}.hn .a i{width:42px;height:42px}}
`;
  const MIX = [["kids", "Kids"], ["family", "Family"], ["adults", "Grown-ups"], ["all", "Everything"]];
  let ctx = null, key = "", timer = null, styled = false, bound = false, endArmed = false, gid = null;
  const picked = {}, chose = {}; // by question number: what this phone sent
  const pts = n => `${n} point${n === 1 ? "" : "s"}`;
  const potAt = (S, r) => S.points.slice(0, r + 1).reduce((a, b) => a + b, 0);
  const initial = s => { const m = String(s).match(/[\p{L}\p{N}]/u); return m ? m[0].toUpperCase() : "?"; };
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

  function style() {
    if (styled) return; styled = true;
    const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Limelight&family=Jost:wght@500;600;700&display=swap"; document.head.appendChild(l);
  }
  const clock = `<div class="clk"><div class="bar"><i id="hnBar"></i></div><b id="hnNum"></b></div>`;
  function tick() {
    if (!ctx || !document.getElementById("hnBar")) return;
    const { S, gotAt } = ctx, left = S.paused ? S.rem : Math.max(0, S.rem - (Date.now() - gotAt)), bar = document.getElementById("hnBar");
    bar.style.setProperty("--p", Math.min(1, left / (S.total || 1))); document.getElementById("hnNum").textContent = Math.ceil(left / 1000);
    bar.closest(".clk").classList.toggle("low", left <= 5000);
  }

  function render(c) {
    style(); ctx = c;
    const { S, me, esc } = c, g = c.$("game");
    if (S.gid !== gid) { gid = S.gid; [picked, chose].forEach(o => Object.keys(o).forEach(k => delete o[k])); }
    if (!S.paused) endArmed = false;
    resend(S, c);
    document.body.className = "nerve";
    if (!bound) { bound = true; g.addEventListener("click", click); }
    const p = S.players.find(x => x.id === me.id);
    const h = p ? screen(S, me, esc, p) : stranger(S, esc);
    // Only redraw when something changed, so a tap never lands on a button that just moved.
    if (h !== key || !g.querySelector(".hn")) { key = h; g.innerHTML = `<div class="hn">${h}</div>`; }
    clearInterval(timer); tick(); if (!S.paused) timer = setInterval(tick, 200);
  }
  // If the TV doesn't have this phone's tap (it was paused or offline at that moment), send it again.
  let sentAt = 0;
  function resend(S, { me, send }) {
    if (S.paused || Date.now() - sentAt < 1500) return;
    if (S.phase === "q" && picked[S.qn] !== undefined && !S.answered.includes(me.id)) { sentAt = Date.now(); send({ t: "ans", n: S.qn, o: picked[S.qn] }); }
    else if (S.phase === "decide" && chose[S.qn] && !S.decided.includes(me.id)) { sentAt = Date.now(); send({ t: "dec", n: S.qn, d: chose[S.qn] }); }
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
    const pawn = cls => NerveArt.pawn(p.col, esc(initial(p.name))).replace('class="pawn"', `class="pawn ${cls || ""}"`).replace(/pw\d+/g, "pwx");
    if (S.screen === "lobby") return mid(pawn(isCap ? "sm" : ""), `<p class="h">You're in!</p>`, `<p class="t">${isCap ? "When everyone has joined, start the show." : "Look at the TV. The show starts soon."}</p>`) +
      cap(`<div class="r">${MIX.map(([k, l]) => `<button type="button" data-cap="mix" data-mix="${k}" aria-pressed="${S.mix === k}">${l}</button>`).join("")}</div>${btn("start", "Start the show", "go")}`);
    if (S.screen === "final") {
      const r = S.players.slice().sort((a, b) => b.score - a.score), won = p.score > 0 && p.score === r[0].score, place = 1 + r.filter(x => x.score > p.score).length;
      return `<div class="res ${won ? "gold" : "ok"}" ${won ? "" : 'style="background:#18244c"'}>${won ? "You won!" : `You came ${place}${["th", "st", "nd", "rd"][place > 3 ? 0 : place]}`}<small>${pts(p.score)}</small></div>
        <div class="rows">${r.map(x => `<div class="${x.id === me.id ? "me" : ""}" style="--c:${x.col}"><span>${esc(x.name)}</span><span>${x.score}</span></div>`).join("")}</div><div class="sp"></div>${cap(btn("again", "Play again", "go") + btn("new", "Back to the lobby"))}`;
    }
    if (S.paused) return mid(`<p class="h">Paused</p>`, isCap ? "" : `<p class="tv">Back in a moment</p>`) +
      cap(btn("resume", "Carry on", "go") + (S.phase === "q" ? btn("skip", "Swap this question") : "") + btn("end", endArmed ? "Tap again to end the game" : "End the game", "end"));

    const pause = cap(btn("pause", "❚❚ Pause")), move = cap(`<div class="r">${btn("pause", "❚❚ Pause")}${btn("next", "Move on ▶︎", "go")}</div>`);
    const look = `<p class="tv">Look at the TV</p>`, ph = S.phase, pot = S.rung ? potAt(S, S.rung - 1) : 0;
    if (ph === "intro") return mid(pawn(), `<p class="h">Watch the TV</p>`, `<p class="t">Here's how to play.</p>`) + move;
    if (ph === "round") return mid(pawn(), `<p class="h">Round ${S.round}</p>`, `<p class="t">Get ready.</p>`) + move;
    if (ph === "board") return mid(`<p class="t">You have</p>`, `<p class="h" style="font:700 72px/1 Jost,Fredoka,sans-serif">${p.score}</p>`, `<p class="t">${p.score === 1 ? "point" : "points"}</p>`, look) + move;
    // Just gone out on this question: say what the answer was.
    const r = S.res && S.res[me.id];
    if (ph === "reveal" && r) {
      if (r.ok && p.st === "bank") return mid(pawn("sm"), `<div class="res gold">Top of the ladder!<small>${pts(p.got)} banked</small></div>`) + move;
      if (r.ok) return mid(pawn("sm"), `<div class="res ok">Correct!<small>${pts(potAt(S, S.rung))} at stake</small></div>`, look) + move;
      return mid(pawn("sm down"), `<div class="res no">${r.o < 0 ? "Too slow!" : "Wrong!"}<small>${r.lost ? `You lost ${pts(r.lost)}.` : "You're out of this round."}</small></div>`, `<p class="t">It was ${"ABCD"[S.correct]}: ${esc(S.q.opts[S.correct])}</p>`) + move;
    }
    if (p.st === "bank") return mid(pawn("sm"), `<div class="res gold">Banked!<small>${pts(p.got)} safe</small></div>`, `<p class="t">Put your feet up until the next round.</p>`) + pause;
    if (p.st === "out") return mid(pawn("sm down"), `<p class="h">You're out</p>`, `<p class="t">Back in next round.</p>`, look) + pause;
    if (p.st === "wait") return mid(pawn(), `<p class="h">You're in!</p>`, `<p class="t">You'll play from the next round.</p>`) + pause;
    if (ph === "q" || ph === "lock") {
      const mine = picked[S.qn], done = mine !== undefined || S.answered.includes(me.id);
      if (done) return mid(mine === undefined ? "" : `<div class="lock c${mine}">${"ABCD"[mine]}</div>`, `<p class="h">Locked in</p>`, look) + pause;
      if (ph === "lock" || !S.q) return mid(`<p class="h">Time's up</p>`, look) + pause;
      return `${clock}<div class="q">${esc(S.q.text)}</div><div class="a">${S.q.opts.map((o, i) => `<button type="button" class="c${i}" data-o="${i}"><i>${"ABCD"[i]}</i><span>${esc(o)}</span></button>`).join("")}</div><div class="sp"></div>${pause}`;
    }
    if (ph === "decide") {
      const d = chose[S.qn];
      if (d || S.decided.includes(me.id)) return mid(`<p class="h">${d === "bank" ? "Banked!" : d === "go" ? "You're going on" : "Decided"}</p>`, `<p class="t">${d === "bank" ? pts(potAt(S, S.rung)) + " safe" : d === "go" ? "Hold your nerve." : ""}</p>`, look) + pause;
      return `${clock}<div class="two"><button type="button" class="b" data-d="bank">Bank<small>Keep your ${pts(potAt(S, S.rung))}</small></button><button type="button" class="g" data-d="go">Keep going<small>Play for ${S.points[S.rung + 1]} more, or lose it all</small></button></div><p style="font-size:16px;color:#b9c0dc">If you don't tap, we'll bank it for you.</p>${pause}`;
    }
    if (ph === "fate") return mid(pawn("sm"), `<p class="h">Still in</p>`, `<p class="t">Next one is worth ${pts(S.points[S.rung + 1])}.</p>`) + pause;
    return mid(look) + pause;
  }

  function click(e) {
    if (!ctx || ctx.S.game !== "nerve") return;
    const { S, me, send } = ctx, b = e.target.closest("button"); if (!b) return;
    const d = b.dataset, again = () => render(ctx);
    if (d.o !== undefined) { if (S.phase !== "q" || picked[S.qn] !== undefined) return; picked[S.qn] = +d.o; buzz(40); sentAt = Date.now(); send({ t: "ans", n: S.qn, o: +d.o }); again(); }
    else if (d.d) { if (S.phase !== "decide" || chose[S.qn]) return; chose[S.qn] = d.d; buzz(40); sentAt = Date.now(); send({ t: "dec", n: S.qn, d: d.d }); again(); }
    else if (d.iam) send({ t: "claim", pid: d.iam });
    else if (d.new) send({ t: "new", name: me.name });
    else if (d.cap) {
      if (d.cap === "end" && !endArmed) { endArmed = true; again(); return; } // two taps, so it can't happen by accident
      buzz(30); send({ t: "cap", a: d.cap, mix: d.mix }); b.disabled = true; setTimeout(() => { b.disabled = false; }, 900);
    }
  }
  function reset() { clearInterval(timer); key = ""; ctx = null; endArmed = false; }
  return { render, reset };
})();
