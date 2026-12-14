# key-screens.py — rend l'écran des plans générés transparent (la main reste devant)
# et mesure les 4 coins de chaque écran en coordonnées 1920×1080 -> assets/shots/screens.json
# Usage : python scripts/key-screens.py
import subprocess, json, numpy as np, cv2
W0, H0, W, H = 1344, 756, 1920, 1080
def read(path):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True)
    return np.frombuffer(p.stdout, np.uint8).reshape(-1, H0, W0, 3)
def navy(f):
    f = f.astype(int); r, g, b = f[..., 0], f[..., 1], f[..., 2]
    return (b > r + 22) & (b > g + 8) & (r < 75) & (b < 150) & (b > 35)
out = {}
import sys
ONLY = sys.argv[1:] or ['A', 'B', 'C', 'D']
prev = json.load(open('assets/shots/screens.json')) if len(sys.argv) > 1 else {}
out.update(prev)
for n, count in [(k, 2 if k == 'A' else 1) for k in ONLY]:
    fr = read(f'assets/shots/o{n}.mp4')
    m = (np.mean([navy(f) for f in fr[::6]], axis=0) > 0.5).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    if n == 'A': m[:, 970:984] = 0  # séparer les deux moniteurs (bord central)
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    cs = sorted(cs, key=cv2.contourArea, reverse=True)[:count]
    quads = []
    for c in cs:
        hull = cv2.convexHull(c)
        eps = 0.01 * cv2.arcLength(hull, True)
        ap = cv2.approxPolyDP(hull, eps, True)
        while len(ap) > 4: eps *= 1.3; ap = cv2.approxPolyDP(hull, eps, True)
        pts = ap.reshape(-1, 2).astype(float)
        s = pts.sum(1); d = pts[:, 0] - pts[:, 1]
        q = [pts[s.argmin()], pts[d.argmax()], pts[s.argmax()], pts[d.argmin()]]  # tl tr br bl
        quads.append([[round(float(x) * W / W0, 1), round(float(y) * H / H0, 1)] for x, y in q])
    quads.sort(key=lambda q: q[0][0])
    if n == 'A': quads[1] = [[1401, 322], [1766, 290], [1766, 607], [1401, 595]]  # écran droit : coin clair mal détecté, relevé à la main
    out['o' + n] = quads
    poly = np.zeros((H0, W0), np.uint8)
    for q in quads:
        cv2.fillPoly(poly, [np.array([[x * W0 / W, y * H0 / H] for x, y in q], np.int32)], 1)
    poly = cv2.dilate(poly, np.ones((5, 5), np.uint8))
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{W0}x{H0}', '-r', '24', '-i', '-',
                            '-vf', f'scale={W}:{H}:flags=lanczos', '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '20',
                            '-auto-alt-ref', '0', '-row-mt', '1', f'assets/shots/o{n}-key.webm'], stdin=subprocess.PIPE)
    for f in fr:
        fi = f.astype(int); r, g, b = fi[..., 0], fi[..., 1], fi[..., 2]
        skin = (r > b + 10) & (r > 40) & (r > g)
        a = np.where((poly == 1) & ~skin, 0, 255).astype(np.uint8)
        a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        a = cv2.GaussianBlur(a, (3, 3), 0)
        enc.stdin.write(np.dstack([f, a]).tobytes())
    enc.stdin.close(); enc.wait()
    print(n, quads)
json.dump(out, open('assets/shots/screens.json', 'w'), indent=1)
