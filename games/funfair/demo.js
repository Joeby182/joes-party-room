/* A taste of the next mini-game, on the TV beside how to play it: about ten seconds of somebody playing, over and over until it starts.
 *
 * It isn't a film. It's the real game, fed a recording of what a player did (the same trick as watch.js), so it is tiny, looks exactly like
 * the phones and wears the map's own pictures. The characters are the people playing. The recordings are made by tools/funfair-test/demos.js:
 * demos/<id>.json is { h, top: the phone's shape, seed, n: how many play, from, to: which frames to show, 60 a second, e: [frame, what, ...] }.
 * Make a game's again whenever how it plays changes. A game without one just shows its picture, as before.
 * One at a time, and all of it is let go when the card closes: a Fire Stick is short of memory. */
window.FairDemo = (function () {
  "use strict";
  const HERE = new URL("demos/", document.currentScript.src).href, REST = 900;
  let id = "", k = 0, tape = null, crew = null, cv = null, run = null, i = 0, e = 0, last = 0, owed = 0, drawn = 0, rest = 0;
  function stop() { if (run) run.stop(); if (cv) { cv.remove(); cv.width = cv.height = 0; } id = ""; tape = crew = cv = run = null; }
  function fetchIt(def, s, ready) {
    stop(); id = def.id; k = 0; const mine = id, who = s.mg.who.map(q => s.players.find(p => p.id === q)).filter(Boolean).map(p => p.char), all = who.concat(Object.keys(Fair.CHARS).filter(c => !who.includes(c)));
    fetch(HERE + id + ".json").then(r => r.ok ? r.json() : null).then(t => {
      if (!t || id !== mine) return; const l = all.slice(0, t.n).map((char, j) => ({ name: Fair.CHARS[char].name, char, col: Fair.CHARS[char].col, bot: j ? 1 : 0 }));
      return Fair.ready(def, l).then(() => { if (id !== mine) return; tape = t; crew = l; ready(); });
    }).catch(() => {});
  }
  function begin(def) { if (run) run.stop(); i = e = 0; owed = rest = 0; run = Fair.run(cv, def, { players: crew, seat: 0, seed: tape.seed, music: false, replay: { h: tape.h, top: tape.top }, onDone() {} }); }
  function step() { while (e < tape.e.length && tape.e[e][0] <= i) run.act(...tape.e[e++].slice(1)); i++; run.step(1 / 60); }
  // def: the mini-game that's coming up, or nothing once it has started. ready() is called when there's something to show.
  function frame(now, def, s, ready) {
    const dt = Math.min(100, Math.max(0, now - last)); last = now; if (!def) { if (id) stop(); return; } if (def.id !== id) return fetchIt(def, s, ready);
    const spot = tape && document.getElementById("demo"); if (!spot || s.paused) return;
    try {
      if (!cv) cv = document.createElement("canvas"); if (cv.parentNode !== spot) spot.append(cv); // the card is drawn again each time somebody is ready
      if (k !== innerWidth) { const w = spot.clientWidth; if (!w) return; k = innerWidth; const d = Math.min(devicePixelRatio || 1, 1.5, 1920 / innerWidth); cv.width = Math.round(w * d); cv.height = Math.round(spot.clientHeight * d); if (run) run.size(); }
      if (!run) begin(def);
      if (i < tape.from) { cv.style.opacity = 0; for (let n = 0; n < 12 && i < tape.from; n++) step(); return; } // past the 3, 2, 1, a few at a time so the page never sticks
      if (rest) { if (now > rest) begin(def); return; }
      owed += dt * .06; while (owed >= 1 && i < tape.to) { owed--; step(); }
      if (now - drawn > 30) { drawn = now; run.draw(); cv.style.opacity = 1; } if (i >= tape.to) rest = now + REST;
    } catch (x) { console.warn("No demo for " + def.name + ": " + x.message); const was = id; stop(); id = was; ready(); }
  }
  return { frame, stop, has: def => !!tape && id === def.id, get on() { return !!run; } };
})();
