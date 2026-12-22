// Shared live-room code for Joe's Party Room.
// The TV page (host) and phones talk through an MQTT relay (our own first, free public ones as backup).
// Each room has its own channel name, so rooms never see each other.
//
// Topics, under NS + ROOM + "/":
//   host   retained {on:1, ts} while the TV page is open, {on:0} when it goes
//   state  retained, the whole game state as the TV sees it (phones draw from it)
//   in     messages from phones to the TV: {t:"join"|"bye"|"drop"|..., id, ...}
window.PR = (function () {
  // Our own relay (an EMQX Serverless deployment on Joe's free account). Its username and password are
  // visible to anyone who reads this file: they only let someone send messages through this relay,
  // nothing else. Leave url empty to use only the free public relays below.
  const OWN = { url: 'wss://zd161166.aka.eu-central-1.emqxsl.com:8084/mqtt', username: 'Joeby182', password: 'joesgamesroom' };
  // Tried in order by the TV. Phones try them all at once and use whichever has the room.
  const BROKERS = [
    ...(OWN.url ? [OWN] : []),
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://broker.emqx.io:8084/mqtt'
  ];
  const NS = 'jw-partyroom/v1/';
  // No I, O or L so codes are easy to read off a TV.
  const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ';

  // The site's root folder, worked out from where this file lives (/live/live.js).
  const ROOT = new URL('../', document.currentScript ? document.currentScript.src : location.href);

  const params = new URLSearchParams(location.search);
  // ?broker=ws://... overrides the relay list (local testing only).
  const override = params.get('broker');
  const brokerList = override ? [override] : BROKERS;

  function newCode() {
    const a = new Uint32Array(4);
    crypto.getRandomValues(a);
    return Array.from(a, n => LETTERS[n % LETTERS.length]).join('');
  }
  function cleanCode(s) { return String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); }
  function newId() {
    const a = new Uint32Array(2);
    crypto.getRandomValues(a);
    return Array.from(a, n => n.toString(36)).join('');
  }
  function topic(room, part) { return NS + room + '/' + part; }

  function store(key, val) {
    try {
      if (val === undefined) return JSON.parse(localStorage.getItem('pr.' + key));
      if (val === null) localStorage.removeItem('pr.' + key);
      else localStorage.setItem('pr.' + key, JSON.stringify(val));
    } catch (e) { return null; }
  }

  // Connect to one relay. Resolves once connected; rejects after a timeout.
  // After that the client reconnects by itself whenever it drops.
  // url is a relay address, or { url, username, password } for a relay that needs a login.
  function connect(url, opts) {
    const login = typeof url === 'object' && url ? { username: url.username, password: url.password } : {};
    if (typeof url === 'object' && url) url = url.url;
    return new Promise((resolve, reject) => {
      const c = mqtt.connect(url, Object.assign({
        clientId: 'pr_' + newId(), clean: true, keepalive: 20,
        reconnectPeriod: 2000, connectTimeout: 6000, protocolVersion: 4
      }, login, opts || {}));
      let done = false;
      const t = setTimeout(() => { if (!done) { done = true; c.end(true); reject(new Error('timeout')); } }, 7000);
      c.once('connect', () => { if (!done) { done = true; clearTimeout(t); resolve(c); } });
      c.on('error', () => {});
    });
  }

  function parse(buf) { try { return JSON.parse(buf.toString()); } catch (e) { return null; } }
  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  // Link a phone opens to join a room.
  function joinLink(room, brokerIdx) {
    const u = new URL('play/', ROOT);
    u.searchParams.set('r', room);
    if (override) u.searchParams.set('broker', override);
    else if (brokerIdx > 0) u.searchParams.set('b', brokerIdx);
    return u.toString();
  }
  // Short address to show on the TV for people who type it in.
  function joinText() { const u = new URL('play', ROOT); return (u.host + u.pathname); }

  function qrSVG(text) {
    const q = qrcode(0, 'M');
    q.addData(text);
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  }

  /* ---------- Host (TV) side ----------
     const room = PR.host({ key: 'derby', onMessage(m){}, onStatus(state, text){}, onReady(){} });
     room.code, room.send(stateObject), room.qr(el), room.newRoom(), room.end()
     The room code is remembered per game (key), so a refresh keeps the same room. */
  function host(opts) {
    const key = 'host.' + (opts.key || 'room');
    let code = (store(key) || {}).code || newCode();
    let client = null, brokerIdx = 0, sessionTs = Date.now(), last = null, alive = true;
    const status = (s, t) => opts.onStatus && opts.onStatus(s, t);
    const api = {
      get code() { return code; },
      get link() { return joinLink(code, brokerIdx); },
      get live() { return !!(client && client.connected); },
      text: joinText,
      qr(el) { if (el) el.innerHTML = qrSVG(api.link); },
      send(obj) {
        last = obj;
        if (client && client.connected) client.publish(topic(code, 'state'), JSON.stringify(obj), { qos: 1, retain: true });
      },
      newRoom() {
        clear(code);
        code = newCode(); sessionTs = Date.now(); last = null;
        store(key, { code });
        go();
      },
      end() {
        alive = false;
        if (window.PRBots) PRBots.detach(opts.key);
        clear(code);
        if (client) { const c = client; client = null; c.end(); }
      }
    };
    function clear(c) {
      if (!client || !client.connected) return;
      client.publish(topic(c, 'state'), '', { retain: true });
      client.publish(topic(c, 'host'), JSON.stringify({ on: 0 }), { retain: true });
    }
    async function go() {
      if (client) { const old = client; client = null; old.end(true); }
      status('wait', 'Connecting…');
      const myCode = code;
      const will = { topic: topic(code, 'host'), payload: JSON.stringify({ on: 0 }), qos: 1, retain: true };
      let c = null;
      for (let i = 0; i < brokerList.length && !c; i++) {
        try { c = await connect(brokerList[i], { will }); brokerIdx = i; } catch (e) { /* next relay */ }
      }
      if (!alive || myCode !== code) { if (c) c.end(true); return; }
      opts.onReady && opts.onReady();
      if (!c) { status('', 'Can\'t reach the live relay. Check the Wi-Fi, then refresh.'); return; }
      client = c;
      const hello = () => {
        c.subscribe([topic(code, 'in'), topic(code, 'host')], { qos: 1 });
        c.publish(topic(code, 'host'), JSON.stringify({ on: 1, ts: sessionTs }), { qos: 1, retain: true });
        if (last) c.publish(topic(code, 'state'), JSON.stringify(last), { qos: 1, retain: true });
        status('on', 'Live');
      };
      c.on('connect', hello);
      c.on('reconnect', () => status('wait', 'Reconnecting…'));
      c.on('offline', () => status('wait', 'Offline, retrying…'));
      c.on('message', (t, buf) => {
        if (c !== client || !alive) return;
        // After a refresh, the relay can drop the old page's connection a little later and mark the
        // room as closed. This page is still running it, so say the room is open again.
        if (t === topic(code, 'host')) {
          const h = parse(buf);
          if (!h || h.on !== 1) c.publish(topic(code, 'host'), JSON.stringify({ on: 1, ts: sessionTs }), { qos: 1, retain: true });
          return;
        }
        if (t !== topic(code, 'in')) return;
        const m = parse(buf);
        if (m && typeof m.id === 'string' && m.id.length <= 40) opts.onMessage(m);
      });
      hello();
    }
    store(key, { code });
    go();
    if (window.PRBots) PRBots.attach(opts.key, opts); // practice players (bots.js), for games that pass peek()
    return api;
  }

  // Tiny sound maker for pages without their own. Unlock with a tap first.
  let ac = null;
  function unlockSound() {
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; }
  }
  function beep(freq, len, type, vol) {
    if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.15, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + len);
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + len);
  }

  return { BROKERS, brokerList, params, ROOT, newCode, cleanCode, newId, topic, store, connect, parse, esc, joinLink, joinText, qrSVG, host, unlockSound, beep };
})();
