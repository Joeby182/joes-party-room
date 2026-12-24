// node rules-test.js [nights]: plays whole nights with no pages and checks that nothing public ever says who has the knife. At every step the
// knife is quietly put in somebody else's hand, and what everybody can see has to be exactly the same. Phones also send nonsense throughout.
const fs = require('fs'), path = require('path'), W = path.join(__dirname, '../../games/'), g = { window: {}, document: undefined }; global.window = global;
for (const f of ['thewill/games.js', 'knife/minis/floorboards.js', 'knife/minis/bury.js', 'knife/minis/carving.js']) (0, eval)(fs.readFileSync(W + f, 'utf8')); (0, eval)(fs.readFileSync(W + 'knife/rules.js', 'utf8'));
const R = KnifeRules, N = +(process.argv[2] || 60), minis = Object.values(WillGames.byId), bad = new Set(), RAND = Math.random; let steps = 0, told = 0;
const junk = [null, 0, -1, 1e99, NaN, '', 'none', 'p0', 'zz', [], {}, [1, 2], { a: 1 }, true];
for (let n = 0; n < N; n++) {
  const m = 4 + n % 5, says = [], G = R.create({ minis, say: (w, d) => says.push(JSON.stringify([w, d])) }); G.S = { screen: 'lobby', players: [] };
  for (let i = 0; i < m; i++) G.S.players.push(G.newPlayer(i % 2 ? 'bot-' + i : 'p' + i, 'N' + i, R.PEOPLE[i])); G.start();
  for (let t = 0; t < 40000 && G.S.screen === 'game'; t++) {
    const S = G.S; for (const p of S.players) if (RAND() < .12) { const j = () => junk[Math.floor(RAND() * junk.length)]; try { G.act(p.id, { k: RAND() < .9 ? S.k : 1, who: j(), d: RAND() < .5 ? 1 : 0, g: RAND() < .5 ? Math.floor(RAND() * 90) : j(), v: RAND() < .5 ? 1 : j(), p: j(), l: j(), i: j() }); } catch (e) { bad.add('nonsense broke ' + S.phase + ': ' + e.stack.split('\n').slice(0, 2).join(' ')); } }
    if (RAND() < .002) G.next(); // somebody skips on
    G.tick(100); const s = G.S; if (s.screen !== 'game') break; steps++;
    if (['reveal', 'truth'].includes(s.phase)) continue;
    const real = s.killer, a = JSON.stringify(G.pub()); s.killer = s.players[(s.players.findIndex(p => p.id === real) + 1) % m].id; if (JSON.stringify(G.pub()) !== a) bad.add('the public view changes with the killer in ' + s.phase); s.killer = real;
    if (/"(kill|killer|foe|sus|cards)":/.test(a)) bad.add('a secret by name in ' + s.phase);
    // Everybody's own secrets must be the same shape and size.
    const own = s.players.map(p => JSON.stringify(Object.assign(G.priv(p.id), { mg: 0, got: 0, need: 0, pick: 0 })).length); if (new Set(own).size > 1) bad.add('the killer’s phone is sent something longer in ' + s.phase);
  }
  if (G.S.screen !== 'final') bad.add('never finished'); if (says.some(x => /"(killer|foe)"/.test(x) || (x.includes(G.S.killer) && !/caught/.test(x)))) bad.add('something said names the killer'); told += says.length;
}
console.log(N, 'nights,', steps, 'moments,', told, 'things said'); console.log([...bad].join('\n') || 'nothing gives the killer away'); process.exitCode = bad.size ? 1 : 0;
