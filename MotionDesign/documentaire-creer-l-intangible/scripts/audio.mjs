// Voix au même niveau, frappes du clavier calées sur l'écran, crayon. Sorties : assets/mix/.
import { spawnSync } from "node:child_process"; import { mkdirSync, readFileSync } from "node:fs";
import { DEMO } from "./demo.mjs";
mkdirSync("assets/mix", { recursive: true });
const ff = (...a) => { const r = spawnSync("ffmpeg", ["-y", "-hide_banner", "-nostats", ...a], { encoding: "utf8", maxBuffer: 1e9 }); if (r.status) throw new Error(r.stderr.slice(-800)); return r.stderr; };
const lufs = (f, pre = "") => +/I:\s+(-?[\d.]+) LUFS\s+Threshold/.exec(ff("-i", f, "-af", `${pre}ebur128=framelog=quiet`, "-f", "null", "-"))[1];
const ids = Object.keys(JSON.parse(readFileSync("scripts/narration.json", "utf8")));
for (const id of ids) { const l = lufs(`assets/voice/${id}.wav`); const short = /n18e|n12c/.test(id); const g = (short ? -17 : -16) - l;
  ff("-i", `assets/voice/${id}.wav`, "-af", `highpass=f=70,volume=${g.toFixed(2)}dB,alimiter=limit=0.8:level=false,aresample=48000`, "-c:a", "pcm_s16le", `assets/mix/${id}.wav`); console.log(id, l, "→", lufs(`assets/mix/${id}.wav`)); }
// Frappes : une touche par caractère tapé, une touche Entrée par validation
const ev = DEMO.keys; const inp = ev.flatMap((e) => ["-i", `assets/sfx/${e.k === "enter" ? "entree" : "touche"}.mp3`]);
const fl = ev.map((e, i) => `[${i}]aresample=48000,asetrate=${Math.round(48000 * (0.94 + ((i * 37) % 13) / 100))},aresample=48000,volume=${(e.k === "enter" ? 1 : 0.55 + ((i * 29) % 10) / 30).toFixed(2)},adelay=${Math.round(e.t * 1000)}:all=1[a${i}]`).join(";");
ff(...inp, "-filter_complex", `${fl};${ev.map((_, i) => `[a${i}]`).join("")}amix=inputs=${ev.length}:normalize=0,apad=whole_dur=8,alimiter=limit=0.7:level=false`, "-ac", "2", "-ar", "48000", "-t", "8", "assets/mix/frappes.wav");
// Crayon : deux passages enchaînés
ff("-i", "assets/sfx/crayon.mp3", "-i", "assets/sfx/crayon.mp3", "-filter_complex", "[0]aresample=48000[a];[1]aresample=48000,asetrate=45600,aresample=48000[b];[a][b]acrossfade=d=0.08,afade=t=out:st=1.8:d=0.3,volume=13dB", "-ac", "2", "assets/mix/ecriture.wav");
for (const f of ["frappes", "ecriture"]) console.log(f, /max_volume: (.*)/.exec(ff("-i", `assets/mix/${f}.wav`, "-af", "volumedetect", "-f", "null", "-"))[1]);
