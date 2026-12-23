/* Four Galaxy games where the TV is the place to look and a phone is one simple choice: Alien Dentist, Saucer Sumo, Shh! It's Asleep, Crumbling Moon.
 * Pictures: tools/galaxy-art/gtv.py.
 *
 * Each game is in two halves. What is really happening only uses g.rnd and the answers from g.table, so it is the same on every phone.
 * What is on show (V) is set through show(), which on a real phone waits until the TV, about a second behind, has got there too.
 * The picture is drawn once, by scene(), in the TV's measurements: 700 high with 195 in the middle. A phone shows the middle of it, smaller. */
(function () {
  "use strict";
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, LAG = () => Fair.BEHIND || 1;

  // What the four share: the show() delay, the phone's small stage, its message bar and the row of players along the bottom.
  function kit(g) {
    const n = g.players.length, lag = () => g.real ? LAG() : 0, show = f => !g.watch && g.real ? g.after(LAG(), f) : f(), name = i => g.players[i].name, ch = i => g.players[i].char;
    const text = (s, y = 76, col = "#fff", size = 50) => g.text(s, 195, y, size, { max: g.watch ? 900 : 740, col });
    const view = { s: 1, x: 0, y: 0 }, at = (x, y) => [view.x + x * view.s, view.y + y * view.s]; // where a spot in the scene is on this screen
    // The scene between two heights of the phone. It shows x -205 to 595 and y top to 700.
    function stage(c, y0, y1, top, fn) { const s = Math.min(390 / 800, (y1 - y0) / (700 - top)); view.s = s; view.x = 195 - 195 * s; view.y = y1 - 700 * s - Math.max(0, (y1 - y0 - (700 - top) * s) / 2); c.save(); c.translate(view.x, view.y); c.scale(s, s); fn(); c.restore(); }
    function label(s, x, y, w, col = g.CREAM) { const c = g.c; c.font = '800 24px "Baloo 2",system-ui,sans-serif'; const q = c.measureText(s).width, z = Math.min(24, 24 * (w - 16) / q); w = Math.min(w, q + 26); if (g.watch) x = clamp(x, g.watch.l + w / 2 + 6, g.watch.r - w / 2 - 6); g.card(x - w / 2, y, w, 32, { col, r: 16, lw: 3 }); g.words(s, x, y + 16, 400, z, { w: 800, mid: 1 }); }
    function bar(s, go) { const c = g.c; g.card(12, g.top + 4, 366, 48, { r: 22, col: go ? g.GOLD : g.CREAM }); c.font = '800 23px "Baloo 2",system-ui,sans-serif'; const z = Math.min(23, 23 * 340 / c.measureText(s).width); g.words(s, 195, g.top + 28, 600, z, { w: 800, mid: 1 }); }
    function row(out, hi, note) { const c = g.c, w = 366 / n; g.card(12, g.H - 66, 366, 56, { r: 20 }); g.players.forEach((q, i) => { const x = 12 + w * (i + .5), dead = out.includes(i), t = note && note(i); if (hi(i) && !dead) { c.fillStyle = g.GOLD; g.rr(x - w / 2 + 5, g.H - 61, w - 10, 46, 15); c.fill(); } g.spr(`c-${q.char}-${dead ? "sad" : "idle"}`, x - (t ? 24 : 0), g.H - 37, 0, { h: 50, a: dead ? .35 : 1, key: "row" + i }); if (t) g.words(t, x + 34, g.H - 38, 90, 20, { w: 800, mid: 1 }); else if (dead) g.text("✗", x, g.H - 38, 30, { col: g.RED, stroke: "#fff" }); }); }
    const winner = (i, h = 330) => g.who(ch(i), "happy", 195, 640, h, { key: "winner" });
    // Seat order: the same line-up on every screen, whoever's phone it is.
    const seats = Array.from({ length: n }, (_, s) => g.fromSeat(s));
    // Places from the order people went out in, first out first. Those in one list went together.
    const beaten = (groups, i) => { let k = 0; for (const q of groups) { if (q.includes(i)) return k; k += q.length; } return n - 1; };
    return { n, lag, show, name, ch, text, stage, at, label, bar, row, winner, seats, beaten };
  }

  /* ---------- T1. Alien Dentist: pull a tooth, but not the sore one ---------- */
  Fair.add({
    id: "dentist", only: "space", name: "Alien Dentist", skill: "nerve", icon: "xt-big_open", bg: "xship", secs: 0, most: 240, unit: "beaten", group: true, duel: true, tv: true, fits: [2, 6], music: "ff-tense", noScore: true, poses: ["fly", "pull"],
    how: ["Take turns to pull a tooth. One is sore. Pull that one and you're out!", "If he yelps, the sore tooth is right next to the gap."], art: ["xt-big_open", "xt-big_yelp", "xt-big_chomp", "xt-tooth", "xt-toothout", "xt-pliers"],
    make(g) {
      const K = kit(g), { n, show, name } = K, TWO = n === 2, SECS = 7, SLOW = 3, PULL = 1.25, TEETH = 6;
      let ph = "", t = 0, alive = [], at = 0, sore = 0, gone = [], told = false, done = false, pick = -1; const out = [], wins = Array(n).fill(0), slept = Array(n).fill(false), hurt = {}, cur = () => alive[at], secs = () => slept[cur()] ? SLOW : SECS;
      const V = { alive: [], cur: 0, turn: -9, secs: SECS, gone: [], hurt: {}, pull: -9, tooth: 0, off: -9, face: "open", msg: "", chomp: -9, flew: -1, out: [], won: -1, wins: Array(n).fill(0), x: {}, glide: .14, drawn: 0, fresh: -9 };
      // Teeth 0, 1, 2 along the top and 3, 4, 5 along the bottom. Next door is beside, above or below.
      const beside = (a, b) => a % 3 === b % 3 || (a < 3) === (b < 3) && Math.abs(a - b) === 1, left = () => [0, 1, 2, 3, 4, 5].filter(i => !gone.includes(i));
      function fresh() { sore = g.ri(0, TEETH - 1); gone = []; for (const k in hurt) delete hurt[k]; show(() => { V.gone = []; V.hurt = {}; V.face = "open"; V.chomp = V.pull = V.off = -9; V.flew = -1; V.fresh = g.t; g.fx("ff-clink"); }); turn(); }
      function turn() { ph = "pick"; t = 0; told = false; const c = cur(), q = alive.slice(), s = secs(), f = () => { V.cur = c; V.alive = q; V.turn = g.t; V.secs = s; V.msg = ""; V.face = "open"; }; if (c) show(f); else { f(); g.buzz([60, 40, 60]); g.fx("ff-bell"); } }
      // A pretend player works out which teeth could be the sore one, and mostly steers clear of them.
      const bot = (p, i) => { if (i !== cur()) return 0; const l = left(), bad = l.filter(q => gone.every(o => !!hurt[o] === beside(o, q))), ok = l.filter(q => !bad.includes(q)), from = ok.length && g.rnd() < .8 ? ok : l; return from[Math.floor(g.rnd() * from.length)]; };
      function tell(v) { if (told) return; told = true; g.clock(null); g.table(v, bot, all => yank(all[cur()]), cur() ? .9 : .05); }
      function yank(v) { const c = cur(), l = left(), slow = !l.includes(v); slept[c] = slow; if (slow) v = l[g.ri(0, l.length - 1)]; pick = v; ph = "pull"; t = 0; show(() => { V.tooth = v; V.pull = g.t; V.turn = -9; V.msg = slow ? "Too slow! He picks one…" : "Pulling…"; if (slow) V.msg = "Too slow! Any old tooth…"; g.fx("xt-pull"); g.voice(g.players[c].char, "go", { vol: .6 }); }); }
      function came() {
        const c = cur(), v = pick; if (v === sore) return snap(c); gone.push(v); const near = beside(v, sore); if (near) hurt[v] = 1; ph = "settle"; t = 0;
        show(() => { V.gone = V.gone.concat(v); V.off = g.t; const p = tooth(v), [x, y] = K.at(p.x, p.y); g.burst(x, y, ["#fff", "#fffbd0"], 12, { v: 200 }); if (near) { V.hurt[v] = 1; V.face = "yelp"; V.msg = "OW! The sore one is next to that!"; g.fx("xt-ow"); g.shake(8); g.buzz(50); } else { V.msg = "Phew! Not even close."; g.fx("right-soft"); g.voice(g.players[c].char, "yay", { vol: .6 }); } });
      }
      function snap(c) {
        ph = "snap"; t = 0; if (TWO) { const o = 1 - c; wins[o]++; done = wins[o] > 1; } else { out.push(c); const k = at; alive = alive.filter(i => i !== c); at = k % alive.length; done = alive.length === 1; } const w = wins.slice(), l = out.slice(), stay = alive.slice(); g.score = TWO ? wins[0] : K.beaten(out.map(i => [i]), 0);
        show(() => { V.chomp = g.t; V.flew = c; V.out = l; V.alive = stay; V.wins = w; V.face = "chomp"; V.msg = TWO ? `CHOMP! ${name(c)} got bitten!` : `CHOMP! ${name(c)} is out!`; g.fx("xt-chomp"); g.shake(22); g.flash("#fff", .55); g.buzz(c ? 60 : [90, 40, 160]); g.after(.12, () => g.voice(g.players[c].char, "aww")); g.after(.3, () => g.fx("slide-whistle")); });
      }
      function win() { ph = "win"; t = 0; const w = TWO ? (wins[0] > wins[1] ? 0 : 1) : alive[0]; show(() => { V.won = w; V.out = g.players.map((_, i) => i).filter(i => i !== w); V.msg = `${name(w)} wins!`; g.confetti(); g.fx("cheer"); g.voice(g.players[w].char, "yay"); }); }

      /* --- drawing --- */
      const AH = 636, AY = 744, AX = 195, AW = () => { const [w, h] = g.size("xt-big_open"); return AH * w / h; };
      const tooth = i => ({ x: AX + (i % 3 - 1) * AW() * .168, y: AY - AH * (i < 3 ? .452 : .345), up: i < 3 }), TW = 74, TH = 84;
      const slide = (i, x) => { const was = V.x[i]; return V.x[i] = was == null || Math.abs(was - x) < .5 ? x : lerp(was, x, V.glide); };
      function scene(c) {
        V.glide = 1 - Math.pow(.0002, clamp(g.t - V.drawn, 0, .2)); V.drawn = g.t; const E = g.watch || { l: -205, r: 595 };
        if (V.won >= 0) return K.winner(V.won);
        const p = (g.t - V.pull) / PULL, pulling = p >= 0 && V.off < V.pull && V.chomp < V.pull, face = pulling && p > .35 ? "yelp" : V.face, j = pulling && p > .35 ? Math.sin(g.t * 40) * 4 : 0, bite = V.chomp > 0 && g.t - V.chomp < .3 ? Math.sin((g.t - V.chomp) / .3 * 3.14) * .05 : 0;
        g.spr("xt-big_" + face, AX + j, AY, 0, { h: AH, ay: 1, sy: 1 + Math.sin(g.t * 2.2) * .006 - bite, sx: 1 + bite });
        if (face !== "chomp") for (let i = 0; i < TEETH; i++) {
          const q = tooth(i), mine = pulling && V.tooth === i, k = g.ease.back(clamp((g.t - V.fresh) * 3 - i * .12)); if (V.gone.includes(i)) { if (V.hurt[i]) { c.fillStyle = "#e2342d"; c.beginPath(); c.ellipse(q.x, q.y - (q.up ? 16 : -16), 25 + Math.sin(g.t * 7) * 3, 15, 0, 0, 7); c.fill(); g.text("OW", q.x, q.y + (q.up ? 6 : -6), 21); } continue; }
          const tug = mine && p > .35 ? (q.up ? 1 : -1) * (Math.sin(p * 40) * 3 + p * 10) : 0; c.save(); c.translate(q.x + j, q.y + tug); if (!q.up) c.scale(1, -1); g.spr("xt-tooth", 0, 0, 0, { h: TH * k + .1, r: mine && p > .35 ? Math.sin(p * 46) * .1 : 0 }); c.restore(); if (!mine && k > .8) g.text(i + 1, q.x + j, q.y + (q.up ? 4 : -4), 30, { col: "#fff" });
        }
        // the one that came out sails off over the shoulder
        const o = (g.t - V.off) / .9; if (V.off > 0 && o < 1) { const q = tooth(V.tooth); g.spr("xt-toothout", lerp(q.x, E.r - 90, o), q.y - Math.sin(o * 2.6) * 260 + o * 160, 0, { h: 92, r: o * 9 }); }
        // whose go: at the front, with the pliers
        const k0 = Math.max(0, V.alive.indexOf(V.cur)), q = V.alive.slice(k0).concat(V.alive.slice(0, k0)), F = { x: -40, y: 630 }, gap = q.length > 1 ? Math.min(96, (F.x - 74 - E.l) / (q.length - 1)) : 0;
        for (let m = q.length - 1; m >= 0; m--) { const i = q[m], now = !m && V.chomp < 0, x = slide(i, F.x - m * gap - (m ? 14 : 0)), h = m ? 116 : 150; if (V.flew === i && V.chomp > 0) { if (g.t - V.chomp < 1.5) continue; } if (!g.watch && m && x < E.l + 30) continue; g.who(K.ch(i), V.chomp > 0 ? "happy" : now && pulling ? "pull" : now && V.face === "yelp" ? "sad" : "idle", x, F.y - (m ? 8 : 0), h, { key: "q" + i }); if (g.watch) K.label(name(i), x, F.y + 4 + m % 2 * 24, m ? Math.min(130, gap * 2 - 6) : 140, now ? g.GOLD : g.CREAM); if (TWO && g.watch) g.text(`${V.wins[i]} of 2`, x, F.y - h - 24, 24); }
        V.out.forEach((i, m) => { if (!g.watch || i === V.flew && g.t - V.chomp < 1.5) return; const w = Math.min(92, (E.r - 440) / Math.max(1, n - 2)), x = E.r - 56 - m * w; V.x[i] = null; g.who(K.ch(i), "sad", x, F.y - 4, 100, { key: "q" + i }); K.label(name(i), x, F.y + 4 + m % 2 * 24, Math.min(130, w * 2 - 8)); });
        if (V.chomp < 0 && V.alive.length) { const q = tooth(V.tooth), e = pulling ? g.ease.io(p * 3.4) : V.off > 0 ? 1 - g.ease.io((g.t - V.off) * 2.4) : 0, hx = F.x + 62, hy = F.y - 92, d = pulling && p > .35 ? (q.up ? 1 : -1) * p * 10 : 0; g.spr("xt-pliers", lerp(hx, q.x + j, e), lerp(hy, q.y + (q.up ? 58 : 62) + d, e), 0, { h: lerp(104, 150, e), r: lerp(.35, pulling && p > .35 ? Math.sin(p * 46) * .12 : 0, e) }); }
        const f = (g.t - V.chomp) / 1.5; if (V.flew >= 0 && V.chomp > 0 && f < 1) g.spr(`c-${K.ch(V.flew)}-fly`, lerp(F.x, g.watch ? E.l + 60 : -120, g.ease.out(f)), F.y - 80 - Math.sin(f * 2.4) * 480, 0, { h: 170 * (1 + f), r: -f * 11, key: "fly", still: 1 });
        const l = 1 - (g.t - V.turn) / V.secs; if (g.watch && V.turn > 0 && l > 0 && V.chomp < 0) { const x = F.x, y = F.y - (TWO ? 222 : 192), r = 28; c.lineWidth = 9; c.strokeStyle = g.INK; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.lineWidth = 6; c.strokeStyle = l < .4 ? g.RED : g.GOLD; c.beginPath(); c.arc(x, y, r, -1.571, -1.571 + 6.283 * l); c.stroke(); g.text(Math.ceil(l * V.secs), x, y + 1, r, { line: r * .25 }); }
      }
      return {
        start() { alive = g.shuffle(g.players.map((_, i) => i)).map(g.fromSeat); fresh(); },
        tap(id) { const v = +id.slice(1); if (id[0] === "t" && ph === "pick" && !cur() && !told && !gone.includes(v)) { g.fx("tap"); tell(v); } },
        step(dt) {
          t += dt; const L = K.lag();
          if (ph === "pick") { if (!cur()) { if (!told) { g.clock(secs() - t, secs()); if (t > secs()) tell(-1); } } else if (t > .6) tell(0); }
          else if (ph === "pull") { if (t > PULL) came(); }
          else if (ph === "settle") { if (t > L + .9) { at = (at + 1) % alive.length; turn(); } }
          else if (ph === "snap") { if (t > L + 2) { if (done) win(); else { if (TWO) at = 1 - at; fresh(); } } }
          else if (ph === "win" && t > L + 2.4) { ph = "end"; g.scores = TWO ? wins.slice() : g.players.map((_, i) => K.beaten(out.map(q => [q]), i)); g.score = g.scores[0]; g.finish(); }
        },
        draw(c) {
          const go = ph === "pick" && !cur() && !told, panel = g.H - 74 - 190; K.stage(c, g.top + 56, panel - 8, 60, () => scene(c)); if (V.won < 0) {
            // the same mouth, big enough for a thumb
            c.fillStyle = g.INK; g.rr(10, panel - 4, 370, 194, 34); c.fill(); c.fillStyle = go ? "#6b1140" : "#46304f"; g.rr(15, panel + 1, 360, 184, 30); c.fill();
            for (let i = 0; i < TEETH; i++) { const x = 75 + i % 3 * 120, up = i < 3, y = panel + (up ? 48 : 138); if (V.gone.includes(i)) { if (V.hurt[i]) { c.fillStyle = "#e2342d"; c.beginPath(); c.ellipse(x, y, 34, 22, 0, 0, 7); c.fill(); g.text("OW", x, y + 1, 24); } continue; } c.save(); c.translate(x, y); if (!up) c.scale(1, -1); if (!go) c.globalAlpha = .45; c.scale(1.22, 1); g.spr("xt-tooth", 0, 0, 0, { h: 84 }); c.restore(); if (go) { g.text(i + 1, x, y, 34); g.hit("t" + i, x - 58, y - 44, 116, 88); } }
          }
          K.bar(go ? "Your go! Tap a tooth to pull" : V.msg || (V.won < 0 && !TWO && V.out.includes(0) ? `You're out. ${name(V.cur)}'s go` : V.cur ? `${name(V.cur)}'s go. Eyes on the TV!` : "Here goes…"), go); K.row(TWO ? [] : V.out, i => i === V.cur && V.won < 0, TWO ? i => `${V.wins[i]} of 2` : null);
        },
        watch(c) { scene(c); K.text(V.msg || `${name(V.cur)}'s go!`, 76, V.won >= 0 || /^Phew/.test(V.msg) ? g.GOLD : /^(OW|CHOMP)/.test(V.msg) ? "#ffb0a8" : "#fff"); },
      };
    },
  });

  /* ---------- T2. Saucer Sumo: everyone aims in secret, then all go at once ---------- */
  const SAUCERS = ["x-saucer_red", "x-saucer_blue", "x-saucer_green", "xt-saucer_yellow", "xt-saucer_pink", "xt-saucer_purple"], LINE = [g => g.RED, g => g.BLUE, g => g.GREEN, g => g.GOLD, g => g.PINK, g => g.PURPLE];
  Fair.add({
    id: "sumo", only: "space", name: "Saucer Sumo", skill: "aim", icon: "xt-ring", bg: "xspace", secs: 0, most: 150, unit: "beaten", group: true, duel: true, tv: true, fits: [2, 6], music: "sp-dash", noScore: true, poses: ["fly"],
    how: ["Drag to aim your saucer. Longer goes further. Then everyone sets off at once!", "Bump the others off. The red edge drops away after each go."], art: ["xt-ring", ...SAUCERS],
    make(g) {
      const K = kit(g), { n, show, name } = K, SIZE = [320, 288, 252, 214, 176, 138, 102, 74], R = 37, SQ = .616, MU = 420, REACH = 280, SECS = 10, FULL = 100, r4 = v => Math.round(v * 1e4) / 1e4;
      // Positions are measured from the middle of the ring, and worked out only with + - * / and square roots, so every phone gets the same bumps.
      const pos = Array.from({ length: n }, (_, i) => { const a = g.seatOf(i) / n * 6.28318 + .5236; return { x: r4(Math.cos(a)) * 190, y: r4(Math.sin(a)) * 190 }; });
      let ph = "", t = 0, go = 0, alive = [], aim = [0, 0], drag = null, sent = false, over = false; const outs = [];
      const V = { pos: pos.map(p => [p.x, p.y]), size: SIZE[0], next: SIZE[1], shrink: -9, aims: null, aimAt: -9, run: null, runAt: -9, off: {}, msg: "", won: -1, alive: [], out: [], hits: 0, face: pos.map(() => 1), pick: -9 };
      function fresh() { ph = "aim"; t = 0; aim = [0, 0]; drag = null; sent = false; const a = alive.slice(), s = SIZE[go], q = SIZE[go + 1] || 0; show(() => { V.alive = a; V.aims = null; V.run = null; V.size = s; V.next = q; V.msg = ""; V.pick = g.t; }); if (alive.includes(0)) { g.buzz([60, 40, 60]); g.fx("ff-bell"); } }
      // A pretend player either gets away from the edge or goes for somebody, and isn't a perfect shot.
      const bot = (p, i) => {
        if (!alive.includes(i)) return 0; const me = pos[i], far = Math.sqrt(me.x * me.x + me.y * me.y), safe = SIZE[go + 1] || 60, l = alive.filter(k => k !== i), wild = k => (g.rnd() - .5) * k; let x, y;
        if (far > safe - 20 && g.rnd() < .7 || !l.length || g.rnd() < .2) { x = -me.x * .8 + wild(90); y = -me.y * .8 + wild(90); } else { const o = pos[l[Math.floor(g.rnd() * l.length)]], dx = o.x - me.x, dy = o.y - me.y, d = Math.sqrt(dx * dx + dy * dy) || 1, far2 = Math.min(REACH * .9, d + 70 + g.rnd() * 60); x = dx / d * far2 + wild(70); y = dy / d * far2 + wild(70); }
        return tidy(x, y);
      };
      const tidy = (x, y) => { const d = Math.sqrt(x * x + y * y) / REACH; const k = FULL / REACH / Math.max(1, d); return [Math.round(x * k), Math.round(y * k)]; };
      function send() { if (sent) return; sent = true; ph = "wait"; g.clock(null); g.table(alive.includes(0) ? aim : 0, bot, launch, .3); }
      function launch(all) {
        const s = pos.map((p, i) => { const a = alive.includes(i) && Array.isArray(all[i]) ? all[i] : [0, 0]; let x = +a[0] || 0, y = +a[1] || 0; const m = Math.sqrt(x * x + y * y); if (m > FULL + 1) { x *= FULL / m; y *= FULL / m; } const far = Math.min(FULL, m) / FULL * REACH, v = Math.sqrt(2 * MU * far); return { x: p.x, y: p.y, vx: m ? x / m * v : 0, vy: m ? y / m * v : 0, on: alive.includes(i), i, aim: [x / FULL * REACH, y / FULL * REACH] }; });
        const edge = SIZE[go], frames = [], knocks = [], fell = [], h = 1 / 60; let still = 0, f = 0;
        for (; f < 420 && still < 8; f++) {
          let moving = false; frames.push(s.map(q => [q.x, q.y]));
          for (const q of s) if (q.on) { const v = Math.sqrt(q.vx * q.vx + q.vy * q.vy); if (v > 0) { const w = Math.max(0, v - MU * h) / v; q.vx *= w; q.vy *= w; q.x += q.vx * h; q.y += q.vy * h; if (v > 9) moving = true; } }
          for (const sA of K.seats) for (const sB of K.seats) { const a = s[sA], b = s[sB]; if (g.seatOf(sA) >= g.seatOf(sB) || !a.on || !b.on) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1; if (d >= R * 2) continue; const nx = dx / d, ny = dy / d, push = (R * 2 - d) / 2; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push; const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rel <= 0) continue; const j = rel * 1.06; a.vx -= nx * j; a.vy -= ny * j; b.vx += nx * j; b.vy += ny * j; if (rel > 25) knocks.push({ f, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: rel }); }
          for (const i of K.seats) { const q = s[i]; if (q.on && q.x * q.x + q.y * q.y > edge * edge) { q.on = false; fell.push({ i: q.i, f, vx: q.vx, vy: q.vy, x: q.x, y: q.y }); } }
          still = moving ? 0 : still + 1;
        }
        s.forEach(q => { pos[q.i].x = q.x; pos[q.i].y = q.y; });
        // then the red edge goes, with anybody still on it: the furthest out first
        const nx = SIZE[go + 1], last = nx == null, stay = s.filter(q => q.on), far = q => q.x * q.x + q.y * q.y, order = (a, b) => far(b) - far(a) || g.seatOf(a.i) - g.seatOf(b.i), drop = (last ? stay.sort(order).slice(0, -1) : stay.filter(q => far(q) > nx * nx).sort(order)).map(q => ({ i: q.i, x: q.x, y: q.y }));
        let went = fell.map(q => q.i).concat(drop.map(q => q.i)); if (went.length === alive.length) went = went.slice(0, -1); // the last to go is the winner
        outs.push(...went); alive = alive.filter(i => !went.includes(i)); over = alive.length === 1; go++; g.score = K.beaten(outs.map(i => [i]), 0); const secs = f / 60, aims = s.map(q => q.aim), was = V.alive.slice(), W = alive[0], fin = over, gone = outs.slice(), names = went.map(name);
        ph = "run"; t = 0; stop = .9 + secs + (drop.length || !over ? 1.7 : .9);
        show(() => {
          V.aims = aims; V.aimAt = g.t; V.msg = "Ready…"; g.fx("sp-ufo"); g.after(.9, () => {
            V.aims = null; V.run = frames; V.runAt = g.t; V.knocks = knocks.slice(); V.msg = "Go!"; g.fx("whoosh"); fell.forEach(q => g.after(q.f / 60, () => { V.off[q.i] = { at: g.t, x: q.x, y: q.y, vx: q.vx, vy: q.vy }; V.msg = `${name(q.i)} is off!`; g.fx("slide-whistle"); g.voice(g.players[q.i].char, "aww"); if (!q.i) g.buzz([90, 40, 160]); }));
            g.after(secs, () => { V.pos = frames[frames.length - 1]; V.run = null; V.shrink = g.t; if (!fin || drop.length) { g.fx("xt-crack"); g.shake(8); } V.size = nx == null ? SIZE[SIZE.length - 1] : nx; drop.forEach((q, m) => g.after(m * .16, () => { V.off[q.i] = { at: g.t, x: q.x, y: q.y, vx: q.x * .5, vy: q.y * .5 }; g.voice(g.players[q.i].char, "aww"); })); V.msg = names.length ? names.length > 2 ? `${names.length} saucers gone!` : `${names.join(" and ")} ${names.length > 1 ? "are" : "is"} out!` : "Everyone's still on!"; V.out = gone; });
          });
        });
      }
      let stop = 0;
      function win() { ph = "win"; t = 0; const w = alive[0]; show(() => { V.won = w; V.msg = `${name(w)} wins!`; g.confetti(); g.fx("cheer"); g.voice(g.players[w].char, "yay"); }); }

      /* --- drawing --- */
      const CY = 424, MID = 195;
      function craft(c, i, x, y, k = 1, r = 0, mood = "idle") { const w = 104 * k, s = g.seatOf(i); c.save(); c.translate(x, y); if (r) c.rotate(r); const [pw, ph_] = g.size("x-saucer_red"), h = w * ph_ / pw; g.spr(SAUCERS[s], 0, 24 * k, w, { ay: 1 }); g.who(K.ch(i), mood, 0, 8 * k, 84 * k, { shadow: 0, ride: 1, key: "s" + i }); c.beginPath(); c.rect(-w, -7 * k, w * 2, 60 * k); c.clip(); g.spr(SAUCERS[s], 0, 24 * k, w, { ay: 1 }); c.restore(); }
      function arrow(c, x, y, ax, ay, col) { const d = Math.hypot(ax, ay * SQ); if (d < 12) return; const x1 = x + ax, y1 = y + ay * SQ, a = Math.atan2(ay * SQ, ax); [[17, g.INK], [10, col]].forEach(([w, q]) => { c.strokeStyle = c.fillStyle = q; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(x, y); c.lineTo(x1 - Math.cos(a) * 20, y1 - Math.sin(a) * 20); c.stroke(); c.save(); c.translate(x1, y1); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.lineTo(-26, -17); c.lineTo(-26, 17); c.closePath(); c.fill(); c.lineWidth = w - 9; if (w > 10) c.stroke(); c.restore(); }); }
      function scene(c) {
        if (V.won >= 0) { craft(c, V.won, MID, 520, 3, Math.sin(g.t * 3) * .06, "happy"); return; }
        const [pw, ph_] = g.size("xt-ring"), q = clamp((g.t - V.shrink) / .5), size = V.size, full = size * 2, w = full * 1.052, h = w * ph_ / pw; // the picture is a little wider than the ring in it
        g.spr("xt-ring", MID, CY + Math.sin(g.t * 1.3) * 4, w, { ay: .468 });
        if (V.shrink > 0 && q < 1) { c.globalAlpha = 1 - q; c.strokeStyle = "#ff4f6d"; c.lineWidth = 26; c.beginPath(); c.ellipse(MID, CY + q * q * 240, size + 22, (size + 22) * SQ, 0, 0, 7); c.stroke(); c.globalAlpha = 1; }
        const warn = !V.run && V.next && V.next < size; if (V.next && V.next < size) { c.fillStyle = `rgba(255,48,72,${warn ? .3 + Math.sin(g.t * 5) * .1 : .3})`; c.beginPath(); c.ellipse(MID, CY, size - 6, (size - 6) * SQ, 0, 0, 7); c.ellipse(MID, CY, V.next, V.next * SQ, 0, 0, Math.PI * 2, true); c.fill(); }
        const f = V.run ? Math.min(V.run.length - 1, Math.floor((g.t - V.runAt) * 60)) : 0, P = V.run ? V.run[f] : V.pos; if (V.run && V.knocks) while (V.knocks.length && V.knocks[0].f <= f) { const k = V.knocks.shift(), [x, y] = K.at(MID + k.x, CY + k.y * SQ); if (k.v > 60) { g.fx("xt-bonk", { vol: clamp(k.v / 420, .35, 1) }); g.shake(clamp(k.v / 50, 2, 11)); g.burst(x, y, ["#fff2a8", "#8ffbff", "#fff"], 10, { v: 220 }); } }
        const list = K.seats.map(i => { const o = V.off[i]; if (!o) return { i, x: P[i][0], y: P[i][1], z: P[i][1] }; const a = g.t - o.at; return a > 1.4 ? null : { i, x: o.x + o.vx * a * .9, y: o.y + o.vy * a * .9, z: o.y < 0 ? -999 : 999, a, off: 1 }; }).filter(Boolean).sort((a, b) => a.z - b.z);
        const body = q => { const x = MID + q.x, y = CY + q.y * SQ + (q.off ? 620 * q.a * q.a : Math.sin(g.t * 2.4 + q.i * 2) * 3); if (!q.off) g.shadow(x, y + 16, 44, .28); craft(c, q.i, x, y, q.off ? Math.max(.25, 1 - q.a * .5) : 1, q.off ? q.a * 7 : 0, q.off ? "sad" : "idle"); };
        list.forEach(body);
        if (g.watch) list.forEach(q => { if (!q.off) K.label(name(q.i), MID + q.x, CY + q.y * SQ + 26, 116); });
        if (V.aims) V.alive.forEach(i => { const e = g.ease.out((g.t - V.aimAt) * 3); arrow(c, MID + V.pos[i][0], CY + V.pos[i][1] * SQ, V.aims[i][0] * e, V.aims[i][1] * e, LINE[g.seatOf(i)](g)); });
      }
      const scale = () => 390 / 800;
      return {
        start() { alive = K.seats.slice(); fresh(); }, get aim() { return aim; }, pos,
        down(p) { if (ph === "aim" && alive.includes(0)) drag = { x: p.x, y: p.y, a: aim.slice() }; }, move(p) { if (!drag || ph !== "aim") return; const s = scale(), x = (p.x - drag.x) / s * 1.25, y = (p.y - drag.y) / s / SQ * 1.25; if (Math.hypot(p.x - drag.x, p.y - drag.y) > 8) aim = tidy(x, y); }, up() { drag = null; },
        tap(id) { if (id === "ok" && ph === "aim" && !sent) { g.fx("tap"); send(); } },
        step(dt) {
          t += dt; if (ph === "aim") { if (!alive.includes(0)) { if (t > .5) send(); } else { g.clock(SECS - t, SECS); if (t > SECS) send(); } }
          else if (ph === "run") { if (t > stop + K.lag()) { if (over) win(); else fresh(); } }
          else if (ph === "win" && t > 2.6 + K.lag()) { ph = "end"; g.scores = g.players.map((_, i) => K.beaten(outs.map(q => [q]), i)); g.score = g.scores[0]; g.finish(); }
        },
        draw(c) {
          const me = alive.includes(0), go_ = ph === "aim" && me, bot = g.H - 74 - (go_ ? 86 : 0); K.stage(c, g.top + 56, bot, 90, () => { scene(c); if (go_ && V.won < 0 && !V.run && !V.aims) { const x = MID + pos[0].x, y = CY + pos[0].y * SQ; c.lineWidth = 5; c.strokeStyle = "#fff"; c.setLineDash([10, 9]); c.lineDashOffset = -g.t * 24; c.beginPath(); c.ellipse(x, y + 8, 64, 40, 0, 0, 7); c.stroke(); c.setLineDash([]); arrow(c, x, y, aim[0] / FULL * REACH, aim[1] / FULL * REACH, LINE[g.seatOf(0)](g)); } });
          if (go_) g.button("ok", 60, g.H - 160, 270, 74, aim[0] || aim[1] ? "Ready!" : "Stay put", { col: aim[0] || aim[1] ? g.GREEN : g.BLUE, size: 30 });
          K.bar(go_ ? aim[0] || aim[1] ? "Happy with that? Tap Ready" : "Drag anywhere to aim" : V.msg || (ph === "wait" || ph === "aim" ? me ? "Waiting for the others…" : "They're aiming…" : "Eyes on the TV!"), go_); K.row(V.out, i => !i && V.won < 0);
        },
        watch(c) { scene(c); K.text(V.msg || "Everyone's aiming…", 76, V.won >= 0 ? g.GOLD : "#fff"); if (!V.msg && V.next && V.won < 0) g.text("The red edge drops off after this go", 195, 122, 27, { body: 1, max: 800 }); },
      };
    },
  });

  /* ---------- T3. Shh! It's Asleep: creep while it snores, freeze when an eye opens ---------- */
  Fair.add({
    id: "shh", only: "space", name: "Shh! It's Asleep", skill: "nerve", icon: "xt-beast_sleep", bg: "xcave", secs: 0, most: 90, unit: "% there", group: true, duel: true, tv: true, live: true, fits: [2, 6], music: "ff-sneak", noScore: true, poses: ["fly"],
    how: ["Hold the button to creep to the treasure. The longer you hold, the faster you go.", "Let go when its eye starts to open. If it sees you move, it's back to the start!"], art: ["xt-beast_sleep", "xt-beast_half", "xt-beast_glare", "xt-hoard"],
    make(g) {
      // Everybody is at it at once, so nobody waits for anybody. Each phone looks after its own creeper and tells the others how far it has got.
      // The eye opens at a time all the phones know. A phone shows it LAG later, when the TV does, and gives REACT more to let go: so the TV being behind never catches anyone out.
      const K = kit(g), { n, name } = K, SECS = 60, REACT = .85, GLARE = 1.5, L = K.lag(), WARN = L + REACT, HOP = .9;
      const naps = []; for (let s = 1.2, k = 0; s < SECS + 8; k++) { const len = g.rf(lerp(3.2, 2.2, clamp(k / 6)), lerp(6, 4.4, clamp(k / 6))), stir = len > 3.4 && g.rnd() < .45 ? s + g.rf(1.2, len - 1.6) : -9; naps.push({ s, open: s + len, glare: s + len + WARN, end: s + len + WARN + GLARE, stir }); s += len + WARN + GLARE; }
      const slip = {}; K.seats.forEach(i => { const q = Array.from({ length: naps.length }, () => ({ go: g.rf(.25, .9), stop: g.rnd() < .14 ? 9 : g.rf(.15, .7), shy: g.rnd() < .5 })); q.pace = g.rf(.84, 1.06); slip[i] = q; }); // how each pretend player will do, nap by nap
      const nap = t => naps.find(q => t < q.end) || naps[naps.length - 1], mood = t => { const q = nap(t); return t < q.open ? "sleep" : t < q.glare ? "half" : "glare"; };
      const P = g.players.map(() => ({ x: 0, v: 0, hold: 0, back: -9, from: 0, n: 0, at: 0, seen: 0, got: 0 })); let holding = false, ph = "go", t = 0, over = false, was = "sleep", won = -1, prize = true, snore = 0, stirred = -9, sent = -9;
      const speed = h => lerp(.03, .078, clamp(h / 2.4));
      function caught(i) { const p = P[i]; if (g.t - p.back < HOP) return; p.from = p.x; p.back = g.t; p.x = 0; p.hold = 0; p.n++; const quiet = !g.watch && i; if (!quiet) { g.fx("ff-tiptoe"); g.voice(K.ch(i), "aww"); } if (!i) { holding = false; g.buzz([90, 40, 160]); } }
      // One creeper's next moment. push: are they trying to move?
      function creep(p, push, dt, i) { if (p.got || g.t - p.back < HOP) { p.hold = 0; p.v = 0; return; } if (push && mood(g.t) === "glare") return caught(i); p.hold = push ? p.hold + dt : 0; p.v = push ? speed(p.hold) * (g.players[i].bot && i ? slip[i].pace : 1) : 0; p.x += p.v * dt; if (p.x >= 1) { p.x = 1; p.got = g.t; } }
      function pretend(i) { const q = nap(g.t), s = slip[i][naps.indexOf(q)] || slip[i][0], T = g.t - L; if (T < q.s + s.go || g.t >= q.end) return false; if (q.stir > 0 && s.shy && T > q.stir + .3 && T < q.stir + 1.1) return false; return T < q.open + s.stop; }
      function finish(all) {
        const v = all.map(q => +q || 0), best = v.slice().sort((a, b) => b - a), top = best[0]; g.scores = v.map(q => q >= 1000 ? 100 - best.indexOf(q) : Math.min(94, Math.round(q * .94 / 10))); g.score = g.scores[0]; const w = v.map((q, i) => i).filter(i => v[i] === top).sort((a, b) => g.seatOf(a) - g.seatOf(b));
        ph = "win"; t = 0; won = -2; const f = () => { won = w[0]; prize = top >= 1000; if (prize) { g.confetti(); g.fx("coins"); } g.fx("cheer"); g.voice(K.ch(won), "yay"); }; if (!g.watch && g.real) g.after(LAG(), f); else f();
      }
      const said = () => prize ? `${name(won)} got the treasure!` : `Time's up! ${name(won)} got the closest`;
      const E = () => g.watch || { l: -205, r: 595 };
      const lane = i => { const s = g.seatOf(i); const w = g.watch ? Math.min(270, (n - 1) * 78) : 104, mid = g.watch ? 530 : 618; return mid + (n > 1 ? s / (n - 1) - .5 : 0) * w; }, X = (x, i) => { const e = E(); return (i == null ? 0 : g.seatOf(i) % 2 * 52 - 26) + lerp(e.l + (g.watch ? 172 : 70), e.r - (g.watch ? 610 : 490), x); };
      function scene(c, T) {
        const e = E(), m = won >= 0 ? "sleep" : mood(T), q = nap(T), st = q.stir > 0 && T > q.stir && T < q.stir + .8, bw = g.watch ? 640 : 500, bx = e.r - bw / 2 + 14, by = g.watch ? 610 : 640, br = m === "sleep" ? Math.sin(T * 2.1) * .018 : m === "half" ? 0 : Math.sin(g.t * 34) * .004;
        if (!g.watch) { c.fillStyle = "#7c61c8"; g.rr(-260, 520, 920, 230, 70); c.fill(); }
        g.shadow(bx, by - 6, bw * .45, .3); g.spr("xt-beast_" + m, bx + (st ? Math.sin(g.t * 38) * 3 : 0), by, bw, { ay: 1, sy: 1 + br, sx: 1 - br * .5 }); const [pw, ph_] = g.size("xt-beast_sleep"), bh = bw * ph_ / pw, nx = bx - bw * .245, ny = by - bh * .3;
        if (m === "sleep" && !st) { const b = .5 + .5 * Math.sin(T * 2.1); c.fillStyle = "rgba(200,240,255,.5)"; c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 3; c.beginPath(); c.arc(nx - 18 - b * 14, ny - 4, 8 + b * 20, 0, 7); c.fill(); c.stroke(); for (let i = 0; i < 3; i++) { const z = (T * .4 + i / 3) % 1; c.globalAlpha = Math.sin(z * 3.14); g.text("Z", nx - 20 - z * 60 + Math.sin(z * 6) * 14, by - bh - 4 - z * 90 + 50, 26 + z * 30, { col: "#d9f4ff" }); } c.globalAlpha = 1; }
        if (st || m === "half") g.text(st ? "Hmm?" : "Huh?", nx + 10, by - bh - 22, 44, { col: g.GOLD }); if (m === "glare") g.text("!", nx + 10, by - bh - 24, 78 + Math.sin(g.t * 20) * 5, { col: g.RED, stroke: "#fff" });
        if (won < 0 || ph === "end") g.spr("xt-hoard", X(1) + (g.watch ? 92 : 80), g.watch ? 648 : 672, 134, { ay: 1 });
        if (m === "glare" && won < 0) { c.fillStyle = "rgba(255,70,60,.16)"; c.beginPath(); c.moveTo(nx + 10, by - bh * .68); c.lineTo(e.l, g.watch ? 330 : 500); c.lineTo(e.l, 700); c.lineTo(X(1) + 60, 700); c.fill(); }
        K.seats.forEach(i => { const p = P[i], y = lane(i), b = (g.t - p.back) / HOP, x = b < 1 && b >= 0 ? lerp(p.from, 0, g.ease.io(b)) : i || g.watch ? p.seen : p.x, h = 112 + (y - 566) * .14; if (won === i) return; if (b >= 0 && b < 1) g.spr(`c-${K.ch(i)}-fly`, X(x, i), y - 60 - Math.sin(b * 3.14) * 210, 0, { h: h * 1.2, r: -b * 12, key: "l" + i, still: 1 }); else { const go = p.v > 0; g.who(K.ch(i), m === "glare" && won < 0 ? "sad" : "idle", X(x, i), y - (go ? Math.abs(Math.sin(g.t * 9)) * 7 : 0), h, { key: "l" + i, still: m !== "sleep" && !go }); } p.tag = [X(x, i), y]; });
        if (g.watch) K.seats.forEach(i => { const q = P[i].tag; if (q && won !== i) K.label(name(i), q[0] - 92, q[1] - 44, 116); });
        if (won >= 0) { K.winner(won, 300); if (prize) g.spr("xt-hoard", 335, 660, 170, { ay: 1 }); }
      }
      return {
        hold(id, on) { if (id === "go") { holding = on; } }, get mood() { return mood(g.t - L); }, get x() { return P[0].x; }, // mood: what is on show
        step(dt) {
          t += dt; const T = g.watch ? g.t : g.t - L, m = mood(T); if (ph === "go") {
            // noises go with what is on show
            const q = nap(T); if (m === "sleep") { snore -= dt; if (T > q.s && snore < 0 && !(q.stir > 0 && T > q.stir - .4 && T < q.stir + .9)) { snore = 3; g.fx("xt-snore", { vol: .8 }); } } if (q.stir > 0 && T > q.stir && stirred !== q.stir) { stirred = q.stir; g.fx("ff-snort"); } if (m !== was) { was = m; if (m === "half") { g.fx("xt-stir"); snore = 0; } else if (m === "glare") g.fx("xt-roar"); }
            P.forEach((p, i) => {
              if (!i) creep(p, holding, dt, 0); else if (g.players[i].bot) creep(p, pretend(i), dt, i);
              else { const h = g.heard(i); if (Array.isArray(h)) { const [x, k, v] = h; if (k > p.n) { p.x = p.seen; caught(i); p.n = k; } p.x = clamp(x / 1000); p.v = v ? .05 : 0; if (x >= 1000 && !p.got) p.got = g.t; } }
              p.seen = g.t - p.back < HOP ? 0 : i && !g.players[i].bot ? Math.abs(p.seen - p.x) < .002 ? p.x : p.seen + clamp(p.x - p.seen, -dt * .3, dt * .16) : p.x;
            });
            const me = P[0]; if (g.t - sent > .25) { sent = g.t; g.share([Math.floor(me.x * 1000), me.n, me.v > 0 ? 1 : 0]); }
            g.clock(SECS - g.t, SECS); if (P.some(p => p.got) || g.t > SECS) { ph = "stop"; t = 0; g.clock(null); g.share([Math.floor(me.x * 1000), me.n, 0]); }
          } else if (ph === "stop") { P.forEach(p => { p.v = 0; }); if (t > .5) { ph = "wait"; const val = p => p.got ? 1000 + Math.max(0, Math.round((SECS + 5 - p.got) * 100)) : Math.floor(p.x * 1000); g.table(val(P[0]), (p, i) => val(P[i]), finish, .1); } }
          else if (ph === "win" && t > 2.8 + L) { ph = "end"; g.finish(); }
        },
        draw(c) {
          const T = g.t - L, m = mood(T), go = ph === "go", me = P[0], back = g.t - me.back < 1.6; K.stage(c, g.top + 56, g.H - 262, 250, () => scene(c, T));
          K.bar(won >= 0 ? said() : !go ? "Stop!" : back ? "It saw you! Back to the start" : m === "sleep" ? T < naps[0].s ? "Get ready…" : "It's snoring. Creep!" : "FREEZE! Let go!", go && m !== "sleep");
          if (won >= 0) return; const y = g.H - 246; g.card(24, y, 342, 30, { r: 15, lw: 3 }); c.fillStyle = g.GREEN; g.rr(29, y + 5, Math.max(20, 332 * me.x), 20, 10); c.fill(); g.text(me.got ? "You're there!" : `${Math.round(me.x * 100)}% of the way`, 195, y + 15, 17, { body: 1 }); g.button("go", 20, g.H - 200, 350, 176, holding && go ? "Creeping…" : "Hold to creep", { col: g.GREEN, off: !go, size: 38, sub: "Let go to freeze", subSize: 22 });
        },
        watch(c) { scene(c, g.t); const m = mood(g.t); K.text(won >= 0 ? said() : ph !== "go" ? "Stop!" : m === "sleep" ? g.t < naps[0].s ? "Shh! It's asleep…" : "Creep…" : m === "half" ? "FREEZE!" : "Nobody move…", won >= 0 ? 76 : 98, won >= 0 ? g.GOLD : m === "sleep" ? "#fff" : "#ffb0a8", m === "half" ? 64 : 50); },
      };
    },
  });

  /* ---------- T4. Crumbling Moon: pick a piece to stand on, then one drops into space ---------- */
  Fair.add({
    id: "crumble", only: "space", name: "Crumbling Moon", skill: "bluffing", icon: "xt-moon_all", bg: "xsky", secs: 0, most: 110, unit: "beaten", group: true, duel: true, tv: true, fits: [2, 6], music: "ff-tense", noScore: true, poses: ["fly"],
    how: ["Pick a piece of moon to stand on. It's a secret! Then one piece drops into space.", "Crowded pieces are much more likely to go. Last one standing wins!"], art: ["xt-moon_all", "xt-moon_0", "xt-moon_1", "xt-moon_2", "xt-moon_3", "xt-moon_4", "xt-moon_5", "xt-moon_6"],
    make(g) {
      const K = kit(g), { n, show, name } = K, SECS = 7, N = 7, WOB = 2.3; let ph = "", t = 0, alive = [], left = [0, 1, 2, 3, 4, 5, 6], on = Array(n).fill(-1), sent = false, over = false, mine = -1, goes = 0; const outs = [];
      const V = { left: left.slice(), on: Array(n).fill(-1), was: Array(n).fill(-1), hop: -9, wob: -9, seq: [], fall: -9, piece: -1, fell: [], alive: [], out: [], msg: "", won: null, pick: -9, fresh: [], grew: -9 };
      function fresh() { ph = "pick"; t = 0; sent = false; mine = -1; const a = alive.slice(), l = left.slice(); show(() => { V.alive = a; if (l.some(p => !V.left.includes(p))) { V.fresh = l.filter(p => !V.left.includes(p)); V.grew = g.t; g.fx("sp-ufo"); } V.left = l; V.msg = ""; V.wob = V.fall = -9; V.fell = []; V.pick = g.t; }); if (alive.includes(0)) { g.buzz([60, 40, 60]); g.fx("ff-bell"); } }
      // A pretend player just picks one, and now and then stays put.
      const bot = (p, i) => !alive.includes(i) ? -1 : left.includes(on[i]) && g.rnd() < .25 ? on[i] : left[Math.floor(g.rnd() * left.length)];
      function send(v) { if (sent) return; sent = true; ph = "wait"; g.clock(null); g.table(v, bot, land, .4); }
      function land(all) {
        const was = on.slice(); K.seats.forEach(i => { if (!alive.includes(i)) return; const v = all[i]; on[i] = left.includes(v) ? v : left.includes(on[i]) ? on[i] : left[g.ri(0, left.length - 1)]; }); // too slow: stay where you are
        const crowd = left.map(p => alive.filter(i => on[i] === p).length), most = Math.max(...crowd), w = crowd.map(k => !k ? 1 : k === alive.length ? .15 : k * 3), sum = w.reduce((a, b) => a + b, 0); let r = g.rnd() * sum, k = 0; while (k < w.length - 1 && r >= w[k]) r -= w[k++];
        const piece = left[k], fell = K.seats.filter(i => alive.includes(i) && on[i] === piece), seq = []; for (let q = 0; q < 9; q++) { let v; do v = left[g.ri(0, left.length - 1)]; while (left.length > 1 && v === (seq.length ? seq[seq.length - 1] : -1)); seq.push(v); } if (left.length > 1 && seq[8] === piece) seq.pop(); seq.push(piece);
        const here = on.slice(); left = left.filter(p => p !== piece); const stay = left.slice(); alive = alive.filter(i => !fell.includes(i)); if (fell.length) outs.push(fell); over = alive.length < 2 || ++goes > 9; if (!over && left.length < 2) left = [0, 2, 4, 6]; /* down to one piece and still two people: more moon floats up */ g.score = K.beaten(outs, 0); const gone = outs.flat(), big = most > 1, al = alive.slice(), all_ = !alive.length;
        ph = "land"; t = 0; show(() => {
          V.was = was; V.on = here; V.hop = g.t; V.msg = "Everybody hop!"; g.fx("ff-hop"); g.after(.55, () => { g.fx("sp-land", { vol: .6 }); g.shake(5); });
          g.after(1.3, () => { V.wob = g.t; V.seq = seq; V.msg = big ? "That one looks full…" : "Which one's going?"; g.fx("xt-quake"); g.fx("drumroll-short"); });
          g.after(1.3 + WOB, () => { V.fall = g.t; V.piece = piece; V.fell = fell; V.left = stay; V.alive = al; V.out = gone; V.msg = all_ ? "They've ALL gone!" : fell.length ? fell.length > 2 ? `${fell.length} people gone!` : `Bye bye, ${fell.map(name).join(" and ")}!` : "Nobody on it. Phew!"; g.fx("xt-crack"); g.shake(16); if (fell.length) { g.fx("slide-whistle"); g.after(.2, () => fell.slice(0, 2).forEach(i => g.voice(K.ch(i), "aww"))); } else g.fx("ooh"); g.buzz(fell.includes(0) ? [90, 40, 160] : 40); const s = spot(piece), [x, y] = K.at(s.x, s.y); g.burst(x, y, ["#ffe58a", "#e79a3c", "#c9742a"], 26, { v: 330, r: 8 }); });
        });
      }
      function win() { ph = "win"; t = 0; const w = alive.length ? alive.slice() : outs[outs.length - 1].slice(); show(() => { V.won = w; V.msg = w.length > 1 ? "It's a draw!" : `${name(w[0])} wins!`; g.confetti(); g.fx("cheer"); g.voice(K.ch(w[0]), "yay"); }); }

      /* --- drawing --- */
      const MW = 790, MX = 195, MY = 408, SPOT = [[0, 0], [.19, -.245], [-.19, -.245], [-.36, .0], [-.19, .24], [.19, .24], [.36, .0]]; // the middle of each piece's top, as parts of the picture's width from its centre
      const spot = p => ({ x: MX + SPOT[p][0] * MW, y: MY + (SPOT[p][1] - .035) * MW * .76 }), stand = (p, i, on_) => { if (p < 0) return { x: MX + (g.seatOf(i) - (n - 1) / 2) * 90, y: 900 }; const l = K.seats.filter(q => on_[q] === p && (V.alive.includes(q) || V.fell.includes(q))), k = l.indexOf(i), m = l.length, s = spot(p), q = m > 1 ? (k - (m - 1) / 2) * Math.min(64, 150 / m) : 0; return { x: s.x + q, y: s.y + 26 + (m > 2 ? (k % 2) * 26 - 13 : 0) }; };
      const rumble = p => { const w = (g.t - V.wob) / WOB, load = V.on.filter((q, i) => q === p && V.alive.includes(i)).length; if (V.wob < 0 || V.fall > 0) return load > 1 && V.hop > 0 && V.fall < 0 && ph !== "pick" ? { d: Math.sin(g.t * 30) * load * .7, lit: 0 } : { d: 0, lit: 0 }; const k = Math.min(V.seq.length - 1, Math.floor(Math.pow(clamp(w), .72) * V.seq.length)); return V.seq[k] === p ? { d: Math.sin(g.t * 60) * 5, lit: 1 } : { d: Math.sin(g.t * 34 + p) * 1.2, lit: 0 }; };
      function scene(c, pickable) {
        if (V.won) { V.won.forEach((i, k) => g.who(K.ch(i), "happy", 195 + (k - (V.won.length - 1) / 2) * Math.min(210, 700 / V.won.length), 640, V.won.length > 1 ? 210 : 330, { key: "w" + i })); return; }
        const f = V.fall > 0 ? g.t - V.fall : -1, order = [1, 2, 0, 6, 3, 5, 4], bob = Math.sin(g.t * 1.1) * 5, [pw, ph_] = g.size("xt-moon_all"), draw = (p, dy, r, a) => { const q = rumble(p), s = spot(p), x = MX + q.d; c.save(); if (r) { c.translate(s.x, s.y + dy); c.rotate(r); c.translate(-s.x, -s.y - dy); } g.spr("xt-moon_" + p, x, MY + dy + bob, MW, { a }); if (q.lit) g.spr("xt-moon_" + p, x, MY + dy + bob, MW, { tint: "#ff3048", a: .42 }); c.restore(); };
        const folk = l => l.map(i => { const h = clamp((g.t - V.hop) / .55), a = stand(V.was[i], i, V.was), b = stand(V.on[i], i, V.on), same = V.was[i] === V.on[i], x = lerp(a.x, b.x, g.ease.io(h)), y = lerp(a.y, b.y, h) - Math.sin(h * 3.14) * (same ? 40 : 150); return { i, x, y: y + bob, h, d: rumble(V.on[i]).d }; }).sort((a, b) => a.y - b.y);
        if (f >= 0 && f < 1.6 && V.piece >= 0) { const back = SPOT[V.piece][1] < -.1; if (back) falling(f); order.forEach(p => { if (V.left.includes(p)) draw(p, 0); }); if (!back) falling(f); } else order.forEach(p => { if (V.left.includes(p)) draw(p, V.fresh.includes(p) ? (1 - g.ease.out((g.t - V.grew) / 1.2)) * 620 : 0); });
        function falling(f) { const dy = 760 * f * f, r = f * .5 * (V.piece % 2 ? 1 : -1), a = clamp((1.5 - f) * 2.5); if (a <= 0) return; draw(V.piece, dy, r, a); V.fell.forEach((i, k) => { const s = stand(V.on[i], i, V.on), up = Math.max(0, 1 - Math.abs(f - .22) / .22) * 60; g.spr(`c-${K.ch(i)}-fly`, s.x + (k - (V.fell.length - 1) / 2) * f * 90, s.y - 60 - up + Math.max(0, f - .3) * Math.max(0, f - .3) * 900, 0, { h: 130, r: Math.sin(f * 14) * .5, a: clamp((1.6 - f) * 2.5), key: "m" + i, still: 1 }); }); }
        if (V.hop > 0) { const l = folk(V.alive); l.forEach(q => g.who(K.ch(q.i), q.h < 1 ? "happy" : V.wob > 0 && V.fall < 0 ? "sad" : V.fall > 0 ? "happy" : "idle", q.x + q.d, q.y - (pickable ? 16 : 0), pickable ? 92 : 112, { key: "m" + q.i, still: q.h < 1 })); if (g.watch) l.slice().sort((a, b) => a.x - b.x).forEach((q, k) => K.label(name(q.i), q.x, q.y + 4 + (k % 2) * 26, 112)); }
        else if (!pickable) V.alive.forEach(i => { const s = g.seatOf(i), x = MX + (s - (n - 1) / 2) * 104; g.who(K.ch(i), "idle", x, MY + 14 + (s % 2) * 34 + bob, 112, { key: "m" + i }); if (g.watch) K.label(name(i), x, MY + 18 + (s % 2) * 34 + bob, 112); });
        const num = (p, k) => { const s = spot(p); g.text(p + 1, s.x, s.y + bob + (pickable && V.alive.some(i => V.on[i] === p) ? 40 : 0), k, { col: "#fff" }); }; const picking = V.wob < 0 && V.fall < 0 && V.hop < V.pick; if (pickable || picking) V.left.forEach(p => { if (pickable || !V.alive.some(i => V.on[i] === p)) num(p, pickable ? 60 : 46); });
      }
      return {
        start() { alive = K.seats.slice(); fresh(); },
        tap(id) { const v = +id.slice(1); if (id[0] === "p" && ph === "pick" && alive.includes(0) && !sent && left.includes(v)) { mine = v; g.fx("tap"); send(v); } },
        step(dt) {
          t += dt; if (ph === "pick") { if (!alive.includes(0)) { if (t > .5) send(-1); } else { g.clock(SECS - t, SECS); if (t > SECS) send(-1); } }
          else if (ph === "land") { if (t > 1.3 + WOB + 2 + K.lag()) { if (over) win(); else fresh(); } }
          else if (ph === "win" && t > 2.6 + K.lag()) { ph = "end"; g.scores = g.players.map((_, i) => alive.includes(i) ? n - alive.length : K.beaten(outs, i)); g.score = g.scores[0]; g.finish(); }
        },
        draw(c) {
          const me = alive.includes(0), go = ph === "pick" && me && !sent; K.stage(c, g.top + 56, g.H - 74, 60, () => scene(c, go)); if (go) left.forEach(p => { const s = spot(p), [x, y] = K.at(s.x, s.y); g.hit("p" + p, x - 48, y - 40, 96, 80); });
          K.bar(go ? "Which piece? Tap it. No telling!" : V.msg || (ph === "wait" || ph === "pick" ? me ? `You picked ${mine + 1}. Eyes on the TV!` : "They're choosing…" : "Eyes on the TV!"), go); K.row(V.out, i => !i && !V.won);
        },
        watch(c) { scene(c); K.text(V.msg || (V.grew > 0 && g.t - V.grew < 2.5 ? "Here comes some more moon!" : "Everyone's choosing…"), 76, V.won ? g.GOLD : "#fff"); },
      };
    },
  });
})();
