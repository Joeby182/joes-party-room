// node sim.js [nights] [short|normal|long] [players]: bots play whole nights with the real rules and no drawing.
// Prints who wins, how often the killer is caught, how ghosts do, and which wishes come true. Players left out: every number from 4 to 8.
// TALK=0.5: half of the innocent people show their clues to everybody, which is closer to a real room full of people talking.
const { WillRules: R } = require("../../games/thewill/rules.js"), N = +process.argv[2] || 400, len = process.argv[3] || "normal", only = +process.argv[4], TALK = +(process.env.TALK || 0);
const fake = ["hand", "hand", "bluff", "bluff", "nerve", "nerve"].map((kind, i) => ({ id: "m" + i, kind, begin: k => ({ s: Array.from({ length: k.n }, () => Math.floor(k.rnd() * 100)), t: 0 }), tick: (M, ms) => { M.t += ms; }, over: M => M.t > 1000, act: () => false, scores: M => M.s }));
const pc = (a, b) => (100 * a / Math.max(1, b)).toFixed(0).padStart(3) + "%", avg = l => Math.round(l.reduce((a, b) => a + b, 0) / Math.max(1, l.length)), gbp = n => "£" + n.toLocaleString("en-GB");
for (const n of only ? [only] : [4, 5, 6, 7, 8]) {
  const c = { win: 0, killerWin: 0, caught: 0, ghosts: 0, ghostWin: 0, deaths: 0, away: 0, letters: 0, exposed: 0, ms: 0, fair: 0 }, money = { killer: [], ghost: [], other: [], win: [], last: [] }, wish = {}, acts = { talk: 0, hours: 0 }, killTot = [];
  for (let g = 0; g < N; g++) {
    const G = R.create({ minis: fake, S: { players: [], k: 0 } }); G.S.players = Array.from({ length: n }, (_, i) => G.newPlayer("bot-" + i, "Bot " + i, R.PEOPLE[i])); G.start(len);
    let guard = 0, k = -1; while (G.S.screen === "game" && guard++ < 1e5) {
      if (G.S.phase !== k) { k = G.S.phase; if (k === "talk") acts.talk++; if (k === "die") acts.hours++; if (k === "accuse" && TALK) G.S.players.forEach(p => { if (p.id !== G.S.killer && Math.random() < TALK) G.S.players.forEach(q => { if (q !== p) p.clues.forEach(x => { if (!q.clues.some(y => y.id === x.id)) q.clues.push(x); }); }); }); }
      G.tick(200); c.ms += 200; }
    const S = G.S; if (S.screen !== "final") { console.log("STUCK", S.phase); process.exit(1); }
    const w = S.winners[0]; if (S.caught) c.caught++; if (w === S.killer) c.killerWin++; S.players.forEach(p => { const r = S.res.find(x => x.id === p.id), kind = p.id === S.killer ? "killer" : p.dead ? "ghost" : "other"; money[kind].push(r.total); if (p.dead) { c.ghosts++; if (w === p.id) c.ghostWin++; } c.letters += p.st.sent; const o = wish[p.wish.id] = wish[p.wish.id] || [0, 0]; o[1]++; if (r.wish) o[0]++; if (r.total < 0 || p.cash < 0) throw new Error("negative money"); });
    c.exposed += S.exposed; S.seen.forEach(s => s.away ? c.away++ : c.deaths++); money.win.push(S.res[n - 1].total); money.last.push(S.res[0].total);
  }
  console.log(`\n${n} players, ${N} ${len} nights, about ${(c.ms / N / 60000).toFixed(0)} minutes with bots deciding`);
  console.log(`  killer caught ${pc(c.caught, N)}   killer wins ${pc(c.killerWin, N)} (fair ${pc(1, n)})   a ghost wins ${pc(c.ghostWin, c.ghosts)} of the time they could (fair ${pc(1, n)})`);
  console.log(`  a night: ${(c.deaths / N).toFixed(2)} killed, ${(c.away / N).toFixed(2)} got away, ${(c.letters / N).toFixed(1)} letters, ${(c.exposed / N).toFixed(1)} secrets out, talking in ${pc(acts.talk, acts.hours)} of hours`);
  console.log(`  average: killer ${gbp(avg(money.killer))}, ghost ${gbp(avg(money.ghost))}, others ${gbp(avg(money.other))}, winner ${gbp(avg(money.win))}, last ${gbp(avg(money.last))}`);
  console.log("  wishes: " + Object.entries(wish).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]).map(([k, v]) => k + pc(...v)).join(", "));
}
