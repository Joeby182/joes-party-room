/* Tightrope, Teacup Tower, Lost at the Fair, Sneak In, Toffee Apple Snatch, Hide and Shriek */
(function () {
  "use strict";
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- 25. Tightrope: lean left, lean right ---------- */
  Fair.add({
    id: "tightrope", tv: true, name: "Tightrope", skill: "balance", icon: "pole", menuIcon: "c-teddy-pole", bg: "bigtop", secs: 38, unit: "metres", bot: [25, 80], music: "ff-tense", poses: ["pole"],
    how: ["Hold the left or right side to lean that way.", "Stay upright to walk faster. Watch out for pigeons landing on your pole!"], art: ["pole", "pigeon"],
    make(g) {
      let a = .04, w = 0, press = new Map(), dist = 0, fell = 0, bird = null, nextBird = 6, step = 0, best = 0, up = 0; const side = () => { let s = 0; press.forEach(x => s += x > 195 ? 1 : -1); return clamp(s, -1, 1); };
      return {
        down(p) { press.set(p.id, p.x); g.fx("tap", { vol: .4 }); }, move(p) { if (press.has(p.id)) press.set(p.id, p.x); }, up(p) { press.delete(p.id); },
        step(dt) {
          if (fell) { fell -= dt; if (fell <= 0) { fell = 0; a = .03 * (g.rnd() < .5 ? -1 : 1); w = 0; bird = null; nextBird = g.t + 5; } return; }
          const hard = clamp(g.t / 38), s = side(); w += (Math.sin(a) * (2.0 + hard * 2.2) + s * 3.9 + (bird && bird.t > 1 ? bird.s * 1.35 : 0) + Math.sin(g.t * 1.7) * .32 + Math.sin(g.t * .9 + 2) * .3) * dt; w *= 1 - dt * .9; a += w * dt;
          const good = clamp(1 - Math.abs(a) / .75); up = Math.max(0, up - dt); const v = .5 + good * good * 2.0; dist += v * dt; const st = Math.floor(dist * 1.6); if (st !== step) { step = st; g.fx("ff-creak", { vol: .2, rate: 1.3 }); } g.score = Math.round(dist);
          if (!bird && g.t > nextBird) { bird = { s: g.pick([-1, 1]), t: 0, stay: g.rf(3.2, 4.6) }; g.fx("ff-coo"); } if (bird) { bird.t += dt; if (bird.t > bird.stay + 1) { bird = null; nextBird = g.t + g.rf(2.5, 4.5); } else if (bird.t > 1 && bird.t - dt <= 1) { w += bird.s * .35; g.fx("boing", { vol: .4 }); } }
          if (Math.abs(a) > 1.02) { fell = 2; press.clear(); g.fx("slide-whistle", { rate: .7 }); g.voice(g.me.char, "aww"); g.shake(10); g.buzz(100); g.after(.75, () => g.fx("boing")); }
        },
        draw(c) {
          const by = g.by(600), y = g.H * .64, z = (dist % 1); // the rope comes towards you out of the far platform
          const top = g.by(500); c.lineCap = "round"; const rx = 195; c.fillStyle = g.INK; c.beginPath(); c.moveTo(rx - 4, top); c.lineTo(rx + 4, top); c.lineTo(rx + 17, g.H + 10); c.lineTo(rx - 17, g.H + 10); c.fill(); c.fillStyle = "#e9c590"; c.beginPath(); c.moveTo(rx - 2, top); c.lineTo(rx + 2, top); c.lineTo(rx + 12, g.H + 10); c.lineTo(rx - 12, g.H + 10); c.fill();
          for (let i = 0; i < 14; i++) { const q = Math.pow((i + z) / 14, 2.2), yy = lerp(top, g.H + 10, q); c.strokeStyle = "#b98a4a"; c.lineWidth = 2 + q * 4; c.beginPath(); c.moveTo(rx - 2 - q * 9, yy - 2); c.lineTo(rx + 2 + q * 9, yy + 5 * q); c.stroke(); } g.card(rx - 46, top - 8, 92, 16, { r: 6, col: g.RED, lw: 3 });
          const bob = fell ? 0 : Math.abs(Math.sin(dist * 5)) * 5, fy = fell ? Math.max(0, 1.4 - fell) : 0, drop = fell ? fy * fy * 420 : 0; c.save(); c.translate(rx + (fell ? Math.sign(a) * fy * 90 : 0), y + 74 + drop); c.rotate(fell ? a + Math.sign(a) * fy * 3 : a); g.spr(`c-${g.me.char}-pole`, 0, 16 - bob * .4, 0, { h: 205, ay: 1, phase: fell ? g.t * 3 : dist * .8 }); g.spr("pole", 0, -74 - bob, 346, { r: Math.sin(g.t * 3) * .02 });
          if (bird) { const q = clamp(bird.t), out = clamp(bird.t - bird.stay); g.spr("pigeon", bird.s * lerp(330, 146, g.ease.out(q)) + out * bird.s * 200, -92 - bob - (1 - g.ease.out(q)) * 240 - out * 300, 58, { ay: .8, fx: bird.s > 0, r: Math.sin(g.t * 9) * .08 }); } c.restore();
          const m = g.top + 26; g.card(95, m - 20, 200, 44, { r: 22 }); c.save(); g.rr(101, m - 14, 188, 32, 16); c.clip(); [[-1, .3, g.RED], [-.7, .35, g.GOLD], [-.35, .7, "#5fce6a"], [.35, .35, g.GOLD], [.7, .3, g.RED]].forEach(([x, w2, col]) => { c.fillStyle = col; c.fillRect(195 + x * 94, m - 16, w2 * 94 + 1, 40); }); c.restore(); c.fillStyle = g.INK; g.rr(195 + clamp(a / 1.02, -1, 1) * 88 - 5, m - 22, 10, 48, 5); c.fill();
          const s = side(); [[-1, 40, "Left"], [1, 350, "Right"]].forEach(([d, x, l]) => { const on = s === d; c.globalAlpha = on ? 1 : .75; g.card(x - 34, g.H - 76, 68, 54, { col: on ? g.GOLD : g.CREAM }); g.words(l, x, g.H - 62, 70, 21, { w: 800 }); c.globalAlpha = 1; }); if (fell && fell < 1.2) g.text("Back up you get!", 195, g.H * .42, 32);
        },
      };
    },
  });

  /* ---------- 26. Teacup Tower ---------- */
  Fair.add({
    id: "teacups", tv: true, name: "Teacup Tower", skill: "timing", icon: "tea_blue", bg: "fair", secs: 50, unit: "points", duel: true, bot: [18, 75], music: "ff-waltz",
    how: ["Tap to drop a cup on the tower.", "Dead centre scores double. Three smashes and you're out."], art: ["tea_red", "tea_blue", "tea_green", "tea_yellow", "tea_pink", "smash", "claw_open"],
    make(g) {
      const COL = ["red", "blue", "green", "yellow", "pink"], W = 122, HT = 47; let st = [], cur = 0, x = 60, dir = 1, fall = null, lives = 3, cam = 0, sway = 0, run = 0, broke = [], squash = 0; const base = () => g.by(672), topX = () => st.length ? st[st.length - 1].x : 195, lean = () => { let s = 0; st.slice(-6).forEach(q => s += q.x - 195); return s / 6; };
      const off = i => Math.sin(g.t * 1.7) * Math.pow(i, 1.35) * .42 * clamp(sway, 0, 3);
      return {
        step(dt) {
          const v = 150 + st.length * 11 + g.t * 1.5; if (!fall) { x += dir * v * dt; if (x > 335) { x = 335; dir = -1; } if (x < 55) { x = 55; dir = 1; } }
          squash = Math.max(0, squash - dt * 5); const want = Math.max(0, st.length * HT - 190); cam += (want - cam) * Math.min(1, dt * 4); const ty = base() - st.length * HT + cam;
          if (fall) { fall.v += 1900 * dt; fall.y += fall.v * dt; if (!fall.miss && fall.y >= ty) { const tx = (st.length ? topX() : 195) + off(st.length), d = fall.x - tx; if (Math.abs(d) < 46 || !st.length) { const per = Math.abs(d) < 8 && st.length; st.push({ x: st.length ? topX() + (per ? 0 : d) : fall.x, c: cur }); squash = 1; if (per) { run++; g.add(4 + Math.min(4, run), fall.x, ty - 40, g.GOLD); g.fx("ff-clink", { rate: 1 + Math.min(.6, run * .1) }); g.fx("right", { vol: .5, rate: 1 + run * .08 }); g.burst(fall.x, ty, [g.GOLD, "#fff"], 16); sway = Math.max(0, sway - .3); } else { run = 0; g.add(2, fall.x, ty - 40); g.fx("ff-clink"); sway += Math.abs(d) / 60; } g.buzz(25); cur = (cur + 1 + g.ri(0, 2)) % 5; fall = null; if (st.length === 8 || st.length === 15) g.voice(g.me.char, "yay"); } else { fall.miss = 1; fall.vx = Math.sign(d) * 150; fall.vr = Math.sign(d) * 6; } }
            else if (fall.miss) { fall.x += fall.vx * dt; fall.r = (fall.r || 0) + fall.vr * dt; if (fall.y > base() + Math.min(cam, 260) || fall.y > g.H + 40) { broke.push({ x: clamp(fall.x, 50, 340), y: Math.min(fall.y, g.H - 20), t: 0 }); g.fx("ff-smash"); g.shake(12); g.buzz(90); run = 0; fall = null; cur = (cur + 1) % 5; g.voice(g.me.char, "aww"); if (--lives <= 0) g.finish(); } } }
          broke.forEach(b => b.t += dt); broke = broke.filter(b => b.t < 1);
        },
        down() { if (fall) return; fall = { x, y: g.top + 92, v: 60 }; g.fx("whoosh", { vol: .4 }); },
        draw(c) {
          const b = base() + cam; g.shadow(195, b + 6, 86); g.card(110, b - 2, 170, 16, { r: 6, col: "#d79a5a", lw: 3 }); st.forEach((q, i) => { const y = b - i * HT; if (y > g.H + 60) return; const top = i === st.length - 1; g.spr("tea_" + COL[q.c], q.x + 9 + off(i), y + 3, W, { ay: 1, sy: top ? 1 - squash * .13 : 1, sx: top ? 1 + squash * .07 : 1 }); });
          for (const q of broke) g.spr("smash", q.x, q.y - 14, 130, { a: (1 - q.t) * 3 }); if (fall) g.spr("tea_" + COL[cur], fall.x + 9, fall.y, W, { ay: 1, r: fall.r || 0 }); else { const y = g.top + 92; c.strokeStyle = g.INK; c.lineWidth = 5; c.beginPath(); c.moveTo(x, -10); c.lineTo(x, y - 96); c.stroke(); g.spr("tea_" + COL[cur], x + 9, y, W, { ay: 1, r: -dir * .05 }); g.spr("claw_open", x, y - 52, 92, { ay: .75 }); c.setLineDash([4, 9]); c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + 6); c.lineTo(x, Math.min(g.H, b - st.length * HT - 8)); c.stroke(); c.setLineDash([]); }
          for (let i = 0; i < 3; i++) g.spr("tea_red", 28 + i * 34, g.H - 34, 32, { a: i < lives ? 1 : .25 }); if (st.length) g.text(`${st.length} high`, 330, g.H - 32, 24, { max: 110 });
        },
      };
    },
  });

  /* ---------- 27. Lost at the Fair: find them in the crowd ---------- */
  // Who is in the crowd pictures p00 to p47 (tools/funfair-art/props.py draws them from the same list).
  const PEOPLE = [{"top":"#e2342d","hat":null,"hc":"#4db648","item":null,"ic":"#ffc42e"},{"top":"#2f8df5","hat":"bobble","hc":"#ffc42e","item":null,"ic":"#ff6fb0"},{"top":"#4db648","hat":"top","hc":"#ff6fb0","item":"balloon","ic":"#7b3ff2"},{"top":"#ffc42e","hat":"sun","hc":"#7b3ff2","item":"balloon","ic":"#e2342d"},{"top":"#ff6fb0","hat":"cap","hc":"#e2342d","item":"lolly","ic":"#2f8df5"},{"top":"#7b3ff2","hat":"party","hc":"#2f8df5","item":"lolly","ic":"#4db648"},{"top":"#e2342d","hat":"bobble","hc":"#4db648","item":"scarf","ic":"#ffc42e"},{"top":"#2f8df5","hat":"top","hc":"#ffc42e","item":"scarf","ic":"#ff6fb0"},{"top":"#4db648","hat":"sun","hc":"#ff6fb0","item":null,"ic":"#e2342d"},{"top":"#ffc42e","hat":"cap","hc":"#7b3ff2","item":null,"ic":"#2f8df5"},{"top":"#ff6fb0","hat":"party","hc":"#e2342d","item":"balloon","ic":"#4db648"},{"top":"#7b3ff2","hat":null,"hc":"#2f8df5","item":"balloon","ic":"#ffc42e"},{"top":"#e2342d","hat":"top","hc":"#ffc42e","item":"scarf","ic":"#ff6fb0"},{"top":"#2f8df5","hat":"sun","hc":"#ff6fb0","item":"scarf","ic":"#7b3ff2"},{"top":"#4db648","hat":"cap","hc":"#7b3ff2","item":null,"ic":"#e2342d"},{"top":"#ffc42e","hat":"party","hc":"#e2342d","item":null,"ic":"#2f8df5"},{"top":"#ff6fb0","hat":null,"hc":"#2f8df5","item":"balloon","ic":"#ffc42e"},{"top":"#7b3ff2","hat":"bobble","hc":"#4db648","item":"balloon","ic":"#ff6fb0"},{"top":"#e2342d","hat":"sun","hc":"#ffc42e","item":"lolly","ic":"#7b3ff2"},{"top":"#2f8df5","hat":"cap","hc":"#ff6fb0","item":"lolly","ic":"#e2342d"},{"top":"#4db648","hat":"party","hc":"#7b3ff2","item":"scarf","ic":"#2f8df5"},{"top":"#ffc42e","hat":null,"hc":"#e2342d","item":"scarf","ic":"#4db648"},{"top":"#ff6fb0","hat":"bobble","hc":"#2f8df5","item":null,"ic":"#ffc42e"},{"top":"#7b3ff2","hat":"top","hc":"#4db648","item":null,"ic":"#ff6fb0"},{"top":"#e2342d","hat":"cap","hc":"#ff6fb0","item":"lolly","ic":"#e2342d"},{"top":"#2f8df5","hat":"party","hc":"#7b3ff2","item":"lolly","ic":"#2f8df5"},{"top":"#4db648","hat":null,"hc":"#e2342d","item":"scarf","ic":"#4db648"},{"top":"#ffc42e","hat":"bobble","hc":"#2f8df5","item":"scarf","ic":"#ffc42e"},{"top":"#ff6fb0","hat":"top","hc":"#4db648","item":null,"ic":"#ff6fb0"},{"top":"#7b3ff2","hat":"sun","hc":"#ffc42e","item":null,"ic":"#7b3ff2"},{"top":"#e2342d","hat":"party","hc":"#ff6fb0","item":"balloon","ic":"#e2342d"},{"top":"#2f8df5","hat":null,"hc":"#7b3ff2","item":"balloon","ic":"#2f8df5"},{"top":"#4db648","hat":"bobble","hc":"#e2342d","item":"lolly","ic":"#ffc42e"},{"top":"#ffc42e","hat":"top","hc":"#2f8df5","item":"lolly","ic":"#ff6fb0"},{"top":"#ff6fb0","hat":"sun","hc":"#4db648","item":"scarf","ic":"#7b3ff2"},{"top":"#7b3ff2","hat":"cap","hc":"#ffc42e","item":"scarf","ic":"#e2342d"},{"top":"#e2342d","hat":null,"hc":"#7b3ff2","item":"balloon","ic":"#2f8df5"},{"top":"#2f8df5","hat":"bobble","hc":"#e2342d","item":"balloon","ic":"#4db648"},{"top":"#4db648","hat":"top","hc":"#2f8df5","item":"lolly","ic":"#ffc42e"},{"top":"#ffc42e","hat":"sun","hc":"#4db648","item":"lolly","ic":"#ff6fb0"},{"top":"#ff6fb0","hat":"cap","hc":"#ffc42e","item":"scarf","ic":"#e2342d"},{"top":"#7b3ff2","hat":"party","hc":"#ff6fb0","item":"scarf","ic":"#2f8df5"},{"top":"#e2342d","hat":"bobble","hc":"#7b3ff2","item":null,"ic":"#4db648"},{"top":"#2f8df5","hat":"top","hc":"#e2342d","item":null,"ic":"#ffc42e"},{"top":"#4db648","hat":"sun","hc":"#2f8df5","item":"balloon","ic":"#ff6fb0"},{"top":"#ffc42e","hat":"cap","hc":"#4db648","item":"balloon","ic":"#7b3ff2"},{"top":"#ff6fb0","hat":"party","hc":"#ffc42e","item":"lolly","ic":"#e2342d"},{"top":"#7b3ff2","hat":null,"hc":"#ff6fb0","item":"lolly","ic":"#2f8df5"}], CN = { "#e2342d": "red", "#2f8df5": "blue", "#4db648": "green", "#ffc42e": "yellow", "#ff6fb0": "pink", "#7b3ff2": "purple" }, HN = { bobble: "bobble hat", top: "top hat", sun: "sun hat", cap: "flat cap", party: "party hat" }, IN = { balloon: "balloon", lolly: "lolly", scarf: "scarf" };
  Fair.add({
    id: "lost", tv: true, name: "Lost at the Fair", skill: "spotting", icon: "p26", menuIcon: "p26", bg: "fair", secs: 50, unit: "points", bot: [50, 160], music: "ff-chase",
    how: ["Somebody's wandered off! Read who's missing.", "Then find them in the crowd and tap them."], art: PEOPLE.map((_, i) => "p" + String(i).padStart(2, "0")),
    make(g) {
      let n = 0, crowd = [], who = 0, t = 0, ph = "look", bad = 0; const facts = p => [`a ${CN[p.top]} coat`, p.hat ? `a ${CN[p.hc]} ${HN[p.hat]}` : "no hat", p.item ? `a ${CN[p.ic]} ${IN[p.item]}` : null].filter(Boolean), key = p => facts(p).join("|");
      function deal() { const N = Math.min(40, 12 + n * 4), all = g.shuffle(PEOPLE.map((_, i) => i)), seen = new Set(), use = []; for (const i of all) { const k = key(PEOPLE[i]); if (seen.has(k)) continue; seen.add(k); use.push(i); if (use.length >= N) break; } who = g.pick(use.filter(i => PEOPLE[i].hat && PEOPLE[i].item || n > 2)) ?? use[0]; const cs = N <= 12 ? 106 : N <= 20 ? 94 : N <= 30 ? 84 : 76, top = g.top + 146 + cs, bot = g.H - 22, cols = N <= 12 ? 4 : N <= 20 ? 5 : N <= 30 ? 6 : 7, rows = Math.ceil(use.length / cols); crowd = g.shuffle(use).map((i, k) => { const r = Math.floor(k / cols), y = lerp(top, bot, rows > 1 ? r / (rows - 1) : .5); return { i, x: clamp(195 + (k % cols - (cols - 1) / 2 + (r % 2 ? .22 : -.22)) * (344 / cols) + g.rf(-7, 7), 40, 350), y: y + g.rf(-6, 6), s: (cols < 5 ? 106 : cols < 6 ? 94 : cols < 7 ? 84 : 76), b: g.rf(0, 6), v: g.rf(.5, 1.4) }; }).sort((a, b) => a.y - b.y); t = 0; ph = "look"; bad = 0; }
      deal();
      return {
        step(dt) { t += dt; bad = Math.max(0, bad - dt); if (ph === "found" && t > .9) { n++; deal(); g.fx("ff-tannoy", { vol: .5 }); } }, start() { g.fx("ff-tannoy"); },
        down(p) { if (ph !== "look" || bad) return; let b = null, bd = 40; for (const q of crowd) { const d = Math.hypot((p.x - q.x) * 1.1, p.y - (q.y - q.s * .42)); if (d < bd) { bd = d; b = q; } } if (!b) return; if (b.i === who) { const v = 10 + Math.max(0, Math.round(10 - t)); g.add(v, b.x, b.y - b.s, v > 14 ? g.GOLD : "#fff"); g.fx("right"); g.fx("cheer", { vol: .4 }); g.voice(g.me.char, "yay", { vol: .6 }); g.burst(b.x, b.y - 40, [g.GOLD, "#fff", g.PINK], 20); ph = "found"; t = 0; b.hop = 1; } else { bad = .7; b.no = .7; g.add(-3, b.x, b.y - b.s); g.fx("wrong"); g.buzz(60); } },
        draw(c) {
          for (const q of crowd) { const hop = q.i === who && ph === "found" ? Math.abs(Math.sin(t * 12)) * 26 : Math.abs(Math.sin(g.t * 2.2 * q.v + q.b)) * 4; if (q.no) q.no = Math.max(0, q.no - .016); g.shadow(q.x, q.y, q.s * .22); c.globalAlpha = ph === "found" && q.i !== who ? .45 : 1; g.spr("p" + String(q.i).padStart(2, "0"), q.x + (q.no ? Math.sin(q.no * 50) * 5 : 0), q.y + q.s * .1 - hop, 0, { h: q.s * 1.2, ay: 1, r: Math.sin(g.t * q.v + q.b) * .04 }); c.globalAlpha = 1; }
          if (ph === "found") { const q = crowd.find(z => z.i === who); c.strokeStyle = g.GOLD; c.lineWidth = 6; c.beginPath(); c.arc(q.x, q.y - q.s * .5, q.s * .66, 0, 7); c.stroke(); }
          const f = facts(PEOPLE[who]); g.card(12, g.top + 4, 366, 40 + f.length * 27, { r: 22 }); g.words("Lost! Last seen with", 195, g.top + 9, 340, 19, { w: 800, col: g.RED }); f.forEach((s, i) => { const col = Object.keys(CN).find(k => s.includes(" " + CN[k] + " ")), y = g.top + 37 + i * 27; if (col) { c.fillStyle = g.INK; c.beginPath(); c.arc(88, y + 12, 11, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(88, y + 12, 8, 0, 7); c.fill(); } g.words(s, 108, y, 250, 22, { align: "left", w: 800 }); });
        },
      };
    },
  });

  /* ---------- 28. Sneak In: move while he's asleep ---------- */
  Fair.add({
    id: "sneak", tv: true, name: "Sneak In", skill: "nerve", icon: "guard_sleep", bg: "fair", secs: 45, unit: "points", bot: [120, 330], music: "ff-sneak", poses: ["back", "bw"],
    how: ["Hold to tiptoe past the guard without a ticket.", "Let go when he stirs. If he sees you move, you're back to the start!"], art: ["guard_sleep", "guard_look", "guard_peek", "ticket"],
    make(g) {
      let p = 0, hold = false, st = "sleep", t = 0, dur = 2.2, caught = 0, trips = 0, won = 0, feet = 0, fake = false, zz = 0; const go = (s, d) => { st = s; t = 0; dur = d; };
      const pos = q => { const y = lerp(g.H - 92, g.by(470), Math.pow(q, .8)), s = lerp(1, .42, Math.pow(q, .8)); return { x: 195 + Math.sin(q * 5) * 14 * s, y, s }; };
      return {
        hold(id, on) { hold = on; }, down() { hold = true; }, up() { hold = false; }, tap() {},
        step(dt) {
          t += dt; zz += dt; const hard = clamp((g.t / 45 + trips * .25)); if (won) { won -= dt; if (won <= 0) { won = 0; p = 0; } } else if (caught) { caught -= dt; if (caught <= .6) p = lerp(p, 0, Math.min(1, dt * 9)); if (caught <= 0) { caught = 0; p = 0; go("sleep", 1.6); } }
          if (t > dur && !caught) { if (st === "sleep") { fake = g.rnd() < .3; go("stir", lerp(.75, .48, hard)); g.fx("ff-snort"); g.buzz(20); } else if (st === "stir") { if (fake) go("sleep", g.rf(.7, 1.7)); else { go("look", g.rf(.9, 1.9)); g.fx("ff-hey"); } } else go("sleep", lerp(g.rf(1.4, 3), g.rf(.8, 1.9), hard)); }
          if (hold && !won && !caught) { p += dt * .165; feet += dt; if (feet > .24) { feet = 0; g.fx("ff-tiptoe", { vol: .5, rate: .9 + Math.random() * .3 }); } if (st === "look" && t > .13) { caught = 1.7; g.fx("whistle"); g.voice(g.me.char, "aww"); g.shake(14); g.buzz([80, 40, 80]); g.flash("#e2342d", .45); g.float("Oi!", 195, g.by(360), "#fff", 64); hold = false; } if (p >= 1) { p = 1; won = 1.2; trips++; g.score = trips * 100; g.float("You're in!", 195, g.by(420), g.GOLD, 46); g.fx("right"); g.voice(g.me.char, "yay"); g.confetti(); } }
          if (!caught) g.score = Math.max(g.score, trips * 100 + (won ? 0 : Math.round(p * 100)));
        },
        draw(c) {
          const gy = g.by(556), gx = 96, look = st === "look" || caught; if (look) { c.save(); c.globalAlpha = .28; c.fillStyle = "#fff27a"; c.beginPath(); c.moveTo(gx + 10, gy - 118); c.lineTo(390, g.by(440)); c.lineTo(390, g.H); c.lineTo(110, g.H); c.fill(); c.restore(); }
          const me = pos(p), draw1 = () => { const bob = hold && !caught ? Math.abs(Math.sin(g.t * 13)) * 7 * me.s : 0, frz = st === "look" && !hold; g.who(g.me.char, caught ? "sad" : won ? "happy" : hold ? "bw" : "back", me.x + (hold ? 0 : frz ? Math.sin(g.t * 60) * .8 : 0), me.y - bob * .3, 165 * me.s, { still: frz, phase: hold && !caught && !won ? g.t * 2.1 : undefined }); }, draw2 = () => { g.shadow(gx, gy, 62, .3); const s = st === "sleep" && !caught ? 1 + Math.sin(g.t * 2.4) * .02 : 1; g.spr("guard_" + (look ? "look" : st === "stir" ? "peek" : "sleep"), gx + (st === "stir" ? Math.sin(g.t * 40) * 2 : 0), gy + 6, 0, { h: 196, ay: 1, sy: s, r: st === "sleep" && !caught ? -.05 + Math.sin(g.t * 1.2) * .02 : 0 }); };
          if (me.y < gy) { draw1(); draw2(); } else { draw2(); draw1(); } if (st === "sleep" && !caught) for (let i = 0; i < 3; i++) { const q = (zz * .5 + i / 3) % 1; c.globalAlpha = 1 - q; g.text("z", gx + 46 + q * 34, gy - 178 - q * 60, 20 + q * 16); c.globalAlpha = 1; } if (st === "stir") g.text("?", gx + 60, gy - 200, 54, { col: g.GOLD }); if (look && !caught) g.text("!", gx + 60, gy - 200, 60, { col: g.RED });
          g.card(300, g.by(380), 26, g.by(600) - g.by(380), { r: 13, lw: 3 }); const L = g.by(600) - g.by(380) - 10; c.fillStyle = g.GREEN; g.rr(305, g.by(600) - 5 - Math.max(16, L * p), 16, Math.max(16, L * p), 8); c.fill(); g.spr("ticket", 313, g.by(380) - 20, 54);
          g.button("go", 60, g.H - 78, 270, 56, caught ? "Caught!" : "Hold to tiptoe", { col: g.BLUE, off: !!caught, size: 24 });
        },
      };
    },
  });

  /* ---------- 29. Toffee Apple Snatch: only you, or nobody ---------- */
  Fair.add({
    id: "snatch", tv: true, most: 130, name: "Toffee Apple Snatch", skill: "bluffing", icon: "apple_red", bg: "stallbg", secs: 0, unit: "points", group: true, fits: [3, 6], music: "ff-silly", noScore: true,
    how: ["Everyone secretly grabs an apple. Bigger numbers score more.", "If two of you grab the same one, nobody gets it!"], art: ["apple_red", "apple_green", "apple_pink", "apple_yellow", "apple_blue", "apple_purple"],
    make(g) {
      const n = g.players.length, V = [1, 2, 3, 5, 8, 10].slice(-Math.min(6, Math.max(4, n + 1))), COL = ["green", "blue", "yellow", "pink", "purple", "red"].slice(-V.length), pts = Array(n).fill(0), ROUNDS = 7; let r = 0, ph = "", t = 0, mine = -1, acts = null, prev = Array(n).fill(-1);
      const next = () => { ph = "pick"; t = 0; mine = -1; acts = null; }, A = i => { const k = V.length, cols = 3, rw = Math.floor(i / cols), inRow = Math.min(cols, k - rw * cols); return { x: 195 + (i % cols - (inRow - 1) / 2) * 116, y: g.by(rw ? 610 : 470) }; };
      const bot = (p, i) => { const w = V.map((v, k) => Math.pow(v, .75) * (k === prev[i] ? .5 : 1)); let q = g.rnd() * w.reduce((a, b) => a + b, 0); return w.findIndex(x => (q -= x) <= 0); };
      function choose(i) { if (ph !== "pick") return; mine = i; ph = "wait"; g.clock(null); g.fx("tap"); g.table(i, bot, all => { acts = all.map(a => a < 0 ? 0 : a); prev = acts; ph = "grab"; t = 0; g.fx("whoosh"); }); }
      return {
        start: next, tap(id) { choose(+id); },
        step(dt) { t += dt; if (ph === "pick") { g.clock(8 - t, 8); if (t > 8) choose(g.ri(0, V.length - 1)); } else if (ph === "grab" && t > 1) { ph = "tell"; t = 0; V.forEach((v, k) => { const by = acts.map((a, i) => a === k ? i : -1).filter(i => i >= 0), a = A(k); if (by.length === 1) { pts[by[0]] += v; g.float("+" + v, a.x, a.y - 130, by[0] ? "#fff" : g.GOLD, 34); g.burst(a.x, a.y - 60, [g.GOLD, "#fff"], 12); g.after(by[0] * .12, () => g.voice(g.players[by[0]].char, "yay", { vol: by[0] ? .5 : 1 })); } else if (by.length > 1) { g.float("Clash!", a.x, a.y - 130, "#ffb0a8", 30); if (by.includes(0)) { g.shake(9); g.buzz(70); g.voice(g.me.char, "aww"); } } }); const c0 = acts.filter(a => a === acts[0]).length > 1; g.fx(c0 ? "ff-crash" : "right"); } else if (ph === "tell" && t > 2.3) { if (++r >= ROUNDS) { r = ROUNDS - 1; ph = "end"; g.scores = pts.slice(); g.score = pts[0]; g.finish(); } else next(); } },
        watch(c) {
          const { l, r: R } = g.watch, N = V.length, gap = Math.min(200, (R - l - 30) / N), y = 420, cw = Math.min(170, gap * .92); c.fillStyle = "#b9743a"; g.rr(195 - gap * N / 2, y - 6, gap * N, 20, 8); c.fill();
          V.forEach((v, k) => {
            const x = 195 + (k - (N - 1) / 2) * gap, by = acts ? acts.map((q, i) => q === k ? i : -1).filter(i => i >= 0).sort((a, b) => g.seatOf(a) - g.seatOf(b)) : [], done = ph === "tell" || ph === "end", won = done && by.length === 1, clash = done && by.length > 1, up = won ? g.ease.out(t * 3) * 34 : 0;
            g.shadow(x, y - 2, cw * .42); g.spr("apple_" + COL[k], x + (clash ? Math.sin(t * 40) * 8 * clamp(1 - t) : 0), y + 2 - up, cw * .9, { ay: 1, r: clash ? clamp(t * 3) * .3 : 0, a: clash ? 1 - clamp(t - .6) * .6 : 1 }); g.text(v, x, y - cw * .4 - up, 62);
            by.forEach((i, m) => { const q = done ? 1 : g.ease.back(clamp(t * 2.4 - g.seatOf(i) * .3)), d = Math.min(74, (gap - 40) / Math.max(1, by.length - 1)); if (q > 0) g.who(g.players[i].char, won ? "happy" : clash ? "sad" : "idle", x + (m - (by.length - 1) / 2) * d, 610 + (m % 2) * 14, 150 * Math.min(1.1, q), { key: "g" + i }); });
            if (won) g.text("+" + v, x, 176, 44, { col: g.GOLD }); else if (clash) g.text("Clash!", x, 176, 34, { col: "#ffb0a8", max: gap - 6 });
          });
          g.text(ph === "pick" || ph === "wait" ? "Who's grabbing which apple?" : ph === "grab" ? "Grab!" : "Only one each, or nobody gets it!", 195, 92, 36, { max: R - l - 60 }); g.tally(pts, 634); if (ph === "pick" || ph === "wait") g.text(`Go ${r + 1} of ${ROUNDS}`, 195, 138, 22);
        },
        draw(c) {
          c.fillStyle = "#b9743a"; g.rr(16, g.by(470) - 4, 358, 14, 6); c.fill(); V.forEach((v, k) => { const a = A(k), by = acts ? acts.map((q, i) => q === k ? i : -1).filter(i => i >= 0) : [], won = ph === "tell" && by.length === 1, clash = ph === "tell" && by.length > 1, taken = won ? g.ease.out(t * 3) : 0; g.shadow(a.x, a.y - 2, 38); g.spr("apple_" + COL[k], a.x + (clash ? Math.sin(t * 40) * 6 * clamp(1 - t) : 0), a.y + 2 - taken * 26, 86, { ay: 1, r: clash ? clamp(t * 3) * .3 : 0, a: clash ? 1 - clamp(t - .6) * .7 : 1 }); g.text(v, a.x, a.y - 36 - taken * 26, 38); if (mine === k && ph !== "tell") { c.strokeStyle = "#7dff8a"; c.lineWidth = 6; c.beginPath(); c.arc(a.x, a.y - 44, 52, 0, 7); c.stroke(); } if (ph === "pick") g.hit(String(k), a.x - 56, a.y - 130, 112, 138);
            if (acts && (ph === "grab" || ph === "tell")) by.forEach((i, m) => { const q = g.ease.back(clamp(t * 2.4 - i * .3) + (ph === "tell" ? 1 : 0)), x = a.x + (m - (by.length - 1) / 2) * 36; if (q > 0) g.spr(`c-${g.players[i].char}-${won ? "happy" : clash ? "sad" : "idle"}`, x, a.y + 34, 0, { h: 66 * Math.min(1.1, q), ay: 1 }); }); });
          const w = 366 / n; g.card(12, g.H - 66, 366, 56, { r: 20 }); g.players.forEach((p, i) => { const x = 12 + w * (i + .5); g.spr(`c-${p.char}-idle`, x - (n > 4 ? 15 : 22), g.H - 38, 0, { h: n > 4 ? 42 : 56 }); g.words(pts[i], x + (n > 4 ? 14 : 18), g.H - 54 + (n > 4 ? 3 : 0), 50, n > 4 ? 20 : 25, { w: 800, col: i ? g.INK : g.RED }); }); if (ph === "pick" || ph === "wait") { g.card(40, g.top + 6, 310, 46); g.words(ph === "pick" ? "Grab one!" : "Waiting for the others…", 195, g.top + 15, 300, 22, { w: 800 }); } g.text(`Go ${r + 1} of ${ROUNDS}`, 195, g.top + 76, 18);
        },
      };
    },
  });

  /* ---------- 30. Hide and Shriek: one seeker, everyone else hides ---------- */
  Fair.add({
    id: "hide", tv: true, most: 190, name: "Hide and Shriek", skill: "one v all", icon: "ghost", bg: "ghostbg", secs: 0, unit: "points", group: true, fits: [3, 6], music: "ff-sneak", noScore: true,
    how: ["Hide in a ghost train car. One of you is the seeker, who opens three.", "Take it in turns. Stay hidden for 2 points, find someone for 2."], art: ["gcar_shut", "gcar_open", "ghost"],
    make(g) {
      const n = g.players.length, N = 6, pts = Array(n).fill(0), turns = g.shuffle(g.players.map((_, i) => i)).map(g.fromSeat); if (!g.real && turns[0] === 0 && n > 1) { [turns[0], turns[1]] = [turns[1], turns[0]]; } let r = 0, ph = "", t = 0, hid = null, opened = [], found = [], mine = -1, tries = 0, note = "", bag = [], early = -1; const OPEN = 3, seek = () => turns[r], past = Array(n).fill(-1);
      const next = () => { ph = "hide"; t = 0; hid = null; opened = []; found = []; mine = -1; tries = 0; note = ""; early = -1; bag = g.shuffle([0, 1, 2, 3, 4, 5]); if (!seek()) hideAll(-1); }, box = i => g.watch ? { x: 195 + (i - 2.5) * Math.min(200, (g.watch.r - g.watch.l) / 6), y: 575 } : ({ x: 73 + (i % 3) * 122, y: Math.max(g.by(i < 3 ? 412 : 612), g.top + (i < 3 ? 214 : 372)) });
      const bot = (p, i) => i === seek() ? -1 : g.pick([0, 1, 2, 3, 4, 5].filter(k => k !== past[i]));
      function hideAll(m) { mine = m; ph = "wait"; g.clock(null); g.table(m, bot, all => { hid = all; hid.forEach((q, i) => past[i] = q); hunt(); g.fx("door-creak"); }, 1); }
      // Each door is one choice from the seeker; everyone else just says they are watching.
      const guess = (p, i) => i === seek() ? bag.find(q => !opened.includes(q)) : -1;
      // The seeker can tap a door while the last one is still being looked at, or before everybody has hidden: it opens as soon as it can.
      const soon = () => !seek() && (ph === "wait" || ph === "peek" && tries < OPEN);
      function hunt() { ph = "seek"; t = 0; const k = early; early = -1; if (!seek() && k >= 0 && !opened.includes(k)) return look(k); if (seek()) g.table(-1, guess, all => open(all[seek()]), 1.1); }
      function look(k) { if (ph !== "seek" || seek() || opened.includes(k)) return; ph = "sent"; g.clock(null); g.fx("tap"); g.table(k, guess, all => open(all[0]), .05); }
      function open(k) { if (opened.includes(k)) return; opened.push(k); tries++; t = 0; ph = "peek"; g.fx("ff-door"); const who = hid.map((q, i) => q === k ? i : -1).filter(i => i >= 0); g.after(.35, () => { const b = box(k); if (who.length) { who.forEach(i => { found.push(i); pts[seek()] += 2; g.voice(g.players[i].char, "aww"); }); g.fx("scream"); g.shake(12); g.buzz(90); g.burst(b.x, b.y - 80, ["#fff", g.GOLD, g.PURPLE], 24); g.float(who.includes(0) && !g.watch ? "Found you!" : "Found!", b.x, b.y - 150, seek() ? "#ffb0a8" : g.GOLD); } else { g.fx("ff-boo"); g.float("Boo!", b.x, b.y - 150, "#fff", 36); } }); }
      return {
        start: next, tap(id) { const k = +id; if (ph === "hide") { g.fx("ff-door"); hideAll(k); } else if (soon()) { early = k; g.fx("tap"); } else look(k); },
        step(dt) {
          t += dt; if (ph === "hide") { g.clock(8 - t, 8); if (t > 8) hideAll(Math.floor(Math.random() * 6)); } else if (ph === "seek") { if (!seek()) { g.clock(7 - t, 7); if (t > 7) look(bag.find(q => !opened.includes(q))); } }
          else if (ph === "peek" && t > 1.2) { g.clock(null); if (tries >= OPEN || found.length >= n - 1) { ph = "tell"; t = 0; hid.forEach((q, i) => { if (q >= 0 && !found.includes(i)) { pts[i] += 2; const b = box(q); g.float("Safe! +2", b.x, b.y - 96, "#c9ffc4", 20); g.after(i * .15, () => g.voice(g.players[i].char, "yay", { vol: .6 })); } }); } else hunt(); }
          else if (ph === "tell" && t > 2.4) { if (++r >= n) { r = n - 1; ph = "end"; g.scores = pts.slice(); g.score = pts[0]; g.finish(); } else next(); }
        },
        draw(c) {
          const wide = g.watch, S = g.players[seek()], meS = !seek() && !wide, K = wide ? Math.min(200, (wide.r - wide.l) / 6) / 122 : 1; for (let i = 0; i < N; i++) {
            const b = box(i), op = opened.includes(i), last = opened[opened.length - 1] === i, show = op && (!last || ph !== "peek" || t > .3), tell = ph === "tell" || ph === "end", w = 112 * K, who = hid ? hid.map((q, k) => q === i ? k : -1).filter(k => k >= 0) : []; g.shadow(b.x, b.y, 50, .4); const wig = (ph === "wait" || ph === "seek" || ph === "sent") && !op ? Math.sin(g.t * 9 + i * 2) * .008 : 0; g.spr(show || tell ? "gcar_open" : "gcar_shut", b.x, b.y + 6, w, { ay: 1, r: wig + (op && last && ph === "peek" && t < .3 ? Math.sin(t * 60) * .04 : 0) });
            if (show || tell) { if (who.length) who.forEach((k, m) => g.spr(`c-${g.players[k].char}-${found.includes(k) ? "sad" : "happy"}`, b.x + (m - (who.length - 1) / 2) * 30 * K, b.y - 52 * K, 0, { h: 80 * K, ay: 1 })); else if (op) { const q = g.ease.back(clamp((last && ph === "peek" ? t - .3 : 1) * 4)); g.spr("ghost", b.x, b.y - 50 * K, 0, { h: 74 * q * K, ay: 1 }); } }
            else if (wide) continue; else if (early === i) g.flag(g.me, b.x, b.y - 128, { label: "Next" });
            else if (mine === i && ph !== "hide") { g.flag(g.me, b.x, b.y - 128); } if ((ph === "hide" && !meS) || ((ph === "seek" || soon()) && meS && !op)) g.hit(String(i), b.x - 58, b.y - 130, 116, 140);
          }
          if (wide) { // the seeker prowls along the cars, stopping at whichever they've opened
            const at = ph === "peek" || ph === "seek" && opened.length ? box(opened[opened.length - 1]).x : 195 + Math.sin(g.t * .8) * 260; this.sx = this.sx == null ? at : this.sx + (at - this.sx) * .07; g.who(S.char, ph === "tell" ? (found.length ? "happy" : "sad") : "idle", this.sx, 678, 150, { key: "seeker" });
            g.text(ph === "hide" || ph === "wait" ? `${S.name} is seeking. Everybody hide!` : ph === "tell" ? "Everybody out!" : `${S.name} is looking\u2026`, 195, 92, 38, { max: wide.r - wide.l - 60 }); g.tally(pts, 128, seek()); return;
          }
          g.card(12, g.top + 4, 366, 58, { r: 22, col: meS ? g.GOLD : g.CREAM }); g.spr(`c-${S.char}-idle`, 46, g.top + 34, 0, { h: 66 }); g.words(ph === "hide" ? `${S.name} is seeking. Tap a car to hide in!` : ph === "wait" ? (meS ? "You're the seeker. They're hiding…" : "Shh…") : ph === "tell" ? "Everybody out!" : meS ? `You're seeking! Open ${OPEN - tries} more` : `${S.name} is looking…`, 224, g.top + 33, 280, 20, { w: 800, mid: 1 });
          const w = 366 / n; g.card(12, g.H - 64, 366, 54, { r: 20 }); g.players.forEach((p, i) => { const x = 12 + w * (i + .5); g.spr(`c-${p.char}-idle`, x - (n > 4 ? 15 : 22), g.H - 37, 0, { h: n > 4 ? 42 : 54 }); g.words(pts[i], x + (n > 4 ? 14 : 18), g.H - 53 + (n > 4 ? 3 : 0), 50, n > 4 ? 20 : 25, { w: 800, col: i ? g.INK : g.RED }); });
        },
      };
    },
  });
})();
