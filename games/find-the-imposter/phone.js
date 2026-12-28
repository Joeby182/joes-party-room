// Find the Imposter phone screens. Loaded by play/index.html, which calls FindImposter.render(ctx) every time the TV
// sends new state. One job per screen. This phone's card comes locked, and only this phone can open it (live/secret.js).
// Apart from the card itself, every screen says the same to the imposter as to everyone else, in case someone glances across.
window.FindImposter = (function () {
  const ART = new URL("art/", document.currentScript.src).href;
  const css = `
body.fti{background:#0c1713;font-family:Figtree,Fredoka,system-ui,sans-serif;color:#fbf2de;color-scheme:dark}body.fti::before{content:"";position:fixed;inset:0;z-index:-1;background:linear-gradient(rgba(8,18,13,.45),rgba(8,18,13,.8)),url(${ART}night.webp) 50% 50%/cover}
body.fti #leaveBtn{background:rgba(12,22,18,.8);border-color:rgba(236,203,134,.4);color:#fbf2de}body.fti #leaveBtn.armed{background:#e5412d;color:#fff}
.fi{display:flex;flex-direction:column;gap:14px;flex:1}
.fi .guess{display:grid;gap:12px}.fi .sp{flex:1}.fi p{margin:0;text-align:center}
.fi .box{background:linear-gradient(160deg,rgba(28,50,41,.93),rgba(10,20,17,.95));border:1.5px solid rgba(236,203,134,.55);border-radius:24px;box-shadow:0 16px 36px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.14);padding:20px 16px;display:grid;gap:10px;justify-items:center;text-align:center}
.fi .shp{height:150px;width:auto;display:block;margin:0 auto -6px;overflow:visible}.fi .sm .shp{height:104px}
.fi .h{font:800 34px/1.1 Fraunces,Georgia,serif;text-align:center;text-wrap:balance}
.fi .t{font-size:20px;font-weight:700;line-height:1.3;text-wrap:balance}
.fi .tv{font-size:20px;font-weight:800;color:#f0c469}
.fi button{border:1.5px solid rgba(236,203,134,.45);border-radius:18px;background:rgba(18,34,28,.92);color:#fbf2de;font-family:inherit;font-weight:800;touch-action:manipulation}
.fi button.big{min-height:72px;font:800 27px/1.1 Fraunces,Georgia,serif}
.fi button.go{background:linear-gradient(180deg,#fbe3a4,#e3b152 55%,#c28a30);color:#24190a;border-color:#ffeebc;box-shadow:0 8px 20px rgba(0,0,0,.45),inset 0 1.5px 0 rgba(255,255,255,.6)}.fi button.big:disabled{background:#33423b;border-color:transparent;color:#a5ada0;box-shadow:none;opacity:1}.fi button.go:active{transform:translateY(2px)}
.fi button:focus-visible{outline:4px solid #fff;outline-offset:3px}
.fi .list{display:grid;gap:12px}
.fi .shut{flex:1;min-height:250px;max-height:430px;display:grid;place-items:center;align-content:center;gap:12px;background:radial-gradient(circle at 50% 35%,#2d5443,#0e1d17);color:#fbf2de;border:0;border-radius:26px;box-shadow:0 16px 36px rgba(0,0,0,.5),inset 0 0 0 7px #0e1d17,inset 0 0 0 9px #d9a94c;font:800 31px/1.12 Fraunces,Georgia,serif;padding:24px}
.fi .shut small{font:700 18px/1.3 Figtree,system-ui,sans-serif;color:#c3c9b6}
.fi .card .w{font:800 27px/1.1 Fraunces,Georgia,serif;color:#f0c469}.fi .dice{display:flex;justify-content:center;gap:6px;--d:min(36vw,132px)}.fi .shut .dice{--d:112px}
.fi .ord{font:800 72px/1 Fraunces,Georgia,serif}
.fi .votes{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.fi .votes button{display:flex;align-items:center;gap:8px;min-height:68px;padding:4px 10px 4px 6px;font-size:19px;line-height:1.05;text-align:left;border-left:12px solid var(--c);overflow-wrap:anywhere}
.fi .votes.few{grid-template-columns:1fr}.fi .votes.few button{font-size:24px;min-height:78px;gap:14px}
.fi .votes .shp{height:52px;margin:0;flex:none}
.fi .words{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.fi .words button{min-height:46px;padding:2px 6px;font-size:17px;line-height:1.05}
.fi .words button[aria-pressed=true],.fi .set button[aria-pressed=true]{background:linear-gradient(180deg,#fbe3a4,#d9a546);color:#24190a;border-color:#ffeebc}
.fi .clk{display:flex;align-items:center;gap:12px}.fi .clk b{font-size:26px;line-height:1;font-weight:900;min-width:38px;text-align:right}
.fi .bar{flex:1;height:14px;background:rgba(10,20,17,.85);border:1.5px solid rgba(236,203,134,.5);overflow:hidden;border-radius:8px}.fi .bar i{display:block;height:100%;background:linear-gradient(#fbe3a4,#d9a546);transform-origin:0 0;transform:scaleX(var(--p,1))}.fi .low .bar i{background:#e5412d}
.fi .res{font:800 60px/1 Fraunces,Georgia,serif;color:#f0c469}.fi .res.z{color:#c3c9b6}
.fi .rows{display:grid;gap:6px}.fi .rows div{display:flex;justify-content:space-between;gap:10px;padding:8px 14px;background:rgba(16,30,25,.92);border:1.5px solid rgba(236,203,134,.3);border-left:12px solid var(--c);border-radius:12px;font-size:19px;font-weight:800}.fi .rows .me{background:#5a4a22}
.fi .cap{background:rgba(10,20,17,.85);border:1px solid rgba(236,203,134,.25);border-radius:20px;padding:12px;display:grid;gap:10px}
.fi .cap .ch{font-size:16px;font-weight:800;text-align:center}.fi .cap button{min-height:56px;font-size:20px}
.fi .cap .r{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.fi .cap button.end{border-color:#e5412d;color:#ff9c80;background:none;min-height:48px;font-size:17px}
.fi .set{display:grid;gap:5px}.fi .set b{font-size:16px}.fi .set div{display:flex;gap:7px}.fi .set button{flex:1;min-height:46px;padding:2px 4px;font-size:16px;line-height:1.05}
.fi .who button{display:flex;align-items:center;gap:12px;width:100%;min-height:62px;margin-top:10px;font-size:21px}.fi .who .dotc{width:26px;height:26px;border-radius:50%;background:var(--c);border:2px solid #2b2a3a}
@media (max-height:700px){.fi .h.ask{font-size:27px}.fi .votes.many button{min-height:58px}.fi .words{gap:6px}.fi .words button{min-height:41px;font-size:16px}.fi button.big{min-height:62px}}
@media (max-height:640px){.fi{gap:10px}.fi .shp{height:104px}.fi .sm .shp{height:70px}.fi .dice,.fi .shut .dice{--d:96px}.fi .lob .shp{display:none}.fi .h{font-size:28px}.fi .t{font-size:18px}.fi .box{padding:13px 12px;gap:7px}.fi .cap{padding:9px;gap:7px}.fi .cap button{min-height:48px;font-size:18px;padding:6px 8px}.fi .set button{min-height:40px;font-size:15px}.fi .ord{font-size:54px}
.fi .votes{gap:7px}.fi .votes button{min-height:54px;font-size:17px}.fi .votes .shp{height:42px}.fi .votes.few button{min-height:62px;font-size:21px}.fi .words{gap:5px}.fi .words button{min-height:39px;font-size:15px}.fi button.big{min-height:58px;font-size:23px}.fi .shut{min-height:210px;font-size:27px}}
@media (max-width:480px){.fi .votes.many .shp{display:none}.fi .votes.many button{padding-left:12px}}
@media (max-width:480px) and (max-height:640px){.fi .h.ask{font-size:23px!important}.fi .votes.many{gap:6px}.fi .votes.many button{min-height:50px}.fi .guess{gap:6px}.fi .guess .words{gap:4px}.fi .guess .words button{min-height:35px;font-size:14px;line-height:1;padding:0 4px}.fi .guess button.big{min-height:46px}}
@media (min-width:640px) and (max-height:640px) and (orientation:landscape){.fi .votes{grid-template-columns:repeat(3,1fr)}.fi .words{grid-template-columns:repeat(4,1fr)}.fi .list{grid-template-columns:repeat(3,1fr)}.fi .votes.few{grid-template-columns:repeat(2,1fr)}}
`;
  const ROLL = 1900; // how long the dice tumble
  const KEY = "fti.me", TALKS = [[0, "No limit"], [120, "2 mins"], [180, "3 mins"], [300, "5 mins"]];
  let ctx = null, key = "", timer = null, styled = false, bound = false, endArmed = false;
  // word: which word this phone's memory belongs to. Everything it remembers is thrown away when a new word or a new game starts.
  let word = "", card = null, opening = "", open = false, rolled = 0, peek = 0, sent = {}, myVote = null, voteRound = "", pick = null, lastKey = 0;
  const pts = n => `${n} point${n === 1 ? "" : "s"}`, ord = n => n + (["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || "th");
  const initial = s => { const m = String(s).match(/[\p{L}\p{N}]/u); return m ? m[0].toUpperCase() : "?"; };
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

  function style() {
    if (styled) return; styled = true;
    const s = document.createElement("style"); s.textContent = css + FlockArt.DICECSS; document.head.appendChild(s);
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght,SOFT@9..144,700..900,100&family=Figtree:wght@700;800;900&display=swap"; document.head.appendChild(l);
  }
  function tick() {
    if (!ctx) return;
    const { S, gotAt, me } = ctx, left = S.paused ? S.rem : Math.max(0, S.rem - (Date.now() - gotAt)), bar = document.getElementById("fiBar");
    if (bar) { bar.style.setProperty("--p", Math.min(1, left / (S.total || 1))); document.getElementById("fiNum").textContent = Math.ceil(left / 1000); bar.closest(".clk").classList.toggle("low", left <= 10000); }
    if (peek && Date.now() > peek) { peek = 0; render(ctx); return; }
    keyUp(S.players.find(x => x.id === me.id));
    again();
  }
  // Give the TV the key to lock this phone's card with, until it says it has it.
  function keyUp(p) {
    if (!p || Date.now() - lastKey < 2500) return;
    PRSecret.keys(KEY).then(k => { if (!ctx || p.kf === k.pub.x.slice(0, 12) || Date.now() - lastKey < 2500) return; lastKey = Date.now(); ctx.send({ t: "key", pub: k.pub }); }).catch(() => {});
  }
  // A tap that went missing (the TV was paused, or this phone was offline) is sent again.
  function again() {
    const { S, me, send } = ctx, p = S.players.find(x => x.id === me.id); if (!p || S.paused) return;
    const base = { g: S.gid, n: S.wn }, due = k => { if (Date.now() - (sent[k] || 0) < 2000) return false; sent[k] = Date.now(); return true; };
    if (S.phase === "deal" && sent.seen && !S.seen.includes(p.k) && due("seen")) send({ t: "seen", ...base });
    if (S.phase === "vote" && myVote && voteRound === round(S) && !S.voted.includes(p.k) && due("vote")) send({ t: "vote", ...base, r: S.revote, v: myVote });
  }
  const round = S => [S.gid, S.wn, !!S.revote].join("|");
  function openCard(S, me) {
    const text = S.cards && S.cards[me.id]; if (!text || !S.tvKey || card || opening === text) return;
    opening = text; const mine = word;
    PRSecret.open(KEY, S.tvKey, text).then(x => { if (!ctx || word !== mine || x.g !== ctx.S.gid || x.n !== ctx.S.wn) return; card = { imp: !x.w, w: x.w }; render(ctx); }).catch(() => { if (word === mine) { opening = ""; } });
  }

  function render(c) {
    style(); ctx = c;
    const { S, me, esc } = c, g = c.$("game"), now = S.gid + "|" + S.wn;
    if (now !== word) { word = now; card = null; opening = ""; open = false; rolled = 0; peek = 0; sent = {}; myVote = null; voteRound = ""; pick = null; }
    if (S.phase === "vote" && voteRound !== round(S)) { voteRound = round(S); myVote = null; delete sent.vote; }
    if (!S.paused) endArmed = false;
    if (!["deal", "talk"].includes(S.phase)) peek = 0;
    document.body.className = "fti";
    if (!bound) { bound = true; g.addEventListener("click", click); }
    const p = S.players.find(x => x.id === me.id);
    openCard(S, me); if (S.phase !== "lobby") FlockArt.warmDice();
    const h = p ? screen(S, me, esc, p) : stranger(S, esc);
    // Only redraw when something changed, so a tap never lands on a button that moved.
    if (h !== key || !g.querySelector(".fi")) { key = h; g.innerHTML = `<div class="fi">${h}</div>`; }
    clearInterval(timer); timer = setInterval(tick, 250); tick();
  }
  const mid = (...x) => `<div class="sp"></div><div class="box">${x.join("")}</div><div class="sp"></div>`;

  // Not in the game yet: coming back on a different phone, or new?
  function stranger(S, esc) {
    const off = S.players.filter(x => !x.on);
    if (S.screen !== "lobby" && off.length) return `<div class="sp"></div><div class="box"><p class="h">Who are you?</p><div class="who" style="width:100%">${off.map(x => `<button type="button" data-iam="${esc(x.id)}"><span class="dotc" style="--c:${x.col}"></span>${esc(x.name)}</button>`).join("")}${S.full ? "" : `<button type="button" class="go" style="justify-content:center" data-new="1">I'm new</button>`}</div></div><div class="sp"></div>`;
    if (S.full) return mid(`<p class="h">The game is full</p>`, `<p class="t">Team up with someone who's already in.</p>`);
    return mid(`<p class="h">Joining…</p>`);
  }

  function screen(S, me, esc, p) {
    const isCap = S.captain === me.id, cap = x => isCap && x ? `<div class="cap"><div class="ch">★ You're the captain</div>${x}</div>` : "";
    const btn = (a, t, cls = "", x = "") => `<button type="button" class="${cls}" data-cap="${a}"${x}>${t}</button>`;
    const art = (q, mood) => FlockArt.sheep(q.col, esc(initial(q.name)), mood), sheep = (mood, cls = "") => `<div class="${cls}">${art(p, mood)}</div>`;
    const look = `<p class="tv">Look at the TV</p>`, name = k => { const x = S.players.find(x => x.k === k); return x ? esc(x.name) : "Someone"; };
    const clk = `<div class="clk"><div class="bar"><i id="fiBar"></i></div><b id="fiNum"></b></div>`;
    if (S.screen === "lobby") {
      const n = S.players.filter(x => x.on).length, seg = (a, l, v) => l.map(([x, t]) => `<button type="button" data-cap="${a}" data-x="${x}" aria-pressed="${x === v}">${t}</button>`).join("");
      return mid(sheep(isCap ? "happy" : "", isCap ? "sm lob" : ""), `<p class="h">You're in!</p>`, `<p class="t">${isCap ? n < S.min ? "Waiting for more people to join." : "Start when everyone has joined." : "The game starts soon. Look at the TV."}</p>`) +
        cap(`<div class="set"><b>Rounds (everyone starts once in each)</b><div>${seg("laps", [[1, "1"], [2, "2"], [3, "3"]], S.laps)}</div></div><div class="set"><b>Talking time</b><div>${seg("talk", TALKS, S.talk)}</div></div>` + (n < S.min ? "" : btn("start", "Start the game", "go")));
    }
    if (S.screen === "final") {
      const r = S.players.slice().sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)), won = p.score > 0 && p.score === r[0].score, place = 1 + r.filter(x => x.score > p.score).length;
      return `<div class="box">${won ? sheep("happy", "sm") : ""}<p class="h">${won ? r.filter(x => x.score === p.score).length > 1 ? "Joint winner!" : "You won!" : `You came ${ord(place)}`}</p><p class="t">${pts(p.score)}</p></div>${cap(btn("again", "Play again", "go") + btn("new", "Back to the lobby"))}
        <div class="rows">${r.map(x => `<div class="${x.id === me.id ? "me" : ""}" style="--c:${x.col}"><span>${esc(x.name)}</span><span>${x.score}</span></div>`).join("")}</div><div class="sp"></div>`;
    }
    if (S.paused) return mid(`<p class="h">${S.paused === "few" ? "Waiting for players" : "Paused"}</p>`, `<p class="t">${S.paused === "few" ? `It needs at least ${S.min} phones.` : isCap ? "Carry on when you're ready." : "Back in a moment."}</p>`) +
      cap((S.paused === "few" ? "" : btn("resume", "Carry on", "go") + (["pick", "deal", "talk", "vote"].includes(S.phase) ? btn("skip", "Deal a new word") : "")) + btn("end", endArmed ? "Tap again to end the game" : "End the game", "end"));

    const ph = S.phase, at = ` data-ph="${ph}"`, pause = cap(btn("pause", "Pause")), move = cap(`<div class="r">${btn("pause", "Pause")}${btn("next", "Move on", "go", at)}</div>`);
    if (ph === "intro") return mid(sheep(), `<p class="h">Watch the TV</p>`, `<p class="t">Here's how to play.</p>`) + move;
    if (ph === "pick") {
      if (S.starter !== p.k) return mid(sheep(), `<p class="h">${name(S.starter)} is picking the topic</p>`, look) + pause;
      return `${clk}<div class="box"><p class="h">Pick a topic</p><p class="t">You'll go first this time.</p></div><div class="list">${S.offer.map((t, i) => `<button type="button" class="go big" data-topic="${i}">${esc(t)}</button>`).join("")}</div><div class="sp"></div>${pause}`;
    }
    if (!S.ks.includes(p.k)) return mid(sheep(), `<p class="h">You're in from the next word</p>`, `<p class="t">Watch this one, and see if you can spot the imposter.</p>`) + (["deal", "vote", "guess"].includes(ph) ? pause : ph === "talk" ? "" : move);
    // The imposter's card is laid out exactly like everybody else's, so a glance across the room gives nothing away.
    const cardHTML = () => { const [a, b] = card.imp ? "??" : card.w; return `<div class="box card"><p class="t">${esc(S.topic)}</p><div class="dice">${FlockArt.face(a, "letters")}${FlockArt.face(b, "numbers")}</div><p class="w">${card.imp ? "You're the imposter" : `The word is in ${esc(card.w)}`}</p><p class="t">${card.imp ? "It's one of the 16 words on the TV. Listen in, blend in, and don't get caught." : "Find that square on the TV. Say a word that fits it, but don't give it away."}</p></div>`; };
    if (ph === "deal") {
      if (!card) return mid(`<p class="h">Getting the dice…</p>`, `<p class="t">Hang on a moment.</p>`) + pause;
      if (S.seen.includes(p.k) || sent.seen) return (peek ? `<div class="sp"></div>${cardHTML()}` : mid(sheep("happy"), `<p class="h">Ready</p>`, `<p class="t">Waiting for everyone to roll.</p>`)) + `<button type="button" data-peek="1">${peek ? "Hide my dice" : "See my dice again"}</button><div class="sp"></div>` + pause;
      if (!open) return `<button type="button" class="shut" data-open="1"><span class="dice">${FlockArt.face("?", "letters")}${FlockArt.face("?", "numbers")}</span>Tap to roll the dice<small>Hold your phone close so nobody else can see</small></button><div class="sp"></div>${pause}`;
      if (!rolled) return `<div class="sp"></div><div class="box card"><p class="t">${esc(S.topic)}</p><div class="dice">${FlockArt.roll("letters")}${FlockArt.roll("numbers")}</div><p class="w">Rolling…</p><p class="t">Keep it to yourself.<br>&nbsp;</p></div><div class="sp"></div>`;
      return `<div class="sp"></div>${cardHTML()}<button type="button" class="go big" data-seen="1">Got it</button><div class="sp"></div>`;
    }
    if (ph === "talk") {
      const i = S.ks.indexOf(p.k), clock = S.total ? clk : "";
      return clock + (peek && card ? `<div class="sp"></div>${cardHTML()}` : `<div class="sp"></div><div class="box"><p class="t">You go</p><p class="ord">${i ? ord(i + 1) : "First"}</p><p class="t">${i ? `after ${name(S.ks[i - 1])}` : `then ${name(S.ks[1])}`}</p><p class="t">Say one word out loud. When everyone has, talk it over.</p></div>`) +
        (card ? `<button type="button" data-peek="1">${peek ? "Hide my dice" : "See my dice again"}</button>` : "") + `<div class="sp"></div>` + cap(btn("next", "Start the vote", "go", at) + btn("pause", "Pause"));
    }
    if (ph === "vote") {
      const l = S.cands.filter(k => k !== p.k), mine = myVote && l.includes(myVote) ? myVote : null;
      if (!l.length) return mid(sheep("shifty"), `<p class="h">Everyone's voting on you!</p>`, look) + pause;
      if (mine || S.voted.includes(p.k)) return mid(`<p class="t">${mine ? "You voted for" : "Your vote is in"}</p>`, mine ? `<p class="h">${name(mine)}</p>` : "", `<p class="t">Waiting for the others.</p>`) + `<button type="button" data-unvote="1">Change my vote</button><div class="sp"></div>` + pause;
      return `${clk}<p class="h ask">${S.revote ? "It's a tie! Vote again" : "Who's the imposter?"}</p><div class="votes${l.length < 5 ? " few" : l.length > 6 ? " many" : ""}">${l.map(k => { const x = S.players.find(q => q.k === k); return x ? `<button type="button" data-v="${k}" style="--c:${x.col}">${art(x)}<span>${esc(x.name)}</span></button>` : ""; }).join("")}</div><div class="sp"></div>`;
    }
    if (ph === "tally") return mid(sheep(), `<p class="h">The votes are in</p>`, look) + move;
    if (ph === "reveal" || ph === "unmask") {
      const says = !S.shown ? ph === "unmask" ? "So who was it?" : S.out === p.k ? "They've picked you!" : `Is it ${name(S.out)}?`
        : S.imp === null ? S.out === p.k ? "You're innocent!" : `It wasn't ${name(S.out)}` : S.imp !== p.k ? `It was ${name(S.imp)}!` : S.out === p.k ? "You've been caught!" : "You got away with it!";
      return mid(sheep("shifty"), `<p class="h">${says}</p>`, look) + move;
    }
    if (ph === "guess") {
      if (S.imp !== p.k) return mid(sheep("shifty"), `<p class="h">${name(S.imp)} is guessing the word</p>`, `<p class="t">Don't give it away!</p>`) + move;
      return `<div class="guess">${clk}<p class="h ask" style="font-size:26px">What's the word?</p><div class="words">${S.words.map((w, i) => `<button type="button" data-w="${i}" aria-pressed="${pick === i}">${esc(w)}</button>`).join("")}</div><button type="button" class="go big" data-guess="1"${pick === null ? " disabled" : ""}>${pick === null ? "Tap a word" : "That's my guess"}</button></div>`;
    }
    if (ph === "answer") return mid(`<p class="t">The word was</p>`, `<p class="h">${esc(S.word || "")}</p>`, `<p class="t">${S.imp === p.k ? S.guess === S.word ? "You got it! 1 point." : "No point for the guess." : S.guess === S.word ? `${name(S.imp)} got it.` : `${name(S.imp)} didn't get it.`}</p>`, look) + move;
    if (ph === "scores") return mid(`<p class="t">This time</p>`, `<p class="res${p.got ? "" : " z"}">${p.got ? "+" + p.got : "0"}</p>`, `<p class="t">You have ${pts(p.score)}</p>`, look) + move;
    return mid(look) + pause;
  }

  function click(e) {
    if (!ctx || ctx.S.game !== "imposter") return;
    const { S, me, send } = ctx, b = e.target.closest("button"); if (!b || b.disabled) return;
    const d = b.dataset, base = { g: S.gid, n: S.wn }, draw = () => render(ctx);
    if (d.topic) { buzz(30); send({ t: "topic", ...base, i: +d.topic }); b.closest(".list").querySelectorAll("button").forEach(x => { x.disabled = true; }); setTimeout(() => { document.querySelectorAll(".fi .list button").forEach(x => { x.disabled = false; }); }, 2500); }
    else if (d.open) { open = true; rolled = 0; buzz(30); draw(); setTimeout(() => { if (open && !rolled) { rolled = 1; buzz([40, 60, 90]); if (ctx) render(ctx); } }, ROLL); }
    else if (d.seen) { buzz(30); sent.seen = Date.now(); send({ t: "seen", ...base }); draw(); }
    else if (d.peek) { peek = peek ? 0 : Date.now() + 6000; draw(); } // it hides itself again
    else if (d.v) { buzz(40); myVote = +d.v; sent.vote = Date.now(); send({ t: "vote", ...base, r: S.revote, v: myVote }); draw(); }
    else if (d.unvote) { myVote = null; S.voted = S.voted.filter(k => k !== (S.players.find(x => x.id === me.id) || {}).k); send({ t: "unvote", ...base }); draw(); }
    else if (d.w) { pick = +d.w; draw(); }
    else if (d.guess) { if (pick === null) return; buzz(40); send({ t: "guess", ...base, w: S.words[pick] }); b.disabled = true; setTimeout(() => { b.disabled = false; }, 2000); }
    else if (d.iam) send({ t: "claim", pid: d.iam });
    else if (d.new) send({ t: "new", name: me.name });
    else if (d.cap) {
      if (d.cap === "end" && !endArmed) { endArmed = true; draw(); return; } // two taps, so it can't happen by accident
      buzz(30); send({ t: "cap", a: d.cap, ph: d.ph, x: d.x === undefined ? undefined : +d.x }); b.disabled = true; setTimeout(() => { b.disabled = false; }, 900);
    }
  }
  function reset() { clearInterval(timer); key = ""; ctx = null; endArmed = false; word = ""; card = null; peek = 0; }
  return { render, reset, get card() { return card; } };
})();
