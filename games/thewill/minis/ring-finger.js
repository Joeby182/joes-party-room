/* Ring Finger (nerve). Mortimer's rings have to come off, and his fingers are very swollen. Take turns to hold and pull: the longer
 * you pull the more you make, but every finger has its limit and nobody knows what it is. Pull too far and it comes off in your hand. */
(function () {
"use strict";
const W = WillGames, TURN = 7000, GAP = 2300, NAMES = ["little finger", "ring finger", "middle finger", "first finger", "thumb"];
// Where each finger is in the picture of the hand. f: the finger's own picture. s: what's left without it. a, b: knuckle and tip.
// tools/thewill-art/pack.py prints this line when it cuts the pictures out.
const SPOT = [{f: [928, 468, 140, 255], s: [919, 460, 230, 312], a: [967, 479], b: [1032, 686]}, {f: [841, 515, 101, 319], s: [825, 465, 174, 394], a: [887, 522], b: [906, 797]}, {f: [739, 531, 96, 342], s: [702, 489, 152, 396], a: [787, 536], b: [776, 837]}, {f: [608, 519, 129, 300], s: [494, 460, 258, 400], a: [692, 527], b: [644, 781]}, {f: [464, 348, 226, 221], s: [398, 370, 276, 326], a: [654, 383], b: [502, 529]}];
const finger = k => ({ off: 0, strain: 0, limit: 62 + k.rnd() * 48, need: 95 + k.rnd() * 25, prog: 0 });
W.add({
  id: "ring-finger", name: "Ring Finger", kind: "nerve", ms: 200000,
  how: ["On your turn, hold to pull the ring. Let go before the finger does.", "Longer pulls make more points. Getting a ring off is worth 40."],
  begin(k) { const turns = k.n > 6 ? 2 : 3, order = k.shuffle(Array.from({ length: k.n }, (_, i) => i)); return { n: k.n, pts: Array(k.n).fill(0), order: Array.from({ length: turns }, () => order).flat(), at: 0, f: 0, fs: Array.from({ length: 5 }, () => finger(k)), ph: "get", t: 0, down: 0, held: 0, last: null, plan: 0 }; },
  tick(M, ms, k) {
    M.t += ms; const F = M.fs[M.f], s = M.order[M.at];
    if (M.ph === "get") { if (M.t >= 1400) { M.ph = "pull"; M.t = 0; M.held = 0; M.down = 0; M.pull = 0; M.plan = k.bot(s) ? 18 + k.rnd() * 26 + (F.strain < 25 ? 14 : 0) : 0; k.changed(); } return; }
    if (M.ph === "pull") {
      if (M.plan && !M.down && !M.held && M.t > 700) { M.down = 1; k.changed(); } if (M.plan && M.down && (M.pull >= M.plan || F.strain > 74 + k.rnd() * 30)) { M.down = 0; k.changed(); }
      if (M.down) {
        M.held += ms; const g = ms / 1000 * (9 + M.held / 1000 * 5); F.strain += g; F.prog += g * .62; M.pull += g;
        if (F.strain >= F.limit) { F.off = 2; const lost = Math.floor(M.pts[s] / 2); M.pts[s] -= lost; return end(M, k, { s, snap: 1, lost }); }
        if (F.prog >= F.need) { F.off = 1; const n = Math.round(M.pull) + 40; M.pts[s] += n; return end(M, k, { s, ring: 1, n }); }
      } else if (M.held) { const n = Math.round(M.pull); M.pts[s] += n; return end(M, k, { s, n }); }
      if (M.t >= TURN) { const n = Math.round(M.pull); M.pts[s] += n; return end(M, k, { s, n, slow: M.held ? 0 : 1 }); }
    } else if (M.t >= (M.last.snap || M.last.ring ? GAP + 1200 : GAP)) {
      if (F.off) M.f++; else F.strain *= .55; // it settles a bit between pulls, but it never quite recovers
      if (++M.at >= M.order.length || M.f >= M.fs.length) M.done = 1; else { M.ph = "get"; M.t = 0; k.say("yourturn", { s: M.order[M.at] }); } k.changed();
    }
  },
  act(M, s, m, k) { if (M.ph !== "pull" || s !== M.order[M.at] || (m.d !== 0 && m.d !== 1) || M.down === m.d || (m.d && M.held)) return false; M.down = m.d; k.changed(); },
  over: M => !!M.done,
  scores: (M, k) => M.pts.map((p, s) => p - M.order.indexOf(s) * .001),
  score: (M, s) => `${M.pts[s]} points`,
  // The limit is never sent. The colour and the creaking are the only clues.
  pub: M => ({ ph: M.ph, t: M.t, f: M.f, fs: M.fs.map(F => ({ off: F.off, s: Math.round(F.strain * 10) / 10, p: Math.round(F.prog / F.need * 100) / 100 })), who: M.order[M.at], next: M.order[M.at + 1], down: M.down, pull: Math.round(M.pull || 0), pts: M.pts, last: M.last, left: M.ph === "pull" ? Math.max(0, TURN - M.t) : 0 }),
  tv(who) {
    const s = [0, 0, 0, 0, 0], g = [0, 0, 0, 0, 0];
    return function draw(c, M, dt) {
      W.cover(c, "hand", 0, 0, 1600, 900);
      M.fs.forEach((F, i) => {
        const on = i === M.f, q = SPOT[i], [ax, ay] = q.a, [bx, by] = q.b, len = Math.hypot(bx - ax, by - ay), dir = Math.atan2(by - ay, bx - ax) - Math.PI / 2;
        if (F.off === 2) { const p = W.pic("stump-" + i); if (p) c.drawImage(p, ...q.s); return; }
        s[i] += ((on && M.ph !== "get" && !F.off ? Math.min(42, M.pull * .75) : 0) - s[i]) * Math.min(1, dt / 90); g[i] += (F.p - g[i]) * Math.min(1, dt / 120);
        const hot = Math.min(1, Math.max(0, (F.s - 12) / 80)), shake = on && M.down ? F.s / 16 : 0, k = 1 + s[i] / len;
        c.save(); c.translate(ax + (Math.random() - .5) * shake, ay); c.rotate(dir); c.scale(1 + hot * .07, k); c.rotate(-dir); c.translate(-ax, -ay); const p = W.pic("fin-" + i), r = W.pic(`fin-${i}r`); if (p && (s[i] > .5 || shake || hot)) c.drawImage(p, ...q.f); if (r && hot) { c.globalAlpha = hot * .8; c.drawImage(r, ...q.f); } c.restore();
        const R = W.pic("rings"); if (!F.off && R) { const w = [82, 92, 96, 94, 100][i], y = len * k * (.27 + g[i] * .5), y1 = i === 4 ? y + len * .12 : y; c.save(); c.translate(ax + (Math.random() - .5) * shake, ay); c.rotate(dir); c.drawImage(R, i * 160, 0, 160, 130, -w / 2, y1 - w * .4, w, w * .81); c.restore(); }
      });
      const vg = c.createLinearGradient(0, 0, 1600, 0); vg.addColorStop(0, "rgba(10,5,3,.86)"); vg.addColorStop(.26, "rgba(10,5,3,0)"); vg.addColorStop(.7, "rgba(10,5,3,0)"); vg.addColorStop(1, "rgba(10,5,3,.86)"); c.fillStyle = vg; c.fillRect(0, 0, 1600, 900);
      const p = who[M.who], L = M.last; W.face(c, p, 190, 330, 100); W.text(c, p.name, 190, 465, 44, "#fff3dc", "center", undefined, 330);
      W.text(c, M.ph === "done" ? L.snap ? "It came off" : L.ring ? "Ring’s off!" : L.n ? `+${L.n}` : "Too scared" : M.ph === "get" ? "Get ready" : M.down ? `+${M.pull}` : "Hold to pull", 190, 520, 40, L && L.snap && M.ph === "done" ? "#ff6b55" : "#efb94f"); if (M.left && M.left < 5000) W.text(c, Math.ceil(M.left / 1000), 190, 585, 54, "#ff6b55");
      if (M.ph === "done" && L.snap) { c.fillStyle = `rgba(150,5,12,${Math.max(0, .55 - M.t / 2500)})`; c.fillRect(0, 0, 1600, 900); } if (M.next != null) W.text(c, `Next: ${who[M.next].name}`, 190, 200, 30, "#c9b48d", "center", undefined, 330);
      const l = who.map((q, i) => [q, M.pts[i], i]).sort((a, b) => b[1] - a[1]); l.forEach(([q, n, i], r) => { const y = 175 + r * 74; W.panel(c, 1235, y - 32, 310, 64, i === M.who ? "rgba(107,68,23,.92)" : undefined); W.face(c, q, 1273, y, 25); W.text(c, q.name, 1310, y, 30, "#fff3dc", "left", undefined, 150); W.text(c, n, 1525, y, 36, "#efb94f", "right"); });
      if (M.f < 5) W.text(c, `The ${NAMES[M.f]}`, 190, 145, 36, "#c9b48d", "center", undefined, 330);
    };
  },
  phone(el, x) {
    el.innerHTML = '<div class="rf"><p class="hd"></p><p class="sub"></p><button type="button" class="pull"><span></span></button></div>'; const hd = el.querySelector(".hd"), sub = el.querySelector(".sub"), b = el.querySelector(".pull"); let M0 = null, down = 0, used = "", id = null, tick = setInterval(() => { if (down && M0) x.buzz(Math.min(60, 8 + M0.fs[M0.f].s * .5)); }, 130);
    const can = () => M0 && M0.ph === "pull" && M0.who === x.seat && used !== key(), key = () => M0.fs.map(F => F.off).join("") + M0.pts.join() + M0.next;
    b.addEventListener("pointerdown", e => { e.preventDefault(); if (!can() || down) return; down = 1; id = e.pointerId; try { b.setPointerCapture(id); } catch (_) {} x.send({ d: 1 }); b.classList.add("on"); });
    const up = () => { if (!down) return; down = 0; used = key(); x.send({ d: 0 }); b.classList.remove("on"); }; ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => b.addEventListener(n, up)); b.addEventListener("contextmenu", e => e.preventDefault());
    return { draw(M) { M0 = M; const me = M.who === x.seat, go = me && M.ph === "pull"; if (!go && down) { down = 0; b.classList.remove("on"); } b.classList.toggle("hide", !me || M.ph === "done"); b.disabled = !go; b.firstChild.textContent = M.ph === "get" ? "Ready…" : down ? "Let go to stop" : "Hold to pull"; b.style.setProperty("--hot", Math.min(1, M.fs[Math.min(4, M.f)].s / 105)); const L = M.last; hd.textContent = me ? M.ph === "done" ? L.snap ? "It came off in your hand" : L.ring ? "You got the ring!" : `+${L.n || 0}` : "Your turn" : M.next === x.seat ? "You’re next" : `${x.who[M.who].name}’s turn`; sub.textContent = me ? M.ph === "done" ? L.snap ? `You lose ${L.lost} points.` : "" : "One pull. Let go before the finger does." : `You have ${M.pts[x.seat]} points.`; }, end() { clearInterval(tick); } };
  },
});
function end(M, k, last) { M.last = last; M.ph = "done"; M.t = 0; M.down = 0; k.say(last.snap ? "snap" : last.ring ? "ring" : "ease", { s: last.s }); k.changed(); }
})();
