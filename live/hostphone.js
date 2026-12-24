/* A phone as the remote, for games that don't use everybody's phones.
   The TV shows a QR code; a phone that scans it (host/) gets the buttons and text boxes that are on the TV right now, as big ones.
   Pressing one presses the real one here, so touch, mouse and the TV remote all keep working and there are no second rules to look after.
   The phone is only ever sent the words on buttons and headings that the TV is already showing. Never send it anything else:
   whoever holds it is usually playing too.

   The room code is the same in every game on this TV, so a phone scanned once carries on into the next game.

   HostPhone.start({
     name: 'Christmas Heist',            // shown at the top of the phone
     look: { bg, card, ink, go, goInk }, // the game's own colours
     say: 'Scan to change the slides…',  // optional, the words beside the QR code
     kind(el, key) {},                   // optional, what a button is: 'go' (the main one), 'btn', 'no' (undoes or ends something), 'small' (tucked at
                                         //   the bottom), 'grid' (one of many, small and square), 'more' (rarely needed, folded away), 'skip' (leave it out). Leave undefined for the usual guess.
     group(el, key) {},                  // optional heading above it on the phone. Buttons in the same group sit together
     row(el) {},                         // optional, for a list with little buttons: the name at the start of the line
     off(el) {},                         // optional, true while pressing it would do nothing
     label(el) {},                       // optional, words for the phone if the button's own won't do
     title() {}, sub() {},               // optional, instead of the first heading and line of text on the TV
     items() {},                         // optional, for a page with no buttons: [{ key, label, kind, press() {} }]. A question covering the page still wins
     link() {}                           // optional { href, label }: another page on this site to open on the phone
   })
   In the page: <div data-hpcard></div> is where the QR code goes on the opening screen, and [data-hpshow] marks a button for
   finding it again later (call HostPhone.show()). Those buttons hide themselves while a phone is connected.
   Needs mqtt.min.js, qrcode.js and live.js first. Load it after the game's own script. */
window.HostPhone = (function () {
  let o = null, room = null, view = null, sent = '', v = 0, els = new Map(), box = null, busy = 0, ready = false;
  const phones = new Set(), seen = new Map(), titles = new Map();
  const clean = (s, n) => String(s ?? '').replace(/\uFE0E/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

  const css = `
[data-hpcard]:empty{display:none}
.hpCard{-webkit-appearance:none;appearance:none;display:flex!important;align-items:center;gap:1em;min-height:0!important;margin:0;padding:.8em 1.1em .8em .8em!important;border:0!important;border-radius:1.1em!important;background:#fff!important;color:#1b1b1f!important;font:inherit;font-size:var(--hp,18px)!important;max-width:23em;line-height:1.25;text-align:left;box-shadow:0 .4em 1.4em rgba(0,0,0,.4)!important;cursor:pointer}
.hpCard .hpQr{flex:none;width:8.6em;height:8.6em}.hpQr svg{display:block;width:100%;height:100%}
.hpCard b{display:block;font-size:1.3em;font-weight:800;line-height:1.1;margin-bottom:.25em}.hpCard span{display:block;font-weight:600}
.hpCard.on{padding:.6em 1.2em!important;background:#d8f7e4!important;color:#0b4a28!important}.hpCard.on b{margin:0;font-size:1.05em}
html.hpon [data-hpshow]{display:none!important}
@media (max-width:640px){[data-hpcard]{display:none!important}}
#hpOv{position:fixed;inset:0;z-index:9500;display:none;place-items:center;padding:16px;background:rgba(0,0,0,.8);font-family:system-ui,sans-serif}
#hpOv.on{display:grid}
#hpOv .hpBox{box-sizing:border-box;width:min(94vw,900px);max-height:96vh;overflow:auto;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:clamp(16px,4vmin,40px);padding:clamp(18px,4vmin,40px);border-radius:26px;background:#fff;color:#1b1b1f}
#hpOv .hpQr{flex:none;width:min(60vh,42vw,400px);aspect-ratio:1}
#hpOv .hpTxt{flex:1 1 260px;display:grid;gap:clamp(8px,2vmin,18px);font-size:clamp(17px,3vmin,26px);line-height:1.3;font-weight:600}
#hpOv h2{margin:0;font:800 clamp(26px,5.4vmin,46px)/1.05 system-ui,sans-serif;color:inherit;letter-spacing:0;text-transform:none;text-shadow:none}
#hpOv p{margin:0;color:inherit;font:inherit;max-width:none}
#hpOv .hpCode{font-size:1.9em;font-weight:800;letter-spacing:.14em}
#hpOv button{-webkit-appearance:none;appearance:none;min-height:58px;padding:0 28px;border:0;border-radius:16px;background:#1b1b1f;color:#fff;font:700 clamp(18px,3vmin,26px)/1 system-ui,sans-serif;cursor:pointer}`;

  /* ---------- what the TV is showing ---------- */
  // Same rules as tvnav.js (which the quiz slides don't load): only what can be seen, and only the top layer if something covers the page.
  const visible = (el, fading) => {
    if (el.closest('[hidden],.hide')) return false;
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && (fading || +cs.opacity > .05) && cs.pointerEvents !== 'none';
  };
  function layer() { const l = [...document.querySelectorAll('.ov.on,.overlay:not(.hide),[data-tvlayer]')].filter(e => e.id !== 'hpOv' && visible(e)); return l[l.length - 1] || null; }
  const SEL = 'button,a[href],input,[data-tv]';
  function key(el, used) {
    const d = el.dataset, own = [el.id, d.a, d.i, d.m, d.s, d.v, d.id].filter(x => x !== undefined && x !== '').join('/') || clean(el.textContent, 30), li = el.closest('li[data-id]');
    let k = (li && li !== el ? li.dataset.id + '/' : '') + own, n = 1; while (used.has(k)) k = k.replace(/#\d+$/, '') + '#' + ++n;
    return k;
  }
  // A button's words. Anything in <small> goes underneath as a note.
  function words(el) {
    const said = o.label && o.label(el); if (said) return [clean(said, 60), ''];
    const aria = el.getAttribute('aria-label'); if (aria) return [clean(aria, 60), ''];
    const c = el.cloneNode(true), small = c.querySelector('small'); if (small) small.remove(); c.querySelectorAll('svg').forEach(s => s.remove());
    const parts = [...c.childNodes].map(n => clean(n.textContent, 60)).filter(Boolean);
    return [clean(parts.join(' '), 60), small ? clean(small.textContent, 90) : ''];
  }
  const isMain = el => el.matches('.gold,.go,.askGo'), usual = el => el.matches('a[href]') ? 'small' : el.matches('.danger') ? 'no' : isMain(el) ? 'go' : 'btn';
  function look() {
    const top = layer(), from = top || document, items = [], map = new Map();
    const asks = window.PRResume && PRResume.open;
    if (o.items && !top) o.items().forEach(i => { map.set(i.key, i.press); items.push({ k: i.key, t: clean(i.label, 60), c: i.kind || 'btn', off: i.off ? 1 : undefined }); });
    else {
      const list = [...from.querySelectorAll(SEL)]; if (top && top.matches('button')) list.unshift(top);
      list.forEach(el => {
        if (el.id === 'fsBtn' || el.closest('[data-hpcard],[data-hpshow],#hpOv') || !visible(el)) return;
        const k = key(el, map), kind = (!asks && o.kind && o.kind(el, k)) || usual(el);
        if (kind === 'skip') return;
        const g = o.group && !asks ? o.group(el, k) : '', it = { k, c: kind, g: g ? clean(g, 60) : undefined };
        if (el.matches('input')) {
          const f = el.form, b = f && f.querySelector('button');
          Object.assign(it, { c: 'text', t: clean(el.getAttribute('aria-label') || el.placeholder, 60), val: clean(el.value, 60), max: el.maxLength > 0 ? el.maxLength : 40, add: b ? words(b)[0] : undefined, bg: el.style.background || undefined });
        } else {
          if (el.form && el.form.querySelector('input')) return; // the Add button goes with its text box
          const [t, n] = words(el), row = o.row && !asks ? o.row(el) : '';
          if (!t) return;
          Object.assign(it, { t, n: n || undefined, r: row ? clean(row, 40) : undefined, off: el.disabled || (o.off && !asks && o.off(el)) ? 1 : undefined, on: el.classList.contains('on') || el.getAttribute('aria-pressed') === 'true' ? 1 : undefined, bg: kind !== 'grid' && /^(#|rgb)/.test(el.style.background) ? el.style.background : undefined });
        }
        map.set(k, el); items.push(it);
      });
      // An announcement with nothing to press: a tap anywhere moves it on.
      if (top && !items.length && top.onclick) { map.set('layer', top); items.push({ k: 'layer', t: 'Carry on', c: 'go' }); }
    }
    const show = sel => { const e = [...from.querySelectorAll(sel)].find(e => !e.closest('[data-hpcard],#hpOv') && visible(e, true)); return e ? clean(e.innerText, 160) : ''; };
    const mine = !top && !asks, title = clean((mine && o.title && o.title()) || show('h1,h2,.big,strong') || o.name, 90);
    const sub = clean((mine && o.sub ? o.sub() : show('p,#ov .mid,#win .mid')) || '', 200);
    els = map;
    return { game: 'hp', name: o.name, look: o.look, title, sub, items, link: (o.link && o.link()) || undefined };
  }
  function scan() {
    if (!o || !room || !ready) return;
    fill();
    if (!phones.size) return; // nobody to tell
    view = look();
    const s = JSON.stringify(view); if (s === sent) return;
    sent = s; v++; titles.set(v, view.title + '|' + view.sub); titles.delete(v - 12);
    room.send(Object.assign({ v, ts: Date.now() }, view));
  }
  const soon = () => { if (!busy) busy = setTimeout(() => { busy = 0; scan(); }, 120); };

  /* ---------- what the phone says ---------- */
  function onMessage(m) {
    if (m.t === 'join') { const was = phones.size; phones.add(m.id); if (phones.size > 8) phones.delete([...phones][0]); if (!was) hide(); state(); sent = ''; scan(); return; }
    if (m.t === 'bye' || m.t === 'drop') { phones.delete(m.id); state(); return; }
    if (!phones.has(m.id)) { phones.add(m.id); state(); }
    if (!(m.n > (seen.get(m.id) || 0))) return; seen.set(m.id, m.n); // the relay can say things twice
    scan();
    // Pressed a moment too late: the TV has moved on since the phone drew that button, so it isn't what they meant. (A typed name is always meant.)
    if (m.t === 'tap' && m.v !== v && titles.get(m.v) !== titles.get(v)) return;
    const el = els.get(m.k); if (!el) return;
    if (m.t === 'text') {
      if (!el.matches || !el.matches('input')) return;
      el.value = String(m.val ?? '').replace(/\s+/g, ' ').slice(0, el.maxLength > 0 ? el.maxLength : 40);
      el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
      if (m.go && el.form) el.form.requestSubmit();
    } else if (m.t === 'tap') { if (typeof el === 'function') el(); else if (!el.disabled) el.click(); }
    // Don't leave the TV's own on-screen keyboard open.
    if (document.activeElement && document.activeElement.matches('input')) document.activeElement.blur();
    soon();
  }

  /* ---------- the code on the TV ---------- */
  const on = () => phones.size > 0;
  function state() { document.documentElement.classList.toggle('hpon', on()); document.querySelectorAll('[data-hpcard]').forEach(e => { e.innerHTML = ''; }); fill(); }
  function fill() {
    document.querySelectorAll('[data-hpcard]').forEach(e => {
      if (e.firstChild) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'hpCard' + (on() ? ' on' : '');
      b.innerHTML = on() ? '<b>✓ Host phone connected</b>' : `<div class="hpQr"></div><div><b>Host phone</b><span>${PR.esc(o.say || 'Scan to type names and press the buttons from your phone.')}</span></div>`;
      if (!on()) room.qr(b.querySelector('.hpQr'));
      b.addEventListener('click', ev => { ev.stopPropagation(); show(); });
      e.appendChild(b);
    });
  }
  function show() {
    if (!room) return;
    box.innerHTML = `<div class="hpBox"><div class="hpQr"></div><div class="hpTxt"><h2>${on() ? 'Swap the host phone' : 'Host phone'}</h2><p>One phone runs the game. Scan the code, or go to</p><p>${PR.esc(PR.joinText())}</p><p class="hpCode">${PR.esc(room.code)}</p><p>${ready ? '' : 'Connecting…'}</p><button type="button" data-tvfirst>Close</button></div></div>`;
    room.qr(box.querySelector('.hpQr')); box.classList.add('on'); box.querySelector('button').onclick = hide;
    if (window.TVNav) TVNav.autofocus(box);
  }
  function hide() { if (box) box.classList.remove('on'); }

  function start(opts) {
    if (room) return;
    o = opts;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    box = document.createElement('div'); box.id = 'hpOv'; box.className = 'ov'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Host phone'); document.body.appendChild(box);
    ['click', 'touchstart', 'touchend'].forEach(n => box.addEventListener(n, e => { e.stopPropagation(); if (n === 'click' && e.target === box) hide(); }));
    addEventListener('keydown', e => { // keys are for this box while it's up, not for the game behind
      if (!box.classList.contains('on')) return;
      if (['Enter', ' ', 'Escape', 'GoBack', 'Backspace'].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); hide(); } else if (/^(Arrow|Page|Home|End)/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    room = PR.host({ key: 'hostphone', path: 'host/', onMessage, onStatus() {}, onReady() { ready = true; state(); scan(); if (box.classList.contains('on')) show(); } });
    new MutationObserver(soon).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'disabled', 'src'] });
    setInterval(scan, 600); // things that come and go by style alone
  }
  return { start, show, scan, get room() { return room; }, get on() { return on(); } };
})();
