/* Prize Auction, Dodgem Duos, Tin Can Alley, Pie Fight, Balloon Pump, Caricature Corner, Helter-Skelter Dash, Ice Cream Rush */
(function () {
  "use strict";
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;

  // Real phones each see themselves as player 0, so anything drawn by chance for a player goes round the room by seat.
  const anyOf = (g, list) => g.fromSeat(g.pick(list.map(g.seatOf).sort((a, b) => a - b))), any = n => Math.floor(Math.random() * n);

  /* ---------- 9. Prize Auction: secret bids on a mystery box ---------- */
  const PRIZES = [["pz_banana", "a banana skin", -4], ["pz_boot", "a smelly boot", 0], ["pz_sock", "one sock", 1], ["pz_fish", "a goldfish", 5], ["pz_telly", "an old telly", 7], ["pz_teddy", "a giant teddy", 9], ["pz_cup", "a gold cup", 12], ["pz_crown", "a crown", 16],
    ["pigeon", "a cross pigeon", -3], ["pie", "a cold pie", 2], ["apple_red", "a toffee apple", 3], ["pl_alien", "a squeaky alien", 4], ["jar", "a jar of sweets", 6], ["pl_penguin", "a toy penguin", 6], ["pl_uni", "a fluffy unicorn", 8], ["bob_gold", "a golden duck", 13]];
  Fair.add({
    id: "auction", tv: true, most: 110, name: "Prize Auction", skill: "bluffing", icon: "mystery", bg: "stallbg", secs: 0, unit: "pounds", group: true, fits: [2, 6], music: "ff-tense", noScore: true,
    how: ["You start with £20. Whoever has the most money at the end wins!", "Highest bid buys the box, then sells what's inside. Pay less than it's worth and you make money."], art: ["mystery", ...PRIZES.map(p => p[0])],
    make(g) {
      const n = g.players.length, money = Array(n).fill(20), CAP = 20, quid = v => (v < 0 ? "\u2212£" : "£") + Math.abs(v), lots = g.shuffle(PRIZES.slice()).slice(0, 4), ROUNDS = 4; if (!lots.some(p => p[2] >= 9)) lots[g.ri(0, 3)] = g.pick(PRIZES.filter(p => p[2] >= 9));
      let r = 0, ph = "", t = 0, bid = 4, clues = [], bids = null, win = -1, drag = false, sold = 0;
      function lot() { const real = lots[r]; const deck = g.players.map(() => g.shuffle([real, ...g.shuffle(PRIZES.filter(p => p !== real)).slice(0, 2)])); clues = g.players.map((_, i) => deck[g.seatOf(i)]); ph = "bid"; t = 0; bid = Math.min(4, money[0]); bids = null; sold = 0; win = -1; g.fx("ff-gavel"); }
      function send() { if (ph !== "bid") return; ph = "wait"; t = 0; g.clock(null); g.fx("tap"); g.table(bid, (p, i) => { const v = clues[i].reduce((a, q) => a + q[2], 0) / 3; return clamp(Math.round(v * g.rf(.45, 1.05) + g.rf(-1, 1)), 0, Math.min(CAP, money[i])); }, all => { bids = all; ph = "show"; t = 0; g.fx("drumroll-short"); }, .9); }
      const PRICE = () => ({ x: 34, y: g.H - 122, w: 322 });
      return {
        start: lot, down(p) { const s = PRICE(); if (ph === "bid" && Math.abs(p.y - s.y - 8) < 34) { drag = true; this.move(p); } }, move(p) { if (!drag || ph !== "bid") return; const s = PRICE(), v = clamp(Math.round((p.x - s.x) / s.w * CAP), 0, Math.min(CAP, money[0])); if (v !== bid) { bid = v; g.fx("tick", { vol: .4, rate: .8 + v * .03 }); } }, up() { drag = false; }, tap(id) { if (id === "ok") send(); },
        step(dt) {
          t += dt; if (ph === "bid") { g.clock(16 - t, 16); if (t > 16) send(); }
          else if (ph === "show" && t > 2.0 && win < 0) { const hi = Math.max(...bids), tie = bids.map((b, i) => b === hi ? i : -1).filter(i => i >= 0); win = hi > 0 ? anyOf(g, tie) : -2; if (win >= 0) { money[win] -= hi; } g.fx("ff-gavel"); g.shake(6); ph = "open"; t = 0; }
          else if (ph === "open") { if (t > .7 && !this.done) { this.done = 1; const p = lots[r], v = p[2]; if (win >= 0) { sold = v - bids[win]; money[win] = Math.max(0, money[win] + v); } g.burst(195, g.by(420), v >= 9 ? [g.GOLD, "#fff"] : ["#b9a", "#fff"], v >= 9 ? 40 : 14, { v: 320 }); g.fx(v >= 9 ? "cheer" : v > 1 ? "right" : "trombone"); if (win === 0) g.voice(g.me.char, v > 1 ? "yay" : "aww"); else if (win > 0) g.voice(g.players[win].char, v > 1 ? "yay" : "aww"); } if (t > 4.4) { this.done = 0; if (++r >= ROUNDS) { r = ROUNDS - 1; ph = "end"; g.scores = money.slice(); g.score = money[0]; g.finish(); } else lot(); } }
        },
        watch(c) {
          const { l, r: R } = g.watch, real = lots[r], open = (ph === "open" && t > .7) || ph === "end", by = 420, w = Math.min(230, (R - l) / n), h = Math.min(210, w * 1.1);
          g.shadow(195, by, 120, .3); if (open) { c.save(); c.translate(195, by - 90); c.rotate(g.t * .4); c.fillStyle = "rgba(255,236,150,.5)"; if (real[2] >= 5) for (let i = 0; i < 10; i++) { c.rotate(.6283); c.beginPath(); c.moveTo(0, 0); c.lineTo(-26, -230); c.lineTo(26, -230); c.fill(); } c.restore(); g.spr(real[0], 195, by, 0, { h: 200 * g.ease.back((t - .7) * 3), ay: 1 }); g.text(quid(real[2]), 350, by - 110, 64, { col: real[2] > 1 ? g.GOLD : "#ffb0a8" }); }
          else g.spr("mystery", 195, by + 4, 210, { ay: 1, r: Math.sin(g.t * 3) * .02 + (ph === "show" || ph === "open" ? Math.sin(g.t * 40) * .03 : 0) });
          const won = win >= 0 && g.players[win].name; g.text(ph === "bid" || ph === "wait" ? "What's in the box? Everybody's bidding!" : ph === "show" ? "The bids are\u2026" : win === -2 ? "Nobody wanted it!" : open && won ? `${won} won ${real[1]}!` : won ? `${won} wins the box for £${bids[win]}` : "The bids are\u2026", 195, 92, 38, { max: R - l - 60 });
          g.text(open && won ? `Paid £${bids[win]}, and it's worth ${quid(real[2])}: ${sold > 0 ? `£${sold} up!` : sold ? `£${-sold} down` : "all square"}` : `Box ${r + 1} of ${ROUNDS}`, 195, 138, 24, { max: R - l - 60, col: open && won && sold > 0 ? "#c9ffc4" : "#fff" });
          g.players.map((_, s) => g.fromSeat(s)).forEach((i, s) => { const p = g.players[i], x = 195 + (s - (n - 1) / 2) * w, y = 600, up = bids && (ph !== "show" || t > .3 + s * .25); g.who(p.char, win === i && open ? (real[2] > 1 ? "happy" : "sad") : "idle", x, y, h, { key: "a" + s }); g.flag(p, x, y + 6, { w: w - 24 }); g.text(`£${money[i]}`, x, y + 68, 32, { max: w - 10 }); if (up) { g.card(x - 44, y - h - 52, 88, 56, { col: win === i ? g.GOLD : g.CREAM, r: 18 }); g.words("£" + bids[i], x, y - h - 24, 80, 34, { w: 800, mid: 1 }); } });
        },
        draw(c) {
          const real = lots[r], open = (ph === "open" && t > .7) || ph === "end", by = g.by(560), cy = g.top + 6;
          g.shadow(195, by, 84, .3); if (open) { const s = g.ease.back((t - .7) * 3); c.save(); c.translate(195, by - 80); c.rotate(g.t * .4); c.fillStyle = "rgba(255,236,150,.5)"; if (real[2] >= 5) for (let i = 0; i < 10; i++) { c.rotate(.6283); c.beginPath(); c.moveTo(0, 0); c.lineTo(-22, -170); c.lineTo(22, -170); c.fill(); } c.restore(); g.spr(real[0], 195, by, 0, { h: 160 * s, ay: 1 }); g.text(quid(real[2]), 296, by - 130, 46, { col: real[2] > 1 ? g.GOLD : "#ffb0a8" }); }
          else g.spr("mystery", 195, by + 4, 164, { ay: 1, r: Math.sin(g.t * 3) * .02 + (ph === "show" || ph === "open" ? Math.sin(g.t * 40) * .03 : 0) });
          if (ph === "bid" || ph === "wait") {
            g.card(16, cy, 358, 128, { r: 22 }); g.words("Your secret clue: one of these is inside", 195, cy + 7, 340, 19, { w: 800 }); clues[0].forEach((p, i) => { const x = 78 + i * 117; g.spr(p[0], x, cy + 100, 0, { h: 64, ay: 1 }); g.words(quid(p[2]), x, cy + 100, 70, 21, { w: 800, col: p[2] > 1 ? "#1f8a35" : g.RED }); });
          } else { const s = win === -2 ? "Nobody wanted it!" : win >= 0 ? `${win ? g.players[win].name + " wins" : "You win"} the box for £${bids[win]}` : "The bids are…"; g.card(30, cy + 4, 330, open && win >= 0 ? 82 : 48); g.words(open && win >= 0 ? `${win ? g.players[win].name + " won " : "You won "}${real[1]}!` : s, 195, cy + 14, 316, 22, { w: 800 }); if (open && win >= 0) g.words(`Paid £${bids[win]}${real[2] < 0 ? " " : ", "}${real[2] < 0 ? `and £${-real[2]} to clear up` : `sold it for £${real[2]}`}: ${sold > 0 ? `£${sold} up!` : sold ? `£${-sold} down` : "all square"}`, 195, cy + (real[2] < 0 ? 48 : 46), 316, real[2] < 0 ? 18 : 21, { w: 800, col: sold > 0 ? "#1f8a35" : sold ? g.RED : g.INK }); }
          // everyone along the counter with what they have left
          if (ph !== "bid") g.players.forEach((p, i) => { const w = 390 / n, x = w * (i + .5), y = g.H - 76, up = bids && t > .3 + i * .25; g.who(p.char, win === i && open ? (real[2] > 1 ? "happy" : "sad") : "idle", x, y, 108); if (up || (bids && ph !== "show")) { g.card(x - 27, y - 158, 54, 42, { col: win === i ? g.GOLD : g.CREAM, r: 14 }); g.words("£" + bids[i], x, y - 153, 50, 25, { w: 800 }); } g.flag(p, x, y + 6, { w: w - 12 }); g.text(`£${money[i]}`, x, y + 45, 21, { body: 1, line: 5, drop: 0, max: w - 6 }); });
          else { const s = PRICE(); const v = clues[0].map(p => p[2]), hi = Math.max(...v) - bid, lo = Math.min(...v) - bid, most = Math.min(CAP, money[0]) / CAP;
            g.card(14, s.y - 98, 362, 216, { r: 24 }); g.words(`You have £${money[0]}`, 108, s.y - 82, 170, 22, { w: 800 }); g.words("Your bid", 236, s.y - 82, 90, 20, { w: 800 }); g.text("£" + bid, 322, s.y - 68, 38, { col: g.GOLD });
            g.words(!bid ? "Let the others have this one." : hi <= 0 ? "That's more than it could be worth!" : lo >= 0 ? "You can't lose at that price!" : `Win it and you could be £${hi} up or £${-lo} down.`, 195, s.y - 44, 340, 18, { w: 800, col: hi <= 0 && bid ? g.RED : g.INK }); c.fillStyle = "#d9d3c0"; g.rr(s.x, s.y, s.w, 16, 8); c.fill(); c.fillStyle = "#b9b29b"; g.rr(s.x + s.w * most, s.y, s.w * (1 - most), 16, 8); c.fill(); const kx = s.x + bid / CAP * s.w; c.fillStyle = g.GREEN; g.rr(s.x, s.y, Math.max(16, kx - s.x), 16, 8); c.fill(); c.fillStyle = g.INK; c.beginPath(); c.arc(kx, s.y + 8, 22, 0, 7); c.fill(); c.fillStyle = g.GOLD; c.beginPath(); c.arc(kx, s.y + 8, 17, 0, 7); c.fill(); g.button("ok", 34, s.y + 44, 322, 54, bid ? `Bid £${bid}` : "Don't bid", { col: g.GREEN }); }
          g.text(`Box ${r + 1} of ${ROUNDS}`, 195, ph === "bid" || ph === "wait" ? cy + 146 : cy + (open && win >= 0 ? 106 : 72), 18);
        },
      };
    },
  });

  /* ---------- 10. Dodgem Duos: think the same as your partner ---------- */
  const SIGNS = ["bob_yellow", "coco_nut", "apple_red", "cone", "balloon_blue", "pie", "ghost", "tent_red", "pz_crown", "pigeon", "tea_pink", "bell", "pl_alien", "carousel"];
  Fair.add({
    id: "dodgems", tv: true, most: 120, name: "Dodgem Duos", skill: "teamwork", icon: "dodgem_red", bg: "dodge", secs: 0, unit: "points", group: true, fits: [3, 6], team: true, music: "ff-silly", noScore: true,
    how: ["You and your partner pick a picture. No talking!", "Match each other and you ram the other cars."], art: ["dodgem_red", "dodgem_blue", "dodgem_green", ...SIGNS],
    make(g) {
      // Pairs are drawn for the whole room by seat. An odd one out gets a pretend partner. Car 0 is always yours on your own phone.
      const n = g.players.length, SPARE = { name: "Bumper", char: ["rat", "teddy", "duck", "balloon", "floss", "coconut", "toffee"].find(k => !g.players.some(p => p.char === k)), spare: 1 };
      const seats = g.players.map((_, i) => i), deal0 = g.real ? g.shuffle(seats) : seats, pairs = []; for (let i = 0; i < n; i += 2) pairs.push([deal0[i], i + 1 < n ? deal0[i + 1] : -1]);
      const mineAt = pairs.findIndex(q => q.includes(g.seatOf(0))), show = [mineAt, ...pairs.map((_, k) => k).filter(k => k !== mineAt)], M = pairs.length;
      const who = s => s < 0 ? SPARE : g.players[g.fromSeat(s)], crew = k => pairs[k].slice().sort((a, b) => (who(b) === g.me) - (who(a) === g.me)).map(who), mate = crew(mineAt)[1];
      const pts = Array(M).fill(0), past = pairs.map(() => []), ROUNDS = M > 2 ? 7 : 8; let r = 0, ph = "", t = 0, opts = [], mine = -1, picks = null, hits = pairs.map(() => false);
      function deal() { const k = r < 2 ? 2 : r < 5 ? 3 : 4, keep = past.flat().slice(-3); opts = g.shuffle([...new Set([g.pick(keep.length ? keep : SIGNS), ...g.shuffle(SIGNS)])].slice(0, k)); ph = "pick"; t = 0; mine = -1; picks = null; }
      // A pretend partner leans towards whatever the pair matched on before, then the first picture.
      const lean = (k, dice) => { const fav = opts.findIndex(o => past[k].includes(o)); return dice() < .62 && fav >= 0 ? fav : dice() < .5 ? 0 : Math.floor(dice() * opts.length); };
      function choose(i) { if (ph !== "pick") return; mine = i; ph = "wait"; t = 0; g.clock(null); g.fx("tap"); g.table(i, (p, q) => lean(pairs.findIndex(z => z.includes(g.seatOf(q))), g.rnd), all => { const spare = lean(M - 1, g.rnd); picks = pairs.map(z => z.map(s => s < 0 ? spare : all[g.fromSeat(s)])); ph = "show"; t = 0; g.fx("drumroll-short"); }); }
      return {
        start: deal, tap(id) { choose(+id); },
        step(dt) {
          t += dt; if (ph === "pick") { g.clock(7 - t, 7); if (t > 7) choose(any(opts.length)); }
          else if (ph === "show" && t > 1.3) {
            hits = picks.map(q => q[0] === q[1]); const missed = hits.filter(h => !h).length; hits.forEach((h, k) => { if (h) { past[k].push(opts[picks[k][0]]); pts[k] += 1 + 2 * missed; } });
            const some = missed < M; g.fx(some ? "ff-crash" : "ff-skid"); if (some) { g.shake(16); g.buzz(90); g.burst(195, g.by(500), [g.GOLD, "#fff"], 26, { v: 300 }); } g.voice(g.me.char, hits[mineAt] ? "yay" : "aww"); ph = "bump"; t = 0;
          } else if (ph === "bump" && t > 2.2) { if (++r >= ROUNDS) { r = ROUNDS - 1; ph = "end"; g.scores = g.players.map((_, i) => pts[pairs.findIndex(z => z.includes(g.seatOf(i)))]); g.score = pts[mineAt]; g.finish(); } else deal(); }
        },
        watch(c) {
          const { l, r: R } = g.watch, gap = Math.min(440, (R - l) / M), K = Math.min(2, gap / 170), y = 560, X = k => 195 + (k - (M - 1) / 2) * gap, names = k => pairs[k].map(who).map(p => p.name).join(" & "), COL = ["red", "blue", "green"], some = hits.some(Boolean);
          pairs.forEach((q, k) => {
            const hit = hits[k], sd = Math.sign(195 - X(k)); let dx = 0, dy = 0, rot = 0, up = 0; if (ph === "bump") { if (hit) { const z = Math.sin(Math.min(1, t * 5) * 3.14); dx = sd * z * 90; dy = sd ? 0 : z * 40; } else if (some) { dx = -sd * g.ease.out(t * 2) * 40; rot = -(sd || 1) * Math.sin(Math.min(1, t * 1.6) * 3.14) * .5; up = Math.sin(Math.min(1, t * 1.8) * 3.14) * 100; } else rot = t < 1 ? t * 6.283 * (sd || 1) : 0; } else dx = Math.sin(g.t * 5 + k) * 4;
            const x = X(k) + dx, Y = y - up + dy; g.shadow(x, y + dy + 40 * K, 76 * K, .35); q.map(who).forEach((p, m) => g.who(p.char, ph === "bump" ? (hit ? "happy" : "sad") : "idle", x + (m ? 26 : -26) * K, Y + 24 * K, 92 * K, { shadow: 0, r: rot, ride: 1, key: "d" + k + m })); g.spr("dodgem_" + COL[k], x, Y + 8 * K, 142 * K, { fx: k === 0, r: rot, ay: .66 });
            const w = Math.min(410, gap - 16); g.card(X(k) - w / 2, 142, w, 60, { r: 20, col: ["#ffd9d5", "#d5e7ff", "#dcf5d6"][k] }); g.text(names(k), X(k) - 28, 173, 24, { max: w - 90 }); g.text(pts[k], X(k) + w / 2 - 34, 174, 38, { col: g.GOLD });
            if (picks && ph !== "pick") picks[k].forEach((o, m) => { if (ph === "show" && t < .15 + (k * 2 + m) * (1.1 / (M * 2))) return; const s = 104, px = X(k) + (m ? 1 : -1) * (s / 2 + 5); g.card(px - s / 2, 216, s, s, { col: ph === "bump" && hit ? "#d4f7cf" : g.CREAM }); g.spr(opts[o], px, 216 + s / 2, 0, { h: s * .76 }); });
          });
          if (ph === "pick" || ph === "wait") opts.forEach((o, i) => { const s = 104, x = 195 + (i - (opts.length - 1) / 2) * (s + 14); g.card(x - s / 2, 216, s, s); const [iw, ih] = g.size(o), q = Math.min((s - 20) / iw, (s - 20) / ih); g.spr(o, x, 216 + s / 2, iw * q); });
          const won = pairs.map((_, k) => k).filter(k => hits[k]); g.text(ph === "pick" || ph === "wait" ? "Will the partners think alike?" : ph !== "bump" && ph !== "end" ? "They picked\u2026" : won.length === M ? "Everyone matched!" : won.length ? won.map(names).join(", ") + (won.length > 1 ? " matched!" : " rammed the rest!") : "Nobody matched!", 195, 88, 36, { max: R - l - 60, col: ph === "bump" && won.length ? g.GOLD : "#fff" }); g.text(`Go ${r + 1} of ${ROUNDS}`, 195, 123, 22);
        },
        draw(c) {
          const y = Math.min(g.by(520), g.H - 250), K = M > 2 ? .74 : 1, X = M > 2 ? [68, 195, 322] : [98, 292], COL = ["red", "blue", "green"], TINT = ["#ffd9d5", "#d5e7ff", "#dcf5d6"];
          const car = (slot, k) => {
            const me = hits[k], some = hits.some(Boolean), sd = X[slot] < 195 ? 1 : X[slot] > 195 ? -1 : 0; let dx = 0, dy = 0, rot = 0, up = 0;
            if (ph === "bump") { const q = t; if (me) { const lunge = Math.sin(Math.min(1, q * 5) * 3.14); dx = sd * lunge * 58 * K; dy = sd ? 0 : lunge * 26; } else if (some) { dx = -sd * g.ease.out(q * 2) * 26; rot = -(sd || 1) * Math.sin(Math.min(1, q * 1.6) * 3.14) * .5; up = Math.sin(Math.min(1, q * 1.8) * 3.14) * 60; } else rot = q < 1 ? q * 6.283 * (sd || 1) : 0; } else dx = Math.sin(g.t * 5 + slot) * 3;
            const x = X[slot] + dx, Y = y - up + dy; g.shadow(x, y + dy + 40 * K, 76 * K, .35); crew(k).forEach((p, m) => g.who(p.char, ph === "bump" ? (me ? "happy" : "sad") : "idle", x + (m ? 26 : -26) * K, Y + 24 * K, 92 * K, { shadow: 0, r: rot, ride: 1 })); g.spr("dodgem_" + COL[slot], x, Y + 8 * K, 142 * K, { fx: slot === 0, r: rot, ay: .66 });
          };
          for (let q = M - 1; q >= 0; q--) car(q, show[q]);
          const cw = (366 - (M - 1) * 8) / M; show.forEach((k, slot) => { const x = 12 + slot * (cw + 8), [a, b] = crew(k); g.card(x, g.top + 4, cw, 52, { col: TINT[slot] }); g.words(slot ? `${a.name} & ${b.name}` : `You & ${b.name}`, x + (cw - 34) / 2, g.top + 30, cw - 40, M > 2 ? 14 : slot ? 16 : 19, { w: 800, mid: 1 }); g.text(pts[k], x + cw - 22, g.top + 30, M > 2 ? 24 : 28, { col: g.GOLD }); });
          if (picks && ph !== "pick") show.forEach((k, slot) => picks[k].forEach((o, m) => { if (ph === "show" && t < .15 + (slot * 2 + m) * (1.1 / (M * 2))) return; const s = 66 * (M > 2 ? .8 : 1), x = X[slot] + (m ? 1 : -1) * (s / 2 + 3), y2 = y - (M > 2 ? 142 : 172); g.card(x - s / 2, y2, s, s, { col: ph === "bump" && hits[k] ? "#d4f7cf" : g.CREAM }); g.spr(opts[o], x, y2 + s / 2, 0, { h: s * .76 }); }));
          const by = g.H - 150, L = opts.length, w = (362 - (L - 1) * 10) / L, won = hits[mineAt], others = hits.filter((h, k) => h && k !== mineAt).length;
          if (ph === "pick" || ph === "wait") { g.text(ph === "pick" ? `What will ${mate.name} pick?` : "Waiting\u2026", 195, by - 26, 24, { max: 360 }); opts.forEach((o, i) => { const [iw, ih] = g.size(o), k = Math.min((w - 20) / iw, 84 / ih); g.button(String(i), 14 + i * (w + 10), by, w, 112, "", { col: mine === i ? g.GREEN : g.CREAM, pic: o, pw: iw * k, off: ph === "wait" && mine !== i }); }); }
          else if (ph === "bump") g.text(won ? (others === M - 1 ? "Everyone matched!" : "You rammed them!") : others ? "You got rammed!" : "Everyone spun out", 195, by + 20, 30, { max: 370, col: won ? g.GOLD : "#fff" });
          g.text(`Go ${r + 1} of ${ROUNDS}`, 195, g.top + 76, 18);
        },
      };
    },
  });

  /* ---------- 11. Tin Can Alley: remember the order ---------- */
  Fair.add({
    id: "cans", tv: true, name: "Tin Can Alley", skill: "memory", icon: "can_red", bg: "stallbg", secs: 60, unit: "cans", bot: [12, 42], music: null,
    how: ["Watch which cans light up.", "Then knock them down in the same order. Three mistakes and you're out."], art: ["can_red", "can_blue", "can_green", "can_yellow", "can_pink", "can_purple", "woodball"],
    make(g) {
      const COL = ["red", "blue", "green", "yellow", "pink", "purple"], NOTE = [262, 330, 392, 523, 659, 784], P = [[0, 0], [-1, 1], [1, 1], [-2, 2], [0, 2], [2, 2]]; let seq = [], ph = "wait", t = 0, i = 0, len = 3, lives = 3, down = {}, lit = -1, balls = [];
      const ROW = () => Math.min(126, (g.by(562) - g.top - 124) / 2), at = k => ({ x: 195 + P[k][0] * 55, y: g.by(562) - (2 - P[k][1]) * ROW() }), SPEED = () => Math.max(.3, .62 - len * .04);
      function deal() { seq = []; for (let k = 0; k < len; k++) { let q; do q = g.ri(0, 5); while (seq.includes(q) && len <= 6 || q === seq[k - 1]); seq.push(q); } ph = "watch"; t = -.5; i = -1; down = {}; }
      return {
        start: deal,
        step(dt) {
          t += dt; lit = -1; balls.forEach(b => b.t += dt); balls = balls.filter(b => b.t < .5);
          for (const k in down) down[k] += dt;
          if (ph === "watch" && t > 0) { const s = SPEED(), k = Math.floor(t / s); if (k >= seq.length) { ph = "play"; i = 0; t = 0; } else { if (k !== i) { i = k; g.note(NOTE[seq[k]], s * .7, { vol: .2 }); } if (t % s < s * .72) lit = seq[k]; } }
          else if (ph === "good" && t > .9) { len++; deal(); } else if (ph === "bad" && t > 1.1) { if (!lives) g.finish(); else { len = Math.max(3, len - 1); deal(); } }
        },
        down(p) {
          if (ph !== "play") return; let k = -1, bd = 72; for (let q = 0; q < 6; q++) { const a = at(q), d = Math.hypot(p.x - a.x, (p.y - a.y + 62) * .85); if (d < bd) { bd = d; k = q; } } if (k < 0) return;
          const a = at(k); balls.push({ x: a.x, y: a.y - 60, t: 0 }); g.buzz(25);
          if (seq[i] === k) { g.note(NOTE[k], .25, { vol: .2 }); g.fx("ff-can"); down[k] = .001; if (seq.indexOf(k, i + 1) >= 0) g.after(.32, () => { delete down[k]; }); g.burst(a.x, a.y - 60, ["#fff", g.GOLD], 9); i++; if (i >= seq.length) { g.add(seq.length, 195, g.by(330), g.GOLD); ph = "good"; t = 0; g.fx("right"); if (len > 5) g.voice(g.me.char, "yay"); } }
          else { lives--; ph = "bad"; t = 0; lit = seq[i]; g.fx("wrong"); g.shake(10); g.voice(g.me.char, "aww"); }
        },
        draw(c) {
          c.fillStyle = "#b9743a"; [0, 1, 2].forEach(k => { const w = [186, 130, 76][k]; g.rr(195 - w, g.by(562) - k * ROW() - 2, w * 2, 12, 5); c.fillStyle = k ? "#c98a4b" : "rgba(60,30,10,.25)"; c.fill(); });
          for (let k = 0; k < 6; k++) { const a = at(k), d = down[k]; if (d) { const q = clamp(d * 1.8); if (q >= 1) continue; g.spr("can_" + COL[k], a.x + q * 60 * (k % 2 ? 1 : -1), a.y - 60 - Math.sin(q * 3.14) * 90 + q * q * 300, 88, { r: q * 7, a: 2 - q * 2 }); continue; }
            const on = lit === k || (ph === "bad" && seq[i] === k && Math.sin(g.t * 24) > 0), up = on ? 10 : 0; if (on) { const gr = c.createRadialGradient(a.x, a.y - 66, 20, a.x, a.y - 66, 100); gr.addColorStop(0, "rgba(255,250,190,1)"); gr.addColorStop(1, "rgba(255,240,150,0)"); c.fillStyle = gr; c.fillRect(a.x - 100, a.y - 166, 200, 200); } else g.shadow(a.x, a.y - 1, 42); c.globalAlpha = on || ph !== "watch" ? 1 : .62; g.spr("can_" + COL[k], a.x, a.y + 2 - up, on ? 98 : 88, { ay: 1 }); c.globalAlpha = 1; if (on) { c.globalAlpha = .45; g.spr("can_" + COL[k], a.x, a.y + 2 - up, 98, { ay: 1, tint: "#ffffff" }); c.globalAlpha = 1; } }
          for (const b of balls) { const q = clamp(b.t / .1); g.spr("woodball", lerp(195, b.x, q), lerp(g.H, b.y, q) + Math.max(0, b.t - .1) * 900, lerp(80, 30, q)); }
          const y = g.by(690); g.card(60, y - 24, 270, 48, { col: ph === "play" ? g.GOLD : g.CREAM }); g.words(ph === "watch" ? "Watch…" : ph === "play" ? `Your go: ${seq.length - i} to hit` : ph === "good" ? "Spot on!" : ph === "bad" ? "Oh no!" : "", 195, y - 14, 260, 23, { w: 800 });
          for (let k = 0; k < 3; k++) g.spr("woodball", 26 + k * 30, g.top + 20, 24, { a: k < lives ? 1 : .25 });
        },
      };
    },
  });

  /* ---------- 12. Pie Fight: throw or duck ---------- */
  Fair.add({
    id: "pies", tv: true, most: 110, name: "Pie Fight", skill: "bluffing", icon: "pie", bg: "fair", secs: 0, unit: "points", group: true, fits: [3, 6], music: "ff-silly", noScore: true, poses: ["go"],
    how: ["Everyone picks at once: splat somebody, or duck.", "A splat is 2 points. Getting splatted costs 1. You only have 3 ducks."], art: ["pie", "piesplat", "bob_yellow"],
    make(g) {
      const n = g.players.length, pts = Array(n).fill(0), ducks = Array(n).fill(3), last = Array(n).fill(-1), ROUNDS = 7; let r = 0, ph = "", t = 0, acts = null, mine = null, hit = [];
      const spot = i => { if (g.watch) { const s = g.seatOf(i), w = g.watch.r - g.watch.l; return { x: g.watch.l + w * (s + .5) / n, y: n > 3 && s % 2 ? 505 : 640, h: Math.min(n > 3 ? 250 : 300, w / n * 1.05) }; } if (!i) return { x: 195, y: Math.min(g.by(640), g.H - 118), h: 150 }; const m = n - 1, x = 195 + (i - 1 - (m - 1) / 2) * (330 / Math.max(2, m > 3 ? m - .4 : m)); if (m > 3) return { x, y: Math.max(g.by(500), g.top + 236) + (i % 2 ? 46 : -62), h: 88 }; return { x, y: g.by(500) - (m > 2 && (i === 1 || i === m) ? 0 : 22), h: 118 }; };
      const next = () => { ph = "pick"; t = 0; acts = null; mine = null; hit = []; };
      function bot(p, i) { const top = Math.max(...pts), hunted = pts[i] === top && top > 0; if (ducks[i] && g.rnd() < (hunted ? .42 : .2)) return "duck"; const o = g.players.map((_, k) => k).filter(k => k !== i); if (last[i] >= 0 && g.rnd() < .5) return last[i]; const lead = o.filter(k => pts[k] === top); return g.rnd() < .5 && lead.length ? g.pick(lead) : g.pick(o); }
      function choose(a) { if (ph !== "pick") return; mine = a; ph = "wait"; g.clock(null); g.table(a, bot, all => { acts = all; ph = "throw"; t = 0; all.forEach((q, i) => { if (q === "duck") ducks[i]--; }); g.fx("whoosh"); g.players.forEach((p, i) => { if (typeof acts[i] === "number" && i < 4) g.after(i * .06, () => g.voice(p.char, "go", { vol: .5 })); }); }, .7, { who: true }); }
      return {
        start: next, tap(id) { if (id === "duck") { if (ducks[0]) { choose("duck"); g.fx("boing"); } } else { choose(+id); g.fx("tap"); } },
        step(dt) {
          t += dt; if (ph === "pick") { g.clock(8 - t, 8); if (t > 8) choose(ducks[0] ? "duck" : 1 + any(n - 1)); }
          else if (ph === "throw" && t > .75) {
            ph = "splat"; t = 0; last.fill(-1); hit = g.players.map((_, i) => acts.map((a, k) => a === i ? k : -1).filter(k => k >= 0)); let any = 0;
            hit.forEach((by, i) => { if (!by.length) return; const s = spot(i); if (acts[i] === "duck") { g.float("Dodged!", s.x, s.y - s.h, "#c9ffc4", 24); pts[i]++; return; } any++; last[i] = by[0]; by.forEach(k => { pts[k] += 2; const q = spot(k); g.float("+2", q.x, q.y - q.h * .8, g.GOLD); }); g.burst(s.x, s.y - s.h * .6, ["#fff", "#fffaf0"], 22, { v: 260, r: 8 }); g.voice(g.players[i].char, "aww", { vol: .7 }); });
            hit.forEach((by, i) => { if (by.length && acts[i] !== "duck") pts[i] = Math.max(0, pts[i] - 1); }); // after everyone's gains, so the order can't matter
            if (any) { g.fx("ff-splat"); g.shake(10); g.buzz(60); if (any > 1) g.after(.1, () => g.fx("ff-splat")); } else g.fx("boing");
            if (hit[0].length && acts[0] !== "duck") g.flash("#fff", .8);
          } else if (ph === "splat" && t > 1.9) { if (++r >= ROUNDS) { r = ROUNDS - 1; ph = "end"; g.scores = pts.slice(); g.score = pts[0]; g.finish(); } else next(); }
        },
        draw(c) {
          const order = g.players.map((_, i) => i).sort((a, b) => spot(a).y - spot(b).y);
          for (const i of order) {
            const p = g.players[i], s = spot(i), low = acts && acts[i] === "duck" && (ph === "throw" || ph === "splat"), got = ph === "splat" && hit[i].length && !low, thr = ph === "throw" && typeof acts[i] === "number"; g.who(p.char, got ? "sad" : thr ? "go" : ph === "splat" && typeof acts[i] === "number" && acts[acts[i]] !== "duck" ? "happy" : "idle", s.x, s.y, s.h, { sy: low ? .45 : 1, sx: low ? 1.15 : 1 });
            if (got) g.spr("piesplat", s.x, s.y - s.h * .58 + t * 8, s.h * .74, { a: (1.9 - t) * 2 }); if (i || g.watch) { g.flag(p, s.x, s.y - s.h - (n > 4 ? 34 : 44), { w: g.watch ? 170 : 82 }); } const z = g.watch ? 1.7 : 1; g.card(s.x + s.h * .26, s.y - 34 * z, 38 * z, 32 * z, { col: g.GOLD, r: 12 * z, lw: 3 * z }); g.words(pts[i], s.x + s.h * .26 + 19 * z, s.y - 31 * z, 40 * z, 21 * z, { w: 800 }); for (let k = 0; k < ducks[i]; k++) g.spr("bob_yellow", s.x - s.h * .42 + k * 17 * z, s.y + 12, 18 * z);
            if (ph === "pick" && i) { g.hit(String(i), s.x - (n > 4 ? 44 : 52), s.y - s.h - 30, n > 4 ? 88 : 104, s.h + (n > 4 ? 34 : 50)); }
          }
          if (ph === "throw") acts.forEach((a, i) => { if (typeof a !== "number") return; const f = spot(i), q = spot(a), k = clamp(t / .75), x = lerp(f.x, q.x, k), y = lerp(f.y - f.h * .6, q.y - q.h * .55, k) - Math.sin(k * 3.14) * (g.watch ? 150 : 60); g.spr("pie", x, y, g.watch ? 88 : lerp(i ? 46 : 74, a ? 46 : 90, k), { r: k * 8 }); });
          if (g.watch) { g.text(ph === "pick" || ph === "wait" ? "Splat someone, or duck?" : ph === "splat" ? (hit.some((by, i) => by.length && acts[i] !== "duck") ? "Splat!" : "All missed!") : "", 195, 84, 38); g.text(`Round ${r + 1} of ${ROUNDS}`, 195, 128, 22); return; }
          const y = g.H - 78; if (ph === "pick") { g.card(40, g.top + 6, 310, 46); g.words(`${r + 1} of ${ROUNDS}: splat someone, or duck!`, 195, g.top + 16, 306, 19, { w: 800 }); g.button("duck", 95, y, 200, 54, ducks[0] ? `Duck! (${ducks[0]} left)` : "No ducks left", { col: g.BLUE, off: !ducks[0] }); }
          else if (ph === "wait") g.text(mine === "duck" ? "You're ducking" : `Aiming at ${g.players[mine].name}`, 195, y + 28, 24);
          if (ph !== "pick") g.text(`Round ${r + 1} of ${ROUNDS}`, 195, g.top + 14, 18);
        },
      };
    },
  });

  /* ---------- 13. Balloon Pump: how big dare you go? ---------- */
  Fair.add({
    id: "balloons", tv: true, name: "Balloon Pump", skill: "nerve", icon: "balloon_red", bg: "fair", secs: 45, unit: "points", duel: true, bot: [90, 260], music: "ff-tense",
    how: ["Hold to pump. Let go to stop.", "Tie it off to keep the points. If it pops, you get nothing. Five balloons."], art: ["balloon_red", "balloon_blue", "balloon_yellow", "balloon_green", "balloon_purple", "pump", "pumphandle"],
    make(g) {
      const COL = g.shuffle(["red", "blue", "yellow", "green", "purple"]); let n = 0, size = 0, burst = 0, hold = false, ph = "go", t = 0, wob = 0, stroke = 0, kept = []; const LIMIT = Array.from({ length: 5 }, () => Math.round(30 + 75 * Math.pow(g.rnd(), .8)));
      const nextB = () => { n++; if (n >= 5) { n = 4; ph = "end"; g.finish(); return; } size = 0; ph = "go"; t = 0; };
      return {
        down() { if (ph === "go") hold = true; }, up() { hold = false; },
        tap(id) { if (id === "tie" && ph === "go" && size >= 5) { const v = Math.round(size); g.add(v, 195, g.by(300), v > 70 ? g.GOLD : "#fff"); kept.push(v); ph = "fly"; t = 0; hold = false; g.fx("ff-squeak"); g.fx("coin"); if (v > 65) g.voice(g.me.char, "yay"); } },
        step(dt) {
          t += dt; burst = LIMIT[n]; const near = clamp((size - burst * .72) / (burst * .28));
          if (ph === "go") { if (hold) { const was = Math.floor(stroke); stroke += dt * 3.2; if (Math.floor(stroke) !== was) g.fx("ff-pump", { rate: .9 + size * .006 }); size += dt * 24; wob = Math.min(1, wob + dt * 4); if (near > 0 && Math.random() < dt * 9) { g.fx("ff-creak", { rate: 1 + near * .4, vol: .5 + near * .5 }); g.buzz(15); } if (size >= burst) { ph = "pop"; t = 0; hold = false; kept.push(0); g.fx("ff-bang"); g.shake(18); g.buzz(140); g.flash("#fff", .7); g.burst(195, g.by(360), [{ red: g.RED, blue: g.BLUE, yellow: g.GOLD, green: g.GREEN, purple: g.PURPLE }[COL[n]], "#fff"], 40, { v: 420, r: 8 }); g.float("Pop!", 195, g.by(340), "#fff", 60); g.voice(g.me.char, "aww"); } } else wob = Math.max(0, wob - dt * 1.4); }
          else if ((ph === "pop" && t > 1.1) || (ph === "fly" && t > .9)) nextB();
        },
        draw(c) {
          const base = g.by(585), s = 66 + size * 2.15, near = clamp((size - LIMIT[n] * .72) / (LIMIT[n] * .28)), j = near * 5 * (hold ? 1 : .35); g.shadow(120, base + 38, 90); g.spr("pumphandle", 128 - 26, base - 96 + (hold ? Math.abs(Math.sin(stroke * 3.14)) * 46 : 0), 70, { ay: 0 }); g.spr("pump", 128, base + 40, 158, { ay: 1 });
          const bx = 203, y = base - 84; if (ph === "go" || ph === "fly") { const up = ph === "fly" ? g.ease.in(t / .9) * 700 : 0; g.spr("balloon_" + COL[n], bx + (Math.random() - .5) * j + (up ? Math.sin(t * 8) * 14 : 0), y - up + 8, s, { ay: 1, sx: 1 + Math.sin(g.t * 16) * .025 * wob, sy: 1 - Math.sin(g.t * 16) * .025 * wob, r: Math.sin(g.t * 1.6) * .03 }); if (!up) g.text(Math.round(size), bx, y - s * .66, 26 + size * .3); }
          g.who(g.me.char, ph === "pop" ? "sad" : ph === "fly" ? "happy" : near > .4 ? "sad" : "idle", 322, base + 44, 128);
          for (let i = 0; i < 5; i++) { const x = 34 + i * 40; if (kept[i] == null) g.spr("balloon_" + COL[i], x, g.top + 34, 26, { a: i === n ? 1 : .55 }); else g.text(kept[i] ? kept[i] : "✗", x, g.top + 34, 20, { col: kept[i] ? "#fff" : "#ffb0a8" }); }
          g.button("tie", 95, g.H - 78, 200, 54, "Tie it off", { col: g.GREEN, off: ph !== "go" || size < 5 }); if (ph === "go" && !size) g.text("Hold anywhere to pump", 195, g.H - 104, 22);
        },
      };
    },
  });

  /* ---------- 14. Caricature Corner: draw, then vote ---------- */
  const FACES = [["A pirate who's lost his ship", "pirate", "sad"], ["The King on a rollercoaster", "crown", "shock"], ["A clown who hates his job", "clown", "angry"], ["Grandma winning the bingo", "bun", "happy"], ["A chef who's burnt the lot", "chef", "sad"], ["A wizard who's sat on his wand", "wizard", "shock"], ["A cowboy who's scared of horses", "cowboy", "shock"], ["Dad after a very bad haircut", "tuft", "angry"], ["A bobby who's lost his whistle", "bobby", "sad"], ["A rock star at bedtime", "mohawk", "happy"], ["Someone eating a whole lemon", "tuft", "shock"], ["A strongman with a splinter", "bald", "sad"], ["A snowman on a sunbed", "bobble", "happy"], ["A vampire at the dentist", "slick", "shock"]];
  // Pretend players' pictures: a face put together from wobbly pen strokes, so each one comes out different.
  function doodle(face, rnd) {
    const S = [], w = n => (rnd() - .5) * n, INKS = ["#1d2a6b", "#e2342d", "#2f8df5", "#3fae49", "#ffb300"], line = (col, size, pts) => S.push({ col, size, pts: pts.map(([x, y]) => [x + w(4), y + w(4)]) }), arc = (x, y, rx, ry, a, b, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const q = a + (b - a) * i / n; return [x + Math.cos(q) * rx, y + Math.sin(q) * ry]; }), k = INKS[0], [, hat, mood] = face, fw = 62 + w(24), fh = 74 + w(24), cx = 150 + w(12), cy = 172 + w(10), hc = INKS[1 + Math.floor(rnd() * 4)];
    line(k, 5, arc(cx, cy, fw, fh, w(1), 6.4)); const ex = fw * .42, ey = cy - 16, er = 9 + rnd() * 9; [-1, 1].forEach(s => { line(k, 4, arc(cx + s * ex, ey, er, er * (mood === "shock" ? 1.5 : 1), 0, 6.4, 10)); line(k, 7, [[cx + s * ex, ey], [cx + s * ex + 1, ey + 2]]); const d = mood === "angry" ? -s * 10 : mood === "sad" ? s * 9 : 0; line(k, 5, [[cx + s * (ex - 13), ey - er - 8 - d * -.6 * 1], [cx + s * (ex + 13), ey - er - 8 + d * -.6]]); });
    line(rnd() < .5 ? k : INKS[1], 5, arc(cx, cy + 8, 9 + rnd() * 10, 8 + rnd() * 12, 5.2, 9.6, 10)); const my = cy + fh * .52; if (mood === "shock") line(INKS[1], 5, arc(cx, my, 13, 17, 0, 6.4)); else if (mood === "happy") { line(INKS[1], 5, arc(cx, my - 14, 30, 22, 0, 3.14)); line(k, 3, [[cx - 30, my - 14], [cx + 30, my - 14]]); } else line(k, 5, arc(cx, my + 12, 26, 17, 3.3, 6.1)); if (mood === "sad") line(INKS[2], 5, [[cx - ex, ey + er + 4], [cx - ex - 4, ey + er + 24]]);
    const T = cy - fh + 6, Z = (c, s, p) => line(c, s, p); ({ pirate() { Z(k, 7, [[cx - 82, T + 14], [cx - 40, T - 34], [cx, T - 46], [cx + 40, T - 34], [cx + 82, T + 14], [cx - 82, T + 14]]); Z(k, 5, arc(cx - ex, ey, er + 5, er + 5, 0, 6.4)); Z(k, 9, arc(cx - ex, ey, er - 2, er - 2, 0, 6.4)); Z(k, 5, [[cx - fw, ey - 26], [cx + fw * .8, ey - 40]]); }, crown() { Z(INKS[4], 7, [[cx - 54, T + 10], [cx - 58, T - 42], [cx - 26, T - 14], [cx, T - 52], [cx + 26, T - 14], [cx + 58, T - 42], [cx + 54, T + 10], [cx - 54, T + 10]]); }, clown() { [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) Z(hc, 6, arc(cx + s * (fw + 10 + i * 3), cy - 44 + i * 24, 17, 15, 0, 6.4)); }); Z(INKS[1], 14, arc(cx, cy + 8, 9, 9, 0, 6.4)); }, bun() { Z(k, 5, arc(cx, T - 14, 24, 21, 0, 6.4)); for (let i = 0; i < 5; i++) Z(k, 4, arc(cx - 40 + i * 20, T + 12, 12, 12, 3.14, 6.28)); }, chef() { Z(k, 5, [[cx - 40, T + 8], [cx - 42, T - 26], ...arc(cx - 34, T - 44, 24, 20, 2, 5), ...arc(cx, T - 58, 26, 22, 3.6, 5.8), ...arc(cx + 34, T - 44, 24, 20, 4.4, 7.3), [cx + 40, T + 8], [cx - 40, T + 8]]); }, wizard() { Z(hc, 6, [[cx - 70, T + 14], [cx + 12, T - 92], [cx + 70, T + 14], [cx - 70, T + 14]]); Z(INKS[4], 5, [[cx - 8, T - 26], [cx + 8, T - 8]]); Z(k, 4, [[cx - 40, cy + 58], [cx, cy + 118], [cx + 40, cy + 58]]); }, cowboy() { Z("#1d2a6b", 7, [[cx - 92, T + 4], [cx - 50, T + 16], [cx + 50, T + 16], [cx + 92, T + 4]]); Z(INKS[4], 6, [[cx - 42, T + 12], [cx - 36, T - 38], [cx, T - 28], [cx + 36, T - 38], [cx + 42, T + 12]]); }, tuft() { for (let i = 0; i < 9; i++) Z(k, 4, [[cx - 40 + i * 10, T + 8], [cx - 50 + i * 12 + w(20), T - 24 + w(22)]]); }, bobby() { Z(INKS[0], 8, [[cx - 56, T + 14], ...arc(cx, T + 6, 46, 58, 3.3, 6.1), [cx + 56, T + 14], [cx - 56, T + 14]]); Z(INKS[4], 6, arc(cx, T - 14, 10, 10, 0, 6.4)); }, mohawk() { for (let i = 0; i < 8; i++) Z(hc, 7, [[cx - 24 + i * 7, T + 6], [cx - 28 + i * 8, T - 52 + w(12)]]); }, bald() { Z(k, 6, arc(cx - 18, cy + 26, 18, 9, 3.4, 6.2)); Z(k, 6, arc(cx + 18, cy + 26, 18, 9, 3.2, 6)); }, bobble() { Z(INKS[1], 6, arc(cx, T + 12, 58, 48, 3.14, 6.28)); Z(INKS[1], 7, [[cx - 60, T + 12], [cx + 60, T + 12]]); Z(INKS[2], 7, arc(cx, T - 46, 12, 12, 0, 6.4)); }, slick() { Z(k, 8, [[cx - fw, cy - 26], [cx - 30, T + 4], [cx, T + 24], [cx + 30, T + 4], [cx + fw, cy - 26]]); [-1, 1].forEach(s => Z(k, 4, [[cx + s * 14, my - 4], [cx + s * 10, my + 14], [cx + s * 5, my - 4]])); } }[hat] || (() => {}))(); return S;
  }
  Fair.add({
    id: "caricature", tv: "answers", most: 140, name: "Caricature Corner", skill: "drawing", icon: "pole", menuIcon: "c-toffee-go", bg: "table", secs: 0, unit: "votes", group: true, fits: [3, 6], music: "ff-waltz", noScore: true,
    how: ["Draw what it says before time runs out.", "Then everyone votes for their favourite."], art: [],
    make(g) {
      const face = g.pick(FACES), INKS = ["#1d2a6b", "#e2342d", "#2f8df5", "#3fae49", "#ffb300", "#ff8fc7"]; let ph = "draw", t = 0, S = [], cur = null, ink = 0, fat = 0, all = [], order = [], votes = null, mine = -1; const DRAW = 40;
      const pack = list => { let len = list.reduce((a, s) => a + s.pts.length, 0), skip = Math.max(1, Math.ceil(len / 1200)); return list.slice(-160).map(s => [INKS.indexOf(s.col), s.size, ...s.pts.filter((_, i) => i % skip === 0 || i === s.pts.length - 1).flat().map(Math.round)]); }, unpack = v => typeof v === "number" ? doodle(face, Fair.rng(v)) : (v || []).map(q => ({ col: INKS[q[0]], size: q[1], pts: Array.from({ length: (q.length - 2) >> 1 }, (_, i) => [q[2 + i * 2], q[3 + i * 2]]) }));
      const paper = () => { const w = 350, h = Math.min(400, g.H - g.top - 200); return { x: 20, y: g.top + 66, w, h, k: Math.min(w / 300, h / 330) }; }; const n = g.players.length;
      const ink2 = (c, list, x, y, k) => { c.save(); c.translate(x, y); c.scale(k, k); c.lineCap = c.lineJoin = "round"; for (const s of list) { c.strokeStyle = s.col; c.lineWidth = s.size; c.beginPath(); s.pts.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); if (s.pts.length === 1) c.lineTo(s.pts[0][0] + .1, s.pts[0][1]); c.stroke(); } c.restore(); };
      function done() { if (ph !== "draw") return; ph = "wait"; t = 0; g.clock(null); cur = null; g.fx("camera"); g.table(pack(S), () => Math.floor(g.rnd() * 1e9), a => { all = a.map(unpack); order = g.shuffle(a.map((_, i) => i)); ph = "vote"; t = 0; g.fx("whoosh"); }); }
      const tile = k => { const cols = 2, rows = Math.ceil(n / 2), top = g.top + 66, h = (g.H - top - 14) / rows; return { x: 12 + (k % cols) * 186, y: top + Math.floor(k / cols) * h, w: 178, h: h - 12 }; };
      function vote(i) { mine = i; ph = "count"; t = 0; g.clock(null); g.fx("tap"); g.table(i, (p, k) => g.pick(order.filter(q => q !== k)), v => { votes = Array(n).fill(0); v.forEach((q, k) => g.after(.35 + k * .45, () => { votes[q]++; g.fx("coin", { rate: 1 + votes[q] * .15 }); })); g.after(.8 + n * .45, () => { ph = "win"; t = 0; const hi = Math.max(...votes); votes.forEach((q, k) => { if (q === hi) g.voice(g.players[k].char, "yay"); }); g.fx("cheer"); g.confetti(); }); g.after(4 + n * .45, () => { g.scores = votes.slice(); g.score = votes[0]; g.finish(); }); }, .5, { who: true }); }
      return {
        fine: true,
        down(p) { if (ph !== "draw") return; const q = paper(); if (p.x < q.x || p.y < q.y || p.x > q.x + q.w || p.y > q.y + q.h) return; const o = [(p.x - q.x - (q.w - 300 * q.k) / 2) / q.k, (p.y - q.y) / q.k]; cur = { col: INKS[ink], size: fat ? 14 : 6, pts: [o] }; S.push(cur); },
        move(p) { if (!cur) return; const q = paper(), o = [(clamp(p.x, q.x, q.x + q.w) - q.x - (q.w - 300 * q.k) / 2) / q.k, (clamp(p.y, q.y, q.y + q.h) - q.y) / q.k], l = cur.pts[cur.pts.length - 1]; if (Math.hypot(o[0] - l[0], o[1] - l[1]) > 1.5) cur.pts.push(o); }, up() { cur = null; },
        tap(id) { if (id === "done") done(); else if (id === "undo") { S.pop(); g.fx("tap"); } else if (id === "fat") { fat = !fat; g.fx("tap"); } else if (id[0] === "i") { ink = +id[1]; g.fx("tap"); } else if (id[0] === "v" && ph === "vote") vote(+id[1]); },
        step(dt) { t += dt; if (ph === "draw") { g.clock(DRAW - t, DRAW); if (t > DRAW) done(); } else if (ph === "vote") { g.clock(20 - t, 20); if (t > 20) vote(g.pick(order.filter(i => i))); } },
        watch(c) {
          const { l, r } = g.watch, W = r - l, seats = g.players.map((_, s) => g.fromSeat(s)); g.text(ph === "draw" || ph === "wait" ? face[0] : ph === "vote" ? `${face[0]}: which is best?` : ph === "win" ? "The winner!" : "Counting the votes\u2026", 195, 92, 36, { max: W - 60, col: g.GOLD });
          if (ph === "draw" || ph === "wait") { const w = Math.min(230, W / n), h = Math.min(220, w * 1.05); seats.forEach((i, s) => { const x = 195 + (s - (n - 1) / 2) * w, y = 560, a = w * .4; // backs of the easels: no telling who drew what
              g.who(g.players[i].char, "idle", x, y, h, { key: "e" + s }); c.strokeStyle = "#8a5228"; c.lineWidth = 9; c.lineCap = "round"; [[-a * .5, -a], [a * .5, a]].forEach(([p, q]) => { c.beginPath(); c.moveTo(x + p, y - 60); c.lineTo(x + q, y + 44); c.stroke(); }); const wag = Math.sin(g.t * 7 + s * 2) * 2; g.card(x - a + wag * .4, y - 92, a * 2, 108, { r: 8, col: "#d9a666", edge: "#8a5228", lw: 6 }); g.text("?", x, y - 36, 54); g.flag(g.players[i], x, y + 52, { w: w - 24 }); }); g.text("Eyes on your own drawing!", 195, 170, 26); return; }
          const cols = n > 4 ? 3 : n, rows = Math.ceil(n / cols), H = (g.H - 130) / rows - 14, k = Math.min((H - 8) / 330, (W / cols - 26) / 300), w = 300 * k + 12, h = 330 * k + 8; order.forEach((i, q) => { const row = Math.floor(q / cols), inRow = Math.min(cols, n - row * cols), x = 195 + (q % cols - (inRow - 1) / 2) * (w + 14) - w / 2, y = 126 + row * (h + 14), best = votes && ph === "win" && votes[i] === Math.max(...votes); g.card(x, y, w, h, { col: best ? "#fff0b0" : "#fffef8", edge: best ? g.GOLD : g.INK, lw: best ? 9 : 4 }); c.save(); g.rr(x, y, w, h, 18); c.clip(); ink2(c, all[i], x + 6, y + 4, k); c.restore(); if (ph === "win") g.flag(g.players[i], x + w / 2, y + h - 48, { w: Math.min(180, w - 16) }); if (votes) for (let v = 0; v < votes[i]; v++) g.spr("token", x + 32 + v * 36, y + 32, 46); });
        },
        draw(c) {
          g.card(12, g.top + 4, 366, 50, { r: 20, col: g.GOLD }); g.words(ph === "draw" || ph === "wait" ? face[0] : ph === "vote" ? "Tap your favourite (not your own)" : ph === "win" ? "The winner!" : "Counting the votes…", 195, g.top + 15, 356, face[0].length > 30 ? 20 : 22, { w: 800 });
          if (ph === "draw" || ph === "wait") { const q = paper(); g.card(q.x - 4, q.y - 2, q.w + 8, q.h + 6, { r: 8, col: "#fffef8" }); c.save(); g.rr(q.x, q.y, q.w, q.h, 6); c.clip(); ink2(c, S, q.x + (q.w - 300 * q.k) / 2, q.y, q.k); c.restore(); if (!S.length && ph === "draw") g.words("Draw here", 195, q.y + q.h / 2 - 14, 200, 24, { col: "#b9b6a8" }); const y = q.y + q.h + 22; INKS.forEach((k, i) => { const x = 42 + i * 61; c.fillStyle = g.INK; c.beginPath(); c.arc(x, y + 22, i === ink ? 26 : 21, 0, 7); c.fill(); c.fillStyle = k; c.beginPath(); c.arc(x, y + 22, i === ink ? 20 : 17, 0, 7); c.fill(); if (i === ink) { c.strokeStyle = "#fff"; c.lineWidth = 3; c.stroke(); } g.hit("i" + i, x - 28, y - 4, 56, 52); }); g.button("undo", 14, y + 58, 108, 44, "Undo", { col: g.BLUE, size: 19 }); g.button("fat", 134, y + 58, 108, 44, fat ? "Thin pen" : "Thick pen", { col: g.PURPLE, size: 19 }); g.button("done", 254, y + 58, 122, 44, "Done", { col: g.GREEN, size: 21, off: ph !== "draw" }); }
          else order.forEach((i, k) => { const b = tile(k), best = votes && ph === "win" && votes[i] === Math.max(...votes); if (b.h < 40) return; const s = Math.min((b.w - 8) / 300, (b.h - 8) / 330); g.card(b.x, b.y, b.w, b.h, { col: best ? "#fff0b0" : "#fffef8", edge: mine === i ? g.GREEN : g.INK, lw: mine === i || best ? 6 : 4 }); ink2(c, all[i], b.x + (b.w - 300 * s) / 2, b.y + 4, s); if (ph === "vote" && i) g.hit("v" + i, b.x, b.y, b.w, b.h); if (ph === "vote" && !i) g.flag(g.me, b.x + b.w / 2, b.y + b.h - 32, { label: "Yours" }); if (ph === "win") g.flag(g.players[i], b.x + b.w / 2, b.y + b.h - 32); if (votes) for (let v = 0; v < votes[i]; v++) g.spr("token", b.x + 24 + v * 26, b.y + 24, 32); });
        },
      };
    },
  });

  /* ---------- 15. Helter-Skelter Dash: dodge on the way down ---------- */
  Fair.add({
    id: "helter", tv: true, name: "Helter-Skelter Dash", skill: "dodging", icon: "helter", bg: "sky", secs: 35, unit: "points", duel: true, bot: [60, 180], music: "ff-chase", poses: ["back"],
    how: ["Swipe left or right to steer your mat.", "Grab the tokens. Mind the buckets and pigeons!"], art: ["mat_", "bucket", "haybale", "pigeon", "token", "helter"],
    make(g) {
      let lane = 1, x = 1, v = 9, dist = 0, things = [], nextAt = 14, open = 1, hurt = 0, sw = null, coins = 0, tilt = 0, far = 0; const FAR = 46;
      // Down the slide: d is how far ahead, 0 is where you sit.
      const P = (l, d) => { const s = 1 / (1 + d * .16), y0 = g.H - 128, yh = g.H * .3, bend = Math.sin((dist + d) * .035) * d * d * .055; return { x: 195 + (l - 1) * 116 * s + bend, y: yh + (y0 - yh) * s, s }; };
      const turn = d => { const n = clamp(lane + d, 0, 2); if (n !== lane) { lane = n; tilt = d; g.fx("whoosh", { vol: .5, rate: 1.2 }); } };
      return {
        down(p) { sw = { x: p.x, done: 0 }; }, move(p) { if (sw && !sw.done && Math.abs(p.x - sw.x) > 22) { turn(p.x > sw.x ? 1 : -1); sw = { x: p.x, done: 1 }; } else if (sw && sw.done && Math.abs(p.x - sw.x) > 46) { turn(p.x > sw.x ? 1 : -1); sw.x = p.x; } }, up(p) { if (sw && !sw.done) turn(p.x > 195 ? 1 : -1); sw = null; },
        step(dt) {
          const top = 12 + g.t * .42; v += (top - v) * dt * (hurt ? .5 : 1.4); dist += v * dt; x += (lane - x) * Math.min(1, dt * 13); tilt *= 1 - dt * 7; hurt = Math.max(0, hurt - dt);
          while (nextAt < dist + FAR) { open = clamp(open + g.ri(-1, 1), 0, 2); /* the way through is never more than one lane over from the last one */ const full = g.t > 7 && g.rnd() < .5; for (let l = 0; l < 3; l++) { if (l !== open && (full || g.rnd() < .45)) things.push({ l, d: nextAt, k: g.pick(["bucket", "haybale", "pigeon"]) }); } if (g.rnd() < .7) for (let i = 0; i < 3; i++) things.push({ l: open, d: nextAt + i * 1.6, k: "token" }); nextAt += Math.max(7.5, 12 - g.t * .1) + g.rf(0, 3); }
          for (const o of things) { const q = o.d - dist; if (!o.got && q < .9 && q > -.7 && Math.abs(o.l - x) < .55) { o.got = 1; const p = P(o.l, 0); if (o.k === "token") { coins++; g.add(2); g.fx("coin", { rate: 1 + (coins % 6) * .06 }); g.burst(p.x, p.y - 30, g.GOLD, 7); } else if (!hurt) { hurt = 1.1; v = 3.5; g.fx(o.k === "pigeon" ? "ff-coo" : "ff-crash"); g.shake(16); g.buzz(110); g.burst(p.x, p.y - 20, o.k === "haybale" ? ["#e9bf4d", "#fff"] : o.k === "bucket" ? ["#8fdcff", "#fff"] : ["#aeb6d1", "#fff"], 22); g.voice(g.me.char, "aww"); o.fly = 1; } } if (o.fly) o.fly += dt * 3; }
          things = things.filter(o => o.d > dist - 1.5 && !(o.got && !o.fly) && !(o.fly > 3)); const m = Math.floor(dist / 9); if (m > far) { g.score += m - far; far = m; }
        },
        draw(c) {
          const seg = 1.6, col = i => i % 2 ? "#ffd23c" : "#ffb91f", off = dist % (seg * 2);
          for (let i = 28; i >= -2; i--) { const d0 = i * seg - off, d1 = d0 + seg + .03; if (d1 < -3.5) continue; const a = P(1, Math.max(-3.5, d0)), b = P(1, d1), w = 196; const quad = (o0, o1, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(a.x + o0 * a.s, a.y); c.lineTo(a.x + o1 * a.s, a.y); c.lineTo(b.x + o1 * b.s, b.y - .6); c.lineTo(b.x + o0 * b.s, b.y - .6); c.fill(); }; quad(-w - 34, w + 34, i % 2 ? "#c92a25" : "#fff3d6"); quad(-w, w, col(i)); quad(-w, -w + 20, "rgba(120,60,0,.28)"); quad(w - 20, w, "rgba(120,60,0,.28)"); quad(-62, -54, "rgba(255,255,255,.5)"); quad(54, 62, "rgba(255,255,255,.5)"); }
          for (const o of things.slice().sort((a, b) => b.d - a.d)) { const d = o.d - dist; if (d > 42) continue; const p = P(o.l, Math.max(-1.4, d)), a = clamp((42 - d) / 6); if (o.fly) { g.spr(o.k, p.x + (o.l - 1.2) * o.fly * 70, p.y - Math.sin(Math.min(1, o.fly / 2) * 3.1) * 180, 92 * p.s, { r: o.fly * 4, ay: .9 }); continue; } if (o.k === "token") g.spr("token", p.x, p.y - 26 * p.s, 54 * p.s, { sx: Math.cos(g.t * 5 + o.d), a }); else { g.shadow(p.x, p.y, 48 * p.s); g.spr(o.k, p.x, p.y + 6 * p.s, 98 * p.s, { ay: .95, a }); } }
          const p = P(x, 0), blink = hurt && Math.sin(g.t * 40) > .2; c.save(); c.translate(p.x, p.y + 6); c.rotate(tilt * .25 + (hurt ? Math.sin(hurt * 20) * .2 : 0)); g.shadow(0, 26, 64, .3); g.spr("mat_", 0, 6, 104, { sy: .62 }); g.spr(`c-${g.me.char}-back`, 0, 18, 0, { h: 150, ay: .95, a: blink ? .5 : 1, sy: .9, ride: 1 }); c.restore();
          if (g.t > 1) for (let i = 0; i < Math.floor(v / 3); i++) { c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 3; const y = (i * 137 + g.t * 900) % g.H, q = i % 2 ? 14 + i * 3 : 376 - i * 3; c.beginPath(); c.moveTo(q, y); c.lineTo(q, y + 40); c.stroke(); }
        },
      };
    },
  });

  /* ---------- 16. Ice Cream Rush: build the order in the right order ---------- */
  const ICE = ["vanilla", "strawb", "choc", "mint"], CAST = Fair.LOCALS.filter(k => k !== "whippy");
  Fair.add({
    id: "icecream", tv: true, name: "Ice Cream Rush", skill: "speed", icon: "scoop_strawb", bg: "kiosk", secs: 45, unit: "points", bot: [80, 240], music: "ff-chase",
    how: ["Copy the order from the bottom up.", "Soon you'll only get a quick look. Tap the bubble to see it again."], art: ["cone", "flake", "sauce", ...ICE.map(k => "scoop_" + k), ...CAST.flatMap(k => ["idle", "happy", "sad", "blink", "walk", "cheer"].map(p => `c-${k}-${p}`))],
    make(g) {
      let who = g.pick(CAST), order = [], made = [], n = 0, t = 0, ph = "in", peek = 0, spoil = 0;
      function deal() { const len = n < 2 ? 2 : n < 5 ? 3 : n < 8 ? 4 : 5; const sc = Math.min(4, Math.max(1, len - (n > 1 ? g.ri(0, 2) : 0))); order = Array.from({ length: Math.min(sc, len) }, () => g.pick(ICE)); if (order.length < len) order.push("sauce"); if (order.length < len) order.push("flake"); made = []; who = g.pick(CAST.filter(k => k !== who)); ph = "in"; t = 0; peek = 0; }
      deal(); const cx = 108, tower = (list, x, y, s, o = {}) => { g.spr("cone", x, y, 58 * s, { ay: 0, a: o.a }); let yy = y + 6 * s; list.forEach((k, i) => { if (k === "sauce") { g.spr("sauce", x, yy + 9 * s, 66 * s, { a: o.a }); yy -= 6 * s; } else if (k === "flake") g.spr("flake", x + 12 * s, yy + 2 * s, 17 * s, { ay: 1, a: o.a, r: .15 }); else { g.spr("scoop_" + k, x, yy - 12 * s, 66 * s, { a: o.a }); yy -= 29 * s; } }); return yy; };
      return {
        tap(id) {
          if (id === "peek") { peek = Math.min(t, 99) + 1.3; g.fx("tap"); return; } if (ph !== "order" || spoil) return;
          if (order[made.length] === id) { made.push(id); g.fx(id === "sauce" ? "ff-squirt" : id === "flake" ? "ff-crunch" : "ff-scoop", { rate: 1 + made.length * .05 }); if (made.length === order.length) { const v = 6 + order.length * 3 + Math.max(0, Math.round(6 - t)); g.add(v, 270, g.by(420), v > 20 ? g.GOLD : "#fff"); g.fx("cash"); g.voice(who, "yay"); ph = "out"; t = 0; n++; g.burst(270, g.by(440), [g.GOLD, "#fff", g.PINK], 14); } }
          else { spoil = .8; g.fx("ff-splat"); g.shake(8); g.buzz(70); g.voice(who, "aww", { vol: .7 }); }
        },
        step(dt) { t += dt; if (ph === "in" && t > .35) { ph = "order"; t = 0; } else if (ph === "out" && t > .6) deal(); if (spoil) { spoil -= dt; if (spoil <= 0) { spoil = 0; made = []; } } },
        draw(c) {
          const cy = g.by(556), ty = Math.min(cy - 12, g.H - 292), off = ph === "in" ? (1 - g.ease.out(t / .35)) * 260 : ph === "out" ? g.ease.in(t / .6) * 260 : 0; g.who(who, ph === "out" ? "happy" : spoil ? "sad" : t > 9 && ph === "order" ? "sad" : "idle", 288 + off, cy + 26, 200, { shadow: 0 });
          c.save(); c.beginPath(); c.restore(); if (off === 0 || ph === "out") tower(made, cx + (ph === "out" ? g.ease.io(t * 2.5) * 130 : 0), ty + (spoil ? (.8 - spoil) * 120 : 0), 1.32, { a: spoil ? spoil * 1.2 : 1 }); else tower([], cx, ty, 1.32);
          if (ph === "order") { const hide = n >= 4 && t > 2.4 && t > peek, bx = 158, bw = 128, bh = 66 + order.length * 26 + 56, by = Math.max(g.top + 6, cy - 200 - bh); c.fillStyle = g.INK; c.beginPath(); c.moveTo(bx + 84, by + bh - 4); c.lineTo(bx + 120, by + bh + 28); c.lineTo(bx + 112, by + bh - 4); c.fill(); g.card(bx, by, bw, bh, { r: 26, col: "#fff" }); if (hide) { g.text("?", bx + 64, by + bh / 2, 64, { col: g.GOLD }); } else tower(order, bx + 64, by + bh - 96, .9); g.hit("peek", bx, by, bw, bh); }
          const y = g.H - 176, w = 114, B = [["vanilla", "#e8c65a"], ["strawb", "#ff6f98"], ["choc", "#8a5230"], ["mint", "#5fcf9b"], ["sauce", "#c3122d"], ["flake", "#f0b45c"]]; B.forEach(([k, col], i) => { const im = k === "sauce" || k === "flake" ? k : "scoop_" + k; g.button(k, 14 + (i % 3) * 124, y + Math.floor(i / 3) * 84, w, 66, "", { col, pic: im, pw: k === "flake" ? 13 : k === "sauce" ? 64 : 66 }); });
        },
      };
    },
  });
})();
