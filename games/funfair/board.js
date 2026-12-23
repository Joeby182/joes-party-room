/* The board as the TV sees it: the picture, the spaces, the characters walking about on it and a camera that follows
 * whoever's turn it is. It only looks at the state (S) and never changes it. Units are the map's: the fair is 2080 x 1300.
 * A map that isn't one flat picture (board-map-galaxy.js) brings its own: look, life, hop, ride and open are all explained there.
 *   const B = FairBoard(canvas, map); B.frame(S, now left in the phase, seconds since last frame); B.say(what, data); B.cut(); */
window.FairBoard = (function () {
"use strict";
const INK = "#1d2a6b", CREAM = "#fff6e0", GOLD = "#ffc42e", RED = "#e2342d", GREEN = "#3fae49";
const RIM = { rocket: "#10b9b0", token: "#2f8df5", bin: "#e2342d", helter: "#ff8a1f", wheel: "#8e4be0", stall: "#3fae49", tent: "#ff5fa8", showdown: "#ffc42e" }, FACE = { token: "token", bin: "can_red", helter: "helter", wheel: "bigwheel", stall: "stall", tent: "mystery", showdown: "mallet", rocket: "token" };
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, io = t => { t = clamp(t); return t * t * (3 - 2 * t); }, back = t => { t = clamp(t) - 1; return 1 + t * t * (2.7 * t + 1.7); };
let level = 0; // how soft the picture is, whichever map is showing: 0 is sharp
return function (canvas, map) {
  let c = canvas.getContext("2d"); const PH = map.ph || map.h, N = map.nodes, R = FairRules, crew = Fair.actors(c, () => null), pic = Fair.pic, HIGH = 96;
  const trail = FairTrail(map), view = { X: x => X(x), Y: y => Y(y), img: pic, tall: () => HIGH * 1.17 * cam.z * bigger(), get z() { return cam.z; }, get cam() { return cam; }, get W() { return W; }, get H() { return H; } }; // board-route.js: the way to the ticket booths
  const look0 = map.look || {}, life = map.life, BOOTH = look0.booth || "booth", TENT = look0.tent || "tent_red", disc = type => (look0.spaces || {})[type] || "sp-" + type;
  let live = true; // several boards can share the canvas: only the one in use follows its size
  let W = 1, H = 1, dpr = 1, pad = { top: 0, bottom: 0 }, cam = null, aim = null, tour = 0, t = 0, floats = [], bits = [], shake = 0, spots = {}, hold = null, walker = "";
  Object.entries(N).forEach(([id, n]) => { n.id = id; });
  const ART = ["token", "ticket", BOOTH, TENT, ...Object.values(R.ITEMS).map(i => i.pic), ...(life ? life.art.concat(Object.values(N).map(n => disc(n.type))) : [...Object.keys(RIM).filter(k => k !== "rocket").map(disc), ...Object.values(FACE)])];

  // A TV that can't manage 30 pictures a second gets a slightly softer one rather than a jerky one. It is judged on two seconds at a time,
  // and stays there: a TV stick that is short of puff only gets slower if the sharp one comes back.
  const SHARP = [2, 1.5, 1.15, .85]; let sum = 0, count = -30;
  function relevel(l) { level = l; size(); count = -20; sum = 0; }
  function pace(dt, fair = .0345) { // fair: the longest gap between pictures that will do, in seconds
    if (document.hidden || t < 4 || ++count <= 0) return; sum += dt; if (count < 60) return; const gap = sum / count; count = sum = 0;
    if (gap < fair) return; let l = level + 1; while (l < SHARP.length && SHARP[l] >= (window.devicePixelRatio || 1)) l++;
    if (l < SHARP.length) relevel(l);
  }
  // Pictures are left for the browser to unpack and throw away as it sees fit. Keeping them all unpacked here (ImageBitmap, or painted on canvases) was
  // tried: it took about 170 MB more, and a TV stick with 1 GB crawled. So only what is on the screen is drawn, and only the map in use keeps its pictures.
  const POSES = ["idle", "blink", "walk", "bw", "cheer", "happy", "sad", "fly", "go"], had = {}, BIG = life ? life.big : ["board"], OWN = [...(life ? life.art : []), ...BIG];
  function stock() { [...new Set(ART), ...(life ? [] : ["balloon_blue", "balloon_yellow", "balloon_pink"])].forEach(n => pic(n)); BIG.forEach(n => Fair.tiles(n)); if (!life && window.FairLife) FairLife.load(); }
  function letGo() { Fair.drop(OWN); if (!life && window.FairLife) FairLife.drop(); }
  function size() { if (!live) return; const b = canvas.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, SHARP[level]); W = Math.max(1, b.width); H = Math.max(1, b.height); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
  addEventListener("resize", size); size();

  /* the camera: x,y is the middle of the view, z is screen pixels per map unit */
  const viewH = () => H - pad.top - pad.bottom, least = () => map.open ? Math.min(W / map.w, viewH() / map.h) : Math.max(W / map.w, H / PH);
  function wide() { return map.open ? { x: map.mid.x, y: map.mid.y, z: least() } : { x: map.w / 2, y: map.h / 2 + 16, z: least() }; }
  function close(x, y, tall = 510) { return { x, y, z: Math.max(least() * 1.02, viewH() / tall) }; }
  // Never show past the edge of the picture. up and dn: how much of the map is above and below the middle.
  function fence(q) { if (map.open) return q; const hw = W / 2 / q.z, up = (pad.top + viewH() / 2) / q.z, dn = (pad.bottom + viewH() / 2) / q.z; return { x: hw * 2 >= map.w - .5 ? map.w / 2 : clamp(q.x, hw, map.w - hw), y: up + dn >= PH - .5 ? up + (PH - up - dn) / 2 : clamp(q.y, up, PH - dn), z: q.z }; }
  const bigger = () => 1.35 - .35 * clamp((cam.z / least() - 1) / .5); // people are drawn bigger when the whole map is showing
  const X = x => (x - cam.x) * cam.z + W / 2, Y = y => (y - cam.y) * cam.z + pad.top + viewH() / 2;

  // The two rides people go on, where they are in the picture.
  const TOWER = { x: 1589, top: 130, foot: 336, r0: 62, r1: 92 }, WHEEL = map.ride || { x: 560, y: 176, rx: 162, ry: 112 };

  /* where a character stands. People sharing a space stand round it, whoever's turn it is in front. */
  function stand(S, p) {
    const here = S.players.filter(q => q.at === p.at), n = N[p.at] || N[map.start], i = here.indexOf(p), cur = S.order && S.order[S.turn] === p.id;
    if (here.length < 2 || (cur && S.screen === "game" && !["mgpick", "mghow", "mg", "mgres"].includes(S.phase))) return { x: n.x, y: n.y + (here.length > 1 ? 10 : 0) };
    const a = (i / here.length) * 6.283 + .5; return { x: n.x + Math.cos(a) * 50, y: n.y + Math.sin(a) * 26 - 8 };
  }
  // Positions slide to where they should be, so nobody ever teleports unless a phase says how they travel.
  function place(S, left, dt) {
    const f = S.total ? clamp(1 - left / S.total) : 1, d = S.d || {}, cur = S.order ? S.players.find(p => p.id === S.order[S.turn]) : null;
    for (const p of S.players) {
      const to = stand(S, p); let q = spots[p.id]; if (!q) q = spots[p.id] = { x: to.x, y: to.y, up: 0, mode: "idle", dir: 0 };
      q.mode = "idle"; q.up = 0; q.r = 0; q.size = 1; q.squash = 1; q.air = 0; q.back = false; q.with = null; q.ph = null; q.fly = null; q.hole = null; let tx = to.x, ty = to.y, snap = false;
      if (cur === p && S.phase === "step" && !d.fly) { const a = N[d.from], b = N[d.to]; tx = lerp(a.x, b.x, f); ty = lerp(a.y, b.y, f); q.mode = b.y < a.y - Math.abs(b.x - a.x) * .9 ? "bw" : "walk"; q.dir = b.x < a.x - 4 ? -1 : b.x > a.x + 4 ? 1 : q.dir || 1; q.ph = f + (d.left % 2) * .5; q.ph = ((d.left % 2) + f) / 2; q.up = Math.sin(f * 3.14) * 10; snap = true; }
      else if (cur === p && S.phase === "step" && d.fly) { // hop aboard, and off to the next world
        const a = N[d.from], b = N[d.to], h = map.hop(d.from, d.to); snap = true; q.dir = b.x < a.x ? -1 : 1;
        if (f < .14) { const g = f / .14; tx = lerp(a.x, h.pad.x, g); ty = lerp(a.y, h.pad.y - 20, g) - Math.sin(g * 3.14) * 60; q.mode = "fly"; q.size = lerp(1, .8, g); q.air = 1; }
        else if (f < .93) { const u = io((f - .14) / .79), at = h.at(u), rest = Math.min(u * 6, (1 - u) * 5, 1); const way = h.ang(u) + 1.571; q.fly = { h, u, r: Math.atan2(Math.sin(way), Math.cos(way)) * rest, x: at.x, y: at.y - 40 * (1 - rest) }; tx = at.x; ty = q.fly.y - 4; q.mode = "happy"; q.air = 1; q.size = .8; }
        else { const g = (f - .93) / .07; tx = b.x; ty = b.y - 30 * (1 - g); q.mode = "happy"; q.air = 1; }
      }
      else if (cur === p && S.phase === "slide" && life) { // a wormhole opens in front of them, and another at the far end
        const a = N[d.from], b = N[d.to], g1 = io((f - .16) / .2), g2 = io((f - .62) / .16); snap = true; q.air = 1; q.mode = f < .14 ? "idle" : f < .8 ? "fly" : "happy";
        if (f < .5) { tx = a.x + 96 * g1; ty = a.y - 62 * g1 + (g1 < 1 ? -Math.sin(g1 * 3.14) * 40 : 0); q.size = 1 - g1 * .97; q.r = g1 * 9; } else { tx = b.x + 96 * (1 - g2); ty = b.y - 62 * (1 - g2) - Math.sin(g2 * 3.14) * 60; q.size = .03 + g2 * .97; q.r = (1 - g2) * -9; }
        q.hole = f < .5 ? { x: a.x + 96, y: a.y - 90, k: Math.min(back(f / .14), 1 - io((f - .38) / .1)) } : { x: b.x + 96, y: b.y - 90, k: Math.min(io((f - .5) / .1), 1 - io((f - .82) / .12)) };
      }
      else if (cur === p && S.phase === "slide") { // up to the top of the real helter-skelter, round and round, and off the bottom
        const a = N[d.from], b = N[d.to], T = TOWER; snap = true; q.mode = "happy"; q.air = 1;
        if (f < .2) { const g = io(f / .2); tx = lerp(a.x, T.x, g); ty = lerp(a.y, T.top, g) - Math.sin(g * 3.14) * 70; }
        else if (f < .68) { const g = (f - .2) / .48, w = g * 3.25 * 6.283 + 1.57, rx = lerp(T.r0, T.r1, g); tx = T.x + Math.cos(w) * rx; ty = lerp(T.top + 46, T.foot, g) + Math.sin(w) * rx * .32; q.size = .8; q.back = Math.sin(w) < -.25; q.mode = "fly"; q.r = Math.cos(w) * .25; }
        else { const g = clamp((f - .68) / .27); tx = lerp(T.x + T.r1 * .5, b.x, io(g)); ty = lerp(T.foot + 20, b.y, io(g)) - Math.sin(g * 3.14) * 190; q.size = lerp(.8, 1, g); q.mode = g < 1 ? "fly" : "happy"; q.r = g < 1 ? Math.sin(f * 60) * .14 : 0; }
      }
      else if (S.phase === "wheel" && f > .3 && (cur === p || d.with === p.id)) { // the two of them get on opposite sides of the real wheel, go round, and get off in each other's place
        const me = cur === p, a = N[me ? d.a : d.b], b = N[me ? d.b : d.a], V = WHEEL, w0 = me ? 2.6 : 5.74, w = w0 + clamp((f - .42) / .36) * 9.42, car = life ? life.seat(me ? 0 : 1) : window.FairLife && FairLife.seat && FairLife.seat(me ? 2 : 7), sx = car ? car.x : V.x + Math.cos(w) * V.rx, sy = (car ? car.y : V.y + Math.sin(w) * V.ry) + (life ? -30 : 34); snap = true; q.air = 1; q.mode = "happy";
        if (f < .42) { const g = io((f - .3) / .12); tx = lerp(a.x, sx, g); ty = lerp(a.y, sy, g) - Math.sin(g * 3.14) * 120; q.size = lerp(1, .8, g); q.mode = "fly"; }
        else if (f < .78) { tx = sx; ty = sy; q.size = .8; q.r = Math.sin(t * 5) * .08; }
        else { const g = io((f - .78) / .18); tx = lerp(sx, b.x, g); ty = lerp(sy, b.y, g) - Math.sin(g * 3.14) * 140; q.size = lerp(.8, 1, g); q.mode = g < 1 ? "fly" : "happy"; }
      }
      else if (S.phase === "item" && d.item === "balloon" && d.by === p.id) { const a = N[d.from], b = N[d.to], g = io((f - .15) / .7); tx = lerp(a.x, b.x, g); ty = lerp(a.y, b.y, g); q.up = Math.min(1, Math.min(f / .2, (1 - f) / .14)) * (life ? 60 : 170); q.mode = "happy"; q.with = R.ITEMS.balloon.pic; snap = true; }
      else if (S.phase === "item" && d.item === "cups" && !d.safe && (d.on === p.id || d.by === p.id)) { const me = d.by === p.id, o = f > .55 ? to : N[me ? d.a : d.b]; tx = o.x; ty = o.y; snap = true; q.mode = f > .8 ? "happy" : "idle"; }
      else if (S.phase === "event" && d.from && cur === p) { const a = N[d.from], b = N[d.to], g = io((f - .35) / .5); tx = lerp(a.x, b.x, g); ty = lerp(a.y, b.y, g); q.up = Math.sin(g * 3.14) * 150; q.mode = g > 0 && g < 1 ? "fly" : "idle"; snap = true; }
      else if (S.phase === "slip" && cur === p) { q.mode = "sad"; q.r = f < .35 ? Math.sin(f / .35 * 3.14) * 1.5 : 0; q.up = f < .35 ? Math.sin(f / .35 * 3.14) * 50 : 0; }
      else if (S.phase === "ticket" && d.id === p.id) q.mode = "happy";
      else if (S.phase === "land" && cur === p) q.mode = d.n > 0 ? "happy" : d.n < 0 ? "sad" : "idle";
      else if (S.phase === "event" && cur === p) q.mode = d.safe ? "happy" : d.bad ? "sad" : "happy";
      else if (S.phase === "item" && d.on === p.id && !d.safe) { q.mode = "sad"; q.squash = d.item === "mallet" && f > .43 ? .45 + .55 * clamp((f - .5) / .3) : 1; if (f < .4) q.mode = "idle"; }
      else if (S.phase === "bought" && cur === p) q.mode = "happy";
      else if (S.phase === "turn" && cur === p && f < .12) q.mode = "happy";
      if (snap) { q.x = tx; q.y = ty; } else { const g = 1 - Math.pow(.002, dt); q.x = lerp(q.x, tx, g); q.y = lerp(q.y, ty, g); }
    }
    Object.keys(spots).forEach(id => { if (!S.players.some(p => p.id === id)) delete spots[id]; });
    return { f, d, cur };
  }

  function look(S, f, d, cur) {
    const q = cur && spots[cur.id];
    if (S.screen !== "game") { const a = t * .05; return close(map.w / 2 + Math.cos(a) * map.w * .22, map.h / 2 + Math.sin(a * 1.3) * map.h * .2, 720); }
    if (S.phase === "intro") { const s = f * 5, i = Math.floor(s), g = io((s - i - .55) / .45), list = [map.start, ...S.booths, map.start].map(id => N[id]); if (f < .2) return wide(); const a = list[Math.min(i - 1, 3)] || list[0], b = list[Math.min(i, 3)]; return close(lerp(a.x, b.x, g), lerp(a.y, b.y, g) - 40, 520); }
    if (["order", "round", "mgpick", "mghow", "mg", "mgres", "duel", "duelres", "cash", "award"].includes(S.phase)) return wide();
    if (S.phase === "booth") { const a = N[d.from], b = N[d.to], g = io((f - .3) / .35); return close(lerp(a.x, b.x, g), lerp(a.y, b.y, g) - 40, 600 + Math.sin(clamp((f - .3) / .35) * 3.14) * 260); }
    if (S.phase === "item" && d.on && spots[d.on]) return f < .3 ? close(q.x, q.y - 40) : close(spots[d.on].x, spots[d.on].y - 40);
    if (S.phase === "item" && life && d.item === "balloon" && q) return close(q.x, q.y - 160, 660);
    if (S.phase === "fork" && q) { // far enough back to see both ways, and all of the way to the nearest booth
      const b = trail.box(S, cur), r = Math.min(W / 64, H / 48), top = r * 9 - pad.top, bot = r * 10 - pad.bottom, z = clamp(Math.min(W / (b.x1 - b.x0), (viewH() - top - bot) / (b.y1 - b.y0)), least(), viewH() / 520); return { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 + (bot - top) / 2 / z, z }; }
    if (S.phase === "step" && d.fly && q) return close(q.x, q.y + 20, 720 + 260 * Math.sin(f * 3.14));
    if (S.phase === "slide" && q && life) { const n = N[f < .5 ? d.from : d.to]; return close(n.x + 40, n.y - 50, 470); }
    if (S.phase === "slide" && q) return close(q.x, q.y, f > .2 && f < .68 ? 430 : 640);
    if (S.phase === "wheel" && f > .27) return f < .8 ? close(WHEEL.x, WHEEL.y + (life ? -50 : 120), 560) : wide();
    return q ? close(q.x, q.y - (life && S.phase === "ticket" ? 95 : 40) - q.up * .5, S.phase === "ticket" ? (life ? 500 : 430) : 560) : wide();
  }

  /* pictures */
  function spr(name, x, y, w, o = {}) { const p = pic(name); if (!p.ok) return false; const h = w * p.im.height / p.im.width; c.save(); c.translate(X(x), Y(y)); if (o.r) c.rotate(o.r); c.scale((o.fx ? -1 : 1) * cam.z * (o.sx || 1), cam.z * (o.sy || 1)); if (o.a != null) c.globalAlpha = clamp(o.a); c.drawImage(p.im, -w * (o.ax == null ? .5 : o.ax), -h * (o.ay == null ? .5 : o.ay), w, h); c.restore(); return true; }
  // Outlined words are slow to draw, so each is painted once and then used like a picture. fs: the size wanted, in screen pixels. make(q, size) paints it; box(size) says how big it is.
  const signs = new Map(); let fonts = 0; if (document.fonts) document.fonts.addEventListener("loadingdone", () => { fonts++; signs.clear(); });
  canvas.addEventListener("contextrestored", () => { signs.clear(); Fair.forget(); trail.forget(); at = ""; if (life) life.forget(); clouds(); });
  function sign(id, fs, x, y, box, make) {
    const s = Math.max(16, Math.pow(2, Math.ceil(Math.log2(fs * dpr) * 2) / 2)), key = id + "|" + s; let g = signs.get(key);
    if (!g) { g = document.createElement("canvas"); const [w, h] = box(s); g.width = Math.ceil(w); g.height = Math.ceil(h); const q = g.getContext("2d"); q.translate(g.width / 2, g.height / 2); q.textAlign = "center"; q.textBaseline = "middle"; make(q, s); if (signs.size > 90) signs.delete(signs.keys().next().value); signs.set(key, g); }
    const k = fs / s; c.drawImage(g, x - g.width * k / 2, y - g.height * k / 2, g.width * k, g.height * k);
  }
  const wide1 = {}; function width(s, font) { const k = fonts + font + s; if (wide1[k] == null) { c.font = font.replace("SIZE", "100px"); wide1[k] = c.measureText(s).width / 100; } return wide1[k]; }
  const HEAD = "400 SIZE Chango,system-ui", BODY = '800 SIZE "Baloo 2",system-ui';
  function words(s, x, y, size, col = "#fff") { s = String(s); if (!s) return; sign(s + col, size * cam.z, X(x), Y(y), f => [width(s, HEAD) * f + f * .4, f * 1.9], (q, f) => { q.font = HEAD.replace("SIZE", f + "px"); q.lineJoin = "round"; q.lineWidth = f * .26; q.strokeStyle = INK; q.strokeText(s, 0, 0); q.strokeText(s, 0, f * .07); q.fillStyle = col; q.fillText(s, 0, 0); }); }
  function space(n) {
    if (Math.abs(X(n.x) - W / 2) > W / 2 + 60 * cam.z || Y(n.y) < -60 * cam.z || Y(n.y) > H + 60 * cam.z) return;
    if (spr(disc(n.type), n.x, n.y, 84)) return; const z = cam.z, x = X(n.x), y = Y(n.y);
    c.fillStyle = "rgba(20,24,70,.25)"; c.beginPath(); c.ellipse(x, y + 8 * z, 42 * z, 31 * z, 0, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.ellipse(x, y + 3 * z, 41 * z, 30 * z, 0, 0, 7); c.fill(); c.fillStyle = RIM[n.type]; c.beginPath(); c.ellipse(x, y, 39 * z, 28 * z, 0, 0, 7); c.fill(); c.fillStyle = CREAM; c.beginPath(); c.ellipse(x, y, 28 * z, 20 * z, 0, 0, 7); c.fill();
    const p = pic(FACE[n.type]); if (p.ok) { const a = p.im.width / p.im.height, w = a > 1 ? 34 : 34 * a; spr(FACE[n.type], n.x, n.y, w); }
  }
  function paths() { c.lineCap = "round"; [[58, "rgba(20,24,70,.25)", 5], [52, "#f7e3b0", 0]].forEach(([w, col, dy]) => { c.strokeStyle = col; c.lineWidth = w * cam.z; c.beginPath(); Object.values(N).forEach(n => n.next.forEach(q => { c.moveTo(X(n.x), Y(n.y + dy)); c.lineTo(X(N[q].x), Y(N[q].y + dy)); })); c.stroke(); }); }
  // The ground is the biggest thing to paint, and most of the time the camera is still. So then it is painted once, at the size it shows, and that copy is used until the camera moves.
  const plate = document.createElement("canvas"), pq = plate.getContext("2d"); let at = "", still = 0, kept = false;
  function ground() {
    const key = [cam.x, cam.y, cam.z, W, H, dpr, map.h, pad.top, pad.bottom, ...BIG.map(n => Fair.tiles(n).ok ? 1 : 0)].join(); if (key !== at) { at = key; still = 0; kept = false; } else if (still < 4) still++;
    if (still < 4 || shake > .2) return soil(); if (!kept) { kept = true; if (plate.width !== canvas.width || plate.height !== canvas.height) { plate.width = canvas.width; plate.height = canvas.height; } const was = c; c = view.c = pq; c.setTransform(dpr, 0, 0, dpr, 0, 0); soil(); c = view.c = was; }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(plate, 0, 0); c.restore();
  }
  function soil() { if (life) return life.ground(view); const b = Fair.tiles("board"); if (b.ok) { b.ahead(c, X(0), Y(0), map.w * cam.z, PH * cam.z); b.draw(c, X(0), Y(0), map.w * cam.z, PH * cam.z); } else { c.fillStyle = "#6cc250"; c.fillRect(0, 0, W, H); paths(); } }
  function booth(id, a = 1, up = 0, open = true) { const n = N[id]; if (!n) return; const x = n.x, y = n.y - 22 - up; if (life) life.booth(view, n, a, up); else if (!spr("booth", x, y, 150, { ay: 1, a })) { spr("stall", x, y, 130, { ay: 1, a }); } if (open) { const b = Math.max(y - (life ? 208 : 226) + Math.sin(t * 3 + n.x) * 5, cam.y + (26 - pad.top - viewH() / 2) / cam.z); // what a ticket costs, bobbing over the roof, never off the top of the screen unless the booth is too
      if (b < y - 90) { words(R.PRICE, x - 16, b, 40, GOLD); spr("token", x + 32, b - 2, 36); } } }

  /* the dice over somebody's head */
  const PIP = [[0, 0]];
  function die(x, y, n, spin, col = "#fff", size = 66) {
    const z = cam.z, s = size * z, wob = spin ? Math.sin(t * 30) * .12 : 0; c.save(); c.translate(X(x), Y(y)); c.rotate(wob); c.fillStyle = "rgba(20,24,70,.3)"; c.beginPath(); c.roundRect(-s / 2, -s / 2 + 6 * z, s, s, s * .24); c.fill(); c.fillStyle = INK; c.beginPath(); c.roundRect(-s / 2 - 4 * z, -s / 2 - 4 * z, s + 8 * z, s + 8 * z, s * .28); c.fill();
    const g = c.createLinearGradient(0, -s / 2, 0, s / 2); g.addColorStop(0, col); g.addColorStop(1, col === "#fff" ? "#ffe2b0" : "#e79a00"); c.fillStyle = g; c.beginPath(); c.roundRect(-s / 2, -s / 2, s, s, s * .24); c.fill(); c.fillStyle = INK; c.font = `400 ${s * (n > 9 ? .56 : .7)}px Chango,system-ui`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(n, 0, s * .04); c.restore();
  }

  const api = {
    clear() { floats = []; bits = []; }, on(v) { if (v === live) return; live = v; if (v) { size(); cam = null; stock(); } else { letGo(); signs.clear(); at = walker = ""; plate.width = plate.height = 0; } }, get wide() { return least(); }, get soft() { return level > 0; }, inset(top, bottom) { pad = { top, bottom }; }, cut() { cam = null; }, size,
    say(what, d) { // little reactions, on top of what the phases already show
      if (what === "tokens") { const q = spots[d.id]; if (q) floats.push({ id: d.id, s: (d.n > 0 ? "+" : "\u2212") + Math.abs(d.n), col: d.n > 0 ? "#fff" : "#ffb0a8", t: 0, k: Math.min(3, floats.filter(f => f.id === d.id && f.t < .5).length) }); if (q && d.n > 0) burst(q.x, q.y - 60, [GOLD, "#fff"], Math.min(20, 6 + d.n)); }
      else if (what === "shield") { const q = spots[d.id]; if (q) floats.push({ id: d.id, s: R.ITEMS.duck.name + "!", col: GOLD, t: 0, k: 1 }); }
      else if (what === "short") { const q = spots[d.id]; if (q) floats.push({ id: d.id, s: `${d.need} more for a ticket!`, col: "#ffe2a0", t: -.2, k: 0, small: 1 }); }
      else if (what === "ticket") { const q = spots[d.id]; if (q) burst(q.x, q.y - 90, [GOLD, "#fff", RED, "#2f8df5"], 60, 340); shake = 10; }
      else if (what === "hit") shake = 12; else if (what === "slip") shake = 8;
    },
    frame(S, left, dt, calm) { // calm: painted 30 times a second on purpose, so that is not a sign of a slow TV
      t += dt; if (dt) pace(dt, calm ? .045 : .0345); for (const p of S.players) if (!had[p.char]) { had[p.char] = 1; POSES.forEach(q => pic(`c-${p.char}-${q}`)); }
      crew.tick(dt); crew.begin(); const { f, d, cur } = place(S, left, dt), want = fence(look(S, f, d, cur)); if (cur && cur.char !== walker) { walker = cur.char; Fair.limber([`c-${walker}-walk`, `c-${walker}-bw`]); } if (!cam) cam = want; const g = 1 - Math.pow(S.phase === "step" ? .02 : .05, dt); cam = fence({ x: lerp(cam.x, want.x, g), y: lerp(cam.y, want.y, g), z: Math.exp(lerp(Math.log(cam.z), Math.log(want.z), g)) });
      if (Math.hypot(cam.x - want.x, cam.y - want.y) * cam.z * dpr < .3 && Math.abs(cam.z / want.z - 1) * Math.max(W, H) * dpr < .6) cam = want; // near enough: come to rest, so the ground can be kept
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W + 1, H + 1); /* all of it is about to be painted, but without this the browser copies the last picture across first */ if (shake > .2) { c.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); shake *= Math.pow(.02, dt); }
      if (life) life.spin = S.phase === "wheel" && f > .4 && f < .8 ? 4 : 1; else if (window.FairLife) FairLife.plain = level > 0, FairLife.spin = S.phase === "wheel" && f > .4 && f < .8 ? 8 : 1;
      if (life) { view.t = t; view.busy = S.phase === "fork"; view.least = least(); ground(); life.back(view); } else { const b = Fair.tiles("board"); ground();
      if (b.ok && window.FairLife) { c.save(); c.translate(X(0), Y(0)); c.scale(cam.z, cam.z); FairLife.draw(c, t, (x, y, w, h) => X(x + w) > 0 && X(x) < W && Y(y + h) > 0 && Y(y) < H); c.restore(); } } // board-life.js: rides that turn, ducks that swim
      Object.values(N).forEach(space);
      if (S.screen === "game") Object.keys(S.traps).forEach(id => { const n = N[id]; spr(R.ITEMS.banana.pic, n.x + 16, n.y - 6, life ? 60 : 44, { r: Math.sin(t * 2) * .06 }); });
      trail.draw(c, view, S, cur, t);
      // everything that stands up, furthest away first. 
      const list = life ? life.stand(view, S) : []; if (S.phase === "wheel" && life) [0, 1].forEach(k => { const w = life.seat(k, t); list.push([590 + Math.sin(w.a), () => life.twin(view, k, w)]); });
      if (S.screen === "game" && S.booths) { const hop = S.phase === "booth"; S.booths.forEach(id => { if (hop && id === d.to) return; list.push([N[id].y - 24, () => booth(id)]); }); if (hop) { const g1 = clamp(f / .3), g2 = clamp((f - .62) / .22); if (g1 < 1) list.push([N[d.from].y - 24, () => booth(d.from, 1 - g1 * g1, g1 * g1 * 260, false)]); if (g2 > 0) list.push([N[d.to].y - 24, () => booth(d.to, g2 * 3, (1 - back(g2)) * 220, g2 >= 1)]); } }
      if (S.screen === "game") for (const p of S.players) { const q = spots[p.id]; list.push([q.y + (q.air ? 600 : cur === p ? 36 : 0), () => { if (q.back) return; if (q.hole) life.wormhole(view, q.hole.x, q.hole.y, Math.max(0, q.hole.k), t); if (q.fly) life.ship(view, q.fly.h, q.fly.u, q.fly); const x = X(q.x), y = Y(q.y), z = cam.z * bigger(), h = HIGH * 1.17 * z * q.size; if (!q.air) Fair.spot(c, "rgba(20,24,70,.28)", x, y, 30 * z * (1 - q.up / 600), 10 * z * (1 - q.up / 600));
        if (cur === p && S.screen === "game" && ["turn", "fork", "stall", "target", "pickn", "versus"].includes(S.phase)) { c.strokeStyle = GOLD; c.lineWidth = 5 * z; c.beginPath(); c.ellipse(x, y, (38 + Math.sin(t * 5) * 4) * z, (15 + Math.sin(t * 5) * 1.6) * z, 0, 0, 7); c.stroke(); }
        if (q.with) life ? beam(q) : spr(q.with, q.x + 6, q.y - q.up - 108, 74, { ay: 1, r: Math.sin(t * 2) * .06 });
        const o = { h, ay: .925, key: p.id, r: q.r || 0, a: p.on || FairRules.isBot(p.id) ? 1 : .55 }; if (q.mode === "walk" || q.mode === "bw") { o.phase = q.ph; o.fx = q.mode === "walk" && q.dir < 0; } o.sy = q.squash * (p.slow && S.phase !== "item" ? .82 : 1); if (o.sy < 1) o.sx = 1 + (1 - o.sy) * .5; if (S.phase === "tent" && cur === p && f > .28) return;
        if (q.fly) { o.r = clamp(Math.sin(q.fly.r), -.4, .4) * .6; } if (q.hole) o.ay = .6;
        crew.draw(p.char, q.mode, x, y - q.up * z, 0, o);
        if (!q.air) if (S.screen === "game" && cam.z < least() * 1.25 || (S.phase !== "step" && cur !== p && S.screen === "game")) if (!cur || cur === p || cur.at !== p.at || S.players.length < 4) names.push([p, x, y + 13 * cam.z]); }]); }
      const names = []; list.sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
      // Names go on last, over everybody, and drop down a row rather than cover each other.
      if (S.phase !== "intro") { const put = []; names.sort((a, b) => a[2] - b[2]).forEach(([p, x, y]) => { const [w, h] = tag(p); let hit; while ((hit = put.find(q => Math.abs(q.x - x) < (q.w + w) / 2 && Math.abs(q.y - y) < h))) y = hit.y + h + 1; put.push({ x, y, w }); tag(p, x, y); }); }
      if (cur && spots[cur.id]) { const q = spots[cur.id], top = q.y - HIGH - 66 - q.up;
        if (S.phase === "turn" || S.phase === "pickn") { const n = d.dice || 1; for (let i = 0; i < n; i++) die(q.x + (i - (n - 1) / 2) * 78, top + Math.sin(t * 4 + i) * 5, 1 + Math.floor((t * 14 + i * 3) % (i ? 6 : cur.slow ? 3 : 10)), true, i ? GOLD : "#fff"); }
        else if (S.phase === "dice") { const l = d.dice; if (l.length > 1 && f > .45) die(q.x, top - 6, d.n, false, "#fff", 66 + 26 * back((f - .45) * 5)); else l.forEach((n, i) => die(q.x + (i - (l.length - 1) / 2) * 78, top - Math.sin(clamp(f * 5) * 3.14) * 30, n, false, i ? GOLD : "#fff", l.length > 1 ? 66 : 66 + 26 * back(f * 4))); }
        else if (S.phase === "step" && !d.fly) words(d.left + (f < .5 ? 1 : 0) || "", q.x, top + 18, 54); }
      if (life) life.over(view, S, cur, Math.min(W / 64, H / 48)); else sky(); props(S, f, d, cur); trail.signs(c, view, S, cur, t, fn => { const now = cam; cam = want; fn(); cam = now; });
      for (const p of bits) { p.t += dt; p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; c.globalAlpha = clamp((p.life - p.t) * 3); Fair.spot(c, p.col, X(p.x), Y(p.y), p.r * cam.z); } bits = bits.filter(p => p.t < p.life); c.globalAlpha = 1;
      for (const q of floats) { q.t += dt; const s = spots[q.id]; if (!s || q.t < 0) continue; c.globalAlpha = clamp((1.7 - q.t) * 3); words(q.s, s.x, s.y - s.up - HIGH - 20 - q.k * 40 - io(q.t) * 46, (q.small ? 26 : 44) * back(q.t * 5) + .1, q.col); } floats = floats.filter(q => q.t < 1.7); c.globalAlpha = 1;
    },
  };
  // A bit of weather: cloud shadows crossing the grass, and now and then somebody lets go of a balloon.
  const shade = document.createElement("canvas"), loose = []; function clouds() { shade.width = 188; shade.height = 64; const q = shade.getContext("2d"), g = q.createRadialGradient(64, 64, 10, 64, 64, 64); g.addColorStop(0, "rgba(16,40,70,.2)"); g.addColorStop(.6, "rgba(16,40,70,.13)"); g.addColorStop(1, "rgba(16,40,70,0)"); q.fillStyle = g; // one cloud: three puffs, a quarter of life size
    [[0, 0, 420], [190, 40, 360], [-170, 50, 330]].forEach(([x, y, w]) => { q.setTransform(w / 512, 0, 0, w / 1024, (x - w / 2 + 335) / 4, (y - w / 4 + 105) / 4); q.fillRect(0, 0, 128, 128); }); }
  clouds();
  let nextLoose = 6;
  function sky() {
    for (let i = 0; i < 3; i++) { const x = ((t * (9 + i * 3) + i * 960) % 2900) - 400, y = 220 + i * 390; c.drawImage(shade, X(x - 335), Y(y - 105), 752 * cam.z, 256 * cam.z); }
    if (t > nextLoose) { nextLoose = t + 9 + Math.random() * 14; loose.push({ x: 150 + Math.random() * 1300, y: 300 + Math.random() * 600, t: 0, n: ["balloon_red", "balloon_blue", "balloon_yellow", "balloon_pink"][Math.floor(Math.random() * 4)] }); }
    for (let i = loose.length - 1; i >= 0; i--) { const q = loose[i]; q.t += 1 / 60; const up = q.t * q.t * 16 + q.t * 34; if (up > 1100) { loose.splice(i, 1); continue; } spr(q.n, q.x + Math.sin(q.t * 1.3) * 22, q.y - up, 46 + up * .03, { ay: 1, r: Math.sin(q.t * 1.3) * .12, a: q.t * 2 }); }
  }
  /* the things people use on each other, and the big moments. f is how far through the phase it is, 0 to 1. */
  let struck = -1;
  function once(S, at, fn) { if (struck !== S.k + at) { struck = S.k + at; fn(); } }
  function props(S, f, d, cur) {
    const q = cur && spots[cur.id]; if (!q || S.screen !== "game") return; const head = q.y - q.up - HIGH;
    if (S.phase === "ticket") { // a golden ticket turns over in the light, then drops into their pocket
      const up = back(f / .22), inn = io((f - .74) / .2), y = lerp(head - 74, q.y - 50, inn), w = lerp(150 * up, 24, inn); glow(q.x, y, 190 * up * (1 - inn)); if (inn < 1) spr("ticket", q.x, y, w, { sx: Math.cos(clamp((f - .1) / .5) * 12.566), r: Math.sin(t * 3) * .08 });
    } else if (S.phase === "tent") { const g = clamp(f / .3), y = lerp(-520, 0, g * g) + (g >= 1 ? -Math.abs(Math.sin((f - .3) * 22)) * 7 * (1 - f) : 0); if (g >= 1) once(S, .3, () => { shake = 6; burst(q.x, q.y, ["#fff6e0", "#e8cf9a"], 16, 150); }); spr(TENT, q.x, q.y + 26 + y, life ? 210 : 170, { ay: 1, r: f > .4 ? Math.sin(t * 24) * .035 : 0 }); if (f > .4) words("?", q.x + 86, q.y - 150 + Math.sin(t * 5) * 6, 60, GOLD); }
    else if (S.phase === "event" && f < .2) { const g = f / .2; spr(TENT, q.x, q.y + 26 - g * g * 520, life ? 210 : 170, { ay: 1 }); }
    else if (S.phase === "item") {
      const it = R.ITEMS[d.item], v = d.on && spots[d.on];
      if (v) { const vh = v.y - HIGH;
        if (f < .28) spr(it.pic, q.x, head - 40, 70 * back(f / .16), { r: Math.sin(t * 8) * .1 });
        else if (d.item === "mallet") { const g = clamp((f - .3) / .14), w = g < 1 ? -1.5 + g * g * 1.95 : .45 - io((f - .5) / .2) * .8; if (f < .8) spr("mallet", v.x + 64, vh + 74, 54, { ay: 1, r: -w - 1.1 + .3 }); if (g >= 1) once(S, .4, () => { shake = 14; burst(v.x, vh, [GOLD, "#fff"], 26, 260); }); }
        else if (d.item === "hook") { const dn = io((f - .3) / .18), up = io((f - .52) / .3), y = lerp(vh - 420, vh - 6, dn) - up * 430; spr(it.pic, v.x, y, life ? 74 : 40, { ay: 1 }); if (f > .5 && !d.safe) for (let i = 0; i < Math.min(6, d.n); i++) spr("token", v.x + Math.sin(i * 2.1) * 16, y + 6 + i * 9, 26); }
        else if (d.item === "cups") { const g = clamp((f - .3) / .5); [q, v].forEach(o => spr(it.pic, o.x, o.y + 12 - (g < .2 ? (1 - g / .2) * 260 : g > .85 ? (g - .85) / .15 * 260 : 0), 104, { ay: 1, r: g > .2 && g < .85 ? Math.sin(t * 26) * .06 : 0 })); }
        if (d.safe && f > .42) spr(R.ITEMS.duck.pic, v.x, vh - 26, 78 * back((f - .42) / .14), { r: Math.sin(t * 6) * .15 });
      } else if (d.item !== "balloon") { const g = clamp((f - .45) / .4), drop = d.item === "banana"; glow(q.x, head - 40, 130 * back(f / .2) * (1 - g)); spr(it.pic, q.x + (drop ? io(g) * 16 : 0), drop ? lerp(head - 40, q.y - 6, g * g) : head - 40, (drop ? lerp(84, 44, g) : 84 * (1 - g)) * back(f / .2) + .1, { r: Math.sin(t * 7) * .1 }); if (!drop && f > .8) once(S, .8, () => burst(q.x, head - 40, [GOLD, "#fff", RED], 24, 220)); }
    } else if (S.phase === "bought") { const it = R.ITEMS[d.item]; glow(q.x, head - 44, 130 * back(f / .2)); spr(it.pic, q.x, head - 44, 84 * back(f / .2) + .1, { r: Math.sin(t * 6) * .1 }); }
  }
  // The flying saucer that carries somebody to the ticket planet, and its light.
  function beam(q) { const x = X(q.x), y = Y(q.y - q.up), z = cam.z, g = c.createLinearGradient(0, y - 150 * z, 0, y); g.addColorStop(0, "rgba(255,240,150,.8)"); g.addColorStop(1, "rgba(255,240,150,.1)"); c.fillStyle = g; c.beginPath(); c.moveTo(x - 30 * z, y - 150 * z); c.lineTo(x + 30 * z, y - 150 * z); c.lineTo(x + 62 * z, y + 6 * z); c.lineTo(x - 62 * z, y + 6 * z); c.fill(); spr(q.with, q.x, q.y - q.up - 128, 170, { ay: 1, r: Math.sin(t * 2) * .05 }); }
  function glow(x, y, r) { if (r < 4) return; c.save(); c.translate(X(x), Y(y)); c.rotate(t * .7); const R2 = r * cam.z, g = c.createRadialGradient(0, 0, 2, 0, 0, R2); g.addColorStop(0, "rgba(255,240,160,.9)"); g.addColorStop(1, "rgba(255,220,90,0)"); c.fillStyle = g; c.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; c.moveTo(0, 0); c.lineTo(Math.cos(a - .14) * R2, Math.sin(a - .14) * R2); c.lineTo(Math.cos(a + .14) * R2, Math.sin(a + .14) * R2); } c.fill(); c.restore(); }
  function tag(p, x, y) {
    const s = Math.max(13, 15 * cam.z), wd = width(p.name, BODY) + 1.1; if (x == null) return [wd * s + 6, s * 1.35 + 5];
    sign("tag " + p.name, s, x, y + s * .675, f => [(wd + .4) * f, 1.75 * f], (q, f) => { const w = wd * f, h = f * 1.35, e = f * .14; q.fillStyle = INK; q.beginPath(); q.roundRect(-w / 2 - e, -h / 2 - e, w + e * 2, h + e * 2, f); q.fill(); q.fillStyle = CREAM; q.beginPath(); q.roundRect(-w / 2, -h / 2, w, h, f); q.fill(); q.fillStyle = INK; q.font = BODY.replace("SIZE", f + "px"); q.fillText(p.name, 0, f * .075); });
  }
  function burst(x, y, cols, n, v = 200) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = v * (.4 + Math.random() * .8); bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, r: 3 + Math.random() * 4, col: cols[i % cols.length], t: 0, life: .7 + Math.random() * .6 }); } }
  stock(); if (life) Object.assign(view, { c, spr, words, spot: p => spots[p.id], sees: (x, y, r) => X(x + r) > 0 && X(x - r) < W && Y(y + r) > 0 && Y(y - r) < H });
  return api;
};
})();
