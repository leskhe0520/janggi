#!/usr/bin/env python3
"""장기판과 장기알 그림을 만든다 (높이맵 + 조명). 결과: art.json (webp data URI)
글꼴: Yuji Boku / Yuji Syuku / Gowun Batang (SIL OFL) 경로를 첫 인자로 준다."""
import base64, json, sys, pathlib, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
F = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(__file__).parent
rng = np.random.default_rng(7)

def noise(h, w, fy, fx, oct=4, seed=0):
    r = np.random.default_rng(seed); o = np.zeros((h, w), np.float32); a = 1; t = 0
    for i in range(oct):
        g = r.random((max(2, int(fy*2**i))+3, max(2, int(fx*2**i))+3)).astype(np.float32)
        o += a*cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC); t += a; a *= .5
    return o/t
def mix(a, b, t): t = t[..., None]; return a*(1-t)+b*t
def col(h): return np.array([int(h[i:i+2], 16)/255 for i in (1, 3, 5)], np.float32)**2.2
def wood(h, w, lo, mid, hi, scale, seed, warp=.5):
    """세로 결: 나이테 띠 + 가는 섬유 + 기공"""
    x = np.linspace(0, scale, w, dtype=np.float32)[None].repeat(h, 0)
    u = x + warp*(noise(h, w, 1.3, 2.2, 3, seed)-.5)*3
    ring = .5+.5*np.sin(u*6.283 + 2.2*noise(h, w, 1, scale*1.2, 2, seed+1)*6)
    ring = ring**1.7
    fib = noise(h, w, 5, w/5, 2, seed+2); pore = noise(h, w, h/60, w/2.2, 1, seed+3)
    c = mix(np.broadcast_to(col(mid), (h, w, 3)), np.broadcast_to(col(hi), (h, w, 3)), np.clip(noise(h, w, 2, 4, 3, seed+4)*1.5-.3, 0, 1))
    c = mix(c, np.broadcast_to(col(lo), (h, w, 3)), ring*.55)
    return c*(.86+.28*fib)[..., None]*(1-.22*np.clip((pore-.72)*5, 0, 1))[..., None]
def pearl(h, w, seed):
    """자개: 분홍-청록-은빛이 결을 따라 바뀐다"""
    t = noise(h, w, 14, 14, 3, seed)*9+noise(h, w, 60, 60, 2, seed+1)*4
    p = np.stack([.72+.28*np.cos(t+k) for k in (0, 2.0, 4.0)], -1)
    return np.clip((p*.55+p.mean(-1, keepdims=True)*.45)*.62+.24, 0, 1)**1.7
def shade(alb, H, spec, rough, light=(-.45, -.62, .64), amb=.42):
    gy, gx = np.gradient(H); n = np.dstack([-gx, -gy, np.ones_like(H)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    L = np.array(light, np.float32); L /= np.linalg.norm(L); d = np.clip(n@L, 0, 1)
    hv = L+np.array([0, 0, 1]); hv /= np.linalg.norm(hv); s = np.clip(n@hv, 0, 1)**(2/rough**2)
    # 위쪽 넓은 창에서 오는 부드러운 반사
    r = 2*n[..., 2:3]*n-np.array([0, 0, 1]); win = np.clip(-r[..., 1]*1.6-.25, 0, 1)*np.clip(1.2-abs(r[..., 0])*1.6, 0, 1)
    ao = np.clip(1-(cv2.GaussianBlur(H, (0, 0), 7)-H)*.06, .45, 1.08)
    k = L[2]
    return alb*((amb+(1.05-amb)*d/k)*ao)[..., None]+(spec*(s*.55+win*.35))[..., None] if np.ndim(spec) else alb*((amb+(1.05-amb)*d/k)*ao)[..., None]+spec*(s*.55+win*.35)[..., None]
def srgb(a): return (np.clip(a, 0, 1)**(1/2.2)*255+.5).astype(np.uint8)
def uri(im, q): 
    import io; b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, alpha_quality=90); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()

# ───────── 장기알 ─────────
SS, N = 3, 208; M = N*SS
yy, xx = np.mgrid[0:M, 0:M].astype(np.float32); cx = cy = M/2-4*SS
R = 82*SS                                             # 변까지의 거리
X, Y = xx-cx, yy-cy
octd = np.max([abs(X), abs(Y), (abs(X)+abs(Y))/2**.5], axis=0)
inside = R-cv2.GaussianBlur(octd, (0, 0), 3*SS)        # 모서리를 살짝 둥글린다
HAN = dict(R='車', C='包', N='馬', B='象', A='士', P='卒', K='楚', r='車', c='包', n='馬', b='象', a='士', p='兵', k='漢')
KOR = dict(R='차', C='포', N='마', B='상', A='사', P='졸', K='초', r='차', c='포', n='마', b='상', a='사', p='병', k='한')
def glyph(ch, font, size):
    f = ImageFont.truetype(str(F/font), int(size)); im = Image.new('L', (M, M)); d = ImageDraw.Draw(im); b = d.textbbox((0, 0), ch, font=f)
    d.text((cx-(b[0]+b[2])/2, cy-(b[1]+b[3])/2), ch, font=f, fill=255); return np.asarray(im, np.float32)/255
def piece(c, ch, skin, hangul):
    cho = c.isupper(); font = 'GowunBatang-Bold.ttf' if hangul else ('YujiBoku-Regular.ttf' if cho else 'YujiSyuku-Regular.ttf')
    g = glyph(ch, font, M*(.50 if hangul else .555))
    g = cv2.dilate(g, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5*SS//2|1,)*2)) if not hangul else cv2.dilate(g, np.ones((3, 3)))
    ring = np.clip(1.6*SS-abs(inside-15*SS), 0, SS)/SS
    cut = np.maximum(g, ring*.8)
    dt = cv2.distanceTransform((cut > .5).astype(np.uint8), cv2.DIST_L2, 5)
    groove = cv2.GaussianBlur(np.minimum(dt, 4*SS)*1.0, (0, 0), 1.1*SS)
    bev = np.clip(inside/(11*SS), 0, 1); H = 17*SS*(1-(1-bev)**2.4)+5*SS*(1-(X**2+Y**2)/(1.2*R)**2)
    H = cv2.GaussianBlur(H, (0, 0), 1.2*SS)-groove
    s = sum(map(ord, c))*13
    if skin == 'wood':
        alb = wood(M, M, '#c08a4a', '#eec88c', '#fbe6b8', 7, s, .35)
        ink = np.broadcast_to(col('#06523a' if cho else '#a00d12'), alb.shape); alb = mix(alb, ink, np.maximum(g*.97, ring*.72)); sp, ro, am = .3*(1-.75*g), .28, .5
    else:
        base = ('#0a4f3c', '#17755a', '#3da583') if cho else ('#6d0c10', '#a81a1c', '#d2473a')
        v = noise(M, M, 3, 3, 5, s); vein = np.clip(1-abs(noise(M, M, 4, 3, 4, s+5)-.5)*22, 0, 1)
        alb = mix(np.broadcast_to(col(base[0]), (M, M, 3)), np.broadcast_to(col(base[1]), (M, M, 3)), np.clip(v*2-.5, 0, 1)); alb = mix(alb, np.broadcast_to(col(base[2]), (M, M, 3)), vein*.45)
        gold = np.broadcast_to(col('#f4cf7a'), alb.shape); alb = mix(alb, gold, np.maximum(g, ring)); sp, ro, am = .8*(1-.35*g), .2, .5
    rgb = shade(alb, H, sp, ro, amb=am)
    a = np.clip(inside/SS+.5, 0, 1)
    sh = np.clip((R-np.max([abs(X-7*SS), abs(Y-11*SS), (abs(X-7*SS)+abs(Y-11*SS))/2**.5], axis=0))/SS+.5, 0, 1)
    sh = .55*cv2.GaussianBlur(sh, (0, 0), 6*SS)+.35*cv2.GaussianBlur(np.clip((R-np.max([abs(X-2*SS), abs(Y-4*SS), (abs(X-2*SS)+abs(Y-4*SS))/2**.5], axis=0))/SS+.5, 0, 1), (0, 0), 2*SS)
    A = a+(1-a)*np.clip(sh, 0, .85)
    small = lambda t: cv2.resize(t, (N, N), interpolation=cv2.INTER_AREA)
    pre = small(rgb*a[..., None]+col('#1c0a02')*((1-a)*np.clip(sh, 0, .85))[..., None]); A = small(A)
    return Image.fromarray(np.dstack([srgb(pre/np.maximum(A, 1e-3)[..., None]), (A*255).astype(np.uint8)]), 'RGBA')

# ───────── 장기판 (단위 960×1100, 1.5배) ─────────
K = 1.5; W, Hh = int(960*K), int(1100*K)
def lines(scale):
    im = Image.new('L', (W*2, Hh*2)); d = ImageDraw.Draw(im); q = lambda *p: [v*K*2 for v in p]; t = max(1, int(scale*K*2))
    for i in range(10): d.line(q(80, 80+100*i, 880, 80+100*i), 255, t)
    for i in range(9): d.line(q(80+100*i, 80, 80+100*i, 980), 255, t)
    for y in (80, 780): d.line(q(380, y, 580, y+200), 255, t); d.line(q(580, y, 380, y+200), 255, t)
    d.rectangle(q(80-scale*.7, 80-scale*.7, 880+scale*.7, 980+scale*.7), outline=255, width=int(t*1.9))
    for x, y in [(180, 280), (780, 280), (180, 780), (780, 780)]+[(80+200*i, y) for i in range(5) for y in (380, 680)]:
        for a in (-1, 1):
            for b in (-1, 1):
                if 80 <= x+a*9 <= 880: d.line(q(x+a*7, y+b*7, x+a*19, y+b*7), 255, t); d.line(q(x+a*7, y+b*7, x+a*7, y+b*19), 255, t)
    return cv2.resize(np.asarray(im, np.float32)/255, (W, Hh), interpolation=cv2.INTER_AREA)
def board(skin):
    y, x = np.mgrid[0:Hh, 0:W].astype(np.float32)/K
    top = 1060; edge = np.minimum.reduce([x, 960-x, y, top-y]); infield = np.minimum.reduce([x-34, 926-x, y-34, 1026-y])
    L = lines(2.6 if skin == 'wood' else 3)
    H = 9*(1-(1-np.clip(edge/9, 0, 1))**2)*K - 5*K*np.exp(-(infield/2.2)**2)
    if skin == 'wood':
        alb = wood(Hh, W, '#b9803a', '#dba258', '#efc27e', 26, 21, .5); fr = wood(Hh, W, '#2a0f07', '#6a2c14', '#93471f', 34, 91, .5)
        alb = mix(fr, alb, np.clip(infield*K+.5, 0, 1)); alb = mix(alb, np.broadcast_to(col('#2a1206'), alb.shape), L*.9)
        g = np.clip(1.4-abs(infield+9), 0, 1); alb = mix(alb, np.broadcast_to(col('#d9a441'), alb.shape), g*.9)
        rgb = shade(alb, cv2.GaussianBlur(H-L*1.3, (0, 0), .8), .05+.05*np.clip(-infield, 0, 1), .42, amb=.52)
        side = wood(Hh, W, '#1d0b04', '#43200f', '#5a2d16', 34, 91, .5)
    else:
        n = noise(Hh, W, 5, 5, 4, 3); alb = mix(np.broadcast_to(col('#1a0a0c'), (Hh, W, 3)), np.broadcast_to(col('#35151a'), (Hh, W, 3)), np.clip(n*1.6-.4, 0, 1))
        P = pearl(Hh, W, 40); xs, ys = np.minimum(x, 960-x), np.minimum(y, top-y)
        # 테두리: 거북등무늬 자개
        s = 11.5; a = xs/(s*3**.5); b = ys/(s*1.5); m = np.full((Hh, W), 1e9, np.float32)
        ds = []
        j0 = np.floor(b)
        for dj in (-1, 0, 1, 2):
            j = j0+dj; off = (j % 2)*.5; i0 = np.floor(a-off)
            for di in (0, 1): ds.append(np.hypot(xs-(i0+di+off)*s*3**.5, ys-j*s*1.5))
        ds = np.sort(np.stack(ds), 0); hexe = np.clip((1.5-(ds[1]-ds[0])/1.9)*1.2, 0, 1); dot = np.clip((3.0-ds[0])*1.2, 0, 1)
        band = np.clip(np.minimum(edge-8, -infield-7)*1.5, 0, 1)
        rim = np.maximum(np.clip(1.6-abs(infield+3), 0, 1), np.clip(1.4-abs(edge-7), 0, 1))
        inl = np.maximum.reduce([band*np.maximum(hexe*.9, dot), rim, L])
        alb = mix(alb, P, inl); rgb = shade(alb, cv2.GaussianBlur(H+inl*.5, (0, 0), .8), .035+.16*inl, .3, amb=.55)
        rgb += (.030*np.exp(-(((x-330)/420)**2+((y-250)/360)**2)))[..., None]*np.array([1, .72, .68])
        side = np.broadcast_to(col('#12070a'), (Hh, W, 3))*(.8+.4*n)[..., None]
    f = np.clip((y-top)/40, 0, 1); sd = side*(1.05-.75*f)[..., None]; rgb = np.where((y >= top)[..., None], sd, rgb)
    vig = 1-.16*(((x-480)/620)**2+((y-480)/680)**2) if skin == 'wood' else 1
    rgb = rgb*(vig[..., None] if skin == 'wood' else 1)
    r = 12; ax = np.minimum(x, 960-x); ay = np.minimum(y, 1100-y); al = np.where((ax < r) & (ay < r), np.clip((r-np.hypot(r-ax, r-ay))*K+.5, 0, 1), 1)
    return Image.fromarray(np.dstack([srgb(rgb), (al*255).astype(np.uint8)]), 'RGBA')

art = {}
for skin in ('wood', 'nacre'):
    b = board(skin); b.save(OUT/f'preview-{skin}.png'); art[skin] = {'board': uri(b, 84)}
    sheet = Image.new('RGBA', (N*7, N*4), (190, 140, 80, 255))
    for h, T in enumerate((HAN, KOR)):
        art[skin]['kor' if h else 'han'] = {}
        for i, (c, ch) in enumerate(T.items()):
            p = piece(c, ch, skin, h == 1); art[skin]['kor' if h else 'han'][c] = uri(p, 86); sheet.alpha_composite(p, (i % 7*N, (h*2+i//7)*N))
    sheet.save(OUT/f'preview-pieces-{skin}.png')
    print(skin, len(art[skin]['board'])//1024, sum(len(v) for t in ('han', 'kor') for v in art[skin][t].values())//1024, 'KB')
(OUT/'art.json').write_text(json.dumps(art))
