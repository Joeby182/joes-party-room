// Somebody leaves, or the game is stopped part-way, at every awkward moment: node leave.js [rounds of trying]
// The game must carry on with the right person's turn, never start half a showdown, and never get stuck.
const fs = require("fs"), path = require("path"), vm = require("vm"), D = path.join(__dirname, "../../games/funfair/"), R = require(D + "rules.js");
const w = { window: {} }; vm.runInNewContext(fs.readFileSync(D + "board-map.js", "utf8"), w); const map = w.window.FairMap, minis = [{ id: "solo", duel: true, secs: 30, bot: [0, 9], skill: "a" }, { id: "three", group: true, fits: [3, 6], secs: 30, skill: "b" }, { id: "two", group: true, duel: true, fits: [2, 6], secs: 30, skill: "c" }];
let bad = 0; const check = (ok, what) => { if (!ok) { bad++; console.log("BAD", what); } };
function game(n = 4) { const S = { players: [], kicked: [], captain: "p0", k: 0 }, G = R.create({ map, minis, S }); for (let i = 0; i < n; i++) S.players.push(G.newPlayer("p" + i, "P" + i, "duck", "#fff")); G.start("short"); G.next(); G.next(); G.next(); return G; }
const run = (G, until, max = 3e5) => { for (let t = 0; t < max && !until(G.S); t += 100) G.tick(100); return until(G.S); };
// A showdown between the player whose turn it is and somebody else, moved on to the phase asked for.
function showdown(G, phase) { const S = G.S, b = S.order[(S.turn + 2) % S.order.length]; S.phase = "versus"; S.d = {}; S.k++; G.act(S.order[S.turn], { t: "act", k: S.k, a: "to", id2: b }); check(run(G, s => s.phase === phase), "never got to " + phase); return [S.order[S.turn], b]; }
for (let i = 0; i < (+process.argv[2] || 40); i++) {
  for (const phase of ["duel", "mghow", "mg", "duelres"]) for (const who of ["a", "b", "fan"]) {
    const G = game(), S = G.S, [a, b] = showdown(G, phase), after = S.order[S.turn + 1], fan = S.order.find(q => q !== a && q !== b), go = { a, b, fan }[who]; G.leave(go);
    if (who === "fan") { check(S.phase === phase && S.mg, `${phase}: a watcher left and the showdown stopped`); continue; }
    check(!S.mg && S.phase === "turn", `${phase}: ${who} left, now in ${S.phase}`); check(S.order[S.turn] === (after === go ? S.order[1] : after), `${phase}: ${who} left and the wrong person is next`); const k = S.k; G.skipMini(); check(S.k === k, "skipping a mini-game in the middle of a turn");
  }
  // During a group game the seats stay as the phones dealt them.
  for (const phase of ["mgpick", "mghow", "mg"]) { const G = game(3), S = G.S; S.turn = 99; S.phase = "bought"; S.played = ["solo", "two"]; G.next(); check(run(G, s => s.phase === phase), "never got to " + phase); const n = S.mg.who.length; G.leave("p1"); if (phase === "mg") check(S.mg.who.length === n, "a seat went part-way through"); else check(S.mg.id !== "three" && S.mg.who.length === 2, `${phase}: ${S.mg.id} with ${S.mg.who.length}`); check(run(G, s => s.phase === "mgres") && !S.d.res.p1, "no result after somebody left"); }
  // Stopped and started again: a new go, with the whole clock.
  { const G = game(), S = G.S; S.turn = 99; S.phase = "bought"; G.next(); run(G, s => s.phase === "mg"); const m = S.mg.m, id = S.mg.who[0]; G.act(id, { t: "live", m, v: 4 }); if (S.mg.id === "solo") G.act(id, { t: "done", m, v: 7 }); for (let t = 0; t < 9000; t += 100) { S.players.forEach(p => G.act(p.id, { t: "live", m, v: 4 })); G.tick(100); } check(S.phase === "mg", "ended by itself"); S.paused = "user"; G.tick(5000); S.paused = false; G.redo(); check(S.mg.m !== m && S.rem === S.total && S.phase === "mg", "not started again"); if (S.mg.id === "solo") check(S.mg.done[id] === 7, "a finished score was lost"); check(run(G, s => s.phase === "mgres"), "stuck after starting again"); }
}
console.log(bad ? `${bad} wrong` : "all right"); process.exit(bad ? 1 : 0);
