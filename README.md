# Projet final — création vidéo assistée par l’IA

## Intentions et objectifs

**Créer l’intangible** raconte le parcours de Fabrice Tachago Pola, de ses débuts en informatique à son projet POLA IA. Le projet explore comment passer d’un CV, de photos et d’une idée de scénario à des vidéos montées et contrôlées.
**De l’idée à la vidéo** montre au spectateur comment ce documentaire a été fabriqué, à partir de captures réelles et d’extraits du film.
**Cameroun : un continent dans un pays** présente le pays dans une bande-annonce touristique qui relie paysages, patrimoine et gastronomie.

## Contexte utilisé et gestion

- **Documentaire touristique.** *Cameroun : un continent dans un pays* est une bande-annonce de 90 secondes qui présente la diversité des paysages et des cultures du Cameroun. La première version s’appuie sur 20 images validées, une vidéo de référence pour l’identité de l’avatar et une carte animée fondée sur Natural Earth. Le fichier `production.json` centralise le découpage et les minutages. [Dossier de production](MotionDesign/cameroun-un-continent/README.md) · [Découpage V1](MotionDesign/cameroun-un-continent/docs/TIMELINE.md)
- **Parcours et récit.** Le CV fournit des repères biographiques et professionnels. Les échanges de préparation, le prompt maître et les spécifications déclinent ces repères en scènes, voix et éléments à afficher. Les valeurs d’illustration et les profils fictifs sont signalés dans la V5 du documentaire. La V6 retire ces exemples et resserre le récit. [CV source](Codex/CV_Fabrice_Tachago_Pola_Ameliore.docx) · [Spécification du documentaire V3](MotionDesign/pola-ia-documentaire/versions/v3/SPEC.md) · [Relevé V5](Codex/Documentaire/Releve-V5.md) · [Relevé V6](Codex/Documentaire/Releve-V6.md)
- **Continuité des personnages.** Les photos et les vues de l’avatar servent d’ancrage pour le visage, la silhouette et la tenue. [Références de production](Sources/Production/)
- **Identité visuelle.** Le guide documentaire de POLA IA, issu de *Créer l’intangible*, sert de référence visuelle au making-of et à *Cameroun : un continent dans un pays*. Le documentaire touristique reprend les règles de composition, de typographie et d’animation du même kit documentaire. Le making-of applique le guide aux cartes flottantes et aux captures d’écran, avec les données personnelles masquées. [Guide POLA IA](MotionDesign/making-of/DESIGN.md) · [Kit documentaire POLA IA](MotionDesign/kit-style-documentaire/README.md) · [Dossier de production du documentaire sur le Cameroun](MotionDesign/cameroun-un-continent/README.md)
- **Suivi des décisions.** Les versions numérotées, les relevés et les timecodes permettent de relier chaque correction au fichier concerné. [Timecodes du making-of](MotionDesign/making-of/TIMECODES.md)

## Outils et modèles utilisés

| Outil ou modèle | Rôle dans le projet |
| --- | --- |
| ChatGPT | Questions sur le parcours, construction du scénario et du prompt maître, préparation des vues de l’avatar à partir d’une photo. |
| Higgsfield et Kling 3.0 Turbo | Higgsfield reçoit les références et les consignes pour l’avatar. Kling 3.0 Turbo intervient dans son animation, selon le récit de production du making-of. |
| Claude Desktop, Claude Code et HyperFrames Pro | Claude Desktop donne accès à Claude Code, qui s’appuie sur le prompt et les références pour produire le documentaire. HyperFrames sert à composer les scènes et à rendre les vidéos à partir du projet éditable. |
| GSAP | Animation des titres, cartes et autres incrustations dans les compositions HTML. |
| HeyGen | Plans parlants du making-of. |
| Kling AI, HyperFrames 0.10.4 et HeyGen (Gaston) | Pour le documentaire sur le Cameroun, HeyGen fournit la narration française. HyperFrames assemble les scènes, les cartes et les pistes sonores. En V2, les clips Kling remplacent les images fixes animées par des mouvements de caméra. |
| Codex (GPT-6.2 Sol) | Préparation du making-of et sélection des extraits du documentaire. |
| FFmpeg, FFprobe et scripts de montage | Extraction d’images et de séquences, assemblage, encodage, vérification des pistes et des métadonnées, mesures sonores. Les scripts Python et JavaScript rendent certaines corrections reproductibles. |

[Préparation du making-of](Conversations-Reade/03-preparer-la-deuxieme-video.md) · [Scripts du documentaire](Codex/Documentaire/Montage-V4/) · [Relevé technique du making-of](MotionDesign/making-of/REVIEW.md)

## Principales étapes du processus

1. Définir le sujet, le public et le déroulement. Pour le documentaire, le débat familial sur ce qu’on peut créer en informatique ouvre le récit et trouve sa réponse dans le travail auprès des clients.
2. Organiser les références avant la génération. Choisir les portraits, les vues de l’avatar, les décors et les exemples visuels, puis les associer aux scènes dans le prompt maître. Pour le documentaire sur le Cameroun, appliquer les règles du kit dès la conception des titres et des transitions cartographiques.
3. Générer les images et les plans animés. Monter les séquences avec leurs pistes de narration, de musique et de bruitages. Ajouter les cartons, les schémas et les sous-titres selon le format.
4. Dériver le making-of du documentaire. Reprendre le guide POLA IA, montrer des traces authentiques du travail et sélectionner des extraits du film. Le brief initial prévoyait 90 s, dont 15 s d’extraits sans voix.
5. Rendre, contrôler et corriger. Utiliser les timecodes et les arrêts sur image pour vérifier les raccords, la lisibilité et les mouvements. Contrôler le décodage, le niveau sonore, les sous-titres et les chapitres, puis exporter les révisions séparément.

## Expérimentations et itérations significatives

| Production | Itérations documentées |
| --- | --- |
| **Créer l’intangible** | Une correction de la V3 reprend des raccords du montage. Les V4 et V5 explorent une présentation plus explicite des chiffres et des démonstrations. Deux montages portent ensuite le nom de V6. La variante de **4 min 50,9 s** retire les exemples et réemploie des plans de la V3. La variante de **5 min 32,8 s** conserve la démonstration Pascal, régénère des plans et rétablit la phrase finale. Son relevé se trouve dans le dossier local « MotionDesign/pola-ia-documentaire-v6 ». La version retenue est la **V3 corrigée**, de **5 min 11,7 s**, en 1080p à 24 i/s. [Relevé V4](Codex/Documentaire/Releve-V4.md) · [Relevé V5](Codex/Documentaire/Releve-V5.md) · [Relevé V6 sans exemples](Codex/Documentaire/Releve-V6.md) |
| **De l’idée à la vidéo** | La V2 dure **90 s**. Les révisions resserrent les pauses et simplifient le bureau. La V5 corrige le geste vers 15 s et termine sur sept plans du documentaire corrigé. La **V6** remplace la légende « 04:53 » par « 5 min 11 s » vers 49 s. Le rapport confirme que le son et la durée sont identiques à ceux de la V5. La version retenue est la **V6**, de **1 min 17,4 s**, en 1080p à 24 i/s. [Contrôles V5 et V6](MotionDesign/making-of/REVIEW.md) |
| **Cameroun : un continent dans un pays** | La V1 anime des images fixes par recadrage et parallaxe. La V2 assemble **20 clips Kling en 36 plans**, recale les bruitages et ajoute une transition cartographique pour Rhumsiki. La **V3** synchronise les lèvres de l’avatar avec la narration sur 13 plans. La révision du 14 décembre recale les images des montagnes et des chutes de la Lobé sur les passages qui les décrivent. La version retenue est la **V3 révisée le 14 décembre**, de **90 s**. [Rapport V1](MotionDesign/cameroun-un-continent/docs/RAPPORT-PRODUCTION.md) · [Rapport V2](MotionDesign/cameroun-un-continent-v2/reports/RAPPORT-V2.md) |

## Difficultés et solutions apportées

- **Animation et fidélité des lieux.** La parallaxe de la V1 donnait de la profondeur aux plans, tandis que les personnages restaient immobiles. Les clips Kling de la V2 introduisent des déplacements et des interactions. Faute de clip consacré à Rhumsiki, des plans de substitution ont été montés. Le rapport précise qu’ils représentent mal le site et renvoie aux consignes de génération de plans dédiés. [Rapport V2](MotionDesign/cameroun-un-continent-v2/reports/RAPPORT-V2.md) · [Plans à générer](MotionDesign/cameroun-un-continent-v2/reports/PLANS-A-GENERER.md)
- **Informations difficiles à lire et temps morts.** Le documentaire a isolé les chiffres et les schémas dans des plans dédiés. Le making-of a resserré les blancs repérés dans la V2 et a simplifié les incrustations et le bureau autour du présentateur.
- **Précision biographique.** Les relevés rattachent au CV les chiffres qu’il documente et signalent les limites des sources. Par exemple, la valeur de départ du taux de bugs manque et les dates des certifications doivent être rapprochées des attestations.
- **Contrôle du rendu.** L’échantillonnage d’images, la détection des noirs et les mesures de niveau servent à repérer les défauts techniques. Les relevés du documentaire et du making-of indiquent que l’écoute humaine en temps réel restait à faire lors de ces contrôles.

## Principaux apprentissages

- Une image de référence commune et une tenue stable aident à préserver le visage de l'avatar entre les scènes.
- Un guide de style permet de transférer la palette, la typographie et les animations à un autre format. Dans le making-of, les cartes et les captures reprennent les règles du documentaire tout en suivant les étapes de l’explication.
- Une démonstration technique gagne en clarté quand le spectateur peut lire la question, suivre le traitement, puis voir le résultat. Le passage de la V5 à la V6 montre le coût de ces démonstrations en durée et en place dans le récit.
- Un relevé avec la version, le timecode et le défaut observé rend une demande de correction vérifiable. Les mesures audio complètent l’écoute, qui reste utile pour juger la diction, le timbre et le rythme.

## Liens et ressources

### Conversations

[Index des conversations](Conversations-Reade/README.md)

- [Amélioration du prompt documentaire](Conversations-Reade/01-prompt-documentaire-cameroun.md) — préparation du passage aux clips Kling pour le documentaire sur le Cameroun.
- [Création vidéo parcours professionnel](Conversations-Reade/02-parcours-professionnel.md) — préparation du récit biographique.
- [Préparer la deuxième vidéo](Conversations-Reade/03-preparer-la-deuxieme-video.md) — préparation du making-of et validation des références.
- [Préparer le making-of de 90 s](Conversations-Reade/04-preparer-le-making-of.md) — sélection des extraits et prompt de production.
- [Défauts documentaire](Conversations-Reade/05-defauts-documentaire.md) · [Analyser les défauts de la vidéo](Conversations-Reade/06-defauts-making-of.md) — retours sur le documentaire et le making-of.

### Fichiers de contexte, essais et rendus

Les chemins vidéo ci-dessous désignent des fichiers locaux exclus du dépôt Git.

- Cameroun — V1 finale 4K (`MotionDesign/cameroun-un-continent/output/Cameroun_Un_Continent_Dans_Un_Pays.mp4`) · [Sous-titres V1](MotionDesign/cameroun-un-continent/output/Cameroun_Un_Continent_Dans_Un_Pays.srt) · Aperçu V2 (`MotionDesign/cameroun-un-continent-v2/output/Cameroun_Un_Continent_Dans_Un_Pays_V2_Preview.mp4`) · [Sous-titres V2](MotionDesign/cameroun-un-continent-v2/output/Cameroun_Un_Continent_Dans_Un_Pays_V2.srt).
- Cameroun — V3 retenue (`MotionDesign/cameroun-un-continent-v3/output/Cameroun_Un_Continent_Dans_Un_Pays_V3_1080p24.mp4`).
- [Prompt maître](Sources/Production/prompt_maitre.md) · [Prompt Higgsfield](Sources/Production/Prompt_higgsfield.md) · [Archive des échanges de production Claude](Sources/Production/echange_claude_production.md) · Master source (`Sources/Production/Video_final.mp4`).
- Pilote du bureau (`Codex/pilote-bureau/pilote-bureau.mp4`) · [Découpage de De la théorie à la pratique](Codex/de-la-theorie-a-la-pratique/SPEC.md).
- Documentaire V3 corrigée (`MotionDesign/creer-l-intangible-v3-corrigee/renders/creer-l-intangible-pola-ia-v3-corrigee-1080p.mp4`) · Documentaire V6 (`Codex/Documentaire/creer-l-intangible-pola-ia-v6-1080p.mp4`) · [Sous-titres V6](Codex/Documentaire/creer-l-intangible-pola-ia-v6.fr.srt).
- Making-of V2 (`Codex/making-of/making-of-1080p-v2.m4v`) · Making-of V5 (`MotionDesign/making-of/renders/making-of-1080p-v5.mp4`).

### Dépôts et crédits

- [Projet-final-LLM sur GitHub](https://github.com/FabricePola/Projet-final-LLM)
