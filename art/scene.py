#!/usr/bin/env python3
"""대표 그림: scene.c로 그린 장면을 색 보정해 hero.webp로 저장. 인자: 품질(spp)"""
import json, base64, io, subprocess, sys, numpy as np, cv2, random
from PIL import Image
subprocess.run("gcc -O3 -march=native -ffast-math -fopenmp scene.c -o /tmp/scene -lm", shell=True, check=True, stderr=subprocess.DEVNULL); spp = int(sys.argv[1]) if len(sys.argv) > 1 else 24; big = spp > 60
im = Image.open('preview-wood.png').convert('RGB'); (np.asarray(im, np.float32)/255)**2.2
((np.asarray(im, np.float32)/255)**2.2).tofile('/tmp/sc_board.raw')
A = json.load(open('art.json'))['wood']['han']; K = 'KRCNBAPkrcnbap'; o = []
for c in K:
    p = np.asarray(Image.open(io.BytesIO(base64.b64decode(A[c].split(',')[1]))).convert('RGBA'), np.float32)/255; p = p.copy(); p[..., :3] = p[..., :3]**2.2; o.append(p)
np.stack(o).astype(np.float32).tofile('/tmp/sc_pieces.raw')
S = dict(k=49, r=44, c=44, n=44, b=44, a=36, p=36); rnd = random.Random(4)
def lay(fen, extra=()):
    L = []
    for i, row in enumerate(fen.split('/')):
        f = 0
        for ch in row:
            if ch.isdigit(): f += int(ch); continue
            R = S[ch.lower()]; L.append((80+100*f+rnd.uniform(-3, 3), 80+100*i+rnd.uniform(-3, 3), 0, R, R*.78, rnd.uniform(-.05, .05), K.index(ch))); f += 1
    L += list(extra); open('/tmp/sc_list.txt', 'w').write('\n'.join(' '.join(map(str, x)) for x in L))
def shot(name, W, H, cam, sh, expo=1.0):
    subprocess.run(['/tmp/scene', str(W), str(H), str(spp), *map(str, cam), *map(str, sh), '/tmp/o.raw'], check=True)
    a = np.fromfile('/tmp/o.raw', np.float32).reshape(H, W, 3)
    if big: a = cv2.fastNlMeansDenoisingColored((np.clip(a/(1+a*.25), 0, 1)**(1/2.2)*255).astype(np.uint8), None, 4, 8, 5, 17).astype(np.float32)/255; a = a**2.2
    gl = cv2.GaussianBlur(np.maximum(a-.75, 0), (0, 0), W/90); a = a*expo+gl*.5; a = a*(2.51*a+.03)/(a*(2.43*a+.59)+.14)
    Image.fromarray((np.clip(a, 0, 1)**(1/2.2)*255+.5).astype(np.uint8)).save(name)
W, H = (1600, 900) if big else (800, 450)
lay('r1ba1ab1r/4k4/2n1c1nc1/p1p1p1p2/8p/9/1PP1PPP1P/1CN1C1N2/4K4/R1BA1AB1R', [(1120, 900, -95, 44, 34, .5, K.index('c')), (1190, 760, -95, 36, 28, -.3, K.index('p'))])
shot('hero.png', W, H, (1130, 1560, 400, 600, 800, 0, 1.45, 8), (-.15, .0), 1.25)
if big: Image.open('hero.png').convert('RGB').save('../web/assets/hero.webp', quality=86, method=6)
