/* Carving (steady hand). Miss Ledger asks for so many ounces, and everybody cuts a slice off the same joint: a finger where the
 * knife should go, then up and down until it's through. Drift while you saw and the slice comes out crooked. Three joints. */
(function () {
"use strict";
const W = WillGames, TIME = 22000, SHOW = 8500, ROWS = 16, COLS = 60, CUTS = 3;
// Each joint's picture, how wide it is for its height, its top and bottom edge in 60 columns, and what it weighs in ounces.
const edge = s => [...s].map(q => (q.charCodeAt(0) - 48) / 70);
const JOINTS = [
  ["m-joint1", 1.942, "IF><:976645433320211111212121234457689:9<=>?ADEFGHHHJKPPPONQ", "S\\eijmmnnoqsstuuuuuuttsttttttssrrponmmmljhfdcba```_^]YYYZZZV", 64],
  ["m-joint2", 2.571, "LEC<:777777543345322112321112331101232111235444457767768>APV", "Whlqqrsrqqrsssrrstuutsrsttutsrstuutsstuuuutsrtttsrrsttsrrpk_", 48],
  ["m-joint3", 2.732, "]TKFFE;973222334553312333361686399:;<@A??>?@AACEDBBBA@ABIKS\\", "gjprsrrstuuutsqpqstssstssrpqrsssrrrrqonopqqqponnpqsstutqojgh", 56]].map(([pic, r, t, b, oz]) => ({ pic, r, t: edge(t), b: edge(b), oz }));
const along = (p, v) => { const i = Math.max(0, Math.min(ROWS - 1, v * ROWS - .5)), a = Math.floor(i), b = Math.min(ROWS - 1, a + 1); return p[a] + (p[b] - p[a]) * (i - a); };
// How much of the joint is to the left of a cut, 0 to 1.
function share(J, p) { let all = 0, cut = 0; for (let i = 0; i < COLS; i++) for (let r = 0; r < 28; r++) { const v = (r + .5) / 28; if (v < J.t[i] || v > J.b[i]) continue; all++; const d = along(p, v) * COLS - i; cut += d >= 1 ? 1 : d > 0 ? d : 0; } return cut / all; }
// Where a straight cut would have to go for that much.
function place(J, f) { let a = 0, b = 1; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (share(J, Array(ROWS).fill(m)) < f) a = m; else b = m; } return (a + b) / 2; }
const whole = p => { let last = p.find(v => v != null); return last == null ? Array(ROWS).fill(0) : p.map(v => v == null ? last : last = v); };
function fresh(M, k) { const J = JOINTS[M.order[M.cut]]; M.ph = "cut"; M.t = 0; M.want = Math.round(J.oz * (.14 + k.rnd() * .28)); M.p = Array.from({ length: k.n }, () => Array(ROWS).fill(null)); M.fin = Array(k.n).fill(0); M.res = null;
  M.plan = Array.from({ length: k.n }, () => { const off = (k.rnd() + k.rnd() - 1) * .34; return { x: place(J, M.want / J.oz * (1 + off)), lean: (k.rnd() - .5) * .05, from: 1200 + k.rnd() * 2500, ms: 4500 + k.rnd() * 6000 }; }); }
W.add({
  id: "carving", name: "Carving", kind: "hand", ms: CUTS * (TIME + SHOW) + 6000,
  how: ["Cut a slice as close as you can to the weight Miss Ledger asks for.", "Put your finger where you want the knife, then saw up and down."],
  begin(k) { const M = { n: k.n, cut: 0, order: [k.ri(0, 1)], pts: Array(k.n).fill(0), err: Array(k.n).fill(0) }; M.order.push(1 - M.order[0], 2); fresh(M, k); return M; },
  tick(M, ms, k) {
    M.t += ms;
    if (M.ph === "cut") {
      for (let s = 0; s < k.n; s++) if (k.bot(s) && !M.fin[s]) { const b = M.plan[s], u = (M.t - b.from) / b.ms; for (let r = 0; r < Math.min(ROWS, Math.floor(u * ROWS)); r++) if (M.p[s][r] == null) M.p[s][r] = k.clamp(b.x + b.lean * (r / ROWS - .5) + (k.rnd() - .5) * .008, 0, 1); if (u >= 1) { M.fin[s] = M.t; k.changed(); } }
      if (M.t >= TIME || M.fin.every(Boolean)) {
        const J = JOINTS[M.order[M.cut]]; M.res = M.p.map((p, s) => { const none = p.every(v => v == null), oz = none ? 0 : Math.round(share(J, whole(p)) * J.oz * 10) / 10, off = Math.abs(oz - M.want) / M.want, pts = none ? 0 : Math.max(0, 100 - off * 125); M.pts[s] += pts; M.err[s] += Math.min(2, off); return { oz, pts: Math.round(pts) }; });
        M.p = M.p.map(whole); M.ph = "show"; M.t = 0; k.say("carved"); k.changed();
      }
    } else if (M.t >= SHOW) { if (++M.cut >= CUTS) { M.cut = CUTS - 1; M.done = 1; } else fresh(M, k); k.changed(); }
  },
  // m.c: which joint. m.y: [row, place] pairs since the last message. m.f: all the way through.
  act(M, s, m, k) {
    if (M.ph !== "cut" || M.fin[s] || m.c !== M.cut || !Array.isArray(m.y) || m.y.length > ROWS * 2) return false; const was = M.p[s].every(v => v == null);
    m.y.forEach(q => { if (Array.isArray(q) && Number.isInteger(q[0]) && q[0] >= 0 && q[0] < ROWS && M.p[s][q[0]] == null && q[1] >= 0 && q[1] <= 1) M.p[s][q[0]] = +q[1]; });
    if (m.f && M.p[s].some(v => v != null)) { M.fin[s] = M.t; k.say("slice", { s }); k.changed(); } else if (was) k.changed();
  },
  over: M => !!M.done,
  scores: M => M.pts.map((p, s) => p - M.err[s] * .01),
  score: (M, s) => `${Math.round(M.pts[s] / CUTS)} out of 100`,
  // Until everybody has cut, only how far through each knife is. Where it is would give the size away.
  pub: M => ({ ph: M.ph, t: M.t, cut: M.cut, cuts: CUTS, j: M.order[M.cut], want: M.want, left: M.ph === "cut" ? Math.max(0, TIME - M.t) : 0, at: M.p.map(p => p.filter(v => v != null).length), fin: M.fin.map(f => f ? 1 : 0), pts: M.pts.map(Math.round), res: M.res, p: M.res ? M.p.map(p => p.map(v => Math.round(v * 1000) / 1000)) : null }),
  priv: (M, s) => ({ p: M.ph === "cut" ? M.p[s].map(v => v == null ? null : Math.round(v * 1000) / 1000) : null }),
  tv(who) {
    JOINTS.forEach(j => W.pic(j.pic)); W.pic("m-knife");
    let shown = 0, was = ""; const seen = who.map(() => 0), saw = who.map(() => 0);
    return function draw(c, M, dt) {
      const key = M.ph + M.cut, J = JOINTS[M.j]; if (key !== was) { was = key; shown = M.t; } else shown += dt; W.cover(c, "m-carvery", 0, 0, 1600, 900); c.fillStyle = M.ph === "show" ? "rgba(10,5,3,.62)" : "rgba(10,5,3,.28)"; c.fillRect(0, 0, 1600, 900);
      if (M.ph === "cut") {
        W.text(c, `${M.want} ounces, please`, 800, 78, 74); W.text(c, `The whole joint is ${J.oz} ounces`, 800, 142, 34, "#c9b48d"); W.text(c, Math.ceil(M.left / 1000), 1490, 85, 74, M.left < 6000 ? "#ff6b55" : "#efb94f");
        const w = 620, h = w / J.r, pic = W.pic(J.pic); c.fillStyle = "rgba(0,0,0,.4)"; c.beginPath(); c.ellipse(800, 565, w * .48, 26, 0, 0, 7); c.fill(); if (pic) c.drawImage(pic, 800 - w / 2, 575 - h, w, h);
        const gap = Math.min(300, 1500 / who.length), kn = W.pic("m-knife");
        who.forEach((p, s) => { const x = 800 + (s - (who.length - 1) / 2) * gap, on = M.at[s] > 0 && !M.fin[s]; if (M.at[s] !== seen[s]) { seen[s] = M.at[s]; } saw[s] += on ? dt : 0; W.panel(c, x - gap / 2 + 6, 640, gap - 12, 240); W.face(c, p, x - gap * .17, 725, Math.min(54, gap * .25)); if (kn && !M.fin[s]) { const y = 655 + (on ? Math.sin(saw[s] / 90) * 14 : 0); c.drawImage(kn, x + gap * .17, y, 17, 143); } if (M.fin[s]) W.text(c, "✓", x + gap * .22, 725, 60, "#efb94f"); W.text(c, p.name, x, 815, 30, "#fff3dc", "center", undefined, gap - 24); c.fillStyle = "#2c1b10"; c.fillRect(x - gap / 2 + 20, 846, gap - 40, 12); c.fillStyle = "#a8131b"; c.fillRect(x - gap / 2 + 20, 846, (gap - 40) * (M.fin[s] ? 1 : M.at[s] / ROWS), 12); });
        return;
      }
      W.text(c, `She asked for ${M.want} ounces`, 800, 66, 58); const n = who.length, cols = n > 4 ? Math.ceil(n / 2) : n > 3 ? 2 : n, rows = Math.ceil(n / cols), gw = Math.min(640, 1540 / cols), gh = 770 / rows, best = Math.max(...M.res.map(r => r.pts));
      who.forEach((p, s) => {
        const r = Math.floor(s / cols), inRow = r === rows - 1 ? n - r * cols : cols, x = 800 + ((s % cols) - (inRow - 1) / 2) * gw, y = 115 + r * gh, open = Math.max(0, Math.min(1, (shown - 700 - s * 180) / 600)), w = Math.min(gw - 90, (gh - 150) * J.r), h = w / J.r, x0 = x - w / 2, y0 = y + 14 + (gh - 140 - h) / 2, pic = W.pic(J.pic), z = M.p[s], done = shown > 1500 + s * 180, top = done && M.res[s].pts === best && best > 0;
        W.panel(c, x - gw / 2 + 8, y, gw - 16, gh - 14, undefined, top ? "#efb94f" : undefined);
        if (pic) for (const side of [0, 1]) { c.save(); c.translate(side ? open * 10 : -open * 20, side ? 0 : open * 6); c.beginPath(); const e = side ? x0 + w + 9 : x0 - 9; c.moveTo(e, y0 - 9); for (let i = 0; i < ROWS; i++) { const a = x0 + z[i] * w, b = y0 + (i ? i === ROWS - 1 ? 1.03 : (i + .5) / ROWS : -.03) * h; c.lineTo(a, b); } c.lineTo(e, y0 + h + 9); c.closePath(); c.clip(); if (side) c.globalAlpha = 1 - open * .5; c.drawImage(pic, x0, y0, w, h); c.restore(); }
        W.face(c, p, x - gw / 2 + 52, y + gh - 66, 34); W.text(c, p.name, x - gw / 2 + 96, y + gh - 80, 30, "#fff3dc", "left", undefined, gw - 260); W.text(c, done ? M.res[s].oz ? `${M.res[s].oz} oz` : "Never cut" : "…", x - gw / 2 + 96, y + gh - 46, 30, "#c9b48d", "left"); if (done) W.text(c, M.res[s].pts, x + gw / 2 - 30, y + gh - 64, 52, top ? "#efb94f" : "#fff3dc", "right");
      });
    };
  },
  phone(el, x) {
    el.innerHTML = '<div class="cv"><style>#twMini .cv canvas{flex:1;width:100%;min-height:0;touch-action:none}#twMini .cv .sub{min-height:1.3em}</style><p class="hd"></p><canvas></canvas><p class="sub"></p></div>'; const cv = el.querySelector("canvas"), c = cv.getContext("2d"), hd = el.querySelector(".hd"), sub = el.querySelector(".sub"); JOINTS.forEach(j => W.pic(j.pic)); W.pic("m-knife"); // fetched before the first cut, so no joint turns up late
    let M0 = null, cut = -1, p = [], out = [], deep = 0, at = .3, grab = null, py = 0, fin = 0, alive = true, sentAt = 0, moved = 0, dir = 0;
    const size = () => { const r = Math.min(2, devicePixelRatio || 1), b = cv.getBoundingClientRect(); cv.width = Math.round(b.width * r); cv.height = Math.round(b.height * r); }, J = () => JOINTS[M0.j], box = () => { const w = cv.width * .94, h = Math.min(w / J().r, cv.height * .62), ww = h * J().r; return [(cv.width - ww) / 2, cv.height * .53 - h / 2, ww, h]; };
    const spot = e => { const b = cv.getBoundingClientRect(), q = box(); return [((e.clientX - b.left) / b.width * cv.width - q[0]) / q[2], ((e.clientY - b.top) / b.height * cv.height - q[1]) / q[3]]; };
    const push = f => { if (!out.length && !f) return; x.send({ c: cut, y: out, f: f ? 1 : 0 }); out = []; sentAt = Date.now(); };
    cv.addEventListener("pointerdown", e => { e.preventDefault(); if (!M0 || M0.ph !== "cut" || fin) return; try { cv.setPointerCapture(e.pointerId); } catch (_) {} const [a, b] = spot(e); if (!deep) at = Math.max(.01, Math.min(.99, a)); grab = a - at; py = b; moved = 0; });
    cv.addEventListener("pointermove", e => { if (grab == null || fin) return; (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(q => {
      const [a, b] = spot(q), d = b - py; py = b; at = Math.max(.01, Math.min(.99, a - grab)); moved += Math.abs(d); if (!deep && moved < .12) return; const was = deep, way = Math.sign(d); if (way && way !== dir) { dir = way; x.buzz(9); }
      deep = Math.min(1, deep + Math.min(.05, Math.abs(d) * .16) + (was ? 0 : .001)); for (let r = Math.floor(was * ROWS); r < Math.min(ROWS, Math.ceil(deep * ROWS)); r++) if (p[r] == null) { p[r] = at; out.push([r, Math.round(at * 1000) / 1000]); }
      if (deep >= 1 && !fin) { fin = 1; grab = null; push(1); x.buzz(60); head(); } else if (Date.now() - sentAt > 450) push(); }); });
    ["pointerup", "pointercancel"].forEach(n => cv.addEventListener(n, () => { grab = null; push(); }));
    function head() { const M = M0, r = M.res && M.res[x.seat]; hd.textContent = r ? r.oz ? `${r.oz} ounces` : "You never cut it" : fin ? "Through" : `Cut ${M.want} ounces`; sub.textContent = r ? `She wanted ${M.want}. ${r.pts} points.` : fin ? "Watch the TV." : deep ? "Keep it straight." : `It weighs ${J().oz} in all. Your slice is on the left.`; }
    function frame() {
      if (!alive) return; requestAnimationFrame(frame); if (!M0) return; if (cv.width < 10) size(); const w = cv.width, h = cv.height, [bx, by, bw, bh] = box(), pic = W.pic(J().pic), kn = W.pic("m-knife"), s = w / 380; c.clearRect(0, 0, w, h); if (pic) c.drawImage(pic, bx, by, bw, bh); if (M0.ph !== "cut" && !deep) return; const X = bx + at * bw, Y = by + deep * bh;
      c.lineCap = "round"; if (deep) { c.beginPath(); p.forEach((v, r) => { const a = bx + v * bw, b = by + (r + .5) / ROWS * bh; r ? c.lineTo(a, b) : (c.moveTo(a, by), c.lineTo(a, b)); }); c.lineTo(X, Y); c.strokeStyle = "#1c0604"; c.lineWidth = 6 * s; c.stroke(); c.strokeStyle = "#c2272d"; c.lineWidth = 2 * s; c.stroke(); }
      if (!fin && M0.ph === "cut") { c.beginPath(); c.moveTo(X, by - 22 * s); c.lineTo(X, by + bh + 22 * s); c.setLineDash([5 * s, 7 * s]); c.strokeStyle = "rgba(255,243,215,.75)"; c.lineWidth = 2 * s; c.stroke(); c.setLineDash([]); const kh = Math.min(by * .95, h * .36), kw = kh * 76 / 640, bob = grab != null && deep ? (py % 1) * 20 * s : 0; if (kn) c.drawImage(kn, X - kw * .35, Math.max(-kh * .5, Y - kh * .98 + bob), kw, kh); }
    }
    addEventListener("resize", size); size(); requestAnimationFrame(frame);
    return { draw(M, P) { M0 = M; if (M.cut !== cut) { cut = M.cut; p = []; out = []; deep = 0; fin = 0; grab = null; at = .3; if (P && P.p && P.p[0] != null) { p = P.p.filter(v => v != null); deep = p.length / ROWS; at = p[p.length - 1]; } } if (M.ph === "cut" && M.fin[x.seat]) fin = 1; head(); }, end() { alive = false; removeEventListener("resize", size); } };
  },
});
})();
