// Démonstration chez le cousin : temps locaux de la scène « ecran ». Sert à l'image et au son.
export const TYPED = "stock - sortie);";
const t0 = 0.35, step = 0.112;
const typed = [...TYPED].map((c, i) => ({ t: +(t0 + i * step + ((i * 7) % 3) * 0.012).toFixed(3), k: c }));
const z = 0.45; // temps laissé pour lire la ligne tapée
const at = (t) => +(t + z).toFixed(3);
export const DEMO = {
  typed, run: at(2.75),
  a: [at(3.55), at(3.8)], aEnter: at(4.35), b: [at(5.05), at(5.3)], bEnter: at(5.9), result: at(6),
  keys: [...typed, ...[[2.7, "enter"], [3.55, "4"], [3.8, "0"], [4.35, "enter"], [5.05, "1"], [5.3, "5"], [5.9, "enter"]].map(([t, k]) => ({ t: at(t), k }))],
};
