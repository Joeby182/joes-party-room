/* Last Words (bluff). Mortimer dies halfway through a sentence. Everybody finishes it for him, in secret, and then votes for the
 * best one without knowing who wrote what. Two sentences. To add one: how it starts, then three or more endings for the bots. */
(function () {
"use strict";
const W = WillGames, ROUNDS = 2, WRITE = 60000, VOTE = 35000, SHOW = 13000, LONG = 60;
const LINES = [
  ["I leave my entire fortune to…", "whoever finds my other leg", "the donkey sanctuary, out of spite", "the woman at the chip shop", "nobody. I spent it on ferrets"],
  ["The real reason I never opened the cellar was…", "my second wife", "the smell", "Keith", "I’d lost the key and was too proud to say"],
  ["Whatever you do, never look under…", "the vicar", "my mattress. Either side", "the good rug", "Hester’s wedding dress"],
  ["My one great regret is…", "not poisoning the lot of you in 1962", "the tattoo", "Blackpool", "leaving witnesses"],
  ["I always knew I’d be murdered by…", "somebody with better hair", "a woman holding a trifle", "one of my own children, or a goose", "the cheapest of you"],
  ["Tell my wife that I…", "never loved her sister. Much", "know about the milkman", "have hidden the good gin", "am not dead, just avoiding her"],
  ["The stain on the ceiling is actually…", "Uncle Leonard", "gravy, I hope", "a map to the money", "the reason we lost the plumber"],
  ["At my funeral, I demand…", "an open bar and a closed coffin", "weeping. Paid, if necessary", "that nobody mentions the goat", "a second opinion"],
  ["I should never have married…", "for the sandwiches", "all three of them at once", "a woman who owned that many knives", "in a graveyard"],
  ["The secret ingredient in my famous stew was…", "the postman", "regret", "whatever the cat brought in", "still wearing its collar"],
  ["In the war, I single-handedly…", "hid in a cupboard", "sold both sides the same tank", "ate the regimental goat", "lost Belgium"],
  ["Before I die, I must confess that the baby was…", "won in a raffle", "ugly. We all lied", "Gerald from the bowls club’s", "swapped for a decent bicycle"],
  ["The family curse can only be broken by…", "moving to Doncaster", "a virgin, so that’s us finished", "somebody apologising first", "burning Rupert"],
  ["I faked my first death in order to…", "get out of a christening", "keep the deposit", "miss the end of a play", "see who’d cry. Nobody did"],
  ["What the doctor found inside me was…", "a full set of cutlery", "another, smaller doctor", "mostly port", "his own watch"],
  ["You’ll find the body in…", "the piano. That’s why it’s flat", "four different post boxes", "the good freezer", "Harrogate"],
  ["The one thing I could never forgive was…", "the way she ate soup", "being outlived", "decimal coinage", "Christmas 1958"],
  ["Nurse, before you go, please take this…", "pillow off my face", "catheter and post it to my brother", "secret, and my trousers", "teapot. It isn’t tea"],
  ["The ghost in the east wing is only…", "after the biscuits", "Mother, looking for her teeth", "a tax arrangement", "the lodger. He died owing rent"],
  ["Gideon, my twin brother, has always been…", "the spare", "two weeks behind with the rent", "a bit too good with a needle", "me, on Tuesdays"],
  ["I’d like my ashes to be…", "in everybody’s gravy", "still warm when the arguing starts", "thrown at the tax man", "kept well away from the hoover"],
  ["My will is hidden inside…", "the stuffed badger. Go in from the back", "a pork pie, so be quick", "the wife, legally speaking", "me. Fetch a spoon"],
  ["The last person who asked for money ended up…", "as the hall carpet", "in Parliament", "under the rhubarb, which is thriving", "marrying me"],
  ["What’s that behind you? Good God, it’s…", "the bill", "my first wife, and she’s brought the shovel", "naked", "Keith. We buried Keith"],
  ["The happiest day of my life was…", "the inquest", "when the brakes failed", "her funeral. Lovely ham", "every one spent away from you lot"],
  ["I have only ever loved…", "a horse, and it ended badly", "myself, and even that cooled", "the woman in the photograph with the face cut out", "gin"],
  ["Never trust a man who…", "irons his underpants", "brings his own shovel", "knows how long a body takes to cool", "says he’s only here for the will"],
  ["The noise you hear at night is…", "the plumbing, or Father", "your inheritance escaping", "Hester practising her vows", "something I should have fed"],
  ["I paid Dolores to contact the dead, and they said…", "“Wrong number”", "“He still owes us a tenner”", "“Stop calling this house”", "“Put your trousers on”"],
  ["My greatest achievement was…", "never once being convicted", "outliving four doctors and a parrot", "the lie about the lighthouse", "getting that sofa up the stairs"],
  ["If I’m not dead by morning…", "try the pillow again", "I want my money back", "somebody finish the job properly", "cancel the ham"],
  ["The police never found…", "the head", "the second set of accounts", "their way back out", "a single person who missed him"],
  ["In my bedside drawer you’ll find…", "a finger. Not mine", "something that needs feeding", "teeth, assorted", "the reason the maid left"],
  ["Children, I’m not really your father. Your father is…", "in the wall", "a very disappointed bishop", "that painting", "statistically, the coalman"],
  ["I’d have got away with it, if it weren’t for…", "the smell in July", "my own signature", "that bloody parrot", "all the screaming"],
  ["For my final meal I’d like…", "one of you to taste it first", "somebody I never liked", "a trifle deep enough to hide in", "the evidence"],
];
// For when there are more bots than endings.
const ANY = ["Barry, from the butcher’s", "forty years of cheap sherry", "a very long spoon", "something I did in Whitby", "nobody’s business, frankly", "the usual. Blood, mostly", "a cupboard full of teeth", "ask the undertaker. He knows"], GASP = "Urrrgh. Hhhhk. (thud)";
const tidy = t => String(t).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202f\u2060-\u206f]/g, " ").replace(/\s+/g, " ").trim().slice(0, LONG);
function fresh(M, k) { M.ph = "write"; M.t = 0; M.line = k.pick(LINES.map((_, i) => i).filter(i => !M.used.includes(i))); M.used.push(M.line); M.w = Array(k.n).fill(""); M.fin = Array(k.n).fill(0); M.order = null; M.v = Array(k.n).fill(null); M.res = null; M.stock = k.shuffle(LINES[M.line].slice(1)).concat(k.shuffle(ANY)); M.plan = Array.from({ length: k.n }, () => 2500 + k.rnd() * 7500); }
W.add({
  id: "last-words", name: "Last Words", kind: "bluff", ms: ROUNDS * (WRITE + VOTE + SHOW) + 5000,
  how: ["Finish Mortimer’s dying sentence on your phone.", "Then vote for the best one. Every vote is a point."],
  begin(k) { const M = { n: k.n, round: 0, pts: Array(k.n).fill(0), quick: Array(k.n).fill(0), used: [] }; fresh(M, k); return M; },
  tick(M, ms, k) {
    M.t += ms; const all = Array.from({ length: k.n }, (_, i) => i);
    if (M.ph === "write") {
      all.forEach(s => { if (k.bot(s) && !M.fin[s] && M.t > M.plan[s]) { if (!M.w[s]) M.w[s] = M.stock.shift() || GASP; M.fin[s] = M.t; k.changed(); } });
      if (M.t >= WRITE || M.fin.every(Boolean)) { all.forEach(s => { M.quick[s] += 1 - (M.fin[s] || WRITE) / WRITE; if (!M.w[s]) M.w[s] = GASP; }); M.order = k.shuffle(all); M.ph = "vote"; M.t = 0; M.plan = all.map(() => 4000 + k.rnd() * 7000); k.say("vote"); k.changed(); }
    } else if (M.ph === "vote") {
      all.forEach(s => { if (k.bot(s) && M.v[s] == null && M.t > M.plan[s]) { const l = all.filter(i => M.order[i] !== s && M.w[M.order[i]] !== GASP); M.v[s] = l.length ? k.pick(l) : all.find(i => M.order[i] !== s); k.changed(); } });
      if (M.t >= VOTE || (M.t > 1500 && M.v.every(v => v != null))) { const got = M.order.map((_, i) => M.v.filter(v => v === i).length); got.forEach((v, i) => { M.pts[M.order[i]] += v; }); M.res = { got, top: Math.max(...got) }; M.ph = "show"; M.t = 0; k.say("reveal"); k.changed(); }
    } else if (M.t >= SHOW) { if (++M.round >= ROUNDS) { M.round = ROUNDS - 1; M.done = 1; } else fresh(M, k); k.changed(); }
  },
  // m.w: what's been written so far. m.f: finished. m.g: the number of the one they're voting for.
  act(M, s, m, k) {
    if (M.ph === "write" && !M.fin[s] && typeof m.w === "string" && m.r === M.round) { M.w[s] = tidy(m.w); if (m.f && M.w[s]) { M.fin[s] = M.t; k.say("scratch", { s }); k.changed(); } return; }
    if (M.ph === "vote" && M.v[s] == null && Number.isInteger(m.g) && m.g >= 0 && m.g < M.n && M.order[m.g] !== s) { M.v[s] = m.g; k.changed(); return; } return false;
  },
  over: M => !!M.done,
  // Level on votes? Whoever wrote theirs sooner.
  scores: M => M.pts.map((p, s) => p + M.quick[s] / (ROUNDS + 1)), score: (M, s) => `${M.pts[s]} vote${M.pts[s] === 1 ? "" : "s"}`,
  pub: M => ({ ph: M.ph, t: M.t, round: M.round, rounds: ROUNDS, line: M.line, left: Math.max(0, (M.ph === "write" ? WRITE : M.ph === "vote" ? VOTE : 0) - M.t), fin: M.ph === "vote" ? M.v.map(v => v == null ? 0 : 1) : M.fin.map(f => f ? 1 : 0), l: M.ph === "write" ? null : M.order.map(s => M.w[s]), pts: M.pts, res: M.res, by: M.ph === "show" ? M.order : null, v: M.ph === "show" ? M.v : null }),
  priv: (M, s) => ({ w: M.ph === "write" ? M.w[s] : "", mine: M.order ? M.order.indexOf(s) : null, v: M.v[s] }),
  tv(who) {
    let shown = 0, was = "", all = 0;
    const lines = (c, t, size, wide) => { c.font = `${size}px "EB Garamond","IM Fell English",Georgia,serif`; const o = []; let l = ""; t.split(" ").forEach(w => { while (c.measureText(w).width > wide && w.length > 4) { let i = w.length; while (i > 4 && c.measureText(w.slice(0, i)).width > wide) i--; if (l) { o.push(l); l = ""; } o.push(w.slice(0, i)); w = w.slice(i); } const q = l ? l + " " + w : w; if (c.measureText(q).width > wide && l) { o.push(l); l = w; } else l = q; }); o.push(l); return o; };
    const block = (c, t, x, y, size, wide, col, high = 1.05) => { const l = lines(c, t, size, wide); l.forEach((q, i) => W.text(c, q, x, y + i * size * high, size, col, "left")); return l.length * size * high; };
    return function draw(c, M, dt) {
      const n = who.length, key = M.ph + M.round; all += dt; if (key !== was) { was = key; shown = M.t; } else shown += dt; W.cover(c, "m-deathbed", 0, 0, 1600, 900); const say = `“${LINES[M.line][0]}`;
      if (M.ph === "write") {
        c.fillStyle = "rgba(8,5,4,.35)"; c.fillRect(620, 0, 980, 900); const h = block(c, say, 690, 190, 76, 840, "#fff3dc"); W.text(c, "Finish it on your phone.", 690, 190 + h + 20, 36, "#c9b48d", "left"); W.text(c, Math.ceil(M.left / 1000), 1510, 74, 76, M.left < 10000 ? "#ff6b55" : "#efb94f"); W.text(c, `Last words, ${M.round + 1} of ${M.rounds}`, 690, 76, 32, "#c9b48d", "left");
        const cols = n > 4 ? 4 : n; who.forEach((p, s) => { const x = 740 + (s % cols) * 212, y = (n > 4 ? 610 : 700) + Math.floor(s / cols) * 160, f = M.fin[s]; W.face(c, p, x, y, 46, f ? "#8fe04a" : undefined); W.text(c, p.name, x, y + 72, 28, "#fff3dc", "center", undefined, 200); if (f) W.text(c, "✓", x + 44, y - 32, 48, "#8fe04a"); else { const u = Math.floor(all / 350 + s) % 4; W.text(c, ".".repeat(u), x + 52, y + 4, 46, "#efb94f", "left"); } }); return;
      }
      c.fillStyle = "rgba(8,5,4,.72)"; c.fillRect(0, 0, 1600, 900); block(c, say, 450, 66, lines(c, say, 52, 1000).length > 1 ? 42 : 52, 1000, "#fff3dc"); if (M.left) W.text(c, Math.ceil(M.left / 1000), 1520, 70, 72, M.left < 6000 ? "#ff6b55" : "#efb94f"); const open = M.ph === "show", rows = Math.ceil(n / 2), gh = 660 / rows, box = gh - 16, order = M.l.map((_, i) => i), turn = open ? order.slice().sort((a, b) => M.res.got[a] - M.res.got[b]) : null;
      order.forEach(i => {
        const x = 40 + (i % 2) * 765, y = 138 + Math.floor(i / 2) * gh, w = i === n - 1 && n % 2 ? 1520 : 750, up = open && shown > 500 + turn.indexOf(i) * 900, win = up && M.res.top > 0 && M.res.got[i] === M.res.top; if (!open && shown < i * 350) return; W.panel(c, x, y, w, box, win ? "rgba(107,16,20,.94)" : "rgba(28,17,11,.94)", win ? "#efb94f" : undefined); W.text(c, i + 1, x + 42, y + box / 2, 52, "#efb94f");
        let size = 42; const room = w - (open ? 230 : 110); while (size > 20 && lines(c, M.l[i], size, room).length * size * 1.05 > box - (open ? 66 : 24)) size -= 2; const l = lines(c, M.l[i], size, room), h = l.length * size * 1.05, y0 = y + (box - (open ? 46 : 0)) / 2 - h / 2 + size * .55; l.forEach((q, j) => W.text(c, q, x + 86, y0 + j * size * 1.05, size, "#fff3dc", "left"));
        if (up) { const s = M.by[i], fans = M.v.map((v, q) => v === i ? q : -1).filter(q => q >= 0); W.face(c, who[s], x + 104, y + box - 27, 20); W.text(c, who[s].name, x + 134, y + box - 26, 28, "#efb94f", "left", undefined, 200); fans.forEach((q, j) => W.face(c, who[q], x + 366 + j * 42, y + box - 27, 18)); W.text(c, M.res.got[i] ? `+${M.res.got[i]}` : "0", x + w - 28, y + box / 2 - 8, 58, win ? "#efb94f" : "#c9b48d", "right"); }
      });
      W.text(c, open ? "" : "Vote on your phone. You can’t pick your own.", 60, 846, 34, "#c9b48d", "left"); if (!open) who.forEach((p, s) => W.face(c, p, 1555 - (n - 1 - s) * 66, 846, 27, M.fin[s] ? "#8fe04a" : "#4d351c"));
    };
  },
  phone(el, x) {
    el.innerHTML = `<div class="lw"><style>#twMini .lw .q{font:italic 400 27px/1.12 "EB Garamond","IM Fell English",Georgia,serif;color:#efb94f}#twMini .lw textarea{font:500 21px/1.25 "Alegreya Sans",system-ui;color:#2a1a10;background:linear-gradient(#f4e7c9,#dcc695);border:0;border-radius:7px;padding:11px 13px;width:100%;box-sizing:border-box;height:104px;resize:none;touch-action:manipulation;-webkit-user-select:text;user-select:text}#twMini .lw .ok{min-height:62px;font-size:27px;background:#a8131b;border-color:#e0563f;touch-action:manipulation}#twMini .lw .ok:disabled{opacity:.4}#twMini .lw .gl{flex:1;min-height:0;display:grid;gap:7px;align-content:center;grid-auto-rows:max-content}#twMini .lw .gl button{font:700 17px/1.12 "Alegreya Sans",system-ui;min-height:min(62px,8.2vh);height:auto;padding:4px 10px;touch-action:manipulation;text-align:left;overflow-wrap:anywhere}#twMini .lw .sub{min-height:0}@media(max-height:600px){#twMini .lw .q{font-size:22px}#twMini .lw .gl{gap:5px}#twMini .lw .gl button{font-size:15.5px;line-height:1.05}#twMini .lw textarea{height:84px}}@media(orientation:landscape) and (max-height:600px){#twMini .lw .gl{grid-template-columns:1fr 1fr}#twMini .lw .gl button{min-height:min(56px,12vh)}}</style><p class="hd"></p><p class="q"></p><textarea maxlength="${LONG}" rows="3" autocomplete="off" autocapitalize="sentences" enterkeyhint="done" aria-label="Finish the sentence"></textarea><button type="button" class="ok">Those are my last words</button><p class="sub"></p><div class="gl"></div></div>`;
    const hd = el.querySelector(".hd"), q = el.querySelector(".q"), ta = el.querySelector("textarea"), ok = el.querySelector(".ok"), sub = el.querySelector(".sub"), gl = el.querySelector(".gl"); let M0 = null, P0 = null, key = "", fin = 0, mine = null, sent = "", timer = 0;
    const send = f => { const w = ta.value.slice(0, LONG); if (!f && w === sent) return; sent = w; x.send({ r: M0.round, w, f: f ? 1 : 0 }); }, can = () => M0 && M0.ph === "write" && !fin, done = () => { if (!can() || !ta.value.trim()) return; fin = 1; send(1); ta.blur(); x.buzz(40); paint(); };
    ta.addEventListener("input", () => { if (/\n/.test(ta.value)) { ta.value = ta.value.replace(/\n/g, " "); } paint(); }); ta.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); done(); } }); ok.onclick = done; timer = setInterval(() => { if (can()) send(); }, 2000); // so nothing is lost if the time runs out
    gl.addEventListener("click", e => { const b = e.target.closest("button"); if (!b || b.disabled || mine != null) return; mine = +b.dataset.g; x.send({ g: mine }); x.buzz(30); paint(); });
    function paint() {
      const M = M0, me = x.seat, write = M.ph === "write", own = P0 ? P0.mine : null, v = P0 && P0.v != null ? P0.v : mine; q.textContent = `“${LINES[M.line][0]}`; ta.style.display = ok.style.display = write && !fin ? "" : "none"; ok.disabled = !ta.value.trim(); q.style.display = M.ph === "show" ? "none" : ""; const got = M.res && M.by ? M.res.got[M.by.indexOf(me)] : 0;
      hd.textContent = write ? fin ? "Written" : "Finish it" : M.ph === "vote" ? v != null ? "Voted" : "Which is best?" : got ? `${got} vote${got > 1 ? "s" : ""} for you` : "No votes. Shame"; sub.textContent = write ? fin ? "Keep a straight face." : "" : M.ph === "vote" ? v != null ? "Watch the TV." : "" : "Watch the TV.";
      const h = M.ph === "vote" && own != null ? M.l.map((_, i) => i === own ? "" : `<button type="button" data-g="${i}" class="${v === i ? "sel" : ""}" ${v != null ? "disabled" : ""}></button>`).join("") : ""; if (gl._h !== h) { gl._h = h; gl.innerHTML = h; gl.querySelectorAll("button").forEach(b => { b.textContent = `${+b.dataset.g + 1}. ${M.l[+b.dataset.g]}`; }); gl.style.display = h ? "" : "none"; for (let z = 17; z > 12 && h && gl.scrollHeight > gl.clientHeight + 1; z--) gl.querySelectorAll("button").forEach(b => { b.style.fontSize = z - 1 + "px"; }); } gl.style.display = h ? "" : "none";
    }
    return { draw(M, P) { M0 = M; if (P) P0 = P; const k = M.ph + M.round; if (k !== key) { key = k; mine = null; fin = 0; if (M.ph === "write") { ta.value = sent = P && P.w || ""; } else { ta.blur(); x.buzz(30); } } if (M.ph === "write" && M.fin[x.seat]) fin = 1; paint(); }, end() { clearInterval(timer); } };
  },
});
})();
