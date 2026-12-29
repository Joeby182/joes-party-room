/* Find the Imposter: the pictures. Every player is a sheep in a scarf of their colour, with their initial on a brass tag. The imposter
   is a wolf in a sheep's fleece. The paintings are in art/, cut out and dyed by tools/imposter-art/pack.py, and the dice are made by dice.py there.
   Used by the TV and by the phones (play/ loads this file).
   sheep(col, letter, mood)  mood: "" | "happy" | "sad" | "shifty"      wolf(col, letter, mood)  mood: "" | "caught" */
window.FlockArt = (function () {
  const HERE = new URL("art/", document.currentScript.src).href;
  const COLOURS = ["#e5412d", "#2f7fd6", "#e0a018", "#1f9a78", "#9a55cf", "#e0559a", "#ef7f21", "#17a2b8", "#7a9a1c", "#a8683c", "#5f6fd6", "#6f7988"];
  const NAME = { "": "sheep", shifty: "shifty", happy: "happy", sad: "sad" }; // which painting each mood uses
  const src = (n, col) => `${HERE}${n}-${Math.max(0, COLOURS.indexOf(col))}.webp`;
  const draw = (cls, w, h, href, x, y, l) => `<svg class="shp ${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><image href="${href}" width="${w}" height="${h}"/><text x="${x}" y="${y + 4.6}" text-anchor="middle" font-family="Figtree,Fredoka,system-ui,sans-serif" font-weight="900" font-size="13" fill="#3a2806">${l}</text></svg>`;
  const sheep = (col, l, mood = "") => draw(mood, 112, 170, src(NAME[mood], col), 56, 100.3, l);
  const wolf = (col, l, mood = "") => draw("wlf " + mood, 124, 176, src(mood === "caught" ? "caught" : "wolf", col), 62, 96.3, l);
  const field = () => `<div class="backdrop" style="background-image:url(${HERE}day.webp)"></div>`, night = () => `<div class="backdrop" style="background-image:url(${HERE}night.webp)"></div>`;
  const logo = () => `<img class="flogo" src="${HERE}logo.webp" alt="Find the Imposter" width="1100" height="360">`, LOGOCSS = ".flogo{display:block;height:auto}";
  // The dice. face("B") is one lying still; roll("letters") is one tumbling. "?" is what the imposter gets.
  const FACES = { letters: "ABCD?", numbers: "1234?" };
  const face = (c, kind = /[1-4]/.test(c) ? "numbers" : "letters") => `<i class="die" style="background-image:url(${HERE}face-${kind}.webp);background-position:${FACES[kind].indexOf(c) * 25}% 0"></i>`;
  const roll = kind => `<i class="die roll ${kind}" style="background-image:url(${HERE}dice-${kind}.webp)"></i>`;
  const DICECSS = `.die{display:inline-block;width:var(--d,120px);height:var(--d,120px);background-size:500% 100%;background-repeat:no-repeat;filter:drop-shadow(0 8px 8px rgba(0,0,0,.45))}.die.roll{background-size:2400% 100%;animation:tumble .62s steps(24,jump-none) infinite,toss .54s ease-in-out infinite alternate}.die.roll.numbers{animation-duration:.55s,.47s}@keyframes tumble{from{background-position:0 0}to{background-position:100% 0}}@keyframes toss{from{transform:translateY(12%) scale(.96)}to{transform:translateY(-16%) scale(1.05)}}`;
  const warmDice = () => { for (const k in FACES) for (const n of ["face-", "dice-"]) { const u = `${HERE}${n}${k}.webp`; if (!had.has(u)) { had.add(u); new Image().src = u; } } };
  // Fetches the paintings a player might need, so nothing pops in half way through a reveal.
  const had = new Set(), warm = cols => { for (const c of cols) for (const n of ["sheep", "shifty", "happy", "sad", "wolf", "caught"]) { const u = src(n, c); if (!had.has(u)) { had.add(u); new Image().src = u; } } };
  // A rosette for the winner.
  const rosette = t => `<svg viewBox="0 0 120 170" aria-hidden="true"><defs><radialGradient id="rsA" cx=".4" cy=".35"><stop offset="0" stop-color="#d9483a"/><stop offset="1" stop-color="#7d1510"/></radialGradient><radialGradient id="rsB" cx=".38" cy=".3"><stop offset="0" stop-color="#fff0c0"/><stop offset=".5" stop-color="#e2b65a"/><stop offset="1" stop-color="#8d6220"/></radialGradient></defs><path d="M42 84 24 162 46 150 60 166 74 150 96 162 78 84Z" fill="#8c1b14"/><path d="${Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2, r = i % 2 ? 50 : 44; return (i ? "L" : "M") + (60 + Math.cos(a) * r).toFixed(1) + " " + (58 + Math.sin(a) * r).toFixed(1); }).join("")}Z" fill="url(#rsA)"/><circle cx="60" cy="58" r="31" fill="url(#rsB)"/><text x="60" y="69" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-weight="800" font-size="29" fill="#3a2806">${t}</text></svg>`;
  return { sheep, wolf, field, night, logo, rosette, warm, face, roll, warmDice, DICECSS, COLOURS, LOGOCSS };
})();
