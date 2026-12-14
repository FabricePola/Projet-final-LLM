#!/usr/bin/env node
// Manifeste : mesures ffprobe des clips sources + analyse (reports/analyse-clips.json) + usage réel dans la timeline.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const J = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const P = J('production.json'), C = J('clips.json'), A = J('reports/analyse-clips.json'), SEG = J('assets/kling-normalises/index.json');
const r = (v) => Math.round(v * 100) / 100;
const plans = P.scenes.flatMap((s) => s.plans.map((p) => {
  const g = SEG['remplacement-' + p.id] || SEG[p.seg], b = C.segments[p.seg]?.bornes[0] || 0;
  return { plan: p.plan, id: p.id, scene: s.id, debut: p.debut, fin: p.fin, duree: r(p.fin - p.debut), clip: g.source, segment: p.seg, entree_source_s: r(b + p.in), sortie_source_s: r(b + p.in + (p.fin - p.debut) * p.vitesse), vitesse: p.vitesse, zone_source: g.zone_px, agrandissement_4k: g.agrandissement_4k };
}));
const clips = Object.entries(A).map(([f, a]) => {
  const s = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate:format=duration', '-of', 'json', path.join(ROOT, 'assets/kling', f)]));
  const [n, d] = s.streams[0].r_frame_rate.split('/').map(Number);
  return { fichier: f, duree: r(+s.format.duration), resolution: `${s.streams[0].width}x${s.streams[0].height}`, ips: n / d, ...a, secondes_montees: r(plans.filter((p) => p.clip.endsWith('/' + f)).reduce((x, p) => x + p.duree, 0)) };
});
// durée de l'écran occupée par des images animées Kling (union des plans, cartes déduites)
let anime = 0;
for (let t = 0.005; t < P.duree; t += 0.01) {
  const carte = P.scenes.some((s) => s.carte && t >= s.fin - s.carte.duree + 0.16 && t < s.fin - 0.3);
  if (!carte && plans.some((p) => t >= p.debut && t < p.fin)) anime += 0.01;
}
const bilan = { clips_sources: clips.length, clips_utilises: clips.filter((c) => c.secondes_montees > 0).length, plans_montes: plans.length, secondes_video_kling: r(anime), secondes_cartes: r(P.duree - anime), images_fixes: 0 };
fs.writeFileSync(path.join(ROOT, 'reports/manifeste-clips.json'), JSON.stringify({ bilan, clips, plans }, null, 2));
const L = ['# Manifeste des clips Kling — V3', '', `${bilan.clips_utilises} clips utilisés sur ${bilan.clips_sources} · ${bilan.plans_montes} plans montés · ${bilan.secondes_video_kling} s de vidéo Kling et ${bilan.secondes_cartes} s de cartes animées · aucune image fixe.`, '', 'Généré par `npm run manifeste`.', '', '## Inventaire', '', '| Fichier | Scène | Plans | Durée | Résolution | i/s | Animation | Avatar | Anomalies | Statut | Monté |', '|---|---|---|---|---|---|---|---|---|---|---|'];
for (const c of clips) L.push(`| ${path.basename(c.fichier)} | ${c.scene} | ${c.plans} | ${c.duree} s | ${c.resolution} | ${c.ips} | ${c.animation} | ${c.avatar} | ${c.anomalies} | ${c.statut} | ${c.secondes_montees} s |`);
L.push('', '## Plans montés', '', '| Plan | Dans le film | Clip | Passage source | Vitesse | Zone source | Agrandissement 4K |', '|---|---|---|---|---|---|---|');
for (const p of plans) L.push(`| ${p.plan} (${p.id}) | ${p.debut}–${p.fin} s | ${path.basename(p.clip)} | ${p.entree_source_s}–${p.sortie_source_s} s | ×${p.vitesse} | ${p.zone_source} | ×${p.agrandissement_4k} |`);
fs.writeFileSync(path.join(ROOT, 'reports/MANIFESTE-CLIPS.md'), L.join('\n') + '\n');
console.log(JSON.stringify(bilan));
