import {writeFileSync} from 'node:fs';
const rate = 48000;
const frames = rate * 8;
const pcm = Buffer.alloc(frames * 4);
const tones = [[0.25,50],[0.8,57],[1.37,64],[1.96,65],[2.55,69],[3.21,64],[3.8,53],[4.37,60],[4.91,64],[5.48,67],[6.08,64],[6.66,62]];
const chords = [[0, [50,57,65]],[3.7,[53,60,64]]];
const hz = note => 440 * 2 ** ((note - 69) / 12);
const angle = (note, time) => 2 * Math.PI * hz(note) * time;
let random = 7814;
let room = 0;
for (let frame = 0; frame < frames; frame++) {
  const t = frame / rate;
  let left = 0;
  let right = 0;
  for (const [start, note] of tones) {
    const age = t - start;
    if (age < 0 || age > 4) continue;
    const phase = angle(note, age);
    const envelope = Math.min(age / 0.017, 1) * Math.exp(-1.8 * age);
    const piano = envelope * (Math.sin(phase) + 0.26 * Math.sin(2.002 * phase) + 0.12 * Math.sin(3.012 * phase));
    left += piano * 0.095;
    right += piano * 0.084;
  }
  for (const [start, notes] of chords) {
    const age = t - start;
    if (age < 0 || age > 4.6) continue;
    const envelope = Math.min(age / 1.15, 1, (4.6 - age) / 0.95);
    for (const note of notes) {
      const phase = angle(note, age);
      left += envelope * 0.011 * (Math.sin(phase) + 0.25 * Math.sin(2.008 * phase));
      right += envelope * 0.011 * (Math.sin(phase * 0.998) + 0.25 * Math.sin(2.006 * phase));
    }
  }
  random = (Math.imul(1664525, random) + 1013904223) >>> 0;
  const noise = random / 2147483648 - 1;
  room = room * 0.992 + noise * 0.008;
  const ambience = room * 0.045;
  const fade = Math.min(t / 0.35, 1, (8 - t) / 1.2);
  pcm.writeInt16LE(Math.round((left + ambience) * fade * 32767), frame * 4);
  pcm.writeInt16LE(Math.round((right + ambience) * fade * 32767), frame * 4 + 2);
}
const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + pcm.length, 4);
header.write('WAVEfmt ', 8);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(2, 22);
header.writeUInt32LE(rate, 24);
header.writeUInt32LE(rate * 4, 28);
header.writeUInt16LE(4, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(pcm.length, 40);
writeFileSync(new URL('./assets/musique.wav', import.meta.url), Buffer.concat([header, pcm]));

