/* Find the Lady, Teddy Grabber, Human Cannonball, Tug of War, Buzz Wire, Penny Pusher, Change Please, Plate Spinner */
(function () {
  "use strict";
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- 17. Find the Duck: follow the cup ---------- */
  Fair.add({
    id: "cups", tv: true, name: "Find the Duck", skill: "watching", icon: "cup_red", bg: "stallbg", secs: 0, unit: "points", bot: [40, 140], music: "ff-silly",
    how: ["Watch which cup the duck goes under.", "Keep your eye on it while they shuffle. Six goes, getting quicker."], art: ["cup_red", "bob_yellow"],
    make(g) {
      let r = 0, n = 3, cups = [], duck = 0, ph = "", t = 0, moves = [], mi = 0, pick = -1; const ROUNDS = 6, by = () => g.by(618), X = i => 195 + (i - (n - 1) / 2) * (n < 4 ? 118 : n < 5 ? 92 : 75), CW = () => n < 4 ? 104 : n < 5 ? 86 : 70;
      function deal() { n = r < 2 ? 3 : r < 4 ? 4 : 5; cups = Array.from({ length: n }, (_, i) => ({ s: i, x: X(i), z: 0 })); duck = g.ri(0, n - 1); ph = "show"; t = 0; pick = -1; mi = 0; moves = []; const m = 4 + r * 2; let last = ""; for (let i = 0; i < m; i++) { const mv = []; const used = []; const k = r >= 3 && n >= 4 && g.rnd() < .45 ? 2 : 1; for (let j = 0; j < k; j++) { let a, b, tries = 0; do { a = g.ri(0, n - 1); b = g.ri(0, n - 1); } while ((a === b || used.includes(a) || used.includes(b) || (k === 1 && [a, b].sort().join() === last)) && ++tries < 60); if (a !== b && !used.includes(a) && !used.includes(b)) { mv.push([a, b]); used.push(a, b); last = [a, b].sort().join(); } } if (mv.length) moves.push(mv); } g.fx("ff-squeak"); }
      const DUR = () => [.55, .46, .41, .36, .32, .29][r];
      return {
        state: () => [r, ph], start: deal,
        step(dt) {
          t += dt; if (ph === "show" && t > 1.7) { ph = "mix"; t = 0; g.fx("ff-cup"); }
          else if (ph === "mix") { const d = DUR(), q = clamp(t / d), mv = moves[mi]; for (const [a, b] of mv) { const ca = cups.find(c => c.s === a), cb = cups.find(c => c.s === b), e = g.ease.io(q); ca.x = lerp(X(a), X(b), e); cb.x = lerp(X(b), X(a), e); ca.z = Math.sin(q * 3.1416); cb.z = -Math.sin(q * 3.1416); } if (q >= 1) { for (const [a, b] of mv) { const ca = cups.find(c => c.s === a), cb = cups.find(c => c.s === b); ca.s = b; cb.s = a; ca.z = cb.z = 0; } mi++; t = 0; if (mi >= moves.length) { ph = "pick"; g.fx("tick"); } else g.fx("ff-cup", { vol: .5, rate: .9 + Math.random() * .3 }); } }
          else if (ph === "pick") { g.clock(8 - t, 8); if (t > 8) choose(g.ri(0, n - 1)); } else if (ph === "tell" && t > 1.9) { if (++r >= ROUNDS) { r = ROUNDS - 1; ph = "end"; g.finish(); } else deal(); }
        },
        down(p) { if (ph !== "pick") return; let k = -1, bd = CW() * .62; cups.forEach((q, i) => { const d = Math.abs(q.x - p.x); if (d < bd && Math.abs(p.y - by() + 60) < 120) { bd = d; k = i; } }); if (k >= 0) choose(k); },
        draw(c) {
          const w = CW(), y = by(), early = g.early(r, ["show", "mix", "pick"]); [...cups.keys()].sort((a, b) => cups[a].z - cups[b].z).forEach(i => {
            const q = cups[i], lift = ph === "show" ? (i === duck ? Math.sin(clamp(t / 1.5) * 3.1416) * 110 : 0) : ph === "tell" && !early ? (i === pick ? g.ease.out(t * 4) * 110 : i === duck && t > .6 ? g.ease.out((t - .6) * 4) * 110 : 0) : 0, yy = y + q.z * 26, s = w * (1 + q.z * .1); g.shadow(q.x, yy, s * .5, .3); if (i === duck && lift > 3) g.spr("bob_yellow", q.x, yy + 2, w * .74, { ay: 1 }); g.spr("cup_red", q.x, yy + 4 - lift, s, { ay: 1, r: lift ? -.12 * lift / 110 : Math.cos(t * 9) * .02 * Math.abs(q.z) });
          });
          g.card(50, g.by(690) - 24, 290, 48, { col: ph === "pick" ? g.GOLD : g.CREAM }); g.words(ph === "show" ? "Watch the duck…" : ph === "mix" ? "Round and round…" : ph === "pick" ? "Where's the duck?" : ph === "tell" ? early ? "Picked one! Is it right?" : (pick === duck ? "Found it!" : "Not that one!") : "", 195, g.by(690) - 14, 280, 23, { w: 800 }); g.text(`Go ${r + 1} of ${ROUNDS}`, 70, g.top + 14, 18);
        },
      };
      function choose(k) { pick = k; ph = "tell"; t = 0; g.clock(null); g.fx("whoosh"); g.after(.25, () => { if (k === duck) { const v = 15 + r * 5; g.add(v, g.tv ? 195 : cups[k].x, by() - 150, r > 3 ? g.GOLD : "#fff"); g.fx("right"); g.fx("ch-duck-yay"); if (!g.tv) g.burst(cups[k].x, by() - 40, [g.GOLD, "#fff"], 16); if (r > 3) g.voice(g.me.char, "yay"); } else { g.fx("wrong"); g.voice(g.me.char, "aww"); } }); }
    },
  });

  /* ---------- 18. Teddy Grabber: across, back, drop ---------- */
  Fair.add({
    id: "grabber", tv: true, name: "Teddy Grabber", skill: "timing", icon: "claw_open", bg: "cab", secs: 0, unit: "points", duel: true, bot: [25, 110], music: "ff-silly",
    how: ["Hold to move the claw across. Let go to stop.", "Hold again to move it back, then it drops. Five goes."], art: ["claw_open", "claw_shut", "pz_teddy", "pl_alien", "pl_uni", "pl_penguin", "bob_yellow", "pz_crown"],
    make(g) {
      const KIND = [["bob_yellow", 10, .8], ["pl_alien", 15, .95], ["pl_penguin", 15, .95], ["pl_uni", 20, 1], ["pz_teddy", 25, 1.15], ["pz_crown", 40, .8]]; let toys = [], cx = .06, cz = .1, ph = "x", t = 0, hold = false, go = 5, got = null, dropY = 0, slip = 0, waited = 0;
      // The floor: x and z both run 0..1, z = 1 is the back.
      const F = (x, z) => { const s = lerp(1, .62, z), y = lerp(Math.min(g.by(752), g.H - 122), g.by(566), z); return { x: 195 + (x - .5) * 330 * s, y, s }; }, RAIL = () => g.top + 40;
      const lay = () => { toys = []; const pts = g.shuffle([[.3, .16], [.56, .1], [.84, .2], [.4, .46], [.68, .44], [.92, .56], [.5, .78], [.78, .8]]); const ks = g.shuffle([0, 0, 1, 2, 3, 3, 4, 4]); pts.forEach((p, i) => toys.push({ k: KIND[ks[i]], x: p[0] + g.rf(-.03, .03), z: p[1] + g.rf(-.03, .03) })); const far = toys.reduce((a, b) => b.z > a.z ? b : a); far.k = KIND[5]; };
      lay(); const press = on => { if (on) { if (ph === "x" || ph === "z") { hold = true; g.fx("ff-motor", { vol: .5 }); } } else if (hold) { hold = false; if (ph === "x") { ph = "z"; t = 0; waited = 0; g.fx("ff-clunk"); } else if (ph === "z") { ph = "down"; t = 0; g.fx("ff-clunk"); } } };
      const reset = () => { if (--go <= 0) { go = 0; ph = "end"; g.finish(); return; } ph = "x"; cx = .06; cz = .1; t = 0; got = null; waited = 0; if (toys.length < 5) lay(); };
      return {
        hold(id, on) { press(on); }, tap() {},
        step(dt) {
          t += dt; if (ph === "x" || ph === "z") waited += dt; g.clock(ph === "x" || ph === "z" ? 11 - waited : null, 11);
          if (hold) { if (ph === "x") { cx += dt * .36; if (cx >= .97) { cx = .97; press(false); } } else { cz += dt * .4; if (cz >= .95) { cz = .95; press(false); } } } else if ((ph === "x" || ph === "z") && waited > 11) { ph = "down"; t = 0; }
          if (ph === "down") { dropY = g.ease.io(t / .8); if (t > .8) { ph = "grab"; t = 0; g.fx("ff-clunk"); let b = null, bd = .13; for (const q of toys) { const d = Math.hypot(q.x - cx, (q.z - cz) * .8); if (d < bd) { bd = d; b = q; } } got = b; slip = b ? (bd < .055 ? 9 : bd < .09 ? (g.rnd() < .6 ? 9 : .55) : g.rf(.2, .6)) : 0; if (b) { b.held = 1; g.buzz(40); } } }
          else if (ph === "grab" && t > .35) { ph = "up"; t = 0; g.fx("ff-motor", { vol: .5 }); }
          else if (ph === "up") { dropY = 1 - g.ease.io(t / 1); if (got && t > slip && slip < 5) { got.held = 0; got.fall = .001; got.fy = dropY; got = null; g.fx("slide-whistle", { rate: .8 }); g.voice(g.me.char, "aww"); } if (t > 1) { ph = "home"; t = 0; } }
          else if (ph === "home") { const q = Math.min(1, dt * 3.4); cx += (.06 - cx) * q; cz += (.1 - cz) * q; if (t > 1.05) { if (got) { const p = F(.06, .1); toys.splice(toys.indexOf(got), 1); g.add(got.k[1], 80, p.y - 90, got.k[1] > 20 ? g.GOLD : "#fff"); g.fx("coins"); g.fx("right"); g.burst(p.x + 20, p.y - 60, [g.GOLD, "#fff", g.PINK], 24); g.voice(g.me.char, "yay"); } reset(); } }
          for (const q of toys) if (q.fall) { q.fall += dt * 3; if (q.fall > 1) { q.fall = 0; g.fx("boing", { vol: .5 }); } }
        },
        draw(c) {
          const p = F(cx, cz), rail = RAIL(), top = rail + 26, tipY = lerp(top + 96, p.y - 6 * p.s, dropY), w = 104 * p.s; c.fillStyle = "rgba(20,8,60,.35)"; g.rr(8, F(0, 0).y - 34, 74, 60, 14); c.fill(); g.words("Prizes", 45, F(0, 0).y - 16, 80, 17, { col: "#fff" });
          if (ph === "x" || ph === "z" || ph === "down") { const lx = F(cx, 0), l2 = F(cx, 1); c.setLineDash([7, 8]); c.lineWidth = 3; c.strokeStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.moveTo(lx.x, lx.y + 10); c.lineTo(l2.x, l2.y); c.stroke(); c.setLineDash([]); c.fillStyle = "rgba(10,4,50,.4)"; c.beginPath(); c.ellipse(p.x, p.y, 30 * p.s, 11 * p.s, 0, 0, 7); c.fill(); c.strokeStyle = "#fff"; c.stroke(); }
          const drawClaw = () => { c.strokeStyle = "#5b6480"; c.lineWidth = 7; c.beginPath(); c.moveTo(p.x, rail); c.lineTo(p.x, tipY - w * .8); c.stroke(); c.strokeStyle = "#dfe6f5"; c.lineWidth = 3; c.stroke(); g.spr(ph === "x" || ph === "z" || ph === "down" ? "claw_open" : "claw_shut", p.x, tipY, w, { ay: 1, r: hold ? Math.sin(g.t * 14) * .03 : 0 }); };
          c.fillStyle = "#cfd6e4"; g.rr(0, rail - 8, 390, 14, 4); c.fill(); c.fillStyle = g.RED; g.rr(p.x - 26, rail - 14, 52, 26, 8); c.fill(); let drawn = false;
          for (const q of toys.slice().sort((a, b) => b.z - a.z)) { if (!drawn && q.z < cz && !q.held) { drawClaw(); drawn = true; } const f = F(q.x, q.z), h = 90 * q.k[2] * f.s; if (q.held) { drawClaw(); drawn = true; g.spr(q.k[0], p.x, tipY + h * .62, 0, { h, ay: 1, r: Math.sin(g.t * 9) * .08 }); continue; } g.shadow(f.x, f.y, h * .36, .35); g.spr(q.k[0], f.x, f.y + 4 - (q.fall ? (1 - q.fall) * (1 - q.fall) * 200 * q.fy : 0), 0, { h, ay: 1 }); if (ph === "x" || ph === "z") g.text(q.k[1], f.x, f.y + 6, 15 * f.s + 4, { line: 4, drop: 0 }); }
          if (!drawn) drawClaw(); g.button("go", 40, g.H - 86, 310, 62, ph === "x" ? "Hold: across" : ph === "z" ? "Hold: back" : "…", { col: ph === "z" ? g.BLUE : g.RED, off: ph !== "x" && ph !== "z", size: 26 }); for (let i = 0; i < 5; i++) g.spr("token", 24 + i * 26, g.top + 16, 22, { a: i < go ? 1 : .25 });
        },
      };
    },
  });

  /* ---------- 19. Human Cannonball: angle, then power ---------- */
  Fair.add({
    id: "cannon", tv: true, name: "Human Cannonball", skill: "aim", icon: "barrel", bg: "sky", secs: 0, unit: "points", duel: true, bot: [90, 330], music: "ff-march", poses: ["fly"],
    how: ["Drag up and down to aim the cannon.", "Hold Fire to build power, then let go. Land in the pool! Four shots."], art: ["barrel", "carriage", "paddling", "tent_blue", "cone"],
    make(g) {
      // Distances are in metres, SC pixels each, measured from the cannon's axle. ALONG is how far down the barrel things sit, in pixels.
      let shot = 0, ang = .8, pow = 0, up = 1, hold = false, ph = "aim", t = 0, b = null, D = 60, wind = 0, wall = 0, trail = [], old = [], grab = null, landed = 0, puffs = []; const SHOTS = 4, SC = 3.05, AXLE = 34, REST = 88, MOUTH = 92, WALLH = 30, IN = 9.5, WATER = 9, G = 9.8;
      const gy = () => Math.min(g.by(716), g.H - 140), px = m => 56 + m * SC;
      function set() { ph = "aim"; t = 0; pow = 0; up = 1; const k = shot; D = Math.round(k === 0 ? g.rf(64, 72) : k === 1 ? g.rf(82, 92) : k === 2 ? g.rf(72, 82) : g.rf(84, 92)); wall = k > 1 ? D * .62 : 0; wind = k === 0 ? 0 : g.pick([-1, 1]) * g.rf(1.5, 4.5); b = null; if (trail.length) old = trail; trail = []; }
      function light() { hold = false; ph = "fuse"; t = 0; g.fx("tick", { rate: .6 }); }
      function bang() {
        const v = 13 + 21 * pow, C = Math.cos(ang), Q = Math.sin(ang); ph = "fly"; t = 0; b = { x: 40 * C / SC, y: (AXLE + 40 * Q) / SC, vx: C * v, vy: Q * v, r: ang, hops: 0 };
        g.fx("ff-cannon"); g.voice(g.me.char, "go"); g.shake(24); g.buzz([60, 30, 120]); g.flash("#fff3c4", .45); const mx = px(0) + C * MOUTH, my = gy() - AXLE - Q * MOUTH;
        for (let i = 0; i < 16; i++) { const s = 60 + Math.random() * 260, a = ang + (Math.random() - .5) * 1.1; puffs.push({ x: mx, y: my, vx: Math.cos(a) * s, vy: -Math.sin(a) * s, r: 8 + Math.random() * 13, t: 0, l: .6 + Math.random() * .7 }); }
        g.burst(mx, my, [g.GOLD, "#ff8a1f", "#fff"], 22, { v: 420, r: 6 });
      }
      function score(pts, x, big) { if (landed) return; landed = pts; g.add(pts, Math.min(x, 340), gy() - 104, big ? g.GOLD : "#fff"); }
      set();
      return {
        down(p) { if (ph === "aim") grab = { y: p.y, a: ang }; }, move(p) { if (grab && ph === "aim") { const a = clamp(grab.a + (grab.y - p.y) * .0065, .22, 1.42); if (Math.abs(a - ang) > .02) g.fx("tick", { vol: .15 }); ang = a; } }, up() { grab = null; },
        hold(id, on) { if (id !== "fire" || ph !== "aim") return; if (on) { hold = true; pow = 0; up = 1; } else if (hold) light(); },
        step(dt) {
          t += dt; g.clock(ph === "aim" && t > 8 ? 15 - t : null, 7); if (ph === "aim" && t > 15) this.hold("fire", !hold);
          puffs.forEach(p => { p.t += dt; const k = Math.pow(.03, dt); p.vx *= k; p.vy = p.vy * k - 26 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }); puffs = puffs.filter(p => p.t < p.l);
          if (hold) { pow += up * dt * 1.05; if (pow > 1) { pow = 1; up = -1; } if (pow < 0) { pow = 0; up = 1; } if (Math.random() < dt * 14) g.fx("tick", { vol: .3, rate: .7 + pow }); }
          if (ph === "fuse" && t > .2) { landed = 0; bang(); }
          if (ph === "fly") {
            // Time runs fast out of the barrel, eases off over the top and picks up again on the way down. The path itself never changes.
            const rush = dt * (3.5 + 6 * Math.exp(-t * 7) + clamp(-b.vy * .05, 0, 1.5)), n = Math.ceil(rush / .012), d = rush / n;
            for (let i = 0; i < n && ph === "fly"; i++) {
              b.vy -= G * d; b.vx += wind * d * .55; b.x += b.vx * d; b.y += b.vy * d; b.r = Math.atan2(b.vy, b.vx); const off = Math.abs(b.x - D);
              if (wall && !b.bonk && Math.abs(b.x - wall) < 5 && b.y < WALLH * .85 * (1 - Math.abs(b.x - wall) / 11) + 4) { b.bonk = 1; b.vx *= -.3; b.vy = Math.max(3, b.vy * .3); g.fx("boing"); g.shake(8); g.voice(g.me.char, "aww"); }
              if (b.vy < 0 && b.y <= WATER && off < IN) { const good = off < 4; score(b.hops ? 60 : good ? 100 : 80, px(D), good); b.x = clamp(b.x, D - 6, D + 6); ph = "swim"; t = 0; g.fx("splash"); g.fx("cheer"); g.burst(px(b.x), gy() - 26, ["#fff", "#8fdcff", "#2f9bff"], 60, { v: 460, up: 260, r: 8 }); g.voice(g.me.char, "yay"); g.shake(12); if (good) g.confetti(); break; }
              if (b.vy < 0 && b.y <= WATER && off < IN + 6 && !b.rim) { b.rim = 1; b.hops++; score(50, px(b.x)); b.vy = 9; b.vx = (b.x < D ? -1 : 1) * 5; g.fx("boing"); break; }
              if (b.y <= 6) { b.y = 6; if (!b.hops) { score(b.bonk ? 5 : Math.max(5, Math.round(50 - (off - IN) * 1.7)), px(b.x)); g.voice(g.me.char, "aww"); } g.fx("thud"); g.burst(px(b.x), gy(), ["#8a5a35", "#6cc250", "#d8f2b0"], 16); g.shake(6); if (++b.hops > 2) { ph = "land"; t = 0; } else { b.vy = Math.min(9, Math.abs(b.vy) * .34); b.vx *= .38; if (Math.abs(b.x + b.vx * b.vy / G * 2 - D) < IN + 7) b.vx = 0; } }
            }
          }
          if (ph === "fly" && !b.hops && (trail.length === 0 || Math.hypot(b.x - trail[trail.length - 1][0], b.y - trail[trail.length - 1][1]) > 3.5)) trail.push([b.x, b.y]);
          if ((ph === "land" || ph === "swim") && t > 1.7) { if (++shot >= SHOTS) { shot = SHOTS - 1; ph = "end"; g.finish(); } else set(); }
        },
        draw(c) {
          const y = gy(), cx = px(0), cy = y - AXLE, C = Math.cos(ang), Q = Math.sin(ang);
          // the fair fades back, and a clean field runs along the front so the pool is the brightest thing on it
          c.fillStyle = "rgba(214,240,255,.6)"; c.fillRect(0, 0, 390, g.H); const lawn = c.createLinearGradient(0, y - 40, 0, g.H); lawn.addColorStop(0, "#8ddc63"); lawn.addColorStop(1, "#4fae3d"); c.fillStyle = lawn; c.beginPath(); c.moveTo(0, y - 26); c.quadraticCurveTo(195, y - 52, 390, y - 26); c.lineTo(390, g.H); c.lineTo(0, g.H); c.fill();
          c.fillStyle = "rgba(255,255,255,.16)"; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(i * 78 - 20, y - 40); c.lineTo(i * 78 + 19, y - 40); c.lineTo(i * 92 - 20, g.H); c.lineTo(i * 92 - 66, g.H); c.fill(); }
          if (wall) { g.shadow(px(wall), y, 40); g.spr("tent_blue", px(wall), y + 5, 0, { h: WALLH * SC, ay: 1 }); }
          const hero = (x, yy, o, pose = "fly") => g.spr(`c-${g.me.char}-${pose}`, x, yy, 0, { h: 104, ride: 1, ...o });
          c.fillStyle = "rgba(255,250,214,.85)"; c.beginPath(); c.ellipse(px(D), y - 4, 74, 25, 0, 0, 7); c.fill(); g.shadow(px(D), y + 10, 56, .34);
          g.inside("paddling", px(D), y + 16, 116, { cy: .375, rx: .33, ry: .155 }, () => { if (b && (ph === "swim" || (ph === "end" && landed >= 60))) hero(px(b.x) - px(D), 14 + Math.sin(t * 7) * 4 * Math.exp(-t) + 34 * Math.exp(-t * 9), { ay: .8, h: 98 }, "happy"); });
          if (ph === "aim" || ph === "fuse") { const q = Math.abs(Math.sin(g.t * 3.4)) * 9, ax = px(D), ay = y - 74 - q; c.fillStyle = g.RED; c.strokeStyle = g.INK; c.lineWidth = 4; c.lineJoin = "round"; c.beginPath(); c.moveTo(ax - 9, ay - 24); c.lineTo(ax + 9, ay - 24); c.lineTo(ax + 9, ay - 6); c.lineTo(ax + 20, ay - 6); c.lineTo(ax, ay + 16); c.lineTo(ax - 20, ay - 6); c.lineTo(ax - 9, ay - 6); c.closePath(); c.stroke(); c.fill(); }
          const dots = (T, a) => { c.fillStyle = `rgba(29,42,107,${a})`; T.forEach(([x, q]) => { c.beginPath(); c.arc(px(x), y - q * SC, 3, 0, 7); c.fill(); }); }; dots(old, .22); dots(trail, .5);
          // whoever is in the barrel is drawn before it, so they really do come out of the end
          const out = b && (ph !== "fly" || b.hops || b.bonk || Math.hypot(b.x * SC, b.y * SC - AXLE) > MOUTH + 24), fast = b && ph === "fly" ? clamp((Math.hypot(b.vx, b.vy) - 10) / 24) * Math.exp(-t * 2.5) : 0, body = () => { if (ph === "swim" || (ph === "end" && landed >= 60)) return; const down = ph === "land" || ph === "end"; if (down) return void hero(px(b.x), y + 6, { ay: 1 }, "sad"); if (b.hops) return void hero(px(b.x), y - b.y * SC, { r: t * 9 }); hero(px(b.x), y - b.y * SC, { r: 1.57 - b.r, sy: 1 + fast * .45, sx: 1 - fast * .2 }); };
          if (ph === "aim" || ph === "fuse") { const s = ph === "fuse" ? lerp(REST, 56, g.ease.out(t / .2)) : REST + Math.sin(g.t * 3) * 1.5; hero(cx + C * s, cy - Q * s, { r: 1.57 - ang, h: 98 }); } else if (b && !out) body();
          puffs.forEach(p => { const k = p.t / p.l; c.fillStyle = `rgba(255,255,255,${.9 * (1 - k)})`; c.beginPath(); c.arc(p.x, p.y, p.r * (1 + k * 1.5), 0, 7); c.fill(); });
          const kick = ph === "fly" ? Math.exp(-t * 9) : 0, squash = ph === "fuse" ? Math.sin(clamp(t / .2) * 3.14) : 0; g.shadow(cx, y + 8, 44, .3); c.save(); c.translate(cx - C * 20 * kick, cy + Q * 9 * kick); c.rotate(-ang - kick * .12); g.spr("barrel", 24, 0, 134, { sx: 1 - squash * .16 + kick * .1, sy: 1 + squash * .2 - kick * .08 });
          if (ph === "fly" && t < .13) { const k = 1 - t / .13; c.translate(MOUTH, 0); for (const [col, r] of [["#ff8a1f", 62], ["#ffd84a", 42], ["#fff", 22]]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, q = (i % 2 ? .5 : 1) * r * (.6 + k * .5) * (1 + Math.max(0, Math.cos(a)) * .8); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); } }
          c.restore(); g.spr("carriage", cx - C * 12 * kick, y - 20, 58, { r: -kick * .5 });
          if (b && out) body();
          if (ph === "aim") { c.setLineDash([3, 11]); c.lineCap = "round"; c.lineWidth = 5; c.strokeStyle = "#fff"; c.beginPath(); c.moveTo(cx + C * 124, cy - Q * 124); c.lineTo(cx + C * 186, cy - Q * 186); c.stroke(); c.setLineDash([]); if (!shot && !hold) g.text("Drag to aim", 250, cy - 190, 20); }
          g.card(12, g.top + 4, 176, 40, { r: 20 }); if (Math.abs(wind) < .5) g.words("No wind", 100, g.top + 12, 160, 20, { w: 800 }); else { const f = wind > 0 ? 1 : -1, n = Math.ceil(Math.abs(wind) / 1.6); g.words("Wind", 48, g.top + 12, 70, 20, { w: 800 }); for (let i = 0; i < n; i++) { const x = 96 + i * 26 + (Math.sin(g.t * 6 + i * f) + 1) * 2; c.strokeStyle = g.BLUE; c.lineWidth = 6; c.beginPath(); c.moveTo(x - 6 * f, g.top + 14); c.lineTo(x + 6 * f, g.top + 24); c.lineTo(x - 6 * f, g.top + 34); c.stroke(); } }
          g.card(226, g.top + 4, 150, 40, { r: 20 }); g.words(`Shot ${shot + 1} of ${SHOTS}`, 301, g.top + 12, 140, 20, { col: g.INK, w: 800 });
          const Y = g.H - 78; g.card(14, Y, 206, 56, { r: 28 }); c.save(); g.rr(20, Y + 6, 194, 44, 22); c.clip(); c.fillStyle = "#d9d3c0"; c.fillRect(20, Y, 194, 60); const gr = c.createLinearGradient(20, 0, 214, 0); gr.addColorStop(0, g.GREEN); gr.addColorStop(.55, g.GOLD); gr.addColorStop(1, g.RED); c.fillStyle = gr; c.fillRect(20, Y, 194 * pow, 60); c.restore(); g.words("Power", 117, Y + 14, 100, 22, { w: 800 }); g.button("fire", 238, Y - 6, 138, 60, "Fire!", { off: ph !== "aim", size: 26 });
        },
      };
    },
  });

  /* ---------- 20. Tug of War: heave on the beat ---------- */
  Fair.add({
    id: "tug", tv: true, most: 50, name: "Tug of War", live: true, skill: "rhythm", icon: "c-rat-pull", bg: "fair", secs: 0, unit: "points", group: true, fits: [2, 6], team: true, music: "ff-march", poses: ["pull"],
    how: ["Tap left and right in turn, as the ball swings to each side.", "Steady rhythm beats mad tapping!"], art: ["woodball", "c-rat-pull"],
    make(g) {
      // Two teams, drawn for the whole room by seat; an odd one out gets a pretend helper. The rope follows how hard each side has pulled so far.
      const n = g.players.length, LEN = 28, seats = g.players.map((_, i) => i), deal = g.real ? g.shuffle(seats) : seats, half = Math.ceil(n / 2), teams = [deal.slice(0, half), deal.slice(half)]; if (teams[1].length < half) teams[1].push(-1);
      const knack = Array.from({ length: n + 1 }, () => g.rf(.5, .86)), side = teams[0].includes(g.seatOf(0)) ? 0 : 1, ours = teams[side].slice().sort((a, b) => (b === g.seatOf(0)) - (a === g.seatOf(0))), theirs = teams[1 - side];
      const SPARE = { name: "Bumper", char: ["teddy", "rat", "duck", "balloon", "floss", "coconut", "toffee"].find(k => !g.players.some(p => p.char === k)) }, man = s => s < 0 ? SPARE : g.players[g.fromSeat(s)];
      let rope = 0, ph = 0, beat = 0, used = -1, good = 0, say = null, st = 0, lean = 0, big = 0, told = 0, over = false; const rate = () => 1.5 + g.t * .034, beats = t => 1.5 * t + .017 * t * t;
      // How hard someone has pulled so far, in beats. Pretend players keep their own steady share of the beats.
      const guess = s => knack[s < 0 ? n : s] * beats(Math.max(0, g.t - .6)) * (1 + .05 * Math.sin(g.t * .9 + s * 2)), pulled = s => { if (s === g.seatOf(0)) return good; const v = s >= 0 && g.real ? g.heard(g.fromSeat(s)) : null; return v == null ? (g.real && s >= 0 && !man(s).bot ? 0 : guess(s)) : v; };
      const lead = f => { const avg = T => T.reduce((a, s) => a + f(s), 0) / T.length; return clamp((avg(ours) - avg(theirs)) / 13, -1, 1); };
      const press = s => { const k = Math.round((ph - Math.PI / 2) / Math.PI), d = Math.abs(ph - (k * Math.PI + Math.PI / 2)) / Math.PI, right = (k % 2 === 0 ? 1 : -1) === s; if (over) return;
        if (right && k !== used && d < .3) { used = k; const p = d < .1 ? 1 : d < .19 ? .72 : .4; good += p; say = p === 1 ? ["Heave!", g.GOLD] : p > .5 ? ["Good!", "#fff"] : ["Okay", "#fff"]; st = .5; lean = 1; g.fx("ff-rope", { rate: .9 + p * .2 }); g.buzz(30); if (p === 1 && ++big % 4 === 0) g.voice(g.me.char, "go", { vol: .7 }); } else { good = Math.max(0, good - .35); say = ["Slip!", "#ffb0a8"]; st = .4; g.fx("ff-skid", { vol: .4 }); } };
      // Everyone hands in their total at the end, so every phone agrees who won.
      function count() { over = true; g.clock(null); g.table(Math.round(good * 10), (p, i) => Math.round(guess(g.seatOf(i)) * 10), all => { const f = lead(s => s < 0 ? guess(s) : all[g.fromSeat(s)] / 10); rope = f; const q = Math.round(50 + f * 50); g.scores = g.players.map((_, i) => ours.includes(g.seatOf(i)) ? q : 100 - q); g.score = q; g.fx(f > 0 ? "cheer" : "trombone"); if (f > 0) g.confetti(); g.voice(g.me.char, f > 0 ? "yay" : "aww"); g.after(1.4, () => g.finish()); }, .3); }
      return {
        tap(id) { press(id === "R" ? 1 : -1); }, down(p) { press(p.x > 195 ? 1 : -1); },
        step(dt) { lean = Math.max(0, lean - dt * 3.5); st = Math.max(0, st - dt); beat = Math.max(0, beat - dt * 5); if (over) return; const was = Math.floor((ph + Math.PI / 2) / Math.PI); ph += dt * rate() * Math.PI; if (Math.floor((ph + Math.PI / 2) / Math.PI) !== was) { beat = 1; g.note(was % 2 ? 98 : 131, .12, { type: "square", vol: .07 }); } g.clock(LEN - g.t, LEN); if (g.t - told > .5) { told = g.t; g.share(Math.round(good * 10) / 10); } rope += (lead(pulled) - rope) * Math.min(1, dt * 2.2); g.score = Math.round(50 + rope * 50); if (g.t >= LEN) count(); },
        // On the TV: the whole rope, with everybody's name.
        watch(c) {
          const { l, r } = g.watch, y = 590, big = ours.length > 2, room = (r - l) / 2, gap = Math.min(ours.length > 1 ? 215 : 0, (room - 300) / Math.max(1, ours.length - 1)), h = Math.min(330, big ? gap * 1.7 : 330), o = -rope * Math.min(150, room - 165 - gap * (ours.length - 1) - 75), L = .1 + Math.max(0, Math.sin(ph * 2)) * .08, end = over && g.scores, team = T => T.filter(s => s >= 0).map(s => man(s).name), list = T => team(T).join(", ").replace(/, ([^,]*)$/, " and $1");
          c.strokeStyle = "#fff"; c.lineWidth = 10; c.setLineDash([18, 14]); c.beginPath(); c.moveTo(195, y - 60); c.lineTo(195, y + 70); c.stroke(); c.setLineDash([]); c.lineCap = "round";
          [[17, "#7a4e22"], [11, "#d9ab63"]].forEach(([w, col]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(l - 20, y - 62); c.lineTo(r + 20, y - 62); c.stroke(); }); c.fillStyle = g.RED; c.strokeStyle = g.INK; c.lineWidth = 5; c.beginPath(); c.moveTo(195 + o - 26, y - 62); c.lineTo(195 + o + 26, y - 62); c.lineTo(195 + o, y + 8); c.closePath(); c.stroke(); c.fill();
          [[ours, -1], [theirs, 1]].forEach(([T, d]) => T.map((s, i) => [s, 195 + d * 165 + d * i * gap + o]).reverse().forEach(([s, x]) => { const won = d < 0 ? rope > 0 : rope < 0; g.who(man(s).char, end ? (won ? "happy" : rope ? "sad" : "idle") : "pull", x, y + 48, h, { r: end ? 0 : d * L, fx: d < 0, key: "t" + s }); g.flag(man(s), x, y + 62, { w: Math.min(180, gap || 180) }); }));
          const up = rope > 0 ? ours : theirs; g.text(end ? (rope ? `${list(up)} ${team(up).length > 1 ? "win" : "wins"}!` : "Dead level!") : g.t < 2 ? "Heave!" : Math.abs(rope) < .06 ? "Neck and neck!" : `${list(up)} ${team(up).length > 1 ? "are" : "is"} winning!`, 195, 100, 40, { max: r - l - 60, col: end && rope ? g.GOLD : "#fff" });
        },
        draw(c) {
          const y = Math.min(g.by(590), g.H - 226), o = -rope * 105, L0 = ours.length; c.strokeStyle = "#fff"; c.lineWidth = 6; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(195, y - 30); c.lineTo(195, y + 44); c.stroke(); c.setLineDash([]); g.shadow(195, y + 26, 190, .15);
          // you pull to the left, they pull to the right
          c.lineCap = "round"; [[10, "#7a4e22"], [6, "#d9ab63"]].forEach(([w, col]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(-30 + o * .4, y - 26); c.lineTo(420 + o * .4, y - 26); c.stroke(); }); c.fillStyle = g.RED; c.beginPath(); c.moveTo(195 + o - 13, y - 26); c.lineTo(195 + o + 13, y - 26); c.lineTo(195 + o, y + 4); c.fill(); c.strokeStyle = g.INK; c.lineWidth = 3; c.stroke();
          const L = lean * .1 + .1, gap = L0 > 2 ? 46 : 68, h = L0 > 2 ? 104 : 122; ours.map((s, i) => [s, 112 - i * gap]).reverse().forEach(([s, x]) => g.who(man(s).char, over && g.scores ? (rope > 0 ? "happy" : "sad") : "pull", x + o * .75, y + 26, h, { r: over ? 0 : -L, fx: true })); theirs.map((s, i) => [s, 278 + i * gap]).reverse().forEach(([s, x]) => g.who(man(s).char, over && g.scores ? (rope < 0 ? "happy" : "sad") : "pull", x + o * .75, y + 26, h, { r: over ? 0 : L * .8 + Math.sin(g.t * 6) * .03 }));
          if (over && g.scores) g.text(rope > 0 ? "Your side wins!" : rope < 0 ? "They win it!" : "Dead level!", 195, y - 130, 36, { max: 370, col: rope > 0 ? g.GOLD : "#fff" }); else if (st) g.text(say[0], 195, y - 130, 40 * g.ease.back((.5 - st) * 9) + 1, { col: say[1] });
          const sy = Math.min(y + 74, g.H - 190), sx = 195 + Math.sin(ph) * 128; g.card(30, sy, 330, 44, { r: 22 }); [[-1, 67], [1, 323]].forEach(([s, x]) => { c.fillStyle = Math.sin(ph) * s > .8 ? "#7dff8a" : "#cdeccf"; c.beginPath(); c.arc(x, sy + 22, 19, 0, 7); c.fill(); c.strokeStyle = g.GREEN; c.lineWidth = 3; c.stroke(); }); g.spr("woodball", sx, sy + 22, 32, { r: sx / 16 });
          const by = g.H - 118; g.button("L", 14, by, 174, 96, "Left", { col: g.BLUE, size: 30, off: over }); g.button("R", 202, by, 174, 96, "Right", { col: g.RED, size: 30, off: over });
        },
      };
    },
  });

  /* ---------- 21. Buzz Wire ---------- */
  Fair.add({
    id: "wire", tv: true, name: "Buzz Wire", skill: "steady", icon: "loop", bg: "table", secs: 50, unit: "points", bot: [150, 390], music: "ff-tense",
    how: ["Drag the ring along the wire to the bell.", "Touch the wire and it's bzzzt, back to the last marker. Three wires."], art: ["loop", "bell"],
    make(g) {
      let lv = 0, path = [], at = 0, rx = 0, ry = 0, grab = null, buzzT = 0, saved = 0, tr = 0; const TOL = [27, 23, 19], MARKS = 5;
      function make() { const top = g.top + 74, bot = g.H - 112, n = 4 + lv, ctl = [[195, bot]]; for (let i = 1; i <= n; i++) ctl.push([i % 2 ? g.rf(62, 130) : g.rf(260, 328), lerp(bot, top, i / (n + 1)) + g.rf(-14, 14) * (lv + 1)]); ctl.push([195, top]); if (g.rnd() < .5) ctl.forEach(p => p[0] = 390 - p[0]); path = []; const C = [ctl[0], ...ctl, ctl[ctl.length - 1]]; for (let i = 1; i < C.length - 2; i++) for (let k = 0; k < 24; k++) { const t = k / 24, [a, b, d, e] = C.slice(i - 1, i + 3); path.push([0, 1].map(q => .5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t * t * t))); } path.push(ctl[ctl.length - 1]); at = saved = 0; [rx, ry] = path[0]; grab = null; }
      const total = () => Math.round((lv + (at / (path.length - 1))) * 100);
      return {
        start: make, idle() { if (!path.length) make(); }, fine: true, down(p) { if (!tr) grab = { x: p.x, y: p.y, rx, ry }; }, up() { grab = null; },
        move(p) {
          if (!grab || buzzT || tr) return; const tx = grab.rx + p.x - grab.x, ty = grab.ry + p.y - grab.y, d0 = Math.hypot(tx - rx, ty - ry), st = Math.max(1, Math.ceil(d0 / 5)), ox = rx, oy = ry;
          for (let s = 1; s <= st; s++) { rx = lerp(ox, tx, s / st); ry = lerp(oy, ty, s / st); let b = at, bd = 1e9; for (let i = Math.max(0, at - 8); i < Math.min(path.length, at + 9); i++) { const d = Math.hypot(path[i][0] - rx, path[i][1] - ry); if (d < bd) { bd = d; b = i; } } at = b;
            if (bd > TOL[lv]) { buzzT = .55; g.fx("ff-zap"); g.buzz([60, 30, 60]); g.shake(12); g.flash("#fff27a", .5); g.burst(path[at][0], path[at][1], ["#fff27a", "#fff", "#8fdcff"], 18); g.voice(g.me.char, "aww", { vol: .6 }); at = saved; grab = null; g.score = Math.max(0, total()); return; } }
          const m = Math.floor(at / (path.length - 1) * MARKS); const sv = Math.floor(m / MARKS * (path.length - 1)); if (sv > saved) { saved = sv; g.fx("tick", { rate: 1.5 }); } g.score = Math.max(g.score, total());
          if (at >= path.length - 3) { tr = .001; g.fx("ff-bell"); g.voice(g.me.char, "yay"); g.burst(path[at][0], path[at][1], [g.GOLD, "#fff"], 26); g.score = (lv + 1) * 100; }
        },
        step(dt) { if (buzzT) { buzzT -= dt; if (buzzT <= 0) { buzzT = 0;[rx, ry] = path[saved]; } } if (tr) { tr += dt; if (tr > 1) { tr = 0; if (++lv >= 3) { lv = 2; const b = Math.round(g.left * 3); if (b) g.add(b, 195, 300, g.GOLD); g.finish(); } else make(); } } },
        draw(c) {
          if (!path.length) return;
          // The game's cabinet: a frame of bulbs that light up as you go, all of them red on a bzzzt.
          const fy = g.top + 32, fh = g.H - 52 - fy, done = at / (path.length - 1), side = Math.floor(fh / 34); c.lineWidth = 16; c.strokeStyle = g.INK; c.beginPath(); c.roundRect(13, fy, 364, fh, 20); c.stroke(); c.lineWidth = 9; c.strokeStyle = g.RED; c.stroke();
          for (let i = 0; i <= side; i++) for (const x of [13, 377]) { const y = fy + fh - 18 - i * (fh - 36) / side, lit = buzzT ? Math.random() < .6 : tr ? Math.sin(g.t * 20 + i) > 0 : i / side <= done; if (lit) { c.fillStyle = buzzT ? "rgba(255,90,70,.4)" : "rgba(255,240,150,.45)"; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); } c.fillStyle = lit ? buzzT ? "#ff8a78" : "#fff6bf" : "#8f2620"; c.beginPath(); c.arc(x, y, 5.5, 0, 7); c.fill(); }
          g.who(g.me.char, buzzT ? "sad" : tr ? "happy" : "idle", path[0][0] > 195 ? 66 : 324, g.H - 14, 84, { r: buzzT ? Math.sin(g.t * 60) * .08 : 0 });
          const line = (w, col, n = path.length) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); path.slice(0, n).forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }; c.lineCap = c.lineJoin = "round"; c.save(); c.translate(7, 11); line(12, "rgba(60,25,0,.3)"); c.restore(); line(14, g.INK); line(9, "#b9c3d8"); c.save(); c.translate(-1.5, -1.5); line(3, "#fff"); c.restore(); line(9, "rgba(63,190,80,.75)", at + 1);
          for (let i = 0; i <= MARKS; i++) { const p = path[Math.floor(i / MARKS * (path.length - 1))]; c.fillStyle = g.INK; c.beginPath(); c.arc(p[0], p[1], 10, 0, 7); c.fill(); c.fillStyle = i / MARKS * (path.length - 1) <= at ? "#5fe37a" : g.GOLD; c.beginPath(); c.arc(p[0], p[1], 6.5, 0, 7); c.fill(); }
          const e = path[path.length - 1]; g.spr("bell", e[0], e[1] - 28, 52, { r: tr ? Math.sin(tr * 40) * .3 : 0 }); const R = TOL[lv] + 7, z = buzzT ? (Math.random() - .5) * 9 : 0; const next = path[Math.min(path.length - 1, at + 4)], prev = path[Math.max(0, at - 4)], a = Math.atan2(next[1] - prev[1], next[0] - prev[0]);
          c.save(); c.translate(rx + z, ry + z); c.fillStyle = "rgba(60,25,0,.25)"; c.beginPath(); c.arc(6, 10, R, 0, 7); c.arc(6, 10, R - 9, 7, 0, true); c.fill("evenodd"); c.restore(); g.spr("loop", rx + z, ry + z, R * 2, { ay: .27 }); if (buzzT) g.text("Bzzzt!", rx, ry - 60, 34, { col: "#fff27a" }); if (!grab && !buzzT && !tr && at < 2) g.text("Drag the ring", 195, g.H - 22, 22); g.text(`Wire ${lv + 1} of 3`, 76, g.top + 14, 18);
        },
      };
    },
  });

  /* ---------- 22. Penny Pusher ---------- */
  Fair.add({
    id: "pennies", tv: true, name: "Penny Pusher", skill: "nerve", icon: "disc_copper", bg: null, secs: 45, unit: "points", bot: [18, 62], music: "ff-jolly",
    how: ["Tap to drop a coin. Pick your spot and your moment.", "Coins that fall off the front are yours. Silver is 3, gold is 10."], art: ["disc_copper", "disc_silver", "disc_gold", "token"],
    make(g) {
      const R = 17, VAL = { copper: 1, silver: 3, gold: 10 }; let D = [], left = 22, load = 0, aim = 195, fall = []; const L = 26, Rr = 364, ROWS = 7, LONG = 150 + ROWS * 31 + 6, top = () => g.top + 70 + Math.max(0, (g.H - 128 - g.top - 70 - LONG) * .45), front = () => Math.min(g.H - 128, top() + LONG), push = () => top() + 98 + Math.sin(g.t * 1.9 - 1.57) * 38;
      const ready = () => { const y0 = top() + 150, rows = Math.floor((front() - y0 - 4) / 31); for (let r = 0; r <= rows; r++) for (let i = 0; i < 9; i++) { const k = g.rnd(); D.push({ x: L + 24 + i * 36 + (r % 2 ? 14 : 0) + g.rf(-4, 4), y: y0 + r * 31 + g.rf(-3, 3), k: k < .05 ? "gold" : k < .22 ? "silver" : "copper", r: g.rf(0, 6) }); } D = D.filter(d => d.x < Rr - R); };
      function solve(p) {
        for (let it = 0; it < 7; it++) {
          for (const d of D) { if (d.drop > 0) continue; if (d.y < p + R) d.y = p + R; if (d.y < front() - 60) d.x = clamp(d.x, L + R, Rr - R); }
          for (let i = 0; i < D.length; i++) { const a = D[i]; if (a.drop > 0) continue; for (let j = i + 1; j < D.length; j++) { const b = D[j]; if (b.drop > 0) continue; const dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) > 34 || Math.abs(dy) > 34) continue; const d = Math.hypot(dx, dy) || .01; if (d < R * 2) { const q = (R * 2 - d) / d * .5, lowA = dy > 0 ? .25 : .75; a.x -= dx * q; b.x += dx * q; a.y -= dy * q * 2 * lowA; b.y += dy * q * 2 * (1 - lowA); } } }
        }
      }
      return {
        start() { ready(); for (let i = 0; i < 40; i++) solve(top() + 60); D = D.filter(d => d.y < front()); }, down(p) { aim = p.x; }, move(p) { aim = p.x; }, up(p) { if (load || !left) return; aim = p.x; left--; load = .42; D.push({ x: clamp(p.x, L + R, Rr - R), y: top() + 128 + 34, k: "copper", r: 0, drop: .45, mine: 1 }); g.fx("ff-penny"); g.buzz(15); },
        step(dt) {
          load = Math.max(0, load - dt); for (const d of D) if (d.drop > 0) { d.drop -= dt; if (d.drop <= 0) { d.drop = 0; g.fx("chip", { vol: .6 }); } } const was = D.map(d => d.y); solve(push());
          D.forEach((d, i) => { if (was[i] != null) d.r += (d.y - was[i]) * .008; }); let n = 0; D = D.filter(d => { if (d.y > front() && !(d.drop > 0)) { const side = d.x < L + 4 || d.x > Rr - 4; fall.push({ ...d, t: 0, lost: side }); if (!side) { n++; const v = VAL[d.k]; g.add(v, d.x, front() + 20, d.k === "gold" ? g.GOLD : "#fff"); g.fx(d.k === "gold" ? "coins" : "coin", { rate: .9 + Math.random() * .3 }); if (d.k === "gold") { g.voice(g.me.char, "yay"); g.burst(d.x, front(), g.GOLD, 20); g.buzz(60); } } return false; } return true; });
          if (n >= 4) { g.fx("cheer"); g.float("Avalanche!", 195, front() - 60, g.GOLD, 40); g.shake(8); } fall.forEach(f => f.t += dt); fall = fall.filter(f => f.t < .6); if (!left && !load && !D.some(d => d.drop)) { this.idleT = (this.idleT || 0) + dt; if (this.idleT > 4) g.finish(); }
        },
        draw(c) {
          const p = push(), T = top(), Fy = front(), gr = c.createLinearGradient(0, 0, 0, g.H); gr.addColorStop(0, "#e8453d"); gr.addColorStop(1, "#a81f1b"); c.fillStyle = gr; c.fillRect(0, 0, 390, g.H); for (let i = 0; i < 26; i++) { const on = Math.floor(g.t * 4 + i) % 3 === 0; c.fillStyle = on ? "#fff3b0" : "#ffb52e"; [[11, 80 + i * 32], [379, 80 + i * 32]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); }); }
          c.fillStyle = "#234a8f"; g.rr(L - 4, T, Rr - L + 8, Fy - T + 4, 12); c.fill(); const g2 = c.createLinearGradient(0, T, 0, Fy); g2.addColorStop(0, "#3f74cf"); g2.addColorStop(1, "#6ea4f2"); c.fillStyle = g2; c.fillRect(L, T, Rr - L, Fy - T); c.fillStyle = "rgba(255,255,255,.12)"; for (let i = 0; T + 186 + i * 74 < Fy; i++) c.fillRect(L, T + 160 + i * 74, Rr - L, 26);
          c.fillStyle = "#120d33"; c.fillRect(L - 4, Fy, Rr - L + 8, 48); for (const d of D) if (!(d.drop > 0)) { c.fillStyle = "rgba(10,20,70,.35)"; c.beginPath(); c.ellipse(d.x + 3, d.y + 6, R, R * .92, 0, 0, 7); c.fill(); }
          for (const d of D) if (!(d.drop > 0)) g.spr("disc_" + d.k, d.x, d.y, R * 2.06, { r: d.r }); const s = c.createLinearGradient(0, p - 60, 0, p); s.addColorStop(0, "#ffd76a"); s.addColorStop(1, "#f0a91c"); c.fillStyle = "rgba(10,10,50,.35)"; c.fillRect(L, p, Rr - L, 12); c.fillStyle = s; c.fillRect(L, T, Rr - L, p - T); c.fillStyle = "#c77f0c"; c.fillRect(L, p - 12, Rr - L, 12); c.fillStyle = "rgba(255,255,255,.4)"; c.fillRect(L, p - 14, Rr - L, 3); g.text("Pennies", 195, Math.max(T + 26, p - 48), 26, { col: g.RED, stroke: "#fff6e0", line: 7, drop: 0 });
          for (const d of D) if (d.drop > 0) { const q = 1 - d.drop / .45; g.spr("disc_copper", d.x, lerp(T - 24, d.y, q * q), R * 2.06 * (1.5 - q * .5), { sx: Math.cos(q * 12) * .5 + .5 }); } for (const f of fall) g.spr("disc_" + f.k, f.x, f.y + f.t * f.t * 500, R * 2.06, { sy: Math.cos(f.t * 14), a: (.6 - f.t) * 4 });
          c.fillStyle = "#8f1a16"; c.fillRect(0, Fy + 46, 390, 90); g.card(14, Fy + 60, 128, 44, { r: 22 }); g.spr("disc_copper", 38, Fy + 82, 30); g.words("x " + left, 92, Fy + 69, 80, 22, { w: 800 }); g.text(left ? "Tap to drop" : "Last of them…", 262, Fy + 82, 22); if (left) { const x = clamp(aim, L + R, Rr - R); g.spr("disc_copper", x, T - 22, R * 2.2, { a: load ? .4 : 1 }); }
        },
      };
    },
  });

  /* ---------- 23. Change Please: count out the change ---------- */
  const RIDES = [["Waltzer", "waltz_red"], ["Helter-skelter", "helter"], ["Dodgems", "dodgem_blue"], ["Carousel", "carousel"], ["Candyfloss", "puff_pink"], ["Hook a Duck", "bob_yellow"], ["Ice cream", "cone"], ["Coconuts", "coco_nut"]], CASTC = Object.keys(Fair.CHARS), money = p => p >= 100 ? "£" + (p / 100).toFixed(2) : p + "p";
  Fair.add({
    id: "change", tv: true, name: "Change, Please!", skill: "sums", icon: "coin_100", bg: "kiosk", secs: 50, unit: "points", bot: [40, 160], music: "ff-chase",
    how: ["They've paid too much. Tap coins to give the right change.", "Tap a coin in the tray to take it back."], art: ["coin_200", "coin_100", "coin_50", "coin_20", "coin_10", "coin_5", ...new Set(RIDES.map(r => r[1])), ...CASTC.flatMap(k => ["idle", "happy", "sad", "blink", "walk", "cheer"].map(p => `c-${k}-${p}`))],
    make(g) {
      const C = [200, 100, 50, 20, 10, 5], TY = () => Math.min(g.by(560), g.H - 296); let n = 0, ride = RIDES[0], price = 0, paid = 0, tray = [], who = "duck", ph = "in", t = 0, over = 0; const sum = () => tray.reduce((a, b) => a + b, 0), due = () => paid - price;
      function deal() { ride = g.pick(RIDES.filter(r => r !== ride)); const step = n < 2 ? 50 : n < 6 ? 10 : 5; paid = n < 3 ? g.pick([200, 500]) : g.pick([200, 500, 500, 1000]); do price = g.ri(1, Math.floor(paid / step) - 1) * step; while (paid - price > 500 || (n > 1 && (paid - price) % 100 === 0)); tray = []; who = g.pick(CASTC.filter(k => k !== who)); ph = "in"; t = 0; over = 0; } deal();
      const slot = i => ({ x: 48 + (i % 6) * 59, y: TY() + 28 + Math.floor(i / 6) * 40 });
      return {
        tap(id) { if (ph !== "go") return; if (id[0] === "t") { tray.splice(+id.slice(1), 1); g.fx("chip"); over = 0; return; } if (tray.length >= 12) return; const v = +id; tray.push(v); g.fx("coin", { rate: 1.3 - v / 500 }); if (sum() === due()) { const pts = 10 + Math.max(0, Math.round(10 - t)); g.add(pts, 195, g.by(500), pts > 15 ? g.GOLD : "#fff"); g.fx("cash"); g.voice(who, "yay"); ph = "out"; t = 0; n++; } else if (sum() > due()) { over = 1; g.fx("wrong"); g.shake(5); g.voice(who, "aww", { vol: .5 }); } },
        step(dt) { t += dt; if (ph === "in" && t > .35) { ph = "go"; t = 0; } else if (ph === "out" && t > .65) deal(); },
        draw(c) {
          const cy = TY(), off = ph === "in" ? (1 - g.ease.out(t / .35)) * -280 : ph === "out" ? g.ease.in(t / .65) * -280 : 0; g.who(who, ph === "out" ? "happy" : over ? "sad" : "idle", 100 + off, cy + 4, 190, { shadow: 0 });
          const x = 190, w = 186, y = Math.max(g.top + 6, cy - 236); g.card(x, y, w, 206, { r: 22, col: "#fff" }); const [iw, ih] = g.size(ride[1]), k = Math.min(70 / iw, 54 / ih); g.spr(ride[1], x + 42, y + 36, iw * k); g.words(ride[0], x + 126, y + 36, 110, ride[0].length > 12 && !ride[0].includes(" ") ? 15 : 18, { w: 800, mid: 1 }); [["Costs", money(price), g.INK], ["They paid", money(paid), g.INK]].forEach(([a, b, col], i) => { const yy = y + 74 + i * 38; g.words(a, x + 14, yy + 3, 90, 18, { align: "left" }); g.words(b, x + w - 14, yy - 3, 100, 27, { align: "right", w: 800, col }); }); c.fillStyle = g.INK; c.fillRect(x + 14, y + 150, w - 28, 3); g.words("Change", x + 14, y + 164, 90, 19, { align: "left", w: 800 }); g.text("?", x + w - 34, y + 177, 32, { col: g.GOLD });
          g.card(12, cy - 6, 366, 92, { r: 20, col: over ? "#ffd6d1" : "#e9dfc4" }); tray.forEach((v, i) => { const s = slot(i); g.spr("coin_" + v, s.x, s.y, 38); g.hit("t" + i, s.x - 26, s.y - 20, 52, 40); }); if (!tray.length) g.words("Put their change here", 195, cy + 26, 300, 20, { col: "#8a7f60" }); g.card(130, cy + 72, 130, 36, { r: 18, col: ph === "out" ? "#8fe39a" : over ? "#ff8a80" : g.GOLD, lw: 3 }); g.words(over ? "Too much!" : tray.length ? money(sum()) : "0p", 195, cy + 77, 120, 21, { w: 800 });
          const by = g.H - 166; C.forEach((v, i) => { const X = 14 + (i % 3) * 124, Y = by + Math.floor(i / 3) * 80; g.button(String(v), X, Y, 114, 62, "", { col: "#2b3a8c" }); g.spr("coin_" + v, X + 31, Y + 31, 46); g.text(v < 100 ? v + "p" : "£" + v / 100, X + 81, Y + 32, 26, { max: 56 }); });
        },
      };
    },
  });

  /* ---------- 24. Plate Spinner ---------- */
  Fair.add({
    id: "plates", tv: true, name: "Plate Spinner", skill: "juggling", icon: "plate", bg: "bigtop", secs: 38, unit: "points", bot: [80, 170], music: "ff-chase",
    how: ["Keep the plates spinning. Tap one when it wobbles.", "More plates keep coming!"], art: ["plate", "smash"],
    make(g) {
      const P = [[195, 0], [80, 1], [310, 1], [137, 2], [253, 2], [52, 3], [338, 3]], plates = P.map((p, i) => ({ x: p[0], i, e: i < 3 ? 1 : 0, on: i < 3, a: 0, gone: 0, w: g.rf(0, 6), pop: 0 })), H = () => g.H - 64, Y = p => lerp(g.top + 70, g.H * .62, P[p.i][1] / 3); let acc = 0, down = 0;
      return {
        step(dt) {
          const n = 3 + Math.min(4, Math.floor(g.t / 6)); let live = 0; for (const p of plates) {
            if (!p.on) { if (p.i < n) { p.gone -= dt; if (p.gone <= 0) { p.on = true; p.e = .95; p.pop = 1; g.fx("ff-plate"); } } continue; } live++; p.pop = Math.max(0, p.pop - dt * 4); const rate = lerp(.115, .185, g.t / 38) * (1 + .35 * Math.sin(p.i * 2.3 + 1)); p.e -= rate * dt; p.a += dt * (4 + p.e * 16); p.w += dt * lerp(16, 6, p.e);
            if (p.e < .3 && p.e + rate * dt >= .3) g.fx("ff-wobble", { rate: 1 + p.i * .05 }); if (p.e <= 0) { p.on = false; p.gone = 2.4; down++; const y = Y(p); g.fx("ff-smash"); g.shake(10); g.buzz(80); p.fall = .001; p.fx = p.x + 30; if (down % 2) g.voice(g.me.char, "aww"); }
          } for (const p of plates) if (p.fall) { p.fall += dt; if (p.fall > .9) p.fall = 0; } acc += live * dt; if (acc >= 1.5) { acc -= 1.5; g.score += 1; }
        },
        down(q) { let b = null, bd = 64; for (const p of plates) if (p.on) { const d = Math.hypot(q.x - p.x, (q.y - Y(p) - 14) * .8); if (d < bd) { bd = d; b = p; } } if (!b) return; const was = b.e; b.e = Math.min(1, b.e + .4); b.pop = .7; g.buzz(18); g.fx("ff-spin", { rate: .8 + b.e * .4 }); if (was < .22) { g.add(3, b.x, Y(b) - 20, g.GOLD); g.burst(b.x, Y(b), [g.GOLD, "#fff"], 8); } },
        draw(c) {
          for (const p of [...plates].sort((a, b) => Y(a) - Y(b))) {
            if (p.i >= 3 && !p.on && !p.fall && p.gone <= 0) continue; const y = Y(p), bot = H() - (3 - P[p.i][1]) * 16, wob = p.on ? Math.pow(1 - p.e, 2.2) : 0, sx = Math.sin(p.w) * wob * 26; g.shadow(p.x, bot, 20); c.lineCap = "round"; [[9, g.INK], [5, "#e9c590"]].forEach(([w, col]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p.x, bot); c.quadraticCurveTo(p.x, (y + bot) / 2, p.x + sx * .8, y + 12); c.stroke(); });
            if (p.on) { const low = p.e < .3; if (low) { c.fillStyle = `rgba(255,60,50,${.35 + .25 * Math.sin(g.t * 16)})`; c.beginPath(); c.ellipse(p.x + sx, y + 4, 66, 34, 0, 0, 7); c.fill(); } g.spr("plate", p.x + sx, y + 4, 108 * (1 + p.pop * .08), { r: Math.sin(p.w + 1) * wob * .55 }); c.strokeStyle = "rgba(47,141,245,.75)"; c.lineWidth = 3; for (let k = 0; k < 2; k++) { c.beginPath(); c.ellipse(p.x + sx, y - 1, 40, 11, Math.sin(p.w + 1) * wob * .55, p.a + k * 3.14, p.a + k * 3.14 + .4 + p.e * 1.4); c.stroke(); } const w = 62; c.fillStyle = g.INK; g.rr(p.x - w / 2 - 2, y + 28, w + 4, 11, 5); c.fill(); c.fillStyle = low ? g.RED : p.e < .55 ? g.GOLD : "#5fe37a"; g.rr(p.x - w / 2, y + 30, Math.max(6, w * p.e), 7, 3.5); c.fill(); }
            if (p.fall) { const q = p.fall, fy = Math.min(bot, y + q * q * 1500); if (fy < bot) g.spr("plate", p.x + 40 * q, fy, 100, { r: q * 8 }); else g.spr("smash", p.x + 14, bot - 10, 110, { a: (.9 - q) * 4 }); }
          }
          g.who(g.me.char, plates.some(p => p.on && p.e < .2) ? "sad" : "idle", 195, g.H - 14, 96);
        },
      };
    },
  });
})();
