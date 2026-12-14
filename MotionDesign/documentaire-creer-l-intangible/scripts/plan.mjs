// Plan de montage : source unique des durées. Une scène = un fichier de compositions/, un clip = une vidéo préparée.
export const FPS = 24;
const V3 = "../References/creer-l-intangible-pola-ia-v3-1080p.mp4";
const C = (n) => `assets/clips/${n}.mp4`;
const R = [
  ["village", 2.75, C("village"), 0.2], ["terrasse-a", 5.25, C("terrasse"), 0], ["terrasse-cu", 4.25, C("terrasseCU"), 0.4],
  ["terrasse-b", 2, C("terrasse"), 5.9], ["carnet-1", 4.5],
  ["cousin-a", 4.25, C("cousin"), 0, { scene: 1 }], ["ecran", 9.5], ["cousin-cu", 5.5, C("cousinCU2"), 0.6], ["cousin-b", 3, C("cousin"), 6.4, { scene: 1 }],
  ["universite", 4.6, V3, 30], ["labo", 5.3, C("labo"), 0.6], ["master", 2.4, V3, 39.95], ["stegano", 3, V3, 42.9],
  ["arrivee", 5.7, C("arrivee"), 0.4], ["bureau", 7.6, V3, 53.7],
  ["installe", 5.7], ["cliente-a", 7, C("clienteDos"), 0.9, { scene: 1 }], ["rapport", 7.2], ["cliente-face", 5.7, C("clienteFace2"), 2.3], ["carnet-2", 4.4],
  ["carte", 2.6, V3, 79.9], ["interface", 7.8, V3, 83], ["reunion", 3.5, V3, 91.7], ["nuit", 4.2, V3, 105.1],
  ["globe-1", 4.5, V3, 109.9, { crop: 1.25 }], ["ile", 1.8, V3, 115.3], ["accenture", 3.7, V3, 117.6], ["equipe", 3.6, V3, 121.9], ["anneau", 3.1],
  ["globe-2", 4, V3, 145.1, { crop: 1.25 }], ["quebec", 2, V3, 149.1], ["cv", 2.7, V3, 153.5], ["sirf", 2.1, V3, 158.4], ["compteurs", 4.3, V3, 162.1], ["architectes", 3.5, V3, 167.8],
  ["bureau-hiver", 5.8, V3, 183.5], ["ministere", 16.6], ["carnet-3", 4.1],
  ["certifs", 5.3, V3, 216.4], ["classe", 6.8, V3, 235.9], ["poste-ia", 6.9, V3, 243.1],
  ["vision", 5.8, C("vision"), 0.3], ["strategie", 6.1, V3, 266.3, { max: 5 }],
  ["terrasse-c", 4.1, C("terrasse"), 8.2], ["cliente-b", 2.8, C("clienteDos"), 4.5, { scene: 1 }], ["cliente-face-b", 1.8, C("clienteFace2"), 6], ["rapport-b", 2.5], ["carnet-4", 6.4],
  ["aube", 5.2, V3, 284.6], ["revelation", 18.7, V3, 291.2],
];
let f = 0, acc = 0;
export const SHOTS = R.map(([id, d, src, at, o = {}]) => {
  acc += d; const end = Math.round(acc * FPS); const s = { id, start: f / FPS, dur: (end - f) / FPS, frames: end - f, src, at, ...o }; f = end; return s;
});
export const TOTAL = f / FPS;
export const T = Object.fromEntries(SHOTS.map((s) => [s.id, s.start]));
export const VOICE = { n01a: 1, n01b: 12, n02a: 19.1, n02c: 32.9, n03: 41.3, n04: 56.6, n05a: 70.5, n05b: 77.8, n05c: 90, n06: 100, n08: 118.1, n10: 134.9, n12a: 153.4, n12b: 159.4, n12c: 170, n14: 179.8, n17: 199, n18a: 210.6, n18b: 214.9, n18c: 222, n18d: 228.5, n18e: 237.2, n18f: 239.7, n18g: 244.9 };
