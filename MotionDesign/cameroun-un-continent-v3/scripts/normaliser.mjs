#!/usr/bin/env node
// Normalise les segments de clips.json : découpe à l'image près, recadrage 16:9 SANS déformation,
// agrandissement Lanczos, netteté légère, H.264 bt709, GOP court, sans son (l'audio Kling n'est pas utilisé).
// La cadence native (24 i/s) est conservée : aucune image n'est interpolée, sauf pour un segment marqué
// « ralenti » (clips.json) : ralenti par interpolation de mouvement (minterpolate), sortie 30 i/s.
// Usage : node scripts/normaliser.mjs [--force]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const C = JSON.parse(fs.readFileSync(path.join(ROOT, 'clips.json'), 'utf8'));
const P = JSON.parse(fs.readFileSync(path.join(ROOT, 'production.json'), 'utf8'));
const force = process.argv.includes('--force');
const { largeur: W, hauteur: H, crf } = C.sortie;
const IN = path.join(ROOT, 'assets/kling'), OUT = path.join(ROOT, 'assets/kling-normalises');
const probe = (f) => {
  const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=width,height,r_frame_rate,nb_read_packets', '-of', 'json', f]));
  const s = j.streams[0], [n, d] = s.r_frame_rate.split('/').map(Number);
  return { w: s.width, h: s.height, fps: n / d, images: +s.nb_read_packets };
};
const segs = { ...C.segments };
for (const s of P.scenes) for (const p of s.plans)
  if (p.remplacer_par && fs.existsSync(path.join(IN, p.remplacer_par))) segs['remplacement-' + p.id] = { clip: p.remplacer_par };
const index = {};
for (const [id, s] of Object.entries(segs)) {
  const src = path.join(IN, s.clip), out = path.join(OUT, id + '.mp4');
  const m = probe(src);
  const a = Math.round((s.bornes?.[0] ?? 0) * m.fps), b = Math.min(m.images, Math.round((s.bornes?.[1] ?? 1e3) * m.fps));
  let [x, y, w] = s.recadrage || [0, 0, 0];
  let h;
  if (s.recadrage) h = Math.round((w * 9) / 16 / 2) * 2;
  else { w = Math.min(m.w, (m.h * 16) / 9); w = Math.floor(w / 2) * 2; h = Math.floor((w * 9) / 16 / 2) * 2; x = (m.w - w) >> 1; y = (m.h - h) >> 1; }
  if (x + w > m.w || y + h > m.h) throw new Error(`recadrage hors image : ${id}`);
  if (force || !fs.existsSync(out) || fs.statSync(out).mtimeMs < fs.statSync(path.join(ROOT, 'clips.json')).mtimeMs) {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-an', '-vf',
      `trim=start_frame=${a}:end_frame=${b},setpts=PTS-STARTPTS,crop=${w}:${h}:${x}:${y},scale=${W}:${H}:flags=lanczos+accurate_rnd,unsharp=7:7:0.45:5:5:0,setsar=1${s.ralenti ? `,setpts=PTS/${s.ralenti},minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1` : ''},format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', String(crf), '-g', '12', '-bf', '0', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', out], { stdio: 'inherit' });
  }
  const n = probe(out);
  // un ralenti interpolé produit plus d'images que la source ; build.mjs vérifie ensuite que la durée suffit
  const attendu = s.ralenti ? n.images : b - a;
  index[id] = { fichier: 'assets/kling-normalises/' + id + '.mp4', source: 'assets/kling/' + s.clip, source_px: `${m.w}x${m.h}`, zone_px: `${w}x${h}+${x}+${y}`, agrandissement_4k: +(3840 / w).toFixed(2), images: n.images, fps: n.fps, duree: +(n.images / n.fps).toFixed(3), ...(s.ralenti && { ralenti: s.ralenti, interpolation: 'minterpolate mci' }) };
  if (Math.abs(n.images - attendu) > 1) throw new Error(`${id} : ${n.images} images au lieu de ${attendu}`);
}
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2));
console.log(`${Object.keys(index).length} segments normalisés en ${W}x${H}`);
