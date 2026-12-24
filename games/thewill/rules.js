/* The Will: the rules, with no drawing in them. game.js shows them on the TV, phone.js on the phones, and
 * tools/thewill-test/sim.js plays whole nights with them in a second.
 *
 * The night is a list of phases on one clock. tick(ms) runs it, act(id, message) is something a player did, and
 * say(what, data) tells the TV that something happened, for sounds and animations. Everything that must survive a
 * refresh is in S.
 *
 * SECRETS. S holds everything, so S itself never leaves this page. Two views of it do:
 *   pub()      safe for anybody to see: both TVs draw from it, and so do the phones
 *   priv(id)   one player's own secrets, locked to their phone before it is sent (secret.js)
 * S.d is what a phase shows and is always public. Anything hidden that a phase needs goes in S.h. say() is public too. */
(function (root) {
"use strict";
const MIN = 4, MAX = 8, SEAL = 3000, START_SEALS = 3, START_CASH = 3000, LETTER = 2000, WISH = 5000, REVENGE = 5000, RIGHT = 2000, AWAY = 2, DARK = 500, PITY = 500, STEADIER = 12;
// start: the hour of the first round. deaths and games: the rounds they come just before.
const LENGTHS = {
  short: { name: "Short night", hours: 4, start: 22, deaths: [3], games: [2, 4], mins: 45 },
  normal: { name: "Normal night", hours: 6, start: 21, deaths: [4, 6], games: [2, 3, 5], mins: 60 },
  long: { name: "Long night", hours: 8, start: 21, deaths: [4, 6, 8], games: [2, 3, 5, 7], mins: 80 },
};
// The house, floor by floor. next: the rooms one door (or one flight of stairs) away.
const ROOMS = {
  attic: { name: "Attic", next: ["gallery"] },
  bedroom: { name: "Mortimer’s bedroom", short: "Bedroom", next: ["gallery"] }, gallery: { name: "Gallery", next: ["attic", "bedroom", "study", "hall"] }, study: { name: "Study", next: ["gallery"] },
  library: { name: "Library", next: ["hall", "graveyard", "crypt"] }, hall: { name: "Hall", next: ["gallery", "library", "dining", "cellar"] }, dining: { name: "Dining room", next: ["hall", "hothouse"] },
  kitchen: { name: "Kitchen", next: ["cellar"] }, cellar: { name: "Cellar", next: ["hall", "kitchen", "crypt"] }, crypt: { name: "Crypt", next: ["cellar", "library"] },
  graveyard: { name: "Graveyard", next: ["library"] }, hothouse: { name: "Hothouse", next: ["dining"] },
};
const PLACES = Object.keys(ROOMS), PEOPLE = ["vivienne", "gideon", "hester", "rupert", "cassius", "ivy", "dolores", "tommy"];
const DOORS = {}; // DOORS[a][b]: how many doors from a to b
PLACES.forEach(a => { const d = DOORS[a] = { [a]: 0 }; let ring = [a], k = 0; while (ring.length) { k++; ring = ring.flatMap(r => ROOMS[r].next.filter(n => d[n] == null && (d[n] = k))); } });

// How long each phase lasts, in ms, unless something ends it sooner.
const T = { intro: 21000, card: 75000, hour: 4000, die: 5500, where: 35000, move: 7000, talk: 45000, choose: 22000, took: 7000, post: 30000, reply: 32000, told: 12000, dark: 5000, name: 22000, breath: 16000, lights: 11000, inquest: 120000,
  mgpick: 5800, mghow: 20000, mg: 120000, mgres: 8500, accuse: 150000, vote: 30000, unmask: 16000, wishes: 9000, award: 6000, read: 6500 };
// Phases where people decide something. Those who don't in time have it decided for them.
const DECIDE = ["card", "where", "choose", "post", "reply", "name", "vote"], TALK = ["talk", "inquest", "accuse"];
const isBot = id => String(id).startsWith("bot-"), clamp = (n, a, b) => Math.max(a, Math.min(b, n)), round = n => Math.round(n / 100) * 100;

/* Secret wishes. deal(p, G) picks what this one is about, or gives nothing if it can't work for them. n: how far along
 * they are, out of of(w, S), for the phone. Every one is worth the same, so they should be about as hard as each other. */
const others = (p, S) => S.players.filter(q => q !== p);
const WISHES = {
  room: { deal: (p, G) => ({ room: G.pick(["attic", "crypt", "graveyard", "hothouse", "kitchen", "study"]) }), n: (p, w, S) => +(p.at === w.room && !S.players.some(q => q !== p && !q.dead && q.at === p.at)), of: () => 1, text: w => `End the night in the ${ROOMS[w.room].name.toLowerCase()}, with nobody else alive in there.` },
  blame: { deal: (p, G) => ({ who: G.pick(others(p, G.S)).id }), n: (p, w, S) => S.votes ? Object.values(S.votes).filter(v => v === w.who).length : 0, of: (w, S) => S.players.length > 6 ? 3 : 2, text: (w, name, of) => `Get at least ${of} people to vote for ${name(w.who)}.`, late: 1 },
  thief: { deal: () => ({}), n: p => p.st.steals, of: (w, S) => S.hours > 6 ? 3 : 2, text: (w, name, of) => `Get away with stealing ${of} times.` },
  saint: { deal: () => ({}), n: p => p.stole ? 0 : p.st.shares, of: (w, S) => S.hours > 4 ? 3 : 2, text: (w, name, of) => `Share at least ${of} times, and never try to steal.` },
  nosy: { deal: () => ({}), n: p => new Set(p.st.knew).size, of: (w, S) => S.hours > 4 ? 2 : 1, text: (w, name, of) => `Find out ${of === 1 ? "somebody’s dirty secret" : of + " people’s dirty secrets"}.` },
  games: { deal: () => ({}), n: p => p.st.wins + p.st.seconds, of: (w, S) => S.hours > 4 ? 2 : 1, text: (w, name, of) => `Come first or second in ${of === 1 ? "a mini-game" : of + " mini-games"}.` },
  richer: { deal: (p, G) => ({ who: G.pick(others(p, G.S)).id }), n: (p, w, S) => { const q = S.players.find(x => x.id === w.who); return clamp(1 + p.seals - (q ? q.seals : 0), 0, 3); }, of: () => 3, text: (w, name) => `Finish with at least 2 more wax seals than ${name(w.who)}.` },
  friend: { deal: (p, G) => ({ who: G.pick(others(p, G.S)).id }), n: (p, w) => p.st.met[w.who] || 0, of: (w, S) => S.hours > 6 ? 4 : S.hours > 4 ? 3 : 2, text: (w, name, of) => `Spend ${of} different hours in the same room as ${name(w.who)}.` },
  tour: { deal: (p, G) => ({ rooms: G.some(["attic", "graveyard", "hothouse", "kitchen", "study", "bedroom"], G.S.hours > 4 ? 3 : 2) }), n: (p, w) => w.rooms.filter(r => p.st.rooms.includes(r)).length, of: w => w.rooms.length, text: w => `Go to the ${w.rooms.map(r => (ROOMS[r].short || ROOMS[r].name).toLowerCase()).join(", the ").replace(/, ([^,]*)$/, " and $1")} before dawn.` },
  tat: { deal: () => ({}), n: p => p.heir.length, of: (w, S) => S.hours > 6 ? 2 : 1, text: (w, name, of) => `Own ${of === 1 ? "an heirloom, or a share of one" : of + " heirlooms, or shares in them"}.` },
  trusted: { deal: () => ({}), n: (p, w, S) => +(!!S.votes && !Object.values(S.votes).includes(p.id)), of: () => 1, text: () => "Get to dawn without a single vote against you.", late: 1 },
  expose: { deal: () => ({}), n: (p, w, S) => S.exposed, of: (w, S) => Math.max(1, Math.round(S.players.length * S.hours / 18)), text: (w, name, of) => `See ${of === 1 ? "a dirty secret" : of + " dirty secrets"} read out on the TV.` },
  letters: { deal: () => ({}), n: p => p.st.paid, of: (w, S) => S.hours > 6 ? 2 : 1, text: (w, name, of) => of === 1 ? "Get somebody to pay up for one of your letters." : "Get paid for two of your letters." },
  seals: { deal: () => ({}), n: p => p.seals, of: (w, S) => S.hours > 4 ? 6 : 5, text: (w, name, of) => `Finish with ${of} wax seals.` },
};

// Funny awards before the will is read: just for laughs. v: how much of it somebody did. Only ever things everybody is allowed to know by dawn.
const times = n => n === 1 ? "once" : n === 2 ? "twice" : `${n} times`;
const LAUGHS = [
  { name: "Lightest Fingers in the House", v: p => p.stole, min: 2, why: n => `tried to steal ${times(n)}, in front of everybody` },
  { name: "Do You Need a Hand With That?", v: p => p.st.clashes, min: 1, why: n => `grabbed the same thing as another thief ${times(n)}` },
  { name: "Can’t Keep a Secret", v: p => p.st.exposed, min: 1, why: n => `had their dirty laundry read out ${times(n)}` },
  { name: "Nosiest Parker", v: p => p.st.knew.length, min: 2, why: n => `listened at the door ${times(n)}` },
  { name: "Prefers Their Own Company", v: p => p.st.alone, min: 2, why: n => `spent ${n} hours alone in the dark` },
  { name: "Suspicious Timing", v: p => p.st.near, min: 1, why: n => `was near the body ${times(n)}` },
  { name: "Most Generous to a Fault", v: p => p.st.gave, min: 500, why: n => `gave away £${n.toLocaleString("en-GB")}` },
  { name: "Worst Possible Luck", v: p => p.st.lasts, min: 2, why: n => `came last ${times(n)}` },
  { name: "Wrongly Accused, Probably", v: (p, S) => S.killer === p.id ? 0 : Object.values(S.votes || {}).filter(v => v === p.id).length, min: 2, why: n => `got ${n} votes and didn’t do it` },
  { name: "Finest Penmanship", v: p => p.st.sent, min: 2, why: n => `posted ${n} nasty letters` },
  { name: "Won’t Be Bullied", v: p => p.st.named, min: 1, why: n => `unmasked a blackmailer ${times(n)}` },
  { name: "Looking Peaky", v: p => +p.dead, min: 1, why: () => "carried on regardless of being dead" },
];

function create({ say = () => {}, rnd = Math.random, S = null, minis = [], recent = [], secrets = 12 }) {
  const pick = a => a[Math.floor(rnd() * a.length)], ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), chance = p => rnd() < p;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const weigh = o => { let t = 0; const l = Object.entries(o).filter(e => e[1] > 0); l.forEach(e => { t += e[1]; }); t *= rnd(); for (const [k, w] of l) if ((t -= w) <= 0) return k; return l.length ? l[l.length - 1][0] : null; };
  const G = { get S() { return S; }, set S(v) { S = v; }, pick, some: (l, n) => shuffle(l).slice(0, n) };
  const by = id => S.players.find(p => p.id === id), auto = p => isBot(p.id) || !p.on, living = () => S.players.filter(p => !p.dead), killer = () => by(S.killer), inRoom = r => S.players.filter(p => p.at === r);
  const near = (a, b) => DOORS[a][b] <= 1;

  function newPlayer(id, name, char) {
    return { id, name, char, on: true, at: "hall", dead: false, hurt: false, seals: START_SEALS, stole: 0, cash: START_CASH, secret: 0, deck: [], dirt: [], clues: [], heir: [], wish: null, offer: [], crossed: [], notes: [], nid: 0, made: 0, bold: .2 + rnd() * .6,
      st: { steals: 0, clashes: 0, shares: 0, snoops: 0, knew: [], exposed: 0, sent: 0, paid: 0, named: 0, wins: 0, seconds: 0, lasts: 0, rooms: [], alone: 0, met: {}, near: 0, gave: 0, beside: {} } };
  }
  function start(len) {
    const L = LENGTHS[len] || LENGTHS.normal, was = S;
    S = Object.assign({}, was, { v: 1, screen: "game", len, hours: L.hours, hour: 0, players: was.players.map(p => Object.assign(newPlayer(p.id, p.name, p.char), { on: p.on })), k: was.k || 0, paused: false, killer: null, planted: null, plantUsed: false, plan: [], deaths: 0, exposed: 0, votes: null, res: null, mg: null, used: [], seen: [], queue: [], got: {}, h: {}, caught: null });
    S.killer = pick(S.players).id;
    // Everybody's dirty secrets come out in a different order every night.
    S.players.forEach(p => { p.deck = shuffle(Array.from({ length: secrets }, (_, i) => i)); p.secret = p.deck.shift(); });
    // Two different kinds of thing to want, and no two people are offered the same three.
    S.players.forEach(p => { p.offer = shuffle(Object.keys(WISHES)).slice(0, 3).map(id => Object.assign({ id }, WISHES[id].deal(p, G))); });
    for (let h = 0; h < L.hours; h++) S.plan.push(prizes(h));
    enter("intro", {}, T.intro);
  }
  const length = () => LENGTHS[S.len] || LENGTHS.normal, clock = (h = S.hour) => (length().start + h - 1) % 24;

  /* ---------- prizes ---------- */
  function prizes(h) {
    const n = S.players.length, many = n < 5 ? 3 : n < 7 ? 4 : 5, before = h ? Object.keys(S.plan[h - 1]) : [], l = shuffle(PLACES.filter(r => r !== "hall" || h)).sort((a, b) => before.includes(a) - before.includes(b)).slice(0, many), o = {};
    l.forEach((r, i) => { const kind = i === 0 || (i === 2 && (S.hours < 6 || n < 5)) ? "clue" : i === 1 ? "cash" : weigh({ cash: 40, clue: 22, seal: 16, heir: 22 }); o[r] = kind === "cash" ? { kind, n: ri(10 + h, 26 + h * 2) * 100 } : { kind }; });
    return o;
  }
  const HEIRS = 16; // how many heirlooms there are pictures and names for (words.js)
  function worth() { return chance(.45) ? 0 : ri(40, 90) * 100; } // painted tin, or a fortune
  // A clue names about half the family, and the killer is always one of them. The one the killer planted never names the killer.
  const clueSize = () => { const n = S.players.length; return n < 7 ? 3 : 4; };
  function makeClue(finder) {
    const false_ = S.planted && finder !== S.killer, ids = S.players.map(p => p.id), cleared = S.players.filter(p => p.dead || p.hurt).map(p => p.id);
    let names; if (false_) { const f = S.planted; S.planted = null; names = [f].concat(shuffle(ids.filter(i => i !== S.killer && i !== f))).slice(0, clueSize()); }
    else names = [S.killer].concat(shuffle(ids.filter(i => i !== S.killer)).sort((a, b) => cleared.includes(a) - cleared.includes(b)).slice(0, clueSize() - 1));
    const c = { id: S.k + "." + Math.floor(rnd() * 1e6).toString(36), names: S.players.map(p => p.id).filter(i => names.includes(i)), pic: ri(0, 9), hour: S.hour }; if (false_) { c.f = 1; S.h.fake = c.id; } return c;
  }

  /* ---------- running the clock ---------- */
  function enter(phase, d = {}, ms, h = {}) { S.k++; S.phase = phase; S.d = d; S.h = h; S.got = {}; S.total = S.rem = ms || T[phase]; S.plans = {}; say("phase", { phase }); }
  // Who still has something to do in this phase.
  function wanted(p) {
    switch (S.phase) {
      case "card": return !!p.offer.length; case "where": case "post": case "name": case "vote": return true;
      case "choose": return S.h.choose.includes(p.id); case "reply": return !!S.h.letters[p.id];
      case "talk": case "inquest": case "accuse": return !auto(p);
      case "mghow": return true; default: return false;
    }
  }
  const waiting = () => S.players.filter(p => wanted(p) && S.got[p.id] == null);
  function tick(ms) {
    if (S.screen !== "game" || S.paused) return false; const k = S.k; S.rem -= ms; const gone = S.total - S.rem;
    if (S.phase === "mg") { if (mini()) return true; if (S.k !== k) return true; }
    else if (DECIDE.includes(S.phase) || S.phase === "mghow") for (const p of S.players) if (auto(p) && wanted(p) && S.got[p.id] == null) { const at = S.plans[p.id] = S.plans[p.id] || 1500 + rnd() * Math.min(9000, S.total * .4); if (gone > at) { bot(p); if (S.k !== k) return true; } }
    if (S.rem <= 0) { S.players.forEach(p => { if (S.k === k && DECIDE.includes(S.phase) && wanted(p) && S.got[p.id] == null) idle(p); }); if (S.k === k) next(); return true; }
    if ((DECIDE.includes(S.phase) || TALK.includes(S.phase) || S.phase === "mghow") && !waiting().length && gone > 1200) {
      // Everybody has finished, so there is no need to wait. Never let the clock say who was slow to choose a victim.
      next(); return true;
    }
    return S.k !== k;
  }
  function next() {
    const L = length();
    switch (S.phase) {
      case "intro": return enter("card"); case "card": return begin(1);
      case "death?": case "hour": return die(); case "die": return enter("where", { doors: S.d.doors }); case "where": return move();
      case "move": return meet(); case "talk": return choose(); case "choose": return settle(); case "took": return enter("post"); case "post": return deliver(); case "reply": return replies(); case "told": return tell();
      case "dark": return enter("name", {}, 0, { reach: reach() }); case "name": return enter("breath", {}, 0, S.h); case "breath": return lights(); case "lights": return S.d.who ? enter("inquest", S.d) : hour(); case "inquest": return hour();
      case "mgpick": return enter("mghow", {}, 0); case "mghow": return play(); case "mg": return over(); case "mgres": return before(S.hour + 1, true);
      case "accuse": return enter("vote"); case "vote": return unmask(); case "unmask": return wishes(); case "wishes": S.queue = laughs(); return award(); case "award": return award(); case "read": return read(); case "final": return;
    }
  }
  // What comes before each hour: a mini-game, or the lights going out.
  function before(n, played) {
    const L = length(); if (n > S.hours) return enter("accuse"); if (!played && L.games.includes(n) && minis.length) return pickMini(); begin(n);
  }
  function begin(n) { const L = length(); S.hour = n; const deaths = S.players.length === 4 ? L.deaths.slice(0, 1) : L.deaths; if (deaths.includes(n) && living().length > 2) return enter("dark"); hour(); }
  // What somebody has for certain. Heirlooms and wishes aren't counted until dawn.
  const has = p => p.cash + p.seals * SEAL;
  // last: how the hour before went, for the phone to look back on. i: the notes before it are older than that.
  function hour() { S.players.forEach(p => { p.made = 0; p.haunt = null; if (p.had) p.last = { from: p.had.n, to: has(p), i: p.had.i }; p.had = { n: has(p), i: p.nid }; }); enter("hour", {}, S.hour > 1 ? 7500 : 0); }
  function die() { const f = pick([1, 2, 2, 3, 3, 9]); say("die", { n: f }); enter("die", { doors: f }); }

  /* ---------- moving ---------- */
  const doorsFor = p => p.dead ? 99 : S.d.doors, canGo = p => PLACES.filter(r => DOORS[p.at][r] <= doorsFor(p));
  function move() {
    const from = {}; S.players.forEach(p => { from[p.id] = p.at; p.at = S.h.to && S.h.to[p.id] || p.at; p.st.rooms.push(p.at); });
    S.players.forEach(p => inRoom(p.at).forEach(q => { if (q !== p) p.st.met[q.id] = (p.st.met[q.id] || 0) + 1; }));
    enter("move", { from, to: Object.fromEntries(S.players.map(p => [p.id, p.at])) }); say("move", {});
  }
  const now = () => S.plan[S.hour - 1] || {}, soon = () => S.plan[S.hour] || {};
  const claim = r => inRoom(r).filter(p => !p.dead); // ghosts haunt; they don't pick things up
  function meet() {
    const rooms = Object.keys(now()).filter(r => claim(r).length > 1), free = S.players.filter(p => p.dead && claim(p.at).length > 1).map(p => p.id), ask = rooms.flatMap(r => claim(r).map(p => p.id));
    S.players.forEach(p => { if (p.dead) { const l = claim(p.at); p.haunt = l.length ? l[0].id : null; } });
    S.h = { rooms, choose: ask.concat(free) };
    if (rooms.length) enter("talk", { rooms }, 0, S.h); else if (free.length) enter("choose", { rooms: [] }, 0, S.h); else settle();
  }
  const choose = () => enter("choose", { rooms: S.d.rooms }, 0, S.h);
  function settle() {
    const got = S.got, prize = now(), out = [], ch = S.h.ch || {};
    S.players.forEach(p => { if (p.dead) return; if (!prize[p.at]) { note(p, { t: "dark", n: gain(p, DARK, "dark") }); if (inRoom(p.at).length === 1) p.st.alone++; } });
    S.players.forEach(p => { if (p.dead && !p.haunt) note(p, { t: "dark", n: gain(p, DARK, "dark") }); });
    Object.keys(prize).forEach(r => {
      const l = claim(r), full = prize[r], z = { kind: full.kind, n: full.n }; if (!l.length) return out.push({ r, z, by: "nobody" }); // z: only what anybody may see
      if (l.length === 1) { award1(l[0], full, 1, false, "alone"); return out.push({ r, z, by: "alone", who: [l[0].id] }); }
      const act = p => (ch[p.id] || { a: "share" }).a, thieves = l.filter(p => act(p) === "steal"), sharers = l.filter(p => act(p) === "share"), snoops = l.filter(p => act(p) === "snoop");
      thieves.forEach(p => p.stole++); snoops.forEach(p => { const q = by(ch[p.id].who) || l.find(x => x !== p); p.st.snoops++; learn(p, q); });
      l.forEach(p => l.forEach(q => { if (p !== q && act(q) !== "steal") p.st.beside[q.id] = (p.st.beside[q.id] || 0) + 1; })); // anybody who didn't steal might have been snooping
      if (thieves.length === 1) { thieves[0].st.steals++; award1(thieves[0], full, 1, false, "stole"); sharers.concat(snoops).forEach(p => note(p, { t: "robbed", who: thieves[0].id })); out.push({ r, z, by: "stolen", who: [thieves[0].id], all: l.map(p => p.id) }); }
      else if (thieves.length) { thieves.forEach(p => p.st.clashes++); out.push({ r, z, by: "clash", who: thieves.map(p => p.id), all: l.map(p => p.id) }); l.forEach(p => note(p, { t: "clash" })); }
      // Never says who shared, nor how many: that would give away the snoops.
      else { sharers.forEach(p => { p.st.shares++; award1(p, full, sharers.length, true); }); out.push({ r, z, by: "quiet", all: l.map(p => p.id) }); }
    });
    enter("took", { out }, 3500 + out.filter(o => o.by !== "nobody").length * 1600); say("took", { out });
  }
  // Somebody gets a prize, or a share of one. A shared seal is sold back to Miss Ledger and the money split, so the seals on the TV don't say who shared.
  function award1(p, z, of, shared, how) {
    const tell = o => note(p, Object.assign({ t: "got", kind: z.kind, of, how }, o));
    if (z.kind === "cash") { const n = round(z.n / of); gain(p, n, "prize"); tell({ n }); }
    else if (z.kind === "seal") { if (!shared) { p.seals++; tell({ n: 1 }); } else { const n = round(SEAL / of); gain(p, n, "prize"); tell({ n, sold: 1 }); } }
    else if (z.kind === "heir") { if (z.id == null) { z.id = heirloom(); z.v = worth(); } p.heir.push({ id: z.id, of, v: z.v }); tell({ id: z.id }); }
    else { const c = z.clue || (z.clue = makeClue(p.id)); see(p, c, "found"); S.players.forEach(q => { if (q.dead && q.haunt === p.id) see(q, c, "haunt"); }); }
  }
  const heirloom = () => { const l = Array.from({ length: HEIRS }, (_, i) => i).filter(i => !S.used.includes("h" + i)), i = pick(l.length ? l : [0]); S.used.push("h" + i); return i; };
  function see(p, c, how, from) { if (!p.clues.some(x => x.id === c.id)) p.clues.push({ id: c.id, names: c.names, pic: c.pic, hour: c.hour, how, from }); note(p, { t: how === "shown" ? "shown" : "clue", id: c.id, from, how }); }
  function learn(p, q) { if (!p.dirt.some(d => d.who === q.id && d.s === q.secret)) p.dirt.push({ who: q.id, s: q.secret, used: false }); p.st.knew.push(q.id); note(p, { t: "dirt", who: q.id, s: q.secret }); }
  function gain(p, n, why) { n = Math.max(-p.cash, n); p.cash += n; if (n > 0 && why !== "gift" && why !== "haunt") p.made += n; return n; }
  // Something only this player is told. Their phone shows it once.
  function note(p, n) { n.i = ++p.nid; n.h = S.hour; p.notes.push(n); if (p.notes.length > 10) p.notes.shift(); }

  /* ---------- the post ---------- */
  const useful = p => p.dirt.filter(d => !d.used && by(d.who) && by(d.who).secret === d.s);
  function deliver() {
    const l = shuffle(S.h.out || []), letters = {}; l.forEach(x => { const d = by(x.from).dirt.find(d => d.who === x.to && !d.used); if (!d) return; if (letters[x.to]) return note(by(x.from), { t: "held", who: x.to }); d.used = true; by(x.from).st.sent++; letters[x.to] = { from: x.from, s: d.s }; });
    const n = Object.keys(letters).length; if (!n) return endHour(); say("post", {}); enter("reply", {}, 0, { letters });
  }
  function replies() {
    const L = S.h.letters, r = S.h.r || {}; S.queue = [];
    Object.keys(L).forEach(id => {
      const p = by(id), x = L[id], q = by(x.from), a = r[id] || { a: "no" };
      if (a.a === "pay") { const n = -gain(p, -LETTER, "letter"); gain(q, n, "letter"); q.st.paid++; note(p, { t: "paidup", n }); return note(q, { t: "paid", who: id, n }); }
      if (a.a === "name" && a.who === x.from) { const n = -gain(q, -LETTER, "letter"); gain(p, n, "letter"); p.st.named++; note(p, { t: "guessed", who: x.from, n }); note(q, { t: "caught", who: id, n }); S.queue.push({ named: 1, who: id, by: x.from, n }); return; }
      const s = p.secret; if (p.seals) { p.seals--; note(p, { t: "exposed" }); } p.st.exposed++; S.exposed++; if (p.deck.length) p.secret = p.deck.shift(); else p.secret = (p.secret + 1) % secrets; p.st.beside = {};
      S.queue.push({ who: id, s, wrong: a.a === "name" ? a.who : undefined }); note(p, { t: "new", s: p.secret }); note(q, { t: "refused", who: id });
    });
    tell();
  }
  function tell() { const q = S.queue.shift(); if (!q) return endHour(); enter("told", q); say("told", q); }
  function endHour() {
    S.players.forEach(p => { const l = S.players.filter(g => g.dead && g.haunt === p.id); if (!l.length || p.made <= 0) return; const cut = Math.min(p.cash, round(p.made / 2)); if (!cut) return; gain(p, -cut, "haunt"); note(p, { t: "cold", n: cut }); l.forEach(g => { const n = Math.round(cut / l.length); gain(g, n, "haunt"); note(g, { t: "haunted", who: p.id, n }); }); });
    before(S.hour + 1);
  }

  /* ---------- murder ---------- */
  // Who the killer can get to: somebody alive in the same room, or one door away.
  const reach = () => { const k = killer(); return living().filter(p => p !== k && near(k.at, p.at)).map(p => p.id); }, suspects = v => living().filter(p => p !== v && near(v.at, p.at)).map(p => p.id);
  function lights() {
    const k = killer(), v = S.h.kill && by(S.h.kill), sc = S.h.sc || {}; if (!v) return enter("lights", {}, 6000);
    const steady = p => sc[p.id] != null ? sc[p.id] : 45 + rnd() * 35, away = steady(v) > steady(k) + STEADIER, room = v.at, near_ = suspects(v); near_.forEach(id => { by(id).st.near++; }); S.deaths++;
    if (away) { v.hurt = true; note(k, { t: "missed", who: v.id }); } else { v.dead = true; const n = -gain(v, -round(v.cash / 2), "dead"); gain(k, n, "gift"); note(k, { t: "killed", who: v.id, n }); note(v, { t: "died", n }); }
    S.seen.push({ who: v.id, away, near: near_, hour: S.hour, room: away ? undefined : room, x: ri(25, 75) }); enter("lights", { who: v.id, away, room, near: near_, how: ri(0, 2) }); say(away ? "escaped" : "died", { id: v.id });
  }

  /* ---------- mini-games ---------- */
  // Always one steady hand, one bluff and one of nerve or memory, in any order. A long night adds a fourth of any kind.
  function pickMini() {
    if (!S.kinds || !S.kinds.length) S.kinds = shuffle(["hand", "bluff", "nerve"]); const kind = S.kinds.shift(), fresh = d => !S.used.includes(d.id), old = d => recent.indexOf(d.id); let l = minis.filter(d => d.kind === kind && fresh(d)); if (!l.length) l = minis.filter(fresh); if (!l.length) l = minis;
    const d = shuffle(l).sort((a, b) => old(a) - old(b))[0]; S.used.push(d.id); S.mg = { id: d.id, seed: Math.floor(rnd() * 1e9), who: S.players.map(p => p.id), M: null }; say("used", { id: d.id }); enter("mgpick", { id: d.id });
  }
  const def = () => S.mg && minis.find(d => d.id === S.mg.id);
  // What a mini-game is given to work with. Seats are numbers, so it never needs to know who anybody is.
  const kit = () => ({ n: S.mg.who.length, rnd, pick, shuffle, ri, chance, clamp, bot: s => { const p = by(S.mg.who[s]); return !p || auto(p); }, say: (what, d) => say("mg-" + what, d || {}), changed: () => { S.mg.v = (S.mg.v || 0) + 1; } });
  function play() { const d = def(), ms = d.ms || T.mg; S.mg.M = d.begin(kit()); enter("mg", { id: d.id }, ms + 3000); }
  function mini() { const d = def(), gone = S.total - S.rem; if (gone < 3000) return false; const dt = Math.min(250, gone - (S.mg.at || 3000)); S.mg.at = gone; const v = S.mg.v; d.tick(S.mg.M, dt, kit()); if (d.over(S.mg.M)) { over(); return true; } return S.mg.v !== v; }
  function over() {
    const d = def(), sc = d.scores(S.mg.M, kit()), who = S.mg.who, at = sc.map(v => 1 + sc.filter(w => w > v).length), win = {}, worst = Math.max(...at);
    who.forEach((id, i) => { const p = by(id); if (!p) return; let seals = 0, cash = 0; if (at[i] === 1) { seals = 2; p.st.wins++; } else if (at[i] === 2) { seals = 1; p.st.seconds++; } else if (at[i] === worst) { cash = PITY; gain(p, cash, "gift"); p.st.lasts++; } p.seals += seals; if (seals || cash) note(p, { t: "mg", at: at[i], seals, n: cash }); win[id] = { at: at[i], seals, pity: cash, sc: d.score ? d.score(S.mg.M, i) : undefined }; });
    const end = d.show ? d.show(S.mg.M) : null; S.mg.M = null; enter("mgres", { id: d.id, win, end }); say("mgres", { win });
  }

  /* ---------- dawn ---------- */
  // The night is cut short from the menu: straight to the last accusations.
  function dawn() { if (S.screen !== "game" || S.votes) return; S.queue = []; S.players.forEach(p => { if (!p.wish) p.wish = p.offer[0]; }); S.mg = null; enter("accuse"); }
  function unmask() {
    S.votes = S.h.v || {}; const n = {}; S.players.forEach(p => { n[p.id] = 0; }); Object.values(S.votes).forEach(v => { if (v in n) n[v]++; }); const top = Math.max(...Object.values(n)), k = killer(), caught = n[k.id] === top && Object.values(n).filter(v => v === top).length === 1; S.caught = caught;
    S.players.forEach(p => { p.dawn = {}; if (caught) { if (p !== k && S.votes[p.id] === k.id) p.dawn.right = RIGHT; if (p.dead) p.dawn.revenge = REVENGE; } });
    enter("unmask", { n, killer: k.id, caught }, caught ? 0 : T.unmask + 3000); say("unmask", { caught, id: k.id });
  }
  function wishes() {
    if (!S.caught) killer().seals += AWAY; // not until the reveal is over, or the seals on the TV would give it away
    const l = S.players.map(p => { const w = p.wish || p.offer[0], ok = wishDone(p, w); if (ok) p.dawn.wish = WISH; return { id: p.id, w, ok }; });
    S.res = S.players.map(p => { const cut = S.caught && p.id === S.killer, seals = cut ? 0 : p.seals * SEAL, heir = p.heir.reduce((a, h) => a + round(h.v / h.of), 0), x = Object.assign({ id: p.id, cash: p.cash, seals, nseals: p.seals, cut, heir, heirs: p.heir }, p.dawn); x.total = x.cash + x.seals + heir + (x.right || 0) + (x.revenge || 0) + (x.wish || 0); return x; }).sort((a, b) => a.total - b.total);
    enter("wishes", { l }, 4000 + S.players.length * 1500);
  }
  function laughs() { const l = []; const free = new Set(S.players); shuffle(LAUGHS).forEach(a => { if (l.length >= 3) return; const best = [...free].map(p => [p, a.v(p, S)]).filter(x => x[1] >= a.min).sort((x, y) => y[1] - x[1])[0]; if (best) { free.delete(best[0]); l.push({ who: best[0].id, name: a.name, why: a.why(best[1]) }); } }); return l; }
  function award() { const a = S.queue.shift(); if (a) { enter("award", a); return say("award", a); } S.queue = S.res.map((_, i) => i); read(); }
  function read() { if (S.queue.length) { const i = S.queue.shift(); enter("read", { i, r: S.res[i], left: S.queue.length }, i === S.res.length - 1 ? T.read + 1500 : T.read); return say("read", { i, id: S.res[i].id, last: !S.queue.length }); } finish(); }
  function finish() { const top = S.res ? S.res[S.res.length - 1].total : 0; S.winners = S.res ? S.res.filter(r => r.total === top).map(r => r.id) : []; S.screen = "final"; enter("final", { res: S.res, winners: S.winners, killer: S.killer, caught: S.caught }, 1e9); say("final", { winners: S.winners }); }
  const wishN = (p, w) => WISHES[w.id].n(p, w, S), wishOf = w => WISHES[w.id].of(w, S), wishDone = (p, w) => !!w && wishN(p, w) >= wishOf(w);

  /* ---------- what players do ---------- */
  // m.k is the phase the phone was looking at, so a late tap never counts for the next screen. Gives true if it did something.
  function act(id, m) {
    const p = by(id); if (!p || S.screen !== "game" || S.paused) return false;
    if (m.a === "cross") { const q = String(m.who); if (!by(q)) return false; p.crossed = p.crossed.includes(q) ? p.crossed.filter(x => x !== q) : p.crossed.concat(q); return true; }
    if (m.k !== S.k) return false;
    if (S.phase === "mg") { const s = S.mg.who.indexOf(id), d = def(); return s >= 0 && S.total - S.rem >= 3000 && S.mg.M && d.act(S.mg.M, s, m, kit()) !== false; }
    if (m.a === "give" && TALK.includes(S.phase)) return give(p, m);
    if (!wanted(p) || (S.got[id] != null && !["where", "post", "name", "vote", "card"].includes(S.phase))) { if (S.phase === "breath" && m.a === "breath" && !(S.h.sc || {})[id]) { (S.h.sc = S.h.sc || {})[id] = clamp(+m.v || 0, 0, 100); return false; } return false; }
    switch (S.phase) {
      case "card": { const w = p.offer[m.v]; if (!w) return false; p.wish = w; break; }
      case "where": if (!canGo(p).includes(m.v)) return false; (S.h.to = S.h.to || {})[id] = m.v; break;
      case "talk": case "inquest": case "accuse": case "mghow": break;
      case "choose": {
        const l = claim(p.at); if (p.dead) { if (!l.some(q => q.id === m.who)) return false; p.haunt = m.who; break; }
        if (!["share", "steal", "snoop"].includes(m.v)) return false; const who = m.v === "snoop" ? m.who || (l.filter(q => q !== p)[0] || {}).id : undefined; if (m.v === "snoop" && (who === id || !l.some(q => q.id === who))) return false; (S.h.ch = S.h.ch || {})[id] = { a: m.v, who }; break;
      }
      case "post": {
        S.h.out = (S.h.out || []).filter(x => x.from !== id); if (m.v === "plant") { if (id !== S.killer || S.plantUsed || !by(m.who) || m.who === id) return false; S.planted = m.who; S.plantUsed = true; return true; } // planting is as well as a letter, not instead
        if (m.v === "send") { if (!useful(p).some(d => d.who === m.who)) return false; S.h.out.push({ from: id, to: m.who }); } break;
      }
      case "reply": if (!["pay", "no", "name"].includes(m.v) || (m.v === "pay" && p.cash < LETTER) || (m.v === "name" && (!by(m.who) || m.who === id))) return false; (S.h.r = S.h.r || {})[id] = { a: m.v, who: m.who }; break;
      case "name": if (m.who && !by(m.who)) return false; if (id === S.killer) { if (m.who && !S.h.reach.includes(m.who)) return false; S.h.kill = m.who || null; } else if (m.who) p.guess = m.who; break;
      case "vote": if (!by(m.who) || m.who === id) return false; (S.h.v = S.h.v || {})[id] = m.who; break;
      default: return false;
    }
    S.got[id] = 1; return true;
  }
  // Handing something over while people talk. The TV never mentions it.
  function give(p, m) {
    const q = by(m.to); if (!q || q === p) return false;
    if (m.clue) { const c = p.clues.find(x => x.id === m.clue); if (!c) return false; see(q, c, "shown", p.id); note(p, { t: "showed", to: q.id }); return true; }
    const n = Math.floor((+m.n || 0) / 100) * 100; if (n <= 0 || n > p.cash) return false; gain(p, -n, "gift"); gain(q, n, "gift"); p.st.gave += n; note(q, { t: "gift", from: p.id, n }); note(p, { t: "gave", to: q.id, n }); return true;
  }

  /* ---------- playing for bots, and for anybody who has gone or gone quiet ---------- */
  // How likely this player should think everybody else is, from what they have really been shown.
  function belief(p) {
    const o = {}; S.players.forEach(q => { if (q === p) return; let w = q.dead || q.hurt ? 0 : 1; S.seen.forEach(s => { if (!s.near.includes(q.id)) w *= .02; }); p.clues.forEach(c => { if (!c.names.includes(q.id)) w *= .22; }); if (p.crossed.includes(q.id)) w *= .3; o[q.id] = w; }); return o;
  }
  function bot(p) {
    const go = (o = {}) => act(p.id, Object.assign({ k: S.k }, o));
    switch (S.phase) {
      case "card": { const easy = { thief: p.bold, saint: 1 - p.bold }; go({ v: p.offer.map((w, i) => [i, (easy[w.id] || .5) + rnd() * .5]).sort((a, b) => b[1] - a[1])[0][0] }); break; }
      case "where": go({ v: toRoom(p) }); break;
      case "choose": {
        const l = claim(p.at).filter(q => q !== p); if (p.dead) { go({ who: pick(l).id }); break; } const z = now()[p.at], w = p.wish && p.wish.id, thieves = l.reduce((a, q) => a + Math.min(.8, .15 + q.stole * .2), 0) / l.length;
        const v = weigh({ share: w === "saint" ? 9 : 1 + (z.kind === "clue" ? .8 : 0), steal: w === "saint" ? 0 : (w === "thief" ? 1.4 : .5) + p.bold * .9 - thieves * .6 - (z.kind === "clue" ? .5 : 0) + (z.kind === "seal" || z.kind === "heir" ? .35 : 0), snoop: (w === "nosy" || w === "letters" || w === "expose" ? 1 : .45) + (z.kind === "cash" && z.n < 1800 ? .3 : 0) }); go({ v, who: v === "snoop" ? pick(l).id : undefined }); break;
      }
      case "post": {
        if (p.id === S.killer && !S.plantUsed && S.hour > 1 && chance(.6)) { const l = living().filter(q => q !== p && !q.hurt); if (l.length) go({ v: "plant", who: pick(l).id }); }
        const d = useful(p); if (d.length && chance(.85)) go({ v: "send", who: pick(d).who }); else go({ v: "none" }); break;
      }
      case "reply": { const l = Object.keys(p.st.beside).filter(by), sure = l.length === 1; if (sure && chance(.85)) go({ v: "name", who: l[0] }); else if (l.length === 2 && chance(.35)) go({ v: "name", who: weigh(p.st.beside) }); else if (p.cash >= LETTER && chance(.62)) go({ v: "pay" }); else go({ v: l.length ? "name" : "no", who: l.length ? weigh(p.st.beside) : undefined }); break; }
      case "name": {
        if (p.id !== S.killer) { go({ who: weigh(belief(p)) }); break; }
        // The more people near the body the better, and somebody worth robbing.
        const l = S.h.reach.map(id => [id, suspects(by(id)).length, by(id)]).filter(x => x[1] > 1 || S.players.length === 4), best = l.sort((a, b) => b[1] * 1500 + b[2].cash + b[2].seals * 500 - a[1] * 1500 - a[2].cash - a[2].seals * 500 + (rnd() - .5) * 2500)[0]; go({ who: best && (best[1] > 2 || chance(.7)) ? best[0] : null }); break;
      }
      case "vote": { if (p.id === S.killer) { const o = {}; living().forEach(q => { if (q !== p) o[q.id] = q.hurt ? .1 : 1 + S.seen.filter(s => s.near.includes(q.id)).length * 2; }); go({ who: weigh(o) }); break; } const b = Object.entries(belief(p)).map(([id, w]) => [id, w * (.8 + rnd() * .4)]).sort((x, y) => y[1] - x[1]); go({ who: b[0][0] }); break; }
      case "mghow": go(); break;
    }
    if (S.got[p.id] == null) S.got[p.id] = 1;
  }
  function toRoom(p) {
    const l = canGo(p), z = now(), nx = soon(), w = p.wish || {}, last = S.hour === S.hours, crowd = S.players.length / Object.keys(z).length;
    const val = r => { let v = .5; const q = z[r]; if (p.dead) { v = q ? { cash: 2, seal: .6, heir: .4, clue: 2 }[q.kind] : .3; } else if (q) v = { cash: (q.n || 0) / 1000, seal: 3, heir: 3, clue: p.id === S.killer ? 1.2 : 2.2 }[q.kind] / (1 + crowd * .35 * (DOORS.hall[r] < 3 ? 1.2 : .8));
      if (!last && !p.dead) v += Object.keys(nx).filter(n => DOORS[r][n] <= 2).length * .12; if (w.id === "room" && last && w.room === r) v += 6; if (w.id === "tour") { const left = w.rooms.filter(x => !p.st.rooms.includes(x)); if (left.includes(r)) v += 2.2; else if (left.length) v += .9 / Math.min(...left.map(x => DOORS[r][x])); } if (w.id === "tat" && q && q.kind === "heir") v += 2; if (w.id === "friend" && by(w.who) && DOORS[by(w.who).at][r] <= 1) v += .5; return v; };
    return l.map(r => [r, val(r) + rnd() * 1.3]).sort((a, b) => b[1] - a[1])[0][0];
  }
  // Somebody who is here but didn't choose in time gets the least surprising thing.
  function idle(p) { const go = o => act(p.id, Object.assign({ k: S.k }, o)); switch (S.phase) { case "card": go({ v: ri(0, 2) }); break; case "where": go({ v: p.at }); break; case "choose": if (p.dead) go({ who: p.haunt }); else go({ v: "share" }); break; case "post": go({ v: "none" }); break; case "reply": go({ v: "no" }); break; case "name": go({}); break; case "vote": { const l = Object.entries(belief(p)).sort((a, b) => b[1] - a[1]); go({ who: l[0][0] }); break; } } if (S.got[p.id] == null) S.got[p.id] = 1; }

  /* ---------- the two views ---------- */
  function pub() {
    const s = S, d = def(), dawn = s.votes != null; const o = { screen: s.screen, len: s.len, hours: s.hours, hour: s.hour, clock: s.screen === "game" ? clock() : 0, phase: s.phase, k: s.k, d: s.d, rem: Math.max(0, Math.round(s.rem || 0)), total: s.total, paused: s.paused, now: {}, soon: [], seen: (s.seen || []).map(x => x), wait: s.screen === "game" ? waiting().map(p => p.id) : [],
      players: s.players.map(p => ({ id: p.id, name: p.name, char: p.char, on: p.on, at: p.at, dead: p.dead, hurt: p.hurt, seals: p.seals, stole: p.stole })) };
    if (s.screen === "game" && s.hour) { if (["die", "where", "move", "talk", "choose"].includes(s.phase)) { Object.entries(now()).forEach(([r, z]) => { o.now[r] = { kind: z.kind, n: z.n }; }); o.soon = Object.keys(soon()); } }
    if (s.mg && ["mgpick", "mghow", "mg", "mgres"].includes(s.phase)) o.mg = { id: s.mg.id, who: s.mg.who, v: s.mg.v || 0, M: s.mg.M && d.pub ? d.pub(s.mg.M) : null };
    // While it is dark, not even who is still thinking may show.
    if (["dark", "name", "breath"].includes(s.phase)) o.wait = []; if (["post", "reply"].includes(s.phase)) o.wait = [];
    return o;
  }
  function priv(id) {
    const p = by(id), s = S; if (!p || s.screen === "lobby") return null; const o = { k: s.k, kill: s.killer === id ? 1 : 0, cash: p.cash, sec: p.secret, dirt: p.dirt.map(d => [d.who, d.s, +d.used, +(!!by(d.who) && by(d.who).secret === d.s)]), clues: p.clues.map(c => [c.id, c.names.map(n => s.players.findIndex(q => q.id === n)), c.pic, c.hour, c.how, c.from]), heir: p.heir.map(h => [h.id, h.of]), x: p.crossed.map(n => s.players.findIndex(q => q.id === n)), notes: p.notes, got: s.got && s.got[id] != null ? 1 : 0, need: wanted(p) ? 1 : 0 };
    const w = p.wish; if (w) o.wish = Object.assign({}, w, { n: WISHES[w.id].late ? undefined : wishN(p, w), of: wishOf(w) }); else o.offer = p.offer.map(x => Object.assign({}, x, { of: wishOf(x) }));
    if (s.phase === "where") { o.go = canGo(p); o.to = s.h.to && s.h.to[id]; } if (s.phase === "choose" && s.h.ch) o.ch = s.h.ch[id]; if (p.dead) o.haunt = p.haunt; if (p.last) o.last = p.last;
    if (s.phase === "reply" && s.h.letters[id]) o.letter = s.h.letters[id].s; if (s.phase === "name") { o.pick = id === s.killer ? s.h.kill : p.guess; if (id === s.killer) o.reach = s.h.reach.map(v => [v, suspects(by(v)).length]); } if (s.phase === "post") { o.can = useful(p).map(d => d.who); if (id === s.killer) o.plant = s.plantUsed ? 0 : 1; } if (s.phase === "vote" && s.h.v) o.pick = s.h.v[id];
    if (s.phase === "mg" && s.mg.M && def().priv) o.mg = def().priv(s.mg.M, s.mg.who.indexOf(id)); return o;
  }

  return Object.assign(G, { newPlayer, start, dawn, tick, act, next, finish, by, auto, def, pub, priv, waiting, wanted, belief, canGo, clock, length, bot });
}
root.WillRules = { create, MIN, MAX, LENGTHS, ROOMS, PLACES, PEOPLE, DOORS, T, WISHES, DECIDE, TALK, SEAL, LETTER, WISH, REVENGE, RIGHT, AWAY, START_CASH, START_SEALS, isBot };
})(typeof window === "undefined" ? module.exports : window);
