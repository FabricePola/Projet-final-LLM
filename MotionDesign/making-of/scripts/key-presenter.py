# key-presenter.py — plans où le personnage parle face caméra (assets/presenter/m*.mp4, HeyGen Avatar 6,
# lèvres synchronisées sur la narration de la scène). Rend les écrans transparents (la main reste devant),
# Les 4 coins de chaque écran (1920×1080) sont dans assets/shots/screens.json sous la clé du plan : relevés sur
# l'image médiane du plan (assets/presenter/m*-median.png ; la caméra est fixe, le personnage s'y efface),
# les deux moniteurs de pA séparés au cadre central. tous les plans partent de la même image fixe pA (bureau à deux écrans) : mêmes coins que m1.
# Usage : python scripts/key-presenter.py m1:2 m3:2 m5:2 m6a:2 m7:2   (nom:nombre d'écrans)
import subprocess, json, sys, numpy as np, cv2
W, H = 1920, 1080
def probe(path):
    o = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height',
                        '-of', 'csv=p=0', path], capture_output=True, text=True).stdout.strip().split(',')
    return int(o[0]), int(o[1])
def frames(path, fps=24):
    # lecture en flux, image par image (un plan de 15 s en 1080p ne tient pas en mémoire d'un bloc)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', path, '-vf', f'scale={W}:{H}:flags=lanczos,fps={fps}',
                          '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    while True:
        b = p.stdout.read(W * H * 3)
        if len(b) < W * H * 3: break
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3)
    p.wait()
def navy(f):
    f = f.astype(int); r, g, b = f[..., 0], f[..., 1], f[..., 2]
    return (b > r + 22) & (b > g + 8) & (r < 75) & (b < 150) & (b > 35)
out = json.load(open('assets/shots/screens.json'))
for arg in sys.argv[1:]:
    name, count = arg.split(':'); count = int(count)
    src = f'assets/presenter/{name}.mp4'
    quads = out[name]  # coins mesurés sur l'image médiane du plan (caméra fixe), voir l'en-tête
    poly = np.zeros((H, W), np.uint8)
    for q in quads: cv2.fillPoly(poly, [np.array(q, np.int32)], 1)
    poly = cv2.dilate(poly, np.ones((7, 7), np.uint8))
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{W}x{H}', '-r', '24', '-i', '-',
                            '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '22', '-auto-alt-ref', '0',
                            '-row-mt', '1', '-cpu-used', '4', f'assets/presenter/{name}-key.webm'], stdin=subprocess.PIPE)
    n = 0
    for f in frames(src):
        n += 1; fi = f.astype(int); r, g, b = fi[..., 0], fi[..., 1], fi[..., 2]
        skin = (r > b + 10) & (r > 40) & (r > g)
        a = np.where((poly == 1) & ~skin, 0, 255).astype(np.uint8)
        a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        a = cv2.GaussianBlur(a, (3, 3), 0)
        enc.stdin.write(np.dstack([f, a]).tobytes())
    enc.stdin.close(); enc.wait()
    print(name, n, 'images', quads)
json.dump(out, open('assets/shots/screens.json', 'w'), indent=1)
