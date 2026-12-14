# Plans dédiés à générer (facultatif)

Aucun clip Kling n'a été fourni sous le nom de Rhumsiki ou de l'introduction. La V2 couvre ces plans avec d'autres passages animés. Pour les remplacer par des plans dédiés, générer les clips ci-dessous.

**Réglages communs** : Image-to-Video, 5 s, 16:9, meilleure qualité disponible, son désactivé, un clip par plan, aucune coupe interne.

**Prompt négatif commun** : `text, caption, banner, logo, watermark, glasses, sunglasses, face change, different beard, extra fingers, deformed hands, morphing, scene cut, static image, slideshow`

| Plan | Déposer le fichier sous | Image de départ |
|---|---|---|
| P01 | `assets/kling/scene-01-introduction/P01.mp4` | `assets/images/references/08-rhumsiki-rocher-coucher.jpg` |
| P04 | `assets/kling/scene-02-rhumsiki/P04.mp4` | photo réelle des pics de Rhumsiki (à fournir, libre de droits) |
| P05 | `assets/kling/scene-02-rhumsiki/P05.mp4` | `assets/images/references/02-rhumsiki-repas-poisson.jpg` |
| P06 | `assets/kling/scene-02-rhumsiki/P06.mp4` | `assets/images/references/09-rhumsiki-contemplation.jpg` |

## Prompts

**P01 — Survol au lever du soleil**
`Slow aerial drone flight at sunrise over the volcanic plugs of Rhumsiki, Kapsiki mountains, northern Cameroon: tall isolated rock needles rising from a dry savanna valley, thin morning mist drifting, birds crossing, warm golden light, continuous forward camera movement, semi-realistic 3D animated film, no people, no text.`

**P04 — Formations rocheuses**
`The camera glides sideways past the tall volcanic rock needles of Rhumsiki, dry grass moving in the wind, cloud shadows sliding over the slopes, small stone houses with conical thatched roofs at the foot of the rocks, semi-realistic 3D animated film, continuous shot, no text.`

**P05 — Rencontre avec les habitants**
`The same man (short hair, goatee, light blue short-sleeved shirt, identical face, no glasses) walks between stone huts with conical thatched roofs, greets two villagers, shakes an elder's hand, they smile and talk, children wave behind, natural walking motion, rock needles in the background, semi-realistic 3D animated film, continuous shot, no text.`

**P06 — Village et panorama**
`The camera rises from a Kapsiki village with stone walls and conical thatched roofs to reveal the full valley and its rock needles, villagers walking, smoke rising from a hearth, goats moving, semi-realistic 3D animated film, continuous crane movement, no text.`

## P13, marche en forêt (facultatif)

Le clip fourni montre des marcheurs au pied des chutes, pas en forêt. Image de départ possible : `assets/images/references/16-ekom-sentier-foret.jpg`. Ce plan n'a pas d'emplacement automatique : l'ajouter dans `clips.json`, puis modifier `p13` dans `production.json`.

## Intégration

Après le dépôt des fichiers P01, P04, P05 ou P06, lancer `npm run tout`, puis `npm run render`. Chaque clip présent remplace automatiquement le passage actuel ; les plans sont calés sur la même durée. `P04.mp4` remplace seulement le premier des deux passages du plan P04.
