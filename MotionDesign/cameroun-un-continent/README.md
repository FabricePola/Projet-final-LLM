# Cameroun : un continent dans un pays

Bande-annonce documentaire touristique de **90 s**, 16:9, rendue en **3840×2160 à 30 i/s** (MP4), réalisée avec **HyperFrames 0.10.4** dans le style du `kit-style-documentaire`. Narration en français, une voix masculine (HeyGen, voix « Gaston »), bande originale instrumentale **composée et synthétisée pour ce projet**, effets sonores sous licences libres.

## Livrables

| Livrable | Emplacement |
|---|---|
| Vidéo finale 4K | `output/Cameroun_Un_Continent_Dans_Un_Pays.mp4` |
| Prévisualisation 1080p | `output/Cameroun_Un_Continent_Dans_Un_Pays_Preview.mp4` |
| Sous-titres français | `output/Cameroun_Un_Continent_Dans_Un_Pays.srt` |
| Composition principale | `index.html` |
| 9 compositions de scène | `compositions/s01.html` … `s09.html` |
| Timeline centralisée | `production.json` (source unique), tableau lisible : `docs/TIMELINE.md` |
| Moteur des plans et de la carte | `assets/js/cine.js`, `assets/css/cine.css` (+ `doc.js`, `doc.css` du kit) |
| Carte animée | `assets/maps/carte-cameroun.js` (Natural Earth 1:50m), `assets/maps/lieux.json` (coordonnées sourcées) |
| Narration | `assets/audio/narration/n01…n09.wav` (+ horodatage mot à mot `.words.json`), piste placée `piste-narration.wav` |
| Bande originale | `assets/audio/soundtrack/bande-originale.wav` (stéréo 48 kHz 24 bits), piste avec ducking `piste-musique.wav` |
| Effets sonores | `assets/audio/sound-effects/ambiances/*.mp3`, piste placée `piste-effets.wav`, crédits `assets/audio/sound-effects/CREDITS.md` |
| Contrôle d'identité | `docs/controle-identite.jpg` |
| Rapport de production et de contrôle qualité | `docs/RAPPORT-PRODUCTION.md` |
| Revue visuelle | `REVIEW.md` |

## Arborescence

```
assets/avatar/             avartar.mp4 — référence maîtresse d'identité (contrôle seulement, pas dans le film)
assets/images/sources/     les 20 images validées (copies renommées, jamais modifiées) + CORRESPONDANCE.txt
assets/images/plates/      plates 4K (recadrage 16:9 sans le bandeau incrusté des images 11 à 20)
assets/images/cutouts/     détourages locaux du personnage (hyperframes remove-background, u2net_human_seg)
assets/images/layers/      calques de parallaxe : fond comblé + premier plan aux pixels d'origine
assets/video/              (vide : aucune vidéo générée — le film est composé à partir des images)
assets/audio/narration/    voix HeyGen + piste placée
assets/audio/soundtrack/   bande originale + piste avec ducking
assets/audio/sound-effects/ effets (kit + ambiances libres) + piste placée + CREDITS.md
assets/maps/               fond de carte, lieux vérifiés, données de la carte animée
assets/css/, assets/js/    rôle du dossier « styles » : styles et moteur partagés
compositions/              une composition par scène (générées)
scripts/                   toute la chaîne de production (ci-dessous)
output/                    vidéos, SRT, mix de référence et mesures
docs/                      timeline, rapport, contrôle d'identité
```

## Chaîne de production (reproductible, sans crédit)

| Étape | Commande | Ce qu'elle fait |
|---|---|---|
| Plates 4K | `bash scripts/prepare-images.sh` | recadre et agrandit les 20 images validées (Lanczos) |
| Calques | `node scripts/prepare-layers.mjs` | fond comblé par diffusion + premier plan aux pixels d'origine (13 images) |
| Carte | `node scripts/prepare-map.mjs` | extrait les pays de Natural Earth, contrôle étiquettes et lieux |
| Musique | `node scripts/compose-music.mjs` | compose et synthétise la bande originale (déterministe, graine fixe) |
| Mixage | `node scripts/mix-audio.mjs` | 3 pistes : narration −16 LUFS, musique avec ducking, effets ; mesure crête et sonie |
| Compositions | `node scripts/build.mjs` | génère les 9 scènes, `index.html`, le SRT et `docs/TIMELINE.md` depuis `production.json` |
| Contrôle | `npx --yes hyperframes@0.10.4 check` | lint, exécution, mise en page, mouvement, contraste |
| Aperçu | `npx --yes hyperframes@0.10.4 preview` | Studio dans le navigateur |
| Rendu | `npm run render:preview` puis `npm run render` | 1080p brouillon, puis 4K qualité « delivery » |

La narration HeyGen est le seul élément produit avec des crédits (autorisé). Elle est déjà générée : relancer la chaîne ne la régénère pas.

## Modifier le film

Tout se règle dans `production.json`, puis `node scripts/build.mjs` :

- **plans** : image (`img`), temps globaux (`debut`, `fin`), caméra `cam` = `[u, échelle, foyerX, foyerY, rotation°]` (le foyer est la fraction de l'image placée au centre ; le cadre reste toujours couvert), entrée (`fondu`, `iris`, `coupe`), parallaxe (`par`, `parZ`), atmosphère (`atmo` : `rays`, `glow`, `mist`, `clouds`, `dust`, `birds`, `smoke`, `falls`, `spray`, `glints`, `tint`) ;
- **titres** : `titre` de chaque scène (nom, ligne, début, tenue) ;
- **cartes** : `carte` de chaque scène (`de`, `vers`, étapes déjà vues) ;
- **narration** : `narration` (début de chaque fichier). Après un changement de placement, relancer aussi `node scripts/mix-audio.mjs`.

Le projet s'ouvre aussi dans l'application de bureau HyperFrames pour continuer l'édition. Après une modification dans l'application, `production.json` n'est plus la seule source : relancer `build.mjs` écraserait ces modifications.
