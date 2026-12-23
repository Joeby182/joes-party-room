/* A speed check for the TV: how smoothly each part of the game has run since the page opened, and what sort of device this is.
 * It is for finding out why a TV stick is slow, from a photo of the screen. game.js calls it:
 *   FairSpeed.tick(gap, part)   once a frame: milliseconds since the last one, "Start page" / "Board" / "Mini-games"
 *   FairSpeed.show()               puts the panel up, or takes it down
 * Counting costs next to nothing, so it always runs; the panel only writes itself out once a second while it is up. */
window.FairSpeed = (function () {
  "use strict";
  const parts = {}; let el = null, now = 0, n = 0, device = "";
  function tick(gap, part) {
    if (document.hidden || gap <= 0 || gap > 3000) return; // a tab that was put away isn't a slow one
    const p = parts[part] = parts[part] || { n: 0, ms: 0, stuck: 0, worst: 0 }; p.n++; p.ms += gap; if (gap > 100) p.stuck++; p.worst = Math.max(p.worst, gap);
    now += gap; n++; if (now > 1000) { if (el) write(part, n / now * 1000); now = n = 0; }
  }
  function about() {
    let chip = "?"; try { const g = document.createElement("canvas").getContext("webgl"), x = g.getExtension("WEBGL_debug_renderer_info"); chip = g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER); g.getExtension("WEBGL_lose_context").loseContext(); } catch (e) {}
    const ua = navigator.userAgent, find = (r, s) => { const m = ua.match(r); return m ? s + m[1] : ""; };
    return [find(/\b(AFT\w+)/, "device "), find(/Android ([\d.]+)/, "Android "), find(/Silk\/([\d.]+)/, "Silk "), find(/Chrome\/(\d+)/, "Chrome "), `${navigator.deviceMemory || "?"} GB, ${navigator.hardwareConcurrency || "?"} cores`, String(chip).slice(0, 60)].filter(Boolean).join(" · ");
  }
  function write(part, fps) {
    const cv = document.getElementById("cv"), heap = performance.memory ? ` · script ${Math.round(performance.memory.usedJSHeapSize / 1e6)} MB` : "";
    el.innerHTML = `<b>${part}: ${Math.round(fps)} pictures a second now</b><table><tr><th></th><th>average</th><th>stuck</th><th>longest</th></tr>${Object.keys(parts).map(k => { const p = parts[k]; return `<tr><td>${k}</td><td>${(p.n / p.ms * 1000).toFixed(1)}</td><td>${p.stuck}</td><td>${(p.worst / 1000).toFixed(2)}s</td></tr>`; }).join("")}</table><small>screen ${innerWidth}x${innerHeight} x${(devicePixelRatio || 1).toFixed(2)} · board ${cv.width}x${cv.height} · pictures ${Math.round(Fair.weight)} MB${heap}<br>mini-games: waited for a phone ${window.__fair ? __fair.W.waits : 0} times<br>${device.replace(/[<&]/g, "")}</small>`;
  }
  function show() { if (el) { el.remove(); el = null; return; } device = device || about(); el = document.createElement("div"); el.id = "speed"; document.body.append(el); el.innerHTML = "<b>Counting…</b>"; }
  return { tick, show };
})();
