// node room.js <ids> <people> [pretend] [runs]: several phones play one group game together through a pretend relay, each a little out of step.
// Every phone must end with the same scores for the same people. Prints OK or the disagreement.
const mk = require('./shot.js'); (async () => { const { p, errs, close } = await mk({ width: 375, height: 553 });
  const ids = process.argv[2].split(','), H = +process.argv[3], B = +(process.argv[4] || 0), runs = +(process.argv[5] || 3); let bad = 0;
  for (const id of ids) for (let r = 0; r < runs; r++) {
    const x = await p.evaluate(async ([id, H, B, r]) => {
      const d = Fair.byId[id], n = H + B, crew = Object.keys(Fair.CHARS).slice(0, n).map((k, i) => ({ name: Fair.CHARS[k].name, char: k, bot: i >= H ? 1 : 0 })); await Fair.ready(d, crew);
      const T = {}, live = {}, done = {}, queue = []; let now = 0, bytes = 0; const later = (s, f) => queue.push({ at: now + s, f });
      const phones = Array.from({ length: H }, (_, s) => {
        const cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;left:0;top:0;width:375px;height:553px'; document.body.append(cv); const me = { s, T: 0, btn: {}, next: 1 + s * .3, lag: .05 + Math.random() * .4 };
        const net = { table(q, mine, bots, cb) { later(me.lag, () => { const t = T[q] = T[q] || { v: {}, cbs: [] }; bytes = Math.max(bytes, JSON.stringify([mine, bots]).length); t.v[s] = mine; t.bots = t.bots || bots; t.cbs[s] = [cb, me.lag]; if (Object.keys(t.v).length === H) { const got = Array.from({ length: n }, (_, i) => i < H ? t.v[i] : t.bots[i]), js = JSON.stringify(got); t.cbs.forEach(([f, l]) => later(l, () => f(JSON.parse(js)))); } }); }, share(v) { live[s] = v; }, heard: i => live[i] };
        me.L = Fair.run(cv, d, { players: crew.map((_, i) => crew[(i + s) % n]), seat: s, seed: r * 991 + 7, manual: true, net, onDone: q => done[s] = q }); const g = me.L.g, ob = g.button, oh = g.hit;
        g.button = (...a) => { if (!(a[6] || {}).off) me.btn[a[0]] = [a[1], a[2]]; return ob(...a); }; g.hit = (...a) => { me.btn[a[0]] = [a[1], a[2]]; return oh(...a); }; return me; });
      while (Object.keys(done).length < H && now < 400) { now += 1 / 30; for (let i = queue.length - 1; i >= 0; i--) if (queue[i].at <= now) queue.splice(i, 1)[0].f();
        for (const m of phones) { if (done[m.s]) continue; m.L.step(1 / 30); m.btn = {}; m.L.draw(); m.T += 1 / 30; if (m.L.phase !== 'play' || m.T < m.next) continue; const k = Object.keys(m.btn).filter(k => !['undo', 'fat'].includes(k)); if (id === 'caricature' && m.btn.done && !m.drew) { m.drew = 1; for (let s = 0; s < 5; s++) { m.L.live.down({ x: 100 + s * 30, y: 200 }); for (let i = 0; i < 60; i++) m.L.live.move({ x: 100 + s * 30 + Math.sin(i) * 20, y: 200 + i * 2 }); m.L.live.up({}); } }
          if (k.length) { const q = k[Math.floor(Math.random() * k.length)]; m.L.live.tap && m.L.live.tap(q, { x: m.btn[q][0], y: m.btn[q][1] }); } m.next = m.T + (id === 'tug' ? .4 : .3 + Math.random() * (Math.random() < .1 ? 12 : 2)); } }
      phones.forEach(m => m.L.stop()); document.querySelectorAll('body>canvas').forEach(c => c.remove());
      const bySeat = phones.map(m => done[m.s] ? done[m.s].scores.map((_, seat) => done[m.s].scores[(seat - m.s + n) % n]).join('/') : 'STUCK'); return { bySeat, now, bytes };
    }, [id, H, B, r]); const ok = new Set(x.bySeat).size === 1 && x.bySeat[0] !== 'STUCK'; if (!ok) bad++; console.log(id.padEnd(11), `${H} people ${B} pretend`, ok ? 'OK  ' + x.bySeat[0] : 'DISAGREE ' + x.bySeat.join('  |  '), x.now.toFixed(0) + 's', x.bytes + ' bytes'); }
  console.log([...new Set(errs)].join('\n') || 'no errors', bad ? bad + ' BAD' : 'all agree'); await close(); process.exitCode = bad ? 1 : 0; })();
