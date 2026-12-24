/* Bury Him Again, together. Mortimer is somewhere in this churchyard. First everybody digs a hole to look: their own phone says how bright
 * the lantern burns there, which means how close he is, and they tell the room. Anybody can lie, and it's foggy, so now and then an honest
 * lantern is wrong too. Then everybody digs where they think he is, and all but one of them have to be right by him.
 *
 * It used to be won by any one person hitting the coffin, but then one liar made hardly any difference among eight. Needing nearly
 * everybody means that every bit of doubt costs something.
 *
 * WHAT GIVES NOBODY AWAY. What a lantern really said is on nobody's screen but its owner's, and at the end the TV shows only that it was
 * wrong, not why. Every phone asks the same question with the same four buttons. */
(function () {
"use strict";
const W = WillGames, COLS = 8, DIG = 24000, TELL = 20000, SHOW = 5200, PLAN = 34000, NAMES = ["Dark", "Dim", "Bright", "Blazing"], GLOW = ["#5c6f8a", "#c8792c", "#ffb13d", "#fff0b0"];
const by = (n, l) => l[Math.max(0, Math.min(4, n - 4))], deep = n => by(n, [9, 11, 11, 11, 13]), fog = n => by(n, [.1, .1, .2, .2, .2]); // the more of you there are, the easier he'd be to find
const far = (a, b) => Math.hypot(a % COLS - b % COLS, Math.floor(a / COLS) - Math.floor(b / COLS)), level = (a, b) => { const d = far(a, b); return d < 2.1 ? 3 : d < 3.7 ? 2 : d < 5.4 ? 1 : 0; };
const fresh = (M, k) => { M.ph = "dig"; M.t = 0; M.dig = Array(k.n).fill(null); M.read = null; M.told = Array(k.n).fill(null); M.plan = Array.from({ length: k.n }, () => 1500 + k.rnd() * 6000); };
// How well a square fits everything the room has been told. Bots dig by it.
const fits = (M, g) => M.log.reduce((p, L) => L.g.reduce((q, a, s) => q * [.72, .2, .06, .02][Math.abs(level(a, g) - L.told[s])], p), 1);
// How likely it is that a hole here would be right by him.
const near = (M, g) => { let t = 0; const x = g % COLS, y = Math.floor(g / COLS); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.hypot(a, b) < 2.1 && x + a >= 0 && x + a < COLS && y + b >= 0 && y + b < M.rows) t += fits(M, (y + b) * COLS + x + a); return t; };
W.add({
  id: "bury", name: "Bury Him Again", kind: "bluff", ms: DIG + TELL + SHOW + PLAN + 12000,
  how: ["First dig a hole each to look. Your phone says how close he is. Tell the others.", "Then all dig where you think he is. All but one of you must be close. It’s foggy, so phones can be wrong. So can people."],
  begin(k) { const rows = deep(k.n), M = { n: k.n, rows, go: 0, him: k.ri(0, rows * COLS - 1), log: [], goes: 2 }; fresh(M, k); return M; },
  tick(M, ms, k) {
    M.t += ms; const ALL = M.rows * COLS, all = Array.from({ length: k.n }, (_, i) => i), old = new Set(M.log.flatMap(L => L.g)), end = ok => { M.ph = "end"; M.ok = ok; M.t = 0; k.say(ok ? "coffin" : "buried", {}); k.changed(); };
    if (M.ph === "dig") {
      const last = M.go > 0;
      all.forEach(s => { if (k.bot(s) && M.dig[s] == null && M.t > M.plan[s]) { const l = Array.from({ length: ALL }, (_, i) => i).filter(i => !old.has(i)); let best = l[0], v = -1; if (last) l.forEach(i => { const q = Math.pow(near(M, i), 1.6) * (.35 + k.rnd()); if (q > v) { v = q; best = i; } }); else best = k.pick(l); M.dig[s] = last && k.foe(s) && k.chance(.5) ? k.pick(l) : best; k.changed(); } });
      if (M.t >= (last ? PLAN : DIG) || (M.t > 1200 && M.dig.every(d => d != null))) { const free = k.shuffle(Array.from({ length: ALL }, (_, i) => i).filter(i => !old.has(i) && !M.dig.includes(i))); all.forEach(s => { if (M.dig[s] == null) M.dig[s] = free.pop(); });
        if (last) { const hit = M.dig.map(g => level(g, M.him) === 3 ? 1 : 0); M.log.push({ g: M.dig.slice(), hit }); return end(hit.filter(Boolean).length >= k.n - 1 ? 1 : 0); }
        M.read = all.map(s => { const v = level(M.dig[s], M.him); if (!k.chance(fog(k.n))) return v; const l = [0, 1, 2, 3].filter(q => q !== v && Math.abs(q - v) < 3); return k.pick(l); }); M.ph = "tell"; M.t = 0; M.plan = all.map(() => 1500 + k.rnd() * 5000); k.say("scratch", {}); k.changed(); }
    } else if (M.ph === "tell") {
      all.forEach(s => { if (k.bot(s) && M.told[s] == null && M.t > M.plan[s]) { const v = M.read[s]; M.told[s] = k.foe(s) && k.chance(.7) ? v > 1 ? k.ri(0, 1) : k.ri(2, 3) : v; k.changed(); } });
      if (M.t >= TELL || M.told.every(v => v != null)) { all.forEach(s => { if (M.told[s] == null) M.told[s] = M.read[s]; }); M.log.push({ g: M.dig, told: M.told }); M.read = null; M.ph = "show"; M.t = 0; k.say("reveal", {}); k.changed(); }
    } else if (M.ph === "show") { if (M.t >= SHOW) { M.go++; fresh(M, k); k.changed(); } }
    else if (M.t > 4500) { M.done = 1; k.changed(); }
  },
  // m.g: where to dig, and they can change their mind. m.v: how bright they say their lantern is.
  act(M, s, m, k) {
    if (M.ph === "dig" && Number.isInteger(m.g) && m.g >= 0 && m.g < M.rows * COLS && !M.log.some(L => L.g.includes(m.g))) { M.dig[s] = m.g; k.changed(); return; }
    if (M.ph === "tell" && M.told[s] == null && Number.isInteger(m.v) && m.v >= 0 && m.v < 4) { M.told[s] = m.v; k.changed(); return; } return false;
  },
  over: M => !!M.done, won: M => !!M.ok,
  pub: M => ({ ph: M.ph, rows: M.rows, t: M.t, go: M.go, goes: M.goes, left: Math.max(0, (M.ph === "dig" ? M.go ? PLAN : DIG : M.ph === "tell" ? TELL : 0) - M.t), in: (M.ph === "dig" ? M.dig : M.told).map(v => v == null ? 0 : 1), g: M.ph === "dig" ? null : M.dig, log: M.log, him: M.ph === "end" ? M.him : null, ok: M.ok, bad: M.ph === "end" ? M.log.map(L => L.g.map((g, s) => (L.told ? level(g, M.him) !== L.told[s] : !L.hit[s]) ? 1 : 0)) : null }),
  priv: (M, s) => ({ g: M.dig[s], v: M.ph === "tell" ? M.read[s] : null, said: M.told[s] }),
  // A wrong lantern looks bad, and so does digging miles away once everybody has agreed.
  clues: E => E.in.map((_, s) => !E.log.length ? 0 : E.bad[0][s] * .75 + (E.log[1] && E.bad[1][s] ? .45 : 0) - .2),
  // The end in words, for somebody playing alone on a phone.
  read: (E, name) => !E.log.length ? ["Nobody finished digging."] : name.map((x, s) => `${x}: ${E.log.map((L, r) => L.told ? `said ${NAMES[L.told[s]].toLowerCase()}${E.bad[r][s] ? " (wrong)" : ""}` : L.hit[s] ? "then dug close" : "then dug too far away").join(", ")}`),
  tv(who) {
    let all = 0; const snow = Array.from({ length: 50 }, (_, i) => [i * 137.5 % 1600, i * 91.7 % 900, 1 + i % 3]);
    return function draw(c, M, dt) {
      const n = who.length, end = M.ph === "end", ROWS = M.rows, S = 680 / ROWS, w = ROWS * S, h = COLS * S, x0 = 60, y0 = 190 + (504 - COLS * S) / 2, P = g => [x0 + (Math.floor(g / COLS) + .5) * S, y0 + h - (g % COLS + .5) * S]; all += dt; W.cover(c, "m-churchyard", 0, 0, 1600, 900); c.fillStyle = "rgba(5,6,12,.55)"; c.fillRect(0, 0, 1600, 900); c.fillStyle = "rgba(230,238,250,.5)"; snow.forEach(q => { const y = (q[1] + all * .04 * q[2]) % 900, x = q[0] + Math.sin(all / 1400 + q[1]) * 22; c.fillRect(x, y, q[2] + 1, q[2] + 1); });
      if (!end) { W.text(c, { dig: M.go ? "Now all dig where he is" : "Dig a hole each, to look", tell: "How bright is your lantern?", show: "So you all say" }[M.ph], 800, 60, 60); W.text(c, M.go ? "Talk about it. All but one of you must be close" : { dig: "Spread out", tell: "Say it on your phone", show: "Brighter means closer" }[M.ph], 800, 122, 34, "#c9d3e2"); if (M.left) W.text(c, Math.ceil(M.left / 1000), 1490, 72, 72, M.left < 6000 ? "#ff6b55" : "#efb94f"); }
      // the churchyard from above, on its side, the same way round as everybody's phone turned sideways
      const ground = W.pic("m-ground"), lamp = W.pic("m-lantern"), coffin = W.pic("m-coffin"); c.save(); c.translate(x0, y0 + h); c.rotate(-Math.PI / 2); if (ground) c.drawImage(ground, 0, 0, h, w); c.restore(); c.fillStyle = "rgba(4,5,10,.45)"; c.fillRect(x0, y0, w, h); c.strokeStyle = "rgba(201,211,226,.13)"; c.lineWidth = 1; for (let i = 1; i < ROWS; i++) { c.beginPath(); c.moveTo(x0 + i * S, y0); c.lineTo(x0 + i * S, y0 + h); c.stroke(); } for (let i = 1; i < COLS; i++) { c.beginPath(); c.moveTo(x0, y0 + i * S); c.lineTo(x0 + w, y0 + i * S); c.stroke(); } c.strokeStyle = "#6d4d2a"; c.lineWidth = 5; c.strokeRect(x0, y0, w, h);
      const spot = (g, s, v, bad, now) => { const [a, b] = P(g); if (v != null) { const R = S * (.45 + v * .22), q = c.createRadialGradient(a, b, 0, a, b, R); q.addColorStop(0, `rgba(255,${130 + v * 30},60,${.1 + v * .22})`); q.addColorStop(1, "rgba(255,130,40,0)"); c.fillStyle = q; c.fillRect(a - R, b - R, R * 2, R * 2); } c.beginPath(); c.arc(a, b, S * .4, 0, 7); c.fillStyle = v == null ? "#0d0806" : GLOW[v]; c.fill(); W.face(c, who[s], a, b, S * .34, v == null ? "#8a6335" : GLOW[v]); if (bad) { c.strokeStyle = "#ff2d2d"; c.lineWidth = 7; c.beginPath(); c.moveTo(a - 18, b - 18); c.lineTo(a + 18, b + 18); c.moveTo(a + 18, b - 18); c.lineTo(a - 18, b + 18); c.stroke(); } if (now) { c.strokeStyle = "#fff3dc"; c.lineWidth = 3; c.strokeRect(a - S / 2 + 4, b - S / 2 + 4, S - 8, S - 8); } };
      M.log.forEach(L => L.told && L.g.forEach((g, s) => { if (!(end && g === M.him)) spot(g, s, L.told[s], end && M.bad[0][s], M.ph === "show"); })); if (M.ph === "tell") M.g.forEach((g, s) => spot(g, s, null, 0, 1));
      if (end && coffin) { const [a, b] = P(M.him), z = 108 + Math.sin(all / 200) * 6; c.fillStyle = "rgba(255,190,90,.4)"; c.beginPath(); c.arc(a, b, 66, 0, 7); c.fill(); c.drawImage(coffin, a - z * .233, b - z / 2, z * .467, z); }
      // Where everybody dug at the end, close enough or not. People in the same hole stand round it.
      if (end) { const [a, b] = P(M.him); c.save(); c.setLineDash([12, 9]); c.strokeStyle = "#8fe04a"; c.lineWidth = 3; c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.beginPath(); c.arc(a, b, S * 2.1, 0, 7); c.stroke(); c.restore(); if (M.log[1]) M.log[1].g.forEach((g, s, l) => { const same = l.map((q, i) => q === g ? i : -1).filter(i => i >= 0), at = same.indexOf(s), [X, Y] = P(g), t = at / same.length * 6.283, R = same.length > 1 ? S * .34 : 0; W.face(c, who[s], X + Math.cos(t) * R, Y + Math.sin(t) * R, S * (same.length > 1 ? .3 : .38), M.log[1].hit[s] ? "#8fe04a" : "#ff3b26"); }); }
      // everybody down the side: what they said their lantern was, and whether they ended up close
      const rx = 780, rh = Math.min(88, (end ? 620 : 610) / n), ry = 160 + (610 - rh * n) / 2; who.forEach((p, s) => { const y = ry + s * rh; W.panel(c, rx, y, 760, rh - 8); W.face(c, p, rx + 42, y + rh / 2 - 4, Math.min(32, rh * .38)); W.text(c, p.name, rx + 88, y + rh / 2 - 3, 32, "#fff3dc", "left", undefined, 170); M.log.forEach((L, r) => { const X = rx + 350 + r * 190, bad = end && M.bad[r][s]; W.text(c, L.told ? NAMES[L.told[s]] : L.hit[s] ? "Dug close" : "Dug too far off", X, y + rh / 2 - 3, 28, !L.told ? L.hit[s] ? "#8fe04a" : "#ff6b55" : bad ? "#ff6b55" : L.told[s] ? GLOW[L.told[s]] : "#9fb0c8", "center"); if (bad && L.told) { c.strokeStyle = "#ff3b26"; c.lineWidth = 3; c.beginPath(); c.moveTo(X - 46, y + rh / 2 - 3); c.lineTo(X + 46, y + rh / 2 - 3); c.stroke(); } }); if ((M.ph === "dig" || M.ph === "tell") && M.in[s]) W.text(c, "✓", rx + 725, y + rh / 2 - 3, 34, "#8fe04a"); });
      if (end) W.text(c, "Crossed out: a wrong lantern. Fog, or a lie?", x0 + w / 2, y0 + h + 44, 30, "#c9d3e2", "center", undefined, 680); else if (lamp) { NAMES.forEach((t, v) => { c.beginPath(); c.arc(x0 + 70 + v * 165, 738, 13, 0, 7); c.fillStyle = GLOW[v]; c.fill(); W.text(c, t, x0 + 92 + v * 165, 739, 26, "#c9d3e2", "left"); }); }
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
      hd.textContent = { dig: M.go ? "Now find him" : "Where is he?", tell: v != null ? `Your lantern is ${NAMES[v].toLowerCase()}` : "Look at your lantern", show: "Watch the TV", end: M.ok ? "Found him!" : "He was there" }[M.ph]; sub.textContent = { dig: mine != null || P0 && P0.g != null ? "Digging. You can still move." : M.go ? "Dig where you all think he is." : "Tap anywhere to dig.", tell: done != null ? "Told them." : "What do you tell them? The truth, or not.", show: "Brighter means closer.", end: "Watch the TV." }[M.ph];
    }
    function frame() {
      if (!alive) return; requestAnimationFrame(frame); if (!M0 || cv.style.display === "none") return; const now = performance.now(); if (now - base < 40) return; base = now; const r = Math.min(2, devicePixelRatio || 1), q0 = cv.getBoundingClientRect(); if (Math.abs(cv.width - q0.width * r) > 2 || Math.abs(cv.height - q0.height * r) > 2) size(); const w = cv.width, h = cv.height, [ox, oy, s] = box(), gr = W.pic("m-ground"), at = g => [ox + (g % COLS + .5) * s, oy + (Math.floor(g / COLS) + .5) * s]; c.fillStyle = "#07080c"; c.fillRect(0, 0, w, h); if (gr) c.drawImage(gr, ox, oy, s * COLS, s * M0.rows); c.fillStyle = "rgba(4,5,10,.42)"; c.fillRect(ox, oy, s * COLS, s * M0.rows); c.fillStyle = "rgba(201,211,226,.2)"; for (let i = 0; i < M0.rows * COLS; i++) { const [a, b] = at(i); c.fillRect(a - s * .03, b - s * .03, s * .06, s * .06); }
      const lamp = W.pic("m-lantern"); M0.log.forEach(L => L.told && L.g.forEach((g, k) => { const v = L.told[k], [a, b] = at(g), R = s * (.4 + v * .2), q = c.createRadialGradient(a, b, 0, a, b, R); q.addColorStop(0, `rgba(255,${130 + v * 30},60,${.12 + v * .2})`); q.addColorStop(1, "rgba(255,130,40,0)"); c.fillStyle = q; c.fillRect(a - R, b - R, R * 2, R * 2); c.beginPath(); c.arc(a, b, s * .3, 0, 7); c.fillStyle = "#0d0806"; c.fill(); c.lineWidth = s * .07; c.strokeStyle = GLOW[v]; c.stroke(); if (lamp) { const z = s * .5; c.globalAlpha = .35 + v * .2; c.drawImage(lamp, a - z * .225, b - z * .5, z * .45, z); c.globalAlpha = 1; } }));
      const d = M0.ph === "dig" ? mine != null ? mine : P0 && P0.g : null; if (d != null) { const [a, b] = at(d), sh = W.pic("m-shovel"); c.strokeStyle = "#efb94f"; c.lineWidth = s * .06; c.strokeRect(a - s * .46, b - s * .46, s * .92, s * .92); if (sh) { c.save(); c.translate(a, b + s * .2); c.rotate(.35 + Math.sin(now / 90) * .22); c.drawImage(sh, -s * .15, -s * 1.1, s * .3, s * 1.17); c.restore(); } }
      if (M0.him != null) { const [a, b] = at(M0.him), z = s * 1.35, q = W.pic("m-coffin"); c.fillStyle = "rgba(255,200,100,.35)"; c.beginPath(); c.arc(a, b, s * .85, 0, 7); c.fill(); if (q) c.drawImage(q, a - z * .233, b - z / 2, z * .467, z); }
    }
    addEventListener("resize", size); requestAnimationFrame(frame);
    return { draw(M, P) { M0 = M; if (P) P0 = P; const k = M.ph + M.go; if (k !== key) { key = k; mine = said = null; if (M.ph === "tell" || M.ph === "dig") x.buzz(50); } head(); }, end() { alive = false; removeEventListener("resize", size); } };
  },
});
})();
