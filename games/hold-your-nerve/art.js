/* Drawings for Hold Your Nerve, used by the TV page and the phones. All SVG, no image files.
     NerveArt.butler()          the quizmaster. Set data-mood on the svg: calm | sly | sour | wow
     NerveArt.pawn(col, letter) a player's playing piece
     NerveArt.vault()           the bank. Class "open" on the svg swings the door
     NerveArt.stage()           theatre backdrop; NerveArt.column() the brass pillar at each side
     NerveArt.coins(n)          a pile of coins; NerveArt.logo() the title */
window.NerveArt = (function () {
  let n = 0;
  const brass = (id, x2 = 1, y2 = 0) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="#8a5a18"/><stop offset=".28" stop-color="#ffe9ae"/><stop offset=".55" stop-color="#dba545"/><stop offset="1" stop-color="#7d4f14"/></linearGradient>`;

  function butler() {
    const k = "bt" + (++n);
    return `<svg class="butler" data-mood="calm" viewBox="0 0 320 380" aria-hidden="true"><defs>
      <linearGradient id="${k}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f7d3b4"/><stop offset=".55" stop-color="#eebd99"/><stop offset="1" stop-color="#c98c68"/></linearGradient>
      <linearGradient id="${k}c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2c3350"/><stop offset=".5" stop-color="#151a30"/><stop offset="1" stop-color="#090c1a"/></linearGradient>
      <linearGradient id="${k}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b557c"/><stop offset="1" stop-color="#1a2040"/></linearGradient>
      <linearGradient id="${k}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b6280"/><stop offset=".45" stop-color="#262c45"/><stop offset="1" stop-color="#121628"/></linearGradient>
      <linearGradient id="${k}w" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fffdf5"/><stop offset="1" stop-color="#d9d3c4"/></linearGradient>
      ${brass(k + "b")}
      <clipPath id="${k}e1"><ellipse cx="127" cy="152" rx="14" ry="9.5"/></clipPath><clipPath id="${k}e2"><ellipse cx="187" cy="152" rx="14" ry="9.5"/></clipPath></defs>
      <!-- coat -->
      <path d="M8 380C10 306 44 280 112 262L160 292 208 262C276 280 310 306 312 380Z" fill="url(#${k}c)"/>
      <path d="M8 380C10 306 44 280 112 262L118 268C58 288 30 316 26 380Z" fill="#fff" opacity=".09"/>
      <!-- shirt, waistcoat -->
      <path d="M116 258L160 380 204 258 160 246Z" fill="url(#${k}w)"/>
      <path d="M124 318L160 366 196 318 204 380H116Z" fill="#efe6d0"/><path d="M160 366V380M124 318L160 366 196 318" stroke="#bfb393" stroke-width="2" fill="none"/>
      <circle cx="160" cy="312" r="3.6" fill="url(#${k}b)"/><circle cx="160" cy="334" r="3.6" fill="url(#${k}b)"/>
      <!-- lapels -->
      <path d="M112 260L88 300 108 308 100 322 146 380H120L70 318 92 270Z" fill="url(#${k}l)"/><path d="M208 260L232 300 212 308 220 322 174 380H200L250 318 228 270Z" fill="#1b2142"/>
      <path d="M112 260L88 300 108 308 100 322 146 380M208 260L232 300 212 308 220 322 174 380" fill="none" stroke="#6d78a6" stroke-opacity=".55" stroke-width="1.6"/>
      <!-- pocket square -->
      <path d="M232 340L240 322 247 334 256 320 262 340Z" fill="#c4213a"/><path d="M228 340H266" stroke="#07091a" stroke-width="3"/>
      <!-- neck and collar -->
      <path d="M130 218H188V262L160 282 130 262Z" fill="#c98c68"/><path d="M130 224Q160 252 188 224V236Q160 262 130 236Z" fill="#8e5a3d" opacity=".5"/>
      <path d="M126 238L160 270 144 284 116 256Z" fill="#fffdf5"/><path d="M194 238L160 270 176 284 204 256Z" fill="#e4decf"/>
      <!-- bow tie -->
      <path d="M160 274L124 258Q118 275 124 294Z" fill="#fffef8" stroke="#c8c0aa" stroke-width="1.5"/><path d="M160 274L196 258Q202 275 196 294Z" fill="#ece6d6" stroke="#b9b098" stroke-width="1.5"/><rect x="151" y="265" width="18" height="19" rx="5" fill="#fffdf5" stroke="#bfb69e" stroke-width="1.5"/>
      <g class="b-head">
      <!-- ears -->
      <path d="M90 146C74 140 74 176 92 184Z" fill="#eebd99"/><path d="M228 146C246 140 246 176 226 184Z" fill="#b97a57"/>
      <!-- face: long, with a strong chin -->
      <path d="M90 118C88 66 118 46 160 46C202 46 230 68 228 118L225 182C222 212 196 242 176 246H146C124 242 96 212 93 182Z" fill="url(#${k}s)"/>
      <path d="M176 48C212 54 230 78 228 118L225 182C222 212 196 242 176 246H166C196 220 206 190 204 150C203 112 196 78 176 48Z" fill="#a8683f" opacity=".28"/>
      <!-- cheekbones, chin -->
      <path d="M100 184Q112 206 126 212" stroke="#b97a57" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/><path d="M218 184Q208 206 194 212" stroke="#8e5a3d" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/>
      <path d="M152 236Q160 231 168 236" stroke="#a8683f" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <!-- hair: slicked back, side parting, silver at the temples -->
      <path d="M86 140C74 70 104 26 166 26C222 26 246 66 233 140L226 118C224 96 214 82 200 76C168 84 136 78 126 62C110 72 96 92 94 118Z" fill="url(#${k}h)"/>
      <path d="M126 62C140 44 176 36 214 58M130 66C156 54 190 52 222 76M116 50C100 62 92 80 90 104" stroke="#8b94b8" stroke-opacity=".5" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M86 140C83 122 84 106 89 92L98 104C94 112 94 120 95 140ZM233 140C236 122 235 106 231 92L221 100C225 112 225 124 225 140Z" fill="#b9bfd2"/>
      <!-- eyes -->
      <g><ellipse cx="127" cy="152" rx="14" ry="9.5" fill="#fffaf0"/><ellipse cx="187" cy="152" rx="14" ry="9.5" fill="#f3e6d4"/>
        <g class="b-look"><circle cx="129" cy="153" r="6.2" fill="#3d5a80"/><circle cx="189" cy="153" r="6.2" fill="#34507a"/><circle cx="129" cy="153" r="3" fill="#0b0f1f"/><circle cx="189" cy="153" r="3" fill="#0b0f1f"/><circle cx="131.5" cy="150.5" r="1.5" fill="#fff"/><circle cx="191.5" cy="150.5" r="1.5" fill="#fff"/></g>
        <g clip-path="url(#${k}e1)"><rect class="b-lid" x="110" y="130" width="34" height="19" fill="#dda780"/></g><g clip-path="url(#${k}e2)"><rect class="b-lid" x="170" y="130" width="34" height="19" fill="#c98f69"/></g>
        <path class="b-crease" d="M112 150Q127 138 142 150M172 150Q187 138 202 150" stroke="#7d4d32" stroke-width="2.6" fill="none" stroke-linecap="round"/>
        <path d="M117 166Q127 171 138 166M177 166Q187 171 198 166" stroke="#a8683f" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".7"/></g>
      <!-- brows -->
      <path class="b-brow l" d="M106 134Q124 122 145 131L144 137Q124 130 108 140Z" fill="#2a3049"/><path class="b-brow r" d="M210 134Q194 122 171 131L172 137Q194 130 208 140Z" fill="#1d2238"/>
      <!-- nose -->
      <path d="M160 142C158 164 150 180 147 190C147 199 156 199 160 201C166 200 175 199 174 190" fill="#eebd99" fill-opacity=".6"/><path d="M160 140C166 160 172 176 175 189C176 198 166 200 160 201C163 180 163 160 160 140Z" fill="#a8683f" opacity=".45"/>
      <path d="M147 190C146 199 155 200 160 201C166 200 176 199 175 189" stroke="#8e5a3d" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <!-- moustache -->
      <path d="M160 204C150 203 136 207 124 216C138 216 152 214 160 210C168 214 182 216 196 216C184 207 170 203 160 204Z" fill="#262c45"/>
      <!-- mouths -->
      <g class="b-mouth"><path class="m calm" d="M144 223Q160 220 176 223" stroke="#7c3b32" stroke-width="3.2" fill="none" stroke-linecap="round"/><path class="m sly" d="M144 224Q164 226 180 217" stroke="#7c3b32" stroke-width="3.2" fill="none" stroke-linecap="round"/><path class="m sour" d="M143 227Q160 216 177 227" stroke="#7c3b32" stroke-width="3.4" fill="none" stroke-linecap="round"/><ellipse class="m wow" cx="160" cy="225" rx="7" ry="6.5" fill="#5b211e"/><ellipse class="m talk" cx="160" cy="224" rx="10" ry="5" fill="#5b211e"/></g>
      <!-- monocle -->
      <g class="b-mono"><circle cx="187" cy="152" r="21" fill="#dff1ff" fill-opacity=".16" stroke="url(#${k}b)" stroke-width="4"/><path d="M174 145Q179 137 188 136" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".85"/><path d="M207 160C226 196 214 236 226 276C230 292 236 300 240 318" stroke="url(#${k}b)" stroke-width="2.2" fill="none" stroke-dasharray="4 2.5"/></g>
      </g></svg>`;
  }

  function pawn(col, letter) {
    const k = "pw" + (++n);
    return `<svg class="pawn" viewBox="0 0 100 140" aria-hidden="true"><defs>
      <linearGradient id="${k}a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".3" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>
      <radialGradient id="${k}r" cx=".34" cy=".28" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".28" stop-color="#fff" stop-opacity=".18"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>${brass(k + "b")}</defs>
      <g><path d="M36 58C38 82 30 96 20 112H80C70 96 62 82 64 58Z" fill="${col}"/><path d="M36 58C38 82 30 96 20 112H80C70 96 62 82 64 58Z" fill="url(#${k}a)"/>
      <path d="M16 112H84C90 112 92 118 92 124C92 134 74 138 50 138S8 134 8 124C8 118 10 112 16 112Z" fill="${col}"/><path d="M16 112H84C90 112 92 118 92 124C92 134 74 138 50 138S8 134 8 124C8 118 10 112 16 112Z" fill="url(#${k}a)"/>
      <rect x="15" y="108" width="70" height="7" rx="3.5" fill="url(#${k}b)"/>
      <ellipse cx="50" cy="57" rx="24" ry="6.5" fill="url(#${k}b)"/>
      <circle cx="50" cy="31" r="27" fill="${col}"/><circle cx="50" cy="31" r="27" fill="url(#${k}r)"/>
      ${letter ? `<text x="50" y="42" text-anchor="middle" font-family="Jost,Fredoka,system-ui,sans-serif" font-weight="700" font-size="31" fill="#fff" stroke="#000" stroke-opacity=".35" stroke-width="3.5" paint-order="stroke">${letter}</text>` : ""}</g></svg>`;
  }

  function vault() {
    const k = "vt" + (++n), a = i => i * Math.PI / 180;
    return `<svg class="vault" viewBox="0 0 240 240" aria-hidden="true"><defs>${brass(k + "b", 1, 1)}
      <linearGradient id="${k}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3e8f2"/><stop offset=".35" stop-color="#8c97b2"/><stop offset=".6" stop-color="#59637f"/><stop offset="1" stop-color="#2a3150"/></linearGradient>
      <radialGradient id="${k}g"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#f1b94a"/><stop offset="1" stop-color="#7a4a10"/></radialGradient></defs>
      <circle cx="120" cy="120" r="116" fill="#0a0f22"/><circle cx="120" cy="120" r="110" fill="none" stroke="url(#${k}b)" stroke-width="10"/>
      ${Array.from({ length: 16 }, (_, i) => `<circle cx="${(120 + 110 * Math.cos(a(i * 22.5))).toFixed(1)}" cy="${(120 + 110 * Math.sin(a(i * 22.5))).toFixed(1)}" r="3.2" fill="#5d3a0c"/>`).join("")}
      <circle cx="120" cy="120" r="98" fill="url(#${k}g)"/>
      <g fill="#ffe9ae" stroke="#8a5a18" stroke-width="2">${[[70, 180], [104, 184], [138, 184], [170, 178], [86, 166], [120, 168], [154, 166], [104, 150], [138, 150], [120, 133]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="19" ry="8"/>`).join("")}</g>
      <g class="v-door"><circle cx="120" cy="120" r="97" fill="url(#${k}m)"/><circle cx="120" cy="120" r="84" fill="none" stroke="#1d2440" stroke-opacity=".6" stroke-width="3"/><circle cx="120" cy="120" r="80" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>
        ${Array.from({ length: 8 }, (_, i) => `<rect x="112" y="27" width="16" height="22" rx="4" fill="url(#${k}b)" stroke="#5d3a0c" stroke-width="1.5" transform="rotate(${i * 45} 120 120)"/>`).join("")}
        <circle cx="120" cy="120" r="56" fill="#2a3150" stroke="url(#${k}b)" stroke-width="5"/>
        <g class="v-wheel">${Array.from({ length: 3 }, (_, i) => `<rect x="114" y="56" width="12" height="128" rx="6" fill="url(#${k}b)" stroke="#5d3a0c" stroke-width="1.5" transform="rotate(${i * 60} 120 120)"/>`).join("")}<circle cx="120" cy="120" r="41" fill="none" stroke="url(#${k}b)" stroke-width="9"/><circle cx="120" cy="120" r="16" fill="url(#${k}b)" stroke="#5d3a0c" stroke-width="2"/></g></g></svg>`;
  }

  // The staircase: what "keep going" looks like.
  function stairs() {
    const k = "st" + (++n);
    return `<svg class="stairs" viewBox="0 0 240 240" aria-hidden="true"><defs>${brass(k + "b")}<linearGradient id="${k}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ef5067"/><stop offset="1" stop-color="#7e0f23"/></linearGradient>
      <radialGradient id="${k}g"><stop offset="0" stop-color="#fff0bd" stop-opacity=".95"/><stop offset="1" stop-color="#fff0bd" stop-opacity="0"/></radialGradient></defs>
      <circle cx="188" cy="58" r="58" fill="url(#${k}g)"/>
      ${[0, 1, 2, 3, 4].map(i => `<rect x="${12 + i * 44}" y="${196 - i * 32}" width="44" height="${36 + i * 32}" fill="#0f1732"/><rect x="${20 + i * 44}" y="${196 - i * 32}" width="36" height="${36 + i * 32}" fill="url(#${k}r)"/><rect x="${10 + i * 44}" y="${190 - i * 32}" width="48" height="9" rx="2" fill="url(#${k}b)"/>`).join("")}
      <path d="M188 14l8.5 20.5 22 1.7-16.8 14.4 5.2 21.500L188 60.5 169.1 72.100l5.2-21.500L157.5 36.200l22-1.700z" fill="url(#${k}b)" stroke="#fff3c4" stroke-width="1.5"/></svg>`;
  }

  function coins(h = 4) {
    const k = "cn" + (++n);
    return `<svg class="coins" viewBox="0 0 60 ${22 + h * 7}" aria-hidden="true"><defs>${brass(k)}</defs>${Array.from({ length: h }, (_, i) => { const y = 11 + (h - 1 - i) * 7 + 0; const yy = 11 + (h - i) * 7; return `<path d="M4 ${yy - 7}v7a26 9 0 0 0 52 0v-7z" fill="url(#${k})" stroke="#6b430f" stroke-width="1.2"/><ellipse cx="30" cy="${y}" rx="26" ry="9" fill="#ffdf8e" stroke="#6b430f" stroke-width="1.2"/>`; }).join("")}<ellipse cx="30" cy="11" rx="17" ry="5" fill="none" stroke="#b67c22" stroke-width="1.8"/></svg>`;
  }

  // Theatre backdrop: sunburst, drapes and a polished floor.
  function stage() {
    const rays = Array.from({ length: 28 }, (_, i) => { const a = Math.PI + i * Math.PI / 28, b = a + Math.PI / 56, p = t => `${(800 + 1500 * Math.cos(t)).toFixed(0)} ${(760 + 1500 * Math.sin(t)).toFixed(0)}`; return `<path d="M800 760L${p(a)} ${p(b)}Z"/>`; }).join("");
    return `<svg class="backdrop" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>
      <radialGradient id="sgA" cx=".5" cy=".74" r=".78"><stop offset="0" stop-color="#2f4b93"/><stop offset=".38" stop-color="#1a2a5e"/><stop offset="1" stop-color="#080d20"/></radialGradient>
      <radialGradient id="sgB" cx="800" cy="760" r="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffdf96" stop-opacity=".34"/><stop offset=".6" stop-color="#e0ac50" stop-opacity=".12"/><stop offset="1" stop-color="#e0ac50" stop-opacity=".03"/></radialGradient>
      <linearGradient id="sgF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2030"/><stop offset=".35" stop-color="#1d1226"/><stop offset="1" stop-color="#0a0815"/></linearGradient>
      <radialGradient id="sgS" cx=".5" cy="0" r=".7"><stop offset="0" stop-color="#ffdca0" stop-opacity=".5"/><stop offset="1" stop-color="#ffdca0" stop-opacity="0"/></radialGradient>
      <linearGradient id="sgL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e0ac50" stop-opacity="0"/><stop offset=".5" stop-color="#ffe9ae"/><stop offset="1" stop-color="#e0ac50" stop-opacity="0"/></linearGradient></defs>
      <rect width="1600" height="1000" fill="url(#sgA)"/><g fill="url(#sgB)">${rays}</g>
      <g fill="none" stroke="#f0c36a" stroke-width="2.5" opacity=".3">${[250, 268, 430, 448, 640, 658].map(r => `<path d="M${800 - r} 760A${r} ${r} 0 0 1 ${800 + r} 760"/>`).join("")}</g>
      <rect y="760" width="1600" height="240" fill="url(#sgF)"/><rect y="760" width="1600" height="240" fill="url(#sgS)"/><rect y="757" width="1600" height="5" fill="url(#sgL)"/>
      <g stroke="#ffdca0" stroke-opacity=".09" stroke-width="2">${Array.from({ length: 15 }, (_, i) => `<path d="M${800 + (i - 7) * 95} 762L${800 + (i - 7) * 260} 1000"/>`).join("")}</g></svg>`;
  }

  function column() {
    const k = "cl" + (++n);
    return `<svg class="column" viewBox="0 0 60 1000" preserveAspectRatio="none" aria-hidden="true"><defs>${brass(k + "b")}<linearGradient id="${k}n" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0a0f22"/><stop offset=".5" stop-color="#22305f"/><stop offset="1" stop-color="#080c1c"/></linearGradient></defs>
      <rect width="60" height="1000" fill="url(#${k}n)"/>${[7, 20, 33, 46].map(x => `<rect x="${x}" y="66" width="7" height="868" fill="url(#${k}b)" opacity="${x === 7 || x === 46 ? .95 : .55}"/>`).join("")}
      <rect width="60" height="20" fill="url(#${k}b)"/><rect y="26" width="60" height="12" fill="url(#${k}b)"/><rect y="44" width="60" height="22" fill="url(#${k}b)"/><rect y="934" width="60" height="22" fill="url(#${k}b)"/><rect y="962" width="60" height="38" fill="url(#${k}b)"/></svg>`;
  }

  const logo = () => `<div class="hynlogo" role="img" aria-label="Hold Your Nerve"><span>Hold Your</span><b>Nerve</b><svg viewBox="0 0 400 34" aria-hidden="true"><path d="M0 17H128L138 17 147 4 160 31 172 8 180 17H400" fill="none" stroke="#ff5b72" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round" class="pulse"/></svg></div>`;
  const css = `.butler .m{display:none}.butler[data-mood=calm] .m.calm,.butler[data-mood=sly] .m.sly,.butler[data-mood=sour] .m.sour,.butler[data-mood=wow] .m.wow{display:block}
.butler .b-brow,.butler .b-lid,.butler .b-look,.butler .b-head{transition:transform .28s cubic-bezier(.3,1.5,.6,1)}.butler .b-brow{transform-box:fill-box;transform-origin:center}
.butler[data-mood=calm] .b-brow.l{transform:rotate(3deg)}
.butler[data-mood=sly] .b-brow.r{transform:translateY(-12px) rotate(9deg)}.butler[data-mood=sly] .b-brow.l{transform:translateY(3px) rotate(5deg)}.butler[data-mood=sly] .b-look{transform:translateX(-4px)}.butler[data-mood=sly] .b-head{transform:rotate(-2deg)}
.butler[data-mood=sour] .b-brow.l{transform:translateY(5px) rotate(15deg)}.butler[data-mood=sour] .b-brow.r{transform:translateY(5px) rotate(-15deg)}.butler[data-mood=sour] .b-lid{transform:translateY(2.500px)}.butler[data-mood=sour] .b-head{transform:translateY(4px)}
.butler[data-mood=wow] .b-brow{transform:translateY(-13px)}.butler[data-mood=wow] .b-lid{transform:translateY(-12px)}.butler[data-mood=wow] .b-crease{transform:translateY(-3px)}.butler[data-mood=wow] .b-mono{transform:translateY(5px) rotate(3deg);transform-origin:187px 152px}
.butler .b-head{transform-origin:160px 240px}
.butler.talking .m{display:none!important}.butler.talking .m.talk{display:block!important;transform-box:fill-box;transform-origin:center;animation:b-talk .26s infinite alternate}
@keyframes b-talk{from{transform:scale(.7,.35)}to{transform:scale(1.05,1.15)}}
.vault .v-door{transform-origin:24px 120px;transition:transform .7s cubic-bezier(.5,0,.2,1)}.vault .v-wheel{transform-origin:120px 120px;transition:transform .5s ease-in-out}
.vault.open .v-wheel{transform:rotate(170deg)}.vault.open .v-door{transform:scaleX(.12);transition-delay:.45s}
.hynlogo{display:inline-block;text-align:center;font-family:Limelight,Georgia,serif;line-height:.86;color:#ffe2a0;font-size:1em}
.hynlogo span{display:block;font-size:.46em;letter-spacing:.13em;color:#f6ecd6;margin-bottom:.12em}
.hynlogo b{display:block;font-weight:400;letter-spacing:.02em;text-transform:uppercase;background:linear-gradient(180deg,#fff6d5 8%,#f3c666 48%,#a9701f 56%,#f7d584 92%);-webkit-background-clip:text;background-clip:text;color:transparent}
.hynlogo svg{display:block;width:0;min-width:100%;height:auto;margin-top:.1em}`;
  const st = document.createElement("style"); st.textContent = css; (document.head || document.documentElement).appendChild(st);
  return { butler, pawn, vault, stairs, coins, stage, column, logo };
})();
