#!/usr/bin/env python
"""Fait parler l'avatar : synchronisation labiale locale, sans génération IA.

Pour chaque plan de production.json portant « parole », les lèvres et la mâchoire de l'avatar sont
déplacées dans ses propres images Kling, d'après les sons de la narration (parole/phonemes.json) et les
repères suivis de sa bouche (parole/reperes.json). Les yeux, le nez, la coiffure, la barbe et le décor ne sont pas
redessinés. Sortie : assets/kling-parole/<plan>.mp4, 30 i/s, sans son.

Usage : python scripts/parole.py [id de plan ...]
"""
import json, re, subprocess, sys
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
J = lambda p: json.loads((ROOT / p).read_text(encoding="utf8"))
P, C = J("production.json"), J("clips.json")
SEG = J("assets/kling-normalises/index.json")
PISTES, MOTS = J("parole/reperes.json")["pistes"], J("parole/phonemes.json")["mots"]
OUT = ROOT / "assets/kling-parole"
OUT.mkdir(exist_ok=True)
FPS, W, H = P["fps"], C["sortie"]["largeur"], C["sortie"]["hauteur"]

# son -> (ouverture en fraction de la largeur de bouche, largeur relative)
VOY = {"a": (.26, 1.0), "an": (.24, .92), "E": (.19, 1.02), "e": (.13, 1.05), "i": (.085, 1.07), "O": (.20, .87),
       "o": (.14, .80), "u": (.09, .76), "y": (.085, .77), "2": (.14, .86), "in": (.20, 1.02), "on": (.15, .80)}
CON = {"p": (0, 1), "b": (0, 1), "m": (0, 1), "f": (.03, 1), "v": (.035, 1), "t": (.07, 1), "d": (.07, 1), "n": (.08, 1),
       "l": (.09, 1), "s": (.05, 1.04), "z": (.05, 1.04), "S": (.08, .84), "Z": (.08, .84), "k": (.10, 1), "g": (.10, 1),
       "R": (.11, 1), "J": (.08, 1), "j": (.08, 1.03), "w": (.07, .78)}
REPOS = (.0, 1.0)


def audio(nid):
    b = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ROOT / f"assets/audio/narration/{nid}.wav"), "-ac", "1", "-ar",
                        "16000", "-f", "s16le", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(b, np.int16).astype(np.float32) / 32768
    n = 160  # 10 ms
    e = np.sqrt(np.convolve(a * a, np.ones(480) / 480, "same"))[: len(a) // n * n : n]
    return 20 * np.log10(e + 1e-6)


def courbes():
    """Courbes à 200 Hz sur les 90 s : ouverture, largeur, et poids de parole (0 = bouche d'origine)."""
    hz = 200
    n = int(P["duree"] * hz) + 1
    t = np.arange(n) / hz
    cles, plages = [], []
    for ligne in P["narration"]:
        nid, t0 = ligne["id"], ligne["debut"]
        db = audio(nid)
        ref = np.percentile(db[db > -45], 80)
        words = [w for w in J(f"assets/audio/narration/{nid}.words.json") if re.search(r"\w", w["text"])]
        prec = None
        for w in words:
            m = re.sub(r"[^\w'-]", "", w["text"].lower().replace("’", "'"))
            s, e = w["start"], w["end"]
            # les bornes sont resserrées sur l'énergie réellement présente dans le mot
            k = np.arange(int(s * 100), min(int(e * 100) + 1, len(db)))
            ok = k[db[k] > ref - 24]
            if len(ok) > 4:
                s, e = ok[0] / 100, (ok[-1] + 1) / 100
            sons = MOTS[m].split()
            poids = [((1.0 if x in VOY else .6) * (1.25 if x in ("an", "on", "in") else 1)) for x in sons]
            if sons[-1] in VOY:
                poids[-1] *= 1.25
            poids = np.array(poids) / sum(poids) * (e - s)
            x = s
            if prec is not None and s - prec > .14:
                cles += [(t0 + prec + .06, *REPOS), (t0 + s - .05, *REPOS)]
            elif prec is None:
                cles.append((t0 + s - .10, *REPOS))
            if prec is None or s - prec > .55:
                plages.append([t0 + s, t0 + e])
            for son, d in zip(sons, poids):
                c = x + d / 2
                if son in VOY:
                    o, l = VOY[son]
                    niveau = np.max(db[int(x * 100): int((x + d) * 100) + 1], initial=-60)
                    o *= float(np.clip(1 + (niveau - ref) / 22, .62, 1.15))
                    cles.append((t0 + c, o, l))
                else:
                    o, l = CON[son]
                    if son in "pbm":  # lèvres réellement jointes pendant au moins une image
                        z = max(d * .3, .022)
                        cles += [(t0 + c - z, 0, l), (t0 + c + z, 0, l)]
                    else:
                        cles.append((t0 + c, o, l))
                x += d
            prec = e
            plages[-1][1] = t0 + e
        cles.append((t0 + prec + .12, *REPOS))
    cles.sort()
    K = np.array(cles)
    K[:, 0] -= .035  # les lèvres précèdent très légèrement le son

    def lisse(v, sigma):
        g = np.exp(-.5 * (np.arange(-60, 61) / hz / sigma) ** 2)
        return np.convolve(np.pad(v, 60, "edge"), g / g.sum(), "valid")

    o = lisse(np.interp(t, K[:, 0], K[:, 1]), .012)
    l = lisse(np.interp(t, K[:, 0], K[:, 2]), .035)
    p = np.zeros(n)
    for a, b in plages:
        p = np.maximum(p, np.clip(np.minimum((t - (a - .22)) / .16, ((b + .30) - t) / .18), 0, 1))
    p = p * p * (3 - 2 * p)
    return lambda T: tuple(float(np.interp(T, t, v)) for v in (o, l, p))


def lire(seg):
    f = ROOT / SEG[seg]["fichier"]
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.uint8).reshape(-1, H, W, 3)


def interp(d, f, defaut):
    if not d:
        return np.array(defaut, float)
    k = sorted(int(x) for x in d)
    v = np.array([np.atleast_1d(d[str(x)]) for x in k], float)
    return np.array([np.interp(f, k, v[:, i]) for i in range(v.shape[1])])


sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))


def parler(img, piste, f, ouv, larg, poids, ech, orig):
    """Image source + forme de bouche voulue -> image modifiée."""
    q = np.array(piste["reperes"][str(f)], float).reshape(6, 2)
    q = (q - orig + .5) * ech - .5
    G, D, Hh, Bb, M, N = q
    w = float(np.linalg.norm(D - G))
    ex = (D - G) / w
    ey = np.array([-ex[1], ex[0]])
    c = (G + D) / 2
    loc = lambda p: float(np.dot(p - c, ey) / w)
    if "levres" in piste:
        yh, yb = interp(piste["levres"], f, None)
    else:
        # tracé sur les repères : ramené au centre de la bouche
        hu = lambda p: 2 * float(np.dot(p - c, ex)) / w
        yh, yb = [loc(p) / max(.6, 1 - hu(p) ** 2) for p in (Hh, Bb)]
        yb = max(yb, yh + .008)
    menton, nez = loc(M), loc(N)
    prof = 0.
    if "profil" in piste:
        a, b = piste["profil"]
        prof = float(sm((f - a) / (b - a)))
    ub = interp(piste.get("bords"), f, [-1, 1])
    flou = float(interp(piste.get("flou"), f, [.011])[0])
    cible = ouv * (1 - .5 * prof)
    larg = 1 + (larg - 1) * (1 - prof)
    if prof > .5:  # de profil : ouverture ajoutée à celle du clip, sans fermer
        cible = (yb - yh) + cible * .8
    gap0 = yb - yh
    gap = gap0 + (cible - gap0) * poids
    k = 1 + (larg - 1) * poids
    leve = .16 * max(gap - gap0, 0) * 1.0

    R = 1.45 * w
    x0, y0 = [int(max(0, v)) for v in (c - [R, R * .95])]
    x1, y1 = int(min(W, c[0] + R)), int(min(H, c[1] + R * 1.15))
    if x1 - x0 < 8 or y1 - y0 < 8:
        return img
    X, Y = np.meshgrid(np.arange(x0, x1, dtype=np.float32), np.arange(y0, y1, dtype=np.float32))
    dx, dy = (X - c[0]) / w, (Y - c[1]) / w
    U, V = 2 * (dx * ex[0] + dy * ex[1]), dx * ey[0] + dy * ey[1]
    # largeur : resserrement / étirement local autour de la bouche
    zone = np.exp(-(U / 1.5) ** 4 - ((V - .05) / .42) ** 4)
    Us = U * (1 + (1 / k - 1) * zone)
    um, uh = (ub[0] + ub[1]) / 2, (ub[1] - ub[0]) / 2
    z = np.clip(1 - ((Us - um) / uh) ** 2, 0, 1)
    para = z
    g = z ** .62
    yH, yB = yh * para, yb * para
    # forme de l'ouverture : parabole (bouche d'origine) -> ovale (ouverte)
    mel = float(np.clip(gap / .12, 0, 1)) * poids
    forme = para * (1 - mel) + g * mel
    yH2 = yH - leve * forme
    yB2 = yH2 + np.maximum(gap, 0) * forme
    dl = yB2 - yB  # déplacement de la lèvre inférieure
    mach = .62 * float(yh - leve + gap - yb)  # la mâchoire suit
    hm = np.exp(-(np.abs(Us) / 1.22) ** 5)
    Vs = V.copy()
    for _ in range(7):
        a = sm((Vs - yB) / np.maximum(.62 * (menton - yB), .05))
        bas = 1 - sm((Vs - menton + .04) / .30)
        depl = (dl * (1 - a) + mach * hm * a) * bas
        Vs = Vs + .85 * ((V - depl) - Vs)
    haut = V < yH2
    Vh = V + leve * forme * sm((V - nez) / np.maximum(yH - nez, .05))
    ouvert = (V >= yH2) & (V <= yB2)
    Vi = yH + (V - yH2)
    # bouche déjà ouverte dans le clip (langue, dents du bas) : on prolonge son intérieur au lieu d'en peindre un
    etir = float(sm((gap0 - .075) / .03)) * (1 - prof) if piste.get("interieur") and gap > gap0 else 0.
    if etir > 0:
        Vi = Vi * (1 - etir) + (yH + (V - yH2) * np.maximum(yB - yH, 1e-4) / np.maximum(yB2 - yH2, 1e-4)) * etir
    if prof > 0:
        etire = yH + (V - yH2) * np.maximum(yB - yH, 1e-4) / np.maximum(yB2 - yH2, 1e-4)
        Vi = Vi * (1 - prof) + etire * prof
    Vh = np.minimum(Vh, yH + flou)

    def couche(v):
        mx = c[0] + w * (Us / 2 * ex[0] + v * ey[0])
        my = c[1] + w * (Us / 2 * ex[1] + v * ey[1])
        return cv2.remap(img, mx.astype(np.float32), my.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)

    # trois couches fondues sur une frontière douce (pas de bord crénelé) : dessus, intérieur, dessous
    e = max(flou, 1.6 / w)
    sor = couche(Vs)
    m_bas = sm((yB2 - V + e * .5) / e)
    sor += (couche(Vi) - sor) * m_bas[..., None]
    m_haut = sm((yH2 - V + e * .5) / e)
    sor += (couche(Vh) - sor) * m_haut[..., None]

    # intérieur de la bouche, seulement là où le clip n'en montre pas assez
    manque = float(gap - max(gap0 - .012, 0)) * (1 - prof) * (1 - etir)
    if manque > .004 and poids > 0:
        px, py = c + ex * w * .62 - ey * w * .30, c - ex * w * .62 - ey * w * .30
        peau = []
        for p in (px, py):
            a, b = int(p[0]), int(p[1])
            r = max(2, int(w * .05))
            s = img[max(0, b - r): b + r, max(0, a - r): a + r]
            if s.size:
                peau.append(np.median(s.reshape(-1, 3), 0))
        lum = float(np.clip(np.max([np.mean(x) for x in peau]) if peau else 85, 60, 135))
        fond = np.array([.16, .13, .24]) * lum
        langue = np.array([.42, .40, .85]) * lum
        email = np.minimum(np.array([2.0, 2.28, 2.45]) * lum, [205, 222, 232])
        prop = np.clip((V - yH2) / np.maximum(yB2 - yH2, 1e-4), 0, 1)
        inter = np.ones_like(sor) * fond
        if gap > .13:
            lz = np.exp(-((Us - um) / .52) ** 4) * sm((prop - .56) / .3) * sm((gap - .13) / .08)
            inter += (langue - inter) * (lz * .8)[..., None]
        prof_src = V - yH2  # distance sous la lèvre supérieure
        if gap0 < .045:  # bouche fermée dans le clip : dents du haut à dessiner
            hd = min(.085, gap * .55)
            dd = sm((hd * (.35 + .65 * z) - prof_src) / .018) * np.exp(-((Us - um) / .74) ** 6) * sm((gap - .035) / .05)
            ombre = .62 + .38 * sm(prof_src / .04)
            inter += (email * ombre[..., None] - inter) * (dd * .9)[..., None]
            a_src = np.zeros_like(V)
        else:  # dents du clip conservées, puis obscurité
            a_src = 1 - sm((prof_src - (yB - yH) + .018) / .02)
        a_bord = sm((V - yH2 + flou * .6) / (flou * 1.6)) * sm((yB2 - V + flou * .6) / (flou * 1.6)) * (forme > .02)
        al = a_bord * (1 - a_src) * np.clip(manque / .03, 0, 1)
        # ombre portée de la lèvre supérieure
        sor += (inter - sor) * al[..., None]
    # raccord progressif aux bords de la zone
    bord = np.minimum(np.minimum(X - x0, x1 - 1 - X), np.minimum(Y - y0, y1 - 1 - Y)) / (w * .12)
    if x0 == 0: bord = np.maximum(bord, (X < w * .3) * 1.)
    if y0 == 0: bord = np.maximum(bord, (Y < w * .3) * 1.)
    al = sm(bord)[..., None]
    res = img.copy()
    res[y0:y1, x0:x1] = np.clip(img[y0:y1, x0:x1] * (1 - al) + sor * al + .5, 0, 255).astype(np.uint8)
    return res


def images_source(plan, n, total):
    """Numéro d'image source (dans le segment) pour chaque image de sortie."""
    if "rythme" not in plan:
        return [min(total - 1, int((plan["in"] + i / FPS * plan["vitesse"]) * 24 + 1e-6)) for i in range(n)]
    k = np.array(plan["rythme"], float)
    f, r = 0., []
    for _ in range(n):
        r.append(min(total - 1, int(f)))
        f += 24 / FPS * float(np.interp(f, k[:, 0], k[:, 1]))
    if "-v" in sys.argv: print(f"   rythme {plan['id']} : dernière image {f:.1f} / {total}")
    return r


def main():
    quoi = set(sys.argv[1:])
    bouche = courbes()
    for s in P["scenes"]:
        for plan in s["plans"]:
            if "parole" not in plan or (quoi and plan["id"] not in quoi):
                continue
            seg = C["segments"][plan["seg"]]
            g = SEG[plan["seg"]]
            zw, zh, zx, zy = map(int, re.match(r"(\d+)x(\d+)\+(\d+)\+(\d+)", g["zone_px"]).groups())
            depart = round(seg["bornes"][0] * 24)
            noms = [plan["parole"]] + [x for x in PISTES if x == plan["parole"] + "b"]
            F = lire(plan["seg"])
            n = round((plan["fin"] - plan["debut"]) * FPS)
            src = images_source(plan, n, len(F))
            out = OUT / f"{plan['id']}.mp4"
            enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                                    "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-g", "15", "-bf", "0",
                                    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", str(out)], stdin=subprocess.PIPE)
            parle = 0
            for i, fi in enumerate(src):
                o, l, p = bouche(plan["debut"] + i / FPS)
                im, fs = F[fi], fi + depart
                piste = next((PISTES[x] for x in noms if str(fs) in PISTES[x]["reperes"]), None)
                if p > .002 and piste:
                    im = parler(im, piste, fs, o, l, p, W / zw, np.array([zx, zy], float))
                    parle += p > .5
                enc.stdin.write(im.tobytes())
            enc.stdin.close()
            if enc.wait():
                raise SystemExit("encodage en échec : " + plan["id"])
            fiche = {"fichier": f"assets/kling-parole/{plan['id']}.mp4", "source": g["source"], "images": n, "fps": FPS, "duree": round(n / FPS, 3),
                                 "secondes_parlees": round(parle / FPS, 2)}
            (OUT / f"{plan['id']}.json").write_text(json.dumps(fiche, ensure_ascii=False), encoding="utf8")
            print(plan["id"], fiche["duree"], "s dont", fiche["secondes_parlees"], "s parlées", flush=True)
    index = {f.stem: json.loads(f.read_text(encoding="utf8")) for f in sorted(OUT.glob("p*.json"))}
    (OUT / "index.json").write_text(json.dumps(index, indent=1, ensure_ascii=False), encoding="utf8")


if __name__ == "__main__":
    main()
