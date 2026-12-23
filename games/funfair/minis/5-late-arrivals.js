/* Quick Duck, Up Up and Away, Hoopla, Full House */
(function () {
  "use strict";
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  // Everybody's score along the bottom, you first.
  const tally = (g, pts) => { const n = g.players.length, w = 366 / n; g.card(12, g.H - 66, 366, 56, { r: 20 }); g.players.forEach((p, i) => { const x = 12 + w * (i + .5), many = n > 4; g.spr(`c-${p.char}-idle`, x - (many ? 15 : 22), g.H - 38, 0, { h: many ? 42 : 56, key: "tally" + i }); g.words(pts[i], x + (many ? 14 : 18), g.H - 54 + (many ? 3 : 0), 50, many ? 20 : 25, { w: 800, col: i ? g.INK : g.RED }); }); };

  /* ---------- 31. Quick Duck: tap when the golden one pops up, and not before ---------- */
  Fair.add({
    id: "quickduck", tv: true, most: 110, name: "Quick Duck", skill: "reactions", icon: "bob_gold", bg: "stallbg", secs: 0, unit: "points", group: true, duel: true, fits: [2, 6], music: "ff-tense", noScore: true,
    how: ["Tap the moment the golden duck pops up. It's the one with the crown!", "Fastest scores most. Tap for anything else and you lose a point."], art: ["bob_gold", "bob_yellow", "bob_pink", "pigeon", "pl_alien", "coco_nut", "pz_boot"],
    make(g) {
      const n = g.players.length, pts = Array(n).fill(0), ROUNDS = 7, FAKE = ["bob_yellow", "bob_pink", "pigeon", "pl_alien", "coco_nut", "pz_boot"]; let r = 0, ph = "", t = 0, line = [], at = 0, mine = null, all = null, got = [], up = 0;
      // What pops up is dealt from the shared dice, so every phone shows the same thing: some decoys, then the duck.
      function deal() { const k = r === 0 ? 0 : g.ri(0, 3); line = Array.from({ length: k }, () => ({ s: g.rnd() < .4 ? "bob_yellow" : g.pick(FAKE), wait: g.rf(.7, 1.9) })).concat({ s: "bob_gold", wait: g.rf(.8, 2.4) }); at = -1; ph = "wait"; t = 0; mine = null; all = null; got = []; up = 0; g.fx("drumroll-short", { vol: .4 }); }
      const bot = () => g.rnd() < .09 ? -1 : Math.round(g.rf(380, 560) + g.rnd() * g.rnd() * 420);
      function send(v) { if (mine != null) return; mine = v; if (v < 0) { g.fx("wrong"); g.voice(g.me.char, "aww"); g.buzz(120); } else if (v < 3000) { g.fx("ff-squeak"); g.buzz(40); } }
      function tell() { ph = "sent"; t = 0; g.table(mine, bot, a => { all = a.map(v => Number.isFinite(v) ? v : 3000); ph = "tell"; t = 0; const good = all.map((v, i) => i).filter(i => all[i] >= 0 && all[i] < 3000).sort((a, b) => all[a] - all[b]), PAY = n > 3 ? [3, 2, 1] : n > 2 ? [2, 1] : [1]; got = all.map((v, i) => v < 0 ? -1 : 0); good.forEach(i => { const place = good.filter(q => all[q] < all[i]).length; got[i] = PAY[place] || 0; }); got.forEach((v, i) => pts[i] = Math.max(0, pts[i] + v)); if (good[0] === 0) { g.fx("cheer"); g.voice(g.me.char, "yay"); g.burst(195, g.by(440), [g.GOLD, "#fff"], 30, { v: 340 }); } else { g.fx(good.length ? "right" : "trombone"); if (good.length) g.voice(g.players[good[0]].char, "yay"); } }, .2); }
      return {
        start: deal,
        down() { if (mine != null || (ph !== "wait" && ph !== "up")) return; if (ph === "up" && line[at].s === "bob_gold") { send(Math.round(t * 1000)); tell(); } else { send(-1); g.shake(8); } },
        step(dt) {
          t += dt; up = lerp(up, ph === "up" || ((ph === "sent" || ph === "tell") && at >= 0) ? 1 : 0, 1 - Math.pow(.00001, dt));
          if (ph === "wait" && t > line[at + 1].wait) { at++; ph = "up"; t = 0; up = .55; g.fx("pop"); if (line[at].s === "bob_gold") g.fx("ff-bell"); }
          else if (ph === "up") { const gold = line[at].s === "bob_gold"; if (!gold && t > .75) { ph = "wait"; t = 0; } else if (gold && t > .12 && mine != null && mine < 0) tell(); else if (gold && t > 2.5) { send(3000); tell(); } }
          else if (ph === "tell" && t > 3) { if (++r >= ROUNDS) { r = ROUNDS - 1; ph = "end"; g.scores = pts.slice(); g.score = pts[0]; g.finish(); } else deal(); }
        },
        watch(c) {
          const { l, r: R } = g.watch, hole = 400, cur = at >= 0 ? line[at] : null, told = all && (ph === "tell" || ph === "end"), w = Math.min(220, (R - l) / n), h = Math.min(180, w * .95); c.save(); c.beginPath(); c.rect(-60, 60, 510, hole - 58); c.clip();
          if (cur && up > .02) { const gold = cur.s === "bob_gold", [pw, ph2] = g.size(cur.s), s = Math.min(290 / pw, 250 / ph2); if (gold) { c.save(); c.translate(195, hole - 130 * up); c.rotate(g.t * .6); c.fillStyle = `rgba(255,236,150,${.55 * up})`; for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(-28, -300); c.lineTo(28, -300); c.fill(); } c.restore(); } g.spr(cur.s, 195, hole + 12 + (1 - up) * ph2 * s, pw * s, { ay: 1, r: Math.sin(g.t * 9) * .04 }); }
          c.restore(); c.fillStyle = "#8a5228"; g.rr(-30, hole - 4, 450, 34, 10); c.fill(); c.fillStyle = "#c98a4b"; g.rr(-30, hole - 10, 450, 18, 9); c.fill();
          const best = told ? got.indexOf(Math.max(...got)) : -1; g.text(told ? (got[best] > 0 ? `${g.players[best].name} was quickest!` : "Nobody got it!") : cur && cur.s === "bob_gold" && up > .5 ? "Quack! Tap it!" : "Wait for the golden duck\u2026", 195, 88, 36, { max: R - l - 60, col: told && got[best] > 0 ? g.GOLD : "#fff" });
          g.players.map((_, s) => g.fromSeat(s)).forEach((i, s) => { const x = 195 + (s - (n - 1) / 2) * w, y = 618; g.who(g.players[i].char, told ? (got[i] > 0 ? "happy" : got[i] < 0 || all[i] >= 3000 ? "sad" : "idle") : "idle", x, y, h, { key: "q" + s }); g.flag(g.players[i], x, y + 8, { w: w - 24 }); g.card(x + h * .34, y - 52, 60, 48, { col: g.GOLD, r: 16 }); g.words(pts[i], x + h * .34 + 30, y - 27, 60, 32, { w: 800, mid: 1 }); if (told) g.text(all[i] < 0 ? "Too soon!" : all[i] >= 3000 ? "Missed it" : (all[i] / 1000).toFixed(2) + " s", x, y - h - 8, 28, { max: w - 8, col: got[i] > 0 ? g.GOLD : got[i] < 0 ? "#ffb0a8" : "#fff" }); }); g.text(`Go ${r + 1} of ${ROUNDS}`, 195, 130, 22);
        },
        draw(c) {
          const y = g.by(560), hole = y - 6, cur = at >= 0 ? line[at] : null; c.save(); g.rr(40, 0, 310, hole + 2, 0); c.clip();
          if (cur && up > .02) { const gold = cur.s === "bob_gold", [w, h] = g.size(cur.s), s = Math.min(200 / w, 190 / h); if (gold) { c.save(); c.translate(195, hole - 100 * up); c.rotate(g.t * .6); c.fillStyle = `rgba(255,236,150,${.55 * up})`; for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(-20, -210); c.lineTo(20, -210); c.fill(); } c.restore(); } g.spr(cur.s, 195, hole + 12 + (1 - up) * h * s, w * s, { ay: 1, r: Math.sin(g.t * 9) * .04 }); }
          c.restore(); c.fillStyle = "#8a5228"; g.rr(24, hole - 4, 342, 26, 8); c.fill(); c.fillStyle = "#c98a4b"; g.rr(24, hole - 8, 342, 14, 7); c.fill();
          if (ph === "wait" || ph === "up") { g.card(40, g.top + 6, 310, 46, { col: mine === -1 ? "#ffd0ca" : g.CREAM }); g.words(mine === -1 ? "Too soon! Wait for the next go." : "Wait for the golden duck…", 195, g.top + 15, 300, 21, { w: 800 }); }
          else if (ph === "sent" || (ph === "tell" && !all)) { g.card(40, g.top + 6, 310, 46); g.words("Waiting for the others…", 195, g.top + 15, 300, 21, { w: 800 }); }
          if (all && (ph === "tell" || ph === "end")) { const o = all.map((_, i) => i).sort((a, b) => (all[a] < 0 ? 9999 : all[a]) - (all[b] < 0 ? 9999 : all[b])), rh = Math.min(48, (hole - g.top - 200) / n + 14); o.forEach((i, k) => { const q = g.ease.back(clamp(t * 4 - k * .5)); if (q <= 0) return; const yy = g.top + 4 + k * rh; c.save(); c.translate(195, yy + rh / 2); c.scale(q, q); c.translate(-195, -(yy + rh / 2)); g.card(34, yy, 322, rh - 6, { r: 15, lw: 3, col: k === 0 && got[i] > 0 ? g.GOLD : g.CREAM }); g.spr(`c-${g.players[i].char}-${got[i] > 0 ? "happy" : got[i] < 0 ? "sad" : "idle"}`, 60, yy + rh / 2 - 3, 0, { h: rh, key: "r" + i }); g.words(i ? g.players[i].name : "You", 86, yy + rh / 2 - 3, 130, 18, { w: 800, align: "left", mid: 1 }); g.words(all[i] < 0 ? "Too soon" : all[i] >= 3000 ? "Missed it" : (all[i] / 1000).toFixed(2) + " s", 256, yy + rh / 2 - 3, 100, 18, { w: 800, mid: 1 }); g.words(got[i] > 0 ? "+" + got[i] : got[i] < 0 ? "\u22121" : "", 332, yy + rh / 2 - 3, 40, 21, { w: 800, mid: 1, col: got[i] < 0 ? g.RED : "#1f8a35" }); c.restore(); }); }
          g.text(`Go ${r + 1} of ${ROUNDS}`, 195, g.H - 88, 18); tally(g, pts);
        },
      };
    },
  });

  /* ---------- 32. Up, Up and Away: stay in the balloon, or jump while you can ---------- */
  Fair.add({
    id: "flight", tv: true, most: 170, name: "Up, Up and Away", skill: "nerve", icon: "ha_balloon", bg: "sky", secs: 0, unit: "points", group: true, fits: [2, 6], music: "ff-waltz", noScore: true, poses: ["fly", "happy", "sad"],
    how: ["You're all in one balloon. The higher you jump from, the more you score.", "But it could pop at any moment, and then you get nothing!"], art: ["ha_balloon", "ha_basket", "cloud", "puff_blue"],
    make(g) {
      const n = g.players.length, pts = Array(n).fill(0), WORTH = [2, 3, 5, 7, 10, 14, 19, 25], RISK = [0, .09, .15, .21, .28, .35, .43, 1], FLIGHTS = 3; let f = 0, k = 0, ph = "", t = 0, inIt = [], pop = 9, high = 0, out = [], mine = -1, burstAt = null, best = Array(n).fill(0);
      const clouds = Array.from({ length: 9 }, (_, i) => ({ x: Math.random() * 420 - 15, y: -i * 170 - 60 - Math.random() * 90, s: .6 + Math.random() * .8 }));
      // Where it will pop is settled by the shared dice before anybody chooses.
      function takeOff() { pop = RISK.findIndex(q => g.rnd() < q); inIt = g.players.map((_, i) => i); k = 0; ph = "rise"; t = 0; out = []; burstAt = null; best.fill(0); g.fx("ff-whee", { vol: .7 }); }
      const nerve = g.players.map(() => g.rf(.75, 1.5)), bot = (p, i) => { if (!inIt.includes(i)) return -1; const lose = RISK[k + 1] * WORTH[k], gain = (1 - RISK[k + 1]) * (WORTH[k + 1] - WORTH[k]); return g.rnd() < clamp(.5 + (lose - gain * nerve[g.seatOf(i)]) * .42, .02, .97) ? 1 : 0; };
      function choose(v) { if (ph !== "pick") return; mine = v; ph = "wait"; t = 0; g.clock(null); if (v >= 0) g.fx("tap"); g.table(v, bot, all => {
        const go = inIt.filter(i => all[i] === 1); inIt = inIt.filter(i => all[i] !== 1); go.forEach((i, m) => { best[i] = WORTH[k]; pts[i] += WORTH[k]; out.push({ i, t: -m * .18, x: 195 + (m - (go.length - 1) / 2) * 64, got: WORTH[k] }); g.after(m * .18, () => { g.voice(g.players[i].char, "go", { vol: i ? .6 : 1 }); g.fx("whoosh"); }); }); ph = "jump"; t = 0;
      }, inIt.includes(0) ? .5 : .9); }
      return {
        start: takeOff, tap(id) { choose(id === "jump" ? 1 : 0); },
        step(dt) {
          t += dt; high = lerp(high, ph === "land" ? 0 : k + 1, 1 - Math.pow(.18, dt)); out.forEach(o => { o.t += dt; });
          if (ph === "rise" && t > (k ? 1.1 : 1.5)) { if (k === pop) { ph = "bang"; t = 0; burstAt = high; g.fx("ff-bang"); g.fx("pop"); g.shake(18); g.flash("#fff", .6); g.buzz([80, 40, 140]); g.burst(195, 250, [g.RED, g.GOLD, "#fff", g.BLUE], 60, { v: 480, r: 8 }); inIt.forEach((i, m) => g.after(.3 + m * .15, () => g.voice(g.players[i].char, "aww", { vol: i ? .6 : 1 }))); g.after(.5, () => g.fx("slide-whistle")); } else { ph = "pick"; t = 0; mine = -1; if (k > 2) g.fx("ff-creak", { vol: .5 }); if (!inIt.includes(0)) choose(-1); } }
          else if (ph === "pick") { g.clock(7 - t, 7); if (t > 7) choose(1); }
          else if (ph === "jump" && t > (out.length && out[out.length - 1].t < 1 ? 1.1 : .5)) { if (!inIt.length) { ph = "land"; t = 0; g.fx("cheer"); } else { k++; ph = "rise"; t = 0; } }
          else if (ph === "bang" && t > 2.2) { ph = "land"; t = 0; }
          else if (ph === "land" && t > 2.6) { if (++f >= FLIGHTS) { f = FLIGHTS - 1; ph = "end"; g.scores = pts.slice(); g.score = pts[0]; g.finish(); } else takeOff(); }
        },
        watch(c) {
          // The same trip, with the whole sky to do it in.
          const { l, r } = g.watch, W = r - l, lift = high * 420, tall = W * 2, top = g.H + 260 - tall + lift; c.fillStyle = "#1c3f9c"; c.fillRect(l, 0, W, g.H); if (top > 0) { const q = c.createLinearGradient(0, top - 1900, 0, top + 2); q.addColorStop(0, "#1c3f9c"); q.addColorStop(1, "#1696ea"); c.fillStyle = q; c.fillRect(l, 0, W, top + 2); } if (top < g.H) g.spr("bg-sky", 195, top, W, { ay: 0 });
          clouds.forEach((q, i) => { const y = ((q.y + lift * q.s) % 1530 + 1530) % 1530 - 200; if (lift > 120 && y > -160 && y < g.H + 80) g.spr("cloud", l + (q.x + 15) / 420 * W + Math.sin(g.t * .3 + q.y) * 14, y, 200 * q.s, { a: .9 * clamp((lift - 120) / 150) }); });
          const scared = clamp((k - 2) / 5) * (ph === "pick" || ph === "wait" || ph === "rise" ? 1 : 0), sway = Math.sin(g.t * 1.3) * 14, x = 195 + sway + Math.sin(g.t * 38) * 4 * scared, by = 500 + Math.sin(g.t * 1.9) * 6, gone = ph === "bang" || (ph === "land" && burstAt != null), drop = ph === "bang" ? t * t * 420 : ph === "land" && burstAt != null ? 1500 : 0, away = ph === "land" && burstAt == null ? t * t * 200 : 0;
          if (!gone) g.spr("ha_balloon", x, by - 34 - away, 0, { h: 350, ay: 1, r: sway * .003, sx: 1 + scared * Math.sin(g.t * 11) * .025 });
          if (ph !== "land" || burstAt == null) { const L = inIt.slice().sort((a, b) => g.seatOf(a) - g.seatOf(b)); g.inside("ha_basket", x, by + 76 + drop - away, 226, { cy: .15, rx: .41, ry: .085 }, () => L.forEach((i, m) => g.spr(`c-${g.players[i].char}-${gone || scared > .5 ? "sad" : "idle"}`, (m - (L.length - 1) / 2) * Math.min(54, 128 / Math.max(1, L.length - 1)), 42 + (m % 2 ? 0 : 6), 0, { h: 114, ay: 1, r: gone ? Math.sin(t * 9 + m) * .3 : 0, key: "b" + i, ride: 1 })), { r: gone ? t * .8 : sway * .003 }); }
          for (const o of out) { if (o.t < 0 || o.t > 3) continue; const q = o.t, p = g.players[o.i], side = o.x === 195 ? (o.i % 2 ? 1 : -1) * 40 : o.x - 195, yy = by - 10 - Math.sin(clamp(q * 2.4) * 3.14) * 50 + q * 120, xx = 195 + side + side * q * 1.6 + Math.sin(q * 3 + o.x) * 16; if (q > .3) { const s = 1.35 * g.ease.back(clamp((q - .3) * 4)); c.save(); c.translate(xx, yy - 126); c.scale(s, s); c.fillStyle = (Fair.CHARS[p.char] || {}).col || g.RED; c.strokeStyle = g.INK; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 42, Math.PI, 0); for (let i = 0; i < 4; i++) c.quadraticCurveTo(31.5 - i * 21, -13, 21 - i * 21, 0); c.closePath(); c.fill(); c.stroke(); c.lineWidth = 2; c.beginPath(); [-42, -21, 0, 21, 42].forEach(a => { c.moveTo(a, 0); c.lineTo(0, 44); }); c.stroke(); c.restore(); } g.spr(`c-${p.char}-${q < .3 ? "fly" : "happy"}`, xx, yy, 0, { h: 104, ay: 1, r: Math.sin(q * 4) * .1, key: "o" + o.i }); if (q < 1.8) g.text("+" + o.got, xx + 56, yy - 80, 42, { col: g.GOLD }); }
          if (gone && ph === "bang") g.text("POP!", 195, 300, 110 * g.ease.back(t * 5) + .1, { col: g.RED, stroke: "#fff" });
          g.text(ph === "bang" ? (inIt.length ? "They held on too long!" : "POP!") : ph === "land" ? (burstAt == null ? "Everybody got out!" : "Down they go!") : `${WORTH[k]} points if you jump up here`, 195, 92, 36, { max: W - 60 }); g.text(`Flight ${f + 1} of ${FLIGHTS}`, 195, 138, 22); g.tally(pts, 630);
        },
        draw(c) {
          // the fair drops away below; above it the sky goes on up, getting deeper
          const lift = high * 250, edge = lift + (g.H - 780 * Math.max(1, g.H / 780)); if (lift > 1) { const q = c.createLinearGradient(0, edge - 1900, 0, edge + 2); q.addColorStop(0, "#1c3f9c"); q.addColorStop(1, "#1696ea"); c.fillStyle = q; c.fillRect(0, 0, 390, g.H); if (edge < g.H) { c.save(); c.translate(0, lift); g.bg(); c.restore(); } }
          clouds.forEach(q => { const y = ((q.y + lift * 1.25 * q.s) % 1530 + 1530) % 1530 - 200; if (lift > 120 && y > -160 && y < g.H + 80) g.spr("cloud", q.x + Math.sin(g.t * .3 + q.y) * 14, y, 130 * q.s, { a: .9 * clamp((lift - 120) / 150) }); });
          const base = g.H - 262, sway = Math.sin(g.t * 1.3) * 10, scared = clamp((k - 2) / 5) * (ph === "pick" || ph === "wait" || ph === "rise" ? 1 : 0), jig = Math.sin(g.t * 38) * 3.5 * scared, x = 195 + sway + jig, by = base + Math.sin(g.t * 1.9) * 5, room = Math.min(340, by - g.top - 62);
          const gone = ph === "bang" || (ph === "land" && burstAt != null), drop = ph === "bang" ? t * t * 420 : ph === "land" && burstAt != null ? 1500 : 0, away = ph === "land" && burstAt == null ? t * t * 200 : 0;
          if (!gone) g.spr("ha_balloon", x, by - 34 - away, 0, { h: room, ay: 1, r: sway * .003, sx: 1 + scared * Math.sin(g.t * 11) * .025 }); 
          if (ph !== "land" || burstAt == null) { const l = inIt; g.inside("ha_basket", x, by + 62 + drop - away, 184, { cy: .15, rx: .41, ry: .085 }, () => l.forEach((i, m) => g.spr(`c-${g.players[i].char}-${gone || scared > .5 ? "sad" : "idle"}`, (m - (l.length - 1) / 2) * Math.min(44, 104 / Math.max(1, l.length - 1)), 34 + (m % 2 ? 0 : 5), 0, { h: 92, ay: 1, r: gone ? Math.sin(t * 9 + m) * .3 : 0, key: "b" + i, ride: 1 })), { r: gone ? t * .8 : sway * .003 }); }
          for (const o of out) { if (o.t < 0 || o.t > 3) continue; const q = o.t, yy = by - 10 - Math.sin(clamp(q * 2.4) * 3.14) * 40 + q * 150, xx = o.x + (o.x - 195) * q * .5 + Math.sin(q * 3 + o.x) * 16; if (q > .3) { const s = g.ease.back(clamp((q - .3) * 4)), p = g.players[o.i]; c.save(); c.translate(xx, yy - 96); c.scale(s, s); c.fillStyle = (Fair.CHARS[p.char] || {}).col || g.RED; c.strokeStyle = g.INK; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 42, Math.PI, 0); for (let i = 0; i < 4; i++) c.quadraticCurveTo(31.5 - i * 21, -13, 21 - i * 21, 0); c.closePath(); c.fill(); c.stroke(); c.lineWidth = 2; c.beginPath(); [-42, -21, 0, 21, 42].forEach(a => { c.moveTo(a, 0); c.lineTo(0, 44); }); c.stroke(); c.restore(); } g.spr(`c-${g.players[o.i].char}-${q < .3 ? "fly" : "happy"}`, xx, yy, 0, { h: 78, ay: 1, r: Math.sin(q * 4) * .1, key: "o" + o.i }); if (q < 1.8) g.text("+" + o.got, xx + 34, yy - 60, 30, { col: o.i ? "#fff" : g.GOLD }); }
          g.card(12, g.top + 4, 178, 44, { r: 20 }); g.words(`Flight ${f + 1} of ${FLIGHTS}`, 101, g.top + 13, 160, 20, { w: 800 }); if (ph !== "land") { g.card(200, g.top + 4, 178, 44, { r: 20, col: g.GOLD }); g.words(`${WORTH[k]} points up here`, 289, g.top + 13, 166, 18.5, { w: 800 }); }
          if (gone && ph === "bang") g.text("POP!", 195, 300, 74 * g.ease.back(t * 5) + .1, { col: g.RED, stroke: "#fff" });
          const y = g.H - 172; if (ph === "pick" && inIt.includes(0)) { g.button("stay", 14, y, 174, 84, "Stay", { col: g.BLUE, sub: `Next stop ${WORTH[k + 1]}`, size: 30 }); g.button("jump", 202, y, 174, 84, "Jump!", { col: g.GREEN, sub: `Take ${WORTH[k]} now`, size: 30 }); }
          else { const s = ph === "land" ? (best[0] ? `You jumped for ${best[0]}!` : "You held on too long!") : ph === "bang" ? (inIt.includes(0) ? "Nothing this time!" : `Phew! You got out with ${best[0]}.`) : !inIt.includes(0) ? `You're safely down with ${best[0]}.` : ph === "wait" ? "Waiting for the others…" : "Up we go…"; g.card(30, y + 14, 330, 54, { r: 22 }); g.words(s, 195, y + 28, 316, 21, { w: 800 }); }
          tally(g, pts);
        },
      };
    },
  });

  /* ---------- 33. Hoopla: throw a ring over a prize as it comes round ---------- */
  const HOOP = [["pz_crown", 40, 15, 46], ["pz_cup", 25, 19, 62], ["bob_gold", 25, 19, 46], ["pl_uni", 15, 24, 62], ["pz_teddy", 10, 28, 72], ["pl_penguin", 10, 27, 64], ["bob_blue", 15, 22, 44], ["pl_alien", 10, 27, 60]];
  Fair.add({
    id: "hoopla", tv: true, name: "Hoopla", skill: "aim", icon: "pz_cup", bg: "stallbg", secs: 45, unit: "points", duel: true, bot: [90, 320], music: "ff-jolly",
    how: ["Drag up from the ring to aim, then let go to throw.", "Land it over a prize as it comes round. Small prizes score more."], poses: ["go", "happy", "sad"], art: HOOP.map(q => q[0]),
    make(g) {
      let a = 0, sp = .42, want = .42, turnAt = 9, drag = null, rings = [], stock = HOOP.map((q, i) => ({ q, i, gone: 0, pop: 1 })), ready = 0, colour = 0; const COLS = [g.RED, g.BLUE, g.GREEN, g.PINK, g.PURPLE], from = () => ({ x: 195, y: g.H - 74 }), mid = () => ({ x: 195, y: g.by(410), rx: 146, ry: 74 });
      const spot = s => { const m = mid(), w = a + s.i / stock.length * 6.283; return { x: m.x + Math.cos(w) * m.rx, y: m.y + Math.sin(w) * m.ry, k: .82 + .18 * Math.sin(w) }; };
      const aim = p => { const f = from(), dx = p.x - drag.x, dy = p.y - drag.y; return { x: clamp(f.x + dx * 1.7, 10, 380), y: clamp(f.y + dy * 1.7, mid().y - 96, f.y - 60) }; };
      function ring(x, y, s, col, half) { const c = g.c; c.lineWidth = 8 * s; c.strokeStyle = g.INK; const go = w => { c.lineWidth = w * s; c.beginPath(); c.ellipse(x, y, 32 * s, 13 * s, 0, half === 1 ? 0 : half === 2 ? Math.PI : 0, half === 1 ? Math.PI : half === 2 ? 6.283 : 6.283); c.stroke(); }; go(11); c.strokeStyle = col; go(6.5); }
      return {
        down(p) { if (ready <= 0 && p.y > g.by(480)) { drag = { x: p.x, y: p.y, p }; g.fx("tap", { vol: .4 }); } }, move(p) { if (drag) drag.p = p; },
        up() { if (!drag) return; const p = drag.p; if (drag.y - p.y < 24) { drag = null; return; } const to = aim(p); drag = null; rings.push({ x0: from().x, y0: from().y, to, t: 0, col: COLS[colour++ % 5], st: "fly" }); ready = .55; g.fx("whoosh"); g.buzz(20); },
        step(dt) {
          ready -= dt; if (g.t > turnAt) { turnAt = g.t + g.rf(6, 10); want = -Math.sign(want) * g.rf(.45, .62 + g.t * .008); g.fx("ff-creak", { vol: .5 }); } sp = lerp(sp, want, 1 - Math.pow(.1, dt)); a += sp * dt; stock.forEach(s => { s.pop = Math.min(1, s.pop + dt * 3); if (s.gone > 0 && (s.gone -= dt) <= 0) { s.gone = 0; s.pop = 0; } });
          for (const q of rings) { q.t += dt; if (q.st === "fly" && q.t > .62) { let b = null, bd = 1; for (const s of stock) { if (s.gone) continue; const e = spot(s), d = Math.hypot((q.to.x - e.x) / s.q[2], (q.to.y - e.y) / (s.q[2] * .72)); if (d < bd) { bd = d; b = s; } } q.t = 0; if (b) { q.st = "on"; q.s = b; b.won = 1; g.add(b.q[1], q.to.x, q.to.y - 90, b.q[1] > 20 ? g.GOLD : "#fff"); g.fx("ff-clink"); g.fx(b.q[1] > 20 ? "sparkle" : "right"); if (b.q[1] > 20) { g.voice(g.me.char, "yay"); g.burst(q.to.x, q.to.y - 40, [g.GOLD, "#fff"], 26); } else g.burst(q.to.x, q.to.y - 30, ["#fff"], 8); g.buzz(50); } else { q.st = "miss"; q.dx = (Math.random() - .5) * 90; g.fx("ff-plate", { vol: .5 }); } }
            else if (q.st === "on" && q.t > .8) { q.s.gone = 1.4; q.s.won = 0; q.st = "done"; g.fx("pop"); } else if (q.st === "miss" && q.t > .7) q.st = "done"; }
          rings = rings.filter(q => q.st !== "done");
        },
        draw(c) {
          const m = mid(); c.fillStyle = "rgba(20,24,70,.28)"; c.beginPath(); c.ellipse(m.x, m.y + 30, m.rx + 44, m.ry + 36, 0, 0, 7); c.fill(); c.fillStyle = "#8a2b24"; c.beginPath(); c.ellipse(m.x, m.y + 16, m.rx + 40, m.ry + 33, 0, 0, 7); c.fill();
          for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? "#fff3d6" : "#e2342d"; c.beginPath(); c.moveTo(m.x, m.y); for (let j = 0; j <= 6; j++) { const w = a + (i + j / 6) / 16 * 6.283; c.lineTo(m.x + Math.cos(w) * (m.rx + 40), m.y + Math.sin(w) * (m.ry + 33)); } c.fill(); } c.lineWidth = 6; c.strokeStyle = g.GOLD; c.beginPath(); c.ellipse(m.x, m.y, m.rx + 40, m.ry + 33, 0, 0, 7); c.stroke(); g.spr("cup_red", m.x, m.y + 8, 40, { ay: 1 }); g.spr("token", m.x, m.y - 46 + Math.sin(g.t * 3) * 3, 26);
          const list = stock.filter(s => !s.gone).map(s => ({ s, e: spot(s) })).sort((p, q) => p.e.y - q.e.y); for (const { s, e } of list) { const on = rings.find(q => q.st === "on" && q.s === s), lift = on ? g.ease.out(on.t / .8) * 30 : 0, k = Math.max(.01, e.k * g.ease.back(s.pop)); g.shadow(e.x, e.y, 22 * k, .3); if (on) ring(e.x, e.y - 4 - lift, .82, on.col, 2); g.spr(s.q[0], e.x, e.y + 5 - lift, 0, { h: s.q[3] * k * 1.05, ay: 1 }); if (on) ring(e.x, e.y - 4 - lift, .82, on.col, 1); else { g.text(s.q[1], e.x, e.y + 14, 15, { line: 4, drop: 0 }); } }
          if (drag && drag.y - drag.p.y > 14) { const p = aim(drag.p), f = from(); c.save(); c.setLineDash([2, 13]); c.lineCap = "round"; c.lineWidth = 6; c.strokeStyle = "#fff"; c.beginPath(); c.moveTo(f.x, f.y - 20); c.quadraticCurveTo((f.x + p.x) / 2, Math.min(f.y, p.y) - 110, p.x, p.y); c.stroke(); c.restore(); c.globalAlpha = .75; ring(p.x, p.y, .82, "#fff"); c.globalAlpha = 1; }
          for (const q of rings) { if (q.st === "fly") { const k = q.t / .62, x = lerp(q.x0, q.to.x, k), y = lerp(q.y0, q.to.y, k) - Math.sin(k * 3.14) * 120; ring(x, y, lerp(1.35, .82, k), q.col); } else if (q.st === "miss") ring(q.to.x + q.dx * q.t, q.to.y - Math.abs(Math.sin(q.t * 6)) * 30 * (1 - q.t) + q.t * 40, .82, q.col); }
          const f = from(); g.who(g.me.char, rings.some(q => q.st === "on") ? "happy" : rings.some(q => q.st === "miss") ? "sad" : "go", 66, g.H - 26, 128); if (ready <= 0) ring(f.x, f.y, 1.35, COLS[colour % 5]); if (!rings.length && g.t < 5 && !drag) g.text("Drag up and let go", 250, f.y - 46, 20, { max: 250 });
        },
      };
    },
  });

  /* ---------- 34. Full House: count them in, count them out ---------- */
  Fair.add({
    id: "fullhouse", tv: true, most: 110, name: "Full House", skill: "counting", icon: "tent_blue", bg: "fair", secs: 0, unit: "points", bot: [32, 92], music: "ff-sneak", poses: ["walk"],
    how: ["Watch who goes in the tent, and who comes out.", "Then say how many are still inside. It gets quicker!"], art: ["tent_blue"],
    make(g) {
      const CH = Object.keys(Fair.CHARS), ROUNDS = 5; let r = 0, ph = "", t = 0, plan = [], walk = [], inside = 0, mine = -1, on = 0; const DOOR = () => ({ x: 195, y: g.by(560) });
      function deal() { const N = 4 + r * 2, gap = [1.05, .85, .7, .58, .48][r]; plan = []; let c = 0, at = .4; const who = []; for (let i = 0; i < N; i++) { const go = c > 0 && (c >= 9 || g.rnd() < .33 + r * .02) && i; if (go) { c--; plan.push({ at, dir: -1, side: g.pick([-1, 1]), ch: who.splice(g.ri(0, who.length - 1), 1)[0] }); } else { c++; const ch = g.pick(CH); who.push(ch); plan.push({ at, dir: 1, side: g.pick([-1, 1]), ch }); } at += gap * g.rf(.7, 1.3); } inside = c; walk = []; ph = "watch"; t = 0; on = 0; mine = -1; g.fx("ff-tannoy", { vol: .5 }); }
      function say(v) { if (ph !== "ask") return; mine = v; ph = "tell"; t = 0; g.clock(null); const off = Math.abs(v - inside), p = off === 0 ? 20 : off === 1 ? 10 : off === 2 ? 4 : 0; g.fx("drumroll-short"); g.after(.9, () => { if (p) g.add(p, 195, g.by(300), off ? "#fff" : g.GOLD); g.fx(off === 0 ? "cheer" : off < 3 ? "right-soft" : "trombone"); g.voice(g.me.char, off < 2 ? "yay" : "aww"); if (!off) g.burst(195, g.by(420), [g.GOLD, "#fff", g.BLUE], 34, { v: 320 }); }); }
      const TIME = () => 1.5 - r * .12;
      return {
        state: () => [r, ph], start: deal, tap(id) { say(+id); },
        step(dt) {
          t += dt; if (ph === "watch") { while (on < plan.length && plan[on].at < t) { const q = plan[on++]; walk.push({ ...q, t: 0, n: on }); g.fx("ff-tiptoe", { vol: .5 }); } for (const w of walk) { const was = w.t; w.t += dt / TIME(); if (w.dir > 0 ? was < .97 && w.t >= .97 : was === 0) g.fx("ff-door", { vol: .45 }); } walk = walk.filter(w => w.t < 1); if (on >= plan.length && !walk.length && t > plan[plan.length - 1].at + TIME() + .3) { ph = "ask"; t = 0; g.fx("ff-bell"); } }
          else if (ph === "ask") { g.clock(9 - t, 9); if (t > 9) say(-5); } else if (ph === "tell" && t > 3.2) { if (++r >= ROUNDS) { r = ROUNDS - 1; ph = "end"; g.finish(); } else deal(); }
        },
        draw(c) {
          const d = DOOR(), h = Math.min(330, d.y - g.top - 40), bump = walk.some(w => w.dir > 0 ? w.t > .9 : w.t < .12) ? Math.sin(g.t * 30) * .012 : 0; g.shadow(d.x, d.y, 150, .3); g.spr("tent_blue", d.x, d.y + 10, 0, { h, ay: 1, sx: 1 + bump, sy: 1 - bump });
          const early = g.early(r, ["watch", "ask"]), show = (ph === "tell" || ph === "end") && t > .9 && !early; for (const w of walk) { const k = w.dir > 0 ? w.t : 1 - w.t, x = lerp(d.x + w.side * 240, d.x, k), y = lerp(d.y + 74, d.y + 6, clamp(k * 1.25 - .25)), hh = lerp(112, 82, k), a = clamp((1 - k) * 9); c.globalAlpha = a; g.shadow(x, y, hh * .3); g.spr(`c-${w.ch}-walk`, x, y + hh * .085, 0, { h: hh * 1.17, ay: 1, fx: w.dir * w.side > 0, key: "w" + w.n, a }); c.globalAlpha = 1; }
          if (show) { const q = g.ease.back((t - .9) * 3); for (let i = 0; i < inside; i++) { const cols = Math.min(5, inside), row = Math.floor(i / 5), inRow = Math.min(5, inside - row * 5); g.spr(`c-${CH[(i + r) % CH.length]}-happy`, 195 + (i % 5 - (inRow - 1) / 2) * 62, d.y + 36 + row * 60, 0, { h: 84 * q, ay: 1, key: "in" + i }); } }
          g.card(12, g.top + 4, 366, 50, { r: 22, col: show && mine === inside ? "#d4f7cf" : g.CREAM }); g.words(ph === "watch" ? "Count them in and out…" : ph === "ask" ? "How many are in there now?" : early ? "Locked in! Waiting for the others…" : !show ? "Out you come…" : mine < 0 ? `There were ${inside}!` : mine === inside ? `Spot on! ${inside} of them.` : `There were ${inside}. You said ${mine}.`, 195, g.top + 15, 350, 22, { w: 800 });
          if (ph === "ask") for (let i = 0; i < 10; i++) g.button(String(i), 14 + (i % 5) * 73.5, g.H - 152 + Math.floor(i / 5) * 72, 68, 56, String(i), { col: i % 2 ? g.BLUE : g.RED, size: 30 }); else g.text(`Go ${r + 1} of ${ROUNDS}`, 195, g.H - 30, 18);
        },
      };
    },
  });
})();
