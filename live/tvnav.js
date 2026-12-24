/* TV remote support for Joe's Party Room (Fire TV Stick in the Silk browser, or any keyboard).
   - Arrow keys move between buttons and links on screen (nearest one in that direction).
   - OK / Enter presses the highlighted button.
   - Back / Escape fires a "tvback" event so a page can close its menus.
   It stays asleep until an arrow is pressed: no highlight, nothing changes. A tap or click puts it back to sleep.
   Silk normally keeps the arrows for its own on-screen pointer, so the pages must always work with that too.
   In a page: data-tvfirst marks where the highlight starts, data-tv makes something that isn't a button
   reachable (give it tabindex="-1"), data-tvlayer marks something that covers the page while it shows
   (if it has no buttons, OK taps it), and data-notv leaves a button out.
   On a Fire TV (or with ?tv=1 in the address) the page gets class "tv" on <html>,
   which pages use for a lighter look (fewer always-running animations). */
window.TVNav = (function () {
  const ua = navigator.userAgent || '';
  const isTV = /\bAFT[A-Z0-9]+\b|FireTV|Fire TV|SmartTV|SMART-TV/i.test(ua) || new URLSearchParams(location.search).get('tv') === '1';
  if (isTV) document.documentElement.classList.add('tv');

  const css = `
html.tvkeys :focus{outline:5px solid #ffd23f!important;outline-offset:4px!important;box-shadow:0 0 0 10px rgba(255,210,63,.35)!important;}
:where(html.tvkeys :focus){position:relative;z-index:5}
html.tv *{scroll-behavior:auto}`;
  const st = document.createElement('style');
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  // Awake = the arrows are in use. Remembered from page to page, so going from the hub into a game keeps the highlight.
  const root = document.documentElement, KEY = 'pr.tvkeys';
  const awake = () => root.classList.contains('tvkeys');
  function wake() { root.classList.add('tvkeys'); try { sessionStorage.setItem(KEY, '1'); } catch (e) {} }
  function sleep() { if (!awake()) return; root.classList.remove('tvkeys'); try { sessionStorage.removeItem(KEY); } catch (e) {} }
  try { if (sessionStorage.getItem(KEY)) root.classList.add('tvkeys'); } catch (e) {}

  const SEL = 'button:not([disabled]),a[href],input:not([disabled]),select,[data-tv]';
  const visible = el => {
    if (el.closest('[hidden],.hide')) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05 && cs.pointerEvents !== 'none';
  };
  // Only look inside the top open dialog, if there is one.
  function scope() {
    const ovs = [...document.querySelectorAll('.ov.on,.overlay:not(.hide),[data-tvlayer]')].filter(visible);
    return ovs.length ? ovs[ovs.length - 1] : document;
  }
  // The corner full-screen button only counts on a TV, where it stays up while the arrows are in use. Elsewhere it goes too soon.
  const usable = el => visible(el) && !el.matches(isTV ? '[data-notv]' : '#fsBtn,[data-notv]');
  function candidates() { const s = scope(), l = [...s.querySelectorAll(SEL)]; if (s !== document && s.matches(SEL)) l.unshift(s); return l.filter(usable); }

  function move(dir) {
    const list = candidates();
    if (!list.length) return;
    const cur = document.activeElement;
    if (!cur || cur === document.body || !list.includes(cur)) { focus(preferred(list)); return; }
    const a = cur.getBoundingClientRect();
    const acx = a.left + a.width / 2, acy = a.top + a.height / 2;
    let best = null, bestScore = Infinity;
    for (const el of list) {
      if (el === cur) continue;
      const b = el.getBoundingClientRect();
      const bcx = b.left + b.width / 2, bcy = b.top + b.height / 2;
      // main = how far in the pressed direction (edge to edge); side = sideways gap (0 when they line up).
      const gapX = Math.max(0, b.left - a.right, a.left - b.right), gapY = Math.max(0, b.top - a.bottom, a.top - b.bottom);
      let main, side, off;
      if (dir === 'left') { if (bcx >= acx - 4 || b.left >= a.left) continue; main = Math.max(0, a.left - b.right); side = gapY; off = Math.abs(bcy - acy); }
      else if (dir === 'right') { if (bcx <= acx + 4 || b.right <= a.right) continue; main = Math.max(0, b.left - a.right); side = gapY; off = Math.abs(bcy - acy); }
      else if (dir === 'up') { if (bcy >= acy - 4 || b.top >= a.top) continue; main = Math.max(0, a.top - b.bottom); side = gapX; off = Math.abs(bcx - acx); }
      else { if (bcy <= acy + 4 || b.bottom <= a.bottom) continue; main = Math.max(0, b.top - a.bottom); side = gapX; off = Math.abs(bcx - acx); }
      const score = main + side * 2.5 + off * 0.05;
      if (score < bestScore) { bestScore = score; best = el; }
    }
    if (best) focus(best);
  }
  // Where the highlight starts: the marked button (the nearest to the last place, if there are several), or the first one that isn't a text box.
  let last = null;
  const sign = el => el.id || (el.dataset.a ? el.dataset.a + '/' + (el.dataset.i || '') : '');
  function preferred(list) {
    const first = list.filter(el => el.matches('[data-tvfirst]'));
    if (first.length > 1 && last) {
      const far = el => { const r = el.getBoundingClientRect(); return Math.hypot(r.left + r.width / 2 - last.x, r.top + r.height / 2 - last.y); };
      return first.reduce((a, b) => far(b) < far(a) ? b : a);
    }
    return first[0] || list.find(el => !el.matches('input,select')) || list[0];
  }
  function focus(el) {
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) el.scrollIntoView({ block: 'center' });
    else el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  addEventListener('focusin', e => {
    if (!e.target.matches || !e.target.matches(SEL)) return;
    const r = e.target.getBoundingClientRect();
    last = { x: r.left + r.width / 2, y: r.top + r.height / 2, sign: sign(e.target) };
  });
  // Games redraw their buttons and open things on top. While the arrows are in use, never let the highlight get lost.
  setInterval(() => {
    if (!awake() || document.hidden) return;
    const a = document.activeElement, s = scope();
    if (a && a !== document.body && (s === document || s.contains(a))) return;
    // The main button is only switched off for a moment (a card turning over, say): wait for it.
    if ([...s.querySelectorAll('[data-tvfirst]:disabled')].some(visible)) return;
    const list = candidates();
    if (list.length) focus((last && last.sign && list.find(el => sign(el) === last.sign)) || preferred(list));
  }, 250);

  const DIRS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', 37: 'left', 39: 'right', 38: 'up', 40: 'down' };
  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const dir = DIRS[e.key] || DIRS[e.keyCode];
    const t = e.target;
    const typing = t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !/^(button|checkbox|radio|submit)$/.test(t.type)));
    if (dir) {
      if (typing && t.value && (dir === 'left' || dir === 'right')) return;
      wake();
      e.preventDefault();
      move(dir);
    } else if (e.key === 'Escape' || e.key === 'GoBack' || e.key === 'BrowserBack' || e.keyCode === 4) {
      const ev = new CustomEvent('tvback', { cancelable: true });
      dispatchEvent(ev);
      if (ev.defaultPrevented) e.preventDefault();
    } else if ((e.key === 'Enter' || e.keyCode === 13) && awake() && scope() !== document && scope().matches('[data-tvlayer]') && !candidates().length) {
      // An announcement is covering the page: OK taps it, and never the button hidden behind it.
      e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) scope().click();
    } else if ((e.key === 'Enter' || e.keyCode === 13) && t && t.matches && t.matches('[data-tv]') && !t.matches('button,a,input')) {
      e.preventDefault(); t.click();
    }
  }, true);
  // Mouse or touch use hides the remote highlight again.
  addEventListener('pointerdown', sleep, true);

  // Put the highlight somewhere sensible: call after drawing a screen.
  function autofocus(root) {
    if (!awake()) return;
    const list = [...(root || scope()).querySelectorAll(SEL)].filter(usable);
    if (list.includes(document.activeElement)) return;
    focus(preferred(list));
  }

  return { isTV, move, focus, autofocus };
})();
