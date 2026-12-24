/* Makes the pictures on the landing page from the games themselves.
   Each picture opens the real game page and arranges that game's own logo, characters and
   set, so the landing page always matches the games. Run it again after a game's look changes:

     python3 -m http.server 8123        (from the top folder, in another window)
     node tools/hub-art/build.js        (all of them)
     node tools/hub-art/build.js donkey-derby cast     (just some)

   Needs Playwright with Chromium. Pictures are saved in art/. "cast" is the group at the top
   of the landing page and "icon" is the Home Screen icon.
   Sophia's photo is deliberately left out of these pictures. */
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const BASE = process.env.BASE || "http://localhost:8123/";
const OUT = path.join(__dirname, "../../art");
const W = 1600, H = 1000, CW = 2060, CH = 900; // the cast picture is wider

/* page: which game to open. steps: buttons to press first. draw: runs in that page and returns the picture. */
const PICTURES = {
  "thewill": {
    draw: () => {
      const f = (c, x, y, w, r) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${w * 1.25}px;transform:rotate(${r}deg);border:10px solid #8a6335;outline:3px solid #2a1a10;box-shadow:0 26px 60px #000c;background:url(art/p-${c}.webp) 50% 12%/cover"></div>`;
      return `<div class="fill" style="background:url(art/house.webp) 50% 30%/1900px auto"></div><div class="fill" style="background:linear-gradient(rgba(8,5,8,.5),rgba(8,5,8,.1) 45%,rgba(8,5,8,.75))"></div>
        ${f("gideon", 70, 420, 370, -5)}${f("vivienne", 1160, 420, 370, 5)}${f("ivy", 345, 465, 380, -2)}${f("rupert", 875, 465, 380, 2)}${f("hester", 595, 415, 410, 0)}
        <div style="position:absolute;left:0;right:0;top:52px;text-align:center;font:400 300px/1 'EB Garamond','IM Fell English',serif;color:#efb94f;text-shadow:0 8px 40px #000,0 0 90px #000">The Will</div>`;
    }
  },
  "donkey-derby": {
    draw: () => {
      const dk = (c, n, x, y, w) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px">${donkeySVG(c, n)}</div>`;
      return `<style>#KA .dsv{width:100%;height:auto}#KA .sign{position:absolute;left:50%;top:58px;transform:translateX(-50%);padding:26px 60px 34px;margin:0;width:max-content}#KA .sign h1{font-size:142px}#KA .sign p{display:none}</style>
        <div class="fill" style="background:url(seafront.svg) center 100%/cover"></div>
        <div class="sign"><h1>Donkey Derby</h1></div>
        ${dk("#22b8f0", 4, 30, 395, 560)}${dk("#ffb800", 2, 985, 385, 560)}${dk("#ff2d87", 7, 395, 385, 800)}`;
    }
  },
  "hold-your-nerve": {
    draw: () => `<style>#KA .butler{position:absolute;left:70px;bottom:-14px;height:850px;width:auto}#KA .hynlogo{position:absolute;right:120px;top:215px;font-size:215px;text-align:center}#KA .set svg{width:100%;height:100%}#KA .pw{position:absolute;bottom:40px;height:260px}#KA .pw svg{height:100%;width:auto}</style>
      <div class="fill set">${NerveArt.stage()}</div>${NerveArt.butler()}${NerveArt.logo()}
      ${[["#d62f4b", "J", 800], ["#2f73dd", "P", 1010], ["#1fa37a", "S", 1220]].map(([c, l, x]) => `<div class="pw" style="left:${x}px">${NerveArt.pawn(c, l)}</div>`).join("")}`
  },
  "last-light-on": {
    draw: () => `<style>#KA .crowd{position:absolute;left:-120px;width:1840px;bottom:-60px;height:auto}#KA .un{fill:#1c2228}#KA .bar{fill:#2b3239}#KA .lit{opacity:0}#KA .s.on .lit{opacity:1}#KA .s.on .bar{fill:#ffd58a}#KA .logo{position:absolute;left:0;right:0;text-align:center;top:80px;font-size:262px;display:block}</style>
      <div class="fill" style="background:radial-gradient(60% 60% at 50% 12%,#3b3322,#10151a 60%,#07090b)"></div>
      <div class="fill" style="background:linear-gradient(rgba(255,226,165,.42),rgba(255,226,165,.03));clip-path:polygon(44% 0,56% 0,74% 100%,26% 100%)"></div>
      ${LightArt.crowd(100)}${LightArt.logo()}`,
    after: () => { const s = [...document.querySelectorAll("#KA .s")]; [3, 11, 19, 27, 32, 36, 41, 48, 52, 57, 60, 66, 70, 75, 78, 81, 87, 90, 94, 97].forEach(i => s[i] && s[i].classList.add("on")); }
  },
  "more-or-less": {
    draw: () => {
      const h = (c, pic, l) => `<div class="half" style="position:absolute;top:0;bottom:0;width:800px;left:${l}px;--c:${c};justify-content:flex-end;padding-bottom:70px"><img src="pics/${pic}.webp" style="height:520px"></div>`;
      return `<style>#KA .half::after{background-size:34px 34px}#KA .mol{position:absolute;left:0;right:0;top:130px;justify-content:center;font-size:280px;filter:drop-shadow(0 14px 30px #0006)}#KA .mol b+u+b{color:#fff}</style>${h("#0b77b3", "1f411", 0)}${h("#cf2468", "1f3df", 800)}${MoreArt.logo()}`;
    }
  },
  "great-minds": {
    draw: () => `<style>#KA .host-m{position:absolute;left:60px;bottom:-10px;height:860px;width:auto}#KA .gmlogo{position:absolute;right:60px;top:120px;width:880px;height:auto}#KA .set svg{width:100%;height:100%}#KA .bl{position:absolute;bottom:50px;height:350px}#KA .bl svg{height:100%;width:auto}</style>
      <div class="fill set">${MindsArt.stage()}</div>${MindsArt.host()}${MindsArt.logo()}
      ${[["#e8503a", "G", 850], ["#1f9a78", "M", 1160]].map(([c, l, x]) => `<div class="bl" style="left:${x}px">${MindsArt.bulb(c, l)}</div>`).join("")}`
  },
  "celebrity-imposter": {
    draw: () => `<style>#KA .logo{position:absolute;left:0;right:0;top:120px;font-size:205px}#KA .logo .l2{animation:none}</style>
      <div class="fill" style="background:radial-gradient(70% 60% at 50% 0,rgba(140,70,255,.7),transparent 70%),linear-gradient(#1a0a2c,#07020d)"></div>
      <div class="fill" style="background:linear-gradient(rgba(255,255,255,.24),transparent 80%);clip-path:polygon(18% 0,24% 0,46% 100%,20% 100%)"></div>
      <div class="fill" style="background:linear-gradient(rgba(255,255,255,.24),transparent 80%);clip-path:polygon(76% 0,82% 0,80% 100%,54% 100%)"></div>
      <div class="fill" style="background:url(lineup.svg) center bottom/2250px auto no-repeat"></div>${document.querySelector(".logo").outerHTML}`
  },
  "say-owt": {
    draw: () => `<style>#KA .logo{position:absolute;left:50%;top:190px;transform:translateX(-50%) rotate(-4deg);font-size:270px}#KA .logo .bub{border-radius:70px}</style>
      <div class="fill" style="background:radial-gradient(70% 60% at 50% 40%,rgba(120,60,255,.6),transparent 70%),repeating-conic-gradient(rgba(255,255,255,.055) 0 9deg,transparent 9deg 18deg),#1e0d58"></div>
      <div class="fill" style="background:url(crowd.svg) center bottom/1900px auto no-repeat"></div>${document.querySelector(".logo").outerHTML}`
  },
  "funfair": {
    draw: () => {
      const who = (k, pose, x, y, h, r = 0) => `<img src="art/c-${k}-${pose}.webp" style="position:absolute;left:${x - h / 2}px;top:${y}px;height:${h}px;transform:rotate(${r}deg);filter:drop-shadow(0 16px 12px rgba(20,24,70,.42))">`;
      const [first, ...rest] = GameTitle.name.split(" ");
      return `<style>#KA .t{position:absolute;left:0;right:0;top:64px;text-align:center;font:400 146px/1 Chango;color:#ffc42e;-webkit-text-stroke:36px #1d2a6b;paint-order:stroke fill;text-shadow:0 18px 0 #1d2a6b;white-space:nowrap}#KA .t span{color:#fff}#KA .m{position:absolute;left:50%;top:226px;transform:translateX(-50%) rotate(-3deg);font:400 84px/1 Chango;color:#fff;background:#e2342d;border:12px solid #1d2a6b;border-radius:40px;padding:24px 56px 30px;box-shadow:0 14px 0 #1d2a6b}</style>
        <div class="fill" style="background:url(art/board.webp) 46% 34%/2500px auto"></div>
        <div class="fill" style="background:linear-gradient(rgba(20,60,130,.34),rgba(20,60,130,0) 46%)"></div>
        <div class="t">${first} <span>${rest.join(" ")}</span></div><div class="m">${GameTitle.map}</div>
        ${who("whippy", "happy", 250, 330, 480, -4)}${who("coconut", "idle", 1345, 300, 440, 4)}${who("rat", "happy", 520, 400, 500)}${who("floss", "happy", 965, 345, 480)}
        ${who("teddy", "happy", 150, 540, 560, -3)}${who("balloon", "happy", 1455, 515, 540, 4)}${who("toffee", "happy", 1145, 580, 540, 2)}${who("duck", "happy", 630, 540, 620, -2)}`;
    }
  },
  "reel-it-off": {
    draw: () => { const c = document.querySelector("#stadium"); return `<style>#KA .rlogo{position:absolute;left:150px;top:90px;width:1300px;height:auto;filter:drop-shadow(0 18px 30px #000a)}#KA .comm{position:absolute;left:460px;width:680px;height:auto;bottom:-10px}</style>
      <img class="fill" style="width:1600px;height:1000px;object-fit:cover" src="${c.toDataURL()}">${ReelArt.commentator()}${ReelArt.logo()}`; }
  },
  "chase-the-ace": {
    draw: () => { const c = (r, s, x, y, a) => `<div class="cd" style="left:${x}px;top:${y}px;transform:rotate(${a}deg)">${PartyCards.face(r, s)}</div>`;
      return `<style>#KA .cd{position:absolute;width:330px;height:462px;border-radius:26px;background:#fffdf6;box-shadow:0 20px 50px #0009;overflow:hidden}#KA .cd svg{width:100%;height:100%}#KA .fl{position:absolute;inset:330px -130px -420px;border-radius:50%;background:radial-gradient(ellipse at 50% 30%,#1f8b58,#0f5c38 50%,#083a23);box-shadow:0 0 0 34px #4a2614,0 0 0 40px #c9a14a,inset 0 0 90px #0008}
        #KA h1{position:absolute;left:0;right:0;top:66px;text-align:center;font:900 156px/1 Cinzel;color:#e6c36a;text-shadow:0 5px 0 #6b4a10;margin:0;white-space:nowrap}</style>
        <div class="fill" style="background:radial-gradient(circle at 50% 30%,#123f2b,#04100b)"></div><div class="fl"></div>
        ${c("K", "♠", 330, 395, -15)}${c("Q", "♦", 945, 395, 15)}${c("A", "♥", 635, 345, 0)}<h1>Chase the Ace</h1>`; }
  },
  "higher-or-lower": {
    draw: () => { const st = "position:absolute;width:350px;height:490px;border-radius:28px;box-shadow:0 20px 50px #0009;overflow:hidden;";
      return `<style>#KA .f svg{width:100%;height:100%}#KA h1{position:absolute;left:0;right:0;top:66px;text-align:center;font:900 142px/1 Cinzel;color:#e6c36a;text-shadow:0 5px 0 #6b4a10;margin:0;white-space:nowrap}#KA .fl{position:absolute;inset:330px -130px -420px;border-radius:50%;background:radial-gradient(ellipse at 50% 30%,#1f8b58,#0f5c38 50%,#083a23);box-shadow:0 0 0 34px #4a2614,0 0 0 40px #c9a14a,inset 0 0 90px #0008}</style>
        <div class="fill" style="background:radial-gradient(circle at 50% 30%,#123f2b,#04100b)"></div><div class="fl"></div>
        <div class="f" style="${st}left:330px;top:400px;background:#fffdf6;transform:rotate(-5deg)">${PartyCards.face("8", "♦")}</div>
        <div class="back" style="${st}left:920px;top:400px;border-width:12px;transform:rotate(5deg)"></div>
        <svg style="position:absolute;left:720px;top:430px" width="160" height="420" viewBox="0 0 160 420"><path d="M80 0 160 130H110V180H50V130H0Z" fill="#3fcf86"/><path d="M80 420 0 290H50V240H110V290H160Z" fill="#e8394f"/></svg><h1>Higher or Lower</h1>`; }
  },
  "naughty-or-nice": {
    steps: ["Start the", "Let’s go"],
    draw: () => { const [a, b] = [...document.querySelectorAll(".half .do svg")].map(s => s.outerHTML);
      return sophia("linear-gradient(90deg,#b8232f 50%,#1c6847 50%)", false) + `<style>#KA .sv{position:absolute;top:150px;width:600px;text-align:center}#KA .sv svg{height:470px;width:auto}#KA .sv h1{font-size:140px;margin-top:40px}</style>
        <div style="position:absolute;left:782px;top:0;bottom:0;width:36px;background:repeating-linear-gradient(135deg,#d62b3a 0 26px,#fffdfb 26px 52px)"></div>
        <div class="sv" style="left:90px">${a}<h1>Naughty</h1></div><div class="sv" style="right:90px">${b}<h1>Nice</h1></div>`; }
  },
  "christmas-heist": {
    steps: ["Start the", "Let’s go"],
    draw: () => { const g = [...document.querySelectorAll(".shelf svg")].map(s => s.outerHTML);
      const row = (ids, y) => `<div class="rw" style="top:${y}px">${ids.map(i => g[i]).join("")}</div>`;
      return sophia("#7e1420", false) + `<style>#KA h1{position:absolute;left:0;right:0;top:120px;text-align:center;font-size:158px}#KA .rw{position:absolute;left:50px;right:50px;height:290px;display:flex;justify-content:space-evenly;align-items:flex-end;border-bottom:26px solid #a8693a;box-shadow:0 12px 0 #5a1018}#KA .rw svg{height:275px;width:auto}</style>
        <h1>Christmas Heist</h1>${row([0, 1, 2, 3, 4], 325)}${row([13, 8, 24, 22, 30], 665)}`; }
  },
  "catchphrase": {
    steps: ["Start the", "Let’s go", "Show the first"], wait: 1500,
    // The game's own numbered tiles, with two open. No real puzzle picture, so nothing is given away.
    draw: () => { const bg = i => getComputedStyle(document.querySelectorAll(".tiles button")[i]), t = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => { const c = bg(i); return `<div class="ti" style="background-color:${c.backgroundColor};${i === 4 || i === 5 ? "visibility:hidden" : ""}"><b>${i + 1}</b></div>`; }).join("");
      return sophia("#14274a", false) + `<style>#KA h1{position:absolute;left:0;right:0;top:110px;text-align:center;font-size:158px}#KA .bd{position:absolute;left:260px;top:320px;width:1080px;height:640px;border-radius:26px;overflow:hidden;box-shadow:0 0 0 14px #f2b632,0 30px 60px #0008}#KA .bd{background:#dbe7f5}#KA .bd em{position:absolute;left:360px;width:720px;top:213px;text-align:center;font:800 170px/213px Poppins;color:#b8232f}#KA .tg{position:absolute;inset:0;display:grid;grid-template-columns:repeat(3,1fr)}#KA .ti{display:grid;place-items:center;box-shadow:inset 0 0 0 4px #fffdfb}#KA .ti b{font:800 84px/1.5 Poppins;width:130px;text-align:center;border-radius:50%;background:#fffdfb;color:#222b33}</style>
        <h1>Catchphrase</h1><div class="bd"><em>?</em><div class="tg">${t}</div></div>`; }
  },
  "christmas-party-quiz": { page: "naughty-or-nice", draw: () => sophia("#b8232f", true) + quiz("Christmas Party Quiz", "../christmas-party-quiz/s/s-03.jpg") },
  "general-knowledge-quiz": { page: "naughty-or-nice", draw: () => sophia("#1c6847", true) + quiz("General Knowledge Quiz", "../general-knowledge-quiz/s/s-16.jpg") }
};

/* Shared by Sophia's games: their snowflakes, garland, lights and village. */
function helpers() {
  window.sophia = (bg, village) => `<style>#KA .xm{position:absolute;inset:0;width:800px;height:500px;transform:scale(2);transform-origin:0 0;background:${bg}}#KA .xm i{position:absolute}#KA .xm .sn{animation:none}#KA .xm .ga{height:58px!important;background-size:256px 58px!important}#KA h1{color:#fffdfb;font-family:Poppins;font-weight:800;letter-spacing:-.02em;line-height:1.02;margin:0;text-shadow:0 8px 0 #0004}${village ? "#KA .xm .vl{height:130px!important}" : "#KA .xm .vl{display:none}"}</style><div class="xm" id="bg">${document.querySelector("#bg").innerHTML}</div>`;
  window.quiz = (name, slide) => `<style>#KA .photo{position:absolute!important;margin:0!important;right:110px;top:190px;width:560px!important;background:#dbe7f5}#KA .photo b{position:absolute;inset:7%;border-radius:50%;background:url(${slide}) 86.500% 40%/ 1950px auto}#KA h1{position:absolute;left:90px;top:215px;width:820px;font-size:132px}</style><h1>${name}</h1><div class="photo"><b></b></div>`;
}

const CAST = () => {
  const at = (h, l, b, html, z = 1) => `<div style="position:absolute;left:${l}px;bottom:${b}px;height:${h}px;z-index:${z}">${html}</div>`;
  return `<style>#KA>div>svg{height:100%;width:auto;display:block;overflow:visible}.mo-open{display:none}</style>
    ${at(790, 120, 0, NerveArt.butler(), 2)}${at(740, 990, 0, ReelArt.commentator(), 2)}${at(880, 540, 0, MindsArt.host(), 3)}
    ${at(330, 20, -8, NerveArt.pawn("#2f73dd", "P"), 5)}${at(360, 480, -10, MindsArt.bulb("#1f9a78", "J"), 5)}${at(490, 1385, -36, donkeySVG("#ff2d87", 7), 5)}`;
};

(async () => {
  const want = process.argv.slice(2), todo = Object.keys(PICTURES).concat("cast", "icon").filter(k => !want.length || want.includes(k));
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: W, height: H } });
  const conv = await ctx.newPage();
  await conv.goto(BASE + "README.md");
  const save = (name, png, w, h, q) => conv.evaluate(async ([src, w, h, q]) => {
    const im = new Image(); im.src = src; await im.decode();
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, w, h);
    return c.toDataURL("image/webp", q).split(",")[1];
  }, ["data:image/png;base64," + png.toString("base64"), w, h, q]).then(d => { const f = path.join(OUT, name + ".webp"); fs.writeFileSync(f, Buffer.from(d, "base64")); console.log(name, Math.round(fs.statSync(f).size / 1024) + " KB"); });

  const one = async k => {
    const p = await ctx.newPage(), P = PICTURES[k];
    if (k === "icon") { // the Home Screen icon, from art/icon.svg
      await p.setViewportSize({ width: 180, height: 180 }); await p.goto(BASE + "art/icon.svg");
      await p.screenshot({ path: path.join(OUT, "icon.png") }); await p.close(); return console.log("icon");
    }
    if (!P) await p.setViewportSize({ width: CW, height: CH });
    let drawn = false; p.on("pageerror", e => drawn || console.log(k, "page error:", e.message));
    await p.goto(BASE + (P ? `games/${P.page || k}/` : "games/great-minds/"));
    await p.waitForTimeout(700);
    for (const s of (P && P.steps) || []) { await p.click("text=" + s); await p.waitForTimeout(500); }
    if (P && P.wait) await p.waitForTimeout(P.wait);
    if (!P) for (const u of ["games/hold-your-nerve/art.js", "games/reel-it-off/art.js", "games/donkey-derby/donkey.js"]) await p.addScriptTag({ url: BASE + u });
    await p.evaluate(helpers);
    const html = await p.evaluate(P ? P.draw : CAST); drawn = true; // the game may grumble once its own screen is cleared away
    await p.evaluate(([html, w, h, clear]) => {
      document.querySelectorAll("body>*:not(style):not(link)").forEach(e => e.remove());
      const s = document.createElement("style");
      s.textContent = `html{font-size:16px!important}#KA{position:fixed;left:0;top:0;width:${w}px;height:${h}px;overflow:hidden;z-index:9}#KA .fill{position:absolute;inset:0}#KA *{animation-play-state:paused!important;transition:none!important}${clear ? "html,body{background:none!important}body::before,body::after{display:none!important}" : ""}`;
      document.head.appendChild(s);
      const d = document.createElement("div"); d.id = "KA"; d.innerHTML = html; document.body.appendChild(d);
    }, [html, P ? W : CW, P ? H : CH, !P]);
    if (P && P.after) await p.evaluate(P.after);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
    const png = await p.screenshot({ omitBackground: !P });
    await save(k, png, P ? 960 : 1648, P ? 600 : 720, .84);
    await p.close();
  };
  for (let i = 0; i < todo.length; i += 4) await Promise.all(todo.slice(i, i + 4).map(k => one(k).catch(e => console.log(k, "failed:", e.message.split("\n")[0]))));
  await b.close();
})();
