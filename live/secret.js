/* Locking each player's secrets to their own phone. Used by both ends: a game's TV page and its phone.js.
 * The phone makes a key pair and tells the TV the public half. The TV locks that player's secrets with it, so nothing that
 * goes through the relay can be read by anybody else in the room. Every message is padded to a round size, so its length
 * doesn't say who is holding what. */
window.PRSecret = (function () {
  const EC = { name: "ECDH", namedCurve: "P-256" }, BLOCK = 1024, b64 = buf => { let s = ""; new Uint8Array(buf).forEach(c => { s += String.fromCharCode(c); }); return btoa(s); }, un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  let mine = null; const shared = {};
  function keys(name) {
    return mine = mine || (async () => {
      try { const s = JSON.parse(localStorage.getItem(name)); if (s && s.priv) return { priv: await crypto.subtle.importKey("jwk", s.priv, EC, false, ["deriveKey"]), pub: s.pub }; } catch (_) {}
      const kp = await crypto.subtle.generateKey(EC, true, ["deriveKey"]), pj = await crypto.subtle.exportKey("jwk", kp.publicKey), priv = await crypto.subtle.exportKey("jwk", kp.privateKey), pub = { x: pj.x, y: pj.y };
      try { localStorage.setItem(name, JSON.stringify({ priv, pub })); } catch (_) {} return { priv: kp.privateKey, pub };
    })();
  }
  const both = (name, pub) => shared[pub.x] = shared[pub.x] || (async () => { const k = await keys(name), them = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: pub.x, y: pub.y, ext: true }, EC, false, []); return crypto.subtle.deriveKey({ name: "ECDH", public: them }, k.priv, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); })();
  async function lock(name, pub, obj, block = BLOCK) { // block: a smaller size for games whose secrets are only ever a few words
    const raw = new TextEncoder().encode(JSON.stringify(obj)), full = new Uint8Array(Math.ceil(raw.length / block) * block).fill(32); full.set(raw);
    const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + "." + b64(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await both(name, pub), full));
  }
  async function open(name, pub, text) { const [iv, ct] = text.split("."); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: un64(iv) }, await both(name, pub), un64(ct)))); }
  const goodKey = p => !!p && typeof p.x === "string" && typeof p.y === "string" && p.x.length < 60 && p.y.length < 60;
  return { keys, lock, open, goodKey };
})();
