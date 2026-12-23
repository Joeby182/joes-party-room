/* Bury Him Again (nerve). Somebody has buried Mortimer early, and nobody can remember where. Everybody digs up the same dark
 * churchyard on their own phone. The lantern left at each hole burns brighter the closer it is to him. Three graves. */
(function () {
"use strict";
const W = WillGames, COLS = 6, ROWS = 8, ALL = COLS * ROWS, LIMIT = 32000, SHOW = 7000, DIG = 1000, WRONG = 2600, ROUNDS = 3, LAST = 7000;
const far = (a, b) => Math.hypot(a % COLS - b % COLS, Math.floor(a / COLS) - Math.floor(b / COLS));
// How brightly the lantern burns: 6 is him, 0 is nowhere near.
const heat = (a, b) => { const d = far(a, b); return d === 0 ? 6 : d < 1.5 ? 5 : d < 2.5 ? 4 : d < 3.7 ? 3 : d < 5 ? 2 : d < 6.6 ? 1 : 0; };
const COLOURS = { vivienne: "#e9dcc0", gideon: "#c98f55", hester: "#cfa8ff", rupert: "#e2475a", cassius: "#ffe27a", ivy: "#7fb6f0", dolores: "#35c9b4", tommy: "#ff9c4a" };
function fresh(M, k) { let g; do g = k.ri(0, ALL - 1); while (M.was != null && far(g, M.was) < 3); M.was = M.him = g; M.ph = "dig"; M.t = 0; M.wrong = k.shuffle(Array.from({ length: ALL }, (_, i) => i).filter(i => far(i, g) > 1.5)).slice(0, 5); M.h = Array.from({ length: k.n }, () => []); M.dig = Array(k.n).fill(null); M.at = Array(k.n).fill(0); M.free = Array(k.n).fill(0); M.think = Array.from({ length: k.n }, () => 800 + k.rnd() * 1500); M.skill = Array.from({ length: k.n }, () => .3 + k.rnd() * .6); M.end = 0; M.won = null; }
W.add({
  id: "bury", name: "Bury Him Again", kind: "nerve", ms: ROUNDS * (LIMIT + SHOW) + 5000,
  how: ["Tap the ground to dig. Find Mortimer’s coffin before anybody else.", "Each hole keeps a lantern. The brighter it burns, the closer he is."],
  begin(k) { const M = { n: k.n, round: 0, pts: Array(k.n).fill(0) }; fresh(M, k); return M; },
  tick(M, ms, k) {
    M.t += ms;
    if (M.ph === "dig") {
      for (let s = 0; s < k.n; s++) {
        if (M.at[s]) continue;
        if (M.dig[s] != null) { if (M.t >= M.free[s]) { const g = M.dig[s]; M.dig[s] = null; M.h[s].push([g, heat(g, M.him)]); if (g === M.him) { M.at[s] = M.t; k.say("coffin", { s }); if (!M.end) M.end = LIMIT; if (M.at.filter(Boolean).length >= k.n - 1) M.end = Math.min(M.end, M.t + LAST); } k.changed(); } }
        // A bot works it out from the lanterns, some of them better than others.
        else if (k.bot(s) && M.t > M.think[s]) { let l = Array.from({ length: ALL }, (_, i) => i).filter(i => !M.h[s].some(q => q[0] === i)); const good = l.filter(i => M.h[s].every(([g, v]) => heat(g, i) === v)), near = l.filter(i => M.h[s].every(([g, v]) => Math.abs(heat(g, i) - v) < 2)); start(M, s, k.pick(k.chance(M.skill[s]) && good.length ? good : near.length ? near : l)); M.think[s] = M.free[s] + 700 + k.rnd() * 2400; k.changed(); }
      }
      if (M.t >= (M.end || LIMIT) || M.at.every(Boolean)) {
        const order = M.at.map((a, s) => [a, s]).filter(q => q[0]).sort((a, b) => a[0] - b[0]); M.won = M.at.map((a, s) => a ? Math.round(55 + 35 * (1 - a / LIMIT)) + (order[0][1] === s ? 10 : 0) : Math.max(0, ...M.h[s].map(q => q[1])) * 5); M.won.forEach((v, s) => { M.pts[s] += v + (M.at[s] ? .5 - M.at[s] / LIMIT / 2 : 0); }); M.ph = "show"; M.t = 0; k.say("buried"); k.changed();
      }
    } else if (M.t >= SHOW) { if (++M.round >= ROUNDS) { M.round = ROUNDS - 1; M.done = 1; } else fresh(M, k); k.changed(); }
  },
  act(M, s, m, k) { const g = m.g; if (M.ph !== "dig" || !Number.isInteger(g) || g < 0 || g >= ALL || M.at[s] || M.dig[s] != null || M.t < M.free[s] || M.h[s].some(q => q[0] === g)) return false; start(M, s, g); k.changed(); },
  over: M => !!M.done,
  scores: M => M.pts.slice(), score: (M, s) => `${Math.round(M.pts[s])} points`,
  // Where people dig, and how bright their lanterns are, would give him away, so they come out afterwards.
  pub: M => ({ ph: M.ph, t: M.t, round: M.round, rounds: ROUNDS, left: M.ph === "dig" ? Math.max(0, (M.end || LIMIT) - M.t) : 0, holes: M.h.map(h => h.length), on: M.dig.map(g => g == null ? 0 : 1), at: M.at.map(a => a ? 1 : 0), first: M.at.reduce((b, a, s) => a && (b < 0 || a < M.at[b]) ? s : b, -1), pts: M.pts.map(Math.round), won: M.won, him: M.ph === "show" ? M.him : null, h: M.ph === "show" ? M.h.map(h => h.map(q => q[0])) : null }),
  priv: (M, s) => ({ h: M.h[s], d: M.dig[s], bad: M.h[s].map(q => q[0]).filter(g => M.wrong.includes(g)), slow: M.dig[s] != null && M.wrong.includes(M.dig[s]) ? 1 : 0, him: M.at[s] ? M.him : null }),
  tv(who) {
    let shown = 0, was = "", all = 0; const bits = [], snow = Array.from({ length: 60 }, (_, i) => [i * 137.5 % 1600, i * 91.7 % 900, 1 + i % 3]), last = who.map(() => 0);
    return function draw(c, M, dt) {
      const key = M.ph + M.round, n = who.length; if (key !== was) { was = key; shown = M.t; bits.length = 0; } else shown += dt; all += dt; W.cover(c, "m-churchyard", 0, 0, 1600, 900); c.fillStyle = "rgba(5,6,12,.2)"; c.fillRect(0, 0, 1600, 900); c.fillStyle = "rgba(230,238,250,.6)"; snow.forEach(q => { const y = (q[1] + all * .04 * q[2]) % 900, x = q[0] + Math.sin(all / 1400 + q[1]) * 22; c.fillRect(x, y, q[2] + 1, q[2] + 1); });
      W.text(c, M.ph === "dig" ? "Find him" : "He was here all along", 800, 74, 66); W.text(c, `Grave ${M.round + 1} of ${M.rounds}`, 800, 134, 32, "#c9d3e2"); if (M.left) W.text(c, Math.ceil(M.left / 1000), 1490, 82, 72, M.left < 6000 ? "#ff6b55" : "#efb94f");
      const gap = Math.min(300, 1540 / n), coffin = W.pic("m-coffin"), map = M.ph === "show", dy = map ? 34 : 0;
      who.forEach((p, s) => {
        const x = 800 + (s - (n - 1) / 2) * gap, y = 735 + (s % 2) * 26 + dy, on = M.on[s] && !M.at[s], q = W.pic("d-" + p.char), beat = Math.sin(all / 95 + s * 2), sc = Math.min(1, gap / 215) * (map ? .55 : 1);
        c.fillStyle = "rgba(0,0,0,.4)"; c.beginPath(); c.ellipse(x, y, 90 * sc, 14, 0, 0, 7); c.fill(); c.fillStyle = "#23150c"; const mound = Math.min(1, M.holes[s] / 9); c.beginPath(); c.moveTo(x - 85 * sc, y + 14); c.quadraticCurveTo(x - 60 * sc, y + 10 - 80 * mound * sc, x - 20 * sc, y + 14); c.fill();
        if (q) { const w = q.naturalWidth * sc, h = q.naturalHeight * sc; c.save(); c.translate(x - 10, y); c.rotate(on ? beat * .045 + .03 : 0); if (p.dead) c.globalAlpha = .6; c.drawImage(q, -w / 2, -h + (on ? Math.max(0, beat) * 8 : 0), w, h); c.restore(); }
        if (on && all - last[s] > 90) { last[s] = all; if (bits.length < 90) for (let i = 0; i < 2; i++) bits.push([x + 70 * sc, y - 8, -.12 - Math.random() * .22, -.45 - Math.random() * .3, 3 + Math.random() * 6]); }
        if (M.at[s] && coffin) { const h = 200 * sc; c.drawImage(coffin, x + 34 * sc, y - h + 12, h * 196 / 420, h); }
        W.panel(c, x - gap / 2 + 8, 810, gap - 16, 80); const Y = 833; W.text(c, p.name, x, Y, 28, map ? COLOURS[p.char] : "#fff3dc", "center", undefined, gap - 28); W.text(c, map ? `+${M.won[s]}` : M.at[s] ? M.first === s ? "Found him first!" : "Found him" : M.holes[s] ? `${M.holes[s]} hole${M.holes[s] > 1 ? "s" : ""}` : "…", x, Y + 32, 26, M.at[s] || map ? "#efb94f" : "#c9d3e2", "center", undefined, gap - 28);
      });
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b[0] += b[2] * dt; b[1] += b[3] * dt; b[3] += .0014 * dt; if (b[1] > 860) { bits.splice(i, 1); continue; } c.fillStyle = "#2b1a0e"; c.fillRect(b[0], b[1], b[4], b[4]); }
      if (map) { // the churchyard from above, on its side: who dug where
        const S = 52, w = ROWS * S, h = COLS * S, x0 = 800 - w / 2, y0 = 178, ground = W.pic("m-ground"); c.save(); c.translate(x0, y0 + h); c.rotate(-Math.PI / 2); if (ground) c.drawImage(ground, 0, 0, h, w); c.restore(); c.strokeStyle = "#6d4d2a"; c.lineWidth = 5; c.strokeRect(x0, y0, w, h); const P = g => [x0 + (Math.floor(g / COLS) + .5) * S, y0 + h - (g % COLS + .5) * S];
        const seen = {}; M.h.forEach((l, s) => l.forEach((g, i) => { if (shown < 500 + i * 220) return; const j = seen[g] = (seen[g] || 0) + 1, [a, b] = P(g); if (g === M.him) return; c.fillStyle = COLOURS[who[s].char]; c.beginPath(); c.arc(a + ((j - 1) % 3 - 1) * 15, b + (Math.floor((j - 1) / 3) - .5) * 15, 7, 0, 7); c.fill(); }));
        if (coffin) { const [a, b] = P(M.him), z = 74 + Math.sin(all / 200) * 5; c.fillStyle = "rgba(255,190,90,.35)"; c.beginPath(); c.arc(a, b, 50, 0, 7); c.fill(); c.drawImage(coffin, a - z * .233, b - z / 2, z * .467, z); }
      }
    };
  },
  phone(el, x) {
    el.innerHTML = '<div class="by"><style>#twMini .by canvas{flex:1;width:100%;min-height:0;touch-action:none;border-radius:8px}#twMini .by .sub{min-height:1.3em}</style><p class="hd"></p><canvas></canvas><p class="sub"></p></div>'; const cv = el.querySelector("canvas"), c = cv.getContext("2d"), hd = el.querySelector(".hd"), sub = el.querySelector(".sub"); let M0 = null, P0 = null, round = -1, mine = null, mineAt = 0, alive = true, base = 0, n0 = 0;
    const FOUND = ["Auntie Maud. Not her", "Somebody’s dog", "The family silver. All tin", "The last gardener", "Empty. That’s worse"], SAY = ["Stone cold", "Very cold", "Cold", "Getting warmer", "Warm", "Red hot"];
    const size = () => { const r = Math.min(2, devicePixelRatio || 1), b = cv.getBoundingClientRect(); cv.width = Math.round(b.width * r); cv.height = Math.round(b.height * r); }, busy = () => mine != null || (P0 && P0.d != null);
    const box = () => { const s = Math.min(cv.width / COLS, cv.height / ROWS); return [(cv.width - s * COLS) / 2, (cv.height - s * ROWS) / 2, s]; };
    cv.addEventListener("pointerdown", e => { e.preventDefault(); if (!M0 || M0.ph !== "dig" || busy() || (P0 && P0.him != null)) return; const b = cv.getBoundingClientRect(), [ox, oy, s] = box(), a = Math.floor(((e.clientX - b.left) / b.width * cv.width - ox) / s), d = Math.floor(((e.clientY - b.top) / b.height * cv.height - oy) / s); if (a < 0 || d < 0 || a >= COLS || d >= ROWS) return; const g = d * COLS + a; if (P0 && P0.h.some(q => q[0] === g)) return; mine = g; mineAt = Date.now(); n0 = P0 ? P0.h.length : 0; x.send({ g }); x.buzz(20); head(); });
    function head() { const M = M0, P = P0, l = P && P.h[P.h.length - 1], got = P && P.him != null; if (M.ph === "show") { hd.textContent = M.at[x.seat] ? "You found him" : "He was there"; sub.textContent = `${M.won[x.seat]} points.`; return; } hd.textContent = got ? "You found him!" : busy() ? P && P.slow ? "Hang on, what’s this?" : "Digging…" : l ? P.bad.includes(l[0]) ? FOUND[P.bad.indexOf(l[0]) % FOUND.length] : SAY[l[1]] : "Where is he?"; sub.textContent = got ? "Leave him there. Watch the TV." : l ? "Brighter means closer." : "Tap anywhere to dig."; }
    function frame() {
      if (!alive) return; requestAnimationFrame(frame); if (!M0) return; if (mine != null && Date.now() - mineAt > 3500 && !(P0 && P0.d != null)) { mine = null; head(); } if (cv.width < 10) size(); const now = performance.now(); if (now - base < 40) return; base = now; const w = cv.width, h = cv.height, [ox, oy, s] = box(), gr = W.pic("m-ground"); c.fillStyle = "#07080c"; c.fillRect(0, 0, w, h); if (gr) W.cover(c, "m-ground", 0, 0, w, h); c.fillStyle = "rgba(4,5,10,.72)"; c.fillRect(0, 0, w, h); if (gr) c.drawImage(gr, ox, oy, s * COLS, s * ROWS); c.fillStyle = "rgba(4,5,10,.42)"; c.fillRect(ox, oy, s * COLS, s * ROWS);
      c.fillStyle = "rgba(201,211,226,.16)"; for (let i = 0; i < ALL; i++) c.fillRect(ox + (i % COLS + .5) * s - s * .03, oy + (Math.floor(i / COLS) + .5) * s - s * .03, s * .06, s * .06);
      const at = g => [ox + (g % COLS + .5) * s, oy + (Math.floor(g / COLS) + .5) * s], P = P0, holes = P ? P.h : [], last = holes.length - 1, hole = (g, z = .3) => { const [a, b] = at(g); c.fillStyle = "#040302"; c.beginPath(); c.ellipse(a, b + s * .1, s * z, s * z * .72, 0, 0, 7); c.fill(); c.lineWidth = s * .05; c.strokeStyle = "#4a3018"; c.stroke(); return [a, b]; };
      holes.forEach(([g, v], i) => { const [a, b] = at(g), R = s * (.25 + v * .24) * (1 + Math.sin(now / 130 + i * 2) * .04), q = c.createRadialGradient(a, b, 0, a, b, R); q.addColorStop(0, `rgba(255,${120 + v * 20},${40 + v * 14},${.2 + v * .11})`); q.addColorStop(1, "rgba(255,120,30,0)"); c.fillStyle = q; c.fillRect(a - R, b - R, R * 2, R * 2); });
      const lamp = W.pic("m-lantern"); holes.forEach(([g, v], i) => { const [a, b] = hole(g); if (v < 6 && lamp) { const z = s * .74; c.globalAlpha = .3 + v * .14; c.drawImage(lamp, a - z * .225, b - z * .62, z * .45, z); c.globalAlpha = 1; } if (i === last && v < 6) { c.strokeStyle = "rgba(255,243,215,.7)"; c.lineWidth = s * .035; c.strokeRect(a - s * .46, b - s * .46, s * .92, s * .92); } });
      const d = mine != null ? mine : P && P.d; if (d != null) { const [a, b] = hole(d, .12 + Math.min(.2, (Date.now() - mineAt) / 5000)), sh = W.pic("m-shovel"); if (sh) { c.save(); c.translate(a, b); c.rotate(.35 + Math.sin(now / 90) * .22); c.drawImage(sh, -s * .15, -s * 1.1, s * .3, s * 1.17); c.restore(); } }
      const him = M0.ph === "show" ? M0.him : P && P.him; if (him != null) { const [a, b] = at(him), z = s * 1.35, q = W.pic("m-coffin"); c.fillStyle = "rgba(255,200,100,.35)"; c.beginPath(); c.arc(a, b, s * .85, 0, 7); c.fill(); if (q) c.drawImage(q, a - z * .233, b - z / 2, z * .467, z); }
    }
    addEventListener("resize", size); size(); requestAnimationFrame(frame);
    return { draw(M, P) { M0 = M; if (M.round !== round) { round = M.round; mine = null; } if (P && P.h) { P0 = P; if (mine != null && (P.h.some(q => q[0] === mine))) { const v = P.h[P.h.length - 1][1]; mine = null; x.buzz(v === 6 ? [60, 40, 120] : 10 + v * 12); } } head(); }, end() { alive = false; removeEventListener("resize", size); } };
  },
});
// Something else is down there: it takes longer to put back.
function start(M, s, g) { M.dig[s] = g; M.free[s] = M.t + (M.wrong.includes(g) ? WRONG : DIG); }
})();
