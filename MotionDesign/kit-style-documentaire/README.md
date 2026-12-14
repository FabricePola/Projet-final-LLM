# Kit « Documentaire biographique 3D »

Kit pour produire des vidéos dans le style de « Créer l'intangible, transformer le réel » (POLA IA).

| Fichier | Contenu |
|---|---|
| `GUIDE-DE-STYLE.md` | **le guide complet** : format, récit, rythme, couleurs, typo, mise en page, effets, plans générés, 3D, révélation, son, interdits, méthode pas à pas, contrôle qualité, pièges |
| `DESIGN.md` | les valeurs exactes (couleurs, polices, tailles, positions, mouvements), lues automatiquement par HyperFrames et Claude |
| `compositions/s01…s05.html` | 5 scènes modèles commentées : plans générés · globe · réseau 3D · chiffre clé · révélation |
| `assets/css/doc.css`, `assets/js/doc.js`, `assets/js/fx3d.js` | l'habillage, les animations et la 3D du film, réutilisables tels quels |
| `plan.json` | le plan du film : scènes, actes, voix, musiques, effets |
| `scripts/` | `timing.mjs` (la voix fixe les temps) · `build-index.mjs` (écrit `index.html`) · `generate-shots.mjs` (plans HeyGen) · `render-segments.sh` (rendu fiable) · `timeline.mjs` (chapitres + timeline) |
| `SPEC.modele.md`, `shots.modele.json`, `audio_request.modele.json` | modèles à copier pour une nouvelle vidéo |
| `docs/` | une image par scène du film d'origine |
| `assets/exemple/` | médias de démonstration (à remplacer) |

Démonstration : `npm run timing` puis `npm run dev` (aperçu) — 5 scènes, 1 min 10.
Nouvelle vidéo : copier ce dossier et suivre le § 15 du guide.
