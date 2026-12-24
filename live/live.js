// Shared live-room code for Joe's Party Room.
// The TV page (host) and phones talk through an MQTT relay (our own first, free public ones as backup).
// Each room has its own channel name, so rooms never see each other.
//
// Topics, under NS + ROOM + "/":
//   host   retained {on:1, ts} while the TV page is open, {on:0} when it goes
//   state  retained, the whole game state as the TV sees it (phones draw from it)
//   in     messages from phones to the TV: {t:"join"|"bye"|"drop"|..., id, ...}
// A second TV in another house has its own channel, NS + "tv/" + 6 digits + "/", which only exists while both are open:
//   ask    from the second TV: {t:"watch"|"bye", id}, repeated every few seconds
//   out    from the main TV: everything the second one needs to draw the same picture. Sent only while one is watching.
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
  function newTvCode() { const a = new Uint32Array(1); crypto.getRandomValues(a); return String(100000 + a[0] % 900000); }
  function cleanTvCode(s) { return String(s || '').replace(/\D/g, '').slice(0, 6); }
  function topic(room, part) { return NS + room + '/' + part; }
  function tvTopic(tv, part) { return NS + 'tv/' + tv + '/' + part; }

  function store(key, val) {
    try {
      if (val === undefined) return JSON.parse(localStorage.getItem('pr.' + key));
      if (val === null) localStorage.removeItem('pr.' + key);
      else localStorage.setItem('pr.' + key, JSON.stringify(val));
    } catch (e) { return null; }
  }

  // On weak Wi-Fi a link can go dead without anyone being told, and MQTT's own check takes half a minute to notice.
  // So when nothing has come back for a few seconds this asks for a sign of life, and starts a new connection if none comes.
  // Anything sent in the meantime is sent again on the new one.
  function watchLink(c) {
    let heard = Date.now(), asked = 0, last = heard;
    c.on('packetreceive', () => { heard = Date.now(); asked = 0; });
    c.on('packetsend', p => { if (!asked && (p.cmd === 'pingreq' || (p.cmd === 'publish' && p.qos))) asked = Date.now(); });
    const t = setInterval(() => {
      const now = Date.now(), slept = now - last > 3000; last = now;
      if (c.disconnecting || c.disconnected) return clearInterval(t);
      if (!c.connected) { heard = now; asked = 0; return; }
      if (slept) asked = 0; // this page was held up, so whatever came is still waiting to be read
      if (asked && now - asked > 4000) { heard = now; asked = 0; c._cleanUp(true); } // what mqtt.js does itself when its own check fails
      else if (!asked && now - heard > 3000) c.sendPing();
    }, 1000);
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
        reconnectPeriod: 1000, connectTimeout: 6000, protocolVersion: 4
      }, login, opts || {}));
      let done = false;
      const t = setTimeout(() => { if (!done) { done = true; c.end(true); reject(new Error('timeout')); } }, 7000);
      c.once('connect', () => { if (!done) { done = true; clearTimeout(t); watchLink(c); resolve(c); } });
      c.on('error', () => {});
    });
  }

  function parse(buf) { try { return JSON.parse(buf.toString()); } catch (e) { return null; } }
  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  // Link a phone opens to join a room.
  function joinLink(room, brokerIdx, path) {
    const u = new URL(path || 'play/', ROOT);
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
     The room code is remembered per game (key), so a refresh keeps the same room. path: the page its QR code opens, if not play/.
     Second TV: pass mirror() (returns everything a copy of this page needs) and onWatch(howMany). room.makeTvCode()
     gives the code to show (room.tvCode is '' until then); call room.mirror(events) whenever the picture changes. It does nothing until a second TV is watching. */
  function host(opts) {
    const key = 'host.' + (opts.key || 'room');
    const kept = store(key) || {}; let code = kept.code || newCode(), tv = cleanTvCode(kept.tv).length === 6 ? kept.tv : '';
    const watching = new Map(); let sentTv = 0, beat = 0, goodbye = 0;
    let client = null, brokerIdx = 0, sessionTs = Date.now(), last = null, alive = true;
    const status = (s, t) => opts.onStatus && opts.onStatus(s, t);
    const api = {
      get code() { return code; },
      get link() { return joinLink(code, brokerIdx, opts.path); },
      get live() { return !!(client && client.connected); },
      text: joinText,
      get tvCode() { return tv; },
      makeTvCode() { if (!tv) { tv = newTvCode(); store(key, { code, tv }); if (client && client.connected) client.subscribe(tvTopic(tv, 'ask'), { qos: 1 }); } return tv; },
      get watching() { return watching.size; },
      mirror(ev) {
        if (!watching.size || !client || !client.connected) return false;
        client.publish(tvTopic(tv, 'out'), JSON.stringify(Object.assign({ ts: sessionTs, at: Date.now(), n: ++sentTv, room: code, b: brokerIdx, ev: ev || [] }, opts.mirror())), { qos: 1 });
      },
      qr(el) { if (el) el.innerHTML = qrSVG(api.link); },
      send(obj) {
        last = obj;
        if (client && client.connected) client.publish(topic(code, 'state'), JSON.stringify(obj), { qos: 1, retain: true });
      },
      newRoom() {
        clear(code);
        code = newCode(); tv = ''; sessionTs = Date.now(); last = null; sentTv = 0;
        store(key, { code, tv });
        go();
      },
      end() {
        alive = false; clearInterval(beat);
        if (window.PRBots) PRBots.detach(opts.key);
        clear(code);
        if (client) { const c = client; client = null; c.end(); }
      }
    };
    function clear(c) {
      if (!client || !client.connected) return;
      client.publish(topic(c, 'state'), '', { retain: true });
      client.publish(topic(c, 'host'), JSON.stringify({ on: 0 }), { retain: true });
      if (watching.size) { goodbye = 400; client.publish(tvTopic(tv, 'out'), JSON.stringify({ end: 1 }), { qos: 1 }); watching.clear(); opts.onWatch && opts.onWatch(0); }
    }
    function asked(m) {
      if (!m || typeof m.id !== 'string' || m.id.length > 40) return;
      const had = watching.size, fresh = !watching.has(m.id);
      if (m.t === 'bye') watching.delete(m.id);
      else if (m.t === 'watch' && (!fresh || had < 8)) { watching.set(m.id, Date.now()); if (fresh || m.now) api.mirror(); }
      if (watching.size !== had) opts.onWatch && opts.onWatch(watching.size);
    }
    // A steady beat, so a second TV can tell "nothing is happening" from "the main TV has gone".
    if (opts.mirror) beat = setInterval(() => {
      const had = watching.size; watching.forEach((at, id) => { if (Date.now() - at > 25000) watching.delete(id); });
      if (watching.size !== had) opts.onWatch && opts.onWatch(watching.size);
      api.mirror();
    }, 4000);
    async function go() {
      if (client) { const old = client; client = null; if (goodbye) setTimeout(() => old.end(true), goodbye); else old.end(true); goodbye = 0; } // let a second TV hear it first
      status('wait', 'Connecting…');
      const myCode = code;
      const will = { topic: topic(code, 'host'), payload: JSON.stringify({ on: 0 }), qos: 1, retain: true };
      let c = null;
      for (let i = 0; i < brokerList.length && !c; i++) {
        // clean: false makes the relay keep what the phones say while this page is reconnecting
        try { c = await connect(brokerList[i], { will, clean: false }); brokerIdx = i; } catch (e) { /* next relay */ }
      }
      if (!alive || myCode !== code) { if (c) c.end(true); return; }
      opts.onReady && opts.onReady();
      if (!c) { status('', 'Can\'t reach the live relay. Check the Wi-Fi, then refresh.'); return; }
      client = c;
      const hello = () => {
        c.subscribe([topic(code, 'in'), topic(code, 'host')].concat(opts.mirror && tv ? tvTopic(tv, 'ask') : []), { qos: 1 });
        c.publish(topic(code, 'host'), JSON.stringify({ on: 1, ts: sessionTs }), { qos: 1, retain: true });
        if (last) c.publish(topic(code, 'state'), JSON.stringify(last), { qos: 1, retain: true });
        status('on', 'Live');
        api.mirror();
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
        if (tv && opts.mirror && t === tvTopic(tv, 'ask')) return asked(parse(buf));
        if (t !== topic(code, 'in')) return;
        const m = parse(buf);
        if (m && typeof m.id === 'string' && m.id.length <= 40) opts.onMessage(m);
      });
      hello();
    }
    store(key, { code, tv });
    go();
    if (window.PRBots) PRBots.attach(opts.key, opts); // practice players (bots.js), for games that pass peek()
    return api;
  }

  /* ---------- A second TV ----------
     const f = PR.follow({ code: '123456', onData(d){}, onStatus(s){} }); f.stop()
     Asks every relay for the main TV with that code and passes on what it sends. s: 'none' (nothing has answered yet),
     'offline' (can't reach any relay), 'on', 'lost' (it was there, now it's quiet), 'ended' (it closed or changed room).
     Messages between houses arrive unevenly, so each one is held until the same short time after it was sent: a touch behind,
     but moving evenly. The hold is a little longer than the worst delay in the last minute. onData's second argument is how
     many ms late a message is being shown. */
  function follow(opts) {
    const id = 'tv' + newId(), code = cleanTvCode(opts.code), clients = []; let from = null, heardAt = 0, ts = 0, n = 0, now = '', alive = true, tried = 0, ended = false;
    const queue = [], trips = []; let hold = 250, timer2 = 0;
    function arrived(d) {
      const t = Date.now(), trip = t - d.at; if (!Number.isFinite(trip) || now !== 'on') { queue.length = 0; opts.onData(d, 0); return; }
      trips.push([t, trip]); while (trips[0][0] < t - 60000) trips.shift();
      let best = Infinity, worst = 0; trips.forEach(q => { best = Math.min(best, q[1]); worst = Math.max(worst, q[1]); });
      const want = Math.max(120, Math.min(900, worst - best + 40)); hold = want > hold ? want : Math.max(want, hold * .98);
      queue.push({ d, due: d.at + best + hold }); play();
    }
    function play() { clearTimeout(timer2); while (alive && queue.length && queue[0].due <= Date.now()) { const q = queue.shift(); opts.onData(q.d, Date.now() - q.due); } if (alive && queue.length) timer2 = setTimeout(play, queue[0].due - Date.now()); }
    const status = s => { if (s !== now && alive) { now = s; opts.onStatus && opts.onStatus(s); } };
    const ask = (c, t, now) => { if (c.connected) c.publish(tvTopic(code, 'ask'), JSON.stringify({ t, id, now }), { qos: 0 }); }; // now: just (re)connected, so send the picture straight away
    // Nothing that came over the air may be read as part of the page.
    const read = buf => { try { return JSON.parse(buf.toString(), (k, v) => typeof v === 'string' ? v.replace(/[<>"]/g, '') : v); } catch (e) { return null; } };
    brokerList.forEach(url => connect(url).then(c => {
      if (!alive) return c.end(true);
      clients.push(c);
      const hello = () => c.subscribe(tvTopic(code, 'out'), { qos: 1 }, () => ask(c, 'watch', 1));
      c.on('connect', hello); hello();
      c.on('message', (t, buf) => {
        const d = read(buf); if (!alive || !d || (from && from !== c && Date.now() - heardAt < 12000)) return;
        if (d.end) { ended = true; queue.length = 0; return status('ended'); }
        if (d.ts === ts && d.n <= n) return; // a repeat
        ts = d.ts; n = d.n; from = c; heardAt = Date.now(); ended = false; arrived(d); status('on');
      });
    }).catch(() => {}).then(() => { tried++; }));
    const t0 = Date.now(), timer = setInterval(() => {
      if (Date.now() - askedAt > 4500) { askedAt = Date.now(); clients.forEach(c => ask(c, 'watch')); }
      if (ended) return;
      if (heardAt) { if (Date.now() - heardAt > 12000) status('lost'); }
      else if (tried === brokerList.length && !clients.length) status('offline');
      else if (clients.length && Date.now() - t0 > 7000) status('none');
    }, 500); let askedAt = t0;
    function stop() { if (!alive) return; alive = false; clearInterval(timer); clients.forEach(c => { ask(c, 'bye'); c.end(); }); }
    addEventListener('pagehide', e => { if (!e.persisted) stop(); });
    return { stop };
  }
  // Short address for the page where the code is typed.
  function tvText() { const u = new URL('tv', ROOT); return (u.host + u.pathname); }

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

  return { BROKERS, brokerList, params, ROOT, newCode, cleanCode, newId, topic, store, connect, parse, esc, joinLink, joinText, qrSVG, host, follow, cleanTvCode, tvText, unlockSound, beep };
})();
