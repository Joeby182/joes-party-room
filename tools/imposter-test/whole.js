// node whole.js [players] [rounds] [picture folder] : a whole game of Find the Imposter with real phone pages that play by themselves.
// Checks every card, that nothing sent to the phones gives the imposter away early, who starts, and the points.
// Needs the site on http://localhost:8123 (SITE=...) and the relay: node ../funfair-test/relay.js 9001.
const { chromium } = require("playwright"), R = require("../../games/find-the-imposter/rules.js"), SITE = process.env.SITE || "http://localhost:8123", BR = "broker=" + encodeURIComponent(process.env.BROKER || "ws://localhost:9001");
const N = +process.argv[2] || 5, LAPS = +process.argv[3] || 1, OUT = process.argv[4], NAMES = ["Joe", "Nana Pat", "Christopher John", "Al", "Wilhelmina", "Uncle Dave", "Sophia", "Grandad", "Maximilian", "Bev", "Auntie Christine", "Li"];
// WORDS=3 stops after three words, for a quick look at the screens with a full room.
// PV=320x568,390x664 picks the phone sizes, V=1024x768 the TV.
const PV = (process.env.PV || "390x664,320x568,412x780,960x450,600x820").split(",").map(s => s.split("x").map(Number));
const [W, H] = (process.env.V || "1280x720").split("x").map(Number), wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(), errs = new Set(); let bad = 0; const ok = (what, yes, more) => { if (!yes) { bad++; console.log("BAD ", what, JSON.stringify(more ?? "")); } };
  const open = async (url, o) => { const p = await (await b.newContext(o)).newPage(); p.on("pageerror", e => errs.add(e.message)); await p.goto(url); return p; };
  const tv = await open(`${SITE}/games/find-the-imposter/?${BR}`, { viewport: { width: W, height: H } }); await tv.waitForTimeout(1200);
  // Keep a copy of everything the TV sends.
  await tv.evaluate(() => { window.__out = []; const s = JSON.stringify; const pub = mqtt.Client ? mqtt.Client.prototype.publish : null; if (pub) mqtt.Client.prototype.publish = function (t, m, ...a) { if (/state$/.test(t) && m) __out.push(m); return pub.call(this, t, m, ...a); }; });
  const S = () => tv.evaluate(() => JSON.parse(JSON.stringify(__fti.S))), shots = {}, pic = async (p, n) => { if (OUT && !shots[n]) { shots[n] = 1; await p.screenshot({ path: `${OUT}/${n}.png` }); } };
  const code = (await tv.textContent("#roomCode")).trim(), ph = [];
  for (let i = 0; i < N; i++) { const p = await open(`${SITE}/play/?r=${code}&${BR}`, { viewport: { width: PV[i % PV.length][0], height: PV[i % PV.length][1] }, hasTouch: true, isMobile: true }); await p.fill("#nameIn", NAMES[i]); await p.click("#joinBtn"); await p.waitForSelector(".fi .h", { timeout: 15000 }); await wait(150); ph.push(p); }
  // Anything off the bottom or side of a phone or the TV, and any word cut off on the TV.
  const seen = new Set(), fits = async what => {
    const t = await tv.evaluate(() => [...document.querySelectorAll(".screen.on *")].filter(e => { const r = e.getBoundingClientRect(); return r.width && !e.closest("svg") && (r.bottom > innerHeight + 2 || r.right > innerWidth + 2 || r.top < -2 || (e.matches(".words div,.board,.three div,.tally,.scores,.step,.pen,#main") && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2))); }).map(e => (e.id || e.className) + ":" + e.textContent.trim().slice(0, 24))); if (t.length) { bad++; console.log("BAD  TV", what, t.slice(0, 4).join(" | ")); await pic(tv, "bad-tv-" + what.replace(/\W+/g, "-")); }
    await Promise.all(ph.map(async (p, i) => { const o = await p.evaluate(() => [...document.querySelectorAll("#game button")].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.bottom > innerHeight + 1 || r.right > innerWidth + 1); }).map(e => e.textContent.trim().slice(0, 20))); const k = PV[i % PV.length].join("x") + " " + what; if (o.length && !seen.has(k)) { seen.add(k); bad++; console.log("BAD ", k, o.join(" | ")); await pic(p, "bad-" + k.replace(/\W+/g, "-")); } }));
  };
  await wait(900); await fits("lobby"); await pic(tv, "tv-lobby"); await pic(ph[0], "ph-lobby-captain"); await pic(ph[1], "ph-lobby");
  await ph[0].click(`[data-cap=laps][data-x="${LAPS}"]`); await wait(1100); ok("the captain sets the rounds", (await S()).laps === LAPS);
  await ph[0].click("[data-cap=start]"); await tv.waitForFunction(() => __fti.S.phase === "intro"); await wait(700); await pic(tv, "tv-intro"); await tv.evaluate(() => __fti.command("next"));
  const starts = [], imps = [], total = {}, kinds = {}; let last = "", t0 = Date.now(), scored = 0;
  while (Date.now() - t0 < 900000) {
    const s = await S(); if (s.screen === "final") break;
    const key = [s.wn, s.phase, s.revote, s.shown].join(); const fresh = key !== last; last = key;
    if (fresh && process.env.TALK) console.log(key);
    if (fresh) { await wait(450); await fits(s.phase); }
    if (s.phase === "pick" && fresh) {
      starts.push(s.starter); await wait(500); await pic(tv, "tv-pick"); const who = s.players.findIndex(p => p.k === s.starter); await pic(ph[who], "ph-pick"); await pic(ph[(who + 1) % N], "ph-pick-wait");
      ok("only the starter can pick", (await Promise.all(ph.map(p => p.locator("[data-topic]").count()))).every((c, i) => c === (i === who ? 3 : 0))); await ph[who].locator("[data-topic]").nth(s.wn % 3).click();
    } else if (s.phase === "deal" && fresh) {
      imps.push(s.imp); await tv.evaluate(() => { __out.length = 0; });
      await Promise.all(ph.map(p => p.waitForSelector("[data-open]", { timeout: 9000 }))); await pic(tv, "tv-deal"); await pic(ph[0], "ph-shut");
      for (const p of ph) await p.click("[data-open]"); await pic(ph[1], "ph-rolling"); const c = await Promise.all(ph.map(p => p.evaluate(() => FindImposter.card)));
      ok("the right card on every phone", s.players.every((p, i) => p.k === s.imp ? c[i].imp : c[i].w === R.square(s.words, s.word)), [s.word, c]);
      const im = s.players.findIndex(p => p.k === s.imp); await Promise.all(ph.map(p => p.waitForSelector("[data-seen]", { timeout: 9000 }))); await pic(ph[(im + 1) % N], "ph-word"); await fits("card"); await pic(ph[im], "ph-imposter"); for (const p of ph) await p.click("[data-seen]");
    } else if (s.phase === "talk" && fresh) {
      await wait(500); await pic(tv, "tv-talk"); await pic(ph[0], "ph-talk-captain"); await pic(ph[1], "ph-talk");
      const out = await tv.evaluate(() => __out.slice()); ok("the TV sent something to look at", out.length > 0);
      for (const m of out) { const o = JSON.parse(m); ok("nothing gives it away", o.imp === null && o.word === null && !o.words.length && !("votes" in o), o.phase); const l = Object.values(o.cards).map(x => x.length); ok("every card is the same size", new Set(l).size < 2, l); }
      await ph[0].click("[data-cap=next]");
    } else if (s.phase === "vote" && fresh) {
      await wait(500); await pic(tv, s.revote ? "tv-revote" : "tv-vote"); await pic(ph[1], "ph-vote");
      // Different endings: all on the imposter, all on somebody else, a tie, or at random.
      const plan = process.env.PLAN ? process.env.PLAN.split(",")[(s.wn - 1) % process.env.PLAN.split(",").length] : ["imp", "other", "tie", "any"][(s.wn - 1) % 4], wrong = s.ks.find(k => k !== s.imp);
      await Promise.all(ph.map(async (p, i) => { const me = s.players[i].k, can = s.cands.filter(k => k !== me); if (!can.length) return; const want = plan === "imp" ? s.imp : plan === "other" ? wrong : plan === "tie" ? s.ks[(s.ks.indexOf(me) + 1) % s.ks.length] : can[Math.floor(Math.random() * can.length)]; await p.click(`[data-v="${can.includes(want) ? want : can[i % can.length]}"]`); })); await wait(300); await pic(ph[1], "ph-voted");
    } else if (s.phase === "tally" && fresh) { await wait(2600); await pic(tv, s.out === null ? "tv-tie" : "tv-tally"); }
    else if (s.phase === "reveal" || s.phase === "unmask") { if (fresh) { await wait(1000); const now = await S(); if (now.shown === s.shown) { const n = s.phase + (s.shown ? s.out === s.imp ? "-yes" : "-no" : "-wait"); await pic(tv, "tv-" + n); await pic(ph[0], "ph-" + n); } } }
    else if (s.phase === "guess" && fresh) {
      const im = s.players.findIndex(p => p.k === s.imp); await ph[im].waitForSelector("[data-w]"); await wait(400); await pic(tv, "tv-guess"); await pic(ph[im], "ph-guess"); await pic(ph[(im + 1) % N], "ph-guess-wait");
      ok("only the imposter can guess", (await Promise.all(ph.map(p => p.locator("[data-w]").count()))).every((c, i) => c === (i === im ? 16 : 0)));
      if (s.wn % 3) { await ph[im].locator("[data-w]").nth(s.wn % 2 ? s.words.indexOf(s.word) : (s.words.indexOf(s.word) + 5) % 16).click(); await ph[im].click("[data-guess]"); } else await tv.evaluate(() => __fti.command("next"));
    } else if (s.phase === "answer" && fresh) { await wait(800); await pic(tv, s.guess === s.word ? "tv-answer-yes" : "tv-answer-no"); await pic(ph[1], "ph-answer"); }
    else if (s.phase === "scores" && fresh) {
      scored++; const kind = (s.out === s.imp ? "caught" : "escaped") + (s.guess === s.word ? "+word" : ""); kinds[kind] = (kinds[kind] || 0) + 1;
      const { pts } = R.points(s); s.players.forEach(p => { total[p.k] = (total[p.k] || 0) + pts[p.k]; ok("the score adds up", total[p.k] === p.score && p.got === pts[p.k], [p, pts]); });
      await wait(600); await pic(tv, "tv-scores"); await pic(ph[0], "ph-scores"); if (scored === N) await pic(tv, "tv-scores-late"); if (scored === +process.env.WORDS) { console.log("stopped after", scored, "words |", [...errs].join("; ") || "no errors", "|", bad ? bad + " BAD" : "all good"); await b.close(); process.exit(bad || errs.size ? 1 : 0); } await tv.evaluate(() => __fti.command("next"));
    }
    if (["tally", "reveal", "unmask", "answer"].includes(s.phase) && !fresh && !process.env.SLOW) await tv.evaluate(() => { if (["tally", "answer"].includes(__fti.S.phase) || __fti.S.shown) __fti.setRem(1); });
    await wait(120);
  }
  await wait(1800); await fits("final"); await pic(tv, "tv-final"); await pic(ph[0], "ph-final");
  const f = await S(); ok("it finished", f.screen === "final", f.phase); ok("the right number of words", scored === N * LAPS, [scored, N * LAPS]);
  for (let l = 0; l < LAPS; l++) ok("everyone starts once a round", new Set(starts.slice(l * N, l * N + N)).size === N, starts); ok("the start moves on by one each time", starts.every((k, i) => !i || k === starts[i - 1] % N + 1), starts);
  console.log(`${N} players, ${LAPS} round(s): starts ${starts.join(" ")} | imposters ${imps.join(" ")} |`, kinds, "|", [...errs].join("; ") || "no errors", "|", bad ? bad + " BAD" : "all good"); await b.close(); process.exit(bad || errs.size ? 1 : 0);
})().catch(e => { console.log("FAILED", e.message); process.exit(1); });
