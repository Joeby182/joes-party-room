/* Keeps a player's screen on the screen. Loaded by play/index.html, for every phone game.
 * Phones are left alone. On a tablet (600 or wider) the page first spreads out when it's held sideways, using the room at
 * the sides, and anything that still won't fit is shrunk just enough that no button is below the bottom edge. */
{
  const css = document.createElement("style"); css.textContent = `
@media (min-width:640px) and (max-height:640px) and (orientation:landscape){
#playView{max-width:820px;padding-top:12px;padding-bottom:12px;gap:10px}
#playView #game{gap:10px!important}
#playView .so textarea{height:68px;min-height:0}
#playView .ans,#playView .hn .a,#playView .so .votes,#playView .gm .join,#playView .ro .tms{grid-template-columns:1fr 1fr}
#playView .hn .two,#playView .mo .two{grid-template:1fr/1fr 1fr;min-height:150px}
#playView .rows,#playView .places,#playView .teams{grid-template-columns:1fr 1fr}
#playView .mixes{grid-template-columns:repeat(4,1fr)}
#playView .ll .a.two{grid-template-columns:repeat(4,1fr)}
#playView .ff .chars{grid-template-columns:repeat(8,1fr)}
#playView .ff .who2,#playView .ff .items{grid-template-columns:1fr 1fr}
}`;
  document.head.appendChild(css);
  const view = document.getElementById("playView"), doc = document.documentElement, SMALLEST = .6;
  let due = 0, w = 0, h = 0;
  const typing = () => /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName);
  function fit() {
    due = 0; if (view.classList.contains("hide")) return;
    // The keyboard makes the screen short for a moment: that's no reason to shrink anything.
    if (!(typing() && innerWidth === w && innerHeight < h)) { w = innerWidth; h = innerHeight; }
    const s = view.style; s.zoom = ""; s.minHeight = ""; if (w < 600) return;
    const pad = getComputedStyle(document.body), room = h - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom);
    s.minHeight = room + "px"; // not 100dvh, which older tablets don't know
    for (let z = 1; doc.scrollHeight > h + 1 && z > SMALLEST;) { z = Math.max(SMALLEST, z - .04); s.zoom = z; s.minHeight = Math.floor(room / z) + "px"; }
  }
  const soon = () => { if (!due) due = requestAnimationFrame(fit); };
  new MutationObserver(soon).observe(view, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  addEventListener("resize", soon); view.addEventListener("load", soon, true); if (document.fonts) document.fonts.addEventListener("loadingdone", soon);
}
