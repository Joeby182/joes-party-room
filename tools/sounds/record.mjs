// Records the announcer lines (lines.json, and lines-library.json for future games) and made-to-order effects (effects.json) with ElevenLabs.
//   node tools/sounds/record.mjs voices [pack or pack:cue ...]   |   node tools/sounds/record.mjs effects [name ...]
// Raw takes go to tools/sounds/raw/ (not committed) and existing ones are kept, so a re-run only
// records what is new. Then run build.py. The API key is never stored here: set ELEVENLABS_API_KEY,
// or let the environment add the xi-api-key header.
import fs from "fs"; import path from "path"; import crypto from "crypto"; import { execFile } from "child_process";
const DIR = path.dirname(new URL(import.meta.url).pathname), RAW = path.join(DIR, "raw");
const [, , what, ...only] = process.argv;
const read = f => JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8"));
export const takeName = text => crypto.createHash("sha1").update(text).digest("hex").slice(0, 10);
let cost = 0;
const post = (url, body, out) => new Promise((res, rej) => {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const key = process.env.ELEVENLABS_API_KEY ? ["-H", "xi-api-key: " + process.env.ELEVENLABS_API_KEY] : [];
  execFile("curl", ["-sS", "--retry", "3", "--retry-all-errors", "-m", "90", "-D", "-", "-o", out + ".part", "-H", "content-type: application/json", ...key, "-d", JSON.stringify(body), "https://api.elevenlabs.io/v1/" + url], (e, head) => {
    const codes = [...String(head).matchAll(/^HTTP\/\S+ (\d+)/gm)], ok = !e && codes.length && codes.at(-1)[1] === "200";
    if (!ok) { const msg = fs.existsSync(out + ".part") ? fs.readFileSync(out + ".part", "utf8").slice(0, 300) : String(e); fs.rmSync(out + ".part", { force: true }); return rej(new Error(msg)); }
    cost += +(/^character-cost: (\d+)/im.exec(head) || [0, 0])[1];
    fs.renameSync(out + ".part", out); res();
  });
});
const jobs = [];
if (what === "voices") {
  for (const [pack, d] of Object.entries({ ...read("lines.json"), ...read("lines-library.json") })) {
    for (const [cue, lines] of Object.entries(d.cues)) for (const text of lines) {
      if (only.length && !only.includes(pack) && !only.includes(pack + ":" + cue)) continue; // host:minds-top records just that cue
      const out = path.join(RAW, "voice", pack, `${cue}-${takeName(text)}.mp3`);
      const say = [(d.tags && d.tags[cue]) ?? d.tag, text].filter(Boolean).join(" ");
      if (!fs.existsSync(out)) jobs.push(() => post(`text-to-speech/${d.voice}?output_format=mp3_44100_128`, { text: say, model_id: "eleven_v3", language_code: "en", voice_settings: { stability: d.stability ?? .5 } }, out));
    }
  }
} else if (what === "effects") {
  for (const [name, d] of Object.entries(read("effects.json"))) {
    if (!d.prompt || (only.length && !only.includes(name))) continue;
    for (let i = 1; i <= (d.takes || 1); i++) {
      const out = path.join(RAW, "fx", `${name}-${i}.mp3`);
      if (!fs.existsSync(out)) jobs.push(() => post("sound-generation?output_format=mp3_44100_128", { text: d.prompt, duration_seconds: d.secs, prompt_influence: d.influence ?? .5, ...(d.loop ? { loop: true, model_id: "eleven_text_to_sound_v2" } : {}) }, out));
    }
  }
} else { console.log("voices or effects?"); process.exit(1); }
const total = jobs.length; let bad = 0;
await Promise.all(Array.from({ length: 3 }, async () => { while (jobs.length) { try { await jobs.shift()(); } catch (e) { bad++; console.log("FAILED", e.message); } } }));
console.log(`${total - bad} of ${total} recorded, ${cost} credits`);
