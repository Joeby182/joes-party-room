/* Donkey drawing shared by the Donkey Derby TV page and the phones. */
window.donkeySVG = function donkeySVG(col, num, mood = "") {
  // Side-view seaside donkey facing right. Saddle cloth, bridle and pompom take the team colour.
  return `<svg viewBox="0 0 140 110" aria-hidden="true">
    <g class="legB"><rect x="34" y="66" width="9" height="34" rx="4" fill="#7d7068"/><rect x="33" y="96" width="11" height="7" rx="2" fill="#3b302b"/></g>
    <g class="legA"><rect x="86" y="66" width="9" height="34" rx="4" fill="#7d7068"/><rect x="85" y="96" width="11" height="7" rx="2" fill="#3b302b"/></g>
    <path d="M24 52 C10 52 6 66 12 76" stroke="#6d625b" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="12" cy="78" r="5" fill="#3b302b"/>
    <ellipse cx="62" cy="56" rx="42" ry="22" fill="#9c9088"/>
    <ellipse cx="64" cy="66" rx="30" ry="10" fill="#b9aea6"/>
    <g class="legA"><rect x="44" y="66" width="9" height="34" rx="4" fill="#9c9088"/><rect x="43" y="96" width="11" height="7" rx="2" fill="#3b302b"/></g>
    <g class="legB"><rect x="78" y="66" width="9" height="34" rx="4" fill="#9c9088"/><rect x="77" y="96" width="11" height="7" rx="2" fill="#3b302b"/></g>
    <path d="M88 44 C96 30 104 22 112 20 L122 36 C114 40 104 50 100 60 Z" fill="#9c9088"/>
    <path d="M92 40 C98 30 104 24 110 22" stroke="#4a3f39" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="2 4"/>
    <path d="M104 18 L100 -2 C99 -6 104 -7 106 -3 L113 16 Z" fill="#8a7e76"/><path d="M104 14 L102 2 L108 13Z" fill="#e7c9c2"/>
    <path d="M113 17 L116 -4 C117 -8 122 -7 121 -3 L119 19 Z" fill="#9c9088"/><path d="M115 14 L117 0 L119 15Z" fill="#e7c9c2"/>
    <ellipse cx="118" cy="30" rx="14" ry="12" fill="#9c9088"/>
    <ellipse cx="128" cy="40" rx="11" ry="9" fill="#e9e2dc"/>
    <circle cx="132" cy="39" r="1.6" fill="#3b302b"/>
    <path d="M124 45 Q128 48 133 46" stroke="#3b302b" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <circle cx="117" cy="27" r="3.4" fill="#2a211d"/><circle cx="118.2" cy="25.8" r="1.1" fill="#fff"/>
    ${mood === "sad" ? '<path d="M112 21 L121 23" stroke="#2a211d" stroke-width="1.6"/>' : '<path d="M113 21 Q117 19 121 21" stroke="#2a211d" stroke-width="1.4" fill="none"/>'}
    <path d="M106 26 L130 33 M108 36 L122 44" stroke="${col}" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="111" cy="14" r="6" fill="${col}" stroke="#fff" stroke-width="1.5"/>
    <path d="M40 36 L88 36 L92 66 L36 66 Z" fill="${col}" stroke="#fff" stroke-width="2.5"/>
    <path d="M36 62 L92 62" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"/>
    <rect x="50" y="30" width="30" height="10" rx="5" fill="#5a3b20"/>
    <circle cx="64" cy="50" r="9" fill="#fff"/><text x="64" y="54.5" text-anchor="middle" font-family="Bungee,system-ui" font-size="13" fill="${col}">${num}</text>
  </svg>`;
};
