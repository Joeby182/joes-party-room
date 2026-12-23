/* Stitch Him Up (steady hand). A wound on everybody's phone: draw along it from one end to the other, close to the line.
 * Three of them, each worse than the last. The TV shows everybody's sewing side by side. */
(function () {
"use strict";
const W = WillGames, TIME = 19000, SHOW = 3500, COLS = 40, CUTS = 3;
// The line of a wound: 0 to 1 across, 0 to 1 down. The same on the TV and every phone, from the seed.
function line(seed, cut) { const r = W.random(seed + cut * 77), a = [.05 + cut * .035, .06 + cut * .02, .012 + cut * .02], f = [2 + r() * 2, 5 + r() * 2 + cut, 11 + r() * 4 + cut * 3], p = [r() * 6, r() * 6, r() * 6]; return u => .5 + a.reduce((t, k, i) => t + Math.sin(u * f[i] + p[i]) * k, 0); }
const fresh = (M, k) => { M.t = 0; M.ph = "sew"; M.y = Array.from({ length: k.n }, () => Array(COLS).fill(null)); M.fin = Array(k.n).fill(0); M.hand = Array.from({ length: k.n }, () => [.012 + k.rnd() * .035, k.rnd() * 9, 6500 + k.rnd() * 7000]); };
// How well one go went: 0 to 100. Every bit of the line counts, and missing a bit is the worst thing you can do to it.
function mark(M, s) { const L = line(M.seed, M.cut); let t = 0; M.y[s].forEach((y, i) => { if (y != null) t += Math.max(0, 1 - Math.max(0, Math.abs(y - L((i + .5) / COLS)) - .006) / .085); }); return t / COLS * 100; }
const quick = (M, s) => M.fin[s] ? Math.max(0, 1 - M.fin[s] / TIME) * 12 : 0;
W.add({
  id: "stitch", name: "Stitch Him Up", kind: "hand", ms: 100000,
  how: ["Sew along the wound with your finger, from left to right.", "Stay close to the line. Being quick helps a little."],
  begin(k) { const M = { n: k.n, seed: k.ri(1, 1e9), cut: 0, pts: Array(k.n).fill(0), got: [] }; fresh(M, k); return M; },
  tick(M, ms, k) {
    M.t += ms;
    if (M.ph === "sew") {
      for (let s = 0; s < k.n; s++) if (k.bot(s) && !M.fin[s]) { const [bad, p, T] = M.hand[s], u = Math.min(1, Math.max(0, M.t - 900) / T), L = line(M.seed, M.cut); for (let i = 0; i < Math.floor(u * COLS); i++) if (M.y[s][i] == null) M.y[s][i] = L((i + .5) / COLS) + Math.sin(i * .8 + p) * bad * (1 + M.cut * .3) + (k.rnd() - .5) * bad; if (u >= 1) { M.fin[s] = M.t; k.changed(); } }
      if (M.t >= TIME || M.fin.every(Boolean)) { M.got = M.fin.map((_, s) => { const v = mark(M, s) + quick(M, s); M.pts[s] += v; return Math.round(v); }); M.ph = "show"; M.t = 0; k.say("sewn"); k.changed(); }
    } else if (M.t >= SHOW) { if (++M.cut >= CUTS) { M.cut = CUTS - 1; M.done = 1; } else fresh(M, k); k.changed(); }
  },
  // m.y: [column, height] pairs since the last message. m.f: reached the other end.
  act(M, s, m, k) { if (M.ph !== "sew" || M.fin[s] || m.c !== M.cut || !Array.isArray(m.y) || m.y.length > COLS * 2) return false; m.y.forEach(q => { if (Array.isArray(q) && Number.isInteger(q[0]) && q[0] >= 0 && q[0] < COLS && M.y[s][q[0]] == null && q[1] >= 0 && q[1] <= 1) M.y[s][q[0]] = +q[1]; }); if (m.f) { M.fin[s] = M.t; k.changed(); } },
  over: M => !!M.done,
  scores: M => M.pts.slice(), score: (M, s) => `${Math.round(M.pts[s] / CUTS)} out of 100`,
  pub: M => ({ ph: M.ph, seed: M.seed, cut: M.cut, cuts: CUTS, left: M.ph === "sew" ? Math.max(0, TIME - M.t) : 0, y: M.y.map(l => l.map(v => v == null ? 0 : Math.round(v * 1000))), fin: M.fin.map(f => f ? 1 : 0), got: M.got, pts: M.pts.map(Math.round) }),
  tv(who) {
    return function draw(c, M) {
      W.cover(c, "r-cellar", 0, 0, 1600, 900); c.fillStyle = "rgba(10,5,3,.6)"; c.fillRect(0, 0, 1600, 900); W.text(c, M.ph === "sew" ? "Sew him back together" : "Lovely", 800, 120, 58); if (M.left) W.text(c, Math.ceil(M.left / 1000), 800, 182, 52, M.left < 6000 ? "#ff6b55" : "#efb94f");
      const n = who.length, cols = n > 6 ? 4 : n > 4 ? 3 : 2, rows = Math.ceil(n / cols), gw = Math.min(700, 1480 / cols), gh = 620 / rows, w = gw - 26, h = gh - 66;
      who.forEach((p, s) => { const r = Math.floor(s / cols), inRow = r === rows - 1 ? n - r * cols : cols, x = 800 + ((s % cols) - inRow / 2) * gw + 13, y = 226 + r * gh; flesh(c, x, y, w, h); wound(c, x, y, w, h, M, s, 1); W.panel(c, x, y + h + 4, w, 44); W.face(c, p, x + 26, y + h + 26, 19); W.text(c, p.name, x + 54, y + h + 27, 28, "#fff3dc", "left", undefined, w - 150); W.text(c, M.ph === "show" ? `${M.got[s]}` : M.fin[s] ? "done" : "", x + w - 14, y + h + 27, 30, "#efb94f", "right"); });
    };
  },
  phone(el, x) {
    el.innerHTML = '<div class="st"><p class="hd"></p><canvas></canvas><p class="sub"></p></div>'; const cv = el.querySelector("canvas"), c = cv.getContext("2d"), hd = el.querySelector(".hd"), sub = el.querySelector(".sub"); let M0 = null, cut = -1, mine = [], out = [], down = false, last = -1, fin = 0, alive = true, prev = null, sentAt = 0;
    const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = r.width * d; cv.height = r.height * d; }, at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    const push = f => { if (!out.length && !f) return; x.send({ c: cut, y: out, f: f ? 1 : 0 }); out = []; sentAt = Date.now(); };
    function to(u, v) { // you can lift off and carry on, but only ever forwards
      const i = Math.floor((u - .06) / .88 * COLS); if (i <= last) { prev = [i, v]; return; } if (i > last + 5 && last >= 0 && !prev) return; if (last < 0 && i > 3) return; const a = prev && prev[0] >= last ? prev : [last, v]; for (let j = last + 1; j <= Math.min(COLS - 1, i); j++) { const q = i === a[0] ? 1 : (j - a[0]) / (i - a[0]), h = Math.max(0, Math.min(1, a[1] + (v - a[1]) * q)); mine[j] = h; out.push([j, Math.round(h * 1000) / 1000]); } last = Math.min(COLS - 1, i); prev = [i, v]; if (last % 4 === 0) x.buzz(8); if (last >= COLS - 1 && !fin) { fin = 1; push(1); x.buzz(60); head(); } else if (Date.now() - sentAt > 450) push(); }
    cv.addEventListener("pointerdown", e => { e.preventDefault(); if (!M0 || M0.ph !== "sew" || fin) return; down = true; prev = null; try { cv.setPointerCapture(e.pointerId); } catch (_) {} to(...at(e)); }); cv.addEventListener("pointermove", e => { if (down && !fin) (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(q => to(...at(q))); }); ["pointerup", "pointercancel"].forEach(n => cv.addEventListener(n, () => { down = false; push(); }));
    function head() { const M = M0; hd.textContent = M.ph === "show" ? `${M.got[x.seat]} out of 100` : fin ? "All sewn up" : last < 0 ? "Start at the needle" : "Keep to the line"; sub.textContent = `Wound ${M.cut + 1} of ${M.cuts}`; }
    function frame() { if (!alive) return; requestAnimationFrame(frame); if (!M0) return; if (!cv.width || cv.width < 10) size(); const w = cv.width, h = cv.height; flesh(c, 0, 0, w, h); wound(c, 0, 0, w, h, { seed: M0.seed, cut: M0.cut, y: [mine.map(v => Math.round((v || .001) * 1000))] }, 0, w / 380, true); if (M0.ph === "sew" && !fin) { const L = line(M0.seed, M0.cut), i = Math.max(0, last), nx = w * (.06 + .88 * (last < 0 ? 0 : (i + 1) / COLS)), ny = h * (last < 0 ? L(0) : mine[i] || .5); c.save(); c.translate(nx, ny); c.rotate(-.7); c.strokeStyle = "#f2f4f6"; c.lineWidth = w * .012; c.lineCap = "round"; c.beginPath(); c.moveTo(0, 0); c.lineTo(w * .13, 0); c.stroke(); c.restore(); if (last < 0) { c.beginPath(); c.arc(nx, ny, w * (.045 + Math.sin(Date.now() / 200) * .008), 0, 7); c.strokeStyle = "#efb94f"; c.lineWidth = w * .01; c.stroke(); } } }
    addEventListener("resize", size); size(); requestAnimationFrame(frame);
    return { draw(M) { M0 = M; if (M.cut !== cut) { cut = M.cut; mine = []; out = []; last = -1; fin = 0; down = false; prev = null; size(); } head(); }, end() { alive = false; removeEventListener("resize", size); } };
  },
});
function flesh(c, x, y, w, h) { const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, "#c4bd9a"); g.addColorStop(.5, "#a9a582"); g.addColorStop(1, "#7d7c62"); c.fillStyle = g; c.fillRect(x, y, w, h); c.fillStyle = "rgba(110,60,110,.16)"; c.beginPath(); c.ellipse(x + w * .7, y + h * .3, w * .22, h * .2, .4, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + w * .2, y + h * .75, w * .18, h * .15, -.3, 0, 7); c.fill(); }
// The wound, open where it hasn't been sewn yet, and the thread over it.
function wound(c, x, y, w, h, M, s, k, phone) {
  const L = line(M.seed, M.cut), P = u => [x + w * (.06 + .88 * u), y + h * L(u)], l = M.y[s] || [], open = h * .05, N = 48; let done = 0; while (l[done]) done++; const d0 = done / COLS;
  c.beginPath(); for (let i = 0; i <= N; i++) { const u = i / N, [a, b] = P(u), o = open * Math.sin(Math.PI * Math.min(1, u * 1.1 + .02)) * (u < d0 ? .25 : 1); i ? c.lineTo(a, b - o) : c.moveTo(a, b - o); } for (let i = N; i >= 0; i--) { const u = i / N, [a, b] = P(u), o = open * Math.sin(Math.PI * Math.min(1, u * 1.1 + .02)) * (u < d0 ? .25 : 1); c.lineTo(a, b + o); } c.closePath(); c.fillStyle = "#6d0910"; c.fill(); c.lineWidth = Math.max(1.5, 3 * k); c.strokeStyle = "#c2474d"; c.stroke();
  c.beginPath(); for (let i = 0; i <= N; i++) { const [a, b] = P(i / N); i ? c.lineTo(a, b) : c.moveTo(a, b); } c.lineWidth = Math.max(1, 1.5 * k); c.strokeStyle = "rgba(255,235,200,.55)"; c.setLineDash([6 * k, 7 * k]); c.stroke(); c.setLineDash([]);
  if (!done) return; c.strokeStyle = "#15100d"; c.lineCap = "round"; c.lineWidth = Math.max(1.5, 3 * k); c.beginPath(); for (let i = 0; i < done; i++) { const a = x + w * (.06 + .88 * (i + .5) / COLS), b = y + h * l[i] / 1000; i ? c.lineTo(a, b) : c.moveTo(a, b); } c.stroke(); c.lineWidth = Math.max(1.2, 2.4 * k); c.beginPath(); for (let i = 0; i < done; i += 2) { const a = x + w * (.06 + .88 * (i + .5) / COLS), b = y + h * l[i] / 1000; c.moveTo(a - 3 * k, b - h * .045); c.lineTo(a + 3 * k, b + h * .045); } c.stroke();
}
})();
