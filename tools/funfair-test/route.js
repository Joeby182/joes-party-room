// node route.js : on every map, from every space, with every pair of booths, the trail the TV draws must follow the paths, end at an
// open booth and be exactly as long as the number of steps the phones are told.
const fs = require("fs"), path = require("path"), vm = require("vm"), D = path.join(__dirname, "../../games/funfair/"), R = require(D + "rules.js"), w = { window: {}, FairRules: R };
vm.runInNewContext(fs.readFileSync(D + "board-map.js", "utf8"), w); vm.runInNewContext(fs.readFileSync(D + "board-map-galaxy.js", "utf8"), w); vm.runInNewContext(fs.readFileSync(D + "board-route.js", "utf8"), w);
let n = 0, bad = 0; const no = (...a) => { if (bad++ < 10) console.log("WRONG", ...a); };
for (const [name, map] of [["funfair", w.window.FairMap], ["galaxy", w.window.GalaxyMap], ["rough", require("./rough-map.js")]]) {
  const N = map.nodes, T = w.window.FairTrail(map), dist = R.paths(map), booths = Object.keys(N).filter(i => N[i].booth);
  for (const a of booths) for (const b of booths) if (a < b) for (const at of Object.keys(N)) {
    const S = { booths: [a, b] }, G = R.create({ map, minis: [], S }), near = id => Math.min(dist(id, a), dist(id, b));
    const check = (l, want, first) => { n++; if (!l) return want < 999 && no(name, at, first, "no trail"); if (l.length - 1 !== want) no(name, at, first, l.length - 1, "drawn,", want, "told"); if (!S.booths.includes(l[l.length - 1]) || l.some((id, i) => i && !N[l[i - 1]].next.includes(id))) no(name, at, first, "wrong path", l.join(" ")); };
    check(T.route(at, S.booths), G.far(at)); if (N[at].next.length > 1) N[at].next.forEach(q => check(T.route(at, S.booths, q), 1 + near(q), q));
  }
}
console.log(`${n} routes checked, ${bad} wrong`); process.exit(bad ? 1 : 0);
