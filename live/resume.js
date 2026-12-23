/* "Carry on or start fresh?" for Joe's Party Room. Every game asks this when it opens and finds a game
   that was left part way through, so an old game never just reappears.

   PRResume.ask({
     what: 'game',              // what was left: game, race, quiz
     where: 'round 3 of 10',    // how far it had got
     who: ['Nana', 'Joe'],      // who was playing
     at: 1797984000000,         // when it was last saved, if known
     look: { bg, card, ink, go, goInk, font },   // the game's own colours
     watch: () => S.phase,      // optional: the question closes by itself when this changes (a phone carried on)
     carry() {}, fresh() {}     // the two buttons
   })
   PRResume.open      true while the question is up. Don't save over the old game until it's answered.
   PRResume.reloaded  true when the page was refreshed. A finished game stays on screen after a refresh,
                      and starts at its opening screen any other way.

   Load this before tvnav.js and the game, so that its keys come first. */
window.PRResume = (function () {
  let box = null, timer = 0;
  const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  const reloaded = !!nav && nav.type === 'reload';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const css = `
#prAsk{position:fixed;inset:0;z-index:9000;display:grid;grid-template-columns:100%;place-items:center;padding:16px;overflow:auto;background:var(--ask-bg);color:var(--ask-ink);font-family:var(--ask-font);text-align:center;-webkit-user-select:none;user-select:none}
#prAsk .askBox{box-sizing:border-box;width:min(820px,100%);margin:auto;padding:clamp(20px,5vmin,52px);border-radius:28px;background:var(--ask-card);display:grid;gap:clamp(12px,2.6vmin,24px);box-shadow:0 24px 70px rgba(0,0,0,.45)}
#prAsk h2{margin:0;font:inherit;font-weight:800;font-size:clamp(28px,6.4vmin,60px);line-height:1.08;letter-spacing:0;color:inherit;text-shadow:none;text-transform:none;text-wrap:balance}
#prAsk p{margin:0;max-width:none;font:inherit;font-weight:600;font-size:clamp(17px,3.6vmin,32px);line-height:1.35;color:inherit;text-wrap:balance;overflow-wrap:anywhere}
#prAsk .askBtns{display:flex;flex-wrap:wrap;justify-content:center;gap:16px;margin-top:6px}
#prAsk button{-webkit-appearance:none;appearance:none;flex:1 1 230px;margin:0;min-height:clamp(64px,11vmin,96px);padding:10px 24px;border:3px solid currentColor;border-radius:18px;background:none;box-shadow:none;color:inherit;font:inherit;font-weight:800;font-size:clamp(21px,3.8vmin,36px);line-height:1.1;letter-spacing:0;text-shadow:none;text-transform:none;cursor:pointer;touch-action:manipulation}
#prAsk button.askGo{background:var(--ask-go);border-color:var(--ask-go);color:var(--ask-goInk)}
#prAsk button:active{transform:scale(.98)}
#prAsk button:focus-visible{outline:5px solid #fff;outline-offset:4px;box-shadow:0 0 0 12px rgba(0,0,0,.55)}`;

  function ago(at) {
    const mins = Math.round((Date.now() - at) / 60000);
    if (!at || mins < 0) return '';
    if (mins < 2) return 'just now';
    if (mins < 60) return `${mins} minutes ago`;
    const h = Math.round(mins / 60), day = t => new Date(t).setHours(0, 0, 0, 0), days = Math.round((day(Date.now()) - day(at)) / 864e5);
    if (days < 1 || h < 6) return h === 1 ? 'an hour ago' : `${h} hours ago`;
    return days === 1 ? 'yesterday' : `${days} days ago`;
  }
  function people(l) {
    l = (l || []).filter(Boolean);
    if (l.length > 5) l = l.slice(0, 4).concat(`${l.length - 4} more`);
    return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
  }

  function close() {
    clearInterval(timer);
    if (box) { box.remove(); box = null; }
  }
  function ask(o) {
    close();
    if (!document.getElementById('prAskCss')) { const st = document.createElement('style'); st.id = 'prAskCss'; st.textContent = css; document.head.appendChild(st); }
    const k = Object.assign({ bg: '#1b1030', card: '#2c1b4a', ink: '#fff', go: '#ffd23f', goInk: '#1b1030', font: 'system-ui,sans-serif' }, o.look), when = ago(o.at), who = people(o.who);
    box = document.createElement('div');
    box.id = 'prAsk'; box.className = 'ov on'; // "ov on" tells tvnav.js and the games that a dialog is up
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'prAskH');
    Object.keys(k).forEach(n => box.style.setProperty('--ask-' + n, k[n]));
    box.innerHTML = `<div class="askBox"><h2 id="prAskH">Carry on or start fresh?</h2>
      <p>There’s an unfinished ${esc(o.what || 'game')} here${o.where ? `, at ${esc(o.where)}` : ''}.${when ? ` It was left ${when}.` : ''}</p>${who ? `<p>Playing: ${esc(who)}</p>` : ''}
      <div class="askBtns"><button type="button" class="askGo" data-tvfirst>Carry on</button><button type="button" class="askNew">Start fresh</button></div></div>`;
    const answer = f => { if (!box) return; close(); f(); if (window.TVNav) setTimeout(() => TVNav.autofocus(), 0); };
    box.querySelector('.askGo').onclick = () => answer(o.carry);
    box.querySelector('.askNew').onclick = () => answer(o.fresh);
    // Taps and swipes here are only for the question, not for the game behind it.
    ['click', 'touchstart', 'touchend', 'pointerup'].forEach(n => box.addEventListener(n, e => e.stopPropagation()));
    document.body.appendChild(box);
    box.querySelector('.askGo').focus({ preventScroll: true });
    if (o.watch) { const was = String(o.watch()); timer = setInterval(() => { if (String(o.watch()) !== was) { close(); if (window.TVNav) TVNav.autofocus(); } }, 200); }
  }

  // Keyboard and TV remote: arrows pick a button and OK presses it. Nothing reaches the game behind.
  addEventListener('keydown', e => {
    if (!box) return;
    e.stopImmediatePropagation();
    const go = { ArrowLeft: 0, ArrowUp: 0, ArrowRight: 1, ArrowDown: 1 }[e.key], b = box.querySelectorAll('button');
    if (go !== undefined) { e.preventDefault(); document.documentElement.classList.add('tvkeys'); b[go].focus(); }
    else if ((e.key === 'Enter' || e.key === ' ') && !box.contains(document.activeElement)) { e.preventDefault(); b[0].focus(); }
  }, true);

  return { ask, close, reloaded, get open() { return !!box; } };
})();
