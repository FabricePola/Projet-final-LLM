// Offline stereo soundtrack (V6 sans exemples): reads every <audio> of index.html (start, duration, media start, volume, fades)
// and mixes them with ffmpeg, so the soundtrack is continuous across render segments. Then it is brought to about
// −16 LUFS with a −1 dBTP ceiling. Output: renders/soundtrack-v6c.wav (48 kHz stereo).
import { readFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
const html = readFileSync("index.html", "utf8");
const root = +html.match(/data-composition-id="main"[^>]*data-duration="([\d.]+)"/)[1];
const tags = [...html.matchAll(/<audio\b([^>]*)>/g)].map((m) => {
  const a = {};
  for (const [, k, v] of m[1].matchAll(/([\w-]+)="([^"]*)"/g)) a[k] = v;
  return a;
});
const args = ["-v", "error", "-y"];
const parts = [];
tags.forEach((t, k) => {
  const st = +t["data-start"], d = +t["data-duration"], ms = +(t["data-media-start"] || 0), v = +(t["data-volume"] || 1);
  const fi = +(t["data-fade-in"] || 0), fo = +(t["data-fade-out"] || 0);
  args.push("-i", t.src);
  let f = `[${k}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=start=${ms}:duration=${d},asetpts=PTS-STARTPTS,volume=${v}`;
  if (fi > 0) f += `,afade=t=in:st=0:d=${fi}`;
  if (fo > 0) f += `,afade=t=out:st=${Math.max(0, d - fo).toFixed(3)}:d=${fo}`;
  f += `,adelay=${Math.round(st * 1000)}:all=1[a${k}]`;
  parts.push(f);
});
const fc = parts.join(";") + ";" + tags.map((_, k) => `[a${k}]`).join("") + `amix=inputs=${tags.length}:normalize=0:dropout_transition=0,apad,atrim=0:${root}[mix]`;
args.push("-filter_complex", fc, "-map", "[mix]", "-c:a", "pcm_f32le", "renders/soundtrack-v6c-raw.wav");
execFileSync("ffmpeg", args, { stdio: "inherit" });
// measure, then gain + limiter
let log = "";
log = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", "renders/soundtrack-v6c-raw.wav", "-af", "ebur128", "-f", "null", "-"], { encoding: "utf8" }).stderr;
const I = +(log.match(/I:\s+(-?[\d.]+) LUFS/g) || []).pop().match(/-?[\d.]+/)[0];
const gain = (-16 - I).toFixed(2);
console.log("tracks", tags.length, "integrated", I, "gain", gain);
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", "renders/soundtrack-v6c-raw.wav", "-af", `volume=${gain}dB,alimiter=limit=0.89:attack=5:release=50:level=false`, "-ar", "48000", "-c:a", "pcm_s16le", "renders/soundtrack-v6c.wav"], { stdio: "inherit" });
