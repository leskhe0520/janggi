#!/usr/bin/env python3
"""web/ + engine/ + art/ -> docs/ (GitHub Pages로 바로 열리는 완성본)"""
import base64, gzip, hashlib, json, pathlib, shutil, subprocess
R = pathlib.Path(__file__).parent; D = R/'docs'; D.mkdir(exist_ok=True)
rd = lambda p: (R/p).read_text()
js = rd('engine/janggi-engine.js'); assert '</script' not in js
wasm = base64.b64encode(gzip.compress((R/'engine/janggi-engine.wasm').read_bytes(), 9, mtime=0)).decode()
app = rd('web/app.js').replace('/*TALK*/', rd('web/talk.js').replace('/*UI*/', rd('web/i18n/ui.js'))).replace('/*LIB*/', rd('web/kibo.js')).replace('/*STUDY*/', rd('web/lessons.js')+'\n'+rd('web/lessons2.js')+'\n'+rd('web/lessons3.js')+'\n'+rd('web/study.js')+'\n'+rd('web/home.js')+'\n'+rd('web/shell.js'))
page = rd('web/page.html').replace('<!--ENGINE-->', f'<script id="engine">{js}</script>\n<script id="wasm" type="text/plain">{wasm}</script>\n<script id="art" type="application/json">{rd("art/art.json")}</script>\n<script id="data" type="application/json">{rd("web/data.json")}</script>').replace('/*LANG*/', subprocess.run(['node', str(R/'tools/les.js')], capture_output=True, text=True, check=True).stdout.replace('<', '\\u003c')).replace('/*APP*/', app)
ASSETS = {'ui.woff2': 'font/woff2', 'ui-bold.woff2': 'font/woff2', 'head.woff2': 'font/woff2', 'head-ja.woff2': 'font/woff2', 'head-zh.woff2': 'font/woff2', 'hero.webp': 'image/webp'}
one = page.replace('<!--PWA-->', '').replace('<!--POLICY-->', '').replace('/*APP*/', '')  # 아티팩트용: 글꼴과 그림을 한 파일에 넣는다
for f, t in ASSETS.items():
    b = (R/'web/assets'/f).read_bytes(); (D/f).write_bytes(b); one = one.replace(f'url({f})', f'url(data:{t};base64,{base64.b64encode(b).decode()})').replace(f'src="{f}"', f'src="data:{t};base64,{base64.b64encode(b).decode()}"')
(R/'build').mkdir(exist_ok=True); (R/'build/index.html').write_text(one)
pages = page.replace('<!--POLICY-->', '<p><a href="privacy.html">개인정보 처리방침과 이용 안내 전문</a></p>').replace('<!--PWA-->', '<link rel="manifest" href="manifest.json"><link rel="apple-touch-icon" href="icon-192.png"><link rel="icon" href="icon-192.png"><meta name="theme-color" content="#471018">')
(D/'index.html').write_text(pages); shutil.copy(R/'web/privacy.html', D/'privacy.html')
shutil.copy(R/'engine/janggi-9991472750de.nnue', D/'janggi-net.bin')
v = hashlib.sha1(pages.encode()).hexdigest()[:10]
(D/'sw.js').write_text(rd('web/sw.js').replace('VERSION', v))
NAMES = {'ko': ('한국 장기', '장기', '컴퓨터와 두고, 강의로 배우고, 문제로 익히는 한국 장기'), 'en': ('Janggi: Korean Chess', 'Janggi', 'Play Korean chess against the computer, learn from lessons and practice with puzzles'), 'ja': ('韓国チャンギ', 'チャンギ', 'コンピューターと対局し、講座で学び、問題で身につける韓国将棋'), 'zh': ('韩国象棋', '韩国象棋', '与电脑对局，跟着课程学习，用习题巩固的韩国象棋')}
for l, (n, sh, d) in NAMES.items():  # 설치할 때의 앱 이름도 고른 언어를 따른다
    (D/('manifest.json' if l == 'ko' else f'manifest.{l}.json')).write_text(json.dumps(dict(id='./', name=n, short_name=sh, description=d, categories=['games'], start_url='./', scope='./', display='standalone', background_color='#471018', theme_color='#471018', lang='zh-Hans' if l == 'zh' else l, icons=[dict(src=f'icon-{s}.png', sizes=f'{s}x{s}', type='image/png', purpose=p) for s in (192, 512) for p in ('any', 'maskable')]), ensure_ascii=False))
print(len(page)//1024, 'KB', v)
