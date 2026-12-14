// Découpe et met au format chaque plan vidéo (1920×1080, 24 im/s, sans son) dans assets/film/.
import { spawnSync } from "node:child_process"; import { mkdirSync } from "node:fs";
import { SHOTS, TOTAL } from "./plan.mjs";
mkdirSync("assets/film", { recursive: true });
const only = process.argv.slice(2);
for (const s of SHOTS.filter((s) => s.src && (!only.length || only.includes(s.id)))) {
  const gen = s.src.startsWith("assets/");
  let vf = gen ? "scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080,unsharp=5:5:0.4" : "null";
  if (s.crop) vf = `crop=iw/${s.crop}:ih/${s.crop}:(iw-ow)/2:ih-oh,scale=1920:1080:flags=lanczos`;
  if (s.max) vf = `trim=duration=${s.max},setpts=PTS-STARTPTS,${vf},tpad=stop_mode=clone:stop_duration=6`;
  const r = spawnSync("ffmpeg", ["-y", "-v", "error", "-ss", String(s.at), "-i", s.src, "-an", "-vf", `${vf},fps=24,format=yuv420p`, "-frames:v", String(s.frames), "-c:v", "libx264", "-crf", "14", "-preset", "medium", "-g", "12", "-movflags", "+faststart", `assets/film/${s.id}.mp4`], { encoding: "utf8" });
  const n = spawnSync("ffprobe", ["-v", "error", "-count_frames", "-select_streams", "v", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", `assets/film/${s.id}.mp4`], { encoding: "utf8" }).stdout.trim();
  console.log(s.id, s.start.toFixed(2), s.frames, n === String(s.frames) ? "ok" : `!! ${n} images ${r.stderr.slice(0, 200)}`);
}
console.log("total", TOTAL);
