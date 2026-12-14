// Plan des corrections, en numéros d'image de la V3 (24 im/s). Source unique des durées.
export const FPS = 24, TOTAL = 7480;
// [id, première image, image de fin (exclue), source, décalage dans la source en s]
export const SHOTS = [
  ["terrasse", 108, 236, "terrasse", 0],
  ["terrasse-cu", 236, 319, "terrasseCU", 2.75],
  ["cousin", 309, 440, "cousin", 0.2],
  ["ecran", 440, 652],
  ["cousin-cu", 652, 726, "cousinCU2", 1.5],
  ["laptop", 1461, 1613],
  ["cliente-dos", 1613, 1690, "clienteDos2", 1.75],
  ["cliente-face", 1690, 1803, "clienteFace2", 3.2],
  ["r-terrasse", 6520, 6558, "terrasse", 9.9],
  ["r-cousin", 6549, 6586, "cousin", 6.9],
  ["r-cliente", 6607, 6644, "clienteFace2", 5.9],
].map(([id, a, b, src, at]) => ({ id, a, b, n: b - a, src, at }));
// Plages remplacées dans la V3 ; tout le reste est repris tel quel.
export const PATCHES = [["p1", 108, 726], ["p2", 1461, 1803], ["p3", 6520, 6644]];
// Raccords : images V3 exactes sous les fondus. 4e valeur : dernière image propre (exclue), tenue jusqu'à la fin du fondu.
export const HANDLES = [
  ["village", 108, 118, 111], ["universite", 716, 726], ["bureau", 1461, 1471], ["labo", 6586, 6607],
];
export const STILLS = [["labo-debut", 6586], ["labo-fin", 6606], ["reunion-debut", 6644]];
