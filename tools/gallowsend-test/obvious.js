// node obvious.js [games] [never]: how soon is it obvious who did it? Bots play whole games, and as each round's argument starts it asks:
//   alone    everybody still in has been cleared by the wall, except the killer (what gave it away in Joe's first game)
//   simple   somebody who accuses whoever has been cleared least: how often are they right?
//   clever   a perfect reasoner who only believes the wall: how sure are they of the killer, and how often as good as certain (over 85%)?
//   bots     how often a bot that talks points at the killer
// never: the killer always comes last in the mini-games. SKILL=3 makes them good instead. "luck" is what a blind guess would score. The killer should pull away slowly and never be plain before the last round or two.
const { GallowsRules: R } = require(process.env.RULES || "../../games/gallowsend/rules.js"), N = +process.argv[2] || 1500, never = process.argv[3] === "never", skill = +process.env.SKILL || 1;
let G; const fake = ["hand", "bluff", "nerve"].flatMap((kind, i) => [0, 1].map(j => ({ id: "m" + i + j, kind, ms: 1000, begin: () => ({ t: 0 }), tick: (M, ms) => { M.t += ms; }, over: M => M.t > 300, act: () => false, scores: () => G.S.mg.who.map(id => id !== G.S.killer ? Math.random() : never ? -1 : Math.pow(Math.random(), 1 / skill)) }))), pc = x => (100 * x).toFixed(0).padStart(3) + "%";
for (const n of process.env.N ? [+process.env.N] : [4, 5, 6, 7, 8]) {
  const r = []; let caught = 0;
  for (let g = 0; g < N; g++) {
    G = R.create({ minis: fake, wits: Object.assign({}, R.WITS || {}, JSON.parse(process.env.WITS || "{}")), S: { players: [], k: 0 } }); G.S.players = Array.from({ length: n }, (_, i) => G.newPlayer("bot-" + i, "P" + i, R.PEOPLE[i])); G.start(); let k = -1;
    while (G.S.screen === "game") {
      G.tick(500); const S = G.S; if (S.phase !== "talk" || S.k === k) continue; k = S.k; const q = r[S.round] = r[S.round] || { games: 0, luck: 0, alone: 0, simple: 0, clever: 0, sure: 0, said: 0, bots: 0, talk: 0 }, l = G.living().map(p => p.id), c = {}; l.forEach(id => { c[id] = S.claims.filter(x => x.out.includes(id)).length; });
      const low = Math.min(...Object.values(c)), least = l.filter(id => c[id] === low), o = G.odds(null)[S.killer]; q.games++; q.luck += 1 / l.length; if (!c[S.killer] && l.every(id => id === S.killer || c[id])) q.alone++; if (least.includes(S.killer)) q.simple += 1 / least.length; q.clever += o; q.sure += o > .85; S.d.said.forEach(x => { if (x.who !== S.killer) { q.talk++; q.bots += x.at === S.killer; } });
    } caught += G.S.caught;
  }
  console.log(`\n${n} players, bots caught them ${pc(caught / N)}\n  round   luck  alone  simple  clever  certain  bots point at the killer`); r.forEach((q, i) => console.log(`    ${i}     ${pc(q.luck / q.games)}   ${pc(q.alone / q.games)}   ${pc(q.simple / q.games)}    ${pc(q.clever / q.games)}     ${pc(q.sure / q.games)}      ${pc(q.bots / (q.talk || 1))}`));
}
