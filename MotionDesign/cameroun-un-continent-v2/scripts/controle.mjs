#!/usr/bin/env node
// Contrôle d'un rendu : format, durée, images noires, images figées, sonie et crête.
// Usage : node scripts/controle.mjs output/fichier.mp4
import { execFileSync, spawnSync } from 'node:child_process';
const f = process.argv[2];
const p = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-count_packets', '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate,nb_read_packets,pix_fmt,sample_rate,duration:format=duration,size,bit_rate', '-of', 'json', f]));
const v = p.streams.find((s) => s.codec_type === 'video'), a = p.streams.find((s) => s.codec_type === 'audio');
const e = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-vf', 'scale=640:-2,blackdetect=d=0.06:pix_th=0.06,freezedetect=n=-58dB:d=0.4', '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 }).stderr;
const last = (re) => [...e.matchAll(re)].pop()?.[1];
console.log(JSON.stringify({
  fichier: f, video: `${v.codec_name} ${v.width}x${v.height} ${v.r_frame_rate} ${v.pix_fmt}`, images: +v.nb_read_packets, duree_video: +v.duration, audio: a && `${a.codec_name} ${a.sample_rate} Hz`, duree_audio: a && +a.duration, taille_Mo: +(p.format.size / 1048576).toFixed(1),
  images_noires: [...e.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => [+m[1], +m[2]]),
  images_figees: [...e.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => +m[1]),
  sonie_LUFS: +last(/I:\s+(-?[\d.]+) LUFS/g), crete_dBTP: +last(/Peak:\s+(-?[\d.]+) dBFS/g),
}, null, 2));
