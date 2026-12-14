// timeline.mjs — the film's timeline split into its 18 scenes.
// Writes renders/chapters-v<VERSION>.txt (FFMETADATA chapters, embedded in the MP4 so players show
// each scene as a segment of the progress bar) and TIMELINE.md (timecodes + one still per scene).
// Usage: VERSION=3 node scripts/timeline.mjs [rendered.mp4]   (with a video: also extracts the stills)
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const timing = JSON.parse(fs.readFileSync("timing.json", "utf8"));
const V = process.env.VERSION || "3";
const ROOT_END = 311.68; // index.html root duration (narration 311.08 + final black)

const SCENES = {
  s01: ["I", "Les origines d'une vocation", "Le débat avec le grand frère", "Cameroun, 18 ans, terminale C"],
  s02: ["I", "Les origines d'une vocation", "La réponse du cousin développeur", "Créer du concret, même intangible"],
  s03: ["I", "Les origines d'une vocation", "Université de Yaoundé 1", "Pascal, premiers projets, master 2015 (stéganographie)"],
  s04: ["II", "Créer une valeur concrète", "Expert 3 Dev, Yaoundé", "Octobre 2015 · logiciel de gestion Matrix"],
  s05: ["II", "Créer une valeur concrète", "L'impact chez les clients", "Stocks, coûts de fabrication, rapports"],
  s06: ["III", "Renforcer l'expertise technique", "Interface S.A., Douala", "2019 · rapports réglementaires, zone CIMA"],
  s07: ["III", "Renforcer l'expertise technique", "Personne-ressource technique", "TDD, intégration continue, déploiements automatisés"],
  s08: ["IV", "Une expertise sans frontières", "Accenture, île Maurice", "Décembre 2021 · AXA France, assurance vie"],
  s09: ["IV", "Une expertise sans frontières", "Un écosystème interconnecté", ".NET, Azure, DevOps · 90 % de couverture de tests"],
  s10: ["V", "La maturité professionnelle", "Fujitsu Consulting Canada", "2023 · sélection de curriculum vitae"],
  s11: ["V", "La maturité professionnelle", "Registre foncier du Québec", "25 000 lignes refactorisées · 20 anomalies corrigées"],
  s12: ["VI", "Le choix de l'indépendance", "Consultant indépendant", "Octobre 2024 · MAMH, suivi financier"],
  s13: ["VI", "Le choix de l'indépendance", "Performance et cloud", "10 s → 2 s · vers l'entrepreneuriat"],
  s14: ["VII", "Un nouveau niveau d'automatisation", "Quatre certifications Microsoft", "2022–2024 · Azure et DevOps"],
  s15: ["VII", "Un nouveau niveau d'automatisation", "L'intelligence artificielle", "Interpréter le langage naturel"],
  s16: ["VII", "Un nouveau niveau d'automatisation", "Formation en IA", "Automne 2026 · Machine Learning, LLM"],
  s17: ["VIII", "La liberté de créer", "Construire sa propre entreprise", "Consultation d'abord, puis ses propres produits"],
  s18: ["IX", "POLA IA", "Rétrospective et révélation", "Pola IA · « Son histoire continue de s'écrire »"],
};

const scenes = timing.scenes.map((s, i, a) => {
  const end = i + 1 < a.length ? a[i + 1].start : ROOT_END;
  const [act, actTitle, title, detail] = SCENES[s.id];
  return { id: s.id, n: i + 1, start: s.start, end, act, actTitle, title, detail };
});

const tc = (t) => {
  const m = Math.floor(t / 60),
    s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
};
const esc = (v) => v.replace(/([=;#\\\n])/g, "\\$1");

// 1. FFMETADATA chapters
let meta = ";FFMETADATA1\n" + `title=${esc(`Créer l'intangible, transformer le réel — version ${V}`)}\n`;
for (const s of scenes)
  meta += `\n[CHAPTER]\nTIMEBASE=1/1000\nSTART=${Math.round(s.start * 1000)}\nEND=${Math.round(s.end * 1000)}\ntitle=${esc(`${String(s.n).padStart(2, "0")} · ${s.title}`)}\n`;
fs.mkdirSync("renders", { recursive: true });
fs.writeFileSync(`renders/chapters-v${V}.txt`, meta);

// 2. optional stills (middle of each scene)
const video = process.argv[2];
if (video) {
  fs.mkdirSync(`renders/timeline-v${V}`, { recursive: true });
  for (const s of scenes) {
    const at = s.id === "s18" ? 300.5 : (s.start + s.end) / 2;
    execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", at.toFixed(2), "-i", video, "-frames:v", "1", "-vf", "scale=384:-2", "-q:v", "3", `renders/timeline-v${V}/${s.id}.jpg`]);
  }
}

// 3. TIMELINE.md
let md = `# Timeline — « Créer l'intangible, transformer le réel » (version ${V})

Durée totale ${tc(ROOT_END)} · 18 scènes · 9 actes. Les chapitres ci-dessous sont aussi intégrés
dans \`renders/creer-l-intangible-pola-ia-v${V}-1080p.mp4\` : les lecteurs qui gèrent les chapitres
(VLC, Lecteur multimédia de Windows, mpv, IINA…) affichent chaque scène comme une partie de la
barre de progression.

`;
const W = 60;
md += "```\n";
let line = "";
let acts = "";
for (const s of scenes) {
  const w = Math.max(2, Math.round(((s.end - s.start) / ROOT_END) * W * 2));
  line += "|" + s.id.slice(1).padEnd(w - 1, " ");
}
md += line + "|\n";
md += "0:00" + " ".repeat(Math.max(1, line.length - 8)) + tc(ROOT_END) + "\n```\n\n";

let lastAct = null;
for (const s of scenes) {
  if (s.act !== lastAct) {
    md += `\n## Acte ${s.act} — ${s.actTitle}\n\n| # | Début | Fin | Durée | Scène | Aperçu |\n|---|---|---|---|---|---|\n`;
    lastAct = s.act;
  }
  const img = video ? `![${s.id}](renders/timeline-v${V}/${s.id}.jpg)` : "";
  md += `| ${String(s.n).padStart(2, "0")} | ${tc(s.start)} | ${tc(s.end)} | ${(s.end - s.start).toFixed(1)} s | **${s.title}**<br>${s.detail}<br>\`compositions/${s.id}.html\` | ${img} |\n`;
}
md += `
Les fondus enchaînés font commencer chaque scène 0,5 s avant son début de chapitre ; les temps
ci-dessus suivent la narration. Source des temps : \`timing.json\`.
`;
fs.writeFileSync("TIMELINE.md", md);
console.log(scenes.map((s) => `${tc(s.start)}  ${s.id}  ${s.title}`).join("\n"));
