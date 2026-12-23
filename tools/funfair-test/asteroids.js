// node asteroids.js [runs] : is there always a way through Asteroid Dodge? Flies every possible path at once: from each place the saucer could be, everywhere it could
// slide to in the next frame, less wherever a rock would hit it. If nowhere is left, that run could not be survived. Nobody plays, so no hit ever clears a rock away.
const fs = require('fs'), path = require('path'), SRC = fs.readFileSync(path.join(__dirname, '../../games/funfair/minis/7-space.js'), 'utf8'), RUNS = +process.argv[2] || 200;
const FAST = +process.env.FAST || 300; // how quickly somebody can be expected to slide it, in game units a second (the screen is 390 across)
let def; const code = SRC.replace('!safe &&', 'false &&'); if (code === SRC) throw new Error('the hit test has moved: update this script');
new Function('window', 'Fair', 'CanvasRenderingContext2D', code)({}, { add: d => { if (d.id === 'asteroids') def = d; }, skins: {}, byId: {} }, class {});
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let stuck = 0, rocks = 0, tight = 0, when = [];
for (let seed = 1; seed <= RUNS; seed++) for (const H of [664, 844]) {
  const r = rng(seed * 7919), none = () => {}; let seen = []; const c = new Proxy({}, { get: () => none, set: () => true });
  const g = { t: 0, H, top: 0, score: 0, rnd: r, rf: (a, b) => a + (b - a) * r(), pick: l => l[Math.floor(r() * l.length)], me: { char: 'duck' }, GOLD: '', add: none, fx: none, voice: none, shake: none, buzz: none, burst: none, text: none, who: none, spr(n, x, y, w) { if (n.startsWith('x-rock')) seen.push([x, y, w]); } };
  const L = def.make(g), y = H - 146, N = 156, X = i => 40 + i * 2; let can = new Array(N).fill(true), dead = false; const reach = Math.max(1, Math.round(FAST / 60 / 2));
  while (g.t < def.secs && !dead) { g.t += 1 / 60; L.step(1 / 60); seen = []; L.draw(c); rocks = Math.max(rocks, seen.length); const near = seen.filter(q => Math.abs(q[1] - y) < 110), next = new Array(N).fill(false); let n = 0;
    for (let i = 0; i < N; i++) { let ok = false; for (let k = Math.max(0, i - reach); k <= Math.min(N - 1, i + reach) && !ok; k++) ok = can[k]; if (ok && near.every(q => Math.hypot(q[0] - X(i), (q[1] - y) * 1.15) >= q[2] * .43 + 27)) { next[i] = true; n++; } }
    can = next; if (!n) { dead = true; stuck++; when.push(Math.round(g.t)); } else if (n < 8) tight++; } }
console.log(`${RUNS * 2} runs, sliding at ${FAST} a second: ${stuck} with no way through${when.length ? ` (first at ${Math.min(...when)}s, typically ${when.sort((a, b) => a - b)[when.length >> 1]}s)` : ''}; most rocks at once ${rocks}; frames with only a sliver ${tight}`); process.exitCode = stuck ? 1 : 0;
