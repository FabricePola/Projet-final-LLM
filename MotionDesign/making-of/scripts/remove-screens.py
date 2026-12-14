# remove-screens.py — retire les deux moniteurs (dalles, cadres, pieds) des plans parlants.
# Caméra fixe : l'image médiane du plan est le décor ; scripts/clean-plate.py en refait la zone des moniteurs
# (mur de lattes, bord du bureau). Image par image, la zone des moniteurs reçoit ce décor propre, sauf là où le
# personnage passe devant (écart à l'image médiane : bras, main). Lèvres, gestes et durée du plan inchangés.
# Usage : python scripts/remove-screens.py m1 m2 m3 m4 m5 m6a3 m7  -> assets/presenter/<plan>-clean.mp4 (25 i/s, sans son)
import subprocess, sys, numpy as np, cv2
sys.path.insert(0, 'scripts')
import importlib
cp = importlib.import_module('clean-plate')

W, H = 1920, 1080


def frames(path):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
    while True:
        b = p.stdout.read(W * H * 3)
        if len(b) < W * H * 3: break
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3)
    p.wait()


def median(path):
    fr = [f for i, f in enumerate(frames(path)) if i % 6 == 0]
    return np.median(np.stack(fr), axis=0).astype(np.uint8)


hw = cp.hw_mask() > 0
zone = cv2.dilate(hw.astype(np.uint8), np.ones((31, 31), np.uint8)) > 0       # zone de recherche du personnage
ring = (cv2.dilate(hw.astype(np.uint8), np.ones((41, 41), np.uint8)) > 0) & ~zone  # anneau : dérive de lumière
feather = cv2.GaussianBlur(hw.astype(np.float32), (9, 9), 0)
ys, xs = np.where(zone); Y0, Y1, X0, X1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1

for name in sys.argv[1:]:
    src = f'assets/presenter/{name}.mp4'
    med = median(src)
    cv2.imwrite(f'assets/presenter/{name}-median.png', med)
    plate = cp.build(med).astype(np.float32)
    medf = cv2.GaussianBlur(med, (5, 5), 0).astype(np.int16)
    fps = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate',
                          '-of', 'csv=p=0', src], capture_output=True, text=True).stdout.strip()
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', fps,
                            '-i', '-', '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p',
                            '-movflags', '+faststart', f'assets/presenter/{name}-clean.mp4'], stdin=subprocess.PIPE)
    n = 0; cover = []
    for f in frames(src):
        n += 1
        ff = cv2.GaussianBlur(f, (5, 5), 0).astype(np.int16)
        d = np.abs(ff[Y0:Y1, X0:X1] - medf[Y0:Y1, X0:X1]).max(2)
        z = zone[Y0:Y1, X0:X1]
        p = ((d > 26) & z).astype(np.uint8)
        p = cv2.morphologyEx(p, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
        k, lab, st, _ = cv2.connectedComponentsWithStats(p)
        keep = np.zeros_like(p)
        for i in range(1, k):
            if st[i, cv2.CC_STAT_AREA] > 1200: keep[lab == i] = 1
        keep = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
        gate = cv2.dilate(keep, np.ones((9, 9), np.uint8)).astype(np.float32)
        # bord de la main : dosé par l'écart à la médiane (l'écran bleu autour de la main revient au décor, pas de liseré)
        soft = np.clip((d.astype(np.float32) - 14) / 22, 0, 1)
        soft = np.maximum(soft, cv2.erode(keep, np.ones((7, 7), np.uint8)).astype(np.float32))
        # liseré sombre/bleuté (écran mêlé au bord de la main) : rendu au décor ; peau (r > b) et manche claire gardées
        fb = f[Y0:Y1, X0:X1].astype(np.int16); bb, gg, rr = fb[..., 0], fb[..., 1], fb[..., 2]
        halo = ((rr + gg + bb) / 3 < 95) & (bb > rr - 12)
        pa = gate * soft * ~halo
        pa = cv2.erode(pa, np.ones((3, 3), np.uint8))
        person = np.zeros((H, W), np.float32); person[Y0:Y1, X0:X1] = cv2.GaussianBlur(pa, (5, 5), 0)
        # dérive de lumière du plan (HeyGen) : écart moyen à la médiane sur l'anneau, appliqué au décor propre
        off = (f[ring].astype(np.float32) - med[ring].astype(np.float32)).mean(0)
        a = (feather * (1 - person))[..., None]
        out = f.astype(np.float32) * (1 - a) + (plate + off) * a
        cover.append(float((keep > 0).mean()))
        enc.stdin.write(np.clip(out, 0, 255).astype(np.uint8).tobytes())
    enc.stdin.close(); enc.wait()
    print(name, n, 'images', fps, 'personnage dans la zone (max %) :', round(100 * max(cover), 1))
