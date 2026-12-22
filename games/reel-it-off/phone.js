// Reel It Off phone screens. Loaded by play/index.html, which calls ReelOff.render(ctx) every time the TV
// sends new state. Only one phone does anything: the scorer's. Its main screen is a huge +1 and an Undo.
window.ReelOff = (function () {
  const css = `
body.reel{background:#0a1226;background-image:radial-gradient(90% 45% at 50% 0%,#264b86,transparent 80%);background-repeat:no-repeat;font-family:"Saira Condensed",Fredoka,system-ui,sans-serif;color:#f4f7ff}
.ro{display:flex;flex-direction:column;gap:14px;flex:1;user-select:none;-webkit-user-select:none}
.ro .sp{flex:1}.ro p{margin:0;text-align:center}
.ro .h{font:800 46px/1 "Saira Extra Condensed",sans-serif;text-align:center}
.ro .t{font-size:22px;font-weight:500;line-height:1.25;color:#cfd9ee}
.ro .shirt{width:96px;height:auto;display:block;margin:0 auto}
.ro button{border-radius:16px;font-family:inherit;font-weight:700;font-size:22px;min-height:60px;background:#1a2437;border:2px solid #63738f;touch-action:manipulation}
.ro button.go{background:linear-gradient(#ffd06b,#ffb52b 45%,#f08c00);color:#1a0d00;border-color:#ffe2a3;box-shadow:0 6px 0 #8a4b00;font:800 34px/1.05 "Saira Extra Condensed",sans-serif;min-height:88px}
.ro button.go:active{transform:translateY(4px);box-shadow:0 2px 0 #8a4b00}
.ro .cat{background:#fff;color:#0a0f1b;border-radius:14px;padding:12px 14px;font:800 32px/1 "Saira Extra Condensed",sans-serif;text-align:center;text-wrap:balance}
.ro .now{display:grid;grid-template-columns:1fr 1fr;gap:12px}.ro .now div{background:#05080f;border-radius:14px;text-align:center;padding:8px 4px 6px;color:#a9b8d6;font-size:17px;line-height:1}
.ro .now b{display:block;font:800 62px/1 "Saira Extra Condensed",sans-serif;color:#fff}.ro .now .ck b{color:#ffb52b}.ro .now .ck.low b{color:#ff5a4d}
.ro button.plus{flex:1;min-height:230px;font-size:150px;border-radius:34px}
.ro .r{display:grid;grid-template-columns:1fr 1fr;gap:12px}.ro .fix{display:grid;grid-template-columns:84px 1fr 84px;gap:12px;align-items:center}.ro .fix button{font-size:34px;min-height:76px;padding:0}
.ro .fix b{font:800 100px/1 "Saira Extra Condensed",sans-serif;text-align:center}
.ro .res{font-size:24px;font-weight:700}.ro .res.ok{color:#4fe08d}.ro .res.no{color:#ff7a6e}
.ro .end{background:none;border-color:#ff8a80;color:#ffc4be;font-size:19px;min-height:52px}
.ro .alt{font-size:20px;min-height:56px}
.ro .tms{display:grid;gap:10px}.ro .tms div{display:flex;align-items:center;gap:10px;border-left:10px solid var(--c);background:#1a2437;border-radius:12px;padding:0 0 0 12px}
.ro .tms input{flex:1;border:0;background:none;font-size:25px;font-weight:700;font-family:inherit;min-height:62px;padding:0;user-select:text;-webkit-user-select:text}
.ro .tms button{border:0;background:none;color:#a9b8d6;font-size:32px;width:58px;padding:0}.ro .tms span{flex:1;font-size:23px;font-weight:700;padding:11px 0}.ro .tms b{font:800 34px/1 "Saira Extra Condensed",sans-serif;padding-right:16px;color:#ffb52b}
.ro .lv{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.ro .lv button{font-size:20px;min-height:56px;padding:4px}.ro .lv button[aria-pressed=true]{background:#fff;color:#0a0f1b;border-color:#fff}
.ro .sub{font-size:18px;color:#a9b8d6;margin-bottom:-6px}
.ro .tms.six{gap:7px}.ro .tms.six input{min-height:50px}.ro .tms.six button{min-height:50px}
.ro .stick{position:sticky;bottom:0;padding:10px 0 14px;background:linear-gradient(transparent,#0a1226 22%);display:grid}`;
  let styled = false, bound = false, key = "", ctx = null, timer = null, endArmed = false, gid = "", seq = 0, waiting = [], nameT = null, unsent = null;
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  const el = id => document.getElementById(id);
  // Taps count on this screen straight away. waiting holds the ones the TV hasn't confirmed yet.
  const count = () => Math.max(0, ctx.S.count + waiting.filter(w => w.tid === ctx.S.tid).reduce((n, w) => n + w.d, 0));

  function style() {
    if (styled) return; styled = true;
    const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Saira+Condensed:wght@500;700&family=Saira+Extra+Condensed:wght@800&display=swap"; document.head.appendChild(l);
  }
  function live() {
    if (!ctx) return;
    const { S, gotAt } = ctx, n = el("roN"), c = el("roClk");
    if (n && n.textContent !== String(count())) n.textContent = count();
    if (c) { const left = S.phase === "play" ? Math.ceil((S.paused ? S.rem : Math.max(0, S.rem - (Date.now() - gotAt))) / 1000) : 0; c.textContent = left; c.parentNode.classList.toggle("low", left <= 10); }
  }

  function render(c) {
    style(); ctx = c;
    const { S, me, esc } = c, g = c.$("game");
    if (S.gid !== gid) { gid = S.gid; endArmed = false; }
    if (!S.paused) endArmed = false;
    waiting = waiting.filter(w => w.seq > S.seq && w.tid === S.tid && Date.now() - w.at < 8000);
    document.body.className = "reel";
    if (!bound) {
      bound = true; g.addEventListener("click", click);
      g.addEventListener("pointerdown", e => { const b = e.target.closest("[data-tally='1']"); if (b && ctx && ctx.S.game === "reel") { b._touched = Date.now(); tally(1); } });
      g.addEventListener("focusin", e => { if (e.target.dataset.team) e.target.select(); });
      g.addEventListener("input", e => { const d = e.target.dataset; if (!d.team) return; if (unsent && unsent.k !== d.team) unsent(); clearTimeout(nameT); const text = e.target.value; unsent = () => { clearTimeout(nameT); unsent = null; cap("name", { k: +d.team, text }); }; unsent.k = d.team; nameT = setTimeout(unsent, 500); });
      g.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.dataset.team) e.target.blur(); });
    }
    const h = S.captain === me.id ? screen(S, esc) : watcher(S, esc);
    // Only redraw when the screen really changes, so a tap never lands on a button that moved.
    if (h !== key || !g.querySelector(".ro")) { key = h; g.innerHTML = `<div class="ro">${h}</div>`; }
    if (S.screen === "lobby") g.querySelectorAll("input").forEach(i => { const t = S.teams.find(t => t.k === +i.dataset.team); if (t && i !== document.activeElement) i.value = t.name; });
    clearInterval(timer); live(); if (S.phase === "play" && !S.paused) timer = setInterval(live, 200);
  }
  const mid = (...x) => `<div class="sp"></div>${x.join("")}<div class="sp"></div>`;
  const btn = (a, t, cls = "") => `<button type="button" class="${cls}" data-cap="${a}">${t}</button>`;
  const board = (S, esc) => `<div class="tms">${S.teams.slice().sort((a, b) => b.score - a.score).map(t => `<div style="--c:${t.col}"><span>${esc(t.name)}</span><b>${t.score}</b></div>`).join("")}</div>`;

  function watcher(S, esc) {
    const who = S.scorer ? esc(S.scorer.name) : "", gone = !S.scorer || !S.scorer.on;
    return mid(`<p class="h">${gone ? "Nobody's keeping score" : "Just shout!"}</p>`, `<p class="t">${gone ? "You can do it from this phone." : `${who} is keeping score, so you don't need your phone. Watch the TV.`}</p>`) + `<button type="button" class="${gone ? "go" : "alt"}" data-take="1">Keep score on this phone</button>`;
  }

  function screen(S, esc) {
    const up = S.teams.find(t => t.k === S.up);
    if (S.screen === "lobby") return `<p class="h">You're keeping score</p><p class="sub">Tap a name to change it</p>
      <div class="tms${S.teams.length > 4 ? " six" : ""}">${S.teams.map(t => `<div style="--c:${t.col}"><input data-team="${t.k}" maxlength="16" aria-label="Team name" autocomplete="off" enterkeyhint="done">${S.teams.length > S.min ? `<button type="button" data-del="${t.k}" aria-label="Remove this team">×</button>` : ""}</div>`).join("")}</div>
      ${S.teams.length < S.max ? btn("addteam", "+ Add a team", "alt") : ""}<p class="sub">Categories</p><div class="lv">${S.levels.map(([k, t]) => `<button type="button" data-level="${k}" aria-pressed="${k === S.level}">${t}</button>`).join("")}</div><div class="sp"></div><div class="stick">${btn("start", "Kick off ▶︎", "go")}</div>`;
    if (S.screen === "final") return `<p class="h">Full time!</p>${board(S, esc)}<div class="sp"></div>${btn("again", "Play again", "go")}${btn("new", "Change the teams", "alt")}`;
    const ph = S.phase;
    if (S.paused) return mid(`<p class="h">Paused</p>`) + btn("resume", "Carry on ▶︎", "go") + btn("swap", "Swap the category", "alt") + btn("end", endArmed ? "Tap again to end the game" : "End the game", "end");
    if (ph === "how") return mid(`<p class="h">Watch the TV</p>`, `<p class="t">Here's how to play. You'll tap <b>+1</b> for every good answer. Repeats don't count.</p>`) + btn("next", "Let's play ▶︎", "go");
    if (ph === "up") return mid(ReelArt.shirt(up.col), `<p class="h">${esc(up.name)}</p>`, `<p class="t">${S.last ? `${S.target} or more doubles their score.` : "Are they ready?"}</p>`) + btn("next", "Start the clock ▶︎", "go");
    if (ph === "flip") return `<div class="cat">${esc(S.cat)}</div>` + mid(`<p class="h">Get ready to tap</p>`) + btn("swap", "Swap the category", "alt");
    if (ph === "play" || ph === "horn") return `<div class="cat">${esc(S.cat)}</div><div class="now"><div><b id="roN"></b>${S.last ? `of ${S.target}` : "so far"}</div><div class="ck"><b id="roClk"></b>seconds</div></div>
      <button type="button" class="go plus" data-tally="1" aria-label="Add one">+1</button><div class="r"><button type="button" data-tally="-1">Undo</button>${btn("pause", "Pause").replace(">", ph === "horn" ? " disabled>" : ">")}</div>`;
    if (ph === "result") return `<p class="h">${esc(up.name)}</p><p class="t">Is this right?</p><div class="fix"><button type="button" data-tally="-1" aria-label="Take one off">−1</button><b id="roN"></b><button type="button" data-tally="1" aria-label="Add one">+1</button></div>
      <p class="res ${S.last ? S.count >= S.target ? "ok" : "no" : ""}">${S.last ? S.count >= S.target ? "Doubled!" : "Bust!" : ""} Total ${S.after}</p><div class="sp"></div>${btn("next", `Next: ${esc(S.next)} ▶︎`, "go")}`;
    if (ph === "table") return `<p class="h">${S.round === S.turns ? "Before Double or Bust" : `After round ${S.round}`}</p>${board(S, esc)}<div class="sp"></div>${btn("next", S.round === S.turns ? "Double or Bust ▶︎" : `Round ${S.round + 1} ▶︎`, "go")}`;
    return mid(`<p class="h">Double or Bust</p>`, `<p class="t">One turn each. ${S.target} or more doubles their whole score. Fewer, and they get nothing for this round.</p>`) + btn("next", "Let's go ▶︎", "go");
  }

  const cap = (a, more) => ctx && ctx.send({ t: "cap", a, ...more });
  function tally(d) {
    if (d < 0 && count() < 1) return;
    buzz(25); seq = Math.max(seq + 1, Date.now()); // always goes up, even after this page is reloaded
    waiting.push({ seq, d, tid: ctx.S.tid, at: Date.now() }); cap("tally", { d, seq, tid: ctx.S.tid }); live();
  }
  function click(e) {
    if (!ctx || ctx.S.game !== "reel") return;
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if (d.tally) { if (!(d.tally === "1" && Date.now() - (b._touched || 0) < 1500 && e.detail)) tally(+d.tally); return; }
    buzz(30); if (unsent) unsent();
    if (d.take) ctx.send({ t: "take" });
    else if (d.del) cap("delteam", { k: +d.del });
    else if (d.level) cap("level", { v: d.level });
    else if (d.cap) {
      if (d.cap === "end" && !endArmed) { endArmed = true; render(ctx); return; } // two taps, so it can't happen by accident
      if (d.cap === "start" && document.activeElement && document.activeElement.dataset.team) document.activeElement.blur();
      cap(d.cap, { step: ctx.S.step }); b.disabled = true; setTimeout(() => { b.disabled = false; }, 900);
    }
  }
  function reset() { clearInterval(timer); key = ""; ctx = null; endArmed = false; waiting = []; clearTimeout(nameT); unsent = null; }
  return { render, reset };
})();
