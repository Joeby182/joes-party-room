/* The Will: the mini-games' shared parts, used by the TV, the phones and the tests.
 *
 * A mini-game is one file in minis/ that calls WillGames.add({...}). The main TV runs it. The phones only send what was tapped.
 *   id, name, kind        kind: "hand" (steady), "bluff" or "nerve". A night has one of each
 *   how                   two short lines, shown on the TV and the phones before it starts
 *   ms                    the longest it can last
 *   begin(k)              gives M, everything about this go. M must survive JSON, so numbers, text, lists and plain objects only
 *   tick(M, ms, k)        time passes. Bots play here too: k.bot(seat) says if a seat is played by the computer
 *   act(M, seat, m, k)    a phone sent m. Give false if it means nothing now. Never trust it: check every value
 *   over(M)               true when it's finished
 *   scores(M, k)          a number for each seat, best highest. Avoid ties: seals are handed out by place
 *   score(M, seat)        that seat's score in words
 *   pub(M)                what the TVs and every phone may see. MUST NOT hold anything that gives a secret away
 *   priv(M, seat)         what only that seat's phone may see (optional). It is locked to the phone
 *   tv(who)               gives draw(c, M, dt): paints the public view in a space 1600 wide and 900 high
 *   phone(el, x)          gives { draw(M, priv), end() }. x: seat, who, send(message), buzz(ms), fx(name)
 * k: n, rnd(), pick(list), shuffle(list), ri(a, b), chance(p), clamp(n, a, b), bot(seat), say(name, data) for sounds, changed()
 * Call k.changed() whenever the phones need to know something new. Never more than about 3 times a second for long.
 * who: [{ name, char, col }] by seat. Both TVs draw from pub(M), and the second one is up to a second behind, so anything that
 * needs quick reactions has to show on the phone as well. */
(function (root) {
"use strict";
const list = [], byId = {}, pics = {};
const api = {
  list, byId, base: "",
  add(d) { byId[d.id] = d; list.push(d); },
  // A picture for painting with. The browser looks after it: never keep unpacked copies (a Fire Stick has 1 GB in all).
  pic(name) { let p = pics[name]; if (!p) { p = pics[name] = new Image(); p.decoding = "async"; p.src = api.base + "art/" + name + ".webp"; } return p.complete && p.naturalWidth ? p : null; },
  // Fills a box with a picture, cutting off whatever doesn't fit.
  cover(c, name, x, y, w, h, up = .5) { const p = api.pic(name); if (!p) { c.fillStyle = "#140d09"; c.fillRect(x, y, w, h); return; } const s = Math.max(w / p.naturalWidth, h / p.naturalHeight), sw = w / s, sh = h / s; c.drawImage(p, (p.naturalWidth - sw) / 2, (p.naturalHeight - sh) * up, sw, sh, x, y, w, h); },
  // Draws a picture by its middle and bottom, at a height, keeping its shape.
  stand(c, name, x, y, h, a = 1) { const p = api.pic(name); if (!p) return; const w = h * p.naturalWidth / p.naturalHeight; c.globalAlpha = a; c.drawImage(p, x - w / 2, y - h, w, h); c.globalAlpha = 1; },
  text(c, t, x, y, size, col = "#fff3dc", align = "center", font = '"EB Garamond","IM Fell English",Georgia,serif', max) { c.font = `${size}px ${font}`; c.textAlign = align; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(t, x, y, max); },
  // A face with a name under it, for showing whose is whose.
  face(c, p, x, y, r, col) { c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = "#120c09"; c.fill(); c.clip(); const q = api.pic((p.dead ? "fg-" : "f-") + p.char); if (q) c.drawImage(q, x - r, y - r, r * 2, r * 2); c.restore(); c.beginPath(); c.arc(x, y, r, 0, 7); c.lineWidth = r * .1; c.strokeStyle = col || (p.dead ? "#a9cbd8" : "#efb94f"); c.stroke(); },
  panel(c, x, y, w, h, fill = "rgba(20,12,8,.86)", line = "#6d4d2a") { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, 10) : c.rect(x, y, w, h); c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = 2; c.strokeStyle = line; c.stroke(); } },
  // The same made-up numbers every time from one seed.
  random(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
  // What tick() and act() get, for the tests and for the example the TV plays beside how to play.
  kit(n, rnd, extra) { const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); return Object.assign({ n, rnd, ri, pick: a => a[Math.floor(rnd() * a.length)], chance: p => rnd() < p, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; }, bot: () => true, say() {}, changed() {} }, extra); },
};
root.WillGames = api;
})(typeof window === "undefined" ? globalThis : window);
