// node hostphone.js [picture folder] : plays every game without a phone option from a host phone alone. ONLY=ace runs one game.
// Needs the site on http://localhost:8123 (SITE=...) and an MQTT broker on ws://localhost:9001 (BROKER=...).
const { chromium } = require("playwright"), SITE = process.env.SITE || "http://localhost:8123", BR = "broker=" + encodeURIComponent(process.env.BROKER || "ws://localhost:9001"), OUT = process.argv[2];
(async () => {
  const b = await chromium.launch(); let bad = 0; const errs = [];
  const ok = (what, yes, more) => { if (!yes) bad++; console.log(yes ? "ok  " : "BAD ", what, yes ? "" : JSON.stringify(more ?? "")); };
  const pair = async g => {
    const c = await b.newContext({ viewport: { width: 1280, height: 720 } }), tv = await c.newPage(), pc = await b.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true }), ph = await pc.newPage();
    [tv, ph].forEach((p, i) => p.on("pageerror", e => errs.push(`${g} ${i ? "phone" : "tv"}: ${e.message}`)));
    await tv.goto(`${SITE}/games/${g}/?${BR}`); await tv.waitForSelector(".hpQr svg");
    const link = await tv.evaluate(() => HostPhone.room.link); if (OUT) await tv.screenshot({ path: `${OUT}/${g}-tv.png` });
    ok(`${g}: the code covers nothing`, await tv.evaluate(() => { const f = document.querySelector(".hpCard").getBoundingClientRect(); return f.right <= innerWidth && f.bottom <= innerHeight && f.top >= 0 && ![...document.querySelectorAll("button,a[href],input,h1,h2")].some(e => { if (e.closest("[data-hpcard],#hpOv") || e.id === "fsBtn" || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.left < f.right && r.right > f.left && r.top < f.bottom && r.bottom > f.top; }); }));
    await ph.goto(link); await ph.waitForSelector("#list button, #list input"); await tv.waitForSelector(".hpCard.on"); if (OUT) await ph.screenshot({ path: `${OUT}/${g}-phone.png` });
    const has = t => ph.evaluate(t => [...document.querySelectorAll("button[data-k]:not(:disabled)")].some(e => e.textContent.startsWith(t)), t);
    const press = async (t, ms = 9000) => { await ph.locator("button[data-k]:not(:disabled)").filter({ hasText: t instanceof RegExp ? t : new RegExp("^" + t.replace(/[+?().]/g, "\\$&")) }).first().click({ timeout: ms }); };
    const pic = async n => { if (OUT) { await ph.screenshot({ path: `${OUT}/${g}-${n}-phone.png`, fullPage: true }); await tv.screenshot({ path: `${OUT}/${g}-${n}-tv.png` }); } };
    const wide = () => ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    return { tv, ph, has, press, pic, wide, done: async () => { ok(`${g}: phone never scrolls sideways`, await wide()); await c.close(); await pc.close(); } };
  };
  const until = async (f, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await new Promise(r => setTimeout(r, 80)); } return false; };
  const jobs = {
    "higher-or-lower": async (g, x) => {
      const add = async n => { await x.ph.locator("#list form input").fill(n); await x.ph.locator("#list form button").click(); return until(() => x.tv.evaluate(n => [...document.querySelectorAll("#plist .nm")].some(e => e.textContent === n), n)); };
      ok(`${g}: add names`, await add("Nana Pat") && await add("Joe") && await add("Mistake")); await x.pic("setup"); await x.ph.locator(".row", { hasText: "Mistake" }).locator("button").click(); ok(`${g}: take one off`, await until(() => x.tv.evaluate(() => document.querySelectorAll("#plist li").length === 2)));
      await x.press("Fewer lives"); ok(`${g}: fewer lives`, await until(() => x.ph.evaluate(() => /Lives each: 2/.test(document.body.innerText)))); await x.press("Fewer lives");
      await x.press("Shuffle up and play"); let n = 0; while (n++ < 90 && !(await x.tv.evaluate(() => __hol.S.phase === "over"))) { try { await x.press(n % 2 ? "Higher" : "Lower", 25000); } catch (e) { break; } if (n === 1) await x.pic("game"); }
      ok(`${g}: played to a winner`, await until(() => x.has("Play again"), 12000), n); await x.pic("win");
      await x.press("Play again"); await x.press("Physical"); await x.press("Shuffle up and play"); ok(`${g}: real cards ask for the first card`, await until(() => x.has("Queen"), 15000)); await x.pic("card"); await x.press("5"); await x.press("Higher", 25000); await x.press("Queen"); ok(`${g}: real card tapped in`, await until(() => x.tv.evaluate(() => __hol.S.hist.length === 1 && __hol.S.hist[0].res === "ok")));
      // the phone drops out: the TV offers the code again, and the same phone comes back by itself
      await x.ph.reload(); ok(`${g}: refreshing the phone carries on`, await until(() => x.has("Higher")));
      await x.tv.reload(); await x.press("Carry on"); ok(`${g}: refreshing the TV carries on`, await until(() => x.has("Higher")));
      await x.tv.goto(`${SITE}/`); ok(`${g}: says the TV has left`, await until(() => x.ph.evaluate(() => /left that game/.test(title.textContent)))); await x.pic("left");
      await x.tv.goto(`${SITE}/games/chase-the-ace/?${BR}`); ok(`${g}: the next game needs no scan`, await until(() => x.ph.evaluate(() => document.getElementById("name").textContent === "Chase the Ace"), 20000));
      await x.ph.close(); ok(`${g}: the code comes back when the phone goes`, await until(() => x.tv.evaluate(() => !!document.querySelector(".hpCard:not(.on)")))); x.ph = null;
    },
    "chase-the-ace": async (g, x) => {
      const add = async n => { await x.ph.locator("#list form input").fill(n); await x.ph.locator("#list form button").click(); return until(() => x.tv.evaluate(n => __cta.S.players.some(p => p.name === n), n)); };
      ok(`${g}: add names`, await add("Nana Pat") && await add("Joe") && await add("Kim")); await x.pic("setup"); await x.ph.locator(".row", { hasText: "Kim" }).locator("button").first().click(); ok(`${g}: change the seats`, await until(() => x.tv.evaluate(() => __cta.S.players[1].name === "Kim")));
      await x.press("Fewer lives"); ok(`${g}: fewer lives`, await until(() => x.ph.evaluate(() => /Lives each: 2/.test(document.body.innerText)))); await x.press("Fewer lives");
      await x.press("Start game"); let n = 0; while (n++ < 14 && !(await x.tv.evaluate(() => __cta.S.phase === "over"))) { await x.press("Round over", 20000); await x.press("4"); const who = await x.tv.evaluate(() => __cta.S.players.find(p => !p.out).name); await x.press(who); if (n === 1) { await until(() => x.has("Take a life")); await x.pic("lost"); } const r = await x.tv.evaluate(() => __cta.S.round); await x.press("Take a life"); await until(() => x.tv.evaluate(r => __cta.S.round !== r || __cta.S.phase === "over", r)); if (n === 1) await x.pic("game"); }
      ok(`${g}: played to a winner`, await until(() => x.has("Play again") || x.has("New"), 12000), n); await x.pic("win");
    },
  };
  await Promise.all(Object.entries(jobs).filter(([g]) => !process.env.ONLY || g.includes(process.env.ONLY)).map(async ([g, f]) => { let x; try { x = await pair(g); await f(g, x); if (x.ph) await x.done(); } catch (e) { ok(`${g}: finished`, false, e.message.slice(0, 400)); if (x?.ph && OUT) { await x.ph.screenshot({ path: `${OUT}/${g}-FAILED-phone.png` }).catch(() => {}); await x.tv.screenshot({ path: `${OUT}/${g}-FAILED-tv.png` }).catch(() => {}); } } }));
  console.log([...new Set(errs)].join("\n") || "no errors"); console.log(bad ? bad + " BAD" : "all good"); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
