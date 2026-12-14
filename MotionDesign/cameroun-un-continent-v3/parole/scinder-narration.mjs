#!/usr/bin/env node
// Coupe trois lignes de narration V1 dans un silence entre deux phrases, pour caler chaque phrase sur
// le moment où l'avatar regarde la caméra. Aucun mot n'est supprimé ni accéléré ; les originaux restent.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const D = 'assets/audio/narration/';
const COUPES = { n04: [3.12, 'Chaque'], n05: [1.78, 'Ici,'], n08: [2.7, 'Chaque'] };
let tsv = fs.readFileSync(D + 'lignes.tsv', 'utf8').trimEnd();
for (const [n, [t, mot]] of Object.entries(COUPES)) {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${D}${n}.wav`, '-af', `atrim=0:${t},afade=t=out:st=${t - 0.02}:d=0.02`, `${D}${n}a.wav`]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${D}${n}.wav`, '-af', `atrim=${t},asetpts=PTS-STARTPTS,afade=t=in:d=0.02`, `${D}${n}b.wav`]);
  const w = JSON.parse(fs.readFileSync(`${D}${n}.words.json`, 'utf8'));
  const i = w.findIndex((x) => x.text === mot);
  fs.writeFileSync(`${D}${n}a.words.json`, JSON.stringify(w.slice(0, i), null, 2));
  fs.writeFileSync(`${D}${n}b.words.json`, JSON.stringify(w.slice(i).map((x) => ({ ...x, start: +(x.start - t).toFixed(3), end: +(x.end - t).toFixed(3) })), null, 2));
  if (!tsv.includes(n + 'a\t')) {
    const l = tsv.split(/\r?\n/).find((x) => x.startsWith(n + '\t')).split('\t')[1], k = l.indexOf(mot);
    tsv += `\n${n}a\t${l.slice(0, k).trim()}\n${n}b\t${l.slice(k).trim()}`;
  }
}
fs.writeFileSync(D + 'lignes.tsv', tsv + '\n');
