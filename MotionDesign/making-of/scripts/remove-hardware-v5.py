# remove-hardware-v5.py — retire des plans parlants tout le matériel du bureau : moniteurs, clavier, souris, sous-main, casque.
# Part des plans HeyGen d'origine (assets/presenter/<plan>.mp4), pas des versions V4 : une seule compression.
# Même principe que remove-screens.py (V4), avec le décor de clean-plate-v5.py ; le personnage (écart à l'image médiane)
# reste devant. Lèvres, gestes et durée inchangés.
# Usage : python scripts/remove-hardware-v5.py m1 m2 m3 m4 m5 m6a3 m7  -> assets/presenter/<plan>-v5.mp4 (25 i/s, sans son)
import subprocess, sys, numpy as np, cv2
sys.path.insert(0, 'scripts')
import importlib
cp = importlib.import_module('clean-plate-v5')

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
scr = np.zeros((H, W), bool); scr[:640, 1000:1800] = True  # liseré bleuté : seulement devant les anciens écrans
feather = cv2.GaussianBlur(hw.astype(np.float32), (9, 9), 0)
dk = cp.masks()[1] > 0; dzone = np.zeros((H, W), bool); dzone[(np.arange(H)[:, None] > cp.YB[None] - 2)] = True
# bande de bois entre le bord du masque et le bord de l'ancien écran : la main y a presque la couleur du mur
strip = np.zeros((H, W), bool); strip[330:612, 1004:1042] = True; strip &= zone
mouse = np.zeros((H, W), bool); mouse[680:738, 1298:1448] = True  # la souris réagit à la lumière : elle ne mesure pas l'ombre du bois
ys, xs = np.where(zone); Y0, Y1, X0, X1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
scr = scr[Y0:Y1, X0:X1]; strip = strip[Y0:Y1, X0:X1]

for name in sys.argv[1:]:
    src = f'assets/presenter/{name}.mp4'
    med = median(src)
    plate = cp.build(med).astype(np.float32)
    cv2.imwrite(f'assets/presenter/{name}-v5plate.png', plate.astype(np.uint8))
    medf = cv2.GaussianBlur(med, (5, 5), 0).astype(np.int16)
    fps = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate',
                          '-of', 'csv=p=0', src], capture_output=True, text=True).stdout.strip()
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', fps,
                            '-i', '-', '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p',
                            '-movflags', '+faststart', f'assets/presenter/{name}-v5.mp4'], stdin=subprocess.PIPE)
    n = 0; cover = []; desk = []; tone = np.array([0.62, 0.95, 1.43], np.float32)  # teinte de peau par défaut (b, v, r)
    for f in frames(src):
        n += 1
        ff = cv2.GaussianBlur(f, (5, 5), 0).astype(np.int16)
        d = np.abs(ff[Y0:Y1, X0:X1] - medf[Y0:Y1, X0:X1]).max(2)
        # devant le plateau : seule la peau (plus claire et plus rouge que le matériel noir) est le personnage ; le reste est son ombre
        up = (ff[Y0:Y1, X0:X1, 2] - medf[Y0:Y1, X0:X1, 2]) - np.abs(ff[Y0:Y1, X0:X1, 0] - medf[Y0:Y1, X0:X1, 0]) // 2
        d = np.where(dzone[Y0:Y1, X0:X1] & (up < 18), 0, d)
        z = zone[Y0:Y1, X0:X1]
        p = ((d > 26) & z).astype(np.uint8)
        p = cv2.morphologyEx(p, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
        k, lab, st, _ = cv2.connectedComponentsWithStats(p)
        keep = np.zeros_like(p)
        for i in range(1, k):
            A = st[i, cv2.CC_STAT_AREA]
            # petit morceau très contrasté devant un écran, au bord gauche : bout de pouce ou de doigt
            tip = A > 60 and st[i, cv2.CC_STAT_LEFT] + X0 < 1060 and d[(lab == i) & scr].size > 40 and d[(lab == i) & scr].mean() > 45
            if A > 1200 or tip: keep[lab == i] = 1
        edge = keep[330 - Y0:612 - Y0, 1040 - X0:1050 - X0].any()  # la main franchit l'ancien bord de l'écran
        if edge:
            low = ((d > 9) & strip).astype(np.uint8)
            rows = np.where(keep[:, 1036 - X0:1052 - X0].any(1))[0]
            low[:max(rows.min() - 30, 0)] = 0; low[rows.max() + 60:] = 0
            keep |= cv2.morphologyEx(low, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        elif name == 'm6a3':  # l'index s'arrête dans la bande de bois, sans toucher l'ancien écran
            low = ((d - np.median(d[strip]) > 9) & strip).astype(np.uint8); low[:, 1038 - X0:] = 0
            low = cv2.morphologyEx(cv2.morphologyEx(low, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
            k2, l2, s2, _ = cv2.connectedComponentsWithStats(low)
            for i in range(1, k2):
                if s2[i, cv2.CC_STAT_AREA] > 70: keep[l2 == i] = 1; edge = True
        keep = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
        gate = cv2.dilate(keep, np.ones((9, 9), np.uint8)).astype(np.float32)
        # bord de la main : dosé par l'écart à la médiane (l'écran bleu autour de la main revient au décor, pas de liseré)
        soft = np.clip((d.astype(np.float32) - 14) / 22, 0, 1)
        if edge: soft = np.where(strip & (keep > 0), np.maximum(soft, np.clip((d.astype(np.float32) - 5) / 8, 0, 1)), soft)
        soft = np.maximum(soft, cv2.erode(keep, np.ones((7, 7), np.uint8)).astype(np.float32))
        # liseré sombre/bleuté (écran mêlé au bord de la main) : rendu au décor ; peau (r > b) et manche claire gardées
        fb = f[Y0:Y1, X0:X1].astype(np.int16); bb, gg, rr = fb[..., 0], fb[..., 1], fb[..., 2]
        halo = ((rr + gg + bb) / 3 < 95) & (bb > rr - 12) & scr
        pa = gate * soft * ~halo
        pa = cv2.erode(pa, np.ones((3, 3), np.uint8))
        person = np.zeros((H, W), np.float32); person[Y0:Y1, X0:X1] = cv2.GaussianBlur(pa, (5, 5), 0)
        # dérive de lumière du plan (HeyGen) : écart moyen à la médiane sur l'anneau, appliqué au décor propre
        off = (f[ring].astype(np.float32) - med[ring].astype(np.float32)).mean(0)
        # ombre du bras sur l'ancien clavier : rapport à la médiane, lissé, reporté sur le bois
        ok = (dk & ~mouse & (cv2.dilate((person > 0.02).astype(np.uint8), np.ones((9, 9), np.uint8)) == 0))[640:770].astype(np.float32)
        fa = cv2.GaussianBlur(f[640:770].astype(np.float32).mean(2) * ok, (0, 0), 7) ; ma = cv2.GaussianBlur(med[640:770].astype(np.float32).mean(2) * ok, (0, 0), 7)
        q = (fa + 0.3) / (ma + 0.3); sh = np.ones((H, W), np.float32)
        sh[640:770] = np.clip(np.where(q < 1, np.minimum(q + 0.06, 1), 1), 0.5, 1)
        pl = np.where(dzone[..., None], plate * sh[..., None], plate) + off
        a = (feather * (1 - person))[..., None]
        # reflet bleu de l'ancien écran sur les doigts : teinte ramenée à celle de la peau, luminosité gardée
        src_f = f.astype(np.float32); zf = src_f[Y0:Y1, X0:X1]; hand = scr & (person[Y0:Y1, X0:X1] > 0.02)
        if hand.any():
            lum = zf.mean(2); rb = zf[..., 2] - zf[..., 0]
            sk = hand & (rb > 45) & (lum > 60)
            if sk.sum() > 80: tone = np.median(zf[sk] / lum[sk][:, None], axis=0)
            w = np.where(hand, np.clip((40 - rb) / 30, 0, 1), 0)
            if name == 'm6a3':  # l'index tendu, seul devant l'écran, est entièrement désaturé : teinte par défaut, seuil relatif
                tone = np.array([0.56, 0.90, 1.54], np.float32); w = np.where(hand, np.clip((0.85 - rb / np.maximum(lum, 1)) / 0.25, 0, 1), 0)
                w = w * np.clip((150 - lum) / 40, 0, 1); w[:, :1035 - X0] = 0  # reflets clairs et doigts devant le mur : inchangés
            w = w[..., None]
            src_f[Y0:Y1, X0:X1] = zf * (1 - w) + (lum[..., None] * tone) * w
        out = src_f * (1 - a) + pl * a
        cover.append(float((keep > 0).mean())); desk.append(int((keep > 0)[660 - Y0:].sum()))
        enc.stdin.write(np.clip(out, 0, 255).astype(np.uint8).tobytes())
    enc.stdin.close(); enc.wait()
    print(name, n, 'images', fps, 'personnage dans la zone (max %) :', round(100 * max(cover), 1),
          '| images avec le personnage devant le plateau :', [i for i, v in enumerate(desk) if v > 300][:1], [i for i, v in enumerate(desk) if v > 300][-1:], sum(v > 300 for v in desk))
