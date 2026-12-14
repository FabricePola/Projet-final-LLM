// Narration (Gaston). Usage : node scripts/gen-voice.mjs [id …] ; sans argument : toutes les répliques.
import { spawnSync } from "node:child_process";
import { writeFileSync, readFileSync } from "node:fs";
const TTS = "C:/Users/hp/.claude/skills/media-use/audio/scripts/heygen-tts.mjs";
const V = "010423a487a246789a200c47a8dc27e3";
export const L = JSON.parse(readFileSync("scripts/narration.json", "utf8"));
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(L);
for (const id of ids) {
  const r = spawnSync(process.execPath, [TTS, "--voice", V, "--lang", "fr", "-o", `assets/voice/${id}.wav`, "--words", `assets/voice/${id}.words.json`, "--", L[id]], { encoding: "utf8" });
  console.log(id, r.status, r.status ? (r.stdout + r.stderr).slice(0, 400) : "ok");
}
