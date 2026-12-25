/* "Who Killed Uncle Mortimer?": the board. 28 squares across, 20 down. No drawing and no rules in here, so the art tool
 * (tools/mortimer-art/board.py, through board.json), the TV, the phones and the tests all read the same board.
 * A room is [x, y, w, h] in squares. A door is [x, y, side]: the corridor square outside it, and which way you step to go in. */
(function (root) {
"use strict";
const W = 28, H = 20;
const ROOMS = {
  library: { name: "Library", box: [0, 0, 6, 5], doors: [[6, 3, "left"], [3, 5, "up"]], secret: "kitchen" },
  chapel: { name: "Chapel", box: [8, 0, 5, 5], doors: [[7, 1, "right"], [11, 5, "up"]] },
  music: { name: "Music Room", box: [15, 0, 5, 5], doors: [[16, 5, "up"], [20, 1, "left"]] },
  trophy: { name: "Trophy Room", box: [22, 0, 6, 5], doors: [[21, 3, "right"], [24, 5, "up"]], secret: "hothouse" },
  study: { name: "Study", box: [0, 7, 6, 6], doors: [[6, 11, "left"], [2, 6, "down"]] },
  nursery: { name: "Nursery", box: [22, 7, 6, 6], doors: [[21, 8, "right"], [25, 13, "up"]] },
  hothouse: { name: "Hothouse", box: [0, 15, 7, 5], doors: [[7, 17, "left"], [4, 14, "down"]], secret: "trophy" },
  dining: { name: "Dining Room", box: [9, 15, 10, 5], doors: [[11, 14, "down"], [16, 14, "down"], [8, 18, "right"], [19, 18, "left"]] },
  kitchen: { name: "Kitchen", box: [21, 15, 7, 5], doors: [[20, 16, "right"], [23, 14, "down"]], secret: "library" },
};
const HALL = [9, 7, 10, 6]; // the stairs and the envelope. Nobody walks here, except whoever has been thrown out.
const SUSPECTS = { // colour, and the square they start on
  rupert: { name: "Rupert", who: "The eldest son. Owes everybody money.", col: "#c8202f", ink: "#fff", start: [21, 1] },
  cassius: { name: "Cassius", who: "The nephew. Runs a very small cult.", col: "#e8b21c", ink: "#2a1a10", start: [27, 6] },
  hester: { name: "Aunt Hester", who: "The sister. Still in her wedding dress.", col: "#efe8d6", ink: "#2a1a10", start: [20, 19] },
  dolores: { name: "Dolores", who: "The medium. Says he’s still talking.", col: "#138a5c", ink: "#fff", start: [7, 19] },
  ivy: { name: "Nurse Ivy", who: "The nurse. Smiles too much.", col: "#2f68d0", ink: "#fff", start: [0, 13] },
  vivienne: { name: "Vivienne", who: "The fifth wife. Not very sad.", col: "#9147c4", ink: "#fff", start: [6, 1] },
};
const WEAPONS = { knife: { name: "Carving Knife" }, poison: { name: "Poison" }, shovel: { name: "Shovel" }, shears: { name: "Shears" }, poker: { name: "Fire Poker" }, shotgun: { name: "Shotgun" } };
const inBox = (x, y, b) => x >= b[0] && y >= b[1] && x < b[0] + b[2] && y < b[1] + b[3];
const isFloor = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !inBox(x, y, HALL) && !Object.values(ROOMS).some(r => inBox(x, y, r.box));
const sq = (x, y) => x + "," + y, doorAt = {};
for (const [id, r] of Object.entries(ROOMS)) for (const d of r.doors) (doorAt[sq(d[0], d[1])] = doorAt[sq(d[0], d[1])] || []).push(id);
// The step out of a place, or into the next: a place is a room's id or a square, "x,y".
function next(at) { if (ROOMS[at]) return ROOMS[at].doors.map(d => sq(d[0], d[1])); const [x, y] = at.split(",").map(Number); return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(p => isFloor(p[0], p[1])).map(p => sq(p[0], p[1])).concat(doorAt[at] || []); }
/* How far everywhere is from a place: { place: { n, from } }. Going into a room ends the move, so nothing leads through one.
 * full(place) says whether somebody is standing on a square. */
function reach(at, full = () => false) { const seen = { [at]: { n: 0, from: null } }, q = [at]; while (q.length) { const a = q.shift(); if (ROOMS[a] && a !== at) continue; for (const b of next(a)) if (!seen[b] && (ROOMS[b] || !full(b))) { seen[b] = { n: seen[a].n + 1, from: a }; q.push(b); } } return seen; }
const path = (seen, to) => { const l = []; for (let a = to; a; a = seen[a].from) l.unshift(a); return l; };
const api = { W, H, ROOMS, HALL, SUSPECTS, WEAPONS, isFloor, sq, next, reach, path };
if (typeof module !== "undefined") module.exports = api; else root.MortimerMap = api;
})(this);
