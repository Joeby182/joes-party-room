// node sim.js [games]: plays whole games of Murder at Gallows End with bots and prints how often the killer is caught.
// It runs the real rules. liar: how shifty the killer looks to everybody (poor +1, average 0, good -1), which is a guess at how much
// talking matters. skill: how good the killer is at mini-games next to everybody else. Also prints how long a game lasts.
const { GallowsRules: R } = require(process.env.RULES || "../../games/gallowsend/rules.js"), N = +process.argv[2] || 1500, LIAR = { poor: 1, average: 0, good: -1 };
let skill = 1, G = null; const fake = ["hand", "bluff", "nerve"].flatMap((kind, i) => [0, 1].map(j => ({ id: "m" + i + j, kind, ms: 1000, begin: () => ({ t: 0 }), tick: (M, ms) => { M.t += ms; }, over: M => M.t > 300, act: () => false, scores: () => G.S.mg.who.map(id => id === G.S.killer && !skill ? -1 : Math.pow(Math.random(), 1 / (id === G.S.killer ? skill : 1))) })));
function game(n, liar) {
  G = R.create({ minis: fake, wits: Object.assign({}, R.WITS, { hunch: .4, last: .4 }) /* people, not bots */, S: { players: [], k: 0 } }); G.S.players = Array.from({ length: n }, (_, i) => G.newPlayer("bot-" + i, "P" + i, R.PEOPLE[i])); G.start(); G.S.players.forEach(p => { if (p.id !== G.S.killer) p.feel[G.S.killer] += liar; });
  let ms = 0; while (G.S.screen === "game") { G.tick(500); ms += 500; } return G.S;
}
for (const [name, s] of [["as good as everybody else", 1], ["very good", 3], ["hopeless", .3], ["never placed", 0]]) {
  skill = s; console.log(`\nkiller ${name} at the mini-games: caught`); for (const l in LIAR) console.log("  " + (l + " liar").padEnd(13), [4, 5, 6, 7, 8].map(n => { let c = 0, b = 0; for (let i = 0; i < N; i++) { const S = game(n, LIAR[l]); c += S.caught; b += S.truth.filter(t => t.by === S.killer || t.forged).length; } return `${n}: ${Math.round(100 * c / N)}% (${(b / N).toFixed(1)} false clues)`; }).join("   "));
}
