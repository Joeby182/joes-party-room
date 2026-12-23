/* The way to the ticket booths, drawn on the board: a trail of gold arrows along the path to the nearest one, with a sign where
 * it goes off the edge of the screen. At a fork each way gets a big arrow and a trail in its own colour (the same as on the phone) and a label.
 * It works everything out from the map's "next" and the open booths, so any map can use it. board.js calls it:
 *   const T = FairTrail(map); T.box(S, cur) what to fit in at a fork; T.draw(c, view, S, cur, t) on the ground; T.signs(...) on top.
 * view: { X, Y, z, W, H, spr, img } turns map units into screen pixels. Colours for the two ways are FairTrail.WAYS. */
window.FairTrail = (function () {
"use strict";
const INK = "#1d2a6b", CREAM = "#fff6e0", GOLD = "#ffc42e", WAYS = ["#e2342d", "#2f8df5"], WALK = ["turn", "pickn", "dice", "step"];
const make = map => {
  const N = map.nodes, dist = FairRules.paths(map), memo = {}; let side = {}; // side: where each fork label goes, chosen once
  const toBooth = (id, booths) => Math.min(...booths.map(b => dist(id, b)));
  // The spaces from here to the nearest open booth. Starting on a booth means the next one: you buy as you arrive. first: go this way.
  function route(from, booths, first) {
    const k = [from, first, booths].join(); if (memo.k && memo[k]) return memo[k]; if (Object.keys(memo).length > 60) Object.keys(memo).forEach(q => delete memo[q]); memo.k = 1;
    const best = id => N[id].next.slice().sort((a, b) => toBooth(a, booths) - toBooth(b, booths))[0], l = [from]; let at = first || best(from);
    while (at && toBooth(at, booths) < 999 && l.length < 200) { l.push(at); if (booths.includes(at)) return memo[k] = l; at = best(at); }
    return memo[k] = null;
  }
  // What to show now: one gold trail, or one for each way at a fork, the shortest last so that it is on top.
  function trails(S, cur) {
    if (S.screen !== "game" || !cur || !N[cur.at] || !S.booths || !S.booths.length) return [];
    if (WALK.includes(S.phase)) { const l = route(cur.at, S.booths); return l ? [{ l, col: GOLD, best: true }] : []; }
    if (S.phase !== "fork") return []; const w = S.d.ways.map((o, i) => ({ l: route(cur.at, S.booths, o.id), col: WAYS[i % 2], i, id: o.id })), min = Math.min(...w.map(q => q.l ? q.l.length : 999));
    w.forEach(q => { q.best = !!q.l && q.l.length === min; }); return w.sort((a, b) => (b.l ? b.l.length : 999) - (a.l ? a.l.length : 999));
  }
  // Arrows are outlines, which are slow to draw, so each colour is painted once (at a size near the one wanted) and then used like a picture.
  let heads = {};
  function chevron(c, x, y, ang, s, col) {
    const want = s * c.getTransform().a, n = want > 60 ? 100 : want > 36 ? 60 : want > 20 ? 36 : 20, id = col + n; let k = heads[id]; // n: half the arrow's height, in dots
    if (!k) {
      k = heads[id] = document.createElement("canvas"); k.width = k.height = n * 4; const q = k.getContext("2d"); q.translate(n * 2, n * 2); q.beginPath(); q.moveTo(-n * .55, -n); q.lineTo(n * .75, 0); q.lineTo(-n * .55, n); q.lineTo(-n * .1, 0); q.closePath(); q.lineJoin = "round";
      if (map.edge) { q.lineWidth = n * 1.05; q.strokeStyle = map.edge; q.stroke(); } q.lineWidth = n * .55; q.strokeStyle = INK; q.stroke(); q.fillStyle = col; q.fill();
    }
    c.save(); c.translate(x, y); c.rotate(ang); c.drawImage(k, -s * 2, -s * 2, s * 4, s * 4); c.restore();
  }
  // Points for arrows between two spaces: one halfway along, or several along the curve if you fly (map.hop, see board-map-galaxy.js).
  const marks = (p, q, h = map.hop && map.hop(p, q)) => h ? [.14, .26, .38, .5, .62, .74, .86].map(u => [h.at(u).x, h.at(u).y, h.ang(u)]) : [[(N[p].x + N[q].x) / 2, (N[p].y + N[q].y) / 2, Math.atan2(N[q].y - N[p].y, N[q].x - N[p].x)]];
  return {
    route, forget() { heads = {}; }, // forget: the graphics chip lost its pictures
    // At a fork: the box round the player, both ways and the nearest booth, in map units.
    box(S, cur) { const w = trails(S, cur), l = w.filter(q => q.best && q.l).flatMap(q => q.l).concat(w.map(q => q.id), cur.at).map(id => N[id]).concat(...w.map(q => map.hop && map.hop(cur.at, q.id)).filter(Boolean).map(h => [h.at(0), h.at(.5)])), x = l.map(n => n.x), y = l.map(n => n.y); return { x0: Math.min(...x) - 90, x1: Math.max(...x) + 90, y0: Math.min(...y) - 230, y1: Math.max(...y) + 60 }; },
    draw(c, v, S, cur, t) {
      const seen = {}, z = v.z, list = trails(S, cur), s = Math.max(17 * z, 8); list.slice().reverse().forEach(({ l, col, best }) => {
        if (!l) return; const n = N[l[l.length - 1]];
        if (best) { const k = (t * .8) % 1; c.lineWidth = 6 * z; c.strokeStyle = GOLD; [k, (k + .5) % 1].forEach(q => { c.globalAlpha = 1 - q; c.beginPath(); c.ellipse(v.X(n.x), v.Y(n.y), (46 + q * 34) * z, (34 + q * 25) * z, 0, 0, 7); c.stroke(); }); c.globalAlpha = 1; } // rings spreading from the booth's space
        for (let i = S.phase === "fork" && !(map.hop && map.hop(l[0], l[1])) ? 1 : 0; i < (best || l.length < 13 ? l.length - 1 : 6); i++) { // a long way round only shows how it sets off
          const id = l[i] + l[i + 1]; if (seen[id]) continue; seen[id] = 1; // two trails that join share the rest of the way
          marks(l[i], l[i + 1]).forEach(([mx, my, ang], j) => {
            const x = v.X(mx), y = v.Y(my); if (x < -40 || x > v.W + 40 || y < -40 || y > v.H + 40) return;
            const wave = Math.max(0, Math.cos((t * 1.4 - (i + j) * .16) * 6.283)); chevron(c, x, y, ang, s * (1 + wave * .35), col); // a ripple that runs towards the booth
          });
        }
      });
    },
    // Arrows and labels that go over everything: how far each way is at a fork, or a signpost where the trail leaves the screen.
    // goal(fn) runs fn with the camera where it is heading: a fork's labels pick their places from there, and keep them while it moves.
    signs(c, v, S, cur, t, goal) {
      const key = [S.k, S.gid, v.W, v.H].join(); if (S.phase === "fork" && goal && side.key !== key) { side = { key }; c.save(); c.beginPath(); c.rect(0, 0, 0, 0); c.clip(); goal(() => this.signs(c, v, S, cur, t)); c.restore(); }
      const list = trails(S, cur), r = Math.min(v.W / 64, v.H / 48), z = v.z;
      const sign = (x, y, text, o) => { // a cream label with the booth on it. x can be a function that picks the spot, given the label's size
        const fs = r * (o.best ? 2.1 : 1.7), h = fs * 1.75, p = v.img((map.look || {}).booth || "booth"), iw = o.best && p.ok ? h * 1.25 : 0; c.font = `400 ${fs}px Chango,system-ui`; const aw = o.ang == null ? 0 : fs * 1.5, w = c.measureText(text).width + fs * 1.3 + iw + aw;
        if (typeof x === "function") [x, y] = x(w, h); x = Math.max(w / 2 + r, Math.min(v.W - w / 2 - r, x)); y = Math.max(r * 9 + h / 2, Math.min(v.H - r * 10 - h / 2, y)); const L = x - w / 2, T = y - h / 2;
        c.fillStyle = INK; c.beginPath(); c.roundRect(L - r * .3, T - r * .3, w + r * .6, h + r * .85, h * .45); c.fill(); c.fillStyle = o.best ? CREAM : "#fff"; c.beginPath(); c.roundRect(L, T, w, h, h * .4); c.fill(); c.lineWidth = r * .35; c.strokeStyle = o.col; c.stroke();
        if (iw) { const ih = h * 1.5, k = ih / p.im.height; c.drawImage(p.im, L + iw * .55 - p.im.width * k / 2, T + h - ih - r * .1, p.im.width * k, ih); }
        c.fillStyle = INK; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(text, L + fs * .65 + iw, y + fs * .06); if (aw) chevron(c, L + w - fs * 1.05 + Math.sin(t * 6) * r * .25, y, o.ang, fs * .55, o.col);
      };
      const far = n => `${n} ${n === 1 ? "step" : "steps"}`;
      if (S.phase === "fork") {
        const a = N[cur.at], ax = v.X(a.x), ay = v.Y(a.y), tall = v.tall(), s = Math.max(34 * z, Math.min(v.W, v.H) * .034), hit = (p, q) => Math.max(0, Math.min(p[2], q[2]) - Math.max(p[0], q[0])) * Math.max(0, Math.min(p[3], q[3]) - Math.max(p[1], q[1]));
        // The arrows, clear of the player, who stands taller than the space they are on.
        const busy = [[ax - tall * .4, ay - tall, ax + tall * .4, ay + 10]], arrows = list.map(q => { const n = N[q.id], fly = map.hop && map.hop(cur.at, q.id); if (fly) { const p = fly.at(.2), x = v.X(p.x), y = v.Y(p.y); busy.push([x - s * 1.2, y - s * 1.2, x + s * 1.2, y + s * 1.2], [v.X(fly.pad.x) - 45 * z, v.Y(fly.pad.y) - 90 * z, v.X(fly.pad.x) + 45 * z, v.Y(fly.pad.y) + 20 * z]); return { q, x, y, ang: fly.ang(.2) }; }
          const ang = Math.atan2(n.y - a.y, n.x - a.x), up = Math.max(0, -Math.sin(ang)), d = Math.max(Math.hypot(n.x - a.x, n.y - a.y) * .62 * z, s * 1.9, up * (tall + s)), x = ax + Math.cos(ang) * d, y = ay + Math.sin(ang) * d; busy.push([x - s * 1.2, y - s * 1.2, x + s * 1.2, y + s * 1.2]); return { q, x, y, ang }; });
        list.forEach(q => { if (!q.l) return; q.l.slice(1, 7).forEach(id => { const x = v.X(N[id].x), y = v.Y(N[id].y); busy.push([x - 30 * z, y - 24 * z, x + 30 * z, y + 24 * z]); }); const n = N[q.l[q.l.length - 1]], x = v.X(n.x), y = v.Y(n.y); busy.push([x - 70 * z, y - 210 * z, x + 70 * z, y]); });
        arrows.forEach(({ q, x, y, ang }) => { const k = s * (1 + Math.sin(t * 6) * .08); c.save(); c.translate(x, y); c.rotate(ang); c.beginPath(); c.moveTo(-k, -k * .45); c.lineTo(k * .1, -k * .45); c.lineTo(k * .1, -k); c.lineTo(k * 1.2, 0); c.lineTo(k * .1, k); c.lineTo(k * .1, k * .45); c.lineTo(-k, k * .45); c.closePath(); c.lineJoin = "round"; c.lineWidth = k * .36; c.strokeStyle = INK; c.stroke(); c.fillStyle = q.col; c.fill(); c.restore(); });
        const gap = (o, b) => Math.hypot(Math.max(b[0] - o.x, 0, o.x - b[2]), Math.max(b[1] - o.y, 0, o.y - b[3]));
        // Each label goes on whichever side of its arrow covers the least.
        arrows.forEach(({ q, x, y }) => { if (!q.l) return; sign((w, h) => {
          const g = s * 1.4, at = [[x + g + w / 2, y], [x - g - w / 2, y], [x, y - g - h * .6], [x, y + g + h * .6], [x + g + w / 2, y - h], [x - g - w / 2, y - h], [x + g + w / 2, y + h], [x - g - w / 2, y + h], [x + w / 2, y + g + h * .6], [x + w / 2, y - g - h * .6]].map(([X, Y], i) => { const b = [X - w / 2, Y - h * .75, X + w / 2, Y + h * .6], out = Math.max(0, r - b[0]) + Math.max(0, b[2] - v.W + r) + Math.max(0, r * 9 - b[1]) + Math.max(0, b[3] - v.H + r * 10); const mixed = arrows.some(o => o.q !== q && gap(o, b) < gap({ x, y }, b) * 1.5); // must be plain which arrow it belongs to
            return { X, Y, b, i, bad: (side[q.id] === i ? -1e9 : 0) + i + out * h + (mixed ? w * h * 2.5 : 0) + hit(b, busy[0]) * 8 + busy.reduce((n, o) => n + hit(b, o) * 1.5, 0) }; }).sort((m, n) => m.bad - n.bad)[0];
          busy.push(at.b); side[q.id] = at.i; return [at.X, at.Y]; }, 0, (map.ways ? map.ways[q.i] + ": " : "") + far(q.l.length - 1), q); });
        return;
      }
      const q = list[0]; if (!q || S.phase === "step") return; const box = [r * 2, r * 11, v.W - r * 2, v.H - r * 11], inside = (x, y) => x > box[0] && x < box[2] && y > box[1] && y < box[3], P = q.l.map(id => [v.X(N[id].x), v.Y(N[id].y)]), end = P[P.length - 1];
      if (inside(end[0], end[1])) return; for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]]; if (inside(b[0], b[1])) continue; let g = 1; for (let k = 0; k <= 1; k += .1) if (!inside(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)) { g = k; break; } return sign(a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g - 58 * z, far(q.l.length - 1), { best: true, col: GOLD, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) }); }
    },
  };
};
make.WAYS = WAYS; return make;
})();
