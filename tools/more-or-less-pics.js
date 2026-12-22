/* Fetches the pictures More or Less uses: Microsoft's Fluent 3D emoji (MIT licence), from the npm package
   @lobehub/fluent-emoji-3d. Run it after adding a fact with a new picture:   node tools/more-or-less-pics.js */
const fs = require("fs"), os = require("os"), path = require("path"), { execFileSync } = require("child_process");
const DIR = path.join(__dirname, "../games/more-or-less"), OUT = path.join(DIR, "pics");
const { parse } = require(path.join(DIR, "facts.js"));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "emoji-"));
execFileSync("npm", ["pack", "@lobehub/fluent-emoji-3d@1.1.0", "--silent"], { cwd: tmp });
execFileSync("tar", ["xzf", fs.readdirSync(tmp).find(f => f.endsWith(".tgz"))], { cwd: tmp });
const src = path.join(tmp, "package/assets");
fs.mkdirSync(OUT, { recursive: true });
const want = new Set([...parse(fs.readFileSync(path.join(DIR, "facts.txt"), "utf8")).map(f => f.pic), "1f3c6"]), missing = [];
for (const p of want) {
  const from = [p, p + "-fe0f"].map(n => path.join(src, n + ".webp")).find(f => fs.existsSync(f));
  if (from) fs.copyFileSync(from, path.join(OUT, p + ".webp")); else missing.push(p);
}
for (const f of fs.readdirSync(OUT)) if (f.endsWith(".webp") && !want.has(f.slice(0, -5))) fs.unlinkSync(path.join(OUT, f));
fs.rmSync(tmp, { recursive: true });
console.log(want.size - missing.length, "pictures.", missing.length ? "No picture for: " + missing.join(", ") : "");
