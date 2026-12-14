import { readFileSync, writeFileSync } from "node:fs";
const T = JSON.parse(readFileSync("timing.json", "utf8"));
const X = 0.5;
const r2 = (v) => +v.toFixed(2);
const total = r2(T.total + 0.6);
let hosts = "", voices = "";
T.scenes.forEach((s, i) => {
  const x = i === 0 ? 0 : X;
  hosts += `      <div id="${s.id}" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${r2(s.start - x)}" data-duration="${r2(s.dur + x + (i === T.scenes.length - 1 ? 0.6 : 0))}" data-track-index="${1 + (i % 2)}" data-track-kind="graphics" data-width="1920" data-height="1080" style="z-index:${i + 1}"></div>\n`;
  if (s.lines) for (const [id, at] of Object.entries(s.lines)) voices += `      <audio id="vo-${id}" class="clip" src="assets/voice/${id}.wav" data-start="${r2(s.start + at)}" data-duration="${r2(T.d[id])}" data-track-index="3" data-volume="1"></audio>\n`;
  else voices += `      <audio id="vo-${s.id}" class="clip" src="assets/voice/${s.id}.wav" data-start="${r2(s.start + s.voiceAt)}" data-duration="${r2(s.voiceDur)}" data-track-index="3" data-volume="1"></audio>\n`;
});
const music = [
  { id: "mu-1", src: "m1-origines.mp3", start: 0, dur: 47.3, ms: 0, track: 4, fi: 1.5, fo: 2.0 },
  { id: "mu-2", src: "m2-premieres.mp3", start: 45.8, dur: 55.3, ms: 0, track: 5, fi: 1.5, fo: 2.0 },
  { id: "mu-3", src: "m3-international.mp3", start: 100.0, dur: 57.3, ms: 0, track: 4, fi: 2.0, fo: 2.0 },
  { id: "mu-4", src: "m4-technologie.mp3", start: 156.0, dur: 57.7, ms: 0, track: 5, fi: 2.0, fo: 2.5 },
  { id: "mu-4b", src: "m4-technologie.mp3", start: 211.7, dur: 39.9, ms: 14.0, track: 4, fi: 2.5, fo: 2.5 },
  { id: "mu-5", src: "m5-vision.mp3", start: 249.2, dur: 44.7, ms: 54.0, track: 5, fi: 2.5, fo: 1.6 },
  { id: "mu-5b", src: "m5-vision.mp3", start: 295.3, dur: r2(total - 295.3), ms: 100.1, track: 4, fi: 0.5, fo: 3.5 },
];
let mus = music.map((m) => `      <audio id="${m.id}" class="clip" src="assets/music/${m.src}" data-start="${m.start}" data-duration="${m.dur}" data-media-start="${m.ms}" data-track-index="${m.track}" data-volume="0.16" data-fade-in="${m.fi}" data-fade-out="${m.fo}"></audio>`).join("\n");
const html = `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <title>Créer l'intangible, transformer le réel — Fabrice Tachago Pola</title>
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
      <audio id="vo" class="clip" src="assets/voice/narration.wav" data-start="0" data-duration="311.08" data-track-index="3" data-volume="1"></audio>
      <!-- original score -->
${mus}
      <!-- sound design -->
<!--SFX-->
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
const sfxList = [
  ["sfx-w1", "whoosh-short", 78.1, 0.57, 0.5],
  ["sfx-t1", "typing", 35.0, 1.5, 0.22],
  ["sfx-t2", "typing", 54.2, 1.5, 0.2],
  ["sfx-w2", "whoosh-cinematic", 110.1, 3.2, 0.45],
  ["sfx-p1", "pop", 142.85, 0.72, 0.5],
  ["sfx-w3", "whoosh", 145.0, 0.57, 0.55],
  ["sfx-p2", "pop", 163.45, 0.72, 0.45],
  ["sfx-p3", "pop", 165.55, 0.72, 0.45],
  ["sfx-p4", "pop", 197.15, 0.72, 0.5],
  ["sfx-r1", "riser", 291.75, 3.5, 0.5],
  ["sfx-i1", "impact-bass-1", 295.15, 2.1, 0.6],
];
const sfxHtml =
  "<!--SFX-->\n" +
  sfxList.map(([id, f, st, d, v]) => `      <audio id="${id}" class="clip" src="assets/sfx/${f}.mp3" data-start="${st}" data-duration="${d}" data-track-index="${id === "sfx-i1" ? 7 : 6}" data-volume="${v}"></audio>`).join("\n") +
  "\n<!--/SFX-->";
writeFileSync("index.html", html.replace("<!--SFX-->", sfxHtml));
console.log("total", total);
