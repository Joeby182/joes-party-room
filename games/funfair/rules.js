/* The board game's rules, with no drawing in them: game.js shows them on the TV, phone.js on the phones, and
 * tools/funfair-test/sim.js plays whole games with them in a second.
 *
 * The game is a list of phases on one clock. tick(ms) runs it, act(id, message) is something a player did, and
 * say(what, data) tells the TV that something happened, for sounds and animations. Everything that must survive a
 * refresh is in S. A pretend player, or a real one whose phone has gone, has their choices made by auto(). */
(function (root) {
"use strict";
const MAX = 6, PRICE = 15, START = 8, CASH = 20; // CASH: spare tokens that make a ticket at the very end
const LENGTHS = { short: { n: 5, name: "Quick go", mins: 15 }, standard: { n: 8, name: "Afternoon out", mins: 25 }, long: { n: 12, name: "All day pass", mins: 40 } };
// How long each phase lasts, in ms, unless something ends it sooner.
const T = { intro: 16000, order: 5200, round: 2600, turn: 30000, target: 20000, pickn: 20000, item: 3400, dice: 1700, step: 430, fork: 16000, ticket: 5200, fly: 3000, booth: 3400, slip: 2800, land: 2000, slide: 5200, wheel: 6800, stall: 24000, passing: 15000, bought: 2300,
  tent: 2600, event: 4300, versus: 20000, duel: 5200, mgpick: 5200, mghow: 30000, vote: 15000, mg: 90000, mgres: 7500, duelres: 6000, award: 5600, cash: 7000, laughs: 5500, laugh: 1900, end: 3000 }; // laugh: a bit longer for each person
// What a stall can sell. use: "roll" (before the dice), "target" (pick somebody), "trap" (left behind you), "keep" (works by itself).
const ITEMS = {
  sauce: { name: "Raspberry Rocket", pic: "sauce", price: 4, use: "roll", what: "Roll two dice this turn." },
  flake: { name: "Lucky Flake", pic: "flake", price: 6, use: "roll", what: "Pick your own number, 1 to 10." },
  balloon: { name: "Balloon Ride", pic: "balloon_red", price: 12, use: "roll", what: "Float straight to the ticket booth." },
  banana: { name: "Banana Skin", pic: "pz_banana", price: 3, use: "trap", what: "Leave it here. The next to step on it slips and loses 5 tokens." },
  mallet: { name: "Mighty Mallet", pic: "mallet", price: 4, use: "target", what: "Bonk someone. Their next roll is only 1 to 3." },
  hook: { name: "Cheeky Hook", pic: "hook", price: 6, use: "target", what: "Hook 6 tokens off another player." },
  cups: { name: "Magic Cups", pic: "cup_red", price: 8, use: "target", what: "Swap places with another player." },
  drum: { name: "Marching Band", pic: "drum", price: 5, use: "roll", what: "Everybody else pays you 2 tokens." },
  duck: { name: "Lucky Duck", pic: "bob_gold", price: 3, use: "keep", what: "Keeps the next bad thing off you, all by itself." },
};
const SPACES = {
  token: { name: "Tokens", what: "Win 3 tokens" }, bin: { name: "Litter bin", what: "Lose 3 tokens" }, helter: { name: "Helter-skelter", what: "Slide down to another part of the fair" }, wheel: { name: "Big wheel", what: "Swap places with somebody" },
  stall: { name: "Stall", what: "Buy an item" }, tent: { name: "Surprise tent", what: "Anything could happen" }, showdown: { name: "Showdown", what: "Challenge somebody" }, rocket: { name: "Rocket", what: "Win 3 tokens" },
};
const PRIZES = { 2: [8, 4], 3: [9, 5, 3], 4: [10, 6, 4, 2], 5: [10, 7, 5, 3, 2], 6: [10, 7, 5, 4, 3, 2] }, TEAM = 8; // TEAM: what each player gets when they all win one together
const AWARDS = [
  { id: "wins", name: "Champion of the Stalls", why: "won the most mini-games", unit: "win" }, { id: "earned", name: "Token Tycoon", why: "collected the most tokens", unit: "token" }, { id: "steps", name: "Happiest Feet", why: "walked the furthest", unit: "step" },
  { id: "bins", name: "Down in the Dumps", why: "landed on the most litter bins", unit: "bin" }, { id: "used", name: "Bag of Tricks", why: "used the most items", unit: "item" }, { id: "tents", name: "Curious Customer", why: "went in the most surprise tents", unit: "tent" },
];
// An easier game for little ones (p.easy): games played on your own phone run slower and score a bit extra, and there's a couple of tokens more for the ones played together.
const EASY = { pace: .8, more: 1.25, tokens: 2 };
// What the person who came last in a mini-game might get, to help them catch up.
const GIFTS = ["banana", "duck", "sauce", "mallet", "drum"];
// Funny awards at the very end: one each, just for fun. v: how much of it somebody did (the most wins, if it's at least min).
const times = n => n === 1 ? "once" : n === 2 ? "twice" : `${n} times`, avg = p => (p.st.pips || 0) / Math.max(1, p.st.rolls || 0);
const LAUGHS = [
  { name: "Mind Your Step", v: p => p.st.slips, min: 1, why: n => `slipped over ${times(n)}` },
  { name: "Everyone's Favourite Target", v: p => p.st.hits, min: 2, why: n => `got picked on ${times(n)}` },
  { name: "Proper Little Troublemaker", v: p => p.st.mean, min: 2, why: n => `picked on somebody ${times(n)}` },
  { name: "Brave Face", v: p => p.st.lasts, min: 2, why: n => `came last ${times(n)} and kept smiling` },
  { name: "Butterfingers", v: p => p.st.lost, min: 12, why: n => `lost ${n} tokens along the way` },
  { name: "Shopaholic", v: p => p.st.spent, min: 7, why: n => `spent ${n} tokens on bits and bobs` },
  { name: "Saving It for Later", v: p => p.items.length, min: 2, why: n => `still has ${n} items in their pocket` },
  { name: "Mystic Mog", v: p => p.st.guesses, min: 2, why: n => `guessed ${n} showdown winners` },
  { name: "Not to Be Messed With", v: p => p.st.duels, min: 1, why: n => n === 1 ? "won a showdown" : `won ${n} showdowns` },
  { name: "Picked the Wrong Fight", v: p => p.st.beaten, min: 1, why: n => n === 1 ? "lost a showdown" : `lost ${n} showdowns` },
  { name: "Tiny Steps", v: p => p.st.rolls > 3 ? 10 - avg(p) : 0, min: 5, why: (n, p) => `rolled ${avg(p).toFixed(1)} on average` },
  { name: "Big Roller", v: p => p.st.rolls > 3 ? avg(p) : 0, min: 6, why: n => `rolled ${n.toFixed(1)} on average` },
  { name: "No Rush, Love", v: p => p.st.goes > 3 ? p.st.waits / p.st.goes / 1000 : 0, min: 7, why: n => `took ${Math.round(n)} seconds to roll the dice` },
  { name: "Quick on the Draw", v: p => p.st.goes > 3 ? 30 - p.st.waits / p.st.goes / 1000 : 0, min: 26.5, why: n => `rolled the dice in ${(30 - n).toFixed(1)} seconds` },
], KIND = [["Life and Soul", "was a joy to have around"], ["Good Egg", "played fair all day long"], ["Best Dressed", "looked brilliant from start to finish"], ["Ray of Sunshine", "never stopped smiling"], ["Top Banana", "is simply lovely"], ["Dark Horse", "kept everybody guessing"]];
const isBot = id => String(id).startsWith("bot-");

// Steps along the arrows from one space to another, and the way there.
function paths(map) {
  const memo = {};
  return function dist(from, to) {
    let d = memo[to];
    if (!d) { d = memo[to] = { [to]: 0 }; const back = {}; Object.entries(map.nodes).forEach(([id, n]) => n.next.forEach(q => (back[q] = back[q] || []).push(id))); let ring = [to], k = 0; while (ring.length) { k++; const nx = []; ring.forEach(q => (back[q] || []).forEach(b => { if (d[b] == null) { d[b] = k; nx.push(b); } })); ring = nx; } }
    return d[from] == null ? 999 : d[from];
  };
}

function create({ map, minis, say = () => {}, rnd = Math.random, S = null, recent = [], demo = false }) {
  const N = map.nodes, dist = paths(map), booths = Object.keys(N).filter(id => N[id].booth);
  const pick = a => a[Math.floor(rnd() * a.length)], ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const G = { get S() { return S; }, set S(v) { S = v; }, dist };
  const by = id => S.players.find(p => p.id === id), cur = () => by(S.order[S.turn]), others = p => S.players.filter(q => q !== p), rich = () => S.players.slice().sort((a, b) => b.tickets - a.tickets || b.tokens - a.tokens);
  const auto = p => isBot(p.id) || !p.on, final = () => S.rounds - S.round < Math.ceil(S.rounds / 5), dbl = () => final() ? 2 : 1;
  // Two ticket booths are open at a time. far(from): steps to the nearer one.
  const near = from => S.booths.slice().sort((a, b) => dist(from, a) - dist(from, b))[0], far = from => dist(from, near(from));
  // From where somebody is standing. You buy a ticket as you arrive, so if they are already on a booth it means the next one.
  const ahead = from => 1 + Math.min(...N[from].next.map(far));
  Object.assign(G, { by, cur, auto, final, rich, near, far: ahead });

  function enter(phase, d = {}, ms) { S.k++; S.phase = phase; S.d = d; S.total = S.rem = ms || T[phase]; S.wait = 1200 + rnd() * 1500; say("phase", { phase }); }
  // Tokens in and out. A Lucky Duck keeps the bad things off.
  function gain(p, n, why) { n = Math.max(-p.tokens, n); p.tokens += n; if (n > 0) p.st.earned += n; else count(p, "lost", -n); if (n) say("tokens", { id: p.id, n, why }); return n; }
  function shield(p) { const i = p.items.indexOf("duck"); if (i < 0) return false; p.items.splice(i, 1); say("shield", { id: p.id }); return true; }
  const count = (p, k, n = 1) => { p.st[k] = (p.st[k] || 0) + n; }; // for the awards. A game saved by an older version may not have them all
  const place = (p, at) => { p.prev = p.at; p.at = at; };

  // The first two booths: not on the doorstep, and not next to each other.
  function opening() { const l = shuffle(booths.filter(b => dist(map.start, b) > 5)), a = l[0] || booths[0]; return [a, l.slice(1).sort((x, y) => Math.min(dist(a, y), dist(y, a)) - Math.min(dist(a, x), dist(x, a)))[0] || booths.find(b => b !== a)]; }

  /* ---------- starting ---------- */
  G.newPlayer = (id, name, char, col) => ({ id, name, char, col, on: true, tokens: START, tickets: 0, items: [], at: map.start, prev: null, dice: 0, slow: 0, half: 0, st: { wins: 0, earned: 0, steps: 0, bins: 0, used: 0, tents: 0 } });
  G.start = len => {
    const L = LENGTHS[len] || LENGTHS.standard; S.players = S.players.map(p => Object.assign(G.newPlayer(p.id, p.name, p.char, p.col), { on: p.on, easy: p.easy }));
    Object.assign(S, { screen: "game", len, round: 0, rounds: L.n, turn: 0, order: shuffle(S.players.map(p => p.id)), booths: opening(), traps: {}, played: [], mg: null, awards: [], winners: [], k: 0, paused: false });
    enter("intro");
  };
  G.join = p => { // someone turning up part-way through
    const t = S.players.map(q => q.tokens); p.tokens = Math.max(START, Math.round(t.reduce((a, b) => a + b, 0) / Math.max(1, t.length))); S.players.push(p); if (S.screen === "game") S.order.push(p.id);
  };
  G.leave = id => {
    const i = S.order.indexOf(id), was = S.order[S.turn] === id; S.players = S.players.filter(p => p.id !== id); if (i < 0) return; S.order.splice(i, 1); if (i < S.turn) S.turn--;
    if (S.players.length < 2) return finish();
    const g = S.mg, before = ["mgpick", "mghow"].includes(S.phase), mini = !(g && g.duel) && (before || ["mg", "mgres", "cash", "award", "laughs"].includes(S.phase)), carryOn = () => { if (S.turn >= S.order.length) miniTime(); else turn(); };
    if (g && g.duel) { if (![g.duel.a, g.duel.b].includes(id)) return void delete g.duel.backs[id]; S.mg = null; if (!was) S.turn++; return carryOn(); } // half of a showdown has gone, so there isn't one
    // Once a mini-game is going, the phones have already dealt out the seats, so a seat stays put and is played by the TV.
    if (g && S.phase !== "mg") g.who = g.who.filter(q => q !== id); if (g && before && !fits(def(), g.who.length)) return miniTime();
    if (was && !mini) carryOn();
  };

  /* ---------- turns ---------- */
  function nextRound() { S.round++; if (S.round > S.rounds) return cashIn(); S.turn = 0; enter("round", { double: final(), first: final() && S.rounds - (S.round - 1) >= Math.ceil(S.rounds / 5) }); }
  function nextTurn() { S.turn++; if (S.turn >= S.order.length) miniTime(); else turn(); }
  function turn() { const p = cur(); enter("turn", { dice: 1 + (p.dice ? 1 : 0) }); say("turn", { id: p.id }); }
  function roll(p, nums) {
    const d = S.d; let list = nums; if (!list) { list = [ri(1, p.slow ? 3 : 10)]; for (let i = 1; i < (d.dice || 1); i++) list.push(ri(1, 6)); }
    if (S.phase === "turn") { count(p, "rolls"); count(p, "pips", list[0]); if (!auto(p) && !d.used) { count(p, "goes"); count(p, "waits", S.total - S.rem); } }
    p.slow = 0; if (d.dice > 1) p.dice = 0; const n = list.reduce((a, b) => a + b, 0); enter("dice", { dice: list, n }); say("rolled", { id: p.id, dice: list, n });
  }
  function useItem(p, i) {
    const k = p.items[i], it = ITEMS[k]; if (!it || it.use === "keep" || (k === "sauce" && S.d.dice > 1)) return false; // two dice is the most you can roll
    p.items.splice(i, 1); p.st.used++; const dice = S.d.dice || 1;
    if (k === "sauce") { enter("item", { item: k, by: p.id, then: "turn", dice: 2 }, 2000); }
    else if (k === "flake") enter("pickn", {});
    else if (k === "balloon") { const to = near(p.at); S.go = 0; enter("item", { item: k, by: p.id, from: p.at, to, then: "booth" }, 3600); place(p, to); }
    else if (k === "drum") { let n = 0; others(p).forEach(q => { n -= gain(q, -2, "band"); }); gain(p, n, "band"); enter("item", { item: k, by: p.id, n, then: "turn", dice }); }
    else if (k === "banana") { S.traps[p.at] = p.id; enter("item", { item: k, by: p.id, then: "turn", dice }, 2000); }
    else enter("target", { item: k, dice });
    say("item", { id: p.id, item: k }); return true;
  }
  function hit(p, v) { // a mallet or a hook lands on somebody
    const k = S.d.item, dice = S.d.dice, safe = shield(v); count(p, "mean"); count(v, "hits"); let n = 0; const a = p.at, b = v.at; if (!safe) { if (k === "mallet") v.slow = 1; else if (k === "cups") { place(p, b); place(v, a); } else { n = -gain(v, -6, "hook"); gain(p, n, "hook"); } }
    enter("item", { item: k, by: p.id, on: v.id, safe, n, a, b, then: "turn", dice }, k === "cups" ? 3900 : 0); say("hit", { item: k, by: p.id, on: v.id, safe });
  }
  function walk(n) { S.go = n; advance(); }
  function advance() {
    const p = cur(); if (S.go <= 0) return land(p);
    const nx = N[p.at].next; if (nx.length > 1 && S.way == null) return enter("fork", { ways: nx.map(id => ({ id, d: 1 + far(id), a: Math.round((map.aim ? map.aim(p.at, id) : Math.atan2(N[id].y - N[p.at].y, N[id].x - N[p.at].x)) * 57.3), n: map.ways && map.ways[nx.indexOf(id)] })), left: S.go });
    const to = S.way && nx.includes(S.way) ? S.way : nx[0]; S.way = null; const from = p.at; place(p, to); p.st.steps++; S.go--; const fly = map.hop && map.hop(from, to) ? 1 : undefined; // by rocket
    enter("step", { from, to, left: S.go, fly }, fly && T.fly); say("step", { id: p.id, from, to, left: S.go, fly });
  }
  function arrive() {
    const p = cur(), t = S.traps[p.at];
    if (t && t !== p.id) { delete S.traps[p.at]; const safe = shield(p); say("slip", { id: p.id, safe }); if (!safe) { S.go = 0; count(p, "slips"); gain(p, -5, "banana"); return enter("slip", { by: t }); } }
    if (S.booths.includes(p.at)) { if (buyTicket(p)) return; }
    if (S.go > 0 && N[p.at].type === "stall" && passing(p)) return;
    advance();
  }
  // Stalls sell to anybody going past, if they've a pocket free and can afford something. A bot makes its mind up on the move, so nobody waits for it.
  const wares = () => shuffle(Object.keys(ITEMS)).slice(0, 3).sort((a, b) => ITEMS[a].price - ITEMS[b].price);
  function passing(p) {
    const goods = wares(); if (p.items.length >= 3 || p.tokens < ITEMS[goods[0]].price) return false;
    if (auto(p)) { const k = isBot(p.id) && rnd() < .5 && fancy(p, goods); if (k) buy(p, k, 1); return !!k; }
    enter("stall", { goods, pass: 1, left: S.go }, T.passing); say("passing", { id: p.id }); return true;
  }
  // What a pretend player would buy: never with the money for a ticket when a booth is near.
  const fancy = (p, goods) => pick(goods.filter(k => ITEMS[k].price <= p.tokens - (ahead(p.at) < 12 && p.tokens >= PRICE ? PRICE : 0)));
  const leaveStall = () => S.d.pass ? advance() : nextTurn();
  const priceFor = p => p.half ? Math.ceil(PRICE / 2) : PRICE; G.priceFor = priceFor;
  function buyTicket(p) {
    const cost = priceFor(p); if (p.tokens < cost) { say("short", { id: p.id, need: cost - p.tokens }); return false; }
    p.tokens -= cost; p.half = 0; p.tickets++; enter("ticket", { id: p.id, cost }); say("ticket", { id: p.id }); return true;
  }
  function moveBooth(from) { const free = booths.filter(b => !S.booths.includes(b)), good = free.filter(b => !cur() || dist(cur().at, b) > 5), to = pick(good.length ? good : free) || from; S.booths = S.booths.map(b => b === from ? to : b); enter("booth", { from, to }); say("booth", { from, to }); }
  function land(p) {
    const s = N[p.at], type = s.type; say("land", { id: p.id, type });
    if (type === "token" || type === "rocket") { enter("land", { type, n: gain(p, 3 * dbl(), "space") }); }
    else if (type === "bin") { p.st.bins++; if (shield(p)) enter("land", { type, safe: true, n: 0 }); else enter("land", { type, n: gain(p, -3 * dbl(), "bin") }); }
    else if (type === "helter") { const from = p.at, to = s.to; enter("slide", { from, to }); place(p, to); }
    else if (type === "wheel") { const o = others(p), v = o.length ? pick(o) : null; if (!v) return nextTurn(); enter("wheel", { with: v.id, a: p.at, b: v.at }); }
    else if (type === "stall") enter("stall", { goods: wares() });
    else if (type === "tent") { p.st.tents++; enter("tent"); }
    else if (type === "showdown") { const o = others(p); if (!o.length) return nextTurn(); if (o.length === 1) return duel(p, o[0]); enter("versus", {}); }
    else nextTurn();
  }

  /* ---------- the surprise tent ---------- */
  const steal = (p, l, n) => l.reduce((a, q) => a - gain(q, -n, "tent"), 0);
  const TENT = [
    { t: "You handed in a lost purse. Here's a reward!", pic: "ticket", go: p => gain(p, 6, "tent") },
    { t: "The fortune teller was right. You're in the money!", pic: "token", go: p => gain(p, 8, "tent") },
    { t: "A hole in your pocket! Your tokens are all over the grass.", pic: "token", bad: 1, go: p => gain(p, -5, "tent") },
    { t: "You bought everybody an ice cream. Lovely gesture!", pic: "cone", bad: 1, go: p => others(p).forEach(q => { gain(p, -2, "tent"); gain(q, 2, "tent"); }) },
    { t: "It's your birthday! Everybody gives you 2 tokens.", pic: "mystery", go: p => gain(p, steal(p, others(p), 2), "tent") },
    { t: "Free tokens for everyone! Compliments of the fair.", pic: "coin_200", go: () => S.players.forEach(q => gain(q, 4, "tent")) },
    { t: "You won a goldfish. You swapped it for something useful.", pic: "pz_fish", ok: p => p.items.length < 3, go: p => { const k = pick(["sauce", "flake", "mallet", "hook", "banana"]); p.items.push(k); return { item: k }; } },
    { t: "A lucky duck follows you out of the tent.", pic: "bob_gold", ok: p => p.items.length < 3, go: p => { p.items.push("duck"); return { item: "duck" }; } },
    { t: "Half-price voucher! Your next golden ticket costs half.", pic: "ticket", ok: p => !p.half, go: p => { p.half = 1; } },
    { t: "Two for one! You'll roll two dice next turn.", pic: "mallet", go: p => { p.dice = 1; } },
    { t: "Follow that wasp! Run forward 4 spaces.", pic: "sauce", go: () => ({ run: 4 }) },
    { t: "The ticket booth has shut. It's opening somewhere else!", pic: "booth", go: () => ({ booth: 1 }) },
    { t: "A seagull pinched your chips, and one of your items.", pic: "pigeon", bad: 1, ok: p => p.items.some(i => i !== "duck"), go: p => { const l = p.items.filter(i => i !== "duck"), k = pick(l); p.items.splice(p.items.indexOf(k), 1); return { lost: k }; } },
    { t: "Pick a pocket! You came out with someone else's tokens.", pic: "hook", go: p => { const v = others(p).sort((a, b) => b.tokens - a.tokens)[0]; if (!v) return; const safe = shield(v); if (!safe) gain(p, -gain(v, -5, "tent"), "tent"); return { on: v.id, safe }; } },
    { t: "Lost child! You carried them back to the entrance.", pic: "p11", ok: p => p.at !== map.start, go: p => { const from = p.at; place(p, map.start); gain(p, 5, "tent"); return { from, to: map.start }; } },
    { t: "The penny pusher paid out! The player in last place gets 8.", pic: "disc_gold", go: () => { const l = rich(), v = l[l.length - 1]; gain(v, 8, "tent"); return { on: v.id }; } },
  ]; G.TENT = TENT;
  function openTent() { const p = cur(); let i, e; do { i = Math.floor(rnd() * TENT.length); e = TENT[i]; } while ((e.ok && !e.ok(p)) || i === S.lastTent); S.lastTent = i; let r = {}; if (e.bad && shield(p)) r = { safe: true }; else r = e.go(p) || {}; if (typeof r !== "object") r = {}; const w = api.tents && api.tents[i]; enter("event", Object.assign({ e: i, t: w ? w[0] : e.t, pic: w ? w[1] : e.pic, bad: !!e.bad }, r)); say("event", { id: p.id, bad: !!e.bad && !r.safe }); }

  /* ---------- mini-games ---------- */
  const fits = (d, n) => { const f = d.fits || (d.group ? [2, 6] : [1, 6]); return n >= f[0] && n <= f[1]; };
  function choose(duel) {
    const some = minis.some(d => d.duel), n = duel ? 2 : S.players.length, ok = minis.filter(d => fits(d, n) && (!duel || d.duel || (!some && !d.group))); const seen = recent.concat(S.played); // least recently played first
    const age = d => seen.lastIndexOf(d.id), sorted = ok.slice().sort((a, b) => age(a) - age(b)), fresh = sorted.filter(d => age(d) < 0), pool = fresh.length >= 3 ? fresh : sorted.slice(0, Math.max(3, Math.ceil(sorted.length * .5)));
    const last = S.played.length ? minis.find(d => d.id === S.played[S.played.length - 1]) : null, vary = pool.filter(d => !last || (d.skill !== last.skill && !(d.group && last.group))); return pick(vary.length ? vary : pool);
  }
  function setMini(d, who, isDuel) { S.played.push(d.id); recent.push(d.id); say("used", { id: d.id }); S.mg = { m: S.k + 1, id: d.id, seed: ri(1, 1e9), who, duel: isDuel, ready: {}, live: {}, done: {}, all: null, tab: null, says: {}, beat: {}, skill: Object.fromEntries(who.map(id => [id, (rnd() + rnd()) / 2])) }; }
  const def = () => minis.find(d => d.id === S.mg.id); G.def = () => S.mg && def();
  function miniTime() { const d = choose(false); setMini(d, S.order.filter(by), null); const reel = shuffle(minis.filter(x => x !== d && fits(x, S.players.length))).slice(0, 7).map(x => x.id); reel.splice(5, 0, d.id); enter("mgpick", { reel }); }
  function duel(p, v) { const d = choose(true) || choose(false); setMini(d, [p.id, v.id], { a: p.id, b: v.id, backs: {}, luck: {} }); enter("duel", { a: p.id, b: v.id }); say("duel", { a: p.id, b: v.id }); }
  const needed = () => S.mg.who.filter(id => { const p = by(id); return p && !auto(p); });
  // People watching a showdown back a winner, against the clock. Whoever hasn't by the end gets one picked for them: a wrong guess costs nothing.
  const undecided = () => S.mg.duel ? S.players.filter(p => !isBot(p.id) && !S.mg.who.includes(p.id) && !S.mg.duel.backs[p.id]) : [];
  function pickForThem() { const m = S.mg; undecided().forEach(p => { m.duel.backs[p.id] = pick(m.who); (m.duel.luck = m.duel.luck || {})[p.id] = 1; }); }
  // A phone playing a mini-game reports in about once a second. If it goes quiet (locked, or lost its signal) nobody waits for it.
  const awake = id => S.mg.beat[id] == null || S.clock - S.mg.beat[id] < 7000;
  function startMini() { S.mg.m = S.k + 1; S.mg.beat = Object.fromEntries(needed().map(id => [id, S.clock + 4000])); S.mg.pts = null; const d = def(); enter("mg", {}, ((d.secs > 0 ? d.secs : d.most || 80) * (!d.group && needed().some(id => by(id).easy) ? 1 / EASY.pace : 1) + 22) * 1000); }
  function shareTab() {
    const m = S.mg, t = m.tabs; if (!t) return; for (const r of Object.keys(t).map(Number)) { if (m.tab && m.tab.r >= r) continue; const got = t[r], need = needed().filter(awake); if (!need.length || need.some(id => got[id] === undefined)) continue;
      const first = Object.keys(got.guess)[0], guess = got.guess[first] || {}; m.tab = { r, all: m.who.map((id, s) => got[id] !== undefined ? got[id] : guess[s] === undefined ? null : guess[s]) }; say("share", {}); return true; }
  }
  // How a pretend player gets on in a solo game: somewhere between the game's worst and best pretend scores.
  function botScore(id) { const [lo, hi] = def().bot || [0, 10]; return Math.round(lo + (hi - lo) * Math.min(1, Math.max(0, S.mg.skill[id] * .8 + rnd() * .2))); }
  // Stopping part-way (the menu, or every phone gone) throws away what the phones were in the middle of. So that go starts again from the top, for everybody
  // who hadn't finished. Group games are all in it together, so they get a new deal too.
  G.redo = () => { const g = S.mg; if (S.phase !== "mg" || !g) return; if (def().group || !Object.keys(g.done).length) { g.seed = ri(1, 1e9); g.done = {}; } Object.assign(g, { live: {}, all: null, tab: null, tabs: null, says: {} }); startMini(); };
  function checkMini(force) {
    const m = S.mg; if (S.phase !== "mg") return; const need = needed(), left = need.filter(id => m.done[id] == null && awake(id)); if (left.length && !force) return;
    const res = {}, group = def().group && m.all; m.who.forEach((id, s) => { const p = by(id); if (!p) return; res[id] = group ? m.all[s] || 0 : m.done[id] != null ? m.done[id] : auto(p) && isBot(id) ? botScore(id) : m.live[id] || 0; });
    const boost = def().group ? [] : m.who.filter(id => res[id] > 0 && by(id).easy); boost.forEach(id => { const v = Math.ceil(res[id] * EASY.more); res[id] = /^%/.test(def().unit) ? Math.max(res[id], Math.min(100, v)) : v; });
    const ids = m.who.filter(id => res[id] != null), at = Object.fromEntries(ids.map(id => [id, 1 + ids.filter(q => res[q] > res[id]).length]));
    if (m.duel) {
      const [a, b] = [by(m.duel.a), by(m.duel.b)]; if (!a || !b) { S.mg = null; return nextTurn(); } const w = res[a.id] === res[b.id] ? null : res[a.id] > res[b.id] ? a : b, l = w === a ? b : a; let n = 0;
      if (w) { n = -gain(l, -8, "duel"); gain(w, Math.max(5, n), "duel"); w.st.wins++; count(w, "duels"); count(l, "beaten"); } else { gain(a, 3, "duel"); gain(b, 3, "duel"); }
      const right = Object.keys(m.duel.backs).filter(id => w && m.duel.backs[id] === w.id && by(id)); right.forEach(id => { gain(by(id), 3, "back"); if (!(m.duel.luck || {})[id]) count(by(id), "guesses"); }); enter("duelres", { res, win: w ? w.id : null, n, right, boost }); return say("duelres", { win: w && w.id });
    }
    // Nobody's phone finished a group game: call it off, and give everyone a little something.
    if (def().group && !m.all && ids.some(id => !auto(by(id)))) { const won = {}; ids.forEach(id => { won[id] = gain(by(id), 3, "mini"); }); enter("mgres", { res, at, won, off: 1 }); return say("mgres", { win: [] }); }
    // coop: everybody won together, or nobody did. It's nobody's own win, so it doesn't count towards the awards or a bonus dice.
    if (def().coop) { const team = ids.every(id => res[id] > 0) ? 1 : 0, won = {}; ids.forEach(id => { won[id] = gain(by(id), team ? TEAM : 2, "mini"); }); enter("mgres", { res, at, won, team }); return say("mgres", { win: team ? ids : [], team }); }
    // Scoring nothing never wins more than 3, however many others drew with you.
    const pr = PRIZES[Math.max(2, Math.min(6, ids.length))], won = {}; ids.forEach(id => { const p = by(id), k = at[id]; won[id] = gain(p, res[id] > 0 ? pr[k - 1] || 2 : Math.min(3, pr[k - 1] || 2), "mini"); if (k === 1) { p.st.wins++; if (ids.some(q => at[q] > 1)) p.dice = 1; } if (def().group && p.easy) won[id] += gain(p, EASY.tokens, "mini"); });
    // Whoever came last gets a little something to use. If that's a few of them, it goes to the one who is furthest behind. There'd be no turn left to use it on after the last one.
    const worst = Math.max(...ids.map(id => at[id])), tail = worst > 1 ? ids.filter(id => at[id] === worst) : [], l = rich(), v = tail.map(by).sort((a, b) => l.indexOf(b) - l.indexOf(a))[0]; tail.forEach(id => count(by(id), "lasts")); let gift;
    if (v && S.round < S.rounds && v.items.length < 3) { const k = pick(GIFTS); v.items.push(k); gift = { id: v.id, item: k }; }
    enter("mgres", { res, at, won, boost, gift }); say("mgres", { win: ids.filter(id => at[id] === 1) });
  }

  /* ---------- the end ---------- */
  function cashIn() { const got = {}; S.players.forEach(p => { got[p.id] = Math.floor(p.tokens / CASH); p.tokens -= got[p.id] * CASH; p.tickets += got[p.id]; }); S.mg = null; enter("cash", { got }); say("cash", { got }); }
  // An award needs a clear winner: shared by two at the most, and never by everybody.
  const clear = a => { const v = S.players.map(p => p.st[a.id]), hi = Math.max(...v), n = v.filter(x => x === hi).length; return hi > 0 && n < 3 && n < v.length; };
  function awards() {
    const ok = shuffle(AWARDS.slice(1)).filter(clear).slice(0, 1); if (clear(AWARDS[0])) ok.unshift(AWARDS[0]);
    S.awards = ok.map(a => { const hi = Math.max(...S.players.map(p => p.st[a.id])); return { id: a.id, who: S.players.filter(p => p.st[a.id] === hi).map(p => p.id), n: hi }; }); if (!S.awards.length) return laughs(); giveAward(0);
  }
  function giveAward(i) { const a = S.awards[i]; if (!a) return laughs(); enter("award", { i }); a.who.forEach(id => { const p = by(id); if (p) p.tickets++; }); say("award", { i }); }
  // Whoever has the fewest to choose from goes first, so that as many as possible get one they've earned.
  function laughs() {
    const can = {}, got = {}, used = new Set(); S.players.forEach(p => { can[p.id] = []; });
    LAUGHS.forEach((a, i) => { const v = S.players.map(p => +a.v(p) || 0), hi = Math.max(...v); if (hi >= a.min && v.filter(x => x === hi).length === 1) can[S.players[v.indexOf(hi)].id].push([i, hi]); });
    const spare = shuffle(KIND); shuffle(S.players).sort((a, b) => can[a.id].length - can[b.id].length).forEach(p => { const c = pick(can[p.id].filter(([i]) => !used.has(i))); if (c) { used.add(c[0]); got[p.id] = [LAUGHS[c[0]].name, LAUGHS[c[0]].why(c[1], p)]; } else got[p.id] = spare.pop() || KIND[0]; });
    enter("laughs", { l: rich().reverse().map(p => [p.id, ...got[p.id]]) }, T.laughs + T.laugh * S.players.length); say("laughs", { n: S.players.length });
  }
  function finish() { const l = rich(); S.winners = l.filter(p => l[0] && p.tickets === l[0].tickets && p.tokens === l[0].tokens).map(p => p.id); S.screen = "final"; S.mg = null; enter("end"); say("final", {}); }
  G.finish = finish;

  /* ---------- the clock ---------- */
  function next() { // this phase's time is up
    const p = cur(), d = S.d;
    switch (S.phase) {
      case "intro": return enter("order");
      case "order": return nextRound();
      case "round": return turn();
      case "turn": case "target": case "pickn": case "fork": case "stall": case "versus": return decide(p);
      case "item": if (d.then === "booth") { const q = cur(); if (!buyTicket(q)) land(q); return; } return enter("turn", { dice: Math.max(d.dice || 1, 1 + (p.dice ? 1 : 0)), used: 1 });
      case "dice": return walk(d.n);
      case "step": return arrive();
      case "ticket": return moveBooth(p.at);
      case "booth": return d.tent ? nextTurn() : advance();
      case "bought": return leaveStall();
      case "slip": case "land": case "slide": return nextTurn();
      case "wheel": { const v = by(d.with); if (v) { const a = p.at; place(p, v.at); place(v, a); say("swap", { a: p.id, b: v.id }); } return nextTurn(); }
      case "tent": return openTent();
      case "event": if (d.run) return walk(d.run); if (d.booth) { moveBooth(near(p.at)); S.d.tent = 1; return; } return nextTurn();
      case "duel": return enter("mghow", { duel: 1 }, T.vote);
      case "mgpick": return enter("mghow");
      case "mghow": pickForThem(); return startMini();
      case "mg": return checkMini(true);
      case "duelres": S.mg = null; return nextTurn();
      case "mgres": S.mg = null; return nextRound();
      case "cash": return awards();
      case "award": return giveAward(d.i + 1);
      case "laughs": return finish();
    }
  }
  // Choices made for a pretend player, or for someone who has run out of time.
  function decide(p) {
    const d = S.d; if (!p) return nextTurn();
    if (S.phase === "turn") {
      if (!d.used && isBot(p.id) && p.items.length && rnd() < .75) { const near = ahead(p.at), i = p.items.findIndex(k => k === "balloon" ? p.tokens >= priceFor(p) : k === "flake" ? near <= 10 && p.tokens >= priceFor(p) : k === "duck" ? false : k === "cups" ? others(p).some(q => far(q.at) < near - 4) : k === "sauce" ? !p.dice : k === "hook" ? others(p).some(q => q.tokens > 5) : true); if (i >= 0) return useItem(p, i); }
      return roll(p);
    }
    if (S.phase === "target") { const l = others(p).sort((a, b) => S.d.item === "hook" ? b.tokens - a.tokens : S.d.item === "cups" ? far(a.at) - far(b.at) : b.tickets - a.tickets || b.tokens - a.tokens); return l.length ? hit(p, d.item === "cups" || rnd() < .7 ? l[0] : pick(l)) : enter("turn", { dice: d.dice, used: 1 }); }
    if (S.phase === "pickn") { const near = ahead(p.at), n = near <= 10 ? near : ri(6, 10); return roll(p, [n]); }
    if (S.phase === "fork") { const w = d.ways.slice().sort((a, b) => a.d - b.d); S.way = p.tokens >= priceFor(p) || rnd() < .6 ? w[0].id : pick(w).id; return advance(); }
    if (S.phase === "stall") { const k = isBot(p.id) && p.items.length < 3 && rnd() < .8 && fancy(p, d.goods); return k ? buy(p, k, d.pass) : leaveStall(); }
    if (S.phase === "versus") return duel(p, pick(others(p)));
  }
  function buy(p, k, pass) { const it = ITEMS[k]; p.tokens -= it.price; count(p, "spent", it.price); p.items.push(k); enter("bought", { item: k, pass }); say("bought", { id: p.id, item: k }); }

  G.tick = ms => {
    if (!S || S.paused || S.screen !== "game") return false; const k = S.k; S.clock = (S.clock || 0) + ms; S.rem -= ms;
    if (["turn", "target", "pickn", "fork", "stall", "versus"].includes(S.phase)) { const p = cur(); S.wait -= ms; if (!p || (auto(p) && S.wait <= 0)) { decide(p); return S.k !== k; } }
    if (S.phase === "mghow") { const n = needed().filter(id => !S.mg.ready[id]); if (!n.length && !undecided().some(q => q.on) && S.total - S.rem > 4500 && S.rem > 900) S.rem = 900; }
    if (S.phase === "mg") { if (shareTab()) return true; checkMini(false); if (S.phase === "mg" && !needed().length && S.total - S.rem > (demo ? 2500 : 9000)) checkMini(true); }
    if (S.k === k && S.rem <= 0) { const over = S.rem; next(); if (S.phase === "step" && over > -120) S.rem += over; } // a step starts from where the last one really ended, or they'd hitch at every space
    return S.k !== k;
  };
  // Something a player's phone asked for. Returns true if it changed anything.
  G.act = (id, m) => {
    if (!S || S.screen !== "game" || S.paused) return false; const p = by(id); if (!p) return false;
    if (S.mg && m.m === S.mg.m && S.phase === "mg" && S.mg.who.includes(id)) {
      const g = S.mg; g.beat[id] = S.clock;
      if (m.t === "live") { if (Number.isFinite(m.v)) g.live[id] = m.v; if (m.s !== undefined) { g.says[g.who.indexOf(id)] = m.s; return !!def().live; } return false; }
      if (m.t === "tab") { g.tabs = g.tabs || {}; const t = g.tabs[m.r] = g.tabs[m.r] || { guess: {} }; if (t[id] === undefined) { t[id] = m.v; t.guess[id] = m.b || {}; } return shareTab() || false; }
      if (m.t === "done") { if (g.done[id] == null && Number.isFinite(m.v)) { g.done[id] = m.v; if (Array.isArray(m.all) && m.all.length === g.who.length && !g.all) g.all = m.all.map(Number); say("finished", { id }); checkMini(false); return true; } return false; }
    }
    if (m.t !== "act" || m.k !== S.k) return false; const mine = cur() === p, d = S.d, a = m.a;
    if (S.phase === "mghow") { if (a === "ready" && S.mg.who.includes(id) && !S.mg.ready[id]) { S.mg.ready[id] = 1; say("ready", { id }); return true; } if (a === "back" && S.mg.duel && !S.mg.who.includes(id) && S.mg.who.includes(m.id2)) { S.mg.duel.backs[id] = m.id2; say("ready", { id }); return true; } return false; }
    if (["intro", "order"].includes(S.phase) && a === "skip" && id === S.captain) { S.rem = 0; next(); return true; }
    if (!mine) return false;
    if (S.phase === "turn") {
      if (a === "item" && !d.used) return useItem(p, m.i | 0);
      if (a === "roll" && Array.isArray(m.n) && m.n.length === (d.dice || 1) && m.n.every((n, i) => Number.isInteger(n) && n >= 1 && n <= (i ? 6 : p.slow ? 3 : 10))) { roll(p, m.n); return true; }
    } else if (S.phase === "target" && a === "to") { const v = by(m.id2); if (v && v !== p) { hit(p, v); return true; } }
    else if (S.phase === "pickn" && a === "n" && Number.isInteger(m.n) && m.n >= 1 && m.n <= 10) { roll(p, [m.n]); return true; }
    else if (S.phase === "fork" && a === "fork" && d.ways.some(w => w.id === m.to)) { S.way = m.to; advance(); return true; }
    else if (S.phase === "stall" && a === "buy") { if (m.i < 0) { leaveStall(); return true; } const k = d.goods[m.i]; if (k && p.items.length < 3 && p.tokens >= ITEMS[k].price) { buy(p, k, d.pass); return true; } }
    else if (S.phase === "versus" && a === "to") { const v = by(m.id2); if (v && v !== p) { duel(p, v); return true; } }
    return false;
  };
  // The TV menu can throw a mini-game away: a different one takes its place.
  G.skipMini = () => { const g = S.mg; if (!g || !["mgpick", "duel", "mghow", "mg"].includes(S.phase)) return; const d = choose(!!g.duel); setMini(d, g.who, g.duel && Object.assign(g.duel, { backs: {}, luck: {} })); enter("mghow", g.duel ? { duel: 1 } : {}, g.duel ? T.vote : 0); };
  G.next = next; return G;
}
const api = { create, EASY, ITEMS, SPACES, LENGTHS, AWARDS, PRICE, START, CASH, MAX, T, isBot, paths };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.FairRules = api;
})(typeof window !== "undefined" ? window : globalThis);
