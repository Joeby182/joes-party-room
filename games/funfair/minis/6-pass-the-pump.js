/* Pass the Pump */
(function () {
  "use strict";
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;

  // What is being pumped up, on each map. A map picks its own with Fair.theme = "space"; anything else gets the balloon.
  // pics: calm, worried, terrified. bits: the colours it bursts into.
  const LOOKS = {
    funfair: { pics: ["giant_0", "giant_1", "giant_2"], bg: "bigtop", bits: ["#e2342d", "#ff8a1c", "#ffc42e", "#fff"], thing: "balloon", bang: "POP!" },
    space: { pics: ["egg_0", "egg_1", "egg_2"], bg: "xship", bits: ["#7ee06a", "#7b3ff2", "#fffbd0", "#b7ea3a"], thing: "egg", bang: "SPLAT!" },
  };
  const look = () => LOOKS[Fair.theme] || LOOKS.funfair;

  /* ---------- 35. Pass the Pump: one giant balloon, everybody takes a turn, whoever pops it is out ---------- */
  Fair.add({
    id: "passpump", most: 230, name: "Pass the Pump", skill: "nerve", icon: "giant_1", bg: "bigtop", secs: 0, unit: "beaten", group: true, duel: true, tv: true, fits: [2, 6], music: "ff-tense", noScore: true, poses: ["fly", "go"],
    how: ["One giant balloon, and you all take turns. Give it 1, 2 or 3 pumps.", "Whoever pops it is out. Last one standing wins!"], art: ["giant_0", "giant_1", "giant_2", "egg_0", "egg_1", "egg_2", "pump", "pumphandle"],
    make(g) {
      const n = g.players.length, TWO = n === 2, PUMP = .42, SECS = 5, SLOW = 2.5, BUDGET = 44, L = look(), name = i => g.players[i].name;
      /* --- what is really happening: the same on every phone, so it only uses g.rnd and the answers from g.table --- */
      let ph = "", t = 0, alive = [], at = 0, size = 0, limit = 9, most = 9, jit = 0, used = 0, left = 0, mine = 0, told = false; const out = [], wins = Array(n).fill(0), slept = Array(n).fill(false);
      const ring = g.shuffle(g.players.map((_, i) => i)).map(g.fromSeat), nerve = g.players.map(() => g.rf(-.08, .1)), cur = () => alive[at], secs = () => slept[cur()] ? SLOW : SECS;
      // How frightened the balloon looks. Partly the truth and partly just its size, so it's a warning and not a promise.
      const fear = () => size ? clamp(.55 * size / limit + .45 * size / most + jit, 0, 1) : 0;
      /* --- what is on show. The TV plays things back about a second late, so the phones hold their pictures and noises back to match --- */
      const LAG = Fair.BEHIND || 1, show = f => !g.watch && g.real ? g.after(LAG, f) : f();
      const V = { alive: [], cur: 0, size: 0, fear: 0, face: 0, big: 0, turn: -9, pump: -9, born: -9, bang: -9, flew: -1, msg: "", won: -1, out: [], x: {}, creak: 0, glide: .14, drawn: 0, secs: SECS, wins: Array(n).fill(0) };

      // The first go can never pop it. The more people still in, the bigger it can get, but the whole game has only so many pumps in it.
      function fresh() {
        const games = TWO ? 3 - wins[0] - wins[1] : alive.length - 1; most = clamp(Math.floor((BUDGET - used) / games), 6, alive.length + 6); limit = g.ri(4, most); jit = g.rf(-.07, .07); size = 0;
        show(() => { V.size = V.fear = V.big = 0; V.born = g.t; V.bang = -9; V.flew = -1; g.fx("ff-squeak"); }); turn();
      }
      function turn() { ph = "pick"; t = 0; told = false; mine = 0; const c = cur(), q = alive.slice(), s = secs(); const f = () => { V.cur = c; V.alive = q; V.turn = g.t; V.secs = s; V.msg = ""; }; f(); if (!c) { g.buzz([60, 40, 60]); g.fx("ff-bell"); } }
      // A pretend player looks at the same frightened face as everyone else, and never knows more than that.
      const bot = (p, i) => { if (i !== cur()) return 0; const f = fear() + nerve[g.seatOf(i)], r = g.rnd(); return f < .4 ? 1 + Math.floor(r * 3) : f < .66 ? (r < .5 ? 1 : r < .9 ? 2 : 3) : r < .88 ? 1 : 2; };
      function tell(v) { if (told) return; told = true; mine = v; g.clock(null); g.table(v, bot, all => pumps(all[cur()]), cur() ? 1 : .05); }
      function pumps(v) { const c = cur(); slept[c] = v < 0; left = v < 0 || !v ? 1 : clamp(Math.round(v), 1, 3); const k = left, auto = v < 0; ph = "pump"; t = PUMP; show(() => { V.msg = auto ? "Too slow! 1 pump" : k > 1 ? `${k} pumps!` : "1 pump!"; V.turn = -9; }); }
      function puff() {
        size++; used++; left--; const s = size, f = fear(), c = cur();
        if (size >= limit) return pop(c);
        show(() => { V.size = s; V.fear = f; V.pump = g.t; g.fx("ff-pump", { rate: .9 + s * .04 }); if (f > .45) g.after(.16, () => g.fx("ff-creak", { rate: 1 + f * .4, vol: .4 + f * .5 })); if (f > .7) g.buzz(25); });
        if (!left) { ph = "settle"; t = 0; if (f > .74) show(() => g.after(.2, () => { V.msg = "Phew!"; g.voice(g.players[c].char, "yay", { vol: .7 }); })); }
      }
      function pop(c) {
        ph = "pop"; t = 0; left = 0; let over = false;
        if (TWO) { const o = c ? 0 : 1; wins[o]++; over = wins[o] > 1; at = alive.indexOf(c); } else { out.push(c); const k = alive.indexOf(c); alive = alive.filter(i => i !== c); at = k % alive.length; over = alive.length === 1; }
        g.score = TWO ? wins[0] : out.includes(0) ? out.indexOf(0) : out.length; const w = wins.slice(), gone = out.slice(), stay = alive.slice(); done = over;
        show(() => {
          const s = spot(), H = tall(); V.pump = g.t; V.bang = g.t; V.flew = c; V.out = gone; V.alive = stay; V.wins = w; V.msg = TWO ? `${name(c)} popped it!` : `${name(c)} is out!`; g.fx("ff-bang"); g.fx("pop"); g.shake(20); g.flash("#fff", .7); g.buzz(c ? 60 : [90, 40, 160]);
          g.burst(s.x, s.y - H * .55, L.bits, 60, { v: g.watch ? 620 : 460, r: 9, sq: 1, life: 1 }); g.after(.12, () => g.voice(g.players[c].char, "aww")); g.after(.25, () => g.fx("slide-whistle"));
        });
      }
      let done = false;
      function win() { ph = "win"; t = 0; const w = TWO ? (wins[0] > wins[1] ? 0 : 1) : alive[0]; show(() => { V.won = w; V.alive = [w]; V.cur = w; V.msg = `${name(w)} wins!`; if (TWO) V.out = [1 - w]; g.confetti(); g.fx("cheer"); g.voice(g.players[w].char, "yay"); }); }

      /* --- drawing --- */
      const P = () => g.watch ? { x: 235, y: 604, w: 150, room: 470, h: 150 } : { x: 112, y: Math.min(g.H - 178, g.by(690)), w: 104, room: 0, h: 104 };
      const spot = () => { const p = P(); return { x: p.x + p.w * .475, y: p.y - p.w * .77 }; }, tall = () => { const p = P(), room = p.room || Math.min(330, spot().y - g.top - 64); return room * (.46 + .54 * clamp(V.big / 10)); };
      function thing(c) { // the pump, and the balloon on the end of its hose
        const p = P(), s = spot(), k = clamp((g.t - V.pump) / PUMP), push = k < 1 ? Math.sin(k * Math.PI) : 0; g.shadow(p.x, p.y - 2, p.w * .55); g.spr("pumphandle", p.x - p.w * .15, p.y - p.w * (1.5 - push * .42), p.w * .44, { ay: 0 }); g.spr("pump", p.x, p.y, p.w, { ay: 1 });
        if (V.bang > 0) return; const f = V.fear, h = tall() * g.ease.back((g.t - V.born) * 3), j = clamp((f - .45) / .55), wob = Math.sin(g.t * (9 + j * 16)) * (.008 + j * .03) + (k < 1 ? Math.sin(k * 9.4) * (1 - k) * .1 : 0), o = { h, ay: 1, sx: 1 + wob, sy: 1 - wob, r: Math.sin(g.t * 1.6) * .03 + (g.watch || j ? Math.sin(g.t * 41) * j * .018 : 0) };
        const a = Math.min(1, Math.floor(V.face)), b = V.face - a; g.spr(L.pics[a], s.x, s.y + 4, 0, o); if (b > .02) g.spr(L.pics[a + 1], s.x, s.y + 4, 0, Object.assign({ a: b }, o));
      }
      const label = (s, x, y, w, col = g.CREAM) => { c0.font = '800 24px "Baloo 2",system-ui,sans-serif'; const q = c0.measureText(s).width, z = Math.min(24, 24 * (w - 16) / q); w = Math.min(w, q + 26); if (g.watch) x = clamp(x, g.watch.l + w / 2 + 6, g.watch.r - w / 2 - 6); g.card(x - w / 2, y, w, 32, { col, r: 16, lw: 3 }); g.words(s, x, y + 16, 400, z, { w: 800, mid: 1 }); }, c0 = g.c;
      function flying(c, from) { const q = (g.t - V.bang) / 1.5; if (V.flew < 0 || V.bang < 0 || q > 1) return; const e = g.ease.out(q), W = g.watch ? 520 : 150; g.spr(`c-${g.players[V.flew].char}-fly`, from.x - W * e * .8, from.y - from.h * .5 - Math.sin(q * 2.2) * (g.watch ? 560 : 430), 0, { h: from.h * 1.17 * (1 + q * 1.1), r: -q * 11, key: "fly", still: 1 }); }
      const slide = (i, x) => { const was = V.x[i]; return V.x[i] = was == null || Math.abs(was - x) < .5 ? x : lerp(was, x, V.glide); };
      const queue = () => { const k = Math.max(0, V.alive.indexOf(V.cur)); return V.alive.slice(k).concat(V.alive.slice(0, k)); }, scared = () => V.fear > .7 && V.bang < 0;
      const count = (x, y, r) => { const l = 1 - (g.t - V.turn) / V.secs; if (V.turn < 0 || l <= 0) return; c0.lineWidth = r * .3; c0.strokeStyle = g.INK; c0.beginPath(); c0.arc(x, y, r, 0, 7); c0.stroke(); c0.lineWidth = r * .2; c0.strokeStyle = l < .4 ? g.RED : g.GOLD; c0.beginPath(); c0.arc(x, y, r, -1.571, -1.571 + 6.283 * l); c0.stroke(); g.text(Math.ceil(l * V.secs), x, y + 1, r, { line: r * .25 }); };
      const headline = () => V.msg || (V.bang > 0 ? "" : `${name(V.cur)}'s go!`);

      return {
        start() { alive = ring.slice(); fresh(); },
        tap(id) { if (ph === "pick" && !cur() && !told) { g.fx("tap"); tell(+id); } },
        step(dt) {
          t += dt; V.big = lerp(V.big, V.size, 1 - Math.pow(.0009, dt)); V.face = lerp(V.face, V.fear < .42 ? 0 : V.fear < .7 ? 1 : 2, 1 - Math.pow(.002, dt));
          if (scared()) { V.creak -= dt; if (V.creak < 0) { V.creak = 1.1 + Math.random(); g.fx("ff-creak", { rate: 1.3, vol: .35 }); } }
          if (ph === "pick") { if (!cur()) { if (!told) { g.clock(secs() - t, secs()); if (t > secs()) tell(-1); } } else if (t > (g.real ? .9 : .5)) tell(0); }
          else if (ph === "pump") { if (t >= PUMP) { t = 0; puff(); } }
          else if (ph === "settle") { if (t > (g.real ? LAG + .4 : .85)) { at = (at + 1) % alive.length; turn(); } }
          else if (ph === "pop") { if (t > 1.9 + (g.real ? LAG : 0)) { if (done) win(); else fresh(); } }
          else if (ph === "win" && t > 2.4 + (g.real ? LAG : 0)) { ph = "end"; g.scores = TWO ? wins.slice() : g.players.map((_, i) => out.includes(i) ? out.indexOf(i) : n - 1); g.score = g.scores[0]; g.finish(); }
        },
        draw(c) { // on a phone: the balloon, whose go it is, and three big buttons when it's yours
          if (g.watch) return this.watch(c); const p = P(), go = ph === "pick" && !cur() && !told, front = { x: 40, y: p.y, h: p.h }; thing(c);
          if (V.won < 0 && V.alive.includes(V.cur) && V.bang < 0) g.who(g.players[V.cur].char, scared() ? "sad" : g.t - V.pump < .5 ? "go" : "idle", front.x, front.y, front.h, { key: "front" }); flying(c, front);
          if (V.won >= 0) g.who(g.players[V.won].char, "happy", 270, p.y, p.h * 1.7, { key: "front" }); if (V.bang > 0 && g.t - V.bang < 1.7) g.text(L.bang, L.bang.length > 4 ? 195 : 215, p.y - 200, 70 * g.ease.back((g.t - V.bang) * 5) + .1, { max: 340, col: g.RED, stroke: "#fff" });
          const gone = !TWO && out.includes(0) && V.out.includes(0), s = go ? "Your go! How many pumps?" : V.msg || (V.cur ? gone ? `You're out. ${name(V.cur)}'s go` : `${name(V.cur)}'s go. Eyes on the TV!` : "Here goes…"); g.card(12, g.top + 4, 366, 48, { r: 22, col: go ? g.GOLD : g.CREAM }); let z = 23; c.font = '800 23px "Baloo 2",system-ui,sans-serif'; z = Math.min(23, 23 * 340 / c.measureText(s).width); g.words(s, 195, g.top + 28, 600, z, { w: 800, mid: 1 });
          if (go) [1, 2, 3].forEach(k => g.button(String(k), 14 + (k - 1) * 123, g.H - 170, 116, 88, String(k), { col: [g.GREEN, "#ff8a1c", g.RED][k - 1], size: 44, sub: k > 1 ? "pumps" : "pump", subSize: 20 }));
          const w = 366 / n; g.card(12, g.H - 66, 366, 56, { r: 20 }); g.players.forEach((q, i) => { const x = 12 + w * (i + .5), dead = V.out.includes(i); if (i === V.cur && V.won < 0 && !dead) { c.fillStyle = g.GOLD; g.rr(x - w / 2 + 5, g.H - 61, w - 10, 46, 15); c.fill(); } g.spr(`c-${q.char}-${dead ? "sad" : "idle"}`, x - (TWO ? 24 : 0), g.H - 37, 0, { h: 50, a: dead ? .35 : 1, key: "row" + i }); if (TWO) g.words(`${V.wins[i]} of 2`, x + 34, g.H - 38, 90, 20, { w: 800, mid: 1 }); else if (dead) g.text("✗", x, g.H - 38, 30, { col: g.RED, stroke: "#fff" }); });
        },
        watch(c) { // on the TV: the queue on the left, the giant balloon in the middle, whoever is out on the right
          V.glide = 1 - Math.pow(.0002, clamp(g.t - V.drawn, 0, .2)); V.drawn = g.t; const e = g.watch, p = P(), q = queue(), gap = q.length > 1 ? Math.min(112, (p.x - 105 - e.l - 78) / (q.length - 1)) : 0, front = { x: p.x - 105, y: p.y, h: p.h }; V.out.forEach((i, m) => { if (i === V.flew && g.t - V.bang < 1.5) return; const w = Math.min(96, (e.r - 418) / Math.max(1, n - 2)), x = e.r - 58 - m * w; V.x[i] = null; g.who(g.players[i].char, "sad", x, p.y + 4, 104, { key: "q" + i }); label(name(i), x, p.y + 12 + m % 2 * 36, Math.min(130, w * 2 - 8)); });
          if (V.won < 0) for (let m = q.length - 1; m >= 0; m--) { const i = q[m]; if (V.bang > 0 && i === V.flew) { if (g.t - V.bang < 1.5) continue; } const x = slide(i, front.x - m * gap - (m ? 16 : 0)), h = m ? 118 : 150, now = !m && V.bang < 0; g.who(g.players[i].char, V.bang > 0 ? "happy" : scared() ? "sad" : now && g.t - V.pump < .5 ? "go" : "idle", x, p.y + (m ? -6 : 0), h, { key: "q" + i }); label(name(i), x, p.y + 12 + m % 2 * 36, m ? Math.min(140, gap * 2 - 8) : 140, now ? g.GOLD : g.CREAM); if (TWO) g.text(`${V.wins[i]} of 2`, x, p.y - h - 26, 24); }
          if (V.won < 0) thing(c); flying(c, front); if (V.won < 0 && V.bang < 0) count(front.x, p.y - (TWO ? 250 : 205), 30);
          if (V.won >= 0) { g.who(g.players[V.won].char, "happy", 195, p.y, 330, { key: "winner" }); }
          if (V.bang > 0 && V.won < 0 && g.t - V.bang < 1.8) g.text(L.bang, 320, 330, 150 * g.ease.back((g.t - V.bang) * 5) + .1, { col: g.RED, stroke: "#fff" });
          const s = headline(); if (s) g.text(s, 195, 74, 54, { max: 760, col: V.won >= 0 || V.msg === "Phew!" ? g.GOLD : "#fff" });
        },
      };
    },
  });
})();
