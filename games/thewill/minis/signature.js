/* The Signature (steady hand). Mortimer's signature shows on every phone for three seconds, and then everybody forges it from
 * memory. Three signatures, each fussier than the last. The TV keeps the real one and the forgeries back until all are finished. */
(function () {
"use strict";
const W = WillGames, READY = 1500, LOOK = 3000, SLACK = 500, WRITE = 24000, SHOW = 9000, ROUNDS = 3, WIDE = 2.1, MOST = 260;
// Pieces of joined-up scrawl. Each is a list of points: across (0 to 1 of its own width) and down (0 top, 1 bottom of the paper).
const BITS = [
  [.55, [[.3, .5], [.75, .16], [.6, .06], [.4, .2], [.45, .5], [.7, .66], [1, .6]]],                                 // a tall loop
  [.6, [[.3, .5], [.6, .46], [.62, .62], [.55, .92], [.3, .95], [.35, .76], [.7, .62], [1, .56]]],                    // a loop below the line
  [1, [[.1, .5], [.22, .44], [.3, .62], [.42, .46], [.52, .62], [.64, .46], [.74, .62], [.88, .5], [1, .6]]],         // wavy
  [.7, [[.2, .44], [.45, .42], [.7, .5], [.6, .64], [.35, .64], [.3, .5], [.6, .44], [1, .58]]],                      // round
  [.75, [[.2, .3], [.35, .12], [.5, .3], [.5, .64], [.7, .5], [.85, .62], [1, .58]]],                                 // a hook and a bump
  [.5, [[.3, .26], [.4, .2], [.45, .66], [.7, .64], [1, .58]]],                                                       // a spike
];
const ENDS = [r => [[.12, .82], [.5, .78 + r() * .05], [.92, .74], [.6, .88], [.3, .92]], r => [[.3, .84], [.62, .8], [.95, .7]], r => [[.42, .3], [.6, .27 + r() * .06], [.86, .2]], r => [[.2, .8], [.45, .9], [.7, .76], [.95, .86]]];
function smooth(p, step) { // a curve through the points, then even steps along it
  const out = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let j = 0; j < 12; j++) { const t = j / 12, q = n => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t); out.push([q(0), q(1)]); } } out.push(p[p.length - 1]);
  return even(out, step);
}
const gap = (a, b) => Math.hypot((a[0] - b[0]) * WIDE, a[1] - b[1]);
function even(p, step) { const o = [p[0]]; let left = step; for (let i = 1; i < p.length; i++) { let a = p[i - 1]; const b = p[i]; let d = gap(a, b); while (d >= left && d > 0) { const u = left / d; a = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; o.push(a); d = gap(a, b); left = step; } left -= d; } return o; }
// The real thing: a big M, some scrawl, and a flourish. The same everywhere from the seed.
function real(seed, round) {
  const r = W.random(seed + round * 101), n = 3 + (round > 1 ? 1 : 0), l = [[.05, .68], [.08, .3], [.11, .16 + r() * .08], [.14, .5], [.165, .62], [.2, .3], [.225, .16 + r() * .1], [.25, .5], [.28, .64]]; let last = -1, x = .28; const bits = []; for (let i = 0; i < n; i++) { let b; do b = Math.floor(r() * BITS.length); while (b === last); last = b; bits.push(BITS[b]); }
  const wide = bits.reduce((a, b) => a + b[0], 0), room = Math.min(.6, wide * .24); bits.forEach(([w, p]) => { const q = w / wide * room, k = .9 + r() * .2; p.forEach(([a, b]) => l.push([x + a * q, .58 + (b - .58) * k])); x += q; }); l.push([Math.min(.97, x + .06), .5 + r() * .1]);
  const o = [smooth(l, .03)]; if (round) o.push(smooth(ENDS[Math.floor(r() * ENDS.length)](r).map(([a, b]) => [.05 + a * (x + .02), b]), .03)); if (round > 1) { const a = .4 + r() * .4; o.push(smooth([[a, .06], [a + .015, .09], [a + .02, .13]], .03)); } return o;
}
const flat = l => l.flat(), len = l => l.reduce((t, p) => t + p.reduce((a, q, i) => a + (i ? gap(p[i - 1], q) : 0), 0), 0);
function middle(p) { const n = p.length, x = p.reduce((a, q) => a + q[0], 0) / n, y = p.reduce((a, q) => a + q[1], 0) / n; return [x, y, Math.sqrt(p.reduce((a, q) => a + ((q[0] - x) * WIDE) ** 2 + (q[1] - y) ** 2, 0) / n)]; }
const few = p => Array.from({ length: 60 }, (_, i) => p[Math.round(i * (p.length - 1) / 59)]);
// How closely one line keeps to another when they're followed in the order they were written, give or take some dawdling.
function follow(a, b) { const n = a.length, w = 12; let was = Array(n + 1).fill(1e9), at; was[0] = 0; for (let i = 1; i <= n; i++) { at = Array(n + 1).fill(1e9); for (let j = Math.max(1, i - w); j <= Math.min(n, i + w); j++) at[j] = Math.min(.5, gap(a[i - 1], b[j - 1])) + Math.min(was[j - 1], was[j], at[j - 1]); was = at; } return was[n] / n; }
// How good a forgery is: 0 to 100. Its place on the paper doesn't matter, nor its size within reason. Leaving bits out and adding bits both cost.
function mark(seed, round, ink) {
  const T = real(seed, round), t = flat(T), raw = ink.filter(p => p.length), f = flat(raw.map(p => p.length > 1 ? even(p, .03) : p)); if (f.length < 6) return 0; const big = l => l.reduce((u, p) => len([p]) > len([u]) ? p : u), a = middle(even(big(T), .03)), b = middle(even(big(raw), .03)), s = Math.max(.7, Math.min(1.4, a[2] / (b[2] || .01))), put = q => [a[0] + (q[0] - b[0]) * s, a[1] + (q[1] - b[1]) * s], g = f.map(put);
  const near = (p, l) => p.reduce((u, q) => { let m = 9; for (const z of l) { const d = gap(q, z); if (d < m) m = d; } return u + Math.min(.4, m); }, 0) / p.length, d = near(t, g) * .55 + near(g, t) * .45, ratio = len(raw) * s / len(T), extra = Math.max(0, Math.abs(Math.log(ratio || .01)) - .2) * 30;
  return Math.max(0, Math.min(100, 111 - d * 540 - Math.min(.25, follow(few(t), few(g)), .03 + follow(few(big(T)), few(big(raw).map(put)))) * 440 - extra));
}
function fresh(M, k) { M.ph = "look"; M.t = 0; M.ink = Array.from({ length: k.n }, () => []); M.fin = Array(k.n).fill(0); M.got = M.out = null; M.plan = Array.from({ length: k.n }, () => [READY + 5000 + k.rnd() * 9000, .018 + k.rnd() * .05, k.rnd() * 9]); }
W.add({
  id: "signature", name: "The Signature", kind: "hand", ms: ROUNDS * (READY + LOOK + SLACK + WRITE + SHOW) + 4000,
  how: ["Mortimer’s signature shows on your phone for three seconds.", "Then it’s gone, and you forge it from memory."],
  begin(k) { const M = { n: k.n, seed: k.ri(1, 1e9), round: 0, pts: Array(k.n).fill(0) }; fresh(M, k); return M; },
  tick(M, ms, k) {
    M.t += ms;
    if (M.ph === "look") { if (M.t >= READY + LOOK + SLACK) { M.ph = "write"; M.t = 0; k.changed(); } }
    else if (M.ph === "write") {
      for (let s = 0; s < k.n; s++) if (k.bot(s) && !M.fin[s] && M.t > M.plan[s][0]) { const [, bad, p] = M.plan[s]; M.ink[s] = real(M.seed, M.round).map((l, j) => l.map(([a, b], i) => [a + Math.sin(i * .21 + p + j) * bad * .7 + Math.sin(i * .07 + p * 2) * bad, b + Math.cos(i * .17 + p * 3) * bad * 1.4 + (k.rnd() - .5) * .008])); M.fin[s] = M.t; k.changed(); }
      if (M.t >= WRITE || M.fin.every(Boolean)) { M.got = M.ink.map(l => mark(M.seed, M.round, l)); M.got.forEach((g, s) => { M.pts[s] += g; }); M.out = M.ink.map(l => pack(l.map(p => p.length > 3 ? even(p, .055).concat([p[p.length - 1]]) : p))); M.ink = []; M.ph = "show"; M.t = 0; k.say("signed"); k.changed(); }
    } else if (M.t >= SHOW) { if (++M.round >= ROUNDS) { M.round = ROUNDS - 1; M.done = 1; } else fresh(M, k); k.changed(); }
  },
  // m.r: which signature. m.y: every stroke so far, each a list of whole numbers: across, down, across, down, out of 1000. m.f: finished.
  act(M, s, m, k) {
    if (M.ph !== "write" || M.fin[s] || m.r !== M.round || !Array.isArray(m.y) || m.y.length > 60) return false; let n = 0; const ink = []; for (const l of m.y) { if (!Array.isArray(l) || l.length % 2 || (n += l.length / 2) > MOST * 1.5 || !l.every(v => Number.isFinite(v) && v >= 0 && v <= 1000)) return false; const o = []; for (let i = 0; i < l.length; i += 2) o.push([l[i] / 1000, l[i + 1] / 1000]); if (o.length) ink.push(o); }
    M.ink[s] = ink; if (m.f && ink.length) { M.fin[s] = M.t; k.say("scratch", { s }); k.changed(); }
  },
  over: M => !!M.done,
  scores: M => M.pts.slice(), score: (M, s) => `${Math.round(M.pts[s] / ROUNDS)} out of 100`,
  pub: M => ({ ph: M.ph, t: M.t, round: M.round, rounds: ROUNDS, left: M.ph === "write" ? Math.max(0, WRITE - M.t) : 0, fin: M.fin.map(f => f ? 1 : 0), got: M.got && M.got.map(Math.round), pts: M.pts.map(Math.round), seed: M.ph === "show" ? M.seed : 0, ink: M.ph === "show" ? M.out : null }),
  priv: (M, s) => ({ seed: M.ph === "look" ? M.seed : 0, ink: M.ph === "write" && !M.fin[s] && M.ink[s].length ? pack(M.ink[s]) : null }),
  tv(who) {
    let shown = 0, was = "", on = 0;
    // A scrap of the parchment in the painting, with something written on it.
    const paper = (c, x, y, w, h) => { const p = W.pic("m-desk"); c.fillStyle = "rgba(0,0,0,.45)"; c.fillRect(x + 6, y + 8, w, h); if (p) c.drawImage(p, 520, 110, 560, 560 * h / w > 690 ? 690 : 560 * h / w, x, y, w, h); else { c.fillStyle = "#dcc695"; c.fillRect(x, y, w, h); } };
    return function draw(c, M, dt) {
      const key = M.ph + M.round, n = who.length; if (key !== was) { was = key; shown = M.t; } else shown += dt; on += dt; W.cover(c, "m-desk", 0, 0, 1600, 900); c.fillStyle = "rgba(10,5,3,.74)"; c.fillRect(0, 0, 1600, 900);
      if (M.ph !== "show") {
        W.text(c, M.ph === "look" ? "Look at your phone" : "Now forge it", 800, 92, 72); W.text(c, M.ph === "look" ? "You get three seconds." : `Signature ${M.round + 1} of ${M.rounds}`, 800, 160, 34, "#c9b48d"); if (M.left) W.text(c, Math.ceil(M.left / 1000), 1480, 100, 76, M.left < 6000 ? "#ff6b55" : "#efb94f");
        const cols = n > 4 ? Math.ceil(n / 2) : n, rows = Math.ceil(n / cols), gw = Math.min(400, 1540 / cols), gh = 670 / rows, pen = W.pic("m-pen");
        who.forEach((p, s) => { const r = Math.floor(s / cols), inRow = r === rows - 1 ? n - r * cols : cols, x = 800 + ((s % cols) - (inRow - 1) / 2) * gw, y = 212 + r * gh + (rows === 1 ? 110 : 0), w = gw - 46, h = Math.min(gh - 96, w * .62), busy = M.ph === "write" && !M.fin[s]; paper(c, x - w / 2, y, w, h); if (M.fin[s]) W.text(c, "Signed", x, y + h / 2, 46, "#7a0d12"); if (pen && busy) { const q = h * 1.15, u = (on / 2600 + s * .37) % 1; c.drawImage(pen, x - w * .42 + u * w * .5 + Math.sin(on / 70 + s) * 4, y + h * .72 - q * .886 + Math.sin(on / 90 + s * 2) * h * .12, q, q * 372 / 420); } W.face(c, p, x - w / 2 + 28, y + h + 38, 28); W.text(c, p.name, x - w / 2 + 68, y + h + 39, 32, "#fff3dc", "left", undefined, w - 76); }); return;
      }
      W.text(c, "The real one", 800, 40, 32, "#c9b48d"); paper(c, 540, 66, 520, 248); scrawl(c, real(M.seed, M.round), 540, 66, 520, 248, 5, "#1a1a3a"); const cols = n > 4 ? Math.ceil(n / 2) : n, rows = Math.ceil(n / cols), gw = Math.min(420, 1560 / cols), w = Math.min(gw - 24, ((540 / rows) - 74) * WIDE), h = w / WIDE, best = Math.max(...M.got);
      who.forEach((p, s) => { const r = Math.floor(s / cols), inRow = r === rows - 1 ? n - r * cols : cols, x = 800 + ((s % cols) - (inRow - 1) / 2) * gw, y = 336 + r * (560 / rows) + (rows === 1 ? 90 : 0), open = shown > 900 + s * 260, top = open && M.got[s] === best && best > 0; paper(c, x - w / 2, y, w, h); if (open) scrawl(c, M.ink[s].map(unpack), x - w / 2, y, w, h, 3.5, "#1a1a3a"); if (top) { c.strokeStyle = "#efb94f"; c.lineWidth = 5; c.strokeRect(x - w / 2, y, w, h); } W.face(c, p, x - w / 2 + 26, y + h + 33, 25); W.text(c, p.name, x - w / 2 + 60, y + h + 34, 29, "#fff3dc", "left", undefined, w - 130); W.text(c, open ? M.got[s] : "", x + w / 2 - 6, y + h + 34, 44, top ? "#efb94f" : "#fff3dc", "right"); });
    };
  },
  phone(el, x) {
    el.innerHTML = `<div class="sg"><style>#twMini .sg canvas{width:100%;aspect-ratio:${WIDE};max-height:min(58vh,calc(100vh - 190px));margin-top:auto;touch-action:none;background:linear-gradient(#efe0bb,#d3bb87);border-radius:5px;box-shadow:0 6px 22px #000}#twMini .sg .r2{display:grid;grid-template-columns:1fr 1.5fr;gap:10px;margin:4px 0 auto}#twMini .sg button{font-size:27px;min-height:64px;touch-action:manipulation}#twMini .sg .ok{background:#a8131b;border-color:#e0563f}#twMini .sg button:disabled{opacity:.35}@media(max-height:420px){#twMini .sg button{font-size:23px;min-height:48px}#twMini .sg .sub{min-height:1.2em}#twMini .sg{gap:6px}}</style><p class="hd"></p><canvas></canvas><p class="sub"></p><div class="r2"><button type="button" class="no">Rub out</button><button type="button" class="ok">Finished</button></div></div>`;
    const cv = el.querySelector("canvas"), c = cv.getContext("2d"), hd = el.querySelector(".hd"), sub = el.querySelector(".sub"), row = el.querySelector(".r2"), no = el.querySelector(".no"), ok = el.querySelector(".ok"); let M0 = null, key = "", ink = [], now = null, fin = 0, seed = 0, t0 = 0, alive = true, sentAt = 0, timer = 0, open = "";
    const size = () => { const r = Math.min(2, devicePixelRatio || 1), b = cv.getBoundingClientRect(); cv.width = Math.round(b.width * r); cv.height = Math.round(b.height * r); paint(); }, count = () => ink.reduce((a, l) => a + l.length, 0), send = f => { sentAt = Date.now(); x.send({ r: M0.round, y: pack(ink), f: f ? 1 : 0 }); };
    const spot = e => { const b = cv.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)), Math.max(0, Math.min(1, (e.clientY - b.top) / b.height))]; }, can = () => M0 && M0.ph === "write" && !fin;
    cv.addEventListener("pointerdown", e => { e.preventDefault(); if (!can() || count() >= MOST || ink.length >= 40) return; try { cv.setPointerCapture(e.pointerId); } catch (_) {} now = [spot(e)]; ink.push(now); paint(); head(); });
    cv.addEventListener("pointermove", e => { if (!now || !can()) return; (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(q => { const p = spot(q); if (gap(p, now[now.length - 1]) > .022 && count() < MOST) now.push(p); }); paint(); });
    ["pointerup", "pointercancel"].forEach(n => cv.addEventListener(n, () => { if (now && can()) send(); now = null; }));
    no.onclick = () => { if (!can()) return; ink = []; now = null; send(); paint(); head(); }; ok.onclick = () => { if (!can() || !ink.length) return; fin = 1; send(1); x.buzz(50); head(); };
    const looking = () => M0.ph === "look" ? Date.now() - t0 < READY ? "ready" : Date.now() - t0 < READY + LOOK ? "look" : "gone" : "";
    function paint() { if (!M0 || !cv.width) return; const w = cv.width, h = cv.height; c.clearRect(0, 0, w, h); const l = looking(); if (l === "look" && seed) scrawl(c, real(seed, M0.round), 0, 0, w, h, w / 100, "#1a1a3a"); else if (M0.ph === "show") { c.globalAlpha = .4; scrawl(c, real(M0.seed, M0.round), 0, 0, w, h, w / 80, "#a8131b"); c.globalAlpha = 1; scrawl(c, M0.ink[x.seat].map(unpack), 0, 0, w, h, w / 120, "#1a1a3a"); } else if (M0.ph === "write") scrawl(c, ink, 0, 0, w, h, w / 100, "#1a1a3a"); }
    function head() { const l = looking(); hd.textContent = l ? { ready: "Get ready…", look: "Remember this", gone: "It’s gone" }[l] : M0.ph === "show" ? `${M0.got[x.seat]} out of 100` : fin ? "Signed" : "Now forge it"; sub.textContent = l ? `Signature ${M0.round + 1} of ${M0.rounds}` : M0.ph === "show" ? "The real one is in red." : fin ? "Look innocent." : "Same shape, same loops."; row.style.visibility = can() ? "" : "hidden"; no.disabled = ok.disabled = !ink.length; }
    timer = setInterval(() => { if (!M0) return; const l = looking(); if (l !== open) { open = l; if (l === "look") x.buzz(40); paint(); head(); } if (now && can() && Date.now() - sentAt > 1500) send(); }, 40); addEventListener("resize", size); requestAnimationFrame(() => alive && size());
    return { draw(M, P) { M0 = M; const k = M.ph + M.round; if (P && P.seed) seed = P.seed; if (k !== key) { key = k; now = null; if (M.ph === "look") { t0 = Date.now() - Math.min(READY, M.t); ink = []; } if (M.ph !== "write") fin = 0; else if (P && P.ink && !ink.length) ink = P.ink.map(unpack); paint(); } if (M.ph === "write" && M.fin[x.seat]) fin = 1; if (!cv.width) size(); head(); }, end() { alive = false; clearInterval(timer); removeEventListener("resize", size); } };
  },
});
function pack(l) { return l.map(p => { const o = []; p.forEach(q => o.push(Math.round(Math.max(0, Math.min(1, q[0])) * 1000), Math.round(Math.max(0, Math.min(1, q[1])) * 1000))); return o; }); }
function unpack(l) { const o = []; for (let i = 0; i < l.length; i += 2) o.push([l[i] / 1000, l[i + 1] / 1000]); return o; }
function scrawl(c, l, x, y, w, h, thick, col) { c.strokeStyle = c.fillStyle = col; c.lineWidth = thick; c.lineCap = c.lineJoin = "round"; l.forEach(p => { c.beginPath(); if (p.length < 2) { c.arc(x + p[0][0] * w, y + p[0][1] * h, thick * .7, 0, 7); return c.fill(); } p.forEach((q, i) => { const a = x + q[0] * w, b = y + q[1] * h; if (!i) return c.moveTo(a, b); const z = p[i + 1]; if (z) c.quadraticCurveTo(a, b, (a + x + z[0] * w) / 2, (b + y + z[1] * h) / 2); else c.lineTo(a, b); }); c.stroke(); }); }
WillGames.byId.signature._ = { real, mark }; // for tests
})();
