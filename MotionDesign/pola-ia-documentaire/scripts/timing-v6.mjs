// V6 timing (V5 without the examples; V3 lines for s05 and s17, new closing line v6_s18a): the voice is still the clock, but scenes may hold extra seconds for legible graphics.
// Writes timing.json { total, scenes:[{id,start,dur,lines:{lineId:offset}}], d:{lineId:duration} }
import { readFileSync, writeFileSync } from "node:fs";
const d = {};
for (const f of ["audio_meta.json", "audio_meta_v5new.json", "audio_meta_v6new.json"]) for (const v of JSON.parse(readFileSync(f, "utf8")).voices) d[v.id] = v.duration_s;
d.v5_s09 = 14.984;
const plan = [
  ["s01", { s01: 2.4 }, 13.87],
  ["s02", { s02: 0.5 }, 15.6],
  ["s03", { s03: 0.5 }, 16.4],
  ["s04", { s04: 1.0 }, 15.45],
  ["s05", { s05: 0.5 }, 13.8],
  ["s06", { s06: 1.0 }, 17.6],
  ["s07", { s07: 0.5 }, 18.6],
  ["s08", { s08: 1.0 }, 12.0],
  ["s09", { v5_s09: 0.5 }, 17.6],
  ["s10", { s10: 1.0 }, 12.4],
  ["s11", { v5_s11: 0.5 }, 17.0],
  ["s12", { s12: 1.0 }, 13.0],
  ["s13", { v5_s13: 0.5 }, 16.0],
  ["s14", { v5_s14: 1.0 }, 13.0],
  ["s15", { s15: 0.5 }, 13.0],
  ["s16", { s16: 0.5 }, 15.0],
  ["s17", { s17: 1.0 }, 22.0],
  ["s18", { v6_s18a: 0.8, s18b: 18.0, s18c: 19.6 }, 28.6],
];
let t = 0;
const scenes = plan.map(([id, lines, dur]) => {
  for (const [l, at] of Object.entries(lines)) if (at + d[l] > dur + 1e-6) throw new Error(`${id}/${l} overruns`);
  const s = { id, start: +t.toFixed(2), dur, lines };
  t += dur;
  return s;
});
const used = Object.fromEntries(plan.flatMap(([, l]) => Object.keys(l)).map((k) => [k, d[k]]));
writeFileSync("timing.json", JSON.stringify({ total: +t.toFixed(2), scenes, d: used }, null, 1));
for (const s of scenes) console.log(s.id.padEnd(4), String(s.start).padStart(7), String(s.dur).padStart(6), JSON.stringify(s.lines));
console.log("total", +t.toFixed(2));
