// V6 (copie séparée) — the composition edits made on top of the v6b sources. Each replacement must match exactly once.
import { readFileSync, writeFileSync } from "node:fs";
// the sources use CRLF line endings: match on LF, write back with the file's own line endings
function rep(f, pairs) {
  const raw = readFileSync(f, "utf8");
  const crlf = raw.includes("\r\n");
  let s = raw.replace(/\r\n/g, "\n");
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(f + ": not found exactly once: " + a.slice(0, 80));
    s = s.replace(a, () => b);
  }
  writeFileSync(f, crlf ? s.replace(/\n/g, "\r\n") : s);
  console.log("ok", f);
}

// ---- s05: new opening shot (both behind the bench, laptop lid to camera, same left/right placement as the reaction shot),
// and the thread card (the question asked at 18 gets its first answer)
rep("compositions/s05.html", [
  [
    "<!-- V6 — MATRIIX as a real client scene, in three distinct shots:\n     1. Fabrice shows the software to the client at a workbench: the laptop is turned toward both of them, nobody leans on it (s05m);",
    "<!-- V6 (copie séparée) — MATRIIX as a real client scene, in three distinct shots:\n     1. Fabrice shows the software to the client: both stand behind the workbench, the laptop's lid faces the camera so its\n        screen faces both of them; nobody touches or leans on it (s05m, regenerated; same left/right placement as s05r:\n        the client on the left, Fabrice on the right; media 3.4–7.1 s, where his hand stays clearly above the screen);",
  ],
  [
    '<video id="s05m" class="clip" src="assets/shots/s05m.mp4" muted playsinline data-start="0"',
    '<video id="s05m" class="clip" src="assets/shots/s05m.mp4" data-media-start="3.4" muted playsinline data-start="0"',
  ],
  [
    '<div id="s05-c3" class="v5-cap top right clip" data-start="15.6" data-duration="3.8" data-track-index="4" style="max-width:480px; right:80px">\n        <b>Un impact concret</b>\n      </div>',
    '<!-- the thread: the question asked at 18 (s02) gets its first answer here -->\n      <div id="s05-c3" class="v5-cap top right clip" data-start="15.6" data-duration="3.8" data-track-index="4" style="max-width:600px; right:80px">\n        <b>Du concret ? Oui.</b>\n        <span>Elle sait à temps qu\'il faut réapprovisionner.</span>\n      </div>',
  ],
  [
    '      // the demo shot drifts slightly right so Fabrice\'s head stays clear of the upper-left caption\n      DOC.shot(tl, R, "s05m", 0, 3.7, { fadeIn: 0, scale: [1.04, 1.06], x: [1.6, 2.0] });',
    '      // the demo shot: very slow push in (the caption sits top left over the shelves, clear of both faces)\n      DOC.shot(tl, R, "s05m", 0, 3.7, { fadeIn: 0, scale: [1.02, 1.05], x: [0, 0] });',
  ],
]);

// ---- s17: what was done is the documented stock module, not the illustrative alert
rep("compositions/s17.html", [
  [
    '<div id="s17-done"><b>Déjà réalisé :</b> l\'alerte de stock MATRIIX (2015–2019)</div>',
    '<div id="s17-done"><b>Déjà réalisé :</b> le module de stock de MATRIIX (2015–2019)</div>',
  ],
  [
    "the card separates what was done (MATRIIX alert) from what POLA IA plans. -->",
    "the card separates what was done (the MATRIIX stock module, documented) from what POLA IA plans. -->",
  ],
]);

// ---- s13: the thread comes back on a verified result (10 s → 2 s)
rep("compositions/s13.html", [
  ["#s13-res { position: absolute; left: 160px; top: 690px;", "#s13-res { position: absolute; left: 160px; top: 630px;"],
  [
    '<div id="s13-res">de 10 s à 2 s, soit <span>−80 %</span></div>',
    '<div id="s13-res">de 10 s à 2 s, soit <span>−80 %</span></div>\n        <!-- the thread (the question asked at 18): a verified result, seen from its users -->\n        <div id="s13-q" class="v6-q" style="left:160px; top:800px"><b>Du concret ?</b> Pour ses utilisateurs : 2 s d\'attente au lieu de 10.</div>',
  ],
  [
    '      tl.fromTo("#s13-res", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }, 4.7);',
    '      tl.fromTo("#s13-res", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }, 4.7);\n      tl.fromTo("#s13-q", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }, 5.6);',
  ],
  ["<!-- V5 — one performance comparison only", "<!-- V6 (copie séparée): + the thread card « Du concret ? » under the comparison. V5 — one performance comparison only"],
]);

// ---- s18: the final spoken sentence of the source (and of V3) is back: « Son histoire continue de s'écrire. » at 24.3 s;
// the end composition holds to 28.0, then fades to black with the music (28.0–29.6)
rep("compositions/s18.html", [
  ['data-composition-id="s18" data-width="1920" data-height="1080" data-duration="28.6"', 'data-composition-id="s18" data-width="1920" data-height="1080" data-duration="29.6"'],
  ['<div id="s18-navy" class="clip" data-start="15.8" data-duration="12.8"', '<div id="s18-navy" class="clip" data-start="15.8" data-duration="13.8"'],
  ['data-start="11.6" data-duration="17.0" data-track-index="4"></canvas>', 'data-start="11.6" data-duration="18.0" data-track-index="4"></canvas>'],
  ['data-start="18.0" data-duration="10.6" data-track-index="5" />', 'data-start="18.0" data-duration="11.6" data-track-index="5" />'],
  ['<div id="s18-brand" class="clip" data-start="18.2" data-duration="10.4"', '<div id="s18-brand" class="clip" data-start="18.2" data-duration="11.4"'],
  ['<div id="s18-rule" class="clip" data-start="19.6" data-duration="9.0"', '<div id="s18-rule" class="clip" data-start="19.6" data-duration="10.0"'],
  ['<div id="s18-tag" data-hold class="clip" data-start="19.8" data-duration="8.8"', '<div id="s18-tag" data-hold class="clip" data-start="19.8" data-duration="9.8"'],
  ['<div id="s18-black" class="clip" data-start="27.0" data-duration="1.6"', '<div id="s18-black" class="clip" data-start="28.0" data-duration="1.6"'],
  [
    "// one stable composition from 20.5 to 27.0, then fade to black with the end of the music\n      tl.fromTo(\"#s18-black\", { opacity: 0 }, { opacity: 1, duration: 1.6, ease: \"sine.inOut\" }, 27.0);",
    "// one stable composition from 20.5 to 28.0 (« Son histoire continue de s'écrire. » is spoken over it, 24.6–26.6),\n      // then fade to black with the end of the music\n      tl.fromTo(\"#s18-black\", { opacity: 0 }, { opacity: 1, duration: 1.6, ease: \"sine.inOut\" }, 28.0);",
  ],
  [
    "<!-- V6 — the debate closes on a match cut:",
    "<!-- V6 (copie séparée): the last sentence of the source and of V3, « Son histoire continue de s'écrire. », is spoken over\n     the end composition (24.3 s), which now holds to 28.0 s. V6 — the debate closes on a match cut:",
  ],
]);

// ---- doc.css: the thread card (same black card and amber of the opening question, whatever the act's colour)
let css = readFileSync("assets/css/doc.css", "utf8");
if (!css.includes(".v6-q")) {
  css += `
/* V6 — the thread: « Du concret ? », the question asked at 18, keeps the amber of act I wherever it comes back */
.v6-q { position: absolute; padding: 16px 32px 18px; background: rgba(5, 8, 14, 0.86); border-left: 8px solid #e8a951; border-radius: 6px; font-family: "Inter", sans-serif; font-weight: 600; font-size: 48px; line-height: 1.15; color: #fff; white-space: nowrap; }
.v6-q b { font-family: "Montserrat", sans-serif; font-weight: 800; color: #e8a951; margin-right: 12px; }
`;
  writeFileSync("assets/css/doc.css", css);
  console.log("ok assets/css/doc.css");
}
