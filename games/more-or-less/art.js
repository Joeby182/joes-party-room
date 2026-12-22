/* Drawings for More or Less, used by the TV page, the phones and the landing page picture.
     MoreArt.logo()             the title: MORE climbs, LESS comes back down
     MoreArt.arrow("more")      the arrow on the two buttons
     MoreArt.hearts(left, of)   lives; the hearts already lost are hollow
     MoreArt.drum(text)         the number on its rolling wheels. MoreArt.roll(el, f, from, ms, done) spins it */
window.MoreArt = (function () {
  const word = (w, sizes) => [...w].map((c, i) => `<i style="font-size:${sizes[i]}em">${c}</i>`).join("");
  const logo = () => `<div class="mol" role="img" aria-label="More or Less"><b>${word("MORE", [.52, .68, .84, 1])}</b><u>or</u><b>${word("LESS", [1, .84, .68, .52])}</b></div>`;
  const arrow = d => `<svg class="arw" viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" d="${d === "more" ? "M20 4 37 23H27V36H13V23H3Z" : "M20 36 3 17H13V4H27V17H37Z"}"/></svg>`;
  const H = "M12 21C5 15.5 2 12 2 8a5.3 5.3 0 0 1 10-2.600A5.3 5.3 0 0 1 22 8c0 4-3 7.5-10 13Z";
  const hearts = (left, of = 3) => `<span class="hts" aria-label="${left} ${left === 1 ? "life" : "lives"} left">${Array.from({ length: of }, (_, i) => `<svg viewBox="0 0 24 23" class="${i < left ? "" : "gone"}" aria-hidden="true"><path d="${H}"/></svg>`).join("")}</span>`;

  const STRIP = "0123456789012".split("").map(d => `<s>${d}</s>`).join("");
  const cells = t => [...t].map(c => /\d/.test(c) ? `<span class="wh"><span class="st">${STRIP}</span></span>` : `<span class="pt${/[£$]/.test(c) ? " cur" : ""}">${c}</span>`).join("");
  // Puts the wheels where they belong for value v. Whole numbers sit still; in between, the last wheel is turning.
  function set(el, text, v, dec) {
    if (el.dataset.shape !== text.replace(/\d/g, "0")) {
      el.dataset.shape = text.replace(/\d/g, "0"); el.innerHTML = cells(text);
      el.style.setProperty("--n", [...text].reduce((n, c) => n + (/\d/.test(c) ? 1 : /[£$]/.test(c) ? .8 : .36), 0));
      el.setAttribute("aria-label", text);
    }
    const w = el.querySelectorAll(".st"), scaled = dec ? v * 100 : v;
    for (let i = 0; i < w.length; i++) {
      const p = w.length - 1 - i, x = scaled / Math.pow(10, p), d = p === 0 ? x % 10 : Math.floor(x + 1e-9) % 10;
      w[i].style.transform = `translateY(${(-d * 100 / 13).toFixed(3)}%)`;
    }
  }
  const drum = () => `<div class="drum" role="img"></div>`;
  // f is a fact from facts.js. It hovers round the number it started from, then goes where it's going.
  function roll(el, f, from, ms, done) {
    const t0 = performance.now(), a = Math.log(Math.max(1, from)), b = Math.log(Math.max(1, f.v)), dec = !Number.isInteger(f.v), show = v => set(el, MoreFacts.digits(f, v), v, dec);
    let off = false;
    (function step(now) {
      if (off) return;
      const t = Math.min(1, Math.max(0, (now - t0) / ms));
      if (t >= 1) { show(f.v); done && done(); return; }
      const tease = .42, u = t < tease ? 0 : 1 - Math.pow(1 - (t - tease) / (1 - tease), 3);
      const wob = t < tease ? Math.sin(t / tease * Math.PI * 4) * .28 * (1 - .3 * t / tease) : 0;
      const v = Math.exp(a + (b - a) * u + wob);
      show(dec ? v : Math.max(0, v));
      requestAnimationFrame(step);
    })(t0);
    return () => { off = true; };
  }
  return { logo, arrow, hearts, drum, set, roll };
})();
