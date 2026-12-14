// V6 (copie séparée) — s13 thread card readable long enough: it comes with the −80 % result (4.75 s) and the −10 % card
// starts 0.2 s later (7.8 s, still before « taux de bugs » at 8.27 s).
import { readFileSync, writeFileSync } from "node:fs";
const f = "compositions/s13.html";
let s = readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const R = [
  ['<div id="s13-a" class="clip" data-start="0" data-duration="7.6"', '<div id="s13-a" class="clip" data-start="0" data-duration="7.8"'],
  ['<div id="s13-b" class="clip" data-start="7.6" data-duration="3.6"', '<div id="s13-b" class="clip" data-start="7.8" data-duration="3.4"'],
  ["<b>Du concret ?</b> Pour ses utilisateurs : 2 s d'attente au lieu de 10.</div>", "<b>Du concret ?</b> Les utilisateurs attendent 2 s au lieu de 10.</div>"],
  ['{ opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }, 5.6);', '{ opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }, 4.75);'],
  ['{ opacity: 1, y: 0, duration: 0.4, ease: "power3.out" }, 7.65);', '{ opacity: 1, y: 0, duration: 0.4, ease: "power3.out" }, 7.85);'],
];
for (const [a, b] of R) { if (s.split(a).length !== 2) throw new Error("not once: " + a); s = s.replace(a, () => b); }
writeFileSync(f, s.replace(/\n/g, "\r\n"));
console.log("ok", f);
