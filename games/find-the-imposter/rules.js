/* Find the Imposter: the rules, with no drawing in them. Players are known by k, their seat number.
   A round is everybody starting once. Within a round, each secret word is one "word". */
(function (root) {
  const MINP = 3, MAXP = 12;
  // Whose turn it is to start: the next seat along that hasn't started in this round. seat is where to look from.
  // null means everyone has, so the round is over.
  function starter(players, seat, started) {
    for (let i = 0; i < players.length; i++) { const p = players[(seat + i) % players.length]; if (p.on && !started.includes(p.k)) return p.k; }
    return null;
  }
  // Everyone who is here, going round from the starter.
  function order(players, k) { const i = players.findIndex(p => p.k === k); return players.slice(i).concat(players.slice(0, i)).filter(p => p.on || p.k === k).map(p => p.k); }
  // votes: { voter k: chosen k }. Most votes first. top is everyone sharing the most.
  function count(votes, cands) {
    const rows = cands.map(k => ({ k, by: Object.keys(votes).map(Number).filter(v => votes[v] === k) })).sort((a, b) => b.by.length - a.by.length), most = rows.length ? rows[0].by.length : 0;
    return { rows, top: most ? rows.filter(r => r.by.length === most).map(r => r.k) : [] };
  }
  /* The points for one word.
     Imposter not voted out: 2 to them. Voted out: 1 to everybody else. Either way the imposter gets 1 for guessing the word,
     and everyone who voted for the imposter gets 1. After a tie the second vote is the one that counts, unless the imposter
     wasn't in it, when there was no chance to pick them and the first vote stands. */
  function points({ ks, imp, out, guess, word, votes, first, revote, cands }) {
    const caught = out === imp, cast = revote && !cands.includes(imp) ? first : votes, pts = {};
    ks.forEach(k => { pts[k] = k === imp ? (caught ? 0 : 2) + (guess === word ? 1 : 0) : (caught ? 1 : 0) + (cast[k] === imp ? 1 : 0); });
    return { pts, spotted: ks.filter(k => k !== imp && cast[k] === imp) };
  }
  // Which square of the 4 by 4 a word is in: A to D across, 1 to 4 down. The two dice show it.
  const square = (words, word) => { const i = words.indexOf(word); return "ABCD"[i % 4] + (1 + (i >> 2)); };
  const api = { MINP, MAXP, starter, order, count, points, square };
  if (typeof module !== "undefined") module.exports = api; else root.ImposterRules = api;
})(typeof window === "undefined" ? {} : window);
