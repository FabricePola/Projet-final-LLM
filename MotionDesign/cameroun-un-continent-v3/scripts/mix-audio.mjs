#!/usr/bin/env node
// Mixage en 3 pistes indépendantes (48 kHz stéréo, 90,000 s chacune), lues par index.html :
//   assets/audio/narration/piste-narration.wav      voix HeyGen placées (production.json), −16 LUFS
//   assets/audio/soundtrack/piste-musique.wav       bande originale, ducking automatique sous la voix
//   assets/audio/sound-effects/piste-effets.wav     ambiances et effets placés
//   output/mix-reference.wav                         somme des 3 pistes (contrôle : sonie, crête)
// Garantie anti-saturation : si la somme dépasse −1 dBTP, un même gain correctif est appliqué aux
// trois pistes et la mesure est refaite.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = JSON.parse(fs.readFileSync(path.join(ROOT, 'production.json'), 'utf8'));
const DUR = P.duree;
const A = (p) => path.join(ROOT, p);
const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-y', ...args], { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 });
const ffErr = (args) => spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { encoding: 'utf8', maxBuffer: 1 << 28 }).stderr || '';
const run = (args) => {
  try {
    return execFileSync('ffmpeg', ['-hide_banner', '-y', '-nostats', ...args], { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 }).toString();
  } catch (e) {
    console.error((e.stderr || '').toString().split('\n').slice(-25).join('\n'));
    throw e;
  }
};
const FMT = 'aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo';
const OUTF = ['-ar', '48000', '-ac', '2', '-c:a', 'pcm_s24le'];

function loud(file, extra = []) {
  const s = ffErr(['-i', file, ...extra, '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  const I = +(s.match(/I:\s+(-?[\d.]+) LUFS/g) || []).pop()?.match(/-?[\d.]+/)[0];
  const tp = +(s.match(/Peak:\s+(-?[\d.]+) dBFS/g) || []).pop()?.match(/-?[\d.]+/)[0];
  const LRA = +(s.match(/LRA:\s+(-?[\d.]+) LU/g) || []).pop()?.match(/-?[\d.]+/)[0];
  return { I, tp, LRA };
}
function meanVol(file, ss = 0, t = 0) {
  const args = [];
  if (ss) args.push('-ss', String(ss));
  if (t) args.push('-t', String(t));
  const s = ffErr([...args, '-i', file, '-af', 'volumedetect', '-f', 'null', '-']);
  return +(s.match(/mean_volume:\s+(-?[\d.]+) dB/) || [0, -30])[1];
}

/* ------------------------------------------------------------ 1. narration */
const nar = P.narration;
{
  const inputs = nar.flatMap((n) => ['-i', A(`assets/audio/narration/${n.id}.wav`)]);
  const chains = nar.map((n, i) => `[${i}:a]${FMT},adelay=${Math.round(n.debut * 1000)}:all=1[v${i}]`);
  const mix = `${nar.map((_, i) => `[v${i}]`).join('')}amix=inputs=${nar.length}:normalize=0:dropout_transition=0,apad=whole_dur=${DUR},atrim=0:${DUR}[n]`;
  run([...inputs, '-filter_complex', [...chains, mix].join(';'), '-map', '[n]', ...OUTF, A('output/.narration-brute.wav')]);
  const m = loud(A('output/.narration-brute.wav'));
  const g = -16 - m.I;
  run(['-i', A('output/.narration-brute.wav'), '-af', `volume=${g.toFixed(2)}dB,alimiter=limit=0.84:attack=2:release=40:level=0`, ...OUTF, A('assets/audio/narration/piste-narration.wav')]);
  console.log(`narration : ${m.I} LUFS brut → gain ${g.toFixed(2)} dB`);
}

/* ------------------------------------------------------------ 2. effets */
// [fichier, début global, durée, cible dB (niveau moyen de l'évènement), fondu entrée, fondu sortie, décalage dans le fichier, boucle]
const AMB = 'assets/audio/sound-effects/ambiances/';
const K = 'assets/audio/sound-effects/';
const EV = [
  // S1 — ouverture : grondement lointain des chutes, puis aube, vent, oiseaux
  [AMB + 'cascade-grande.mp3', 0.0, 1.3, -33, 0.3, 0.4],
  [AMB + 'vent-rafale.mp3', 0.6, 7.4, -37, 0.8, 1.2],
  [AMB + 'chant-oiseau.mp3', 1.3, 2.7, -32, 0.05, 0.4],
  [AMB + 'oiseaux-foret.mp3', 4.4, 2.4, -35, 0.3, 0.6],
  // S2 — Rhumsiki : village, vent des rochers (sur « les montagnes… »), repas partagé
  [AMB + 'oiseaux-foret.mp3', 7.8, 1.9, -37, 0.3, 0.5],
  [AMB + 'vent-sifflement.mp3', 9.5, 2.3, -36, 0.4, 0.6],
  [AMB + 'foule-conversations.mp3', 11.45, 3.3, -35, 0.3, 0.8, 2.0],
  [AMB + 'rires-groupe.mp3', 12.3, 2.3, -33, 0.2, 0.6],
  // S3 — Waza : pas sur la piste, moteur au ralenti, réactions, barrissement
  [AMB + 'vent-rafale.mp3', 15.7, 5.0, -38, 0.8, 1.0, 2.0],
  [AMB + 'pas-gravier.mp3', 16.0, 2.6, -36, 0.3, 0.4],
  [AMB + 'chant-oiseau.mp3', 16.6, 2.7, -35, 0.05, 0.4],
  [AMB + 'moteur-jeep.mp3', 18.1, 5.8, -39, 0.4, 0.8, 3.5],
  [AMB + 'oiseau-gazouillis.mp3', 22.6, 0.3, -32, 0, 0.05],
  [AMB + 'foule-conversations.mp3', 23.9, 2.2, -37, 0.1, 0.5, 6.0],
  [AMB + 'elephant-barrissement.mp3', 25.3, 1.8, -30, 0.02, 0.6],
  // S4 — Foumban : cour du palais, forgeron et sculpteur, accueil
  [AMB + 'foule-conversations.mp3', 27.8, 4.3, -38, 0.8, 0.5, 5.0],
  [AMB + 'marteau-bois.mp3', 31.1, 1.6, -34, 0, 0.3],
  [AMB + 'ciseau-sculpture.mp3', 31.9, 1.6, -36, 0, 0.3],
  [AMB + 'marteau-bois.mp3', 32.7, 1.4, -35, 0, 0.3],
  [AMB + 'foule-conversations.mp3', 34.0, 5.0, -36, 0.2, 0.8, 1.0],
  [AMB + 'rires-groupe.mp3', 36.4, 2.4, -34, 0.2, 0.6],
  // S5 — Ekom-Nkam : les chutes sont visibles dès le premier plan
  [AMB + 'cascade-grande.mp3', 39.7, 1.9, -34, 0.6, 0.3, 4.0],
  [AMB + 'pas-gravier.mp3', 39.9, 1.6, -35, 0.2, 0.5],
  [AMB + 'oiseaux-foret.mp3', 40.0, 2.7, -35, 0.2, 0.5],
  [AMB + 'cascade-grande.mp3', 41.35, 7.6, -29, 0.4, 0.8],
  // S6 — mont Cameroun : vent, pas sur la lave, joie au sommet
  [AMB + 'vent-rafale.mp3', 49.8, 4.2, -36, 0.6, 0.8],
  [AMB + 'pas-gravier.mp3', 50.0, 2.7, -31, 0.05, 0.4],
  [AMB + 'pas-gravier.mp3', 52.5, 2.7, -32, 0.05, 0.4],
  [AMB + 'pas-gravier.mp3', 54.8, 1.8, -32, 0.05, 0.4],
  [AMB + 'vent-sifflement.mp3', 54.0, 5.0, -35, 1.0, 1.0],
  [AMB + 'rires-groupe.mp3', 57.0, 2.0, -34, 0.2, 0.6],
  // S7 — Kribi : océan, mouettes, chutes de la Lobé
  [AMB + 'ocean-vagues.mp3', 59.8, 12.2, -32, 0.8, 1.0, 0, true],
  [AMB + 'cascade-grande.mp3', 60.95, 5.2, -31, 0.3, 0.7, 3.0],
  [AMB + 'mouettes.mp3', 65.9, 2.9, -33, 0.3, 0.8],
  [AMB + 'foule-conversations.mp3', 69.6, 2.4, -39, 0.6, 0.4, 3.0],
  // S8 — le grésillement commence avant l'image (J-cut du poisson frais au poisson braisé)
  [AMB + 'grillade-gresillement.mp3', 71.3, 3.2, -31, 0.5, 0.6],
  [AMB + 'grillade-gresillement.mp3', 74.0, 8.0, -39, 0.6, 1.0, 0, true],
  [AMB + 'foule-conversations.mp3', 71.8, 10.2, -36, 0.8, 0.8, 0.5],
  [AMB + 'rires-groupe.mp3', 77.2, 2.3, -31, 0.1, 0.6],
  // S9 — océan au crépuscule
  [AMB + 'ocean-vagues.mp3', 84.8, 5.2, -34, 0.4, 1.2, 3.0],
];
// transitions carte : souffle à l'apparition, « pop » à l'épingle de destination
for (const s of P.scenes)
  if (s.carte) {
    const a = s.fin - s.carte.duree;
    EV.push([K + 'whoosh-short.mp3', a - 0.05, 0.9, -30, 0, 0.2]);
    EV.push([K + 'pop.mp3', a + 0.42 * s.carte.duree, 0.72, -31, 0, 0.1]);
  }
{
  const cache = {};
  const inputs = [];
  const chains = [];
  EV.forEach(([f, at, d, target, fi, fo, ss = 0, loop = false], i) => {
    const key = `${f}|${ss}|${d}`;
    if (!(key in cache)) cache[key] = meanVol(A(f), ss, Math.min(d, 12));
    const g = target - cache[key];
    if (loop) inputs.push('-stream_loop', '-1');
    if (ss) inputs.push('-ss', String(ss));
    inputs.push('-i', A(f));
    const fade = `${fi > 0 ? `,afade=t=in:st=0:d=${fi}` : ''}${fo > 0 ? `,afade=t=out:st=${Math.max(0, d - fo).toFixed(3)}:d=${fo}` : ''}`;
    chains.push(`[${i}:a]${FMT},atrim=0:${d},asetpts=PTS-STARTPTS${fade},volume=${g.toFixed(2)}dB,adelay=${Math.round(at * 1000)}:all=1[e${i}]`);
  });
  const mix = `${EV.map((_, i) => `[e${i}]`).join('')}amix=inputs=${EV.length}:normalize=0:dropout_transition=0,apad=whole_dur=${DUR},atrim=0:${DUR},alimiter=limit=0.7:attack=3:release=60:level=0[x]`;
  run([...inputs, '-filter_complex', [...chains, mix].join(';'), '-map', '[x]', ...OUTF, A('assets/audio/sound-effects/piste-effets.wav')]);
  console.log(`effets : ${EV.length} évènements placés`);
}

/* ------------------------------------------------------------ 3. musique + ducking */
const MUSIC_GAIN = -6.5; // dB : la musique laisse la place à la voix et aux ambiances
{
  run([
    '-i', A('assets/audio/soundtrack/bande-originale.wav'),
    '-i', A('assets/audio/narration/piste-narration.wav'),
    '-filter_complex',
    `[0:a]${FMT},volume=${MUSIC_GAIN}dB[m];[1:a]${FMT},highpass=f=120,volume=6dB[k];` +
      `[m][k]sidechaincompress=threshold=0.06:ratio=3:attack=40:release=500:knee=4:detection=rms:link=average[d];` +
      `[d]atrim=0:${DUR},apad=whole_dur=${DUR}[o]`,
    '-map', '[o]', ...OUTF, A('assets/audio/soundtrack/piste-musique.wav'),
  ]);
}

/* ------------------------------------------------------------ 4. somme de contrôle + anti-saturation */
function sum() {
  run([
    '-i', A('assets/audio/narration/piste-narration.wav'),
    '-i', A('assets/audio/soundtrack/piste-musique.wav'),
    '-i', A('assets/audio/sound-effects/piste-effets.wav'),
    '-filter_complex', `[0:a][1:a][2:a]amix=inputs=3:normalize=0:dropout_transition=0[o]`,
    '-map', '[o]', ...OUTF, A('output/mix-reference.wav'),
  ]);
  return loud(A('output/mix-reference.wav'));
}
let m = sum();
if (m.tp > -1.0) {
  const g = -1.2 - m.tp;
  for (const f of ['assets/audio/narration/piste-narration.wav', 'assets/audio/soundtrack/piste-musique.wav', 'assets/audio/sound-effects/piste-effets.wav']) {
    run(['-i', A(f), '-af', `volume=${g.toFixed(2)}dB`, ...OUTF, A(f + '.tmp.wav')]);
    fs.renameSync(A(f + '.tmp.wav'), A(f));
  }
  console.log(`crête ${m.tp} dBTP > −1 : gain commun ${g.toFixed(2)} dB appliqué aux 3 pistes`);
  m = sum();
}
fs.rmSync(A('output/.narration-brute.wav'), { force: true });
const stems = {
  narration: loud(A('assets/audio/narration/piste-narration.wav')),
  musique: loud(A('assets/audio/soundtrack/piste-musique.wav')),
  effets: loud(A('assets/audio/sound-effects/piste-effets.wav')),
  mix: m,
};
// musique sous la voix vs hors voix (contrôle du ducking)
const under = [], gaps = [];
for (const n of nar) {
  const d = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', A(`assets/audio/narration/${n.id}.wav`)]).toString();
  under.push(meanVol(A('assets/audio/soundtrack/piste-musique.wav'), n.debut + 0.5, Math.max(0.5, d - 1)));
}
for (const [a, b] of [[0.2, 2.2], [14.5, 15.9], [21.5, 26.8], [36.9, 38.8], [55.5, 58.8], [67.0, 71.5], [76.5, 79.0]]) gaps.push(meanVol(A('assets/audio/soundtrack/piste-musique.wav'), a, b - a));
const avg = (v) => v.reduce((x, y) => x + y, 0) / v.length;
stems.ducking = { musique_sous_voix_dB: +avg(under).toFixed(1), musique_hors_voix_dB: +avg(gaps).toFixed(1) };
fs.writeFileSync(A('output/mix-mesures.json'), JSON.stringify(stems, null, 2));
console.log(JSON.stringify(stems, null, 2));
