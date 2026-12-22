// Chase the Ace phone screens (Phones mode). Loaded by play/index.html, which calls
// ChaseAce.render(ctx) every time the TV sends new state.
// Each phone makes its own key pair. The TV locks each player's card with that
// phone's public key, so only that phone can see its own card.
// Card animations follow the TV's "fx" events (deal, swap, deck, block, collect).
window.ChaseAce = (function () {
  const css = `
body.cta{background:radial-gradient(120% 70% at 50% 30%,#0f5c38 0%,#083a23 55%,#03140c 100%) fixed #05130d;color:#f5eedb}
.cta .title{font-family:Cinzel,Georgia,serif;color:#e6c36a}
.ca{display:flex;flex-direction:column;gap:12px;flex:1;align-items:stretch;overflow:hidden}
.ca .sp{flex:1}
.ca-top{display:flex;justify-content:space-between;align-items:center;gap:10px;font-weight:600;font-size:18px;color:#cfe0d3}
.ca-chips{display:flex;gap:5px;align-items:center}
.ca-chips i{width:22px;height:22px;border-radius:50%;background:radial-gradient(circle,#f6dc8e 0 28%,#c99a35 30% 52%,#f3ead2 54% 62%,#c99a35 64%);box-shadow:0 1px 3px rgba(0,0,0,.6)}
.ca-chips i.gone{background:none;border:2px dashed rgba(255,255,255,.3);box-shadow:none}
.ca-chips b{font:700 20px Cinzel,Georgia,serif;color:#e6c36a}
.ca-stage{display:grid;place-items:center;perspective:1200px;min-height:min(84vw,46vh)}
.pc{width:min(60vw,46vh*.714,290px);aspect-ratio:5/7;position:relative}
.pc.gone{visibility:hidden}
.pc-in{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .45s cubic-bezier(.3,.7,.3,1)}
.pc.up .pc-in{transform:rotateY(180deg)}
.pc-f,.pc-b{position:absolute;inset:0;border-radius:16px;backface-visibility:hidden;-webkit-backface-visibility:hidden;box-shadow:0 14px 36px rgba(0,0,0,.55)}
.pc-b{background:#7c1424 var(--card-back) center/100% 100%;border:6px solid #f3ead2}
.pc-f{transform:rotateY(180deg);background:#fbf7ec;color:#141414;--disp:Cinzel,Georgia,serif;overflow:hidden;border:2px solid #e9dfc4}
.pc-f.red{color:#c21d2f}
.pc.glow .pc-f{box-shadow:0 0 0 4px #e6c36a,0 0 40px rgba(230,195,106,.8)}
.ca-msg{font:700 clamp(24px,7vw,30px)/1.15 Cinzel,Georgia,serif;text-align:center;color:#e6c36a;min-height:1.2em}
.ca-sub{font-size:19px;text-align:center;font-weight:500;color:#e8efe9;line-height:1.35;min-height:1.35em}
.ca-log{font-size:16px;text-align:center;color:#b5c4b8;min-height:1.3em}
.ca-btns{display:grid;gap:12px}
.ca-btns:empty{display:none}
.ca.res .ca-stage,.ca.res .ca-msg,.ca.res .ca-sub,.ca.res .ca-log{display:none}
.ca.res .ca-btns{margin:auto 0}
.ca.res .sp{display:none}
.ca-btns button{min-height:76px;border-radius:20px;border:0;font:800 25px Outfit,Fredoka,system-ui;touch-action:manipulation;box-shadow:0 6px 0 rgba(0,0,0,.35)}
.ca-btns button:active{transform:translateY(3px);box-shadow:0 3px 0 rgba(0,0,0,.35)}
.ca-btns .keep{background:linear-gradient(180deg,#3ddc84,#1f9d58);color:#03200f}
.ca-btns .swap{background:linear-gradient(180deg,#f6dc8e,#d9ab45 55%,#b8892c);color:#2a1a05}
.ca-res{border-radius:22px;padding:18px;text-align:center;font:800 30px/1.1 Cinzel,Georgia,serif}
.ca-res small{display:block;font:600 19px/1.3 Outfit,Fredoka,system-ui;margin-top:8px}
.ca-res.safe{background:#3ddc84;color:#03200f}
.ca-res.lost{background:#d23a4b;color:#fff}
.ca-res.out{background:#2b0509;color:#ff9aa5;border:3px solid #d23a4b}
.ca-res.info{background:rgba(0,0,0,.3);color:#f5eedb;border:1px solid rgba(230,195,106,.35)}
.ca-res.win{background:linear-gradient(180deg,#f6dc8e,#d9ab45 55%,#b8892c);color:#2a1a05}
.ca-big{font:800 30px/1.15 Cinzel,Georgia,serif;text-align:center;color:#e6c36a}
.ca-mid{font-size:21px;text-align:center;font-weight:600;line-height:1.35}
.ca-seat{width:120px;height:120px;border-radius:50%;margin:0 auto;display:grid;place-items:center;background:radial-gradient(circle,#fff 0 58%,#d8d8d8 59% 64%,#fff 65%);color:#111;font:900 50px Cinzel,Georgia,serif;box-shadow:0 0 0 5px #e6c36a,0 14px 30px rgba(0,0,0,.5)}
/* phones with less height: a smaller card, so Keep and Swap are both on the screen */
@media (max-height:760px){.ca-stage{min-height:36vh}.pc{width:min(60vw,36vh*.714)}.ca-btns button{min-height:68px}}
@media (max-height:640px){.ca{gap:8px}.ca-stage{min-height:34vh}.pc{width:min(60vw,34vh*.714)}.ca-sub{font-size:17px}.ca-log{font-size:14px}.ca-btns{gap:10px}.ca-btns button{min-height:58px;font-size:21px}}
`;
  const VALS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const SUITS = ['♠', '♥', '♦', '♣'];
  const DEAL_GAP = 140; // matches the TV's deal: one card every 140ms
  let styled = false, ctx = null, keys = null, keyBusy = null, lastKeySend = 0, aesKey = null, aesFor = '', reTimer = null;
  const cardCache = {}; // ct -> { g, d, c }
  let L = fresh();
  function fresh() { return { seen: false, gid: null, fxSeq: null, dealtNo: -1, anim: 0, sent: null, sentAt: 0, joinAt: 0, screen: '', html: '', face: null, buzz: '' }; }

  function style() {
    if (styled) return; styled = true;
    const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    if (!document.querySelector('link[href*="Cinzel"]')) {
      const l = document.createElement('link'); l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@700;800;900&family=Outfit:wght@500;600;800&display=swap'; document.head.appendChild(l);
    }
  }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

  /* ---------- keys and secret cards ---------- */
  const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function myKeys() {
    if (keys) return keys;
    if (keyBusy) return keyBusy;
    keyBusy = (async () => {
      try {
        const saved = JSON.parse(localStorage.getItem('pr.cta.key') || 'null');
        if (saved && saved.priv && saved.pub) {
          const priv = await crypto.subtle.importKey('jwk', saved.priv, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']);
          keys = { priv, pub: saved.pub }; return keys;
        }
      } catch (e) {}
      const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
      const pj = await crypto.subtle.exportKey('jwk', kp.publicKey), sj = await crypto.subtle.exportKey('jwk', kp.privateKey);
      keys = { priv: kp.privateKey, pub: { x: pj.x, y: pj.y } };
      try { localStorage.setItem('pr.cta.key', JSON.stringify({ priv: sj, pub: keys.pub })); } catch (e) {}
      return keys;
    })();
    return keyBusy;
  }
  async function openCard(S, me) {
    const c = S.cards && S.cards[me.id];
    if (!c || !S.tvKey) return null;
    if (cardCache[c.ct]) return cardCache[c.ct];
    const k = await myKeys();
    if (aesFor !== S.tvKey.x) {
      const tv = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: S.tvKey.x, y: S.tvKey.y, ext: true }, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
      aesKey = await crypto.subtle.deriveKey({ name: 'ECDH', public: tv }, k.priv, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      aesFor = S.tvKey.x;
    }
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(c.iv) }, aesKey, fromB64(c.ct));
    return (cardCache[c.ct] = JSON.parse(new TextDecoder().decode(pt)));
  }
  function myCard() {
    const { S, me } = ctx;
    const c = S.cards && S.cards[me.id];
    const card = c && cardCache[c.ct];
    return card && card.g === S.gid && card.d === S.dealNo ? card.c : null;
  }

  /* ---------- the big card ---------- */
  const el = id => document.getElementById(id);
  function faceHTML(c) {
    const v = VALS[c % 13], su = SUITS[Math.floor(c / 13) % 4];
    return PartyCards.face(v, su);
  }
  function setFace(c) {
    const f = el('caFace'); if (!f || c === null || c === undefined || L.face === c) return;
    L.face = c;
    const su = SUITS[Math.floor(c / 13) % 4];
    f.className = 'pc-f' + (su === '♥' || su === '♦' ? ' red' : '');
    f.innerHTML = faceHTML(c);
  }
  const card = () => el('caCard');
  function setUp(on) { const k = card(); if (k) k.classList.toggle('up', !!on); }
  function setGone(on) { const k = card(); if (k) k.classList.toggle('gone', !!on); }
  function fly(frames, dur, easing) {
    const k = card(); if (!k) return Promise.resolve();
    return k.animate(frames, { duration: dur, easing: easing || 'cubic-bezier(.2,.75,.25,1)', fill: 'none' }).finished.catch(() => {});
  }

  // Where the card should be when nothing is animating.
  function steady() {
    if (L.anim || !el('caCard')) return;
    const { S, me } = ctx;
    const inRound = (S.order || []).includes(me.id);
    const holds = ['deal', 'turns', 'busy', 'reveal', 'dealer', 'dbusy'].includes(S.phase);
    if (!inRound || !holds || L.dealtNo !== S.dealNo) { setGone(true); setUp(false); return; }
    setGone(false);
    const c = myCard();
    if (c !== null) { setFace(c); setUp(true); } else setUp(false);
  }

  async function playFx(fx) {
    const { S, me } = ctx;
    const t = ++L.anim;
    const still = () => t === L.anim && ctx && el('caCard');
    const done = () => { if (t === L.anim) { L.anim = 0; update(); } };
    const order = S.order || [];
    if (fx.k === 'deal') {
      const i = order.indexOf(me.id);
      if (i < 0) { L.anim = 0; return; }
      setGone(true); setUp(false); L.face = null;
      await sleep(i * DEAL_GAP);
      if (!still()) return;
      setGone(false);
      await fly([{ transform: 'translateY(-115vh) rotate(-30deg) scale(.7)' }, { transform: 'none' }], 560);
      buzz(30);
      L.dealtNo = S.dealNo;
      await sleep(300);
      if (!still()) return;
      const c = myCard();
      if (c !== null) { setFace(c); setUp(true); }
      await sleep(450);
      return done();
    }
    if ((fx.k === 'swap' && (fx.a === me.id || fx.b === me.id)) || (fx.k === 'deck' && fx.a === me.id)) {
      const dir = fx.k === 'deck' ? 0 : fx.a === me.id ? 1 : -1;
      setUp(false);
      await sleep(460);
      if (!still()) return;
      const out = dir ? `translateX(${dir * 120}vw) rotate(${dir * 25}deg)` : 'translateY(-115vh) rotate(-20deg)';
      const inn = dir ? `translateX(${-dir * 120}vw) rotate(${-dir * 25}deg)` : 'translateY(-115vh) rotate(20deg)';
      await fly([{ transform: 'none' }, { transform: out }], 380, 'ease-in');
      if (!still()) return;
      setGone(true);
      const c = myCard(); if (c !== null) setFace(c);
      setGone(false);
      await fly([{ transform: inn }, { transform: 'none' }], 420);
      buzz(40);
      if (!still()) return;
      if (myCard() !== null) setUp(true); // the dealer's card stays face down until the end
      await sleep(450);
      return done();
    }
    if (fx.k === 'block' && (fx.a === me.id || fx.b === me.id)) {
      if (fx.a === me.id) { buzz([60, 40, 60]); await fly([{ transform: 'none' }, { transform: 'translateX(-18px)' }, { transform: 'translateX(16px)' }, { transform: 'translateX(-10px)' }, { transform: 'none' }], 500, 'linear'); }
      else {
        buzz(80); const k = card(); k && k.classList.add('glow');
        await fly([{ transform: 'none' }, { transform: 'scale(1.08)' }, { transform: 'none' }], 700);
        await sleep(900); k && k.classList.remove('glow');
      }
      return done();
    }
    if (fx.k === 'dopen' && fx.a === me.id) {
      // The dealer's card turns over as soon as it arrives; just add a buzz and a glow.
      buzz([90, 60, 90]); const k = card(); k && k.classList.add('glow');
      setTimeout(() => k && k.classList.remove('glow'), 1800);
      return done();
    }
    if (fx.k === 'keep' && fx.a === me.id) {
      await fly([{ transform: 'none' }, { transform: 'translateY(-14px)' }, { transform: 'none' }], 380);
      return done();
    }
    if (fx.k === 'collect') {
      const k = card();
      if (k && !k.classList.contains('gone')) {
        setUp(false);
        await sleep(460);
        if (!still()) return;
        await fly([{ transform: 'none' }, { transform: 'translateY(-115vh) rotate(25deg) scale(.7)' }], 520, 'ease-in');
        setGone(true);
      }
      L.dealtNo = -1;
      return done();
    }
    L.anim = 0;
  }

  /* ---------- screens ---------- */
  function chips(n, max) {
    if (max > 6) return `<i></i><b>×${n}</b>`;
    return Array.from({ length: max }, (_, i) => `<i class="${i < n ? '' : 'gone'}"></i>`).join('');
  }
  function simple(html) {
    const g = ctx.$('game');
    if (L.screen === 'simple' && L.html === html) return;
    L.screen = 'simple'; L.html = html; L.face = null;
    g.innerHTML = `<div class="ca">${html}</div>`;
  }
  function gameScreen() {
    if (L.screen === 'game' && el('caCard')) return;
    L.screen = 'game'; L.html = ''; L.face = null;
    ctx.$('game').innerHTML = `<div class="ca">
      <div class="ca-top"><span id="caRound"></span><span class="ca-chips" id="caLives"></span></div>
      <div class="ca-stage"><div class="pc gone" id="caCard"><div class="pc-in"><div class="pc-f" id="caFace"></div><div class="pc-b"></div></div></div></div>
      <div class="ca-msg" id="caMsg"></div><div class="ca-sub" id="caSub"></div><div class="ca-log" id="caLog"></div>
      <div class="ca-btns" id="caBtns"></div><div class="sp"></div></div>`;
  }
  const setHTML = (id, html) => { const e = el(id); if (e && e.innerHTML !== html) e.innerHTML = html; };

  function update() {
    if (!ctx) return;
    const { S, me, send, esc } = ctx;
    const players = S.players || [];
    const p = players.find(x => x.id === me.id);
    const nameOf = id => esc((players.find(x => x.id === id) || {}).name || 'Someone');

    if (S.screen === 'lobby') {
      if (!p) {
        if (Date.now() - L.joinAt > 3000 && !S.full) { L.joinAt = Date.now(); send({ t: 'join', name: me.name }); }
        return simple(S.full ? `<div class="sp"></div><p class="ca-big">This table is full</p><p class="ca-mid">There are already 20 players.</p><div class="sp"></div>`
          : `<div class="sp"></div><p class="ca-big">Joining…</p><div class="sp"></div>`);
      }
      const seat = players.indexOf(p) + 1;
      return simple(`<div class="sp"></div><div class="ca-seat">${seat}</div><p class="ca-big">You're in!</p>
        <p class="ca-mid">Seat ${seat} of ${players.length}. Your card will be dealt to this phone.</p>
        <p class="ca-mid" style="color:#b5c4b8">Waiting for the host to start the game.</p><div class="sp"></div>`);
    }
    if (!p) return simple(`<div class="sp"></div><p class="ca-big">This game has already started</p><p class="ca-mid">Keep this page open. You can join the next game.</p><div class="sp"></div>`);
    if (S.screen === 'over') {
      const won = S.winner === me.id;
      return simple(`<div class="sp"></div><div class="ca-res ${won ? 'win' : 'info'}">${won ? 'You won!' : `${nameOf(S.winner)} won!`}<small>${won ? 'Last one standing. Well played!' : 'Thanks for playing. Watch the TV for the next game.'}</small></div><div class="sp"></div>`);
    }
    if (p.out && !(S.phase === 'result' && S.res && (S.res.out || []).includes(me.id))) {
      return simple(`<div class="sp"></div><div class="ca-res out">You're out<small>Watch the TV to see who wins.</small></div><div class="sp"></div>`);
    }

    gameScreen();
    const resPhase = S.phase === 'result' && S.res;
    document.querySelector('.ca').classList.toggle('res', !!resPhase);
    setHTML('caRound', resPhase ? `Round ${S.res.heat ? S.round : S.round - 1} result` : `Round ${S.round}${S.dealer === me.id ? ' · You deal' : ''}`);
    setHTML('caLives', chips(p.lives, S.lives));
    const order = S.order || [], turnId = order[S.turn], mine = turnId === me.id;
    const nextId = order[S.turn + 1], dealer = S.dealer;
    let msg = '', sub = '', btns = '', log = S.log ? esc(S.log) : '';
    if (S.phase === 'deal') { msg = 'Dealing…'; sub = `${nameOf(dealer)} is dealing.`; log = ''; }
    else if (S.phase === 'turns') {
      if (mine) {
        const c = myCard();
        const key = S.dealNo + '.' + S.turn;
        if (L.buzz !== key) { L.buzz = key; buzz([90, 60, 90]); }
        msg = 'Your turn!';
        if (L.sent === key && Date.now() - L.sentAt < 5000) { sub = 'Sending…'; clearTimeout(reTimer); reTimer = setTimeout(update, 5100); }
        else if (c === null) sub = 'Getting your card…';
        else if (c % 13 === 12) { sub = 'You have a King, so you’re safe!'; btns = `<button class="keep" data-ca="keep">Keep my King</button>`; }
        else if (nextId !== dealer && (S.kings || []).includes(nextId)) { sub = `${nameOf(nextId)} has a King, so you can’t swap.`; btns = `<button class="keep" data-ca="keep">Keep</button>`; }
        else { sub = 'Keep your card, or swap it?'; btns = `<button class="keep" data-ca="keep">Keep</button><button class="swap" data-ca="swap">Swap with ${nameOf(nextId)}</button>`; }
      } else {
        msg = `${nameOf(turnId)}’s turn`;
        const pos = order.indexOf(me.id);
        sub = me.id === dealer ? (nextId === me.id ? 'They might swap with you! You’ll see your card at the end.' : 'You’re the dealer. Your card stays face down until everyone else has turned theirs over.')
          : pos < S.turn ? 'You’ve had your go.'
          : nextId === me.id ? 'You’re next. They might swap with you!' : 'Wait for your turn.';
      }
    } else if (S.phase === 'busy') {
      const fx = S.fx || {};
      msg = fx.a === me.id ? (fx.k === 'swap' ? `You swapped with ${nameOf(fx.b)}` : fx.k === 'deck' ? 'You swapped with the deck' : fx.k === 'block' ? `${nameOf(fx.b)}’s King blocked you!` : 'Wait…')
        : fx.b === me.id ? (fx.k === 'swap' ? `${nameOf(fx.a)} swapped with you!` : fx.k === 'block' ? `Your King blocked ${nameOf(fx.a)}!` : 'Wait…')
        : 'Wait…';
      sub = fx.b === me.id && me.id === dealer && fx.k === 'swap' ? 'Your new card stays face down for now.' : fx.a === me.id || fx.b === me.id ? '' : log; log = '';
    }
    else if (S.phase === 'dealer' && me.id === dealer) {
      const c = myCard();
      msg = 'Your choice!';
      if (L.sent === S.dealNo + '.' + S.turn && Date.now() - L.sentAt < 5000) { sub = 'Sending…'; clearTimeout(reTimer); reTimer = setTimeout(update, 5100); }
      else if (c === null) sub = 'Turning your card over…';
      else if (c % 13 === 12) { sub = 'You have a King, so you’re safe!'; btns = `<button class="keep" data-ca="keep">Keep my King</button>`; }
      else { sub = 'Stick with this card, or turn over a card from the deck instead?'; btns = `<button class="keep" data-ca="keep">Stick</button><button class="swap" data-ca="swap">Turn over a deck card</button>`; }
      log = '';
    }
    else if (S.phase === 'dealer') { msg = `${nameOf(dealer)}’s choice`; sub = 'The dealer sticks, or turns over a card from the deck.'; log = ''; }
    else if (S.phase === 'dbusy') {
      const fx = S.fx || {};
      msg = me.id === dealer ? (fx.k === 'deck' ? 'You turned over a deck card' : 'You stick') : log || 'Wait…';
      log = ''; sub = '';
    }
    else if (S.phase === 'reveal') {
      const low = S.low || [];
      msg = low.length ? (low.includes(me.id) ? 'Lowest card!' : 'You’re safe!') : 'Look at the TV!';
      sub = low.length ? '' : me.id === dealer ? 'Everyone else turns over first, then your card.' : 'Everyone’s cards are being turned over.';
    } else if (S.phase === 'result') {
      log = '';
      const r = S.res;
      if (!r) msg = 'Collecting the cards…';
      else if (r.heat) { msg = ''; sub = ''; btns = ''; }
      setHTML('caMsg', msg); setHTML('caSub', sub); setHTML('caLog', log);
      const res = !r ? '' : r.heat ? `<div class="ca-res info">Dead heat!<small>Nobody loses a life. The round is dealt again.</small></div>`
        : (r.out || []).includes(me.id) ? `<div class="ca-res out">You're out!<small>Bad luck. Watch the TV to see who wins.</small></div>`
        : (r.lost || []).includes(me.id) ? `<div class="ca-res lost">You lost a life<small>${p.lives} li${p.lives === 1 ? 'fe' : 'ves'} left${p.lives === 1 ? '. One more and you’re out!' : ''}</small></div>`
        : `<div class="ca-res safe">Safe!<small>${(r.lost || []).map(nameOf).join(' and ')} lost a life.</small></div>`;
      setHTML('caBtns', res);
      steady();
      return;
    }
    setHTML('caMsg', msg); setHTML('caSub', sub); setHTML('caLog', log); setHTML('caBtns', btns);
    steady();
  }

  function render(c) {
    style();
    ctx = c;
    const { S, me, send } = c;
    document.body.className = 'cta';
    if (S.gid !== L.gid) { const j = L.joinAt; L = fresh(); L.gid = S.gid; L.joinAt = j; }
    const p = (S.players || []).find(x => x.id === me.id);
    // Give the TV our public key, so it can lock our card to this phone.
    if (p) {
      myKeys().then(k => {
        if (p.kf !== k.pub.x.slice(0, 12) && Date.now() - lastKeySend > 2500) { lastKeySend = Date.now(); send({ t: 'key', pub: k.pub }); }
      }).catch(() => {});
    }
    const enc = S.cards && S.cards[me.id];
    if (enc && !cardCache[enc.ct]) openCard(S, me).then(() => ctx && update()).catch(() => {});

    // Card animations, in step with the TV.
    const fx = S.fx;
    let play = null;
    const first = !L.seen;
    L.seen = true;
    if (fx && fx.seq !== L.fxSeq) {
      L.fxSeq = fx.seq;
      if (first) L.dealtNo = S.dealNo; // joined part way: just show the card
      else play = fx;
    }
    update();
    if (play && L.screen === 'game') playFx(play);
    else if (play && play.k === 'deal') L.dealtNo = S.dealNo;
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ca]');
    if (!b || !ctx) return;
    const { S, send } = ctx;
    const myGo = S.phase === 'turns' ? (S.order || [])[S.turn] === ctx.me.id : S.phase === 'dealer' && S.dealer === ctx.me.id;
    if (!myGo) return;
    const key = S.dealNo + '.' + S.turn;
    if (L.sent === key && Date.now() - L.sentAt < 5000) return;
    L.sent = key; L.sentAt = Date.now();
    buzz(40);
    send({ t: 'act', d: S.dealNo, k: S.turn, a: b.dataset.ca });
    update();
  });

  function reset() { L = fresh(); ctx = null; clearTimeout(reTimer); }
  return { render, reset };
})();
