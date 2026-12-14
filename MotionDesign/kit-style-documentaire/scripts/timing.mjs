// timing.mjs — la voix est l'horloge.
// Lit plan.json (+ audio_meta.json quand les voix existent) et écrit timing.json :
// début et durée de chaque scène, et l'instant de chaque ligne de voix dans sa scène.
//   durée d'une scène = attaque + voix (+ pauses entre ses lignes) + respiration
//   attaque : rhythm.leadFirst (1re scène), rhythm.leadAct (début d'acte), sinon rhythm.lead
// Une scène sans voix donne sa durée avec "dur". Une scène avec plusieurs lignes :
//   "lines": [{ "voice": "s18a" }, { "voice": "s18b", "pause": 2.4 }, ...]
// Usage : node scripts/timing.mjs
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const plan = JSON.parse(readFileSync("plan.json", "utf8"));
const R = plan.rhythm;
const meta = existsSync("audio_meta.json") ? JSON.parse(readFileSync("audio_meta.json", "utf8")) : { voices: [] };
const d = Object.fromEntries(meta.voices.map((v) => [v.id, v.duration_s]));
const r2 = (v) => +v.toFixed(2);

let t = 0;
const scenes = plan.scenes.map((s, i) => {
  const lead = i === 0 ? R.leadFirst : s.actStart ? R.leadAct : R.lead;
  const lines = s.lines || (s.voice ? [{ voice: s.voice }] : []);
  const at = {};
  let k = lead;
  lines.forEach((l, j) => {
    if (!(l.voice in d)) throw new Error(`${s.id}: voix « ${l.voice} » absente de audio_meta.json`);
    if (j > 0) k += l.pause ?? R.pause;
    at[l.voice] = r2(k);
    k += d[l.voice];
  });
  if (!lines.length && s.dur == null) throw new Error(`${s.id}: ni voix ni "dur"`);
  const dur = r2(s.dur ?? k + (s.tail ?? R.tail));
  const out = { id: s.id, start: r2(t), dur, lines: at };
  t += dur;
  return out;
});
const total = r2(t + R.endBlack);
writeFileSync("timing.json", JSON.stringify({ total, scenes, d }, null, 1));
for (const s of scenes) console.log(s.id.padEnd(4), String(s.start).padStart(7), String(s.dur).padStart(6), JSON.stringify(s.lines));
console.log("total", total, "s =", Math.round(total * (plan.fps || 24)), "images");
