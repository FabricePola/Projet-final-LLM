---
# Valeurs NORMATIVES du style « Documentaire biographique 3D — Créer l'intangible »
# Extraites du film « Créer l'intangible, transformer le réel » (POLA IA, version 2, déc. 2026).
# Toute nouvelle vidéo dans ce style reprend ces valeurs telles quelles.
format:
  width: 1920
  height: 1080
  fps: 24
  aspect: "16:9"
colors:
  ink: "#FFFFFF"
  ink-soft: "rgba(255,255,255,0.92)"      # lignes d'information
  ink-muted: "rgba(255,255,255,0.75)"     # sous-titres, petites lignes
  scrim: "rgba(8,10,14,0.78)"             # voile sombre derrière le texte (coin uniquement)
  ground-3d: "#050B16"                    # fond des scènes 3D
  sky-3d: "radial-gradient(ellipse at 60% 40%, #10284A 0%, #071222 55%, #03070E 100%)"
  stat-label: "#8FB8FF"
  success: "#3FAE6A"                      # coche / nœud validé
  pulse: "#FFE6A8"                        # impulsion lumineuse sur les arêtes
  arc: "#FFD28A"                          # arc entre deux villes
  # une couleur d'accent par acte (variable CSS --accent de la scène)
  accent-origines: "#E8A951"              # ambre, lumière d'après-midi
  accent-premieres-experiences: "#F2B36B" # miel
  accent-transition: "#6FA8DC"            # bleu acier
  accent-international: "#4C8DF6"         # bleu franc
  accent-maturite: "#5B8FD9"              # bleu doux
  accent-ia: "#8B7CF6"                    # violet (réservé à l'IA)
  accent-ia-clair: "#A99CFF"
  accent-entrepreneuriat: "#F6B26B"       # lever de soleil
  gold: "#E9C46A"                         # or : UN mot de la marque, filet, révélation
  reveal-navy: "radial-gradient(ellipse at 50% 48%, #0C2350 0%, #06122B 55%, #030916 100%)"
  reveal-particles: "#7FB2FF"
  globe: { ocean: "#0A1D36", land: "#27405F", border: "#46668F", highlight: "#E8A951" }
typography:
  display: { family: "Montserrat", weights: [600, 700, 800, 900] }
  body: { family: "Inter", weights: [400] }
  act-kicker: { family: Montserrat, weight: 600, size: 28px, tracking: 0.32em, case: upper, color: accent }
  act-title: { family: Montserrat, weight: 700, size: 46px, tracking: -0.01em }
  info-name: { family: Montserrat, weight: 700, size: 58px, line-height: 1.02, tracking: -0.012em }
  info-line: { family: Inter, weight: 400, size: 30px }
  info-tech: { family: Montserrat, weight: 600, size: 28px, tracking: 0.04em, color: accent }
  list-item: { family: Montserrat, weight: 700, size: 40px, bullet: "14px dot, accent" }
  stat-number: { family: Montserrat, weight: 900, size: "176–220px", line-height: 0.92, tracking: -0.03em }
  stat-label: { family: Montserrat, weight: 600, size: "34–44px" }
  stat-sentence: { family: Montserrat, weight: 900, size: 110px, tracking: -0.02em }
  label-3d: { family: Montserrat, weight: 600, size: 30px, small: "Inter 22px 75%" }
  brand-name: { family: Montserrat, weight: 800, size: 170px, tracking: 0.08em }
  brand-tagline: { family: Montserrat, weight: 600, size: 52px }
  brand-domains: { family: Inter, weight: 400, size: 32px, tracking: 0.06em, color: "#9FC2FF" }
  text-shadow: "0 2px 16–24px rgba(0,0,0,0.5–0.6)"
spacing:
  margin-left: 112px          # titre d'acte, bloc d'information
  act-top: 96px
  info-bottom: 104px
  info-indent: 30px           # texte décalé de la barre d'accent (4 px)
  stat-left: 160px
  gates-bottom: 150px
components:
  act-title: "haut-gauche : SURTITRE « ACTE N » + filet 120×3 px accent + titre ; entre à +0,8 s, tenu 3,3 s"
  info-block: "bas-gauche : barre verticale 4 px accent qui pousse (0,6 s) + nom / ligne / technologies décalés de 0,12 s"
  scrim: "dégradé sombre limité au coin du texte (bas-gauche 20°, haut-gauche 160°), jamais un aplat plein écran"
  stat: "chiffre géant Montserrat 900 qui compte depuis 0, anneau SVG ou rails horizontaux"
  shot: "plan généré plein cadre, fondu 0,5 s, poussée 1,00→1,06–1,10 sur toute sa durée"
  scene-3d: "matière lumineuse Three.js : nœuds sphériques + halo, arêtes courbes, impulsions, sur photo assombrie à 74–84 %"
  globe: "globe Natural Earth, pays surlignés en ambre, arc lumineux, épingles + étiquettes"
  reveal: "particules → logo + nom exactement à leur place, puis logo net sur tuile blanche (rayon 72 px), nom, filet or, slogan en 2 temps"
motion:
  enter: "power3.out 0.6–0.8 s, y +16–24 px"
  exit: "power2.in 0.4 s"
  move: "power2.inOut"
  camera-3d: "sine.inOut, UN seul mouvement sur toute la durée du plan"
  crossfade: 0.5
  stagger: 0.12
  text-out-before-crossfade: 0.4
---

# DESIGN — style « Documentaire biographique 3D »

Ce fichier est lu par HyperFrames (et par Claude) avant toute création dans ce projet : les valeurs
ci-dessus sont **normatives**, à reprendre exactement. Le guide complet, avec les raisons et les
recettes, est dans `GUIDE-DE-STYLE.md`.

## Intention
Un film d'animation 3D semi-réaliste (style long métrage) qui raconte le parcours d'une personne, où
le logiciel — ce qui ne se touche pas — devient visible sous forme de **matière lumineuse** en 3D.
Ton chaleureux, posé, premium ; une couleur d'accent par acte qui suit la vie du personnage
(ambre des origines → bleus de l'international → violet de l'IA → doré de l'entrepreneuriat).

## À faire
- La voix est l'horloge : chaque scène = attaque + voix + 0,6 s de respiration.
- Texte en bas à gauche ou en haut à gauche, à 112 px du bord, sur un voile limité à ce coin.
- Un chiffre se pose quand la voix le dit, en grand, et compte depuis zéro.
- La 3D reste « dans le monde » : son fond est une image du plan voisin, assombrie.
- Un titre posé ne bouge plus ; il sort avant le fondu vers la scène suivante.

## À ne pas faire
Vide noir avec petits éléments flottants (sauf la révélation finale) · néons, lens flares · cartes en
verre (glassmorphism) · trois cartes alignées · logos officiels ou badges de certification dessinés ·
dialogues audibles · texte qui bouge pendant qu'on le lit · logo coincé dans un coin · tout centré ·
dégradé linéaire plein écran sur fond sombre (bandes en H.264 : utiliser un dégradé radial).
