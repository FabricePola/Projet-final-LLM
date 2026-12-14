#!/usr/bin/env bash
# prepare-images.sh — fabrique les « plates » 4K (3840×2160) à partir des images validées.
# Les originaux (assets/images/sources/) ne sont jamais modifiés.
# Images 11 à 20 : un bandeau de titre est incrusté en bas à droite (y ≥ 766 px sur 941) ;
# on garde un cadre 16:9 de 1333×750 en haut de l'image, décalé de X px (voir la table),
# pour que les titres soient des éléments graphiques indépendants, ajoutés dans HyperFrames.
set -eu
cd "$(dirname "$0")/.."
SRC=assets/images/sources
OUT=assets/images/plates
mkdir -p "$OUT"
# n  décalage X (px source) pour les images à bandeau ; "-" = image entière
declare -A CROPX=( [11]=170 [12]=140 [13]=170 [14]=300 [15]=120 [16]=40 [17]=150 [18]=120 [19]=60 [20]=250 )
for f in "$SRC"/*.png; do
  b=$(basename "$f" .png); n=${b%%-*}
  if [ -n "${CROPX[$n]:-}" ]; then
    vf="crop=1333:750:${CROPX[$n]}:0,"
  else
    vf=""
  fi
  ffmpeg -v error -y -i "$f" -vf "${vf}scale=3840:2160:flags=lanczos,unsharp=5:5:0.55:5:5:0.0" -q:v 2 "$OUT/$b.jpg"
  echo "$OUT/$b.jpg"
done
