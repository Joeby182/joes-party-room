// node sim.js [games] : whole games with bots, through the rules, checking them all the way. Says how long a game takes.
const R = require("../../games/mortimer/rules.js"), M = require("../../games/mortimer/map.js"), N = +process.argv[2] || 100, assert = require("assert");
const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
for (let n = R.MIN; n <= R.MAX; n++) {
  const st = { turns: [], mins: [], wrong: 0, last: 0, stuck: 0, asks: 0, walks: 0 };
  for (let g = 0; g < N; g++) {
    const rnd = seeded(g * 97 + n), G = R.create({ rnd, S: { k: 0, screen: "lobby", players: [] } }); G.S.players = R.WHO.slice(0, n).map((c, i) => G.newPlayer("bot-" + i, "B" + i, c)); G.start();
    const all = [...G.S.players.flatMap(p => p.hand), ...Object.values(G.S.truth)].sort(); assert.deepEqual(all, R.CARDS.slice().sort()); const sizes = G.S.players.map(p => p.hand.length); assert(Math.max(...sizes) - Math.min(...sizes) <= 1);
    let ms = 0, turns = 0, k = -1;
    while (G.S.screen === "game") {
      G.tick(200); ms += 200; assert(ms < 4 * 3600e3, "never ends"); const S = G.S; if (S.k === k) continue; k = S.k; const d = S.d;
      if (S.phase === "turn") { turns++; assert(!G.by(d.who).out); } if (S.phase === "stuck") st.stuck++; if (S.phase === "claim") { st.asks++; assert.equal(S.pieces[d.s], d.r); assert.equal(S.weapons[d.w], d.r); assert.equal(S.pieces[G.by(d.who).char], d.r); }
      if (S.phase === "walk") { st.walks++; if (!d.secret) for (let i = 1; i < d.path.length; i++) assert(M.next(d.path[i - 1]).includes(d.path[i])); else assert.equal(M.ROOMS[d.path[0]].secret, d.path[1]); }
      const on = Object.values(S.pieces).filter(a => a.includes(",")); assert.equal(new Set(on).size, on.length, "two on one square");
      if (S.phase === "answer") assert(G.priv(d.at).can.length); if (S.phase === "none") S.players.forEach(p => p.id === d.who || assert(!p.hand.some(c => [d.s, d.w, d.r].includes(c))));
      const pub = JSON.stringify(G.pub()); assert(S.screen === "final" || !/"hand"|"seen"|"truth"|"show"/.test(pub), "a secret got out in " + S.phase); if (S.phase === "wrong") st.wrong++;
    }
    if (G.S.d.how === "last") st.last++; st.turns.push(turns); st.mins.push(ms / 60000);
  }
  const mid = l => l.sort((a, b) => a - b)[l.length >> 1], p9 = l => l[Math.floor(l.length * .9)];
  console.log(`${n} players: ${mid(st.turns)} turns (nine in ten under ${p9(st.turns)}), ${mid(st.mins).toFixed(0)} min with bots, asks per turn ${(st.asks / st.turns.reduce((a, b) => a + b)).toFixed(2)}, wrong accusations ${(st.wrong / N).toFixed(2)}, stuck ${st.stuck}`);
}
