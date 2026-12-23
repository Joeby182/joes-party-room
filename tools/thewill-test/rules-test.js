// node rules-test.js: checks that secrets never get into what the TVs are sent, that nonsense from a phone is ignored, and that
// a night always gets to the end while people come and go. No browser needed.
const { WillRules: R } = require("../../games/thewill/rules.js"), assert = require("assert");
const fake = ["hand", "bluff", "nerve"].map((kind, i) => ({ id: "m" + i, kind, begin: k => ({ s: Array.from({ length: k.n }, () => Math.floor(k.rnd() * 100)), t: 0 }), tick: (M, ms) => { M.t += ms; }, over: M => M.t > 800, act: () => false, scores: M => M.s }));
const make = (n, len, on, say) => { const G = R.create({ minis: fake, say, S: { players: [], k: 0 } }); G.S.players = Array.from({ length: n }, (_, i) => Object.assign(G.newPlayer((i < on ? "p" : "bot-") + i, "P" + i, R.PEOPLE[i]), {})); G.start(len); return G; };

// 1. Two nights that differ only in their secrets must look the same from outside, at every step until dawn.
const HIDE = ["cash", "secret", "deck", "dirt", "clues", "wish", "offer", "notes", "haunt", "guess", "killer", "planted", "fake", "sc", "letters", "reach", "kill", "ch", "out", "from", "v"];
let looks = 0;
for (let t = 0; t < 60; t++) {
  const n = 4 + t % 5, sent = [], G = make(n, ["short", "normal", "long"][t % 3], 0, (w, d) => sent.push([w, d]));
  for (let i = 0; i < 1e5 && G.S.screen === "game"; i++) {
    G.tick(300); if (G.S.votes) break; looks++;
    const a = JSON.stringify(G.pub()), keep = JSON.stringify(G.S), S = G.S;
    // Scramble everything secret, then look again.
    S.killer = S.players[(S.players.findIndex(p => p.id === S.killer) + 1) % n].id; S.players.forEach(p => { p.cash += 1234; p.secret = 99; p.dirt = [{ who: "x", s: 1 }]; p.clues = []; p.wish = p.offer[2]; p.notes = []; p.haunt = "zz"; p.guess = "zz"; p.heir = [{ id: 1, of: 1, v: 1 }]; Object.keys(p.st).forEach(k => { if (typeof p.st[k] === "number") p.st[k] += 5; }); }); S.planted = "zz"; S.h = Object.assign({}, S.h, { kill: "zz", reach: [], sc: {}, fake: "q" }); S.plan.forEach(o => Object.values(o).forEach(z => { if (z.kind === "heir") { z.id = 3; z.v = 77; } if (z.kind === "clue") z.clue = { id: "zz", names: [] }; }));
    assert.equal(JSON.stringify(G.pub()), a, "a secret shows in " + S.phase); G.S = JSON.parse(keep);
    if (["took", "lights"].includes(S.phase)) assert(!/snoop/.test(a));
  }
  const early = JSON.stringify(sent.filter(x => !["unmask", "read", "final", "award"].includes(x[0]))); assert(!/killer|snoop|share/.test(early.replace(/"by":"\w+"/g, "")), "say() gave something away"); const took = sent.filter(x => x[0] === "took"); took.forEach(x => x[1].out.forEach(o => assert(!("v" in o.z) && !("clue" in o.z), "say(took) carries hidden prize details")));
}
console.log("secrets stay secret:", looks, "looks");

// 2. People tapping anything at all, leaving, coming back and pausing.
const any = a => a[Math.floor(Math.random() * a.length)]; let taps = 0, took = 0;
for (let t = 0; t < 150; t++) {
  const n = 4 + t % 5, G = make(n, any(["short", "normal", "long"]), n), ids = G.S.players.map(p => p.id); let k = -1, still = 0;
  for (let i = 0; i < 2e5 && G.S.screen === "game"; i++) {
    G.tick(250); if (G.S.k === k) still += 250; else { k = G.S.k; still = 0; } assert(still < 200000, "stuck in " + G.S.phase);
    if (Math.random() < .5) { taps++; const m = { k: Math.random() < .95 ? G.S.k : G.S.k - 1, a: any(["x", "x", "x", "give", "cross", "breath"]), v: any([0, 1, 2, "share", "steal", "snoop", "pay", "no", "name", "send", "plant", "none", ...R.PLACES, null, {}, -5, 1e9]), who: any([...ids, "nobody", null, "__proto__"]), to: any(ids), n: any([500, -500, "1e5", 2000]), clue: any([undefined, "zz"]) }; if (G.act(any(ids.concat("stranger")), m)) took++; }
    if (Math.random() < .002) { const p = any(G.S.players); p.on = !p.on; } if (Math.random() < .001) G.S = JSON.parse(JSON.stringify(G.S));
    G.S.players.forEach(p => { assert(p.cash >= 0 && Number.isFinite(p.cash), "money went wrong"); assert(p.seals >= 0); }); ids.forEach(id => { if (i % 40 === 0) JSON.stringify(G.priv(id)); });
  }
  assert.equal(G.S.screen, "final"); assert(G.S.winners.length);
  if (G.S.seen.length) assert(!G.S.seen.some(x => x.who === G.S.killer), "the killer was attacked");
}
console.log("whole nights with people tapping anything:", taps, "taps,", took, "counted");
// 3. A real clue always names the killer; the most anybody's secrets can take up on the wire.
let clues = 0, big = 0; for (let t = 0; t < 200; t++) { const G = make(4 + t % 5, "long", 0); while (G.S.screen === "game") { G.tick(400); if (t < 20) G.S.players.forEach(p => { big = Math.max(big, JSON.stringify(G.priv(p.id)).length); }); } let bad = 0; const all = {}; G.S.players.forEach(p => p.clues.forEach(c => { all[c.id] = c; })); Object.values(all).forEach(c => { clues++; if (!c.names.includes(G.S.killer)) bad++; }); assert(bad <= 1, "more than one false clue"); }
console.log("clues checked:", clues, " biggest set of secrets:", big, "characters");
