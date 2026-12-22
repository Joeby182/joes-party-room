/* Puzzle pictures for Last Light On, drawn as SVG from one short line such as "clocks 1:00 2:00 ?".
   The TV and the phones both draw from that line, so a picture never has to be sent as a file.
   To add a kind of picture, add a function to KINDS that returns [width, height, svg]. */
window.LightPics = (function () {
  const INK = "#14171c", PAPER = "#f6f1e6", GREY = "#8b8f98", RED = "#d8322f", BLUE = "#2463c9", YEL = "#f2b21b";
  const COL = { r: RED, b: BLUE, y: YEL };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const g = (x, y, s, more = "") => `<g transform="translate(${x} ${y})${more}">${s}</g>`;
  const text = (x, y, t, size = 40, o = "") => `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="${INK}" ${o}>${esc(t)}</text>`;
  const rect = (x, y, w, h, o = `fill="#fff" stroke="${INK}" stroke-width="4"`, r = 8) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${o}/>`;
  const quest = (x, y, s = 60) => rect(x - s / 2, y - s / 2, s, s, `fill="#fff" stroke="${GREY}" stroke-width="4" stroke-dasharray="9 7"`, 12) + text(x, y + 2, "?", s * .68, `style="fill:${GREY}"`);

  // One shape, centred on 0,0: c circle, s square, t triangle, a arrow; then the colour; then degrees to turn.
  function shape(t, s = 60) {
    const k = t[0], f = COL[t[1]] || GREY, rot = +(t.slice(2) || 0), p = `fill="${f}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"`, h = s / 2;
    const d = k === "c" ? `<circle r="${h}" ${p}/>` : k === "s" ? `<rect x="${-h * .92}" y="${-h * .92}" width="${h * 1.84}" height="${h * 1.84}" rx="3" ${p}/>`
      : k === "t" ? `<path d="M0 ${-h * 1.02}L${h * 1.1} ${h * .84}H${-h * 1.1}Z" ${p}/>`
      : `<path d="M0 ${-h}L${h * .85} ${h * .05}H${h * .32}V${h}H${-h * .32}V${h * .05}H${-h * .85}Z" ${p}/>`;
    return rot ? `<g transform="rotate(${rot})">${d}</g>` : d;
  }

  /* seven-segment digits, for calculators, digital clocks and matchsticks */
  const SEG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abfgcd" };
  const LINE = { a: [0, 0, 1, 0], b: [1, 0, 1, 1], c: [1, 1, 1, 2], d: [0, 2, 1, 2], e: [0, 1, 0, 2], f: [0, 0, 0, 1], g: [0, 1, 1, 1] };
  function segText(t, col) {
    let x = 0, h = "";
    for (const ch of t) {
      if (ch === ":") { h += `<circle cx="${x + 5}" cy="22" r="5" fill="${col}"/><circle cx="${x + 5}" cy="58" r="5" fill="${col}"/>`; x += 24; continue; }
      h += [...SEG[ch]].map(k => { const [a, b, c, d] = LINE[k], v = a === c; return `<path d="M${x + a * 38 + (v ? 0 : 5)} ${b * 40 + (v ? 5 : 0)}L${x + c * 38 - (v ? 0 : 5)} ${d * 40 - (v ? 5 : 0)}" stroke="${col}" stroke-width="9" stroke-linecap="round"/>`; }).join("");
      x += 58;
    }
    return [x - 20, h];
  }
  function display(t, mirror) {
    const [w, h] = segText(t, "#7dffb2"), W = w + 56;
    return [W, 136, rect(3, 3, W - 6, 130, `fill="#10231a" stroke="${INK}" stroke-width="6"`, 14) + (mirror ? g(W - 28, 28, h, " scale(-1 1)") : g(28, 28, h))];
  }
  const match = (x1, y1, x2, y2) => {
    const l = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    return `<g transform="translate(${x1} ${y1}) rotate(${a})"><rect x="4" y="-4.5" width="${l - 8}" height="9" rx="2" fill="#e7bd78" stroke="#8a5f22" stroke-width="1.6"/><ellipse cx="9" rx="9" ry="7" fill="${RED}" stroke="#7d1512" stroke-width="1.6"/></g>`;
  };

  function clockFace(t, plain) {
    const [H, M] = t.split(":").map(Number), a = (H % 12 + M / 60) * 30, b = M * 6;
    const at = (deg, r) => [Math.sin(deg * Math.PI / 180) * r, -Math.cos(deg * Math.PI / 180) * r].map(n => n.toFixed(1));
    let h = `<circle r="66" fill="#fff" stroke="${INK}" stroke-width="6"/>`;
    for (let i = 1; i <= 12; i++) h += plain ? `<path d="M${at(i * 30, i % 3 ? 52 : 46)}L${at(i * 30, 58)}" stroke="${INK}" stroke-width="${i % 3 ? 4 : 7}"/>` : text(...at(i * 30, 51), i, 17);
    return h + `<path d="M0 0L${at(a, 28)}" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M0 0L${at(b, plain ? 44 : 39)}" stroke="${RED}" stroke-width="5" stroke-linecap="round"/><circle r="6" fill="${INK}"/>`;
  }
  const PIPS = { 0: [], 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 3, 6, 2, 5, 8] };
  const pips = (n, s) => PIPS[n].map(i => `<circle cx="${(i % 3 - 1) * s}" cy="${((i / 3 | 0) - 1) * s}" r="${s * .3}" fill="${INK}"/>`).join("");
  const die = n => rect(-38, -38, 76, 76, `fill="#fff" stroke="${INK}" stroke-width="4"`, 15) + pips(n, 21);

  const S3 = 30, C3 = 26, SN = 15; // block edge, and how far it goes across and down
  function block(x, y, c = ["#ffd98a", "#e39a34", "#b96f1c"]) {
    const st = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
    return `<path d="M${x} ${y - SN}l${C3} ${SN}l${-C3} ${SN}l${-C3} ${-SN}z" fill="${c[0]}" ${st}/><path d="M${x - C3} ${y}l${C3} ${SN}v${S3}l${-C3} ${-SN}z" fill="${c[1]}" ${st}/><path d="M${x + C3} ${y}l${-C3} ${SN}v${S3}l${C3} ${-SN}z" fill="${c[2]}" ${st}/>`;
  }
  function pile(rows, c) {
    let h = "", x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    rows.forEach((r, i) => r.forEach((n, j) => { for (let k = 0; k < n; k++) { const x = (j - i) * C3, y = (i + j) * SN - k * S3; h += block(x, y, c); x0 = Math.min(x0, x - C3); x1 = Math.max(x1, x + C3); y0 = Math.min(y0, y - SN); y1 = Math.max(y1, y + SN + S3); } }));
    return [x1 - x0 + 8, y1 - y0 + 8, g(4 - x0, 4 - y0, h)];
  }
  function gear(r, teeth, col) {
    let d = ""; const n = teeth * 4;
    for (let i = 0; i < n; i++) { const a = (i - .5) / n * Math.PI * 2, R = i % 4 < 2 ? r + 7 : r - 5; d += (i ? "L" : "M") + (Math.sin(a) * R).toFixed(1) + " " + (-Math.cos(a) * R).toFixed(1); }
    return `<path d="${d}Z" fill="${col}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><circle r="8" fill="${PAPER}" stroke="${INK}" stroke-width="3.5"/>`;
  }
  const row = (n, step, w, h, f) => [n * step + (w - step), h, Array.from({ length: n }, (_, i) => g(i * step + w / 2, h / 2, f(i))).join("")];
  const wide = (t, s) => String(t).length * s * .66; // roughly how wide bold capitals are
  const big = (t, s = 64) => { const w = wide(t, s) + 20; return [w, s * 1.15, text(w / 2, s * .6, t, s, `textLength="${w - 20}" lengthAdjust="spacingAndGlyphs"`)]; };
  // Breaks words over lines, for labels.
  function lines(t, max) { const out = [""]; t.split(" ").forEach(w => { const l = out[out.length - 1]; if (l && (l + " " + w).length > max) out.push(w); else out[out.length - 1] = l ? l + " " + w : w; }); return out; }
  const PIP = n => n === 1 ? "1 is right" : n + " are right";

  const KINDS = {
    shapes: a => row(a.length, 84, 80, 80, i => a[i] === "?" ? quest(0, 0, 62) : shape(a[i])),
    shapegrid(a, raw) { const rows = raw.split("/").map(r => r.trim().split(/\s+/)); return [250, 250, rows.map((r, y) => r.map((t, x) => rect(x * 82 + 4, y * 82 + 4, 78, 78, `fill="#fff" stroke="${INK}" stroke-width="3"`, 4) + g(x * 82 + 43, y * 82 + 43, t === "?" ? quest(0, 0, 54) : shape(t, 48))).join("")).join("")]; },
    grid(a, raw) {
      const rows = raw.split("/").map(r => r.trim().split(/\s+/)), W = 82, H = 66;
      return [rows[0].length * W + 6, rows.length * H + 6, rows.map((r, y) => r.map((t, x) => rect(x * W + 5, y * H + 5, W - 4, H - 4, `fill="${t === "?" ? "#ffe3a1" : "#fff"}" stroke="${INK}" stroke-width="3"`, 6) + (t === "*" ? `<path transform="translate(${x * W + 44} ${y * H + 37})" d="M0-22 6-7 22-7 10 4 14 20 0 11-14 20-10 4-22-7-6-7Z" fill="${RED}"/>` : text(x * W + 44, y * H + 38, t, 36))).join("")).join("")];
    },
    clocks: a => row(a.length, 150, 142, 142, i => a[i] === "?" ? quest(0, 0, 100) : clockFace(a[i])),
    mclock: a => [142, 142, g(71, 71, clockFace(a[0], true), " scale(-1 1)")],
    mirror: a => { const [w, h, s] = big(a.join(" "), 72); return [w + 40, h + 36, rect(3, 3, w + 34, h + 30, `fill="#fff" stroke="${INK}" stroke-width="6"`, 12) + g(w + 20, 18, s, " scale(-1 1)")]; },
    half: a => { const [w, h, s] = big(a.join(" "), 84); return [w, h, s + `<rect x="0" y="${h * .52}" width="${w}" height="${h * .48}" fill="${INK}"/>`]; },
    over: a => { const s = 58, w = Math.max(wide(a[0], s), wide(a[1], s)) + 40; return [w, 142, text(w / 2, 38, a[0], s) + text(w / 2, 104, a[1], s)]; },
    between: a => { const s = 58, w = wide(a[0], s) + 60; return [w, 116, text(w / 2, 60, a[0], s) + `<path d="M8 10H${w - 8}M8 106H${w - 8}" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>`]; },
    cross(a) { const w = [...a[0]], n = w.length, m = 1; /* the two words share their second letter */ return [n * 48, n * 48, w.map((c, i) => text(i * 48 + 24, m * 48 + 25, c, 46) + (i === m ? "" : text(m * 48 + 24, i * 48 + 25, c, 46))).join("")]; },
    field(a) { const [c, odd, r, k] = a, n = 9; let h = ""; for (let y = 0; y < 4; y++) { h += text(20, y * 46 + 26, "ABCD"[y], 30, `style="fill:${GREY}"`); for (let x = 0; x < n; x++) h += text(x * 38 + 70, y * 46 + 26, y + 1 === +r && x + 1 === +k ? odd : c, 38); } return [n * 38 + 60, 188, h]; },
    cubes: a => pile(a[0].split("/").map(r => [...r].map(Number))),
    bigcube: () => pile([[3, 3, 3], [3, 3, 3], [3, 3, 3]], ["#ff8a80", RED, "#9c1c1a"]),
    gears(a) {
      const n = +a[0], r = 40, st = 80;
      return [n * st + 16, 132, Array.from({ length: n }, (_, i) => g(i * st + 48, 80, `<g transform="rotate(${i % 2 ? 180 / 9 + 10 : 0})">${gear(r, 9, i === 0 ? YEL : i === n - 1 ? "#9cc4ff" : "#d9d6cd")}</g>` + (i === n - 1 ? `<circle r="21" fill="${PAPER}" stroke="${INK}" stroke-width="3.5"/>` + text(0, 2, "?", 32) : ""))).join("") + `<path d="M14 30A48 48 0 0 1 74 24" fill="none" stroke="${RED}" stroke-width="7" stroke-linecap="round"/><path d="M68 8L90 33L62 38Z" fill="${RED}"/>`];
    },
    dominoes: a => row(a.length, 78, 70, 134, i => { if (a[i] === "?") return quest(0, 0, 62); const [p, q] = a[i].split("-"); return rect(-32, -64, 64, 128, `fill="#fff" stroke="${INK}" stroke-width="4"`, 10) + `<path d="M-26 0H26" stroke="${INK}" stroke-width="3"/>` + g(0, -32, pips(p, 17)) + g(0, 32, pips(q, 17)); }),
    die: a => { // seen from a corner, with the number asked about on top
      const n = +a[0], side = { 1: [2, 3], 2: [3, 1], 3: [1, 2], 4: [2, 1], 5: [1, 3], 6: [3, 2] }[n], st = `fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"`;
      const face = (m, k) => `<g transform="matrix(${m.join(" ")})">${pips(k, 24)}</g>`;
      return [150, 162, `<path d="M75 6L143 40V118L75 154L7 118V40Z" ${st}/><path d="M7 40L75 76L143 40M75 76V154" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` + face([.85, .44, -.85, .44, 75, 41], n) + face([.85, .45, 0, .97, 41, 97], side[0]) + face([.85, -.45, 0, .97, 109, 97], side[1])];
    },
    dice: a => row(a.length, 96, 84, 84, i => die(+a[i])),
    keypad() { const L = ["", "ABC", "DEF", "GHI", "JKL", "MNO", "PQRS", "TUV", "WXYZ", "", "", ""], K = "123456789*0#"; return [276, 268, [...K].map((k, i) => { const x = i % 3 * 92 + 4, y = (i / 3 | 0) * 66 + 4; return rect(x, y, 84, 58, `fill="#fff" stroke="${INK}" stroke-width="3"`, 10) + text(x + 42, y + (L[i] ? 20 : 30), k, 30) + (L[i] ? text(x + 42, y + 44, L[i], 18, 'letter-spacing="1.5"') : ""); }).join("")]; },
    seg(a) { const d = a.map(t => display(t)); if (d.length === 1) return d[0]; const w = Math.max(...d.map(x => x[0])) + 16; return [w * 2 - 16, 288, d.map((x, i) => g(i % 2 * w, (i / 2 | 0) * 152, x[2])).join("")]; },
    mseg: a => display(a[0], true),
    fan(a) { const n = +a[0], W = 260, H = 170; let h = `<path d="M${W / 2} 6L${W - 6} ${H - 6}H6Z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`; for (let i = 1; i < n; i++) h += `<path d="M${W / 2} 6L${6 + (W - 12) * i / n} ${H - 6}" stroke="${INK}" stroke-width="5"/>`; return [W, H, h]; },
    squares(a) { const n = +a[0], s = 180 / n; let h = rect(4, 4, 180, 180, `fill="#fff" stroke="${INK}" stroke-width="5"`, 0); for (let i = 1; i < n; i++) h += `<path d="M${4 + i * s} 4V184M4 ${4 + i * s}H184" stroke="${INK}" stroke-width="5"/>`; return [188, 188, h]; },
    scales(a) {
      return [a.length * 262 - 42, 158, a.map((e, i) => { const [l, r] = e.split("="), side = (t, x) => { const n = t.length, s = n > 3 ? 23 : 28; return [...t].map((k, j) => g(x + (j - (n - 1) / 2) * (s + 2), 74 - s / 2, shape(k + { c: "r", s: "b", t: "y" }[k], s - 4))).join("") + `<path d="M${x - 50} 77H${x + 50}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M${x} 80V98" stroke="${INK}" stroke-width="5"/>`; };
        return (i ? `<path d="M${i * 262 - 21} 10V150" stroke="${GREY}" stroke-width="3" stroke-dasharray="6 8"/>` : "") + g(i * 262, 10, `<path d="M52 98H168" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M110 94L136 142H84Z" fill="${GREY}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` + side(l, 52) + side(r, 168)); }).join("")];
    },
    coins(a) { const R = { 50: 38, 20: 34, 10: 38, 5: 28 }, w = a.map(c => R[c] * 2 + 12); let x = 0; return [w.reduce((p, c) => p + c, 0), 88, a.map((c, i) => { const r = R[c], X = x + w[i] / 2; x += w[i]; const seven = c === "50" || c === "20"; const pts = Array.from({ length: 7 }, (_, k) => [Math.sin(k / 7 * Math.PI * 2) * r, -Math.cos(k / 7 * Math.PI * 2) * r].map(n => n.toFixed(1)).join(" ")).join("L"); return g(X, 44, (seven ? `<path d="M${pts}Z" stroke-linejoin="round"` : `<circle r="${r}"`) + ` fill="#dfe3e8" stroke="${INK}" stroke-width="4"/>` + text(0, 2, c + "p", c === "5" ? 22 : 25)); }).join("")]; },
    cups: () => row(3, 110, 100, 116, i => (i ? "" : `<circle cy="42" r="13" fill="${YEL}" stroke="${INK}" stroke-width="3"/>`) + `<path d="M-30-46H30L42 ${i ? 46 : 22}H-42Z" fill="${RED}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"${i ? "" : ' transform="translate(0 -4)"'}/>` + text(0, -12, ["Left", "Middle", "Right"][i], 19, 'style="fill:#fff"')),
    cards: a => row(a.length, 92, 84, 116, i => rect(-38, -54, 76, 108, `fill="#fff" stroke="${INK}" stroke-width="4"`, 10) + text(0, 2, a[i], 54)),
    matches(a) {
      let x = 14, h = ""; const s = 50;
      for (const ch of a[0]) {
        if (ch === "+" || ch === "-") { h += match(x, 64, x + s, 64) + (ch === "+" ? match(x + s / 2, 64 - s / 2, x + s / 2, 64 + s / 2) : ""); x += s + 24; }
        else if (ch === "=") { h += match(x, 53, x + s, 53) + match(x, 75, x + s, 75); x += s + 24; }
        else { h += [...SEG[ch]].map(k => { const [p, q, r, t] = LINE[k]; return match(x + p * s, 14 + q * s, x + r * s, 14 + t * s); }).join(""); x += s + 28; }
      }
      return [x - 14, 128, h];
    },
    labels(a, raw) { const t = raw.split("|").map(s => s.trim()); return row(t.length, 128, 122, 150, i => `<path d="M-56-30H56V70H-56Z" fill="#d9a35c" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M-56-30L-42-52H42L56-30Z" fill="#efc487" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` + rect(-49, -21, 98, 72, 'fill="#fff"', 4) + lines(t[i], 11).map((l, k, all) => text(0, 16 + (k - (all.length - 1) / 2) * 20, l, 17)).join("") + text(0, 61, i + 1, 16)); },
    jars: a => row(a.length, 116, 106, 130, i => `<path d="M-36-44H36V-34Q48-28 48-14V48Q48 60 36 60H-36Q-48 60-48 48V-14Q-48-28-36-34Z" fill="#cfe6ee" stroke="${INK}" stroke-width="4"/>` + rect(-40, -60, 80, 18, `fill="${GREY}" stroke="${INK}" stroke-width="4"`, 5) + rect(-44, -8, 88, 38, `fill="#fff" stroke="${INK}" stroke-width="3"`, 3) + text(0, 12, a[i], 19)),
    lock(a) {
      return [424, a.length * 62 + 2, a.map((e, y) => {
        const [d, r] = e.split(":"), [p, w] = [...r].map(Number);
        const t = !p && !w ? ["Nothing is right"] : p && !w ? [PIP(p), "and in the right place"] : w && !p ? [PIP(w), "but in the wrong " + (w > 1 ? "places" : "place")] : ["1 is right and in place,", "1 is right but misplaced"];
        return [...d].map((c, x) => rect(x * 48 + 4, y * 62 + 5, 44, 52, `fill="#fff" stroke="${INK}" stroke-width="3"`, 6) + text(x * 48 + 26, y * 62 + 32, c, 34)).join("") + t.map((l, k) => `<text x="162" y="${y * 62 + 31 + (k - (t.length - 1) / 2) * 23}" font-size="20" font-weight="700" dominant-baseline="central" fill="${INK}">${l}</text>`).join("");
      }).join("")];
    },
    lockers(a) { // the numbers in their real order; the whole row is then turned upside down
      const n = a.length; return [n * 88 + 4, 128, g(n * 88 + 4, 128, a.map((t, i) => rect(i * 88 + 5, 5, 82, 118, `fill="#8fb3c9" stroke="${INK}" stroke-width="4"`, 4) + rect(i * 88 + 14, 20, 64, 40, `fill="#fff" stroke="${INK}" stroke-width="3"`, 3) + text(i * 88 + 46, 41, t, 30) + `<path d="M${i * 88 + 26} 82h40M${i * 88 + 26} 92h40M${i * 88 + 26} 102h40" stroke="${INK}" stroke-width="3"/>`).join(""), " rotate(180)")];
    }
  };
  function draw(spec) {
    const m = /^(\w+)\s*(.*)$/.exec(spec || ""), f = m && KINDS[m[1]];
    if (!f) return "";
    const [w, h, s] = f(m[2].trim().split(/\s+/), m[2]);
    return `<svg class="pic pic-${m[1]}" viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}" style="--ar:${(w / h).toFixed(3)}" role="img" aria-label="Puzzle picture">${s}</svg>`;
  }
  // An explanation as HTML, keeping broken-up words such as s-COW-l on one line.
  const why = t => `<span>${esc(t).replace(/[\w]+(?:-[\w]+)+/g, m => `<span style="white-space:nowrap">${m}</span>`)}</span>`;
  return { draw, why, shape, INK, PAPER };
})();
