import { readFileSync, writeFileSync } from "node:fs";
const m = JSON.parse(readFileSync("audio_meta.json", "utf8"));
const d = Object.fromEntries(m.voices.map((v) => [v.id, v.duration_s]));
const actStart = new Set(["s04", "s06", "s08", "s10", "s12", "s14", "s17", "s18"]);
const order = ["s01","s02","s03","s04","s05","s06","s07","s08","s09","s10","s11","s12","s13","s14","s15","s16","s17"];
let t = 0; const scenes = [];
for (const id of order) {
  const lead = id === "s01" ? 2.4 : actStart.has(id) ? 1.0 : 0.5;
  const dur = +(lead + d[id] + 0.6).toFixed(2);
  scenes.push({ id, start: +t.toFixed(2), dur, voiceAt: lead, voiceDur: d[id] });
  t += dur;
}
// s18: montage + reveal
const s18 = { id: "s18", start: +t.toFixed(2), voiceAt: 1.0, lines: {} };
s18.lines.s18a = 1.0;
s18.lines.s18b = +(1.0 + d.s18a + 2.4).toFixed(2);         // emotional pause before Pola IA
s18.lines.s18c = +(s18.lines.s18b + d.s18b + 1.3).toFixed(2);
s18.lines.s18d = +(s18.lines.s18c + d.s18c + 2.6).toFixed(2);
s18.dur = +(s18.lines.s18d + d.s18d + 4.4).toFixed(2);
scenes.push(s18);
const total = +(t + s18.dur).toFixed(2);
writeFileSync("timing.json", JSON.stringify({ total, scenes, d }, null, 1));
for (const s of scenes) console.log(s.id, s.start, s.dur, s.lines ? JSON.stringify(s.lines) : "");
console.log("total", total);
