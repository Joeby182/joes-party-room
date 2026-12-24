// node hostphone.js [picture folder] : plays every game without a phone option from a host phone alone. ONLY=heist runs one game.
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
  const names = async (g, x) => { // four team boxes
    const i = x.ph.locator("#list input"); ok(`${g}: four names on the phone`, await i.count() === 4);
    for (const [k, n] of ["Nana & Joe", "Reds", "<b>Blues", "Greens"].entries()) await i.nth(k).fill(n);
    ok(`${g}: names reach the TV`, await until(() => x.tv.evaluate(() => [...document.querySelectorAll(".names input")].map(e => e.value).join() === "Nana & Joe,Reds,<b>Blues,Greens")), await x.tv.evaluate(() => [...document.querySelectorAll(".names input")].map(e => e.value))); };
  const jobs = {
    "christmas-heist": async (g, x) => {
      await names(g, x); await x.press("Start the heist"); await x.press("Let’s go"); let shot = 0, n = 0;
      ok(`${g}: 32 presents on the phone`, await until(() => x.ph.evaluate(() => document.querySelectorAll(".grid button").length === 32))); await x.pic("board");
      while (n++ < 140) {
        const s = await x.ph.evaluate(() => [...document.querySelectorAll("#list button:not(:disabled)")].map(e => e.textContent)); if (!s.length) { await x.ph.waitForTimeout(100); continue; }
        if (s.includes("Who won?")) break;
        if (s.includes("Start the clock") && !shot++) { await x.pic("challenge"); await x.press("Start the clock"); ok(`${g}: the clock starts`, await until(() => x.tv.evaluate(() => +sec.textContent < 30)) && await until(async () => !(await x.has("Start the clock")))); }
        const pick = ["Did it", "Bank it", "Prize picked", "Keep it safe", "Hand it over", "Carry on"].find(p => s.some(t => t.startsWith(p)));
        try { if (pick) await x.press(pick, 1500); else await x.press(s[0], 1500); } catch (e) {}
        await x.ph.waitForTimeout(60);
      }
      await x.press("Who won?"); ok(`${g}: played to the end`, await until(() => x.tv.evaluate(() => !!document.querySelector(".fin"))), n); await x.pic("end");
      await x.press("Play again"); ok(`${g}: play again brings the names back`, await until(() => x.ph.evaluate(() => document.querySelector("#list input")?.value === "Nana & Joe")));
    },
    "catchphrase": async (g, x) => {
      await names(g, x); await x.press("Start the game"); await x.press("Let’s go"); await x.press("Show the first picture"); let n = 0, shot = 0, tiles = 0;
      const phrases = await x.tv.evaluate(() => [...document.scripts].map(s => s.textContent).join("").match(/\["([A-Z][^"<]{4,40})", "<rect/g).map(s => s.slice(2, s.indexOf('", "')))); let leak = "";
      while (n++ < 160) {
        const s = await x.ph.evaluate(() => [...document.querySelectorAll("#list button:not(:disabled)")].map(e => e.textContent)), all = await x.ph.evaluate(() => S?.title === undefined ? document.body.innerText : document.body.innerText).catch(() => "");
        const over = await x.tv.evaluate(() => !document.querySelector(".tiles")); if (!over) leak = leak || phrases.find(p => all.includes(p)) || "";
        if (await x.tv.evaluate(() => !!document.querySelector(".fin"))) break; if (!s.length) { await x.ph.waitForTimeout(100); continue; }
        if (s[0] === "1" && !shot++) await x.pic("tiles");
        try { if (/^\d$/.test(s[0])) { await x.press(s[tiles++ % s.length], 1500); } else await x.ph.locator("#list button:not(:disabled)").nth(s.length > 1 && n % 3 === 0 ? 1 : 0).click({ timeout: 1500 }); if (s[0].startsWith("Correct") && shot === 1) { shot++; await x.pic("guess"); } } catch (e) {}
        await x.ph.waitForTimeout(60);
      }
      ok(`${g}: played to the end`, n < 160, n); ok(`${g}: the phone never says the phrase first`, !leak && phrases.length === 12, [leak, phrases.length]);
    },
    "naughty-or-nice": async (g, x) => {
      await x.press("Start the game"); await x.press("Let’s go"); await x.press("Start the drum roll");
      ok(`${g}: nothing to press in the drum roll`, await until(() => x.ph.evaluate(() => sub.textContent === "Watch the TV" && !document.querySelector("#list button")))); await x.press("Next round", 9000); await x.pic("pick"); await x.press("Start the drum roll"); await x.press("We have a winner", 9000);
      ok(`${g}: winner`, await until(() => x.tv.evaluate(() => /winner/.test(document.querySelector("h1").textContent)))); await x.press("Play again"); ok(`${g}: play again`, await until(() => x.has("Start the drum roll")));
      // the phone drops out: the TV offers the code again, and the same phone comes back by itself
      await x.ph.reload(); ok(`${g}: refreshing the phone carries on`, await until(() => x.has("Start the drum roll")));
      await x.tv.reload(); await x.press("Carry on"); ok(`${g}: refreshing the TV carries on`, await until(() => x.has("Start the drum roll")));
      await x.press("Restart"); await x.press("All games"); ok(`${g}: says the TV has left`, await until(() => x.ph.evaluate(() => /left that game/.test(title.textContent)))); await x.pic("left");
      await x.tv.goto(`${SITE}/games/catchphrase/?${BR}`); ok(`${g}: the next game needs no scan`, await until(() => x.ph.evaluate(() => name.textContent !== "" && document.getElementById("name").textContent === "Catchphrase"), 20000)); 
      await x.ph.close(); ok(`${g}: the code comes back when the phone goes`, await until(() => x.tv.evaluate(() => !!document.querySelector(".hpCard:not(.on)")))); x.ph = null;
    },
    ...Object.fromEntries([["christmas-party-quiz", 44], ["general-knowledge-quiz", 26]].map(([g, N]) => [g, async (g, x) => {
      const at = () => x.tv.evaluate(() => +document.getElementById("slide").alt.split(" ")[1]);
      await x.press("Start the quiz"); await until(async () => (await at()) === 2); await x.pic("slide");
      for (let i = 3; i <= N; i++) { await x.press("Next slide"); if (!await until(async () => (await at()) === i, 3000)) { ok(`${g}: slide ${i}`, false, await at()); break; } }
      ok(`${g}: every slide, one at a time`, (await at()) === N); await x.press("Back a slide"); ok(`${g}: back`, await until(async () => (await at()) === N - 1));
      await x.ph.locator("button[data-k=next]").dblclick({ timeout: 3000 }).catch(() => {}); await x.ph.waitForTimeout(500); ok(`${g}: a double tap is one slide`, (await at()) === N, await at()); await x.press("Back a slide"); await until(async () => (await at()) === N - 1);
      await x.tv.mouse.move(400, 300); await x.tv.waitForTimeout(100); await x.tv.evaluate(() => HostPhone.show()); await x.pic("code"); await x.tv.keyboard.press("Enter"); ok(`${g}: closing the code doesn't change slide`, (await at()) === N - 1 && !(await x.tv.$("#hpOv.on")));
    }])),
    "higher-or-lower": async (g, x) => {
      const add = async n => { await x.ph.locator("#list form input").fill(n); await x.ph.locator("#list form button").click(); return until(() => x.tv.evaluate(n => [...document.querySelectorAll("#plist .nm")].some(e => e.textContent === n), n)); };
      ok(`${g}: add names`, await add("Nana Pat") && await add("Joe") && await add("Mistake")); await x.pic("setup"); await x.ph.locator(".row", { hasText: "Mistake" }).locator("button").click(); ok(`${g}: take one off`, await until(() => x.tv.evaluate(() => document.querySelectorAll("#plist li").length === 2)));
      await x.press("Fewer lives"); ok(`${g}: fewer lives`, await until(() => x.ph.evaluate(() => /Lives each: 2/.test(document.body.innerText)))); await x.press("Fewer lives");
      await x.press("Shuffle up and play"); let n = 0; while (n++ < 90 && !(await x.tv.evaluate(() => __hol.S.phase === "over"))) { try { await x.press(n % 2 ? "Higher" : "Lower", 25000); } catch (e) { break; } if (n === 1) await x.pic("game"); }
      ok(`${g}: played to a winner`, await until(() => x.has("Play again"), 12000), n); await x.pic("win");
      await x.press("Play again"); await x.press("Physical"); await x.press("Shuffle up and play"); ok(`${g}: real cards ask for the first card`, await until(() => x.has("Queen"), 15000)); await x.pic("card"); await x.press("5"); await x.press("Higher", 25000); await x.press("Queen"); ok(`${g}: real card tapped in`, await until(() => x.tv.evaluate(() => __hol.S.hist.length === 1 && __hol.S.hist[0].res === "ok")));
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
