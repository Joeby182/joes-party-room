// node items.js : a real phone uses the Balloon Ride with real taps: not on its turn, too poor for a ticket, and able to buy one.
// Needs the site on http://localhost:8123 (SITE=...) and an MQTT broker on ws://localhost:9001 (BROKER=...).
const { chromium } = require("playwright"), SITE = process.env.SITE || "http://localhost:8123", BR = "broker=" + encodeURIComponent(process.env.BROKER || "ws://localhost:9001");
(async () => {
  const b = await chromium.launch(); let bad = 0;
  await Promise.all([[390, 664], [320, 568]].map(async ([w, h]) => {
    const ok = (what, yes, more) => { if (!yes) bad++; console.log(yes ? "ok  " : "BAD ", w, what, yes ? "" : JSON.stringify(more)); }, watch = p => p.on("pageerror", e => ok("no errors", false, e.message));
    const tv = await (await b.newContext({ viewport: { width: 1194, height: 760 } })).newPage(); watch(tv); await tv.goto(`${SITE}/games/funfair/index.html?${BR}`); await tv.waitForTimeout(3000); const code = (await tv.textContent("#roomCode")).trim(); await tv.click("#players [data-bot]");
    const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true })).newPage(); watch(p); await p.goto(`${SITE}/play/?r=${code}&${BR}`); await p.fill("#nameIn", "Ann"); await p.click("#joinBtn"); await p.waitForSelector(".ff .chars"); await tv.click("#startBtn"); await tv.waitForTimeout(1500);
    const S = () => tv.evaluate(() => { const S = __fair.S, me = S.players.find(q => !q.id.startsWith("bot-")); return { phase: S.phase, d: S.d, items: me.items.length, tickets: me.tickets, tokens: me.tokens }; });
    // Skips along to a turn, hands out what's needed and holds the clock.
    const go = async (mine, tokens) => {
      for (let i = 0; i < 400; i++) { if (await tv.evaluate(mine => { const S = __fair.S, t = __fair.G.cur(); S.rounds = 99; if (S.phase === "turn" && t && !S.d.used && t.id.startsWith("bot-") !== mine) return true; __fair.command("next"); }, mine)) break; await tv.waitForTimeout(40); }
      await tv.evaluate(tokens => { const S = __fair.S, me = S.players.find(q => !q.id.startsWith("bot-")); me.items = ["banana", "mallet", "balloon"]; me.tokens = tokens; S.rem = 60000; __fair.join({ t: "join", id: me.id, name: "Ann" }); }, tokens); await p.waitForTimeout(900);
    };
    await go(false, 6); await p.locator(".it").last().tap(); ok("tapped off-turn: the phone says when it can be used", await p.locator("#hint.now").count() === 1); ok("and it isn't used up", (await S()).items === 3);
    await go(true, 6); const over = await p.evaluate(() => document.scrollingElement.scrollHeight - innerHeight); ok("three items fit", over <= 1, over);
    await p.locator("[data-item]").last().tap(); await p.waitForTimeout(400); let s = await S(); ok("too poor: asks first", s.items === 3 && /Tap again/.test(await p.locator("[data-item]").last().innerText()), s); await p.waitForTimeout(100); await p.locator("[data-item]").last().tap(); await p.waitForTimeout(500); s = await S(); ok("second tap flies", s.d.item === "balloon" && s.items === 2, s);
    await go(true, 30); const had = (await S()).tickets; await p.locator("[data-item]").last().tap(); await p.waitForTimeout(500); s = await S(); ok("enough tokens: one tap flies", s.d.item === "balloon", s); await tv.waitForTimeout(6500); s = await S(); ok("and it buys the ticket", s.tickets === had + 1, s);
    await go(true, 30); await p.locator("[data-item]").first().tap(); await tv.waitForFunction(() => __fair.S.phase === "turn" && __fair.S.d.used, null, { timeout: 9000 }); await p.waitForTimeout(600); ok("after one item: told it's one a turn", /One item a turn/.test(await p.locator("#hint").innerText())); await p.locator("#die0").tap(); await p.waitForTimeout(1300); s = await S(); ok("and the dice still rolls", s.phase !== "turn", s);
  }));
  await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("FAILED", e); process.exit(1); });
