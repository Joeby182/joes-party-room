/* Donkey sprites shared by the Donkey Derby TV page and the phones.
   donkeySVG(colour, number, mood) returns a side-on seaside donkey facing right,
   with a saddle cloth, bridle and straw boater in the team colour.
   mood: "" (happy) or "sad".
   Put the SVG inside an element with class "trotting" to make it trot:
   legs swing, the body bobs, the head nods and the tail swishes.
   Without it the donkey stands, blinks and flicks its tail now and then. */
(function () {
  let n = 0;

  const css = `
.dsv{overflow:visible;display:block}
.dsv .leg,.dsv .head,.dsv .ear,.dsv .tail,.dsv .eye,.dsv .bod{transform-box:fill-box}
.dsv .leg{transform-origin:50% 4%}
.dsv .head{transform-origin:10% 80%}
.dsv .ear{transform-origin:50% 100%}
.dsv .tail{transform-origin:100% 0}
.dsv .eye{transform-origin:50% 50%;animation:dsvBlink 5s infinite}
.dsv .tail{animation:dsvFlick 4.5s infinite}
.dsv .ear.e2{animation:dsvTwitch 6s infinite}
.trotting .dsv .l1,.trotting .dsv .l2{animation:dsvLegA .34s infinite ease-in-out}
.trotting .dsv .l3,.trotting .dsv .l4{animation:dsvLegB .34s infinite ease-in-out}
.trotting .dsv .bod{animation:dsvBob .17s infinite alternate ease-in-out}
.trotting .dsv .head{animation:dsvNod .34s infinite ease-in-out}
.trotting .dsv .tail{animation:dsvSwish .34s infinite ease-in-out}
.trotting .dsv .ear.e1{animation:dsvEar .34s infinite ease-in-out}
.trotting .dsv .ear.e2{animation:dsvEar .34s .08s infinite ease-in-out}
.trotting .dsv .shadow{animation:dsvShadow .17s infinite alternate ease-in-out}
.sadshake .dsv{animation:dsvShake .45s 2}
@keyframes dsvLegA{0%,100%{transform:rotate(28deg)}50%{transform:rotate(-26deg)}}
@keyframes dsvLegB{0%,100%{transform:rotate(-26deg)}50%{transform:rotate(28deg)}}
@keyframes dsvBob{from{transform:translateY(0)}to{transform:translateY(-6px)}}
@keyframes dsvNod{0%,100%{transform:rotate(0)}50%{transform:rotate(-7deg)}}
@keyframes dsvSwish{0%,100%{transform:rotate(-12deg)}50%{transform:rotate(16deg)}}
@keyframes dsvEar{0%,100%{transform:rotate(0)}50%{transform:rotate(-14deg)}}
@keyframes dsvShadow{from{transform:scaleX(1)}to{transform:scaleX(.86)}}
@keyframes dsvBlink{0%,93%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
@keyframes dsvFlick{0%,80%,100%{transform:rotate(0)}85%{transform:rotate(18deg)}90%{transform:rotate(-8deg)}}
@keyframes dsvTwitch{0%,70%,100%{transform:rotate(0)}74%{transform:rotate(-16deg)}78%{transform:rotate(4deg)}}
@keyframes dsvShake{25%{transform:rotate(-6deg)}75%{transform:rotate(5deg)}}
@media (prefers-reduced-motion:reduce){.dsv *{animation:none!important}}
`;
  const st = document.createElement('style');
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  const OUT = '#4a3d36';       // outline
  const HOOF = '#2f2521';

  function leg(cls, x, far) {
    const fill = far ? '#7b6d65' : '#9a8c83';
    return `<g transform="translate(${x} 66)"><g class="leg ${cls}">
      <path d="M-6 0 C-6 12 -5 22 -4.5 34 L4.5 34 C5 22 6 12 6 0 Z" fill="${fill}" stroke="${OUT}" stroke-width="2"/>
      <ellipse cx="0" cy="24" rx="4.2" ry="2.4" fill="${far ? '#6d6058' : '#8a7c74'}"/>
      <path d="M-6 33 h12 l1.5 7 h-15 z" fill="${HOOF}" stroke="${OUT}" stroke-width="1.5" stroke-linejoin="round"/>
    </g></g>`;
  }

  window.donkeySVG = function donkeySVG(col, num, mood = '') {
    const id = 'dk' + (++n);
    const sad = mood === 'sad';
    return `<svg class="dsv" viewBox="0 0 170 124" aria-hidden="true">
  <defs>
    <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9ada4"/><stop offset=".65" stop-color="#9d9087"/><stop offset="1" stop-color="#85776f"/></linearGradient>
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}"/><stop offset="1" stop-color="${col}" stop-opacity=".82"/></linearGradient>
    <radialGradient id="${id}m" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#f6efe9"/><stop offset="1" stop-color="#d9cdc4"/></radialGradient>
  </defs>
  <ellipse class="shadow" cx="76" cy="113" rx="50" ry="6" fill="#000" opacity=".22" style="transform-box:fill-box;transform-origin:50% 50%"/>
  ${leg('l3', 40, true)}${leg('l2', 98, true)}${leg('l1', 52, false)}${leg('l4', 108, false)}
  <g class="bod">
    <g transform="translate(30 52)"><g class="tail">
      <path d="M2 2 C-10 4 -15 16 -13 30" fill="none" stroke="${OUT}" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M2 2 C-10 4 -15 16 -13 30" fill="none" stroke="#8a7c74" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M-13 26 C-20 32 -19 42 -13 44 C-7 42 -6 32 -13 26 Z" fill="#3d322d" stroke="${OUT}" stroke-width="1.5"/>
    </g></g>
    <path d="M28 60 C28 40 48 35 72 35 C98 35 114 40 116 58 C118 78 100 86 72 86 C46 86 28 80 28 60 Z" fill="url(#${id}b)" stroke="${OUT}" stroke-width="2.4"/>
    <ellipse cx="72" cy="77" rx="32" ry="7.5" fill="#cfc4bb" opacity=".9"/>
    <path d="M98 46 C104 30 114 20 126 17 L138 33 C128 38 118 48 112 62 Z" fill="url(#${id}b)" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M99 43 l2 -9 4 5 2 -10 4 5 3 -10 4 4 3 -9 4 3" fill="none" stroke="#3d322d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- saddle cloth -->
    <path d="M48 37 L98 37 L102 71 Q75 77 44 71 Z" fill="url(#${id}s)" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M45.5 68 Q75 74 101 68" fill="none" stroke="#ffd23f" stroke-width="3" stroke-dasharray="1 5" stroke-linecap="round"/>
    <path d="M56 35 Q75 25 92 35 L90 41 Q75 35 58 41 Z" fill="#7a4a24" stroke="#4a2c14" stroke-width="1.6"/>
    <circle cx="74" cy="55" r="10.5" fill="#fff" stroke="#ffd23f" stroke-width="3"/>
    <text x="74" y="60" text-anchor="middle" font-family="Bungee,system-ui,sans-serif" font-size="14" fill="${col}">${num}</text>
    <!-- head -->
    <g class="head">
      <g transform="translate(124 12)"><path class="ear e1" d="M-6 0 C-12 -12 -11 -24 -6 -29 C-1 -24 1 -12 0 0 Z" fill="#7b6d65" stroke="${OUT}" stroke-width="2" ${sad ? 'transform="rotate(-50)"' : ''}/></g>
      <path d="M116 22 C115 7 131 1 142 9 C151 15 155 25 153 34 L136 39 C124 37 116 31 116 22 Z" fill="url(#${id}b)" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/>
      <ellipse cx="150" cy="41" rx="14" ry="11" fill="url(#${id}m)" stroke="${OUT}" stroke-width="2.2"/>
      <ellipse cx="157" cy="38" rx="2" ry="2.8" fill="#4a3d36" transform="rotate(20 157 38)"/>
      <path d="${sad ? 'M143 49 Q149 45 156 48' : 'M142 46 Q149 52 157 47'}" fill="none" stroke="${OUT}" stroke-width="2" stroke-linecap="round"/>
      <circle cx="140" cy="31" r="4" fill="#ff8fa8" opacity=".55"/>
      <g class="eye"><ellipse cx="134" cy="21" rx="5.6" ry="6.6" fill="#fff" stroke="${OUT}" stroke-width="1.6"/>
        <circle cx="135.8" cy="22" r="3.5" fill="#2a211d"/><circle cx="136.9" cy="20.5" r="1.3" fill="#fff"/></g>
      ${sad ? `<path d="M128.3 18 Q134 13.5 139.7 18 L139.7 20.5 Q134 17 128.3 20.5 Z" fill="#9d9087" stroke="${OUT}" stroke-width="1.4"/>` : `<path d="M128.5 13.5 Q134 11 139.5 13.5" fill="none" stroke="${OUT}" stroke-width="1.6" stroke-linecap="round"/>`}
      <!-- bridle -->
      <path d="M123 14 L139 37 M137 32 Q148 30 160 34" fill="none" stroke="${col}" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="138.5" cy="33" r="3.6" fill="#ffd23f" stroke="${OUT}" stroke-width="1.2"/>
      <g transform="translate(131 9)"><path class="ear e2" d="M-6 0 C-11 -13 -9 -26 -3 -31 C2 -26 3 -12 1 0 Z" fill="#9d9087" stroke="${OUT}" stroke-width="2" ${sad ? 'transform="rotate(-62)"' : ''}/>
        <path d="M-3.5 -3 C-7 -12 -6 -21 -3 -25 C0 -21 0 -12 -0.5 -3 Z" fill="#f2b8c0" ${sad ? 'transform="rotate(-62)"' : ''}/></g>
      <!-- straw boater with a team band -->
      <g transform="rotate(-10 128 4) translate(-2 -6)">
        <ellipse cx="130" cy="12" rx="15" ry="4" fill="#f3d27a" stroke="#a8812a" stroke-width="1.6"/>
        <path d="M121 11.5 L122 2 Q130 -1 138 2 L139 11.5 Q130 13.5 121 11.5 Z" fill="#f7dd92" stroke="#a8812a" stroke-width="1.6"/>
        <path d="M121.6 7 Q130 9 138.4 7 L138.7 10.5 Q130 12.5 121.3 10.5 Z" fill="${col}"/>
      </g>
    </g>
  </g>
</svg>`;
  };
})();
