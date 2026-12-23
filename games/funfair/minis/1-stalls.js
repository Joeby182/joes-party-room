/* Test Your Strength, Hook a Duck, Splat the Rat, Coconut Shy, Candyfloss Spin, Sweets in the Jar, Hall of Mirrors, Waltzer */
(function () {
  "use strict";
  const { clamp, lerp } = { clamp: (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp: (a, b, t) => a + (b - a) * t };

  /* ---------- 1. Test Your Strength: stop the needle in the gold, three times, getting quicker ---------- */
  Fair.add({
    id: "strength", tv: true, name: "Test Your Strength", skill: "timing", icon: "bell", bg: "sky", secs: 0, unit: "points", duel: true, bot: [130, 285], music: "ff-jolly", poses: ["go", "back"],
    how: ["Tap to swing the hammer.", "Stop it on the green to ring the bell. You get three swings."], art: ["striker", "mallet", "puck", "bell"],
    make(g) {
      const SW = [{ v: .62, z: .055 }, { v: .92, z: .048 }, { v: 1.3, z: .042 }]; let n = 0, ph = "aim", t = 0, spot = .7, pos = 0, got = 0, dir = 0, best = 0, base = 0, ring = 0, from = 0;
      const next = () => { ph = "aim"; t = from = g.rf(0, 1); spot = g.rf(.42, .86); };
      const needle = () => { const q = (t * SW[n].v) % 2; const x = q < 1 ? q : 2 - q; return x * x * (3 - 2 * x); };
      return {
        start: next,
        step(dt) {
          t += dt; ring = Math.max(0, ring - dt);
          g.clock(ph === "aim" && t - from > 6 ? 12 - (t - from) : null, 6); if (ph === "aim" && t - from > 12) this.down();
          if (ph === "aim") pos = needle();
          else if (ph === "swing" && t > .26) { ph = "rise"; t = 0; g.fx("thud"); g.fx("ff-whack"); g.shake(12); g.buzz(60); }
          else if (ph === "rise") {
            const T = .35 + got / 100 * .5; dir = g.ease.out(t / T) * got / 100;
            if (t >= T) {
              ph = "hold"; t = 0; g.add(got, 262, g.by(690) - 90 - dir * 380, got >= 97 ? g.GOLD : "#fff");
              if (got >= 97) { ring = 1.2; g.fx("ff-bell"); g.burst(262, g.by(690) - 480, [g.GOLD, "#fff", g.RED], 34, { v: 330 }); g.flash("#fff6c0", .7); g.shake(14); g.voice(g.me.char, "yay"); } else { g.fx(got > 70 ? "right" : "slide-whistle"); if (got < 45) g.voice(g.me.char, "aww"); }
            }
          } else if (ph === "hold" && t > .45) { dir = got / 100 * (1 - g.ease.in((t - .45) / .5)); if (t > 1.15) { dir = 0; n++; if (n >= 3) { ph = "end"; n = 2; g.finish(); } else next(); } }
        },
        down() { if (ph !== "aim") return; ph = "swing"; t = 0; const d = Math.abs(pos - spot), z = SW[n].z; got = d <= z ? 100 : Math.round(Math.max(4, 94 * Math.pow(1 - clamp((d - z) / .62), 1.6))); g.fx("whoosh"); g.voice(g.me.char, "go"); },
        draw(c) {
          const by = g.by(706), top = by - 540;
          g.shadow(262, by, 70); g.spr("striker", 262, by + 14, 0, { h: 520, ay: 1 });
          const track = by - 62, rise = 385; g.spr("bell", 262, track - rise - 34, 62, { r: ring ? Math.sin(ring * 40) * .25 * ring : 0, ay: .1 }); g.spr("puck", 262, track - dir * rise, 40);
          const win = ph === "hold" || ph === "rise"; g.who(g.me.char, ph === "swing" ? "go" : win && got > 70 ? "happy" : win && got < 45 ? "sad" : "idle", 112, by + 6, 170);
          const a = ph === "swing" ? (t < .1 ? lerp(.05, -.75, g.ease.out(t / .1)) : lerp(-.75, 1.28, g.ease.in((t - .1) / .16))) : ph === "aim" ? .05 + Math.sin(g.t * 3) * .05 : 1.28; g.spr("mallet", 166, by - 46, 52, { r: a, ay: .93 });
          // the power bar
          const x = 24, w = 342, y = Math.min(by + 34, g.H - 66); g.card(x, y, w, 48, { r: 24 }); c.save(); g.rr(x + 6, y + 6, w - 12, 36, 18); c.clip();
          const gr = c.createLinearGradient(x, 0, x + w, 0), z = SW[n].z; [[0, "#e2342d"], [spot * .5, "#ff8a2a"], [spot - z - .02, "#ffd84a"], [spot + z + .02, "#ffd84a"], [Math.min(1, spot + .3), "#ff8a2a"], [1, "#e2342d"]].forEach(([p, q]) => gr.addColorStop(clamp(p), q)); c.fillStyle = gr; c.fillRect(x, y, w, 48);
          c.fillStyle = "#fff"; const bx = x + 6 + (w - 12) * (spot - z); c.fillRect(bx, y, (w - 12) * z * 2, 48); c.fillStyle = "#2fbf4a"; c.fillRect(bx + 3, y, (w - 12) * z * 2 - 6, 48); c.restore();
          const nx = x + 6 + (w - 12) * pos; c.fillStyle = g.INK; g.rr(nx - 6, y - 10, 12, 68, 6); c.fill(); c.fillStyle = "#fff"; g.rr(nx - 2.5, y - 6, 5, 60, 2.5); c.fill();
          for (let i = 0; i < 3; i++) g.spr("mallet", 30 + i * 30, g.top + 26, 17, { a: i < n || (i === n && ph !== "aim") ? .3 : 1, r: .3 });
        },
      };
    },
  });

  /* ---------- 2. Hook a Duck: hold the swinging hook over a ring ---------- */
  Fair.add({
    id: "ducks", tv: true, name: "Hook a Duck", skill: "steady", icon: "bob_yellow", bg: "pond", secs: 35, unit: "points", duel: true, bot: [14, 60], music: "ff-jolly",
    how: ["Slide your finger to move the hook.", "Hold it over a duck's ring to lift it out. Gold ducks are worth the most."], art: ["bob_yellow", "bob_pink", "bob_blue", "bob_green", "bob_gold", "hook"],
    make(g) {
      const ducks = [], PLAIN = () => ({ k: g.pick(KIND), n: g.pick([1, 2, 2, 3, 4, 5]), lane: g.rf(.25, .9), v: g.rf(.08, .13) * g.pick([-1, 1]) }), KIND = ["yellow", "pink", "blue", "green"]; let goldAt = 0, hx = 195, hy = 420, tx = 195, ty = 420, vx = 0, vy = 0, grab = null, on = null, held = 0, lift = null;
      const mk = i => ({ k: i === 0 ? "gold" : KIND[i % 4], n: i === 0 ? 8 : g.pick([1, 1, 2, 2, 3, 4, 5]), lane: i === 0 ? .55 : (i % 4) / 3, x: g.rf(0, 1), v: (i === 0 ? .2 : g.rf(.07, .13)) * (i % 2 ? 1 : -1), b: g.rf(0, 6) });
      for (let i = 0; i < 9; i++) ducks.push(mk(i));
      const yOf = d => lerp(g.by(392), Math.max(g.by(700), g.H - 60), d.lane), sOf = d => lerp(.72, 1.18, d.lane);
      const place = (d, t) => { const y = yOf(d), s = sOf(d), half = lerp(112, 150, d.lane), x = 195 + (d.x * 2 - 1) * half; return { x: x + Math.sin(t * 1.3 + d.b) * 6, y: y + Math.sin(t * 2.4 + d.b) * 5, s, r: Math.sin(t * 2 + d.b) * .1 }; };
      const ringAt = (d, t) => { const p = place(d, t), f = d.v > 0 ? -1 : 1; return [p.x - 14 * p.s * f, p.y - 37 * p.s]; };
      return {
        down(p) { grab = { x: p.x, y: p.y, hx: tx, hy: ty }; },
        move(p) { if (grab) { tx = clamp(grab.hx + (p.x - grab.x) * 1.25, 15, 375); ty = clamp(grab.hy + (p.y - grab.y) * 1.25, 190, g.H - 40); } },
        up() { grab = null; },
        step(dt) {
          if (goldAt && g.t > goldAt && ducks[0] !== on) { goldAt = 0; Object.assign(ducks[0], mk(0), { x: hx > 195 ? .02 : .98 }); g.fx("ch-duck-yay", { vol: .5 }); }
          for (const d of ducks) { d.x += d.v * dt; if (d.x > 1 && d.v > 0 || d.x < 0 && d.v < 0) d.v *= -1; }
          vx += ((tx - hx) * 60 - vx * 7.5) * dt; vy += ((ty - hy) * 60 - vy * 7.5) * dt; hx += vx * dt; hy += vy * dt;
          if (lift) { lift.t += dt; if (lift.t > .95) { const i = ducks.indexOf(lift.d); Object.assign(lift.d, mk(i), i ? {} : PLAIN(), { x: hx > 195 ? .05 : .95 }); if (!i) goldAt = g.t + 7; lift = null; } return; }
          let near = null, bd = 21; for (const d of ducks) { const [x, y] = ringAt(d, g.t), q = Math.hypot(x - hx, y - hy); if (q < bd * (d === on ? 1.35 : 1)) { bd = q; near = d; } }
          if (near !== on) { on = near; held = 0; if (on) g.fx("tick", { rate: 1.4 }); }
          if (on) { held += dt / .5; if (held >= 1) { lift = { d: on, t: 0, p: place(on, g.t) }; g.fx("ff-splosh"); g.fx("ch-duck-yay"); g.buzz(50); const v = on.n; g.after(.45, () => { g.add(v, hx, 210, v >= 5 ? g.GOLD : "#fff"); g.fx("coin", { rate: .9 + v * .05 }); g.burst(195, 230, on && on.k === "gold" ? g.GOLD : ["#fff", "#9adcff"], 12); }); g.burst(hx, hy + 26, ["#fff", "#bfeaff"], 14, { v: 160 }); on = null; held = 0; } }
        },
        draw(c) {
          const t = g.t;
          c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 3; for (let i = 0; i < 9; i++) { const y = g.by(350) + i * 46, x = 195 + Math.sin(t * .5 + i * 2.1) * 90; if (y > g.H) break; c.beginPath(); c.ellipse(x, y, 34 + i * 3, 5, 0, 3.4, 6); c.stroke(); }
          for (const d of [...ducks].sort((a, b) => a.lane - b.lane)) {
            if (lift && lift.d === d) continue; const p = place(d, t); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 2.5; c.beginPath(); c.ellipse(p.x, p.y + 30 * p.s, 48 * p.s, 11 * p.s, 0, 0, 7); c.stroke();
            g.spr("bob_" + d.k, p.x, p.y, 88 * p.s, { r: p.r, fx: d.v > 0 });
            if (d === on) { const [x, y] = ringAt(d, t); c.lineWidth = 7; c.strokeStyle = "rgba(29,42,107,.35)"; c.beginPath(); c.arc(x, y, 25, 0, 7); c.stroke(); c.strokeStyle = "#7dff8a"; c.beginPath(); c.arc(x, y, 25, -1.57, -1.57 + 6.283 * clamp(held)); c.stroke(); }
          }
          const sway = clamp(-vx * .0016, -.5, .5); let ex = hx, ey = hy;
          if (lift) { const q = g.ease.io(lift.t / .5), p = lift.p; ex = lerp(hx, 195, q); ey = lerp(hy, 175, q); g.spr("bob_" + lift.d.k, ex + 14 * p.s, ey + 38, 92 * lerp(p.s, 1.1, q), { r: Math.sin(lift.t * 14) * .12 }); if (lift.t > .4) g.text(lift.d.n, ex + 14, ey + 62, 34); }
          c.strokeStyle = g.INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(ex - Math.sin(sway) * 260, -10); c.quadraticCurveTo(ex - Math.sin(sway) * 60, ey - 170, ex, ey - 52); c.stroke(); g.spr("hook", ex, ey + 4, 0, { h: 62, ay: .93, r: sway });
        },
      };
    },
  });

  /* ---------- 3. Splat the Rat: they rattle, then drop. Mind the cats ---------- */
  Fair.add({
    id: "rats", tv: true, name: "Splat the Rat", skill: "reactions", icon: "ratfall", bg: "stallbg", secs: 30, unit: "points", bot: [110, 330], music: "ff-silly",
    how: ["Tap a pipe as the rat drops out of it.", "Don't splat the cats!"], art: ["pipe", "ratfall", "ratsplat", "catfall", "mallet"],
    make(g) {
      const X = [54, 148, 242, 336], pipes = X.map(() => ({ rattle: 0 })), falls = [], swings = [], stuck = [0, 0, 0, 0]; let next = .3, chain = 0;
      const yp = () => Math.max(g.by(205), g.top + 58), y0 = () => yp() + 96, yEnd = () => g.by(640), cat = () => g.rnd() < (g.t < 5 ? 0 : .24);
      return {
        step(dt) {
          next -= dt; const hard = clamp(g.t / 26);
          if (next <= 0) { const free = X.map((_, i) => i).filter(i => !pipes[i].rattle && !falls.some(f => f.i === i && !f.hit)); if (free.length) { const i = g.pick(free); pipes[i] = { rattle: lerp(.6, .3, hard), cat: cat() }; g.fx("ff-rattle", { vol: .7 }); } next = lerp(.95, .4, hard) * g.rf(.7, 1.3); }
          pipes.forEach((p, i) => { if (p.rattle) { p.rattle -= dt; if (p.rattle <= 0) { p.rattle = 0; falls.push({ i, y: y0(), v: lerp(330, 640, hard), cat: p.cat, r: g.rf(-.2, .2) }); g.fx("slide-whistle", { vol: .35, rate: 1.3 }); } } });
          for (const f of falls) { if (f.hit) f.hit += dt; else { f.v += 500 * dt; f.y += f.v * dt; f.r += dt * .5; if (f.y > g.H + 60) { f.gone = 1; if (!f.cat) chain = 0; } } }
          for (let i = falls.length - 1; i >= 0; i--) if (falls[i].gone || falls[i].hit > .7) falls.splice(i, 1);
          swings.forEach(s => s.t += dt); while (swings.length && swings[0].t > .3) swings.shift(); for (let i = 0; i < 4; i++) stuck[i] = Math.max(0, stuck[i] - dt);
        },
        down(p) {
          let i = 0; X.forEach((x, j) => { if (Math.abs(x - p.x) < Math.abs(X[i] - p.x)) i = j; }); if (stuck[i]) return;
          const f = falls.filter(q => q.i === i && !q.hit && q.y > y0() + 4).sort((a, b) => Math.abs(a.y - p.y) - Math.abs(b.y - p.y))[0], y = f ? f.y + 20 : clamp(p.y, y0() + 40, yEnd()); swings.push({ x: X[i], y, t: 0 });
          if (!f) { stuck[i] = .28; g.fx("thud"); return; }
          f.hit = .001; g.shake(8); g.buzz(35);
          if (f.cat) { g.add(-20, f.i * 94 + 54, f.y - 40); g.fx("ff-meow"); chain = 0; g.flash("#e2342d", .3); }
          else { chain++; const early = clamp(1 - (f.y - y0()) / (yEnd() - y0())), n = 5 + Math.round(early * 5) + Math.min(5, Math.floor(chain / 4)); g.add(n, X[f.i], f.y - 40, n > 9 ? g.GOLD : "#fff"); g.fx("ff-splat"); g.fx("ch-rat-aww", { vol: .5 }); g.burst(X[f.i], f.y, ["#fff", g.GOLD, "#c3c7d4"], 12); }
        },
        draw(c) {
          X.forEach((x, i) => { c.fillStyle = "rgba(90,50,20,.13)"; g.rr(x - 40, yp() + 30, 80, yEnd() - yp() - 10, 16); c.fill(); });
          for (const f of falls) { const x = X[f.i]; if (!f.hit) g.spr(f.cat ? "catfall" : "ratfall", x, f.y, 62, { r: f.r }); }
          X.forEach((x, i) => { const r = pipes[i].rattle; g.spr("pipe", x + (r ? Math.sin(g.t * 70) * 4 : 0), yp() + 8 + (r ? Math.cos(g.t * 90) * 3 : 0), 76); });
          for (const f of falls) if (f.hit) { const x = X[f.i], a = clamp((.7 - f.hit) * 4); if (f.cat) { g.spr("catfall", x, f.y - f.hit * 60, 66, { a, r: Math.sin(f.hit * 30) * .3 }); } else g.spr("ratsplat", x, f.y + 12, 96, { a, sy: .7 + .3 * g.ease.back(f.hit * 6) }); }
          for (const s of swings) g.spr("mallet", s.x + 58, s.y + 74, 44, { r: lerp(.6, -.85, g.ease.in(Math.min(1, s.t / .08))), ay: .95, a: clamp((.3 - s.t) * 8) });
          if (chain >= 4) g.text(`${chain} in a row!`, 195, g.by(700), 26, { col: g.GOLD });
        },
      };
    },
  });

  /* ---------- 4. Coconut Shy: flick to throw ---------- */
  Fair.add({
    id: "coconuts", tv: true, name: "Coconut Shy", skill: "aim", icon: "coco_nut", bg: "fair", secs: 40, unit: "points", duel: true, bot: [60, 230], music: "ff-jolly",
    how: ["Flick up to throw a ball.", "Flick harder to throw further. The far ones score more."], art: ["coco_nut", "coco_gold", "coco_post", "coco_half", "woodball"],
    make(g) {
      // A small 3D world: x across, y up, z away. Things shrink by 1/z.
      const F = 560, Z0 = 3.2, proj = (x, y, z) => { const s = F / (z + Z0); return { x: 195 + x * s, y: g.by(395) + (3.1 - y) * s * .82, s }; };
      const nuts = []; [[7.6, 10, [-1.5, 0, 1.5]], [10.6, 20, [-2.3, -.8, .8, 2.3]], [14, 30, [-2.6, 0, 2.6]]].forEach(([z, v, xs]) => xs.forEach(x => nuts.push({ x, x0: x, z, h: z < 9 ? .9 : z < 12 ? 2 : 3.1, v, up: 1, wob: 0, back: 0 })));
      const gold = { x: 0, x0: 0, z: 12.9, h: 4.1, v: 50, up: 1, wob: 0, back: 0, gold: 1 }; nuts.push(gold); const balls = [], bits = []; let left = 15, aim = null, load = 0, trail = [];
      return {
        fine: true,
        step(dt) {
          load = Math.max(0, load - dt); gold.x = Math.sin(g.t * .9) * 3;
          for (const n of nuts) { n.wob = Math.max(0, n.wob - dt * 1.6); if (!n.up) { n.back -= dt; if (n.back <= 0) { n.up = 1; n.pop = .3; } } if (n.pop) n.pop = Math.max(0, n.pop - dt); }
          for (const b of balls) {
            const pz = b.z; b.t += dt; b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += dt * 9;
            if (!b.hit) for (const n of nuts) if (n.up && pz < n.z && b.z >= n.z) {
              const d = Math.hypot(b.x - n.x, (b.y - n.h) * .9);
              if (d < .74) { n.up = 0; n.back = n.gold ? 6 : 2.6; b.hit = 1; b.vz *= -.25; b.vx *= .4; b.vy = 1.4; const p = proj(n.x, n.h, n.z); g.add(n.v, p.x, p.y - 20, n.gold ? g.GOLD : "#fff"); g.fx("ff-coconut"); g.buzz(45); g.shake(5); bits.push({ n, x: n.x, y: n.h, z: n.z, vx: b.vx * .6 + g.rf(-1, 1), vy: 3.4, vz: 1.6, r: 0, t: 0, gold: n.gold }); g.burst(p.x, p.y, n.gold ? [g.GOLD, "#fff"] : ["#fff", "#c98d4b", "#7a4522"], n.gold ? 26 : 14); if (n.gold) { g.fx("cheer"); g.voice(g.me.char, "yay"); } break; }
              if (d < 1.15) { n.wob = 1; g.fx("ff-coconut", { vol: .35, rate: 1.4 }); }
            }
            if (b.y < .15 && b.vy < 0) { b.vy *= -.45; b.vz *= .5; b.vx *= .6; if (!b.land) { b.land = 1; g.fx("thud", { vol: .5 }); } }
          }
          for (let i = balls.length - 1; i >= 0; i--) if (balls[i].t > 2.2) balls.splice(i, 1);
          for (const b of bits) { b.t += dt; b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y = Math.max(.2, b.y + b.vy * dt); b.z += b.vz * dt; b.r += dt * 6; } while (bits.length && bits[0].t > 1.6) bits.shift();
          if (!left && !balls.length) g.finish();
        },
        down(p) { if (load || !left) return; aim = p; trail = [p]; },
        move(p) { if (aim) { trail.push(p); while (trail.length > 2 && p.t - trail[0].t > .11) trail.shift(); } },
        up(p) {
          if (!aim) return; const q = trail[0], d = Math.max(.012, p.t - q.t), dy = (q.y - p.y) / d, dx = (p.x - q.x) / d; aim = null; if (q.y - p.y < 14) return;
          const pow = clamp(dy / 1700, .32, 1.4), slope = dx / Math.max(dy, 200); left--; load = .28; const vz = 6.5 + 9.5 * pow;
          balls.push({ x: 0, y: .9, z: 1, vx: slope * vz * .95, vy: 1.6 + 4.2 * pow, vz, t: 0, r: 0 }); g.fx("whoosh", { rate: .8 + pow * .4 }); if (left % 3 === 0) g.voice(g.me.char, "go", { vol: .7 });
        },
        draw(c) {
          // The shy itself: a striped cloth behind the posts, so brown coconuts don't get lost against the fair.
          const A = proj(-4.6, 6.1, 15.2), B = proj(4.6, -1.4, 15.2), w = B.x - A.x, h = B.y - A.y, N = 9; c.fillStyle = "rgba(20,24,70,.25)"; g.rr(A.x - 4, A.y + 6, w + 14, h + 4, 8); c.fill();
          for (let i = 0; i < N; i++) { c.fillStyle = i % 2 ? "#cfeaff" : "#a8d8ff"; c.fillRect(A.x + i * w / N, A.y, w / N + .5, h); } const sh = c.createLinearGradient(0, A.y, 0, B.y); sh.addColorStop(0, "rgba(20,40,110,.28)"); sh.addColorStop(.25, "rgba(20,40,110,0)"); sh.addColorStop(1, "rgba(20,40,110,.16)"); c.fillStyle = sh; c.fillRect(A.x, A.y, w, h);
          [A.x - 4, B.x - 4].forEach(x => { c.fillStyle = "#c98a4b"; g.rr(x, A.y - 12, 9, h + 16, 4); c.fill(); }); for (let i = 0; i < N; i++) { const q = w / N, x = A.x + i * q; c.fillStyle = i % 2 ? "#fff3d6" : "#e2342d"; c.beginPath(); c.moveTo(x, A.y - 12); c.lineTo(x + q + .5, A.y - 12); c.lineTo(x + q + .5, A.y + 8); c.arc(x + q / 2, A.y + 8, q / 2, 0, Math.PI); c.closePath(); c.fill(); }
          const list = [...nuts.map(n => ({ z: n.z + .01, d() { const p = proj(n.x, n.h - .5, n.z), s = p.s, q = Math.sin(g.t * 34) * .22 * n.wob; g.shadow(p.x, proj(n.x, -1.4, n.z).y, s * .5); g.spr("coco_post", p.x, p.y - s * .12, s * .85, { ay: 0 }); if (n.up) g.spr(n.gold ? "coco_gold" : "coco_nut", p.x + q * s * .4, p.y + s * .02, s * 1.12 * (1 - (n.pop || 0) * 2), { ay: .96, r: q }); g.text(n.v, p.x, p.y + s * 1.0, Math.max(13, s * .42), { line: 4, drop: 0 }); } })),
            ...balls.map(b => ({ z: b.z, d() { const p = proj(b.x, b.y, b.z); g.spr("woodball", p.x, p.y, p.s * .46, { r: b.r }); } })), ...bits.map(b => ({ z: b.z, d() { const p = proj(b.x, b.y, b.z); g.spr(b.gold ? "coco_gold" : "coco_half", p.x, p.y, p.s * 1.05, { r: b.r, a: (1.6 - b.t) * 2 }); } }))].sort((a, b) => b.z - a.z);
          list.forEach(q => q.d());
          const y = g.H - 62; if (left && !load) { const p = aim && trail.length ? trail[trail.length - 1] : { x: 195, y }; g.shadow(195, g.H - 22, 40); g.spr("woodball", p.x, Math.max(p.y, y - 60), 72); }
          if (g.t < 5 && left > 13) g.text("Flick up!", 195, y - 72, 26);
          g.card(12, g.H - 50, 92, 36, { r: 18 }); g.spr("woodball", 34, g.H - 32, 26); g.words("x " + left, 68, g.H - 44, 80, 21, { w: 800 });
        },
      };
    },
  });

  /* ---------- 5. Candyfloss Spin: smooth circles at the right speed ---------- */
  Fair.add({
    id: "floss", tv: true, name: "Candyfloss Spin", skill: "steady", icon: "puff_pink", bg: "table", secs: 28, unit: "cm", bot: [55, 115], music: "ff-waltz",
    how: ["Draw round and round the drum.", "Keep the needle in the green. Too fast and it flies apart!"], art: ["drum", "puff_pink", "puff_blue", "stick"],
    make(g) {
      let f = null, ang = 0, w = 0, size = 8, want = 6, bad = 0, wisps = [], stick = { x: 195, y: 400 }, spin = 0, warn = 0; const cy = () => Math.min(g.H * .6, g.H - 200), R = 168;
      const angle = p => Math.atan2(p.y - cy(), p.x - 195);
      return {
        fine: true, down(p) { f = { a: angle(p), t: p.t }; stick = p; }, up() { f = null; },
        move(p) { if (!f) return; let d = angle(p) - f.a; if (d > 3.14) d -= 6.283; if (d < -3.14) d += 6.283; const r = Math.hypot(p.x - 195, p.y - cy()); if (r > 36) ang += Math.abs(d); f.a = angle(p); stick = p; },
        step(dt) {
          spin += dt * 9; want = 6.4 + Math.sin(g.t * .55) * 1.9 + clamp(g.t / 28) * 1.4; w += (ang / dt - w) * Math.min(1, dt * 5); ang = 0;
          const r = f ? Math.hypot(stick.x - 195, stick.y - cy()) : 0, inside = r > 45 && r < 195, k = w / want;
          if (inside && k > .74 && k < 1.27) { size += dt * 5.2 * (1 - Math.abs(k - 1)); g.score = size; if (Math.random() < dt * 26) wisps.push({ a: Math.random() * 6.3, r: 90 + Math.random() * 60, t: 0 }); if (Math.random() < dt * 4) g.fx("pop", { vol: .25, rate: 1.5 }); bad = 0; }
          else if (inside && k >= 1.27) { bad += dt; warn = .4; if (bad > .35) { bad = 0; const l = Math.min(size - 6, 3 + size * .06); if (l > 0) { size -= l; g.score = size; g.float("Too fast!", 195, cy() - 180, "#ffb0a8", 26); g.burst(stick.x, stick.y, ["#ff9fd0", "#ffd3ea"], 22, { v: 330, r: 9 }); g.fx("ff-tear"); g.shake(6); g.buzz(40); } } } else bad = 0;
          warn = Math.max(0, warn - dt); wisps.forEach(q => { q.t += dt * 1.8; q.a += dt * 5; }); wisps = wisps.filter(q => q.t < 1); g.score = Math.round(size);
        },
        draw(c) {
          const y = cy(); g.shadow(195, y + 26, 186, .3); c.save(); c.translate(195, y); c.rotate(spin); g.spr("drum", 0, 0, R * 2 + 24); c.restore();
          c.strokeStyle = "rgba(255,190,225,.75)"; c.lineWidth = 4; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(195, y, 74 + i * 17, spin * (1 + i * .1) + i, spin * (1 + i * .1) + i + 1.7); c.stroke(); }
          const x0 = f ? stick.x : 195 + Math.cos(g.t) * 90, y0 = f ? stick.y : y + Math.sin(g.t) * 90, d = 34 + size * 1.75;
          for (const q of wisps) { const x = lerp(195 + Math.cos(q.a) * q.r, x0, q.t), yy = lerp(y + Math.sin(q.a) * q.r, y0, q.t); g.spr("puff_pink", x, yy, 26 * (1 - q.t * .4), { a: 1 - q.t * .5 }); }
          g.spr("stick", x0 + d * .1, y0 + d * .2, 0, { h: 170 + d * .4, ay: 0, r: -.35 }); g.spr("puff_pink", x0, y0, d, { r: spin * .35, sx: 1 + Math.sin(g.t * 9) * .02 }); if (size > 40) g.spr("puff_blue", x0 + d * .1, y0 - d * .32, d * .56, { r: spin * .3 });
          // speed dial
          const gy = g.top + 92, k = clamp(w / want / 2, 0, 1), A = v => Math.PI + v * Math.PI; g.card(95, g.top + 4, 200, 112, { r: 26 }); c.lineWidth = 20; [[0, .37, g.GOLD], [.37, .635, "#36b04a"], [.635, 1, g.RED]].forEach(([a, b, col]) => { c.strokeStyle = col; c.beginPath(); c.arc(195, gy, 66, A(a), A(b)); c.stroke(); });
          c.strokeStyle = g.INK; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(195, gy); c.lineTo(195 + Math.cos(A(k)) * 62, gy + Math.sin(A(k)) * 62); c.stroke(); c.fillStyle = g.INK; c.beginPath(); c.arc(195, gy, 10, 0, 7); c.fill();
          g.words(warn ? "Slow down!" : k < .37 ? "Faster!" : "Lovely!", 195, gy + 2 - 34, 160, 19, { w: 800, col: warn ? g.RED : g.INK });
        },
      };
    },
  });

  /* ---------- 6. Sweets in the Jar: guess how many ---------- */
  Fair.add({
    id: "jar", tv: true, name: "Sweets in the Jar", skill: "judgement", icon: "jar", bg: "stallbg", secs: 0, unit: "points", duel: true, bot: [130, 270], music: "ff-jolly",
    how: ["Count as many sweets as you can before the cover drops.", "Then say how many there were. Closest guess scores most."], art: ["jar", ...["red", "green", "yellow", "purple", "pink", "blue"].map(k => "gob_" + k)],
    make(g) {
      const KIND = ["red", "green", "yellow", "purple", "pink", "blue"], N = [g.ri(9, 15), g.ri(17, 25), g.ri(27, 33)], LOOK = [5.5, 6.5, 7.5], THINK = 15, D = 34, HALF = 76, LO = 5, HI = 45; let j = 0, ph = "", t = 0, items = [], guess = 20, shown = 0, drag = null, pts = 0;
      // Big round sweets dropped in one at a time. Each rolls to the lowest gap it can find, so none hides another.
      function fill() {
        items = []; for (let i = 0; i < N[j]; i++) { let best = null; for (let k = 0; k < 60; k++) { const x = g.rf(-HALF, HALF); let y = 0; for (const q of items) { const dx = Math.abs(q.x - x); if (dx < D) y = Math.max(y, q.y + Math.sqrt(D * D - dx * dx)); } if (!best || y < best.y) best = { x, y }; } items.push({ ...best, k: g.pick(KIND), r: g.rf(-.6, .6), d: i / N[j] }); }
        ph = "look"; t = 0; guess = 20; shown = 0; g.fx("ff-sweets");
      }
      const slider = () => ({ y: g.H - 158, x: 30, w: 330 }), at = v => 30 + (v - LO) / (HI - LO) * 330;
      function lock() { if (ph !== "guess") return; ph = "tell"; t = 0; g.clock(null); g.fx("drumroll-short"); }
      return {
        state: () => [j, ph], start: fill, down(p) { if (ph === "guess" && p.y > g.H - 200 && p.y < g.H - 108) { if (Math.abs(p.x - at(guess)) > 40) guess = clamp(Math.round(LO + (p.x - 30) / 330 * (HI - LO)), LO, HI); drag = { x: p.x, g: guess }; } }, move(p) { if (drag && ph === "guess") { const v = clamp(Math.round(drag.g + (p.x - drag.x) / 330 * (HI - LO)), LO, HI); if (v !== guess) { guess = v; g.fx("tick", { vol: .3 }); } } }, up() { drag = null; },
        tap(id) { if (ph !== "guess") return; if (id === "ok") lock(); else { guess = clamp(guess + (id === "more" ? 1 : -1), LO, HI); g.fx("tap"); } },
        step(dt) {
          t += dt;
          if (ph === "look") { g.clock(LOOK[j] - t, LOOK[j]); if (t > LOOK[j]) { ph = "guess"; t = 0; g.fx("whoosh"); } }
          else if (ph === "guess") { g.clock(THINK - t, THINK); if (t > THINK) lock(); }
          else if (ph === "tell") {
            const n = N[j], long = .9 + n * .04, was = shown; shown = Math.min(n, Math.floor(n * clamp((t - .3) / long) + .001)); if (shown !== was) g.fx("tick", { vol: .35, rate: .8 + shown / n * .7 });
            if (t > long + .5 && !pts) { const off = Math.abs(guess - n); pts = off ? Math.max(5, Math.round(100 - 220 * off / n)) : 100; g.add(pts, 195, Math.max(g.by(300), g.top + 100), off ? "#fff" : g.GOLD); g.fx(!off ? "cheer" : off / n < .2 ? "right" : "wrong"); if (!off) { g.confetti(); g.voice(g.me.char, "yay"); } else if (off / n > .35) g.voice(g.me.char, "aww"); }
            if (t > long + 2.4) { pts = 0; if (++j >= 3) { j = 2; ph = "end"; g.finish(); } else fill(); }
          }
        },
        draw(c) {
          const by = Math.min(g.by(590), g.H - 222), early = g.early(j, ph === "look" ? [] : ["look", "guess"]), // on the TV nobody's answer shows until everyone has locked in
            hid = ph === "guess" || early, tell = (ph === "tell" || ph === "end") && !early; g.shadow(195, by, 118, .3);
          c.fillStyle = "rgba(255,255,255,.82)"; g.rr(100, by - 256, 190, 254, 24); c.fill(); // a pale back to the jar, so the colours stand out
          g.spr("jar", 195, by + 8, 0, { h: 318, ay: 1 });
          items.forEach((s, i) => { const f = ph === "look" ? clamp((t - s.d * .7) * 5) : 1, on = !tell || i < shown, pop = tell && i === shown - 1 && ph === "tell" ? 1.2 : 1; if (f > 0) g.spr("gob_" + s.k, 195 + s.x, by - 8 - D / 2 - s.y - (1 - f * f) * 190, (D + 1) * pop, { r: s.r, a: on ? 1 : .28 }); });
          g.spr("jar", 195, by + 8, 0, { h: 318, ay: 1, a: .22 }); // just a hint of glass in front: the shine used to hide the ones at the sides
          if (hid) { c.save(); g.rr(76, by - 262, 238, 262, 26); c.clip(); for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? g.RED : g.CREAM; c.fillRect(76 + i * 26.5, by - 270, 27, 280); } c.restore(); g.text("?", 195, by - 128, 120); }
          g.card(60, g.top + 6, 270, 44); g.words(early ? (ph === "look" ? "Waiting for the others\u2026" : "Locked in!") : ph === "look" ? `Jar ${j + 1} of 3: count them!` : ph === "guess" ? "How many sweets?" : `There were ${shown}`, 195, g.top + 15, 250, 22, { w: 800 });
          if (tell || hid && !g.tv) {
            const s = slider(), kx = at(guess); g.card(14, s.y - 62, 362, 122, { r: 24 }); g.words(tell ? "You said" : "Your guess", 118, s.y - 48, 140, 19); g.text(guess, 250, s.y - 32, 46, { col: g.GOLD });
            c.fillStyle = "#d9d3c0"; g.rr(s.x, s.y + 16, s.w, 14, 7); c.fill(); c.fillStyle = g.GREEN; g.rr(s.x, s.y + 16, Math.max(14, kx - s.x), 14, 7); c.fill();
            if (tell) { c.fillStyle = g.RED; g.rr(at(clamp(shown, LO, HI)) - 4, s.y + 4, 8, 38, 4); c.fill(); }
            c.fillStyle = g.INK; c.beginPath(); c.arc(kx, s.y + 23, 21, 0, 7); c.fill(); c.fillStyle = g.GOLD; c.beginPath(); c.arc(kx, s.y + 23, 16, 0, 7); c.fill();
            if (hid) { g.button("less", 16, g.H - 82, 72, 54, "\u2212", { col: g.BLUE, size: 34 }); g.button("ok", 100, g.H - 82, 190, 54, "Lock it in", { col: g.GREEN }); g.button("more", 302, g.H - 82, 72, 54, "+", { col: g.BLUE, size: 34 }); }
          }
        },
      };
    },
  });

  /* ---------- 7. Hall of Mirrors: tap the reflection that's wrong ---------- */
  const EVERY = Fair.LOCALS, ALLPOSE = EVERY.flatMap(k => ["idle", "happy", "sad", "pole"].map(p => `c-${k}-${p}`));
  Fair.add({
    id: "mirrors", tv: true, name: "Hall of Mirrors", skill: "spotting", icon: "frame", bg: "ghostbg", secs: 40, unit: "points", duel: true, bot: [50, 150], music: "ff-tense",
    how: ["One reflection is different.", "Tap it, quick!"], art: ["frame", ...ALLPOSE],
    make(g) {
      const LOP = ["balloon", "rat", "whippy", "teddy"], GLUM = ["rat", "coconut"]; /* LOP: plainly different the other way round. GLUM: look much the same sad as not */ let lv = 0, cells = [], cols = 2, odd = 0, t = 0, wait = 0, wrong = -1, lock = 0;
      function deal() {
        const n = lv < 1 ? 4 : lv < 3 ? 6 : lv < 6 ? 9 : lv < 10 ? 12 : 16; cols = n === 4 ? 2 : n === 16 ? 4 : n === 6 ? 2 : 3; odd = g.ri(0, n - 1); t = 0; wrong = -1;
        const how = lv < 2 ? "pose" : g.pick(["pose", "flip", "tilt", "size", "arms"]), ch = how === "flip" ? g.pick(LOP) : g.pick(EVERY), base = how === "arms" ? "idle" : g.pick(["idle", "happy", "sad"]);
        cells = Array.from({ length: n }, (_, i) => { const o = { ch, pose: base, r: 0, s: 1, fx: false }; if (i === odd) { if (how === "pose") o.pose = g.pick(["idle", "happy", "sad"].filter(q => q !== base && (!GLUM.includes(ch) || q === "happy" || base === "happy"))); if (how === "arms") o.pose = "pole"; if (how === "flip") o.fx = true; if (how === "tilt") o.r = g.pick([-.2, .2]); if (how === "size") o.s = .8; } return o; });
      }
      const box = i => { const rows = Math.ceil(cells.length / cols), top = g.top + 8, bh = (g.H - top - 14) / rows, bw = 378 / cols, s = Math.min(bw / .86, bh, 220); return { x: 6 + bw * (i % cols + .5), y: top + bh * (Math.floor(i / cols) + .5), h: s * .97, w: s * .8, bw, bh }; };
      deal();
      return {
        step(dt) { t += dt; lock = Math.max(0, lock - dt); if (wait) { wait -= dt; if (wait <= 0) { wait = 0; lv++; deal(); g.fx("whoosh", { vol: .5 }); } } },
        down(p) {
          if (wait || lock) return; const i = cells.findIndex((_, i) => { const b = box(i); return Math.abs(p.x - b.x) < b.bw / 2 && Math.abs(p.y - b.y) < b.bh / 2; }); if (i < 0) return; const b = box(i);
          if (i === odd) { const n = 8 + Math.max(0, Math.round(6 - t * 1.5)); g.add(n, b.x, b.y, n > 10 ? g.GOLD : "#fff"); g.fx("right", { rate: 1 + Math.min(.5, lv * .04) }); g.voice(cells[i].ch, "yay", { vol: .7 }); g.burst(b.x, b.y, [g.GOLD, "#fff", "#bfe6f5"], 18); g.buzz(30); wait = .55; }
          else { wrong = i; lock = .8; g.add(-4, b.x, b.y); g.fx("ff-smash", { vol: .5 }); g.shake(9); g.buzz(80); g.voice(cells[i].ch, "aww", { vol: .6 }); }
        },
        draw(c) {
          cells.forEach((q, i) => {
            const b = box(i), a = g.ease.back(clamp(t * 5 - i * .12)), s = b.h * a; if (a <= 0) return;
            const hit = wait && i === odd; g.spr("frame", b.x, b.y, 0, { h: s * (hit ? 1.08 : 1), r: hit ? Math.sin(g.t * 30) * .06 : wrong === i && lock ? Math.sin(g.t * 60) * .05 : 0 });
            g.spr(`c-${q.ch}-${q.pose}`, b.x, b.y + s * .05, 0, { h: s * .8 * q.s, r: q.r, fx: q.fx, still: 1, phase: 0, a: wait && !hit ? .25 : 1 });
            if (wrong === i && lock) { c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 2.5; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x + Math.cos(k * 1.1) * s * .36, b.y + Math.sin(k * 1.1) * s * .42); c.stroke(); } }
          });
        },
      };
    },
  });

  /* ---------- 8. Waltzer: tap each car on the beat, one-two-three, faster and faster ---------- */
  Fair.add({
    id: "waltzer", tv: true, name: "Waltzer", skill: "rhythm", icon: "waltz_red", bg: "fair", secs: 0, unit: "points", bot: [200, 520], music: null, cast: true,
    how: ["Tap to spin each car as it reaches the front.", "Keep to the beat. It gets faster!"], art: ["waltz_floor", "waltz_red", "waltz_blue", "waltz_green", "waltz_purple", ...EVERY.flatMap(k => [`c-${k}-idle`, `c-${k}-happy`, `c-${k}-blink`, `c-${k}-cheer`])],
    make(g) {
      // The tune: bars of three, each with the beats you tap. Times come from the tempo, so it can speed up.
      const notes = [], music = [], COL = ["red", "blue", "green", "purple"], ROOT = [0, 0, 5, 0, 7, 7, 0, 0], MEL = [[12, 16, 19], [16, 19, 24], [17, 21, 24], [19, 16, 12], [14, 19, 23], [17, 14, 11], [12, 16, 19], [24, 19, 16]], f = n => 130.81 * Math.pow(2, n / 12);
      let t = 1.6; const BARS = 24; for (let b = 0; b < BARS; b++) { const bpm = lerp(118, 205, Math.pow(b / BARS, 1.1)), d = 60 / bpm, pat = b < 2 ? [0] : b < 6 ? g.pick([[0], [0, 2]]) : b < 14 ? g.pick([[0], [0, 2], [0, 1], [0, 1, 2]]) : g.pick([[0, 2], [0, 1, 2], [0, 1], [1, 2], [0, 1, 2]]), r = ROOT[b % 8], m = MEL[b % 8];
        for (let k = 0; k < 3; k++) { music.push({ t: t + k * d, k, r, m: pat.includes(k) ? m[k] : null }); if (pat.includes(k)) notes.push({ t: t + k * d, col: COL[notes.length % 4], who: EVERY[(notes.length * 3) % 8] }); } t += 3 * d; }
      music.push({ t, k: 0, r: 0, m: 24 }); const END = t + 1.1; let mi = 0, spin = 0, combo = 0, label = null, lt = 0;
      const pos = a => ({ x: 195 + Math.sin(a) * 148, y: g.by(560) + Math.cos(a) * 92, s: lerp(.52, 1.1, (Math.cos(a) + 1) / 2) }), SPAN = 2.1;
      const say = (s, col) => { label = { s, col }; lt = .5; };
      return {
        step(dt) {
          const now = g.t; g.clock(END - now, END); spin -= dt * 1.4; lt = Math.max(0, lt - dt);
          while (mi < music.length && music[mi].t < now + .12) { const q = music[mi++], at = Math.max(0, q.t - now); if (q.k === 0) g.note(f(q.r), .22, { type: "square", vol: .09, at }); else [4, 7, 12].forEach(i => g.note(f(q.r + i + 0), .1, { type: "square", vol: .03, at })); if (q.m != null) { g.note(f(q.m + 12), .24, { type: "square", vol: .05, at }); g.note(f(q.m + 24), .2, { type: "sine", vol: .05, at }); } }
          for (const n of notes) { if (n.done) n.done += dt; else if (now > n.t + .17) { n.done = .001; n.miss = 1; combo = 0; say("Missed", "#ffb0a8"); g.fx("ff-creak", { vol: .4 }); } }
          if (now > END) g.finish();
        },
        down() {
          const n = notes.find(q => !q.done && Math.abs(q.t - g.t) < .24); if (!n) return; const d = Math.abs(n.t - g.t); n.done = .001;
          if (d > .17) { n.miss = 1; combo = 0; say(n.t > g.t ? "Too early" : "Too late", "#ffb0a8"); return; }
          combo++; const p = d < .065 ? 10 : d < .11 ? 7 : 4; g.add(p + Math.min(5, Math.floor(combo / 8))); say(p === 10 ? "Perfect!" : p === 7 ? "Great!" : "Okay", p === 10 ? g.GOLD : "#fff"); g.buzz(25); const q = pos(0); g.burst(q.x, q.y - 20, [g.GOLD, "#fff", g.PINK], p === 10 ? 14 : 7); g.fx("ff-whee", { vol: .4, rate: .9 + Math.random() * .4 }); if (p === 10) g.voice(n.who, "yay", { vol: .4 });
        },
        draw(c) {
          const y = g.by(560); g.shadow(195, y + 66, 205, .3); c.save(); c.translate(195, y + 24); c.scale(1, .66); c.rotate(spin); c.scale(1, 1 / .83); g.spr("waltz_floor", 0, 0, 400); c.restore();
          const f0 = pos(0), beat = notes.find(n => !n.done), near = beat ? clamp(1 - Math.abs(beat.t - g.t) / .35) : 0; c.lineWidth = 7 + near * 6; c.strokeStyle = near > .7 ? "#7dff8a" : "#fff"; c.beginPath(); c.ellipse(f0.x, f0.y + 22, 70 + near * 5, 34 + near * 3, 0, 0, 7); c.stroke();
          const vis = notes.filter(n => n.t - g.t < SPAN && !(n.done > .8)).map(n => { let a = clamp((n.t - g.t) / SPAN, -.2, 1) * 3.05; if (n.done) a = -n.done * 2.2 * 1.4; return { n, p: pos(a) }; }).sort((a, b) => a.p.y - b.p.y);
          for (const { n, p } of vis) { const hit = n.done && !n.miss, w = 112 * p.s, rot = hit ? Math.cos(n.done * 26) : 1; g.shadow(p.x, p.y + w * .3, w * .45); const a = n.done ? (.8 - n.done) * 3 : 1; g.spr("waltz_" + n.col, p.x, p.y, w * (hit ? .8 + .2 * Math.abs(rot) : 1), { a, fx: rot < 0 }); c.save(); c.beginPath(); c.rect(p.x - w, p.y - w * 2, w * 2, w * 2.07); c.clip(); g.spr(`c-${n.who}-${hit ? "happy" : "idle"}`, p.x, p.y - w * .2, w * .86, { a, fx: rot < 0 }); c.restore(); }
          if (lt) g.text(label.s, 195, y - 175, 36 * g.ease.back((.5 - lt) * 8) + 1, { col: label.col }); if (combo >= 5) g.text(`${combo} in a row`, 195, y - 135, 22, { col: g.GOLD });
          if (g.t < 1.6) g.text("One, two, three…", 195, g.by(300), 32);
        },
      };
    },
  });
})();
