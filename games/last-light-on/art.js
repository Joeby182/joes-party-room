/* Drawings for Last Light On: the logo, the people in the hundred seats and the big phone lamp. */
window.LightArt = (function () {
  const SKIN = ["#f1c9a5", "#e0a97e", "#c58a5c", "#8d5a3a", "#f7d9bd", "#6e4429"], HAIR = ["#2b1d16", "#5a3a22", "#9a6a35", "#d9b36a", "#8f9296", "#1b1b20", "#a8452c"];
  const TOP = ["#4e6f8e", "#8e4e5c", "#5a7a56", "#8a7442", "#6b5a8e", "#3f7f80", "#97603c", "#5d6470"];
  const HAIRS = [ // drawn over a head of radius 13 centred on 0,-30
    "M-14-30C-15-48 15-48 14-30C10-38-8-39-14-30Z", // short
    "M-15-18C-20-50 20-50 15-18L11-20C13-34 8-38 0-38S-13-34-11-20Z", // bob
    "M-14-31C-14-47 14-49 14-31L10-34 2-39-8-35Z", // side parting
    "M-13-32A13 13 0 0 1 13-32C8-36-8-36-13-32Z", // close crop
    "M-16-6C-22-52 22-52 16-6L10-10C14-32 8-38 0-38S-14-32-10-10Z", // long
    "M-16-31C-20-40-12-48-6-46C-2-51 8-51 10-46C18-46 19-36 15-30C10-38-9-38-16-31Z", // curly
    "M-14-30C-14-46 14-46 14-30C8-37-8-37-14-30ZM-5-45A6 6 0 1 1 5-45Z", // bun
    "" // bald
  ];
  const pick = (a, n) => a[((n % a.length) + a.length) % a.length];
  const rnd = n => { let x = Math.sin(n * 127.1 + 11.7) * 43758.5; return Math.floor((x - Math.floor(x)) * 1e6); };
  // Head and shoulders, feet at 0,0. dark draws only the outline shape for an unlit seat.
  function person(seed, top, dark) {
    const r = rnd(seed), r2 = rnd(seed + 400), hair = pick(HAIRS, r), body = "M-24 4C-24-12-14-16-5-17V-22H5V-17C14-16 24-12 24 4Z";
    if (dark) return `<path d="${body}"/><circle cy="-30" r="13"/><path d="${hair}"/>`;
    const sk = pick(SKIN, r2), glasses = r % 6 === 0 ? `<g fill="none" stroke="#22252b" stroke-width="1.5"><circle cx="-5" cy="-30" r="4"/><circle cx="5" cy="-30" r="4"/></g>` : "";
    return `<path d="${body}" fill="${top || pick(TOP, r2 >> 3)}"/><path d="M-5-24H5V-17Q0-12-5-17Z" fill="${sk}"/><circle cy="-30" r="13" fill="${sk}"/><circle cx="-5" cy="-30" r="1.6" fill="#22252b"/><circle cx="5" cy="-30" r="1.6" fill="#22252b"/><path d="M-4.5-24.5Q0-21 4.5-24.5" fill="none" stroke="#7a3f2b" stroke-width="1.6" stroke-linecap="round"/>${glasses}<path d="${hair}" fill="${pick(HAIR, r >> 4)}"/>`;
  }
  // The crowd: n seats in five curved rows, biggest at the front. Each is a <g class="s" data-i>.
  function crowd(n) {
    const share = [.225, .213, .202, .186, .174], rows = share.map(s => Math.floor(s * n)); let extra = n - rows.reduce((a, b) => a + b, 0);
    for (let i = 0; extra > 0; i = (i + 1) % 5, extra--) rows[i]++;
    let h = "", k = 0;
    rows.forEach((c, r) => {
      const sc = .72 + r * .085, w = 896 + r * 8, y0 = 56 + r * 58;
      for (let i = 0; i < c; i++, k++) {
        const u = c > 1 ? i / (c - 1) * 2 - 1 : 0, x = 500 + u * w / 2 * .985, y = y0 + (1 - u * u) * 14;
        h += `<g class="s" data-i="${k}" data-x="${(u + 1) / 2}" data-r="${r}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${sc.toFixed(3)})"><g class="un">${person(k + 7, null, true)}</g><g class="lit"><ellipse cy="-20" rx="38" ry="42" fill="url(#seatGlow)"/>${person(k + 7)}</g><rect class="bar" x="-24" y="2" width="48" height="9" rx="3"/></g>`;
      }
    });
    return `<svg class="crowd" viewBox="0 0 1000 326" aria-hidden="true"><defs><radialGradient id="seatGlow"><stop offset="0" stop-color="#ffd58a" stop-opacity=".62"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient></defs>${h}</svg>`;
  }
  const seat = (p, seed, init) => `<svg class="who" viewBox="-46 -58 92 100" aria-hidden="true"><g class="un">${person(seed, null, true)}</g><g class="lit">${person(seed, p.col)}</g><path d="M-42 4H42L36 40H-36Z" class="desk"/><rect class="bar" x="-42" y="1" width="84" height="8" rx="3"/><text x="0" y="31" text-anchor="middle" font-size="21" font-weight="700">${init}</text></svg>`;
  const logo = () => `<div class="logo" role="img" aria-label="Last Light On"><span>LAST</span> <span>LIGHT</span> <span class="on"><i class="bulb"></i>N</span></div>`;
  // The lamp at the top of each phone. The word next to it says the same thing as its colour.
  const lamp = () => `<svg viewBox="0 0 40 40" class="lamp" aria-hidden="true"><circle class="halo" cx="20" cy="20" r="19"/><circle class="glass" cx="20" cy="20" r="13"/><path d="M12.5 15A9 9 0 0 1 20 10.5" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="3" stroke-linecap="round"/></svg>`;
  return { person, crowd, seat, logo, lamp };
})();
