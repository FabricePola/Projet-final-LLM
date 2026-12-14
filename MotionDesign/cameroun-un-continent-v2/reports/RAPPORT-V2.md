# Rapport V2 — contrôle qualité et comparaison avec la V1

**Film** : Cameroun : un continent dans un pays · 90 s · 10 décembre 2026
**Projet** : `cameroun-un-continent-v2/` (HyperFrames 0.10.4). La V1 reste intacte dans `cameroun-un-continent/`.

## 1. Résultat

Le film ne contient plus aucune image fixe. Il est monté à partir de vos clips Kling ; seules les cartes sont des animations graphiques.

| | V1 | V2 |
|---|---|---|
| Clips vidéo animés | 0 | 20 clips sources, 36 plans montés |
| Durée de vidéo réellement animée | 0 s | 84,4 s |
| Cartes animées | 5 transitions | 5,6 s à l'écran, 6 transitions (Rhumsiki est maintenant localisé) |
| Images fixes avec mouvement de caméra | 20 | 0 |
| Plans du cahier des charges remplacés par de la vidéo | — | 27 sur 27, dont 4 par substitution |

## 2. Améliorations constatées à l'image

- **Corps** : l'avatar marche, se retourne, ouvre les bras, goûte un plat et salue. En V1, il était immobile.
- **Interactions** : visiteurs et guide à Waza, artisans à Foumban, main dans le dos pendant l'ascension, pêcheurs à Kribi, repas partagé.
- **Décors** : eau, brume, vagues, fumée, oiseaux, éléphants et feuillages bougent réellement.
- **Avatar** : visage, barbe et corpulence stables sur les passages montés, sans lunettes.
- **Montage** : coupes franches dans les scènes, fondus courts aux changements de lieu, raccord poisson frais → poisson braisé, grésillement entendu avant l'image.
- **Bandeaux incrustés** : retirés par recadrage, titres refaits dans HyperFrames.
- **Titre final** : placé dans le ciel, il ne couvre pas l'avatar.

Voix et musique sont celles de la V1. Les effets sonores ont été replacés sur les nouvelles actions.

## 3. Plans couverts par substitution

Aucun clip n'a été fourni sous le nom de Rhumsiki ou de l'introduction.

| Plan | Prévu | Monté |
|---|---|---|
| P01 | survol de Rhumsiki au lever du soleil | vue aérienne des chutes d'Ekom-Nkam (1 s) |
| P04 | formations rocheuses de Rhumsiki | rochers et avatar devant un rocher au soleil couchant (Conclusion-Part1) |
| P05 | marche et rencontre avec les habitants | repas offert par des habitants (début de Gastronomie-Part3) ; il ne marche pas |
| P06 | village et vue panoramique | village aux murs de pierre (Conclusion-Part1), sans panorama |

Les rochers et le village montés **ne représentent pas fidèlement Rhumsiki** (pas d'aiguilles volcaniques ni de toits coniques). Les prompts pour générer des plans dédiés sont dans `PLANS-A-GENERER.md`.

## 4. Écarts avec le cahier des charges

- **Rhumsiki dure 8 s au lieu de 10, Waza 12 s au lieu de 10** : la matière manquait à Rhumsiki. La musique change encore à 18 s, soit 2 s après l'arrivée à Waza.
- **P13** : les marcheurs sont au pied de chutes, pas en forêt. Le décor de ce plan ressemble peu à Ekom-Nkam ; il est limité à 1,7 s.
- **P02 et P03**, **P16 et P17**, **P26 et P27** sont joués en prises continues, sans coupe entre les deux plans.
- **P26** : l'avatar salue face caméra, il ne contemple pas l'océan. Le plan correspondant sert à l'introduction.
- **Tenues** : à Foumban et au mont Cameroun, l'avatar change de tenue entre deux clips.
- **Vitesse** : entre ×0,6 (village) et ×1,0. Aucune accélération, aucune image interpolée.
- **Synchronisation labiale** : non appliquée, pour ne pas déformer le visage. La voix reste hors champ.

## 5. Limites

- **Le 4K est un agrandissement.** Les clips Kling sont en 1280×720 ; après retrait des bandeaux, la zone utile descend à 1032×580, soit un agrandissement de ×3,7. Le détail réel reste proche du 720p.
- **Cadence** : clips à 24 i/s dans un film à 30 i/s, d'où de légères saccades possibles sur les mouvements rapides.
- **Défauts présents dans les clips** : haut du crâne coupé par le cadre pendant l'ascension (51–53 s), enfants flous à l'arrière-plan à Kribi (62–63 s), regard un peu figé quand l'avatar s'éloigne à la fin (88 s).
- **Foumban** : l'architecture du palais diffère d'un clip à l'autre et n'a pas été comparée au vrai palais.
- **Accent de la voix** : « Gaston » est une voix française. Son accent camerounais n'est pas établi.
- **Écoute** : l'audio a été mesuré, pas écouté.

## 6. Avant publication

- Les vues aériennes d'Ekom-Nkam ont l'aspect de photos réelles. Deux photos de ces chutes provenant de sites web (Index Cameroun, Pelago) sont dans vos Téléchargements : si elles ont servi d'images de départ, vérifiez vos droits.
- Les mentions CC BY de `assets/audio/sound-effects/CREDITS.md` doivent figurer dans la description de la vidéo.
- Les deux clips de Waza étaient dans Téléchargements, pas dans `touristique-images/`. Ils ont été copiés dans le projet ; les originaux n'ont pas bougé.

## 7. Contrôles du fichier final

Mesuré sur les fichiers rendus avec `scripts/controle.mjs`.

| | Film final | Prévisualisation |
|---|---|---|
| Fichier | `Cameroun_Un_Continent_Dans_Un_Pays_V2.mp4` | `Cameroun_Un_Continent_Dans_Un_Pays_V2_Preview.mp4` |
| Image | H.264, 3840×2160, 30 i/s | H.264, 1920×1080, 30 i/s |
| Durée | 90,0 s, 2 700 images | 90,0 s, 2 700 images |
| Son | AAC 48 kHz, 90,0 s | identique (piste copiée) |
| Taille | 645 Mo | 130 Mo |
| Images noires / figées | aucune / aucune | aucune / aucune |
| Sonie / crête | −16,8 LUFS / −2,0 dBTP | −16,8 LUFS / −2,0 dBTP |

La prévisualisation est une réduction du film final : le montage est le même.

Contrôle visuel du film final : une image par seconde sur toute la durée, quatre par seconde à Ekom-Nkam (40,5–44,5 s) et sur la fin (86–90 s), plus une image en 4K. Les titres sont nets et complets. En 4K, le visage de l'avatar est visiblement flou quand il sort du cadre (88–89 s).

Validation HyperFrames : 0 erreur, 26 avertissements sans effet sur l'image (calage local des vidéos, voulu).
