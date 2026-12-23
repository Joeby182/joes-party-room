/* Watching a mini-game on the TV. Any map can use it: it knows nothing about the board, only the games marked tv: true.
 *
 * Every phone sends its tape along with its score, twice a second (phone.js). The TV runs the same game, feeds it the tape and so
 * draws exactly what that player sees, about a second behind. A solo game gets a window for each player; a pretend player has no
 * tape, so theirs shows the character and a score. A group game is shown once, right across, from whichever phone's tape is
 * coming in best, and moves to another phone's if that one drops out.
 *
 * A piece of tape: { r: which run (a phone that reloads starts another), n: number of its first frame, f: a digit per frame, e: [frame, what, ...],
 *   end: 1 on the last } and on the first also { h, top: the phone's shape, p: its pace if it's an easier, slower game, i: its seat, c: [[name, character], ...] from that seat on }.
 * A second TV is sent the same pieces, and everything so far when it joins. */
window.FairWatch = function () {
  "use strict";
  const LAG = 750, LOST = 3500, MAX = 20000, ms = Object.fromEntries([...Fair.DIGIT].map((d, i) => [d, i])), num = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
  let m = null, def = null, seed = 0, tapes = {}, views = {}, main = null, queue = [], tabs = {}, last = 0, tick = 0, slow = 0, every = 1, sharp = 1, waits = 0; // waits: how often a phone's tape ran out, for speed.js

  function start(mg) { stop(); m = mg.m; def = Fair.byId[mg.id]; seed = mg.seed; }
  function stop() { Object.values(views).forEach(v => v.run && v.run.stop()); m = def = main = null; tapes = {}; views = {}; queue = []; tabs = {}; tick = 0; }

  /* ---------- tape coming in ---------- */
  function feed(id, no, mg, q, pass) {
    if (!q || typeof q !== "object" || no !== mg.m) return; if (m !== mg.m) start(mg); if (!def || !def.tv) return;
    let t = tapes[id]; if (!t || t.r !== q.r) {
      if (q.n !== 0 || !num(q.h, 300, 1400) || !num(q.top, 0, 300) || !num(q.i, 0, 9) || !Array.isArray(q.c) || !q.c.length || q.c.length > 9 || q.c.some(x => !Fair.CHARS[x && x[1]])) return;
      t = tapes[id] = { r: q.r, h: q.h, top: q.top, p: num(q.p, .5, 1) ? q.p : 1, i: q.i, c: q.c.map(x => [String(x[0]).slice(0, 20), x[1]]), f: "", e: [], total: 0, at: 0, end: 0 }; drop(id);
    }
    if (typeof q.f === "string" && Array.isArray(q.e)) {
      if (q.n > t.f.length || q.n + q.f.length > MAX) t.torn = 1; // a piece never came: nothing after it can be trusted
      else if (q.n === 0 && q.f.length > t.f.length) { t.f = q.f; t.e = q.e.filter(Array.isArray); t.total = 0; for (const d of q.f) t.total += ms[d] || 0; } // everything so far, in one go
      else if (q.n === t.f.length) { t.f += q.f; for (const d of q.f) t.total += ms[d] || 0; t.e.push(...q.e.filter(Array.isArray)); }
    }
    if (q.end) t.end = 1; t.at = performance.now(); if (pass) queue.push([id, no, q]);
  }
  // Another TV has just joined: it needs the lot, from the start.
  function again() { queue = Object.entries(tapes).filter(([, t]) => !t.torn).map(([id, t]) => [id, m, { r: t.r, n: 0, h: t.h, top: t.top, p: t.p, i: t.i, c: t.c, f: t.f, e: t.e.slice(), end: t.end }]); }

  /* ---------- playing it back ---------- */
  function drop(id) { const v = views[id]; if (v) { if (v.run) v.run.stop(); if (v.el.parentNode) v.el.parentNode.classList.remove("on"); v.el.remove(); } delete views[id]; if (main === id) main = null; }
  function open(id) {
    const t = tapes[id], v = views[id] = { t, i: 0, e: 0, played: 0, going: false, el: document.createElement("canvas"), run: null }, crew = t.c.map(([name, char], k) => ({ name, char, col: Fair.CHARS[char].col, bot: k ? 1 : 0 }));
    Fair.ready(def, crew).then(() => { if (views[id] !== v) return; v.crew = crew; }); return v;
  }
  // The canvas goes wherever the page has left room for it, as big as fits (or a shade bigger, if that fills the window), and no sharper than it needs to be.
  // Measuring makes the browser lay the page out again, so it is only done a couple of times a second.
  function place(v, spot) {
    if (v.el.parentNode !== spot) { spot.prepend(v.el); v.w = 0; } if (v.w && last < v.look && v.sharp === sharp) return true; v.look = last + 400; v.sharp = sharp; const w = spot.clientWidth, h = spot.clientHeight, key = w + "x" + h + "x" + sharp; if (!w || !h) return false; if (v.key === key && v.w) return true; v.key = key; v.w = w;
    let cw = w, ch = h; if (!def.group) { const a = 390 / v.t.h; cw = Math.min(w, h * a); ch = cw / a; const up = Math.min(1.08, Math.max(w / cw, h / ch)); cw *= up; ch *= up; v.el.style.width = cw + "px"; v.el.style.height = ch + "px"; }
    const d = Math.min(devicePixelRatio || 1, 2, 1920 / innerWidth) * sharp; v.el.width = Math.round(cw * d); v.el.height = Math.round(ch * d);
    if (!v.run) { const t = v.t; v.run = Fair.run(v.el, def, { players: v.crew, seat: t.i, seed, music: false, replay: { h: t.h, top: t.top }, wide: !!def.group, net: def.group ? {} : undefined, answers(r) { if (!tabs[r]) throw new Error("answers missing"); return tabs[r]; }, peers: () => Object.values(views).filter(o => o !== v && o.run && !o.t.end && performance.now() - o.t.at < LOST).map(o => o.run.live), onDone() {} }); } else v.run.size();
    spot.classList.add("on"); return true;
  }
  const behind = v => v.t.total - v.played;
  function frameOf(v) { const t = v.t, d = ms[t.f[v.i]] || 0; while (v.e < t.e.length && t.e[v.e][0] <= v.i) v.run.act(...t.e[v.e++].slice(1)); v.i++; v.played += d; v.run.step(d / 1000); }
  function play(v, dt) {
    const t = v.t, b = behind(v); if (!v.going) { if (b < LAG && !t.end) return; v.going = true; v.owed = 0; }
    if (v.i >= t.f.length) { if (!t.end) { v.going = false; waits++; } return; } // ran dry: that phone's link is uneven
    if (b > 3000) { let n = 2500; while (behind(v) > LAG && n-- && v.i < t.f.length) frameOf(v); return; } // a long way back, after a dropout: skip to now
    v.owed += dt * t.p * (b > LAG + 700 ? 1.2 : b < LAG - 500 && !t.end ? .92 : 1);
    while (v.i < t.f.length && v.owed >= (ms[t.f[v.i]] || 0) * .5) { v.owed -= ms[t.f[v.i]] || 0; frameOf(v); }
  }
  // Whose tape a group game is shown from: stay with the same one unless it has gone quiet and somebody else's hasn't.
  function choose(now) {
    const ok = Object.keys(tapes).filter(id => !tapes[id].torn), live = ok.filter(id => tapes[id].end || now - tapes[id].at < LOST); if (main && ok.includes(main) && (live.includes(main) || !live.length)) return main;
    const best = (live.length ? live : ok).sort((a, b) => tapes[b].total - tapes[a].total)[0] || null; if (best !== main) { if (main) drop(main); main = best; } return main;
  }
  function frame(now, mg, paused) {
    const dt = Math.min(250, Math.max(0, now - last)); last = now; if (!mg) { if (m != null) stop(); return; } if (m !== mg.m) start(mg); if (mg.tab && !tabs[mg.tab.r]) tabs[mg.tab.r] = mg.tab.all; if (paused || !def || !def.tv) return;
    tick++; const ids = def.group ? [choose(now)].filter(Boolean) : Object.keys(tapes).filter(id => !tapes[id].torn), many = ids.length; let k = 0;
    for (const id of Object.keys(views)) if (tapes[id].torn) drop(id);
    for (const id of ids) {
      const v = views[id] || open(id), spot = def.group ? document.querySelector("#mg .wide") : document.querySelector(`#mg [data-win="${CSS.escape(id)}"]`); if (!v.crew || !spot || v.bad) continue;
      try { if (!place(v, spot)) continue; play(v, dt); if ((tick + k++) % Math.max(every, many > 2 ? 2 : 1) === 0) v.run.draw(); } // several windows take turns, so each still moves smoothly
      catch (e) { console.warn("Can't show that one: " + e.message); v.bad = 1; tapes[id].torn = 1; }
    }
    // Can't keep up for a second or two: draw less often first, then a little less sharply.
    if (many && dt < 250) { slow = dt > 42 ? slow + dt : Math.max(0, slow - dt * .7); if (slow > 1500) { slow = 0; if (every < 2) every = 2; else if (sharp > .6) sharp *= .8; } }
  }
  const score = id => { const v = views[id]; return def && !def.group && v && v.run && v.i ? Math.round(v.run.g.score) : null; };

  // What the page puts up for a game like this. The canvases slot in by themselves.
  function html(g, d, byId, chr, esc, isBot) {
    if (d.group) return '<div class="wide"></div>'; const l = g.who.map(byId).filter(Boolean), bg = `url(art/bg-${d.bg || "fair"}.webp)`, bots = l.filter(p => isBot(p.id)).length; // people get the bigger windows
    return `<div class="wins${l.length < 3 ? " few" : ""}" style="--n:${(l.length - bots * .4).toFixed(1)}">${l.map((p, i) => `<div class="win${isBot(p.id) ? " bot" : ""}" style="--c:${p.col};animation-delay:${i * .08}s"><div class="wn">${chr(p.char, "idle")}<b data-t="${esc(p.id)}" style="font-size:${Math.min(1.25, (l.length > 4 ? 11 : 17) / p.name.length).toFixed(2)}rem">${esc(p.name)}</b><div class="sc" data-s="${esc(p.id)}"></div></div><div class="wc" data-win="${esc(p.id)}" style="background-image:${bg}">${chr(p.char, "idle")}</div></div>`).join("")}</div>`;
  }
  return { feed, again, frame, html, score, unsent: () => queue, sent(n) { queue.splice(0, n); }, get waits() { return waits; }, get tapes() { return tapes; }, get views() { return views; } };
};
