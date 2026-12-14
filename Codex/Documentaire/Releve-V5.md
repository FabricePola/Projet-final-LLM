# « Créer l'intangible » — relevé des modifications V5

Fichier : `creer-l-intangible-pola-ia-v5-1080p.mp4`, en 1920 × 1080 et 24 images/s. Il contient :
- un son stéréo AAC à 48 kHz ;
- une piste de sous-titres français activable ;
- 18 chapitres.

La V5 dure **5:31,8**, contre 5:11,7 pour la V3, qui reste intacte. Les minutages ci-dessous sont ceux de la V5, en min:s.

Fil conducteur : le débat familial (« peut-on créer du concret en informatique ? ») ouvre le film. La réponse arrive dans l'acte II : l'alerte de stock MATRIIX chez une cliente. La fin revient sur cette même situation.

## Corrections par passage

| Passage | Minutage V5 | Ce qui change |
|---|---|---|
| **Débat d'ouverture** | 0:00 – 0:30,5 | Le jeune Fabrice est régénéré à partir d'une seule référence, la même pour le plan à deux sur la terrasse (0:04,4), le gros plan (0:10,2) et la scène avec le cousin (0:13,9) : imberbe, t-shirt bleu clair. Les sous-titres incrustés précisent qui fait quoi : « Débat avec son grand frère » (0:08,9), puis « Son cousin, développeur, lui montre ce que fait un programme » (0:13,9). Les barres de couleur sont remplacées par un programme Turbo Pascal `STOCK.PAS`, écrit puis exécuté (0:21,9 – 0:27,1). Il compare un stock de 128 à un seuil de 150 et affiche « A commander ». L'écran porte l'étiquette « Exemple de démonstration ». |
| **GRAPHE.PAS** | 0:35,3 visage → 0:37,3 – 0:42,1 écran | Le visage de Fabrice, puis un écran plein cadre lisible. On y voit la courbe exacte de f(x) = (x² − 1)/(x − 2), avec deux branches de part et d'autre de x = 2 : vers −∞ à gauche, vers +∞ à droite. L'asymptote oblique y = x + 2 est tracée, et les points (−1 ; 0), (1 ; 0) et (0 ; 0,5) sont marqués. La formule, écrite en fraction, et la légende sont dans un panneau séparé du tracé. |
| **Stéganographie** | 0:45,1 – 0:52,8 | Une image porteuse, puis 8 pixels dont les derniers bits forment « B ». Le message « BONJOUR » est ensuite extrait. L'étiquette « Démonstration · message d'exemple » est affichée, car le message original n'est pas connu. |
| **MATRIIX chez une cliente** | 1:08,2 – 1:28,0 | Plan de l'entrepôt (1:08,2). Puis l'interface plein cadre (1:11,9 – 1:21,2) : ligne « Produit fini Y : 128 / 150, sous le seuil » et alerte « il en manque 22 : réapprovisionner » (1:17,4), avec l'étiquette « Données d'illustration ». Retour ensuite sur la cliente qui consulte l'alerte avec Fabrice (1:21,2), dans un plan distinct de l'interface. « 64 % » est supprimé, la liste de technologies aussi. Aucune commande ni économie n'est attribuée à la cliente. |
| **Interface SA** | 1:28,0 – 1:45,6 | Chaîne des rapports réglementaires en trois étapes (1:37,4) : 1 · fichier reçu, avec `rapport_trimestriel.xlsx` en entier dans le cadre ; 2 · contrôles de cohérence, puis conversion en fichier structuré PFN ; 3 · rapport réglementaire prêt à être transmis. CIMA est développé à sa première apparition (1:42,0). |
| **Pipeline** | 1:52,0 – 1:59,4 | TDD, CI et CD sont développés en toutes lettres. Ce schéma est désormais distinct de celui des systèmes interconnectés. |
| **Accenture / AXA France** | 2:04,2 – 2:33,8 | Schéma des applications interconnectées (2:18,8) : Salesforce (relation client), gestion des identités, API (échanges entre systèmes) et systèmes internes. Puis un carton fixe sans animation de comptage (2:27,2 – 2:33,8, 6,6 s) : « 90 % de couverture de tests sur les modules développés par Fabrice ». La phrase sur les équipes multiculturelles et les technologies est retirée de la narration. |
| **CV Québec** | 2:43,4 – 2:50,3 | Un critère (« au moins 5 ans d'expérience en .NET ») et deux profils marqués fictifs : A, 6 ans, retenu ; B, 2 ans, non retenu. Puis la phrase qui explique la sélection. Étiquette « Exemple fictif ». |
| **Registre foncier** | 2:54,9 – 3:02,3 | Les valeurs finales s'affichent directement : « près de 25 000 lignes de code refactorisées », avec pour effet « un code plus facile à maintenir » (CV), et « 20 anomalies corrigées, sans régression ». La réunion devant l'organigramme passe à 5 s (3:02,3 – 3:07,3). |
| **Suivi financier MAMH** | 3:16,7 – 3:20,9 | L'étiquette « Données fictives » est conservée. Axes : millions de dollars, et trimestres de l'exercice. Le graphique compare le budget prévu et les dépenses. |
| **Performance** | 3:20,9 – 3:28,5 | Une seule comparaison : « Temps d'exécution d'une opération : de 10 s à 2 s, soit −80 % ». |
| **Taux de bugs** | 3:28,5 – 3:32,1 | Carton séparé : « −10 % de taux de bugs en production, sur la durée du mandat, d'octobre 2024 à janvier 2026 ». |
| **Certifications** | 3:36,9 – 3:49,9 | Le retour en arrière est annoncé à l'image et dans la voix (« Revenons sur les années 2022 à 2024 »). Les quatre titres tiennent sur un seul écran fixe de 9,4 s, avec leur date. |
| **Démonstration IA** | 3:49,9 – 4:16,9 | Carton « logiciel classique / modèle de langage » (3:56,3). Puis la démonstration (4:02,9), étiquetée « Exemple pédagogique », en quatre étapes : 1 · la phrase complète « Quels produits sont sous leur seuil de stock ? » (4:04,2) ; 2 · le modèle de langage la traduit en requête SQL ; 3 · la table des stocks interrogée ; 4 · la réponse « Produit fini Y : 128 unités, sous le seuil de 150 » (4:13,2). Plus de mots qui se croisent ni de cadres vides. |
| **Formation IA** | 4:16,9 – 4:41,2 | Citation lisible (4:25,5), puis un exercice réel tiré des sources (4:31,9). C'est le projet de cours d'octobre 2026 : un modèle de langage extrait la responsabilité civile, les franchises et la prime de deux soumissions d'assurance, puis produit un rapport comparatif avec classement. Étiquette « Données anonymisées » : aucun assureur ni montant. |
| **Projet POLA IA** | 4:41,2 – 5:03,2 | Le texte est placé dans la zone vide de la fenêtre, loin du visage. « Accompagner les petites, moyennes et grandes entreprises » apparaît d'un bloc et reste 5 s (4:47,2 – 4:52,2). Parcours Consultation → Besoin du terrain → Produits POLA IA (4:54,2). Le besoin est concret : « savoir à temps quel produit va manquer, ex. le suivi des stocks ». Encadrés distincts : « Déjà réalisé : l'alerte de stock MATRIIX (2015–2019) » et « En projet : les produits POLA IA ». |
| **Fin** | 5:03,2 – 5:31,8 | La rétrospective passe de 38,9 s à 28,6 s, soit −10,3 s, réinvesties dans les scènes cliente (+6 s) et IA (+13,9 s). Le débat se referme par des coupes franches, sans fondu entre visages ou écrans : le jeune Fabrice à son carnet, « À 18 ans : peut-on créer du concret en informatique ? » (5:03,2) ; la cliente devant l'alerte (5:08,0) ; l'alerte elle-même (5:11,8) ; Fabrice aujourd'hui (5:14,0). Aucun dialogue ni réaction n'est prêté au frère. Logo POLA IA (5:21,2), puis « Créer l'intangible. Transformer le réel. ». La composition reste fixe jusqu'à 5:30,2, puis fond au noir en 1,6 s, en même temps que la fin de la musique. La traîne quasi silencieuse de 4,35 s est supprimée. |

## Lisibilité, son, sous-titres

- **Textes à l'écran.** Les cartouches sont agrandis : 60 px pour la ligne principale, 40 px pour la secondaire, sur fond sombre opaque à 82 %. Ils restent hors des visages. Chaque schéma a été vérifié sur arrêt sur image. Sur 1920 de large, les titres, chiffres clés et réponses font au moins 56 px, et les textes secondaires au moins 36 px.
- **Son.** Voix inchangées pour les passages conservés. Neuf phrases nouvelles ont été générées avec la même voix et au même niveau. Mixage stéréo continu à −16 LUFS intégré, crête −1 dBTP. La musique de fin est remontée pour ne plus laisser de traîne silencieuse.
- **Sous-titres.** Piste française activable, 104 répliques d'au plus deux lignes de 42 caractères. Elle est transcrite de la narration finale et calée sur ses minutages mot à mot. Les noms, les sigles et les chiffres ont été relus à la main : Expert3Dev, MATRIIX, Interface SA, Yaoundé I, CIMA, AXA France, 128, 150, 90 %, 25 000, 20, 10 s, 2 s, 80 %, 10 %, POLA IA. Une copie est livrée dans `creer-l-intangible-pola-ia-v5.fr.srt`.
- **Chapitres.** Recalés sur les nouveaux minutages de la version livrée. La consigne « recale les chapitres sur la V4 » a été comprise comme visant cette nouvelle version.

## Ce qui reste à confirmer

1. **PFN.** Le sigle vient du CV (« convertisseur Excel → PFN »). Son développement exact n'est pas documenté, il n'est donc pas développé à l'écran.
2. **Taux de bugs −10 %.** Le CV ne donne pas de valeur de départ. Seule la période du mandat est indiquée.
3. **Dates des certifications.** 2022 pour AZ-900 et AZ-204, janvier 2024 pour AZ-104, avril 2024 pour AZ-400. Elles viennent du brief initial, pas du CV : à vérifier sur les attestations Microsoft.
4. **Exemples non biographiques.** Tous sont étiquetés à l'écran :
   - le programme STOCK.PAS ;
   - le message stéganographique ;
   - les chiffres de l'alerte MATRIIX ;
   - les profils CV ;
   - le graphique financier ;
   - la requête en langage naturel ;
   - le projet de cours (anonymisé).
5. **Écoute réelle.** Je n'ai pas pu écouter au casque ni sur haut-parleurs. Les vérifications sont des mesures : niveaux, crêtes, absence de chevauchement des voix, profil sonore de la fin. Une écoute humaine reste à faire.
6. **Visionnage.** Il n'a pas été fait en continu en temps réel. Le film a été contrôlé par échantillonnage dense d'images et par une détection automatique des images défectueuses (résultat ci-dessous).

## Vérifications du fichier livré

- **Format.** H.264 en 1920 × 1080 et 24 images/s, 7 961 images. Son AAC stéréo à 48 kHz. Durée 5:31,76. Le fichier pèse 247 Mo.
- **Pistes.** Sous-titres français (`mov_text`, 104 répliques), désactivés par défaut et activables dans le lecteur. 18 chapitres, lus aussi bien par VLC que par les lecteurs Apple.
- **Rendu.** Six segments rendus. Le détecteur a trouvé 0 image défectueuse dans chaque segment.
- **Son.** −16,0 LUFS intégré, crête vraie −1,0 dBTP, plage de loudness de 5,4 LU. Aucun passage sous −50 dB d'une seconde ou plus, donc pas de traîne silencieuse.
- **Image.**
  - Seul noir détecté : les 0,2 premières secondes de l'ouverture.
  - Seule image immobile de plus de 8 s : le carton des certifications (3:41,3 – 3:49,9), qui est voulu.
- **Arrêts sur image.** Contrôlés à 0:24 (STOCK.PAS), 0:40,5 (GRAPHE.PAS), 0:50 (stéganographie), 1:19,5 (alerte MATRIIX), 2:30 (90 %), 3:01,5 (25 000 / 20), 3:25 (10 s → 2 s), 3:44 (certifications), 4:14,5 (démonstration IA), 5:00 (parcours POLA IA), 5:12 (alerte de fin), 5:29 (logo et slogan), puis le fondu final. Tous les textes sont lisibles et rien ne se chevauche.
- **V3.** Le fichier est inchangé (date du 2 décembre, 5:11,7).
