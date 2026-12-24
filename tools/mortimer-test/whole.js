// node whole.js [folder for pictures] : a whole game with a real TV page and real phone pages, tapping the phones' own buttons.
// PHONES=2 BOTS=1 SIZE=1920x1080 PHONE=390x844 SPEED=6 (how much faster the TV's clock runs) SECOND=1 (a second TV follows) CHAOS=1 (phones drop out and the TV is refreshed)
// Needs the relay: node ../funfair-test/relay.js 9001. Playwright must be available to `require`.
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../.."), OUT = process.argv[2], E = process.env, BR = encodeURIComponent(E.BROKER || "ws://localhost:9001");
const T = { html: "text/html", js: "text/javascript", css: "text/css", webp: "image/webp", mp3: "audio/mpeg", svg: "image/svg+xml" }, wh = s => { const [width, height] = s.split("x").map(Number); return { width, height }; }, wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/") || (fs.existsSync(f) && fs.statSync(f).isDirectory())) f = path.join(f, "index.html"); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": T[path.extname(f).slice(1)] || "text/plain" }); r.end(b || ""); }); }).listen(0), base = `http://localhost:${srv.address().port}/`;
  const br = await chromium.launch(), faults = [], shots = new Set(), listen = (p, n) => { p.on("pageerror", e => faults.push(n + ": " + e.message)); p.on("console", m => { if (m.type() === "error" && !/ERR_|Failed to load|fonts|navigator\.vibrate/.test(m.text())) faults.push(n + ": " + m.text()); }); p.on("response", r => { if (r.status() === 404 && r.url().startsWith(base) && !/favicon/.test(r.url())) faults.push(n + ": missing " + r.url()); }); };
  const offline = p => p.route(u => !u.href.startsWith(base), r => /fonts\.g/.test(r.request().url()) && !E.NOFONTS ? r.continue() : r.abort());
  const size = wh(E.SIZE || "1920x1080"), tv = await (await br.newContext({ viewport: size })).newPage(); listen(tv, "TV"); await offline(tv); const speed = +E.SPEED || 6;
  await tv.addInitScript(s => { const now = performance.now.bind(performance), raf = requestAnimationFrame.bind(window), t0 = now(); performance.now = () => t0 + (now() - t0) * s; window.requestAnimationFrame = f => raf(() => f(performance.now())); }, speed);
  await tv.goto(base + "games/mortimer/?broker=" + BR); await tv.waitForFunction(() => window.__mortimer && __mortimer.room && /Live/.test(document.getElementById("netTxt").textContent));
  const code = await tv.evaluate(() => __mortimer.room), phones = [], n = +E.PHONES || 2, bots = E.BOTS == null ? 2 : +E.BOTS;
  const shot = async (p, name) => { if (!OUT || shots.has(name)) return; shots.add(name); await p.screenshot({ path: path.join(OUT, name + ".jpg"), type: "jpeg", quality: 85 }); };
  for (let i = 0; i < n; i++) { const c = await br.newContext({ viewport: wh(E.PHONE || "390x844"), hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await c.newPage(); listen(p, "phone " + (i + 1)); await offline(p); await p.goto(`${base}play/?r=${code}&broker=${BR}`); await p.fill("#nameIn", ["Joe", "Nana Pat", "Sophia", "Dave", "Aunty Jean", "Tim"][i]); await p.click("#joinBtn"); await p.waitForSelector(".mz .g", { timeout: 15000 }); phones.push(p); }
  for (let i = 0; i < bots; i++) await phones[0].click('[data-v="bot"]').then(() => wait(250)); await wait(500); await shot(tv, "tv-lobby"); await shot(phones[0], "phone-lobby"); await phones[0].click('[data-v="start"]');
  const V = () => tv.evaluate(() => { const v = __mortimer.V, s = __mortimer.S; return { screen: v.screen, phase: v.phase, k: v.k, need: v.need, gone: v.gone, paused: v.paused, d: v.d, truth: s.truth, turns: v.round }; }), ids = await Promise.all(phones.map(p => p.evaluate(() => JSON.parse(localStorage.getItem("pr.me")).id)));
  const long = {}, tall = async (p, n) => { const o = await p.evaluate(() => document.scrollingElement.scrollHeight - innerHeight).catch(() => 0); if (o > 2 && o > (long[n] || 0)) long[n] = o; }; // screens that run past the bottom of the phone
  const taps = async (p, st, i) => { // whatever a person would tap next, some of it at random
    const has = s => p.locator(s).count(), any = async s => { const l = p.locator(s), c = await l.count(); if (c) await l.nth(Math.floor(Math.random() * c)).click({ timeout: 1500 }).catch(() => {}); };
    await shot(p, "phone-" + st.phase); await tall(p, st.phase);
    if (st.phase === "turn") return await has('[data-v="secret"]') ? any('[data-v="secret"]') : await has('[data-v="stay"]') ? any('[data-v="stay"]') : any('[data-v="roll"]');
    if (st.phase === "move") return await has(".lit") ? any(".lit") : any('[data-a="go"]');
    if (st.phase === "ask") { await any('[data-a="s"]:not(.no)'); await wait(380); await shot(p, "phone-ask2"); await any('[data-a="w"]:not(.no)'); await wait(380); await shot(p, "phone-ask3"); await tall(p, "ask3"); return any('[data-a="ask"]'); }
    if (st.phase === "answer") return any('[data-a="show"]'); if (st.phase === "shown") return any('[data-v="ok"]');
    if (st.phase === "end") {
      // When the notes leave one of each, accuse. Once in a while accuse anyway, so that being wrong gets tried.
      const left = await p.evaluate(() => { const X = Mortimer.X, R = MortimerRules, f = l => l.filter(c => !X.hand.includes(c) && !(c in X.seen)); return { s: f(R.WHO), r: f(R.WHERE), w: f(R.WITH), out: !!X.truth }; });
      if ((left.s.length === 1 && left.r.length === 1 && left.w.length === 1) || (E.RASH && Math.random() < .12)) { await any('[data-v="acc"]'); for (const [a, l] of [["as", left.s], ["ar", left.r], ["aw", left.w]]) { await wait(380); await shot(p, "phone-accuse-" + a); await tall(p, "accuse-" + a); await p.click(`[data-a="${a}"][data-v="${l[0]}"]`, { timeout: 1500 }).catch(() => {}); } await wait(380); await shot(p, "phone-accuse"); await tall(p, "accuse"); return any('[data-a="accuse"]'); }
      if (OUT && !shots.has("phone-notes")) { await any('[data-a="notes"]'); await wait(100); await p.locator("#mzSheet .ce:not(.y)").first().click({ timeout: 1500 }).catch(() => {}); await shot(p, "phone-notes"); await any('[data-s="asked"]'); await shot(p, "phone-asked"); await any('[data-s="close"]'); } return any('[data-v="done"]');
    }
  };
  let tv2 = null; if (E.SECOND) {
    const c = await tv.evaluate(() => { document.getElementById("tvBtn").click(); document.getElementById("tvMake").click(); const c = document.getElementById("tvCode").textContent.replace(/\D/g, ""); document.getElementById("tvClose").click(); return c; });
    tv2 = await (await br.newContext({ viewport: { width: 1024, height: 768 } })).newPage(); listen(tv2, "second TV"); await offline(tv2); await tv2.goto(`${base}games/mortimer/?follow=${c}&broker=${BR}`); await tv2.click("#fGo:not(.hide)", { timeout: 15000 });
  }
  const t0 = Date.now(), seen = {}; let st, tick = 0, chaos = 0, lastK = -1, since = Date.now(), over = "";
  while ((st = await V()).screen === "game") {
    if (Date.now() - t0 > (+E.MAX || 100) * 1000) { over = "still going when the time was up"; break; }
    if (st.k !== lastK) { lastK = st.k; since = Date.now(); } else if (Date.now() - since > 25000) { over = `stuck in ${st.phase}, needing ${st.need}, paused ${st.paused}`; break; }
    seen[st.phase] = (seen[st.phase] || 0) + 1; if (st.gone > ({ claim: 2600, rolling: 1700, deal: 2600, accused: 2500 }[st.phase] || 500)) { await shot(tv, "tv-" + st.phase); if (st.phase === "deal" && st.gone > 9500) await shot(tv, "tv-deal2"); }
    const i = ids.indexOf(st.need); if (i >= 0) await taps(phones[i], st, i); else if (st.phase !== "deal") await shot(phones[0], "phone-wait"); await wait(40);
    if (E.CHAOS && ++tick % 45 === 0) { chaos++; if (chaos % 3) { const p = phones[chaos % n]; await p.reload(); } else { await tv.reload(); await tv.waitForSelector("#prAsk button.askGo", { timeout: 8000 }).then(() => tv.click("#prAsk button.askGo"), () => {}); } }
  }
  const last = await V(); if (last.screen === "final") { await wait(900); await shot(tv, "tv-final"); if (tv2) { const f = await tv2.evaluate(() => ({ screen: __mortimer.V.screen, secret: JSON.stringify(__mortimer.S || null).includes('"hand"') })); if (f.screen !== "final" || f.secret) faults.push("second TV: " + JSON.stringify(f)); } await shot(phones[0], "phone-final"); }
  // Anything cut off at the bottom of a phone, or a second game that doesn't start.
  if (last.screen === "final") { await phones[0].click('[data-v="again"]'); await wait(500); const s = await V(); if (s.screen !== "game") faults.push("play again did nothing"); let bad = []; for (let t = 0; t < 20; t++) { const hands = await Promise.all(phones.map(p => p.evaluate(() => Mortimer.X && Mortimer.X.hand.join()))), real = await tv.evaluate(ids => ids.map(id => __mortimer.S.players.find(p => p.id === id).hand.join()), ids); bad = hands.map((h, i) => h === real[i] ? 0 : i + 1).filter(Boolean); if (!bad.length) break; await wait(250); } bad.forEach(i => faults.push(`phone ${i} has the wrong cards in the second game`)); }
  console.log(over || `finished: ${last.d.how}, winner ${last.d.win}, round ${last.turns}`, Math.round((Date.now() - t0) / 1000) + "s", chaos ? chaos + " disasters" : "", Object.keys(seen).join(" ")); if (Object.keys(long).length) console.log("too tall:", JSON.stringify(long)); console.log(faults.length ? "FAULTS\n" + [...new Set(faults)].join("\n") : "no faults"); await br.close(); srv.close(); process.exit(over || faults.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
