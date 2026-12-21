// Celebrity Imposter phone screens. Loaded by play/index.html, which calls
// CelebImp.render(ctx) every time the TV sends new state.
// Each phone makes its own key pair. The TV locks every secret card with the
// phone's public key, so only that phone can open its own card.
window.CelebImp = (function () {
  const css = `
body.ci{background:#0b0414;background-image:radial-gradient(90% 55% at 50% 0%,rgba(124,58,237,.6),transparent 70%),linear-gradient(#12061f,#07020d)}
.ci .title{font-family:Unbounded,Fredoka,system-ui;font-weight:900}
.cx{display:flex;flex-direction:column;gap:16px;flex:1}
.cx .sp{flex:1}
.cx .bigmsg{font:900 30px/1.12 Unbounded,system-ui;text-align:center;color:#fff;text-shadow:0 0 16px rgba(232,121,249,.7)}
.cx .mid{font-size:21px;text-align:center;font-weight:600;line-height:1.35}
.cx .tv{font-size:23px;text-align:center;font-weight:700;color:#38f0ff}
.cx .cat{align-self:center;background:rgba(177,75,255,.2);border:2px solid #b14bff;border-radius:999px;padding:4px 16px;font-size:18px;font-weight:700;color:#f1dcff}
.cx .btn{min-height:76px;font:900 24px Unbounded,system-ui;background:linear-gradient(180deg,#c86bff,#8b2cf5);color:#fff;border:2px solid #e7c2ff;border-radius:22px;box-shadow:0 0 22px rgba(177,75,255,.55),0 6px 0 #4c1694;touch-action:manipulation}
.cx .btn:active{transform:translateY(3px);box-shadow:0 0 22px rgba(177,75,255,.55),0 3px 0 #4c1694}
.cx .btn.gold{background:#ffd54a;color:#1a0833;border-color:#fff3b0;box-shadow:0 6px 0 #a67f00}
.cx .btn.plain{background:transparent;box-shadow:none;border:2px solid rgba(255,255,255,.35);color:#e9dcff;font:700 19px Fredoka,system-ui;min-height:56px}
.cx .reveal{min-height:52vh;border-radius:28px;border:3px dashed #e879f9;background:rgba(124,58,237,.18);display:grid;place-items:center;text-align:center;padding:20px;font:900 28px/1.2 Unbounded,system-ui;color:#fff}
.cx .reveal small{display:block;font:600 18px/1.35 Fredoka,system-ui;color:#d9c2ef;margin-top:12px}
.cx .card{border-radius:26px;padding:24px 18px;text-align:center;display:grid;gap:10px;background:linear-gradient(160deg,#2a0f52,#140726);border:3px solid #ffd54a;box-shadow:0 0 40px rgba(255,213,74,.35)}
.cx .card .lab{font-size:18px;font-weight:600;color:#d9c2ef}
.cx .card .name{font:900 clamp(30px,9vw,44px)/1.05 Unbounded,system-ui;color:#ffd54a;text-shadow:0 0 18px rgba(255,213,74,.6);word-break:break-word}
.cx .card.imp{border-color:#ff3b6b;box-shadow:0 0 50px rgba(255,59,107,.5)}
.cx .card.imp .name{color:#ff3b6b;text-shadow:0 0 18px rgba(255,59,107,.7)}
.cx .card .tip{font-size:17px;font-weight:600;color:#fff;opacity:.9}
.cx input.txt{font:700 26px Fredoka,system-ui;color:#1a0833;background:#fff;border:3px solid #38f0ff;border-radius:18px;padding:14px 16px;width:100%;text-align:center}
.cx input.txt:focus{outline:none;border-color:#ffd54a;box-shadow:0 0 0 3px rgba(255,213,74,.4)}
.cx .count{font-size:15px;text-align:right;color:#d9c2ef;margin-top:-8px}
.cx .err{color:#ffb3c7;text-align:center;font-weight:700;min-height:1.3em;font-size:19px}
.cx .clockrow{display:flex;align-items:center;gap:12px}
.cx .clockrow b{font:900 26px Unbounded,system-ui;color:#ffd54a;min-width:2.4em;text-align:center}
.cx .clockrow b.low{color:#ff3b6b}
.cx .bar{flex:1;height:12px;border-radius:999px;background:rgba(255,255,255,.15);overflow:hidden}
.cx .bar i{display:block;height:100%;background:#b14bff;width:calc(var(--p,1)*100%);transition:width .2s linear}
.cx .votes{display:grid;gap:12px}
.cx .votes button{display:flex;align-items:center;gap:14px;min-height:72px;border-radius:20px;padding:10px 16px;font:800 24px Fredoka,system-ui;color:#1a0833;background:var(--c);border:0;box-shadow:0 5px 0 rgba(0,0,0,.4);text-align:left;touch-action:manipulation}
.cx .votes button:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.4)}
.cx .votes button i{width:44px;height:44px;border-radius:50%;background:#1a0833;color:var(--c);display:grid;place-items:center;font:900 20px Unbounded;font-style:normal;flex:none}
.cx .tick{width:110px;height:110px;border-radius:50%;background:#6dff9e;color:#062b14;display:grid;place-items:center;font-size:64px;margin:0 auto;font-weight:900}
.cx .won{border-radius:24px;padding:22px;text-align:center;font:900 32px/1.1 Unbounded,system-ui}
.cx .won small{display:block;font:600 20px/1.3 Fredoka,system-ui;margin-top:8px}
.cx .won.yes{background:#6dff9e;color:#062b14}
.cx .won.no{background:rgba(255,255,255,.1);color:#fff}
.cx .facts{display:grid;gap:8px}
.cx .facts div{display:flex;justify-content:space-between;gap:10px;background:rgba(255,255,255,.08);border-radius:12px;padding:10px 14px;font-weight:700;font-size:19px}
.cx .facts div b{color:#ffd54a;text-align:right}
.cx .facts div.me{outline:3px solid #ffd54a}
.cx .turnbox{text-align:center;font:900 26px/1.2 Unbounded,system-ui;color:#ffd54a}
`;
  const PCOL = ["#ffd54a", "#38f0ff", "#6dff9e", "#ff9ad5", "#ffb86b", "#c4a8ff", "#9ff5e6", "#fff08a", "#ff8f8f", "#b3ff6b", "#8fb7ff", "#f2b8ff"];
  let styled = false, ctx = null, timer = null;
  let keys = null, keyBusy = null, lastKeySend = 0;
  const local = { gid: null, open: {}, peek: false, sentClue: {}, pending: null, voted: {}, guessSent: {}, draft: "" };
  const cardCache = {}; // ct -> card
  let aesKey = null, aesFor = "";

  function style() {
    if (styled) return; styled = true;
    const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
    if (!document.querySelector('link[href*="Unbounded"]')) {
      const l = document.createElement("link"); l.rel = "stylesheet";
      l.href = "https://fonts.googleapis.com/css2?family=Unbounded:wght@800;900&display=swap"; document.head.appendChild(l);
    }
  }

  /* ---------- keys and secret cards ---------- */
  const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function myKeys() {
    if (keys) return keys;
    if (keyBusy) return keyBusy;
    keyBusy = (async () => {
      try {
        const saved = JSON.parse(localStorage.getItem("pr.ci.key") || "null");
        if (saved && saved.priv && saved.pub) {
          const priv = await crypto.subtle.importKey("jwk", saved.priv, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveKey"]);
          keys = { priv, pub: saved.pub }; return keys;
        }
      } catch (e) {}
      const kp = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"]);
      const pj = await crypto.subtle.exportKey("jwk", kp.publicKey), sj = await crypto.subtle.exportKey("jwk", kp.privateKey);
      keys = { priv: kp.privateKey, pub: { x: pj.x, y: pj.y } };
      try { localStorage.setItem("pr.ci.key", JSON.stringify({ priv: sj, pub: keys.pub })); } catch (e) {}
      return keys;
    })();
    return keyBusy;
  }
  async function openCard(S, me) {
    const c = S.cards && S.cards[me.id];
    if (!c || !S.tvKey) return null;
    if (cardCache[c.ct]) return cardCache[c.ct];
    const k = await myKeys();
    if (aesFor !== S.tvKey.x) {
      const tv = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: S.tvKey.x, y: S.tvKey.y, ext: true }, { name: "ECDH", namedCurve: "P-256" }, false, []);
      aesKey = await crypto.subtle.deriveKey({ name: "ECDH", public: tv }, k.priv, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
      aesFor = S.tvKey.x;
    }
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(c.iv) }, aesKey, fromB64(c.ct));
    const card = JSON.parse(new TextDecoder().decode(pt));
    cardCache[c.ct] = card;
    return card;
  }
  function myCard() {
    const { S, me } = ctx;
    const c = S.cards && S.cards[me.id];
    if (!c) return null;
    const card = cardCache[c.ct];
    return card && card.r === S.round && card.g === S.gid ? card : null;
  }

  function render(c) {
    style();
    ctx = c;
    const { S, me, send, esc } = c;
    document.body.className = "ci";
    const g = c.$("game");
    const p = (S.players || []).find(x => x.id === me.id);
    if (S.gid !== local.gid) { local.gid = S.gid; local.open = {}; local.sentClue = {}; local.voted = {}; local.guessSent = {}; local.pending = null; local.peek = false; }

    // Give the TV our public key, so it can lock our secret card to this phone.
    if (p) {
      myKeys().then(k => {
        if (p.kf !== k.pub.x.slice(0, 12) && Date.now() - lastKeySend > 2500) { lastKeySend = Date.now(); send({ t: "key", pub: k.pub }); }
      }).catch(() => {});
    }
    // Open our card if there's a new one.
    const enc = S.cards && S.cards[me.id];
    if (enc && !cardCache[enc.ct]) openCard(S, me).then(() => ctx && render(ctx)).catch(() => {});

    const inRound = (S.inRound || []).includes(me.id);
    const card = myCard();
    const name = id => ((S.players || []).find(x => x.id === id) || {}).name || "Someone";
    const peekBtn = card ? `<button type="button" class="btn plain" id="ciPeek">${local.peek ? "Hide my card" : "Show my card"}</button>` : "";
    const cardHTML = cd => cd.imp
      ? `<div class="card imp"><div class="lab">Shh! You are the</div><div class="name">IMPOSTER</div><div class="lab">Category: <b style="color:#fff">${esc(cd.cat)}</b></div><div class="tip">You don't know the celebrity. Listen to the clues and blend in!</div></div>`
      : `<div class="card"><div class="lab">The secret celebrity is</div><div class="name">${esc(cd.name)}</div><div class="lab">Category: <b style="color:#fff">${esc(cd.cat)}</b></div><div class="tip">Give clues that show you know, without giving it away.</div></div>`;
    const peekCard = local.peek && card ? cardHTML(card) : "";
    let key, html;
    clearInterval(timer);

    if (!p) {
      key = "joining" + !!S.full + !!S.locked;
      html = S.locked ? `<div class="sp"></div><p class="bigmsg">The room is locked</p><p class="mid">Ask the host to unlock it on the TV menu.</p><div class="sp"></div>`
        : S.full ? `<div class="sp"></div><p class="bigmsg">Sorry, the game is full</p><p class="mid">Team up with someone who's already in.</p><div class="sp"></div>`
        : `<div class="sp"></div><p class="bigmsg">Joining…</p><div class="sp"></div>`;
    } else if (S.screen === "lobby") {
      key = "lobby";
      html = `<div class="sp"></div><p class="bigmsg">You're in!</p><p class="mid">Look at the TV.<br>The game starts when everyone's joined.</p><div class="sp"></div>`;
    } else if (S.screen === "final") {
      const order = S.players.slice().sort((a, b) => b.score - a.score);
      const top = order[0]?.score || 0, won = top > 0 && p.score === top;
      key = "final" + p.score;
      html = `${won ? `<div class="won yes">You won!<small>${p.score} point${p.score === 1 ? "" : "s"}</small></div>` : `<p class="bigmsg">Game over!</p><p class="mid">You got <b style="color:#ffd54a">${p.score}</b> point${p.score === 1 ? "" : "s"}</p>`}
        <div class="facts">${order.map(x => `<div class="${x.id === me.id ? "me" : ""}"><span>${esc(x.name)}</span><b>${x.score}</b></div>`).join("")}</div><p class="tv">Look at the TV</p>`;
    } else if (!inRound) {
      key = "sitout" + S.round;
      html = `<div class="sp"></div><p class="bigmsg">You're in the next round</p><p class="mid">This round has already started. Watch the TV and see if you can spot the Imposter!</p><div class="sp"></div>`;
    } else if (S.phase === "reveal") {
      const acked = (S.acked || []).includes(me.id);
      if (!card) {
        key = "nocard" + S.round;
        html = `<div class="sp"></div><p class="bigmsg">Getting your secret card…</p><p class="mid">Hang on a moment.</p><div class="sp"></div>`;
      } else if (acked) {
        key = "acked" + S.round + local.peek;
        html = `<div class="sp"></div><div class="tick">✓</div><p class="bigmsg">Ready!</p><p class="tv">Waiting for everyone…</p>${peekCard}${peekBtn}<div class="sp"></div>`;
      } else if (!local.open[S.round]) {
        key = "closed" + S.round;
        html = `<p class="cat">Round ${S.round}</p><button type="button" class="reveal" id="ciOpen">Tap to see your secret card<small>Hold your phone close so nobody else can see!</small></button>`;
      } else {
        key = "open" + S.round;
        html = `<div class="sp"></div>${cardHTML(card)}<button type="button" class="btn gold" id="ciAck">Got it</button><div class="sp"></div>`;
      }
    } else if (S.phase === "clue") {
      const cur = S.slots[S.turn];
      const mine = cur === me.id && !local.sentClue[S.round + ":" + S.turn];
      const err = S.clueErr && S.clueErr.id === me.id && S.clueErr.i === S.turn ? S.clueErr : null;
      if (err && local.sentClue[S.round + ":" + S.turn] && local.sentClue[S.round + ":" + S.turn].k === err.k - 1) delete local.sentClue[S.round + ":" + S.turn];
      if (cur === me.id && !local.sentClue[S.round + ":" + S.turn]) {
        key = "myclue" + S.round + ":" + S.turn + (err ? err.k : "") + local.peek;
        html = `${S.clock || S.paused ? `<div class="clockrow"><div class="bar"><i id="ciBar"></i></div><b id="ciClock"></b></div>` : ""}
          <p class="bigmsg">Your turn!</p>
          <input class="txt" id="ciIn" maxlength="30" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" placeholder="Type your clue">
          <div class="count" id="ciCount">One word or a short phrase</div>
          <button type="button" class="btn gold" id="ciSend">Send clue</button>
          <div class="err" id="ciErr" role="alert">${err ? esc(err.msg) : ""}</div>${peekCard}${peekBtn}`;
      } else {
        const next = S.slots[S.turn + 1] === me.id;
        key = "waitclue" + S.round + ":" + S.turn + local.peek + mine;
        html = `<div class="sp"></div>${cur === me.id ? `<div class="tick">✓</div><p class="bigmsg">Clue sent!</p>` : `<p class="mid">Now giving a clue:</p><p class="turnbox">${esc(name(cur))}</p>`}
          ${next ? `<p class="bigmsg" style="font-size:24px;color:#ffd54a">You're next! Think of a clue.</p>` : ""}
          <p class="tv">Look at the TV</p>${peekCard}${peekBtn}<div class="sp"></div>`;
      }
    } else if (S.phase === "talk") {
      key = "talk" + S.round + local.peek;
      html = `<div class="sp"></div><p class="bigmsg">Talk it over!</p><p class="mid">Whose clue doesn't fit? Who's the Imposter?</p><p class="tv">Voting is next</p>${peekCard}${peekBtn}<div class="sp"></div>`;
    } else if (S.phase === "vote") {
      const vk = S.round + (S.revote ? "r" : "");
      const voted = (S.voted || []).includes(me.id) || local.voted[vk];
      const choices = (S.cands || []).filter(id => id !== me.id);
      if (voted) {
        key = "voted" + vk;
        html = `<div class="sp"></div><div class="tick">✓</div><p class="bigmsg">Vote in!</p><p class="tv">Look at the TV</p><div class="sp"></div>`;
      } else if (!choices.length) {
        key = "novote" + vk;
        html = `<div class="sp"></div><p class="bigmsg">Everyone's voting on you!</p><p class="tv">Look at the TV</p><div class="sp"></div>`;
      } else if (local.pending && choices.includes(local.pending)) {
        key = "confirm" + vk + local.pending;
        html = `<div class="sp"></div><p class="mid">Vote for</p><p class="bigmsg" style="font-size:36px;color:#ffd54a">${esc(name(local.pending))}?</p><p class="mid" style="font-size:17px">You can't change it after this.</p>
          <button type="button" class="btn gold" id="ciYes">Yes, vote</button><button type="button" class="btn plain" id="ciBack">Go back</button><div class="sp"></div>`;
      } else {
        key = "vote" + vk + choices.join(",");
        html = `<p class="bigmsg">${S.revote ? "It's a tie! Vote again" : "Who's the Imposter?"}</p>
          <div class="votes">${choices.map(id => { const i = S.players.findIndex(x => x.id === id); const col = PCOL[i % PCOL.length]; return `<button type="button" data-v="${esc(id)}" style="--c:${col}"><i>${esc(name(id)[0].toUpperCase())}</i>${esc(name(id))}</button>`; }).join("")}</div>`;
      }
    } else if (S.phase === "tally") {
      key = "tally" + S.round + (S.vr && S.vr.shown);
      html = `<div class="sp"></div><p class="bigmsg">The votes are in…</p><p class="tv" style="font-size:30px">Look at the TV!</p><div class="sp"></div>`;
    } else if (S.phase === "guess") {
      if (S.guesser === me.id && !S.guessSent && !local.guessSent[S.round]) {
        key = "guess" + S.round;
        html = `<div class="clockrow"><div class="bar"><i id="ciBar"></i></div><b id="ciClock"></b></div>
          <p class="bigmsg" style="color:#ff3b6b">You've been caught!</p>
          <p class="mid" style="margin:0">Guess the celebrity to steal the win.${card ? ` Category: <b>${esc(card.cat)}</b>` : ""}</p>
          <input class="txt" id="ciIn" maxlength="60" autocomplete="off" autocapitalize="words" enterkeyhint="send" placeholder="Who is it?">
          <button type="button" class="btn gold" id="ciGuess">Send my guess</button>
          <p class="mid" style="font-size:16px;opacity:.8">Spelling doesn't have to be perfect.</p>`;
      } else {
        key = "guesswait" + S.round + (S.guesser === me.id);
        html = `<div class="sp"></div>${S.guesser === me.id ? `<div class="tick">✓</div><p class="bigmsg">Guess sent!</p>` : `<p class="bigmsg">${esc(name(S.guesser))} was caught!</p><p class="mid">They're guessing the celebrity…</p>`}<p class="tv">Look at the TV</p><div class="sp"></div>`;
      }
    } else if (S.phase === "results" && S.res) {
      const r = S.res;
      const amImp = r.imp === me.id;
      const impWon = r.outcome === "escaped" || r.outcome === "stole";
      const won = r.outcome !== "void" && (amImp ? impWon : !impWon);
      const pts = r.pts[me.id] || 0;
      key = "res" + S.round + p.score;
      html = r.outcome === "void" ? `<div class="sp"></div><p class="bigmsg">Round scrapped</p><p class="mid">The Imposter left. No points this round.</p><div class="sp"></div>`
        : `<div class="won ${won ? "yes" : "no"}">${won ? "You win!" : "You lose!"}<small>${pts ? `+${pts} point${pts === 1 ? "" : "s"}` : "No points this round"}</small></div>
        <div class="facts"><div><span>Celebrity</span><b>${esc(r.celeb)}</b></div><div><span>Imposter</span><b>${amImp ? "You!" : esc(r.impName)}</b></div><div><span>Your score</span><b>${p.score}</b></div></div>
        <p class="tv">Look at the TV</p>`;
    } else {
      key = "tvwait"; html = `<div class="sp"></div><p class="tv">Look at the TV</p><div class="sp"></div>`;
    }

    let box = g.firstElementChild;
    if (!box || !box.classList.contains("cx") || box.dataset.k !== key) {
      g.innerHTML = `<div class="cx" data-k="${esc(key)}">${html}</div>`;
      box = g.firstElementChild;
      const inp = box.querySelector("#ciIn");
      if (inp) { inp.value = local.draft || ""; updCount(); }
    }
    if (box.querySelector("#ciClock")) tick();
  }

  function tick() {
    const run = () => {
      const { S, gotAt } = ctx, el = document.getElementById("ciClock");
      if (!el) { clearInterval(timer); return; }
      const left = S.paused ? S.rem : Math.max(0, S.rem - (Date.now() - gotAt));
      el.textContent = S.paused ? "II" : Math.ceil(left / 1000);
      el.classList.toggle("low", !S.paused && left <= 10000);
      document.getElementById("ciBar").style.setProperty("--p", S.total ? left / S.total : 0);
    };
    run();
    timer = setInterval(run, 250);
  }
  function updCount() {
    const i = document.getElementById("ciIn"), c = document.getElementById("ciCount");
    if (i && c) c.textContent = i.value.length ? `${i.value.length} of 30` : "One word or a short phrase";
  }

  function sendClue() {
    const { S, send } = ctx;
    const i = document.getElementById("ciIn"); if (!i) return;
    const text = i.value.replace(/\s+/g, " ").trim();
    if (!text) { document.getElementById("ciErr").textContent = "Type a clue first."; return; }
    local.sentClue[S.round + ":" + S.turn] = { k: S.clueErr && S.clueErr.id === ctx.me.id ? S.clueErr.k : 0 };
    local.draft = "";
    send({ t: "clue", r: S.round, i: S.turn, text });
    try { navigator.vibrate && navigator.vibrate(60); } catch (e) {}
    i.blur();
    render(ctx);
  }
  function sendGuess() {
    const { S, send } = ctx;
    const i = document.getElementById("ciIn"); if (!i) return;
    const text = i.value.replace(/\s+/g, " ").trim();
    if (!text) return;
    local.guessSent[S.round] = true; local.draft = "";
    send({ t: "guess", r: S.round, text });
    i.blur();
    render(ctx);
  }

  document.addEventListener("input", e => { if (ctx && e.target.id === "ciIn") { local.draft = e.target.value; updCount(); const er = document.getElementById("ciErr"); if (er) er.textContent = ""; } });
  document.addEventListener("keydown", e => {
    if (!ctx || e.key !== "Enter" || e.target.id !== "ciIn") return;
    e.preventDefault();
    if (document.getElementById("ciSend")) sendClue(); else if (document.getElementById("ciGuess")) sendGuess();
  });
  document.addEventListener("click", e => {
    if (!ctx || !ctx.S || ctx.S.game !== "ci") return;
    const { S, send } = ctx;
    const t = e.target.closest("button"); if (!t) return;
    if (t.id === "ciOpen") { local.open[S.round] = true; render(ctx); return; }
    if (t.id === "ciAck") { local.peek = false; send({ t: "ack", r: S.round }); S.acked = (S.acked || []).concat(ctx.me.id); render(ctx); return; }
    if (t.id === "ciPeek") { local.peek = !local.peek; render(ctx); return; }
    if (t.id === "ciSend") { sendClue(); return; }
    if (t.id === "ciGuess") { sendGuess(); return; }
    if (t.dataset.v && S.phase === "vote") { local.pending = t.dataset.v; render(ctx); return; }
    if (t.id === "ciBack") { local.pending = null; render(ctx); return; }
    if (t.id === "ciYes" && local.pending) {
      const vk = S.round + (S.revote ? "r" : "");
      local.voted[vk] = true;
      send({ t: "vote", r: S.round, v: local.pending });
      local.pending = null;
      try { navigator.vibrate && navigator.vibrate(60); } catch (e2) {}
      render(ctx);
    }
  });

  function reset() { local.gid = null; local.peek = false; local.pending = null; local.draft = ""; clearInterval(timer); ctx = null; }
  return { render, reset };
})();
