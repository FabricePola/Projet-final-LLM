#!/bin/sh
# V3 : m6a régénéré sur la ligne v6a entière (narration V2 de 49,958 s à 54,625 s), geste pris à son départ.
CLI="node C:/Users/hp/.claude/skills/hyperframes/scripts/plugin-cli.mjs"
BASE="Locked static camera on a tripod, no camera movement, no zoom, no cut. The animated man stays seated in his chair at the desk with the two monitors and talks directly to the camera, lips precisely in sync with the speech, natural blinking, warm and confident. The office, the two monitors and his clothes stay exactly as in the photo."
$CLI media-use generate --type avatar --model heygen-avatar-6 --aspect 16:9 --photo assets/presenter/pA.png --audio assets/presenter/m6a3.wav --prompt "$BASE He starts at rest with his hands on his knees; as he begins to speak he raises his right arm and points at the left monitor, holds the point for about two seconds, then lowers his arm and looks back at the camera with a small nod." --out assets/presenter/m6a3.mp4 > assets/presenter/m6a3.log 2>&1
