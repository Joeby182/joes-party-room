/* The game's name, in this one place: change it here and every page follows.
 * NAME is the whole series; MAP is this board. A new board keeps the name and brings its own map. */
(function () {
  "use strict";
  const NAME = "Jammy Bugger", MAP = "Funfair";
  window.GameTitle = { name: NAME, map: MAP, full: `${NAME}: ${MAP}` };
  document.querySelectorAll("[data-title]").forEach(e => {
    if (e.dataset.title !== "logo") { e.textContent = window.GameTitle[e.dataset.title]; return; }
    const [first, ...rest] = NAME.split(" "), em = document.createElement("em"), sp = document.createElement("span");
    sp.textContent = rest.join(" "); em.textContent = MAP; e.replaceChildren(first + " ", sp, em); e.setAttribute("aria-label", window.GameTitle.full);
  });
  document.title = document.title.replace("{game}", window.GameTitle.full);
})();
