/* Works out which typed answers are the same thing, for Great Minds.
     MindMatch.load()           fetches same-words.txt and real-words.txt (the game still works without them)
     MindMatch.group(answers)   answers: [{ k, text }] -> [{ label, ks: [k...], forms: [{ label, ks }] }], most popular first
                                forms are the different ways it was put, so the captain can pull a wrong match apart
   Three steps: tidy each answer up (capitals, "the", plurals, "&"), swap in words from same-words.txt
   (telly = tv), then forgive small spelling slips. Two answers that are both real words are never
   treated as a slip of each other, so horse and house stay apart. */
window.MindMatch = (function () {
  const LEAD = new Set("the a an my your some our his her their going go to having have getting get lots of".split(" "));
  const JOIN = new Set(["and", "n"]);
  const ODD = { men: "man", women: "woman", children: "child", kids: "kid", feet: "foot", teeth: "tooth", mice: "mouse", geese: "goose", people: "person", knives: "knife", wives: "wife", lives: "life", leaves: "leaf", loaves: "loaf", wolves: "wolf", shelves: "shelf", scarves: "scarf", calves: "calf", halves: "half", shoes: "shoe", toes: "toe", ties: "tie", pies: "pie", movies: "movie", cookies: "cookie", smoothies: "smoothie", hoodies: "hoodie", brownies: "brownie", selfies: "selfie", onesies: "onesie", wellies: "welly", gas: "gas", buses: "bus" };
  const NUM = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");
  let same = new Map(), real = new Set();

  function single(w) {
    if (ODD.hasOwnProperty(w)) return ODD[w];
    if (w.length < 4 || /(ss|us|is)$/.test(w)) return w;
    if (/ies$/.test(w)) return w.slice(0, -3) + "y";
    if (/(x|z|ch|sh|ss|o)es$/.test(w)) return w.slice(0, -2);
    return /s$/.test(w) ? w.slice(0, -1) : w;
  }
  // "The Fish & Chips!" -> ["fish", "chip"]
  function words(text) {
    let w = String(text).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/['’`´]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ").filter(Boolean);
    w = w.map(x => /^\d+$/.test(x) && NUM[+x] ? NUM[+x] : x);
    const kept = w.filter((x, i) => !(JOIN.has(x) && i > 0 && i < w.length - 1));
    let i = 0; while (i < kept.length - 1 && LEAD.has(kept[i])) i++;
    return kept.slice(i).map(single);
  }

  // Small typing slips: one wrong, missing or extra letter, or two swapped. Two slips in a long word.
  function slips(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return 9;
    let p2 = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const c = [i];
      for (let j = 1; j <= b.length; j++) {
        const x = a[i - 1] === b[j - 1] ? 0 : 1;
        c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + x);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
      }
      p2 = p; p = c;
    }
    return p[b.length];
  }
  const swapped = (a, b) => a.length === b.length && a !== b && [...a].sort().join("") === [...b].sort().join("");
  function nearWord(a, b) {
    if (a === b) return true;
    if (/\d/.test(a + b)) return false;
    const n = Math.max(a.length, b.length), max = n >= 9 ? 2 : 1, once = s => s.replace(/(.)\1/g, "$1");
    if (n >= 5 && once(a) === once(b)) return true; // girrafe, tommorow
    if (n < 4 || slips(a, b, max) > max) return false;
    if (n === 4 && !swapped(a, b)) return false;
    if (n <= 6 && a[0] !== b[0]) return false;
    return true;
  }
  const slipOf = (a, b) => a === b || (nearWord(a, b) && !(real.has(a) && real.has(b)));
  function near(ka, kb) {
    const a = ka.split(" "), b = kb.split(" "), ja = a.join(""), jb = b.join("");
    if (ja === jb) return true;                                                                   // icecream, ice cream
    if (a.length === b.length) return a.every((w, i) => slipOf(w, b[i])) || (a.length > 1 && a.slice().sort().join() === b.slice().sort().join()); // onion and cheese
    return Math.min(ja.length, jb.length) >= 8 && slips(ja, jb, 1) <= 1 && !/\d/.test(ja + jb);  // icecreem, ice cream
  }

  // An answer's key: its tidied words, or the first word on its line in same-words.txt, slips included (tely = tv).
  function keyOf(text) {
    const w = words(text), k = w.join(" "), hit = (same.get(w.join("")) || {}).key;
    if (hit || k.length < 5) return hit || k;
    for (const [, v] of same) if (v.words.length === w.length && w.every((x, i) => slipOf(x, v.words[i]))) return v.key;
    return k;
  }

  const nice = s => String(s).replace(/\s+/g, " ").trim();
  function group(answers) {
    const by = new Map();
    answers.forEach(a => { const w = words(a.text).join(" "); if (!w) return; if (!by.has(w)) by.set(w, []); by.get(w).push(a); });
    // Start from the most popular spelling, so the slips join it and not each other.
    const good = w => w.split(" ").every(x => real.has(x)) ? 1 : 0;
    const out = [];
    [...by.keys()].sort((a, b) => by.get(b).length - by.get(a).length || good(b) - good(a)).forEach(w => {
      const list = by.get(w), key = keyOf(w), form = { label: common(list), ks: list.map(a => a.k) }, g = out.find(g => near(g.key, key));
      if (g) g.forms.push(form); else out.push({ key, forms: [form] });
    });
    return tidy(out.map(g => ({ forms: g.forms })));
  }
  // Fills in who is in each group and what to call it (its most popular spelling), most popular group first.
  function tidy(groups) {
    groups.forEach(g => { g.forms.sort((a, b) => b.ks.length - a.ks.length); g.label = g.forms[0].label; g.ks = g.forms.flatMap(f => f.ks); });
    return groups.sort((a, b) => b.ks.length - a.ks.length || a.label.localeCompare(b.label));
  }
  function common(list) {
    const n = {}; list.forEach(a => { const t = nice(a.text).toUpperCase(); n[t] = (n[t] || 0) + 1; });
    return Object.keys(n).sort((a, b) => n[b] - n[a])[0];
  }

  const lines = t => t.split(/\r?\n/).map(l => l.trim()).filter(l => l && l[0] !== "#");
  function learn(sameTxt, realTxt) {
    if (realTxt) real = new Set(lines(realTxt).join(" ").split(/\s+/).map(single));
    if (sameTxt) { same = new Map(); lines(sameTxt).forEach(l => { const p = l.split("=").map(x => words(x)); p.forEach(w => { if (w.length) same.set(w.join(""), { key: p[0].join(" "), words: w }); }); }); }
  }
  let loading = null;
  function load() {
    const get = f => fetch(f, { cache: "no-cache" }).then(r => r.ok ? r.text() : "").catch(() => "");
    return loading || (loading = Promise.all([get("same-words.txt"), get("real-words.txt")]).then(([a, b]) => learn(a, b)));
  }
  return { load, learn, group, tidy, keyOf, nearWord, single };
})();
