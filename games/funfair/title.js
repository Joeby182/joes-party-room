/* The game's name, in this one place: change it here and every page follows.
 * NAME is the whole series; MAP is the board being played. GameTitle.use("Galaxy") changes that when another map is picked. */
(function () {
  "use strict";
  const NAME = "Jammy Bugger", MAP = "Funfair";
  window.GameTitle = { name: NAME, map: MAP, full: `${NAME}: ${MAP}`, use(map) { const was = this.full; this.map = map; this.full = `${NAME}: ${map}`; document.title = document.title.replace(was, this.full); document.querySelectorAll("[data-title=logo]").forEach(e => { e.querySelector("em").textContent = map; e.setAttribute("aria-label", this.full); }); } };
  document.querySelectorAll("[data-title]").forEach(e => {
    if (e.dataset.title !== "logo") { e.textContent = window.GameTitle[e.dataset.title]; return; }
    const [first, ...rest] = NAME.split(" "), em = document.createElement("em"), sp = document.createElement("span");
    sp.textContent = rest.join(" "); em.textContent = MAP; e.replaceChildren(first + " ", sp, em); e.setAttribute("aria-label", window.GameTitle.full);
  });
  document.title = document.title.replace("{game}", window.GameTitle.full);
})();
