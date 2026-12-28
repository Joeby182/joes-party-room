// node replay.js [game ...] : does every phone still work when a finished game is played again?
// For each phone game, real phone pages play a bit, the game ends, then "Play again", then back to the lobby and start again.
// In each game every phone's tap must reach the TV. DROP=1 also has the TV wrongly told that one phone has gone just before each new game.
// Needs the relay: node ../funfair-test/relay.js 9001. Playwright must be available to `require`.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..');
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', json: 'application/json', svg: 'image/svg+xml', txt: 'text/plain' }, BR = encodeURIComponent(process.env.BROKER || 'ws://localhost:9001');
// Lets the test see the TV's own state and what the phones send it.
const HOOK = `(() => { let pr; Object.defineProperty(window, 'PR', { configurable: true, get: () => pr, set(v) { const host = v.host; v.host = o => { window.__h = o; o.peek = o.peek || (() => (window.__reel || window.__knife).S); window.__in = []; const m = o.onMessage; o.onMessage = x => { __in.push(x); return m(x); }; return host(o); }; pr = v; } }); })()`;
const all = (ph, f) => Promise.all(ph.map(f)), wait = ms => new Promise(r => setTimeout(r, ms));
const S = (tv, f, a) => tv.evaluate(`(${f})(__h.peek(), ${JSON.stringify(a)})`);
const cap = (tv, a) => tv.evaluate(a => { const s = __h.peek(); __h.onMessage({ t: 'cap', a, id: s.captain, step: s.step }); }, a);
const until = async (tv, f, ms = 15000, poke) => { const t = Date.now(); while (Date.now() - t < ms) { if (await S(tv, f)) return true; if (poke) await poke(); await wait(150); } return false; };
const tap = (p, sel, n = 0) => p.locator(sel).nth(n).click({ timeout: 2500 }).then(() => true, () => false);
const toPhase = (tv, ph) => until(tv, `s => s.phase === '${ph}' && !s.paused`, 30000, async () => { await cap(tv, 'next'); await wait(350); });
// Every phone answers and the TV has every answer.
const answers = (phase, sel, where = 's.ans', rounds = 1) => async (tv, ph) => {
  for (let r = 0; r < rounds; r++) {
    if (!await toPhase(tv, phase)) return 'never got to a question';
    const id = await S(tv, 's => s.qn'); await wait(400);
    const hit = await all(ph, (p, i) => sel(p, i)); await wait(500);
    const got = await S(tv, `s => Object.keys(${where}).length`); if (got < ph.length) return `question ${id}: the TV has ${got} of ${ph.length} answers (tapped: ${hit})`;
    if (r + 1 < rounds) await until(tv, `s => s.phase !== '${phase}'`, 9000);
  }
};
const simple = (n, play) => ({ n, play, start: tv => cap(tv, 'start'), end: tv => cap(tv, 'end'), over: 's => s.screen === "final"', again: tv => cap(tv, 'again'), lobby: tv => cap(tv, 'new') });
const menu = (n, play) => ({ n, play, start: tv => tv.click('#startBtn'), end: tv => tv.evaluate(() => document.getElementById('mEnd').click()), over: 's => s.screen === "final"', again: tv => tv.click('#againBtn'), lobby: tv => tv.click('#lobbyBtn') });
const type = async (p, sel, text, go) => { try { await p.fill(sel, text, { timeout: 2500 }); } catch (e) { return false; } return tap(p, go); };
const acts = kinds => async (tv, ph) => { // everybody's phone gets something through that the TV acts on
  const ids = await S(tv, 's => s.players.map(p => p.id)'); await tv.evaluate(() => { __in.length = 0; }); const t = Date.now(); let left = ids;
  while (Date.now() - t < 60000 && left.length) { await all(ph, p => p.evaluate(() => { const b = [...document.querySelectorAll('#game button:not([disabled]):not([data-cap]):not([data-a=cap])')].filter(b => b.offsetParent); const x = b[0]; if (!x) return; if (x.dataset.die !== undefined) x.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); else x.click(); })); await wait(300); left = await tv.evaluate(([ids, kinds]) => ids.filter(id => !__in.some(m => m.id === id && kinds.includes(m.t))), [ids, kinds]); }
  if (left.length) return `${left.length} of ${ids.length} phones never got a tap through (${await S(tv, 's => s.phase')})`;
};
const GAMES = {
  'donkey-derby': {
    n: 3, over: 's => s.screen === "win"', start: (tv, ph) => tap(ph[0], '[data-cap=start]'), again: (tv, ph) => tap(ph[0], '[data-cap=rematch]'), lobby: (tv, ph) => tap(ph[0], '[data-cap=new]'),
    play: async (tv, ph) => { if (await S(tv, 's => s.screen') === 'parade') await cap(tv, 'start'); return answers('live', (p, i) => tap(p, '.ans [data-o]', i), 's.ans', 3)(tv, ph); },
    // Really won: everybody is put one step from the line and gets it right.
    end: async (tv, ph) => { await until(tv, 's => s.phase !== "live"', 9000); await S(tv, 's => { s.teams.forEach(t => t.pos = 7); }'); await toPhase(tv, 'live'); const c = await S(tv, 's => s.correct'); await wait(300); await all(ph, p => tap(p, '.ans [data-o]', c)); }
  },
  'hold-your-nerve': simple(3, answers('q', (p, i) => tap(p, '[data-o]', i))),
  'great-minds': simple(3, answers('q', (p, i) => type(p, '#gmIn', 'Tea ' + i, '#gmForm button'))),
  'last-light-on': simple(3, answers('q', async (p, i) => await p.locator('#llIn').count() ? type(p, '#llIn', '7', '.ll form button') : tap(p, '.ll [data-o]', i % 2))),
  'more-or-less': simple(3, answers('ask', (p, i) => tap(p, i % 2 ? '[data-d=more]' : '[data-d=less]'))),
  'say-owt': menu(3, async (tv, ph) => { if (!await until(tv, 's => s.phase === "write" && s.prompt && !s.ending')) return 'no sentence'; await wait(500); await all(ph, p => tap(p, '#soPass')); if (!await until(tv, 's => Object.keys(s.ans).length === s.players.length', 2500)) return 'the TV is missing an answer'; }),
  // Every phone must open this game's own card, and say so to the TV.
  'find-the-imposter': menu(3, async (tv, ph) => {
    if (await S(tv, 's => s.phase') === 'intro') await cap(tv, 'next'); if (!await until(tv, 's => s.phase === "pick"')) return 'no topics'; await all(ph, p => tap(p, '[data-topic]')); if (!await until(tv, 's => s.phase === "deal"', 4000)) return 'the topic never arrived';
    const opened = await all(ph, async p => { await p.waitForSelector('[data-open]', { timeout: 8000 }).catch(() => {}); await tap(p, '[data-open]'); const c = await p.evaluate(() => FindImposter.card); await tap(p, '[data-seen]'); return c; }), word = await S(tv, 's => ImposterRules.square(s.words, s.word)');
    if (opened.filter(c => c && c.imp).length !== 1 || opened.filter(c => c && c.w === word).length !== opened.length - 1) return 'wrong cards: ' + JSON.stringify(opened);
    if (!await until(tv, 's => s.phase === "talk"', 5000)) return 'not every card was opened'; await cap(tv, 'next'); await wait(500); await all(ph, p => tap(p, '[data-v]')); if (!await until(tv, 's => Object.keys(s.votes).length === s.players.length', 3000)) return 'the TV is missing a vote'; }),
  'reel-it-off': Object.assign(simple(2, async (tv, ph) => { if (!await toPhase(tv, 'play')) return 'never got to a turn'; await wait(300); const p = ph[0]; for (let i = 0; i < 3; i++) await tap(p, '[data-tally="1"]'); if (!await until(tv, 's => s.count === 3', 2500)) return 'taps lost: ' + await S(tv, 's => s.count'); }), {}),
  'chase-the-ace': { n: 3, query: '', setup: tv => tv.evaluate(() => [...document.querySelectorAll('button')].find(b => /phone/i.test(b.textContent) && b.offsetParent).click()), over: 's => s.phase === "over"',
    start: tv => tv.evaluate(() => [...document.querySelectorAll('button')].find(b => /^\s*(start|deal)/i.test(b.textContent) && b.offsetParent && !b.disabled).click()),
    play: async (tv, ph) => { for (let i = 0; i < 2; i++) { if (!await until(tv, 's => s.V && ["turns","dealer"].includes(s.V.phase)', 40000, () => tv.mouse.click(5, 5))) return 'no cards dealt'; const was = await S(tv, 's => s.dealNo + "." + s.V.turn + s.V.phase'); let ok = false; for (let k = 0; k < 40 && !ok; k++) { await all(ph, p => p.evaluate(() => { const b = document.querySelector('[data-ca=keep],[data-ca=stick]') || document.querySelector('[data-ca]'); if (b && !b.disabled) b.click(); })); await wait(200); ok = await S(tv, 's => s.dealNo + "." + (s.V && s.V.turn) + (s.V && s.V.phase)') !== was; } if (!ok) return 'nobody could take their turn'; } },
    end: async (tv, ph) => { await S(tv, 's => { s.players.forEach((p, i) => { p.lives = i ? 1 : 3; }); }'); const t = Date.now(); while (Date.now() - t < 150000 && await S(tv, 's => s.phase') !== 'over') { await all(ph, p => p.evaluate(() => { const b = document.querySelector('[data-ca]'); if (b && !b.disabled) b.click(); })); await tv.mouse.click(5, 5); await wait(250); } },
    again: async (tv, ph) => { await tv.click('#wagain'); await wait(500); await GAMES['chase-the-ace'].start(tv); }, lobby: async tv => { await tv.click('#wagain'); } },
  'funfair': simple(2, acts(['act'])),
  // Only one phone has anything to do at a time, so this checks that every phone has the cards the TV dealt it, then that the one whose turn it is can play.
  'mortimer': menu(3, async (tv, ph) => {
    if (!await toPhase(tv, 'turn')) return 'never got to a turn'; await wait(500);
    const real = await S(tv, 's => s.players.map(p => p.hand.join())'), got = await all(ph, p => p.evaluate(() => Mortimer.X && Mortimer.X.hand.join())), wrong = got.filter(h => !real.includes(h)).length; if (wrong) return `${wrong} phones have the wrong cards`;
    const n = await S(tv, 's => s.players.findIndex(p => p.id === s.turn)'), was = await S(tv, 's => s.k'); await all(ph, p => tap(p, '.mz [data-v=roll]').catch(() => {})); await wait(500); if (await S(tv, 's => s.k') === was) return `player ${n + 1} couldn't roll`;
  }),
  // Ending this one early goes straight to the lobby, so its last screen is put up by hand.
  // put away on 24 December, see README.md:   'knife': Object.assign(simple(4, acts(['act'])), { end: tv => tv.evaluate(() => { const s = __knife.S; s.d = { saved: 0, dead: 0, caught: 0, l: s.players.map((p, i) => ({ id: p.id, n: 9 - i, parts: [] })) }; s.screen = 'final'; __knife.draw(); }) })
};
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(e ? '' : b); }); });
  await new Promise(r => srv.listen(0, r)); const U = `http://localhost:${srv.address().port}/`, b = await chromium.launch(); let bad = 0;
  for (const name of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(GAMES)) {
    const G = GAMES[name], errs = new Set(), say = (what, r) => { if (r) bad++; console.log(r ? 'BAD' : 'ok ', name.padEnd(19), what.padEnd(22), r || ''); };
    const open = async (url, o) => { const p = await (await b.newContext(o)).newPage(); await p.route(u => !/localhost/.test(u.host), r => r.abort()); p.on('pageerror', e => errs.add(e.message)); await p.addInitScript(HOOK); await p.goto(url); return p; };
    const tv = await open(`${U}games/${name}/?broker=${BR}`, { viewport: { width: 1280, height: 720 } }), ph = []; if (G.setup) { await wait(600); await G.setup(tv); }
    await tv.waitForFunction(() => window.__h && /[A-Z]{4}/.test((document.getElementById('roomCode') || document.getElementById('jcode')).textContent)); await wait(700);
    const code = await tv.evaluate(() => (document.getElementById('roomCode') || document.getElementById('jcode')).textContent.match(/[A-Z]{4}/)[0]);
    for (let i = 0; i < G.n; i++) { const p = await open(`${U}play/?r=${code}&broker=${BR}`, { viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true }); await p.fill('#nameIn', 'Phone ' + (i + 1)); await p.click('#joinBtn'); await p.waitForFunction(() => !/Joining|Getting ready/.test(document.getElementById('game').textContent) && document.getElementById('game').textContent, null, { timeout: 15000 }).catch(() => {}); ph.push(p); }
    const drop = async () => { if (process.env.DROP) { await tv.evaluate(() => { const s = __h.peek(), l = s.teams && s.teams[0].id ? s.teams : s.players || s.phones; __h.onMessage({ t: 'drop', id: l[l.length - 1].id }); }); await wait(3500); } };
    const go = async (what, how) => { try { await how(); await wait(500); const r = await G.play(tv, ph); say(what, r); if (r && process.env.SHOTS) await ph[ph.length - 1].screenshot({ path: `${process.env.SHOTS}/${name}-${what.replace(/\W+/g, '-')}.png` }); } catch (e) { say(what, e.message.split('\n')[0]); } };
    const end = async () => { await G.end(tv, ph); if (!await until(tv, G.over, 20000)) say('ending', 'it never ended'); await wait(1200); };
    await go('first game', () => G.start(tv, ph));
    await end(); await drop(); await go('play again', () => G.again(tv, ph));
    await end(); await drop(); await go('lobby, then start', async () => { await G.lobby(tv, ph); await wait(1500); const n = await S(tv, 's => (s.teams && s.teams[0].id ? s.teams : s.players || s.phones).length'); if (n < G.n) say('lobby', `only ${n} of ${G.n} still in`); await G.start(tv, ph); });
    if (errs.size) say('page errors', [...errs].join(' | ')); await tv.context().close(); for (const p of ph) await p.context().close();
  }
  await b.close(); srv.close(); console.log(bad ? bad + ' BAD' : 'every phone works in every new game'); process.exitCode = bad ? 1 : 0;
})();
