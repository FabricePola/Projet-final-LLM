// build-index.mjs — écrit index.html à partir de timing.json et plan.json.
// - une scène = un fichier compositions/<id>.html, monté avec un fondu enchaîné de rhythm.xfade
//   (chaque scène commence xfade s avant son début « voix » et passe au-dessus de la précédente)
// - toutes les lignes de voix sont fusionnées en UNE piste assets/voice/narration.wav (ffmpeg) :
//   une vingtaine de <audio> séparés surchargent le navigateur pendant le rendu
// - musique et effets sonores viennent de plan.json
// Usage : node scripts/timing.mjs && node scripts/build-index.mjs
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const plan = JSON.parse(readFileSync("plan.json", "utf8"));
const T = JSON.parse(readFileSync("timing.json", "utf8"));
const X = plan.rhythm.xfade;
const r2 = (v) => +v.toFixed(2);
const probe = (f) => +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim();
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// scene hosts
const last = T.scenes.length - 1;
const hosts = T.scenes
  .map((s, i) => {
    const x = i === 0 ? 0 : X;
    const dur = r2(s.dur + x + (i === last ? plan.rhythm.endBlack : 0));
    return `      <div id="${s.id}" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${r2(s.start - x)}" data-duration="${dur}" data-track-index="${(i % 2) + 1}" data-track-kind="graphics" data-width="1920" data-height="1080" style="z-index:${i + 1}"></div>`;
  })
  .join("\n");

// narration: every line placed at its time, mixed into one file
const lines = T.scenes.flatMap((s) => Object.entries(s.lines).map(([id, at]) => ({ id, at: s.start + at, f: `assets/voice/${id}.wav` })));
let voice = "      <!-- pas encore de voix : lancer scripts/timing.mjs après avoir généré assets/voice/*.wav -->";
if (lines.length) {
  const args = ["-v", "error", "-y"];
  lines.forEach((l) => args.push("-i", l.f));
  const chains = lines.map((l, i) => `[${i}:a]aresample=48000,adelay=${Math.round(l.at * 1000)}:all=1[a${i}]`);
  args.push("-filter_complex", `${chains.join(";")};${lines.map((_, i) => `[a${i}]`).join("")}amix=inputs=${lines.length}:normalize=0:dropout_transition=0[out]`);
  args.push("-map", "[out]", "-ac", "1", "-c:a", "pcm_s16le", "assets/voice/narration.wav");
  execFileSync("ffmpeg", args);
  voice = `      <audio id="vo" class="clip" src="assets/voice/narration.wav" data-start="0" data-duration="${r2(probe("assets/voice/narration.wav"))}" data-track-index="3" data-volume="${plan.mix.voice}"></audio>`;
}

// music: alternate two tracks so consecutive cues can overlap (crossfade)
const music = (plan.music || [])
  .map((m, i) => `      <audio id="mu-${i + 1}" class="clip" src="${m.src}" data-start="${m.start}" data-duration="${m.dur}" data-media-start="${m.mediaStart || 0}" data-track-index="${4 + (i % 2)}" data-volume="${m.volume ?? plan.mix.music}" data-fade-in="${m.fadeIn ?? 1.5}" data-fade-out="${m.fadeOut ?? 2}"></audio>`)
  .join("\n");

const sfx = (plan.sfx || [])
  .map((e, i) => {
    const dur = r2(e.dur ?? Math.min(probe(e.src), 3.5));
    return `      <audio id="sfx-${i + 1}" class="clip" src="${e.src}" data-start="${e.at}" data-duration="${dur}" data-track-index="${6 + (i % 2)}" data-volume="${e.volume ?? 0.5}"></audio>`;
  })
  .join("\n");

const html = `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <title>${esc(plan.title)}</title>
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
    <div id="root" data-composition-id="main" data-start="0" data-duration="${T.total}" data-width="1920" data-height="1080">
      <div id="ground"></div>
${hosts}

      <!-- narration -->
${voice}
      <!-- musique -->
${music}
      <!-- effets sonores -->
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
console.log(`index.html : ${T.scenes.length} scènes, ${T.total} s, ${lines.length} lignes de voix, ${(plan.music || []).length} musiques, ${(plan.sfx || []).length} effets`);
for (const s of T.scenes) if (!existsSync(`compositions/${s.id}.html`)) console.log(`  ⚠ compositions/${s.id}.html manque`);
