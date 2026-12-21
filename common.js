// Shared bits for the Party Room host (TV) and player (phone) pages.
// Live messages go through a free public MQTT relay. Each room uses its own
// channel name, so rooms never see each other.
window.PR = (function () {
  // Relays to try, in order. If one is down the host moves to the next and
  // tells phones which one to use through the QR link.
  const BROKERS = [
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://broker.emqx.io:8084/mqtt'
  ];
  const NS = 'jw-partyroom/v1/';
  // No I, O, L, 0, 1 so codes are easy to read off a TV.
  const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ';

  const params = new URLSearchParams(location.search);
  // ?broker=ws://... overrides the list (used for local testing only).
  const brokerList = params.get('broker') ? [params.get('broker')] : BROKERS;

  function newCode() {
    const a = new Uint32Array(4);
    crypto.getRandomValues(a);
    return Array.from(a, n => LETTERS[n % LETTERS.length]).join('');
  }
  function cleanCode(s) {
    return String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  }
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

  // Connect to one relay. Resolves with the client once connected, rejects
  // if it can't connect within the timeout. The client keeps reconnecting
  // by itself after a drop.
  function connect(url, opts) {
    return new Promise((resolve, reject) => {
      const c = mqtt.connect(url, Object.assign({
        clientId: 'pr_' + newId(),
        clean: true,
        keepalive: 20,
        reconnectPeriod: 2000,
        connectTimeout: 6000,
        protocolVersion: 4
      }, opts || {}));
      let done = false;
      const t = setTimeout(() => {
        if (!done) { done = true; c.end(true); reject(new Error('timeout')); }
      }, 7000);
      c.once('connect', () => {
        if (!done) { done = true; clearTimeout(t); resolve(c); }
      });
      c.on('error', () => {});
    });
  }

  function parse(buf) {
    try { return JSON.parse(buf.toString()); } catch (e) { return null; }
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  // Tiny sound maker. Must be unlocked by a tap first.
  let ac = null;
  function unlockSound() {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { ac = null; }
  }
  function beep(freq, len, type, vol) {
    if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square';
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.15, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + len);
    o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + len);
  }

  return { BROKERS, brokerList, params, newCode, cleanCode, newId, topic, store, connect, parse, esc, unlockSound, beep };
})();
