/* The funfair's mini-game engine. Every mini-game is drawn on one canvas, 390 units wide and as tall
 * as the phone, and is described by one Fair.add({...}) in minis/. The try-out page (try.html) runs
 * them on a phone alone; the board game will run the same ones on everyone's phones.
 *
 *   Fair.add({
 *     id, name, skill,          // "timing", "aim" ... used to mix the kinds of game in one sitting
 *     icon: "bell",             // picture on the menu and the start card (art/<name>.webp)
 *     how: ["Tap to swing."],   // one or two short lines
 *     secs: 30,                 // clock in seconds, or 0 when the game keeps its own time
 *     unit: "points",
 *     bot: [40, 180],           // what a pretend player scores, worst to best
 *     group: true,              // needs other people: works them out itself and fills g.scores
 *     bg: "fair", art: [...],   // pictures to have ready before it starts
 *     music: "ff-jolly",
 *     make(g) { return { step(dt), draw(c), down(p), move(p), up(p), tap(id) } }   // all optional
 *   });
 *
 * Players: g.players is everyone, you first: { name, char, col, bot }. In a group game g.table(mine, botPick, then)
 * gathers one secret choice from each player, and is the only place other people's choices come in.
 * Characters move by themselves. Any picture called c-<character>-<pose> breathes, blinks, hops when happy, sags when
 * sad and pops when the pose changes; g.who() also walks when it slides along. Options: still (don't move: a puzzle or a
 * statue), ride (sitting in something, so never walk), phase (0..1, to drive a walk by hand). See "characters in motion".
 * A finished game reports { score, scores, places }: the board turns places into tokens and the bonus dice. */
window.Fair = (function () {
  "use strict";
  const HERE = document.currentScript.src, ART = new URL("art/", HERE).href, W = 390;
  const INK = "#1d2a6b", CREAM = "#fff6e0", RED = "#e2342d", GOLD = "#ffc42e", GREEN = "#3fae49", BLUE = "#2f8df5", PINK = "#ff5fa8", PURPLE = "#7b3ff2";
  const CHARS = {
    duck: { name: "Puddle", col: "#ffc81f" }, coconut: { name: "Conk", col: "#8b5a33" }, floss: { name: "Flossie", col: "#ff8fc7" }, toffee: { name: "Toffee", col: "#e2342d" },
    teddy: { name: "Bobbin", col: "#b8742f" }, rat: { name: "Scrag", col: "#8f94a8" }, whippy: { name: "Whippy", col: "#ffe2a6" }, balloon: { name: "Squeak", col: "#2f8df5" },
    alien: { name: "Zog", col: "#7ed957" }, spaceman: { name: "Major Wobble", col: "#ff9a3c" }, robot: { name: "Bolts", col: "#4fc3d9" }, moon: { name: "Brie", col: "#f7d774" },
    star: { name: "Twinkle", col: "#ffb52e" }, cow: { name: "Moona", col: "#d9c8f2" }, rocket: { name: "Whoosh", col: "#ff6b5e" }, blob: { name: "Gloop", col: "#b06cf0" },
  };
  // The faces that turn up as passers-by in the funfair's mini-games: only the fair's own, so a phone needn't fetch everybody.
  const LOCALS = Object.keys(CHARS).slice(0, 8);
  // A map can dress a mini-game its own way: skins.space.ducks = { name, how, icon, bg, pics: { bob_yellow: "ufo_yellow" } }. The game itself doesn't change.
  // dress("space") puts those on and dress("") takes them off. inTheme(d): does this mini-game belong on the map now showing? only: "space" keeps one to that map.
  const skins = {};
  function dress(theme = "") {
    api.theme = theme; for (const d of games) { if (d.plain) { Object.assign(d, d.plain); delete d.plain; } const k = theme && skins[theme] && skins[theme][d.id]; if (!k) continue; d.plain = { pics: d.pics }; Object.keys(k).forEach(q => { d.plain[q] = d[q]; d[q] = k[q]; }); }
  }
  const inTheme = d => d.only ? d.only === api.theme : !api.theme || !!(skins[api.theme] || {})[d.id], skinned = (d, n) => d.pics && d.pics[n] || n;
  const games = [], byId = {};
  const add = def => { games.push(def); byId[def.id] = def; };

  /* ---------- pictures ---------- */
  const pics = {};
  function pic(name) {
    if (pics[name]) return pics[name];
    const im = new Image(); im.decoding = "async";
    const p = pics[name] = { im, ok: false, name };
    p.done = new Promise(r => { im.onload = () => { p.ok = true; r(); }; im.onerror = () => { setTimeout(() => delete pics[name], 5000); console.warn("No picture: " + name); r(); }; });
    im.src = ART + name + ".webp";
    return p;
  }
  const load = names => Promise.all([...new Set(names)].map(n => pic(n).done));

  /* ---------- characters in motion ---------- */
  // Loops drawn in 3D, one long picture each. [drawings, loops a second]. A pose uses its loop once that has loaded.
  const LOOPS = { walk: [8, 1.5], bw: [6, 1.6], pole: [6, 1], cheer: [6, 1.7] }, ASLOOP = { happy: "cheer" };
  const WHO = /^c-([a-z]+)-([a-z]+)$/;

  /* ---------- small helpers ---------- */
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = { out: t => 1 - Math.pow(1 - clamp(t), 3), in: t => Math.pow(clamp(t), 3), io: t => { t = clamp(t); return t * t * (3 - 2 * t); }, back: t => { t = clamp(t) - 1; return 1 + t * t * (2.7 * t + 1.7); } };
  // Same seed, same game, so every phone in a room gets the same puzzle.
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ---------- sound ---------- */
  let ac = null, soundOn = true; try { soundOn = localStorage.getItem("pr.fair.sound") !== "off"; } catch (e) {}
  const snd = window.PartyAudio ? PartyAudio.create({ pack: "funfair", ctx: () => ac, on: () => soundOn, voice: false }) : null;
  function unlock() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== "running") ac.resume(); } catch (e) {} }
  // A plain note, for rhythm games and as the stand-in when a recording hasn't loaded.
  function note(freq, len = .15, o = {}) {
    if (!soundOn || !ac || ac.state !== "running") return;
    const t = ac.currentTime + (o.at || 0), s = ac.createOscillator(), g = ac.createGain();
    s.type = o.type || "triangle"; s.frequency.setValueAtTime(freq, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.vol || .16, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    s.connect(g); g.connect(ac.destination); s.start(t); s.stop(t + len + .02);
  }
  const SPARE = { tap: [520, .06], tick: [900, .05], pop: [700, .09, 200], coin: [980, .18, 1480], right: [660, .25, 990], wrong: [220, .3, 120], whoosh: [300, .18, 700], thud: [120, .16, 60], boing: [180, .3, 520] };
  function fx(name, o) { if (snd && snd.fx(name, o)) return; const s = SPARE[name]; if (s) note(s[0] * ((o && o.rate) || 1), s[1], { to: s[2], vol: .1 }); }
  // The characters never speak: each has its own noises. kind: yay, aww, go
  // The space cast borrow the fair's noises, higher or lower, until they have their own.
  const BORROW = { alien: ["balloon", 1.3], spaceman: ["coconut", 1.12], robot: ["toffee", .78], moon: ["whippy", .84], star: ["rat", 1.22], cow: ["teddy", .74], rocket: ["floss", 1.28], blob: ["duck", .68] };
  const voice = (char, kind, o) => { const b = BORROW[char]; fx(`ch-${b ? b[0] : char}-${kind}`, b ? Object.assign({ rate: b[1] }, o) : o); };
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  function setSound(on) { soundOn = on; try { localStorage.setItem("pr.fair.sound", on ? "on" : "off"); } catch (e) {} if (snd) snd.refresh(); }

  /* ---------- drawing the characters ---------- */
  // Every canvas with characters on it gets its own troupe: tick(dt) moves time on, begin() starts a new picture.
  function actors(c, tint) {
    let cast = {}, seen = {}, now = 0;
  // One character for this frame. Which one it is: the first Puddle drawn this frame is the first Puddle drawn last frame, and so on.
  function draw(char, pose, x, y, w, o) {
    const n = seen[char] = (seen[char] || 0) + 1, key = o.key || char + n, id = char.charCodeAt(0) * .37 + char.length + n * .9;
    let a = cast[key]; if (!a || now - a.t > .25) a = cast[key] = { pose, at: -9, x, y, vx: 0, face: 1, t: now };
    const dt = now - a.t; if (dt > 0) { const v = (x - a.x) / dt; a.vx += ((Math.abs(v) > 900 ? 0 : v) - a.vx) * Math.min(1, dt * 14); a.x = x; a.t = now; }
    if (a.pose !== pose) { a.pose = pose; a.at = now; }
    const calm = o.still || o.phase != null, t = now + id; let show = pose, r = 0, sx = 1, sy = 1, up = 0, fx = !!o.fx, ph = o.phase;
    const walk = o.feet && !o.still && !o.ride && (pose === "idle" || pose === "happy") && Math.abs(a.vx) > 45;
    if (walk) { if (pic(`c-${char}-walk`).ok) { show = "walk"; fx = a.vx < 0; if (ph == null) ph = t * Math.min(2.1, .7 + Math.abs(a.vx) / 230) % 1; } else up = Math.abs(Math.sin(t * 11)) * .05; r = clamp(a.vx / 3000, -.08, .08); }
    else if (!calm) {
      if (pose === "idle") { const b = Math.sin(t * 2.7); sy = 1 + b * .016; sx = 1 - b * .011; r = Math.sin(t * 1.35) * .014; if ((t * (.9 + id % .3)) % 3.3 < .13 && pic(`c-${char}-blink`).ok) show = "blink"; }
      else if (pose === "happy") { const q = Math.abs(Math.sin(t * 5.3)), land = Math.max(0, 1 - q * 4); up = q * .075; sy = 1 + q * .035 - land * .07; sx = 1 - q * .02 + land * .06; r = Math.sin(t * 5.3) * .035; }
      else if (pose === "sad") { const b = Math.sin(t * 1.7); sy = .975 + b * .014; sx = 1.012 - b * .008; r = Math.sin(t * 1.1) * .028; }
      else if (pose === "fly") { r = Math.sin(t * 13) * .05; sy = 1 + Math.sin(t * 17) * .025; }
      else if (pose === "pull") { const b = Math.sin(t * 6); sy = 1 + b * .02; sx = 1 - b * .025; }
      else if (pose === "back" || pose === "go") { const b = Math.sin(t * 3.1); sy = 1 + b * .014; sx = 1 - b * .01; }
      const p = (now - a.at) / .34; if (p < 1) { const e = Math.sin(p * 9.4) * (1 - p) * (pose === "go" ? .17 : .12); sy *= 1 + e; sx *= 1 - e * .7; }
      if (o.ride) { r += clamp(-a.vx / 2600, -.1, .1); up = 0; }
    }
    const loop = LOOPS[show] ? show : !calm && ASLOOP[show] && pic(`c-${char}-${ASLOOP[show]}`).ok ? ASLOOP[show] : null; let p = pic(`c-${char}-${loop || show}`), k2 = loop && LOOPS[loop], i = 0;
    if (!p.ok) { p = pic(`c-${char}-${pose === "bw" ? "back" : pose === "walk" ? "idle" : pose}`); k2 = null; if (!p.ok) return 0; } // still loading: the plain pose stands in
    if (k2) i = Math.floor(((((ph == null ? t * k2[1] : ph) % 1) + 1) % 1) * k2[0]);
    const fw = k2 ? p.im.height : p.im.width, ar = p.im.height / fw; let hh = w * ar; if (o.h) { hh = o.h; w = hh / ar; }
    // turn, squash and hop from the feet, whichever point of the picture the game placed
    const ay = o.ay == null ? .5 : o.ay, foot = hh * (.925 - ay);
    c.save(); c.translate(x, y); if (o.r) c.rotate(o.r); c.scale(o.sx || 1, o.sy || 1); c.translate(0, foot - up * hh); if (r) c.rotate(r); c.scale((fx ? -1 : 1) * sx, sy); if (o.a != null) c.globalAlpha *= clamp(o.a);
    const dx = -w * (o.ax == null ? .5 : o.ax), dy = -hh * ay - foot; if (k2) c.drawImage(p.im, i * fw, 0, fw, p.im.height, dx, dy, w, hh); else c.drawImage(o.tint ? tint(p.name, o.tint) : p.im, dx, dy, w, hh); c.restore(); return hh;
  }
    return { tick(dt) { now += dt; }, begin() { seen = {}; }, draw };
  }

  /* ---------- running one mini-game ---------- */
  // opts: { players, seed, onDone(result), onQuit }
  function run(canvas, def, opts) {
    const c = canvas.getContext("2d");
    let H = 700, k = 1, raf = 0, last = 0, phase = "count", clock = 0, dead = false, uid = 0;
    const seed0 = Math.floor(opts.seed == null ? Math.random() * 1e9 : opts.seed), dice = rng(seed0); let botDice = null, round = 0; const rnd = () => (botDice || dice)(), looks = Math.random; // looks: sparkles, which needn't match between phones
    let timers = [], bits = [], floats = [], hits = [], shakeN = 0, flash = 0, flashCol = "#fff", pressed = null, own = null, scoreBump = 0, urgent = -1;

    const g = {
      W, get H() { return H; }, c, def, t: 0, score: 0, scores: null, players: opts.players, me: opts.players[0], practice: !!opts.practice,
      INK, CREAM, RED, GOLD, GREEN, BLUE, PINK, PURPLE, clamp, lerp, ease,
      rnd, ri: (a, b) => a + Math.floor(rnd() * (b - a + 1)), rf: (a, b) => a + rnd() * (b - a), pick: a => a[Math.floor(rnd() * a.length)],
      shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
      fx, voice, note, buzz, get audio() { return ac; },
      get left() { return def.secs ? Math.max(0, def.secs - g.t) : 0; },
      after(s, f) { timers.push({ at: clock + s, f }); },
      // A game that keeps its own time shows it with g.clock(secondsLeft, outOf); g.clock(null) hides it.
      clock(left, total) { own = left == null ? null : { left: Math.max(0, left), total }; },
      add(n, x, y, col) { g.score = Math.max(0, g.score + n); scoreBump = 1; if (x != null) g.float((n > 0 ? "+" : "\u2212") + Math.abs(n), x, y, col || (n > 0 ? "#fff" : "#ffb0a8")); },
      float(s, x, y, col = "#fff", size = 30) { c.font = `400 ${size}px Chango,system-ui,sans-serif`; const half = Math.min(W / 2, c.measureText(String(s)).width / 2 + 10); floats.push({ s: String(s), x: clamp(x, half, W - half), y, col, size, t: 0 }); },
      burst(x, y, cols, n = 14, o = {}) {
        cols = [].concat(cols);
        for (let i = 0; i < n; i++) { const a = looks() * 6.283, v = (o.v || 220) * (.35 + looks() * .8); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 60), r: (o.r || 5) * (.6 + looks() * .8), col: cols[i % cols.length], t: 0, life: (o.life || .7) * (.7 + looks() * .6), sq: o.sq, a: looks() * 6, g: o.g == null ? 520 : o.g }); }
      },
      confetti() { for (let i = 0; i < 90; i++) bits.push({ x: looks() * W, y: -20 - looks() * 240, vx: (looks() - .5) * 60, vy: 120 + looks() * 160, r: 5 + looks() * 4, col: [RED, GOLD, GREEN, BLUE, PINK, "#fff"][i % 6], t: 0, life: 3.4, sq: 1, a: looks() * 6, g: 40 }); },
      shake(n = 8) { shakeN = Math.max(shakeN, n); }, flash(col = "#fff", a = .6) { flash = a; flashCol = col; },
      finish() { if (phase === "play") end(); },
      // One secret choice from everybody. botPick(player, i) answers for pretend players.
      // With real people (opts.net) the TV gathers the choices. o.who says a number is a player, so it is sent as their seat in the room.
      // Each phone also works out what every other player would do as a pretend one. The TV uses the first phone's guesses for
      // pretend players and for anybody whose phone has gone quiet, so all the phones hear exactly the same answer.
      table(mine, botPick, then, wait = .7, o = {}) {
        const n = g.players.length, r = round++, out = v => o.who && typeof v === "number" && v >= 0 ? g.seatOf(v) : v, back = v => o.who && typeof v === "number" && v >= 0 ? g.fromSeat(v) : v, all = [];
        for (let s = 0; s < n; s++) { const i = g.fromSeat(s); botDice = rng(seed0 + r * 7919 + s * 104729 + 1); all[i] = i ? botPick(g.players[i], i) : mine; } botDice = null;
        if (!opts.net) return g.after(wait, () => then(all));
        const bots = {}; all.forEach((v, i) => { if (i) bots[g.seatOf(i)] = out(v); });
        opts.net.table(r, out(mine), bots, got => { if (!dead && phase === "play") then(got.map((_, i) => back(got[g.seatOf(i)]))); });
      },
      // Everyone's place round the room: seat 0 is the same person on every phone, while g.players always has you first.
      seatOf: i => (i + (opts.seat || 0)) % g.players.length, fromSeat: s => (s - (opts.seat || 0) + g.players.length) % g.players.length,
      // For live team games: tell the others a small number or list (sent about twice a second), and read what they last said (null if nothing yet).
      share(v) { if (opts.net && opts.net.share) opts.net.share(v); }, heard: i => { const v = opts.net && opts.net.heard ? opts.net.heard(g.seatOf(i)) : null; return v == null ? null : v; }, get real() { return !!opts.net; },

      /* drawing */
      // The backdrop is 390 x 780. It covers the screen and sits at the bottom; g.by(y) says where a height in the picture ended up.
      bg(name = def.bg, anchor = def.anchor == null ? 1 : def.anchor) {
        const p = pic(skinned(def, "bg-" + name)), s = Math.max(1, H / 780), oy = (H - 780 * s) * anchor; g.by = y => oy + y * s; g.bs = s;
        if (p.ok) c.drawImage(p.im, (W - W * s) / 2, oy, W * s, 780 * s); else { c.fillStyle = "#8fd3f2"; c.fillRect(0, 0, W, H); }
      },
      by: y => y, bs: 1,
      // Draw a picture w wide with its centre at x,y. o: r turn, fx flip, sx/sy stretch, a see-through, ax/ay which point sits at x,y (0..1), h fit to a height instead
      spr(name, x, y, w, o = {}) {
        name = skinned(def, name);
        const m = WHO.exec(name); if (m) return troupe.draw(m[1], m[2], x, y, w, o);
        const p = pic(name); if (!p.ok) return 0;
        const ar = p.im.height / p.im.width; let hh = w * ar; if (o.h) { hh = o.h; w = hh / ar; }
        c.save(); c.translate(x, y); if (o.r) c.rotate(o.r); c.scale((o.fx ? -1 : 1) * (o.sx || 1), o.sy || 1); if (o.a != null) c.globalAlpha *= clamp(o.a);
        c.drawImage(o.tint ? tinted(name, o.tint) : p.im, -w * (o.ax == null ? .5 : o.ax), -hh * (o.ay == null ? .5 : o.ay), w, hh); c.restore(); return hh;
      },
      size: name => { const p = pic(skinned(def, name)); return p.ok ? [p.im.width, p.im.height] : [1, 1]; },
      // A character standing with its feet at x,y. All the poses share one frame, so they line up.
      // Something sitting IN a picture: the whole picture, then whatever fn draws, then the front of the picture again on top.
      // m is the opening, as parts of the picture: { cy: how far down, rx: half its width, ry: half its height }. fn draws from the middle of it.
      inside(name, x, y, w, m, fn, o = {}) {
        const [pw, ph] = g.size(name), h = w * ph / pw, cy = y - h * (1 - m.cy), rx = w * m.rx, ry = h * m.ry; c.save(); if (o.r) { c.translate(x, y); c.rotate(o.r); c.translate(-x, -y); } g.spr(name, x, y, w, { ay: 1 });
        c.save(); c.translate(x, cy); fn(); c.restore();
        c.beginPath(); c.moveTo(x - w, cy); c.lineTo(x - rx, cy); c.ellipse(x, cy, rx, ry, 0, Math.PI, 0, true); c.lineTo(x + w, cy); c.lineTo(x + w, y + 9); c.lineTo(x - w, y + 9); c.closePath(); c.clip(); g.spr(name, x, y, w, { ay: 1 }); c.restore();
      },
      who(char, pose, x, y, h, o = {}) { if (o.shadow !== 0) g.shadow(x, y, h * .3); g.spr(`c-${char}-${pose}`, x, y + h * .085, 0, Object.assign({ h: h * 1.17, ay: 1, feet: 1 }, o)); },
      shadow(x, y, w, a = .22) { c.fillStyle = `rgba(20,24,70,${a})`; c.beginPath(); c.ellipse(x, y, w, w * .28, 0, 0, 7); c.fill(); },
      text(s, x, y, size = 24, o = {}) {
        c.font = `${o.body ? 800 : 400} ${size}px ${o.body ? '"Baloo 2"' : "Chango"},system-ui,sans-serif`; c.textAlign = o.align || "center"; c.textBaseline = "middle";
        if (o.max) { const w = c.measureText(s).width; if (w > o.max) return g.text(s, x, y, size * o.max / w, Object.assign({}, o, { max: 0 })); }
        if (o.line !== 0) { c.lineJoin = "round"; c.lineWidth = o.line || size * .24; c.strokeStyle = o.stroke || INK; c.strokeText(s, x, y); if (o.drop !== 0) c.strokeText(s, x, y + size * .07); }
        c.fillStyle = o.col || "#fff"; c.fillText(s, x, y);
      },
      // Plain dark words, wrapped to a width. Returns the height used.
      words(s, x, y, width, size = 19, o = {}) {
        c.font = `${o.w || 700} ${size}px "Baloo 2",system-ui,sans-serif`; const lines = [], ws = String(s).split(" "); let l = "";
        for (const w of ws) { if (l && c.measureText(l + " " + w).width > width) { lines.push(l); l = w; } else l = l ? l + " " + w : w; } lines.push(l);
        const lh = size * 1.18; c.textAlign = o.align || "center"; c.textBaseline = "middle"; c.fillStyle = o.col || INK; lines.forEach((q, i) => c.fillText(q, x, y + (i + .5) * lh - (o.mid ? lines.length * lh / 2 : 0))); return lines.length * lh;
      },
      rr(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); },
      card(x, y, w, h, o = {}) { const r = o.r == null ? 18 : o.r; c.fillStyle = "rgba(20,24,70,.28)"; g.rr(x, y + 5, w, h, r); c.fill(); c.fillStyle = o.col || CREAM; g.rr(x, y, w, h, r); c.fill(); c.lineWidth = o.lw || 4; c.strokeStyle = o.edge || INK; c.stroke(); },
      // A chunky push button. Pressing it calls tap(id). o: col, size, off, sub (small second line), pic
      button(id, x, y, w, h, label, o = {}) {
        const on = pressed && pressed.id === id, d = on ? 5 : 0, col = o.off ? "#a9aec4" : o.col || RED;
        c.fillStyle = INK; g.rr(x - 3, y - 3, w + 6, h + 13, 20); c.fill(); c.fillStyle = shade(col, -.32); g.rr(x, y + 6, w, h, 17); c.fill(); c.fillStyle = col; g.rr(x, y + d, w, h, 17); c.fill();
        c.fillStyle = "rgba(255,255,255,.28)"; g.rr(x + 7, y + d + 5, w - 14, Math.min(12, h * .22), 7); c.fill();
        if (o.pic) g.spr(o.pic, x + w / 2, y + d + h / 2 + (o.py || 0), o.pw || w * .7, { a: o.off ? .5 : 1 });
        if (label) g.text(label, x + w / 2, y + d + h / 2 + 1 - (o.sub ? h * .13 : 0), o.size || Math.min(26, h * .42), { max: w - 18, col: o.ink || "#fff" });
        if (o.sub) g.text(o.sub, x + w / 2, y + d + h * .77, o.subSize || 16, { body: 1, max: w - 16, line: 4, drop: 0 });
        if (!o.off) hits.push({ id, x, y, w, h: h + 8 });
      },
      hit(id, x, y, w, h) { hits.push({ id, x, y, w, h }); },
      // A little name flag with the player's face, for games where everyone is on screen.
      flag(p, x, y, o = {}) { const w = o.w || 84; g.card(x - w / 2, y, w, 26, { col: p === g.me ? GOLD : CREAM, r: 13, lw: 3 }); const s = o.label || (p === g.me ? "You" : p.name); c.font = '800 17px "Baloo 2",system-ui,sans-serif'; const q = c.measureText(s).width; g.words(s, x, y + 1.5 + (q > w - 12 ? 1.5 : 0), 400, q > w - 12 ? Math.max(11, 17 * (w - 12) / q) : 17, { w: 800 }); },
    };
    let live = {};

    const troupe = actors(c, tinted);
    const tints = {};
    function tinted(name, col) {
      const id = name + col; if (tints[id]) return tints[id];
      const im = pic(name).im, k2 = document.createElement("canvas"); k2.width = im.width; k2.height = im.height; const x = k2.getContext("2d");
      x.drawImage(im, 0, 0); x.globalCompositeOperation = "source-atop"; x.fillStyle = col; x.fillRect(0, 0, k2.width, k2.height); return tints[id] = k2;
    }
    function shade(hex, f) { const n = parseInt(hex.slice(1), 16), q = v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f); return `rgb(${q(n >> 16)},${q(n >> 8 & 255)},${q(n & 255)})`; }

    function size() {
      // No more dots than a phone has: a tablet's big screen would otherwise be twice the drawing, and cheap ones can't keep up.
      const b = canvas.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2.5, 975 / b.width) * sharp; if (!b.width || !b.height) return;
      canvas.width = Math.round(b.width * d); canvas.height = Math.round(b.height * d); k = canvas.width / W; H = canvas.height / k; g.top = (opts.safeTop || 0) * W / b.width + 62; if (live.size) live.size();
    }
    let sharp = 1, slow = 0, resultSent = false;
    function end() {
      phase = "over"; clock = 0; timers = []; own = null; urgent = -1; if (live.stop) live.stop(); fx("klaxon"); buzz(120);
    }
    function result() {
      if (resultSent) return; resultSent = true;
      // Group games score everyone. In the others, pretend players land somewhere between their worst and best.
      const [lo, hi] = def.bot || [0, 1], bell = () => (looks() + looks() + looks()) / 3;
      const scores = g.scores ? g.scores.map(Math.round) : g.players.map((p, i) => i ? Math.round(lerp(lo, hi, bell())) : Math.round(g.score));
      const places = scores.map(s => 1 + scores.filter(q => q > s).length);
      opts.onDone({ id: def.id, score: scores[0], scores, places });
    }
    function step(dt) {
      clock += dt; troupe.tick(dt); if (phase === "play") g.t += dt;
      const due = timers.filter(q => q.at <= clock); if (due.length) { timers = timers.filter(q => q.at > clock); due.forEach(q => q.f()); }
      if (phase === "count") { const n = Math.floor(clock / .7); if (n !== uid && n < 3) { uid = n; fx("tick", { rate: 1 + n * .08 }); } if (clock >= 2.1) { phase = "play"; clock = 0; fx("whistle"); buzz(40); if (live.start) live.start(); } if (live.idle) live.idle(dt); }
      else if (phase === "play") {
        if (live.step) live.step(dt);
        const l = own ? own.left : def.secs ? g.left : 99; if (phase === "play" && l <= 5 && l > 0 && Math.ceil(l) !== urgent) { urgent = Math.ceil(l); fx("tick", { rate: 1.3 }); } if (l > 5) urgent = -1;
        if (phase === "play" && def.secs && g.t >= def.secs) end();
      } else if (phase === "over" && clock > 1.7) { phase = "gone"; result(); }
      for (const b of bits) { b.t += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += dt * 5; } bits = bits.filter(b => b.t < b.life && b.y < H + 40);
      for (const f of floats) f.t += dt; floats = floats.filter(f => f.t < 1);
      shakeN = Math.max(0, shakeN - dt * 34); flash = Math.max(0, flash - dt * 2.6); scoreBump = Math.max(0, scoreBump - dt * 5);
    }
    function draw() {
      hits = []; troupe.begin(); c.setTransform(k, 0, 0, k, 0, 0); c.globalAlpha = 1;
      if (shakeN) c.translate((looks() - .5) * shakeN, (looks() - .5) * shakeN);
      if (def.bg) g.bg(); if (live.draw) live.draw(c);
      for (const b of bits) { c.globalAlpha = clamp((b.life - b.t) * 3); c.fillStyle = b.col; if (b.sq) { c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.scale(1, Math.cos(b.a * 1.7)); c.fillRect(-b.r, -b.r * .6, b.r * 2, b.r * 1.2); c.restore(); } else { c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); } } c.globalAlpha = 1;
      for (const f of floats) { c.globalAlpha = clamp((1 - f.t) * 3); const s = ease.back(f.t * 5); g.text(f.s, f.x, f.y - ease.out(f.t) * 44, f.size * s + .1, { col: f.col }); } c.globalAlpha = 1;
      if (flash > 0) { c.globalAlpha = flash; c.fillStyle = flashCol; c.fillRect(-20, -20, W + 40, H + 40); c.globalAlpha = 1; }
      hud();
      if (phase === "count") { const q = clock / .7, n = 3 - Math.floor(q), f = q % 1; if (n > 0) { c.fillStyle = "rgba(20,24,70,.3)"; c.fillRect(0, 0, W, H); g.text(n, W / 2, H * .42, 150 * (.6 + .4 * ease.back(f * 3)), { col: [, GREEN, GOLD, RED][n] }); } }
      if (phase === "play" && g.t < .7 && def.secs !== -1) { c.globalAlpha = clamp((.7 - g.t) * 4); g.text("Go!", W / 2, H * .42, 110 * ease.back(g.t * 5) + .1, { col: GOLD }); c.globalAlpha = 1; }
      if (phase === "over" || phase === "gone") { c.fillStyle = `rgba(20,24,70,${clamp(clock * 2) * .45})`; c.fillRect(0, 0, W, H); g.text(def.secs && g.t >= def.secs ? "Time's up!" : "All done!", W / 2, H * .42, 56 * ease.back(clock * 3) + .1, { col: GOLD, max: W - 30 }); }
    }
    function hud() {
      const top = g.top - 52;
      const tm = own || (def.secs ? { left: phase === "count" ? def.secs : g.left, total: def.secs } : null);
      if (tm) { const x = 62, w = 200, f = clamp(tm.left / tm.total), low = tm.left <= 5; g.card(x, top + 4, w, 28, { r: 14, lw: 3 }); if (f > .02) { c.fillStyle = low ? RED : f < .4 ? GOLD : GREEN; g.rr(x + 5, top + 9, Math.max(18, (w - 10) * f), 18, 9); c.fill(); } g.text(Math.ceil(tm.left), x + w / 2, top + 19, 18, { line: 5, drop: 0 }); }
      if (!def.noScore) { const s = String(Math.round(g.score)), w = Math.max(74, 34 + s.length * 17); g.card(W - w - 10, top, w, 38, { col: GOLD, r: 19, lw: 3 }); g.text(s, W - 10 - w / 2, top + 20, 24 * (1 + scoreBump * .25), { line: 5, drop: 0 }); }
    }
    // Small steps, but as many as it takes: on a slow tablet the game must still run at the same speed as on everyone else's phone.
    function frame(now) {
      if (dead) return; const gone = Math.max(0, (now - last) / 1000 || 0); last = now;
      for (let left = Math.min(.4, gone); left > 0 && !dead; left -= .05) step(Math.min(.05, left));
      if (dead) return; draw(); raf = requestAnimationFrame(frame);
      // Still struggling after a second or so: draw it a bit less sharply.
      slow = gone > .045 && gone < .4 ? slow + gone : Math.max(0, slow - gone); if (slow > 1.2 && sharp > .5) { sharp *= .75; slow = 0; size(); }
    }

    /* fingers */
    const at = e => { const b = canvas.getBoundingClientRect(); return { x: (e.clientX - b.left) / b.width * W, y: (e.clientY - b.top) / b.height * H, id: e.pointerId, t: e.timeStamp / 1000 }; };
    const inside = (h, p) => p.x >= h.x - 4 && p.x <= h.x + h.w + 4 && p.y >= h.y - 4 && p.y <= h.y + h.h + 4;
    const down = e => {
      e.preventDefault(); unlock(); if (phase !== "play") return; const p = at(e); try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      for (let i = hits.length - 1; i >= 0; i--) if (inside(hits[i], p)) { pressed = { id: hits[i].id, p: p.id }; buzz(12); if (live.tap) live.tap(hits[i].id, p); if (live.hold) live.hold(hits[i].id, true); return; }
      if (live.down) live.down(p);
    };
    const move = e => { e.preventDefault(); if (phase === "play" && live.move && !(pressed && pressed.p === e.pointerId)) (e.getCoalescedEvents && live.fine ? e.getCoalescedEvents() : [e]).forEach(q => live.move(at(q))); };
    const up = e => { if (pressed && pressed.p === e.pointerId) { const id = pressed.id; pressed = null; if (live.hold && phase === "play") live.hold(id, false); return; } if (phase === "play" && live.up) live.up(at(e)); };
    const evs = [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up]]; evs.forEach(([n, f]) => canvas.addEventListener(n, f, { passive: false }));
    const hush = e => e.preventDefault(); canvas.addEventListener("touchstart", hush, { passive: false }); canvas.addEventListener("contextmenu", hush);
    addEventListener("resize", size);
    size(); live = def.make(g) || {}; if (snd && opts.music !== false) snd.ambience(def.music || "ff-jolly");
    last = performance.now(); if (!opts.manual) raf = requestAnimationFrame(frame);
    return {
      g, step, draw, size, get phase() { return phase; }, get live() { return live; },
      stop() { dead = true; cancelAnimationFrame(raf); if (live.stop) live.stop(); if (snd) snd.ambience(null); evs.forEach(([n, f]) => canvas.removeEventListener(n, f)); canvas.removeEventListener("touchstart", hush); canvas.removeEventListener("contextmenu", hush); removeEventListener("resize", size); },
    };
  }
  // Everything a game needs before it can start.
  const POSES = ["idle", "happy", "sad", "blink", "cheer"];
  function ready(def, players) {
    const chars = def.poses === 0 ? [] : players.slice(0, def.group || def.cast ? 9 : 1).flatMap(p => [...POSES, ...(def.poses || [])].map(q => `c-${p.char}-${q}`));
    return Promise.all([load([def.icon, ...(def.bg ? ["bg-" + def.bg] : []), ...(def.art || []), ...chars].map(n => skinned(def, n))), document.fonts ? Promise.race([Promise.all([document.fonts.load("20px Chango"), document.fonts.load('800 20px "Baloo 2"')]), new Promise(r => setTimeout(r, 2500))]).catch(() => {}) : 0]);
  }
  const api = { theme: "", dress, inTheme, skins, add, games, byId, CHARS, LOCALS, ART, run, actors, pic, ready, load, unlock, fx, voice, setSound, get soundOn() { return soundOn; }, music: n => snd && snd.ambience(n), layer: (n, v) => snd && snd.layer(n, v), rng };
  return api;
})();
