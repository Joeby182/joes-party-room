/* The Galaxy board: four small worlds joined by one-way rockets. The spaces, the rocket flights and everything that floats, bobs or spins.
 * The same shape as board-map.js, plus what board.js and board-route.js ask of a map that isn't one flat picture:
 *   open, mid     the camera may look past the edges; mid is the middle of the whole view
 *   look          pictures that stand in for the fair's (the booth, the tent, a few spaces)
 *   hop(a, b)     the flight, if that step is by rocket: { at(u), ang(u) }.  aim(a, b): which way an arrow to it points.  ways: words for a fork's two choices
 *   life          back(v) under the spaces, stand(v, S) things that stand up among the players, ship(v, q) round somebody flying, over(v, S, cur, r) on top
 * Layout and pictures: tools/galaxy-art (its layout.json has these numbers). Units are the map's; y goes down. */
window.GalaxyMap = (function () {
"use strict";
const INK = "#1d2a6b", GOLD = "#ffc42e", CREAM = "#fff6e0", TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const map = {
  id: "galaxy", title: "Galaxy", theme: "space", w: 2860, h: 1610, open: true, mid: { x: 1300, y: 770 }, start: "candy0", edge: CREAM, ways: ["Stay", "Blast off"],
  look: { booth: "gx-ticketplanet", tent: "gx-ufo", spaces: { bin: "gx-sp-bin", helter: "gx-sp-helter", tent: "gx-sp-tent", stall: "gx-sp-stall", wheel: "gx-sp-wheel" } },
  ride: { x: 2000, y: 350, rx: 100, ry: 34 }, // the two little planets people swap places on
  nodes: {
    candy0: {"x": 640, "y": 245, "type": "token", "next": ["candy1"]},
    candy1: {"x": 779, "y": 183, "type": "bin", "next": ["candy2"]},
    candy2: {"x": 933, "y": 171, "type": "stall", "next": ["candy3"]},
    candy3: {"x": 1053, "y": 263, "type": "rocket", "next": ["candy4", "ice11"]},
    candy4: {"x": 1039, "y": 410, "type": "token", "next": ["candy5"]},
    candy5: {"x": 926, "y": 514, "type": "tent", "next": ["candy6"]},
    candy6: {"x": 789, "y": 582, "type": "token", "next": ["candy7"]},
    candy7: {"x": 640, "y": 623, "type": "helter", "next": ["candy8"], "booth": true, "to": "lava8"},
    candy8: {"x": 491, "y": 582, "type": "token", "next": ["candy9"]},
    candy9: {"x": 354, "y": 514, "type": "rocket", "next": ["candy10", "jungle1"]},
    candy10: {"x": 241, "y": 410, "type": "showdown", "next": ["candy11"]},
    candy11: {"x": 227, "y": 263, "type": "wheel", "next": ["candy12"], "booth": true},
    candy12: {"x": 347, "y": 171, "type": "token", "next": ["candy13"]},
    candy13: {"x": 501, "y": 183, "type": "tent", "next": ["candy0"]},
    ice0: {"x": 1960, "y": 175, "type": "token", "next": ["ice1"]},
    ice1: {"x": 2111, "y": 154, "type": "tent", "next": ["ice2"]},
    ice2: {"x": 2261, "y": 181, "type": "token", "next": ["ice3"]},
    ice3: {"x": 2372, "y": 285, "type": "helter", "next": ["ice4"], "booth": true, "to": "jungle12"},
    ice4: {"x": 2374, "y": 437, "type": "token", "next": ["ice5"]},
    ice5: {"x": 2259, "y": 537, "type": "rocket", "next": ["ice6", "lava2"]},
    ice6: {"x": 2113, "y": 579, "type": "showdown", "next": ["ice7"]},
    ice7: {"x": 1960, "y": 580, "type": "wheel", "next": ["ice8"]},
    ice8: {"x": 1807, "y": 579, "type": "token", "next": ["ice9"]},
    ice9: {"x": 1661, "y": 537, "type": "tent", "next": ["ice10"]},
    ice10: {"x": 1546, "y": 437, "type": "rocket", "next": ["ice11", "candy5"]},
    ice11: {"x": 1548, "y": 285, "type": "bin", "next": ["ice12"]},
    ice12: {"x": 1659, "y": 181, "type": "token", "next": ["ice13"]},
    ice13: {"x": 1809, "y": 154, "type": "stall", "next": ["ice0"], "booth": true},
    lava0: {"x": 1965, "y": 910, "type": "helter", "next": ["lava1"], "booth": true, "to": "candy13"},
    lava1: {"x": 2115, "y": 929, "type": "token", "next": ["lava2"]},
    lava2: {"x": 2236, "y": 1011, "type": "showdown", "next": ["lava3"]},
    lava3: {"x": 2325, "y": 1126, "type": "wheel", "next": ["lava4"]},
    lava4: {"x": 2387, "y": 1259, "type": "token", "next": ["lava5"], "booth": true},
    lava5: {"x": 2262, "y": 1333, "type": "tent", "next": ["lava6"]},
    lava6: {"x": 2114, "y": 1351, "type": "bin", "next": ["lava7"]},
    lava7: {"x": 1965, "y": 1350, "type": "token", "next": ["lava8"]},
    lava8: {"x": 1816, "y": 1351, "type": "stall", "next": ["lava9"]},
    lava9: {"x": 1668, "y": 1333, "type": "token", "next": ["lava10"]},
    lava10: {"x": 1543, "y": 1259, "type": "rocket", "next": ["lava11", "jungle8"]},
    lava11: {"x": 1605, "y": 1126, "type": "bin", "next": ["lava12"]},
    lava12: {"x": 1694, "y": 1011, "type": "stall", "next": ["lava13"]},
    lava13: {"x": 1815, "y": 929, "type": "rocket", "next": ["lava0", "ice8"]},
    jungle0: {"x": 235, "y": 1150, "type": "wheel", "next": ["jungle1"]},
    jungle1: {"x": 289, "y": 1014, "type": "token", "next": ["jungle2"]},
    jungle2: {"x": 423, "y": 954, "type": "tent", "next": ["jungle3"]},
    jungle3: {"x": 576, "y": 955, "type": "bin", "next": ["jungle4"], "booth": true},
    jungle4: {"x": 720, "y": 990, "type": "token", "next": ["jungle5"]},
    jungle5: {"x": 866, "y": 949, "type": "rocket", "next": ["jungle6", "candy7"]},
    jungle6: {"x": 995, "y": 996, "type": "stall", "next": ["jungle7"]},
    jungle7: {"x": 1057, "y": 1132, "type": "rocket", "next": ["jungle8", "lava11"]},
    jungle8: {"x": 1011, "y": 1270, "type": "token", "next": ["jungle9"]},
    jungle9: {"x": 879, "y": 1341, "type": "bin", "next": ["jungle10"]},
    jungle10: {"x": 728, "y": 1350, "type": "stall", "next": ["jungle11"], "booth": true},
    jungle11: {"x": 582, "y": 1331, "type": "token", "next": ["jungle12"]},
    jungle12: {"x": 432, "y": 1355, "type": "tent", "next": ["jungle13"]},
    jungle13: {"x": 307, "y": 1285, "type": "token", "next": ["jungle0"]},
  },
};
const N = map.nodes, WORLDS = {
  candy: { x: 640, y: 385, name: "Sugar Rush", glow: "#ff5fb0", tint: "#ffb3dc", line: [[640,245],[670,239],[700,226],[730,208],[760,191],[790,180],[820,173],[851,168],[882,165],[912,166],[940,173],[968,186],[998,205],[1025,228],[1047,253],[1060,280],[1064,309],[1062,343],[1053,377],[1039,410],[1020,440],[996,466],[965,489],[931,511],[893,531],[855,550],[815,569],[773,589],[728,606],[684,618],[640,623],[596,618],[552,606],[507,589],[465,569],[425,550],[387,531],[349,511],[315,489],[284,466],[260,440],[241,410],[227,377],[218,343],[216,309],[220,280],[233,253],[255,228],[282,205],[312,186],[340,173],[368,166],[398,165],[429,168],[460,173],[490,180],[520,191],[550,208],[580,226],[610,239],[640,245]] },
  ice: { x: 1960, y: 365, name: "Brass Monkeys", glow: "#4bc8ff", tint: "#a9ecff", line: [[1960,175],[2000,172],[2040,165],[2081,157],[2121,153],[2160,155],[2201,163],[2245,176],[2287,192],[2323,214],[2350,240],[2368,275],[2380,317],[2385,363],[2382,408],[2370,445],[2348,476],[2315,504],[2275,529],[2232,549],[2190,565],[2147,575],[2102,580],[2054,581],[2007,581],[1960,580],[1913,581],[1866,581],[1818,580],[1773,575],[1730,565],[1688,549],[1645,529],[1605,504],[1572,476],[1550,445],[1538,408],[1535,363],[1540,317],[1552,275],[1570,240],[1597,214],[1633,192],[1675,176],[1719,163],[1760,155],[1799,153],[1839,157],[1880,165],[1920,172],[1960,175]] },
  lava: { x: 1965, y: 1135, name: "Hot Pants", glow: "#ff7a2a", tint: "#ffb27a", line: [[1965,910],[2006,911],[2048,915],[2090,923],[2129,934],[2165,950],[2197,972],[2226,1000],[2252,1031],[2277,1064],[2300,1095],[2325,1126],[2351,1159],[2374,1192],[2388,1223],[2390,1250],[2377,1273],[2351,1295],[2317,1313],[2277,1328],[2235,1340],[2188,1347],[2135,1351],[2079,1351],[2021,1351],[1965,1350],[1909,1351],[1851,1351],[1795,1351],[1742,1347],[1695,1340],[1653,1328],[1613,1313],[1579,1295],[1553,1273],[1540,1250],[1542,1223],[1556,1192],[1579,1159],[1605,1126],[1630,1095],[1653,1064],[1678,1031],[1704,1000],[1733,972],[1765,950],[1801,934],[1840,923],[1882,915],[1924,911],[1965,910]] },
  jungle: { x: 635, y: 1150, name: "Jungle Bungle", glow: "#3fe08a", tint: "#a6ffcf", line: [[235,1150],[233,1116],[242,1082],[258,1051],[279,1023],[305,1000],[336,981],[375,966],[417,955],[462,948],[505,945],[548,949],[593,960],[637,974],[682,985],[725,990],[767,984],[810,969],[851,954],[890,943],[925,945],[957,961],[988,988],[1015,1021],[1036,1056],[1050,1090],[1057,1124],[1057,1160],[1051,1196],[1039,1230],[1020,1260],[992,1286],[955,1309],[913,1329],[868,1345],[825,1355],[783,1357],[739,1352],[695,1343],[650,1334],[605,1330],[558,1334],[509,1343],[461,1352],[415,1355],[375,1345],[338,1319],[302,1280],[272,1235],[248,1189],[235,1150]] },
};

/* ---------- rocket flights ---------- */
// Each world's rocket stands on a pad just off its edge. The flight is a curve from the pad to the space it lands on.
const PAD = { candy9: [-150, 140], jungle5: [70, -150], ice5: [165, 135], lava13: [-115, -115] }, world = id => id.replace(/\d+$/, ""), hops = {};
Object.keys(N).filter(id => N[id].type === "rocket").forEach(id => {
  const n = N[id], to = n.next[1], w = WORLDS[world(id)], b = N[to], d = Math.hypot(n.x - w.x, (n.y - w.y) * 1.4), o = PAD[id] || [(n.x - w.x) / d * 150, (n.y - w.y) / d * 150], a = { x: n.x + o[0], y: n.y + o[1] };
  const across = Math.abs(b.x - a.x) > Math.abs(b.y - a.y), side = ["candy", "jungle"].includes(world(id)) ? -1 : 1, m = { x: (a.x + b.x) / 2 + (across ? 0 : side * 60), y: (a.y + b.y) / 2 - (across ? 125 : 0) };
  const at = u => ({ x: (1 - u) ** 2 * a.x + 2 * u * (1 - u) * m.x + u * u * b.x, y: (1 - u) ** 2 * a.y + 2 * u * (1 - u) * m.y + u * u * b.y }), ang = u => { const p = at(Math.max(0, u - .02)), q = at(Math.min(1, u + .02)); return Math.atan2(q.y - p.y, q.x - p.x); };
  hops[id + ">" + to] = { id, to, pad: a, at, ang, tint: WORLDS[world(to)].tint };
});
const HOPS = Object.values(hops);
map.hop = (a, b) => hops[a + ">" + b];
map.aim = (a, b) => { const h = map.hop(a, b); return h ? Math.atan2(h.at(.2).y - N[a].y, h.at(.2).x - N[a].x) : Math.atan2(N[b].y - N[a].y, N[b].x - N[a].x); };

/* ---------- what floats about ---------- */
const bob = (t, p, k, T = 3.2) => Math.sin(t * TAU / T + p) * k, C = WORLDS.candy, I = WORLDS.ice, V = WORLDS.lava, HOLE = { x: 1300, y: 770 };
// picture, x, y, width, where it is in its bob. They are drawn after the worlds, so keep them clear of the land.
const DECO = [["p_ring", 1300, 150, 190, .3], ["p_green", 70, 790, 130, 1.4], ["p_lemon", 2560, 765, 190, 2.2], ["p_pink", 1290, 1395, 160, 3.1], ["p_band", 2520, 95, 120, 4], ["twin_b", 60, 95, 90, 5], ["rock", 1180, 1240, 54, .8], ["rock", 1425, 1250, 40, 2], ["rock", 1235, 345, 46, 3], ["rock", 1435, 575, 56, 4.2], ["rock", 280, 850, 44, 5], ["rock", 2380, 745, 48, 1], ["p_band", -60, 1330, 150, 2], ["p_pink", 2690, 1290, 130, 1]];
const GATES = [[C.x + 200, C.y + 20, 1], [V.x + 170, V.y + 70, -1]];
const art = ["sky-s", "blackhole", "worm", "gate", "ticketplanet", "market", "twin_a", "twin_b", "pad", "ship", "p_ring", "p_band", "p_green", "p_pink", "p_lemon", "rock", "ufo"].map(n => "gx-" + n).concat(Object.values(map.look.spaces));

// Glows are painted once, small, and stretched: working one out afresh every frame is slow on a TV stick.
let glows = {}; function glow(v, x, y, r, col, a = 1, sy = 1) {
  if (v.X(x + r) < 0 || v.X(x - r) > v.W || v.Y(y + r) < 0 || v.Y(y - r) > v.H) return; let g = glows[col];
  if (!g) { g = glows[col] = document.createElement("canvas"); g.width = g.height = 128; const q = g.getContext("2d"), k = q.createRadialGradient(64, 64, 0, 64, 64, 64); k.addColorStop(0, col); k.addColorStop(.45, col + "88"); k.addColorStop(1, col + "00"); q.fillStyle = k; q.fillRect(0, 0, 128, 128); }
  const c = v.c, z = v.z, was = c.globalCompositeOperation; c.globalAlpha = a; c.globalCompositeOperation = "screen"; c.drawImage(g, v.X(x - r), v.Y(y - r * sy), 2 * r * z, 2 * r * sy * z); c.globalAlpha = 1; c.globalCompositeOperation = was;
}
const shade = (v, x, y, w, a = .3) => Fair.spot(v.c, `rgba(40,10,80,${a})`, v.X(x), v.Y(y), w * v.z, w * .42 * v.z);
function turned(v, n, x, y, r, a, sy = 1) { const p = v.img("gx-" + n); if (!p.ok) return; const c = v.c, z = v.z; c.save(); c.translate(v.X(x), v.Y(y)); c.scale(z, z * sy); c.rotate(a); c.drawImage(p.im, -r, -r, 2 * r, 2 * r); c.restore(); }
let light = null; // the beam over a ticket planet
let small = null; // the little map without anybody on it, painted once at the size it shows: its outlines are slow to draw
function little(sky, w, h, scale, r, z) {
  const k = document.createElement("canvas"), c = k.getContext("2d"); k.width = w; k.height = h; c.scale(scale, scale); w /= scale; h /= scale; c.beginPath(); c.roundRect(0, 0, w, h, r); c.fillStyle = "#2b1470"; c.fill(); c.clip(); c.drawImage(sky, 0, 0, w, h); c.lineJoin = "round";
  for (const q of Object.values(WORLDS)) { c.beginPath(); q.line.forEach((p, i) => c[i ? "lineTo" : "moveTo"]((p[0] + 50) * z, (p[1] + 10) * z)); c.closePath(); c.globalAlpha = .6; c.fillStyle = q.glow; c.fill(); c.globalAlpha = 1; c.lineWidth = r * .42; c.strokeStyle = CREAM; c.stroke(); } return k;
}
// A wormhole, open by k (0 to 1).
function wormhole(v, x, y, k, t, way = 1) { if (k <= .02) return; glow(v, x, y, 130 * k, "#4be8ff", .7); turned(v, "worm", x, y, 57 * k, way * t * 1.6); v.spr("gx-gate", x, y, 142 * k); }

map.life = {
  art, big: ["gx-sky", ...Object.keys(WORLDS).map(w => "gx-" + w)], glow, wormhole, forget() { glows = {}; small = light = null; }, // forget: the graphics chip lost its pictures
  // The part that never moves by itself: the sky and the four worlds. board.js keeps it as one picture while the camera is still.
  ground(v) {
    const { c, cam } = v, s = Fair.tiles("gx-sky"), worlds = Object.keys(WORLDS).map(w => [Fair.tiles("gx-" + w), v.X(WORLDS[w].x - 680), v.Y(WORLDS[w].y - 430)]);
    // The sky is further away than the worlds, so it moves less.
    const k = s.ok ? Math.max(v.W / s.w, v.H / s.h) * (1.16 + .12 * clamp(cam.z / v.least - 1, 0, 2)) : 1, sw = s.w * k, sh = s.h * k, sx = -(sw - v.W) * clamp(cam.x / 2600), sy = -(sh - v.H) * clamp(cam.y / 1550);
    for (const [b, x, y] of worlds) if (b.ok) b.ahead(c, x, y, 1360 * v.z, 1360 * b.h / b.w * v.z); if (s.ok) s.ahead(c, sx, sy, sw, sh);
    if (s.ok) s.draw(c, sx, sy, sw, sh); else { c.fillStyle = "#3a1c8a"; c.fillRect(0, 0, v.W, v.H); }
    for (const [b, x, y] of worlds) if (b.ok) b.draw(c, x, y, 1360 * v.z, 1360 * b.h / b.w * v.z); // each has its glow painted in
  },
  back(v) {
    const { c, t } = v;
    glow(v, HOLE.x, HOLE.y, 330, "#ffb0e8", .35, .6); turned(v, "blackhole", HOLE.x, HOLE.y, 270, t * .5236, .62);
    for (const [q, x, y, w, p] of DECO) if (v.sees(x, y, w)) v.spr("gx-" + q, x, y + bob(t, p, 9, q === "rock" ? 2 : 4), w, { r: q === "rock" ? Math.sin(t * 1.57 + p) * .25 : bob(t, p + 1, .03, 4) });
    if (v.busy) return; // a fork's own arrows show the way then
    for (const h of HOPS) for (let i = 0; i < 16; i++) { const u = (i + (t * 1.1) % 1) / 16, e = h.at(u), x = v.X(e.x), y = v.Y(e.y); if (x < 0 || x > v.W || y < 0 || y > v.H) continue; c.globalAlpha = .9 * Math.min(1, u * 6, (1 - u) * 5); Fair.spot(c, h.tint, x, y, 6.5 * v.z); } c.globalAlpha = 1;
  },
  // [how far down the screen it stands, draw it]
  stand(v, S) {
    const l = [], t = v.t, put = (y, x, r, f) => { if (v.sees(x, y, r)) l.push([y, f]); };
    for (const h of HOPS) { const a = h.pad, y = a.y + bob(t, a.x, 5), gone = S.phase === "step" && S.d.fly && S.d.from === h.id; put(a.y + 30, a.x, 200, () => { v.spr("gx-pad", a.x, y, 112); if (!gone) v.spr("gx-ship", a.x, y + 4, 64, { ay: 1 }); }); }
    put(C.y + 20, C.x, 200, () => { shade(v, C.x, C.y + 40, 46); v.spr("gx-market", C.x, C.y - 20 + bob(t, 1, 8), 112); });
    for (const [x, y, k] of GATES) put(y, x, 200, () => { const yy = y - 28 + bob(t, k, 6); shade(v, x, y + 48, 50); wormhole(v, x, yy, 1, t, k); });
    if (S.phase !== "wheel") [0, 1].forEach(k => { const q = this.seat(k, t); put(I.y + 20 + Math.sin(q.a) * 30, q.x, 160, () => this.twin(v, k, q)); });
    return l;
  },
  // The two planets that go round each other over the ice, faster while somebody rides on them.
  turn: 0, was: 0, spin: 1, seat(k, t) { if (!k && t != null) { this.turn += Math.min(.1, Math.max(0, t - this.was)) * this.spin; this.was = t; } const a = this.turn * 1.05 + k * Math.PI, R = map.ride; return { a, x: R.x + Math.cos(a) * R.rx, y: R.y + Math.sin(a) * R.ry + bob(t || 0, k * 2, 4) }; },
  twin(v, k, q) { shade(v, q.x, I.y + 50 + Math.sin(q.a) * 30, 26, .2); v.spr(k ? "gx-twin_b" : "gx-twin_a", q.x, q.y, 74 + 8 * Math.sin(q.a)); },
  // The rocket under somebody who's flying, with its flames. q: { x, y, r }, h: which flight, u: how far along
  ship(v, h, u, q) {
    const c = v.c, t = v.t; for (let i = 20; i > 0; i--) { const g = h.at(clamp(u - .035 - i * .012)), j = (i * 7 + Math.floor(t * 20) * 3) % 5 - 2; c.globalAlpha = (1 - i / 21) * .85 * clamp(u * 8); Fair.spot(c, i < 6 ? "#fff3b0" : i < 12 ? "#ffb52e" : "#ff5fb0", v.X(g.x + j * 2), v.Y(g.y + j * 2.5), (20 - i * .6) * v.z); } c.globalAlpha = 1; v.spr("gx-ship", q.x, q.y, 112, { r: q.r });
  },
  // The ticket planet: a beam of light down to its space, so it shows from anywhere.
  booth(v, n, a, up) {
    const c = v.c, z = v.z, x = n.x, y = n.y, t = v.t; if (!v.sees(x, y - 150, 330)) return; const yy = y - 34 - up + bob(t, x, 8); if (!light) { light = document.createElement("canvas"); light.width = 420; light.height = 860; const q = light.getContext("2d"), g = q.createLinearGradient(0, 860, 0, 0); g.addColorStop(0, "rgba(255,214,90,.75)"); g.addColorStop(1, "rgba(255,214,90,0)"); q.fillStyle = g; q.beginPath(); q.moveTo(114, 860); q.lineTo(0, 0); q.lineTo(420, 0); q.lineTo(306, 860); q.fill(); }
    c.save(); c.globalAlpha = clamp(a) * clamp(1 - up / 200); c.globalCompositeOperation = "screen"; c.drawImage(light, v.X(x - 105), v.Y(y - 430), 210 * z, 430 * z); c.restore();
    glow(v, x, yy - 60, 190, "#ffd75a", (.55 + .1 * Math.sin(t * 3)) * clamp(a)); shade(v, x, y + 6, 58); v.spr("gx-ticketplanet", x, yy, 176, { ay: 1, a });
  },
  // Names of the worlds when the whole galaxy is showing, and a little map in the corner when it isn't. r: a size that suits the screen.
  over(v, S, cur, r) {
    const c = v.c; if (S.screen !== "game") return; const far = clamp((v.cam.z / v.least - 1.15) * 5);
    if (far < 1 && !["mgpick", "mghow", "mg", "mgres"].includes(S.phase)) { c.globalAlpha = 1 - far; for (const w in WORLDS) { const q = WORLDS[w]; v.words(q.name, q.x, q.y + 312, 52); } c.globalAlpha = 1; }
    if (far <= 0 || ["intro", "event", "stall"].includes(S.phase)) return; const w = r * 13.5, h = w * .625, x = r, y = r * 5.4, z = w / 2700, mx = q => x + (q + 50) * z, my = q => y + (q + 10) * z, s = v.img("gx-sky-s");
    const scale = c.getTransform().a, wide = Math.round(w * scale); if (s.ok && (!small || small.width !== wide)) small = little(s.im, wide, Math.round(h * scale), scale, r, z);
    c.save(); c.globalAlpha = far; if (small) c.drawImage(small, x, y, w, h); else { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = "#2b1470"; c.fill(); } c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); c.lineJoin = "round";
    (S.booths || []).forEach(b => { const X = mx(N[b].x), Y = my(N[b].y); c.beginPath(); for (let i = 0; i < 10; i++) { const R = (i % 2 ? .42 : .92) * r, a = i * Math.PI / 5 - Math.PI / 2; c.lineTo(X + R * Math.cos(a), Y + R * Math.sin(a)); } c.closePath(); c.lineWidth = r * .3; c.strokeStyle = INK; c.stroke(); c.fillStyle = GOLD; c.fill(); });
    S.players.slice().sort((a, b) => (a === cur) - (b === cur)).forEach(p => { const n = v.spot(p) || N[p.at], X = mx(n.x), Y = my(n.y), R = r * (p === cur ? .8 : .58), im = v.img(`c-${p.char}-idle`); c.beginPath(); c.arc(X, Y, R, 0, 7); c.fillStyle = "#fff"; c.fill(); c.lineWidth = r * .16; c.strokeStyle = p === cur ? "#e2342d" : INK; c.stroke(); if (im.ok) c.drawImage(im.im, X - R * 1.25, Y - R * 1.4, R * 2.5, R * 2.5); });
    c.restore(); c.beginPath(); c.roundRect(x, y, w, h, r); c.lineWidth = r * .28; c.strokeStyle = INK; c.stroke(); c.restore();
  },
};
return map;
})();
