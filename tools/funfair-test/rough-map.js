{
// A plain stand-in board: a ring of 46 with three short cuts.
const nodes = {}, T = "token bin token tent stall token showdown token helter bin token wheel tent token stall token".split(" "); const N = 46;
for (let i = 0; i < N; i++) { const a = i / N * 6.283; nodes["a" + i] = { x: 800 + Math.cos(a) * 620, y: 500 + Math.sin(a) * 360, type: i ? T[i % 16] : "token", next: ["a" + (i + 1) % N] }; }
[5, 16, 26, 36, 43].forEach(i => { nodes["a" + i].booth = true; nodes["a" + i].type = "token"; });
Object.entries(nodes).forEach(([k, n]) => { if (n.type === "helter") n.to = "a" + (+k.slice(1) + 23) % N; });
[[8, 20], [22, 33], [34, 3]].forEach(([a, b], j) => { let prev = "a" + a; const A = nodes[prev], B = nodes["a" + b]; for (let q = 1; q <= 4; q++) { const id = "s" + j + q; nodes[id] = { x: A.x + (B.x - A.x) * q / 5, y: A.y + (B.y - A.y) * q / 5, type: ["token", "tent", "stall", "bin"][q - 1], next: [] }; nodes[prev].next.push(id); prev = id; } nodes[prev].next.push("a" + b); });
const map = { w: 1600, h: 1000, start: "a0", nodes };
if (typeof module !== "undefined") module.exports = map; else window.RoughMap = map;
}
