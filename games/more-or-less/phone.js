// More or Less phone screens. Loaded by play/index.html, which calls MoreLess.render(ctx) every time the
// TV sends new state. One job per screen: tap MORE or LESS, or look at the TV.
window.MoreLess = (function () {
  const css = `
body.more{background:#16131f;font-family:Archivo,Fredoka,system-ui,sans-serif;transition:background .3s}
body.more .top{color:#fff}body.more .top .muted,body.more .status{color:rgba(255,255,255,.85)}
body.more #leaveBtn{background:rgba(22,19,31,.55);border-color:rgba(255,255,255,.35);color:#fff}
.mo{display:flex;flex-direction:column;gap:12px;flex:1;color:#fff}
.mo>*{flex-shrink:0}.mo .sp{flex:1}.mo p{margin:0;text-align:center}
.mo .arw{width:1em;height:1em;flex:none;display:block}
.mo .hts{display:inline-flex;gap:5px;font-size:46px;justify-content:center}.mo .hts svg{width:1em;height:.96em;fill:#ff4b5c;stroke:#fff;stroke-width:1.6;overflow:visible}.mo .hts .gone{fill:none;stroke:rgba(255,255,255,.5);stroke-width:2.2}
.mo .life{display:flex;align-items:center;justify-content:center;gap:12px}
.mo .mtr .hts{font-size:21px;gap:2px}
.mo .mtr{display:flex;align-items:center;gap:12px;font-weight:750;font-size:17px}
.mo .mtr .trk{flex:1;height:12px;border-radius:6px;background:rgba(22,19,31,.4);overflow:hidden}.mo .mtr .trk i{display:block;height:100%;background:#fff;transform-origin:0 0;transform:scaleX(var(--p,1))}
.mo .mtr b{font-weight:900;font-size:28px;min-width:38px;text-align:right;line-height:1}
.mo .low .trk i{background:#ff8d98}
.mo .known{background:rgba(22,19,31,.5);border-radius:14px;padding:10px 14px;text-align:center;font-size:18px;font-weight:650;line-height:1.2;text-wrap:balance}
.mo .known b{display:block;font-size:30px;font-weight:900;font-stretch:88%;line-height:1.1;margin-top:2px}
.mo .new{text-align:center;display:grid;justify-items:center;gap:4px}
.mo .new img{height:clamp(56px,13vh,130px)}
.mo .new b{font-size:26px;font-weight:850;line-height:1.1;text-wrap:balance}
.mo .two{display:grid;grid-template-rows:1fr 1fr;gap:12px;flex:1 0 auto;min-height:176px;max-height:380px}
.mo .two button{border-radius:20px;display:flex;align-items:center;justify-content:center;gap:12px;font-size:46px;font-weight:900;font-stretch:112%;letter-spacing:-.02em;border:0;touch-action:manipulation;padding:0}
.mo .m{background:#fff;color:#16131f}.mo .l{background:#16131f;color:#fff}
.mo .two .m{box-shadow:0 6px 0 rgba(22,19,31,.4)}.mo .two .l{box-shadow:0 6px 0 rgba(255,255,255,.28)}
.mo .two button:active{transform:translateY(4px);box-shadow:none}
.mo .pick{align-self:center;display:flex;align-items:center;gap:14px;border-radius:22px;padding:18px 30px;font-size:52px;font-weight:900;font-stretch:112%;letter-spacing:-.02em;line-height:1}
.mo .h{font-size:40px;font-weight:900;font-stretch:108%;line-height:1.02;letter-spacing:-.01em}
.mo .t{font-size:21px;font-weight:600;line-height:1.3}
.mo .num{font-size:19px;font-weight:650;line-height:1.3}.mo .num b{display:block;font-size:34px;font-weight:900;font-stretch:88%;line-height:1.15}
.mo .cap{border-top:2px solid rgba(255,255,255,.28);padding-top:12px;display:grid;gap:10px}
.mo .cap .ch{font-size:16px;font-weight:700;text-align:center}
.mo .cap button,.mo .who button{min-height:54px;font-size:19px;font-weight:750;background:rgba(22,19,31,.55);border:2px solid rgba(255,255,255,.4);border-radius:14px;color:#fff;padding:8px 10px}
.mo .cap button.go,.mo .who button.go,.mo .cap button[aria-pressed=true]{background:#fff;color:#16131f;border-color:#fff}
.mo .cap .r{display:grid;grid-template-columns:1fr 1fr;gap:10px}.mo .cap .r3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.mo .cap .r3 button{font-size:17px}
.mo .who button{display:flex;align-items:center;gap:12px;width:100%;min-height:64px;margin-top:10px;font-size:22px}.mo .who i{width:28px;height:28px;border-radius:8px;background:var(--c)}
.mo .ini{width:104px;height:104px;border-radius:28px;background:var(--c);display:grid;place-items:center;font-size:62px;font-weight:900;margin:0 auto;box-shadow:0 0 0 5px rgba(255,255,255,.9)}
.mo .rows{display:grid;gap:6px}.mo .rows div{display:flex;justify-content:space-between;gap:10px;padding:9px 14px;background:rgba(22,19,31,.5);border-radius:12px;font-size:18px;font-weight:650}.mo .rows .me{background:#fff;color:#16131f}
@media (max-height:720px){.mo .two{min-height:156px}.mo .new img{height:62px}}
@media (max-height:640px){.mo{gap:9px}.mo .known{padding:7px 12px;font-size:16px}.mo .known b{font-size:24px}.mo .new b{font-size:22px}.mo .new img{height:58px}.mo .two{min-height:150px;gap:10px}.mo .two button{font-size:38px;border-radius:16px}.mo .cap{padding-top:8px;gap:8px}.mo .cap button{min-height:46px;font-size:17px}.mo .h{font-size:33px}.mo .ini{width:76px;height:76px;font-size:46px;border-radius:20px}.mo .pick{font-size:42px;padding:14px 24px}}
`;
  const LEVELS = [["gentle", "Gentle"], ["family", "Family"], ["fiendish", "Fiendish"]];
  let ctx = null, key = "", timer = null, styled = false, bound = false, endArmed = false, gid = null, sentAt = 0;
  const picked = {}; // by question number: what this phone sent
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  const word = d => d === "more" ? "MORE" : "LESS";
  const right = n => `${n} right`;

  function style() {
    if (styled) return; styled = true;
    const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,500..900&display=swap"; document.head.appendChild(l);
  }
  function tick() {
    const bar = document.getElementById("moBar"); if (!ctx || !bar) return;
    const { S, gotAt } = ctx, left = S.paused ? S.rem : Math.max(0, S.rem - (Date.now() - gotAt));
    bar.style.setProperty("--p", Math.min(1, left / (S.total || 1))); document.getElementById("moNum").textContent = Math.ceil(left / 1000);
    bar.closest(".mtr").classList.toggle("low", left <= 5000);
  }
  function render(c) {
    style(); ctx = c;
    const { S, me, esc } = c, g = c.$("game");
    if (S.gid !== gid) { gid = S.gid; Object.keys(picked).forEach(k => delete picked[k]); }
    if (!S.paused) endArmed = false;
    resend(S, c);
    document.body.className = "more";
    if (!bound) { bound = true; g.addEventListener("click", click); }
    const p = S.players.find(x => x.id === me.id);
    // The phone takes the colour of the thing being asked about, the same as that half of the TV.
    const showing = S.screen === "game" && !S.paused && ["ask", "lock", "spin", "result"].includes(S.phase) && S.b;
    document.body.style.backgroundColor = showing ? S.b.col : S.screen === "lobby" || S.screen === "final" ? "#5a34b3" : "";
    const h = p ? screen(S, me, esc, p) : stranger(S, esc);
    // Only redraw when something changed, so a tap never lands on a button that just moved.
    if (h !== key || !g.querySelector(".mo")) { key = h; g.innerHTML = `<div class="mo">${h}</div>`; }
    clearInterval(timer); tick(); if (!S.paused) timer = setInterval(tick, 200);
  }
  // If the TV doesn't have this phone's tap (it was paused or offline at that moment), send it again.
  function resend(S, { me, send }) {
    if (S.paused || Date.now() - sentAt < 1500 || S.phase !== "ask" || !picked[S.qn] || S.answered.includes(me.id)) return;
    sentAt = Date.now(); send({ t: "ans", n: S.qn, d: picked[S.qn] });
  }
  const mid = (...x) => `<div class="sp"></div>${x.join("")}<div class="sp"></div>`;
  const chip = (d, extra = "") => `<div class="pick ${d === "more" ? "m" : "l"}">${MoreArt.arrow(d)}${word(d)}</div>${extra}`;

  // Not in the game yet: coming back on a different phone, or new?
  function stranger(S, esc) {
    const off = S.players.filter(x => !x.on);
    if (S.screen !== "lobby" && off.length) return mid(`<p class="h">Who are you?</p>`, `<div class="who">${off.map(x => `<button type="button" data-iam="${esc(x.id)}"><i style="--c:${x.col}"></i>${esc(x.name)}</button>`).join("")}${S.full ? "" : `<button type="button" class="go" data-new="1">I'm new</button>`}</div>`);
    if (S.full) return mid(`<p class="h">The game is full</p>`, `<p class="t">Team up with someone who's already in.</p>`);
    return mid(`<p class="h">Joining…</p>`);
  }

  function screen(S, me, esc, p) {
    const isCap = S.captain === me.id, cap = x => isCap && x ? `<div class="cap"><div class="ch">You're the captain</div>${x}</div>` : "";
    const btn = (a, t, cls = "") => `<button type="button" class="${cls}" data-cap="${a}">${t}</button>`;
    const badge = `<div class="ini" style="--c:${p.col}">${esc((String(p.name).match(/[\p{L}\p{N}]/u) || ["?"])[0].toUpperCase())}</div>`;
    const inIt = p.st === "in", lives = MoreArt.hearts(p.lives, S.lives), look = `<p class="t">Look at the TV</p>`;
    if (S.screen === "lobby") return mid(badge, `<p class="h">You're in!</p>`, `<p class="t">${isCap ? "When everyone has joined, start the game." : "Look at the TV. The game starts soon."}</p>`) +
      cap(`<div class="r3">${LEVELS.map(([k, l]) => `<button type="button" data-cap="level" data-level="${k}" aria-pressed="${S.level === k}">${l}</button>`).join("")}</div>${btn("start", "Start the game", "go")}`);
    if (S.screen === "final") {
      const won = S.winners.includes(me.id), best = S.best.includes(me.id), rows = S.players.slice().sort((a, b) => S.winners.includes(b.id) - S.winners.includes(a.id) || b.last - a.last || b.right - a.right), at = rows.findIndex(x => x.id === me.id);
      if (rows.length > 4) rows.splice(0, rows.length, ...rows.slice(0, at > 3 ? 3 : 4), ...(at > 3 ? [rows[at]] : [])); // the TV has the full list
      return mid(`<p class="h">${S.solo ? right(p.right) : won ? S.winners.length > 1 ? "It's a draw!" : "You won!" : best ? "Best of the rest!" : "Good game!"}</p>`, S.solo ? "" : `<p class="t">You got ${right(p.right)}.</p>`,
        S.solo ? "" : `<div class="rows">${rows.map(x => `<div class="${x.id === me.id ? "me" : ""}"><span>${esc(x.name)}</span><span>${right(x.right)}</span></div>`).join("")}</div>`) + cap(btn("again", "Play again", "go") + btn("new", "Back to the lobby"));
    }
    if (S.paused) return mid(`<p class="h">Paused</p>`, isCap ? "" : `<p class="t">Back in a moment</p>`) +
      cap(btn("resume", "Carry on", "go") + (S.phase === "ask" || S.phase === "lock" ? btn("skip", "Swap this question") : "") + btn("end", endArmed ? "Tap again to end the game" : "End the game"));

    const pause = cap(btn("pause", "Pause")), move = cap(`<div class="r">${btn("pause", "Pause")}${btn("next", "Move on", "go")}</div>`), ph = S.phase, mine = picked[S.qn];
    if (ph === "intro") return mid(badge, `<p class="h">Watch the TV</p>`, `<p class="t">Here's how to play.</p>`) + move;
    if (ph === "first" || ph === "slide") return mid(inIt ? `<div class="life">${lives}</div>` : "", `<p class="h">Get ready</p>`, inIt ? "" : `<p class="t">You're playing for best of the rest.</p>`) + (ph === "first" ? move : pause);
    if (ph === "ask") {
      if (mine || S.answered.includes(me.id)) return mid(mine ? chip(mine) : "", `<p class="h">Locked in</p>`, look) + pause;
      return `<div class="mtr">${inIt ? lives : "Best of the rest"}<div class="trk"><i id="moBar"></i></div><b id="moNum"></b></div>
        <div class="known">${esc(S.a.label)}<b>${esc(S.a.num)}${S.a.under && !/illion/.test(S.a.under) ? " " + esc(S.a.under.replace(/(, )?roughly$/, "")) : ""}</b></div>
        <div class="new"><img src="../games/more-or-less/pics/${S.b.pic}.webp" alt=""><b>${esc(S.b.label)}</b></div>
        <div class="two"><button type="button" class="m" data-d="more">${MoreArt.arrow("more")}MORE</button><button type="button" class="l" data-d="less">${MoreArt.arrow("less")}LESS</button></div>${isCap ? `<div class="cap">${btn("pause", "Pause")}</div>` : ""}`;
    }
    if (ph === "lock" || ph === "spin") return mid(mine ? chip(mine) : `<p class="h">Time's up</p>`, look) + pause;
    if (ph === "result") {
      const r = S.res && S.res.p[me.id], num = `<p class="num">${esc(S.b.label)}<b>${esc(S.b.num)}</b>${esc(S.b.under)}</p>`;
      if (!r) return mid(look) + move;
      const head = r.ok ? "Right!" : r.out ? "You're out!" : r.pick ? "Wrong!" : "Too slow!";
      const sub = r.ok ? "" : S.spared && inIt ? "Everyone went wrong, so nobody loses a life." : r.out ? "Keep guessing. You can still be best of the rest." : r.lost ? "That's a life gone." : "";
      return mid(`<p class="h">${head}</p>`, inIt ? `<div class="life">${lives}</div>` : "", sub ? `<p class="t">${sub}</p>` : "", num) + move;
    }
    return mid(look) + pause;
  }

  function click(e) {
    if (!ctx || ctx.S.game !== "moreless") return;
    const { S, me, send } = ctx, b = e.target.closest("button"); if (!b) return;
    const d = b.dataset, again = () => render(ctx);
    if (d.d) { if (S.phase !== "ask" || S.paused || picked[S.qn]) return; picked[S.qn] = d.d; buzz(40); sentAt = Date.now(); send({ t: "ans", n: S.qn, d: d.d }); again(); }
    else if (d.iam) send({ t: "claim", pid: d.iam });
    else if (d.new) send({ t: "new", name: me.name });
    else if (d.cap) {
      if (d.cap === "end" && !endArmed) { endArmed = true; again(); return; } // two taps, so it can't happen by accident
      buzz(30); send({ t: "cap", a: d.cap, level: d.level }); b.disabled = true; setTimeout(() => { b.disabled = false; }, 900);
    }
  }
  function reset() { clearInterval(timer); key = ""; ctx = null; endArmed = false; document.body.style.backgroundColor = ""; }
  return { render, reset };
})();
