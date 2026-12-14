#!/bin/bash
# V5 : plans de la nouvelle fin (63,4167 s → 77,4167 s), pris dans le film corrigé, coupés à l'image près, sans le son.
# nom  première image  nombre d'images  images tenues (dernière image répétée)
set -e
SRC="../creer-l-intangible-v3-corrigee/renders/creer-l-intangible-pola-ia-v3-corrigee-1080p.mp4"
cut() {
  local ss; ss=$(python -c "print(max(0,$2/24-2))"); local off; off=$(python -c "print(min(48,$2))")
  ffmpeg -v error -y -ss "$ss" -i "$SRC" -an -vf "trim=start_frame=$off:end_frame=$((off+$3)),setpts=N/24/TB,tpad=stop_mode=clone:stop=$4" \
    -r 24 -c:v libx264 -preset slow -crf 12 -g 12 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart "assets/clips/$1.mp4"
}
cut end1-terrasse    132 64 0    # 00:05.500 : le cousin explique, le nom de Fabrice s'affiche
cut end2-ordinateur  348 32 0    # 00:14.500
cut end3-cliente    1740 32 0    # 01:12.500
cut end4-equipe     2940 32 0    # 02:02.500
cut end5-vision     6120 32 0    # 04:15.000 : entre le titre d'acte et le texte suivant
cut end6-soleil     6828 68 0    # 04:44.500
cut end7-logo       7164 60 28   # 04:58.500 : signature complète, tenue avant l'arrivée de la ligne suivante
