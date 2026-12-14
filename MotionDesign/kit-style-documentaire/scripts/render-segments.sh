#!/usr/bin/env bash
# render-segments.sh — rendu fiable d'un film long avec de la 3D en mode logiciel (PC à RAM limitée).
# Le film est rendu par segments d'environ 60 s, chacun avec des navigateurs neufs (le WebGL d'un
# worker peut mourir après quelques minutes de rendu). Chaque segment est contrôlé image par image ;
# un segment avec des images mortes est refait (2 essais de plus). Les segments sont ensuite joints,
# leur son est recollé en PCM puis encodé une seule fois (pas de clic aux jointures).
#
# Usage : bash scripts/render-segments.sh renders/mon-film-1080p.mp4
#         CUTS="0 60 120 185 245 311.68" bash scripts/render-segments.sh out.mp4   (coupes choisies)
#         ONLY="2 4" bash scripts/render-segments.sh out.mp4   (ne refait que ces segments)
set -u
cd "$(dirname "$0")/.."
OUT="$1"
CLI="${HF_CLI:-node C:/Users/hp/.claude/skills/hyperframes/scripts/plugin-cli.mjs}"
FPS=$(node -e "console.log(JSON.parse(require('fs').readFileSync('plan.json','utf8')).fps||24)")
SEG=renders/_segments
mkdir -p "$SEG"
if [ -z "${CUTS:-}" ]; then
  CUTS=$(node -e "const T=JSON.parse(require('fs').readFileSync('timing.json','utf8'));const c=[];for(let t=0;t<T.total-20;t+=60)c.push(t);c.push(T.total);console.log(c.join(' '))")
fi
read -r -a C <<< "$CUTS"

dead_frames() { # images « mortes » : luminosité qui saute (> 6/255) loin de ses DEUX voisines
  # alors que les voisines restent proches entre elles. Une vraie coupe n'est pas comptée.
  ffmpeg -hide_banner -loglevel error -i "$1" -vf "scale=192:108,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-" -f null - 2>&1 |
    grep YAVG | awk -F= '{print $2}' |
    awk '{y[NR]=$1} END {n=0; for(i=2;i<NR;i++){a=y[i]-y[i-1]; b=y[i]-y[i+1]; if(a*b>0){m=(a<0?-a:a); k=(b<0?-b:b); mn=(m<k?m:k); d=y[i-1]-y[i+1]; d=(d<0?-d:d); if(mn>6 && d<mn/3) n++}} print n}'
}

: > "$SEG/list.txt"
: > "$SEG/alist.txt"
for i in $(seq 0 $((${#C[@]} - 2))); do
  s=${C[$i]}
  e=${C[$((i + 1))]}
  f="$SEG/seg$i.mp4"
  echo "file 'seg$i.mp4'" >> "$SEG/list.txt"
  echo "file 'seg$i.wav'" >> "$SEG/alist.txt"
  if [ -n "${ONLY:-}" ] && ! [[ " $ONLY " == *" $i "* ]]; then
    echo "segment $i [$s-$e] conservé : $(dead_frames "$f") image(s) morte(s)"
  else
    for attempt in 1 2 3; do
      $CLI render --fps "$FPS" --workers 3 --no-browser-gpu --quality looks --start "$s" --end "$e" -o "$f" > "$SEG/seg$i.log" 2>&1
      rc=$?
      n=$(dead_frames "$f")
      echo "segment $i [$s-$e] essai $attempt : code $rc, $n image(s) morte(s)"
      [ "$rc" = 0 ] && [ "$n" = 0 ] && break
    done
  fi
  # son du segment, coupé exactement à la durée de sa vidéo
  vd=$(ffprobe -v error -select_streams v:0 -show_entries stream=duration -of csv=p=0 "$f")
  ffmpeg -hide_banner -loglevel error -y -i "$f" -vn -af "apad,atrim=0:$vd" -ar 48000 -ac 2 -c:a pcm_s16le "$SEG/seg$i.wav"
done

ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i "$SEG/list.txt" -f concat -safe 0 -i "$SEG/alist.txt" \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart "$OUT"
echo "joint : $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT") s, $(dead_frames "$OUT") image(s) morte(s) au total"
