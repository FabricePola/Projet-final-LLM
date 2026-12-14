#!/usr/bin/env bash
# render-segments-v6c.sh (V6 sans exemples) — render the film in segments cut between the 3D passages, each with fresh
# Chrome workers (a worker's WebGL can die after minutes of software rendering on a low-RAM machine).
# Each segment is checked for single-frame flicker and re-rendered (up to 2 retries) if any is found.
# Then the segments are joined and the continuous soundtrack of a full render is laid on top.
# Usage: bash scripts/render-segments.sh <audio-source.mp4> <output.mp4>
#        ONLY="3 4" bash scripts/render-segments.sh ...   (re-render only those segments, keep the others)
set -u
cd "$(dirname "$0")/.."
AUDIO_SRC="$1"
OUT="$2"
CLI="node C:/Users/hp/.claude/skills/hyperframes/scripts/plugin-cli.mjs"
SEG=renders/_segments_v6c
mkdir -p "$SEG"
CUTS=(0 60 115 165 229.86 277 318.76)

flicker() { # prints the number of dead frames: a frame whose brightness jumps away from BOTH
  # neighbours (by > 6 on 0-255) while the two neighbours stay close to each other. A hard cut or a
  # cut into a fade also jumps, but its neighbours differ, so it is not counted.
  ffmpeg -hide_banner -loglevel error -i "$1" -vf "scale=192:108,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-" -f null - 2>&1 |
    grep YAVG | awk -F= '{print $2}' |
    awk '{y[NR]=$1} END {n=0; for(i=2;i<NR;i++){a=y[i]-y[i-1]; b=y[i]-y[i+1]; if(a*b>0){m=(a<0?-a:a); k=(b<0?-b:b); mn=(m<k?m:k); d=y[i-1]-y[i+1]; d=(d<0?-d:d); if(mn>6 && d<mn/3) n++}} print n}'
}

: > "$SEG/list.txt"
for i in $(seq 0 $((${#CUTS[@]} - 2))); do
  s=${CUTS[$i]}
  e=${CUTS[$((i + 1))]}
  f="$SEG/seg$i.mp4"
  echo "file 'seg$i.mp4'" >> "$SEG/list.txt"
  if [ -n "${ONLY:-}" ] && ! [[ " $ONLY " == *" $i "* ]]; then echo "segment $i [$s-$e] kept: flicker $(flicker "$f")"; continue; fi
  for attempt in 1 2 3; do
    $CLI render --fps 24 --workers 3 --no-browser-gpu --quality looks --start "$s" --end "$e" -o "$f" > "$SEG/seg$i.log" 2>&1
    rc=$?
    n=$(flicker "$f")
    echo "segment $i [$s-$e] attempt $attempt: exit $rc, flicker $n"
    [ "$rc" = 0 ] && [ "$n" = 0 ] && break
  done
done

ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i "$SEG/list.txt" -i "$AUDIO_SRC" \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -ar 48000 -ac 2 -shortest "$OUT"
echo "joined: $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT") s, total flicker $(flicker "$OUT")"
