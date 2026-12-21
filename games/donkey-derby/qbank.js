/* Quiz Night shared question bank.
   Base questions live in questions.json (shipped with the site).
   Joe's changes live in this artifact's database:
     edits/<id>  a full replacement question, a new custom question, or {del:true}
     flags/<id>  a question flagged from a game {reason, at, q}
     meta/used   {ids:[...]} questions already asked, so they don't repeat until the bank is used up
   If the database can't be reached, games still work and remember used questions on this device only. */
(function () {
  const LS_USED = "quiznight-used-v1", LS_FLAGS = "quiznight-flags-v1";
  const AGE = { k: "Kids", f: "Family", a: "Adults" };
  const DIFF = { 1: "Easy", 2: "Medium", 3: "Hard" };
  // questions.json sits next to this file, so quizzes in other folders can share it.
  const QUESTIONS = new URL("questions.json", document.currentScript ? document.currentScript.src : location.href);
  let base = [], edits = {}, flags = {}, used = new Set(), db = null, online = false, ready = null;

  const ls = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }
  };
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error("timeout")), ms))]);

  async function connect() {
    try {
      db = await withTimeout(window.claude?.use?.("db") ?? Promise.resolve(null), 12000);
    } catch (_) { db = null; }
    if (!db) return false;
    try {
      const [e, f, u] = await withTimeout(Promise.all([
        db.collection("edits").limit(1000).get(),
        db.collection("flags").limit(1000).get(),
        db.doc("meta/used").get()
      ]), 12000);
      let es = e.docs;
      // page through edits if there are more than 1000
      if (es.length === 1000) {
        try { const more = await db.collection("edits").orderBy("at", "desc").limit(1000).get(); es = es.concat(more.docs); } catch (_) {}
      }
      es.forEach(d => { edits[d.id] = { ...d.data() }; });
      f.docs.forEach(d => { flags[d.id] = { ...d.data() }; });
      if (u.exists) (u.data().ids || []).forEach(id => used.add(id));
      return true;
    } catch (_) { db = null; return false; }
  }

  function load() {
    if (ready) return ready;
    ready = (async () => {
      const res = await fetch(QUESTIONS);
      base = await res.json();
      online = await connect();
      if (!online) {
        ls.get(LS_USED, []).forEach(id => used.add(id));
        flags = ls.get(LS_FLAGS, {});
      }
      return api;
    })();
    return ready;
  }

  /* All live questions: base with edits applied, deleted removed, custom added. */
  function all() {
    const out = [];
    for (const b of base) {
      const e = edits[b.id];
      if (e?.del) continue;
      out.push(e ? { ...b, ...e, id: b.id, edited: true } : b);
    }
    for (const id in edits) {
      const e = edits[id];
      if (e.custom && !e.del) out.push({ ...e, id, custom: true });
    }
    return out;
  }

  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* filter: {ages:["k","f"], diffs:[1,2], cats:[...], skipFlagged:true}
     Returns n questions, preferring unused ones; if the pool runs out, it starts the cycle again for that pool. */
  function pick(n, filter = {}) {
    let pool = all().filter(q =>
      (!filter.ages || filter.ages.includes(q.a)) &&
      (!filter.diffs || filter.diffs.includes(q.d)) &&
      (!filter.cats || filter.cats.includes(q.c)) &&
      (filter.skipFlagged === false || !flags[q.id]) &&
      (!filter.exclude || !filter.exclude.includes(q.id)));
    let fresh = pool.filter(q => !used.has(q.id));
    if (fresh.length < n) {
      // this pool is used up: forget its used marks so it cycles round again
      pool.forEach(q => used.delete(q.id));
      fresh = pool.slice();
      saveUsed();
    }
    return shuffle(fresh).slice(0, n);
  }

  /* Multiple-choice options for a question, shuffled, with the index of the answer. */
  function options(q) {
    const opts = shuffle([q.ans, ...q.w.slice(0, 3)]);
    return { opts, correct: opts.indexOf(q.ans) };
  }

  let usedTimer = null, usedSaving = false, usedDirty = false;
  function saveUsed() {
    ls.set(LS_USED, [...used]);
    if (!db) return;
    usedDirty = true;
    clearTimeout(usedTimer);
    usedTimer = setTimeout(flushUsed, 1500);
  }
  async function flushUsed() {
    if (!db || usedSaving || !usedDirty) return;
    usedSaving = true; usedDirty = false;
    try { await db.doc("meta/used").set({ ids: [...used], at: Date.now() }); } catch (_) {}
    usedSaving = false;
    if (usedDirty) flushUsed();
  }
  function markUsed(id) { if (!used.has(id)) { used.add(id); saveUsed(); } }
  function resetUsed() { used.clear(); saveUsed(); }

  async function flag(id, reason = "") {
    const q = all().find(x => x.id === id);
    flags[id] = { reason, at: Date.now(), q: q ? q.q : "" };
    if (db) { try { await db.doc("flags/" + id).set(flags[id]); return true; } catch (_) {} }
    ls.set(LS_FLAGS, flags); return !!db;
  }
  async function unflag(id) {
    delete flags[id];
    if (db) { try { await db.doc("flags/" + id).delete(); } catch (_) {} }
    else ls.set(LS_FLAGS, flags);
  }

  function clean(q) {
    return {
      q: String(q.q).trim(), ans: String(q.ans).trim(),
      w: q.w.map(s => String(s).trim()).slice(0, 3),
      c: String(q.c).trim() || "General Knowledge",
      d: [1, 2, 3].includes(+q.d) ? +q.d : 2,
      a: AGE[q.a] ? q.a : "f",
      at: Date.now()
    };
  }
  async function save(q) {
    if (!db) throw new Error("offline");
    const isBase = base.some(b => b.id === q.id);
    const id = q.id || ("c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
    const body = clean(q);
    if (!isBase) body.custom = true;
    await db.doc("edits/" + id).set(body);
    edits[id] = body;
    return id;
  }
  async function remove(id) {
    if (!db) throw new Error("offline");
    const isBase = base.some(b => b.id === id);
    if (isBase) { const body = { del: true, at: Date.now() }; await db.doc("edits/" + id).set(body); edits[id] = body; }
    else { await db.doc("edits/" + id).delete(); delete edits[id]; }
    if (flags[id]) await unflag(id);
  }
  async function restore(id) {
    if (!db) throw new Error("offline");
    await db.doc("edits/" + id).delete(); delete edits[id];
  }
  const original = id => base.find(b => b.id === id) || null;
  const deleted = () => base.filter(b => edits[b.id]?.del);
  const categories = () => [...new Set(all().map(q => q.c))].sort();

  const api = {
    load, all, pick, options, markUsed, resetUsed, flag, unflag, save, remove, restore, original, deleted, categories,
    get online() { return online; }, get flags() { return flags; }, get used() { return used; },
    AGE, DIFF
  };
  window.QBank = api;
})();
