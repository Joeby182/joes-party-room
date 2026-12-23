// Checks Gravity Golf's holes (games/funfair/minis/9-galaxy-shows.js), or looks for new ones.
// node golf.js              every hole can be done, a straight shot doesn't do it, and how well pretend players get on
// node golf.js find <0-2>   eight new holes, easy (0) to hard (2), ready to paste into HOLES
const fs = require("fs"), path = require("path"), vm = require("vm"), Fair = { add() {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../../games/funfair/minis/9-galaxy-shows.js"), "utf8"), { window: {}, Fair, Math, console }); const { HOLES, putt } = Fair.golf, inn = (co, a, k) => putt(co, a, k).how === "in", straight = co => Math.round(Math.atan2(co.hole[1] - co.tee[1], co.hole[0] - co.tee[0]) * 360 / Math.PI), clamp = v => Math.max(0, Math.min(100, v));
if (process.argv[2] !== "find") {
  let bad = 0; const E = Fair.golf.OFF, tot = [0, 0, 0, 0];
  HOLES.forEach((l, lv) => l.forEach(co => {
    const miss = co.sol.filter(([a, k]) => !inn(co, a, k)).length, dir = straight(co); let easy = 0; for (let k = 10; k <= 100; k += 10) if (inn(co, dir, k)) easy++; const won = [0, 0, 0, 0], N = 400;
    for (let i = 0; i < N; i++) { const sk = .6 + Math.random() * .9; let s = 0; for (; s < 3; s++) { const [a, k] = co.sol[Math.floor(Math.random() * co.sol.length)], r = () => Math.random() + Math.random() - 1; if (inn(co, Math.round(a + r() * 12 * sk * E[s]), clamp(Math.round(k + r() * 14 * sk * E[s])))) break; } won[s]++; tot[s]++; }
    if (miss || easy > 1) bad++; console.log(lv, co.name.padEnd(20), miss ? `BAD: ${miss} of its answers miss` : "ok", `straight in: ${easy}/10`, "pretend players in after 1, 2, 3 shots or never:", won.map(v => Math.round(v / N * 100) + "%").join(" "));
  })); const n = tot.reduce((a, b) => a + b); console.log("a pretend player's usual score:", ((tot[0] * 5 + tot[1] * 3 + tot[2] * 2) / n * 3).toFixed(1), bad ? `${bad} BAD` : "all ok"); process.exit(bad ? 1 : 0);
}
const KIND = +process.argv[3] || 0, r = (a, b) => a + Math.random() * (b - a), PIC = ["pink", "green", "blue", "band", "ring"], T0 = Date.now(), out = [];
while (Date.now() - T0 < 60000 && out.length < 8) {
  const n = KIND + 1, co = { tee: [70, Math.round(r(110, 390))], hole: [Math.round(r(840, 890)), Math.round(r(90, 410))], p: [] };
  for (let i = 0; i < n; i++) { const size = Math.round(r(38, 70)), moon = KIND === 2 && i === 2, hole = KIND > 0 && i === n - 1 && !moon && Math.random() < .4; co.p.push([Math.round(r(260, 720)), Math.round(r(90, 410)), moon ? 24 : hole ? 26 : size, moon ? 4 : hole ? 22 : +(size * r(.17, .26)).toFixed(1), moon ? "moon" : hole ? "hole" : PIC[Math.floor(r(0, 5))], ...(moon ? [Math.round(r(60, 90)), +(r(1.2, 2) * (Math.random() < .5 ? 1 : -1)).toFixed(1)] : [])]); }
  const clash = co.p.some((p, i) => { const o = p[5] || 0; return p[1] - p[2] - o < 25 || p[1] + p[2] + o > 475 || co.p.slice(0, i).some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < p[2] + q[2] + o + (q[5] || 0) + 60) || Math.hypot(p[0] - co.hole[0], p[1] - co.hole[1]) < p[2] + 120; }); if (clash) continue;
  const dir = straight(co); let easy = 0; for (let k = 10; k <= 100; k += 10) if (inn(co, dir, k)) easy++; if (easy > (KIND ? 0 : 1)) continue;
  let hit = 0, tot = 0; const good = []; for (let a = -140; a <= 140; a += 4) for (let k = 10; k <= 100; k += 10) { tot++; if (!inn(co, a, k)) continue; hit++; let w = 0; for (const da of [-6, -3, 3, 6]) for (const dk of [-5, 5]) if (inn(co, a + da, k + dk)) w++; good.push([w, a, k]); }
  const pc = hit / tot * 100; if (pc < [6, 4.5, 3.5][KIND] || pc > 15) continue; good.sort((x, y) => y[0] - x[0]); if (good[0][0] < [6, 5, 4][KIND]) continue; // room for error
  co.sol = []; for (const [w, a, k] of good) if (w >= 3 && co.sol.length < 3 && co.sol.every(q => Math.abs(q[0] - a) > 16)) co.sol.push([a, k]); if (co.sol.length < 2 && KIND < 2) continue; out.push(co); console.log(pc.toFixed(1) + "% of shots go in", JSON.stringify(co));
}
