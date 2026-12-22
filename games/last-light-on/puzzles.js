/* Reads puzzles.txt, picks the puzzles for a game and marks typed answers. Used and flagged puzzles
   are remembered on this device, so a puzzle doesn't come back until its whole level has been used. */
window.LightPuzzles = (function () {
  const LEVELS = [90, 80, 70, 60, 50, 40, 30, 20, 15, 10, 5, 1], KEY = "light.used", FLAG = "light.flagged";
  const get = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (_) { return []; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const hash = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
  let all = [];
  function parse(txt) {
    const out = []; let l = 0;
    for (const block of txt.replace(/\r/g, "").split(/\n\s*\n/)) {
      let p = null;
      for (const line of block.split("\n")) {
        if (line.startsWith("## ")) { l = +line.slice(3); continue; }
        const v = line.slice(2).trim();
        if (line.startsWith("Q:")) p = { l, q: v, id: "", pic: "", kind: "", o: [], a: "", ok: null, w: "" };
        if (!p) continue;
        if (line.startsWith("P:")) p.pic = v; else if (line.startsWith("T:")) p.kind = v; else if (line.startsWith("W:")) p.w = v;
        else if (line.startsWith("* ")) { p.a = v; p.o.push(v); } else if (line.startsWith("- ")) p.o.push(v);
        else if (line.startsWith("= ")) { p.ok = v.split("|").map(s => s.trim()); p.a = p.ok[0]; }
      }
      if (p) { p.id = hash(p.q + p.pic); out.push(p); } // the picture too, as some puzzles share their wording
    }
    return out;
  }
  const load = () => all.length ? Promise.resolve(all) : fetch("puzzles.txt", { cache: "no-cache" }).then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => all = parse(t));
  // One puzzle for a level: not used before if possible, and a different kind from the others in this game.
  // typed: only puzzles with a typed answer.
  function pick(level, kinds, not, typed) {
    const flagged = get(FLAG), list = all.filter(p => p.l === level && (!typed || p.ok) && !flagged.includes(p.id) && !not.includes(p.id)); let used = get(KEY);
    let free = list.filter(p => !used.includes(p.id));
    if (!free.length) { const ids = list.map(p => p.id); put(KEY, used.filter(u => !ids.includes(u))); free = list; }
    const fresh = free.filter(p => !kinds.includes(p.kind)), pool = fresh.length ? fresh : free.length ? free : all.filter(p => p.l === level);
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const markUsed = id => put(KEY, get(KEY).filter(u => u !== id).concat(id)), flag = id => put(FLAG, get(FLAG).concat(id));
  // Numbers, rows, boxes and places go in their natural order. Everything else is shuffled.
  const ORDER = ["Left", "Middle", "Right"];
  function options(p) {
    const n = p.o.map(o => { const i = ORDER.indexOf(o), m = /^(?:Row ([A-D])|(?:Box|Day|After|£)?\s*([\d.]+))/.exec(o); return i >= 0 ? i : !m ? NaN : m[1] ? m[1].charCodeAt(0) : /p$/.test(o) ? m[2] / 100 : +m[2]; });
    const idx = p.o.map((_, i) => i), sums = p.o.some(o => /[+=]/.test(o));
    if (!sums && !n.some(isNaN)) return idx.sort((a, b) => n[a] - n[b]).map(i => p.o[i]);
    const last = o => /^(It |There's no way)/.test(o) ? 1 : 0; // "It can't be done" reads best at the end
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    return idx.map(i => p.o[i]).sort((a, b) => last(a) - last(b));
  }
  const clean = s => String(s).toLowerCase().replace(/^\s*(the|an?|its|it's)\s+(?=\S)/, "").replace(/[^a-z0-9]/g, "");
  function near(a, b) { // the same but for one slip: a wrong, missing, extra or swapped letter
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    const x = a.slice(i), y = b.slice(i);
    return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  }
  function check(p, typed) { const t = clean(typed); return !!t && p.ok.some(o => { const c = clean(o); return t === c || (c.length > 4 && !/\d/.test(c) && near(t, c)); }); }
  return { LEVELS, load, pick, markUsed, flag, options, check, parse, get all() { return all; } };
})();
