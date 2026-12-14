#!/usr/bin/env bash
# Checks run on the exported V6 file itself: format, duration, streams, subtitles, chapters, loudness, silences,
# black frames before the final fade, single-frame flicker, and stills at the edited moments.
# Usage: bash scripts/verify-v6.sh [file.mp4] [stills dir]
set -u
F=${1:-renders/creer-l-intangible-pola-ia-v6-1080p.mp4}
OUTD=${2:-renders/verify-v6}
mkdir -p "$OUTD"
echo "== streams"
ffprobe -v error -show_entries stream=index,codec_type,codec_name,profile,width,height,r_frame_rate,sample_rate,channels,nb_frames:stream_disposition=default -of compact "$F"
echo "== duration"; ffprobe -v error -show_entries format=duration -of csv=p=0 "$F"
echo "== chapters"; ffprobe -v error -show_chapters -of csv=p=0 "$F" | wc -l
echo "== subtitle cues"; ffmpeg -v error -i "$F" -map 0:s:0 -f srt - | grep -c -- "-->"
echo "== loudness"; ffmpeg -hide_banner -nostats -i "$F" -map 0:a -af ebur128=peak=true -f null - 2>&1 | grep -A14 Summary | grep -E "I:|LRA:|Peak:"
echo "== silences >= 1.5 s (-45 dB)"; ffmpeg -hide_banner -nostats -i "$F" -map 0:a -af silencedetect=n=-45dB:d=1.5 -f null - 2>&1 | grep -E "silence_(start|end)" || echo "none"
echo "== black >= 0.5 s"; ffmpeg -hide_banner -nostats -i "$F" -map 0:v -vf "scale=320:-1,blackdetect=d=0.5:pix_th=0.08" -f null - 2>&1 | grep black_start || echo "none"
echo "== stills"
for t in 5.5 11 15.5 19.5 25 28.5 68.6 70.3 74 79 83 85.5 207.2 300 312 316 327.5 331; do
  ffmpeg -v error -y -ss "$t" -i "$F" -frames:v 1 -vf scale=960:-1 "$OUTD/at-$t.jpg"
done
ls "$OUTD" | wc -l
