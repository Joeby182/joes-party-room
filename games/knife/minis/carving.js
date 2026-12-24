/* Carving, together. Miss Ledger wants so many ounces off the joint, and everybody has to cut an equal share of it. All the slices go on
 * one set of scales. Two joints out of three have to come out right. A finger where the knife should go, then up and down until it's through.
 *
 * WHAT GIVES NOBODY AWAY. The TV shows everybody's slice, but only the total weight. The rest is for the room to judge by eye. A big slice
 * could be a bad guess, and everybody is guessing. */
(function () {
"use strict";
const W = WillGames, TIME = 24000, SHOW = 9500, ROWS = 16, COLS = 60, CUTS = 3, NEED = 2;
// How far out the total may be. More slices average out, so a big table gets less room.
const slack = n => .2 / Math.sqrt(n);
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
const straight = {};
function place(J, f) { const l = straight[J.pic] = straight[J.pic] || Array.from({ length: 121 }, (_, i) => share(J, Array(ROWS).fill(i / 120))); let i = 1; while (i < 120 && l[i] < f) i++; return (i - 1 + (f - l[i - 1]) / Math.max(1e-6, l[i] - l[i - 1])) / 120; }
const whole = p => { let last = p.find(v => v != null); return last == null ? Array(ROWS).fill(0) : p.map(v => v == null ? last : last = v); };
const ounces = (J, p) => share(J, p) * J.oz;
function fresh(M, k) {
  const J = JOINTS[M.order[M.cut]]; M.ph = "cut"; M.t = 0; M.each = Math.round(J.oz * (.16 + k.rnd() * .2)); M.p = Array.from({ length: k.n }, () => Array(ROWS).fill(null)); M.fin = Array(k.n).fill(0);
  // An honest bot is out by a bit either way. A bot killer picks a side and overdoes it, though not by so much that it's plain, and not every time.
  M.plan = Array.from({ length: k.n }, (_, s) => { let off = (k.rnd() + k.rnd() - 1) * .5; if (k.foe(s) && k.chance(.8)) off = (k.chance(.5) ? 1 : -1) * (.24 + k.rnd() * .3) * Math.sqrt(k.n / 4); return { x: place(J, M.each / J.oz * (1 + off)), lean: (k.rnd() - .5) * .05, from: 1200 + k.rnd() * 2500, ms: 4500 + k.rnd() * 6000 }; });
}
const lab = v => (Math.round(v * 10) / 10).toString().replace(".0", "");
W.add({
  id: "carving", name: "Carving", kind: "hand", ms: CUTS * (TIME + SHOW) + 14000,
  how: ["Cut a slice each. Together they have to weigh what Miss Ledger asks for.", "Put your finger where you want the knife, then saw up and down. Get two joints right out of three."],
  begin(k) { const M = { n: k.n, cut: 0, order: k.shuffle([0, 1, 2]), log: [] }; fresh(M, k); return M; },
  tick(M, ms, k) {
    M.t += ms;
    if (M.ph === "cut") {
      for (let s = 0; s < k.n; s++) if (k.bot(s) && !M.fin[s]) { const b = M.plan[s], u = (M.t - b.from) / b.ms; for (let r = 0; r < Math.min(ROWS, Math.floor(u * ROWS)); r++) if (M.p[s][r] == null) M.p[s][r] = k.clamp(b.x + b.lean * (r / ROWS - .5) + (k.rnd() - .5) * .008, 0, 1); if (u >= 1) { M.fin[s] = M.t; k.changed(); } }
      if (M.t >= TIME || M.fin.every(Boolean)) {
        const j = M.order[M.cut], J = JOINTS[j], p = M.p.map(q => whole(q).map(v => Math.round(v * 1000) / 1000)), tot = p.reduce((t, q) => t + ounces(J, q), 0), want = M.each * k.n, off = (tot - want) / want; M.log.push({ j, p, want, tot: Math.round(tot * 10) / 10, ok: Math.abs(off) <= slack(k.n) ? 1 : 0 }); M.ph = "show"; M.t = 0; k.say("carved", {}); k.changed();
      }
    } else if (M.ph === "show") { if (M.t >= SHOW) { const good = M.log.filter(L => L.ok).length, bad = M.log.length - good; if (good >= NEED || bad > CUTS - NEED) { M.ph = "end"; M.t = 0; M.ok = good >= NEED ? 1 : 0; } else { M.cut++; fresh(M, k); } k.changed(); } }
    else if (M.t > 1200) M.done = 1;
  },
  // m.c: which joint. m.y: [row, place] pairs since the last message. m.f: all the way through.
  act(M, s, m, k) {
    if (M.ph !== "cut" || M.fin[s] || m.c !== M.cut || !Array.isArray(m.y) || m.y.length > ROWS * 2) return false; const was = M.p[s].every(v => v == null);
    m.y.forEach(q => { if (Array.isArray(q) && Number.isInteger(q[0]) && q[0] >= 0 && q[0] < ROWS && M.p[s][q[0]] == null && q[1] >= 0 && q[1] <= 1) M.p[s][q[0]] = +q[1]; });
    if (m.f && M.p[s].some(v => v != null)) { M.fin[s] = M.t; k.say("slice", { s }); k.changed(); } else if (was) k.changed();
  },
  over: M => !!M.done, won: M => !!M.ok,
  // While they cut, only how far through each knife is. Where it is would give the size away before the others have cut.
  pub: M => ({ ph: M.ph, t: M.t, cut: M.cut, cuts: CUTS, j: M.order[M.cut], each: M.each, want: M.each * M.n, left: M.ph === "cut" ? Math.max(0, TIME - M.t) : 0, at: M.p.map(p => p.filter(v => v != null).length), fin: M.fin.map(f => f ? 1 : 0), log: M.log, ok: M.ok }),
  priv: (M, s) => ({ p: M.ph === "cut" ? M.p[s].map(v => v == null ? null : Math.round(v * 1000) / 1000) : null }),
  // By eye, for the bots: whose slices were off, and whether that was the way that spoiled it.
  clues: E => E.at.map((_, s) => E.log.reduce((t, L) => { const each = L.want / E.at.length, off = (ounces(JOINTS[L.j], L.p[s]) - each) / each, way = Math.sign(L.tot - L.want); return t + (L.ok ? Math.abs(off) - .2 : off * way * 1.6 - .1); }, 0) * 1.3),
  // The end in words, for somebody playing alone on a phone.
  read: (E, name) => !E.log.length ? ["Nobody finished carving."] : E.log.map(L => `She wanted ${L.want}, and got ${Math.round(L.tot)}: ${name.map((x, s) => `${x} ${Math.round(ounces(JOINTS[L.j], L.p[s]))}`).join(", ")}.`),
  tv(who) {
    JOINTS.forEach(j => W.pic(j.pic)); W.pic("m-knife"); let shown = 0, was = ""; const saw = who.map(() => 0);
    // One slice, cut off its joint. The slice is what's to the left of the cut.
    const slice = (c, J, z, x0, y0, w, open) => { const h = w / J.r, pic = W.pic(J.pic); if (!pic) return; for (const side of [0, 1]) { c.save(); c.translate(side ? 0 : -open, 0); c.beginPath(); const e = side ? x0 + w + 9 : x0 - 9; c.moveTo(e, y0 - 9); for (let i = 0; i < ROWS; i++) c.lineTo(x0 + z[i] * w, y0 + (i ? i === ROWS - 1 ? 1.03 : (i + .5) / ROWS : -.03) * h); c.lineTo(e, y0 + h + 9); c.closePath(); c.clip(); if (side) c.globalAlpha = .28; c.drawImage(pic, x0, y0, w, h); c.restore(); } };
    const scales = (c, L, x, y, k) => { const off = (L.tot - L.want) / L.want, a = Math.max(-1, Math.min(1, off / .4)) * k; c.strokeStyle = "#c9a35a"; c.lineWidth = 6; c.beginPath(); c.moveTo(x - 130, y); c.lineTo(x + 130, y); c.stroke(); c.fillStyle = "rgba(143,224,74,.75)"; const s = slack(who.length) / .4 * 130; c.fillRect(x - s, y - 9, s * 2, 18); c.fillStyle = "#ff5a3c"; c.beginPath(); c.moveTo(x + a * 130, y - 4); c.lineTo(x + a * 130 - 13, y - 32); c.lineTo(x + a * 130 + 13, y - 32); c.fill(); };
    const verdict = L => L.ok ? "Just right" : `${lab(Math.abs(L.tot - L.want))} ounces too ${L.tot > L.want ? "much" : "little"}`;
    return function draw(c, M, dt) {
      const key = M.ph + M.cut, n = who.length; if (key !== was) { was = key; shown = M.t; } else shown += dt; W.cover(c, "m-carvery", 0, 0, 1600, 900); c.fillStyle = M.ph === "cut" ? "rgba(10,5,3,.28)" : "rgba(10,5,3,.7)"; c.fillRect(0, 0, 1600, 900);
      if (M.ph === "cut") {
        const J = JOINTS[M.j], w = 620, h = w / J.r, pic = W.pic(J.pic); W.text(c, `${M.want} ounces between you`, 800, 70, 70); W.text(c, `That’s ${M.each} each. The whole joint is ${J.oz}`, 800, 134, 36, "#efb94f"); W.text(c, Math.ceil(M.left / 1000), 1490, 78, 74, M.left < 6000 ? "#ff6b55" : "#efb94f"); W.text(c, `Joint ${M.cut + 1} of ${M.cuts}`, 1490, 134, 28, "#c9b48d");
        c.fillStyle = "rgba(0,0,0,.4)"; c.beginPath(); c.ellipse(800, 565, w * .48, 26, 0, 0, 7); c.fill(); if (pic) c.drawImage(pic, 800 - w / 2, 575 - h, w, h); const gap = Math.min(300, 1500 / n), kn = W.pic("m-knife");
        who.forEach((p, s) => { const x = 800 + (s - (n - 1) / 2) * gap, on = M.at[s] > 0 && !M.fin[s]; saw[s] += on ? dt : 0; W.panel(c, x - gap / 2 + 6, 640, gap - 12, 240); W.face(c, p, x - gap * .17, 725, Math.min(54, gap * .25)); if (kn && !M.fin[s]) c.drawImage(kn, x + gap * .17, 655 + (on ? Math.sin(saw[s] / 90) * 14 : 0), 17, 143); if (M.fin[s]) W.text(c, "✓", x + gap * .22, 725, 60, "#efb94f"); W.text(c, p.name, x, 815, 30, "#fff3dc", "center", undefined, gap - 24); c.fillStyle = "#2c1b10"; c.fillRect(x - gap / 2 + 20, 846, gap - 40, 12); c.fillStyle = "#a8131b"; c.fillRect(x - gap / 2 + 20, 846, (gap - 40) * (M.fin[s] ? 1 : M.at[s] / ROWS), 12); });
        return;
      }
      if (M.ph === "show") {
        const L = M.log[M.log.length - 1], J = JOINTS[L.j], cols = n > 4 ? Math.ceil(n / 2) : n, rows = Math.ceil(n / cols), gw = Math.min(380, 1540 / cols), gh = 560 / rows, open = Math.max(0, Math.min(1, (shown - 500) / 700)), done = shown > 2600, k = done ? 1 - Math.pow(1 - Math.min(1, (shown - 2600) / 900), 3) : 0;
        W.text(c, done ? verdict(L) : `She wants ${L.want} ounces`, 800, 60, 62, done ? L.ok ? "#8fe04a" : "#ff6b55" : "#fff3dc"); scales(c, L, 800, 150, k); if (done) W.text(c, `${lab(L.tot)} ounces. She wanted ${L.want}`, 1180, 146, 32, "#c9b48d");
        who.forEach((p, s) => { const r = Math.floor(s / cols), inRow = r === rows - 1 ? n - r * cols : cols, x = 800 + ((s % cols) - (inRow - 1) / 2) * gw, y = 205 + r * gh + (rows < 2 ? 40 : 0), H = rows < 2 ? 420 : gh - 14, w = Math.min(gw - 80, (H - 90) * J.r); W.panel(c, x - gw / 2 + 8, y, gw - 16, H); slice(c, J, L.p[s], x - w / 2 + 14, y + 16 + (H - 88 - w / J.r) / 2, w, open * 26); W.face(c, p, x - gw / 2 + 48, y + H - 36, 27); W.text(c, p.name, x - gw / 2 + 86, y + H - 35, 30, "#fff3dc", "left", undefined, gw - 120); });
        const good = M.log.filter(q => q.ok).length; W.text(c, `${good} right so far. You need ${NEED} out of ${M.cuts}`, 800, 835, 34, "#efb94f"); return;
      }
      // the end: every slice of the night, side by side
      const col = Math.min(170, 1130 / n), x0 = 440, L = M.log; if (!L.length) return W.text(c, "Nobody finished carving.", 800, 480, 48); const rh = Math.min(185, 540 / L.length), y1 = 262 + (540 - rh * L.length) / 2 * .6; who.forEach((p, s) => { const X = x0 + (s + .5) * col; W.face(c, p, X, 180, Math.min(40, col * .3)); W.text(c, p.name, X, 238, 27, "#fff3dc", "center", undefined, col - 10); });
      L.forEach((q, i) => { const y = y1 + i * rh, J = JOINTS[q.j]; W.panel(c, 40, y, x0 + n * col - 20, rh - 12); W.text(c, verdict(q), 62, y + rh * .34, 33, q.ok ? "#8fe04a" : "#ff6b55", "left", undefined, 360); W.text(c, `${lab(q.tot)} altogether. She wanted ${q.want}`, 62, y + rh * .6, 25, "#c9b48d", "left", undefined, 370); who.forEach((_, s) => { const w = Math.min(col - 26, (rh - 64) * J.r), X = x0 + (s + .5) * col; slice(c, J, q.p[s], X - w / 2 + 6, y + (rh - 46 - w / J.r) / 2, w, 9); W.text(c, `${Math.round(ounces(J, q.p[s]))} oz`, X, y + rh - 34, 27, "#fff3dc", "center"); }); });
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
    function head() { const M = M0; hd.textContent = M.ph !== "cut" ? "On the scales" : fin ? "Through" : `Cut ${M.each} ounces`; sub.textContent = M.ph !== "cut" ? "Watch the TV." : fin ? "Watch the TV." : deep ? "Keep it straight." : `It weighs ${J().oz} in all. Your slice is on the left.`; }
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
