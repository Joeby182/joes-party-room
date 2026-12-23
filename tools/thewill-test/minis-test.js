// node minis-test.js [ids]: every mini-game with 4 to 8 bots: does it finish in time, are ties rare, does pub() survive being sent,
// and does nonsense from a phone do any harm? No browser needed.
const fs = require("fs"), path = require("path"), assert = require("assert"), dir = path.join(__dirname, "../../games/thewill"); require(path.join(dir, "games.js")); fs.readdirSync(path.join(dir, "minis")).forEach(f => require(path.join(dir, "minis", f)));
const W = globalThis.WillGames, want = process.argv[2] ? process.argv[2].split(",") : W.list.map(d => d.id);
for (const id of want) for (const people of [0, 1]) {
  const d = W.byId[id]; let long = 0, sum = 0, ties = 0, runs = 0, big = 0, changes = 0; const place = {};
  for (let n = 4; n <= 8; n++) for (let r = 0; r < 25; r++) {
    const rnd = W.random(r * 31 + n), k = W.kit(n, rnd, { bot: s => s >= people * 2, changed: () => { changes++; } }); let M = d.begin(k), t = 0; assert.equal(typeof d.how[1], "string");
    while (!d.over(M)) { d.tick(M, 50, k); t += 50; assert(t <= d.ms + 1000, id + " never ends"); if (rnd() < .05) { d.act(M, Math.floor(rnd() * n), { g: [0, 3, -1, 99, "x", null][Math.floor(rnd() * 6)], d: Math.floor(rnd() * 3), c: 0, y: [[1, .5], ["a", 2], null], f: rnd() < .1, v: rnd() * 200 - 50, t: "x" }, k); } if (rnd() < .002) M = JSON.parse(JSON.stringify(M)); if (t % 1000 === 0) { big = Math.max(big, JSON.stringify(d.pub(M)).length); if (d.priv) for (let s = 0; s < n; s++) JSON.stringify(d.priv(M, s)); } }
    const sc = d.scores(M, k); assert(sc.length === n && sc.every(Number.isFinite), id + " bad scores " + sc); if (new Set(sc).size < n) ties++; for (let s = 0; s < n; s++) assert.equal(typeof d.score(M, s), "string"); long = Math.max(long, t); sum += t; runs++;
  }
  console.log(`${id.padEnd(12)} ${people ? "with idle and silly people" : "bots only"}: ${(sum / runs / 1000).toFixed(0)} s on average, ${(long / 1000).toFixed(0)} s at most, ties in ${ties} of ${runs}, up to ${big} characters sent, ${(changes / (sum / 1000)).toFixed(1)} changes a second`);
}
