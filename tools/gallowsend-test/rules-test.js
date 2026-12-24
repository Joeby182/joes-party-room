// node rules-test.js [games]: whole games of the rules with everybody tapping nonsense as well as sense. Checks that:
//  - nothing the TVs, the phones or the sounds are told changes if somebody else were the killer (so nothing can give them away)
//  - a phone is only told its own secrets, and the killer's is told apart only where it has to be
//  - every game ends, with the right number of rounds, bodies and living players, and the votes counted properly
const fs = require('fs'), path = require('path'), W = {}, load = f => new Function('window', fs.readFileSync(path.join(__dirname, '../../games', f), 'utf8'))(W);
load('thewill/games.js'); fs.readdirSync(path.join(__dirname, '../../games/thewill/minis')).forEach(f => new Function('window', 'WillGames', fs.readFileSync(path.join(__dirname, '../../games/thewill/minis', f), 'utf8'))(W, W.WillGames)); load('gallowsend/rules.js'); load('gallowsend/words.js');
const R = W.GallowsRules, T = W.GallowsWords, GM = W.WillGames, games = +process.argv[2] || 40; let bad = 0, checks = 0; const no = (t, ...a) => { bad++; if (bad < 15) console.log('WRONG:', t, ...a); }, is = (ok, ...a) => { checks++; if (!ok) no(...a); };
const rnd = GM.random(77), pick = l => l[Math.floor(rnd() * l.length)], caughtBy = {}, len = {};
for (let g = 0; g < games; g++) {
  const n = 4 + g % 5, told = []; const G = R.create({ minis: GM.list, rnd, say: (w, d) => told.push([w, d]) }); G.S = { screen: 'lobby', players: [] };
  const chars = R.PEOPLE.slice().sort(() => rnd() - .5); for (let i = 0; i < n; i++) G.S.players.push(G.newPlayer(i < n / 2 ? 'p' + i : 'bot-' + i, 'P' + i, chars[i])); G.start(); let steps = 0, ms = 0, lastK = -1; const deaths = [];
  while (G.S.screen === 'game' && steps++ < 60000) {
    const S = G.S, dt = S.phase === 'mg' ? 200 : 400; ms += dt; G.tick(dt); if (G.S.screen !== 'game') break;
    // nonsense
    if (rnd() < .3) { const p = pick(G.S.players), ids = G.S.players.map(x => x.id).concat(G.S.spare.map(x => x.id), 'nobody', null, 7, '__proto__'); const m = pick([{ who: pick(ids) }, { v: [pick(ids), pick(ids)] }, { v: 'x' }, { v: pick(ids) }, {}, { g: 99 }, { who: {} }, { v: [null] }]); m.k = rnd() < .9 ? G.S.k : 3; try { G.act(p.id, m); } catch (e) { no('crashed', G.S.phase, JSON.stringify(m), e.message); } }
    const s = G.S; if (s.screen !== 'game') break; if (s.k !== lastK || rnd() < .02) {
      lastK = s.k; const early = !['unmask', 'truth', 'over'].includes(s.phase), a = JSON.stringify(G.pub());
      if (s.phase !== 'mg' && early) { const was = s.killer, h = s.h, tr = s.truth; for (const q of s.players) { s.killer = q.id; s.h = { real: 1, forged: 1, kill: q.id, v: h.v, g: h.g }; s.truth = []; is(JSON.stringify(G.pub()) === a, 'the public view gives away the killer in', s.phase); } s.killer = was; s.h = h; s.truth = tr; }
      if (early) is(!/"(kill|killer|forge|forged|clue|saw|real|shown|lied|feel)":/.test(a), 'a secret is public in', s.phase);
      s.players.forEach(p => { const x = G.priv(p.id); is(x.kill === (p.id === s.killer ? 1 : 0), 'wrong role'); is(!x.forge || p.id === s.killer, 'forge told to the wrong phone'); is(!('clue' in x) || s.d.by === p.id, 'clue told to the wrong phone'); if (p.id !== s.killer) is(!x.saw.some(c => c.mine), 'wrote a clue?'); });
      if (s.phase === 'body' && !deaths.includes(s.d)) { deaths.push(s.d); is(s.d.who !== s.killer, 'the killer killed themselves'); }
      if (s.phase === 'name') is(s.d.can.length > 1, 'a list of one'); if (s.phase === 'guess') is(s.d.by !== s.locked, 'opened from the cellar'); if (s.phase === 'read') { const h = s.h; is(!h.real.includes(s.killer), 'a real clue cleared the killer'); is(h.forged || h.shown === h.real, 'swapped without the killer'); }
      if (s.phase === 'claim') { const e = T.clue(G.pub(), s.d.out, s.d.r); is(e.found && e.found !== 'Something odd', 'no evidence for', s.d.out); }
    }
  }
  const S = G.S, P = R.PLAN[n]; is(S.screen === 'final', 'never ended', n, S.phase); if (S.screen !== 'final') continue; is(S.claims.length === P.rounds, 'rounds', n, S.claims.length); is(deaths.length === P.rounds - 1, 'bodies', n, deaths.length); is(deaths.filter(d => d.player).length === P.deaths, 'players murdered', n); is(G.living().length === n - P.deaths, 'living', n);
  is(deaths.map(d => d.player).join('') === deaths.map(d => d.player).sort().join(''), 'players die last'); const right = Object.values(S.votes).filter(v => v === S.killer).length, c = {}; Object.values(S.votes).forEach(v => { c[v] = (c[v] || 0) + 1; }); is(S.caught === (right >= Math.ceil(G.living().length / 2) && Object.entries(c).every(([k, v]) => k === S.killer || v < right)), 'votes counted wrongly'); is(!told.some(([w, d]) => w !== 'unmask' && w !== 'final' && w !== 'phase' && /kill|forge/.test(JSON.stringify(d))), 'a sound gave it away'); (len[n] = len[n] || []).push(ms / 60000);
}
console.log(checks, 'checks,', bad, 'wrong. Minutes:', Object.entries(len).map(([n, l]) => `${n} players ${(l.reduce((a, b) => a + b) / l.length).toFixed(0)}`).join(', ')); process.exitCode = bad ? 1 : 0;
