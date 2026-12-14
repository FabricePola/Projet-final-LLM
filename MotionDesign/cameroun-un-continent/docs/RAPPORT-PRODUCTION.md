# Rapport de production et de contrôle qualité

**Film** : Cameroun : un continent dans un pays — bande-annonce documentaire touristique
**Date** : 10 décembre 2026
**Projet** : `cameroun-un-continent/` (HyperFrames)

Ce rapport décrit ce qui a réellement été produit, avec quels outils, et ce qui ne l'a pas été.

## 1. Outils réellement utilisés

| Outil | Version | Usage |
|---|---|---|
| HyperFrames (CLI) | 0.10.4 | compositions HTML, contrôle (`check`), snapshots, aperçu Studio, rendus 1080p et 4K |
| HyperFrames `remove-background` | 0.10.4, modèle local u2net_human_seg | détourage du personnage (20 images), sans crédit |
| HeyGen, synthèse vocale | voix « Gaston » (id 010423a487a246789a200c47a8dc27e3) | les 9 lignes de narration. **Seule dépense de crédits, autorisée** |
| FFmpeg | 9.1 (gyan.dev full build) | plates 4K, mesures de sonie (EBU R128), mixage, ducking, contrôles des fichiers |
| Node.js | 24.22.1 | scripts de production (calques, carte, musique, mixage, génération des compositions) |
| GSAP | celui du kit | animations déterministes des compositions |
| Natural Earth 1:50m (via world-atlas) | celui du kit | frontières nationales de la carte |
| Openverse / Freesound | — | recherche d'effets sonores sous licences CC0 et CC BY |

**Non utilisés** : aucune image ni vidéo générée avec des crédits, aucun avatar vidéo, aucune musique de stock, aucun service payant hormis la voix HeyGen.

## 2. Ressources

### Images

- Les **20 images validées** de `touristique-images/` sont les seules images du film. Les originaux n'ont pas été modifiés : copies renommées dans `assets/images/sources/`, avec `CORRESPONDANCE.txt`.
- **Plates 4K** : agrandissement Lanczos 1672×941 → 3840×2160. Les images 11 à 20 sont recadrées en 16:9 pour retirer le bandeau de titre incrusté : les titres doivent être des éléments graphiques indépendants.
- **Calques de parallaxe** (13 images : 01, 03, 04, 05, 08, 09, 10, 12, 13, 15, 17, 18, 20) :
  - premier plan = pixels d'origine de la plate, alpha du détourage durci, puis masque fermé (rayon 26 px) pour combler les fentes ;
  - fond = plate dont la zone du personnage (masque + 8 px) est comblée par diffusion.
  - Les scènes de groupe (02, 06, 07, 11, 14, 16, 19) restent sur un seul calque.
- `avartar.mp4` : **référence d'identité uniquement**, non montée dans le film.

### Voix

9 fichiers WAV mono à 44,1 kHz, avec horodatage mot à mot.

| Ligne | Texte | Durée | Placement |
|---|---|---|---|
| n01 | Et si je vous emmenais découvrir toute l'Afrique… dans un seul pays ? | 3,55 s | 2,6 s |
| n02 | À Rhumsiki, les montagnes semblent toucher le ciel, au cœur de paysages façonnés par le temps. | 5,41 s | 9,0 s |
| n03 | À Waza, la savane nous révèle toute la beauté et la richesse de la vie sauvage. | 4,60 s | 19,0 s |
| n04 | À Foumban, l'histoire traverse les générations. Chaque sculpture, chaque tradition témoigne d'un patrimoine exceptionnel. | 7,37 s | 29,0 s |
| n05 | Regardez-moi cette merveille ! Ici, la nature offre un spectacle inoubliable. | 5,25 s | 43,6 s |
| n06 | Sur les hauteurs du mont Cameroun, l'aventure prend une nouvelle dimension. | 3,79 s | 51,0 s |
| n07 | À Kribi, les eaux de la Lobé rejoignent l'Atlantique. Une rencontre spectaculaire entre la forêt et l'océan. | 6,16 s | 61,0 s |
| n08 | Chez nous, le voyage se savoure aussi à table. Chaque repas est un moment de partage ! | 4,73 s | 74,0 s |
| n09 | Dix régions, mille merveilles. Le Cameroun, un continent dans un pays. À vous de le découvrir ! | 6,77 s | 83,0 s |

### Bande originale

`scripts/compose-music.mjs` : composition originale, synthétisée sans échantillon extérieur. Elle est donc libre de droits pour YouTube : aucun morceau protégé n'est utilisé.

- **Forme** : 120 BPM, 45 mesures, ré majeur pentatonique, accords D–Bm–G–A, thème récurrent (THEME_A, THEME_B), aucune voix chantée.
- **Instruments modélisés** : balafon (partiels modaux, mirliton), guitare (Karplus-Strong), basse, grosse caisse, djembé, tom, shaker, claps, cloches et carillon (FM), cordes, souffle, cymbale.
- **Progression** :

| Passage | Musique |
|---|---|
| S1 | balafon doux et mystérieux |
| S2 | thème chaleureux |
| S3 | djembé d'aventure |
| S4 | double cloche, appel et réponse |
| S5 | montée |
| S6 | cordes majestueuses, suspension |
| S7 (60–72 s) | groove makossa à la guitare |
| S8 | festif |
| S9 | impacts sur chaque temps, reprise triomphale, accord final de ré majeur à 88,0 s |

- **Fichier** : 48 kHz, stéréo, 24 bits, 90,000 s ; crête vraie −0,3 dBFS avant mixage.

### Effets sonores

17 ambiances (CC0 et CC BY, détail et mentions obligatoires dans `assets/audio/sound-effects/CREDITS.md`) et 2 effets du kit (souffle, « pop »), soit 48 évènements placés :
- vent, oiseaux, barrissement d'éléphant, moteur de jeep ;
- conversations, rires, marteau et ciseau d'artisan ;
- ruisseau, grande cascade, pas sur gravier, vagues, mouettes, grésillement de grillade.

**Mentions CC BY à publier avec la vidéo** :
- « ElephantTrumpetCall.wav », AdrianaSpalinky (CC BY 3.0)
- « ocean-3.wav », xserra (CC BY 4.0)
- « Small group of people laughing 5 », jorickhoofd (CC BY 4.0)
- « Waterfall, Large, A.wav », InspectorJ (CC BY 4.0)
- « Sizzle(loop).wav », EverHeat (CC BY 3.0)
- « Small bird jungle sounds v3.wav », M4D3R0 (CC BY 4.0)
- « Chisel Hits 04 », Ev-Dawg (CC BY 3.0)

Toutes sur freesound.org.

### Carte

- **Fond** : Natural Earth 1:50m (domaine public). Seules les frontières nationales sont dessinées : **aucune frontière régionale**, faute de données admin-1 vérifiées hors ligne.
- **Lieux** (`assets/maps/lieux.json`, chaque coordonnée avec sa source) :

| Lieu | Coordonnées | Source |
|---|---|---|
| Rhumsiki | 10,483 N ; 13,600 E | Wikipédia |
| Parc national de Waza | 11,333 N ; 14,733 E | Wikipédia, KBA |
| Foumban | 5,717 N ; 10,917 E | geodatos |
| Chutes d'Ekom-Nkam | 5,0626 N ; 10,0296 E | AroundUs, Plizio |
| Mont Cameroun | 4,2167 N ; 9,1725 E | Wikipédia |
| Kribi | 2,935 N ; 9,910 E | Wikipédia |
| Chutes de la Lobé | 2,88 N ; 9,90 E | UNESCO, liste indicative 6330 |

- **Contrôles automatiques** (`prepare-map.mjs`, le script échoue sinon) :
  - chaque lieu est dans le polygone du Cameroun ;
  - chaque étiquette de pays est dans son pays ;
  - l'étiquette « Océan Atlantique » ne touche aucune terre.

## 3. Animations produites

| Élément | Réalisation |
|---|---|
| 9 compositions | `compositions/s01…s09.html`, générées depuis `production.json` (timeline centralisée) |
| 27 plans | P01–P24 (un plan = une image animée), P25 (montage de 7 coupes de 0,5 s calées sur les temps), P26 (coucher de soleil, recul), P27 (titre final). Tableau complet : `docs/TIMELINE.md` |
| Caméra | point focal et échelle interpolés (échelle en logarithme), cadre borné pour toujours couvrir l'écran ; orbite avec rotation compensée en P18 |
| Parallaxe | premier plan détouré déplacé en bloc ; plafond de 12 px et 3 % d'échelle ; origine et sens bornés quand le détourage touche un bord de l'image |
| Atmosphère | canvas déterministes (aléatoire initialisé, fonction du temps) : rayons de soleil, brume, nuages, poussière lumineuse, vols d'oiseaux, fumée et vapeur, chutes d'eau et embruns, reflets sur l'eau, lumière d'aube |
| Carte animée | 5 transitions de 1,25 s : vue d'ensemble → tracé de la route (jaune #FCD116, tête lumineuse) → épingle rouge pulsante → étiquette (nom et région) → plongée, puis ouverture en iris de la scène suivante |
| Titres | bloc d'information du kit (barre tricolore, nom, région), apparition `power3.out`, sortie avant chaque transition ; titre final tricolore centré, filet, slogan, appel |
| Son | 3 pistes indépendantes dans `index.html` : narration, musique (ducking par compression déclenchée par la voix), effets |

## 4. Limites (honnêtement)

1. **Pas d'animation 3D générée.** Le style 3D semi-réaliste est celui des images validées. Le mouvement vient de la caméra, de la parallaxe et de l'atmosphère, pas d'un personnage animé en 3D.
2. **Pas de synchronisation labiale.** Le personnage ne parle pas à l'image : voix off sur les plans face caméra, comme le brief le permet quand la synchronisation risque d'altérer le visage.
3. **Survols aériens simulés** (P01, P07, P19) par des mouvements de caméra dans des images fixes.
4. **Kribi, pas de pêcheurs** (P21) : aucune image validée n'en montre.
5. **Carte vectorielle** (Natural Earth) plutôt qu'imagerie satellite, et **sans frontières régionales**.
6. **Effets sonores introuvables en licence libre** : ambiance de marché africain, chorus de l'aube, grill, jeep spécifique. Remplacés par des conversations de foule, des chants d'oiseaux isolés, un grésillement et un moteur de voiture.
7. **Image 10 sans parallaxe** : le détourage automatique exclut les doigts de la main qui salue, donc P26 est joué en plate entière.
8. **Agrandissement** : les images sources font 1672×941 px. Le 4K est un agrandissement (Lanczos), et les recadrages serrés (jusqu'à 1,98×) montrent moins de détail natif.
9. **Son** mesuré, pas écouté par un humain pendant la production.

## 5. Corrections apportées pendant la production

| Problème constaté | Correction |
|---|---|
| Ancienne bande musicale à 139,46 BPM : changements de scène hors temps | recomposition à 120 BPM (1 mesure = 2 s) |
| Erreur FFmpeg `alphaextract` | chaîne de formats explicite (`format=rgba,alphaextract,format=gray`) |
| Positions du soleil et des chutes mal estimées (rayons au mauvais endroit en P01) | relevé sur planche quadrillée, coordonnées corrigées pour 14 effets |
| Parallaxe trop forte sur les longs panoramiques (bande floue en P02 et P14) | plafond de 12 px et 3 % |
| Main de l'image 10 coupée par le détourage (bande floue entre doigts et paume) | P26 en plate entière ; fermeture du masque ; marge comblée réduite de 16 à 8 px (moins de halo) |
| Étiquette de destination masquée trop tôt par l'iris | carte allongée à 1,25 s, épingle à 42 %, iris raccourci à 0,3 s |
| Lint : animation de `letterSpacing` (saccades au pixel) | remplacée par échelle et opacité |
| Lint : appel final lisible 1,56 s (< 2 s) | avancé à 87,85 s, 2,15 s à l'écran |
| Premier cadre noir (vignette des plateformes) | P01 démarre en coupe sur une aube sombre au lieu d'un fondu depuis le noir |
| Ducking trop fort (musique à −35 dB sous la voix) | compression assouplie (seuil 0,06, ratio 3), musique à −29 dB sous la voix |
| Coups de marteau et de ciseau trop forts (crête du mix à −1 dBFS) | −5 dB sur ces transitoires |
| Rendu 4K interrompu à 2 140/2 700 images : disque C: plein (ENOSPC), car avec 2 workers les images 4K sont stockées avant encodage | rendu relancé avec 1 worker et encodage à la volée (aucune image intermédiaire sur disque) |

## 6. Contrôles effectués

| Contrôle | Résultat |
|---|---|
| `hyperframes check` (lint, exécution, mise en page, mouvement, contraste, audio) | **ok**, 0 erreur ; 3 avertissements conservés et justifiés dans `REVIEW.md` |
| Revue visuelle (snapshots) | 45 instants relus : 9 scènes, 5 cartes, iris, montage, titre final |
| Identité du personnage | `docs/controle-identite.jpg` : visage, sourcils, yeux, nez, bouc et moustache, ligne capillaire, teint, morphologie conformes à `avartar.mp4` ; aucune paire de lunettes ; aucune image générée utilisée comme référence |
| Détourages | 13 premiers plans contrôlés sur plate assombrie ; un défaut (image 10) traité |
| Carte | points et étiquettes contrôlés automatiquement contre les polygones Natural Earth |
| Sonie et crête | voir le tableau ci-dessous |
| Sous-titres | 16 cues, ≤ 42 caractères par ligne, 2 lignes au plus, horodatage issu des mots de chaque fichier de voix |

Mesures audio :

| Mesure | Valeur |
|---|---|
| Mix | −16,7 LUFS intégrés |
| Crête vraie | −1,4 dBTP (aucune saturation) |
| Narration | −16,0 LUFS |
| Musique sous la voix / hors voix | −29 / −22 dB |

## 7. Caractéristiques des fichiers finaux

| Caractéristique | Cameroun_Un_Continent_Dans_Un_Pays.mp4 (final) | Cameroun_Un_Continent_Dans_Un_Pays_Preview.mp4 |
|---|---|---|
| Durée | 90,000 s (2 700 images) | 90,000 s (2 700 images) |
| Résolution | 3840×2160 (16:9) | 1920×1080 (16:9) |
| Cadence | 30 i/s constante | 30 i/s constante |
| Vidéo | H.264 High, yuv420p, 37,0 Mb/s (qualité « delivery ») | H.264, 5,8 Mb/s (qualité « draft ») |
| Audio | AAC-LC stéréo 48 kHz, 192 kb/s | AAC stéréo 48 kHz |
| Taille | 398,7 Mo | 62,3 Mo |
| Sonie intégrée | −16,7 LUFS (court terme max −13,7) | −16,7 LUFS |
| Crête vraie | −1,5 dBTP, 0 écrêtage, aucun silence | −1,5 dBTP |
| Temps de rendu | 17 min 34 s (1 worker, encodage à la volée, GPU Intel Iris Xe) | 4 min 54 s (2 workers) |

Contrôles faits sur le fichier final lui-même :
- **ffprobe** : durée, résolution, cadence, nombre d'images et pistes conformes ;
- **décodage complet** sans erreur (`ffmpeg -f null`) ;
- **analyse du son** (`hyperframes audio`) : sonie, crête et silences ;
- **8 images extraites** (0 à 89,5 s), plus un recadrage à 100 % du titre final : texte net, couleurs nationales justes.

Le son a été mesuré, pas écouté.
