/* Nightcap (bluff). Everybody secretly poisons one glass, the TV shuffles them all, and then everybody chooses one to drink.
 * Hands hover over the glasses for all to see and can move until the time is up, so you can pretend to want one. Three rounds. */
(function () {
"use strict";
const W = WillGames, ROUNDS = 3, POISON = 14000, PICK = 15000, SHOW = 7500;
const steps = r => 5 + r * 3, each = r => 900 - r * 170;
function deal(M, k) { M.ph = "poison"; M.t = 0; M.at = Array.from({ length: k.n }, (_, i) => i); M.bad = Array(k.n).fill(null); M.pick = Array(k.n).fill(null); M.late = Array(k.n).fill(0); M.plan = Array.from({ length: k.n }, () => 1500 + k.rnd() * 5000); M.res = null; M.swaps = []; }
W.add({
  id: "nightcap", name: "Nightcap", kind: "bluff", ms: 190000,
  how: ["Secretly poison one glass, then watch where it goes.", "Drink a clean one for 2 points. Every rival you poison is 2 more."],
  begin(k) { const M = { n: k.n, round: 0, pts: Array(k.n).fill(0), brave: Array(k.n).fill(0) }; deal(M, k); return M; },
  tick(M, ms, k) {
    M.t += ms; const all = f => Array.from({ length: k.n }, (_, i) => i).forEach(f);
    if (M.ph === "poison") {
      all(s => { if (M.bad[s] == null && k.bot(s) && M.t > M.plan[s]) { M.bad[s] = k.ri(0, k.n - 1); k.changed(); } });
      if (M.t >= POISON || (M.t > 2500 && M.bad.every(b => b != null))) {
        all(s => { if (M.bad[s] == null) M.bad[s] = k.ri(0, k.n - 1); });
        // Each swap is two glasses changing places. at[place] is which glass is standing there.
        for (let i = 0; i < steps(M.round); i++) { const a = k.ri(0, k.n - 1); let b = k.ri(0, k.n - 2); if (b >= a) b++; M.swaps.push([a, b]); }
        M.ph = "shuffle"; M.t = 0; M.i = 0; k.say("shuffle"); k.changed();
      }
    } else if (M.ph === "shuffle") {
      const e = each(M.round); while (M.i < M.swaps.length && M.t >= (M.i + 1) * e) { const [a, b] = M.swaps[M.i++]; [M.at[a], M.at[b]] = [M.at[b], M.at[a]]; if (M.i < M.swaps.length) k.say("clink"); k.changed(); }
      if (M.i >= M.swaps.length && M.t > M.swaps.length * e + 700) { M.ph = "pick"; M.t = 0; M.plan = Array.from({ length: k.n }, () => 1500 + k.rnd() * 4000); k.changed(); }
    } else if (M.ph === "pick") {
      // A bot remembers its own poison most of the time, may pretend to like it, and settles somewhere else before the end.
      all(s => { if (!k.bot(s) || M.t < M.plan[s]) return; const mine = M.at.indexOf(M.bad[s]), end = M.t > PICK - 3500; let p = k.ri(0, k.n - 1); if (!end && k.chance(.35)) p = mine; else if (p === mine && k.chance(.85)) p = (p + 1) % k.n; if (p !== M.pick[s]) { M.pick[s] = p; M.late[s] = M.t; k.changed(); } M.plan[s] = end ? 1e9 : Math.max(M.t + 2500 + k.rnd() * 4000, k.chance(.5) ? PICK - 3000 * k.rnd() : 0); });
      if (M.t >= PICK) {
        all(s => { if (M.pick[s] == null) { M.pick[s] = k.ri(0, k.n - 1); M.late[s] = PICK; } });
        const got = M.pick.map(p => M.at[p]), dead = got.map(g => M.bad.includes(g)), hits = M.bad.map((b, s) => got.filter((g, q) => q !== s && g === b).length);
        const won = got.map((_, s) => (dead[s] ? 0 : 2) + hits[s] * 2); won.forEach((v, s) => { M.pts[s] += v; M.brave[s] += PICK - M.late[s]; }); M.res = { dead, hits, won, bad: M.at.map(g => M.bad.includes(g) ? 1 : 0) }; M.ph = "show"; M.t = 0; k.say(dead.some(Boolean) ? "choke" : "clink"); k.changed();
      }
    } else if (M.t >= SHOW) { if (++M.round >= ROUNDS) M.done = 1; else deal(M, k); k.changed(); }
  },
  act(M, s, m, k) {
    const g = m.g; if (!Number.isInteger(g) || g < 0 || g >= M.n) return false;
    if (M.ph === "poison" && M.bad[s] == null) M.bad[s] = g; else if (M.ph === "pick" && M.pick[s] !== g) { M.pick[s] = g; M.late[s] = M.t; } else return false; k.changed();
  },
  over: M => !!M.done,
  // Level on points? Whoever made their mind up sooner was braver.
  scores: M => M.pts.map((p, s) => p + M.brave[s] / (PICK * ROUNDS + 1)),
  score: (M, s) => `${M.pts[s]} points`,
  pub: M => ({ ph: M.ph, t: M.t, n: M.n, round: M.round, rounds: ROUNDS, pts: M.pts, i: M.i, swap: M.ph === "shuffle" ? M.swaps[M.i] || null : null, e: each(M.round), left: Math.max(0, (M.ph === "poison" ? POISON : M.ph === "pick" ? PICK : 0) - M.t), ready: M.ph === "poison" ? M.bad.map(b => b != null ? 1 : 0) : null, pick: M.ph === "pick" || M.ph === "show" ? M.pick : null, res: M.res }),
  priv: (M, s) => ({ bad: M.ph === "poison" ? M.bad[s] : null }),
  tv(who) {
    let shown = 0, was = "";
    const X = (i, n) => 800 + (i - (n - 1) / 2) * Math.min(230, 1400 / n);
    function glass(c, x, y, s, bad, empty) {
      c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = "rgba(0,0,0,.45)"; c.beginPath(); c.ellipse(0, 78, 52, 12, 0, 0, 7); c.fill();
      const g = c.createLinearGradient(-45, 0, 45, 0); g.addColorStop(0, "rgba(255,240,205,.55)"); g.addColorStop(.25, "rgba(255,240,205,.12)"); g.addColorStop(.8, "rgba(255,240,205,.16)"); g.addColorStop(1, "rgba(255,240,205,.6)");
      if (!empty) { c.beginPath(); c.moveTo(-39, -14); c.quadraticCurveTo(-40, 42, -6, 44); c.lineTo(6, 44); c.quadraticCurveTo(40, 42, 39, -14); c.closePath(); const q = c.createLinearGradient(0, -14, 0, 44); if (bad) { q.addColorStop(0, "#7ecb3a"); q.addColorStop(1, "#22590f"); } else { q.addColorStop(0, "#d98a2b"); q.addColorStop(1, "#5e2208"); } c.fillStyle = q; c.fill(); c.beginPath(); c.ellipse(0, -14, 39, 8, 0, 0, 7); c.fillStyle = bad ? "#b4f06a" : "#f0ae55"; c.fill(); }
      c.beginPath(); c.moveTo(-36, -62); c.quadraticCurveTo(-56, 48, -6, 48); c.lineTo(-5, 68); c.quadraticCurveTo(-34, 70, -36, 78); c.lineTo(36, 78); c.quadraticCurveTo(34, 70, 5, 68); c.lineTo(6, 48); c.quadraticCurveTo(56, 48, 36, -62); c.closePath(); c.fillStyle = g; c.fill(); c.lineWidth = 2.5; c.strokeStyle = "rgba(255,243,215,.7)"; c.stroke(); c.beginPath(); c.ellipse(0, -62, 36, 7, 0, 0, 7); c.stroke(); c.restore();
    }
    return function draw(c, M, dt) {
      W.cover(c, "r-dining", 0, 0, 1600, 900); c.fillStyle = "rgba(10,5,3,.62)"; c.fillRect(0, 0, 1600, 900); const tb = c.createLinearGradient(0, 520, 0, 900); tb.addColorStop(0, "#4d2a14"); tb.addColorStop(1, "#1a0c05"); c.fillStyle = tb; c.fillRect(0, 520, 1600, 380); c.fillStyle = "rgba(255,200,120,.25)"; c.fillRect(0, 520, 1600, 3);
      const key = M.ph + M.i + M.round; if (key !== was) { was = key; shown = M.ph === "shuffle" ? Math.max(0, M.t - (M.i || 0) * M.e) : 0; } else shown += dt;
      const u = M.swap ? Math.min(1, shown / M.e) : 0, z = u * u * (3 - 2 * u), y0 = 600, sz = M.n > 6 ? 1.05 : 1.25;
      const pos = i => { if (!M.swap || !M.swap.includes(i)) return [X(i, M.n), y0, 1]; const j = M.swap[0] === i ? M.swap[1] : M.swap[0], up = M.swap[0] === i ? 1 : -1; return [X(i, M.n) + (X(j, M.n) - X(i, M.n)) * z, y0 + Math.sin(z * Math.PI) * 70 * up, 1 + Math.sin(z * Math.PI) * .12 * up]; };
      const open = M.ph === "show" && shown > 1800, order = Array.from({ length: M.n }, (_, i) => i).sort((a, b) => pos(a)[1] - pos(b)[1]); order.forEach(i => { const p = pos(i); glass(c, p[0], p[1], sz * p[2], open && M.res.bad[i], false); if (M.ph !== "shuffle") W.text(c, i + 1, p[0], 745, 46, "#efb94f"); });
      if (M.pick) for (let g = 0; g < M.n; g++) { const l = M.pick.map((p, s) => p === g ? s : -1).filter(s => s >= 0); l.forEach((s, i) => { const x = X(g, M.n) + ((i % 3) - (Math.min(l.length, 3) - 1) / 2) * 62, y = 440 - Math.floor(i / 3) * 70 + Math.sin(performance.now() / 500 + s) * 5; W.face(c, who[s], x, y, 34, open ? M.res.dead[s] ? "#8fe04a" : "#fff3dc" : undefined); if (open && M.res.dead[s]) W.text(c, "✗", x, y, 62, "#a6f060"); }); }
      const T = { poison: "Poison a glass on your phone", shuffle: "Keep your eye on it", pick: "Choose a glass. You can keep changing", show: open ? M.res.dead.some(Boolean) ? "Bottoms up" : "Nobody drank the bad ones" : "Drink up" }[M.ph]; W.text(c, T, 800, 160, 62); W.text(c, `Round ${M.round + 1} of ${M.rounds}`, 800, 225, 32, "#c9b48d");
      if (M.left) W.text(c, Math.ceil(M.left / 1000), 800, 300, 74, M.left < 5000 ? "#ff6b55" : "#efb94f");
      who.forEach((p, s) => { const x = 800 + (s - (who.length - 1) / 2) * Math.min(190, 1500 / who.length); W.text(c, p.name, x, 822, 28, "#fff3dc", "center", undefined, 170); W.text(c, M.ready ? M.ready[s] ? "ready" : "…" : `${M.pts[s]}` + (open && M.res.won[s] ? `  (+${M.res.won[s]})` : ""), x, 860, 32, "#efb94f"); });
    };
  },
  phone(el, x) {
    el.innerHTML = '<div class="nc"><p class="hd"></p><p class="sub"></p><div class="gl"></div></div>'; const hd = el.querySelector(".hd"), sub = el.querySelector(".sub"), gl = el.querySelector(".gl"); let mine = null, was = "";
    gl.addEventListener("click", e => { const b = e.target.closest("button"); if (!b || b.disabled) return; mine = +b.dataset.g; x.send({ g: mine }); x.buzz(30); paint(); }); let M0 = null, P0 = null;
    function paint() {
      const M = M0, key = M.round + M.ph; if (key !== was) { was = key; mine = null; } const bad = P0 && P0.bad != null ? P0.bad : M.ph === "poison" ? mine : null, sel = M.ph === "poison" ? bad : M.ph === "pick" ? (mine != null ? mine : M.pick && M.pick[x.seat]) : null, open = M.ph === "pick" || (M.ph === "poison" && bad == null);
      hd.textContent = { poison: bad == null ? "Poison one" : `Glass ${bad + 1} is poisoned`, shuffle: "Watch the TV", pick: "Drink one", show: M.res ? M.res.dead[x.seat] ? "You drank poison" : "You’re fine" : "" }[M.ph]; sub.textContent = { poison: bad == null ? "Nobody will know it was you." : "Say nothing. Follow it on the TV.", shuffle: "Keep your eye on the bad one.", pick: "Everybody can see your hand. Change your mind until the time runs out.", show: M.res ? `${M.res.won[x.seat]} points this round${M.res.hits[x.seat] ? `. Your poison got ${M.res.hits[x.seat]}` : ""}.` : "" }[M.ph];
      const html = M.ph === "poison" || M.ph === "pick" ? Array.from({ length: M.n }, (_, i) => `<button type="button" data-g="${i}" class="${sel === i ? "sel" : ""}" ${open ? "" : "disabled"}>${i + 1}</button>`).join("") : ""; if (gl._h !== html) { gl._h = html; gl.innerHTML = html; }
    }
    return { draw(M, P) { M0 = M; P0 = P; paint(); }, end() {} };
  },
});
})();
