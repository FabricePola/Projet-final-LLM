// Met les plans au format du film (1920×1080, 24 im/s, bt709) et extrait les raccords de la V3 à l'image près.
import { spawnSync } from "node:child_process";
import { SHOTS, HANDLES, STILLS, FPS } from "./plan.mjs";
const V3 = "assets/v3/v3.mp4";
const ff = (...a) => { const r = spawnSync("ffmpeg", ["-y", "-v", "error", ...a], { encoding: "utf8" }); if (r.status) throw new Error(r.stderr); };
const count = (f) => +spawnSync("ffprobe", ["-v", "error", "-count_frames", "-select_streams", "v", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", f], { encoding: "utf8" }).stdout.trim();
const ENC = ["-an", "-c:v", "libx264", "-preset", "slow", "-g", "12", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-movflags", "+faststart"];
for (const s of SHOTS.filter((s) => s.src)) {
  const f0 = Math.round(s.at * FPS), out = `assets/film/${s.id}.mp4`;
  ff("-i", `assets/clips/${s.src}.mp4`, "-vf", `trim=start_frame=${f0}:end_frame=${f0 + s.n},setpts=N/${FPS}/TB,scale=1935:1080:in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos,crop=1920:1080,unsharp=5:5:0.4,setsar=1,format=yuv420p`, "-r", String(FPS), ...ENC, "-crf", "8", out);
  const n = count(out); console.log(s.id, n, n === s.n ? "ok" : `!! attendu ${s.n}`);
}
for (const [id, a, b, c = b] of HANDLES) { const out = `assets/raccords/${id}.mp4`; ff("-i", V3, "-vf", `trim=start_frame=${a}:end_frame=${c},setpts=N/${FPS}/TB,tpad=stop=${b - c}:stop_mode=clone`, "-r", String(FPS), ...ENC, "-crf", "2", out); console.log(id, count(out), b - a); }
for (const [id, a] of STILLS) ff("-i", V3, "-vf", `trim=start_frame=${a}:end_frame=${a + 1},scale=in_color_matrix=bt709:in_range=tv,format=rgb24`, "-frames:v", "1", `assets/raccords/${id}.png`);
ff("-i", V3, "-vn", "-c:a", "copy", "assets/v3/son-v3.m4a");
