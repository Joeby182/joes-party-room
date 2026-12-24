/* Bury Him Again, together. Mortimer is in one of these graves, and there are a few goes to find him. Every go, everybody digs one hole.
 * Their own phone says how bright the lantern burns there, which means how close he is, and they tell the room. Anybody can lie.
 * And it's foggy, so now and then an honest lantern is wrong too. At the end the TV shows where he was, and whose lanterns were wrong.
 *
 * WHAT GIVES NOBODY AWAY. What a lantern really said is on nobody's screen but its owner's, and at the end the TV shows only that it was
 * wrong, not why. Every phone asks the same question with the same four buttons. */
(function () {
"use strict";
const W = WillGames, COLS = 8, DIG = 24000, TELL = 20000, SHOW = 5200, FOG = .25, NAMES = ["Dark", "Dim", "Bright", "Blazing"], GLOW = ["#5c6f8a", "#c8792c", "#ffb13d", "#fff0b0"];
const goes = n => n < 6 ? 3 : 2, deep = n => [11, 13, 11, 12, 13][Math.max(0, Math.min(4, n - 4))]; // more people dig more holes at once, so the churchyard grows with them
const far = (a, b) => Math.hypot(a % COLS - b % COLS, Math.floor(a / COLS) - Math.floor(b / COLS)), level = (a, b) => { const d = far(a, b); return d < 2.1 ? 3 : d < 3.7 ? 2 : d < 5.4 ? 1 : 0; };
const fresh = (M, k) => { M.ph = "dig"; M.t = 0; M.dig = Array(k.n).fill(null); M.read = null; M.told = Array(k.n).fill(null); M.plan = Array.from({ length: k.n }, () => 1500 + k.rnd() * 6000); };
// How well a square fits everything the room has been told. Bots dig by it.
const fits = (M, g) => M.log.reduce((p, L) => L.g.reduce((q, a, s) => q * [.72, .2, .06, .02][Math.abs(level(a, g) - L.told[s])], p), 1);
W.add({
  id: "bury", name: "Bury Him Again", kind: "bluff", ms: 4 * (DIG + TELL + SHOW) + 12000,
  how: ["Dig a hole each. Your phone says how bright your lantern is. Tell the others.", "Brighter means closer. But it’s foggy, and lanterns can be wrong. So can people."],
  begin(k) { const rows = deep(k.n), M = { n: k.n, rows, go: 0, him: k.ri(0, rows * COLS - 1), log: [], goes: goes(k.n) }; fresh(M, k); return M; },
  tick(M, ms, k) {
    M.t += ms; const ALL = M.rows * COLS, all = Array.from({ length: k.n }, (_, i) => i), old = new Set(M.log.flatMap(L => L.g)), end = ok => { M.ph = "end"; M.ok = ok; M.t = 0; k.say(ok ? "coffin" : "buried", {}); k.changed(); };
    if (M.ph === "dig") {
      all.forEach(s => { if (k.bot(s) && M.dig[s] == null && M.t > M.plan[s]) { const l = Array.from({ length: ALL }, (_, i) => i).filter(i => !old.has(i) && !M.dig.includes(i)); let best = l[0], v = -1; l.forEach(i => { const q = Math.pow(fits(M, i), .45) * (.15 + k.rnd()); if (q > v) { v = q; best = i; } }); M.dig[s] = k.foe(s) && M.log.length && k.chance(.5) ? k.pick(l) : best; k.changed(); } });
      if (M.t >= DIG || (M.t > 1200 && M.dig.every(d => d != null))) { const free = k.shuffle(Array.from({ length: ALL }, (_, i) => i).filter(i => !old.has(i) && !M.dig.includes(i))); all.forEach(s => { if (M.dig[s] == null) M.dig[s] = free.pop(); });
        if (M.dig.includes(M.him)) { M.log.push({ g: M.dig.slice(), told: all.map(s => level(M.dig[s], M.him)), hit: M.dig.map(g => g === M.him ? 1 : 0) }); return end(1); }
        M.read = all.map(s => { const v = level(M.dig[s], M.him); if (!k.chance(FOG)) return v; const l = [0, 1, 2, 3].filter(q => q !== v && Math.abs(q - v) < 3); return k.pick(l); }); M.ph = "tell"; M.t = 0; M.plan = all.map(() => 1500 + k.rnd() * 5000); k.say("scratch", {}); k.changed(); }
    } else if (M.ph === "tell") {
      all.forEach(s => { if (k.bot(s) && M.told[s] == null && M.t > M.plan[s]) { const v = M.read[s]; M.told[s] = k.foe(s) && k.chance(.6) ? v > 1 ? k.ri(0, 1) : k.ri(2, 3) : v; k.changed(); } });
      if (M.t >= TELL || M.told.every(v => v != null)) { all.forEach(s => { if (M.told[s] == null) M.told[s] = M.read[s]; }); M.log.push({ g: M.dig, told: M.told }); M.read = null; M.ph = "show"; M.t = 0; k.say("reveal", {}); k.changed(); }
    } else if (M.ph === "show") { if (M.t >= SHOW) { if (++M.go >= M.goes) return end(0); fresh(M, k); k.changed(); } }
    else if (M.t > 4500) { M.done = 1; k.changed(); }
  },
  // m.g: where to dig, and they can change their mind. m.v: how bright they say their lantern is.
  act(M, s, m, k) {
    if (M.ph === "dig" && Number.isInteger(m.g) && m.g >= 0 && m.g < M.rows * COLS && !M.log.some(L => L.g.includes(m.g))) { M.dig[s] = m.g; k.changed(); return; }
    if (M.ph === "tell" && M.told[s] == null && Number.isInteger(m.v) && m.v >= 0 && m.v < 4) { M.told[s] = m.v; k.changed(); return; } return false;
  },
  over: M => !!M.done, won: M => !!M.ok,
  pub: M => ({ ph: M.ph, rows: M.rows, t: M.t, go: M.go, goes: M.goes, left: Math.max(0, (M.ph === "dig" ? DIG : M.ph === "tell" ? TELL : 0) - M.t), in: (M.ph === "dig" ? M.dig : M.told).map(v => v == null ? 0 : 1), g: M.ph === "dig" ? null : M.dig, log: M.log, him: M.ph === "end" ? M.him : null, ok: M.ok, bad: M.ph === "end" ? M.log.map(L => L.g.map((g, s) => level(g, M.him) !== L.told[s] ? 1 : 0)) : null }),
  priv: (M, s) => ({ g: M.dig[s], v: M.ph === "tell" ? M.read[s] : null, said: M.told[s] }),
  clues: E => { const n = E.in.length, t = Array.from({ length: n }, (_, s) => E.bad.reduce((a, b) => a + b[s], 0)); return t.map(v => v * .75 - E.log.length * .1); },
  // The end in words, for somebody playing alone on a phone.
  read: (E, name) => !E.log.length ? ["Nobody finished digging."] : name.map((x, s) => `${x}: ${E.log.map((L, r) => L.hit && L.hit[s] ? "found him" : NAMES[L.told[s]] + (E.bad[r][s] ? " (wrong)" : "")).join(", ")}`),
  tv(who) {
    let all = 0; const snow = Array.from({ length: 50 }, (_, i) => [i * 137.5 % 1600, i * 91.7 % 900, 1 + i % 3]);
    return function draw(c, M, dt) {
      const n = who.length, end = M.ph === "end", ROWS = M.rows, S = 680 / ROWS, w = ROWS * S, h = COLS * S, x0 = 60, y0 = 190 + (504 - COLS * S) / 2, P = g => [x0 + (Math.floor(g / COLS) + .5) * S, y0 + h - (g % COLS + .5) * S]; all += dt; W.cover(c, "m-churchyard", 0, 0, 1600, 900); c.fillStyle = "rgba(5,6,12,.55)"; c.fillRect(0, 0, 1600, 900); c.fillStyle = "rgba(230,238,250,.5)"; snow.forEach(q => { const y = (q[1] + all * .04 * q[2]) % 900, x = q[0] + Math.sin(all / 1400 + q[1]) * 22; c.fillRect(x, y, q[2] + 1, q[2] + 1); });
      if (!end) { W.text(c, { dig: "Dig a hole each", tell: "How bright is your lantern?", show: "So you all say" }[M.ph], 800, 60, 60); W.text(c, M.go + 1 === M.goes ? "Last go" : `Go ${M.go + 1} of ${M.goes}`, 800, 122, 34, "#c9d3e2"); if (M.left) W.text(c, Math.ceil(M.left / 1000), 1490, 72, 72, M.left < 6000 ? "#ff6b55" : "#efb94f"); }
      // the churchyard from above, on its side, the same way round as everybody's phone turned sideways
      const ground = W.pic("m-ground"), lamp = W.pic("m-lantern"), coffin = W.pic("m-coffin"); c.save(); c.translate(x0, y0 + h); c.rotate(-Math.PI / 2); if (ground) c.drawImage(ground, 0, 0, h, w); c.restore(); c.fillStyle = "rgba(4,5,10,.45)"; c.fillRect(x0, y0, w, h); c.strokeStyle = "rgba(201,211,226,.13)"; c.lineWidth = 1; for (let i = 1; i < ROWS; i++) { c.beginPath(); c.moveTo(x0 + i * S, y0); c.lineTo(x0 + i * S, y0 + h); c.stroke(); } for (let i = 1; i < COLS; i++) { c.beginPath(); c.moveTo(x0, y0 + i * S); c.lineTo(x0 + w, y0 + i * S); c.stroke(); } c.strokeStyle = "#6d4d2a"; c.lineWidth = 5; c.strokeRect(x0, y0, w, h);
      const spot = (g, s, v, bad, now) => { const [a, b] = P(g); if (v != null) { const R = S * (.45 + v * .22), q = c.createRadialGradient(a, b, 0, a, b, R); q.addColorStop(0, `rgba(255,${130 + v * 30},60,${.1 + v * .22})`); q.addColorStop(1, "rgba(255,130,40,0)"); c.fillStyle = q; c.fillRect(a - R, b - R, R * 2, R * 2); } c.beginPath(); c.arc(a, b, S * .4, 0, 7); c.fillStyle = v == null ? "#0d0806" : GLOW[v]; c.fill(); W.face(c, who[s], a, b, S * .34, v == null ? "#8a6335" : GLOW[v]); if (bad) { c.strokeStyle = "#ff2d2d"; c.lineWidth = 7; c.beginPath(); c.moveTo(a - 18, b - 18); c.lineTo(a + 18, b + 18); c.moveTo(a + 18, b - 18); c.lineTo(a - 18, b + 18); c.stroke(); } if (now) { c.strokeStyle = "#fff3dc"; c.lineWidth = 3; c.strokeRect(a - S / 2 + 4, b - S / 2 + 4, S - 8, S - 8); } };
      M.log.forEach((L, r) => L.g.forEach((g, s) => { if (!(end && g === M.him)) spot(g, s, L.told[s], end && M.bad[r][s], M.ph === "show" && r === M.log.length - 1); })); if (M.ph === "tell") M.g.forEach((g, s) => spot(g, s, null, 0, 1));
      if (end && coffin) { const [a, b] = P(M.him), z = 108 + Math.sin(all / 200) * 6; c.fillStyle = "rgba(255,190,90,.4)"; c.beginPath(); c.arc(a, b, 66, 0, 7); c.fill(); c.drawImage(coffin, a - z * .233, b - z / 2, z * .467, z); }
      // everybody down the side, with every lantern they've called out
      const rx = 780, rh = Math.min(88, (end ? 620 : 610) / n), ry = 160 + (610 - rh * n) / 2; who.forEach((p, s) => { const y = ry + s * rh; W.panel(c, rx, y, 760, rh - 8); W.face(c, p, rx + 42, y + rh / 2 - 4, Math.min(32, rh * .38)); W.text(c, p.name, rx + 88, y + rh / 2 - 3, 32, "#fff3dc", "left", undefined, 170); M.log.forEach((L, r) => { const X = rx + 318 + r * 112, bad = end && M.bad[r][s], hit = L.hit && L.hit[s]; W.text(c, hit ? "Found!" : NAMES[L.told[s]], X, y + rh / 2 - 3, 28, hit ? "#8fe04a" : bad ? "#ff6b55" : L.told[s] ? GLOW[L.told[s]] : "#9fb0c8", "center"); if (bad) { c.strokeStyle = "#ff3b26"; c.lineWidth = 3; c.beginPath(); c.moveTo(X - 46, y + rh / 2 - 3); c.lineTo(X + 46, y + rh / 2 - 3); c.stroke(); } }); if ((M.ph === "dig" || M.ph === "tell") && M.in[s]) W.text(c, "✓", rx + 725, y + rh / 2 - 3, 34, "#8fe04a"); });
      if (end) W.text(c, "Crossed out: wrong. Fog, or a lie?", x0 + w / 2, y0 + h + 44, 30, "#c9d3e2", "center", undefined, 680); else if (lamp) { NAMES.forEach((t, v) => { c.beginPath(); c.arc(x0 + 70 + v * 165, 738, 13, 0, 7); c.fillStyle = GLOW[v]; c.fill(); W.text(c, t, x0 + 92 + v * 165, 739, 26, "#c9d3e2", "left"); }); }
    };
  },
  phone(el, x) {
    el.innerHTML = '<div class="by"><style>#twMini .by canvas{flex:1;width:100%;min-height:0;touch-action:none;border-radius:8px}#twMini .by .sub{min-height:1.3em}#twMini .by .lv{flex:1;display:grid;gap:10px;align-content:center}#twMini .by .lv button{font-size:30px;min-height:min(84px,12vh);touch-action:manipulation}#twMini .by .lv .sel{background:#efb94f;color:#2a1a10}</style><p class="hd"></p><p class="sub"></p><canvas></canvas><div class="lv"></div></div>'; const cv = el.querySelector("canvas"), c = cv.getContext("2d"), hd = el.querySelector(".hd"), sub = el.querySelector(".sub"), lv = el.querySelector(".lv"); let M0 = null, P0 = null, mine = null, said = null, key = "", alive = true, base = 0;
    lv.innerHTML = NAMES.map((t, v) => `<button type="button" data-v="${v}">${t}</button>`).reverse().join("");
    const size = () => { const r = Math.min(2, devicePixelRatio || 1), b = cv.getBoundingClientRect(); cv.width = Math.round(b.width * r); cv.height = Math.round(b.height * r); }, box = () => { const ROWS = M0.rows, s = Math.min(cv.width / COLS, cv.height / ROWS); return [(cv.width - s * COLS) / 2, (cv.height - s * ROWS) / 2, s]; };
    cv.addEventListener("pointerdown", e => { e.preventDefault(); if (!M0 || M0.ph !== "dig") return; const b = cv.getBoundingClientRect(), [ox, oy, s] = box(), a = Math.floor(((e.clientX - b.left) / b.width * cv.width - ox) / s), d = Math.floor(((e.clientY - b.top) / b.height * cv.height - oy) / s); if (a < 0 || d < 0 || a >= COLS || d >= M0.rows) return; const g = d * COLS + a; if (M0.log.some(L => L.g.includes(g))) return; mine = g; x.send({ g }); x.buzz(20); head(); });
    lv.addEventListener("click", e => { const b = e.target.closest("button"); if (!b || said != null || !M0 || M0.ph !== "tell") return; said = +b.dataset.v; x.send({ v: said }); x.buzz(20); head(); });
    function head() {
      const M = M0, v = P0 && P0.v, done = said != null ? said : P0 && P0.said, tell = M.ph === "tell"; cv.style.display = tell ? "none" : ""; lv.style.display = tell ? "" : "none"; lv.querySelectorAll("button").forEach(b => { b.classList.toggle("sel", done === +b.dataset.v); b.disabled = done != null && done !== +b.dataset.v; });
      hd.textContent = { dig: "Where is he?", tell: v != null ? `Your lantern is ${NAMES[v].toLowerCase()}` : "Look at your lantern", show: "Watch the TV", end: M.ok ? "Found him!" : "He was there" }[M.ph]; sub.textContent = { dig: mine != null || P0 && P0.g != null ? "Digging. You can still move." : "Tap where to dig.", tell: done != null ? "Told them." : "What do you tell them? The truth, or not.", show: "Brighter means closer.", end: "Watch the TV." }[M.ph];
    }
    function frame() {
      if (!alive) return; requestAnimationFrame(frame); if (!M0 || cv.style.display === "none") return; const now = performance.now(); if (now - base < 40) return; base = now; const r = Math.min(2, devicePixelRatio || 1), q0 = cv.getBoundingClientRect(); if (Math.abs(cv.width - q0.width * r) > 2 || Math.abs(cv.height - q0.height * r) > 2) size(); const w = cv.width, h = cv.height, [ox, oy, s] = box(), gr = W.pic("m-ground"), at = g => [ox + (g % COLS + .5) * s, oy + (Math.floor(g / COLS) + .5) * s]; c.fillStyle = "#07080c"; c.fillRect(0, 0, w, h); if (gr) c.drawImage(gr, ox, oy, s * COLS, s * M0.rows); c.fillStyle = "rgba(4,5,10,.42)"; c.fillRect(ox, oy, s * COLS, s * M0.rows); c.fillStyle = "rgba(201,211,226,.2)"; for (let i = 0; i < M0.rows * COLS; i++) { const [a, b] = at(i); c.fillRect(a - s * .03, b - s * .03, s * .06, s * .06); }
      const lamp = W.pic("m-lantern"); M0.log.forEach(L => L.g.forEach((g, k) => { const v = L.told[k], [a, b] = at(g), R = s * (.4 + v * .2), q = c.createRadialGradient(a, b, 0, a, b, R); q.addColorStop(0, `rgba(255,${130 + v * 30},60,${.12 + v * .2})`); q.addColorStop(1, "rgba(255,130,40,0)"); c.fillStyle = q; c.fillRect(a - R, b - R, R * 2, R * 2); c.beginPath(); c.arc(a, b, s * .3, 0, 7); c.fillStyle = "#0d0806"; c.fill(); c.lineWidth = s * .07; c.strokeStyle = GLOW[v]; c.stroke(); if (lamp) { const z = s * .5; c.globalAlpha = .35 + v * .2; c.drawImage(lamp, a - z * .225, b - z * .5, z * .45, z); c.globalAlpha = 1; } }));
      const d = M0.ph === "dig" ? mine != null ? mine : P0 && P0.g : null; if (d != null) { const [a, b] = at(d), sh = W.pic("m-shovel"); c.strokeStyle = "#efb94f"; c.lineWidth = s * .06; c.strokeRect(a - s * .46, b - s * .46, s * .92, s * .92); if (sh) { c.save(); c.translate(a, b + s * .2); c.rotate(.35 + Math.sin(now / 90) * .22); c.drawImage(sh, -s * .15, -s * 1.1, s * .3, s * 1.17); c.restore(); } }
      if (M0.him != null) { const [a, b] = at(M0.him), z = s * 1.35, q = W.pic("m-coffin"); c.fillStyle = "rgba(255,200,100,.35)"; c.beginPath(); c.arc(a, b, s * .85, 0, 7); c.fill(); if (q) c.drawImage(q, a - z * .233, b - z / 2, z * .467, z); }
    }
    addEventListener("resize", size); requestAnimationFrame(frame);
    return { draw(M, P) { M0 = M; if (P) P0 = P; const k = M.ph + M.go; if (k !== key) { key = k; mine = said = null; if (M.ph === "tell" || M.ph === "dig") x.buzz(50); } head(); }, end() { alive = false; removeEventListener("resize", size); } };
  },
});
})();
