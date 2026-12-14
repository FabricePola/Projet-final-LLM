// V6 index (same layout as V5): scenes back to back (hard cuts, no 0.5 s overlap), so each scene's local time equals the voice offsets in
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

const st = (id) => T.scenes.find((x) => x.id === id).start;
// music cues anchored on scene starts (same musical placement as V5, adapted to the shorter scenes)
const A1 = st("s04"), A2 = st("s07"), A3 = st("s10") + 6.08, A4 = st("s14") - 1.26, A5 = st("s16") - 1.46, A6 = st("s18") + 17.84;
const seg = (id, src, start, end, ms, track, fi, fo, vol, max) => ({ id, src, start: r2(start), dur: r2(Math.min(end - start, max - ms - 0.05)), ms, track, fi, fo, vol });
const music = [
  seg("mu-1", "m1-origines.mp3", 0, A1 + 1.53, 0, 4, 1.5, 2.0, 0, 58.17),
  seg("mu-2", "m2-premieres.mp3", A1 - 1.47, A2 + 0.98, 0, 5, 1.5, 2.0, 0, 55.32),
  seg("mu-3", "m3-international.mp3", A2 - 1.02, A3 + 2, 0, 4, 2.0, 2.0, 0, 57.31),
  seg("mu-4", "m4-technologie.mp3", A3, A4 + 2, 0, 5, 2.0, 2.5, 0, 57.7),
  seg("mu-4b", "m4-technologie.mp3", A4, A5 + 3.9, 14.0, 4, 2.5, 2.5, 0, 57.7),
  seg("mu-5", "m5-vision.mp3", A5, A6 - 1.1, 34.5, 5, 2.5, 1.6, 0, 117.26),
  seg("mu-5b", "m5-vision.mp3", A6, total, 100.1, 4, 0.3, 1.6, 0.45, 117.26),
];
const mus = music.map((m) => `      <audio id="${m.id}" class="clip" src="assets/music/${m.src}" data-start="${m.start}" data-duration="${m.dur}" data-media-start="${m.ms}" data-track-index="${m.track}" data-volume="${m.vol || 0.16}" data-fade-in="${m.fi}" data-fade-out="${m.fo}"></audio>`).join("\n");
const sfxList = [
  // [id, file, start, dur, volume, media-start]
  ["sfx-w1", "whoosh-short", r2(st("s06") - 0.02), 0.57, 0.45, 0],
  ["sfx-r1", "riser", r2(st("s18") + 15.44), 2.4, 0.5, 1.1],
  ["sfx-i1", "impact-bass-1", r2(st("s18") + 17.79), 2.1, 0.6, 0],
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
