/* TV remote support for Joe's Party Room (Fire TV Stick in the Silk browser, or any keyboard).
   - Arrow keys move between buttons and links on screen (nearest one in that direction).
   - OK / Enter presses the highlighted button.
   - Back / Escape fires a "tvback" event so a page can close its menus.
   The Fire TV remote can also drive Silk's on-screen pointer; big buttons work for that too.
   On a Fire TV (or with ?tv=1 in the address) the page gets class "tv" on <html>,
   which pages use for a lighter look (fewer always-running animations). */
window.TVNav = (function () {
  const ua = navigator.userAgent || '';
  const params = new URLSearchParams(location.search);
  const touch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
  const isTV = /\bAFT[A-Z0-9]+\b|FireTV|Fire TV|SmartTV|SMART-TV/i.test(ua) || (/Silk/.test(ua) && !touch) || params.get('tv') === '1';
  if (isTV) document.documentElement.classList.add('tv');

  /* ---------- Picture size ----------
     A Fire TV tells web pages its screen is small (often 960 x 540), so our pages came out huge and didn't fit.
     On a TV we lay the page out at a laptop-like width and let the browser scale it to fill the screen.
     The size can be changed on the hub (saved on this device), or with ?tvw=1280 / ?tvw=auto in the address. */
  const SIZE_KEY = 'pr.tvsize', DEFAULT_TV = 1280;
  const readSize = v => v === 'auto' ? 'auto' : (+v >= 640 && +v <= 3840 ? Math.round(+v) : null);
  function savedSize() { try { return readSize(localStorage.getItem(SIZE_KEY)); } catch (e) { return null; } }
  function wantSize() { return readSize(params.get('tvw')) || savedSize() || (isTV ? DEFAULT_TV : 'auto'); }
  let meta = document.querySelector('meta[name=viewport]');
  const DEVICE = meta ? meta.content : 'width=device-width, initial-scale=1, viewport-fit=cover';
  function applySize() {
    const w = wantSize(), root = document.documentElement;
    if (!meta) { meta = document.createElement('meta'); meta.name = 'viewport'; (document.head || root).appendChild(meta); }
    const c = w === 'auto' ? DEVICE : 'width=' + w + ', viewport-fit=cover';
    if (meta.content !== c) meta.content = c;
    root.style.zoom = '';
    root.classList.toggle('tvsized', w !== 'auto');
    // Some browsers ignore that setting. If the page is still narrower than asked, shrink it ourselves.
    if (w !== 'auto') setTimeout(() => {
      if (wantSize() !== w) return;
      const iw = innerWidth;
      if (iw < w - 40) root.style.zoom = String(iw / w);
    }, 250);
    dispatchEvent(new Event('resize'));
  }
  function setSize(v) {
    const w = readSize(v) || 'auto';
    try { localStorage.setItem(SIZE_KEY, String(w)); } catch (e) {}
    applySize();
  }
  applySize();

  const css = `
html.tvkeys :focus{outline:5px solid #ffd23f!important;outline-offset:4px!important;box-shadow:0 0 0 10px rgba(255,210,63,.35)!important;position:relative;z-index:5}
html.tv *{scroll-behavior:auto}
html.tv #fsBtn{display:none!important}`;
  const st = document.createElement('style');
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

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
    const ovs = [...document.querySelectorAll('.ov.on,.overlay:not(.hide)')].filter(visible);
    return ovs.length ? ovs[ovs.length - 1] : document;
  }
  // The corner full-screen button is left out: it only shows for a moment and would trap the highlight.
  const usable = el => visible(el) && !el.matches('#fsBtn,[data-notv]');
  function candidates() { return [...scope().querySelectorAll(SEL)].filter(usable); }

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
  function preferred(list) { return list.find(el => el.matches('[data-tvfirst]')) || list[0]; }
  function focus(el) {
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) el.scrollIntoView({ block: 'center' });
  }

  const DIRS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', 37: 'left', 39: 'right', 38: 'up', 40: 'down' };
  addEventListener('keydown', e => {
    const dir = DIRS[e.key] || DIRS[e.keyCode];
    const t = e.target;
    const typing = t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !/^(button|checkbox|radio|submit)$/.test(t.type)));
    if (dir) {
      if (typing && (dir === 'left' || dir === 'right')) return;
      document.documentElement.classList.add('tvkeys');
      e.preventDefault();
      move(dir);
    } else if (e.key === 'Escape' || e.key === 'GoBack' || e.key === 'BrowserBack' || e.keyCode === 4) {
      document.documentElement.classList.add('tvkeys');
      const ev = new CustomEvent('tvback', { cancelable: true });
      dispatchEvent(ev);
      if (ev.defaultPrevented) e.preventDefault();
    } else if ((e.key === 'Enter' || e.keyCode === 13) && t && t.matches && t.matches('[data-tv]') && !t.matches('button,a,input')) {
      e.preventDefault(); t.click();
    }
  }, true);
  // Mouse or touch use hides the remote highlight again.
  addEventListener('pointerdown', () => document.documentElement.classList.remove('tvkeys'), true);

  // Put the highlight somewhere sensible: call after drawing a screen.
  function autofocus(root) {
    if (!isTV && !document.documentElement.classList.contains('tvkeys')) return;
    const list = [...(root || scope()).querySelectorAll(SEL)].filter(usable);
    if (list.includes(document.activeElement)) return;
    if (isTV) document.documentElement.classList.add('tvkeys');
    focus(preferred(list));
  }

  return { isTV, move, focus, autofocus, setSize, get size() { return wantSize(); }, SIZES: ['auto', 1280, 1600, 1920] };
})();
