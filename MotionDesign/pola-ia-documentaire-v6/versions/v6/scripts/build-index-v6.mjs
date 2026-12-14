// V6 (copie séparée) index, built on the v6b timing + the final sentence s18d: scenes back to back (hard cuts, no 0.5 s overlap), so each scene's local time equals the voice offsets in
// timing.json. The narration is one pre-mixed WAV (assets/voice/narration_v6.wav) built here with ffmpeg.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const T = JSON.parse(readFileSync("timing.json", "utf8"));
const r2 = (v) => +v.toFixed(2);
const total = r2(T.total);
let hosts = "";
const lines = [];
T.scenes.forEach((s, i) => {
  hosts += `      <div id="${s.id}" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${r2(s.start)}" data-duration="${r2(s.dur)}" data-track-index="${1 + (i % 2)}" data-track-kind="graphics" data-width="1920" data-height="1080" style="z-index:${i + 1}"></div>\n`;
  for (const [id, at] of Object.entries(s.lines)) lines.push({ id, at: r2(s.start + at), dur: T.d[id] });
});

// ---- narration mix ----
if (!process.argv.includes("--no-mix")) {
  const args = ["-v", "error", "-y"];
  lines.forEach((l) => args.push("-i", `assets/voice/${l.id}.wav`));
  const fc = lines.map((l, k) => `[${k}:a]aresample=44100,aformat=channel_layouts=mono,adelay=${Math.round(l.at * 1000)}:all=1[a${k}]`).join(";") +
    ";" + lines.map((_, k) => `[a${k}]`).join("") + `amix=inputs=${lines.length}:normalize=0:dropout_transition=0,apad,atrim=0:${total}[out]`;
  args.push("-filter_complex", fc, "-map", "[out]", "-ar", "44100", "-ac", "1", "-c:a", "pcm_s16le", "assets/voice/narration_v6.wav");
  execFileSync("ffmpeg", args, { stdio: "inherit" });
}
writeFileSync("voice-lines-v6.json", JSON.stringify(lines, null, 1));

const music = [
  { id: "mu-1", src: "m1-origines.mp3", start: 0, dur: 54.3, ms: 0, track: 4, fi: 1.5, fo: 2.0 },
  { id: "mu-2", src: "m2-premieres.mp3", start: 51.3, dur: 55.3, ms: 0, track: 5, fi: 1.5, fo: 2.0 },
  { id: "mu-3", src: "m3-international.mp3", start: 104.6, dur: 57.3, ms: 0, track: 4, fi: 2.0, fo: 2.0 },
  { id: "mu-4", src: "m4-technologie.mp3", start: 159.9, dur: 57.7, ms: 0, track: 5, fi: 2.0, fo: 2.5 },
  { id: "mu-4b", src: "m4-technologie.mp3", start: 215.6, dur: 43.7, ms: 14.0, track: 4, fi: 2.5, fo: 2.5 },
  { id: "mu-5", src: "m5-vision.mp3", start: 255.4, dur: 64.5, ms: 34.5, track: 5, fi: 2.5, fo: 1.6 },
  { id: "mu-5b", src: "m5-vision.mp3", start: 321.0, dur: r2(total - 321.0), ms: 100.1, track: 4, fi: 0.3, fo: 1.6, vol: 0.45 },
];
const mus = music.map((m) => `      <audio id="${m.id}" class="clip" src="assets/music/${m.src}" data-start="${m.start}" data-duration="${m.dur}" data-media-start="${m.ms}" data-track-index="${m.track}" data-volume="${m.vol || 0.16}" data-fade-in="${m.fi}" data-fade-out="${m.fo}"></audio>`).join("\n");
const sfxList = [
  // [id, file, start, dur, volume, media-start]
  ["sfx-t1", "typing", 22.3, 1.5, 0.2, 0],
  ["sfx-t2", "typing", 23.9, 1.4, 0.2, 0],
  ["sfx-p1", "pop", 77.42, 0.72, 0.5, 0],
  ["sfx-w1", "whoosh-short", 88.0, 0.57, 0.45, 0],
  ["sfx-p2", "pop", 166.42, 0.72, 0.45, 0],
  ["sfx-p3", "pop", 253.16, 0.72, 0.45, 0],
  ["sfx-p4", "pop", 311.76, 0.72, 0.4, 0],
  ["sfx-r1", "riser", 318.6, 2.4, 0.5, 1.1],
  ["sfx-i1", "impact-bass-1", 320.95, 2.1, 0.6, 0],
];
const sfx = sfxList.map(([id, f, st, d, v, ms]) => `      <audio id="${id}" class="clip" src="assets/sfx/${f}.mp3" data-start="${st}" data-duration="${d}"${ms ? ` data-media-start="${ms}"` : ""} data-track-index="${id === "sfx-i1" ? 7 : 6}" data-volume="${v}"></audio>`).join("\n");

const html = `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <title>Créer l'intangible, transformer le réel — Fabrice Tachago Pola (V6)</title>
    <script src="assets/lib/gsap.min.js"></script>
    <script src="assets/lib/three.min.js"></script>
    <script src="assets/lib/topojson-client.min.js"></script>
    <script src="assets/data/world50m.js"></script>
    <script src="assets/js/fx3d.js"></script>
    <script src="assets/js/doc.js"></script>
    <link rel="stylesheet" href="assets/css/doc.css" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: #000; }
      #root { position: relative; width: 1920px; height: 1080px; overflow: hidden; }
      #ground { position: absolute; inset: 0; background: #000; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="1920" data-height="1080">
      <div id="ground"></div>
${hosts}
      <!-- narration -->
      <audio id="vo" class="clip" src="assets/voice/narration_v6.wav" data-start="0" data-duration="${total}" data-track-index="3" data-volume="1"></audio>
      <!-- original score -->
${mus}
      <!-- sound design -->
${sfx}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
writeFileSync("index.html", html);
console.log("total", total, "lines", lines.length);
