# REVIEW — « De l'idée à la vidéo » (making-of)

## V6 — `making-of-1080p-v6.m4v`

Rendu : 1920 × 1080, 24 i/s, qualité `looks` ; **77,417 s, 1 858 images**. Copie de travail : `renders/making-of-1080p-v6.mp4`.

- **Légende vers 49 s** : « 5 min 11 s » à la place de « 04:53 » (m6b). Comparé image par image à la V5 : seules les
  images de 48,9 à 51,1 s changent, et seulement dans la zone de la légende ; son identique (même empreinte MD5).
- **Check** : 0 erreur. La légende reste à l'écran 2,0 s, comme en V5 (durée fixée par l'extrait).

---

## V5 — `making-of-1080p-v5.m4v`

Rendu : 1920 × 1080, 24 i/s, qualité `looks` ; **77,417 s, 1 858 images**. Copie de travail :
`renders/making-of-1080p-v5.mp4`. Versions précédentes inchangées.

- **Table** : clavier, souris, sous-main et casque retirés des 7 plans du personnage, depuis les plans HeyGen d'origine
  (une seule compression). Mains tendues vérifiées de près (m2, m3, m5, m6a, m7) : doigts complets, reflet bleu de
  l'ancien écran retiré, ombre du bras reportée sur le bois. Planche 1 i/s du film : plus de matériel sur la table.
- **Geste 14–16 s** : de 14,0 à 16,125 s, personnage au repos, face caméra ; coupe à l'image 388 (16,167 s), main ouverte
  vers la carte du CV. Aucune image de la main sur la table.
- **Fin** : 7 plans du film corrigé, sans fondu ni texte de la source coupé en deux.
- **Coupes mesurées** : 4,583 · 16,167 · 25,333 · 29,875 · 43,875 · 48,458 · 63,417 · 66,083 · 67,417 · 68,750 · 70,083 ·
  71,417 s ; aucune image isolée ; seule la dernière image est noire.
- **Synchro labiale** : écart nul entre le film et les plans parlants m2, m3, m5, m6a, m7. m4 non mesuré (caméra animée) :
  plan et position inchangés.
- **Son** : piste identique à la V4 (même empreinte MD5) ; −13,6 LUFS, −1,0 dBTP.
- **Check** : 0 erreur ; avertissements de lecture et de taille de texte sur des cartes non modifiées.
- **Limites** : mur et table derrière l'ancien matériel reconstitués, pas filmés. Écoute en temps réel remplacée par ces mesures.

---

## V4 — `making-of-1080p-v4.m4v`

La V3 sans les deux moniteurs sur le bureau. Rendu : 1920 × 1080, 24 i/s, qualité `looks` ; **77,417 s, 1 858 images**
(comme la V3). Copie de travail : `renders/making-of-1080p-v4.mp4`. V3 inchangée : `making-of-1080p-v3.m4v`.

- **Moniteurs** : retirés des 7 plans du personnage (m1, m2, m3, m4, m5, m6a3, m7) par `scripts/remove-screens.py`
  (décor propre de `scripts/clean-plate.py` : mur de lattes refait colonne par colonne, pieds et socles effacés le
  long du bord du bureau). Les plans HeyGen d'origine ne sont pas régénérés : lèvres, gestes et durées identiques.
  Main devant l'ancien écran (m3, m6a) : détourée sans liseré bleu. Planche 1 i/s du film : plus aucun moniteur au bureau.
- **Contenu des anciens écrans** : retiré (m3, m5, m6a, m7) ; les grandes cartes à droite restent. m1 : les photos de
  départ arrivent dans une carte à plat devant le mur (0,75 s), la caméra y entre ; raccord m1 → m2 vérifié (3,2 · 3,62 · 4,0 s).
- **Coupes** : les mêmes qu'en V3 (4,583 · 15,250 · 25,333 · 29,875 · 43,875 · 48,458 · 63,417 · 68,417 s), aucune image isolée.
- **Synchro labiale** : son 0 ms pour chaque plan parlant ; image ≤ 1 image d'écart (m4 : méthode non concluante, caméra
  animée, plan et position inchangés depuis la V3).
- **Son** : piste audio identique bit à bit à la V3 (même empreinte MD5) ; −13,6 LUFS, −1,0 dBTP.
- **Check** : 0 erreur ; avertissements de lecture et de taille de texte déjà présents en V3.
- **Limites** : les extraits du documentaire (63,4–77,4 s) montrent d'autres décors avec des écrans : ce sont des images
  du film d'origine, laissées telles quelles. Le mur derrière les anciens moniteurs est reconstitué, pas filmé : à pleine
  résolution, une légère bande lisse reste visible au bas du mur, là où étaient les pieds.

---

## V3 — `making-of-1080p-v3.m4v`

Rendu : 1920 × 1080, 24 i/s, H.264 qualité `looks`, AAC ; **77,417 s, 1 858 images** comptées une par une.
Copie de travail : `renders/making-of-1080p-v3.mp4` (même flux). V2 inchangée : `renders/making-of-1080p-v2.m4v`.

- **Images parasites** : luminance image par image du fichier final : aucune image isolée. Les seuls grands
  écarts sont voulus : entrée dans l'écran (2,4–2,8 s) et coupes franches 4,583 · 15,250 · 25,333 · 29,875 ·
  43,875 · 48,458 · 63,417 · 68,417 s. Raccord logo → particules à 51,542 s : aucun écart (dernière image tenue).
- **Image par image** : sortie du titre (fondu de 8 images, 56,10–56,43 s, sans image intermédiaire étrangère) ;
  premier extrait (coupe nette à 63,417 s, carte AVANT/APRÈS encore entière sur l'image précédente, plus de plan
  furtif de l'écran) ; coucher de soleil (fondu de 11 images, luminance moyenne 80 → 135 progressive, un seul
  bureau superposé, plan nocturne retiré) ; raccord m2 → m3 (posture de repos identique de part et d'autre).
- **Synchro labiale** : son de chaque plan parlant contre la narration V3 à la position de son hôte : décalage
  **0 ms** pour m2, m3, m4, m5, m6a, m7 (corrélation 0,81 à 0,997). Image du personnage dans le film contre le
  plan parlant : écart ≤ 1 image (m4 vérifié par correspondance du visage, la caméra y bouge).
- **Voix** : mêmes fichiers `v*.wav`, recalés en bloc (aucun mot ni souffle coupé, aucun raccord à l'intérieur
  d'une réplique) ; plus de voix après 62,95 s (crête −62 dBFS).
- **Musique** : deux jonctions sur les mesures (42,765 et 63,435 s), fondu 20 ms ; pas de clic (énergie aiguë
  à la jonction inférieure aux frappes de batterie voisines) ; fin sur la dernière mesure avec le fondu au noir.
- **Niveau** : **−13,6 LUFS, crête vraie −1,0 dBTP** (V2 : −13,8 LUFS, −1,1 dBTP).
- **Données personnelles** : e-mail et téléphone du CV toujours masqués.
- **Limites** : la transcription automatique n'était pas disponible ; les repères de mots viennent des
  commentaires des scènes et de l'énergie de la voix. Le visionnage « en temps réel avec le son » a été remplacé
  par l'analyse complète des images et du son ci-dessus et par des planches image par image.

---

## Versions précédentes (V1/V2, 90 s)


Fichier rendu : `renders/making-of-1080p.mp4` — 1920 × 1080, 24 i/s, H.264 qualité `looks`, AAC.

## Contrôles

- **Durée et images** : 90,000 s, **2 160 images** comptées une par une (`ffprobe -count_frames`).
- **Voix** : la narration (piste unique) se termine à 01:10.14 ; elle est muette de 70,2 s à 90 s
  (−91 dB maximum). Les **360 dernières images** (01:15 → 01:30) n'ont donc aucune voix : musique seule
  sous les extraits, dont le son source est coupé (vidéos `muted`).
- **Flashs** : analyse de la luminance image par image du fichier final ; aucune image « morte »
  (image isolée qui s'écarte de ses deux voisines). Le premier rendu en avait une à chaque fondu entre
  scènes (fond noir de la scène entrante pendant une image) et une disparition brutale de la vidéo
  de l'avatar à 17,125 s : corrigés (fonds des scènes transparents, sortie de l'avatar avancée).
  L'entrée dans l'écran (3,6 s) dédoublait aussi les photos pendant 0,4 s : la scène 2 reprend
  désormais exactement la pose de l'écran zoomé (images 3,558 s et 3,600 s identiques).
  Les seuls grands écarts d'image restants sont voulus : l'entrée dans l'écran (2,7–3,2 s), le pliage du panneau
  (4,46–4,58 s) et les coupes franches (17,5 · 30,5 · 35,5 · 50,5 · 54,0 · 75,0 · 80,0 · 85,0 s). Rendu final :
  2 160 images, 90,000 s, −13,8 LUFS, crête −1,1 dBFS.
- **Raccord à 00:58** : images 00:57:23 (= source 04:55:11) et 00:58:00 superposées : même fond,
  mêmes particules d'ambiance, titre sur la même ligne de base (646 px) et le même centre (960 px) que
  « POLA IA », au même stade de révélation. Voir `renders/raccord-0058.jpg`.
- **Extraits** : première et dernière image de chaque extrait du film final comparées à l'image
  source attendue : PSNR 40–45 dB (≈ 36 dB contre les images voisines) : coupes exactes, sorties exclusives.
- **Personnage qui parle** : dans les sept scènes du bureau, le personnage principal explique face caméra
  avec des gestes liés au texte (plans HeyGen Avatar 6 générés sur l'extrait exact de la narration de chaque
  scène, voir `TIMECODES.md`). Synchronisation voix-lèvres : la voix intégrée à chaque plan généré correspond à
  l'extrait envoyé avec un décalage de 23 ms (corrélation 0,997–0,999), moins d'une image à 24 i/s ; chaque plan
  démarre au début de sa scène, à vitesse 1,0. Dans le film rendu, le mouvement du visage (énergie image à image)
  coïncide avec le plan source à 0 image de décalage pour m2, m3, m5, m6a et m7 (corrélation 0,87–0,98) ; pour m4
  (cadre resserré), la comparaison pixel à pixel après correction de l'échelle place l'écart entre −1 et 0 image
  (≈ ½ image, effet du passage de 25 à 24 i/s), donc sous une image. Les plans m3, m4, m6a et m7 ont été régénérés
  depuis `pA` avec la même voix : même décalage de 23 ms (corrélation 1,000). La caméra des plans est fixe (bords d'écran stables au pixel
  près), ce qui garde l'incrustation du contenu des écrans ; la main passe devant l'écran quand il le désigne.
- **Même bureau, même personnage** : les sept plans parlants partent de la même image fixe (`pA.png`) : bureau à
  deux écrans, même cadre, même personnage, de 00:00 à 01:15. Vérifié sur les images médianes : les coins des
  écrans tombent au même pixel dans chaque plan (écart moyen du décor 4 à 7 niveaux sur 255, dû au mouvement du
  personnage). Les scènes du bureau s'enchaînent en coupes franches pendant les silences, avec un léger changement
  de cadre : un fondu entre deux plans du même décor superposait deux visages.
- **Tenue et logos** : le personnage est le même dans tous les plans du bureau et dans
  `avartar.mp4` : chemise bleue, jean foncé, baskets blanches. Logos authentiques :
  ChatGPT/OpenAI, Claude et Kling (theSVG), Higgsfield (favicon officiel du site), HyperFrames
  (`studio/favicon.svg` du paquet `hyperframes` installé) et Pola IA (`References/Pola ia.png`).
  Les images de référence montraient par erreur le logo Pola IA à la place de celui d'HyperFrames :
  le vrai logo HyperFrames est utilisé.
- **Données personnelles** : coordonnées du CV masquées (téléphone, courriel, LinkedIn) ; nom du
  compte OneDrive personnel masqué dans les trois captures de l'Explorateur.
- **`hyperframes check`** : 0 erreur. Avertissements restants acceptés : fichiers de scène « denses »
  (une scène par fichier, comme le kit), temps des médias locaux aux scènes, quelques libellés
  secondaires sous 28 px (sources, noms de fichiers en vol).
- **Audio mesuré** (pas écouté) : −13,8 LUFS intégrés, crête −1,1 dBFS ; narration
  normalisée à −16 LUFS ; musique à 0,16 sous la voix, suspendue avant le titre, 0,5 sur les extraits ;
  impact du raccord abaissé à 0,34. Planche du film entier : `renders/planche-film.jpg`.

## Limites

- Narration générée (voix HeyGen « Gaston », celle du documentaire), à la première personne :
  remplacer `assets/voice/v*.wav` par l'enregistrement de la voix réelle, puis `npm run narration`.
- Le dossier ne contenait pas d'échange ChatGPT : la question affichée en 00:21 est une question
  réelle du **scénario** (`prompt_maitre.md`, scène 02), signalée comme telle à l'écran.
- Aucun portrait de départ distinct des quatre vues n'existe dans le dossier : le « portrait de départ »
  est un recadrage de `Photo_initial-1`.
- Plans générés en 1344 × 756 / 1376 × 768 puis agrandis : un peu doux (même limite que le documentaire).
- Le personnage est stylisé (3D) : la synchronisation labiale vient du modèle d'animation, pas d'une captation.
- Les plans parlants sont générés à partir d'images fixes de 1376 × 768 : un peu doux une fois agrandis.
- v6b et v6c restent en voix off (extrait du documentaire et titre plein cadre, sans le personnage).
