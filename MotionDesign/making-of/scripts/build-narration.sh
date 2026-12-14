#!/bin/bash
# Une seule piste de narration (90 s) : chaque ligne posée à son temps global, puis -16 LUFS / -2 dBTP.
set -e
declare -A AT=( [v1]=0.40 [v2]=4.30 [v3]=18.30 [v4]=31.10 [v5]=36.10 [v6a]=50.25 [v6b]=54.85 [v6c]=58.45 [v7]=63.45 )
IN=(); F=""; i=0; MIX=""
for id in v1 v2 v3 v4 v5 v6a v6b v6c v7; do
  IN+=(-i assets/voice/$id.wav)
  ms=$(python -c "print(int(round(${AT[$id]}*1000)))")
  F+="[$i:a]aresample=48000,aformat=channel_layouts=mono,adelay=${ms}:all=1[a$i];"; MIX+="[a$i]"; i=$((i+1))
done
F+="${MIX}amix=inputs=$i:normalize=0,apad=whole_dur=90,atrim=0:90[m]"
ffmpeg -v error -y "${IN[@]}" -filter_complex "$F" -map "[m]" -ar 48000 -ac 1 assets/voice/_raw.wav
I=$(ffmpeg -i assets/voice/_raw.wav -af ebur128=peak=true -f null - 2>&1 | grep -A1 "Integrated" | grep -o "I: *-[0-9.]*" | grep -o "\-[0-9.]*" | tail -1)
G=$(python -c "print(-16-($I))")
ffmpeg -v error -y -i assets/voice/_raw.wav -af "volume=${G}dB,alimiter=limit=0.79:attack=2:release=50:level=false" -ar 48000 -ac 1 assets/voice/narration.wav
rm assets/voice/_raw.wav
echo "raw $I LUFS, gain $G dB"
ffmpeg -i assets/voice/narration.wav -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
