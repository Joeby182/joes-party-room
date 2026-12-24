/* The sabotage game ("Who's Got the Knife?"): the rules, with no drawing in them. game.js shows them on the TV, phone.js on the phones,
 * and tools/knife-test/sim.js plays whole nights with them in a moment.
 *
 * One player is the killer. Every round somebody on the staff is in danger, and everybody plays one mini-game TOGETHER to save them.
 * Pull it off and they live. If it goes wrong they die, whether the killer ruined it or somebody honest did, and nobody ever says which.
 * Then the room argues and votes. If more than half point at the same person, that person is unmasked. An innocent one is cleared until
 * the next killer. The killer is caught, carries on as an ordinary player, and somebody picked at random secretly picks up the knife.
 * Nobody playing ever dies or goes out. Points are kept secret until dawn, because they would say who the killer was.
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
const MIN = 4, MAX = 8, PEOPLE = ["vivienne", "gideon", "hester", "rupert", "cassius", "ivy", "dolores", "tommy"];
// The staff: who gets saved or murdered. At least as many as the longest night has rounds.
const STAFF = ["chauffeur", "housemaid", "butler", "gardener", "nanny", "tuner", "postman"];
// By how many are playing. prize: what the killer makes when a game is ruined and they aren't caught. mins: a guess at the whole game.
const PLAN = { 4: { rounds: 5, prize: 3, mins: 25 }, 5: { rounds: 5, prize: 3, mins: 27 }, 6: { rounds: 6, prize: 3, mins: 33 }, 7: { rounds: 6, prize: 3, mins: 35 }, 8: { rounds: 7, prize: 3, mins: 42 } };
const GOOD = 1, RIGHT = 1; // for everybody honest when a game goes well, and for voting for the killer
// How long each phase lasts, in ms, unless everybody finishes sooner. talk depends on how many are playing.
const T = { intro: 17000, danger: 9000, check: 45000, mghow: 25000, mg: 120000, fate: 9500, talk: 75000, vote: 30000, reveal: 9000, truth: 6000 };
const DECIDE = ["check", "vote"], TALK = ["talk"], NOBODY = "none";
const isBot = id => String(id).startsWith("bot-"), clamp = (n, a, b) => Math.max(a, Math.min(b, n));

function create({ say = () => {}, rnd = Math.random, S = null, minis = [], recent = [], busy = () => false }) {
  const pick = a => a[Math.floor(rnd() * a.length)], ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), chance = p => rnd() < p, norm = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.28318 * rnd());
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const best = (l, f) => l.map(x => [x, f(x) + rnd() * 1e-6]).sort((a, b) => b[1] - a[1])[0][0];
  const G = { get S() { return S; }, set S(v) { S = v; }, pick };
  const by = id => S.players.find(p => p.id === id), auto = p => isBot(p.id) || !p.on, plan = () => PLAN[S.players.length] || PLAN[MIN];

  const newPlayer = (id, name, char) => ({ id, name, char, on: true, sus: {} });
  function start() {
    const was = S, P = PLAN[was.players.length];
    S = Object.assign({}, was, { v: 1, screen: "game", rounds: P.rounds, round: 0, players: was.players.map(p => Object.assign(newPlayer(p.id, p.name, p.char), { on: p.on, pub: p.pub })), k: was.k || 0, paused: false, killer: null, hunt: 0, cleared: [], staff: shuffle(STAFF).slice(0, P.rounds).map(char => ({ char, end: "" })), log: [], mg: null, used: [], got: {}, h: {}, d: {} });
    newKiller(); enter("intro");
  }
  // Anybody but the one who has just been caught, because the TV says that somebody else has the knife. So everybody knows it isn’t them.
  function newKiller() { const was = S.killer; S.killer = pick(S.players.filter(p => p.id !== was)).id; S.hunt++; S.cleared = was ? [was] : []; S.players.forEach(p => S.players.forEach(q => { if (q !== p) p.sus[q.id] = norm() * .35; })); }

  /* ---------- running the clock ---------- */
  function enter(phase, d = {}, ms, h = {}) { S.k++; S.phase = phase; S.d = d; S.h = h; S.got = {}; S.total = S.rem = ms || T[phase]; S.over = 0; S.plans = {}; say("phase", { phase }); }
  const wanted = p => ["check", "vote", "mghow"].includes(S.phase) || (S.phase === "talk" && !auto(p));
  const waiting = () => S.players.filter(p => wanted(p) && S.got[p.id] == null);
  // The night never moves on in the middle of somebody's sentence: busy() says a voice is still going. Never held for more than 12 seconds,
  // and never when somebody has pressed Next, which arrives as tick(0).
  const held = ms => ms > 0 && (S.over = (S.over || 0) + ms) < 12000 && busy();
  function tick(ms) {
    if (S.screen !== "game" || S.paused) return false; const k = S.k; S.rem -= ms; const gone = S.total - S.rem, asks = DECIDE.includes(S.phase) || S.phase === "mghow";
    if (S.phase === "mg") { if (mini()) return true; if (S.k !== k) return true; }
    else if (asks) for (const p of S.players) if (auto(p) && S.got[p.id] == null) { const at = S.plans[p.id] = S.plans[p.id] || 1800 + rnd() * Math.min(8000, S.total * .4); if (gone > at) { bot(p); if (S.k !== k) return true; } }
    if (S.rem <= 0) { if (held(ms)) { S.rem = 0; return false; } if (S.phase === "vote") S.players.forEach(p => { if (S.got[p.id] == null) (S.h.v = S.h.v || {})[p.id] = auto(p) ? accuse(p) : NOBODY; }); next(); return true; }
    if ((asks || S.phase === "talk") && !waiting().length && gone > (S.phase === "talk" ? quiet() : S.phase === "check" ? 6000 : 1500) && !held(ms)) { next(); return true; }
    return S.k !== k;
  }
  // With only bots left to talk, their lines still need reading.
  const quiet = () => S.players.every(auto) ? 2500 + (S.d.said || []).length * 3600 : 1500;
  function next() {
    switch (S.phase) {
      case "intro": return begin(1); case "danger": return enter("check", { fresh: S.d.fresh }); case "check": return pickMini(); case "mghow": return play(); case "mg": return over();
      case "fate": return enter("talk", { id: S.d.id, ok: S.d.ok, end: S.d.end, said: chat(S.d) }, T.talk + (S.players.length - 4) * 10000);
      case "talk": return enter("vote", { can: S.players.map(p => p.id).filter(id => !S.cleared.includes(id)) }); case "vote": return reveal();
      case "reveal": return S.round < S.rounds ? begin(S.round + 1) : enter("truth", { l: S.log }, T.truth + S.log.length * 2600); case "truth": return finish();
    }
  }
  // fresh: somebody was caught last time, so there's a new killer. The very first round counts as one too.
  function begin(n) { const last = S.log[S.log.length - 1], fresh = !last || last.caught ? 1 : 0; if (last && last.caught) newKiller(); S.round = n; enter("danger", { who: S.staff[n - 1].char, fresh }); }

  /* ---------- mini-games ---------- */
  function pickMini() {
    const last = S.used[S.used.length - 1], seen = d => S.used.filter(x => x === d.id).length, few = Math.min(...minis.map(seen)); let l = minis.filter(d => seen(d) === few && (minis.length < 2 || d.id !== last)); if (!l.length) l = minis.filter(d => d.id !== last);
    const d = shuffle(l).sort((a, b) => recent.indexOf(a.id) - recent.indexOf(b.id))[0]; S.used.push(d.id); S.mg = { id: d.id, who: S.players.map(p => p.id), M: null }; say("used", { id: d.id }); enter("mghow", { id: d.id });
  }
  const def = () => S.mg && minis.find(d => d.id === S.mg.id);
  // foe: is this seat the killer's? Only for playing bots with. A mini-game must never put it in M, or in anything it says.
  const kit = () => ({ n: S.mg.who.length, rnd, pick, shuffle, ri, chance, clamp, norm, bot: s => { const p = by(S.mg.who[s]); return !p || auto(p); }, foe: s => S.mg.who[s] === S.killer, say: (what, d) => say("mg-" + what, d || {}), changed: () => { S.mg.v = (S.mg.v || 0) + 1; } });
  function play() { const d = def(); S.mg.M = d.begin(kit()); enter("mg", { id: d.id }, (d.ms || T.mg) + 3000); }
  function mini() { const d = def(), gone = S.total - S.rem; if (gone < 3000) return false; const dt = Math.min(250, gone - (S.mg.at || 3000)); S.mg.at = gone; const v = S.mg.v; d.tick(S.mg.M, dt, kit()); if (d.over(S.mg.M)) { over(); return true; } return S.mg.v !== v; }
  function over() {
    const d = def(); if (S.mg.M.ph !== "end") { S.mg.M.ph = "end"; S.mg.M.ok = 0; } // skipped, or out of time: a job that isn't finished has gone wrong
    const ok = d.won(S.mg.M) ? 1 : 0, end = d.pub(S.mg.M), who = S.staff[S.round - 1]; who.end = ok ? "saved" : "dead"; const clues = d.clues(end); // what anybody could make of it, for the bots
    S.players.forEach(p => S.mg.who.forEach((id, s) => { if (id !== p.id) p.sus[id] = (p.sus[id] || 0) + clues[s] * (.4 + rnd() * .5) + norm() * .5; }));
    S.log.push({ r: S.round, id: d.id, who: who.char, ok, killer: S.killer, caught: 0, v: null }); S.mg.M = null; enter("fate", { id: d.id, who: who.char, ok, end }); say("fate", { ok });
  }

  /* ---------- the vote ---------- */
  const count = v => { const n = {}; Object.values(v).forEach(id => { if (id !== NOBODY) n[id] = (n[id] || 0) + 1; }); return n; };
  function reveal() {
    const v = S.h.v || {}, n = count(v), need = Math.floor(S.players.length / 2) + 1, who = Object.keys(n).find(id => n[id] >= need) || null, caught = who === S.killer ? 1 : 0, L = S.log[S.log.length - 1]; L.v = v; L.out = who; L.caught = caught;
    if (who && !caught) S.cleared.push(who); enter("reveal", { v, n, need, who, caught, last: S.round === S.rounds ? 1 : 0 }, T.reveal + S.players.length * 800); say("reveal", { who, caught });
  }

  /* ---------- the end ---------- */
  // Worked out from the log, so nothing secret has to be kept up to date along the way.
  function points() {
    const o = {}; S.players.forEach(p => { o[p.id] = 0; }); const prize = plan().prize;
    S.log.forEach(L => S.players.forEach(p => { if (p.id === L.killer) o[p.id] += !L.ok && !L.caught && L.v ? prize : 0; else o[p.id] += (L.ok ? GOOD : 0) + (L.v && L.v[p.id] === L.killer ? RIGHT : 0); })); return o;
  }
  function finish() { const o = points(), l = S.players.map(p => ({ id: p.id, n: o[p.id], knife: S.log.filter(L => L.killer === p.id).length })).sort((a, b) => b.n - a.n); S.screen = "final"; enter("over", { l, saved: S.log.filter(L => L.ok).length, dead: S.log.filter(L => !L.ok).length, caught: S.log.filter(L => L.caught).length }, 1e9); say("final", {}); }
  // A night cut short still ends properly.
  function dawn() { if (S.screen !== "game" || S.phase === "truth") return; S.mg = null; S.log = S.log.filter(L => L.v); if (!S.log.length) return finish(); enter("truth", { l: S.log }, T.truth + S.log.length * 2600); }

  /* ---------- what players do ---------- */
  // m.k is the phase the phone was looking at, so a late tap never counts for the next screen. Gives true if it did something.
  function act(id, m) {
    const p = by(id); if (!p || S.screen !== "game" || S.paused || m.k !== S.k) return false;
    if (S.phase === "mg") { const s = S.mg.who.indexOf(id), d = def(); return s >= 0 && S.total - S.rem >= 3000 && !!S.mg.M && d.act(S.mg.M, s, m, kit()) !== false; }
    if (!wanted(p)) return false;
    if (S.phase === "vote") { if (m.who !== NOBODY && (m.who === id || !S.d.can.includes(m.who))) return false; (S.h.v = S.h.v || {})[id] = m.who; }
    S.got[id] = 1; return true;
  }

  /* ---------- playing for bots, and for anybody who has gone or gone quiet ---------- */
  // Who a bot suspects: what it saw in the games, plus a hunch. A bot killer goes along with whoever everybody else suspects.
  function accuse(p) {
    const l = S.d.can.filter(id => id !== p.id); if (!l.length) return NOBODY;
    if (p.id === S.killer) return best(l, id => S.players.reduce((t, q) => t + (q.id === id ? 0 : q.sus[id] || 0), 0));
    const others = id => S.players.filter(q => q !== p && q.id !== id && q.id !== S.killer).reduce((t, q) => t + (q.sus[id] || 0), 0) / Math.max(1, S.players.length - 2), f = id => (p.sus[id] || 0) + others(id) * .5, who = best(l, f), mean = l.reduce((t, id) => t + f(id), 0) / l.length; return l.length > 1 && f(who) - mean < .45 ? NOBODY : who;
  }
  function bot(p) { act(p.id, { k: S.k, who: S.phase === "vote" ? accuse(p) : undefined }); S.got[p.id] = 1; }
  // What the bots say while everybody argues, up to three of them. why: something anybody could have seen (words.js has the words).
  function chat(d) {
    const g = minis.find(x => x.id === d.id), o = [], done = [], clues = g.clues(d.end); shuffle(S.players.filter(auto)).slice(0, 3).forEach(p => { const l = S.players.map(q => q.id).filter(id => id !== p.id && !S.cleared.includes(id)); if (!l.length) return; const t = best(l, id => (p.id === S.killer ? S.players.reduce((n, q) => n + (q.id === id ? 0 : q.sus[id] || 0), 0) / 3 : p.sus[id] || 0) - (done.includes(id) ? 1 : 0)); done.push(t); o.push({ who: p.id, at: t, why: clues[S.mg.who.indexOf(t)] > .35 ? d.id : "gut", i: ri(0, 99) }); }); return o;
  }

  /* ---------- the two views ---------- */
  function pub() {
    const s = S, g = s.screen === "game", on = s.screen !== "lobby", d = def(), o = { screen: s.screen, rounds: s.rounds, round: s.round, hunt: s.hunt, phase: s.phase, k: s.k, d: s.d, rem: Math.max(0, Math.round(s.rem || 0)), total: s.total, paused: s.paused, wait: g ? waiting().map(p => p.id) : [], staff: on ? s.staff.map((x, i) => i < s.round ? { char: x.char, end: s.phase === "mg" ? "" : x.end } : null) : [],
      players: s.players.map(p => ({ id: p.id, name: p.name, char: p.char, on: p.on, clear: on && s.cleared.includes(p.id) ? 1 : 0 })) };
    if (g && s.mg && ["mghow", "mg", "fate", "talk"].includes(s.phase)) o.mg = { id: s.mg.id, who: s.mg.who, v: s.mg.v || 0, M: s.mg.M && d.pub ? d.pub(s.mg.M) : null };
    return o;
  }
  function priv(id) {
    const p = by(id), s = S; if (!p || s.screen === "lobby") return null; const o = { k: s.k, kill: s.killer === id ? 1 : 0, got: s.got && s.got[id] != null ? 1 : 0, need: s.screen === "game" && wanted(p) ? 1 : 0 };
    if (s.phase === "vote") o.pick = (s.h.v || {})[id]; if (s.phase === "mg" && s.mg.M && def().priv) { const seat = s.mg.who.indexOf(id); if (seat >= 0) o.mg = def().priv(s.mg.M, seat); } return o;
  }
  return Object.assign(G, { newPlayer, start, dawn, tick, act, next, by, auto, def, pub, priv, waiting, wanted, points, accuse, bot });
}
root.KnifeRules = { create, PLAN, PEOPLE, STAFF, MIN, MAX, GOOD, RIGHT, NOBODY, DECIDE, TALK, isBot, T };
})(typeof window === "undefined" ? module.exports : window);
