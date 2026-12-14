#!/usr/bin/env node
// Extrait du fond Natural Earth 1:50m (assets/maps/world50m.js, hors ligne) le Cameroun et tous
// les pays présents dans la fenêtre de la carte, et écrit assets/maps/carte-cameroun.js
// (window.__CARTE) avec les lieux vérifiés (assets/maps/lieux.json).
// Aucune donnée n'est inventée : frontières nationales Natural Earth seulement, aucune frontière
// régionale. Chaque étiquette de pays est contrôlée (point dans le polygone du pays) et
// l'étiquette « Océan Atlantique » est contrôlée hors de toute terre ; le script échoue sinon.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const topojson = require(path.join(ROOT, 'assets/lib/topojson-client.min.js'));
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/maps/world50m.js'), 'utf8'), ctx);
const topo = ctx.window.__WORLD_TOPO;
const fc = topojson.feature(topo, topo.objects.countries);
// noms français (ISO 3166 numérique) ; position d'étiquette [lon, lat] pour les voisins affichés
const PAYS = {
  '120': ['CAMEROUN', [12.9, 6.3]],
  '566': ['NIGERIA', [7.6, 9.4]],
  '148': ['TCHAD', [17.4, 11.6]],
  '140': ['RÉP. CENTRAFRICAINE', [20.6, 6.4]],
  '178': ['CONGO', [15.4, 0.4]],
  '266': ['GABON', [11.7, -0.8]],
  '226': ['GUINÉE ÉQUAT.', [10.45, 1.6]],
  '562': ['NIGER', [9.8, 15.4]],
  '204': ['BÉNIN', [2.3, 9.8]],
  '180': ['RD CONGO', [22.0, -1.5]],
  '768': ['TOGO', null], '288': ['GHANA', null], '854': ['BURKINA FASO', null], '434': ['LIBYE', null],
  '729': ['SOUDAN', null], '728': ['SOUDAN DU SUD', null], '024': ['ANGOLA', null], '678': ['SAO TOMÉ-ET-PRINCIPE', null],
};
const OCEAN = [5.0, 1.0];
const BOX = [-3, -9, 31, 25]; // lonMin, latMin, lonMax, latMax : couvre tout l'écran à la vue d'ensemble
const r3 = (v) => Math.round(v * 1000) / 1000;
const inRing = ([x, y], ring) => {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const inFeature = (pt, f) => {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  return polys.some((p) => inRing(pt, p[0]) && !p.slice(1).some((h) => inRing(pt, h)));
};
const out = { pays: [] };
const errors = [];
for (const f of fc.features) {
  const polys = f.geometry ? (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) : [];
  const rings = [];
  for (const p of polys) for (const ring of p) {
    if (!ring.some(([lo, la]) => lo > BOX[0] && lo < BOX[2] && la > BOX[1] && la < BOX[3])) continue;
    rings.push(ring.map(([lo, la]) => [r3(lo), r3(la)]));
  }
  if (!rings.length) continue;
  const [nom, label] = PAYS[f.id] || [String(f.properties?.name || f.id).toUpperCase(), null];
  if (label && !inFeature(label, f)) errors.push(`étiquette hors du pays : ${nom} ${label}`);
  out.pays.push({ id: f.id, nom, cameroun: f.id === '120', label, rings });
}
for (const f of fc.features) if (f.geometry && inFeature(OCEAN, f)) errors.push(`« Océan Atlantique » tombe sur ${f.properties?.name}`);
const lieuxData = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/maps/lieux.json'), 'utf8'));
const cmr = fc.features.find((f) => f.id === '120');
for (const l of lieuxData.lieux) if (!inFeature([l.lon, l.lat], cmr)) errors.push(`lieu hors du Cameroun : ${l.nom}`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
out.ocean = { nom: 'Océan Atlantique', label: OCEAN };
out.lieux = lieuxData.lieux;
out.source = 'Natural Earth 1:50m (domaine public), via world-atlas ; lieux : assets/maps/lieux.json';
fs.writeFileSync(path.join(ROOT, 'assets/maps/carte-cameroun.js'), '/* généré par scripts/prepare-map.mjs */\nwindow.__CARTE=' + JSON.stringify(out) + ';\n');
console.log('carte →', out.pays.map((p) => `${p.nom}:${p.rings.length}`).join(', '));
console.log('contrôles : étiquettes dans leur pays, océan hors des terres, lieux dans le Cameroun — OK');
