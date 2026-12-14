# SPEC — « Créer l'intangible, transformer le réel »

GOAL:    à la fin, le spectateur (client ou partenaire) retient un parcours guidé par la curiosité,
         l'apprentissage continu et l'impact concret, et associe ce parcours au nom POLA IA.
OUTPUT:  HyperFrames, 1920 x 1080 (rendu 4K possible via --resolution), 24 fps.
TIME:    ≈ 300 s x 24 = 7 200 images. La voix est l'horloge : chaque scène dure sa ligne de voix
         + 0,6 s de respiration (1,2 s aux changements d'acte), pause de 1,6 s avant « Pola IA ».

LOOK:    médium = film d'animation 3D semi-réaliste (plans générés à partir de personnage.mp4)
         + visualisations Three.js « matière lumineuse » pour le logiciel, les données, le cloud, l'IA.
         Étalonnage par acte (température du fond 3D, teinte des titres) :
           I  origines / université     ambre #E8A951 sur brun chaud #2A1A10, lumière d'après-midi
           II premières expériences     miel #F2B36B, bois clair, dynamique croissante
           III Douala                   ambre → bleu acier #6FA8DC (transition)
           IV international             bleu raffiné #4C8DF6 sur ardoise #0E1A2B
           V maturité / VI conseil      bleu #5B8FD9 + neutres #D9DEE5, lumière douce
           VII IA                       bleu #4C8DF6 + violet #8B7CF6 (seul acte avec violet)
           VIII entrepreneuriat         lever de soleil #F6B26B, dorés retenus #E9C46A
           IX POLA IA                   marine profond #06122B, particules bleu #7FB2FF, or #E9C46A sur un mot
         Typo : titres Montserrat 700, 64 px, tracking -1 % ; surtitres Montserrat 600 22 px capitales
         tracking +18 % ; chiffres Montserrat 900 180 px ; corps Inter 400 30 px.
         Grain 3 %, vignette 8 % sur les plans générés ; ombre de carte 0 18px 48px rgba(0,0,0,.35).
OBJECTS: le protagoniste (visage, bouc, cheveux courts, teint de personnage.mp4) à 18 ans, ~22 ans,
         jeune pro, senior, 2026 ; grand frère (plus âgé, chemise à motifs) ; cousin développeur
         (lunettes, polo) ; écran CRT/LCD réel ; étagères de stock ; carte du monde 3D (Natural Earth)
         avec Cameroun, île Maurice, Québec ; pipeline CI/CD en blocs ; graphe d'applications ; parcelles
         du registre foncier ; jetons de langage.
MOTION:  entrée power3.out 0,7 s ; déplacement power2.inOut ; sortie power2.in 0,4 s ;
         caméra 3D sine.inOut sur toute la durée du plan (1 seul mouvement) ; push vidéo 1,00 → 1,06.
         Décalages 0,12 s entre éléments d'un même bloc. Fondus enchaînés entre plans 0,5 s.
         Titres : une fois posés, immobiles.
SHOTS:   voir `shots.json` (plans générés) et `compositions/s01..s18.html` (une scène par fichier).
         Habillage : bloc « lieu / dates / technologies » en bas à gauche à 96 px des bords, posé quand
         la voix nomme l'entreprise, tenu ≥ 3 s ; statistiques en grand au centre-gauche quand la voix les dit.
SOUND:   voix « Gaston » (FR, chaude) à 1.0 ; musique orchestrale piano → cordes → électronique →
         crescendo, à 0,14 sous la voix, suspension 1,6 s avant « Pola IA » ; effets rares :
         whoosh aux transitions géographiques, frappes clavier discrètes, riser + impact une seule fois
         (révélation POLA IA).
BANNED:  vide noir avec petits éléments flottants (hors révélation finale demandée) ; néons/flares ;
         cartes en verre ; trois cartes en ligne ; logos officiels ou badges de certification dessinés ;
         dialogues audibles ; texte qui bouge pendant la lecture ; logo coincé dans un coin ;
         tout centré ; « Polar », « Pola AI ».
QA:      s01 gros plan des yeux ; s02 code → interface ; s03 stéganographie ; s06 Excel → PFN ;
         s08 arc Cameroun → Maurice ; s09 90 % ; s11 25 000 / 20 ; s13 10 s → 2 s ;
         s14 quatre certifications exactes ; s18 « POLA IA » + signature tenue ≥ 6 s, puis noir.
