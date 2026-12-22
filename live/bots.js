/* Practice players, for trying a phone game with only one phone.
   Hold a finger on the room code in a game's lobby for two seconds to open the panel. Nothing else on the
   screen says it's there. The practice players live in the TV page and send it the same messages a phone
   would, so the games treat them like anyone else. PR.host() calls attach() for games that pass peek().

   They only take part while a real phone is connected, so a real phone is always the captain and the game
   still waits when that phone drops out. Questions used while practising are not marked as used.
   Practice mode survives a refresh, and ends when the page is left or it's turned off. */
window.PRBots = (function () {
  const PRE = 'bot-', HOLD = 2000, STEP = 300, GONE = 4000, MARK = 'pr.practice', KEEP = 'pr.practice.used';
  const NAMES = ['Barry Bot', 'Sheila Bot', 'Trevor Bot', 'Maureen Bot', 'Kev Bot', 'Doris Bot', 'Nigel Bot'];
  const COUNTS = [1, 2, 3, 5, 7];
  // What each game keeps about questions it has already asked.
  const USED = ['quiznight-used-v1', 'minds.used', 'sayowt.used', 'ci.used', 'light.used', 'moreless.used', 'funfair.used'];

  const pick = a => a[Math.floor(Math.random() * a.length)];
  const chance = p => Math.random() < p;
  const isBot = id => String(id).startsWith(PRE);
  const other = (n, not) => { const l = Array.from({ length: n }, (_, i) => i).filter(i => i !== not); return pick(l); };

  let on = null;    // { key, bots: [{ id, name }] } while practising
  let link = null;  // the game being played: { key, peek, send, room }
  let clock = 0, lastReal = 0, plans = {};

  const read = () => { try { return JSON.parse(sessionStorage.getItem(MARK)); } catch (e) { return null; } };
  const write = v => { try { v ? sessionStorage.setItem(MARK, JSON.stringify(v)) : sessionStorage.removeItem(MARK); } catch (e) {} };
  function keepUsed() {
    try { if (!localStorage.getItem(KEEP)) localStorage.setItem(KEEP, JSON.stringify(USED.map(k => [k, localStorage.getItem(k)]))); } catch (e) {}
  }
  function restoreUsed() {
    try {
      const old = JSON.parse(localStorage.getItem(KEEP)); if (!old) return;
      old.forEach(([k, v]) => v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v));
      localStorage.removeItem(KEEP);
    } catch (e) {}
  }
  // A refresh carries on practising. Arriving any other way starts clean.
  const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (nav && nav.type === 'reload') on = read();
  if (!on) { write(null); restoreUsed(); }

  /* ---------- how they play each game ----------
     play(S, b, p, act): S is the TV's own state, b the practice player, p its place in the game.
     act(what, from, to, message) sends a message once, between from and to seconds after "what" first came up. */
  const GAMES = {
    derby: {
      play(S, b, p, act) {
        if (S.phase === 'live' && !S.ans[b.id]) act('q' + S.qn, 2, 13, () => ({ t: 'ans', n: S.qn, o: chance(.6) ? S.correct : other(4, S.correct) }));
      }
    },
    nerve: {
      play(S, b, p, act) {
        if (p.st !== 'in') return;
        if (S.phase === 'q' && !S.ans[b.id]) act('q' + S.qn, 2, 11, () => ({ t: 'ans', n: S.qn, o: chance(.88 - S.rung * .07) ? S.correct : other(4, S.correct) }));
        if (S.phase === 'decide' && !S.dec[b.id]) act('d' + S.qn, 1.5, 6, () => ({ t: 'dec', n: S.qn, d: chance(.2 + S.rung * .1) ? 'bank' : 'go' }));
      }
    },
    minds: {
      play(S, b, p, act) {
        if (S.phase !== 'q' || S.ans[p.k]) return;
        act('q' + S.qn, 4, 16, () => {
          // Sometimes say the same as a real player, so there is something to match.
          const real = S.players.filter(x => !isBot(x.id) && S.ans[x.k]).map(x => S.ans[x.k]);
          return { t: 'ans', n: S.qn, text: real.length && chance(.45) ? pick(real) : pick(MINDS[S.cats[S.cats.length - 1]] || MINDS.any) };
        });
      }
    },
    sayowt: {
      play(S, b, p, act) {
        const r = S.round;
        if (S.phase === 'write' && !S.ending && S.prompt && !S.ans[b.id]) act('w' + r + S.prompt.raw, 6, 22, () => ({ t: 'ans', r, tok: b.id + r, parts: funny(S.prompt.blanks) }));
        if (S.phase === 'vote' && !S.readDone && S.reader === b.id) act('n' + r + '.' + S.reading, 4.5, 6, () => ({ t: 'next', r, step: S.reading }));
        const picks = S.entries.filter(e => e.id !== b.id);
        if (S.phase === 'vote' && S.readDone && !S.votes[b.id] && picks.length) act('v' + r, 2, 9, () => ({ t: 'vote', r, k: pick(picks).k }));
      }
    },
    celebimp: {
      play(S, b, p, act) {
        const r = S.round;
        if (!S.inRound.includes(b.id)) return;
        if (S.phase === 'reveal' && !S.acked.includes(b.id)) act('a' + r, 1.5, 5, () => ({ t: 'ack', r }));
        if (S.phase === 'clue' && S.slots[S.turn] === b.id) act('c' + r + '.' + S.turn, 3, 6, () => ({ t: 'clue', r, i: S.turn, text: clue(S) }));
        const picks = S.cands.filter(id => id !== b.id);
        if (S.phase === 'vote' && !S.votes[b.id] && picks.length) act('v' + r + S.revote, 2, 8, () => ({ t: 'vote', r, v: picks.includes(S.imp) && chance(.4) ? S.imp : pick(picks) }));
        if (S.phase === 'guess' && S.imp === b.id && !S.guess) act('g' + r, 5, 9, () => ({ t: 'guess', r, text: chance(.35) ? S.celeb.n : pick(['No idea', 'Elvis Presley', 'Father Christmas']) }));
      }
    },
    chaseace: {
      lobby: S => S.phase === 'setup',
      play(S, b, p, act) {
        const V = S.V;
        // Keep a 7 or better.
        if (S.phase === 'playing' && V && V.phase === 'turns' && V.order[V.turn] === b.id) act('t' + S.dealNo + '.' + V.turn, 2, 4, () => ({ t: 'act', d: S.dealNo, k: V.turn, a: V.hands[b.id] % 13 >= 6 ? 'keep' : 'swap' }));
        // As dealer: once every card is turned over, stick with a 7 or better, or turn over a card from the deck.
        if (S.phase === 'playing' && V && V.phase === 'dealer' && S.dealer === b.id) act('d' + S.dealNo, 2, 4, () => ({ t: 'act', d: S.dealNo, k: V.turn, a: V.hands[b.id] % 13 >= 6 ? 'keep' : 'swap' }));
      }
    },
    moreless: {
      play(S, b, p, act) {
        const more = S.b && S.b.v > S.a.v;
        if (S.phase === 'ask' && !S.ans[b.id]) act('q' + S.qn, 1.5, 9, () => ({ t: 'ans', n: S.qn, d: chance(.72) === more ? 'more' : 'less' }));
      }
    },
    light: {
      play(S, b, p, act) {
        if (S.phase === 'q' && !S.ans[b.id] && !S.passed[b.id]) act('q' + S.qn, 5, 18, () => {
          if (p.st === 'in' && p.pass && S.step > 1 && S.step < 7 && chance(.2)) return { t: 'pass', n: S.qn };
          const right = chance(.93 - S.step * .05);
          if (!S.opts) return { t: 'ans', n: S.qn, k: 1, txt: right ? S.q.a : 'no idea' };
          const i = S.opts.indexOf(S.q.a);
          return { t: 'ans', n: S.qn, k: 1, o: right ? i : other(S.opts.length, i) };
        });
        if (S.phase === 'decide' && p.st === 'in' && !S.dec[b.id]) act('d' + S.qn, 3, 9, () => ({ t: 'dec', n: S.qn, d: pick(['take', 'play']) }));
      }
    },
    funfair: { play() {} } // games/funfair/rules.js makes every choice for a pretend player itself
  };

  /* ---------- things they say ---------- */
  // Few per subject, so practice players often match each other.
  const MINDS = {
    'Food': ['Chips', 'Cheese', 'Toast'], 'Drinks': ['Tea', 'Wine', 'Milk'], 'Home': ['Sofa', 'Telly', 'Keys'],
    'Garden and outdoors': ['Grass', 'Spade', 'Mud'], 'Animals': ['Dog', 'Cat', 'Cow'], 'Holidays and seaside': ['Sun cream', 'Seagulls', 'Blackpool'],
    'Getting about': ['Car', 'Bus', 'Traffic'], 'School and work': ['Teacher', 'Maths', 'Boss'], 'Telly and films': ['Coronation Street', 'Shrek', 'Titanic'],
    'Music and parties': ['Abba', 'Cake', 'Balloons'], 'Famous people and characters': ['Elvis', 'The King', 'Father Christmas'],
    'Sport and games': ['Football', 'Monopoly', 'Darts'], 'Shopping and money': ['Tesco', 'Shoes', 'Bread'], 'Clothes and looks': ['Socks', 'Hat', 'Nose'],
    'Body and health': ['Sleep', 'Plaster', 'Knee'], 'Weather and seasons': ['Rain', 'Snow', 'Umbrella'], 'Family and people': ['Mum', 'Grandad', 'Baby'],
    'Places': ['London', 'Spain', 'The pub'], any: ['Socks', 'Cake', 'Money']
  };
  const FUNNY = ['a soggy sausage roll', 'crying in the car park', 'three litres of gravy', 'my ex-husband', 'an inflatable vicar', 'getting stuck in the bath', 'a pair of wet pants',
    'licking the window', 'Kevin from accounts', 'a haunted caravan', 'far too much cheese', 'wind', 'dancing naked for the postman', 'somebody else\'s teeth', 'a suspicious rash',
    'shouting at a goose', 'nine pints and a kebab', 'a very small trumpet', 'the big knickers', 'falling asleep on the toilet', 'an angry swan', 'warm mayonnaise',
    'two stags fighting in a Vauxhall Corsa', 'a stranger\'s hot tub', 'pretending to be Welsh', 'one enormous nipple', 'a bin bag full of ham', 'sweating in the frozen aisle'];
  let bag = [];
  function funny(n) {
    if (bag.length < n) bag = FUNNY.slice().sort(() => Math.random() - .5);
    return bag.splice(0, n);
  }
  const CLUES = ['Very famous', 'My mum likes them', 'Always smiling', 'Great hair', 'Seen them on telly', 'Rich', 'A bit loud', 'One of the best', 'Everyone knows them', 'Works hard', 'Good at their job', 'Never met them'];
  const clue = S => pick(CLUES.filter(c => !S.slotClue.includes(c)));

  /* ---------- running them ---------- */
  setInterval(() => {
    if (!link) return;
    const S = link.peek(), G = GAMES[link.key]; if (!S || !G) return;
    const seats = S.teams || S.players, seat = id => seats.find(p => p.id === id);
    const lobby = G.lobby ? G.lobby(S) : ['lobby', 'setup'].includes(S.screen);
    // Left over from earlier: clear them out of the lobby before a real game.
    const bots = on && on.key === link.key ? on.bots : [];
    if (lobby) seats.filter(p => isBot(p.id) && !bots.some(b => b.id === p.id)).forEach(p => link.send({ t: 'bye', id: p.id }));
    if (!bots.length) return;

    if (!S.paused && !S.userPaused) clock += STEP / 1000;
    if (seats.some(p => p.on && !isBot(p.id))) lastReal = Date.now();
    const real = Date.now() - lastReal < GONE;
    // The captain is the first to have joined. If the real phone left the lobby, let it back in ahead of them.
    const first = seats.find(p => p.on), ahead = lobby && !G.lobby && first && isBot(first.id);
    for (const b of bots) {
      if (S.kicked.includes(b.id)) continue; // taken out with the × in the lobby
      const p = seat(b.id);
      if (p && (ahead || (!real && lobby))) { link.send({ t: 'bye', id: b.id }); continue; }
      if (!real || S.captain === b.id) { if (p && p.on) link.send({ t: 'drop', id: b.id }); continue; }
      if (!p) { if (lobby) act(b, 'join', .5, 2.5, () => ({ t: 'join', name: b.name })); continue; }
      if (!p.on) { link.send({ t: 'join', id: b.id, name: p.name }); continue; }
      if (!lobby && !S.paused && !S.userPaused) G.play(S, b, p, (what, from, to, msg) => act(b, S.gid + what, from, to, msg));
    }
  }, STEP);
  // If the game doesn't take a message (it was busy just then), it's sent again two seconds later.
  function act(b, what, from, to, msg) {
    let q = plans[b.id];
    if (!q || q.what !== what) q = plans[b.id] = { what, at: clock + from + Math.random() * (to - from) };
    if (clock < q.at) return;
    q.at = clock + 2;
    link.send(Object.assign({ id: b.id }, msg()));
  }

  function start(n) {
    keepUsed();
    const old = on ? on.bots : [];
    on = { key: link.key, bots: NAMES.slice(0, n).map((name, i) => old[i] || { id: PRE + PR.newId(), name }) };
    plans = {}; write(on);
  }
  function stop() {
    const S = link.peek();
    if (on) (S.teams || S.players).filter(p => isBot(p.id)).forEach(p => link.send({ t: 'bye', id: p.id }));
    on = null; write(null); restoreUsed();
    location.reload(); // so the game forgets what was asked while practising
  }

  /* ---------- the hidden panel ---------- */
  const CODE = '#roomCode,#jcode';
  const css = document.createElement('style');
  css.textContent = `${CODE}{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none}
#prBots{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;background:rgba(0,0,0,.7);padding:20px;font:500 20px/1.35 system-ui,sans-serif;color:#fff}
#prBots>div{background:#1c1f26;border:2px solid #5b6474;border-radius:20px;padding:24px;width:min(520px,100%);display:grid;gap:16px;text-align:center}
#prBots h2{font:700 28px/1.1 system-ui,sans-serif;margin:0;color:#fff}#prBots p{margin:0;color:#d5dae3}
#prBots .n{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}
#prBots button{font:700 22px/1 system-ui,sans-serif;min-height:60px;border-radius:14px;border:2px solid #5b6474;background:#2b303a;color:#fff;padding:0 12px;cursor:pointer;box-shadow:none}
#prBots button[aria-pressed=true]{background:#ffc83d;color:#1c1f26;border-color:#ffc83d}`;
  document.head.appendChild(css);
  function panel() {
    if (!link || document.getElementById('prBots')) return;
    const el = document.createElement('div'), n = on ? on.bots.length : 0;
    el.id = 'prBots'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Practice mode');
    el.innerHTML = `<div><h2>Practice mode</h2><p>How many pretend players? They join once your phone is in, and play by themselves.</p>
      <div class="n">${COUNTS.map(c => `<button type="button" data-n="${c}" aria-pressed="${c === n}">${c}</button>`).join('')}</div>
      ${n ? '<button type="button" data-off="1">Turn practice mode off</button>' : ''}<button type="button" data-close="1">Close</button></div>`;
    // The finger that opened the panel is still down: ignore its click when it lifts.
    const born = Date.now(); let fresh = true;
    el.addEventListener('pointerdown', () => { fresh = false; });
    el.addEventListener('click', e => {
      if (fresh && Date.now() - born < 1500) return;
      const b = e.target.closest('button');
      if (!b && e.target !== el) return;
      el.remove();
      if (b && b.dataset.n) start(+b.dataset.n); else if (b && b.dataset.off) stop();
    });
    document.body.appendChild(el);
  }
  let hold = null, from = null;
  const letGo = () => { clearTimeout(hold); hold = null; };
  document.addEventListener('pointerdown', e => {
    letGo();
    if (!e.target.closest || !e.target.closest(CODE)) return;
    from = [e.clientX, e.clientY]; hold = setTimeout(panel, HOLD);
  });
  document.addEventListener('pointermove', e => { if (hold && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 30) letGo(); });
  ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, letGo));
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest(CODE)) e.preventDefault(); });

  return {
    attach(key, opts) { if (GAMES[key] && opts.peek) { link = { key, peek: opts.peek, send: opts.onMessage }; plans = {}; } },
    detach(key) { if (link && link.key === key) link = null; }
  };
})();
