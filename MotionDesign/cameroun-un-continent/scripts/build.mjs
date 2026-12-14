#!/usr/bin/env node
// Génère, à partir de production.json (timeline centralisée) :
//   compositions/s01.html … s09.html   une composition par scène
//   index.html                          composition principale (hôtes de scène + 3 pistes audio)
//   output/Cameroun_Un_Continent_Dans_Un_Pays.srt   sous-titres français (horodatage mot à mot)
//   docs/TIMELINE.md                    tableau des scènes, plans, titres, cartes et voix
// Usage : node scripts/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = JSON.parse(fs.readFileSync(path.join(ROOT, 'production.json'), 'utf8'));
const LAYERS = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/images/layers/layers.json'), 'utf8'));
const PLATES = Object.fromEntries(fs.readdirSync(path.join(ROOT, 'assets/images/plates')).filter((f) => f.endsWith('.jpg')).map((f) => [f.slice(0, 2), 'assets/images/plates/' + f]));
const r = (v) => Math.round(v * 1000) / 1000;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const CARTE_DUR = P.carte.duree;
const problems = [];

/* ---------------------------------------------------------------- plans */
function shotHTML(p, hote, track) {
  const start = r(p.debut - hote), dur = r(p.fin - p.debut);
  const L = !p.plaque && LAYERS[p.img];
  const bg = L ? L.bg : PLATES[p.img];
  if (!bg) problems.push(`image introuvable : ${p.img} (${p.id})`);
  const atmo = p.atmo || [];
  const hasBack = atmo.some((a) => (a.layer || 'back') === 'back');
  const hasFront = atmo.some((a) => a.layer === 'front');
  const fg = L
    ? `\n            <div class="par" id="${p.id}-p" data-box="${L.box.join(',')}" data-anchor="${L.anchor.join(',')}"><img class="fg" src="${L.fg}" alt="" style="left:${r(L.box[0] / 2)}px;top:${r(L.box[1] / 2)}px;width:${r(L.box[2] / 2)}px;height:${r(L.box[3] / 2)}px" /></div>`
    : '';
  return `      <!-- ${p.plan || p.id.toUpperCase()} · ${esc(p.nom)} · ${p.debut}–${p.fin} s -->
      <div id="${p.id}" class="shot clip" data-start="${start}" data-duration="${dur}" data-track-index="${track}">
        <div class="vis" id="${p.id}-v">
          <div class="rot" id="${p.id}-r">
            <div class="cam" id="${p.id}-c">
              <img class="bg" src="${bg}" alt="${esc(p.nom)}" />${hasBack ? `\n              <canvas class="atmo" id="${p.id}-b" width="2" height="2"></canvas>` : ''}${fg}
            </div>${hasFront ? `\n            <canvas class="atmo" id="${p.id}-f" width="2" height="2"></canvas>` : ''}
            <div class="vig"></div>
          </div>
        </div>
      </div>`;
}
function shotJS(p, hote) {
  const o = { cam: p.cam, ease: p.ease };
  const e = p.entree || {};
  if (e.iris) o.iris = e.iris;
  else if (e.fondu) o.fadeIn = e.fondu;
  for (const k of ['par', 'parZ', 'drift', 'orbit', 'atmo']) if (p[k] !== undefined) o[k] = p[k];
  return `      CINE.shot(tl, "${p.id}", ${r(p.debut - hote)}, ${r(p.fin - p.debut)}, ${JSON.stringify(o)});`;
}

/* ---------------------------------------------------------------- scènes */
function sceneHTML(s, idx) {
  const hote = s.hote;
  const dur = r(s.fin - hote);
  const html = [];
  const js = [];
  s.plans.forEach((p, i) => {
    html.push(shotHTML(p, hote, 1 + (i % 2)));
    js.push(shotJS(p, hote));
    if (p.fin > s.fin + 1e-6) problems.push(`${p.id} dépasse la fin de ${s.id}`);
    if (p.debut < hote - 1e-6) problems.push(`${p.id} commence avant l'hôte de ${s.id}`);
  });
  if (s.titre) {
    const t = s.titre;
    const a = r(t.debut - hote), out = r(a + t.tenue + 0.6);
    html.push(`      <div id="${s.id}-scrim" class="scrim-bl clip" data-layout-allow-occlusion data-start="${r(a - 0.3)}" data-duration="${r(out - a + 0.9)}" data-track-index="3"></div>
      <div id="${s.id}-t" class="info clip" data-start="${a}" data-duration="${r(t.tenue + 0.75)}" data-track-index="4">
        <div class="info-bar tri"></div>
        <div class="info-name up reveal">${esc(t.nom)}</div>
        <div class="info-line reveal"><span class="dot"></span>${esc(t.ligne)}</div>
      </div>`);
    js.push(`      tl.fromTo("#${s.id}-scrim", { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "sine.out" }, ${r(a - 0.3)});
      tl.to("#${s.id}-scrim", { opacity: 0, duration: 0.5, ease: "sine.in" }, ${r(a + t.tenue + 0.1)});
      DOC.info(tl, R, "#${s.id}-t", ${a}, ${t.tenue});`);
  }
  if (s.carte) {
    const c = s.carte;
    const a = r(s.fin - CARTE_DUR - hote);
    html.push(`      <!-- carte animée : ${c.de} → ${c.vers} · ${r(s.fin - CARTE_DUR)}–${s.fin} s -->
      <div id="${s.id}-m" class="carte clip" data-start="${a}" data-duration="${CARTE_DUR}" data-track-index="5" data-layout-allow-overflow>
        <div class="in" id="${s.id}-m-i">
          <div class="tilt"><canvas id="${s.id}-m-cv" width="2" height="2"></canvas></div>
          <div class="halo"></div>
        </div>
      </div>`);
    js.push(`      CINE.carte(tl, "${s.id}-m", ${a}, ${CARTE_DUR}, ${JSON.stringify({ from: c.de, to: c.vers, visited: c.vus, label: c.label, region: c.region })});`);
  }
  if (s.final) {
    const f = s.final;
    const L = (v) => r(v - hote);
    html.push(`      <!-- P27 · titre final -->
      <div id="${s.id}-voile" class="voile clip" data-start="${L(f.voile)}" data-duration="${r(s.fin - f.voile)}" data-track-index="3"></div>
      <div id="${s.id}-final" class="final clip" data-start="${L(f.nomA)}" data-duration="${r(s.fin - f.nomA)}" data-track-index="4">
        <div class="final-name" id="${s.id}-nom">${esc(f.nom)}</div>
        <div class="final-rule" id="${s.id}-filet"></div>
        <div class="final-tag" id="${s.id}-slogan">${esc(f.slogan)}</div>
        <div class="final-cta" id="${s.id}-appel">${esc(f.appel)}</div>
      </div>`);
    js.push(`      // P27 : voile, nom tricolore, filet, slogan, appel (calés sur la voix n09 et l'accord final)
      tl.fromTo("#${s.id}-voile", { opacity: 0 }, { opacity: 0.62, duration: 0.6, ease: "sine.inOut" }, ${L(f.voile)});
      tl.to("#${s.id}-voile", { opacity: 1, duration: 0.8, ease: "sine.inOut" }, ${L(f.p27)});
      tl.fromTo("#${s.id}-nom", { opacity: 0, scale: 1.14 }, { opacity: 1, scale: 1, duration: 1.0, ease: "power3.out" }, ${L(f.nomA)});
      tl.fromTo("#${s.id}-filet", { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: "power3.out" }, ${L(f.filet)});
      tl.fromTo("#${s.id}-slogan", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, ${L(f.sloganA)});
      tl.fromTo("#${s.id}-appel", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, ${L(f.appelA)});
      tl.fromTo("#${s.id}-nom", { scale: 1 }, { scale: 1.025, duration: ${r(s.fin - f.p27)}, ease: "sine.inOut", immediateRender: false }, ${L(f.p27)});`);
  }
  return `<!--
  ${s.id.toUpperCase()} — ${esc(s.nom)} · ${s.debut}–${s.fin} s (hôte à ${hote} s, durée ${dur} s)
  Généré par scripts/build.mjs depuis production.json : modifier production.json puis relancer.
-->
<template>
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; }
  </style>
  <div id="root" data-composition-id="${s.id}" data-width="1920" data-height="1080" data-duration="${dur}">
    <div id="${s.id}-x" class="fx">
${html.join('\n')}
    </div>
  </div>
  <script>
    (function () {
      const R = document.getElementById("${s.id}-x");
      const tl = gsap.timeline({ paused: true });
${js.join('\n')}
      window.__timelines["${s.id}"] = tl;
    })();
  </script>
</template>
`;
}

/* ---------------------------------------------------------------- index */
function indexHTML() {
  const hosts = P.scenes
    .map((s, i) => `      <div id="${s.id}" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${s.hote}" data-duration="${r(s.fin - s.hote)}" data-track-index="${1 + (i % 2)}" data-track-kind="graphics" data-width="1920" data-height="1080" style="z-index:${i + 1}"></div>`)
    .join('\n');
  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <title>${esc(P.titre)}</title>
    <script src="assets/lib/gsap.min.js"></script>
    <script src="assets/maps/carte-cameroun.js"></script>
    <script src="assets/js/doc.js"></script>
    <script src="assets/js/cine.js"></script>
    <link rel="stylesheet" href="assets/css/doc.css" />
    <link rel="stylesheet" href="assets/css/cine.css" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: #000; }
      #root { position: relative; width: 1920px; height: 1080px; overflow: hidden; background: #000; }
    </style>
  </head>
  <body>
    <!-- Généré par scripts/build.mjs depuis production.json (timeline centralisée). -->
    <div id="root" data-composition-id="main" data-start="0" data-duration="${P.duree}" data-width="1920" data-height="1080">
${hosts}

      <!-- trois pistes indépendantes (scripts/mix-audio.mjs) : narration, musique (ducking sous la voix), effets -->
      <audio id="piste-narration" class="clip" src="assets/audio/narration/piste-narration.wav" data-start="0" data-duration="${P.duree}" data-track-index="6" data-volume="1"></audio>
      <audio id="piste-musique" class="clip" src="assets/audio/soundtrack/piste-musique.wav" data-start="0" data-duration="${P.duree}" data-track-index="7" data-volume="1"></audio>
      <audio id="piste-effets" class="clip" src="assets/audio/sound-effects/piste-effets.wav" data-start="0" data-duration="${P.duree}" data-track-index="8" data-volume="1"></audio>
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
}

/* ---------------------------------------------------------------- SRT */
const tc = (t) => {
  const ms = Math.max(0, Math.round(t * 1000));
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000), x = ms % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(x).padStart(3, '0')}`;
};
function wrap(text, max = 42) {
  if (text.length <= max) return [text];
  const words = text.split(' ');
  let best = null;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    if (a.length > max || b.length > max) continue;
    const score = Math.abs(a.length - b.length) - (/[,;:]$/.test(a) ? 8 : 0);
    if (!best || score < best[0]) best = [score, [a, b]];
  }
  return best ? best[1] : [text];
}
function buildSRT() {
  const cues = [];
  for (const n of P.narration) {
    const words = JSON.parse(fs.readFileSync(path.join(ROOT, `assets/audio/narration/${n.id}.words.json`), 'utf8'));
    let cur = [];
    const flush = () => {
      if (!cur.length) return;
      const text = cur.reduce((acc, w) => (acc && !/^[,.…]/.test(w.text) ? acc + ' ' : acc) + w.text, '').replace(/\s+([,.…])/g, '$1');
      cues.push({ a: n.debut + cur[0].start, b: n.debut + cur[cur.length - 1].end, text });
      cur = [];
    };
    words.forEach((w, i) => {
      cur.push(w);
      const next = words[i + 1];
      if (/[.!?]$/.test(w.text) && next) flush();
    });
    flush();
  }
  // les cues de plus de 84 caractères sont coupées à la virgule la plus proche du milieu
  const out = [];
  for (const c of cues) {
    if (c.text.length <= 84) { out.push(c); continue; }
    const idx = [...c.text.matchAll(/, /g)].map((m) => m.index).sort((x, y) => Math.abs(x - c.text.length / 2) - Math.abs(y - c.text.length / 2))[0];
    const a = c.text.slice(0, idx + 1), b = c.text.slice(idx + 2);
    const split = c.a + (c.b - c.a) * (a.length / c.text.length);
    out.push({ a: c.a, b: split, text: a }, { a: split, b: c.b, text: b });
  }
  return out
    .map((c, i) => {
      const nextA = out[i + 1] ? out[i + 1].a - 0.04 : P.duree;
      const b = Math.min(Math.max(c.b + 0.3, c.a + 1.0), nextA, P.duree);
      return `${i + 1}\n${tc(c.a)} --> ${tc(b)}\n${wrap(c.text).join('\n')}\n`;
    })
    .join('\n');
}

/* ---------------------------------------------------------------- TIMELINE.md */
function timelineMD() {
  const L = [];
  L.push(`# Timeline — ${P.titre}`, '', `Durée ${P.duree} s · ${P.largeur}×${P.hauteur} composé, rendu 3840×2160 · ${P.fps} i/s. Source unique : \`production.json\` (régénérer avec \`node scripts/build.mjs\`).`, '');
  L.push('| Scène | Lieu | Nominal | Hôte (début réel) | Titre | Carte de fin |', '|---|---|---|---|---|---|');
  for (const s of P.scenes) L.push(`| ${s.id.toUpperCase()} | ${s.nom} | ${s.debut}–${s.fin} s | ${s.hote} s | ${s.titre ? `${s.titre.nom.toUpperCase()} / ${s.titre.ligne} (${s.titre.debut} s)` : s.final ? 'titre final' : '—'} | ${s.carte ? `${s.carte.de} → ${s.carte.vers} (${r(s.fin - CARTE_DUR)}–${s.fin} s)` : '—'} |`);
  L.push('', '## Plans', '', '| Plan | Scène | Temps | Image | Caméra (échelle, foyer) | Entrée | Atmosphère |', '|---|---|---|---|---|---|---|');
  for (const s of P.scenes)
    for (const p of s.plans) {
      const c0 = p.cam[0], c1 = p.cam[p.cam.length - 1];
      const e = p.entree || {};
      L.push(`| ${(p.plan || p.id).toUpperCase()}${p.plan ? ` (${p.id.slice(3)})` : ''} — ${p.nom} | ${s.id.toUpperCase()} | ${p.debut}–${p.fin} | ${p.img}${!p.plaque && LAYERS[p.img] ? ' (2 calques)' : ''} | ${c0[1]}→${c1[1]}, (${c0[2]}, ${c0[3]})→(${c1[2]}, ${c1[3]})${p.orbit ? ', orbite' : ''} | ${e.iris ? 'iris ' + e.iris + ' s' : e.fondu ? 'fondu ' + e.fondu + ' s' : 'coupe'} | ${(p.atmo || []).map((a) => a.type).join(', ') || '—'} |`);
    }
  L.push('| P27 — Titre final | S09 | 87,6–90 | voile sur P26 | — | fondu | nom tricolore, filet, slogan, appel |');
  L.push('', '## Narration (voix HeyGen « Gaston »)', '', '| Ligne | Début | Texte |', '|---|---|---|');
  const lignes = Object.fromEntries(fs.readFileSync(path.join(ROOT, 'assets/audio/narration/lignes.tsv'), 'utf8').trim().split(/\r?\n/).map((l) => l.split('\t')));
  for (const n of P.narration) L.push(`| ${n.id} | ${n.debut} s | ${lignes[n.id]} |`);
  return L.join('\n') + '\n';
}

/* ---------------------------------------------------------------- écriture */
fs.mkdirSync(path.join(ROOT, 'compositions'), { recursive: true });
P.scenes.forEach((s, i) => fs.writeFileSync(path.join(ROOT, 'compositions', s.id + '.html'), sceneHTML(s, i)));
fs.writeFileSync(path.join(ROOT, 'index.html'), indexHTML());
fs.mkdirSync(path.join(ROOT, 'output'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'output', P.fichier + '.srt'), buildSRT());
fs.mkdirSync(path.join(ROOT, 'docs'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'docs', 'TIMELINE.md'), timelineMD());
const nPlans = new Set(P.scenes.flatMap((s) => s.plans.map((p) => p.plan || p.id))).size + 1; // + P27 (titre final)
console.log(`scènes : ${P.scenes.length} · plans : ${nPlans} (dont P25 en ${P.scenes.at(-1).plans.filter((p) => p.plan === 'P25').length} coupes)`);
if (problems.length) { console.error('PROBLÈMES :\n' + problems.join('\n')); process.exit(1); }
