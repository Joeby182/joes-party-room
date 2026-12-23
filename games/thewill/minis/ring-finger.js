/* Ring Finger (nerve). Mortimer's rings have to come off, and his fingers are very swollen. Take turns to hold and pull: the longer
 * you pull the more you make, but every finger has its limit and nobody knows what it is. Pull too far and it comes off in your hand. */
(function () {
"use strict";
const W = WillGames, TURN = 7000, GAP = 2300, NAMES = ["little finger", "ring finger", "middle finger", "first finger", "thumb"];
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
    const s = [0, 0, 0, 0, 0];
    return function draw(c, M, dt) {
      W.cover(c, "r-bedroom", 0, 0, 1600, 900); c.fillStyle = "rgba(10,5,3,.66)"; c.fillRect(0, 0, 1600, 900);
      // The back of his hand on the counterpane, fingers towards us.
      c.save(); c.translate(800, 250); const skin = c.createLinearGradient(-260, 0, 260, 0); skin.addColorStop(0, "#7d8468"); skin.addColorStop(.4, "#b4b492"); skin.addColorStop(1, "#6c705a"); c.fillStyle = "rgba(0,0,0,.45)"; c.beginPath(); c.ellipse(20, 170, 330, 150, 0, 0, 7); c.fill();
      const base = [[-205, 95, -.16], [-105, 135, -.05], [0, 145, 0], [105, 130, .06], [225, -5, .62]], len = [190, 245, 270, 250, 175], wide = [66, 74, 78, 76, 82];
      M.fs.forEach((F, i) => {
        const on = i === M.f, shake = on && M.down ? F.s / 20 : 0; s[i] += ((on && M.ph !== "get" ? M.pull * .9 : 0) - s[i]) * Math.min(1, dt / 90); const L = len[i] + s[i], w = wide[i] - Math.min(16, s[i] * .2), hot = Math.min(1, F.s / 105);
        c.save(); c.translate(base[i][0] + (Math.random() - .5) * shake, base[i][1] + (Math.random() - .5) * shake); c.rotate(-base[i][2]);
        if (F.off === 2) { c.fillStyle = "#8d1016"; c.beginPath(); c.ellipse(0, 14, w * .5, 18, 0, 0, 7); c.fill(); c.fillStyle = "#e9dcc0"; c.beginPath(); c.arc(0, 15, 9, 0, 7); c.fill(); c.fillStyle = "rgba(150,8,14,.85)"; c.beginPath(); c.ellipse(6, 70, 58, 26, .2, 0, 7); c.fill(); }
        else {
          const g = c.createLinearGradient(-w / 2, 0, w / 2, 0), mix = (a, b) => `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * hot))})`; g.addColorStop(0, mix([110, 116, 92], [96, 24, 60])); g.addColorStop(.45, mix([190, 188, 156], [196, 84, 110])); g.addColorStop(1, mix([98, 102, 82], [80, 16, 48])); c.fillStyle = g;
          c.beginPath(); c.moveTo(-w / 2, -30); c.bezierCurveTo(-w * .62, L * .3, -w * .4, L * .55, -w * .46, L - w * .4); c.quadraticCurveTo(-w * .4, L, 0, L); c.quadraticCurveTo(w * .4, L, w * .46, L - w * .4); c.bezierCurveTo(w * .4, L * .55, w * .62, L * .3, w / 2, -30); c.fill();
          c.strokeStyle = "rgba(50,40,30,.45)"; c.lineWidth = 3; [.42, .46, .7].forEach(q => { c.beginPath(); c.moveTo(-w * .28, L * q); c.quadraticCurveTo(0, L * q + 7, w * .28, L * q); c.stroke(); });
          const n = c.createLinearGradient(0, L - w * .9, 0, L - 6); n.addColorStop(0, "#d8cfa8"); n.addColorStop(1, "#8f8156"); c.fillStyle = n; c.beginPath(); c.ellipse(0, L - w * .46, w * .27, w * .36, 0, 0, 7); c.fill();
          if (!F.off) { const y = 30 + F.p * (L - w * .75) * .85; c.lineWidth = 17; c.strokeStyle = "#7a5312"; c.beginPath(); c.ellipse(0, y + 3, w * .53, 13, 0, 0, Math.PI); c.stroke(); c.lineWidth = 12; c.strokeStyle = "#f0c14c"; c.beginPath(); c.ellipse(0, y, w * .53, 13, 0, 0, Math.PI); c.stroke(); c.fillStyle = ["#b3121d", "#2e8b57", "#2f62b5", "#7a3fa0", "#dfe8ee"][i]; c.beginPath(); c.moveTo(0, y - 4); c.lineTo(17, y + 13); c.lineTo(0, y + 32); c.lineTo(-17, y + 13); c.fill(); c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.arc(-5, y + 9, 4, 0, 7); c.fill(); }
        } c.restore();
      });
      c.fillStyle = skin; c.beginPath(); c.moveTo(-190, -330); c.bezierCurveTo(-230, -120, -270, -40, -245, 90); c.quadraticCurveTo(-235, 175, -150, 160); c.quadraticCurveTo(0, 195, 150, 155); c.quadraticCurveTo(270, 80, 262, -20); c.bezierCurveTo(230, -150, 190, -200, 180, -330); c.fill(); c.strokeStyle = "rgba(70,90,95,.5)"; c.lineWidth = 7; [[-150, 90, -90, -120], [-30, 110, -20, -140], [90, 90, 60, -130]].forEach(v => { c.beginPath(); c.moveTo(v[0], v[1]); c.bezierCurveTo(v[0] + 30, v[1] - 80, v[2] - 40, v[3] + 90, v[2], v[3]); c.stroke(); }); c.fillStyle = "#e6ddc6"; c.fillRect(-215, -330, 430, 92); c.fillStyle = "rgba(0,0,0,.18)"; for (let i = -200; i < 200; i += 36) c.fillRect(i, -330, 6, 92); c.restore();
      const p = who[M.who], L = M.last; W.face(c, p, 190, 330, 100); W.text(c, p.name, 190, 465, 44, "#fff3dc", "center", undefined, 330);
      W.text(c, M.ph === "done" ? L.snap ? "It came off" : L.ring ? "Ring’s off!" : L.n ? `+${L.n}` : "Too scared" : M.ph === "get" ? "Get ready" : M.down ? `+${M.pull}` : "Hold to pull", 190, 520, 40, L && L.snap && M.ph === "done" ? "#ff6b55" : "#efb94f"); if (M.left && M.left < 5000) W.text(c, Math.ceil(M.left / 1000), 190, 585, 54, "#ff6b55");
      if (M.ph === "done" && L.snap) { c.fillStyle = `rgba(150,5,12,${Math.max(0, .55 - M.t / 2500)})`; c.fillRect(0, 0, 1600, 900); } if (M.next != null) W.text(c, `Next: ${who[M.next].name}`, 190, 200, 30, "#c9b48d", "center", undefined, 330);
      const l = who.map((q, i) => [q, M.pts[i], i]).sort((a, b) => b[1] - a[1]); l.forEach(([q, n, i], r) => { const y = 175 + r * 74; W.panel(c, 1235, y - 32, 310, 64, i === M.who ? "rgba(107,68,23,.92)" : undefined); W.face(c, q, 1273, y, 25); W.text(c, q.name, 1310, y, 30, "#fff3dc", "left", undefined, 150); W.text(c, n, 1525, y, 36, "#efb94f", "right"); });
      if (M.f < 5) W.text(c, `The ${NAMES[M.f]}`, 800, 838, 36, "#c9b48d");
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
