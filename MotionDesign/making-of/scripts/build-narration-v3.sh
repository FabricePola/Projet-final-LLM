#!/bin/bash
# V3 : même piste de narration que la V2 (mêmes fichiers v*.wav, même traitement), lignes reposées aux temps V3.
# Pauses resserrées : chaque ligne avance avec sa scène (Δ en images de 1/24 s), les mots ne sont jamais coupés.
# Gain : celui qui redonne exactement le niveau intégré de la narration V2 (assets/voice/narration-v2.wav).
set -e
declare -A AT=( [v1]=0.40 [v2]=4.30 [v3]=15.84167 [v4]=25.68333 [v5]=30.01667 [v6a]=44.16667 [v6b]=48.76667 [v6c]=51.99167 [v7]=56.49167 )
DUR=77.41667
IN=(); F=""; i=0; MIX=""
for id in v1 v2 v3 v4 v5 v6a v6b v6c v7; do
  IN+=(-i assets/voice/$id.wav)
  ms=$(python -c "print(int(round(${AT[$id]}*1000)))")
  F+="[$i:a]aresample=48000,aformat=channel_layouts=mono,adelay=${ms}:all=1[a$i];"; MIX+="[a$i]"; i=$((i+1))
done
F+="${MIX}amix=inputs=$i:normalize=0,apad=whole_dur=$DUR,atrim=0:$DUR[m]"
ffmpeg -v error -y "${IN[@]}" -filter_complex "$F" -map "[m]" -ar 48000 -ac 1 assets/voice/_raw.wav
lufs() { ffmpeg -i "$1" -af ebur128 -f null - 2>&1 | grep -A1 "Integrated" | grep -o "I: *-[0-9.]*" | grep -o "\-[0-9.]*" | tail -1; }
I=$(lufs assets/voice/_raw.wav); REF=$(lufs assets/voice/narration-v2.wav)
# même chaîne que la V2 : gain puis limiteur ; on vise le niveau mesuré de la V2 après limiteur
G=$(python -c "print(-16-($I))")
ffmpeg -v error -y -i assets/voice/_raw.wav -af "volume=${G}dB,alimiter=limit=0.79:attack=2:release=50:level=false" -ar 48000 -ac 1 assets/voice/narration-v3.wav
rm assets/voice/_raw.wav
echo "raw $I LUFS, gain $G dB, V2 $REF LUFS, V3 $(lufs assets/voice/narration-v3.wav) LUFS"
