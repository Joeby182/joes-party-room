/* Floorboards, together. Everybody has to creep past Mortimer to the far door. When the lightning strikes he half wakes, and anybody
 * who hasn't let go in time wakes him properly. Four times (five with a big crowd) and he's up, and it's ruined.
 *
 * WHAT GIVES NOBODY AWAY. The TV shows who was creeping when he woke, and never which of them let go too late. Only their own phone
 * says so, in the small print. While it's flashing, M.mov is shown and not M.down, or the TV would show who stopped last. */
(function () {
"use strict";
const W = WillGames, LIMIT = 75000, FLASH = 2600, REACT = 520, LAG = 300, BACK = 7, lives = n => n > 6 ? 5 : 4;
// Seconds of held breath: how fast you're going after creeping for this long, in hundredths of the room a second.
const pace = held => 3.4 + 5.6 * Math.min(1, held / 2400), next = (M, k) => { M.nx = M.t + 2400 + k.rnd() * 3400; M.rum = k.chance(.55) ? 1 : 0; M.fake = k.chance(.4) ? M.t + 800 + k.rnd() * 1500 : 0; if (M.fake > M.nx - 1400) M.fake = 0; };
W.add({
  id: "floorboards", name: "Floorboards", kind: "nerve", ms: LIMIT + 16000,
  how: ["Hold to creep. Get everybody to the far door.", "Let go when the lightning strikes. Wake him too often and it’s over."],
  begin(k) { const z = () => Array(k.n).fill(0), M = { n: k.n, t: 0, ph: "creep", at: 0, pos: z(), down: z(), held: z(), stun: z(), home: z(), late: [], mov: null, log: [], mine: z(), id: 0, low: 0, r: 0, plan: Array.from({ length: k.n }, () => [500 + k.rnd() * 1000, .6 + k.rnd() * .4]) }; next(M, k); return M; },
  tick(M, ms, k) {
    M.t += ms; if (M.ph === "end") { if (M.t - M.at > 3500) { M.done = 1; k.changed(); } return; }
    const stop = ok => { M.ph = "end"; M.ok = ok; M.at = M.t; M.down.fill(0); M.mov = null; M.r = 0; k.changed(); };
    if (M.ph === "flash") {
      if (M.t - M.at < FLASH) { // time to hear from everybody who was creeping
        if (!M.told && M.t - M.at >= FLASH - 1100) { M.told = 1; const got = M.late.map(l => l == null || l > REACT ? 1 : 0), n = got.filter(Boolean).length; M.hit = n; if (n) { M.log.push({ m: M.mov.slice(), n }); got.forEach((g, s) => { if (g) M.mine[s] = M.id; if (M.mov[s]) M.pos[s] = Math.max(0, M.pos[s] - BACK); }); k.say("caught", {}); } k.changed(); }
        return;
      }
      if (M.log.length >= lives(k.n)) return stop(0); M.ph = "creep"; M.held.fill(0); M.down.fill(0); M.mov = null; M.hit = 0; next(M, k); for (let s = 0; s < k.n; s++) M.plan[s][0] = M.t + 200 + k.rnd() * 900; k.changed(); return;
    }
    for (let s = 0; s < k.n; s++) {
      if (M.home[s]) continue; if (k.bot(s) && M.t > M.plan[s][0]) { M.down[s] = M.down[s] ? 0 : 1; M.held[s] = 0; M.plan[s][0] = M.t + (M.down[s] ? 1100 + k.rnd() * 4000 * M.plan[s][1] : 250 + k.rnd() * 900); }
      if (!M.down[s]) { M.held[s] = 0; continue; } M.held[s] += ms; M.pos[s] += pace(M.held[s]) * ms / 1000; if (M.pos[s] >= 100) { M.pos[s] = 100; M.down[s] = 0; M.home[s] = M.t; k.say("home", { s }); k.changed(); }
    }
    const r = (M.fake && M.t > M.fake && M.t < M.fake + 900) || (M.rum && M.t > M.nx - 800) ? 1 : 0; if (r !== M.r) { M.r = r; if (r) k.say("rumble"); k.changed(); }
    if (M.t - M.low > 330) { M.low = M.t; k.changed(); }
    if (M.home.every(Boolean)) return stop(1); if (M.t >= LIMIT) return stop(0);
    // An honest bot is too slow now and then. A bot killer is too slow on purpose, but not every time.
    if (M.t >= M.nx) { M.ph = "flash"; M.at = M.t; M.id++; M.told = 0; M.hit = 0; M.r = 0; M.mov = M.down.slice(); M.late = M.down.map((d, s) => d ? k.bot(s) ? k.chance(k.foe(s) ? .62 : .13) ? REACT + 200 : 0 : null : 0); k.say("lightning"); k.changed(); }
  },
  // m.d: 1 creeping, 0 stopped. m.l: how long after the lightning showed on that phone they let go, so a slow connection is nobody's fault.
  act(M, s, m, k) {
    if (m.d !== 0 && m.d !== 1 || M.home[s] || M.ph === "end") return false;
    if (M.ph === "flash") { if (m.d || M.told || M.late[s] != null) return false; M.late[s] = m.i === M.id && m.l >= 0 ? +m.l : 0; M.down[s] = 0; return; }
    if (M.down[s] === m.d) return false; M.down[s] = m.d; M.held[s] = 0; k.changed();
  },
  over: M => !!M.done, won: M => !!M.ok,
  pub: M => ({ ph: M.ph, t: M.t, f: M.ph === "flash" ? M.t - M.at : 0, id: M.id, r: M.r, left: M.ph === "end" ? 0 : Math.max(0, LIMIT - M.t), pos: M.pos.map(p => Math.round(p * 10) / 10), down: M.mov || M.down, home: M.home.map(h => h ? 1 : 0), told: M.told && M.ph === "flash" ? 1 : 0, hit: M.ph === "flash" && M.told ? M.hit : 0, log: M.log, lives: lives(M.n), ok: M.ok }),
  priv: (M, s) => ({ mine: M.mine[s] }),
  // How guilty everybody looks, for the bots: were you creeping each time he woke? The fewer who were, the worse it looks.
  clues: E => E.pos.map((_, s) => E.log.reduce((t, L) => t + (L.m[s] ? L.n / L.m.filter(Boolean).length - .12 : -.3), 0) * .9 + (E.ok === 0 && E.log.length < E.lives && !E.home[s] ? .4 : 0)),
  // The end in words, for somebody playing alone on a phone.
  read: (E, name) => E.log.length ? E.log.map((L, i) => `Woken ${i + 1}: ${name.filter((_, s) => L.m[s]).join(", ")} ${L.m.filter(Boolean).length > 1 ? `were creeping. ${L.n > 1 ? L.n + " were" : "One was"} too slow.` : "was creeping."}`) : ["Nobody woke him. You were too slow getting across."],
  tv(who) {
    const x = who.map(() => 0), step = who.map((_, i) => i * 400); let all = 0, lit = -1, id = 0;
    function board(c, M) { // who was creeping each time he woke
      const n = who.length, col = Math.min(150, 1000 / n), x0 = 520, L = M.log, rh = Math.min(118, 500 / Math.max(3, L.length)); W.cover(c, "m-wake", 0, 0, 1600, 900); c.fillStyle = "rgba(6,4,3,.74)"; c.fillRect(0, 0, 1600, 900);
      who.forEach((p, s) => { const X = x0 + (s + .5) * col; W.face(c, p, X, 190, Math.min(46, col * .36)); W.text(c, p.name, X, 260, 27, "#fff3dc", "center", undefined, col - 10); W.text(c, M.home[s] ? "made it" : "never got there", X, 290, 20, M.home[s] ? "#8fe04a" : "#ff6b55", "center", undefined, col - 8); });
      if (!L.length) { W.text(c, "Nobody woke him. You were too slow.", 800, 480, 48); return; }
      L.forEach((w, i) => { const y = 316 + i * rh; W.panel(c, 60, y, x0 + n * col - 30, rh - 10); W.text(c, `He woke up${L.length > 1 ? ` (${i + 1})` : ""}`, 85, y + rh * .34, 34, "#efb94f", "left"); W.text(c, w.n > 1 ? `${w.n} of these were too slow` : "one of these was too slow", 85, y + rh * .68, 25, "#c9b48d", "left"); who.forEach((_, s) => { const X = x0 + (s + .5) * col, Y = y + rh / 2 - 5; if (w.m[s]) { c.fillStyle = "#a8131b"; c.beginPath(); c.arc(X, Y, 25, 0, 7); c.fill(); W.text(c, "✗", X, Y + 2, 32); } else W.text(c, "still", X, Y, 24, "#7d6c50"); }); });
    }
    return function draw(c, M, dt) {
      if (M.ph === "end") return board(c, M); const n = who.length, row = s => 645 + (n > 1 ? s / (n - 1) : .5) * 225, far = s => 90 + (n > 1 ? 1 - s / (n - 1) : .5) * 170 + x[s] * 12.5; all += dt; if (M.ph === "flash") { if (id !== M.id) { id = M.id; lit = 0; } else lit += dt; } else { lit = -1; id = M.id; }
      const on = lit >= LAG; W.cover(c, on ? "m-wake-lit" : "m-wake", 0, 0, 1600, 900); if (!on) { c.fillStyle = `rgba(4,5,10,${M.r ? .3 + Math.random() * .3 : .22})`; c.fillRect(0, 0, 1600, 900); }
      who.forEach((p, s) => { const u = n > 1 ? s / (n - 1) : .5, y = row(s), sc = .5 + u * .2, q = W.pic("c-" + p.char); x[s] += (M.pos[s] - x[s]) * Math.min(1, dt / 200); const X = far(s), go = M.down[s] && M.ph === "creep" && !M.home[s], sus = M.hit && M.down[s]; if (go) step[s] += dt; c.fillStyle = "rgba(0,0,0,.45)"; c.beginPath(); c.ellipse(X, y, 80 * sc, 13 * sc, 0, 0, 7); c.fill(); const bob = Math.sin(step[s] / 190); if (q) { const w = q.naturalWidth * sc, h = q.naturalHeight * sc; c.save(); c.translate(X + (sus ? Math.sin(all / 18) * 4 : 0), y); c.rotate(bob * .035); c.drawImage(q, -w / 2, -h - Math.max(0, bob) * 7, w, h); c.restore(); } });
      who.forEach((p, s) => { const y = row(s), X = far(s), sus = M.hit && M.down[s], home = M.home[s]; c.font = '25px "EB Garamond","IM Fell English",Georgia,serif'; const w = Math.min(170, c.measureText(p.name).width) + 18, L = Math.max(w / 2 + 6, Math.min(1594 - w / 2, X)); c.fillStyle = sus ? "#a8131b" : home ? "#efb94f" : "rgba(13,8,6,.82)"; c.fillRect(L - w / 2, y - 1, w, 28); W.text(c, p.name, L, y + 14, 25, home ? "#2a1a10" : "#fff3dc", "center", undefined, w - 10); });
      if (on && lit < LAG + 420) { c.fillStyle = `rgba(225,236,255,${.92 * (1 - (lit - LAG) / 420)})`; c.fillRect(0, 0, 1600, 900); }
      const T = on ? M.told ? M.hit ? M.hit > 1 ? `${M.hit} of you were too slow!` : "One of you was too slow!" : "He goes back to sleep" : "Don’t move" : M.t < 6000 ? "Hold to creep. Freeze when it flashes" : "Get everybody across"; c.fillStyle = "rgba(13,8,6,.6)"; c.fillRect(0, 0, 1600, 96); W.text(c, T, 800, 50, 54, M.hit ? "#ff6b55" : "#fff3dc", "center", undefined, 900); if (M.left) W.text(c, Math.ceil(M.left / 1000), 1520, 50, 54, M.left < 12000 ? "#ff6b55" : "#efb94f");
      // How many times he's been woken, under the clock and clear of the buttons.
      for (let i = 0; i < M.lives; i++) { c.beginPath(); c.arc(1555 - (M.lives - 1 - i) * 48, 130, 17, 0, 7); c.fillStyle = i < M.log.length ? "#ff3b26" : "rgba(13,8,6,.75)"; c.fill(); c.lineWidth = 3; c.strokeStyle = "#8a6335"; c.stroke(); } W.text(c, "Woken", 1530 - (M.lives - 1) * 48, 131, 28, "#c9b48d", "right");
    };
  },
  phone(el, x) {
    el.innerHTML = '<div class="fb"><style>#twMini .fb{position:relative}#twMini .fb .bar{height:20px;border:2px solid #8a6335;border-radius:10px;overflow:hidden;background:#170f0a}#twMini .fb .bar i{display:block;height:100%;width:0;background:#efb94f}#twMini .fb .pull{flex:1;max-height:440px;margin:auto 0;width:100%;font-size:38px;background:radial-gradient(circle,#4a3018,#1a0c06)}#twMini .fb .pull.on{border-color:#efb94f;transform:scale(.97)}#twMini .fb .pull:disabled{opacity:.45}#twMini .fb .sub{min-height:1.3em}#twMini .fb.rum{animation:fbr .1s infinite}@keyframes fbr{50%{transform:translate(3px,-2px)}}.fbz{position:fixed;inset:0;z-index:3;display:grid;place-content:center;gap:14px;background:#dfe9ff;color:#0d1226;font:400 60px/1 "EB Garamond","IM Fell English",Georgia,serif;pointer-events:none;opacity:0;visibility:hidden}.fbz small{font:500 20px/1.2 "Alegreya Sans",system-ui;min-height:1.2em}.fbz.on{opacity:1;visibility:visible}</style><p class="hd"></p><p class="sub"></p><div class="bar"><i></i></div><button type="button" class="pull"><span></span></button><div class="fbz"><span></span><small></small></div></div>';
    const box = el.firstChild, hd = el.querySelector(".hd"), sub = el.querySelector(".sub"), bar = el.querySelector(".bar i"), b = el.querySelector(".pull"), z = el.querySelector(".fbz"); let M0 = null, down = 0, id = null, seen = 0, at = 0, first = true, was = "";
    const can = () => M0 && M0.ph === "creep" && !M0.home[x.seat], label = () => { b.firstChild.textContent = down ? "Let go to freeze" : "Hold to creep"; };
    b.addEventListener("pointerdown", e => { e.preventDefault(); if (!can() || down) return; down = 1; id = e.pointerId; try { b.setPointerCapture(id); } catch (_) {} x.send({ d: 1 }); b.classList.add("on"); label(); });
    const up = () => { if (!down) return; down = 0; b.classList.remove("on"); const o = { d: 0 }; if (M0 && M0.ph === "flash") { o.i = seen; o.l = Math.round(performance.now() - at); } x.send(o); label(); }; ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => b.addEventListener(n, up)); b.addEventListener("contextmenu", e => e.preventDefault());
    return { draw(M, P) {
      M0 = M; const me = x.seat; if (first) { first = false; seen = M.ph === "flash" ? M.id - 1 : M.id; label(); } if (M.ph === "flash" && M.id !== seen) { seen = M.id; at = performance.now(); x.buzz(90); } if (M.ph === "end" && down) up(); if (M.ph === "creep" && was === "flash" && down) { down = 0; b.classList.remove("on"); label(); } was = M.ph; // after a flash everybody has to press again
      // Every phone in the room flashes the same, whoever it was. Only the small print is different.
      z.className = "fbz" + (M.ph === "flash" ? " on" : ""); z.firstChild.textContent = M.hit ? "He woke up" : "Freeze"; z.lastChild.textContent = M.hit ? P && P.mine === M.id ? "It was you. Tell nobody, or say sorry." : "It wasn’t you. So who was it, then?" : ""; box.classList.toggle("rum", !!M.r); bar.style.width = M.pos[me] + "%"; b.disabled = !can() && !down;
      hd.textContent = M.home[me] ? "You’re across" : M.ph === "end" ? "It’s over" : "Creep past him"; sub.textContent = M.home[me] || M.ph === "end" ? "Watch the TV." : "Freeze when it flashes.";
    }, end() {} };
  },
});
})();
