/* "Who Killed Uncle Mortimer?": the rules, with no drawing in them. They are the original board game's, kept as they are.
 * game.js shows them on the TV, phone.js on the phones, and tools/mortimer-test/sim.js plays whole games with them in a moment.
 *
 * One suspect, one weapon and one room go in the envelope. The other 18 cards are dealt out, all of them, even if some get one more.
 * On your turn: roll two dice and move, or take a secret passage from a corner room, or, if somebody else's question dragged you into
 * a room, stay and ask there. Getting into a room ends your move (you don't need the exact number) and you ask: a suspect and a weapon,
 * in the room you're in. Both are brought to that room. Going round from the asker's left, the first person who has any of the
 * three must secretly show the asker one of them. Then you can end your turn, or accuse.
 * Accusing: once a game each, on your own turn, from anywhere. Right wins. Wrong and you're out, but you still have to show your cards.
 * Nobody can walk through or stop on a square with somebody on it. Every suspect is on the board, even with nobody playing them.
 * Two things the original leaves open: whoever is out waits in the hall so they can't block a door, and the last one left wins.
 *
 * The game is a list of phases. Some last a set time (S.len), others wait for one person (S.need). tick(ms) runs it, act(id, message) is
 * something a player did, and say(what, data) tells the TV that something happened. Everything that must survive a refresh is in S.
 *
 * SECRETS. S holds everything, so it never leaves the TV's page. Two views of it do:
 *   pub()      safe for anybody to see: the TV draws from it, and so do the phones. S.d is always public.
 *   priv(id)   one player's own cards and what they have been shown, locked to their phone before it is sent (live/secret.js) */
(function (root) {
"use strict";
const Map_ = typeof module !== "undefined" ? require("./map.js") : root.MortimerMap, { ROOMS, SUSPECTS, WEAPONS } = Map_;
const MIN = 3, MAX = 6, WHO = Object.keys(SUSPECTS), WITH = Object.keys(WEAPONS), WHERE = Object.keys(ROOMS), CARDS = [...WHO, ...WITH, ...WHERE];
const nameOf = c => (SUSPECTS[c] || WEAPONS[c] || ROOMS[c] || {}).name;
// How long the parts nobody has to do anything in last, in ms.
const T = { deal: 13000, first: 5500, rolling: 2300, stuck: 3200, claim: 5200, pass: 1700, none: 5000, accused: 7000, wrong: 7500, right: 5200, step: 260 };
const isBot = id => String(id).startsWith("bot-");

function create({ say = () => {}, rnd = Math.random, S = null, busy = () => false }) {
  const pick = a => a[Math.floor(rnd() * a.length)], die = () => 1 + Math.floor(rnd() * 6);
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const by = id => S.players.find(p => p.id === id), auto = p => isBot(p.id) || !p.on, now = () => S.players[S.turn], left = () => S.players.filter(p => !p.out);
  const newPlayer = (id, name, char) => ({ id, name, char, on: true, hand: [], seen: {}, out: false, moved: false });

  function start() {
    const truth = { who: pick(WHO), with: pick(WITH), where: pick(WHERE) }, deck = shuffle(CARDS.filter(c => !Object.values(truth).includes(c))), n = S.players.length, from = Math.floor(rnd() * n), rooms = shuffle(WHERE);
    S = Object.assign({}, S, { v: 1, screen: "game", paused: false, truth, round: 1, log: [], turn: 0, players: S.players.map(p => Object.assign(newPlayer(p.id, p.name, p.char), { on: p.on, pub: p.pub })),
      pieces: Object.fromEntries(WHO.map(c => [c, Map_.sq(...SUSPECTS[c].start)])), weapons: Object.fromEntries(WITH.map((w, i) => [w, rooms[i]])), k: S.k || 0 });
    deck.forEach((c, i) => S.players[(i + from) % n].hand.push(c)); S.players.forEach(p => p.hand.sort((a, b) => CARDS.indexOf(a) - CARDS.indexOf(b)));
    enter("deal");
  }

  /* ---------- running it ---------- */
  function enter(phase, d = {}, o = {}) { S.k++; S.phase = phase; S.d = d; S.gone = 0; S.over = 0; S.need = o.need || null; S.len = o.need ? 0 : o.ms || T[phase]; S.plan = 700 + rnd() * 900 + (phase === "ask" || phase === "move" ? 900 : 0); say("phase", { phase }); }
  function tick(ms) {
    if (S.screen !== "game" || S.paused) return false; const k = S.k; S.gone += ms;
    if (S.need) { const p = by(S.need); if (auto(p) && S.gone > (isBot(p.id) ? S.plan : 9000) && (!busy() || S.gone > 9000)) play(p); return S.k !== k; }
    if (S.gone < S.len) return false; if (busy() && (S.over += ms) < 9000) return false; next(); return true;
  }
  // Somebody has pressed "Skip on". What is being waited for gets done for them.
  function skip() { if (S.screen !== "game") return; if (S.need) play(by(S.need)); else next(); }
  function next() {
    const d = S.d; switch (S.phase) {
      case "deal": return rollOff(); case "first": S.turn = S.players.findIndex(p => p.id === d.first); return begin();
      case "rolling": return moves(d); case "stuck": return end(); case "walk": return arrive(d);
      case "claim": return ask(d, 1); case "pass": return ask(d, d.i + 1); case "none": return end();
      case "accused": return verdict(d); case "right": return finish(d.who, "solved"); case "wrong": return left().length < 2 ? finish(left()[0].id, "last") : pass();
    }
  }
  // Everybody rolls one dice and the highest goes first. If the highest is a tie, they all roll again.
  function rollOff() { let n, l; do { n = Object.fromEntries(S.players.map(p => [p.id, die()])); l = Object.keys(n).filter(id => n[id] === Math.max(...Object.values(n))); } while (l.length > 1); enter("first", { n, first: l[0] }); }
  function begin() { const p = now(), at = S.pieces[p.char], room = ROOMS[at]; enter("turn", { who: p.id, stay: p.moved && room ? 1 : 0, secret: room && room.secret || null }, { need: p.id }); p.moved = false; }
  function pass() { do { S.turn = (S.turn + 1) % S.players.length; if (!S.turn) S.round++; } while (now().out); begin(); }
  const end = () => enter("end", { who: now().id }, { need: now().id });

  /* ---------- moving ---------- */
  const full = char => a => Object.keys(S.pieces).some(c => c !== char && S.pieces[c] === a);
  const reachOf = p => Map_.reach(S.pieces[p.char], full(p.char));
  // Stuck: every way out has somebody on it, or whoever is in the way leaves no way through to any room.
  function moves(d) { const p = now(), seen = reachOf(p); if (!WHERE.some(r => seen[r] && seen[r].n)) return enter("stuck", { who: p.id }); enter("move", { who: p.id, dice: d.dice, n: d.dice[0] + d.dice[1] }, { need: p.id }); }
  // to: a room. Gets there if the dice are enough, and otherwise as far along the way as they go.
  function go(to) { const p = now(), seen = reachOf(p); if (!ROOMS[to] || !seen[to] || to === S.pieces[p.char]) return false; const path = Map_.path(seen, to).slice(0, S.d.n + 1); walk(path); return true; }
  function walk(path, secret) { const p = now(); S.pieces[p.char] = path[path.length - 1]; enter("walk", { who: p.id, path, secret: secret ? 1 : 0 }, { ms: secret ? 2600 : 700 + (path.length - 1) * T.step }); }
  function arrive() { const p = now(), at = S.pieces[p.char]; if (ROOMS[at]) enter("ask", { who: p.id, r: at }, { need: p.id }); else end(); }

  /* ---------- asking ---------- */
  const three = d => [d.s, d.w, d.r];
  function claim(s, w) {
    const p = now(), r = S.pieces[p.char], o = S.players.find(x => x.char === s); if (o && o !== p && S.pieces[s] !== r) o.moved = true;
    S.pieces[s] = r; S.weapons[w] = r; S.log.push({ who: p.id, s, w, r, no: [], from: null }); enter("claim", { who: p.id, s, w, r, no: [] });
  }
  // i: how many places round from the asker. Somebody with nothing to show says so by themselves; nobody has to own up.
  function ask(d, i) {
    const n = S.players.length, L = S.log[S.log.length - 1]; if (i >= n) return enter("none", { who: d.who, s: d.s, w: d.w, r: d.r, no: d.no });
    const p = S.players[(S.turn + i) % n], has = p.hand.some(c => three(d).includes(c)), o = { who: d.who, s: d.s, w: d.w, r: d.r, no: d.no, i, at: p.id };
    if (has) return enter("answer", o, { need: p.id }); L.no.push(p.id); enter("pass", Object.assign(o, { no: d.no.concat(p.id) }));
  }
  function show(card) { const d = S.d, p = by(d.at), a = by(d.who); if (!p.hand.includes(card) || !three(d).includes(card)) return false; a.seen[card] = p.id; S.log[S.log.length - 1].from = p.id; S.show = { to: a.id, card, from: p.id }; enter("shown", { who: a.id, s: d.s, w: d.w, r: d.r, no: d.no, from: p.id }, { need: a.id }); return true; }

  /* ---------- accusing ---------- */
  function accused(s, w, r) { enter("accused", { who: now().id, s, w, r }); }
  function verdict(d) {
    const t = S.truth, p = by(d.who); if (d.s === t.who && d.w === t.with && d.r === t.where) return enter("right", d);
    p.out = true; p.moved = false; S.pieces[p.char] = "hall"; S.log.push({ who: p.id, s: d.s, w: d.w, r: d.r, wrong: 1 }); enter("wrong", d);
  }
  function finish(id, how) { S.k++; S.screen = "final"; S.need = null; S.d = { win: id, how, truth: S.truth }; say("phase", { phase: "final" }); }

  /* ---------- what players do ---------- */
  function act(id, m) {
    if (S.screen !== "game" || S.paused || m.k !== S.k || S.need !== id) return false; const p = by(id), was = S.k;
    switch (m.a) {
      case "roll": if (S.phase === "turn") enter("rolling", { who: id, dice: [die(), die()] }); break;
      case "secret": if (S.phase === "turn" && S.d.secret) walk([S.pieces[p.char], S.d.secret], true); break;
      case "stay": if (S.phase === "turn" && S.d.stay) arrive(); break;
      case "go": if (S.phase === "move") go(m.to); break;
      case "ask": if (S.phase === "ask" && SUSPECTS[m.s] && WEAPONS[m.w]) claim(m.s, m.w); break;
      case "show": if (S.phase === "answer") show(m.c); break;
      case "ok": if (S.phase === "shown") end(); break;
      case "done": if (S.phase === "end") pass(); break;
      case "accuse": if ((S.phase === "turn" || S.phase === "end") && SUSPECTS[m.s] && WEAPONS[m.w] && ROOMS[m.r]) accused(m.s, m.w, m.r); break;
    }
    return S.k !== was;
  }

  /* ---------- bots: they only use what a person in their seat would know ---------- */
  function known(p) { // what might still be in the envelope, as far as this player has worked out
    const no = new Set([...p.hand, ...Object.keys(p.seen)]), one = l => { const m = l.filter(c => !no.has(c)); return m; }, o = { s: one(WHO), w: one(WITH), r: one(WHERE) };
    // Nobody could show anything, so whatever they asked about and don't hold themselves is in the envelope.
    for (const x of S.log) if (x.who === p.id && !x.wrong && !x.from && x.no.length === S.players.length - 1) for (const f of ["s", "w", "r"]) if (!p.hand.includes(x[f])) o[f] = [x[f]];
    return o;
  }
  function play(p) {
    const d = S.d, o = known(p), k = S.k, a = m => act(p.id, Object.assign({ k }, m));
    switch (S.phase) {
      case "turn": case "end": {
        // Somebody whose phone has gone never has their one accusation used up for them.
        if (isBot(p.id) && o.s.length === 1 && o.w.length === 1 && o.r.length === 1) return a({ a: "accuse", s: o.s[0], w: o.w[0], r: o.r[0] });
        if (S.phase === "end") return a({ a: "done" }); if (d.stay && (o.r.includes(S.pieces[p.char]) || rnd() < .4)) return a({ a: "stay" }); if (d.secret && (o.r.includes(d.secret) || rnd() < .3)) return a({ a: "secret" }); return a({ a: "roll" }); }
      case "move": { const seen = reachOf(p), l = WHERE.filter(r => seen[r] && seen[r].n), cost = r => Math.max(0, Math.ceil(seen[r].n / 7)) * 10 + (o.r.includes(r) ? 0 : o.r.length > 1 || o.s.length + o.w.length < 3 ? 14 : 4) + rnd() * 6, best = l.sort((x, y) => x === y ? 0 : 0)[0]; let to = best, c = 1e9; for (const r of l) { const q = cost(r); if (q < c) { c = q; to = r; } } return a({ a: "go", to }); }
      case "ask": { const g = (l, all) => rnd() < .12 && p.hand.some(c => all.includes(c)) ? pick(p.hand.filter(c => all.includes(c))) : pick(l); return a({ a: "ask", s: g(o.s, WHO), w: g(o.w, WITH) }); }
      case "answer": { const l = p.hand.filter(c => three(d).includes(c)), was = S.shown && S.shown[p.id + d.who]; const c = l.includes(was) ? was : pick(l); (S.shown = S.shown || {})[p.id + d.who] = c; return a({ a: "show", c }); }
      case "shown": return a({ a: "ok" });
    }
  }

  /* ---------- the two views ---------- */
  const pub = () => ({ screen: S.screen, k: S.k, phase: S.phase, d: S.d, need: S.need, len: S.len, gone: Math.round(S.gone || 0), paused: S.paused, round: S.round, turn: S.screen === "game" ? now().id : null, pieces: S.pieces, weapons: S.weapons, log: (S.log || []).slice(-40), players: S.players.map(p => ({ id: p.id, name: p.name, char: p.char, on: p.on, out: p.out, n: p.hand.length })) });
  function priv(id) {
    const p = by(id); if (!p || S.screen === "lobby") return {}; const o = { k: S.k, hand: p.hand, seen: p.seen };
    if (S.phase === "answer" && S.d.at === id) o.can = p.hand.filter(c => three(S.d).includes(c));
    if (S.phase === "shown" && S.show && S.show.to === id) o.show = S.show; if (p.out) o.truth = S.truth; return o;
  }
  return { get S() { return S; }, set S(v) { S = v; }, newPlayer, start, tick, skip, act, pub, priv, known, by, pick };
}
const api = { create, MIN, MAX, WHO, WITH, WHERE, CARDS, T, isBot, nameOf };
if (typeof module !== "undefined") module.exports = api; else root.MortimerRules = api;
})(this);
