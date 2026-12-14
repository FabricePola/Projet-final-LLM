#!/usr/bin/env node
// Couches de parallaxe (2,5D) à partir des images validées — SANS régénération :
//   • NN-bg.jpg  : la plate 4K dont la zone du personnage est comblée par diffusion
//                  (« push-pull » des pixels voisins) — visible seulement sur quelques pixels
//                  quand le premier plan glisse ;
//   • NN-fg.png  : les pixels ORIGINAUX de la plate (aucune retouche du visage ni du corps),
//                  avec l'alpha du détourage local (u2net_human_seg) durci, recadrés à leur boîte ;
//   • layers.json : boîte et point d'ancrage de chaque premier plan (pixels 4K).
// Les images sources et les plates ne sont jamais modifiées.
//   node scripts/prepare-layers.mjs [NN ...]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PLATES = path.join(ROOT, 'assets/images/plates');
const CUTS = path.join(ROOT, 'assets/images/cutouts');
const OUT = path.join(ROOT, 'assets/images/layers');
const W = 3840, H = 2160;
const CLOSE = 26; // rayon de fermeture du masque (pixels 4K)
// Images où le personnage est bien isolé : la parallaxe ne crée pas d'artefact visible.
// (02, 06, 07, 11, 14, 16, 19 : scènes de groupe → un seul calque, mouvement de caméra seul.)
const PARALLAX = ['01', '03', '04', '05', '08', '09', '10', '12', '13', '15', '17', '18', '20'];
const ids = process.argv.slice(2).length ? process.argv.slice(2) : PARALLAX;

fs.mkdirSync(OUT, { recursive: true });
const file = (dir, id, ext) => {
  const f = fs.readdirSync(dir).find((n) => n.startsWith(id + '-') && n.endsWith(ext));
  if (!f) throw new Error(`introuvable : ${id}*${ext} dans ${dir}`);
  return path.join(dir, f);
};
function ff(args, input) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { input, maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(r.stderr.toString());
  return r.stdout;
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function dilate(mask, r) { // dilatation carrée exacte par sommes préfixes (séparable)
  const tmp = new Uint8Array(W * H), out = new Uint8Array(W * H), P = new Int32Array(Math.max(W, H) + 1);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) P[x + 1] = P[x] + mask[y * W + x];
    for (let x = 0; x < W; x++) tmp[y * W + x] = P[Math.min(W, x + r + 1)] - P[Math.max(0, x - r)] > 0 ? 1 : 0;
  }
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) P[y + 1] = P[y] + tmp[y * W + x];
    for (let y = 0; y < H; y++) out[y * W + x] = P[Math.min(H, y + r + 1)] - P[Math.max(0, y - r)] > 0 ? 1 : 0;
  }
  return out;
}

function close(mask, r) { // fermeture morphologique : comble les fentes et trous plus étroits que 2r
  const d = dilate(mask, r);
  for (let i = 0; i < W * H; i++) d[i] = 1 - d[i];
  const e = dilate(d, r);
  for (let i = 0; i < W * H; i++) e[i] = 1 - e[i];
  return e;
}

function pushPull(rgb, known) { // comble les pixels inconnus par diffusion multi-échelle
  const levels = [{ w: W, h: H, c: new Float32Array(W * H * 3), k: new Float32Array(W * H) }];
  for (let i = 0; i < W * H; i++) {
    const k = known[i];
    levels[0].k[i] = k;
    for (let ch = 0; ch < 3; ch++) levels[0].c[i * 3 + ch] = rgb[i * 3 + ch] * k;
  }
  while (levels.at(-1).w > 1 || levels.at(-1).h > 1) { // tirer (pull)
    const a = levels.at(-1), w = Math.max(1, a.w >> 1), h = Math.max(1, a.h >> 1);
    const c = new Float32Array(w * h * 3), k = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let sk = 0, s0 = 0, s1 = 0, s2 = 0;
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
        const xx = Math.min(a.w - 1, 2 * x + dx), yy = Math.min(a.h - 1, 2 * y + dy), j = yy * a.w + xx;
        sk += a.k[j]; s0 += a.c[j * 3]; s1 += a.c[j * 3 + 1]; s2 += a.c[j * 3 + 2];
      }
      const o = y * w + x;
      if (sk > 0) { c[o * 3] = s0 / sk; c[o * 3 + 1] = s1 / sk; c[o * 3 + 2] = s2 / sk; }
      k[o] = Math.min(1, sk);
      // c contient ici la couleur moyenne (non prémultipliée) — on la re-prémultiplie par k
      c[o * 3] *= k[o]; c[o * 3 + 1] *= k[o]; c[o * 3 + 2] *= k[o];
    }
    levels.push({ w, h, c, k });
  }
  // couleur non prémultipliée au sommet
  const top = levels.at(-1);
  for (let i = 0; i < top.w * top.h; i++) if (top.k[i] > 0) for (let ch = 0; ch < 3; ch++) top.c[i * 3 + ch] /= top.k[i];
  for (let l = levels.length - 2; l >= 0; l--) { // pousser (push), interpolation bilinéaire
    const a = levels[l], b = levels[l + 1];
    for (let y = 0; y < a.h; y++) {
      const fy = Math.min(b.h - 1, Math.max(0, (y + 0.5) / 2 - 0.5)), y0 = Math.floor(fy), y1 = Math.min(b.h - 1, y0 + 1), vy = fy - y0;
      for (let x = 0; x < a.w; x++) {
        const fx = Math.min(b.w - 1, Math.max(0, (x + 0.5) / 2 - 0.5)), x0 = Math.floor(fx), x1 = Math.min(b.w - 1, x0 + 1), vx = fx - x0;
        const o = y * a.w + x, k = a.k[o];
        for (let ch = 0; ch < 3; ch++) {
          const u = (b.c[(y0 * b.w + x0) * 3 + ch] * (1 - vx) + b.c[(y0 * b.w + x1) * 3 + ch] * vx) * (1 - vy)
            + (b.c[(y1 * b.w + x0) * 3 + ch] * (1 - vx) + b.c[(y1 * b.w + x1) * 3 + ch] * vx) * vy;
          const own = k > 0 ? a.c[o * 3 + ch] / k : 0;
          a.c[o * 3 + ch] = k * own + (1 - k) * u;
        }
      }
    }
  }
  const out = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H * 3; i++) out[i] = Math.max(0, Math.min(255, Math.round(levels[0].c[i])));
  return out;
}

const manifestPath = path.join(OUT, 'layers.json');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
for (const id of ids) {
  const t0 = Date.now();
  const plate = file(PLATES, id, '.jpg'), cut = file(CUTS, id, '.png');
  const name = path.basename(plate, '.jpg');
  const rgb = ff(['-i', plate, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
  const alpha = ff(['-i', cut, '-vf', `scale=${W}:${H},format=rgba,alphaextract,format=gray`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-']);
  if (rgb.length !== W * H * 3 || alpha.length !== W * H) throw new Error(`${id}: taille inattendue`);

  const a2 = new Uint8Array(W * H), bin = new Uint8Array(W * H), core = new Uint8Array(W * H);
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let i = 0; i < W * H; i++) {
    a2[i] = Math.round(255 * smooth(0.3, 0.7, alpha[i] / 255));
    core[i] = a2[i] > 128 ? 1 : 0;
  }
  // le détourage automatique laisse parfois une fente dans une main ou un bras (ex. image 10) :
  // on la comble avec les pixels ORIGINAUX de la plate (fermeture de rayon CLOSE px)
  const closed = close(core, CLOSE);
  let added = 0;
  for (let i = 0; i < W * H; i++) if (closed[i] && a2[i] < 250) { a2[i] = 255; added++; }
  for (let i = 0; i < W * H; i++) {
    const v = a2[i];
    if (v > 8) {
      bin[i] = 1;
      const x = i % W, y = (i / W) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  const fill = dilate(bin, 8); // marge comblée : retire le liseré du contour sans flouter le décor voisin
  const known = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) known[i] = fill[i] ? 0 : 1;
  const bg = pushPull(rgb, known);
  ff(['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-i', '-', '-q:v', '2', path.join(OUT, `${name}-bg.jpg`)], bg);

  const m = 6; // marge
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(W - 1, x1 + m); y1 = Math.min(H - 1, y1 + m);
  let bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  if (bw % 2) { if (x1 < W - 1) x1++; else x0--; bw++; }
  if (bh % 2) { if (y1 < H - 1) y1++; else y0--; bh++; }
  const rgba = Buffer.alloc(bw * bh * 4);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const i = (y + y0) * W + (x + x0), o = (y * bw + x) * 4;
    rgba[o] = rgb[i * 3]; rgba[o + 1] = rgb[i * 3 + 1]; rgba[o + 2] = rgb[i * 3 + 2]; rgba[o + 3] = a2[i];
  }
  ff(['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${bw}x${bh}`, '-i', '-', '-compression_level', '9', path.join(OUT, `${name}-fg.png`)], rgba);
  manifest[id] = { name, bg: `assets/images/layers/${name}-bg.jpg`, fg: `assets/images/layers/${name}-fg.png`, box: [x0, y0, bw, bh], anchor: [x0 + bw / 2, y1] };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`${name} : fermeture +${added} px, fond comblé + premier plan ${bw}×${bh} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
