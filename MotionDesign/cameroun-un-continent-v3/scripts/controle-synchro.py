"""Contrôle la synchronisation dans un film rendu : décalage image (plans parlés) et décalage de la voix.
Usage : python scripts/controle-synchro.py output/film.mp4"""
import json, subprocess, sys
import cv2, numpy as np
P = json.load(open("production.json", encoding="utf8")); film = sys.argv[1]
def gris(f, t0, n):
    r = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{max(0, t0 - .001):.3f}", "-i", f, "-frames:v", str(n), "-vf", "scale=480:270,format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
    return np.frombuffer(r, np.uint8).reshape(-1, 270, 480).astype(np.float32)
res = {}
for s in P["scenes"]:
    for p in s["plans"]:
        if "parole" not in p: continue
        a = gris(film, round(p["debut"] * 30) / 30, 400 if False else round((p["fin"] - p["debut"]) * 30)); b = gris(f"assets/kling-parole/{p['id']}.mp4", 0, 999)
        sc = {}
        for d in range(-4, 5):
            k = [i for i in range(12, len(a) - 12) if 0 <= i + d < len(b)]
            sc[d] = float(np.mean([np.abs(a[i][:190] - b[i + d][:190]).mean() for i in k]))
        res[p["id"]] = min(sc, key=sc.get)
print("décalage image par plan parlé (images) :", res)
def son(f, *x):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, *x, "-ac", "1", "-ar", "8000", "-f", "s16le", "-"], capture_output=True).stdout, np.int16).astype(float)
A = son(film)
for l in P["narration"]:
    v = son(f"assets/audio/narration/{l['id']}.wav"); i = int(l["debut"] * 8000); m = 1600
    z = A[max(0, i - m): i + len(v) + m]; c = np.correlate(z, v, "valid"); print(l["id"], f"décalage voix {(np.argmax(c) - min(m, i)) / 8:.1f} ms", end=" ; ")
print()
