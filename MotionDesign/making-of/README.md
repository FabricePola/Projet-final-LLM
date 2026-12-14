# « De l'idée à la vidéo » — making-of (HyperFrames)

Making-of (1920 × 1080, 24 i/s) du documentaire « Créer l'intangible, transformer le réel »,
construit sur le kit `kit-style-documentaire` (DESIGN.md et GUIDE-DE-STYLE.md restent la référence de style).

**V6 : 77,4 s**, `making-of-1080p-v6.m4v` : la V5 avec la légende de l'extrait corrigée vers 49 s (durée du documentaire : 5 min 11 s). La V5 (table sans clavier, souris ni casque, geste corrigé vers 15 s, fin refaite avec le film corrigé) reste dans `making-of-1080p-v5.m4v`. La V4 (sans les deux moniteurs) reste dans `making-of-1080p-v4.m4v`, la V3 reste dans `making-of-1080p-v3.m4v`, la V2 de 90 s dans `renders/making-of-1080p-v2.m4v`.

| Fichier | Contenu |
|---|---|
| `index.html` | racine : 9 scènes, 7 plans du film corrigé à la fin, narration, musique, effets |
| `compositions/m1…m7.html` | une scène par fichier (m6a, m6b, m6c : guide de style, extrait, raccord-titre) |
| `assets/js/mo.js`, `assets/css/mo.css` | incrustation en perspective dans les écrans, pastilles d'outils, cartes |
| `assets/shots/oA…oD` | plans générés du nouveau bureau (image + vidéo) et versions détourées `-key.webm` |
| `assets/presenter/` | plans où le personnage parle face caméra (`m*.mp4`, lèvres synchronisées sur `m*.wav`, extraits de la narration), image fixe `pA.png` (seule utilisée : même bureau à deux écrans et même personnage partout ; `pB–pD.png` abandonnées), versions détourées `m*-key.webm`, images médianes |
| `assets/clips/` | extraits coupés à l'image près : `Video_final.mp4` (V2–V4), film corrigé `creer-l-intangible-v3-corrigee` pour la fin V5 (`end1…end7`) |
| `assets/captures/` | captures réelles (compte personnel masqué), images v1/v2 de l'avant-après |
| `assets/brand/` | logos officiels (OpenAI, Claude, Kling via theSVG ; Higgsfield favicon officiel ; HyperFrames depuis le paquet `hyperframes` ; Pola IA depuis `References/Pola ia.png`) |
| `TIMECODES.md` | tableau des timecodes source et montage |
| `REVIEW.md` | contrôles effectués |
| `scripts/` | `clean-plate-v5.py` + `remove-hardware-v5.py` (V5 : retirent moniteurs, clavier, souris, sous-main et casque → `assets/presenter/*-v5.mp4`), `build-end-v5.sh` (plans de la fin V5), `clean-plate.py` + `remove-screens.py` (V4 : retirent les deux moniteurs des plans parlants → `assets/presenter/*-clean.mp4`), `build-narration-v3.sh` (voix V3 recalée), `gen-m6a-v3.sh` (plan m6a V3), `key-presenter.py` (détourage des écrans des plans parlants), `key-screens.py` (anciens plans), `build-narration.sh` (piste de voix), `render-segments.sh` |

Commandes : `npm run dev` (aperçu), `npm run check`, `npm run render` (MP4 dans `renders/`).
Changer la voix : remplacer `assets/voice/v*.wav` par l'enregistrement, puis `bash scripts/build-narration-v3.sh` (V3).
Timecodes V3 et correspondance avec la V2 : `TIMECODES.md`.
