// node topics.js : checks games/find-the-imposter/topics.txt (16 or more words a topic, none twice, none too long for the TV).
const fs = require("fs"), path = require("path"), { parse } = require("../../games/find-the-imposter/topics.js");
const list = parse(fs.readFileSync(path.join(__dirname, "../../games/find-the-imposter/topics.txt"), "utf8")); let bad = 0;
const say = (t, m) => { bad++; console.log(`${t}: ${m}`); };
const names = new Set();
for (const t of list) {
  if (names.has(t.name)) say(t.name, "is there twice"); names.add(t.name);
  if (!t.group) say(t.name, "has no group above it");
  if (t.name.length > 28) say(t.name, "the name is too long");
  if (t.words.length < 16) say(t.name, `only ${t.words.length} words`);
  const seen = new Set(); t.words.forEach(w => { const k = w.toLowerCase(); if (seen.has(k)) say(t.name, `"${w}" is there twice`); seen.add(k); if (w.length > 24) say(t.name, `"${w}" is too long`); });
}
console.log(`${list.length} topics in ${new Set(list.map(t => t.group)).size} groups, ${list.reduce((n, t) => n + t.words.length, 0)} words.`, bad ? bad + " BAD" : "all good"); process.exitCode = bad ? 1 : 0;
