/* Reel It Off drawings: the logo, the clock digits, the commentator, and the stadium with its crowd.
   Shared with phones (logo and shirt only). */
window.ReelArt = (function () {
  const DISP = "'Saira Extra Condensed','Arial Narrow',sans-serif";
  let uid = 0;

  // The name on a row of counter wheels, like the ones that count the answers.
  function logo() {
    const id = "rl" + uid++, word = [..."REEL IT OFF"]; let x = 6;
    const cells = word.map((ch, i) => {
      if (ch === " ") { x += 14; return ""; }
      const w = ch === "I" ? 30 : 46, at = x; x += w + 4;
      const hot = i > 7;
      return `<g transform="translate(${at} 8)"><rect width="${w}" height="72" rx="5" fill="url(#${id}${hot ? "h" : "w"})"/><text x="${w / 2}" y="60" text-anchor="middle" font-family="${DISP}" font-weight="800" font-size="70" fill="${hot ? "#1a0d00" : "#fff"}">${ch}</text><rect width="${w}" height="72" rx="5" fill="url(#${id}s)"/></g>`;
    }).join("");
    return `<svg class="rlogo" viewBox="0 0 ${x + 2} 88" role="img" aria-label="Reel It Off"><defs>
      <linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1220"/><stop offset=".5" stop-color="#2c3850"/><stop offset="1" stop-color="#0c1220"/></linearGradient>
      <linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b86a00"/><stop offset=".5" stop-color="#ffc136"/><stop offset="1" stop-color="#b86a00"/></linearGradient>
      <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".7"/><stop offset=".22" stop-color="#000" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></linearGradient>
      <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fa0bd"/><stop offset=".5" stop-color="#4a5974"/><stop offset="1" stop-color="#232d42"/></linearGradient></defs>
      <rect width="${x + 2}" height="88" rx="10" fill="url(#${id}b)"/><rect x="3" y="4" width="${x - 4}" height="80" rx="7" fill="#05080f"/>${cells}</svg>`;
  }

  // Seven-segment digits for the clock.
  const SEG = { a: "M8 4H52L44 13H16Z", b: "M55 7V47L46 42V16Z", c: "M55 53V93L46 84V58Z", d: "M8 96H52L44 87H16Z", e: "M5 53V93L14 84V58Z", f: "M5 7V47L14 42V16Z", g: "M10 50L16 45H44L50 50 44 55H16Z" };
  const ON = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"];
  const digits = n => [...String(n).padStart(2, "0")].map(d => `<svg viewBox="-4 0 68 100" aria-hidden="true"><g transform="skewX(-5) translate(4 0)">${Object.entries(SEG).map(([k, p]) => `<path d="${p}" class="${ON[+d].includes(k) ? "on" : ""}"/>`).join("")}</g></svg>`).join("");

  const shirt = c => `<svg class="shirt" viewBox="0 0 60 54" aria-hidden="true"><path d="M20 3 4 11 0 27 11 30 13 25V52H47V25L49 30 60 27 56 11 40 3C36 9 24 9 20 3Z" fill="${c}"/><path d="M20 3C24 9 36 9 40 3L43 4.5C38 14 22 14 17 4.5Z" fill="#fff" opacity=".9"/><path d="M47 25V52H38C43 44 44 34 43 18Z" fill="#000" opacity=".18"/><path d="M0 27 11 30 12 26 1 23ZM60 27 49 30 48 26 59 23Z" fill="#fff" opacity=".9"/></svg>`;

  // The commentator: sheepskin coat, headset and a big microphone.
  const commentator = () => `<svg class="comm" viewBox="0 0 120 120" aria-hidden="true">
    <path d="M8 120C10 92 28 82 60 82S110 92 112 120Z" fill="#a8692f"/><path d="M34 84C36 100 48 112 60 116 72 112 84 100 86 84L74 78H46Z" fill="#f1e3c4"/><path d="M50 82H70L66 104H54Z" fill="#fff"/><path d="M57 86H63L66 108 60 114 54 108Z" fill="#c62f3b"/>
    <rect x="50" y="68" width="20" height="18" rx="7" fill="#dfa67e"/><ellipse cx="60" cy="48" rx="25" ry="29" fill="#efb991"/><path d="M34 46C30 18 48 10 62 11 80 11 90 24 86 46 84 36 78 30 70 28 58 32 44 30 40 34 36 38 36 42 34 46Z" fill="#7b7f8a"/>
    <path d="M44 41Q50 37 55 41M65 41Q70 37 76 41" stroke="#5a5e69" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="50" cy="48" r="2.8" fill="#241a18"/><circle cx="70" cy="48" r="2.8" fill="#241a18"/><path d="M60 48Q64 56 58 57" stroke="#c98a62" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path class="mo-shut" d="M50 65Q60 72 70 65" stroke="#7a2e2a" stroke-width="3" fill="none" stroke-linecap="round"/><path class="mo-open" d="M49 62H71Q70 76 60 76T49 62Z" fill="#6d1f22"/>
    <path d="M33 50C30 6 90 6 87 50" fill="none" stroke="#161c2a" stroke-width="5"/><rect x="26" y="42" width="12" height="20" rx="5" fill="#161c2a"/><rect x="82" y="42" width="12" height="20" rx="5" fill="#161c2a"/><path d="M32 60C32 78 40 80 46 78" fill="none" stroke="#161c2a" stroke-width="4"/>
    <circle cx="47" cy="77" r="7" fill="#2b3446"/><circle cx="45" cy="75" r="2" fill="#7b8aa8"/></svg>`;

  const steps = {
    flip: `<svg viewBox="0 0 160 100"><rect x="18" y="8" width="124" height="84" rx="10" fill="#05080f" stroke="#63738f" stroke-width="5"/><path d="M30 50L44 24H116L130 50Z" fill="#f4f7ff"/><path d="M30 52H130V80H30Z" fill="#ffb52b"/><path d="M42 66H118" stroke="#1a0d00" stroke-width="7" stroke-linecap="round"/><path d="M58 38H102" stroke="#8f9cb5" stroke-width="6" stroke-linecap="round"/></svg>`,
    shout: `<svg viewBox="0 0 160 100"><path d="M34 40H58L104 14V88L58 64H34Z" fill="#ffb52b"/><path d="M34 40H58V64H34Z" fill="#c97a00"/><path d="M42 64H58L64 90H48Z" fill="#63738f"/><ellipse cx="104" cy="51" rx="9" ry="37" fill="#7a4800"/><path d="M122 34L142 22M126 51H150M122 68L142 80" stroke="#fff" stroke-width="7" stroke-linecap="round"/></svg>`,
    dbl: `<svg viewBox="0 0 160 100"><rect x="14" y="12" width="60" height="76" rx="9" fill="#ffb52b"/><text x="44" y="73" text-anchor="middle" font-family="${DISP}" font-weight="800" font-size="62" fill="#1a0d00">×2</text><rect x="86" y="12" width="60" height="76" rx="9" fill="#e0372f"/><path d="M102 34L130 66M130 34L102 66" stroke="#fff" stroke-width="11" stroke-linecap="round"/></svg>`
  };

  /* ---------- the stadium ----------
     One canvas behind everything. The stands fill up and the crowd bounces as a team names more, so it
     is part of the game, not decoration: it keeps moving when the device asks for reduced motion.
       const st = ReelArt.stadium(canvas, { lite });
       st.layout({ floor, hide:[rects] })  px from the top where the stand meets the pitch, and areas the page covers
       st.set({ fill, energy, col })       0 to 1 each, plus the colour of the team that is up
       st.kick()                           everyone jumps once */
  function stadium(cv, { lite = false, calm = false } = {}) {
    const g = cv.getContext("2d");
    let W = 0, H = 0, R = 16, dpr = 1, floor = 0, hide = [], back = null, glow = null, fans = [], atlas = null, key = "";
    let fill = .2, want = .2, energy = .1, wantE = .1, col = "#e23b3b", jump = 0, last = 0, slow = 0, lights = 1;
    const SK = ["#f3c9a5", "#e3a97e", "#b87a50", "#7c4d31"], HAIR = ["#2a1c14", "#6b4526", "#c99a4a", "#8a8a90"];
    const S = 40; // atlas cell
    let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    function mkAtlas() {
      atlas = document.createElement("canvas"); atlas.width = S * 16; atlas.height = S * 2;
      const a = atlas.getContext("2d"), shirts = [col, col, col, "#f4f6fb", col, "#26324c", col, "#6c7892"];
      for (let i = 0; i < 16; i++) for (let up = 0; up < 2; up++) {
        const sk = SK[(i * 5 + (i >> 2)) % 4], sh = shirts[i % 8];
        a.save(); a.translate(i * S, up * S);
        a.strokeStyle = sh; a.lineWidth = 6; a.lineCap = "round"; a.beginPath();
        if (up) { a.moveTo(12, 26); a.lineTo(6, 9); a.moveTo(28, 26); a.lineTo(34, 9); } else { a.moveTo(12, 27); a.lineTo(9, 37); a.moveTo(28, 27); a.lineTo(31, 37); }
        a.stroke();
        if (up) { a.fillStyle = sk; a.beginPath(); a.arc(5.5, 6, 3, 0, 7); a.arc(34.5, 6, 3, 0, 7); a.fill(); }
        a.fillStyle = sh; a.beginPath(); a.moveTo(9, 40); a.lineTo(10, 27); a.quadraticCurveTo(20, 20, 30, 27); a.lineTo(31, 40); a.fill();
        a.fillStyle = "rgba(255,255,255,.55)"; if (i % 3 === 0) a.fillRect(13, 24.5, 14, 3); // scarf
        a.fillStyle = sk; a.beginPath(); a.arc(20, 16, 7, 0, 7); a.fill();
        a.fillStyle = HAIR[(i * 3) % 4]; a.beginPath(); a.arc(20, 14.5, 7, Math.PI, 0); a.fill();
        if (up) { a.fillStyle = "#5a1a1a"; a.beginPath(); a.arc(20, 18.5, 2.3, 0, 7); a.fill(); }
        a.restore();
      }
    }
    const bend = x => { const u = (x - W / 2) / (W / 2); return u * u * R * 4.5; };
    function build() {
      seed = 4711; // the same crowd every time
      dpr = lite ? 1 : Math.min(1.5, devicePixelRatio || 1);
      cv.width = W * dpr; cv.height = H * dpr;
      back = document.createElement("canvas"); back.width = cv.width; back.height = cv.height;
      const b = back.getContext("2d"); b.scale(dpr, dpr);
      const sky = b.createLinearGradient(0, 0, 0, floor); sky.addColorStop(0, "#050b1c"); sky.addColorStop(.5, "#14305e"); sky.addColorStop(1, "#1c4379");
      b.fillStyle = sky; b.fillRect(0, 0, W, H);
      b.fillStyle = "#cfe0ff"; for (let i = 0; i < 70; i++) { b.globalAlpha = .15 + rnd() * .5; b.fillRect(rnd() * W, rnd() * floor * .4, 1.5, 1.5); } b.globalAlpha = 1;
      const top = R * 17.5, y0 = x => top - bend(x);
      // floodlight towers
      for (const s of [-1, 1]) {
        const cx = W / 2 + s * (W / 2 - R * 3.5), w = R * 5.6, h = R * 3.9, y = R * 6.3;
        b.strokeStyle = "#0a1226"; b.lineWidth = R * .28; b.beginPath(); b.moveTo(cx - R * .7, y + h); b.lineTo(cx - R * .9, floor); b.moveTo(cx + R * .7, y + h); b.lineTo(cx + R * .9, floor);
        for (let k = 0; k < 6; k++) { const yy = y + h + k * R * 1.5; b.moveTo(cx - R * .75, yy); b.lineTo(cx + R * .75, yy + R * 1.5); b.moveTo(cx + R * .75, yy); b.lineTo(cx - R * .75, yy + R * 1.5); } b.stroke();
        b.fillStyle = "#0b1428"; b.fillRect(cx - w / 2, y, w, h);
        for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { const lx = cx - w / 2 + (c + .5) * w / 5, ly = y + (r + .5) * h / 3, q = b.createRadialGradient(lx, ly, 0, lx, ly, R * .52); q.addColorStop(0, "#fff"); q.addColorStop(.6, "#e4f0ff"); q.addColorStop(1, "#86a8dc"); b.fillStyle = q; b.beginPath(); b.arc(lx, ly, R * .5, 0, 7); b.fill(); }
      }
      // the stand: concrete, then a seat for everyone
      b.fillStyle = "#0d1a34"; b.beginPath(); b.moveTo(0, y0(0)); for (let x = 0; x <= W; x += 16) b.lineTo(x, y0(x)); b.lineTo(W, y0(W)); b.lineTo(W, floor); b.lineTo(0, floor); b.fill();
      b.strokeStyle = "#5d7199"; b.lineWidth = R * .16; b.beginPath(); for (let x = 0; x <= W + 16; x += 16) b.lineTo(x, y0(x)); b.stroke();
      fans = [];
      const sp = lite ? 1.5 : 1.25;
      for (let row = 0, y = top + R * 1.6; y < floor + R * .4; row++) {
        const k = Math.min(1, (y - top) / (floor - top)), s = R * (1.35 + k * .9) * (lite ? 1.15 : 1), step = s * .82;
        for (let x = (row % 2) * step / 2 - step; x < W + step; x += step) {
          const px = x + (rnd() - .5) * step * .15, py = y - bend(px), aisle = [.12, .3, .5, .7, .88].some(a => Math.abs(px - W * a + (k - .5) * (a - .5) * -W * .25) < step * .55);
          if (aisle) { rnd(); rnd(); rnd(); continue; }
          b.fillStyle = row % 4 < 2 ? "#1d3358" : "#182b4c"; b.beginPath(); b.roundRect(px - s * .3, py - s * .42, s * .6, s * .5, s * .1); b.fill();
          const f = { x: px, y: py, s, f: rnd(), p: rnd() * 6.283, v: Math.floor(rnd() * 16), q: .7 + rnd() * .6 };
          if (!hide.some(h => f.x - s / 2 > h.left && f.x + s / 2 < h.right && f.y - s * 1.2 > h.top && f.y < h.bottom)) fans.push(f);
        }
        y += s * .56 * sp;
      }
      // the pitch
      const pg = b.createLinearGradient(0, floor, 0, H + 1); pg.addColorStop(0, "#2c8f45"); pg.addColorStop(1, "#176a31"); b.fillStyle = pg; b.fillRect(0, floor, W, H - floor);
      b.fillStyle = "rgba(255,255,255,.07)"; const cx = W / 2; for (let i = -9; i < 9; i += 2) { b.beginPath(); b.moveTo(cx + i * W * .07, floor); b.lineTo(cx + (i + 1) * W * .07, floor); b.lineTo(cx + (i + 1) * W * .12, H); b.lineTo(cx + i * W * .12, H); b.fill(); }
      // light spilling from the towers, drawn small because it is all soft
      glow = document.createElement("canvas"); glow.width = Math.max(1, W >> 2); glow.height = Math.max(1, H >> 2);
      const q = glow.getContext("2d"); q.scale(.25, .25);
      for (const s of [-1, 1]) {
        const cx = W / 2 + s * (W / 2 - R * 3.5), cy = R * 8.2;
        let r = q.createRadialGradient(cx, cy, 0, cx, cy, R * 17); r.addColorStop(0, "rgba(214,232,255,.6)"); r.addColorStop(.25, "rgba(170,205,255,.2)"); r.addColorStop(1, "rgba(150,190,255,0)"); q.fillStyle = r; q.fillRect(0, 0, W, H);
        r = q.createLinearGradient(cx, cy, W / 2 - s * W * .1, floor); r.addColorStop(0, "rgba(220,236,255,.3)"); r.addColorStop(1, "rgba(220,236,255,0)"); q.fillStyle = r;
        q.beginPath(); q.moveTo(cx - R * 2, cy); q.lineTo(cx + R * 2, cy); q.lineTo(W / 2 - s * W * .02, H); q.lineTo(W / 2 - s * W * .55, H); q.fill();
      }
      mkAtlas();
    }
    // Big flags behind the crowd once it gets going.
    const FLAGS = [[.045, .52], [.955, .56], [.1, .86], [.9, .84], [.3, .93], [.7, .92]];
    function flag(fx, fy, t, a) {
      const x = W * fx, y = R * 17 + (floor - R * 17) * fy - bend(W * fx), w = R * 5, h = R * 3.1, d = fx < .5 ? 1 : -1, sway = Math.sin(t * 2.2 + fx * 9) * .22;
      g.save(); g.translate(x, y); g.rotate(sway * d); g.globalAlpha = a;
      g.strokeStyle = "#dfe6f5"; g.lineWidth = R * .18; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -R * 5.5); g.stroke();
      const wave = u => Math.sin(u * 5 - t * 7) * R * .3 * u;
      const strip = (from, to, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(d * w * i / 8, -R * 5.5 + h * from + wave(i / 8)); for (let i = 8; i >= 0; i--) g.lineTo(d * w * i / 8, -R * 5.5 + h * to + wave(i / 8)); g.fill(); };
      strip(0, 1, col); strip(.36, .64, "#fff");
      g.restore();
    }
    function frame(now) {
      requestAnimationFrame(frame);
      if (!back || document.hidden) return;
      const gap = lite ? 90 : energy > .2 || jump > .05 ? 32 + slow : 80;
      if (now - last < gap) return;
      const dt = Math.min(.2, (now - last) / 1000), t = now / 1000, began = performance.now(); last = now;
      fill += (want - fill) * Math.min(1, dt * 3); energy += (wantE - energy) * Math.min(1, dt * 4); jump *= Math.pow(.06, dt); lights = Math.min(1, lights + dt * 1.6);
      paint(t);
      const took = performance.now() - began; slow = Math.max(0, Math.min(60, slow + (took > 16 ? 6 : -1)));
    }
    function paint(t) {
      const e = Math.min(1.2, energy + jump * .6);
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (fill > .55) { const a = Math.min(1, (fill - .55) * 5); FLAGS.slice(0, fill > .8 ? 6 : 2).forEach(([x, y]) => flag(x, y, t, a)); }
      for (const f of fans) {
        if (f.f > fill) continue;
        const up = e * f.q > .38 ? 1 : 0, hop = Math.abs(Math.sin(t * (3.5 + f.q * 2) + f.p)) * e * f.s * .5 + jump * f.s * .35 * f.q;
        g.drawImage(atlas, f.v * S, up * S, S, S, f.x - f.s / 2, f.y - f.s * .95 - hop, f.s, f.s);
      }
      // the lamps stutter as they come on
      const L = calm || lights >= 1 ? 1 : lights < .25 ? .1 : lights < .35 ? .8 : lights < .5 ? .25 : .75 + lights * .25;
      g.globalAlpha = L; g.drawImage(glow, 0, 0, W, H); g.globalAlpha = 1;
      if (L < 1) { g.fillStyle = `rgba(3,7,18,${(1 - L) * .55})`; g.fillRect(0, 0, W, H); }
      if (!calm && !lite && fans.length && e > .45) for (let i = 0; i < 2; i++) if (Math.random() < e * .35) { const f = fans[Math.floor(Math.random() * fans.length)], r = f.s * .9, q = g.createRadialGradient(f.x, f.y - f.s * .6, 0, f.x, f.y - f.s * .6, r); q.addColorStop(0, "rgba(255,255,255,.95)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(f.x - r, f.y - f.s * .6 - r, r * 2, r * 2); }
    }
    requestAnimationFrame(frame);
    return {
      layout(o) {
        const k = JSON.stringify([innerWidth, innerHeight, Math.round(o.floor), o.hide, o.rem]);
        if (k === key) return; key = k;
        W = innerWidth; H = innerHeight; R = o.rem; floor = o.floor; hide = o.hide; build(); paint(performance.now() / 1000);
      },
      set(o) { if (o.fill != null) want = o.fill; if (o.energy != null) wantE = o.energy; if (o.col && o.col !== col) { col = o.col; if (back) mkAtlas(); } },
      kick() { jump = 1; }, lightsOn() { lights = 0; }
    };
  }
  return { logo, digits, shirt, commentator, steps, stadium };
})();
