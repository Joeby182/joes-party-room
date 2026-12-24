/* The full-screen button in the bottom-left corner, for every TV page. Load it after tvnav.js (if the page has it).
   - Laptop, tablet: a round button that shows on a mouse move, tap or key, then fades after 3 seconds.
   - TV browsers (Samsung, LG, Fire TV): bigger, with words on it, in whichever corner is free, and it stays longer because a TV cursor is slow.
     The remote's arrows can reach it too (see usable() in tvnav.js).
   - Once in full screen it stays hidden for a mouse or a TV (Esc or Back leaves). On a touch screen a tap brings it back.
   It isn't added where the browser can't go full screen (iPhone). A page can move or hide it with CSS on #fsBtn. */
{
  const d = document, el = d.documentElement;
  const tv = window.TVNav ? TVNav.isTV : /\bAFT[A-Z0-9]+\b|FireTV|Fire TV|SmartTV|SMART-TV/i.test(navigator.userAgent) || new URLSearchParams(location.search).get("tv") === "1";
  const enter = el.requestFullscreen || el.webkitRequestFullscreen, leave = d.exitFullscreen || d.webkitExitFullscreen;
  const cur = () => d.fullscreenElement || d.webkitFullscreenElement;
  // Some TV browsers can do it but don't say so.
  if (enter && (tv || d.fullscreenEnabled || d.webkitFullscreenEnabled)) {
    const st = d.createElement("style");
    st.textContent = `
#fsBtn{position:fixed;left:max(14px,env(safe-area-inset-left));bottom:max(14px,env(safe-area-inset-bottom));z-index:9999;display:flex;align-items:center;justify-content:center;gap:10px;width:48px;height:48px;min-height:0;margin:0;padding:0;border:1px solid rgba(255,255,255,.35);border-radius:999px;background:rgba(0,0,0,.55);color:#fff;font:600 18px/1 system-ui,sans-serif;cursor:pointer;transition:opacity .3s;-webkit-tap-highlight-color:transparent}
#fsBtn.off{opacity:0;pointer-events:none}
#fsBtn svg{flex:none;width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
#fsBtn.big svg{width:1.25em;height:1.25em}
#fsBtn.big{width:auto;font-size:clamp(13px,1.8vh,40px);height:2.9em;padding:0 1.2em 0 1em;gap:.5em;background:rgba(0,0,0,.82);border:2px solid rgba(255,255,255,.7)}`;
    d.head.appendChild(st);
    const b = d.createElement("button");
    b.id = "fsBtn"; b.type = "button"; b.className = tv ? "big off" : "off";
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg>${tv ? "<span>Full screen</span>" : ""}`;
    d.body.appendChild(b);

    const mouse = matchMedia("(hover:hover) and (pointer:fine)");
    let t;
    const hide = () => { clearTimeout(t); clearInterval(watch); b.classList.add("off"); if (d.activeElement === b) { b.blur(); window.TVNav?.autofocus(); } };
    // The TV one is big enough to cover something, so it takes the first of these places with no button, heading or room code in it.
    const SPOTS = ["", "left:auto;right:14px", "bottom:auto;top:14px", "bottom:auto;top:14px;left:auto;right:14px", "left:50%;translate:-50%", "bottom:auto;top:14px;left:50%;translate:-50%"];
    let spot = 0, watch;
    const area = e => { if (!/^H\d$/.test(e.tagName)) return e.getBoundingClientRect(); const r = d.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }; // a heading's words, not its whole line
    const place = () => {
      if (b.matches(":hover,:focus")) return; // never move away from somebody about to press it
      const busy = [...d.querySelectorAll("button,a[href],input,select,h1,h2,#roomCode")].filter(e => e !== b && e.getClientRects().length && getComputedStyle(e).visibility !== "hidden").map(area);
      const free = i => { b.style.cssText = SPOTS[i]; const f = b.getBoundingClientRect(); return !busy.some(r => r.left < f.right + 6 && r.right > f.left - 6 && r.top < f.bottom + 6 && r.bottom > f.top - 6); };
      if (free(spot)) return;
      spot = Math.max(0, SPOTS.findIndex((_, i) => free(i))); b.style.cssText = SPOTS[spot];
    };
    const show = ms => { if (cur() && (tv || mouse.matches)) return hide(); if (tv && b.classList.contains("off")) { spot = 0; place(); clearInterval(watch); watch = setInterval(place, 700); } b.classList.remove("off"); clearTimeout(t); t = setTimeout(hide, ms); };
    const wake = () => show(tv ? 8000 : 3000);
    const sync = () => {
      const on = !!cur();
      b.querySelector("path").setAttribute("d", on ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5");
      b.title = on ? "Exit full screen" : "Full screen"; b.setAttribute("aria-label", b.title);
      wake();
    };
    b.addEventListener("click", e => {
      e.stopPropagation();
      try { (cur() ? leave.call(d) : enter.call(el))?.catch?.(() => {}); } catch (_) {}
    });
    ["fullscreenchange", "webkitfullscreenchange"].forEach(n => d.addEventListener(n, sync));
    ["pointermove", "pointerdown", "keydown"].forEach(n => addEventListener(n, wake, { passive: true }));
    sync();
    if (tv) show(20000); // time to find it when the page opens
  }
}
