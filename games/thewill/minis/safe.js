/* The Safe (nerve). A safe each, with its own numbers. Turn the dial slowly and feel for the click, then hold still on it until
 * the bolt drops. There are false clicks too, softer ones, and stopping on one of those jams the dial. Two safes. */
(function () {
"use strict";
const W = WillGames, LIMIT = 45000, SHOW = 6500, ROUNDS = 2, BOLTS = 3, NEAR = 6, REAL = 15, DWELL = 750, JAM = 2500, FAST = 260;
const turn = a => ((a % 360) + 360) % 360, off = (a, b) => { const d = Math.abs(turn(a) - turn(b)); return Math.min(d, 360 - d); };
// Each bolt has one real number and some false ones, all well apart, and none where the dial is already standing.
function bolts(k, round) { const l = []; let from = 0; for (let i = 0; i < BOLTS; i++) { const o = []; let tries = 0; while (o.length < 2 + round + (i ? 1 : 0) && tries++ < 400) { const a = Math.round(k.rnd() * 359); if (off(a, from) > 50 && o.every(b => off(a, b) > 38)) o.push(a); } l.push(o); from = o[0]; } return l; }
function fresh(M, k) { M.ph = "turn"; M.t = 0; M.nums = Array.from({ length: k.n }, () => bolts(k, M.round)); M.st = Array(k.n).fill(0); M.a = Array(k.n).fill(0); M.open = Array(k.n).fill(0); M.last = Array(k.n).fill(0); M.jam = Array(k.n).fill(0); M.won = null; M.bot = Array.from({ length: k.n }, () => ({ v: 70 + k.rnd() * 70, d: k.rnd() < .5 ? 1 : -1, ear: .5 + k.rnd() * .45, hold: 0, skip: null })); }
W.add({
  id: "safe", name: "The Safe", kind: "nerve", ms: ROUNDS * (LIMIT + SHOW) + 5000,
  how: ["Turn the dial slowly. On a big click, stop and hold still.", "Little clicks are false, and stopping on one jams the dial."],
  begin(k) { const M = { n: k.n, round: 0, pts: Array(k.n).fill(0), low: 0 }; fresh(M, k); return M; },
  tick(M, ms, k) {
    M.t += ms;
    if (M.ph === "turn") {
      for (let s = 0; s < k.n; s++) if (k.bot(s) && !M.open[s] && M.t > 900 && M.t >= M.jam[s]) {
        const b = M.bot[s], N = M.nums[s][M.st[s]]; if (b.hold) { b.hold -= ms; if (b.hold <= 0) { b.hold = 0; if (b.on === 0) drop(M, s, k); else { M.jam[s] = M.t + JAM; b.skip = b.on; k.say("jam", { s }); k.changed(); } } continue; }
        const was = M.a[s]; M.a[s] += b.d * b.v * ms / 1000; const i = N.findIndex((v, j) => j !== b.skip && off(v, M.a[s]) < 4 && off(v, was) >= 4); if (i === 0 ? k.chance(b.ear) : i > 0 && k.chance((1 - b.ear) * .5)) { b.on = i; b.hold = DWELL + 150; }
      }
      if (M.t - M.low > 330) { M.low = M.t; k.changed(); }
      if (M.t >= LIMIT || M.open.every(Boolean)) { const first = Math.min(...M.open.filter(Boolean)); M.won = M.open.map((o, s) => o ? Math.round(60 + 30 * (1 - o / LIMIT)) + (o === first ? 10 : 0) : M.st[s] * 15); M.won.forEach((v, s) => { M.pts[s] += v + (M.last[s] ? (1 - M.last[s] / LIMIT) * .49 : 0); }); M.ph = "show"; M.t = 0; M.low = 0; k.say(M.open.some(Boolean) ? "opened" : "jam"); k.changed(); }
    } else if (M.t >= SHOW) { if (++M.round >= ROUNDS) { M.round = ROUNDS - 1; M.done = 1; } else fresh(M, k); M.low = 0; k.changed(); }
  },
  // m.a: where the dial is, for the TV. m.g: stopped on the number for this bolt. m.j: stopped on a false one. m.r: which safe.
  act(M, s, m, k) {
    if (M.ph !== "turn" || M.open[s] || m.r !== M.round || M.t < M.jam[s] - 400) return false; if (Number.isFinite(m.a) && Math.abs(m.a) < 1e6) M.a[s] = m.a; else return false;
    if (m.j) { M.jam[s] = M.t + JAM; k.say("jam", { s }); k.changed(); } else if (m.g === M.st[s] && off(M.a[s], M.nums[s][m.g][0]) <= NEAR + 3 && M.t - M.last[s] > DWELL * .8) drop(M, s, k);
  },
  over: M => !!M.done,
  scores: M => M.pts.slice(), score: (M, s) => `${Math.floor(M.pts[s])} points`,
  pub: M => ({ ph: M.ph, t: M.t, round: M.round, rounds: ROUNDS, left: M.ph === "turn" ? Math.max(0, LIMIT - M.t) : 0, a: M.a.map(Math.round), st: M.st, open: M.open.map(o => o ? 1 : 0), jam: M.jam.map(j => j > M.t && M.ph === "turn" ? 1 : 0), first: M.open.reduce((b, a, s) => a && (b < 0 || a < M.open[b]) ? s : b, -1), won: M.won, pts: M.pts.map(Math.floor) }),
  priv: (M, s) => ({ nums: M.nums[s], round: M.round }),
  tv(who) {
    const a = who.map(() => 0), door = who.map(() => 0), shake = who.map(() => 0); let all = 0, was = -1;
    return function draw(c, M, dt) {
      const n = who.length; all += dt; if (was !== M.round) { was = M.round; door.fill(0); } W.cover(c, "m-vault", 0, 0, 1600, 900); c.fillStyle = "rgba(10,5,3,.35)"; c.fillRect(0, 0, 1600, 900); W.text(c, M.ph === "turn" ? "Crack your safe" : M.first < 0 ? "Not one of you" : `${who[M.first].name} was first in`, 760, 58, 60, "#fff3dc", "center", undefined, 800); if (M.left) W.text(c, Math.ceil(M.left / 1000), 1510, 56, 68, M.left < 8000 ? "#ff6b55" : "#efb94f"); W.text(c, `Safe ${M.round + 1} of ${M.rounds}`, 1440, 58, 30, "#c9b48d", "right");
      const cols = n > 4 ? Math.ceil(n / 2) : n, rows = Math.ceil(n / cols), h = rows > 1 ? 325 : 460, w = h * .8, gw = Math.min(w + 120, 1530 / cols), safe = W.pic("m-safe"), inside = W.pic("m-safe-open"), dial = W.pic("m-dial");
      who.forEach((p, s) => {
        const r = Math.floor(s / cols), inRow = r === rows - 1 ? n - r * cols : cols, y = rows > 1 ? 112 + r * 390 : 170; let x = 800 + ((s % cols) - (inRow - 1) / 2) * gw - w / 2; if (M.jam[s]) x += Math.sin(all / 22) * 4; a[s] += (M.a[s] - a[s]) * Math.min(1, dt / 160); door[s] += ((M.open[s] ? 1 : 0) - door[s]) * Math.min(1, dt / 420);
        c.fillStyle = "rgba(0,0,0,.5)"; c.fillRect(x + 10, y + 12, w, h); if (door[s] > .02 && inside) c.drawImage(inside, x, y, w, h);
        const D = Math.max(.1, 1 - door[s] * .9); if (safe) c.drawImage(safe, x, y, w * D, h); if (dial) { c.save(); c.translate(x + w * .503 * D, y + h * .498); c.scale(D, 1); c.rotate(a[s] * Math.PI / 180); const q = w * .44; c.drawImage(dial, -q / 2, -q / 2, q, q); c.restore(); }
        if (!M.open[s]) { c.fillStyle = "#ff5a3c"; c.beginPath(); const X = x + w * .503, Y = y + h * .498 - w * .22; c.moveTo(X, Y + 3); c.lineTo(X - 8, Y - 13); c.lineTo(X + 8, Y - 13); c.fill(); }
        for (let i = 0; i < BOLTS; i++) { c.beginPath(); c.arc(x + w * .5 + (i - 1) * w * .16, y + h * .135, w * .042, 0, 7); c.fillStyle = i < M.st[s] ? "#8fe04a" : M.jam[s] && i === M.st[s] ? "#ff3b26" : "#170f0a"; c.fill(); c.lineWidth = 3; c.strokeStyle = "#8a6335"; c.stroke(); }
        W.face(c, p, x + 24, y + h + 30, 25); W.text(c, p.name, x + 58, y + h + 31, 30, "#fff3dc", "left", undefined, w - 50 - (M.won ? 64 : 0)); if (M.won) W.text(c, `+${M.won[s]}`, x + w, y + h + 31, 34, "#efb94f", "right"); else if (M.jam[s]) W.text(c, "Jammed", x + w / 2, y + h * .8, 40, "#ff6b55");
      });
    };
  },
  phone(el, x) {
    el.innerHTML = '<div class="sf"><style>#twMini .sf canvas{flex:1;width:100%;min-height:0;touch-action:none}#twMini .sf .sub{min-height:1.3em}</style><p class="hd"></p><canvas></canvas><p class="sub"></p></div>'; const cv = el.querySelector("canvas"), c = cv.getContext("2d"), hd = el.querySelector(".hd"), sub = el.querySelector(".sub");
    let M0 = null, nums = null, round = -1, st = 0, a = 0, grab = null, speed = 0, needle = 0, on = -1, held = 0, jam = 0, sent = 0, sentA = 0, asked = 0, alive = true, last = performance.now(), lastA = 0, tick = 0, done = 0;
    const size = () => { const r = Math.min(2, devicePixelRatio || 1), b = cv.getBoundingClientRect(); cv.width = Math.round(b.width * r); cv.height = Math.round(b.height * r); }, mid = () => [cv.width / 2, cv.height * .57, Math.min(cv.width * .46, cv.height * .36)], ang = e => { const b = cv.getBoundingClientRect(), [X, Y] = mid(); return Math.atan2((e.clientY - b.top) / b.height * cv.height - Y, (e.clientX - b.left) / b.width * cv.width - X) * 180 / Math.PI; }, can = () => M0 && M0.ph === "turn" && nums && !done && Date.now() > jam;
    cv.addEventListener("pointerdown", e => { e.preventDefault(); if (!can()) return; try { cv.setPointerCapture(e.pointerId); } catch (_) {} grab = ang(e); });
    cv.addEventListener("pointermove", e => { if (grab == null || !can()) { grab = null; return; } const n = ang(e); let d = n - grab; if (d > 180) d -= 360; if (d < -180) d += 360; grab = n; a += d; }); ["pointerup", "pointercancel"].forEach(n => cv.addEventListener(n, () => { grab = null; }));
    const send = o => { sent = Date.now(); sentA = a; x.send(Object.assign({ r: round, a: Math.round(a * 10) / 10 }, o)); };
    function head() { const M = M0; if (M.ph === "show") { hd.textContent = M.open[x.seat] ? "You got in" : "Still locked"; sub.textContent = `${M.won[x.seat]} points.`; return; } hd.textContent = done ? "It’s open!" : Date.now() < jam ? "Jammed" : speed > FAST ? "Too fast to feel" : on === 0 ? "Hold it there…" : on > 0 ? "Hmm. A small one" : st ? `${BOLTS - st} to go` : "Turn the dial"; sub.textContent = done ? "Help yourself. Watch the TV." : Date.now() < jam ? "That was a false one." : "Slowly. Stop on a big click."; }
    function frame() {
      if (!alive) return; requestAnimationFrame(frame); if (!M0) return; if (cv.width < 10) size(); const now = performance.now(), dt = Math.min(100, now - last); last = now; if (dt <= 0) return;
      speed += (Math.abs(a - lastA) / dt * 1000 - speed) * Math.min(1, dt / 70); lastA = a; let want = 0;
      if (can()) {
        const N = nums[st] || [], i = N.findIndex(v => off(v, a) < REAL); if (speed > FAST) want = .1 + Math.random() * .25; else if (i >= 0) { const q = 1 - off(N[i], a) / REAL; want = (i ? .5 : 1) * Math.min(1, q * 1.7); }
        const hit = speed < FAST ? N.findIndex(v => off(v, a) < NEAR) : -1; if (hit !== on) { on = hit; held = 0; if (hit === 0) x.buzz(45); else if (hit > 0) x.buzz(12); }
        // Stopping counts whether or not the finger is still on the dial.
        if (hit >= 0 && speed < 14) { held += dt; if (held > DWELL && Date.now() - asked > 900) { asked = Date.now(); if (hit === 0) { send({ g: st }); } else { send({ j: 1 }); jam = Date.now() + JAM; x.buzz([80, 50, 80]); on = -1; } held = 0; } } else held = Math.max(0, held - dt * 2);
        const T = Math.floor(a / 12); if (T !== tick) { tick = T; if (speed < FAST && on < 0) x.buzz(3); } if (Math.abs(a - sentA) > 2 && Date.now() - sent > 450) send({});
      } else { on = -1; held = 0; grab = null; }
      needle += (want - needle) * Math.min(1, dt / 45); head(); const w = cv.width, h = cv.height, [X, Y, R] = mid(), dial = W.pic("m-dial"), k = Math.min(w / 380, h / 420), jammed = Date.now() < jam && !done; c.clearRect(0, 0, w, h);
      // The listening gauge: how strong the click is. It does what buzzing does on phones that can't buzz.
      const gy = h * .1, gw = w * .72; c.fillStyle = "#170f0a"; c.fillRect(w / 2 - gw / 2, gy - 13 * k, gw, 26 * k); c.fillStyle = needle > .56 ? "#8fe04a" : "#efb94f"; c.fillRect(w / 2 - gw / 2, gy - 13 * k, gw * needle, 26 * k); c.strokeStyle = "#8a6335"; c.lineWidth = 2 * k; c.strokeRect(w / 2 - gw / 2, gy - 13 * k, gw, 26 * k); c.fillStyle = "rgba(255,243,215,.6)"; c.fillRect(w / 2 - gw / 2 + gw * .56, gy - 18 * k, 2 * k, 36 * k);
      c.save(); c.translate(X + (jammed ? Math.sin(now / 20) * 4 * k : on === 0 ? Math.sin(now / 16) * 1.5 * k : 0), Y); c.rotate(a * Math.PI / 180); if (dial) c.drawImage(dial, -R, -R, R * 2, R * 2); c.restore(); if (jammed) { c.fillStyle = "rgba(120,8,8,.45)"; c.beginPath(); c.arc(X, Y, R, 0, 7); c.fill(); }
      c.fillStyle = "#ff5a3c"; c.beginPath(); c.moveTo(X, Y - R + 6 * k); c.lineTo(X - 11 * k, Y - R - 16 * k); c.lineTo(X + 11 * k, Y - R - 16 * k); c.fill(); if (held > 60 && on === 0) { c.beginPath(); c.arc(X, Y, R * 1.04, -Math.PI / 2, -Math.PI / 2 + Math.min(1, held / DWELL) * Math.PI * 2); c.strokeStyle = "#8fe04a"; c.lineWidth = 7 * k; c.stroke(); }
      for (let i = 0; i < BOLTS; i++) { c.beginPath(); c.arc(X + (i - 1) * 40 * k, Math.min(h - 14 * k, Y + R + 22 * k), 11 * k, 0, 7); c.fillStyle = i < st ? "#8fe04a" : "#170f0a"; c.fill(); c.strokeStyle = "#8a6335"; c.lineWidth = 3 * k; c.stroke(); }
    }
    addEventListener("resize", size); size(); requestAnimationFrame(frame);
    return { draw(M, P) { M0 = M; if (P && P.nums) nums = P.round === M.round ? P.nums : null; if (M.round !== round) { round = M.round; st = M.st[x.seat]; a = lastA = sentA = M.a[x.seat]; jam = 0; grab = null; done = 0; on = -1; } if (M.st[x.seat] !== st) { st = M.st[x.seat]; on = -1; held = 0; x.buzz([30, 40, 90]); } if (M.open[x.seat] && !done) done = 1; if (M.jam[x.seat] && Date.now() > jam) jam = Date.now() + 500; head(); }, end() { alive = false; removeEventListener("resize", size); } };
  },
});
function drop(M, s, k) { M.st[s]++; M.last[s] = M.t; M.bot[s].skip = null; M.bot[s].d *= -1; if (M.st[s] >= BOLTS) { M.st[s] = BOLTS; M.open[s] = M.t; k.say("door", { s }); } else k.say("bolt", { s }); k.changed(); }
})();
