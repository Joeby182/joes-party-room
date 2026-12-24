// node fullscreen.js [picture folder] : the full-screen button on every game, on a Samsung TV (cursor and arrows), a laptop, an iPad and a phone-like browser without full screen.
// Needs the site on http://localhost:8123 (SITE=...) and an MQTT broker on ws://localhost:9001 (BROKER=...).
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), SITE = process.env.SITE || "http://localhost:8123", BR = "broker=" + encodeURIComponent(process.env.BROKER || "ws://localhost:9001"), OUT = process.argv[2];
// ONLY=funfair runs one game.
const ROOT = path.join(__dirname, "../../games"), GAMES = fs.readdirSync(ROOT).filter(g => fs.existsSync(`${ROOT}/${g}/index.html`) && (!process.env.ONLY || g.includes(process.env.ONLY)) && !["thewill", "gallowsend", "knife"].includes(g)); // those two are put away
const SAMSUNG = "Mozilla/5.0 (SMART-TV; LINUX; Tizen 7.0) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/5.0 Chrome/94.0.4606.31 TV Safari/537.36";
(async () => {
  const b = await chromium.launch(); let bad = 0; const errs = [];
  const ok = (what, yes, more) => { if (!yes) bad++; console.log(yes ? "ok  " : "BAD ", what, yes ? "" : JSON.stringify(more ?? "")); };
  const open = async (g, opt, init) => { const c = await b.newContext({ viewport: { width: 1280, height: 720 }, ...opt }); if (init) await c.addInitScript(init); const p = await c.newPage(); p.on("pageerror", e => errs.push(g + ": " + e.message)); await p.goto(`${SITE}/games/${g}/?${BR}`); await p.waitForTimeout(1000); return p; };
  const full = p => p.evaluate(() => !!document.fullscreenElement), up = p => p.evaluate(() => { const e = document.getElementById("fsBtn"); return !!e && !e.classList.contains("off") && getComputedStyle(e).display !== "none"; });
  // Buttons and links that the full-screen button sits on top of.
  const covers = p => p.evaluate(() => { const f = fsBtn.getBoundingClientRect(); return [...document.querySelectorAll("button,a[href],input")].filter(e => { if (e.id === "fsBtn" || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.left < f.right && r.right > f.left && r.top < f.bottom && r.bottom > f.top; }).map(e => e.id || e.textContent.trim().slice(0, 30)); });
  const jobs = GAMES.map(g => async () => {
    for (const [w, h] of [[1920, 1080], [1280, 720], [960, 540]]) {
      const p = await open(g, { userAgent: SAMSUNG, viewport: { width: w, height: h } });
      ok(`${g} ${w}: TV shows it on opening`, await up(p)); if (OUT) await p.screenshot({ path: `${OUT}/${g}-${w}.png` });
      if (await up(p)) { const c = (await covers(p)).filter(x => !(w === 960 && x === "lSpeed")); /* Jammy Bugger has no free corner on a tiny screen, so it sits on Speed check until it fades */ ok(`${g} ${w}: covers no button`, !c.length, c);
        await p.click("#fsBtn"); await p.waitForTimeout(400); ok(`${g} ${w}: cursor goes full screen`, await full(p)); await p.mouse.move(300, 300); await p.waitForTimeout(400); ok(`${g} ${w}: out of the way in full screen`, !(await up(p))); }
      await p.context().close();
    }
    if (!/quiz/.test(g)) { // the quiz slides use the arrows to change slide
      const p = await open(g, { userAgent: SAMSUNG }); await p.keyboard.press("ArrowDown"); let got = false;
      for (const k of ["Down", "Down", "Down", "Down", "Left", "Left", "Left", "Left", "Left", "Left", "Down", "Down", "Left", "Down"]) { if (got = await p.evaluate(() => document.activeElement?.id === "fsBtn")) break; await p.keyboard.press("Arrow" + k); await p.waitForTimeout(40); }
      if (!got) got = await p.evaluate(() => { const seen = new Set([document.activeElement]), q = [document.activeElement]; while (q.length) { const f = q.pop(); for (const d of ["left", "right", "up", "down"]) { f.focus(); TVNav.move(d); const a = document.activeElement; if (!seen.has(a)) { seen.add(a); q.push(a); } } } fsBtn.focus(); return seen.has(fsBtn); });
      ok(`${g}: arrows reach it`, got); await p.keyboard.press("Enter"); await p.waitForTimeout(700); ok(`${g}: OK goes full screen`, await full(p)); ok(`${g}: the highlight moves on`, await p.evaluate(() => { const a = document.activeElement; return a && a !== document.body && a.id !== "fsBtn"; })); await p.context().close();
    }
    const l = await open(g); await l.mouse.move(200, 200); ok(`${g}: laptop shows it`, await up(l)); await l.click("#fsBtn"); await l.waitForTimeout(300); ok(`${g}: laptop goes full screen`, await full(l)); await l.mouse.move(400, 300); ok(`${g}: laptop hides it then`, !(await up(l))); await l.context().close();
    const i = await open(g, { viewport: { width: 1194, height: 760 }, hasTouch: true, isMobile: true }); await i.waitForTimeout(3200); ok(`${g}: iPad fades it`, !(await up(i))); await i.context().close();
    const n = await open(g, {}, () => { delete Element.prototype.requestFullscreen; delete Element.prototype.webkitRequestFullscreen; delete Element.prototype.webkitRequestFullScreen; }); ok(`${g}: no button where it can't work`, !(await n.$("#fsBtn"))); await n.context().close();
  });
  await Promise.all([1, 2, 3, 4, 5].map(async () => { while (jobs.length) await jobs.shift()(); }));
  console.log([...new Set(errs)].join("\n") || "no errors"); console.log(bad ? bad + " BAD" : "all good"); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
