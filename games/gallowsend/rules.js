/* Murder at Gallows End: the rules, with no drawing in them. game.js shows them on the TV, phone.js on the phones, and
 * tools/gallowsend-test/sim.js plays whole games with them in a moment.
 *
 * One player is the killer. Every round somebody is murdered, everybody plays a mini-game, and the winner privately reads a clue
 * that rules out two people, then tells the room what it said. They may lie. If the killer came second they wrote the clue themselves,
 * and once a night they get to do that wherever they came (S.trick), so a killer who is hopeless at the games still has a chance. The room argues and locks somebody in the cellar, who can't touch the next clue. After
 * the last round there is one vote: at least half of the living must name the killer, and a tie lets them go.
 *
 * The game is a list of phases on one clock. tick(ms) runs it, act(id, message) is something a player did, and say(what, data)
 * tells the TV that something happened. Everything that must survive a refresh is in S.
 *
 * SECRETS. S holds everything, so S itself never leaves the TV's page. Two views of it do:
 *   pub()      safe for anybody to see: both TVs draw from it, and so do the phones
 *   priv(id)   one player's own secrets, locked to their phone before it is sent (../thewill/secret.js)
 * S.d is what a phase shows and is always public. Anything hidden that a phase needs goes in S.h. say() is public too. */
(function (root) {
"use strict";
const MIN = 4, MAX = 8, PEOPLE = ["vivienne", "gideon", "hester", "rupert", "cassius", "ivy", "dolores", "tommy"], STAFF = ["chauffeur", "housemaid"];
// By how many are playing. rounds; deaths: how many players are murdered, one a night, on the last nights. Before that it's
// Blackthorns nobody is playing, then the staff. mins: a guess at the whole game.
const PLAN = { 4: { rounds: 5, deaths: 0, mins: 35 }, 5: { rounds: 5, deaths: 1, mins: 38 }, 6: { rounds: 6, deaths: 2, mins: 45 }, 7: { rounds: 6, deaths: 2, mins: 48 }, 8: { rounds: 6, deaths: 3, mins: 50 } };
const OUT = 2, PODIUM = 1; // how many a clue rules out, and how many behind the winner could have got at the envelope
// How long each phase lasts, in ms, unless everybody finishes sooner. talk and plead depend on how many are left.
const T = { intro: 21000, card: 60000, hour: 4200, dark: 5200, name: 20000, body: 11500, mgpick: 5800, mghow: 20000, mg: 120000, mgres: 8500, guess: 22000, read: 40000, claim: 9500, talk: 90000, vote: 28000, cellar: 9000, plead: 18000, final: 32000, unmask: 19000, truth: 9000 };
const DECIDE = ["card", "name", "guess", "read", "vote", "final"], TALK = ["talk", "plead"], HUSH = ["dark", "name"];
const isBot = id => String(id).startsWith("bot-"), clamp = (n, a, b) => Math.max(a, Math.min(b, n)), half = n => Math.ceil(n / 2);
// How the computer plays people. Left to do the sums, bots point at the killer long before a person would, and say so out loud. So they
// mostly go on hunches. hunch: how often a vote ignores the clues. talk: the same for what they say. fresh: a clue that clears somebody
// new is this much less likely, for each of them, than one that clears people already in the clear. self: how often a bot killer’s false clue clears the killer.
const WITS = { hunch: .65, last: .5, talk: .8, fresh: .4, self: .5 };
const choose = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; };

function create({ say = () => {}, rnd = Math.random, S = null, minis = [], recent = [], busy = () => false, wits = WITS }) {
  const pick = a => a[Math.floor(rnd() * a.length)], ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), chance = p => rnd() < p, norm = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.28318 * rnd());
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const best = (l, f) => l.map(x => [x, f(x) + rnd() * 1e-6]).sort((a, b) => b[1] - a[1])[0][0];
  const G = { get S() { return S; }, set S(v) { S = v; }, pick };
  const by = id => S.players.find(p => p.id === id), auto = p => isBot(p.id) || !p.on, living = () => S.players.filter(p => !p.dead), alive = () => living().map(p => p.id), killer = () => by(S.killer), plan = () => PLAN[S.players.length] || PLAN[MIN];

  const newPlayer = (id, name, char) => ({ id, name, char, on: true, dead: 0, saw: [], feel: {} });
  function start() {
    const was = S, n = was.players.length, P = PLAN[n];
    S = Object.assign({}, was, { v: 1, screen: "game", rounds: P.rounds, round: 0, players: was.players.map(p => Object.assign(newPlayer(p.id, p.name, p.char), { on: p.on, pub: p.pub })), k: was.k || 0, paused: false, killer: null, claims: [], truth: [], locked: null, winner: null, votes: null, caught: null, need: 0, mg: null, used: [], kinds: [], got: {}, h: {}, d: {} });
    S.killer = pick(S.players).id; S.trick = ri(2, P.rounds - 2); /* the first round it can happen. 0 once it has */ const free = PEOPLE.filter(c => !S.players.some(p => p.char === c)), staff = Math.min(STAFF.length, P.rounds - P.deaths - free.length); // one more than will die, so there is always a choice
    S.spare = free.map(char => ({ id: "x-" + char, char, dead: 0 })).concat(shuffle(STAFF).slice(0, Math.max(0, staff)).map(char => ({ id: "x-" + char, char, dead: 0, staff: 1 })));
    // A bot's hunches: how shifty each of the others looks to it, for the whole game. Pure guesswork.
    S.players.forEach(p => S.players.forEach(q => { if (q !== p) p.feel[q.id] = norm(); }));
    enter("intro");
  }
  const clock = (r = S.round) => (22 - (S.rounds - 5) + r - 1) % 24;

  /* ---------- running the clock ---------- */
  function enter(phase, d = {}, ms, h = {}) { S.k++; S.phase = phase; S.d = d; S.h = h; S.got = {}; S.total = S.rem = ms || T[phase]; S.over = 0; S.plans = {}; say("phase", { phase }); }
  // Who still has something to do in this phase.
  function wanted(p) {
    if (p.dead) return false;
    switch (S.phase) { case "card": case "name": case "guess": case "vote": case "final": case "mghow": return true; case "read": return S.d.by === p.id; case "talk": return !auto(p); case "plead": return S.d.who === p.id && !auto(p); default: return false; }
  }
  const waiting = () => S.players.filter(p => wanted(p) && S.got[p.id] == null);
  // The night never moves on in the middle of somebody's sentence: busy() says a voice is still going. Never held for more than 12 seconds,
  // and never when somebody has pressed Next, which arrives as tick(0).
  const held = ms => ms > 0 && (S.over = (S.over || 0) + ms) < 12000 && busy();
  function tick(ms) {
    if (S.screen !== "game" || S.paused) return false; const k = S.k; S.rem -= ms; const gone = S.total - S.rem, asks = DECIDE.includes(S.phase) || S.phase === "mghow";
    if (S.phase === "mg") { if (mini()) return true; if (S.k !== k) return true; }
    else if (asks) for (const p of S.players) if (auto(p) && wanted(p) && S.got[p.id] == null) { const at = S.plans[p.id] = S.plans[p.id] || 1800 + rnd() * Math.min(8000, S.total * .4); if (gone > at) { bot(p); if (S.k !== k) return true; } }
    if (S.rem <= 0) { if (held(ms)) { S.rem = 0; return false; } S.players.forEach(p => { if (S.k === k && DECIDE.includes(S.phase) && wanted(p) && S.got[p.id] == null) idle(p); }); if (S.k === k) next(); return true; }
    if ((asks || TALK.includes(S.phase)) && !waiting().length && gone > (TALK.includes(S.phase) ? quiet() : S.phase === "name" ? 7000 : 1500) && !held(ms)) { next(); return true; }
    return S.k !== k;
  }
  // With only bots left to talk, their lines still need reading.
  const quiet = () => S.phase === "plead" ? (auto(by(S.d.who)) ? 6500 : 1000) : living().every(auto) ? 2500 + (S.d.said || []).length * 3600 : 1500;
  function next() {
    switch (S.phase) {
      case "intro": return enter("card"); case "card": return begin(1); case "hour": return S.round > 1 ? enter("dark") : pickMini();
      case "dark": { const can = victims(); if (can.length > 1) return enter("name", { can, last: players() }); S.d = { can }; S.h = {}; return murder(); } // nobody is asked to choose from a list of one
     case "name": return murder(); case "body": return pickMini();
      case "mgpick": return enter("mghow"); case "mghow": return play(); case "mg": return over(); case "mgres": return envelope();
      case "guess": return open(); case "read": return tell(); case "claim": return enter("talk", { said: chat() }, T.talk + (living().length - 4) * 15000);
      case "talk": if (S.round < S.rounds) return enter("vote"); S.queue = shuffle(alive()); return plead();
      case "vote": return cellar(); case "cellar": return begin(S.round + 1); case "plead": return plead(); case "final": return unmask(); case "unmask": return enter("truth", { l: S.truth, killer: S.killer, caught: S.caught }, T.truth + S.truth.length * 2600); case "truth": return finish();
    }
  }
  function begin(n) { S.round = n; S.winner = null; enter("hour"); }

  /* ---------- murder ---------- */
  const players = () => S.round > S.rounds - plan().deaths, victims = () => players() ? alive() : S.spare.filter(x => !x.dead).map(x => x.id);
  function murder() {
    const l = S.d.can.filter(id => id !== S.killer), id = l.includes(S.h.kill) ? S.h.kill : pick(l), v = by(id) || S.spare.find(x => x.id === id); v.dead = S.round; if (S.locked === id) S.locked = null;
    enter("body", { who: id, char: v.char, staff: v.staff ? 1 : 0, player: by(id) ? 1 : 0 }); say("died", { id });
  }

  /* ---------- mini-games ---------- */
  // Everybody alive plays. Steady hands, bluffs and nerve take turns, and nothing comes up twice in a game.
  function pickMini() {
    if (!S.kinds.length) S.kinds = shuffle(["hand", "bluff", "nerve"]); const kind = S.kinds.shift(), fresh = d => !S.used.includes(d.id), old = d => recent.indexOf(d.id); let l = minis.filter(d => d.kind === kind && fresh(d)); if (!l.length) l = minis.filter(fresh); if (!l.length) l = minis;
    const d = shuffle(l).sort((a, b) => old(a) - old(b))[0]; S.used.push(d.id); S.mg = { id: d.id, who: alive(), M: null }; say("used", { id: d.id }); enter("mgpick", { id: d.id });
  }
  const def = () => S.mg && minis.find(d => d.id === S.mg.id);
  const kit = () => ({ n: S.mg.who.length, rnd, pick, shuffle, ri, chance, clamp, bot: s => { const p = by(S.mg.who[s]); return !p || auto(p); }, say: (what, d) => say("mg-" + what, d || {}), changed: () => { S.mg.v = (S.mg.v || 0) + 1; } });
  function play() { const d = def(), ms = d.ms || T.mg; S.mg.M = d.begin(kit()); enter("mg", { id: d.id }, ms + 3000); }
  function mini() { const d = def(), gone = S.total - S.rem; if (gone < 3000) return false; const dt = Math.min(250, gone - (S.mg.at || 3000)); S.mg.at = gone; const v = S.mg.v; d.tick(S.mg.M, dt, kit()); if (d.over(S.mg.M)) { over(); return true; } return S.mg.v !== v; }
  // Nobody shares a place: a draw is settled by luck, because only one of them can open the envelope.
  function over() {
    const d = def(), sc = d.scores(S.mg.M, kit()), luck = sc.map(() => rnd()), order = S.mg.who.map((id, i) => i).sort((a, b) => sc[b] - sc[a] || luck[a] - luck[b]);
    const l = order.map(i => ({ id: S.mg.who[i], sc: d.score ? d.score(S.mg.M, i) : undefined })); S.mg.M = null; enter("mgres", { id: d.id, l }); say("mgres", { l });
  }

  /* ---------- the clue ---------- */
  // The best placed who isn't in the cellar opens the envelope. Whoever came next could have got to it first.
  function envelope() {
    const l = S.d.l.map(x => x.id).filter(id => id !== S.locked), win = l[0], pod = l.slice(1, 1 + PODIUM); S.winner = S.d.l[0].id;
    enter("guess", { by: win, pod, can: alive(), locked: S.locked }, 0, { real: deal(), trick: S.trick && S.round >= S.trick && win !== S.killer && !pod.includes(S.killer) && S.locked !== S.killer ? 1 : 0 });
  }
  const forger = () => S.d.pod.includes(S.killer) || !!S.h.trick, pair = (v, can) => Array.isArray(v) && v.length === OUT && v[0] !== v[1] && v.every(id => can.includes(id));
  // The real clue: two innocent people, more often than not ones an earlier clue has cleared.
  function deal() {
    const done = S.truth.flatMap(t => t.real), good = shuffle(alive().filter(id => id !== S.killer)), left = x => good.some(id => !done.includes(id) && !x.includes(id)); let l = pairs(good);
    if ((S.players.length > MIN || S.round <= 2) && l.some(left)) l = l.filter(left); /* the true clues never clear everybody but the killer. Four players would see the same clue all night, so there it's only for the start */ const w = l.map(x => Math.pow(wits.fresh, x.filter(id => !done.includes(id)).length)); let r = rnd() * w.reduce((a, b) => a + b, 0);
    return l[Math.max(0, w.findIndex(x => (r -= x) <= 0))];
  }
  function open() {
    const { by: id, pod } = S.d, forged = forger(); if (S.h.trick) S.trick = 0; const real = S.h.real, shown = forged ? S.h.forge || story(id, pod) : real; by(id).saw.push({ r: S.round, out: shown }); if (forged) killer().saw.push({ r: S.round, out: shown, mine: 1 });
    enter("read", { by: id, pod, can: alive() }, 0, { real, shown, forged });
  }
  function tell() {
    const { by: id, pod } = S.d, out = S.h.says || S.h.shown, same = (a, b) => a.every(x => b.includes(x)); S.truth.push({ r: S.round, by: id, real: S.h.real, shown: S.h.shown, says: out, forged: S.h.forged ? 1 : 0, lied: same(out, S.h.shown) ? 0 : 1 });
    const c = { r: S.round, by: id, pod, out, all: alive() }; S.claims.push(c); enter("claim", c); say("claim", { id });
  }

  /* ---------- the cellar ---------- */
  const count = v => { const n = {}; Object.values(v).forEach(id => { n[id] = (n[id] || 0) + 1; }); return n; };
  function cellar() {
    const v = S.h.v || {}, n = count(v), top = Math.max(0, ...Object.values(n)), l = Object.keys(n).filter(id => n[id] === top); let who = l[0], tie = 0;
    // A draw is settled by the mini-game's winner: by their own vote if it was for one of them, or else the one they'd least trust.
    if (l.length > 1) { tie = 1; const w = by(S.winner); who = w && l.includes(v[w.id]) ? v[w.id] : best(l.filter(id => !w || id !== w.id), id => w ? belief(w)[id] || 0 : 0); } S.locked = who || null;
    enter("cellar", { v, n, who, tie: tie ? S.winner : null }, T.cellar + living().length * 700); say("cellar", { id: who });
  }

  /* ---------- the end ---------- */
  function plead() { const id = (S.queue || []).shift(); if (!id) { S.need = half(living().length); return enter("final", { need: S.need }); } enter("plead", { who: id, left: S.queue.length, line: auto(by(id)) ? ri(0, 99) : null }); }
  function dawn() { if (S.screen !== "game" || S.votes || ["plead", "final"].includes(S.phase)) return; S.mg = null; S.round = S.round || 1; S.queue = shuffle(alive()); plead(); }
  function unmask() {
    S.votes = S.h.v || {}; const n = count(S.votes), k = n[S.killer] || 0; S.caught = k >= S.need && !Object.keys(n).some(id => id !== S.killer && n[id] >= k);
    enter("unmask", { v: S.votes, n, need: S.need, killer: S.killer, caught: S.caught }); say("unmask", { caught: S.caught, id: S.killer });
  }
  function finish() { S.screen = "final"; enter("over", { killer: S.killer, caught: S.caught, l: S.truth, v: S.votes }, 1e9); say("final", { caught: S.caught }); }

  /* ---------- what players do ---------- */
  // m.k is the phase the phone was looking at, so a late tap never counts for the next screen. Gives true if it did something.
  function act(id, m) {
    const p = by(id); if (!p || S.screen !== "game" || S.paused || p.dead || m.k !== S.k) return false;
    if (S.phase === "mg") { const s = S.mg.who.indexOf(id), d = def(); return s >= 0 && S.total - S.rem >= 3000 && !!S.mg.M && d.act(S.mg.M, s, m, kit()) !== false; }
    if (!wanted(p)) return false; const { d, h } = S;
    switch (S.phase) {
      case "card": case "talk": case "plead": case "mghow": break;
      // The killer is choosing who dies. Everybody else is only guessing who will, on the same screen.
      case "name": if (!d.can.includes(m.who) || m.who === id) return false; if (id === S.killer) h.kill = m.who; else (h.g = h.g || {})[id] = m.who; break;
      case "guess": if (!pair(m.v, d.can)) return false; if (id === S.killer && forger()) h.forge = m.v.slice(); (h.g = h.g || {})[id] = m.v.slice(); break;
      case "read": if (S.got[id] != null || !pair(m.v, d.can)) return false; h.says = m.v.slice(); break;
      case "vote": case "final": { const q = by(m.who); if (!q || q === p || q.dead) return false; (h.v = h.v || {})[id] = m.who; break; }
      default: return false;
    }
    S.got[id] = 1; return true;
  }

  /* ---------- playing for bots, and for anybody who has gone or gone quiet ---------- */
  // How likely each of the living is to be the killer, going only by what everybody has been told. me: they know it wasn't them.
  // A clue read out by an innocent is right, unless the killer was close enough behind to swap it.
  function odds(me, all = alive(), claims = S.claims) {
    const o = {}, luck = 1 / Math.max(1, S.rounds - 2); let sum = 0; all.forEach(j => { // w: they haven't used their one free swap yet. u: they have
      if (j === me) return; let w = 1, u = 0; for (const c of claims) { const n = c.all.length, says = c.out.includes(j), others = choose(n, OUT), fake = says ? wits.self / choose(n - 1, OUT - 1) : (1 - wits.self) / choose(n - 1, OUT), near = c.by === j || c.pod.includes(j), h = c.by === j ? 1 / others : near ? fake : says ? 0 : 1 / choose(n - 1, OUT), p = near || c.r < 2 ? 0 : luck; u = u * h + w * p * fake; w *= h * (1 - p); }
      o[j] = w + u; sum += w + u; }); if (!sum) Object.keys(o).forEach(j => { o[j] = 1; sum++; }); Object.keys(o).forEach(j => { o[j] /= sum; }); return o;
  }
  // The same, with a hunch mixed in, so that bots don't all think alike or work it out like a computer.
  const belief = p => { const o = odds(p.id === S.killer ? null : p.id); delete o[p.id]; Object.keys(o).forEach(j => { o[j] = (o[j] + .03) * Math.exp(.75 * (p.feel[j] || 0)); }); return o; };
  // Who a bot votes for: sometimes what the clues say, and more often its hunch.
  function accuse(p) { const b = belief(p), l = Object.keys(b); return p.id !== S.killer && chance(S.phase === "final" ? wits.last : wits.hunch) ? best(l, id => p.feel[id]) : best(l, id => b[id]); }
  const pairs = l => l.flatMap((a, i) => l.slice(i + 1).map(b => [a, b]));
  // What a bot killer wants everybody to believe a clue said. Clearing themselves every time would give them away to anybody keeping count,
  // so about half the time they clear two others and look honest.
  function story(reader, pod) {
    const all = alive(), self = chance(wits.self), l = pairs(all).filter(x => x.includes(S.killer) === self); if (chance(.5)) return pick(l);
    return best(l, out => -(odds(null, all, S.claims.concat({ r: S.round, by: reader, pod, out, all }))[S.killer] || 0));
  }
  function bot(p) {
    const go = o => act(p.id, Object.assign({ k: S.k }, o)), k = p.id === S.killer, d = S.d;
    switch (S.phase) {
      case "name": { const l = d.can.filter(id => id !== p.id); go({ who: k && d.last && chance(.6) ? best(l, id => -(odds(null, alive().filter(x => x !== id))[p.id] || 0)) : pick(l) }); break; }
      case "guess": go({ v: k && forger() ? story(d.by, d.pod) : shuffle(d.can).slice(0, OUT) }); break;
      case "read": go({ v: k ? story(p.id, d.pod) : S.h.shown }); break;
      case "vote": case "final": go({ who: accuse(p) }); break;
      default: go({});
    }
    if (S.got[p.id] == null) S.got[p.id] = 1;
  }
  // Somebody who is here but didn't choose in time gets the least surprising thing.
  function idle(p) { const o = { k: S.k }; if (S.phase === "read") act(p.id, Object.assign(o, { v: S.h.shown })); else if (S.phase === "guess") { if (!S.h.forge) S.got[p.id] = 1; } else if (["vote", "final"].includes(S.phase)) act(p.id, Object.assign(o, { who: accuse(p) })); if (S.got[p.id] == null) S.got[p.id] = 1; }

  // What the bots say while everybody argues, up to three of them. why: something anybody could have noticed (words.js has the words).
  function chat() {
    const o = [], done = []; shuffle(living().filter(auto)).forEach(p => {
      if (o.length >= 3) return; const b = belief(p), gut = chance(wits.talk), t = best(Object.keys(b), id => (gut ? Math.exp(p.feel[id] || 0) : b[id]) * (done.includes(id) ? .3 : 1)), mine = S.claims.filter(c => c.by === t), why = [];
      if (mine.some(c => c.out.includes(t))) why.push("self", "self"); if (S.claims.filter(c => c.pod.includes(t)).length > 1) why.push("near"); if (S.locked === t) why.push("again"); if (S.claims.length > 1 && !S.claims.some(c => c.out.includes(t))) why.push("uncleared"); if (mine.length > 1) why.push("wins");
      const last = S.claims[S.claims.length - 1]; if (last && last.by !== t && last.pod.includes(t) && last.out.includes(t)) why.push("handy", "handy"); done.push(t); o.push({ who: p.id, at: t, why: why.length ? pick(why) : "gut", i: ri(0, 99) }); }); return o;
  }

  /* ---------- the two views ---------- */
  function pub() {
    const s = S, g = s.screen === "game", on = s.screen !== "lobby", d = def(), o = { screen: s.screen, rounds: s.rounds, round: s.round, clock: on && s.round ? clock() : 0, phase: s.phase, k: s.k, d: s.d, rem: Math.max(0, Math.round(s.rem || 0)), total: s.total, paused: s.paused, claims: s.claims || [], need: s.need, wait: g && !HUSH.includes(s.phase) ? waiting().map(p => p.id) : [],
      players: s.players.map(p => ({ id: p.id, name: p.name, char: p.char, on: p.on, dead: p.dead, locked: on && s.locked === p.id ? 1 : 0 })), spare: on ? s.spare : [] };
    if (g && s.mg && ["mgpick", "mghow", "mg", "mgres"].includes(s.phase)) o.mg = { id: s.mg.id, who: s.mg.who, v: s.mg.v || 0, M: s.mg.M && d.pub ? d.pub(s.mg.M) : null };
    return o;
  }
  function priv(id) {
    const p = by(id), s = S; if (!p || s.screen === "lobby") return null; const o = { k: s.k, kill: s.killer === id ? 1 : 0, got: s.got && s.got[id] != null ? 1 : 0, need: wanted(p) ? 1 : 0, saw: p.saw };
    if (s.screen !== "game" || p.dead) return o;
    if (s.phase === "name") o.pick = o.kill ? s.h.kill : (s.h.g || {})[id]; if (s.phase === "guess") { o.pick = (s.h.g || {})[id]; if (o.kill && forger()) o.forge = 1; }
    if (s.phase === "read" && s.d.by === id) o.clue = s.h.shown; if (["vote", "final"].includes(s.phase)) o.pick = (s.h.v || {})[id]; if (s.phase === "mg" && s.mg.M && def().priv) { const seat = s.mg.who.indexOf(id); if (seat >= 0) o.mg = def().priv(s.mg.M, seat); } return o;
  }
  return Object.assign(G, { newPlayer, start, dawn, tick, act, next, by, auto, def, pub, priv, waiting, wanted, odds, belief, story, clock, living, bot });
}
root.GallowsRules = { create, PLAN, PEOPLE, STAFF, MIN, MAX, OUT, PODIUM, DECIDE, TALK, HUSH, WITS, isBot, T };
})(typeof window === "undefined" ? module.exports : window);
