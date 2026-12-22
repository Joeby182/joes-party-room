// Say Owt! phone screens. Loaded by play/index.html, which calls SayOwt.render(ctx)
// every time the TV sends new state. Screens are only rebuilt when the step
// changes, so typing is never wiped by an update.
window.SayOwt = (function () {
  const css = `
body.sayowt{background:#1a0b4d;background-image:radial-gradient(90% 60% at 50% 0%,#3a18a0,transparent 70%)}
.sayowt .title{font-family:"Lilita One",Fredoka,system-ui;font-weight:400}
.so{display:flex;flex-direction:column;gap:16px;flex:1}
.so .sp{flex:1}
.so .bigmsg{font:400 34px/1.1 "Lilita One",Fredoka,system-ui;text-align:center;color:#ffd23f}
.so .mid{font-size:21px;text-align:center;font-weight:600;line-height:1.35}
.so .tv{font-size:24px;text-align:center;font-weight:700;color:#22e1ff}
.so .sentence{background:#fffdf6;color:#1b1035;border-radius:18px;padding:14px 16px;font-size:20px;font-weight:700;line-height:1.35}
.so .sentence .gap{display:inline-block;min-width:2.2em;border-bottom:3px solid #ff2d87;color:#ff2d87;text-align:center;font-weight:800}
.so .clockrow{display:flex;align-items:center;gap:12px}
.so .clockrow b{font:400 30px "Lilita One",Fredoka,system-ui;color:#ffd23f;min-width:2.4em;text-align:center}
.so .clockrow b.low{color:#ff5b7b}
.so .bar{flex:1;height:12px;border-radius:999px;background:rgba(255,255,255,.15);overflow:hidden}
.so .bar i{display:block;height:100%;background:#ffd23f;width:calc(var(--p,1)*100%);transition:width .2s linear}
.so label{display:grid;gap:6px;font-weight:700;font-size:18px}
.so textarea{font:600 22px/1.3 Fredoka,system-ui,sans-serif;color:#1b1035;background:#fff;border:3px solid #22e1ff;border-radius:16px;padding:12px 14px;width:100%;resize:none;min-height:96px}
.so textarea:focus{outline:none;border-color:#ffd23f;box-shadow:0 0 0 3px rgba(255,210,63,.4)}
.so .send{min-height:70px;font:400 30px "Lilita One",Fredoka,system-ui;background:#ffd23f;color:#2a1060;border:0;border-radius:20px;box-shadow:0 6px 0 #b48600}
.so .send:active{transform:translateY(3px);box-shadow:0 3px 0 #b48600}
.so .pass{min-height:54px;font-size:20px;background:transparent;border:2px solid rgba(255,255,255,.35);border-radius:16px;color:#d9c2ef}
.so .reader{background:#ff2d87;color:#fff;border-radius:14px;padding:10px 14px;font-weight:700;font-size:19px;text-align:center;margin:0}
.so .sentence.big{font-size:24px;line-height:1.35}
.so .sentence .letter{display:inline-grid;place-items:center;width:36px;height:36px;border-radius:50%;background:#7b2ff0;color:#fff;font:400 22px "Lilita One",Fredoka,system-ui;vertical-align:middle;margin-right:4px}
.so .sentence .fillin{min-width:0;border-bottom:3px solid #ff2d87;color:#d1005f;padding:0 2px}
.so .send:disabled{opacity:.5}
.so .err{color:#ffb3c7;text-align:center;font-weight:700;min-height:1.3em;font-size:18px}
.so .votes{display:grid;gap:12px}
.so .votes button{display:flex;align-items:center;gap:14px;text-align:left;min-height:74px;border:0;border-radius:18px;padding:12px 14px;font-size:21px;font-weight:700;color:#fff;background:var(--kc);box-shadow:0 5px 0 rgba(0,0,0,.35);line-height:1.25}
.so .votes button:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.35)}
.so .votes button i{font:400 26px/1 "Lilita One",Fredoka,system-ui;font-style:normal;background:rgba(255,255,255,.28);border-radius:12px;padding:8px 12px;flex:none}
.so .tick{width:110px;height:110px;border-radius:50%;background:#7dff6a;color:#123b00;display:grid;place-items:center;font-size:64px;margin:0 auto;font-weight:900}
.so .won{background:#ffd23f;color:#2a1060;border-radius:22px;padding:22px;text-align:center;font:400 36px/1.1 "Lilita One",Fredoka,system-ui}
.so .won small{display:block;font:600 20px/1.3 Fredoka,system-ui;margin-top:8px}
.so .score{text-align:center;font-size:20px;font-weight:600}
.so .score b{font:400 30px "Lilita One",Fredoka,system-ui;color:#ffd23f}
.so .rows{display:grid;gap:8px}
.so .rows div{display:flex;justify-content:space-between;background:rgba(255,255,255,.08);border-radius:12px;padding:10px 14px;font-weight:700;font-size:19px}
.so .rows div.me{outline:3px solid #ffd23f}
`;
  const KCOL = ["#ff2d87", "#0fa5d8", "#ff8a00", "#7b2ff0", "#12b76a", "#e5385a", "#00a3a3", "#c2410c", "#6d28d9", "#0e7490", "#be185d", "#4d7c0f", "#b45309", "#1d4ed8"];
  const LETTERS = "ABCDEFGHJKLMNP";
  let styled = false, ctx = null, timer = null, gid = null;
  const mine = {}; // round -> { tok, parts, sent, passed, vote }
  // Kept on the phone, so a refresh still knows which answer is yours.
  try { const k = JSON.parse(localStorage.getItem("pr.sayowt")); if (k && k.gid) { gid = k.gid; Object.assign(mine, k.mine); } } catch (e) {}
  const persist = () => { try { localStorage.setItem("pr.sayowt", JSON.stringify({ gid, mine })); } catch (e) {} };

  function style() {
    if (styled) return; styled = true;
    const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
    if (!document.querySelector('link[href*="Lilita"]')) {
      const l = document.createElement("link"); l.rel = "stylesheet";
      l.href = "https://fonts.googleapis.com/css2?family=Lilita+One&display=swap"; document.head.appendChild(l);
    }
  }
  const R = r => (mine[r] = mine[r] || {});
  const newTok = () => Math.random().toString(36).slice(2, 10);

  function render(c) {
    style();
    ctx = c;
    const { S, me, esc } = c;
    document.body.className = "sayowt";
    const g = c.$("game");
    const p = (S.players || []).find(x => x.id === me.id);
    if (S.gid !== gid) { gid = S.gid; for (const k in mine) delete mine[k]; }
    if (S.screen === "game" && S.phase === "write" && S.prompt) {
      // A new sentence (new round, or the host swapped it): start this round's notes afresh.
      const sig = S.prompt.segs.join("_");
      if (R(S.round).sig !== sig) { mine[S.round] = { sig, tok: newTok(), parts: [] }; persist(); }
    }
    let key, html;
    clearInterval(timer);
    const players = S.players || [];
    const isVip = S.vip === me.id;
    const rdr = players.find(x => x.id === S.reader);
    const isReader = S.reader === me.id;
    // Who taps "Next" on the results: the reader, or the first player if the reader's phone has gone.
    const canMoveOn = isReader || (isVip && (!rdr || !rdr.on));
    const go = (id, label) => `<button type="button" class="send" id="${id}">${label}</button>`;

    if (!p) {
      key = "joining" + !!S.full;
      html = S.full ? `<div class="sp"></div><p class="bigmsg">Sorry, the game is full</p><p class="mid">Share a phone with someone who's already in.</p><div class="sp"></div>`
        : `<div class="sp"></div><p class="bigmsg">Joining…</p><div class="sp"></div>`;
    } else if (S.screen === "lobby") {
      const n = players.length, min = S.minP || 3;
      key = "lobby" + isVip + (n >= min);
      html = isVip
        ? `<div class="sp"></div><p class="bigmsg">You're in!</p><p class="mid">You're in charge of starting the game.</p>
           ${n >= min ? `<p class="mid" style="font-size:18px;opacity:.85">When everyone's joined, tap Start.</p>${go("soStart", "Start the game ▶︎")}` : `<p class="tv">Waiting for at least ${min} players…</p>`}<div class="sp"></div>`
        : `<div class="sp"></div><p class="bigmsg">You're in!</p><p class="mid">Look at the TV.<br>The game starts when everyone's joined.</p><div class="sp"></div>`;
    } else if (S.screen === "final") {
      const order = S.players.slice().sort((a, b) => b.score - a.score);
      const top = order[0]?.score || 0;
      const won = top > 0 && p.score === top;
      key = "final" + S.round + p.score + isVip;
      html = `${won ? `<div class="won">You won!<small>${p.score} point${p.score === 1 ? "" : "s"}. Absolute legend.</small></div>` : `<p class="bigmsg">Game over!</p><p class="score">You got <b>${p.score}</b> point${p.score === 1 ? "" : "s"}</p>`}
        <div class="rows">${order.map((x, i) => `<div class="${x.id === me.id ? "me" : ""}"><span>${esc(x.name)}</span><span>${x.score}</span></div>`).join("")}</div>
        ${isVip ? go("soAgain", "Play again ▶︎") : `<p class="tv">Look at the TV</p>`}`;
    } else if (S.phase === "write") {
      const done = (S.done || []).includes(me.id) || R(S.round).sent || R(S.round).passed;
      if (done) {
        const passed = (S.passed || []).includes(me.id) || R(S.round).passed;
        key = "wdone" + S.round + passed;
        html = `<div class="sp"></div>${passed ? `<p class="bigmsg">You passed</p>` : `<div class="tick">✓</div><p class="bigmsg">Sent!</p>`}<p class="tv">Look at the TV</p><p class="mid" style="font-size:18px;opacity:.8">Waiting for everyone else…</p><div class="sp"></div>`;
      } else if (!S.prompt) {
        key = "wait"; html = `<div class="sp"></div><p class="tv">Look at the TV</p><div class="sp"></div>`;
      } else {
        key = "write" + S.round + S.prompt.segs.join("_") + isReader;
        const n = S.prompt.blanks;
        const sentence = S.prompt.segs.map((s, i) => esc(s) + (i < n ? `<span class="gap">${n > 1 ? i + 1 : "?"}</span>` : "")).join("");
        html = `<div class="clockrow"><div class="bar"><i id="soBar"></i></div><b id="soClock"></b></div>
          ${isReader ? `<p class="reader">📣 You're the reader! Read this out loud first.</p>` : ""}
          <div class="sentence">${sentence}</div>
          ${Array.from({ length: n }, (_, i) => `<label>${n > 1 ? `Gap ${i + 1}` : "Your answer"}<textarea id="soIn${i}" maxlength="80" rows="2" enterkeyhint="${i < n - 1 ? "next" : "send"}" autocomplete="off" autocapitalize="sentences"></textarea></label>`).join("")}
          <button type="button" class="send" id="soSend">Send</button>
          <div class="err" id="soErr" role="alert"></div>
          <button type="button" class="pass" id="soPass">Pass on this one</button>`;
      }
    } else if (S.phase === "vote") {
      const r = R(S.round);
      const voted = (S.voted || []).includes(me.id) || r.vote;
      const choices = (S.entries || []).filter(e => !r.tok || e.tok !== r.tok);
      if (S.reading) {
        const e = (S.entries || [])[S.step];
        const last = S.step >= (S.entries || []).length - 1;
        if (isReader || (canMoveOn && !isReader)) {
          key = "read" + S.round + "_" + S.step;
          const full = e ? S.prompt.segs.map((sg, i) => esc(sg) + (i < S.prompt.blanks ? `<span class="gap fillin">${esc(e.parts[i])}</span>` : "")).join("") : "";
          html = `<p class="reader">📣 ${isReader ? "You're the reader!" : `${esc(rdr ? rdr.name : "The reader")}'s phone has gone, so you're reading.`}</p>
            <p class="mid" style="margin:0">Read this out loud:</p>
            <div class="sentence big"><b class="letter">${esc(e ? e.k : "")}</b> ${full}</div>
            <p class="mid" style="font-size:17px;opacity:.8;margin:0">Answer ${S.step + 1} of ${(S.entries || []).length}</p>
            <div class="sp"></div>${go("soNext", last ? "Start the vote ▶︎" : "Next answer ▶︎")}`;
        } else {
          key = "listen" + S.round;
          html = `<div class="sp"></div><p class="bigmsg">Listen up!</p><p class="mid">${esc(rdr ? rdr.name : "The reader")} is reading out the answers.</p><p class="tv">Look at the TV</p><p class="mid" style="font-size:17px;opacity:.8">You'll vote in a moment.</p><div class="sp"></div>`;
        }
      } else if (voted) {
        key = "voted" + S.round;
        html = `<div class="sp"></div><div class="tick">✓</div><p class="bigmsg">Vote in!</p><p class="tv">Look at the TV</p><div class="sp"></div>`;
      } else if (!choices.length) {
        key = "novote" + S.round;
        html = `<div class="sp"></div><p class="tv">Look at the TV</p><div class="sp"></div>`;
      } else {
        key = "vote" + S.round + choices.map(e => e.k).join("");
        html = `${S.clock ? `<div class="clockrow"><div class="bar"><i id="soBar"></i></div><b id="soClock"></b></div>` : ""}
          <p class="bigmsg" style="font-size:30px">Which is funniest?</p>
          <div class="votes">${choices.map(e => `<button type="button" data-k="${esc(e.k)}" style="--kc:${KCOL[LETTERS.indexOf(e.k) % KCOL.length]}"><i>${esc(e.k)}</i><span>${e.parts.map(esc).join(" … ")}</span></button>`).join("")}</div>`;
      }
    } else {
      const res = S.res || { winners: [] };
      const won = (res.winners || []).some(w => w.id === me.id);
      key = "reveal" + S.round + won + canMoveOn;
      html = `<div class="sp"></div>${won ? `<div class="won">You won the round!<small>+1 point</small></div>` : `<p class="tv" style="font-size:30px">Look at the TV</p>`}
        <p class="score">Your score: <b>${p.score}</b></p><div class="sp"></div>
        ${canMoveOn ? `<p class="mid" style="font-size:17px;opacity:.8;margin:0">Everyone had a good laugh? Tap to move on.</p>${go("soNext", S.round >= S.rounds ? "Final scores ▶︎" : "Next round ▶︎")}` : ""}`;
    }

    let box = g.firstElementChild;
    if (!box || !box.classList.contains("so") || box.dataset.k !== key) {
      g.innerHTML = `<div class="so" data-k="${esc(key)}">${html}</div>`;
      box = g.firstElementChild;
      if (key.startsWith("write")) {
        const r = R(S.round);
        box.querySelectorAll("textarea").forEach((t, i) => { t.value = (r.parts || [])[i] || ""; });
      }
    }
    if (box.querySelector("#soClock")) tick();
  }

  function tick() {
    const run = () => {
      const { S, gotAt } = ctx, el = document.getElementById("soClock");
      if (!el) { clearInterval(timer); return; }
      const left = S.paused ? S.rem : Math.max(0, S.rem - (Date.now() - gotAt));
      const listen = S.paused && S.phase === "write" && left === S.total;
      el.textContent = S.paused ? (listen ? "…" : "II") : Math.ceil(left / 1000);
      el.classList.toggle("low", !S.paused && left <= 10000);
      document.getElementById("soBar").style.setProperty("--p", S.total ? left / S.total : 0);
      // Out of time while typing: send whatever has been typed.
      if (S.phase === "write" && S.clock && !S.paused && left <= 400 && document.getElementById("soSend")) submit(true);
    };
    run();
    timer = setInterval(run, 250);
  }

  function readParts() {
    const out = [];
    for (let i = 0; ; i++) { const t = document.getElementById("soIn" + i); if (!t) break; out.push(t.value.replace(/\s+/g, " ").trim()); }
    return out;
  }
  function submit(auto) {
    const { S, send } = ctx, r = R(S.round);
    if (r.sent || r.passed) return;
    const parts = readParts();
    if (auto) { if (parts.every(x => !x)) return; }
    else if (parts.some(x => !x)) { document.getElementById("soErr").textContent = parts.length > 1 ? "Fill in both gaps, or tap Pass." : "Type something first, or tap Pass."; return; }
    r.sent = true; persist();
    send({ t: "ans", r: S.round, parts: parts.map(x => x || "…"), tok: r.tok });
    try { navigator.vibrate && navigator.vibrate(60); } catch (e) {}
    if (document.activeElement) document.activeElement.blur();
    render(ctx);
  }

  document.addEventListener("input", e => {
    if (!ctx || !e.target.id || !e.target.id.startsWith("soIn")) return;
    const r = R(ctx.S.round); r.parts = r.parts || []; r.parts[+e.target.id.slice(4)] = e.target.value; persist();
    const er = document.getElementById("soErr"); if (er) er.textContent = "";
  });
  document.addEventListener("keydown", e => {
    if (!ctx || e.key !== "Enter" || !e.target.id || !e.target.id.startsWith("soIn")) return;
    e.preventDefault();
    const nx = document.getElementById("soIn" + (+e.target.id.slice(4) + 1));
    if (nx) nx.focus(); else submit(false);
  });
  document.addEventListener("click", e => {
    if (!ctx || !ctx.S || ctx.S.game !== "sayowt") return;
    const { S, send } = ctx;
    if (e.target.closest("#soSend")) { submit(false); return; }
    const one = (sel, msg) => { const b = e.target.closest(sel); if (!b || b.disabled) return false; b.disabled = true; try { navigator.vibrate && navigator.vibrate(40); } catch (e3) {} send(msg); setTimeout(() => { b.disabled = false; }, 2500); return true; };
    if (one("#soStart", { t: "start" })) return;
    if (one("#soAgain", { t: "again" })) return;
    if (one("#soNext", { t: "next", r: S.round, step: S.step })) return;
    if (e.target.closest("#soPass")) {
      const r = R(S.round); if (r.sent || r.passed) return;
      r.passed = true; persist(); send({ t: "ans", r: S.round, pass: true }); render(ctx); return;
    }
    const b = e.target.closest(".so [data-k]");
    if (b && S.phase === "vote") {
      const r = R(S.round); if (r.vote) return;
      r.vote = b.dataset.k; persist();
      try { navigator.vibrate && navigator.vibrate(60); } catch (e2) {}
      send({ t: "vote", r: S.round, k: r.vote });
      render(ctx);
    }
  });

  function reset() { for (const k in mine) delete mine[k]; gid = null; persist(); clearInterval(timer); ctx = null; }
  return { render, reset };
})();
