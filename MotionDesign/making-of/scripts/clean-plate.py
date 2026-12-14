# clean-plate.py — reconstruit le bureau SANS les deux moniteurs (dalles, cadres, pieds) sur l'image fixe
# d'un plan parlant (caméra fixe : assets/presenter/<plan>-median.png, le personnage s'y efface).
# Mur de lattes verticales : chaque colonne est refaite entre la latte visible au-dessus de l'écran et celle
# visible en dessous (profil de lumière relevé à gauche des écrans) ; pieds : lattes recopiées d'une période
# voisine ; socles sur le bureau : bois interpolé sur la ligne.
# Usage : python scripts/clean-plate.py m1 [m2 ...]  -> assets/presenter/<plan>-clean.png, <plan>-hwmask.png
import sys, cv2, numpy as np

W, H = 1920, 1080
# matériel à retirer (px 1920×1080), relevé sur l'image médiane ; marge ajoutée par dilatation
LEFT = [(1030, 341), (1404, 319), (1404, 601), (1030, 597)]
RIGHT = [(1398, 316), (1788, 281), (1788, 627), (1398, 606)]
NECKS = [(1198, 1282, 590, 668), (1574, 1666, 605, 694)]           # x0, x1, y0, y1
SLOPE = 0.072  # bord arrière du bureau : y ≈ 657 à x 1100, 703 à x 1740
BASES = [(1124, 1326, 656, 682), (1472, 1724, 684, 713)]


def edge(poly, x, top=True):
    (a, b) = (poly[0], poly[1]) if top else (poly[3], poly[2])
    t = (x - a[0]) / (b[0] - a[0])
    return a[1] + t * (b[1] - a[1])


def hw_mask():
    m = np.zeros((H, W), np.uint8)
    for p in (LEFT, RIGHT):
        cv2.fillPoly(m, [np.array(p, np.int32)], 255)
    for x0, x1, y0, y1 in NECKS:
        m[y0:y1, x0:x1] = 255
    for x0, x1, y0, y1 in BASES:
        cv2.ellipse(m, ((x0 + x1) // 2, (y0 + y1) // 2), ((x1 - x0) // 2, (y1 - y0) // 2), 0, 0, 360, 255, -1)
    return cv2.dilate(m, np.ones((7, 7), np.uint8))


def build(im):
    out = im.astype(np.float32).copy()
    P = 24  # période des lattes (autocorrélation de la bande au-dessus des écrans)
    # 1) bande sous les écrans : les pieds sont remplacés par les lattes d'une période voisine (fondu aux bords)
    for x0, x1, y0, y1 in NECKS:
        w = x1 - x0; sh = int(np.ceil((w + 8) / P)) * P
        d = int(round(SLOPE * sh))  # le bord arrière du bureau descend vers la droite
        src = out[y0 - 4 - d:y1 + 8 - d, x0 - sh:x1 - sh].copy()
        src2 = out[y0 - 4 + d:y1 + 8 + d, x0 + sh:x1 + sh].copy()
        t = np.linspace(0, 1, w)[None, :, None]
        out[y0 - 4:y1 + 8, x0:x1] = src * (1 - t) + src2 * t
    # 2) écrans : colonne par colonne entre la latte du dessus et celle du dessous
    prof_x = slice(1021, 1030)
    for poly in (LEFT, RIGHT):
        xa, xb = poly[0][0], poly[1][0]
        for x in range(xa - 3, xb + 4):
            yt = int(edge(poly, min(max(x, xa), xb), True)) - 5
            yb = int(edge(poly, min(max(x, xa), xb), False)) + 6
            top = out[yt - 8:yt, x].mean(0); bot = out[yb:yb + 8, x].mean(0)
            # profil de lumière du mur (à gauche des écrans) entre les mêmes lignes, rapporté à sa droite
            pr = im[yt:yb, prof_x].astype(np.float32).mean(1)
            lin = np.linspace(0, 1, yb - yt)[:, None]
            base = pr[:1] * (1 - lin) + pr[-1:] * lin
            ratio = np.clip(pr / np.maximum(base, 1), 0.85, 1.25)
            out[yt:yb, x] = (top * (1 - lin) + bot * lin) * ratio
    # 3) socles sur le bureau : bois interpolé le long de la ligne
    for x0, x1, y0, y1 in BASES:
        # le long de lignes parallèles au bord arrière du bureau (pente SLOPE), pas à l'horizontale
        xl, xr = x0 - 9, x1 + 9
        src = out.copy()
        for y in range(y0 - 6, y1 + 7):
            for x in range(x0 - 4, x1 + 4):
                yl = y - SLOPE * (x - xl); yr = y + SLOPE * (xr - x)
                l = src[int(round(yl)), xl - 5:xl + 5].mean(0); r = src[int(round(yr)), xr - 5:xr + 5].mean(0)
                t = (x - xl) / (xr - xl)
                out[y, x] = l * (1 - t) + r * t
    # grain : un léger bruit fixe pour ne pas laisser de zone lisse
    rng = np.random.default_rng(7)
    m = hw_mask() > 0
    out[m] += rng.normal(0, 1.6, (m.sum(), 1)).astype(np.float32)
    out = np.clip(out, 0, 255)
    # fondu sur le bord du masque
    a = cv2.GaussianBlur(hw_mask().astype(np.float32) / 255, (9, 9), 0)[..., None]
    return (out * a + im * (1 - a)).astype(np.uint8)


if __name__ == '__main__':
    for name in sys.argv[1:]:
        im = cv2.imread(f'assets/presenter/{name}-median.png')
        cv2.imwrite(f'assets/presenter/{name}-clean.png', build(im))
        cv2.imwrite(f'assets/presenter/{name}-hwmask.png', hw_mask())
        print(name, 'ok')
