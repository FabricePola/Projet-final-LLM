// V6 (copie séparée) — s05 caption placement after the first snapshots: « MATRIIX chez une cliente » goes top right (over
// the windows, clear of both faces in the new s05m), and the thread card uses the same style as in s13 (.v6-q), on two lines.
import { readFileSync, writeFileSync } from "node:fs";
const f = "compositions/s05.html";
let s = readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const R = [
  ['<div id="s05-c1" class="v5-cap top clip" data-start="0.35" data-duration="3.0" data-track-index="4" style="max-width:520px">',
   '<div id="s05-c1" class="v5-cap top right clip" data-start="0.35" data-duration="3.0" data-track-index="4" style="max-width:520px; right:80px">'],
  ['<div id="s05-c3" class="v5-cap top right clip" data-start="15.6" data-duration="3.8" data-track-index="4" style="max-width:600px; right:80px">\n        <b>Du concret ? Oui.</b>\n        <span>Elle sait à temps qu\'il faut réapprovisionner.</span>\n      </div>',
   '<div id="s05-c3" class="v6-q clip" data-start="15.6" data-duration="3.8" data-track-index="4" style="top:84px; right:56px; width:560px; padding:18px 28px 20px; white-space:normal; font-size:42px">\n        <b style="display:block; font-size:46px; margin:0 0 6px">Du concret ? Oui.</b>Elle sait à temps qu\'il faut réapprovisionner.\n      </div>'],
];
for (const [a, b] of R) { if (s.split(a).length !== 2) throw new Error("not once: " + a.slice(0, 90)); s = s.replace(a, () => b); }
writeFileSync(f, s.replace(/\n/g, "\r\n"));
console.log("ok", f);
