/* The rides on the board, going round: big wheel, carousel, waltzer, dodgems and the duck pond.
 *   FairLife.draw(c, t, sees)   c is already scaled to map units (2080 x 1300); t is seconds. Call it straight after the board picture. sees(x, y, w, h): is that part of the map on the screen?
 * FairLife.seat(k) is where the big wheel's car k (0 to 9) hangs just now, for anyone riding in it; FairLife.spin = 8 speeds the wheel up.
 * Rides are sheets of patches cut to lie exactly over art/board.webp. The dodgems and ducks are driven from here.
 * Pictures and the RIDES line are made by tools/funfair-art (board.py life, then lifepack.py). */
window.FairLife = (function () {
"use strict";
const RIDES = {"wheel": {"x": 358.08, "y": 33.08, "w": 403.85, "h": 302.31, "n": 18, "cols": 4}, "carousel": {"x": 467.08, "y": 496.08, "w": 380.0, "h": 297.69, "n": 24, "cols": 5}, "waltzer": {"x": 1512.08, "y": 909.08, "w": 297.69, "h": 206.15, "n": 40, "cols": 6}, "rink": {"x": 1458.46, "y": 571.08, "w": 293.85, "h": 171.54, "n": 1, "cols": 1}, "pond": {"x": 493.08, "y": 926.08, "w": 303.85, "h": 160.0, "n": 1, "cols": 1}};
const FPS = { wheel: 9, carousel: 15, waltzer: 15 }, SE = Math.sin(50 * Math.PI / 180), TAU = Math.PI * 2;
const base = document.currentScript ? new URL("art/", document.currentScript.src).href : "art/", pics = {};
function pic(n) { let p = pics[n]; if (!p) { p = pics[n] = { ok: false, im: new Image() }; p.im.onload = () => { p.ok = true; }; p.im.src = `${base}life-${n}.webp`; } return p; }
const SHEETS = ["wheel", "carousel", "waltzer"], sheet = k => Fair.tiles("life-" + k); // the big rides: every drawing is a tile of its own

// at: which drawing, and how far on towards the next one. The next is laid over it part see-through, so a ride with few drawings still turns smoothly (unless the TV is struggling: plain).
function ride(c, k, at) { const r = RIDES[k], i = Math.floor(at) % r.n, f = at % 1; if (!one(c, k, i)) return false; if (f > .06 && r.n > 1 && !api.plain) { const a = c.globalAlpha; c.globalAlpha = a * f; one(c, k, (i + 1) % r.n); c.globalAlpha = a; } return true; }
function one(c, k, i) { const r = RIDES[k]; if (!r) return false; if (SHEETS.includes(k)) { const b = sheet(k); if (b.ok) b.one(c, i, r.x, r.y, r.w, r.h); return b.ok; } const p = pic(k); if (!p.ok) return false; const w = p.im.width / r.cols, h = p.im.height / Math.ceil(r.n / r.cols); c.drawImage(p.im, i % r.cols * w, Math.floor(i / r.cols) * h, w, h, r.x, r.y, r.w, r.h); return true; }
// One of a sheet of 24 views, 8 to a row. a is which way it faces: 0 is towards us, a quarter turn is to the right.
function facing(c, n, a, x, y, s) { const p = pic(n); if (!p.ok) return; const i = ((Math.round(a / TAU * 24) % 24) + 24) % 24, w = p.im.width / 8; c.drawImage(p.im, i % 8 * w, Math.floor(i / 8) * w, w, w, x - s / 2, y - s / 2, s, s); }
const blob = (c, x, y, rx, ry, col) => Fair.spot(c, col, x, y, rx, ry);
// A ripple round a duck, g (0 to 1) of the way out. Painted once at eight sizes: see Fair.spot.
const rings = []; function ripple(c, x, y, g) {
  const i = Math.min(7, Math.floor(g * 8)), at = (i + .5) / 8, r0 = 14 + at * 14; let k = rings[i]; if (!k) { k = rings[i] = document.createElement("canvas"); k.width = 128; k.height = 84; const q = k.getContext("2d"); q.translate(64, 42); q.scale(2, 2); q.lineWidth = 1.6; q.strokeStyle = "#fff"; q.beginPath(); q.ellipse(0, 0, r0, 8 + at * 8, 0, 0, TAU); q.stroke(); }
  const f = (14 + g * 14) / r0; c.save(); c.globalAlpha *= .5 * (1 - g); c.drawImage(k, x - 32 * f, y - 21 * f, 64 * f, 42 * f); c.restore();
}

/* dodgems: each heads for a spot, and they shove each other when they meet. Distances are flat on the floor. */
const cars = ["red", "blue", "yellow", "green"].map((c, i) => ({ c, x: [-75, -20, 55, 90][i], y: [-25, 30, -28, 30][i], a: i * 1.7, v: 0, sx: 0, sy: 0, tx: 0, ty: 0, wait: i * .4 })), sparks = [], HX = 98, HY = 44;
function drive(dt) {
  for (const k of cars) {
    k.wait -= dt; if (k.wait <= 0 || Math.hypot(k.tx - k.x, k.ty - k.y) < 22) { k.wait = 2 + Math.random() * 3; const o = cars[Math.floor(Math.random() * 4)]; if (o !== k && Math.random() < .35) { k.tx = o.x; k.ty = o.y; } else { k.tx = (Math.random() * 2 - 1) * HX; k.ty = (Math.random() * 2 - 1) * HY; } }
    const want = Math.atan2(k.tx - k.x, k.ty - k.y), turn = Math.atan2(Math.sin(want - k.a), Math.cos(want - k.a)); k.a += Math.max(-2.6 * dt, Math.min(2.6 * dt, turn)); k.v += ((Math.abs(turn) > 1.4 ? 16 : 44) - k.v) * Math.min(1, dt * 2.5);
    k.sx *= Math.pow(.04, dt); k.sy *= Math.pow(.04, dt); k.x += (Math.sin(k.a) * k.v + k.sx) * dt; k.y += (Math.cos(k.a) * k.v + k.sy) * dt;
    if (Math.abs(k.x) > HX) { k.x = Math.sign(k.x) * HX; k.sx = -Math.sign(k.x) * 40; k.wait = 0; } if (Math.abs(k.y) > HY) { k.y = Math.sign(k.y) * HY; k.sy = -Math.sign(k.y) * 40; k.wait = 0; }
  }
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const p = cars[i], q = cars[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1; if (d > 40) continue; const nx = dx / d, ny = dy / d, push = (40 - d) / 2; p.x -= nx * push; p.y -= ny * push; q.x += nx * push; q.y += ny * push; if (Math.hypot(p.sx - q.sx, p.sy - q.sy) < 30) sparks.push({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, t: 0 }); p.sx = -nx * 95; p.sy = -ny * 95; q.sx = nx * 95; q.sy = ny * 95; p.wait = q.wait = 2.5; [[p, -1], [q, 1]].forEach(([k, s]) => { k.tx = Math.max(-HX, Math.min(HX, k.x + s * nx * 130)); k.ty = Math.max(-HY, Math.min(HY, k.y + s * ny * 90 + (Math.random() - .5) * 50)); }); }
}
function rink(c, dt) {
  if (!ride(c, "rink", 0)) return; for (let s = Math.min(dt, .1); s > 0; s -= .02) drive(Math.min(s, .02)); const X = 1600, Y = 663;
  cars.slice().sort((a, b) => a.y - b.y).forEach(k => { const x = X + k.x, y = Y + k.y * SE; blob(c, x + 5, y - 1, 24, 15, "rgba(8,10,34,.4)"); facing(c, "car_" + k.c, k.a, x, y - 7, 78); });
  for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.t += dt; if (s.t > .4) { sparks.splice(i, 1); continue; } c.fillStyle = "#ffe98a"; for (let n = 0; n < 7; n++) { const a = n * .9 + s.x, r = 6 + s.t * 70; c.globalAlpha = 1 - s.t / .4; c.beginPath(); c.arc(X + s.x + Math.cos(a) * r, Y - 12 + s.y * SE + Math.sin(a) * r * .8, 2.4 * (1 - s.t), 0, TAU); c.fill(); } c.globalAlpha = 1; }
}

/* ducks: round and round the pond, the near ring a bit slower, each bobbing in its own time */
const DUCKS = [["yellow", 0, 1], ["pink", 1.15, 1], ["blue", 2.45, .96], ["gold", 3.7, 1], ["green", 5, .97], ["yellow", 1.9, .46], ["pink", 4.9, .46]];
function pond(c, t) {
  if (!ride(c, "pond", 0)) return; const X = 640, Y = 1000;
  DUCKS.map(([k, a0, r], i) => { const a = a0 + t * (r > .6 ? .16 : .25) + Math.sin(t * .5 + i * 2) * .1, x = Math.cos(a) * 98 * r, y = Math.sin(a) * 52 * r; return { k, i, x: X + x, y: Y + y * SE, f: Math.atan2(-Math.sin(a) * 98, Math.cos(a) * 52) + Math.sin(t * .9 + i) * .16 }; }).sort((a, b) => a.y - b.y).forEach(q => {
    if (!pic("duck_" + q.k).ok) return; const b = Math.sin(t * 2.6 + q.i * 1.7), g = (t * .5 + q.i * .37) % 1; ripple(c, q.x, q.y + 3, g); blob(c, q.x + 3, q.y + 2, 17, 10, "rgba(8,60,120,.3)"); facing(c, "duck_" + q.k, q.f, q.x, q.y - 8 + b * 1.6, 62);
  });
}

// The wheel's cars hang the right way up whatever the wheel does, so they are pictures of their own.
let turn = 0; const seat = k => { const a = k * Math.PI / 5 + turn / 18 * Math.PI / 5; return { x: 560 + Math.cos(a) * 161.2, y: 162.5 - Math.sin(a) * 103.6 }; };
function wheel(c) {
  const r = RIDES.wheel, g = pic("gond"); if (!r || !g.ok) return; if (!ride(c, "wheel", turn)) return; const s = g.im.height;
  for (let k = 0; k < 10; k++) { const q = seat(k); c.drawImage(g.im, k % 5 * s, 0, s, s, q.x - 31, q.y - 31, 62, 62); }
}
let was = 0;
const ALL = [...Object.keys(RIDES).filter(k => !SHEETS.includes(k)), "gond", ...cars.map(k => "car_" + k.c), ...new Set(DUCKS.map(d => "duck_" + d[0]))];
const api = { spin: 1, plain: false, seat, load() { ALL.forEach(pic); SHEETS.forEach(sheet); }, drop() { ALL.forEach(n => delete pics[n]); Fair.drop(SHEETS.map(k => "life-" + k)); rings.length = 0; }, draw(c, t, sees = () => true) {
  const dt = Math.max(0, Math.min(.1, t - was)); was = t; const on = k => { const r = RIDES[k]; return r && sees(r.x - 30, r.y - 30, r.w + 60, r.h + 60); }; // these are the biggest pictures there are, so one that can't be seen isn't drawn at all
  turn = (turn + dt * FPS.wheel * api.spin) % 180; if (on("wheel")) wheel(c); ["carousel", "waltzer"].forEach(k => on(k) && ride(c, k, t * FPS[k])); if (on("rink")) rink(c, dt); if (on("pond")) pond(c, t);
} };
return api;
})();
