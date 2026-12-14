// French subtitles for V6 (copie séparée), transcribed from the final narration: the TTS word timings of each line, placed at the
// line's start in the film (voice-lines-v6.json). Spoken numbers and names are written the way the film writes them.
// Output: renders/creer-l-intangible-pola-ia-v6-1080p.fr.srt
import { readFileSync, writeFileSync } from "node:fs";
const find = (m) => { for (const k of Object.keys(m)) if (Array.isArray(m[k]) && m[k][0] && m[k][0].id) return m[k]; };
const meta = [...find(JSON.parse(readFileSync("audio_meta.json", "utf8"))), ...find(JSON.parse(readFileSync("audio_meta_v5new.json", "utf8")))];
const lines = JSON.parse(readFileSync("voice-lines-v6.json", "utf8"));

// token merges: spoken form (sequence of words, compared without case) → written form
const MERGE = [
  [["Expert", "3", "Dev,"], "Expert3Dev,"],
  [["Matrix,"], "MATRIIX,"],
  [["S.A.,"], "SA,"],
  [["Yaoundé", "1."], "Yaoundé I."],
  [["cent", "vingt-huit"], "128"],
  [["cent", "cinquante."], "150."],
  [["vingt-cinq", "mille"], "25 000"],
  [["Vingt", "anomalies"], "20 anomalies"],
  [["dix", "secondes"], "10 secondes"],
  [["en", "deux", ":"], "en 2 :"],
  [["quatre-vingts", "pour", "cent"], "80 %"],
  [["dix", "pour", "cent."], "10 %."],
  [["dix-huit", "ans,"], "18 ans,"],
  [["Pola", "I.A."], "POLA IA."],
  [["90", "%."], "90 %."],
];
const eq = (a, b) => a.toLowerCase() === b.toLowerCase();

const toks = [];
for (const l of lines) {
  const src = meta.find((m) => m.id === (l.id === "v5_s09" ? "s09" : l.id));
  let w = src.words.map((x) => ({ t: x.text, s: x.start, e: x.end }));
  if (l.id === "v5_s09") w = w.filter((x) => x.s < 10.09 || x.s >= 17.52).map((x) => (x.s >= 17.52 ? { ...x, s: x.s - 6.88, e: x.e - 6.88 } : x));
  // merges
  const out = [];
  for (let i = 0; i < w.length; i++) {
    const m = MERGE.find(([seq]) => seq.every((s, k) => w[i + k] && eq(w[i + k].t, s)));
    if (m) { out.push({ t: m[1], s: w[i].s, e: w[i + m[0].length - 1].e }); i += m[0].length - 1; }
    else out.push(w[i]);
  }
  // French typography: a lone ":" / "?" token sticks to the previous word with a non-breaking space
  const fixed = [];
  for (const x of out) {
    if ((x.t === ":" || x.t === "?" || x.t === "!" || x.t === ";") && fixed.length) { fixed[fixed.length - 1].t += " " + x.t; fixed[fixed.length - 1].e = x.e; }
    else fixed.push({ ...x });
  }
  fixed.forEach((x, k) => toks.push({ t: x.t, s: l.at + x.s, e: l.at + x.e, last: k === fixed.length - 1 }));
}

// cues: sentence by sentence; a sentence longer than 2 lines of 42 characters or 6 s is split at the punctuation
// nearest its middle, else at the word nearest its middle (no orphan word)
const MAXC = 80, MAXD = 6.0;
const txt = (a) => a.map((x) => x.t).join(" ");
const sentences = [];
let cur = [];
toks.forEach((t) => { cur.push(t); if (/[.?!]$/.test(t.t) || t.last) { sentences.push(cur); cur = []; } });
if (cur.length) sentences.push(cur);
const cues = [];
// V6: never end a cue or a line on a weak word (article, preposition, conjunction), never split a proper name
const WEAK = new Set("le la les l' un une des du de d' au aux son sa ses leur leurs et ou à en dans sur pour par avec qui que qu' qu'il qu'elle ce cette ces il elle ne se sous vers chez".split(" "));
const GLUE = [["Fabrice", "Tachago"], ["Tachago", "Pola"], ["Fujitsu", "Consulting"], ["Consulting", "Canada,"], ["Interface", "SA,"], ["AXA", "France,"], ["Machine", "Learning"], ["système", "d'information"], ["registre", "foncier"], ["île", "Maurice,"], ["Université", "de"], ["Affaires", "municipales"], ["produit", "fini"], ["fini", "Y"], ["grand", "frère"], ["apports", "concrets"], ["curriculum", "vitae."], ["fait", "extraire"], ["petites,", "moyennes"], ["grandes", "entreprises"], ["Accompagner", "les"], ["l'enseignement", "général"], ["l'enseignement", "technique."]];
const bad = (w1, w2) => (WEAK.has(w1.toLowerCase()) || /^(l'|d'|qu')$/i.test(w1) ? 40 : 0) + (GLUE.some(([x, y]) => x === w1 && y === w2) ? 60 : 0);
// best two-line wrap of a string: {a, b, score}, or null when it fits on one line
function wrapBest(s) {
  if (s.length <= 42) return null;
  const words = s.split(" ");
  let best = null;
  for (let k = 1; k < words.length; k++) {
    const a = words.slice(0, k).join(" "), b = words.slice(k).join(" ");
    if (a.length > 46 || b.length > 46) continue;
    // a line may run to 46 characters (penalised) when that avoids ending on a weak word
    const over = Math.max(0, a.length - 42) + Math.max(0, b.length - 42);
    const score = Math.abs(a.length - b.length) - (/[,.:;?!]$/.test(a) ? 6 : 0) + bad(words[k - 1], words[k]) + over * 8;
    if (!best || score < best.score) best = { a, b, score };
  }
  return best;
}
function split(a) {
  const fits = (str) => { if (str.length <= 42) return true; const w = str.split(" "); for (let k = 1; k < w.length; k++) if (w.slice(0, k).join(" ").length <= 42 && w.slice(k).join(" ").length <= 42) return true; return false; };
  const wb = wrapBest(txt(a));
  const wrapsWell = !wb || wb.score < 30;
  if ((txt(a).length <= MAXC && a[a.length - 1].e - a[0].s <= MAXD && fits(txt(a)) && wrapsWell) || a.length < 4) { cues.push(a); return; }
  const total = txt(a).length;
  let best = null;
  for (let k = 2; k <= a.length - 2; k++) {
    const left = txt(a.slice(0, k)).length;
    const punct = /[,:;]$/.test(a[k - 1].t) || / [:;]$/.test(a[k - 1].t);
    const score = Math.abs(left - total / 2) - (punct ? 22 : 0) + bad(a[k - 1].t, a[k].t);
    if (!best || score < best.score) best = { k, score };
  }
  split(a.slice(0, best.k));
  split(a.slice(best.k));
}
sentences.forEach(split);
// timing + wrapping
const fmt = (v) => { const ms = Math.round(v * 1000); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`; };
const wrap = (s) => { const b = wrapBest(s); return b ? b.a + "\n" + b.b : s; };
let srt = "";
cues.forEach((c, k) => {
  const st = c[0].s;
  const next = cues[k + 1] ? cues[k + 1][0].s : Infinity;
  let en = Math.max(c[c.length - 1].e + 0.3, st + 1.2);
  en = Math.min(en, next - 0.06);
  srt += `${k + 1}\n${fmt(st)} --> ${fmt(en)}\n${wrap(txt(c))}\n\n`;
});
writeFileSync("renders/creer-l-intangible-pola-ia-v6-1080p.fr.srt", srt);
console.log("cues", cues.length);
