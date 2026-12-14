#!/usr/bin/env bash
# Final V6 « sans exemples » file: rendered picture + mixed sound (renders/_segments_v6c_joined.mp4), French subtitles (mov_text, off by
# default) and 18 chapters. Run from pola-ia-documentaire/ after scripts/render-segments-v6c.sh.
# -movie_timescale 1000: with this ffmpeg build's default, the QuickTime chapter track overflows and is dropped.
# scripts/mp4-subs-off.mjs: ffmpeg's MP4 muxer enables the first subtitle track whatever its disposition.
set -euo pipefail
IN=${1:-renders/_segments_v6c_joined.mp4}
OUT=${2:-renders/creer-l-intangible-pola-ia-v5-1080p.mp4}
ffmpeg -hide_banner -loglevel warning -y -i "$IN" -i renders/creer-l-intangible-pola-ia-v5-1080p.fr.srt -i renders/chapters-v6c.txt \
  -map 0:v -map 0:a -map 1:s -map_metadata 2 -map_chapters 2 \
  -c:v copy -c:a copy -c:s mov_text \
  -metadata:s:s:0 language=fre -metadata:s:s:0 "handler_name=Français" -metadata:s:a:0 language=fre \
  -disposition:s:0 0 -movie_timescale 1000 -movflags +faststart "$OUT"
node scripts/mp4-subs-off.mjs "$OUT"
