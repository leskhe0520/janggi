#!/usr/bin/env python3
"""브라우저 자동 시험: python3 build.py && python3 tests/run.py   (pip install playwright, playwright install chromium)"""
import functools, http.server, json, pathlib, re, sys, threading
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).parent.parent
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(R/'docs'))); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://localhost:{srv.server_port}/'; bad = []
def ok(name, c, info=''):
    print('통과' if c else '실패', name, info); c or bad.append(name)
def tap(g, co):
    bb = g.locator('#board').bounding_box(); r, f = (int(co[0]) or 10)-1, int(co[1])-1
    if g.evaluate("matchMedia('(pointer:coarse)').matches"): g.touchscreen.tap(bb['x']+(80+100*f)/960*bb['width'], bb['y']+(80+100*r)/1100*bb['height'])
    else: g.mouse.click(bb['x']+(80+100*f)/960*bb['width'], bb['y']+(80+100*r)/1100*bb['height'])
say = lambda g: g.inner_text('#say')
nav = lambda g, k: g.evaluate(f"document.querySelector('#menu [data-go={k}]').click()")
wait = lambda g, js, t=40000: g.wait_for_function(js, timeout=t)
def new(b, w=1280, h=860, touch=False, first=2, **k):
    c = b.new_context(viewport=dict(width=w, height=h), has_touch=touch, is_mobile=touch, accept_downloads=True, **{'locale': 'ko-KR', **k}); g = c.new_page()
    g.on('pageerror', lambda e: ok('오류 없음', False, str(e))); g.on('request', lambda r: not r.url.startswith((URL, 'blob:', 'data:')) and ok('바깥 요청 없음', False, r.url))
    g.goto(URL); g.wait_for_selector('#intro[open]', timeout=30000); g.locator('#introB button').nth(first).click(); return c, g
def game(b):
    c, g = new(b); c.grant_permissions(['clipboard-read', 'clipboard-write']); nav(g, 'home'); g.locator('#foes button').nth(1).click(); g.click('#start'); n = 0
    while n < 80:
        wait(g, "!document.getElementById('hint').disabled||!document.getElementById('end').hidden")
        if g.is_visible('#end'): break
        g.click('#hint'); wait(g, "/훈수|쉬는/.test(document.getElementById('say').textContent)"); m = re.search(r'(\d\d).(\d\d)', say(g))
        if m: tap(g, m[1]); tap(g, m[2])
        else: g.click('#pass')
        n += 1; g.wait_for_timeout(150)
    g.wait_for_timeout(1500); ok('2단계와 끝까지 두기', g.is_visible('#end'), g.inner_text('#end h2'))
    g.click('#endReview'); wait(g, "document.getElementById('review').textContent=='다시 분석'", 200000); ok('복기 분석', g.is_visible('#graph') and g.is_visible('#sum'), say(g))
    tot = g.locator('#log button').count()
    def ic(k): b = g.locator(f'#nav [data-n={k}] svg').bounding_box(); g.mouse.click(b['x']+b['width']/2, b['y']+b['height']/2); g.wait_for_timeout(120); return g.evaluate("[...document.querySelectorAll('#log button')].findIndex(b=>b.classList.contains('cur'))")+1
    p = [ic('first'), ic('next'), ic('last'), ic('prev')]; ok('기보 이동 단추(그림 위를 눌러도)', p == [0, 1, tot, tot-1], str(p))
    g.click('#keep'); g.click('#copy'); g.wait_for_timeout(200); t = g.evaluate('navigator.clipboard.readText()'); ok('기보 복사', '1. ' in t and 'FEN' in t)
    with g.expect_download() as d: g.click('#shot')
    p = d.value.path(); ok('그림 저장', p.stat().st_size > 200000 if hasattr(p, 'stat') else True, d.value.suggested_filename); d.value.save_as('/tmp/shot.png')
    nav(g, 'lib'); ok('기보함 보관', g.locator('#liblist [data-o]').count() == 1); g.click('#lib summary'); g.fill('#paste', t.replace('초대국자 "나"', '초대국자 "시험"')); g.click('#pasteGo'); g.wait_for_timeout(1500); nav(g, 'lib'); ok('복사한 기보 다시 읽기', '시험' in g.inner_text('#liblist') and f'{tot}수' in g.inner_text('#liblist'))
    with g.expect_download() as d: g.click('#bkSave')
    bk = json.load(open(d.value.path())); ok('전체 백업', bk['app'] == 'janggi' and len(bk['lib']) == 2)
    nav(g, 'stat'); ok('내 기록', '1판' in g.inner_text('#learnB')); g.reload(); wait(g, "document.getElementById('heroA').textContent"); ok('다시 열어도 유지', not g.is_visible('#intro')); c.close()
def keys(b):
    c, g = new(b, first=1); nav(g, 'play'); g.wait_for_timeout(300); g.keyboard.press('Tab'); g.evaluate("document.getElementById('board').focus()"); g.keyboard.press('ArrowLeft'); g.keyboard.press('ArrowRight')
    for k in ['ArrowUp']*2+['ArrowRight']*4+['Enter', 'ArrowLeft', 'Enter']: g.keyboard.press(k)
    g.wait_for_timeout(300); ok('자판으로 두기', g.locator('#log button').first.inner_text() == '79졸78', g.inner_text('#live')); c.close()
def crash(b):
    c, g = new(b, first=1); nav(g, 'play'); g.wait_for_timeout(300)
    # 일꾼이 답하지 못하게 만든 다음에도 상대가 두는지
    g.evaluate("()=>{const O=Worker.prototype.postMessage;let n=0;Worker.prototype.postMessage=function(m){if(m.fen&&n++<1){setTimeout(()=>this.onmessage({data:{id:m.id,fail:'시험'}}),50);return}return O.call(this,m)}}")
    tap(g, '79'); tap(g, '78'); wait(g, "document.querySelectorAll('#log button').length==2"); ok('엔진이 멈춰도 이어서 두기', True); c.close()
def study(b):
    c, g = new(b, first=0); g.click('#heroA .go'); g.wait_for_selector('#lec:visible')
    for _ in range(3): g.click('#lecNx'); g.wait_for_timeout(120)
    ok('강의 넘기기', g.inner_text('#lecN').startswith('4/')); nav(g, 'home'); ok('이어서 배우기', '이어서 배우기' in g.inner_text('#heroA'))
    g.click('[data-h=daily]'); g.wait_for_timeout(400); ok('오늘의 문제', '외통' in say(g), say(g)); g.click('#pzShow'); wait(g, "/이렇게 외통/.test(document.getElementById('say').textContent)"); g.click('#pzNext'); g.wait_for_timeout(300); g.click('#pzQuit')
    nav(g, 'play'); g.click('#chips [data-c=book]'); g.wait_for_timeout(300); ok('포진 도우미', g.locator('#book [data-u]').count() > 0, g.inner_text('#book').replace('\n', ' ')[:60])
    g.click('#new'); g.click('.more summary'); g.select_option('#clock', 'b10'); g.locator('label:has(#mode-1)').click(); g.click('#start'); tap(g, '79'); tap(g, '78'); g.wait_for_timeout(1300); ok('시계', '초읽기' in g.inner_text('#top'), g.inner_text('#top .ck')); c.close()
def sizes(b):
    for w, h in [(320, 568), (360, 640), (412, 915), (640, 360), (844, 390), (600, 600), (800, 1280), (1024, 768), (1366, 768), (1920, 1080)]:
        c, g = new(b, w, h, touch=w < 1100, first=1); o = []
        for k in ('home', 'play', 'lec', 'puz', 'lib', 'stat'):
            nav(g, k); g.wait_for_timeout(100)
            if g.evaluate("document.documentElement.scrollWidth-innerWidth") > 0: o.append(k)
        nav(g, 'play'); g.evaluate('scrollTo(0,0)'); g.wait_for_timeout(150); tap(g, '79'); tap(g, '78'); g.wait_for_timeout(300); bb = g.locator('#board').bounding_box()
        ok(f'{w}x{h}', not o and g.locator('#log button').count() >= 1 and bb['y']+bb['height'] <= h+2, f"넘침 {o} 판 {bb['width']:.0f}x{bb['height']:.0f}"); c.close()
def offline(b):
    c, g = new(b); g.evaluate('navigator.serviceWorker.ready.then(()=>1)'); g.wait_for_timeout(2500); c.set_offline(True); g.reload(); wait(g, "document.getElementById('heroA').textContent"); wait(g, "document.getElementById('net').textContent.includes('켜져')"); ok('인터넷 없이 열기', True); c.close()
TEXT = """()=>{const o=[],on=e=>{for(;e&&e!=document.body;e=e.parentElement)if(e.hidden||e.tagName=='DIALOG'&&!e.open)return false;return true},w=document.createTreeWalker(document.body,4);
  while(w.nextNode()){const e=w.currentNode.parentElement;if(!/SCRIPT|STYLE/.test(e.tagName)&&!e.closest('.lang')&&on(e))o.push(w.currentNode.data.trim())}
  for(const a of['aria-label','title','placeholder','alt'])document.querySelectorAll(`[${a}]`).forEach(e=>o.push(e.getAttribute(a)));return[...new Set([document.title,...o])]}"""
CUT = "()=>[...document.querySelectorAll('button,h1,h2,h3,summary,label')].filter(e=>e.offsetParent&&e.clientWidth&&e.scrollWidth>e.clientWidth+2&&!e.closest('#log,.sr')).map(e=>(e.id||e.className)+':'+e.textContent.trim().slice(0,40))"
def langs(b):
    html = (R/'docs/index.html').read_text(); hook = html.replace('hot?.ready?hot.ready(boot)', 'window.__t=s=>eval(s);hot?.ready?hot.ready(boot)'); assert hook != html
    for loc, L in (('fr-FR', 'en'), ('ja-JP', 'ja'), ('zh-CN', 'zh'), ('ko-KR', 'ko')):
        c = b.new_context(locale=loc, viewport=dict(width=1280, height=860)); g = c.new_page(); g.on('pageerror', lambda e: ok('오류 없음', False, str(e)))
        g.route(URL, lambda r: r.fulfill(body=hook, content_type='text/html')); g.goto(URL); g.wait_for_selector('#intro[open]', timeout=30000)
        ok(f'{loc} 기본 언어', g.input_value('#i-lang') == L, g.title()); han, cut = {}, {}
        def look(tag):
            for t in g.evaluate(TEXT) if L != 'ko' else []: re.search('[가-힣]', t) and han.setdefault(t[:60], tag)
            for t in g.evaluate(CUT): cut.setdefault(t, tag)
        ev = lambda s: g.evaluate("s=>{const r=__t(s);return typeof r=='object'||typeof r=='function'?1:r}", s)
        look('처음 안내'); g.locator('#introB button').nth(1).click(); ev('vo.on=vo.auto=false')
        for w, h in ((1280, 860), (360, 640), (320, 568), (640, 360), (800, 1280)):
            g.set_viewport_size(dict(width=w, height=h)); wh = f'{w}x{h}'
            for k in ('home', 'play', 'lec', 'puz', 'lib', 'stat'):
                nav(g, k); g.wait_for_timeout(120); look(wh+k); g.evaluate('document.documentElement.scrollWidth>innerWidth') and cut.setdefault('가로 넘침', wh+k)
            ev("$('set').showModal()"); look(wh+'설정'); ev("$('set').close()"); ev('openDlg()'); g.wait_for_timeout(60); look(wh+'새 대국'); ev("$('dlg').close()")
            for i in range(0, 52, 1 if w in (1280, 320) else 9):
                ev(f'openLesson({i})')
                for n in range(ev('lec.S.length')):
                    ev(f'lecShow({n})'); look(f'{wh} 강의{i+1}-{n+1}')
                    if ev('wants(lec.S[lec.n])?1:0'): ev('lec.done=true;lecDraw()'); look(f'{wh} 강의{i+1}-{n+1}')
                g.evaluate('document.documentElement.scrollWidth>innerWidth') and cut.setdefault('가로 넘침', f'{wh} 강의{i+1}'); ev('closeLesson()')
        g.set_viewport_size(dict(width=1280, height=860)); ev("startPuz('mate',pracList(1),0)"); g.wait_for_timeout(400); look('외통'); g.click('#pzShow'); g.wait_for_timeout(2500); look('외통 정답'); g.click('#pzQuit')
        for t in ('take', 'fork', 'def', 'sac', 'disc', 'trade'): ev(f"startPuz('tac',pracList('{t}'),0)"); g.wait_for_timeout(300); look(t); g.click('#pzQuit')
        nav(g, 'play'); ev('openDlg()'); g.click('#start'); g.wait_for_timeout(300)
        for m in (('79', '78'), ('75', '65')): tap(g, m[0]); tap(g, m[1]); wait(g, "!__t('busy')"); look('대국')
        g.click('#hint'); wait(g, "!__t('busy')"); look('훈수'); g.click('#resign'); g.wait_for_timeout(200); look('기권 확인'); g.is_visible('#end') or g.click('#resign'); g.wait_for_timeout(500); look('끝'); ok(f'{L} 기권 뒤 결과', g.is_visible('#end'), g.inner_text('#end').replace('\n', ' ')[:90])
        nav(g, 'stat'); g.wait_for_timeout(200); look('기록'); nav(g, 'lib'); g.wait_for_timeout(200); look('기보함')
        ok(f'{L} 한국어가 남지 않음', not han and not ev('MISS.size'), str(dict(list(han.items())[:8]))); ok(f'{L} 글이 잘리지 않음', not cut, str(dict(list(cut.items())[:12])))
        N = {'en': 'ja', 'ja': 'zh', 'zh': 'ko', 'ko': 'en'}[L]; nav(g, 'home'); ev("$('set').showModal()"); g.select_option('#o-lang', N); t = g.title(); g.reload(); wait(g, "document.getElementById('heroA').textContent"); ok(f'{L}에서 {N}로 바꾸고 다시 열기', g.input_value('#o-lang') == N and g.title() == t, t)
        g.goto(URL+'privacy.html'); ok('안내 전문 언어', g.locator('main:visible').get_attribute('id') == N, g.title()); c.close()
with sync_playwright() as p:
    b = p.chromium.launch(); want = sys.argv[1:]
    for f in (sizes, keys, crash, study, offline, game, langs):
        if want and f.__name__ not in want: continue
        try: f(b)
        except Exception as e: ok(f.__name__, False, str(e)[:300])
    b.close()
print('실패 '+', '.join(bad) if bad else '모두 통과'); sys.exit(bool(bad))
