# clean-plate-v5.py — décor du bureau SANS moniteurs, clavier, souris, sous-main ni casque (V5), sur l'image médiane
# d'un plan parlant (caméra fixe). Remplace clean-plate.py (V4), dont le mur gardait des raccords visibles.
# Mur : lattes verticales (profil relevé au-dessus et au-dessous du trou) × lumière lissée (membrane) ; la lueur du bas
# suit le bord arrière du bureau. Bureau : lumière interpolée dans le plan redressé du plateau + veinage relevé à droite.
# Restent sur la table : la tasse et le carnet.
# Usage : python scripts/clean-plate-v5.py m1  -> assets/presenter/<plan>-v5plate.png, <plan>-v5mask.png
import sys, cv2, numpy as np

W, H = 1920, 1080
X = np.arange(W, dtype=np.float32)
# bords du plateau relevés sur l'image médiane (arrière = pied du mur, avant = arête supérieure)
YB = np.interp(X, [0, 1020, 1190, 1290, 1350, 1480, 1590, 1730, 1885, 1920], [576, 651, 661, 671, 676, 685, 691.5, 705, 715, 717]).astype(np.float32)
YB = np.polyval(np.polyfit(X[1030:1900], YB[1030:1900], 2), X).astype(np.float32)
YF = np.interp(X, [0, 900, 1070, 1350, 1830, 1920], [600, 698, 715, 748, 799, 808]).astype(np.float32)

SCREENS = [[(1030, 341), (1404, 319), (1404, 609), (1030, 602)], [(1398, 316), (1791, 281), (1791, 640), (1398, 616)]]  # bas : + ombre sous la dalle
NECKS = [(1187, 1292), (1576, 1672)]
BASES = [[(1126, 664), (1320, 664), (1326, 670), (1262, 684), (1130, 676)], [(1474, 692), (1600, 686), (1724, 698), (1724, 708), (1612, 717), (1482, 704)]]
MAT = [(926, 691), (1014, 681), (1080, 671), (1200, 678), (1334, 690), (1372, 686), (1402, 694), (1424, 704), (1500, 709), (1566, 712),
       (1566, 720), (1484, 730), (1402, 743), (1370, 742), (1180, 722), (1030, 705)]
HEADSET_BASE = [(1781, 714), (1920, 706), (1920, 762), (1850, 758), (1781, 748)]
NOTEBOOK = [(1467, 737), (1482, 727), (1604, 714), (1640, 715), (1726, 722), (1726, 740), (1602, 755), (1478, 745)]
MUG = [(932, 608), (1014, 608), (1014, 681), (960, 683), (932, 676)]
HS_X, HS_Y = 1784, 396  # casque et ombre portée derrière lui : tout le mur à droite de x, sous y


def poly(*ps):
    m = np.zeros((H, W), np.uint8)
    for p in ps: cv2.fillPoly(m, [np.array(p, np.int32)], 255)
    return m


def masks():
    yy = np.arange(H, dtype=np.float32)[:, None]
    above = yy < YB[None, :] - 1
    wall = poly(*SCREENS)
    wall = cv2.dilate(wall, np.ones((15, 15), np.uint8))
    neck = np.zeros((H, W), np.uint8)
    for a, b in NECKS: neck[585:720, a:b] = 255
    hs = np.zeros((H, W), np.uint8); hs[HS_Y:760, HS_X:] = 255
    hs[702:760, HS_X:1880] = 0  # bande de mur éclairée, visible sous les coques du casque
    base = cv2.dilate(poly(*BASES), np.ones((9, 9), np.uint8))  # dessus des socles, devant le pied du mur
    wall = np.where(above, np.maximum.reduce([wall, neck, hs, base]), 0).astype(np.uint8)
    keep = poly(NOTEBOOK, MUG)
    desk = cv2.dilate(poly(*BASES, MAT, HEADSET_BASE), np.ones((9, 9), np.uint8))
    for a, b in NECKS: desk[640:700, a:b] = 255
    desk[700:730, 1880:] = 255
    desk = np.where(above | (keep > 0), 0, desk).astype(np.uint8)
    return wall, desk


def hw_mask():
    w, d = masks()
    return np.maximum(w, d)


def membrane(f, hole, wx=1.0, wy=1.0, it=1500):
    """Interpole f (h,w,c) dans hole (bool) : Laplace, bords libres. Pyramide puis relaxation."""
    h, w = hole.shape
    if min(h, w) > 12 and hole.any():
        k = (~hole).astype(np.float32)
        s = (max(w // 2, 1), max(h // 2, 1))
        kd = cv2.resize(k, s, interpolation=cv2.INTER_AREA)
        fd = cv2.resize(f * k[..., None], s, interpolation=cv2.INTER_AREA)
        fd = fd / np.maximum(kd, 1e-6)[..., None]
        fd = membrane(np.where((kd > 0)[..., None], fd, 0).astype(np.float32), kd <= 0, wx, wy, it)
        f = np.where(hole[..., None], cv2.resize(fd, (w, h), interpolation=cv2.INTER_LINEAR), f).astype(np.float32)
    n = min(it, 400) if min(h, w) > 60 else it
    M = hole[..., None]
    for _ in range(n):
        p = np.pad(f, ((1, 1), (1, 1), (0, 0)), mode='edge')
        g = (wx * (p[1:-1, :-2] + p[1:-1, 2:]) + wy * (p[:-2, 1:-1] + p[2:, 1:-1])) / (2 * (wx + wy))
        f = np.where(M, g, f)
    return f


def nblur(f, ok, s):
    """Flou gaussien normalisé, ne lit que les pixels ok."""
    k = ok.astype(np.float32)
    n = cv2.GaussianBlur(f * k[..., None], (0, 0), s); d = cv2.GaussianBlur(k, (0, 0), s)
    return n / np.maximum(d, 1e-4)[..., None]


def hp(p, w=61):
    """Profil de lattes : écart au niveau local (en log)."""
    q = np.pad(p, ((w, w), (0, 0)), mode='reflect')
    k = cv2.GaussianBlur(q, (1, 0x7f), 22)[w:-w] if False else np.stack([np.convolve(q[:, c], np.hanning(w) / np.hanning(w).sum(), 'same') for c in range(3)], 1)[w:-w]
    return p - k


def build(im):
    L = np.log(im.astype(np.float32) + 4)
    wall, desk = masks()
    hole = wall > 0
    x0, x1, y0, y1 = 985, W, 225, 730
    # profil des lattes : haut (juste au-dessus du trou) et bas (juste au-dessus de la lueur)
    top = np.zeros((W, 3), np.float32); bot = np.zeros((W, 3), np.float32); okb = np.zeros(W, bool)
    JUMP = L[240:268, 1794:1830].mean((0, 1)) - L[345:392, 1794:1830].mean((0, 1))
    for x in range(x0, x1):
        col = np.where(hole[:, x])[0]
        yt = col.min() if len(col) else 330
        top[x] = L[yt - 32:yt - 4, x].mean(0) if x < 1793 else L[345:392, x].mean(0) + JUMP
        b0, b1 = int(YB[x]) - 42, int(YB[x]) - 14
        bot[x] = L[b0:b1, x].mean(0); okb[x] = not hole[b0:b1, x].any()
    ST = hp(top[x0:x1]); SB = hp(np.where(okb[:, None], bot, top)[x0:x1])
    okb = okb[x0:x1]; okb = cv2.erode(okb.astype(np.uint8)[None], np.ones((1, 41), np.uint8))[0] > 0
    g = (ST[okb] * SB[okb]).sum() / (ST[okb] ** 2).sum()
    wgt = cv2.blur(okb.astype(np.float32)[None], (25, 1))[0][:, None] * okb[:, None]
    SB = SB * wgt + ST * g * (1 - wgt)
    yy = np.arange(y0, y1, dtype=np.float32)[:, None]
    t = np.clip((yy - 330) / (YB[None, x0:x1] - 30 - 330), 0, 1)[..., None]
    Sl = ST[None] * (1 - t) + SB[None] * t
    I = L[y0:y1, x0:x1] - Sl
    hl = hole[y0:y1, x0:x1]
    up = (yy < YB[None, x0:x1] - 2)
    # 1) lueur du bas : domaine redressé (x, distance au bord arrière) ; pieds et casque interpolés à distance égale
    D = 78
    mx = np.repeat(np.arange(x1 - x0, dtype=np.float32)[None], D, 0)
    my = (YB[None, x0:x1] - y0) - np.arange(D, dtype=np.float32)[:, None] - 2
    G = cv2.remap(I, mx, my, cv2.INTER_LINEAR); GH = cv2.remap(hl.astype(np.float32), mx, my, cv2.INTER_LINEAR) > 0.01
    GH = cv2.dilate(GH.astype(np.uint8), np.ones((3, 5), np.uint8)) > 0
    Gs = np.where(GH[..., None], 0, nblur(G, ~GH, 5) * 0 + cv2.blur(G, (1, 1)))
    # lissage le long de x seulement (garde le dégradé vertical de la lueur)
    k = (~GH).astype(np.float32); n = cv2.GaussianBlur(G * k[..., None], (81, 1), 16); d = cv2.GaussianBlur(k, (81, 1), 16)
    Gs = n / np.maximum(d, 1e-4)[..., None]
    Gf = membrane(np.where(GH[..., None], 0, Gs).astype(np.float32), GH, 1.0, 0.004)
    rows = (YB[None, x0:x1] - y0) - 2 - (yy - y0)
    inv = cv2.remap(Gf, np.repeat(np.arange(x1 - x0, dtype=np.float32)[None], y1 - y0, 0), rows.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    glow = (rows >= -2) & (rows < D - 30)
    I1 = np.where((hl & glow)[..., None], inv, I)
    # 2) reste du mur : membrane entre le haut et la lueur
    h2 = hl & ~glow
    okw = up & ~(cv2.dilate(hl.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0) | (hl & glow)
    Is = np.where(h2[..., None], 0, nblur(I1, okw, 4))
    I2 = membrane(np.where((up & ~h2)[..., None], Is, np.where(h2[..., None], 0, I1)).astype(np.float32), h2 | ~up, 1.0, 1.0)
    I3 = np.where(h2[..., None], I2, I1)
    # raccord doux à la jonction lueur / membrane
    sm = cv2.GaussianBlur(I3, (0, 0), 5); band = np.clip(1 - np.abs(rows - (D - 30)) / 14, 0, 1)[..., None]
    I3 = np.where(hl[..., None], I3 * (1 - band) + sm * band, I3)
    rng = np.random.default_rng(5)
    grain = cv2.GaussianBlur(rng.normal(0, 1, (y1 - y0, x1 - x0)).astype(np.float32), (3, 61), 0.8, sigmaY=14)
    grain = grain / grain.std() * 0.012
    out = L.copy()
    out[y0:y1, x0:x1] = np.where(hl[..., None], I3 + Sl + grain[..., None], L[y0:y1, x0:x1])
    # raccords : l'écart restant au bord du trou est diffusé vers l'intérieur (amorti sur ~80 px)
    F = out[y0:y1, x0:x1]; vis0 = up & ~hl & (yy < YB[None, x0:x1] - 3)
    ring = (cv2.dilate(hl.astype(np.uint8), np.ones((3, 1), np.uint8)) > 0) & vis0 & (rows > 16)  # bords haut et bas seulement
    for a, b in NECKS: ring[:, a - 8 - x0:b + 8 - x0] &= (yy < 560)
    mis = np.where(ring[..., None], nblur(F, vis0, 1.6) - nblur(F, hl & up, 1.6), 0).astype(np.float32)
    C = membrane(mis, ~ring, 1.0, 1.0, 600)
    dist = cv2.distanceTransform((~ring).astype(np.uint8), cv2.DIST_L2, 5)
    out[y0:y1, x0:x1] = np.where(hl[..., None], F + C * np.exp(-dist / 80)[..., None], F)
    wallimg = np.clip(np.exp(out) - 4, 0, 255)
    vis = np.zeros((H, W), bool); vis[:, 1300:1790] = True
    vis &= (np.arange(H)[:, None] > YB[None] - 60) & (np.arange(H)[:, None] < YB[None] - 3) & (cv2.dilate(wall, np.ones((9, 9), np.uint8)) == 0)
    lum = lambda p: p @ np.array([.114, .587, .299], np.float32)
    ref = im[vis].astype(np.float32); lr = lum(ref); bins = np.arange(10, 250, 8)
    cen = [b for b in bins if ((lr >= b) & (lr < b + 8)).sum() > 40]
    lut = np.array([ref[(lr >= b) & (lr < b + 8)].mean(0) for b in cen]); cx = np.array(cen) + 4.0
    reg = np.zeros((H, W), bool); reg[HS_Y:, 1760:] = True; reg &= hole
    px = wallimg[reg]; l = np.clip(lum(px), cx[0], cx[-1])
    col = np.stack([np.interp(l, cx, lut[:, c]) for c in range(3)], 1)
    ry, rx = np.where(reg)
    mixw = (np.clip((rx - 1760) / 40, 0, 1) * np.clip((ry - (YB[rx] - 95)) / 60, 0, 1))[:, None] * 0.85
    wallimg[reg] = px * (1 - mixw) + col * mixw
    for x in range(x0, W):  # prolonge le mur de 4 px sous le bord pour le passage au plateau
        b = int(YB[x]) - 2; wallimg[b:b + 6, x] = wallimg[b - 2:b, x].mean(0)

    # 3) plateau : plan redressé (x, v), v = 0 au mur, 1 à l'arête avant
    N = 120; u0, u1 = 880, W
    v = (np.arange(N, dtype=np.float32)[:, None] + 0.5) / N
    mx = np.repeat(np.arange(u0, u1, dtype=np.float32)[None], N, 0)
    my = YB[None, u0:u1] + v * (YF - YB)[None, u0:u1]
    keep = cv2.dilate(poly(NOTEBOOK, MUG), np.ones((7, 7), np.uint8))
    shadow = cv2.dilate(poly([(1600, 735), (1780, 738), (1700, 752), (1600, 760)]), np.ones((3, 3), np.uint8))
    pot = poly([(880, 560), (935, 560), (960, 690), (880, 662)])
    R = cv2.remap(L, mx, my, cv2.INTER_LINEAR)
    dm = cv2.dilate(desk, np.ones((5, 5), np.uint8))
    RH = cv2.remap(np.maximum.reduce([dm, keep, shadow, pot]).astype(np.float32), mx, my, cv2.INTER_LINEAR) > 3
    RH[:3] |= cv2.remap(wall.astype(np.float32), mx[:3], my[:3] - 4, cv2.INTER_LINEAR) > 3
    k = (~RH).astype(np.float32); n = cv2.GaussianBlur(R * k[..., None], (41, 5), 9, sigmaY=1.2); d = cv2.GaussianBlur(k, (41, 5), 9, sigmaY=1.2)
    Rs = n / np.maximum(d, 1e-4)[..., None]
    Rf = membrane(np.where(RH[..., None], 0, Rs).astype(np.float32), RH, 1.0, 0.12)
    # veinage : fibres le long de x, amplitude du bois visible à droite du carnet
    gr = rng.normal(0, 1, (N, u1 - u0)).astype(np.float32)
    gr = cv2.GaussianBlur(gr, (0, 0), sigmaX=45, sigmaY=1.3); gr2 = cv2.GaussianBlur(rng.normal(0, 1, (N, u1 - u0)).astype(np.float32), (0, 0), sigmaX=14, sigmaY=0.8)
    gr = gr / gr.std() * 0.02 + gr2 / gr2.std() * 0.01
    Rf = Rf + gr[..., None]
    yy = np.arange(H, dtype=np.float32)[:, None]
    vv = ((yy - YB[None]) / (YF - YB)[None]) * N - 0.5
    back = cv2.remap(Rf, np.repeat((X - u0)[None], H, 0).astype(np.float32), vv.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    deskimg = np.exp(back) - 4
    nb = np.zeros((H, W), np.uint8)
    for p in (NOTEBOOK, MUG): cv2.fillPoly(nb, [np.array(p, np.int32) * 16], 255, cv2.LINE_AA, 4)
    nb = cv2.GaussianBlur(nb.astype(np.float32) / 255, (3, 3), 0)
    a = cv2.GaussianBlur(((desk > 0) | hole).astype(np.float32), (7, 7), 0) * (1 - nb)
    e = np.clip(yy - YB[None] + 0.8, 0, 1)[..., None]  # bord arrière : passage mur / plateau sur 1 px
    # ombre fine du plateau contre le mur, comme sur les parties visibles
    fill = wallimg * (1 - e) + deskimg * e
    res = im * (1 - a[..., None]) + fill * a[..., None]
    return np.clip(res, 0, 255)


if __name__ == '__main__':
    for name in sys.argv[1:]:
        im = cv2.imread(f'assets/presenter/{name}-median.png')
        cv2.imwrite(f'assets/presenter/{name}-v5plate.png', build(im).astype(np.uint8))
        cv2.imwrite(f'assets/presenter/{name}-v5mask.png', hw_mask())
        print(name, 'ok')
