/* Find the Imposter: everything that's drawn. Every player is a sheep with a collar and tag in their colour. The imposter is a
   wolf in a sheep's fleece. Used by the TV and by the phones (play/ loads this file).
   sheep(col, letter, mood)  mood: "" | "happy" | "sad" | "shifty"      wolf(col, letter, mood)  mood: "" | "caught" */
window.FlockArt = (function () {
  const INK = "#2b2a3a", WOOL = "#fffaf0", SHADE = "#e6dcc8";
  const f = n => Math.round(n * 10) / 10;
  // A fluffy outline: bumps all the way round an oval.
  function fluff(cx, cy, rx, ry, n, turn = 0, puff = 1.12) {
    const P = Array.from({ length: n }, (_, i) => { const a = turn + i / n * Math.PI * 2; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
    return "M" + P.map(p => p.map(f).join(" ")).join("|").split("|").map((p, i) => { const q = P[(i + 1) % n], r = f(Math.hypot(q[0] - P[i][0], q[1] - P[i][1]) / 2 * puff); return (i ? "" : p) + `A${r} ${r} 0 0 1 ${f(q[0])} ${f(q[1])}`; }).join("") + "Z";
  }
  const BODY = fluff(100, 116, 66, 50, 13, .1), BODYIN = fluff(103, 126, 56, 39, 11, .3), TOP = fluff(100, 50, 25, 13, 8, .2), CURLS = "M52 104q8-9 14 1M140 96q9-7 14 3M60 140q8-8 14 1M128 146q8-8 14 1";
  const legs = c => `<g fill="${c}"><rect x="66" y="152" width="17" height="38" rx="7"/><rect x="117" y="152" width="17" height="38" rx="7"/></g>`;
  // The collar, with the player's initial on a big round tag.
  const scarf = (col, l) => `<path d="M58 117Q100 146 142 117" fill="none" stroke="${INK}" stroke-width="19" stroke-linecap="round"/><path d="M58 117Q100 146 142 117" fill="none" stroke="${col}" stroke-width="12" stroke-linecap="round"/><circle cx="100" cy="150" r="20" fill="${col}" stroke="${INK}" stroke-width="4"/><circle cx="100" cy="150" r="14.500" fill="#fff"/><text x="100" y="157.500" text-anchor="middle" font-family="Figtree,Fredoka,system-ui,sans-serif" font-weight="900" font-size="21" fill="${INK}">${l}</text>`;
  const eyes = (y, mood) => {
    const look = mood === "shifty" ? 5 : 0, e = x => `<ellipse cx="${x}" cy="${y}" rx="9.500" ry="11" fill="#fff"/><circle class="pu" cx="${x + look}" cy="${y + 1.5}" r="5" fill="#17151f"/><circle cx="${x + look + 1.8}" cy="${y - .8}" r="1.700" fill="#fff"/>`;
    if (mood === "happy") return `<g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M78 ${y + 3}q9-12 18 0M104 ${y + 3}q9-12 18 0"/></g>`;
    return `<g class="ey">${e(87)}${e(113)}</g>` + (mood === "sad" ? `<g stroke="${INK}" stroke-width="5" stroke-linecap="round"><path d="M77 ${y - 9}L93 ${y - 14}M123 ${y - 9}L107 ${y - 14}"/></g>` : "");
  };
  function sheep(col, l, mood = "") {
    const mouth = mood === "sad" ? "M91 113q9-7 18 0" : mood === "happy" ? "M88 107q12 14 24 0" : "M92 108q8 7 16 0";
    return `<svg class="shp ${mood}" viewBox="0 0 200 200" aria-hidden="true">${legs(INK)}<g class="bod"><path d="${BODY}" fill="${WOOL}" stroke="${INK}" stroke-width="4"/><path d="${BODYIN}" fill="${SHADE}" opacity=".6"/><path d="${CURLS}" fill="none" stroke="#cdbfa4" stroke-width="4" stroke-linecap="round"/></g>
      ${scarf(col, l)}<g class="hd"><g class="er" fill="#4a465e" stroke="${INK}" stroke-width="3.500"><path d="M72 66C52 54 36 62 33 72 44 84 62 82 73 76Z"/><path d="M128 66C148 54 164 62 167 72 156 84 138 82 127 76Z"/></g><g fill="#f3a7a0"><path d="M65 69C54 64 46 67 42 72 50 77 58 77 66 74Z"/><path d="M135 69C146 64 154 67 158 72 150 77 142 77 134 74Z"/></g>
      <path d="M69 66C69 44 131 44 131 66 131 84 126 96 122 108 117 124 83 124 78 108 74 96 69 84 69 66Z" fill="#4a465e" stroke="${INK}" stroke-width="4"/>${eyes(77, mood)}<g fill="${INK}"><ellipse cx="94.500" cy="99" rx="2.800" ry="2"/><ellipse cx="105.500" cy="99" rx="2.800" ry="2"/></g><path d="${mouth}" fill="none" stroke="#f6ecd9" stroke-width="3.500" stroke-linecap="round"/>
      <path d="${TOP}" fill="${WOOL}" stroke="${INK}" stroke-width="4"/></g></svg>`;
  }
  const HOOD = fluff(100, 58, 41, 27, 11, .15);
  function wolf(col, l, mood = "") {
    const G = "#8d94a6", D = "#656c80", caught = mood === "caught";
    return `<svg class="shp wlf ${mood}" viewBox="0 0 200 200" aria-hidden="true"><path class="tl" d="M150 142C178 150 196 128 188 96 182 112 168 114 156 120Z" fill="${G}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M188 96C183 108 174 113 167 116 178 122 190 114 188 96Z" fill="#f3eee4"/>
      <g fill="${G}" stroke="${INK}" stroke-width="3.500"><path d="M66 150h18v36h7v6H60q0-6 6-9ZM116 150h18v33q6 3 6 9h-31v-6h7Z" stroke-linejoin="round"/></g>
      <g class="bod"><path d="${BODY}" fill="${WOOL}" stroke="${INK}" stroke-width="4"/><path d="${BODYIN}" fill="${SHADE}" opacity=".6"/><path d="${CURLS}" fill="none" stroke="#cdbfa4" stroke-width="4" stroke-linecap="round"/></g>${scarf(col, l)}
      <g class="hd"><path d="${HOOD}" fill="${WOOL}" stroke="${INK}" stroke-width="4"/><g stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="M66 52 58 10 90 36Z" fill="${G}"/><path d="M134 52 142 10 110 36Z" fill="${G}"/></g><path d="M69 42 65 21 81 35ZM131 42 135 21 119 35Z" fill="#f3a7a0"/>
      <path d="M60 68C64 40 136 40 140 68L150 90 133 91C127 101 121 105 118 113 112 128 88 128 82 113 79 105 73 101 67 91L50 90Z" fill="${G}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M92 48 100 80 108 48Z" fill="${D}" opacity=".7"/>
      <path d="M100 82C82 82 76 96 83 110 89 125 111 125 117 110 124 96 118 82 100 82Z" fill="#f3eee4"/>
      ${caught ? `<g><circle cx="83" cy="72" r="10.500" fill="#fff" stroke="${INK}" stroke-width="2.500"/><circle cx="117" cy="72" r="10.500" fill="#fff" stroke="${INK}" stroke-width="2.500"/><circle cx="83" cy="72" r="3.500" fill="#17151f"/><circle cx="117" cy="72" r="3.500" fill="#17151f"/></g>`
      : `<g class="ey"><path d="M71 66Q86 63 95 77 78 84 71 66Z" fill="#ffd23f" stroke="${INK}" stroke-width="2.500"/><path d="M129 66Q114 63 105 77 122 84 129 66Z" fill="#ffd23f" stroke="${INK}" stroke-width="2.500"/><ellipse cx="85" cy="72.500" rx="2.500" ry="4.500" fill="#17151f"/><ellipse cx="115" cy="72.500" rx="2.500" ry="4.500" fill="#17151f"/></g>`}
      <path d="M90 87Q100 82 110 87 109 97 100 98 91 97 90 87Z" fill="#17151f"/><ellipse cx="96" cy="88.500" rx="3" ry="1.500" fill="#fff" opacity=".6"/>
      ${caught ? `<path d="M88 111q6-6 12 0t12 0" fill="none" stroke="${INK}" stroke-width="3.500" stroke-linecap="round"/>` : `<path d="M82 103Q100 111 118 103 114 120 100 120 86 120 82 103Z" fill="#8f2230" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M87 105.500 91 113 95 107ZM105 107 109 113 113 105.500Z" fill="#fff"/>`}</g></svg>`;
  }
  // The field: sky, far hills, dry stone walls. It stretches to any screen shape.
  function field() {
    const wall = (y, dy, n, c) => Array.from({ length: n }, (_, i) => { const x = i / n * 1600, w = 1600 / n; return `<rect x="${f(x + 1)}" y="${f(y + Math.sin(i / n * Math.PI * 1.6) * dy + (i * 7 % 3))}" width="${f(w - 2)}" height="${13 + i * 5 % 4}" rx="4" fill="${c[i % c.length]}"/>`; }).join("");
    const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-5" y="-6" width="10" height="34" fill="#6d5138"/><path d="${fluff(0, -34, 34, 30, 9)}" fill="#3f8f4e"/><path d="${fluff(-7, -42, 20, 16, 7)}" fill="#59a95d"/></g>`;
    const cloud = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-80 20a24 24 0 0 1 4-47 40 40 0 0 1 74-15 34 34 0 0 1 58 18 23 23 0 0 1 8 44Z" fill="#fff" opacity=".85"/>`;
    return `<svg class="backdrop" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="fsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc6ea"/><stop offset=".7" stop-color="#d9f1ef"/></linearGradient><linearGradient id="fgr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc35a"/><stop offset="1" stop-color="#4b9a45"/></linearGradient></defs>
      <rect width="1600" height="900" fill="url(#fsky)"/>${cloud(250, 130, 1.1)}${cloud(820, 90, .8)}${cloud(1330, 170, 1.2)}
      <path d="M0 470Q260 330 560 440T1120 400 1600 450V900H0Z" fill="#a9d6a4"/><path d="M0 540Q330 420 760 530T1600 500V900H0Z" fill="#8fcb7c"/>${wall(543, -34, 90, ["#b9bfae", "#a8b0a0", "#c9cdbb"])}
      ${tree(170, 520, 1)}${tree(1450, 500, 1.2)}${tree(1370, 520, .8)}<path d="M0 640Q420 540 900 620T1600 600V900H0Z" fill="url(#fgr)"/>
      <g fill="none" stroke="#3f8a3d" stroke-width="4" stroke-linecap="round" opacity=".6">${[90, 330, 610, 870, 1130, 1420].map((x, i) => `<path d="M${x} ${730 + i * 37 % 110}q-4-14-10-18M${x} ${730 + i * 37 % 110}q1-16 2-22M${x} ${730 + i * 37 % 110}q5-13 12-16"/>`).join("")}</g></svg>`;
  }
  // "Imposter" with a pair of wolf's eyes looking out of the o.
  const logo = () => `<div class="flogo" role="img" aria-label="Find the Imposter"><span class="a">Find the</span><span class="b">Imp<i class="o"><svg viewBox="0 0 60 60"><path d="${fluff(30, 30, 25, 25, 9)}" fill="${WOOL}" stroke="${INK}" stroke-width="3"/><circle cx="30" cy="31" r="17.500" fill="${INK}"/><path d="M17 27Q26 26 28.500 34 19 37 17 27ZM43 27Q34 26 31.500 34 41 37 43 27Z" fill="#ffd23f"/><g fill="${INK}"><ellipse cx="24" cy="31" rx="1.500" ry="2.800"/><ellipse cx="36" cy="31" rx="1.500" ry="2.800"/></g></svg></i>ster</span></div>`;
  const LOGOCSS = `.flogo{display:inline-flex;flex-direction:column;align-items:flex-start;font-family:Caprasimo,"Cooper Black",Georgia,serif;line-height:.88;color:#fffaf0;-webkit-text-stroke:.13em ${INK};paint-order:stroke fill}.flogo .a{font-size:.52em;margin-left:.1em;color:#ffd23f;-webkit-text-stroke-width:.2em}.flogo .b{font-size:1em;white-space:nowrap}.flogo .o{display:inline-block;width:.74em;height:.74em;margin:0 .03em 0 .05em;vertical-align:-.13em;-webkit-text-stroke:0}.flogo .o svg{display:block;width:100%;height:100%;overflow:visible}`;
  // A country-show rosette for the winner.
  const rosette = t => `<svg viewBox="0 0 120 170" aria-hidden="true"><path d="M42 84 24 162 46 150 60 166 74 150 96 162 78 84Z" fill="#c22f1e" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="${fluff(60, 58, 44, 44, 16)}" fill="#e5412d" stroke="${INK}" stroke-width="4"/><circle cx="60" cy="58" r="31" fill="#ffd23f" stroke="${INK}" stroke-width="4"/><text x="60" y="70" text-anchor="middle" font-family="Caprasimo,Georgia,serif" font-size="34" fill="${INK}">${t}</text></svg>`;
  return { sheep, rosette, wolf, field, logo, fluff, LOGOCSS, INK };
})();
