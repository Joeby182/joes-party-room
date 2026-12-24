/* The Séance (bluff). One pointer, and everybody's finger is on it. Each player has a secret word on the board and drags towards
 * it from their phone. When the candles gutter the pointer has picked a word, and everybody guesses whose it was. Three rounds. */
(function () {
"use strict";
const W = WillGames, ROUNDS = 3, DEAL = 6500, PULL = 20000, GUESS = 20000, SHOW = 9000, RIM = .8;
const WORDS = "POISON,BRANDY,MURDER,MONEY,COFFIN,REVENGE,GIN,BLOOD,ARSENIC,SHOVEL,DIVORCE,TEETH,BUTLER,CELLAR,PILLS,HATCHET,GREED,SIN,TONGUE,CURSE,WORMS,BIGAMY,FIRE,LIAR,LUST,ROPE,WIDOW,DEBT,OWLS,GRAVY,SPITE,RATS,FORGERY,HELL,BONES,LEECHES,PIANO,TROUSERS,SOUP,KNIFE,FUNERAL,VICE,WIG,EYEBALL,CUSTARD,GOUT,THIEF,SCANDAL,SHERRY,TOES".split(",");
const spot = (i, n) => [Math.sin(i / n * Math.PI * 2) * RIM, -Math.cos(i / n * Math.PI * 2) * RIM];
function fresh(M, k) {
  const m = Math.min(12, k.n + 4), l = k.shuffle(WORDS.filter(w => !(M.used || []).includes(w))).slice(0, m); M.used = (M.used || []).concat(l); M.words = l; M.own = k.shuffle(l.map((_, i) => i)).slice(0, k.n); M.ph = "deal"; M.t = 0; M.x = M.y = M.vx = M.vy = 0; M.low = 0; M.p = Array.from({ length: k.n }, () => [0, 0]); M.g = Array(k.n).fill(null); M.res = null; M.on = null;
  M.bot = Array.from({ length: k.n }, () => ({ next: k.rnd() * 1200, sly: k.rnd() * .5, at: 1500 + k.rnd() * 6000 }));
}
W.add({
  id: "seance", name: "The Séance", kind: "bluff", ms: ROUNDS * (DEAL + PULL + GUESS + SHOW) + 5000,
  how: ["Everybody drags the same pointer. Get it to your secret word for 3 points.", "Then guess whose word it was. Being found out costs you."],
  begin(k) { const M = { n: k.n, round: 0, pts: Array(k.n).fill(0), near: Array(k.n).fill(0) }; fresh(M, k); return M; },
  tick(M, ms, k) {
    M.t += ms; const n = k.n, m = M.words.length;
    if (M.ph === "deal") { if (M.t >= DEAL) { M.ph = "pull"; M.t = 0; k.say("seance"); k.changed(); } }
    else if (M.ph === "pull") {
      let ax = 0, ay = 0; for (let s = 0; s < n; s++) {
        if (k.bot(s)) { const b = M.bot[s]; if (M.t > b.next) { b.next = M.t + 500 + k.rnd() * 1500; const sly = k.chance(b.sly), [tx, ty] = spot(sly ? k.ri(0, m - 1) : M.own[s], m), dx = tx - M.x, dy = ty - M.y, d = Math.hypot(dx, dy) || 1, f = d < .12 ? .3 : .45 + k.rnd() * .55; M.p[s] = [dx / d * f, dy / d * f]; } }
        ax += M.p[s][0]; ay += M.p[s][1];
      }
      // The spirits steady it: more hands don't make it faster, and it has to be fought all the way.
      const f = 1.5 / Math.pow(n, .62), u = ms / 1000, drag = Math.exp(-2 * u); M.vx = (M.vx + ax * f * u) * drag; M.vy = (M.vy + ay * f * u) * drag; M.x += M.vx * u; M.y += M.vy * u; const r = Math.hypot(M.x, M.y); if (r > .88) { M.x *= .88 / r; M.y *= .88 / r; M.vx *= .4; M.vy *= .4; }
      if (M.t - M.low > 330) { M.low = M.t; k.changed(); }
      if (M.t >= PULL) {
        let best = 0, d0 = 9; for (let i = 0; i < m; i++) { const [a, b] = spot(i, m), d = Math.hypot(a - M.x, b - M.y); if (d < d0) { d0 = d; best = i; } } M.on = best; M.own.forEach((w, s) => { const [a, b] = spot(w, m); M.near[s] += 1 - Math.min(1, Math.hypot(a - M.x, b - M.y) / 2); }); M.p.forEach(p => { p[0] = p[1] = 0; }); M.ph = "guess"; M.t = 0; k.say("chosen"); k.changed();
      }
    } else if (M.ph === "guess") {
      const whose = M.own.indexOf(M.on); for (let s = 0; s < n; s++) if (k.bot(s) && M.g[s] == null && M.t > M.bot[s].at) { let g = k.ri(-1, n - 2); if (g >= s) g++; if (s !== whose && k.chance(.22)) g = whose; M.g[s] = g; k.changed(); }
      if (M.t >= GUESS || (M.t > 1500 && M.g.every(g => g != null))) {
        const wrong = M.g.filter((g, s) => s !== whose && g !== whose).length, right = M.g.map((g, s) => s !== whose && g != null && g === whose ? 1 : 0), hits = right.filter(Boolean).length, won = right.map((r, s) => r * 2 + (s === whose ? Math.max(1, 3 + (wrong > hits ? 1 : 0) - hits) : 0)); won.forEach((v, s) => { M.pts[s] += v; }); M.res = { whose, right, won }; M.ph = "show"; M.t = 0; k.say(whose < 0 ? "nobody" : hits ? "foundout" : "fooled", { s: whose }); k.changed();
      }
    } else if (M.t >= SHOW) { if (++M.round >= ROUNDS) { M.round = ROUNDS - 1; M.done = 1; } else fresh(M, k); k.changed(); }
  },
  // m.x, m.y: which way this finger is dragging, up to 1 long. m.g: whose word it was, by seat, or -1 for nobody's.
  act(M, s, m, k) {
    if (M.ph === "pull" && Number.isFinite(m.x) && Number.isFinite(m.y)) { const d = Math.max(1, Math.hypot(m.x, m.y)); M.p[s] = [m.x / d, m.y / d]; return; }
    if (M.ph === "guess" && M.g[s] == null && Number.isInteger(m.g) && m.g >= -1 && m.g < M.n && m.g !== s) { M.g[s] = m.g; k.changed(); return; } return false;
  },
  over: M => !!M.done,
  // Level on points? Whoever kept the pointer nearer their own words.
  scores: M => M.pts.map((p, s) => p + M.near[s] / (ROUNDS + 1) * .9), score: (M, s) => `${M.pts[s]} point${M.pts[s] === 1 ? "" : "s"}`,
  // How hard each hand is pulling shows, but never which way.
  pub: M => ({ ph: M.ph, t: M.t, round: M.round, rounds: ROUNDS, words: M.words, x: Math.round(M.x * 1000) / 1000, y: Math.round(M.y * 1000) / 1000, f: M.p.map(p => { const d = Math.hypot(p[0], p[1]); return d < .1 ? 0 : d < .55 ? 1 : 2; }), left: Math.max(0, (M.ph === "pull" ? PULL : M.ph === "guess" ? GUESS : 0) - M.t), on: M.on, in: M.g.map(g => g == null ? 0 : 1), pts: M.pts, res: M.res, g: M.ph === "show" ? M.g : null, own: M.ph === "show" ? M.own : null }),
  priv: (M, s) => ({ w: M.own[s], g: M.g[s] }),
  tv(who) {
    let x = 0, y = 0, tilt = 0, shown = 0, was = "", all = 0; const CX = 800, CY = 462, R = 418;
    return function draw(c, M, dt) {
      const n = who.length, m = M.words.length, key = M.ph + M.round; all += dt; if (key !== was) { was = key; shown = M.t; if (M.ph === "deal") x = y = 0; } else shown += dt; const e = Math.min(1, dt / 150), ox = x; x += (M.x - x) * e; y += (M.y - y) * e; tilt += ((x - ox) * 22 - tilt) * Math.min(1, dt / 200);
      const p = W.pic("m-seance"), z = 1.345; if (p) c.drawImage(p, CX - 804 * z, CY - 447 * z, 1600 * z, 900 * z); else { c.fillStyle = "#1a0f08"; c.fillRect(0, 0, 1600, 900); } const dim = M.ph === "pull" ? .1 + Math.max(0, Math.sin(all / 90) * Math.sin(all / 370)) * .1 : .16; c.fillStyle = `rgba(6,3,2,${dim})`; c.fillRect(0, 0, 1600, 900); c.fillStyle = "rgba(8,5,4,.72)"; c.fillRect(0, 0, 330, 900); c.fillRect(1270, 0, 330, 900);
      const open = M.ph === "show"; M.words.forEach((w, i) => { const [a, b] = spot(i, m), X = CX + a * R * (1 - Math.abs(a) * Math.max(0, w.length - 5) * .02), Y = CY + b * R, hot = M.on === i, s = open ? M.own.indexOf(i) : -1; if (hot) { c.fillStyle = "rgba(168,19,27,.88)"; c.beginPath(); c.ellipse(X, Y, 100, 34, 0, 0, 7); c.fill(); } W.text(c, w, X, Y - (s >= 0 && !hot ? 11 : 0), hot ? 42 : 36, hot ? "#fff3dc" : "#f0dcae", "center", undefined, 185); if (s >= 0 && !hot) W.text(c, who[s].name, X, Y + 21, 23, "#ffcf78", "center", undefined, 150); });
      const q = W.pic("m-planchette"); if (q && (!open || shown < 1400)) { const h = 190, w = h * 344 / 380, j = M.ph === "pull" ? M.f.reduce((a, b) => a + b, 0) * .35 : 0, d = Math.atan2(x, .9 - y * .4); c.save(); c.translate(CX + x * R + Math.sin(all / 31) * j, CY + y * R + Math.cos(all / 37) * j); c.rotate(d * .5 + tilt); c.globalAlpha = M.ph === "guess" ? .5 : .96; c.drawImage(q, -w / 2, -h * .5, w, h); c.restore(); }
      W.text(c, { deal: "Your word is", pull: "Is anybody there?", guess: "Whose word", show: "It was" }[M.ph], 165, 128, 40, "#fff3dc", "center", undefined, 300); W.text(c, { deal: "on your phone", pull: "Drag on your phone", guess: "was that?", show: M.res ? M.res.whose < 0 ? "nobody’s" : `${who[M.res.whose].name}’s` : "" }[M.ph], 165, 174, M.ph === "pull" ? 32 : 40, M.ph === "show" ? "#efb94f" : "#fff3dc", "center", undefined, 300); if (M.left) W.text(c, Math.ceil(M.left / 1000), 1435, 80, 80, M.left < 5000 ? "#ff6b55" : "#efb94f"); else W.text(c, `Round ${M.round + 1} of ${M.rounds}`, 1435, 80, 36, "#c9b48d");
      const half = Math.ceil(n / 2), sp = 175; who.forEach((p, s) => { const L = s < half, i = L ? s : s - half, cnt = L ? half : n - half, X = L ? 70 : 1340, Y = 520 + (i - (cnt - 1) / 2) * sp, it = open && M.res.whose === s, f = M.ph === "pull" ? M.f[s] : 0; if (f) { c.fillStyle = `rgba(143,190,255,${f * .22})`; c.beginPath(); c.arc(X, Y, 56 + f * 7 + Math.sin(all / 80 + s) * 3, 0, 7); c.fill(); } W.face(c, p, X, Y, 48, it ? "#ff4a3c" : undefined); W.text(c, p.name, X + 62, Y - 24, 31, "#fff3dc", "left", undefined, 184); let t = `${M.pts[s]} point${M.pts[s] === 1 ? "" : "s"}`; if (M.ph === "guess") t = M.in[s] ? "guessed" : "…"; else if (open) t = it ? "the one" : M.g[s] == null ? "no guess" : M.g[s] < 0 ? "said nobody" : `said ${who[M.g[s]].name}`; W.text(c, t, X + 62, Y + 8, 26, open && M.res.right[s] ? "#8fe04a" : "#c9b48d", "left", undefined, 184); if (open) W.text(c, M.res.won[s] ? `+${M.res.won[s]}` : "", X + 62, Y + 40, 32, "#efb94f", "left"); });
    };
  },
  phone(el, x) {
    el.innerHTML = '<div class="sn"><style>#twMini .sn .word{font:400 46px/1 "EB Garamond","IM Fell English",Georgia,serif;color:#efb94f}#twMini .sn canvas{flex:1;width:100%;min-height:0;touch-action:none}#twMini .sn .gl{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:9px;align-content:center}#twMini .sn .gl button{font-size:24px;min-height:min(74px,11.5vh);touch-action:manipulation;padding:4px;overflow-wrap:anywhere}#twMini .sn .sub{min-height:0}@media(max-height:600px){#twMini .sn .word{font-size:36px}#twMini .sn .gl button{font-size:21px}}</style><p class="hd"></p><p class="word"></p><p class="sub"></p><canvas></canvas><div class="gl"></div></div>';
    const cv = el.querySelector("canvas"), c = cv.getContext("2d"), hd = el.querySelector(".hd"), sub = el.querySelector(".sub"), word = el.querySelector(".word"), gl = el.querySelector(".gl"); let M0 = null, P0 = null, key = "", mine = null, px = 0, py = 0, grab = false, sent = 0, sx = 0, sy = 0, alive = true, timer = 0;
    const size = () => { const r = Math.min(2, devicePixelRatio || 1), b = cv.getBoundingClientRect(); cv.width = Math.round(b.width * r); cv.height = Math.round(b.height * r); }, mid = () => [cv.width / 2, cv.height / 2, Math.min(cv.width, cv.height) / 2 * .94];
    const at = e => { const b = cv.getBoundingClientRect(), [X, Y, R] = mid(); px = ((e.clientX - b.left) / b.width * cv.width - X) / (R * .72); py = ((e.clientY - b.top) / b.height * cv.height - Y) / (R * .72); const d = Math.hypot(px, py); if (d > 1) { px /= d; py /= d; } }, send = force => { const d = Math.hypot(px - sx, py - sy); if (d < .02 || (!force && (d < .1 || Date.now() - sent < 330))) return; sx = px; sy = py; sent = Date.now(); x.send({ x: Math.round(px * 100) / 100, y: Math.round(py * 100) / 100 }); };
    cv.addEventListener("pointerdown", e => { e.preventDefault(); if (!M0 || M0.ph !== "pull") return; try { cv.setPointerCapture(e.pointerId); } catch (_) {} grab = true; at(e); send(true); x.buzz(15); }); cv.addEventListener("pointermove", e => { if (grab) { at(e); send(); } }); ["pointerup", "pointercancel"].forEach(n => cv.addEventListener(n, () => { if (!grab) return; grab = false; px = py = 0; send(true); }));
    timer = setInterval(() => { if (grab) send(); }, 170); gl.addEventListener("click", e => { const b = e.target.closest("button"); if (!b || b.disabled || mine != null) return; mine = +b.dataset.g; x.send({ g: mine }); x.buzz(30); paint(); });
    function paint() {
      const M = M0, me = x.seat, w = P0 && P0.w != null ? M.words[P0.w] : "", its = P0 && M.on != null && M.on === P0.w, g = P0 && P0.g != null ? P0.g : mine, R = M.res; word.textContent = M.ph === "deal" || M.ph === "pull" ? w : M.on != null ? M.words[M.on] : "";
      hd.textContent = { deal: "Your secret word", pull: "Drag towards", guess: its ? "It’s yours! Act normal" : "Whose word was it?", show: R ? R.won[me] ? `+${R.won[me]}` : "Nothing for you" : "" }[M.ph]; sub.textContent = { deal: "Find it on the TV. Don’t stare at it.", pull: "", guess: its ? "Blame somebody, so nobody notices." : g != null ? "Guessed." : "", show: R ? R.whose < 0 ? "It was nobody’s word." : R.whose === me ? "It was yours." : `It was ${x.who[R.whose].name}’s.` : "" }[M.ph];
      cv.style.display = M.ph === "deal" || M.ph === "pull" ? "" : "none"; gl.style.display = M.ph === "guess" ? "" : "none"; const h = M.ph === "guess" ? x.who.map((p, s) => s === me ? "" : `<button type="button" data-g="${s}" class="${g === s ? "sel" : ""}" ${g != null ? "disabled" : ""}></button>`).join("") + `<button type="button" data-g="-1" class="${g === -1 ? "sel" : ""}" ${g != null ? "disabled" : ""}>Nobody’s</button>` : ""; if (gl._h !== h) { gl._h = h; gl.innerHTML = h; gl.querySelectorAll("button").forEach(b => { if (+b.dataset.g >= 0) b.textContent = x.who[+b.dataset.g].name; }); }
    }
    let X0 = 0, Y0 = 0;
    function frame() { // the board, small: where your word is, and the pointer
      if (!alive) return; requestAnimationFrame(frame); if (!M0 || cv.style.display === "none" || !P0) return; const b = cv.getBoundingClientRect(); if (Math.abs(cv.width / Math.min(2, devicePixelRatio || 1) - b.width) > 1 || Math.abs(cv.height / Math.min(2, devicePixelRatio || 1) - b.height) > 1) size(); const [X, Y, R] = mid(), k = R / 170, m = M0.words.length; c.clearRect(0, 0, cv.width, cv.height); X0 += (M0.x - X0) * .1; Y0 += (M0.y - Y0) * .1;
      c.beginPath(); c.arc(X, Y, R, 0, 7); c.fillStyle = "#2c1b10"; c.fill(); c.lineWidth = 5 * k; c.strokeStyle = "#8a6335"; c.stroke(); for (let i = 0; i < m; i++) { const [a, q] = spot(i, m), me = i === P0.w; c.beginPath(); c.arc(X + a * R * 1.08, Y + q * R * 1.08, (me ? 15 : 6) * k, 0, 7); c.fillStyle = me ? "#efb94f" : "#6d4d2a"; c.fill(); }
      const q = W.pic("m-planchette"), h = 78 * k; if (q) { c.globalAlpha = .75; c.drawImage(q, X + X0 * R * 1.08 - h * .45, Y + Y0 * R * 1.08 - h / 2, h * .9, h); c.globalAlpha = 1; } if (M0.ph !== "pull") return;
      if (grab) { c.beginPath(); c.moveTo(X, Y); c.lineTo(X + px * R * .72, Y + py * R * .72); c.lineCap = "round"; c.lineWidth = 10 * k; c.strokeStyle = "rgba(143,190,255,.75)"; c.stroke(); c.beginPath(); c.arc(X + px * R * .72, Y + py * R * .72, 26 * k, 0, 7); c.fillStyle = "rgba(143,190,255,.9)"; c.fill(); } else { c.beginPath(); c.arc(X, Y, (30 + Math.sin(performance.now() / 220) * 4) * k, 0, 7); c.lineWidth = 4 * k; c.strokeStyle = "#8fbeff"; c.stroke(); }
    }
    addEventListener("resize", size); requestAnimationFrame(frame);
    return { draw(M, P) { M0 = M; if (P && P.w != null) P0 = P; const k = M.ph + M.round; if (k !== key) { key = k; mine = null; grab = false; px = py = sx = sy = 0; if (M.ph === "guess") x.buzz(60); } paint(); }, end() { alive = false; clearInterval(timer); removeEventListener("resize", size); } };
  },
});
})();
