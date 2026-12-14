#!/bin/sh
# Régénère m3, m4, m6a, m7 depuis pA (même bureau à deux écrans, même personnage que m1, m2, m5).
# Même voix qu'avant (assets/presenter/m*.wav) : le calage des lèvres sur la narration ne change pas.
CLI="node C:/Users/hp/.claude/skills/hyperframes/scripts/plugin-cli.mjs"
BASE="Locked static camera on a tripod, no camera movement, no zoom, no cut. The animated man stays seated in his chair at the desk with the two monitors and talks directly to the camera, lips precisely in sync with the speech, natural blinking, warm and confident. The office, the two monitors and his clothes stay exactly as in the photo."
gen() { $CLI media-use generate --type avatar --model heygen-avatar-6 --aspect 16:9 --photo assets/presenter/pA.png --audio "assets/presenter/$1.wav" --prompt "$BASE $2" --out "assets/presenter/$1.mp4" > "assets/presenter/$1.log" 2>&1; }
gen m3 "He builds the story with both hands, shaping ideas in the air, small nods, then counts four items on his fingers." &
gen m4 "He brings his hands together in front of him as if gathering items into a folder, then rests them." &
gen m6a "He turns slightly and points to the left monitor, then looks back at the camera." &
gen m7 "He raises an index finger as he mentions the problem, then opens his hand toward the monitors with satisfaction." &
wait
