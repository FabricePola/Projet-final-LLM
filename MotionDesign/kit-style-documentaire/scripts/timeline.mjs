// timeline.mjs — la timeline du film découpée en scènes.
// Écrit renders/chapters.txt (chapitres FFMETADATA, un par scène) et TIMELINE.md (temps + une image
// par scène). Avec une vidéo : extrait les images et intègre les chapitres dans <vidéo>-chapitres.mp4.
// Usage : node scripts/timeline.mjs [renders/film.mp4]
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const plan = JSON.parse(fs.readFileSync("plan.json", "utf8"));
const timing = JSON.parse(fs.readFileSync("timing.json", "utf8"));
const info = Object.fromEntries(plan.scenes.map((s) => [s.id, s]));
const scenes = timing.scenes.map((s, i, a) => ({ ...info[s.id], ...s, n: i + 1, end: i + 1 < a.length ? a[i + 1].start : timing.total }));
const tc = (t) => `${Math.floor(t / 60)}:${(t - Math.floor(t / 60) * 60).toFixed(1).padStart(4, "0")}`;
const esc = (v) => v.replace(/([=;#\\\n])/g, "\\$1");

let meta = `;FFMETADATA1\ntitle=${esc(plan.title)}\n`;
for (const s of scenes)
  meta += `\n[CHAPTER]\nTIMEBASE=1/1000\nSTART=${Math.round(s.start * 1000)}\nEND=${Math.round(s.end * 1000)}\ntitle=${esc(`${String(s.n).padStart(2, "0")} · ${s.title}`)}\n`;
fs.mkdirSync("renders", { recursive: true });
fs.writeFileSync("renders/chapters.txt", meta);

const video = process.argv[2];
if (video) {
  fs.mkdirSync("renders/timeline", { recursive: true });
  for (const s of scenes) {
    const at = s.still ?? (s.start + s.end) / 2; // "still": instant choisi dans plan.json
    execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", at.toFixed(2), "-i", video, "-frames:v", "1", "-vf", "scale=384:-2", "-q:v", "3", `renders/timeline/${s.id}.jpg`]);
  }
  const out = video.replace(/\.mp4$/, "") + "-chapitres.mp4";
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", video, "-i", "renders/chapters.txt", "-map", "0", "-map_metadata", "1", "-map_chapters", "1", "-c", "copy", "-movflags", "+faststart", out]);
  console.log("chapitres intégrés :", out);
}

let md = `# Timeline — « ${plan.title} »\n\nDurée totale ${tc(timing.total)} · ${scenes.length} scènes.\n`;
let lastAct = null;
for (const s of scenes) {
  if (s.act !== lastAct) {
    md += `\n## Acte ${s.act ?? "—"} — ${s.actTitle ?? ""}\n\n| # | Début | Fin | Durée | Scène | Aperçu |\n|---|---|---|---|---|---|\n`;
    lastAct = s.act;
  }
  const img = video ? `![${s.id}](renders/timeline/${s.id}.jpg)` : "";
  md += `| ${String(s.n).padStart(2, "0")} | ${tc(s.start)} | ${tc(s.end)} | ${(s.end - s.start).toFixed(1)} s | **${s.title ?? s.id}**<br>${s.detail ?? ""}<br>\`compositions/${s.id}.html\` | ${img} |\n`;
}
md += `\nLes fondus enchaînés font commencer chaque scène ${plan.rhythm.xfade} s avant son début de chapitre.\n`;
fs.writeFileSync("TIMELINE.md", md);
console.log(scenes.map((s) => `${tc(s.start)}  ${s.id}  ${s.title ?? ""}`).join("\n"));
