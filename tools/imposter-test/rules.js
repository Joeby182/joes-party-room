// node rules.js : Find the Imposter's rules by themselves.
const R = require("../../games/find-the-imposter/rules.js"), T = require("../../games/find-the-imposter/topics.js"), fs = require("fs"), path = require("path"), assert = require("assert");
const seats = (n, off = []) => Array.from({ length: n }, (_, i) => ({ k: i + 1, on: !off.includes(i + 1) }));
let n = 0; const test = (what, f) => { f(); n++; console.log("ok  ", what); };
const word = o => R.points({ ks: [1, 2, 3, 4], imp: 1, out: null, guess: null, word: "Fish", votes: {}, first: {}, revote: false, cands: [1, 2, 3, 4], ...o }).pts;

test("everyone starts exactly once a round, moving on by one, from any seat", () => {
  for (let size = 3; size <= 12; size++) for (let first = 0; first < size; first++) { const p = seats(size), got = []; let seat = first, k; while ((k = R.starter(p, seat, got)) !== null) { got.push(k); seat = k % size; }
    assert.deepEqual(got, p.map((_, i) => (first + i) % size + 1)); }
});
test("somebody whose phone is off is missed out, and gets their go if they come back in time", () => {
  assert.equal(R.starter(seats(4, [2]), 1, [1]), 3); assert.equal(R.starter(seats(4), 0, [4, 1, 3]), 2); assert.equal(R.starter(seats(4, [2]), 0, [1, 3, 4]), null); });
test("the speaking order goes round from the starter", () => { assert.deepEqual(R.order(seats(5), 4), [4, 5, 1, 2, 3]); assert.deepEqual(R.order(seats(5, [1]), 4), [4, 5, 2, 3]); });
test("the vote: a winner, a tie, and nobody voting", () => { assert.deepEqual(R.count({ 1: 2, 2: 1, 3: 2 }, [1, 2, 3]).top, [2]); assert.deepEqual(R.count({ 1: 2, 2: 1 }, [1, 2, 3]).top.sort(), [1, 2]); assert.deepEqual(R.count({}, [1, 2]).top, []); });
test("caught, no guess: 1 to everyone else, 1 more for each vote for the imposter", () => assert.deepEqual(word({ out: 1, votes: { 1: 2, 2: 1, 3: 1, 4: 2 } }), { 1: 0, 2: 2, 3: 2, 4: 1 }));
test("caught, right guess: 1 to the imposter too", () => assert.deepEqual(word({ out: 1, guess: "Fish", votes: { 2: 1, 3: 1, 4: 1 } }), { 1: 1, 2: 2, 3: 2, 4: 2 }));
test("not caught: 2 to the imposter, and 1 to anyone who voted for them", () => assert.deepEqual(word({ out: 2, guess: "Chips", votes: { 1: 2, 3: 2, 4: 1 } }), { 1: 2, 2: 0, 3: 0, 4: 1 }));
test("not caught and right: 3 to the imposter", () => assert.equal(word({ out: 2, guess: "Fish" })[1], 3));
test("two ties: the imposter escapes", () => assert.equal(word({ out: null, revote: true })[1], 2));
test("after a tie the second vote counts, if the imposter was in it", () => assert.deepEqual(word({ out: 2, revote: true, cands: [1, 2], first: { 3: 1, 4: 2 }, votes: { 3: 2, 4: 1 } }), { 1: 2, 2: 0, 3: 0, 4: 1 }));
test("if the imposter wasn't in the second vote, the first one counts", () => assert.deepEqual(word({ out: 2, revote: true, cands: [2, 3], first: { 4: 1 }, votes: { 4: 2 } }), { 1: 2, 2: 0, 3: 0, 4: 1 }));

const list = T.parse(fs.readFileSync(path.join(__dirname, "../../games/find-the-imposter/topics.txt"), "utf8"));
test("three topics from three groups, none offered twice in a game of 24 words", () => { for (let g = 0; g < 200; g++) { const seen = []; for (let i = 0; i < 24; i++) { const o = T.offer(list, [], seen.slice(-30)), gr = new Set(o.map(x => list.find(t => t.name === x).group)); assert.equal(o.length, 3); assert.equal(gr.size, 3); o.forEach(x => assert(!seen.slice(-30).includes(x))); seen.push(...o); } } });
test("still three topics when this TV has played nearly all of them", () => { for (let g = 0; g < 500; g++) assert.equal(new Set(T.offer(list, list.slice(0, 70).map(t => t.name), list.slice(20, 50).map(t => t.name))).size, 3); });
test("sixteen different words, with the secret one among them", () => list.forEach(t => { for (let i = 0; i < 40; i++) { const d = T.deal(t, []); assert.equal(new Set(d.words).size, 16); assert(d.words.includes(d.word)); } }));
test("the dice code points at the word, and every square comes up about as often", () => { const w = [..."abcdefghijklmnop"]; assert.equal(R.square(w, "a"), "A1"); assert.equal(R.square(w, "b"), "B1"); assert.equal(R.square(w, "e"), "A2"); assert.equal(R.square(w, "p"), "D4");
  const seen = {}; for (let i = 0; i < 16000; i++) { const d = T.deal(list[i % list.length], []), c = R.square(d.words, d.word); seen[c] = (seen[c] || 0) + 1; } assert.equal(Object.keys(seen).length, 16); Object.values(seen).forEach(v => assert(v > 800 && v < 1200, v)); });
console.log(n + " checks, all good");
