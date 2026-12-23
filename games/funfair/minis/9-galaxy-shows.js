/* The Galaxy map's four big TV games: Gravity Golf, Spaceship Panic, Alien Catwalk, Paint the Planet.
 * They all work the same way. Everybody makes one choice on their phone (g.table), and then the TV shows what came of it.
 * The TV runs about a second behind the phones, so after each choice the phones wait for it: see showing() below.
 * That also means no choice may ever need a quick reaction to the TV. Pictures: tools/galaxy-art/gshows.py. */
(function () {
  "use strict";
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  // One colour for each seat, the same on every screen: people can pick characters of the same colour.
  const COLS = ["#ff3b3b", "#2f8df5", "#ffc42e", "#2fc95a", "#ff7cc4", "#9b5cff"], NAMES = ["red", "blue", "yellow", "green", "pink", "purple"];

  /* ---------- shared ---------- */
  // Showing what happened. from(): start; at(s, f): do f when the show has run s seconds; time: how far in it is, below 0 while a phone waits for
  // the TV; over(d): has it run d seconds? The game itself moves on at the same moment everywhere, so the TV's copy never drifts.
  function showing(g) {
    const LAG = g.real ? Fair.BEHIND || 1 : 0, hold = g.watch ? 0 : LAG; let t = 0, due = [];
    return { from() { t = 0; due = []; }, at(s, f) { due.push([s, f]); }, step(dt) { t += dt; const now = due.filter(q => q[0] <= t - hold); if (now.length) { due = due.filter(q => q[0] > t - hold); now.sort((a, b) => a[0] - b[0]).forEach(q => q[1]()); } }, get time() { return t - hold; }, over: d => t > d + LAG };
  }
  // The strip along the top of a phone: what to do now.
  function strip(g, s, go) { const c = g.c; g.card(12, g.top + 2, 366, 50, { r: 22, col: go ? g.GOLD : g.CREAM }); c.font = '800 23px "Baloo 2",system-ui,sans-serif'; g.words(s, 195, g.top + 27, 700, Math.min(23, 23 * 340 / c.measureText(s).width), { w: 800, mid: 1 }); }
  const title = (g, s, y = 78, size = 46, col = "#fff", keep = 60) => g.text(s, 195, y, size, { max: g.watch.r - g.watch.l - keep, col }); // keep: room to leave at the sides
  const list = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1];
  const seats = g => g.players.map((_, s) => g.fromSeat(s));
  // Everybody along the bottom of the TV, in the order they sit, with a big number each.
  function row(g, nums, o = {}) {
    const n = g.players.length, q = Math.min(190, (g.watch.r - g.watch.l - 24) / n), y = 636; seats(g).forEach((i, s) => { const x = 195 + (s - (n - 1) / 2) * q, w = q - 10; g.card(x - w / 2, y - 26, w, 78, { r: 22, col: o.hi && o.hi(i) ? g.GOLD : g.CREAM }); g.c.fillStyle = COLS[s]; g.rr(x - w / 2 + 6, y + 34, w - 12, 12, 6); g.c.fill(); g.spr(`c-${g.players[i].char}-${o.pose ? o.pose(i) : "idle"}`, x - w / 2 + 36, y + 30, 0, { h: 92, ay: 1, key: "row" + s }); g.text(nums[i], x + 26, y - 6, 28, { max: w - 82 }); g.words(g.players[i].name, x + 24, y + 22, 400, Math.min(16, 16 * (w - 78) / Math.max(1, wide(g, g.players[i].name))), { w: 800, mid: 1 }); });
  }
  const wide = (g, s) => { g.c.font = '800 16px "Baloo 2",system-ui,sans-serif'; return g.c.measureText(s).width; };

  /* ---------- G1. Gravity Golf: curve it round the planets ---------- */
  // A planet: [x, y, radius, pull, picture, then for a moon: how far it circles, how fast]. sol: shots that go in, for pretend players. (tools/funfair-test/golf.js checks these, and finds new ones.)
  const PLANETS = { pink: "x-p_pink", green: "x-p_green", blue: "x-p_blue", band: "x-p_band", ring: "x-p_ring", moon: "x-moonball", hole: "gx-blackhole" };
  const HOLES = [[
    { name: "The Gentle Bend", tee: [70, 224], hole: [850, 198], p: [[640, 108, 39, 10.1, "band"]], sol: [[36, 20], [8, 90], [-72, 20]] },
    { name: "Under the Arches", tee: [70, 279], hole: [849, 162], p: [[681, 333, 55, 14.2, "pink"]], sol: [[-60, 30], [-40, 60], [-80, 10]] },
    { name: "The Pink Pull", tee: [70, 130], hole: [864, 281], p: [[651, 363, 54, 13.4, "pink"]], sol: [[-20, 30], [0, 60], [84, 30]] },
    { name: "Little Dipper", tee: [70, 293], hole: [866, 194], p: [[677, 184, 43, 10.8, "blue"]], sol: [[28, 20], [-64, 20], [0, 90]] },
    { name: "Green in the Way", tee: [70, 110], hole: [859, 136], p: [[661, 142, 47, 11.2, "green"]], sol: [[-44, 30], [48, 30], [-64, 10]] },
    { name: "Ring Road", tee: [70, 280], hole: [867, 322], p: [[620, 383, 50, 10.3, "ring"]], sol: [[-40, 30], [-20, 50], [56, 40]] },
  ], [
    { name: "Mind the Gap", tee: [70, 303], hole: [860, 343], p: [[630, 123, 59, 14.9, "blue"], [658, 343, 64, 15.1, "ring"]], sol: [[64, 50], [44, 70], [84, 30]] },
    { name: "Don't Look Down", tee: [70, 273], hole: [888, 188], p: [[598, 255, 39, 8.8, "band"], [585, 404, 26, 22, "hole"]], sol: [[-64, 60], [-88, 40], [-44, 100]] },
    { name: "Up and Over", tee: [70, 199], hole: [854, 113], p: [[459, 293, 50, 10.8, "blue"], [673, 392, 52, 11, "ring"]], sol: [[-60, 50], [-92, 30], [-40, 80]] },
    { name: "Between the Posts", tee: [70, 323], hole: [868, 101], p: [[687, 94, 56, 14.3, "band"], [681, 384, 56, 9.8, "green"]], sol: [[-24, 10], [-100, 30], [-80, 50]] },
    { name: "The Plughole", tee: [70, 193], hole: [844, 117], p: [[505, 392, 58, 14.9, "pink"], [618, 274, 26, 22, "hole"]], sol: [[-80, 50], [-60, 70], [-100, 40]] },
    { name: "Two's Company", tee: [70, 342], hole: [887, 290], p: [[449, 183, 60, 12.5, "pink"], [695, 228, 64, 14.4, "green"]], sol: [[48, 60], [-96, 60], [24, 100]] },
  ], [
    { name: "Over the Moon", tee: [70, 358], hole: [877, 150], p: [[502, 126, 50, 11.9, "green"], [466, 386, 61, 12.6, "pink"], [684, 250, 24, 4, "moon", 82, 1.2]], sol: [[-112, 60], [-64, 10], [68, 60]] },
    { name: "The Long Way Round", tee: [70, 363], hole: [867, 326], p: [[319, 96, 40, 8.6, "blue"], [481, 150, 55, 9.9, "ring"], [633, 294, 24, 4, "moon", 66, -2]], sol: [[20, 100], [40, 70], [60, 50]] },
    { name: "Rush Hour", tee: [70, 243], hole: [847, 206], p: [[424, 133, 44, 10.7, "band"], [320, 304, 58, 10.4, "blue"], [597, 310, 24, 4, "moon", 71, 1.3]], sol: [[-100, 70], [-48, 20], [-80, 100]] },
    { name: "Moon on the Loose", tee: [70, 317], hole: [843, 209], p: [[695, 334, 40, 10.4, "ring"], [475, 395, 50, 11.4, "green"], [489, 149, 24, 4, "moon", 82, 1.6]], sol: [[-84, 50], [-64, 70], [72, 60]] },
    { name: "The Swinger", tee: [70, 232], hole: [845, 257], p: [[538, 315, 53, 9.6, "ring"], [333, 319, 55, 13.5, "pink"], [684, 170, 24, 4, "moon", 65, -2]], sol: [[-80, 70], [100, 80], [-60, 70]] },
  ]];
  const PS = 30; // points on a path for each second of flight
  // Where a ball goes: aimed at a (half degrees), hit pw hard (0 to 100). Exactly the same sums on every phone.
  function putt(co, a, pw) {
    const v = 130 + pw * 4.2, q = a * Math.PI / 360, [hx, hy] = co.hole, pts = [co.tee[0], co.tee[1]], dt = 1 / 120; let [x, y] = co.tee, vx = Math.cos(q) * v, vy = Math.sin(q) * v, near = 1e9, how = "stop";
    for (let i = 1; i <= 432; i++) {
      let ax = 0, ay = 0; for (const p of co.p) { let px = p[0], py = p[1]; if (p[5]) { const w = i * dt * p[6]; px += Math.cos(w) * p[5]; py += Math.sin(w) * p[5]; } const dx = px - x, dy = py - y, d2 = dx * dx + dy * dy, d = Math.sqrt(d2); if (d < p[2] + 9) { how = p[4] === "hole" ? "gone" : "hit"; break; } const f = p[3] * 1e6 / (d2 * d); ax += dx * f; ay += dy * f; }
      const dx = hx - x, dy = hy - y, d = Math.sqrt(dx * dx + dy * dy); if (d < near) near = d; if (d < 36) how = "in"; else if (d < 130) { const f = 5e6 / (d * d * d + 1e5); ax += dx * f; ay += dy * f; }
      if (how !== "stop") { pts.push(x, y); break; }
      vx += ax * dt; vy += ay * dt; x += vx * dt; y += vy * dt; if (x < -60 || x > 1020 || y < -60 || y > 560) { how = "lost"; pts.push(x, y); break; } if (i % 4 === 0) pts.push(x, y);
    }
    return { pts, how, near: Math.round(near) };
  }
  const OFF = [3.8, 2.3, 1.4]; // how far out a pretend player's first, second and last shots are
  Fair.golf = { HOLES, putt, OFF };
  Fair.add({
    id: "gravitygolf", only: "space", tv: true, name: "Gravity Golf", skill: "aim", icon: "xz-hole", bg: "xspace", secs: 0, most: 170, unit: "points", group: true, duel: true, fits: [2, 6], music: "ff-waltz", noScore: true,
    how: ["Point where you want the ball to go, then tap Hit it!", "Planets bend its path. Fewest shots to the hole scores most."], art: ["xz-hole", "xz-golfball", ...Object.values(PLANETS), "x-plat"],
    make(g) {
      const n = g.players.length, WORTH = [5, 3, 2], CHEER = ["Hole in one!", "In with two!", "Got it in the end!"], course = HOLES.map(l => { const h = g.pick(l); if (g.rnd() < .5) return h; const f = p => [p[0], 500 - p[1], ...p.slice(2)]; return Object.assign({}, h, { tee: f(h.tee), hole: f(h.hole), p: h.p.map(p => p[5] ? [p[0], 500 - p[1], p[2], p[3], p[4], p[5], -p[6]] : f(p)), sol: h.sol.map(([a, k]) => [-a, k]) }); }); // some come upside down
      const S = showing(g), pts = Array(n).fill(0), skill = g.players.map(() => g.rf(.6, 1.5)); let h = 0, shot = 0, ph = "look", t = 0, inn = [], tr = [], long = 0, aim = { a: 0, k: 45 }, drag = false, msg = "", seen = pts.slice(), home = [], old = [], tell = [];
      const co = () => course[h], limit = () => shot ? 11 : 15, name = i => g.players[i].name;
      function tee() { shot = 0; inn = Array(n).fill(false); home = []; old = []; tr = []; const [x, y] = co().tee, [a, b] = co().hole; aim = { a: Math.round(Math.atan2(b - y, a - x) * 360 / Math.PI), k: 45 }; ph = "look"; t = 0; S.from(); msg = ""; S.at(0, () => { g.fx("ff-bell"); }); }
      const next = () => { ph = "aim"; t = 0; drag = false; };
      const bot = (p, i) => { if (inn[i]) return 0; const [a, k] = g.pick(co().sol), e = skill[g.seatOf(i)] * OFF[shot], r = () => g.rnd() + g.rnd() - 1; return pack(Math.round(a + r() * 12 * e), clamp(Math.round(k + r() * 14 * e), 0, 100)); }, pack = (a, k) => (a + 1000) * 1000 + k;
      function hit(v) { if (ph !== "aim") return; ph = "wait"; g.clock(null); if (v) { g.fx("tap"); } g.table(v, bot, fly, inn[0] ? 1 : .4); }
      function fly(all) {
        ph = "fly"; t = 0; S.from(); long = 0; msg = ""; tell = []; if (tr.length) old = old.concat(tr.filter(Boolean)).slice(-12); tr = Array(n).fill(null); let k = 0; const was = shot;
        seats(g).forEach((i, s) => {
          if (inn[i]) return; const v = Number.isFinite(all[i]) && all[i] > 0 ? all[i] : 0, q = putt(co(), v ? clamp(Math.floor(v / 1000) - 1000, -720, 720) : 0, v ? clamp(v % 1000, 0, 100) : 0); q.i = i; q.s = s; q.at = k++ * .45; q.end = q.at + (q.pts.length / 2 - 1) / PS; tr[i] = q; long = Math.max(long, q.end); const [x, y] = q.pts.slice(-2);
          S.at(q.at, () => { g.fx("whoosh", { rate: 1.1 + s * .05, vol: .7 }); g.fx("sp-boing", { rate: 1.5, vol: .35 }); });
          S.at(q.end, () => { const p = spot(x, y), loud = i ? .7 : 1; if (q.how === "in") { home.push(i); g.fx("ff-tada", { vol: loud }); g.voice(g.players[i].char, "yay", { vol: loud }); g.burst(p.x, p.y, [COLS[s], g.GOLD, "#fff"], 34, { v: g.watch ? 340 : 200 }); g.float("+" + WORTH[was], p.x, p.y - 40, g.GOLD, g.watch ? 56 : 30); seen[i] += WORTH[was]; msg = `${name(i)}: ${CHEER[was]}`; if (!i) g.buzz([40, 40, 120]); } else if (q.how === "hit") { g.fx("thud"); g.fx("boing", { vol: .5 }); g.burst(p.x, p.y, [COLS[s], "#fff"], 14, { v: 190 }); if (!i) g.buzz(60); } else if (q.how === "gone") { g.fx("slide-whistle"); msg = `${name(i)} went down the black hole!`; } else if (q.how === "lost") g.fx("ff-whee", { rate: .8, vol: .35 }); });
        });
        tr.forEach(q => { if (q && q.how === "in") { inn[q.i] = true; pts[q.i] += WORTH[was]; } }); shot++;
        if (shot > 2 && !inn.some(Boolean)) { const best = Math.min(...tr.map(q => q.near)), l = tr.filter(q => q.near === best).map(q => q.i); l.forEach(i => pts[i]++); S.at(long + .5, () => { l.forEach(i => seen[i]++); msg = `Nobody got in! ${list(l.map(name))} ${l.length > 1 ? "were" : "was"} nearest: 1 point`; g.fx("coin"); }); long += 1.6; }
        else if (shot > 2 || inn.every(Boolean)) long += .8;
      }
      /* --- drawing --- */
      const box = () => { if (g.watch) { const k = Math.min(1.12, (g.watch.r - g.watch.l - 30) / 960, 480 / 480); return { x: 195 - 480 * k, y: 108, k }; } return { x: 9, y: g.top + 62, k: 372 / 960 }; }, spot = (x, y) => { const b = box(); return { x: b.x + x * b.k, y: b.y + y * b.k }; };
      const PAD = () => { const b = box(), top = b.y + 500 * b.k + 14, bot = g.H - 96; return { x: 195, y: (top + bot) / 2, r: Math.min(150, (bot - top) / 2 - 6) }; };
      function space(c) {
        const b = box(), H = co(), T = ph === "fly" ? Math.max(0, S.time) : 0; c.save(); if (g.watch) { c.fillStyle = "rgba(24,12,78,.78)"; g.rr(g.watch.l + 14, b.y - 6, g.watch.r - g.watch.l - 28, 500 * b.k + 4, 34); c.fill(); } /* so that the planets in the sky behind don't look like part of the course */ if (!g.watch) { g.card(b.x - 3, b.y - 3, 378, 500 * b.k + 6, { col: "#2b1b6b", r: 16 }); g.rr(b.x, b.y, 372, 500 * b.k, 13); c.clip(); } c.translate(b.x, b.y); c.scale(b.k, b.k);
        for (const p of H.p) { // rings creeping inwards show how far each one pulls
          let [x, y] = p; const moon = p[5]; if (moon) { c.strokeStyle = "rgba(255,255,255,.25)"; c.lineWidth = 3; c.setLineDash([6, 12]); c.beginPath(); c.arc(x, y, moon, 0, 7); c.stroke(); c.setLineDash([]); let w = 0; const mine = tr.find(q => q && T >= q.at && T < q.end) || null; w = ph === "fly" && mine ? (T - mine.at) * p[6] : 0; x += Math.cos(w) * moon; y += Math.sin(w) * moon; }
          const far = p[2] + Math.sqrt(p[3]) * 27; if (!moon) for (let i = 0; i < 3; i++) { const q = 1 - (g.t * .28 + i / 3) % 1; c.strokeStyle = `rgba(${p[4] === "hole" ? "214,150,255" : "190,225,255"},${.4 * Math.sin(q * 3.14)})`; c.lineWidth = 3.5; c.beginPath(); c.arc(x, y, lerp(p[2], far, q), 0, 7); c.stroke(); }
          g.spr(PLANETS[p[4]], x, y, p[2] * (p[4] === "ring" ? 3.05 : p[4] === "hole" ? 3.6 : 2.06), { r: p[4] === "hole" ? g.t * 1.4 : p[4] === "ring" ? 0 : Math.sin(g.t * .4 + x) * .25 });
        }
        const [hx, hy] = H.hole, bob = Math.sin(g.t * 2) * 3; c.fillStyle = `rgba(255,236,150,${.16 + .08 * Math.sin(g.t * 4)})`; c.beginPath(); c.arc(hx, hy, 62, 0, 7); c.fill(); g.spr("xz-hole", hx + 9, hy + bob + 36, 0, { h: 134, ay: 1 });
        const path = (q, upto, a, w) => { const p = q.pts, m = Math.min(p.length / 2 - 1, upto * PS), f = Math.floor(m); c.strokeStyle = COLS[q.s]; c.globalAlpha = a; c.lineWidth = w; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 1; i <= f; i++) c.lineTo(p[i * 2], p[i * 2 + 1]); let x = p[f * 2], y = p[f * 2 + 1]; if (f < p.length / 2 - 1) { x = lerp(x, p[f * 2 + 2], m - f); y = lerp(y, p[f * 2 + 3], m - f); c.lineTo(x, y); } c.stroke(); c.globalAlpha = 1; return [x, y]; };
        const fat = g.watch ? 1 : 1.7; c.setLineDash([2, 11 * fat]); old.forEach(q => path(q, 99, g.watch ? .4 : q.i ? .22 : .7, 5 * fat)); if (ph !== "fly") tr.forEach(q => q && path(q, 99, g.watch ? .65 : q.i ? .3 : 1, 6 * fat)); c.setLineDash([]);
        const [tx, ty] = H.tee; g.spr("x-plat", tx - 4, ty + 10, 104, { ay: .14 }); const ball = (x, y, s, z = 1) => { c.fillStyle = "rgba(255,255,255,.25)"; c.beginPath(); c.arc(x, y, 21 * fat * z, 0, 7); c.fill(); c.fillStyle = COLS[s]; c.beginPath(); c.arc(x, y, 16.5 * fat * z, 0, 7); c.fill(); g.spr("xz-golfball", x, y, 22 * fat * z, { r: g.t * 5 + s }); };
        if (ph !== "fly") seats(g).filter(i => !inn[i] && (g.watch || !i)).forEach((i, m, l) => ball(tx - (g.watch ? (m - (l.length - 1) / 2) * 13 : 0), ty - 12, g.seatOf(i), g.watch ? .8 : 1));
        else tr.forEach(q => { if (!q) return; if (T < q.at) return ball(tx, ty - 10, q.s, .8); if (T > q.end) { path(q, 99, q.i && !g.watch ? .4 : .8, 5 * fat); if (q.how === "hit" || q.how === "stop") { const p = q.pts.slice(-2); ball(p[0], p[1], q.s, .8); } return; } const [x, y] = path(q, T - q.at, .85, 7 * fat); ball(x, y, q.s); });
        if (!g.watch && (ph === "aim" || ph === "wait") && !inn[0]) { const q = putt(H, aim.a, aim.k), m = Math.min(q.pts.length / 2, 1 + Math.round(PS * .75)); c.fillStyle = "#fff"; for (let i = 2; i < m; i += 2) { c.beginPath(); c.arc(q.pts[i * 2], q.pts[i * 2 + 1], 9 - i * .16, 0, 7); c.fill(); } } // only the start of the path: the rest is up to you
        c.restore();
      }
      const point = p => { const q = PAD(), dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy); if (d < 14) return; aim = { a: Math.round(Math.atan2(dy, dx) * 360 / Math.PI), k: Math.round(clamp((d - 26) / (q.r - 34)) * 100) }; };
      return {
        start: tee, tap(id) { if (id === "hit") hit(pack(aim.a, aim.k)); },
        down(p) { if (ph !== "aim" || inn[0]) return; const q = PAD(); if (p.y < q.y - q.r - 14 || p.y > g.H - 92) return; drag = true; point(p); }, move(p) { if (drag && ph === "aim") point(p); }, up() { drag = false; },
        step(dt) {
          t += dt; if (ph === "look" || ph === "fly") S.step(dt);
          if (ph === "look" && S.over(1.5)) next();
          else if (ph === "aim") { if (inn[0]) { if (t > .3) hit(0); } else { const L = limit(); g.clock(L - t, L); if (t > L) hit(pack(aim.a, aim.k)); } }
          else if (ph === "fly" && S.over(long + 1.3)) { if (shot > 2 || inn.every(Boolean)) { if (++h > 2) { h = 2; ph = "end"; g.scores = pts.slice(); g.score = pts[0]; g.finish(); } else tee(); } else next(); }
        },
        watch(c) { space(c); const waiting = ph === "aim" || ph === "wait"; title(g, ph === "look" ? `Hole ${h + 1}: ${co().name}` : waiting ? `Everybody aim! ${["First", "Second", "Last"][shot]} shot` : msg || "Off they go!", 76, 44, waiting ? "#fff" : g.GOLD); row(g, seen, { hi: i => home.includes(i), pose: i => home.includes(i) ? "happy" : ph === "fly" && tr[i] && S.time > tr[i].end && tr[i].how !== "in" ? "sad" : "idle" }); },
        draw(c) {
          space(c); const mine = ph === "aim" && !inn[0], q = PAD(), s = g.seatOf(0); strip(g, ph === "look" ? `Hole ${h + 1}: ${co().name}` : mine ? `${["First", "Second", "Last"][shot]} shot: point where to hit it` : ph === "fly" ? S.time < 0 ? "Eyes on the TV!" : msg || "Off they go!" : inn[0] ? "You're in! Watch the others" : "Ready! Eyes on the TV", mine);
          if (mine) {
            const w = aim.a * Math.PI / 360, d = 26 + (q.r - 34) * aim.k / 100, X = Math.cos(w), Y = Math.sin(w); c.fillStyle = "rgba(20,8,70,.5)"; c.beginPath(); c.arc(q.x, q.y, q.r, 0, 7); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 4; c.stroke(); c.lineWidth = 2; c.globalAlpha = .35; [.36, .68].forEach(k => { c.beginPath(); c.arc(q.x, q.y, q.r * k, 0, 7); c.stroke(); }); c.globalAlpha = 1;
            const col = aim.k > 70 ? g.RED : aim.k > 35 ? "#ff9a1f" : g.GREEN, x = q.x + X * d, y = q.y + Y * d; [[24, g.INK], [14, col]].forEach(([lw, k]) => { c.strokeStyle = c.fillStyle = k; c.lineWidth = lw; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(x - X * 18, y - Y * 18); c.stroke(); c.beginPath(); c.moveTo(x, y); c.lineTo(x - X * 26 - Y * 19, y - Y * 26 + X * 19); c.lineTo(x - X * 26 + Y * 19, y - Y * 26 - X * 19); c.closePath(); c.lineWidth = lw - 12; if (lw > 14) c.stroke(); c.fill(); });
            c.fillStyle = COLS[s]; c.beginPath(); c.arc(q.x, q.y, 24, 0, 7); c.fill(); g.spr("xz-golfball", q.x, q.y, 34); g.text(aim.k > 70 ? "Wallop!" : aim.k > 35 ? "Medium" : "Gentle", q.x, q.y + q.r - 20, 20); g.button("hit", 45, g.H - 82, 300, 60, "Hit it!", { col: g.GREEN, size: 32 });
          } else { const y = Math.min(g.H - 60, q.y + 100); g.who(g.me.char, home.includes(0) ? "happy" : "idle", 195, y, Math.min(190, q.r * 1.5)); g.text(`${seen[0]} ${seen[0] === 1 ? "point" : "points"}`, 195, g.H - 30, 26); }
        },
      };
    },
  });

  /* ---------- G2. Spaceship Panic: one ship, one job each, and everybody wins or nobody does ---------- */
  // what: what the TV calls it, for each of the two kinds. do: the button that deals with each. ok, no: how it went.
  const JOBS = {
    steer: { name: "Steering", col: "#2f8df5", btn: ["Fly up", "Fly down"], what: ["Rocks below!", "Rocks above!"], ok: "Missed them!", no: "Crunch!" },
    laser: { name: "Lasers", col: "#e2342d", btn: ["Red laser", "Blue laser"], cols: ["#e2342d", "#2f8df5"], what: ["Red space slug!", "Blue space slug!"], ok: "Zapped it!", no: "Munch, munch!" },
    shield: { name: "Shields", col: "#19b7a5", btn: ["Shield behind", "Shield in front"], what: ["Comet behind us!", "Comet dead ahead!"], ok: "Bounced off!", no: "Ouch!" },
    engine: { name: "Engine", col: "#ff8a1c", btn: ["Pour on water", "Turn on the heat"], cols: ["#2f8df5", "#ff8a1c"], what: ["The engine's on fire!", "The engine's frozen!"], ok: "Good as new!", no: "Bang!" },
    cook: { name: "Kitchen", col: "#ff5fa8", btn: ["Pie!", "Ice cream!"], pic: ["pie", "cone"], what: ["It wants a pie!", "It wants ice cream!"], ok: "Yum yum!", no: "It bit us!" },
    radio: { name: "Radio", col: "#7b3ff2", btn: ["Say hello", "Say sorry"], what: ["Friends waving!", "Space police!"], ok: "Off they go, happy!", no: "How rude!" },
  };
  const PIC = { steer: ["x-rock1", "x-rock2"], laser: ["xz-slug_red", "xz-slug_blue"], shield: ["xz-comet", "xz-comet"], engine: ["xz-fire", "xz-frozen"], cook: ["pie", "cone"], radio: ["xz-friendly", "xz-police"] };
  Fair.add({
    id: "panic", only: "space", tv: true, coop: true, name: "Spaceship Panic", skill: "teamwork", icon: "xz-ship", bg: "xsky", secs: 0, most: 150, unit: "lives", group: true, fits: [2, 6], music: "ff-chase", noScore: true, poses: ["go"],
    how: ["You're all in one spaceship, with one job each. Watch the TV and shout!", "Do your job when it's needed. Everybody wins, or nobody does!"], art: ["xz-ship", "xz-comet", "xz-fire", "xz-frozen", "xz-monster", "xz-police", "xz-friendly", "xz-slug_red", "xz-slug_blue", "x-rock1", "x-rock2", "pie", "cone", "gx-p_ring"],
    make(g) {
      const n = g.players.length, S = showing(g), WAVES = 8, name = i => g.players[i].name, brief = s => s.length > 9 ? s.split(" ")[0] : s, jobs = g.shuffle(Object.keys(JOBS)).slice(0, n), jobOf = i => JOBS[jobs[g.seatOf(i)]], LIVES = n > 2 ? 4 : 3; let w = 0, ph = "meet", t = 0, lives = LIVES, mine = -1, D = [], long = 0, bag = [], won = null;
      const V = { lives: LIVES, y: 0, vy: 0, msg: "", hurt: 0, done: {}, glow: {}, zoom: 0 }, secs = () => lerp(8.5, 6, w / (WAVES - 1)); // a second of that is the TV catching up
      function wave() {
        const k = Math.min(n, [1, 1, 2, 2, 2, 3, 3, 4][w]); D = []; while (D.length < k) { if (!bag.length) bag = g.shuffle(jobs.map((_, s) => s)); const s = bag.find(q => !D.some(d => d.s === q)); if (s == null) { bag = bag.concat(g.shuffle(jobs.map((_, q) => q))); continue; } bag.splice(bag.indexOf(s), 1); D.push({ s, i: g.fromSeat(s), id: jobs[s], v: g.ri(0, 1) }); }
        D.forEach(d => { d.job = JOBS[d.id]; }); ph = "come"; t = 0; mine = -1; V.done = {}; V.msg = ""; g.fx("ff-bell", { rate: 1.2 }); if (w > 4) g.fx("klaxon", { vol: .25 });
      }
      const bot = () => 9; // stands for "a pretend player": right nine times in ten, worked out below so that every phone agrees
      function resolve(all) {
        ph = "act"; t = 0; S.from(); long = .5; D.forEach((d, k) => {
          const a = all[d.i]; d.a = a === 9 ? (g.rnd() < .9 ? d.v : 1 - d.v) : (g.rnd(), a); d.ok = d.a === d.v; d.at = .35 + k * 1.35; long = d.at + 1.7; if (!d.ok) lives = Math.max(0, lives - 1); const left = lives, who = name(d.i);
          S.at(d.at, () => { V.glow[d.i] = 1; if (d.a < 0) return; const fx = { steer: "whoosh", laser: "sp-laser", shield: "sparkle", engine: d.v ? "whoosh" : "ff-splosh", cook: "whoosh", radio: "pop" }[d.id]; g.fx(fx); if (d.id === "steer") V.vy = d.a ? 1 : -1; });
          S.at(d.at + .55, () => { V.done[k] = d.ok ? 1 : -1; V.msg = d.ok ? `${d.job.ok} Well done, ${who}!` : d.a < 0 ? `${d.job.no} Wake up, ${who}!` : `${d.job.no} Wrong button, ${who}!`; const p = where(d); if (d.ok) { g.fx("right"); g.voice(g.players[d.i].char, "yay", { vol: .6 }); g.burst(p.x, p.y, ["#fff", g.GOLD, d.job.col], 22, { v: 280 }); if (!d.i) g.buzz(40); } else { V.lives = left; V.hurt = 1; g.fx("ff-crash"); g.shake(22); g.flash("#ff5a3c", .45); g.voice(g.players[d.i].char, "aww", { vol: .8 }); g.burst(p.x, p.y, ["#ff7a1f", "#ffd23c", "#fff"], 34, { v: 380, r: 8 }); g.buzz([80, 40, 120]); } });
        }); if (lives < 1 || w === WAVES - 1) { won = lives > 0; S.at(long, () => { V.end = won; V.msg = won ? "You made it home!" : "The ship fell to bits!"; D = []; if (won) { g.confetti(); g.fx("cheer"); g.fx("fanfare"); } else { g.fx("ff-bang"); g.fx("slide-whistle"); g.shake(26); } }); }
      }
      /* --- drawing --- */
      const MID = 352, K = () => g.watch ? Math.min(.94, (g.watch.r - g.watch.l) / 1240) : .42, U = () => 76 * K(), ship = () => ({ x: 195 + 10 * K(), y: (g.watch ? MID : 0) + V.y * 74 * K() + Math.sin(g.t * 1.8) * 6 });
      function where(d) { if (!g.watch) return { x: 195, y: g.H * .4 }; const k = K(), { l, r } = g.watch, q = ship(); return { steer: { x: r - 150 * k, y: d.v ? 230 : 470 }, laser: { x: 195 + 190 * k, y: 212 }, shield: { x: d.v ? r - 120 * k : l + 105 * k, y: MID }, engine: { x: q.x - 5.3 * U(), y: q.y + 8 }, cook: { x: 195 + 60 * k, y: 560 }, radio: { x: l + 190 * k, y: 208 } }[d.id]; }
      const sign = (s, sub, x, y) => { const c = g.c; c.font = '800 25px "Baloo 2",system-ui,sans-serif'; const wd = Math.max(c.measureText(s).width, sub ? c.measureText(sub).width * .86 : 0) + 30, h = sub ? 62 : 38; x = clamp(x, g.watch.l + wd / 2 + 8, g.watch.r - wd / 2 - 8); g.card(x - wd / 2, y, wd, h, { r: 16, lw: 4, col: g.CREAM }); g.words(s, x, y + 20, 700, 25, { w: 800, mid: 1, col: g.RED }); if (sub) g.words(sub, x, y + 45, 700, 21, { w: 800, mid: 1 }); };
      let signs = []; // drawn last, so that nothing covers them
      function danger(c, d, k) {
        const come = ph === "act" ? 1 : g.ease.out(t / (secs() * .8)), done = V.done[k] || 0, T = S.time - d.at, p = where(d), q = ship(), kk = K(), live = ph === "act" && T > 0, gone = done ? clamp((T - .55) * 1.6) : 0, wob = Math.sin(g.t * 3 + k); if (gone >= 1 && done > 0) return;
        c.save(); c.globalAlpha = done > 0 ? 1 - gone : gone > .4 ? clamp(1.4 - gone) : 1;
        if (d.id === "steer") { const x = lerp(g.watch.r + 200, p.x, come) - (live ? g.ease.in(T / .9) * 900 * kk : 0); for (let i = 0; i < 6; i++) g.spr(i % 2 ? "x-rock1" : "x-rock2", x + (i % 3 - 1) * 92 * kk, p.y + (d.v ? -1 : 1) * (Math.floor(i / 3) * 84 - 20) * kk + wob * 4, (118 - i * 5) * kk, { r: g.t * .6 + i }); }
        else if (d.id === "laser") { const y = lerp(-140, p.y + 74 * kk, come), sq = done > 0 ? 1 - gone * .8 : 1; g.spr(d.v ? "xz-slug_blue" : "xz-slug_red", p.x + wob * 8, y + (live && !d.ok ? clamp(T * 2) * 50 * kk : 0), 0, { h: 176 * kk * sq, ay: 1, r: wob * .06, fx: true }); if (live && T < .55 && d.a >= 0) { const col = d.a ? "#5fb0ff" : "#ff5a5a", x0 = q.x + 3.9 * U(), y0 = q.y - 1.1 * U(); [[18, .35], [8, 1]].forEach(([lw, a]) => { c.globalAlpha = a; c.strokeStyle = lw > 9 ? col : "#fff"; c.lineWidth = lw; c.lineCap = "round"; c.beginPath(); c.moveTo(x0, y0); c.lineTo(lerp(x0, p.x, clamp(T * 4)), lerp(y0, y - 80 * kk, clamp(T * 4))); c.stroke(); }); } }
        else if (d.id === "shield") { const s = d.v ? 1 : -1, x = lerp(s > 0 ? g.watch.r + 220 : g.watch.l - 220, p.x, come), end = q.x + s * 5.9 * U(), x2 = !live ? x : done > 0 ? end + s * gone * 500 : lerp(x, end, clamp(T / .55)); if (live && d.a >= 0) { const a = d.a ? 1 : -1; c.save(); c.globalAlpha = .85 * clamp(1.6 - T); c.strokeStyle = "#7ff5ff"; c.lineWidth = 13; c.beginPath(); c.ellipse(q.x, q.y, 5.7 * U(), 2.9 * U(), 0, a > 0 ? -1 : 2.14, a > 0 ? 1 : 4.14); c.stroke(); c.lineWidth = 5; c.strokeStyle = "#fff"; c.stroke(); c.restore(); } g.spr("xz-comet", x2, q.y, 0, { h: 250 * kk, ay: .72, r: s * 1.571 + (done > 0 ? gone * 6 : wob * .05) }); }
        else if (d.id === "engine") { const s = lerp(.35, 1, come) * (done > 0 ? 1 - gone : 1); g.spr(d.v ? "xz-frozen" : "xz-fire", p.x + 24 * kk, p.y + 74 * kk, 0, { h: 178 * kk * s, ay: 1, sy: d.v ? 1 : 1 + Math.sin(g.t * 17) * .07, sx: d.v ? 1 : 1 + Math.sin(g.t * 23) * .05 }); if (live && T < .9 && d.a >= 0) for (let i = 0; i < 9; i++) { const z = (T * 2 + i / 9) % 1; c.fillStyle = d.a ? "#ffb03c" : "#6fd3ff"; c.globalAlpha = 1 - z; c.beginPath(); c.arc(p.x + 50 * kk + Math.sin(i * 2.4) * 60 * kk, p.y - 120 * kk + z * 170 * kk, 11 * kk, 0, 7); c.fill(); } }
        else if (d.id === "cook") { const y = lerp(770, p.y + 66 * kk, come) + (done > 0 ? gone * 250 : 0) - (live && !d.ok && !done ? T * 90 : 0), eat = live ? clamp(T / .55) : 0; g.spr("xz-monster", p.x, y, 250 * kk, { ay: 1, sy: 1 + wob * .02, r: wob * .03 }); if (!live) { const x = p.x - 178 * kk; g.card(x - 46 * kk, y - 146 * kk, 92 * kk, 92 * kk, { r: 40 * kk, col: "#fff" }); g.spr(d.v ? "cone" : "pie", x, y - 100 * kk, 0, { h: 62 * kk }); } else if (d.a >= 0 && eat < 1) g.spr(d.a ? "cone" : "pie", lerp(q.x, p.x, eat), lerp(q.y, y - 70 * kk, eat) - Math.sin(eat * 3.1) * 60, 0, { h: 74 * kk, r: eat * 7 }); }
        else { const x = lerp(g.watch.l - 240, p.x, come) - (done > 0 ? gone * 500 : 0) + (live && !d.ok ? clamp(T / .55) * 130 * kk : 0), y = p.y + 40 * kk + wob * 6 + (live && !d.ok ? clamp(T / .55) * 60 * kk : 0); g.spr(d.v ? "xz-police" : "xz-friendly", x, y, 250 * kk, { ay: .8, r: wob * .05 }); if (d.v && Math.sin(g.t * 14) > 0) { c.fillStyle = Math.sin(g.t * 7) > 0 ? "rgba(255,50,60,.28)" : "rgba(50,120,255,.3)"; c.beginPath(); c.arc(x, y - 40 * kk, 150 * kk, 0, 7); c.fill(); } if (live && d.a >= 0 && T < 1.1) { const s = d.a ? "Sorry, officer!" : "Hello!"; c.globalAlpha = 1; g.card(q.x - 3.4 * U(), q.y - 3.9 * U(), 190, 48, { r: 24, col: "#fff" }); g.words(s, q.x - 3.4 * U() + 95, q.y - 3.9 * U() + 25, 300, 24, { w: 800, mid: 1 }); } }
        c.restore(); if (!live && come > .25) { const sub = w < 4 ? `${name(d.i)}: ${d.job.name.toLowerCase()}!` : "", o = { steer: [p.x - 30, d.v ? p.y + 84 * kk : p.y - 150 * kk], laser: [p.x + (g.watch.r - 195 > 520 ? 150 : 110) * kk, 112], shield: [p.x, MID + 74 * kk], engine: [p.x + 20, MID + 110 * kk], cook: [p.x + 235 * kk, 540], radio: [p.x - 20, 112] }[d.id]; signs.push([d.job.what[d.v], sub, o[0], o[1]]); }
      }
      function rocket(c) {
        const q = ship(), u = U(), [pw, phh] = g.size("xz-ship"), W = 10.32 * u, H = W * phh / pw, dead = V.end === false, a = dead ? clamp((S.time - long) / 1.6) : V.end ? -clamp((S.time - long) / 1.4) : 0, seat = seats(g); c.save(); c.translate(q.x + (V.end ? g.ease.in(-a) * 700 : 0), q.y + (dead ? a * a * 420 : 0)); c.rotate(dead ? a * 1.1 : V.y * .06 + (V.hurt ? Math.sin(g.t * 50) * V.hurt * .04 : 0));
        for (let i = 0; i < 12; i++) { const z = (i / 12 + g.t * 2.4) % 1; c.globalAlpha = (1 - z) * .85; c.fillStyle = z < .3 ? "#fff3b0" : z < .6 ? "#ffb52e" : "#ff5f3c"; c.beginPath(); c.arc(-5.1 * u - z * 1.7 * u, Math.sin(i * 2.3 + g.t * 9) * .3 * u, (.55 - z * .35) * u, 0, 7); c.fill(); } c.globalAlpha = 1;
        const gap = Math.min(2.1, 5.05 / n) * u, at = s => .3 * u + (s - (n - 1) / 2) * gap, hh = Math.min(2.4 * u, gap * 2.1); // the crew, in an open-topped ship
        seat.forEach((i, s) => { const d = D.find(z => z.i === i), k = D.indexOf(d), r = k >= 0 ? V.done[k] : 0; g.spr(`c-${g.players[i].char}-${V.end || r > 0 ? "happy" : dead || r < 0 || V.hurt > .3 ? "sad" : V.glow[i] ? "go" : "idle"}`, at(s), -.72 * u, 0, { h: hh, ay: 1, key: "crew" + s, ride: 1 }); });
        g.spr("xz-ship", 0, 0, W, { ay: .5 }); c.fillStyle = "rgba(190,240,255,.16)"; c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 4; c.beginPath(); c.moveTo(at(0) - gap * .72, -1.52 * u); c.bezierCurveTo(at(0) - gap * .7, -1.6 * u - hh, at(n - 1) + gap * .7, -1.6 * u - hh, at(n - 1) + gap * .72, -1.5 * u); c.fill(); c.stroke();
c.restore();
      }
      // Who does what, along the bottom, so that nothing covers the ship. A sign lights up when its job is done.
      function crew() {
        const c = g.c, q = Math.min(230, (g.watch.r - g.watch.l - 16) / n), w = q - 10, y = 606, h = 86;
        seats(g).forEach((i, s) => { const j = jobOf(i), x = 195 + (s - (n - 1) / 2) * q, l = x - w / 2, r = V.done[D.findIndex(z => z.i === i)] || 0, who = brief(name(i)), big = Math.min(25, 16 * (w - 66) / Math.max(1, wide(g, who))); g.card(l, y, w, h, { r: 18, col: j.col }); if (V.glow[i]) { c.globalAlpha = V.glow[i] * .7; c.fillStyle = "#fff"; g.rr(l + 3, y + 3, w - 6, h - 6, 15); c.fill(); c.globalAlpha = 1; } g.spr(`c-${g.players[i].char}-${V.end || r > 0 ? "happy" : V.end === false || r < 0 ? "sad" : "idle"}`, l + 30, y + 50, 0, { h: 58, ay: 1, key: "job" + s }); g.words(who, l + 58 + (w - 66) / 2, y + 27, 400, big, { w: 800, mid: 1, col: "#fff" }); g.text(j.name, x, y + 63, 29, { max: w - 20 }); });
      }
      const hearts = (x, y, s) => { for (let i = 0; i < LIVES; i++) { const c = g.c, on = i < V.lives, z = s * (on && V.lives === 1 ? 1 + Math.sin(g.t * 9) * .1 : 1); c.save(); c.translate(x + i * s * 1.2, y); c.scale(z / 20, z / 20); c.beginPath(); c.moveTo(0, 7); c.bezierCurveTo(-14, -3, -8, -14, 0, -6); c.bezierCurveTo(8, -14, 14, -3, 0, 7); c.closePath(); c.lineWidth = 4; c.strokeStyle = g.INK; c.stroke(); c.fillStyle = on ? "#ff3b5c" : "rgba(255,255,255,.25)"; c.fill(); c.restore(); } };
      return {
        start() { ph = "meet"; t = 0; S.from(); g.fx("ff-whee", { vol: .6 }); },
        tap(id) { if (ph !== "come") return; mine = +id; g.fx("tap"); g.buzz(30); },
        step(dt) {
          t += dt; if (ph === "act" || ph === "meet") S.step(dt); V.vy *= Math.pow(.35, dt); V.y = lerp(V.y, V.vy, 1 - Math.pow(.01, dt)); V.hurt = Math.max(0, V.hurt - dt * 1.3); for (const k in V.glow) if ((V.glow[k] -= dt * .8) <= 0) delete V.glow[k];
          if (ph === "meet") { if (S.over(4)) wave(); }
          else if (ph === "come") { if (!g.watch && t < secs()) g.clock(secs() - t, secs()); if (t > secs()) { ph = "wait"; g.clock(null); g.table(mine, bot, resolve, .2); } }
          else if (ph === "act" && S.over(won == null ? long : long + 3)) { if (won != null) { ph = "end"; g.scores = Array(n).fill(won ? lives : 0); g.score = g.scores[0]; g.finish(); } else { w++; wave(); } }
        },
        watch(c) {
          const { l, r } = g.watch; c.fillStyle = "#fff"; for (let i = 0; i < 46; i++) { const q = .3 + (i * 37 % 10) / 12, x = r - (i * 173.3 + g.t * 420 * q) % (r - l + 80) + 20; c.globalAlpha = q * .6; g.rr(x, 90 + i * 61.7 % 600, 10 + q * 26, 2 + q * 2, 2); c.fill(); } c.globalAlpha = 1;
          if (V.end) g.spr("gx-p_ring", r - 150, 330, 330 * g.ease.back((S.time - long) * 1.5)); D.forEach((d, k) => { if (d.id !== "engine") danger(c, d, k); }); rocket(c); crew(); D.forEach((d, k) => { if (d.id === "engine") danger(c, d, k); }); signs.forEach(q => sign(...q)); signs = [];
          hearts(l + 40, 40, 36); g.text(`${Math.min(w + 1, WAVES)} of ${WAVES}`, r - 75, 42, 28);
          title(g, ph === "meet" ? "Meet your crew! One job each" : V.msg || (D.length > 1 ? "Look out! Shout who's needed!" : "Look out!"), 76, 42, V.end || ph === "meet" ? g.GOLD : V.msg && V.hurt ? "#ffb0a8" : "#fff", 360);
        },
        draw(c) {
          const j = jobOf(0), up = ph === "come", said = mine >= 0; strip(g, ph === "meet" ? `Your job: ${j.name}` : ph === "act" ? S.time < 0 || !V.msg ? "Eyes on the TV!" : V.msg : up ? "Watch the TV! Is it your job?" : V.end != null ? V.msg : "Eyes on the TV!", up && !said);
          const top = g.top + 66, bh = Math.min(118, (g.H - top - 190) / 2), y0 = g.H - 2 * bh - 34; g.card(45, top, 300, y0 - top - 16, { r: 24, col: j.col }); const m = (y0 - top - 16), ch = Math.min(150, m - 58); if (!g.real && D.length && V.end == null) { // no TV to look at (the try-out page): say it here
            const z = Math.min(46, (m - 12) / D.length); D.forEach((d, k) => { const y = top + m / 2 + (k - (D.length - 1) / 2) * z; g.spr(PIC[d.id][d.v], 82, y, 0, { h: z * .9 }); g.words(V.done[k] ? V.done[k] > 0 ? d.job.ok : d.job.no : d.job.what[d.v], 112, y, 400, 21, { w: 800, mid: 1, col: "#fff", align: "left" }); }); hearts(195 - (LIVES - 1) * 13, top - 3, 21); } else { if (ch > 40) g.who(g.me.char, V.end || (V.done[D.findIndex(d => !d.i)] || 0) > 0 ? "happy" : V.hurt || V.end === false ? "sad" : said ? "go" : "idle", 195, top + ch + 10, ch); g.text(j.name, 195, top + m - 25, 34, { max: 270 }); hearts(195 - (LIVES - 1) * 13, top - 3, 21); }
          [0, 1].forEach(v => { const b = v * (bh + 14), on = mine === v && (up || ph === "wait"); if (on) { c.fillStyle = "#fff"; g.rr(16, y0 + b - 10, 358, bh + 25, 26); c.fill(); } g.button(String(v), 26, y0 + b, 338, bh - 4, (on && !j.pic ? "✓ " : "") + j.btn[v], { col: j.cols ? j.cols[v] : v ? "#5b6cf0" : g.GREEN, size: 32, off: !up }); if (j.pic) g.spr(j.pic[v], 60, y0 + b + bh / 2 - 2, 0, { h: 48, a: up ? 1 : .5 }); });
        },
      };
    },
  });

  /* ---------- G3. Alien Catwalk: dress an alien for the occasion ---------- */
  // Each part: its picture, then what sort of thing it is, for pretend players and the judges.
  const HATS = [["top", "posh wedding"], ["veil", "wedding"], ["cone", "silly work"], ["prop", "silly party"], ["crown", "posh famous"], ["night", "sleepy"], ["chef", "food work"], ["sun", "beach"]], HEADS = [["zog", "party"], ["cyclops", "wedding"], ["three", "scary"], ["squid", "beach"], ["cheese", "food silly"], ["bowl", "beach silly"], ["brain", "work scary"], ["telly", "sleepy famous"]];
  const BODS = [["tux", "posh wedding"], ["bride", "wedding"], ["hawaii", "beach party"], ["hero", "hero famous"], ["space", "work hero"], ["footie", "sport"], ["gown", "sleepy"], ["disco", "party famous"]], LEGS = [["wellies", "outdoors work"], ["heels", "posh party wedding"], ["flippers", "beach"], ["skates", "party sport"], ["tentacle", "scary beach"], ["slippers", "sleepy"], ["boots", "sport"], ["chicken", "silly food"]];
  const PARTS = [["ht_", HATS, "Hat"], ["hd_", HEADS, "Head"], ["bd_", BODS, "Outfit"], ["lg_", LEGS, "Legs"]];
  const THEMES = [["Off to a posh wedding", "wedding posh"], ["Two weeks in Benidorm", "beach party"], ["Looking for the loo in the dark", "sleepy silly"], ["First day at a new job", "work"], ["Tea with the King", "posh"], ["Cup final day", "sport"], ["Off to save the universe", "hero"], ["Last one on the dance floor", "party"], ["Sunday morning, no plans", "sleepy"], ["Camping in the pouring rain", "outdoors"], ["Winning the village bake-off", "food"], ["The world's worst burglar", "silly scary"], ["Halloween at Grandma's", "scary"], ["Got dressed in the dark", "silly"], ["Just won the lottery", "famous posh"], ["Learning to swim", "beach sport"], ["Fixing the boiler", "work outdoors"], ["Late for school", "sleepy silly"], ["Getting married on the beach", "wedding beach"], ["The new head teacher", "work scary"], ["Sports day, but for grown-ups", "sport silly"], ["Trying to look important", "posh famous"], ["Running a burger van", "food work"], ["Gone out to fetch the milk", "sleepy outdoors"], ["Meeting your partner's parents", "posh silly"], ["Superhero on their day off", "hero sleepy"], ["Lead singer in a terrible band", "famous party"], ["Lost at the garden centre", "outdoors silly"]];
  Fair.add({
    id: "catwalk", only: "space", tv: true, name: "Alien Catwalk", skill: "dressing up", icon: "xz-hd_zog", bg: "xship", secs: 0, most: 150, unit: "points", group: true, fits: [2, 6], music: "ff-silly", noScore: true,
    how: ["Dress your alien for the occasion on the TV.", "Then watch them all strut, and vote for the best."], art: [...PARTS.flatMap(([k, l]) => l.map(p => "xz-" + k + p[0])), "xz-veilback", "xz-runway", "xz-judge", "token", "mystery"],
    make(g) {
      const n = g.players.length, TWO = n === 2, S = showing(g), theme = g.pick(THEMES), wants = theme[1].split(" "), BUILD = 40, STRUT = 4.6, me = PARTS.map(() => (g.ri(0, 7) + g.seatOf(0) * 3) % 8) /* everybody starts with a different alien */, look = v => { v = clamp(Math.floor(v) || 0, 0, 4095); return [v >> 9, v >> 6 & 7, v >> 3 & 7, v & 7]; }, pack = p => p[0] * 512 + p[1] * 64 + p[2] * 8 + p[3];
      let ph = "theme", t = 0, all = [], order = [], votes = null, shown = [], mine = -1, marks = null, bump = [0, 0, 0, 0], long = 0; const suits = p => p.reduce((a, k, j) => a + (PARTS[j][1][k][1].split(" ").some(q => wants.includes(q)) ? 1 : 0), 0);
      // One alien, standing with its feet at x, y. u: how big one unit is. An alien is about 4.6 units tall. walk: where it is in its stride.
      function alien(x, y, u, p, o = {}) {
        const c = g.c, w = o.walk, s = w == null ? 0 : Math.sin(w), up = w == null ? 0 : Math.abs(Math.cos(w)) * .1, sway = w == null ? Math.sin(g.t * 2 + x) * .015 : s * .07, hat = HATS[p[0]][0]; c.save(); c.translate(x, y - (1.1 + up) * u); c.scale(o.fx ? -1 : 1, 1); if (o.shadow !== 0) { c.save(); c.translate(0, (1.1 + up) * u); g.shadow(0, 0, u * .75); c.restore(); }
        const legs = () => [-1, 1].forEach(k => g.spr("xz-lg_" + LEGS[p[3]][0], k * .24 * u, .06 * u - (w == null ? 0 : Math.max(0, k * Math.cos(w)) * .16 * u), 2.2 * u, { ay: .273, r: w == null ? 0 : k * s * .34, fx: k < 0 })); c.rotate(sway);
        const top = f => { c.save(); c.translate(0, -1.2 * u); c.rotate(-sway * 1.6 + (w == null ? Math.sin(g.t * 1.3 + x) * .03 : 0)); f(); c.restore(); }; if (hat === "veil") top(() => g.spr("xz-veilback", 0, -1.16 * u, 3.2 * u, { ay: .375 })); legs();
        g.spr("xz-bd_" + BODS[p[2]][0], 0, 0, 3.2 * u, { ay: .6875, sy: 1 + bump[2] * .1 * (o.mine || 0) }); top(() => { g.spr("xz-hd_" + HEADS[p[1]][0], 0, 0, 3.2 * u, { ay: .71875, sy: 1 + bump[1] * .1 * (o.mine || 0) }); g.spr("xz-ht_" + hat, 0, -1.16 * u - bump[0] * .2 * u * (o.mine || 0), 3.2 * u, { ay: .6406 }); }); c.restore();
      }
      const bot = () => pack(PARTS.map(([, l]) => { const good = l.map((q, k) => q[1].split(" ").some(z => wants.includes(z)) ? k : -1).filter(k => k >= 0); return good.length && g.rnd() < .62 ? g.pick(good) : g.ri(0, 7); }));
      function ready() { if (ph !== "build") return; ph = "wait"; g.clock(null); g.fx("camera"); g.table(pack(me), bot, a => { all = a.map(look); order = g.shuffle(a.map((_, s) => s)).map(g.fromSeat); ph = "strut"; t = 0; S.from(); long = n * STRUT + .3; order.forEach((i, k) => { S.at(k * STRUT + .05, () => { g.fx("whoosh"); g.fx("sp-boing", { rate: .8, vol: .4 }); }); [1.7, 2.2, 2.7].forEach(q => S.at(k * STRUT + q, () => { g.fx("camera", { vol: .7 }); if (g.watch) g.flash("#fff", .28); })); S.at(k * STRUT + 2.4, () => g.fx("cheer", { vol: .45 })); }); }); }
      function vote(i) { if (ph !== "vote") return; mine = i; ph = "tallying"; g.clock(null); g.fx("tap"); g.table(i, (p, k) => { const l = order.filter(q => q !== k), s = l.map(q => suits(all[q]) + g.rnd() * 2.2); return l[s.indexOf(Math.max(...s))]; }, count, .5, { who: true }); }
      function count(v) { votes = Array(n).fill(0); shown = Array(n).fill(0); v.forEach((q, k) => { if (q != null && q !== k && votes[q] != null) votes[q]++; }); ph = "count"; t = 0; S.from(); const drops = []; g.players.forEach((_, i) => { for (let k = 0; k < votes[i]; k++) drops.push(i); }); const mix = drops.map((i, k) => [i, (g.seatOf(i) * 7 + k * 5) % 11]).sort((a, b) => a[1] - b[1] || g.seatOf(a[0]) - g.seatOf(b[0])); mix.forEach(([i], k) => S.at(.7 + k * .55, () => { shown[i]++; g.fx("coin", { rate: 1 + shown[i] * .12 }); })); long = 1.2 + mix.length * .55; reveal(); }
      // Only two of you: a vote would always be a draw, so three judges give marks out of ten instead.
      function judge() { marks = Array(n); votes = Array(n).fill(0); shown = Array(n).fill(0); seats(g).forEach(i => { marks[i] = [0, 1, 2].map(() => clamp(3 + suits(all[i]) + g.ri(0, 3), 1, 10)); votes[i] = marks[i].reduce((a, b) => a + b, 0); }); ph = "count"; t = 0; S.from(); order.forEach((i, k) => [0, 1, 2].forEach(j => S.at(.9 + k * 2.6 + j * .65, () => { shown[i] += marks[i][j]; g.fx("ff-bell", { rate: .9 + marks[i][j] * .04 }); }))); long = 6.2; reveal(); }
      function reveal() { const hi = Math.max(...votes), l = seats(g).filter(i => votes[i] === hi); S.at(long, () => { champs = l; g.fx("fanfare"); g.fx("cheer"); g.confetti(); l.forEach(i => g.voice(g.players[i].char, "yay")); if (l.includes(0)) g.buzz([40, 40, 160]); }); } let champs = null;
      const now = () => { const T = S.time; return T < 0 ? -1 : Math.min(n - 1, Math.floor(T / STRUT)); }, tag = i => `Number ${order.indexOf(i) + 1}`;
      return {
        start() { ph = "theme"; t = 0; S.from(); g.fx("ff-tada"); },
        tap(id) { if (id === "ok") ready(); else if (id[0] === "v") vote(+id[1]); else if (ph === "build") { const k = +id[1]; me[k] = (me[k] + (id[0] === "n" ? 1 : 7)) % 8; bump[k] = 1; g.fx("pop", { rate: 1 + k * .08, vol: .7 }); } },
        step(dt) {
          t += dt; bump = bump.map(v => Math.max(0, v - dt * 6)); if (["theme", "strut", "count"].includes(ph)) S.step(dt);
          if (ph === "theme") { if (S.over(2.6)) { ph = "build"; t = 0; } } else if (ph === "build") { g.clock(BUILD - t, BUILD); if (t > BUILD) ready(); }
          else if (ph === "strut" && S.over(long)) { if (TWO) judge(); else { ph = "vote"; t = 0; } } else if (ph === "vote") { g.clock(18 - t, 18); if (t > 18) { const l = order.filter(i => i); vote(l[Math.floor(Math.random() * l.length)]); } } // too slow: a vote for anyone, so that nobody always gets it
          else if (ph === "count" && S.over(long + 4)) { ph = "end"; g.scores = votes.slice(); g.score = votes[0]; g.finish(); }
        },
        watch(c) {
          const { l, r } = g.watch, W = r - l; g.spr("xz-runway", 195, 700, Math.max(W, 1400), { ay: 1 }); const big = (s, col = g.GOLD) => title(g, s, 80, 44, col), said = theme[0], board = (s, col) => { const w = Math.min(560, W - 40); g.card(195 - w / 2, 130, w, 58, { r: 24, col: "#4a2fa8" }); g.text(s, 195, 160, 29, { max: w - 30, col }); };
          if (["theme", "build", "wait"].includes(ph)) { big(said); board(ph === "theme" ? "Tonight's theme" : "Dress your alien on your phone!", "#fff"); const q = Math.min(210, (W - 30) / n), h = Math.min(190, q * 1.15); seats(g).forEach((i, s) => { const x = 195 + (s - (n - 1) / 2) * q, y = 566; g.who(g.players[i].char, "idle", x - q * .2, y, h, { key: "b" + s }); const b = Math.min(120, q * .62), wag = Math.sin(g.t * 9 + s * 2) * .05; g.spr("mystery", x + q * .16, y + 8, b, { ay: 1, r: wag, sy: 1 + wag * .6 }); g.flag(g.players[i], x, y + 26, { w: q - 14 }); }); return; }
          if (ph === "strut") { const k = now(); if (k < 0) return; const i = order[k], T = S.time - k * STRUT, IN = 1.5, OUT = 3.2, x = T < IN ? lerp(r + 160, 195, g.ease.out(T / IN) * .35 + clamp(T / IN) * .65) : T < OUT ? 195 : lerp(195, l - 190, clamp((T - OUT) / (STRUT - OUT))), pose = T >= IN && T < OUT; [-1, 1].forEach(z => { c.fillStyle = "rgba(255,246,190,.17)"; c.beginPath(); c.moveTo(195 + z * 380, 60); const sx = clamp(x, l + 150, r - 150); c.lineTo(sx - 130, 580); c.lineTo(sx + 130, 580); c.fill(); }); alien(x, 572, 91, all[i], { walk: pose ? null : g.t * 9, fx: pose && Math.floor((T - IN) / .55) % 2 === 1 }); big(said); g.card(l + 24, 590, 190, 58, { r: 24, col: g.GOLD }); g.text(tag(i), l + 119, 620, 27); return; }
          const q = Math.min(TWO ? 330 : 240, (W - 20) / n), u = Math.min(74, q / 3), y = TWO ? 540 : 560; big(champs ? `${list(champs.map(i => g.players[i].name))} ${champs.length > 1 ? "win it!" : "wins it!"}` : ph === "count" ? TWO ? "Here come the marks…" : "Counting the votes…" : "Which is best? Vote on your phone!", champs ? g.GOLD : "#fff"); if (!champs) board(said, g.GOLD);
          order.forEach((i, k) => { const x = 195 + (k - (n - 1) / 2) * q * (TWO ? 1.5 : 1), top = champs && champs.includes(i); if (top) { c.fillStyle = "rgba(255,236,140,.3)"; c.beginPath(); c.ellipse(x, y - 2.2 * u, q * .5, 2.7 * u, 0, 0, 7); c.fill(); } alien(x, y - (top ? Math.abs(Math.sin(g.t * 5)) * 24 : 0), u, all[i], {}); if (champs) g.flag(g.players[i], x, y + 22, { w: Math.min(190, q - 12) }); else { g.card(x - 27, y + 18, 54, 46, { r: 20, col: g.GOLD }); g.text(k + 1, x, y + 42, 28); } if (!TWO) for (let v = 0; v < (shown[i] || 0); v++) g.spr("token", x + (v - (shown[i] - 1) / 2) * 36, y + 92, 42); });
          if (TWO && ph === "count") { g.spr("xz-judge", 195, 690, 300, { ay: 1 }); order.forEach((i, k) => { const x = 195 + (k ? 1 : -1) * q * .75, T = S.time - .9 - k * 2.6; [0, 1, 2].forEach(j => { if (T > j * .65) { g.card(x - 84 + j * 58, y + 66, 52, 52, { r: 12, col: "#fff" }); g.text(marks[i][j], x - 58 + j * 58, y + 93, 28, { col: g.GOLD }); } }); }); }
        },
        draw(c) {
          if (["theme", "build", "wait"].includes(ph)) {
            strip(g, theme[0], ph !== "wait"); const top = g.top + 60, bot = g.H - 92, hh = bot - top, u = Math.min(hh / 4.75, 118), feet = top + hh - 6; g.card(74, top, 242, hh, { r: 24, col: "#4a2fa8" }); alien(195, feet - 8, Math.min(u, 74), me, { mine: 1 }); if (ph !== "build") { if (ph === "wait") g.text("Eyes on the TV!", 195, g.H - 46, 32); else g.text("What will they wear?", 195, g.H - 46, 28, { max: 340 }); return; }
            const tall = Math.min(u, 74), ys = [4.0, 2.95, 1.75, .55].map(z => feet - 8 - z * tall), bh = Math.min(62, tall - 9); PARTS.forEach((_, k) => { const y = clamp(top + (k + .5) * hh / 4 * .0 + ys[k], top + bh / 2, bot - bh / 2 - 6) - bh / 2; [["p", 8, "◀"], ["n", 322, "▶"]].forEach(([d, x, s]) => g.button(d + k, x, y, 60, bh, s, { col: [g.RED, "#ff8a1c", g.BLUE, g.PURPLE][k], size: 26 })); }); g.button("ok", 45, g.H - 80, 300, 58, "Ready!", { col: g.GREEN, size: 30 }); return;
          }
          if (ph === "strut") { const k = now(); strip(g, k < 0 ? "Eyes on the TV!" : order[k] ? `${tag(order[k])}. What do you think?` : "Here comes yours!"); if (k >= 0) alien(195, g.H - 60, Math.min(92, (g.H - g.top - 130) / 4.7), all[order[k]], {}); return; }
          const can = ph === "vote"; strip(g, can ? "Tap the best one (not your own)" : champs ? champs.includes(0) ? "You won!" : `${list(champs.map(i => g.players[i].name))} won!` : TWO ? "What do the judges think?" : "Counting the votes…", can); const cols = n > 2 ? 2 : 1, rows = Math.ceil(n / cols), top = g.top + 62, h = (g.H - top - 12) / rows, wd = cols > 1 ? 178 : 366;
          order.forEach((i, k) => { const x = 12 + k % cols * 188, y = top + Math.floor(k / cols) * h, best = champs && champs.includes(i), bh = h - 12; g.card(x, y, wd, bh, { r: 18, col: best ? "#fff0b0" : i || !can ? "#e9e0ff" : "#c9c3dc", edge: mine === i ? g.GREEN : g.INK, lw: mine === i || best ? 7 : 4 }); alien(x + wd / 2 + 8, y + bh - 14, (bh - 20) / 4.7, all[i], { shadow: 0 }); g.text(k + 1, x + 22, y + 24, 24, { col: g.GOLD }); if (can && i) g.hit("v" + i, x, y, wd, bh); if (!i || champs) g.flag(g.players[i], x + wd / 2, y + bh - 32, { w: 120, label: i ? undefined : "Yours" }); if (votes && ph !== "vote") { if (TWO) g.text(shown[i], x + wd - 40, y + 32, 34); else for (let v = 0; v < shown[i]; v++) g.spr("token", x + wd - 22, y + 24 + v * 27, 30); } });
        },
      };
    },
  });

  /* ---------- G4. Paint the Planet: new paint covers old ---------- */
  Fair.add({
    id: "paintplanet", only: "space", tv: true, name: "Paint the Planet", skill: "territory", icon: "xz-planet", bg: "xspace", secs: 0, most: 140, unit: "%", group: true, duel: true, fits: [2, 6], music: "ff-jolly", noScore: true, poses: ["go"],
    how: ["Tap the planet where you want to splat your paint.", "New paint covers old. The most colour at the end wins!"], art: ["xz-planet", "xz-pf_idle", "xz-pf_happy", "xz-pf_ouch", "x-plat"],
    make(g) {
      const n = g.players.length, S = showing(g), ROUNDS = 6, SIZE = [27, 27, ...g.shuffle([23, 31, 36]), 40], WORD = ["", "", ...SIZE.slice(2, 5).map(v => v < 25 ? "small splats" : v > 33 ? "whopping splats" : "big splats"), "last go, giant splats!"], N = 72, own = new Int8Array(N * N).fill(-1), start = g.shuffle(g.players.map((_, s) => s)), name = i => g.players[i].name;
      // The edge of a splat, worked out before anybody picks, so every phone has the same one.
      const wobble = Array.from({ length: ROUNDS }, () => Array.from({ length: n }, () => [g.rf(0, 6.28), g.rf(0, 6.28), g.rf(.08, .15), g.rf(.05, .1), g.ri(1, 1e6)])), edge = (q, z, a) => z * (1 + q[2] * Math.sin(3 * a + q[0]) + q[3] * Math.sin(5 * a + q[1])), disc = [];
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + .5) / N * 200 - 100, y = (j + .5) / N * 200 - 100; if (x * x + y * y < 9900) disc.push([j * N + i, x, y]); }
      let r = 0, ph = "pick", t = 0, aim = null, drag = false, jobs = [], long = 0, msg = "", ouch = 0, seen = Array(n).fill(0), champs = null, final = null; const share = o => { const c = Array(n).fill(0); disc.forEach(([k]) => { if (o[k] >= 0) c[o[k]]++; }); return c.map(v => v / disc.length * 100); }; // by seat
      const spots = (x, y, z, q) => disc.filter(([, a, b]) => { const dx = a - x, dy = b - y, d2 = dx * dx + dy * dy; if (d2 > z * z * 1.6) return false; return Math.sqrt(d2) < edge(q, z, Math.atan2(dy, dx)); });
      const pack = (x, y) => (Math.round(x) + 100) * 1000 + Math.round(y) + 100, unpack = v => { v = Number.isFinite(v) && v > 0 ? v : 100100; let x = Math.floor(v / 1000) - 100, y = v % 1000 - 100; const d = Math.hypot(x, y); if (d > 96) { x *= 96 / d; y *= 96 / d; } return [x, y]; };
      // A pretend player has a look at a few places and picks the one that gains the most, and rather likes taking it off whoever is winning.
      const bot = (p, i) => { const s = g.seatOf(i), c = share(own), top = c.indexOf(Math.max(...c)); let best = null, bs = -1; for (let k = 0; k < 6; k++) { const a = g.rf(0, 6.283), d = Math.sqrt(g.rnd()) * 80, x = Math.cos(a) * d, y = Math.sin(a) * d; let v = 0; disc.forEach(([m, X, Y], z) => { if (z % 5 || (X - x) ** 2 + (Y - y) ** 2 > SIZE[r] ** 2) return; v += own[m] === s ? 0 : own[m] === top ? 1.35 : own[m] < 0 ? 1 : 1.15; }); v *= g.rf(.75, 1.2); if (v > bs) { bs = v; best = [x, y]; } } return pack(...best); };
      const next = () => { ph = "pick"; t = 0; aim = null; drag = false; };
      function fire(v) { if (ph !== "pick") return; ph = "wait"; g.clock(null); g.fx("tap"); g.table(v, bot, all => {
        // Whoever has the most goes first, so they get covered up, and whoever has the least goes last. That keeps everybody in it.
        const c = share(own), ord = start.slice().sort((a, b) => c[b] - c[a] || start.indexOf(a) - start.indexOf(b)), z = SIZE[r], rr = r; ph = "splat"; t = 0; S.from(); msg = ""; jobs = ord.map((s, k) => { const [x, y] = unpack(all[g.fromSeat(s)]); return { s, i: g.fromSeat(s), x, y, z, q: wobble[rr][s], at: .25 + k * .62, land: .25 + k * .62 + .5 }; });
        jobs.forEach(j => { spots(j.x, j.y, z, j.q).forEach(([m]) => { own[m] = j.s; }); const after = share(own); S.at(j.at, () => { j.out = 1; g.fx("whoosh", { rate: 1.1 }); g.voice(g.players[j.i].char, "go", { vol: j.i ? .35 : .7 }); }); S.at(j.land, () => { j.hit = 1; splat(j); seen = after; ouch = Math.hypot(j.x, j.y) < z + 18 ? .55 : ouch; g.fx("ff-splat", { rate: 1.15 - z / 160 }); g.shake(g.watch ? 7 : 4); if (!j.i) g.buzz(50); const p = at(j.x, j.y); g.burst(p.x, p.y, [COLS[j.s], "#fff"], 18, { v: 60 + p.k * 90, r: 5 }); }); });
        long = .25 + n * .62 + .9; if (r === ROUNDS - 1) { final = share(own).map(v => Math.round(v)); const hi = Math.max(...final), l = final.map((v, s) => v === hi ? g.fromSeat(s) : -1).filter(i => i >= 0); S.at(long, () => { champs = l; seen = final; g.fx("fanfare"); g.fx("cheer"); g.confetti(); l.forEach(i => g.voice(g.players[i].char, "yay")); }); long += 3.6; }
      }, .4); }
      /* --- the paint. flat: just the colours; globe: those laid over the planet, so that they take its craters and shading. Only redrawn when paint lands. --- */
      const Q = 560, flat = document.createElement("canvas"), globe = document.createElement("canvas"); flat.width = flat.height = globe.width = globe.height = Q; const fc = flat.getContext("2d"), gc = globe.getContext("2d"); let fresh = false;
      function blob(c, j, k = 1) { const n2 = 60; c.beginPath(); for (let a = 0; a < n2; a++) { const w = a / n2 * 6.2832, e = edge(j.q, j.z, w) * k; c.lineTo(j.x + Math.cos(w) * e, j.y + Math.sin(w) * e); } c.closePath(); }
      function splat(j) { const rnd = Fair.rng(j.q[4]), c = fc; c.save(); c.translate(Q / 2, Q / 2); c.scale(Q / 200, Q / 200); c.beginPath(); c.arc(0, 0, 99, 0, 7); c.clip(); c.fillStyle = COLS[j.s]; blob(c, j); c.fill(); for (let i = 0; i < 9; i++) { const w = rnd() * 6.28, d = j.z * (1.16 + rnd() * .22), z = j.z * (.03 + rnd() * .05); c.beginPath(); c.arc(j.x + Math.cos(w) * d, j.y + Math.sin(w) * d, z, 0, 7); c.fill(); } c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 2.2; c.lineCap = "round"; c.beginPath(); for (let a = 0; a < 9; a++) { const w = 3.5 + a * .11, e = edge(j.q, j.z, w) * .8; c.lineTo(j.x + Math.cos(w) * e, j.y + Math.sin(w) * e); } c.stroke(); c.restore(); fresh = false; }
      function mix() { const p = Fair.pic("xz-planet"); if (!p.ok) return; const c = gc, m = Q * .015; c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, Q, Q); c.save(); c.beginPath(); c.arc(Q / 2, Q / 2, Q / 2 - 1, 0, 7); c.clip(); c.drawImage(p.im, -m, -m, Q + m * 2, Q + m * 2); c.globalCompositeOperation = "multiply"; c.drawImage(flat, 0, 0); c.restore(); c.globalCompositeOperation = "source-over"; fresh = true; }
      const ball = () => g.watch ? { x: 195, y: 392, r: 244 } : { x: 195, y: (g.top + 58 + g.H - 92) / 2, r: Math.min(178, (g.H - 92 - g.top - 66) / 2) }, at = (x, y) => { const b = ball(); return { x: b.x + x * b.r / 100, y: b.y + y * b.r / 100, k: b.r / 100 }; };
      const home = i => { const s = g.seatOf(i), side = s % 2 ? 1 : -1, m = Math.floor(s / 2), k = Math.ceil((n - (s % 2)) / 2), e = g.watch, w = Math.min(210, 195 - 244 - e.l - 24), x = side < 0 ? Math.max(e.l + w / 2 + 8, 195 - 420) : Math.min(e.r - w / 2 - 8, 195 + 420); return { w, x: x + side * (k > 2 && m === 1 ? -8 : 0), y: k === 1 ? 430 : k === 2 ? 320 + m * 230 : 262 + m * 176, h: k > 2 ? 104 : 140 }; };
      function world(c) {
        if (!fresh) mix(); const b = ball(), sq = ouch ? Math.sin(ouch * 26) * ouch * .035 : 0; c.fillStyle = "rgba(190,170,255,.2)"; c.beginPath(); c.arc(b.x, b.y, b.r * 1.09, 0, 7); c.fill(); c.save(); c.translate(b.x, b.y); c.scale(1 + sq, 1 - sq); c.drawImage(globe, -b.r, -b.r, b.r * 2, b.r * 2); g.spr(ouch > .1 ? "xz-pf_ouch" : champs ? "xz-pf_happy" : "xz-pf_idle", 0, 0, b.r * .95, { a: g.watch ? 1 : .85 }); c.restore();
        if (g.watch) jobs.forEach(j => { if (!j.out || j.hit) return; const k = clamp((S.time - j.at) / .5), a = home(j.i), p = at(j.x, j.y), x = lerp(a.x, p.x, k), y = lerp(a.y - a.h * .7, p.y, k) - Math.sin(k * 3.14) * 90, z = lerp(20, 34, Math.sin(k * 3.14)); c.fillStyle = COLS[j.s]; for (let i = 3; i >= 0; i--) { c.globalAlpha = i ? .3 : 1; c.beginPath(); c.arc(lerp(x, lerp(a.x, p.x, Math.max(0, k - i * .06)), i ? 1 : 0), y + i * 5, z * (1 - i * .18), 0, 7); c.fill(); } c.globalAlpha = 1; c.fillStyle = "rgba(255,255,255,.6)"; c.beginPath(); c.arc(x - z * .3, y - z * .35, z * .22, 0, 7); c.fill(); });
      }
      const pc = s => Math.round(seen[s]) + "%", point = p => { const b = ball(), x = (p.x - b.x) / b.r * 100, y = (p.y - b.y) / b.r * 100, d = Math.hypot(x, y); if (d > 125 && !drag) return; aim = d > 95 ? [x * 95 / d, y * 95 / d] : [x, y]; };
      return {
        start: next, tap(id) { if (id === "go" && aim) fire(pack(...aim)); }, down(p) { if (ph === "pick") { point(p); drag = !!aim; } }, move(p) { if (drag && ph === "pick") point(p); }, up() { drag = false; },
        step(dt) {
          t += dt; ouch = Math.max(0, ouch - dt); if (ph === "splat") S.step(dt); if (ph === "pick") { const L = r ? 10 : 14; g.clock(L - t, L); if (t > L) { if (!aim) { const a = Math.random() * 6.28, d = Math.random() * 70; aim = [Math.cos(a) * d, Math.sin(a) * d]; } fire(pack(...aim)); } }
          else if (ph === "splat" && S.over(long)) { if (++r >= ROUNDS) { r = ROUNDS - 1; ph = "end"; g.scores = g.players.map((_, i) => final[g.seatOf(i)]); g.score = g.scores[0]; g.finish(); } else next(); }
        },
        watch(c) {
          world(c); g.players.forEach((p, i) => { const s = g.seatOf(i), q = home(i), j = jobs.find(z => z.i === i), go = ph === "splat" && j && j.out && S.time < j.at + .6, win = champs && champs.includes(i); g.spr("x-plat", q.x, q.y - 4, q.h * 1.15, { ay: .14 }); g.who(p.char, win ? "happy" : champs ? "sad" : go ? "go" : "idle", q.x, q.y, q.h, { shadow: 0, key: "p" + s, fx: q.x > 195 && go }); const x = q.x, w = q.w; g.card(x - w / 2, q.y + 16, w, 48, { r: 20, col: COLS[s] }); g.text(pc(s), x + w / 2 - 40, q.y + 41, 27, { max: 62 }); g.text(p.name, x - 34, q.y + 41, 23, { max: w - 92 }); });
          title(g, champs ? `${list(champs.map(name))} ${champs.length > 1 ? "win!" : "wins!"}` : ph === "splat" ? "Splat!" : `Round ${r + 1} of ${ROUNDS}${WORD[r] ? ": " + WORD[r] : ": pick your spot!"}`, 84, 42, champs ? g.GOLD : "#fff");
        },
        draw(c) {
          const s = g.seatOf(0), go = ph === "pick"; strip(g, champs ? champs.includes(0) ? "You win!" : `${list(champs.map(name))} ${champs.length > 1 ? "win!" : "wins!"}` : go ? aim ? "Happy with that?" : `You're ${NAMES[s]}. Tap your spot!` : ph === "splat" && S.time > 0 ? `You have ${pc(s)}` : "Eyes on the TV!", go); world(c);
          if ((go || ph === "wait") && aim) { const p = at(...aim), z = SIZE[r] * p.k; c.save(); const b = ball(); c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.clip(); c.globalAlpha = .45; c.fillStyle = COLS[s]; c.beginPath(); c.arc(p.x, p.y, z, 0, 7); c.fill(); c.restore(); [[8, g.INK], [4, "#fff"]].forEach(([w, k]) => { c.lineWidth = w; c.strokeStyle = k; c.beginPath(); c.arc(p.x, p.y, z * (1 + Math.sin(g.t * 6) * .03), 0, 7); c.stroke(); c.beginPath(); c.moveTo(p.x - 9, p.y); c.lineTo(p.x + 9, p.y); c.moveTo(p.x, p.y - 9); c.lineTo(p.x, p.y + 9); c.stroke(); }); }
          if (go) g.button("go", 45, g.H - 82, 300, 60, aim ? "Splat!" : `Go ${r + 1} of ${ROUNDS}`, { col: COLS[s], size: 32, off: !aim }); else { const w = 366 / n; seats(g).forEach((i, k) => { const x = 12 + w * k; g.card(x + 3, g.H - 74, w - 6, 56, { r: 16, col: COLS[k], edge: i ? g.INK : "#fff" }); g.text(pc(k), x + w / 2, g.H - 45, 22, { max: w - 16 }); }); }
        },
      };
    },
  });
})();
