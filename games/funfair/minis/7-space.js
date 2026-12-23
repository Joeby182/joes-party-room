/* The Galaxy map's mini-games: funfair games in space clothes, then Asteroid Dodge, Moon Bounce, Milk the Space Cow, Planet Hop, Star Signs, Slime Blaster.
 * Loaded after the other minis. Pictures: tools/galaxy-art/gprops.py. */
(function () {
  "use strict";
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- the funfair games that come along ---------- */
  // What a skin changes: name, how, icon, bg and pictures are plain data (see Fair.dress). The rest is for things a game draws or says itself:
  // say: other words for the ones it writes. fx: other noises. cols: other colours for the ones it paints with.
  const UFOS = { bob_yellow: "x-ufo_yellow", bob_pink: "x-ufo_pink", bob_blue: "x-ufo_blue", bob_green: "x-ufo_green", bob_gold: "x-ufo_gold" };
  function skin(id, { say = {}, fx = {}, cols, ...rest }) {
    if (!Object.keys(say).length && !Object.keys(fx).length && !cols) return rest;
    return Object.assign(rest, { make(g) {
      const W = g.words, T = g.text, X = g.fx, word = s => say[s] || s; g.words = (s, ...a) => W(word(s), ...a); g.text = (s, ...a) => T(word(s), ...a); g.fx = (n, o) => X(fx[n] || n, o);
      const L = Fair.byId[id].plain.make(g); if (cols) for (const k of ["draw", "watch"]) { const d = L[k]; if (d) L[k] = function (c) { repaint(c, cols, () => d.call(L, c)); }; } return L; // watch: the TV's wide picture
    } });
  }
  // While fn draws, some colours come out as others.
  function repaint(c, cols, fn) {
    const P = CanvasRenderingContext2D.prototype, set = {}; ["fillStyle", "strokeStyle"].forEach(k => { set[k] = Object.getOwnPropertyDescriptor(P, k); Object.defineProperty(c, k, { configurable: true, get() { return set[k].get.call(c); }, set(v) { set[k].set.call(c, cols[v] || v); } }); });
    c.createLinearGradient = (...a) => { const q = P.createLinearGradient.apply(c, a), add = q.addColorStop.bind(q); q.addColorStop = (at, v) => add(at, cols[v] || v); return q; };
    try { fn(); } finally { delete c.fillStyle; delete c.strokeStyle; delete c.createLinearGradient; }
  }
  Fair.skins.space = {
    ducks: skin("ducks", { name: "Hook a UFO", icon: "x-ufo_yellow", bg: "xpool", pics: UFOS, fx: { "ch-duck-yay": "ch-alien-yay" }, how: ["Slide your finger to move the hook.", "Hold it over a UFO's ring to lift it out of the slime. Gold ones are worth the most."], cols: { "rgba(255,255,255,.35)": "rgba(220,255,190,.55)" } }),
    rats: skin("rats", { name: "Splat the Alien", icon: "x-alienfall", bg: "xship", pics: { ratfall: "x-alienfall", ratsplat: "x-aliensplat", catfall: "x-spacecat" }, fx: { "ch-rat-aww": "ch-alien-aww", "ff-splat": "sp-slime" }, how: ["Tap a pipe as the alien drops out of it.", "Don't splat the space cats!"], cols: { "rgba(90,50,20,.13)": "rgba(20,8,70,.32)" } }),
    coconuts: skin("coconuts", { name: "Meteor Shy", icon: "x-meteor", bg: "xmoon", pics: { coco_nut: "x-meteor", coco_gold: "x-meteor_gold", coco_half: "x-meteor_half", woodball: "x-moonball" }, how: ["Flick up to throw a moon.", "Flick harder to throw further. The far meteors score more."], cols: { "#cfeaff": "#45309e", "#a8d8ff": "#38268a", "#e2342d": "#19c3d9", "#c98a4b": "#ffc42e" } }),
    dodgems: { name: "Bumper Saucers", icon: "x-saucer_red", bg: "xrink", pics: { ...UFOS, dodgem_red: "x-saucer_red", dodgem_blue: "x-saucer_blue", dodgem_green: "x-saucer_green", coco_nut: "x-meteor", tent_red: "x-mother", carousel: "x-star", pigeon: "x-slime_pink", bell: "x-peak", apple_red: "x-p_pink", cone: "x-p_ring", balloon_blue: "x-p_blue", pie: "x-moonball", ghost: "x-pip", tea_pink: "x-cow_ok" }, how: ["You and your partner pick a picture. No talking!", "Match each other and you ram the other saucers."] },
    cannon: skin("cannon", { name: "Moon Shot", bg: "xmoon", pics: { paddling: "x-crater", tent_blue: "x-peak" }, how: ["Drag up and down to aim the cannon.", "Hold Fire to build power, then let go. Land in the slime crater! Four shots."], cols: { "rgba(214,240,255,.6)": "rgba(70,40,150,.42)", "#8ddc63": "#cdb8ff", "#4fae3d": "#8a68dc", "rgba(255,250,214,.85)": "rgba(190,255,205,.6)", "rgba(29,42,107,0.22)": "rgba(255,255,255,.4)", "rgba(29,42,107,0.5)": "rgba(255,255,255,.85)" } }),
    tug: { name: "Tug of Moon", icon: "c-alien-pull", bg: "xmoon", pics: { woodball: "x-moonball" }, how: ["Tap left and right in turn, as the moon swings to each side.", "Steady rhythm beats mad tapping!"] },
    wire: { name: "Buzz Wire in Space", bg: "xtable" },
    cups: skin("cups", { name: "Find the Alien", icon: "x-pod", bg: "xship", pics: { cup_red: "x-pod", bob_yellow: "x-pip" }, fx: { "ch-duck-yay": "ch-alien-yay" }, how: ["Watch which pod the alien goes under.", "Keep your eye on it while they shuffle. Six goes, getting quicker."], say: { "Watch the duck…": "Watch the alien…", "Where's the duck?": "Where's the alien?" } }),
    quickduck: skin("quickduck", { name: "Quick, a UFO!", icon: "x-ufo_gold", bg: "xship", pics: { ...UFOS, pigeon: "x-slime_green", coco_nut: "x-meteor", pz_boot: "x-star" }, how: ["Tap the moment the golden UFO pops up. It's the one with the crown!", "Fastest scores most. Tap for anything else and you lose a point."], say: { "Wait for the golden duck…": "Wait for the golden UFO…", "Quack! Tap it!": "There it is! Tap it!" }, cols: { "#8a5228": "#4a2fa8", "#c98a4b": "#b19cfa" } }),
    tightrope: { name: "Spacewalk", bg: "xspace", pics: { pigeon: "x-ufo_green" }, how: ["Hold the left or right side to lean that way.", "Stay upright to walk faster. Watch out for UFOs landing on your pole!"] },
    fullhouse: { name: "Full Saucer", icon: "x-mother", bg: "xmoon", pics: { tent_blue: "x-mother" }, how: ["Watch who gets on the saucer, and who gets off.", "Then say how many are still inside. It gets quicker!"] },
    passpump: { bg: "xship", icon: "egg_0", how: ["One giant alien egg, and you all take turns. Give it 1, 2 or 3 pumps.", "Whoever bursts it is out. Last one standing wins!"] }, // it has a space look of its own (LOOKS in 6-pass-the-pump.js)
  };

  // Stars streaming past, for games that are on the move.
  function stream(g, c, seen, v) { c.fillStyle = "#fff"; for (let i = 0; i < 26; i++) { const q = .35 + (i * 37 % 10) / 14, y = ((i * 137.5 + seen * q * v) % (g.H + 40)) - 20; c.globalAlpha = q * .55; c.beginPath(); c.roundRect(i * 97.3 % 390, y, 2 + q * 2, 2 + q * v * 9, 2); c.fill(); } c.globalAlpha = 1; }

  /* ---------- S1. Asteroid Dodge: fly through the rocks ---------- */
  Fair.add({
    id: "asteroids", only: "space", tv: true, name: "Asteroid Dodge", skill: "dodging", icon: "x-rock1", bg: "xsky", secs: 35, unit: "points", duel: true, bot: [150, 400], music: "ff-chase",
    how: ["Slide your finger to steer.", "Grab the stars and dodge the rocks. It gets faster!"], art: ["x-rock1", "x-rock2", "x-star", "x-saucer_red"],
    make(g) {
      const things = []; let x = 195, tx = 195, grab = null, seen = 0, hurt = 0, safe = 0, row = 0, streak = 0, lean = 0; const Y = () => g.H - 132, speed = () => 230 + 330 * clamp(g.t / 32);
      // There is always a way through. lane is the path down the middle of the gap, a point for each row of rocks (at: how far along), never sideways faster than
      // a finger can follow. A rock only goes where it will be clear of that path when it gets to the saucer, sliding or not. The stars show the way.
      const lane = [{ at: 80, x: 195 }], FOLLOW = 210, ROOM = 20;
      function plan() { const l = lane[lane.length - 1], gap = lerp(175, 150, clamp(g.t / 30)), far = Math.min(130, FOLLOW * gap / speed()); lane.push({ at: l.at + gap, x: clamp(l.x + g.rf(-far, far), 60, 330) }); }
      function path(at) { let i = lane.findIndex(l => l.at >= at); if (i < 0) i = lane.length - 1; const b = lane[i], a = lane[i - 1] || b; return lerp(a.x, b.x, clamp((at - a.at) / (b.at - a.at || 1))); }
      const clear = (x, at, s) => { for (let d = -130; d <= 130; d += 10) if (Math.hypot(path(at + d) - x, d * 1.15) < s * .43 + 27 + ROOM) return false; return true; };
      const until = far => { let s = 0; for (let t = g.t; far > 0; t += .05, s += .05) far -= (230 + 330 * clamp(t / 32)) * .05; return s; }; // seconds to come that far
      function spawn() {
        row++; const hard = clamp(g.t / 28), at = lane[row].at; while (lane.length < row + 4) plan();
        for (let i = 0; i < 3 && (i < 1 || g.t > i * 11 - 6); i++) { let q, y, tries = 0; const s = g.rf(62, 92 + 24 * hard); do { q = g.rf(20, 370); y = g.rf(0, 90); } while (!clear(q, at + y, s) && ++tries < 30); if (tries >= 30) continue; const vx = g.t > 10 ? g.rf(-26, 26) : 0; things.push({ rock: g.pick(["x-rock1", "x-rock2"]), x: q - vx * until(Y() + 66 + y), y: seen - at - y, s, r: g.rf(0, 6), w: g.rf(-1.6, 1.6), vx }); }
        if (row % 2) for (let i = 0; i < 3; i++) things.push({ x: path(at + i * 46), y: seen - at - i * 46, s: 42, r: 0, w: 0, vx: 0, i: row + i });
      }
      plan(); plan();
      return {
        down(p) { grab = { x: p.x, t: tx }; }, move(p) { if (grab) tx = clamp(grab.t + (p.x - grab.x) * 1.35, 40, 350); }, up() { grab = null; },
        step(dt) {
          const v = speed(); seen += dt * v; while (lane[row + 1].at <= seen + 80) spawn(); hurt = Math.max(0, hurt - dt); safe = Math.max(0, safe - dt);
          const was = x; if (!hurt) x = lerp(x, tx, 1 - Math.pow(.0000004, dt)); else tx = x; lean = lerp(lean, clamp((x - was) / Math.max(dt, .001) / 1100, -.35, .35), 1 - Math.pow(.001, dt)); const y = Y() - 14;
          for (const q of things) { q.y += v * dt; q.x += q.vx * dt; q.r += q.w * dt; const d = Math.hypot(q.x - x, (q.y - y) * 1.15); if (q.y > g.H + 80) { q.gone = 1; if (!q.rock) streak = 0; continue; }
            if (!q.rock) { if (d < 52) { q.gone = 1; streak++; g.add(5, q.x, q.y - 26, g.GOLD); g.fx("coin", { rate: .9 + Math.min(10, streak) * .05 }); g.burst(q.x, q.y, [g.GOLD, "#fff"], 7, { v: 150 }); } }
            else if (!safe && d < q.s * .43 + 27) { q.gone = 1; hurt = .75; safe = 2; streak = 0; g.add(-10, x, y - 60); g.fx("ff-crash"); g.voice(g.me.char, "aww"); g.shake(16); g.buzz([60, 30, 60]); g.burst(q.x, q.y, ["#c2793f", "#8f6fc8", "#fff"], 26, { v: 320, r: 7 }); } }
          for (let i = things.length - 1; i >= 0; i--) if (things[i].gone) things.splice(i, 1);
        },
        draw(c) {
          stream(g, c, seen, 1 + .6 * clamp(g.t / 30)); for (const q of things) if (!q.rock) { const s = q.s * (1 + .08 * Math.sin(g.t * 6 + q.i)); c.fillStyle = "rgba(255,230,120,.28)"; c.beginPath(); c.arc(q.x, q.y, s * .72, 0, 7); c.fill(); g.spr("x-star", q.x, q.y, s, { r: Math.sin(g.t * 3 + q.i) * .16 }); } for (const q of things) if (q.rock) g.spr(q.rock, q.x, q.y, q.s, { r: q.r });
          const y = Y(), spin = hurt ? (1 - hurt / .75) * 6.283 : lean, a = safe && !hurt && Math.sin(g.t * 26) > 0 ? .45 : 1; c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(spin);
          for (let i = 0; i < 9; i++) { const q = (i / 9 + g.t * 3) % 1; c.globalAlpha = a * (1 - q) * .8; c.fillStyle = q < .35 ? "#fff3b0" : q < .65 ? "#ffb52e" : "#ff5fb0"; c.beginPath(); c.arc(Math.sin(i * 2.1) * 12, 32 + q * 60, 13 * (1 - q * .7), 0, 7); c.fill(); } c.globalAlpha = a; g.spr("x-saucer_red", 0, 2, 126, { ay: .66 });
          g.who(g.me.char, hurt ? "sad" : g.score > 0 && streak > 2 ? "happy" : "idle", 0, 12, 92, { shadow: 0, ride: 1 }); c.beginPath(); c.rect(-90, 1, 180, 90); c.clip(); g.spr("x-saucer_red", 0, 2, 126, { ay: .66 }); c.restore();
          if (g.t < 3) g.text("Slide to steer", 195, y - 150, 26);
        },
      };
    },
  });

  /* ---------- S2. Moon Bounce: hop up the moons ---------- */
  Fair.add({
    id: "moonbounce", only: "space", tv: true, name: "Moon Bounce", skill: "jumping", icon: "x-plat_boing", bg: "xsky", secs: 38, unit: "metres", duel: true, bot: [45, 140], music: "ff-silly",
    how: ["You bounce by yourself. Slide your finger to steer.", "Mushrooms fling you. Cracked moons fall apart!"], art: ["x-plat", "x-plat_weak", "x-plat_boing", "x-star"],
    make(g) {
      const GR = 760, JUMP = 640, plats = [], stars = []; let x = 195, y = 0, vy = JUMP, tx = 195, grab = null, cam = 0, top = 0, made = 0, best = 0, lost = 0, squash = 0, dir = 1, n = 0; // y goes up
      const sy = v => g.H - 150 - (v - cam);
      function more() { while (made < cam + g.H + 200) { n++; const hard = clamp(made / 4200), gap = n < 4 ? 85 : g.rf(lerp(95, 140, hard), lerp(130, 185, hard)), last = plats[plats.length - 1]; made += gap; const px = clamp((last ? last.x : 195) + g.rf(60, 190) * g.pick([-1, 1]), 52, 338), k = n < 5 ? "" : g.rnd() < .13 ? "_boing" : g.rnd() < .12 + hard * .3 && (!last || last.k !== "_weak") ? "_weak" : ""; plats.push({ x: px, x0: px, y: made, y0: made, k, w: lerp(104, 78, hard), m: n > 14 && g.rnd() < .35 * hard + .08 ? g.rf(30, 70) : 0, b: g.rf(0, 6), hit: 0 }); if (g.rnd() < .22) stars.push({ x: clamp(px + g.rf(-70, 70), 30, 360), y: made + g.rf(60, 100) }); } while (plats.length && plats[0].y < cam - 260 && !plats[0].gone) plats.shift(); while (stars.length && stars[0].y < cam - 260) stars.shift(); }
      plats.push({ x: 195, x0: 195, y: 0, k: "", w: 150, m: 0, b: 0, hit: 0 }); more();
      return {
        down(p) { grab = { x: p.x, t: tx }; }, move(p) { if (grab) tx = clamp(grab.t + (p.x - grab.x) * 1.5, 24, 366); }, up() { grab = null; },
        step(dt) {
          if (lost) { lost -= dt; if (lost <= 0) { lost = 0; const p = plats.filter(q => !q.gone && q.k !== "_weak" && q.y > cam - 40).sort((a, b) => a.y - b.y)[0] || plats[plats.length - 1]; x = tx = p.x; y = p.y + 130; vy = 0; grab = null; g.fx("pop"); } return; }
          squash = Math.max(0, squash - dt * 5); const was = y, ox = x; x = lerp(x, tx, 1 - Math.pow(.00001, dt)); if (Math.abs(x - ox) > .6) dir = x > ox ? 1 : -1; vy -= GR * dt; y += vy * dt;
          for (const p of plats) { p.x = clamp(p.x0 + (p.m ? Math.sin(g.t * 1.1 + p.b) * p.m : 0), 46, 344); p.hit = Math.max(0, p.hit - dt * 3); if (p.gone > 2.4) { p.gone = p.fall = 0; p.y = p.y0; p.hit = 1; } /* a fallen moon is back in a moment, or whoever slipped down below it could never get up again */ if (p.gone) { p.gone += dt; p.fall = (p.fall || 0) + 700 * dt; p.y -= p.fall * dt; continue; }
            if (vy < 0 && was >= p.y && y <= p.y && Math.abs(x - p.x) < p.w * .5 + 14) { const big = p.k === "_boing"; y = p.y; vy = big ? 1050 : JUMP; p.hit = 1; squash = 1; g.fx("sp-boing", { rate: big ? .8 : 1.15, vol: big ? 1 : .6 }); g.buzz(big ? 40 : 12); if (big) { g.voice(g.me.char, "yay", { vol: .6 }); g.burst(p.x, sy(p.y), ["#ff4f8f", "#fff"], 16, { v: 260 }); } if (p.k === "_weak") { p.gone = .001; g.fx("ff-crunch", { vol: .7 }); g.burst(p.x, sy(p.y), ["#c4b4f0", "#8f6fc8"], 14); } break; } }
          for (let i = stars.length - 1; i >= 0; i--) if (Math.hypot(stars[i].x - x, stars[i].y - y - 45) < 52) { best += 3; g.float("+3", stars[i].x, sy(stars[i].y) - 20, g.GOLD); g.fx("coin"); g.burst(stars[i].x, sy(stars[i].y), [g.GOLD, "#fff"], 9); stars.splice(i, 1); }
          if (y > top) { top = y; } g.score = Math.round(top / 45) + best; const want = Math.max(cam, y - (g.H - 150) * .42); cam = lerp(cam, want, 1 - Math.pow(.002, dt)); more();
          if (sy(y) > g.H + 90) { lost = 1.1; g.fx("slide-whistle", { rate: .7 }); g.voice(g.me.char, "aww"); g.buzz(100); }
        },
        draw(c) {
          stream(g, c, cam, .7); for (const p of plats) if (sy(p.y) < g.H + 80 && sy(p.y) > -60) g.spr("x-plat" + p.k, p.x, sy(p.y) + 4 + p.hit * 7, p.w, { ay: p.k === "_boing" ? .16 : .14, a: p.gone ? Math.max(0, 1 - p.gone * 1.4) : 1, r: p.gone ? p.gone * .5 : 0, sy: 1 - p.hit * .16 });
          for (const s of stars) g.spr("x-star", s.x, sy(s.y), 40, { r: Math.sin(g.t * 3 + s.x) * .18 });
          if (!lost) g.who(g.me.char, vy > 60 ? "happy" : "idle", x, sy(y), 92, { shadow: 0, still: 1, fx: dir < 0, sy: 1 - squash * .18 + clamp(Math.abs(vy) / 9000), sx: 1 + squash * .12, r: clamp((tx - x) / 700, -.2, .2) }); else g.text("Up you come!", 195, g.H * .5, 34);
          if (g.t < 3) g.text("Slide to steer", 195, g.H - 46, 24);
        },
      };
    },
  });

  /* ---------- S3. Milk the Space Cow: left, right, left, right... and stop when she's had enough ---------- */
  Fair.add({
    id: "spacecow", only: "space", tv: true, name: "Milk the Space Cow", skill: "rhythm", icon: "x-cow_ok", bg: "xmoon", secs: 35, unit: "points", duel: true, bot: [90, 235], music: "ff-silly",
    how: ["Tap left and right in turn to milk her.", "Hands off when she gets cross, or she'll kick the bucket!"], art: ["x-cow_ok", "x-cow_cross", "x-teat", "bucket"],
    make(g) {
      const FULL = 16; let bank = 0, fill = 0, last = 0, sq = [0, 0], mood = "ok", mt = 0, till = 3.5, kick = 0, jets = [], gap = 0, say = null, st = 0, full = 0, gone = 0; const tell = (s, col) => { say = [s, col]; st = .8; };
      const F = () => Math.min(g.by(690), g.H - 138), CH = () => Math.min(F() - g.top - 6, 400), tx = s => 195 + (s < 0 ? -1 : 1) * CH() * .062, ty = () => F() - CH() * .235;
      function pull(s) {
        if (kick || gap > 0) return; const i = s < 0 ? 0 : 1; gap = .055; sq[i] = 1;
        if (mood === "cross" && mt > .42) { kick = 1.25; g.fx("ff-crash"); g.fx("sp-moocross"); g.voice(g.me.char, "aww"); g.shake(18); g.buzz([80, 40, 80]); g.burst(195, F() - 40, ["#fff", "#d9f4ff"], 40, { v: 420, r: 7 }); if (fill) g.float("\u2212" + fill, 195, F() - 130, "#ffb0a8"); fill = 0; g.score = bank; return; }
        if (s === last) { tell("Other side!", "#ffd9a0"); g.fx("ff-squeak", { vol: .4 }); return; }
        last = s; fill++; g.fx("sp-milk", { rate: .95 + (s > 0 ? .12 : 0) + fill * .012 }); g.buzz(14); jets.push({ s, t: 0 });
        if (fill >= FULL) { bank += FULL + 10; fill = 0; full++; gone = 1; g.float("+10", 195, F() - 130, g.GOLD, 40); g.fx("ff-tada"); g.voice(g.me.char, "yay"); g.burst(195, F() - 40, [g.GOLD, "#fff"], 24); } g.score = bank + fill;
      }
      return {
        tap(id) { pull(id === "L" ? -1 : 1); },
        step(dt) {
          gap -= dt; mt += dt; sq = sq.map(v => Math.max(0, v - dt * 7)); st = Math.max(0, st - dt); gone = Math.max(0, gone - dt * 2.4); jets.forEach(j => j.t += dt * 4.5); jets = jets.filter(j => j.t < 1); if (kick) { kick = Math.max(0, kick - dt); if (!kick) { mood = "ok"; mt = 0; till = g.rf(2, 3.4); } return; }
          if (mt > till) { mt = 0; if (mood === "ok") { mood = "cross"; till = g.rf(1.2, 2); g.fx("sp-moocross"); g.buzz(60); } else { mood = "ok"; till = lerp(3.6, 1.9, clamp(g.t / 30)) * g.rf(.75, 1.3); g.fx("sp-moo"); } }
        },
        draw(c) {
          const f = F(), h = CH(), cross = mood === "cross", k = kick ? Math.sin(clamp((1.25 - kick) / .4) * 3.14) : 0, wob = cross && !kick ? Math.sin(g.t * 46) * 2.5 : 0; g.shadow(195, f, h * .34, .3);
          g.who(g.me.char, kick ? "sad" : gone ? "happy" : "idle", Math.min(195 + h * .43, 346), f + 8, Math.min(104, h * .3));
          [-1, 1].forEach((s, i) => g.spr("x-teat", tx(s) + wob, ty() - 6 - k * 40, h * .075, { ay: 0, sy: 1 + sq[i] * .4, sx: 1 - sq[i] * .22 })); g.spr(cross ? "x-cow_cross" : "x-cow_ok", 195 + wob, f - k * 40, 0, { h, ay: 1, r: k * .1, sy: 1 + Math.sin(g.t * 2.4) * .008 });
          for (const j of jets) { c.strokeStyle = "#fff"; c.lineWidth = 7 * (1 - j.t * .5); c.lineCap = "round"; const x = tx(j.s), y0 = ty() + h * .1, y1 = f - 30; c.beginPath(); c.moveTo(x, lerp(y0, y1, clamp(j.t * 1.6 - .6))); c.lineTo(lerp(x, 195, .35), lerp(y0, y1, clamp(j.t * 1.8))); c.stroke(); }
          const bx = 195 + (kick ? (1.25 - kick) * 520 : 0), by = f + 20 - (kick ? Math.sin(clamp((1.25 - kick) / .8) * 3.14) * 150 : 0), bw = h * .2; if (!kick || kick > .3) g.spr("bucket", bx, by, bw, { ay: 1, r: kick ? (1.25 - kick) * 9 : 0, sy: gone ? 1 + Math.sin(gone * 9) * .1 : 1 });
          for (let i = 0; i < full; i++) g.spr("bucket", 32 + i % 5 * 26, f - 4 + Math.floor(i / 5) * 20, 30, { ay: 1 });
          const X = 30, W = 330, Y = g.H - 134; g.card(X, Y, W, 26, { r: 13, lw: 3 }); if (fill) { c.fillStyle = "#6fd3ff"; g.rr(X + 5, Y + 5, Math.max(16, (W - 10) * fill / FULL), 16, 8); c.fill(); } g.text(fill ? `Bucket ${fill} of ${FULL}` : "Fill the bucket", 195, Y + 13, 15, { body: 1 });
          if (kick) g.text("Kicked it over!", 195, g.top + 40, 36, { max: 370 }); else if (cross) g.text("Hands off!", 195, g.top + 40, 44 * (1 + Math.sin(g.t * 20) * .04), { col: "#ff8a78" }); else if (st) g.text(say[0], 195, g.top + 40, 28, { col: say[1] });
          const b = g.H - 98; g.button("L", 14, b, 176, 80, "Left", { col: cross ? "#a9aec4" : g.BLUE, size: 30 }); g.button("R", 200, b, 176, 80, "Right", { col: cross ? "#a9aec4" : g.RED, size: 30 });
        },
      };
    },
  });

  /* ---------- S4. Planet Hop: run round, then leap to the next one ---------- */
  Fair.add({
    id: "planethop", only: "space", tv: true, name: "Planet Hop", skill: "timing", icon: "x-p_ring", bg: "xsky", secs: 40, unit: "points", duel: true, bot: [70, 290], music: "ff-jolly", poses: ["walk", "fly"],
    how: ["You run round the planet. Tap to leap off!", "Follow the arrow and land on the next one up. Skip one for extra points."], art: ["x-p_green", "x-p_pink", "x-p_blue", "x-p_band", "x-moonball", "x-star"],
    make(g) {
      const KIND = ["x-p_green", "x-p_pink", "x-p_blue", "x-p_band"], P = [], stars = []; let on = 0, a = -1.57, dir = 1, fly = null, cam = 0, lost = 0, land = 0, hops = 0, away = 0; // y goes up, angle as on screen
      const sy = v => g.H - 170 - (v - cam), spin = () => 1.9 + Math.min(1.5, hops * .07), FOOT = 4;
      function more() { while (P.length < on + 9) { const i = P.length, l = P[i - 1], hard = clamp(i / 26), r = i ? lerp(44, 27, hard) * g.rf(.9, 1.12) : 54, gold = i > 3 && i % 6 === 5; P.push({ x: i ? clamp(195 + (i % 2 ? 1 : -1) * g.rf(35, 120), r + 24, 366 - r) : 195, y: i ? l.y + g.rf(135, 170) : 0, r: gold ? 24 : r, k: gold ? "x-moonball" : KIND[i % 4], n: gold ? 20 : 10, d: g.pick([-1, 1]) }); if (i && g.rnd() < .5) { const q = P[i]; stars.push({ x: (q.x + l.x) / 2, y: (q.y + l.y) / 2, i }); } } }
      more(); const at = () => { const p = P[on]; return { x: p.x + Math.cos(a) * (p.r + FOOT), y: p.y - Math.sin(a) * (p.r + FOOT) }; };
      return {
        down() { if (fly || lost) return; const q = at(); fly = { x: q.x, y: q.y, vx: Math.cos(a) * 500, vy: -Math.sin(a) * 500, from: on, t: 0 }; g.fx("sp-boing", { rate: 1.1 }); g.fx("whoosh", { vol: .4 }); g.buzz(20); },
        step(dt) {
          land = Math.max(0, land - dt * 4); if (lost) { lost -= dt; if (lost <= 0) { lost = 0; fly = null; a = -1.57; } }
          else if (!fly) a += dir * spin() * dt * (40 / Math.max(30, P[on].r)) ** .5;
          else {
            fly.t += dt; const n = Math.ceil(dt / .01); for (let s = 0; s < n && fly; s++) { fly.x += fly.vx * dt / n; fly.y += fly.vy * dt / n; const i = P.findIndex((p, k) => (k !== fly.from || fly.t > .5) && Math.hypot(p.x - fly.x, p.y - fly.y) < p.r + 13); if (i < 0) continue;
              const p = P[i], up = i - on; a = Math.atan2(-(fly.y - p.y), fly.x - p.x); fly = null; land = 1; dir = p.d; g.fx("thud", { rate: 1.3, vol: .7 }); g.buzz(30); on = i;
              if (up > 0) { hops++; const v = p.n + (up - 1) * 15; g.add(v, p.x, sy(p.y) - 60, v > 10 ? g.GOLD : "#fff"); g.fx(v > 10 ? "sparkle" : "right-soft", { rate: 1 + Math.min(8, hops) * .03 }); g.burst(p.x + Math.cos(a) * p.r, sy(p.y) + Math.sin(a) * p.r, ["#fff", g.GOLD], 12, { v: 170 }); if (up > 1) { g.float("Skipped one!", 195, sy(p.y) - 100, g.GOLD, 24); g.voice(g.me.char, "yay", { vol: .7 }); } } more(); }
            if (fly) { for (let i = stars.length - 1; i >= 0; i--) if (Math.hypot(stars[i].x - fly.x, stars[i].y - fly.y) < 40) { g.add(5, stars[i].x, sy(stars[i].y) - 16, g.GOLD); g.fx("coin"); g.burst(stars[i].x, sy(stars[i].y), [g.GOLD, "#fff"], 9); stars.splice(i, 1); }
              if (fly.x < -40 || fly.x > 430 || sy(fly.y) < g.top - 90 || sy(fly.y) > g.H + 50) { lost = .9; fly = null; away++; g.fx("slide-whistle", { rate: .8 }); g.voice(g.me.char, "aww"); } }
          }
          cam = lerp(cam, P[on].y, 1 - Math.pow(.02, dt));
        },
        draw(c) {
          stream(g, c, cam, .5); for (const s of stars) if (sy(s.y) > -40 && sy(s.y) < g.H + 40) g.spr("x-star", s.x, sy(s.y), 38, { r: Math.sin(g.t * 3 + s.i) * .2 });
          P.forEach((p, i) => { const y = sy(p.y); if (y < -90 || y > g.H + 90) return; if (i === on + 1 && !lost) { c.strokeStyle = "rgba(255,240,150,.75)"; c.lineWidth = 4; c.setLineDash([9, 9]); c.lineDashOffset = -g.t * 22; c.beginPath(); c.arc(p.x, y, p.r + 15, 0, 7); c.stroke(); c.setLineDash([]); } const q = i === on ? land * .1 : 0; g.spr(p.k, p.x, y, p.r * 2.06, { r: g.t * .5 * p.d, sx: 1 + q, sy: 1 - q }); if (p.n > 10 && i > on) g.text("+20", p.x, y, 20, { col: g.GOLD }); });
          const p = P[on]; if (lost) g.text(away % 2 ? "Lost in space!" : "Missed! Back you go", 195, g.H * .42, 32, { max: 360 });
          else if (fly) { const r = Math.atan2(-fly.vy, fly.vx) + 1.57; g.spr(`c-${g.me.char}-fly`, fly.x, sy(fly.y), 0, { h: 84, r, ay: .6 }); }
          else {
            const q = at(), y = sy(q.y), C = Math.cos(a), D = Math.sin(a); c.strokeStyle = "rgba(255,255,255,.85)"; c.fillStyle = "#fff"; c.lineWidth = 4; c.lineCap = "round"; c.setLineDash([2, 10]); c.beginPath(); c.moveTo(q.x + C * 78, y + D * 78); c.lineTo(q.x + C * 122, y + D * 122); c.stroke(); c.setLineDash([]); c.save(); c.translate(q.x + C * 134, y + D * 134); c.rotate(a); c.beginPath(); c.moveTo(12, 0); c.lineTo(-6, -10); c.lineTo(-6, 10); c.fill(); c.restore();
            g.spr(`c-${g.me.char}-walk`, q.x, y, 0, { h: 84, ay: .925, r: a + 1.57, fx: dir < 0, phase: g.t * 1.9 % 1 });
          }
          if (g.t < 4 && !hops) g.text("Tap to leap!", 195, sy(p.y) + 110, 28);
        },
      };
    },
  });

  /* ---------- S5. Star Signs: tap the stars in the order they lit ---------- */
  const SIGNS = ["The Wonky Teapot", "The Lost Sock", "The Angry Goose", "The Half-Eaten Pasty", "Uncle Trevor", "The Burnt Sausage", "The Left Welly", "The Big Toe", "The Soggy Chip", "Nana's Handbag", "The Missing Remote", "The Bent Spoon"];
  Fair.add({
    id: "starsigns", only: "space", tv: true, name: "Star Signs", skill: "memory", icon: "x-star", bg: "xsky", secs: 0, most: 90, unit: "points", duel: true, bot: [90, 230], music: "ff-waltz",
    how: ["Watch the stars light up.", "Then tap them in the same order. Six goes, getting longer!"], art: ["x-star"],
    make(g) {
      const names = g.shuffle(SIGNS), ROUNDS = 6, NOTE = [262, 294, 330, 392, 440, 523, 587, 659, 784]; let S = [], seq = [], r = 0, len = 3, ph = "", t = 0, lit = -1, at = 0, bad = -1, glow = [], named = 0;
      const slot = i => { const top = g.top + 86, h = g.H - 96 - top; return [i % 3, Math.floor(i / 3), top, h]; }, place = i => { const s = S[i], [cx, cy, top, h] = slot(i); return { x: 72 + cx * 123 + s.x * 26, y: top + (cy + .5) * h / 3 + s.y * Math.min(22, h / 16) }; };
      function deal() { S = Array.from({ length: 9 }, () => ({ x: g.rf(-1, 1), y: g.rf(-1, 1), b: g.rf(0, 6) })); seq = g.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, len); glow = Array(9).fill(0); ph = "show"; t = -.7; lit = -1; at = 0; bad = -1; }
      const early = () => g.early(r, ph === "show" ? [] : ["show", "go"]); // on the TV nobody's stars light up while somebody else is still working them out
      const beat = () => lerp(.72, .5, r / 5); function over(ok) { ph = "tell"; t = 0; g.clock(null); if (ok) { named++; g.add(len * 2, 195, g.H - 120, g.GOLD); g.fx("ff-tada"); g.voice(g.me.char, "yay"); if (!early()) seq.forEach(i => { const p = place(i); g.burst(p.x, p.y, [g.GOLD, "#fff"], 6, { v: 130 }); }); } else { g.fx("wrong"); g.voice(g.me.char, "aww"); g.shake(8); } }
      return {
        start: deal, state: () => [r, ph],
        down(p) { if (ph !== "go") return; let k = -1, bd = 66; S.forEach((_, i) => { const q = place(i), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; k = i; } }); if (k < 0 || seq.slice(0, at).includes(k)) return; if (k !== seq[at]) { bad = k; return over(false); } glow[k] = 1; g.note(NOTE[k], .3); g.buzz(20); g.add(5); const q = place(k); if (!early()) g.burst(q.x, q.y, [g.GOLD, "#fff"], 8, { v: 140 }); if (++at >= len) g.after(.25, () => over(true)); if (at >= len) { ph = "done"; g.clock(null); } },
        step(dt) {
          t += dt; glow = glow.map(v => Math.max(0, v - dt * 2.2)); if (ph === "show") { const k = Math.floor(t / beat()); if (t >= 0 && k !== lit && k < len) { lit = k; glow[seq[k]] = 1; g.note(NOTE[seq[k]], .34); } if (t > beat() * len + .15) { ph = "go"; t = 0; g.fx("ff-bell", { vol: .5 }); } }
          else if (ph === "go") { const T = 3 + len * 1.1; g.clock(T - t, T); if (t > T) over(false); } else if (ph === "tell" && t > (bad >= 0 || at < len ? 2 : 1.7)) { if (at >= len) len++; if (++r >= ROUNDS) { r = ROUNDS - 1; ph = "end"; g.finish(); } else deal(); }
        },
        draw(c) {
          if (!S.length) return; c.fillStyle = "rgba(20,8,70,.45)"; c.fillRect(0, 0, 390, g.H); const hush = early(), told = (ph === "tell" || ph === "end") && !hush, n = hush ? 0 : told ? len : at; c.lineCap = c.lineJoin = "round"; if (n > 1) [[9, "rgba(255,214,90,.3)"], [4, "#ffe9a0"]].forEach(([w, col]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); seq.slice(0, n).forEach((i, k) => { const p = place(i); k ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }); c.stroke(); });
          S.forEach((s, i) => { const p = place(i), k = hush ? 0 : glow[i], on = seq.slice(0, n).includes(i), e = Math.sin(g.t * 2 + s.b); if (k || on) { c.fillStyle = `rgba(255,226,110,${.22 + k * .5})`; c.beginPath(); c.arc(p.x, p.y, 40 + k * 22, 0, 7); c.fill(); } g.spr("x-star", p.x, p.y, 58 + e * 2 + k * 22, { r: e * .1, a: k || on || ph === "go" ? 1 : .62, tint: i === bad && told ? "rgba(226,52,45,.6)" : undefined }); if (told && at < len && seq.includes(i)) g.text(seq.indexOf(i) + 1, p.x, p.y, 26); });
          g.card(40, g.top + 6, 310, 46, { col: ph === "go" ? g.GOLD : g.CREAM }); g.words(hush && ph !== "go" && ph !== "done" ? "Waiting for the others…" : ph === "show" ? "Watch…" : ph === "go" || ph === "done" ? `Your go! ${at} of ${len}` : at >= len ? names[r] + "!" : t < 1.99 && bad < 0 ? "Out of time!" : "Not that one!", 195, g.top + 15, 300, at >= len && told ? 21 : 23, { w: 800 });
          g.who(g.me.char, told ? at >= len ? "happy" : "sad" : "idle", 48, g.H - 14, 78, { shadow: 0 }); g.text(`Go ${r + 1} of ${ROUNDS}`, 300, g.H - 34, 20);
        },
      };
    },
  });

  /* ---------- S6. Slime Blaster: don't let it reach the bottom ---------- */
  Fair.add({
    id: "slime", only: "space", tv: true, name: "Slime Blaster", skill: "aim", icon: "x-slime_green", bg: "xmoon", secs: 40, unit: "points", duel: true, bot: [190, 470], music: "ff-chase", poses: ["back"],
    how: ["Slide your finger to aim. It fires by itself!", "Don't let the slime reach you. Pink ones split in two."], art: ["x-slime_green", "x-slime_pink", "x-slime_gold", "x-blaster"],
    make(g) {
      const L = [], shots = [], goo = []; let x = 195, tx = 195, grab = null, next = .2, load = 0, kick = 0, golds = 0, chain = 0, wet = 0; const line = () => g.H - 118, BIG = { green: 58, pink: 82, gold: 62 };
      function drop(k, px, y, hp) { L.push({ k, x: px, y, s: BIG[k], hp, v: (k === "gold" ? 118 : k === "pink" ? 62 : 82) * lerp(.85, 1.75, clamp(g.t / 36)) * g.rf(.9, 1.1), w: g.rf(0, 6), a: k === "gold" ? 90 : g.rf(6, 26), x0: px, hit: 0 }); }
      return {
        down(p) { grab = { x: p.x, t: tx }; if (g.t < .3) return; }, move(p) { if (grab) tx = clamp(grab.t + (p.x - grab.x) * 1.35, 26, 364); }, up() { grab = null; },
        step(dt) {
          x = lerp(x, tx, 1 - Math.pow(.0000002, dt)); kick = Math.max(0, kick - dt * 7); wet = Math.max(0, wet - dt); next -= dt; const hard = clamp(g.t / 34);
          if (next <= 0) { next = lerp(.95, .4, hard) * g.rf(.8, 1.2); if (g.t > 8 * (golds + 1)) { golds++; drop("gold", g.rf(120, 270), g.top - 20, 1); g.fx("sparkle", { vol: .5 }); } else if (g.t > 4 && g.rnd() < .24 + hard * .16) drop("pink", g.rf(60, 330), g.top - 30, 2); else drop("green", g.rf(40, 350), g.top - 20, 1); }
          load -= dt; if (load <= 0) { load = .2; shots.push({ x, y: line() - 62 }); kick = 1; g.fx("sp-laser", { vol: .2, rate: 1.3 }); }
          for (const b of shots) { b.y -= 720 * dt; if (b.y < g.top - 60) b.gone = 1; }
          for (const s of L) {
            s.y += s.v * dt; s.w += dt; s.hit = Math.max(0, s.hit - dt * 6); s.x = clamp(s.x0 + Math.sin(s.w * (s.k === "gold" ? 2.6 : 1.7)) * s.a, 26, 364);
            for (const b of shots) if (!b.gone && Math.abs(b.x - s.x) < s.s * .5 + 7 && Math.abs(b.y - s.y) < s.s * .42 + 12) { b.gone = 1; s.hp--; s.hit = 1; s.y -= 7; if (s.hp > 0) { g.fx("ff-squeak", { vol: .4 }); break; }
              s.gone = 1; if (++chain % 10 === 0) g.float(`${chain} in a row!`, 195, g.H * .42, g.GOLD, 30); const v = s.k === "gold" ? 30 : s.k === "pink" ? 8 : 5; g.add(v, s.x, s.y - 20, v > 9 ? g.GOLD : "#fff"); g.fx("sp-slime", { rate: s.k === "green" ? 1.15 : .95 }); g.burst(s.x, s.y, s.k === "gold" ? [g.GOLD, "#fff"] : s.k === "pink" ? ["#ff5fb0", "#ffd3ea"] : ["#4fdc3a", "#d6ff9a"], v > 9 ? 30 : 14, { v: 240, r: 6 }); if (v > 9) g.voice(g.me.char, "yay", { vol: .7 }); if (s.k === "pink") [-1, 1].forEach(d => s.kids = (s.kids || []).concat(d)); break; }
            if (!s.gone && s.y > line() - 14) { s.gone = 1; chain = 0; if (s.k !== "gold") { g.add(-10, s.x, line() - 60); g.fx("ff-splosh"); g.voice(g.me.char, "aww", { vol: .6 }); g.shake(10); g.buzz(70); wet = .8; goo.push({ x: s.x, y: line() + g.rf(-6, 10), s: s.s * 1.3, col: s.k === "pink" ? "#ff5fb0" : "#4fdc3a", t: 0 }); } }
          }
          L.filter(s => s.kids).forEach(s => s.kids.forEach(d => { drop("green", clamp(s.x + d * 34, 30, 360), s.y - 10, 1); })); for (const l of [L, shots]) for (let i = l.length - 1; i >= 0; i--) if (l[i].gone) l.splice(i, 1); goo.forEach(q => q.t += dt); while (goo.length && goo[0].t > 4) goo.shift();
        },
        draw(c) {
          const y = line(); c.setLineDash([14, 12]); c.lineWidth = 5; c.strokeStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.moveTo(0, y); c.lineTo(390, y); c.stroke(); c.setLineDash([]);
          for (const q of goo) { c.globalAlpha = clamp((4 - q.t) * 1.2) * .85; c.fillStyle = q.col; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(q.x + Math.cos(i * 1.1) * q.s * .3, q.y + Math.sin(i * 1.1) * q.s * .1, q.s * .22, q.s * .1, 0, 0, 7); c.fill(); } } c.globalAlpha = 1;
          for (const b of shots) { c.fillStyle = "rgba(120,240,255,.4)"; c.beginPath(); c.ellipse(b.x, b.y + 6, 8, 18, 0, 0, 7); c.fill(); c.fillStyle = "#e6fdff"; c.beginPath(); c.arc(b.x, b.y, 7, 0, 7); c.fill(); }
          for (const s of L) { const q = Math.sin(s.w * 7) * .07; g.spr("x-slime_" + s.k, s.x, s.y, s.s * (1 + s.hit * .12), { sx: 1 + q, sy: 1 - q, tint: s.hit > .5 ? "rgba(255,255,255,.55)" : undefined }); }
          g.spr("x-blaster", x, y + 34 + kick * 7, 48, { ay: 1, sy: 1 - kick * .08 }); g.who(g.me.char, wet ? "sad" : "back", x, g.H - 12, 96); if (g.t < 3) g.text("Slide to aim", 195, y - 120, 26);
        },
      };
    },
  });
})();
