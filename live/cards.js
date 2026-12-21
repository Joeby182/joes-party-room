/* Playing card faces, drawn for this site and shared by the card games (TV and phones).
 *   PartyCards.face("Q", "♥") returns an <svg> that fills its card. The corner numbers are extra
 *   large so they can be read from the sofa. Without a suit it draws just the number.
 */
(function () {
  "use strict";
  const PIP = { // 20 x 20, centred on 0,0
    "♥": "M0 8.6C-9.4 1.6-9.2-3-8.7-4.7-7.6-8.6-2-9.2 0-4.6 2-9.2 7.6-8.6 8.7-4.7 9.2-3 9.4 1.6 0 8.6Z",
    "♦": "M0-9.6C2-5.6 4.6-2.4 7.4 0 4.6 2.4 2 5.6 0 9.6-2 5.6-4.6 2.4-7.4 0-4.6-2.4-2-5.6 0-9.6Z",
    "♠": "M0-9.4C3-4.6 9-2 9 2.6 9 6.6 3.6 7.6 1.2 4.2 1.4 6.4 2.2 8 3.8 9.2H-3.8C-2.2 8-1.4 6.4-1.2 4.2-3.6 7.6-9 6.6-9 2.6-9-2-3-4.6 0-9.4Z",
    "♣": "M0-9.2A4.4 4.4 0 0 1 3.5-2.2 4.4 4.4 0 1 1 1.3 4.3C1.5 6.6 2.3 8.2 3.9 9.2H-3.9C-2.3 8.2-1.5 6.6-1.3 4.3A4.4 4.4 0 1 1-3.5-2.2 4.4 4.4 0 0 1 0-9.2Z"
  };
  const L = 39, C = 50, R = 61; // pip columns
  const SPOTS = {
    2: [[C, 30], [C, 110]], 3: [[C, 30], [C, 70], [C, 110]], 4: [[L, 30], [R, 30], [L, 110], [R, 110]],
    5: [[L, 30], [R, 30], [C, 70], [L, 110], [R, 110]], 6: [[L, 30], [R, 30], [L, 70], [R, 70], [L, 110], [R, 110]],
    7: [[L, 30], [R, 30], [C, 50], [L, 70], [R, 70], [L, 110], [R, 110]],
    8: [[L, 30], [R, 30], [C, 50], [L, 70], [R, 70], [C, 90], [L, 110], [R, 110]],
    9: [[L, 28], [R, 28], [L, 56], [R, 56], [C, 70], [L, 84], [R, 84], [L, 112], [R, 112]],
    10: [[L, 28], [R, 28], [C, 42], [L, 56], [R, 56], [L, 84], [R, 84], [C, 98], [L, 112], [R, 112]]
  };
  const GOLD = "#e3b64c", DARK = "#1c1a22", SKIN = "#f4d3b0", CREAM = "#fdf3d6";
  const pip = (s, x, y, k, col, flip) => `<path d="${PIP[s]}" fill="${col}" transform="translate(${x} ${y}) scale(${flip ? -k : k})"/>`;

  // Half a court figure, looking out from the top of the frame; the card shows it twice.
  function half(r, s, col) {
    const red = col !== DARK, robe = red ? "#c21d2f" : "#23407a", trim = red ? "#23407a" : "#c21d2f";
    const hair = r === "K" ? "#8d8f98" : r === "Q" ? "#7a3f1d" : "#d59a3a";
    const face = `<path d="M43 36h14v12c0 5-3.500 8.500-7 8.500S43 53 43 48Z" fill="${SKIN}" stroke="${DARK}" stroke-width=".7"/>
      <path d="M45.300 42.600h3M51.700 42.600h3" stroke="${DARK}" stroke-width="1.100" stroke-linecap="round"/><circle cx="46.900" cy="44.600" r=".95" fill="${DARK}"/><circle cx="53.100" cy="44.600" r=".95" fill="${DARK}"/>
      <path d="M50 45v3.400h-1.200" fill="none" stroke="${DARK}" stroke-width=".6"/><path d="M48 51.300q2 1.300 4 0" fill="none" stroke="#b3263a" stroke-width="1.100" stroke-linecap="round"/>`;
    const body = `<path d="M27 72V66C29 60 38 57.500 44 56L50 62 56 56C62 57.500 71 60 73 66V72Z" fill="${robe}" stroke="${DARK}" stroke-width=".8"/>
      <path d="M44 56 50 72 56 56 50 61Z" fill="${CREAM}" stroke="${DARK}" stroke-width=".6"/>
      <path d="M33 61.500 39 72M67 61.500 61 72" stroke="${GOLD}" stroke-width="2.600"/><path d="M33 61.500 39 72M67 61.500 61 72" stroke="${trim}" stroke-width=".9" stroke-dasharray="1.400 1.400"/>
      <circle cx="50" cy="66" r="2" fill="${GOLD}" stroke="${DARK}" stroke-width=".5"/>`;
    if (r === "K") return `<path d="M41 36c-2 6-2 12 0 16h18c2-4 2-10 0-16Z" fill="${hair}" stroke="${DARK}" stroke-width=".7"/>${body}${face}
      <path d="M43 48.500c2.500 1 4.500.500 7 .200 2.500.300 4.500.800 7-.200 .500 7-3 12.500-7 13.500-4-1-7.500-6.500-7-13.500Z" fill="${hair}" stroke="${DARK}" stroke-width=".7"/><path d="M48 52q2 1.200 4 0" fill="none" stroke="#b3263a" stroke-width="1.200" stroke-linecap="round"/>
      <path d="M40 37 38 23 44.500 29 50 19 55.500 29 62 23 60 37Z" fill="${GOLD}" stroke="${DARK}" stroke-width=".8" stroke-linejoin="round"/><path d="M40 33.500h20" stroke="${trim}" stroke-width="2"/><circle cx="50" cy="19" r="1.900" fill="${trim}"/><circle cx="38" cy="23" r="1.400" fill="${trim}"/><circle cx="62" cy="23" r="1.400" fill="${trim}"/>
      <path d="M69 26V71" stroke="${GOLD}" stroke-width="2"/><path d="M69 20v9M65 24h8" stroke="${GOLD}" stroke-width="2.400" stroke-linecap="round"/>`;
    if (r === "Q") return `<path d="M42 33c-6 6-6 20-3 27l7-2h8l7 2c3-7 3-21-3-27Z" fill="${hair}" stroke="${DARK}" stroke-width=".7"/>${body}${face}
      <path d="M42.500 41c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500l.500-6H42Z" fill="${hair}"/><circle cx="50" cy="59.500" r="1.200" fill="${trim}"/><path d="M44.500 57q5.500 4 11 0" fill="none" stroke="${GOLD}" stroke-width="1.200"/>
      <path d="M41 35.500 40 26 45 30.500 50 23.500 55 30.500 60 26 59 35.500Z" fill="${GOLD}" stroke="${DARK}" stroke-width=".8" stroke-linejoin="round"/><circle cx="50" cy="23" r="1.700" fill="${trim}"/><circle cx="40" cy="25.500" r="1.200" fill="${trim}"/><circle cx="60" cy="25.500" r="1.200" fill="${trim}"/>
      <path d="M68 46V68" stroke="#2f7d46" stroke-width="1.600"/><path d="M68 56q4-1 4.500-4.500-4 .300-4.500 4.500" fill="#2f7d46"/>${[0, 72, 144, 216, 288].map(a => `<circle cx="68" cy="37.500" r="3" fill="${trim}" stroke="${DARK}" stroke-width=".4" transform="rotate(${a} 68 41)"/>`).join("")}<circle cx="68" cy="41" r="2.300" fill="${GOLD}"/>`;
    return `<path d="M41.500 36c-3 7-2.500 14 .500 17l3-1h10l3 1c3-3 3.500-10 .500-17Z" fill="${hair}" stroke="${DARK}" stroke-width=".7"/>${body}${face}
      <path d="M39 37c0-9 6-12 13-11.500 6 .500 9.500 4.500 9 11.500Z" fill="${trim}" stroke="${DARK}" stroke-width=".8"/><path d="M38.500 35h23v3.600h-23Z" fill="${GOLD}" stroke="${DARK}" stroke-width=".7"/>
      <path d="M57 28c3-8 9-9 13-6-3 1-6 3-9 9Z" fill="${CREAM}" stroke="${DARK}" stroke-width=".7"/>
      <path d="M31 24V71" stroke="#8a5a2b" stroke-width="2"/><path d="M31 16 35 25 31 29 27.500 25Z" fill="#cfd4dc" stroke="${DARK}" stroke-width=".7"/>`;
  }
  let n = 0;
  function face(rank, suit) {
    const r = String(rank), red = suit === "♥" || suit === "♦", col = red ? "#c21d2f" : DARK;
    if (!PIP[suit]) return `<svg class="cface" viewBox="0 0 100 140" aria-hidden="true"><text x="50" y="91" text-anchor="middle" font-size="62" font-weight="800" fill="${DARK}">${r}</text></svg>`;
    const w = r === "10", corner = `<text x="${w ? 14.500 : 13.500}" y="25" text-anchor="middle" font-size="${w ? 21 : 25}" font-weight="800" fill="${col}"${w ? ' textLength="21" lengthAdjust="spacingAndGlyphs"' : ""}>${r}</text>${pip(suit, 13.500, 36.500, .72, col)}`;
    let mid;
    if (r === "A") mid = `<circle cx="50" cy="70" r="29" fill="none" stroke="${GOLD}" stroke-width="1"/><circle cx="50" cy="70" r="32" fill="none" stroke="${GOLD}" stroke-width=".5" stroke-dasharray="1 2"/>${pip(suit, 50, 70, 2.300, col)}`;
    else if (SPOTS[r]) mid = SPOTS[r].map(([x, y]) => pip(suit, x, y, +r > 8 ? .84 : 1.020, col, y > 70)).join("");
    else {
      const id = "cc" + (++n), h = `<g clip-path="url(#${id})">${half(r, suit, col)}</g>`;
      mid = `<clipPath id="${id}"><path d="M26.500 13h47v57h-47Z"/></clipPath><rect x="26" y="12.500" width="48" height="115" rx="2.500" fill="${CREAM}" stroke="${GOLD}" stroke-width="1.200"/>${h}<g transform="rotate(180 50 70)">${h}</g><path d="M26.500 70h47" stroke="${GOLD}" stroke-width="1.600"/>`;
    }
    return `<svg class="cface" viewBox="0 0 100 140" aria-hidden="true">${mid}${corner}<g transform="rotate(180 50 70)">${corner}</g></svg>`;
  }
  // The back: a gold lattice with a medallion.
  const back = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140" preserveAspectRatio="none"><defs><pattern id="p" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 0 10 10M10 0 0 10" stroke="#e6c36a" stroke-opacity=".5" stroke-width=".9"/><circle cx="5" cy="5" r="1.300" fill="#e6c36a" fill-opacity=".8"/></pattern><radialGradient id="g"><stop offset="0" stop-color="#a51f33"/><stop offset="1" stop-color="#6a0f1e"/></radialGradient></defs><rect width="100" height="140" fill="url(#g)"/><rect width="100" height="140" fill="url(#p)"/><rect x="5" y="5" width="90" height="130" rx="5" fill="none" stroke="#e6c36a" stroke-width="1.600"/><circle cx="50" cy="70" r="22" fill="#6a0f1e" stroke="#e6c36a" stroke-width="1.800"/><circle cx="50" cy="70" r="18" fill="none" stroke="#e6c36a" stroke-width=".7"/><path d="${PIP["♠"]}" fill="#e6c36a" transform="translate(50 70) scale(1.350)"/></svg>`)}")`;
  document.documentElement.style.setProperty("--card-back", back);
  const st = document.createElement("style");
  st.textContent = ".cface{position:absolute;inset:0;width:100%;height:100%;display:block;font-family:var(--disp,Georgia,serif)}";
  document.head.appendChild(st);
  window.PartyCards = { face };
})();
