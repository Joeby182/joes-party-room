/* Floorboards (nerve). Everybody creeps across the room past Mortimer, in the dark. Hold to creep, and the longer you hold the
 * faster you go. When the lightning strikes he sits up, and anybody still moving is dragged back. First to the far door. */
(function () {
"use strict";
const W = WillGames, LIMIT = 80000, FLASH = 2400, REACT = 560, LAG = 300, BACK = 24, GRACE = 5000;
// Seconds of held breath: how fast you're going after creeping for this long, in hundredths of the room a second.
const pace = held => 3 + 5.5 * Math.min(1, held / 2600), next = (M, k) => { M.nx = M.t + 2300 + k.rnd() * 4700; M.rum = k.chance(.6) ? 1 : 0; M.fake = k.chance(.4) ? M.t + 900 + k.rnd() * 1800 : 0; if (M.fake > M.nx - 1500) M.fake = 0; };
const fear = k => 500 + k.rnd() * 2300;
W.add({
  id: "floorboards", name: "Floorboards", kind: "nerve", ms: LIMIT + 12000,
  how: ["Hold to creep to the far door. Longer holds go faster.", "Let go the moment the lightning strikes, or he’ll have you."],
  begin(k) { const M = { n: k.n, t: 0, ph: "creep", at: 0, pos: Array(k.n).fill(0), down: Array(k.n).fill(0), held: Array(k.n).fill(0), stun: Array(k.n).fill(0), home: Array(k.n).fill(0), best: Array(k.n).fill(0), late: [], got: [], id: 0, low: 0, r: 0, plan: Array.from({ length: k.n }, () => [700 + k.rnd() * 1200, .5 + k.rnd() * .5]) }; next(M, k); return M; },
  tick(M, ms, k) {
    M.t += ms; if (M.ph === "end") { if (M.t - M.at > 4500) { M.done = 1; k.changed(); } return; }
    if (M.ph === "flash") {
      if (M.t - M.at < FLASH) { // time to hear from everybody who was moving
        if (!M.told && M.t - M.at >= FLASH - 700) { M.told = 1; M.got = M.late.map(l => l == null || l > REACT ? 1 : 0); M.got.forEach((g, s) => { if (g) { M.pos[s] = Math.max(0, M.pos[s] - BACK); M.stun[s] = M.at + FLASH + 900; M.down[s] = 0; } }); if (M.got.some(Boolean)) k.say("caught", { s: M.got.map((g, s) => g ? s : -1).filter(s => s >= 0) }); k.changed(); }
        return;
      }
      M.ph = "creep"; M.held.fill(0); next(M, k); for (let s = 0; s < k.n; s++) if (k.bot(s)) { M.down[s] = 0; M.plan[s][0] = M.t + 200 + k.rnd() * 900; } k.changed(); return;
    }
    for (let s = 0; s < k.n; s++) {
      if (M.home[s]) continue; if (k.bot(s) && M.t > M.plan[s][0] && M.t > M.stun[s]) { M.down[s] = M.down[s] ? 0 : 1; M.held[s] = 0; M.plan[s][0] = M.t + (M.down[s] ? 700 + k.rnd() * 3600 * M.plan[s][1] : 250 + k.rnd() * 700); }
      if (!M.down[s] || M.t < M.stun[s]) { M.held[s] = 0; continue; } M.held[s] += ms; M.pos[s] += pace(M.held[s]) * ms / 1000; M.best[s] = Math.max(M.best[s], M.pos[s]); if (M.pos[s] >= 100) { M.pos[s] = 100; M.down[s] = 0; M.home[s] = M.t; k.say("home", { s }); if (M.home.filter(Boolean).length === k.n - 1) M.stop = M.t + GRACE; k.changed(); }
    }
    const r = (M.fake && M.t > M.fake && M.t < M.fake + 900) || (M.rum && M.t > M.nx - 800) ? 1 : 0; if (r !== M.r) { M.r = r; if (r) k.say("rumble"); k.changed(); }
    if (M.t - M.low > 330) { M.low = M.t; k.changed(); }
    if (M.t >= LIMIT || M.home.every(Boolean) || (M.stop && M.t > M.stop)) { M.ph = "end"; M.at = M.t; M.down.fill(0); M.r = 0; k.changed(); return; }
    if (M.t >= M.nx) { M.ph = "flash"; M.at = M.t; M.id++; M.told = 0; M.r = 0; M.got = []; M.late = M.down.map((d, s) => d ? k.bot(s) ? k.chance(.8) ? 0 : REACT + 200 : null : 0); k.say("lightning"); k.changed(); }
  },
  // m.d: 1 creeping, 0 stopped. m.l: how long after the lightning showed on that phone they let go, so a slow connection is nobody's fault.
  act(M, s, m, k) {
    if (m.d !== 0 && m.d !== 1 || M.home[s] || M.ph === "end") return false;
    if (M.ph === "flash") { if (m.d || M.told || M.late[s] != null) return false; M.late[s] = m.i === M.id && m.l >= 0 ? +m.l : 0; M.down[s] = 0; return; }
    if (M.down[s] === m.d || (m.d && M.t < M.stun[s])) return false; M.down[s] = m.d; M.held[s] = 0; k.changed();
  },
  over: M => !!M.done,
  scores: M => M.pos.map((p, s) => M.home[s] ? 1000 - M.home[s] / 1000 : p + M.best[s] * .001),
  score: (M, s) => M.home[s] ? `across in ${Math.round(M.home[s] / 1000)} seconds` : `${Math.floor(M.pos[s])}% of the way`,
  pub: M => ({ ph: M.ph, t: M.t, f: M.ph === "flash" ? M.t - M.at : 0, id: M.id, r: M.r, left: M.ph === "end" ? 0 : Math.max(0, Math.min(LIMIT, M.stop || LIMIT) - M.t), pos: M.pos.map(p => Math.round(p * 10) / 10), down: M.down, stun: M.stun.map(t => t > M.t ? 1 : 0), home: M.home.map(h => h ? 1 : 0), place: M.home.map(h => h ? 1 + M.home.filter(o => o && o < h).length : 0), got: M.ph === "flash" && M.told ? M.got : null }),
  tv(who) {
    const x = who.map(() => 0), step = who.map((_, i) => i * 400); let all = 0, lit = -1, id = 0;
    return function draw(c, M, dt) {
      const n = who.length, row = s => 645 + (n > 1 ? s / (n - 1) : .5) * 225, far = s => 90 + (n > 1 ? 1 - s / (n - 1) : .5) * 170 + x[s] * 12.5; all += dt; if (M.ph === "flash") { if (id !== M.id) { id = M.id; lit = 0; } else lit += dt; } else { lit = -1; id = M.id; }
      const on = lit >= LAG; W.cover(c, on ? "m-wake-lit" : "m-wake", 0, 0, 1600, 900); if (!on) { c.fillStyle = `rgba(4,5,10,${M.r ? .3 + Math.random() * .3 : .22})`; c.fillRect(0, 0, 1600, 900); }
      who.forEach((p, s) => {
        const u = n > 1 ? s / (n - 1) : .5, y = row(s), sc = .5 + u * .2, q = W.pic("c-" + p.char); x[s] += (M.pos[s] - x[s]) * Math.min(1, dt / (M.got && M.got[s] ? 260 : 170)); const X = far(s), go = M.down[s] && M.ph === "creep" && !M.home[s]; if (go) step[s] += dt;
        c.fillStyle = "rgba(0,0,0,.45)"; c.beginPath(); c.ellipse(X, y, 80 * sc, 13 * sc, 0, 0, 7); c.fill(); const bob = Math.sin(step[s] / 190), hit = M.got && M.got[s];
        if (q) { const w = q.naturalWidth * sc, h = q.naturalHeight * sc; c.save(); if (p.dead) c.globalAlpha = .6; c.translate(X + (hit ? Math.sin(all / 18) * 5 : 0), y); c.rotate(hit ? -.22 : bob * .035); c.drawImage(q, -w / 2, -h - Math.max(0, bob) * 7, w, h); c.restore(); }
      });
      who.forEach((p, s) => { // names at their feet, over everybody, where the rows are furthest apart
        const y = row(s), X = far(s), hit = M.got && M.got[s], home = M.home[s]; c.font = '25px "EB Garamond","IM Fell English",Georgia,serif'; const w = Math.min(170, c.measureText(p.name).width) + 18 + (home ? 30 : 0), L = Math.max(w / 2 + 6, Math.min(1594 - w / 2, X)); c.fillStyle = hit ? "#a8131b" : home ? "#efb94f" : "rgba(13,8,6,.82)"; c.fillRect(L - w / 2, y - 1, w, 28); W.text(c, (home ? `${M.place[s]}. ` : "") + p.name, L, y + 14, 25, home ? "#2a1a10" : "#fff3dc", "center", undefined, w - 10);
      });
      if (on && lit < LAG + 420) { c.fillStyle = `rgba(225,236,255,${.92 * (1 - (lit - LAG) / 420)})`; c.fillRect(0, 0, 1600, 900); }
      const T = M.ph === "end" ? M.place.includes(1) ? `${who[M.place.indexOf(1)].name} was first across` : "Nobody made it" : on ? M.got ? M.got.some(Boolean) ? "Got you" : "He goes back to sleep" : "Don’t move" : M.t < 6000 ? "Hold to creep. Freeze when it flashes" : "Quietly…"; c.fillStyle = "rgba(13,8,6,.55)"; c.fillRect(0, 0, 1600, 96); W.text(c, T, 800, 50, 58, on && M.got && M.got.some(Boolean) ? "#ff6b55" : "#fff3dc", "center", undefined, 1200); if (M.left) W.text(c, Math.ceil(M.left / 1000), 1520, 50, 54, M.left < 9000 ? "#ff6b55" : "#efb94f");
    };
  },
  phone(el, x) {
    el.innerHTML = '<div class="fb"><style>#twMini .fb{position:relative}#twMini .fb .bar{height:20px;border:2px solid #8a6335;border-radius:10px;overflow:hidden;background:#170f0a}#twMini .fb .bar i{display:block;height:100%;width:0;background:#efb94f}#twMini .fb .pull{flex:1;max-height:440px;margin:auto 0;width:100%;font-size:38px;background:radial-gradient(circle,#4a3018,#1a0c06)}#twMini .fb .pull.on{border-color:#efb94f;transform:scale(.97)}#twMini .fb .pull:disabled{opacity:.45}#twMini .fb .sub{min-height:1.3em}#twMini .fb.rum{animation:fbr .1s infinite}@keyframes fbr{50%{transform:translate(3px,-2px)}}.fbz{position:fixed;inset:0;z-index:3;display:grid;place-content:center;background:#dfe9ff;color:#0d1226;font:400 60px/1 "EB Garamond","IM Fell English",Georgia,serif;pointer-events:none;opacity:0;visibility:hidden}.fbz.on{opacity:1;visibility:visible}.fbz.bad{background:#a8131b;color:#fff3dc}</style><p class="hd"></p><p class="sub"></p><div class="bar"><i></i></div><button type="button" class="pull"><span></span></button><div class="fbz"></div></div>';
    const box = el.firstChild, hd = el.querySelector(".hd"), sub = el.querySelector(".sub"), bar = el.querySelector(".bar i"), b = el.querySelector(".pull"), z = el.querySelector(".fbz"); let M0 = null, down = 0, id = null, seen = 0, at = 0, first = true, hush = 0, was = "";
    const can = () => M0 && M0.ph === "creep" && !M0.stun[x.seat] && !M0.home[x.seat], label = () => { b.firstChild.textContent = down ? "Let go to freeze" : "Hold to creep"; };
    b.addEventListener("pointerdown", e => { e.preventDefault(); if (!can() || down) return; down = 1; id = e.pointerId; try { b.setPointerCapture(id); } catch (_) {} x.send({ d: 1 }); b.classList.add("on"); label(); });
    const up = () => { if (!down) return; down = 0; b.classList.remove("on"); const o = { d: 0 }; if (M0 && M0.ph === "flash") { o.i = seen; o.l = Math.round(performance.now() - at); } x.send(o); label(); }; ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => b.addEventListener(n, up)); b.addEventListener("contextmenu", e => e.preventDefault());
    return { draw(M) {
      M0 = M; const me = x.seat, hit = M.got && M.got[me]; if (first) { first = false; seen = M.ph === "flash" ? M.id - 1 : M.id; label(); } if (M.ph === "flash" && M.id !== seen) { seen = M.id; at = performance.now(); x.buzz(90); } if (M.ph === "end" && down) up(); if (M.ph === "creep" && was === "flash" && down) { down = 0; b.classList.remove("on"); label(); } was = M.ph; // after a flash everybody has to press again
     
      if (hit && hush !== M.id) { hush = M.id; down = 0; b.classList.remove("on"); label(); x.buzz([120, 60, 200]); } z.className = "fbz" + (M.ph === "flash" ? " on" : "") + (hit ? " bad" : ""); z.textContent = hit ? "He saw you" : "Freeze"; box.classList.toggle("rum", !!M.r); bar.style.width = M.pos[me] + "%"; b.disabled = !can() && !down;
      hd.textContent = M.home[me] ? `Across! You came ${M.place[me]}${["", "st", "nd", "rd"][M.place[me]] || "th"}` : M.ph === "end" ? "Too slow" : M.stun[me] ? "Dragged back" : "Creep past him"; sub.textContent = M.home[me] || M.ph === "end" ? "Watch the TV." : "Freeze when it flashes.";
    }, end() {} };
  },
});
})();
