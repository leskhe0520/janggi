#!/usr/bin/env python3
"""제목 글꼴에서 화면에 나오는 글자만 남긴다. 글을 고친 뒤 다시 돌린다.
인자: GowunBatang-Bold.ttf NotoSerifJP-Bold.ttf NotoSerifSC-Bold.ttf 경로 (모두 SIL OFL 1.1)"""
import glob, json, pathlib, subprocess, sys
R = pathlib.Path(__file__).parent.parent; A = set(map(chr, range(32, 127))) | set('–—…“”‘’·×①②③')
rd = lambda *g: ''.join(open(f).read() for x in g for f in glob.glob(str(R/x)))
ui = lambda i: ''.join(json.loads(subprocess.run(['node', '-e', f"eval(require('fs').readFileSync('{R}/web/i18n/ui.js','utf8').replace(/^const UI/m,'var UI'));console.log(JSON.stringify(Object.values(UI).map(v=>String(v[{i}]))))"], capture_output=True, text=True, check=True).stdout))
for name, src, t in (('head', sys.argv[1], rd('web/*.js', 'web/page.html', 'web/i18n/lessons.en.txt')+ui(0)), ('head-ja', sys.argv[2], rd('web/i18n/lessons.ja.txt', 'web/talk.js')+ui(1)), ('head-zh', sys.argv[3], rd('web/i18n/lessons.zh.txt', 'web/talk.js')+ui(2))):
    if name != 'head': t = ''.join(c for c in t if not '가' <= c <= '힣')
    (p := pathlib.Path('/tmp/chars.txt')).write_text(''.join(sorted(set(t) | A)))
    subprocess.run(['pyftsubset', src, f'--text-file={p}', '--flavor=woff2', '--layout-features=*', f'--output-file={R}/web/assets/{name}.woff2'], check=True)
