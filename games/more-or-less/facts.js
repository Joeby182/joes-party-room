/* The More or Less facts: reading facts.txt, writing numbers out, and choosing what comes next.
   Used by the TV page and by tools/more-or-less-pics.js. */
(function (root) {
  // Each subject has its own colour, which fills that half of the TV and the phone screen.
  const COLOURS = {
    "Football and stadiums": "#12824a", "Sport": "#d8401c", "Animals": "#b0560a", "Places and people": "#0b77b3", "Buildings and landmarks": "#6a3bcb",
    "Out and about": "#0b7f72", "Telly": "#cf2468", "Films": "#8427b8", "Music": "#b3259f", "Food and drink": "#cc4a08", "Toys and games": "#1c5ad6",
    "Books and stories": "#87552a", "History": "#a01f38", "Space": "#2a3399", "People and bodies": "#c33d52", "Everyday numbers": "#33658f"
  };
  // "🏟️" to "1f3df": the name of its file in pics/.
  const code = e => Array.from(e).map(c => c.codePointAt(0).toString(16)).join("-").replace(/-fe0f$/, "");

  function parse(txt) {
    const out = []; let cat = "";
    txt.split(/\r?\n/).forEach(line => {
      const h = /^## (.+)/.exec(line); if (h) { cat = h[1].trim(); return; }
      if (!/^[kfa] \|/.test(line)) return;
      const [lv, num, label, unit, pic, note] = line.split("|").map(s => s.trim());
      out.push({ id: label, lv, v: +num.replace("~", ""), about: num[0] === "~", label, unit: unit || "", pic: code(pic), note: note || "", cat, col: COLOURS[cat] || "#33658f" });
    });
    return out;
  }

  // The number as it rolls: every digit, with £ or $ in front.
  const front = f => "£$".includes(f.unit) ? f.unit : "";
  const digits = (f, v) => front(f) + (Number.isInteger(f.v) ? Math.round(v).toLocaleString("en-GB") : v.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  // Under it: what it's measured in, and big numbers in words.
  function under(f) {
    const big = [[1e12, "trillion"], [1e9, "billion"], [1e6, "million"]].find(b => f.v >= b[0]);
    const w = big ? front(f) + (+(f.v / big[0]).toPrecision(3)) + " " + big[1] : "";
    const rest = [w, front(f) ? "" : f.unit].filter(Boolean).join(" ");
    return !f.about ? rest : w ? "about " + rest : rest ? rest + ", roughly" : "roughly";
  }

  /* How hard each setting is. lo and hi are how many times bigger or smaller the next number is,
     from the first number to the last step: it starts with giveaways and closes in. */
  const LEVELS = {
    gentle: { label: "Gentle", sub: "Big gaps, good for kids", lv: "k", lo: [5, 1.8], hi: [3000, 20], steps: 18 },
    family: { label: "Family", sub: "Easy, then tricky", lv: "kf", lo: [3, 1.25], hi: [1000, 3], steps: 14 },
    fiendish: { label: "Fiendish", sub: "Close calls from the off", lv: "kfa", lo: [1.8, 1.15], hi: [60, 1.8], steps: 10 }
  };
  const NEVER_CLOSER = 1.15;
  // Big numbers are the surprising ones, so small ones turn up less often.
  const weight = f => f.v < 30 ? .12 : f.v < 100 ? .3 : f.v < 1000 ? .7 : 1;
  function any(a) {
    let r = Math.random() * a.reduce((t, f) => t + weight(f), 0);
    return a.find(f => (r -= weight(f)) < 0) || a[a.length - 1];
  }

  // n: which question this is. used: ids asked before on this TV. cats: subjects so far, newest last.
  function pick(all, level, a, n, used, cats) {
    const L = LEVELS[level], t = Math.min(1, (n - 1) / L.steps), at = r => r[0] * Math.pow(r[1] / r[0], t);
    const lo = Math.max(NEVER_CLOSER, at(L.lo)), last = cats.slice(-2);
    // Now and then the next number is a long way off, or the game would get stuck among small numbers.
    const hi = Math.random() < (a.v < 200 ? .6 : .25) ? Math.max(at(L.hi), 2000) : at(L.hi);
    const old = new Set(used), pool = all.filter(f => L.lv.includes(f.lv) && f.id !== a.id && f.v !== a.v);
    const gap = f => f.v > a.v ? f.v / a.v : a.v / f.v;
    // More or less is decided first, by the toss of a coin, so nobody can play the odds.
    const up = Math.random() < .5;
    const tries = [[lo, hi, 1, 1, 1], [lo, hi * 4, 1, 1, 1], [NEVER_CLOSER, hi * 4, 1, 1, 1], [lo, hi * 4, 1, 1, 0], [NEVER_CLOSER, Infinity, 1, 0, 0], [NEVER_CLOSER, Infinity, 0, 0, 0]];
    for (const [l, h, fresh, mix, coin] of tries) {
      const c = pool.filter(f => gap(f) >= l && gap(f) <= h && (!fresh || !old.has(f.id)) && (!mix || !last.includes(f.cat)) && (!coin || (f.v > a.v) === up));
      if (c.length > (coin ? 2 : 0)) return any(c);
    }
    return any(pool);
  }
  // The first number is a middling one, so it can go either way.
  function first(all, level, used) {
    const old = new Set(used), p = all.filter(f => LEVELS[level].lv.includes(f.lv) && f.v >= 200 && f.v <= 1e5), c = p.filter(f => !old.has(f.id));
    return any(c.length ? c : p);
  }

  const api = { parse, digits, under, pick, first, LEVELS, COLOURS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.MoreFacts = api;
})(this);
