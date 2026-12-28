/* Reads topics.txt and picks from it. Used by the TV page and by tools/imposter-test/topics.js. */
(function (root) {
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function parse(text) {
    let group = ""; const out = [];
    text.split(/\r?\n/).forEach(l => {
      l = l.trim();
      if (l.startsWith("##")) { group = l.slice(2).trim(); return; }
      const i = l.indexOf(":"); if (!l || l[0] === "#" || i < 1) return;
      out.push({ name: l.slice(0, i).trim(), group, words: l.slice(i + 1).split(",").map(w => w.trim()).filter(Boolean) });
    });
    return out;
  }
  // Three topics from three different groups, ones this TV hasn't played yet if there are enough left.
  // avoid: topics played or offered in this game. Being offered three new ones each time matters more than anything else.
  function offer(list, used, avoid) {
    const pick = pool => { const seen = new Set(), l = []; for (const t of shuffle(pool)) if (!seen.has(t.group) && l.length < 3) { seen.add(t.group); l.push(t); } return l; };
    const fresh = list.filter(t => !avoid.includes(t.name)), got = pick(fresh.filter(t => !used.includes(t.name)));
    const add = pool => { for (const t of pick(pool)) if (got.length < 3 && !got.some(g => g.name === t.name || g.group === t.group)) got.push(t); };
    if (got.length < 3) add(fresh);
    if (got.length < 3) add(list);
    return got.map(t => t.name);
  }
  // Sixteen words from the topic, and which one is the secret. had: secrets already used from this topic on this TV.
  function deal(topic, had) {
    const words = shuffle(topic.words).slice(0, 16), fresh = words.filter(w => !(had || []).includes(w));
    return { words, word: shuffle(fresh.length ? fresh : words)[0] };
  }
  const api = { parse, offer, deal, shuffle };
  if (typeof module !== "undefined") module.exports = api; else root.ImposterTopics = api;
})(typeof window === "undefined" ? {} : window);
