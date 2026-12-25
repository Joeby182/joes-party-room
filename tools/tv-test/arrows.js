// node arrows.js [picture folder] (ONLY=celebrity runs just the checks for one game) : every TV page with the arrow keys and OK, and proof that nothing changes until an arrow is pressed.
// Needs the site on http://localhost:8123 (SITE=...) and an MQTT broker on ws://localhost:9001 (BROKER=...).
const { chromium } = require("playwright"), SITE = process.env.SITE || "http://localhost:8123", BR = "broker=" + encodeURIComponent(process.env.BROKER || "ws://localhost:9001"), OUT = process.argv[2];
const PAGES = ["", "tv/", ...["more-or-less", "hold-your-nerve", "donkey-derby", "funfair", "mortimer", "reel-it-off", "great-minds", "last-light-on", "say-owt", "celebrity-imposter", "chase-the-ace", "higher-or-lower", "naughty-or-nice", "christmas-heist", "catchphrase"].map(g => `games/${g}/`)];
(async () => {
  const b = await chromium.launch(); let bad = 0; const errs = [];
  const ok = (what, yes, more) => { if (!yes) bad++; console.log(yes ? "ok  " : "BAD ", what, yes ? "" : JSON.stringify(more)); };
  const open = async (path, opt = {}) => { const p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, ...opt })).newPage(); p.on("pageerror", e => errs.push(path + ": " + e.message)); await p.goto(`${SITE}/${path}?${BR}`); await p.waitForTimeout(1200); return p; };
  const at = p => p.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const r = a.getBoundingClientRect(), c = getComputedStyle(a), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { is: a.id || a.dataset.a || a.textContent.trim().slice(0, 30) || a.tagName, a: a.dataset.a, i: a.dataset.i, ring: c.outlineStyle !== "none" && parseFloat(c.outlineWidth) >= 3, seen: !!t && (a.contains(t) || t.contains(a)) }; });
  const awake = p => p.evaluate(() => document.documentElement.classList.contains("tvkeys"));
  const key = async (p, k, ms = 60) => { await p.keyboard.press(k); await p.waitForTimeout(ms); };
  const pic = (p, n) => OUT && p.screenshot({ path: `${OUT}/${n}.png` });
  // Every button on the screen that the arrows can't get to, by trying all four arrows from everywhere.
  const missed = p => p.evaluate(async () => {
    const all = [...document.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),[data-tv]')].filter(e => e.id !== "fsBtn" && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getBoundingClientRect().width > 1);
    const seen = new Set([document.activeElement]), q = [document.activeElement];
    while (q.length) { const f = q.pop(); for (const d of ["left", "right", "up", "down"]) { f.focus(); TVNav.move(d); const a = document.activeElement; if (!seen.has(a)) { seen.add(a); q.push(a); } } }
    return all.filter(e => !seen.has(e)).map(e => e.id || e.textContent.trim().slice(0, 30) || e.outerHTML.slice(0, 60));
  });
  const page = async path => {
    const n = path || "hub", p = await open(path);
    ok(`${n}: asleep on opening`, !(await awake(p)));
    await key(p, "ArrowDown"); const a = await at(p); ok(`${n}: an arrow wakes the highlight`, (await awake(p)) && a && a.ring && a.seen, a); await pic(p, n.replace(/\W+/g, "-"));
    const m = await missed(p); ok(`${n}: arrows reach every button`, !m.length, m);
    await p.mouse.click(3, 300); ok(`${n}: a click puts it to sleep`, !(await awake(p))); await p.context().close();
    const t = await open(path, { userAgent: "Mozilla/5.0 (Linux; Android 11; AFTKA) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120 like Chrome/120 Safari/537.36" }); ok(`${n}: asleep on a Fire Stick too`, !(await awake(t))); await t.context().close();
    const i = await open(path, { viewport: { width: 1194, height: 760 }, hasTouch: true }); await i.touchscreen.tap(5, 300); await i.waitForTimeout(400); ok(`${n}: a tap on an iPad never wakes it`, !(await awake(i))); await i.context().close();
  };
  const only = process.env.ONLY, jobs = PAGES.map(path => () => page(path));
  jobs.push(async () => { // From the hub into a game with OK, and the highlight comes along.
    const p = await open(""); for (const k of ["ArrowDown", "Enter", "Enter"]) await key(p, k, 1300); ok("hub: OK opens a game, still awake", /games\/funfair/.test(p.url()) && await awake(p) && (await at(p)), p.url()); await p.context().close(); });
  // Walk to a button with real key presses, along the shortest way there is. False if the arrows can't get to it.
  const go = async (p, is) => {
    const path = await p.evaluate(is => {
      const from = document.activeElement, to = document.getElementById(is) || document.querySelector(is), seen = new Map([[from, []]]), q = [from];
      while (q.length && !seen.has(to)) { const f = q.shift(); for (const d of ["Left", "Right", "Up", "Down"]) { f.focus(); TVNav.move(d.toLowerCase()); const a = document.activeElement; if (!seen.has(a)) { seen.set(a, [...seen.get(f), "Arrow" + d]); q.push(a); } } }
      TVNav.focus(from); return seen.get(to) || null; }, is);
    for (const k of path || []) await key(p, k, 30);
    return !!path && p.evaluate(is => document.activeElement === (document.getElementById(is) || document.querySelector(is)), is); };
  for (const g of ["naughty-or-nice", "christmas-heist", "catchphrase"]) jobs.push(async () => { // play by pressing OK on whatever is highlighted
    const p = await open(`games/${g}/`), seen = []; await key(p, "ArrowDown"); let lost = 0;
    for (let i = 0; i < 45; i++) { const a = await at(p); if (!a) { if (await p.evaluate(() => [...document.querySelectorAll("#app button:not([disabled])")].some(e => e.checkVisibility()))) lost++; await p.waitForTimeout(400); continue; } seen.push(a.a); if (/^(full|hub|home|snd|undo|time)$/.test(a.a)) { await key(p, ["ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown"][i % 4], 60); continue; } await key(p, "Enter", 420); if (i === 12) await pic(p, g + "-playing"); }
    ok(`${g}: plays on with OK`, lost < 3 && new Set(seen).size >= 4, [lost, seen.join()]); await p.context().close(); });
  jobs.push(async () => { const p = await open("games/higher-or-lower/"); await key(p, "ArrowDown"); ok("higher-or-lower: walk to the name box", await go(p, "pname")); for (const n of ["Ann", "Bob"]) { await p.keyboard.type(n); await key(p, "Enter"); }
    ok("higher-or-lower: walk to start", await go(p, "startb"), await at(p)); await key(p, "Enter", 800); const lives = () => p.evaluate(() => document.querySelectorAll("#hist li:not(.none)").length);
    for (let i = 0; i < 40 && await p.evaluate(() => document.getElementById("ov").classList.contains("show") || !document.getElementById("hib").offsetWidth); i++) await key(p, "Enter", 300);
    await p.waitForFunction(() => !hib.disabled && !ov.classList.contains("show"), null, { timeout: 20000 }); await p.waitForTimeout(400); await pic(p, "higher-or-lower-game"); const a = await at(p); ok("higher-or-lower: highlight waits on Higher", a && a.is === "hib", a); const h0 = await lives(); await key(p, "ArrowDown"); await key(p, "ArrowUp"); await p.waitForTimeout(800); ok("higher-or-lower: arrows only move, they don't guess", (await lives()) === h0 && a, [h0, await lives(), a]);
    ok("higher-or-lower: walk to Higher", await go(p, "hib"), await at(p)); await key(p, "Enter", 3500); ok("higher-or-lower: OK guesses", (await lives()) > h0, await lives());
    for (let i = 0; i < 10 && await p.evaluate(() => document.getElementById("ov").classList.contains("show")); i++) await key(p, "Enter", 400); await go(p, "menub"); await key(p, "Enter", 400); ok("higher-or-lower: highlight goes into the menu", await p.evaluate(() => document.getElementById("sheet").contains(document.activeElement)), await at(p)); await key(p, "Escape", 400); ok("higher-or-lower: Back closes the menu", await p.evaluate(() => document.getElementById("sheet").hidden)); await p.context().close(); });
  jobs.push(async () => { const p = await open("games/chase-the-ace/"); await key(p, "ArrowDown"); await go(p, "#modes button"); await key(p, "Enter", 300); await go(p, "pname"); for (const n of ["Ann", "Bob", "Cat"]) { await p.keyboard.type(n); await key(p, "Enter"); }
    ok("chase-the-ace: walk to start", await go(p, "startb"), await at(p)); await key(p, "Enter", 1500);
    let under = 0; for (let i = 0; i < 40; i++) { const s = await p.evaluate(() => ({ ov: document.getElementById("ov").classList.contains("show"), sheet: !document.getElementById("sheet").hidden, resb: document.activeElement.id === "resb" })); if (s.ov && s.sheet) under++; if (s.sheet || (s.resb && !s.ov && i > 12)) break; if (s.ov) await key(p, "Enter", 400); else await p.waitForTimeout(400); }
    await pic(p, "chase-the-ace-game"); ok("chase-the-ace: OK never presses a button behind an announcement", !under); ok("chase-the-ace: highlight is on 'who lost?'", (await at(p))?.is === "resb", await at(p)); const m = await missed(p); ok("chase-the-ace: arrows reach every seat", !m.length, m);
    await go(p, "resb"); await key(p, "Enter", 400); ok("chase-the-ace: walk to a card", await go(p, "#sheet .vals button")); await key(p, "Enter", 300); await go(p, "#sheet .who button"); await key(p, "Enter", 300); ok("chase-the-ace: walk to confirm", await go(p, "lok"), await at(p)); await pic(p, "chase-the-ace-lost"); await key(p, "Enter", 1500); ok("chase-the-ace: the life is lost", await p.evaluate(() => document.getElementById("sheet").hidden)); await p.context().close(); });
  jobs.push(async () => { const p = await open("games/celebrity-imposter/"); const r = await p.locator("#roomCode").boundingBox(); await p.mouse.move(r.x + 20, r.y + 20); await p.mouse.down(); await p.waitForTimeout(2400); await p.mouse.up(); await p.waitForTimeout(1600); await key(p, "ArrowDown"); ok("celebrity-imposter: practice mode takes the highlight", await go(p, "#prBots button:nth-child(3)"), await at(p)); await key(p, "Enter", 300);
    const ph = await open("play/", { viewport: { width: 390, height: 664 } }); await ph.goto(`${SITE}/play/?r=${(await p.textContent("#roomCode")).trim()}&${BR}`); await ph.fill("#nameIn", "Ann"); await ph.click("#joinBtn"); await p.waitForFunction(() => /^4 players/.test(startNote.textContent), null, { timeout: 20000 }); await p.waitForTimeout(300); ok("celebrity-imposter: walk to start", await go(p, "startBtn"), await at(p)); await key(p, "Enter", 1500);
    ok("celebrity-imposter: highlight on the game's buttons", await p.evaluate(() => document.getElementById("hostBar").contains(document.activeElement)), await at(p)); await pic(p, "celebrity-imposter-game"); await go(p, "menuBtn"); await key(p, "Enter", 400); ok("celebrity-imposter: OK opens the menu", (await at(p))?.is === "mResume", await at(p)); await key(p, "Escape", 400); ok("celebrity-imposter: Back closes it", !(await p.$(".ov.on"))); await ph.context().close(); await p.context().close(); });
  if (only) jobs.splice(0, jobs.length, ...jobs.filter((j, i) => i < PAGES.length ? PAGES[i].includes(only) : String(j).includes(only)));
  await Promise.all([1, 2, 3, 4].map(async () => { while (jobs.length) await jobs.shift()(); }));
  console.log(errs.length ? errs.join("\n") : "no errors"); console.log(bad ? bad + " BAD" : "all good"); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})().catch(e => { console.log("FAILED", e); process.exit(1); });
