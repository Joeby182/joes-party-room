// Plays whole board games in a second or two, with no screen: node sim.js [games] [players] [short|standard|long] [funfair|galaxy]
// Real players are imitated too, sending the same messages their phones would, so every rule gets used.
const fs = require("fs"), path = require("path"), vm = require("vm"), D = path.join(__dirname, "../../games/funfair/"), R = require(D + "rules.js");
const load = (f, w) => { vm.runInNewContext(fs.readFileSync(D + f, "utf8"), w); return w; };
const minis = [], theme = process.argv[5] === "galaxy" ? "space" : ""; { const Fair = { add: d => minis.push(d), CHARS: {}, LOCALS: ["duck", "rat", "teddy", "floss", "toffee", "coconut", "whippy", "balloon"], skins: {}, byId: {} }; for (const f of fs.readdirSync(D + "minis")) load("minis/" + f, { window: {}, Fair, Math, console }); const in_ = d => d.only ? d.only === theme : !theme || !!(Fair.skins[theme] || {})[d.id]; for (let i = minis.length - 1; i >= 0; i--) if (!in_(minis[i])) minis.splice(i, 1); }
let map; if (theme) { require(D + "themes.js"); R.dress(theme); const w = { window: {}, document: {} }; load("board-map-galaxy.js", w); map = w.window.GalaxyMap; } else if (fs.existsSync(D + "board-map.js")) { const w = { window: {} }; load("board-map.js", w); map = w.window.FairMap; } else map = require("./rough-map.js");
const [games = 200, n = 4, len = "standard"] = process.argv.slice(2), sum = {}, bump = (k, v = 1) => sum[k] = (sum[k] || 0) + v; let ms = 0; const tick = [], recent = [];
for (let g = 0; g < +games; g++) {
  const S = { players: [], kicked: [], captain: "p0", k: 0 }, G = R.create({ map, minis, S, recent, say: (w, d) => { bump("say " + w); if (w === "land") bump("space " + d.type); if (w === "item") bump("item " + d.item); if (w === "event") bump("tent " + G.S.d.t.slice(0, 40)); } });
  for (let i = 0; i < +n; i++) S.players.push(G.newPlayer((i % 2 || g % 5 === 0 ? "bot-" : "p") + i, "P" + i, "duck", "#fff")); G.start(len); const sent = {}; let t = 0;
  while (S.screen === "game" && t < 4e6) {
    const before = S.k; G.tick(100); t += 100; if (t > 3.9e6) throw Error("stuck in " + S.phase);
    for (const p of S.players) { if (R.isBot(p.id)) continue; if (Math.random() < .002) p.on = !p.on; if (!p.on) continue; const d = S.d, act = o => G.act(p.id, Object.assign({ t: "act", k: S.k }, o)), key = p.id + S.k;
      if (S.phase === "mg" && S.mg.who.includes(p.id)) { const m = S.mg.m; if (t % 1000 === 0) G.act(p.id, { t: "live", m, v: 5 }); if (Math.random() < .004) G.act(p.id, { t: "tab", m, r: 0, v: 1, b: { 0: 1, 1: 2, 2: 0, 3: 1 } }); if (Math.random() < .004) G.act(p.id, { t: "done", m, v: Math.floor(Math.random() * 100) }); continue; }
      if (Math.random() > .04) continue;
      if (S.phase === "mghow") act(S.mg.who.includes(p.id) ? { a: "ready" } : { a: "back", id2: S.mg.who[0] });
      if (G.cur() !== p) continue; const o = S.players.find(q => q !== p);
      if (S.phase === "turn") { if (!d.used && p.items.length && Math.random() < .5) act({ a: "item", i: Math.floor(Math.random() * p.items.length) }); else act({ a: "roll", n: Array.from({ length: d.dice || 1 }, (_, i) => 1 + Math.floor(Math.random() * (i ? 6 : p.slow ? 3 : 10))) }); }
      else if (S.phase === "target" || S.phase === "versus") act({ a: "to", id2: o.id }); else if (S.phase === "pickn") act({ a: "n", n: 7 }); else if (S.phase === "fork") act({ a: "fork", to: d.ways[Math.floor(Math.random() * d.ways.length)].id }); else if (S.phase === "stall") act({ a: "buy", i: Math.floor(Math.random() * 4) - 1 }); }
    if (S.k !== before) for (const p of S.players) { if (p.tokens < 0 || p.items.length > 3 || !map.nodes[p.at] || !Number.isFinite(p.tokens)) throw Error("bad player " + JSON.stringify(p)); }
  }
  const l = G.rich(); ms += t; bump("tickets", l.reduce((a, p) => a + p.tickets, 0)); bump("award tickets", S.awards.reduce((a, w) => a + w.who.length, 0)); bump("winner tickets", l[0].tickets); bump("last tickets", l[l.length - 1].tickets); bump("end tokens", l.reduce((a, p) => a + p.tokens, 0) / +n); if (S.winners.length > 1) bump("shared wins"); bump("one-player leads", l[0].tickets - l[1].tickets);
}
console.log(`${games} games, ${n} players, ${len}: ${(ms / games / 60000).toFixed(1)} minutes each (mini-games ended early by the test)`); Object.keys(sum).sort().forEach(k => console.log(k.padEnd(48), (sum[k] / games).toFixed(2)));
