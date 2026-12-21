/* Drawings for Great Minds, used by the TV page and the phones. All SVG, no image files.
     MindsArt.host()             the presenter. Set data-mood on the svg: happy | wow | oops. Class "talking" moves his mouth
     MindsArt.bulb(col, letter)  a player: a light bulb with a face. Put it inside .lit, .dark or .think to change it
     MindsArt.stage()            the 1970s studio set; MindsArt.logo() the title
   The CSS that moves them is here too, so the TV and the phones match. */
window.MindsArt = (function () {
  let n = 0;
  const css = `
.host-m .m{opacity:0}.host-m[data-mood=happy] .m-happy,.host-m[data-mood=wow] .m-wow,.host-m[data-mood=oops] .m-oops{opacity:1}
.host-m.talking .m{opacity:0!important}.host-m.talking .m-talk{opacity:1!important;animation:mtalk .24s ease-in-out infinite alternate;transform-origin:160px 196px}
@keyframes mtalk{from{transform:scaleY(.35)}to{transform:scaleY(1.1)}}
.host-m .brow{transition:transform .25s}.host-m[data-mood=wow] .brow{transform:translateY(-9px)}.host-m[data-mood=oops] .brow.l{transform:rotate(-9deg);transform-origin:128px 128px}.host-m[data-mood=oops] .brow.r{transform:rotate(9deg);transform-origin:192px 128px}
.host-m .hhead{transform-origin:160px 250px;animation:hnod 3.6s ease-in-out infinite}@keyframes hnod{50%{transform:rotate(1.6deg)}}
.bulb .rays{opacity:0;transform-origin:60px 56px}.bulb .off{opacity:0;transition:opacity .35s}.bulb .glow{opacity:.25;transition:opacity .35s}
.bulb .f-sad,.bulb .f-think{opacity:0}
.lit .bulb .rays{opacity:1;animation:bray 5s linear infinite}.lit .bulb .glow{opacity:1}
@keyframes bray{to{transform:rotate(60deg)}}
.dark .bulb .off{opacity:.66}.dark .bulb .glow{opacity:0}.dark .bulb .f-ok{opacity:0}.dark .bulb .f-sad{opacity:1}
.think .bulb .f-ok{opacity:0}.think .bulb .f-think{opacity:1}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function bulb(col, letter) {
    const k = "gb" + (++n);
    const ray = Array.from({ length: 12 }, (_, i) => `<path d="M57 -4L60 -18 63 -4Z" transform="rotate(${i * 30} 60 56)"/>`).join("");
    return `<svg class="bulb" viewBox="-20 -22 160 178" aria-hidden="true"><defs>
      <radialGradient id="${k}g" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".22" stop-color="${col}" stop-opacity=".75"/><stop offset=".7" stop-color="${col}"/><stop offset="1" stop-color="${col}"/></radialGradient>
      <radialGradient id="${k}l" cx=".5" cy=".5" r=".5"><stop offset=".45" stop-color="#fff2b8" stop-opacity=".85"/><stop offset="1" stop-color="#ffd257" stop-opacity="0"/></radialGradient>
      <linearGradient id="${k}b" x1="0" x2="1"><stop offset="0" stop-color="#7a4a12"/><stop offset=".3" stop-color="#ffe7a6"/><stop offset=".6" stop-color="#d99a35"/><stop offset="1" stop-color="#6b3d0c"/></linearGradient>
      <linearGradient id="${k}s" x1="0" x2="1"><stop offset=".55" stop-color="#2a0f05" stop-opacity="0"/><stop offset="1" stop-color="#2a0f05" stop-opacity=".45"/></linearGradient></defs>
      <circle class="glow" cx="60" cy="56" r="78" fill="url(#${k}l)"/><g class="rays" fill="#ffd257">${ray}</g>
      <path d="M60 6C30 6 10 27 10 55C10 76 22 87 30 98C34 104 35 110 36 116H84C85 110 86 104 90 98C98 87 110 76 110 55C110 27 90 6 60 6Z" fill="url(#${k}g)" stroke="#3a1608" stroke-width="3"/>
      <path d="M60 6C30 6 10 27 10 55C10 76 22 87 30 98C34 104 35 110 36 116H84C85 110 86 104 90 98C98 87 110 76 110 55C110 27 90 6 60 6Z" fill="url(#${k}s)"/>
      <path class="off" d="M60 6C30 6 10 27 10 55C10 76 22 87 30 98C34 104 35 110 36 116H84C85 110 86 104 90 98C98 87 110 76 110 55C110 27 90 6 60 6Z" fill="#2c150c"/>
      <path d="M24 44C28 28 38 19 50 17" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".8"/>
      <g fill="#fff" stroke="#3a1608" stroke-width="2.5"><ellipse cx="44" cy="56" rx="10" ry="12"/><ellipse cx="76" cy="56" rx="10" ry="12"/></g>
      <g class="f-ok"><g fill="#2a0f05"><circle cx="46" cy="57" r="5.4"/><circle cx="74" cy="57" r="5.4"/></g><path d="M40 78Q60 100 80 78Q60 84 40 78Z" fill="#5c160d" stroke="#3a1608" stroke-width="2.5" stroke-linejoin="round"/></g>
      <g class="f-think"><g fill="#2a0f05"><circle cx="48" cy="50" r="5.4"/><circle cx="80" cy="50" r="5.4"/></g><path d="M50 84Q60 79 70 84" stroke="#3a1608" stroke-width="4" stroke-linecap="round" fill="none"/></g>
      <g class="f-sad"><g fill="#2a0f05"><circle cx="44" cy="61" r="5.4"/><circle cx="76" cy="61" r="5.4"/></g><path d="M34 55V42H54V52ZM86 55V42H66V52Z" fill="#54301f"/><path d="M46 88Q60 77 74 88" stroke="#f7d9b0" stroke-width="4" stroke-linecap="round" fill="none"/></g>
      <rect x="32" y="112" width="56" height="30" rx="5" fill="url(#${k}b)" stroke="#3a1608" stroke-width="3"/><path d="M40 142H80L72 152H48Z" fill="#3a1608"/>
      <text x="60" y="135.5" text-anchor="middle" font-family="Rubik,Fredoka,system-ui,sans-serif" font-weight="800" font-size="24" fill="#2a0f05">${letter}</text></svg>`;
  }

  // The presenter: a made-up 1970s smoothie with feathered hair, sideburns and a very wide collar.
  function host() {
    const k = "gh" + (++n);
    return `<svg class="host-m" data-mood="happy" viewBox="0 0 320 380" aria-hidden="true"><defs>
      <linearGradient id="${k}f" x1="0" x2="1"><stop offset="0" stop-color="#f6c79c"/><stop offset=".55" stop-color="#eaaa7a"/><stop offset="1" stop-color="#c47e50"/></linearGradient>
      <linearGradient id="${k}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a4602b"/><stop offset=".5" stop-color="#6b3414"/><stop offset="1" stop-color="#3f1a08"/></linearGradient>
      <linearGradient id="${k}j" x1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8b3d"/><stop offset=".5" stop-color="#dd5518"/><stop offset="1" stop-color="#8f2d09"/></linearGradient>
      <linearGradient id="${k}l" x1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a3c14"/><stop offset="1" stop-color="#451a07"/></linearGradient>
      <linearGradient id="${k}m" x1="0" x2="1"><stop offset="0" stop-color="#7c7c86"/><stop offset=".4" stop-color="#fff"/><stop offset="1" stop-color="#6a6a74"/></linearGradient></defs>
      <!-- jacket -->
      <path d="M4 380C6 308 40 280 112 260H208C280 280 314 308 316 380Z" fill="url(#${k}j)" stroke="#3a1608" stroke-width="3"/>
      <path d="M14 380C16 320 46 292 100 274" stroke="#ffc48f" stroke-width="4" fill="none" opacity=".55"/>
      <!-- frilly shirt -->
      <path d="M118 256L160 380 202 256Z" fill="#fff6df"/><path d="M112 262L142 380H178L208 262 160 300Z" fill="#fff6df"/>
      <g fill="none" stroke="#d9c190" stroke-width="3" stroke-linecap="round"><path d="M138 304q11 9 22 0q11 9 22 0M140 324q10 9 20 0q10 9 20 0M142 344q9 9 18 0q9 9 18 0M144 364q8 9 16 0q8 9 16 0"/></g>
      <!-- the lapels -->
      <path d="M110 260L58 312 92 322 80 344 142 380 128 318Z" fill="url(#${k}l)" stroke="#3a1608" stroke-width="2.5" stroke-linejoin="round"/><path d="M210 260L262 312 228 322 240 344 178 380 192 318Z" fill="#451a07" stroke="#2a0f05" stroke-width="2.5" stroke-linejoin="round"/>
      <!-- neck, collar, bow tie -->
      <path d="M130 216H190V262L160 286 130 262Z" fill="#c47e50"/><path d="M130 226Q160 256 190 226V240Q160 268 130 240Z" fill="#7d4522" opacity=".5"/>
      <path d="M128 240L160 276 122 306 90 262Z" fill="#fff9ea" stroke="#d9c190" stroke-width="2"/><path d="M192 240L160 276 198 306 230 262Z" fill="#efe0bd" stroke="#c4aa74" stroke-width="2"/>
      <path d="M160 280L112 258Q102 282 112 310Z" fill="#6b1f3a" stroke="#350c1b" stroke-width="2.5" stroke-linejoin="round"/><path d="M160 280L208 258Q218 282 208 310Z" fill="#541529" stroke="#350c1b" stroke-width="2.5" stroke-linejoin="round"/><rect x="148" y="267" width="24" height="26" rx="7" fill="#8a2b4d" stroke="#350c1b" stroke-width="2.5"/>
      <g class="hhead">
      <!-- hair behind -->
      <path d="M74 176C52 150 58 62 104 36C138 10 196 10 224 38C266 66 268 150 246 178C240 196 232 204 226 206L92 204C84 202 78 192 74 176Z" fill="url(#${k}h)" stroke="#2a0f05" stroke-width="3"/>
      <!-- ears, face -->
      <path d="M90 146C74 142 76 180 94 186Z" fill="#eaaa7a"/><path d="M230 146C246 142 244 180 226 186Z" fill="#b8703f"/>
      <path d="M92 116C94 70 124 58 160 58C198 58 226 72 228 116L224 182C218 216 190 246 160 246C130 246 102 216 96 182Z" fill="url(#${k}f)"/>
      <path d="M186 62C214 72 227 88 228 116L224 182C218 216 190 246 160 246C194 226 206 190 204 146C203 110 198 80 186 62Z" fill="#a35c30" opacity=".28"/>
      <ellipse cx="116" cy="178" rx="15" ry="10" fill="#e8744c" opacity=".4"/><ellipse cx="204" cy="178" rx="15" ry="10" fill="#d2592f" opacity=".4"/>
      <!-- sideburns -->
      <path d="M88 116C86 150 90 178 100 198L112 186C106 166 104 142 106 118ZM232 116C234 150 230 178 220 198L208 186C214 166 216 142 214 118Z" fill="#6b3414"/>
      <!-- fringe -->
      <path d="M84 128C80 74 116 38 164 40C214 40 242 78 236 128C228 104 214 90 194 84C180 98 150 104 128 92C112 96 98 108 84 128Z" fill="url(#${k}h)"/>
      <path d="M126 90C142 70 168 58 200 62M108 98C118 74 138 56 168 50M194 82C204 74 214 74 224 84" stroke="#cf8a4c" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".75"/>
      <!-- eyes -->
      <ellipse cx="130" cy="150" rx="15" ry="12" fill="#fff"/><ellipse cx="190" cy="150" rx="15" ry="12" fill="#fff3e2"/><circle cx="132" cy="151" r="7.5" fill="#2f7a63"/><circle cx="188" cy="151" r="7.5" fill="#2f7a63"/><circle cx="132" cy="151" r="3.8" fill="#1a0a04"/><circle cx="188" cy="151" r="3.8" fill="#1a0a04"/><circle cx="135" cy="147" r="2.4" fill="#fff"/><circle cx="191" cy="147" r="2.4" fill="#fff"/>
      <path d="M114 149Q130 132 146 149M174 149Q190 132 206 149" stroke="#6b3414" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M107 156l-7 5M213 156l7 5" stroke="#b8703f" stroke-width="2.5" stroke-linecap="round"/>
      <path class="brow l" d="M110 130Q128 114 148 126L147 133Q128 124 112 137Z" fill="#4a210b"/><path class="brow r" d="M210 130Q192 114 172 126L173 133Q192 124 208 137Z" fill="#3f1a08"/>
      <!-- nose -->
      <path d="M160 146C157 162 148 172 149 179C152 187 168 187 171 179C172 172 163 162 160 146Z" fill="#d98f5e" opacity=".75"/><path d="M149 179Q160 189 171 179" stroke="#a35c30" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <!-- mouths -->
      <g class="m m-happy"><path d="M124 202Q160 214 196 202Q188 236 160 236Q132 236 124 202Z" fill="#5c160d" stroke="#3a1608" stroke-width="2.5"/><path d="M127 204Q160 215 193 204L190 214Q160 223 130 214Z" fill="#fff"/></g>
      <g class="m m-wow"><ellipse cx="160" cy="217" rx="19" ry="20" fill="#5c160d" stroke="#3a1608" stroke-width="2.5"/><path d="M145 206Q160 198 175 206V210H145Z" fill="#fff"/><path d="M147 228Q160 218 173 228Q160 240 147 228Z" fill="#dd6a5a"/></g>
      <g class="m m-oops"><path d="M130 220Q138 208 148 218T168 218T190 214" stroke="#5c160d" stroke-width="5" fill="none" stroke-linecap="round"/></g>
      <g class="m m-talk"><path d="M130 204Q160 212 190 204Q184 236 160 236Q136 236 130 204Z" fill="#5c160d" stroke="#3a1608" stroke-width="2.5"/><path d="M134 206Q160 213 186 206L184 213Q160 219 136 213Z" fill="#fff"/></g>
      <!-- moustache -->
      <path d="M160 190C146 182 124 190 112 206C126 206 146 206 160 199C174 206 194 206 208 206C196 190 174 182 160 190Z" fill="#5a2a0f" stroke="#2a0f05" stroke-width="2"/></g>
      <!-- the long skinny microphone, and the hand holding it -->
      <path d="M252 380L214 256" stroke="url(#${k}m)" stroke-width="7" stroke-linecap="round"/><ellipse cx="211" cy="246" rx="10" ry="14" transform="rotate(-17 211 246)" fill="#3b3b44" stroke="#17171c" stroke-width="2.5"/><path d="M206 238l9 14M212 236l5 9" stroke="#8a8a96" stroke-width="2"/>
      <path d="M218 330C214 318 226 310 238 314L262 322C274 328 274 350 262 358L240 362C226 360 220 344 218 330Z" fill="#eaaa7a" stroke="#8a4a22" stroke-width="2.5"/><path d="M222 328L246 324M222 340L248 336M228 352L250 348" stroke="#a35c30" stroke-width="2.5" stroke-linecap="round"/><circle cx="238" cy="331" r="6" fill="#f2b233" stroke="#8a5a18" stroke-width="2"/>
      <path d="M250 310L296 326 292 380H236L258 360Z" fill="#c64a13" stroke="#3a1608" stroke-width="3" stroke-linejoin="round"/><path d="M250 310L262 314 268 362 258 362Z" fill="#fff6df"/></svg>`;
  }

  // Studio wall: big swooping stripes, a row of bulbs and a shiny floor.
  function stage() {
    const cols = ["#f7e3b0", "#f2a922", "#e8701f", "#b83a12", "#6d1f0b"], band = 62;
    const arcs = (x, y, r0, flip) => cols.map((c, i) => { const r = r0 + (cols.length - 1 - i) * band + band / 2; return `<path d="${flip ? `M${x - r} 1100V${y}A${r} ${r} 0 0 1 ${x} ${y - r}H2000` : `M${x + r} 1100V${y}A${r} ${r} 0 0 0 ${x} ${y - r}H-400`}" fill="none" stroke="${c}" stroke-width="${band + 1}"/>`; }).join("");
    return `<svg class="backdrop" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
      <radialGradient id="msW" cx=".5" cy=".3" r=".9"><stop offset="0" stop-color="#8f3a14"/><stop offset=".6" stop-color="#4d1c0a"/><stop offset="1" stop-color="#260d05"/></radialGradient>
      <linearGradient id="msF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b4561d"/><stop offset=".25" stop-color="#6a2a0e"/><stop offset="1" stop-color="#260d05"/></linearGradient>
      <radialGradient id="msV" cx=".5" cy=".42" r=".75"><stop offset=".35" stop-color="#1c0803" stop-opacity="0"/><stop offset="1" stop-color="#1c0803" stop-opacity=".78"/></radialGradient>
      <radialGradient id="msG" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6cf"/><stop offset=".35" stop-color="#ffcf57" stop-opacity=".9"/><stop offset="1" stop-color="#ffb52e" stop-opacity="0"/></radialGradient></defs>
      <rect width="1600" height="1000" fill="url(#msW)"/>
      <g opacity=".92">${arcs(170, 560, 90, false)}${arcs(1430, 420, 60, true)}</g>
      <rect y="800" width="1600" height="200" fill="url(#msF)"/><rect y="794" width="1600" height="8" fill="#f2a922"/>
      ${Array.from({ length: 9 }, (_, i) => `<path d="M${800 + (i - 4) * 90} 802L${800 + (i - 4) * 330} 1000" stroke="#f2a922" stroke-width="2" opacity=".18"/>`).join("")}
      <rect width="1600" height="1000" fill="url(#msV)"/>
      ${Array.from({ length: 33 }, (_, i) => `<circle cx="${i * 50}" cy="14" r="26" fill="url(#msG)"/>`).join("")}</svg>`;
  }

  // Two heads thinking the same thought, and the name in fat 70s letters.
  const logo = () => { const id = "gl" + (++n); return `<svg class="gmlogo" viewBox="0 0 640 230" role="img" aria-label="Great Minds"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c9"/><stop offset=".5" stop-color="#ffc93f"/><stop offset="1" stop-color="#f08a1d"/></linearGradient></defs>
    <g font-family="Shrikhand,Georgia,serif" text-anchor="middle" stroke-linejoin="round">
    ${[["#3a1306", 14], ["#b83a12", 9], ["#e8701f", 4]].map(([c, d]) => `<g fill="${c}" stroke="${c}" stroke-width="${d === 14 ? 16 : 12}" transform="translate(${d * .6} ${d})"><text x="230" y="98" font-size="112">Great</text><text x="372" y="198" font-size="124">Minds</text></g>`).join("")}
    <g fill="url(#${id})" stroke="#3a1306" stroke-width="3"><text x="230" y="98" font-size="112">Great</text><text x="372" y="198" font-size="124">Minds</text></g></g>
    <g transform="translate(500 58)"><circle r="44" fill="#ffd257" opacity=".28"/>${Array.from({ length: 8 }, (_, i) => `<path d="M-4 -36L0 -54 4 -36Z" fill="#ffd257" transform="rotate(${i * 45 - 90})"/>`).join("")}<path d="M0 -28C-17 -28 -28 -16 -28 0C-28 12 -20 17 -16 25H16C20 17 28 12 28 0C28 -16 17 -28 0 -28Z" fill="#fff3c9" stroke="#3a1306" stroke-width="4"/><rect x="-13" y="25" width="26" height="14" rx="3" fill="#d99a35" stroke="#3a1306" stroke-width="4"/><path d="M-9 14V2L-3 8 3 2 9 8" fill="none" stroke="#e8701f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`; };

  // How to play, in three pictures.
  const steps = {
    ask: () => `<svg viewBox="0 0 200 150" aria-hidden="true"><path d="M62 18L84 40M138 18L116 40" stroke="#f7e3b0" stroke-width="5" stroke-linecap="round"/><rect x="22" y="38" width="156" height="98" rx="24" fill="#8a3c14" stroke="#3a1608" stroke-width="4"/><rect x="36" y="50" width="104" height="74" rx="18" fill="#fbeecb" stroke="#3a1608" stroke-width="4"/><circle cx="159" cy="68" r="9" fill="#f2a922" stroke="#3a1608" stroke-width="3"/><circle cx="159" cy="94" r="9" fill="#f2a922" stroke="#3a1608" stroke-width="3"/><path d="M151 114H167" stroke="#3a1608" stroke-width="4" stroke-linecap="round"/><text x="88" y="108" text-anchor="middle" font-family="Shrikhand,Georgia,serif" font-size="58" fill="#d9531a">?</text></svg>`,
    type: () => `<svg viewBox="0 0 200 150" aria-hidden="true"><rect x="62" y="6" width="76" height="138" rx="14" fill="#2a0f05" stroke="#f7e3b0" stroke-width="4"/><rect x="70" y="20" width="60" height="106" rx="5" fill="#fbeecb"/><rect x="77" y="30" width="46" height="20" rx="4" fill="#fff" stroke="#d9531a" stroke-width="3"/><path d="M83 40H104" stroke="#2a0f05" stroke-width="4" stroke-linecap="round"/><rect x="77" y="58" width="46" height="18" rx="6" fill="#d9531a"/>${[0, 1, 2].map(r => [0, 1, 2, 3].map(c => `<rect x="${77 + c * 12}" y="${84 + r * 12}" width="9" height="9" rx="2" fill="#c9a86a"/>`).join("")).join("")}<circle cx="100" cy="135" r="4" fill="#f7e3b0"/></svg>`,
    match: () => `<svg viewBox="0 0 200 150" aria-hidden="true"><g class="lit"><svg class="bulb" x="0" y="22" width="100" height="116" viewBox="-20 -22 160 178">${bulb("#e8701f", "A").replace(/^<svg[^>]*>|<\/svg>$/g, "")}</svg><svg class="bulb" x="100" y="22" width="100" height="116" viewBox="-20 -22 160 178">${bulb("#1f8a7d", "B").replace(/^<svg[^>]*>|<\/svg>$/g, "")}</svg></g><g transform="translate(100 24)"><circle r="21" fill="#fbeecb" stroke="#3a1608" stroke-width="4"/><path d="M-10 -5H10M-10 6H10" stroke="#d9531a" stroke-width="6" stroke-linecap="round"/></g></svg>`
  };
  return { host, bulb, stage, logo, steps };
})();
