// ───────── 화면 이동: 홈, 대국, 배우기, 문제, 기보함, 내 기록 ─────────
let pg='home';const PG={home:'home',play:'pgPlay',learn:'learn',lib:'lib'};
const icon=k=>`<svg class="i" aria-hidden="true"><use href="#i-${k}"/></svg>`;
function paint(){for(const k in PG)$(PG[k]).hidden=k!=pg;document.body.dataset.pg=pg;const on=pg=='learn'?(tab=='drill'?'puz':tab):pg;document.querySelectorAll('#menu button').forEach(b=>{const y=b.dataset.go==on;b.classList.toggle('on',y);y?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')})}
// quiet: 곧바로 다른 판을 여는 중이라 두던 판을 깨우지 않는다
function go(k,quiet,back){if(k!='play'){if(lec)closeLesson();if(ed)closeEd();if(line&&!line.lec){endLine();draw()}closeTip()}
  const was=pg,wt=tab;pg=k;paint();if(!back&&!window.claude&&(was!=k||k=='learn'))try{history.pushState({pg:k,tab},'')}catch{}
  if(was!=k)scrollTo(0,0);if(k=='play'&&G){draw();if(!quiet&&!busy&&!lec&&!ed&&!coach&&!puz()){if(!ended&&G.mode!='view')next();else look()}}}
addEventListener('popstate',e=>{const d=document.querySelector('dialog[open]');if(d){d.close();try{history.pushState({pg,tab},'')}catch{}return}const s=e.state||{pg:'home'};if(!G)return;if(s.pg=='learn')tab=s.tab;({home:drawHome,learn:drawLearn,lib:drawLib,play(){}})[s.pg]();go(s.pg,false,true)});
// 예전의 창을 화면으로 바꾼 것. 쓰는 쪽 코드는 창일 때와 같다.
for(const k of['learn','lib']){const el=$(k);el.showModal=()=>go(k);el.close=()=>go('play',true);Object.defineProperty(el,'open',{get:()=>pg==k})}
const openLib=()=>{libMsg='';drawLib();go('lib')};
document.addEventListener('click',e=>{const k=e.target.closest('[data-go]')?.dataset.go;if(!k)return;if(k=='set')return openSet();if(!G)return;k=='home'?openHome():k=='play'?go('play'):k=='lib'?openLib():openLearn(k)});
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target!=d||d.id=='intro')return;const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()}));

// ───────── 상대 열 명: 약한 기물부터 궁까지 ─────────
const FOE=[null,['P','둘 중 한 번은 아무 수나 둡니다. 규칙을 막 익혔을 때 좋습니다.'],['p','다섯 번에 한 번은 아무 수나 둡니다. 바로 잡을 수 있는 기물은 잡으려 합니다.'],['A','세 수 앞을 보지만 좋은 수를 자주 놓칩니다.'],['B','세 수 앞을 봅니다. 놓치는 수가 줄었습니다.'],['n','네 수 앞을 봅니다. 양수걸이를 조심하세요.'],['C','다섯 수 앞을 봅니다. 가끔 두 번째로 좋은 수를 둡니다.'],['r','다섯 수 앞을 보고 실수가 드뭅니다. 포진을 갖추고 두어야 합니다.'],['R','장기용 신경망으로 여섯 수 앞을 봅니다.'],['k','신경망으로 여덟 수 앞을 봅니다. 짧은 외통은 거의 놓치지 않습니다.'],['K','한 수에 4초씩, 있는 힘껏 둡니다.']];
const foeName=n=>_(LEVELS[n][0]);
function drawFoes(){const n=+$('level').value;$('who10').innerHTML=FOE.map((f,i)=>f?`<button type="button" data-lv="${i}" aria-pressed="${i==n}"><img src="${art(f[0])}" alt="">${foeName(i)}</button>`:'').join('');$('lvd').innerHTML=`<b>${_`${n}단계 ${foeName(n)}`}</b>${LG=='ja'||LG=='zh'?'　':' '}${_(FOE[n][1])}`}
$('who10').onclick=e=>{const b=e.target.closest('[data-lv]');if(!b)return;$('auto').checked=false;$('level').value=b.dataset.lv;sync()};

// ───────── 설정 ─────────
const OPT=[['화면',[['hangul','한글 기물','한자 대신 한글로 새긴 알'],['dots','갈 곳 표시','고른 기물이 갈 수 있는 자리'],['danger','위험한 내 기물 표시','공격받는 기물에 느낌표'],['bar','형세 막대','누가 유리한지 판 옆에 표시']]],
  ['도움',[['arrows','추천 수 화살표','좋은 수일수록 굵게'],['coach','실수하면 알려 주기','크게 나쁜 수를 두면 멈추고 이유를 설명'],['book','포진 도우미','초반에 엔진이 권하는 수와 이길 가능성']]],['소리',[['sound','장기알 소리',''],['voice','장군, 멍군 외치기','']]]];
const buildOpt=()=>$('opts').innerHTML=OPT.map(([h,l])=>`<h3>${_(h)}</h3>`+l.map(([k,t,d])=>`<label class="chk"><span>${_(t)}${d?`<small>${_(d)}</small>`:''}</span><input type="checkbox" id="o-${k}"></label>`).join('')).join('')+`<label class="chk"><span>${_('소리 크기')}</span><input type="range" id="o-vol" min="0.1" max="1" step="0.1" style="max-width:180px"></label>`;
function syncOpt(){for(const[,l]of OPT)for(const[k]of l)$('o-'+k).checked=!!opt[k];$('o-vol').value=opt.vol;document.querySelectorAll('#chips [data-c]').forEach(b=>b.setAttribute('aria-pressed',!!opt[b.dataset.c]));
  if(ART)$('skins').innerHTML=[['wood',_('원목')],['nacre',_('나전칠기')]].map(([k,t])=>`<button type="button" id="o-skin-${k}" data-skin="${k}" aria-pressed="${opt.skin==k}"><div><img class="bd" src="${ART[k].board}" alt=""><img src="${ART[k][opt.hangul?'kor':'han'].R}" alt=""></div>${t}</button>`).join('')}
function setOpt(k,v){opt[k]=v;closeTip();store.set('opt',opt);syncOpt();if(opt.book)indexOwn();if(!G)return;draw();look()}
$('opts').onchange=e=>{const t=e.target,k=t.id.slice(2);setOpt(k,t.type=='checkbox'?t.checked:+t.value);if(k=='vol'||k=='sound')clack()};
$('skins').onclick=e=>{const k=e.target.closest('[data-skin]')?.dataset.skin;if(k){setOpt('skin',k);if(pg=='home')drawHome()}};
$('chips').onclick=e=>{const k=e.target.closest('[data-c]')?.dataset.c;if(k)setOpt(k,!opt[k])};
$('report').onclick=async()=>{const t=[`janggi ${VER} ${LG}`,navigator.userAgent,`${innerWidth}x${innerHeight} ${pg}`,G?`${G.mode} ${G.rule} ${G.fen}\n${G.moves.join(' ')}`:'',...ERR].join('\n');try{await navigator.clipboard.writeText(t);snack(_('복사했습니다. 신고하는 글에 붙여넣어 주세요.'))}catch{snack(_('여기서는 복사할 수 없습니다.'))}};
const openSet=()=>{syncOpt();$('set').showModal()};$('setX').onclick=()=>$('set').close();

// ───────── 언어 바꾸기 ─────────
// 화면에 처음부터 적혀 있는 한국어를 기억해 두었다가 고른 언어로 바꿔 넣는다. data-i가 붙은 곳은 안쪽 꾸밈까지 통째로 옮긴다.
const FIXED=[],ATTR=['aria-label','title','placeholder','alt'],han1=/[가-힣]/;
{const rich=[...document.querySelectorAll('[data-i]')];for(const e of rich)FIXED.push([e,'innerHTML',e.innerHTML.trim()]);
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,n=>n.parentElement.closest('script,style,[data-i]')||!han1.test(n.data)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT);for(let n;n=w.nextNode();)FIXED.push([n,'data',n.data]);
 for(const e of document.querySelectorAll(ATTR.map(a=>`[${a}]`).join()))for(const a of ATTR)if(han1.test(e.getAttribute(a)||''))FIXED.push([e,a,e.getAttribute(a)])}
function applyLang(){const R=document.documentElement;R.lang=LG=='zh'?'zh-Hans':LG;document.title=_('한국 장기');
  for(const[n,k,t]of FIXED){const x=t.trim(),v=t.replace(x,()=>_(x));if(k=='data'||k=='innerHTML')n[k]=v;else n.setAttribute(k,v)}
  $('ver').textContent=VER;netMsg();buildDlg();buildOpt();document.querySelectorAll('.lang').forEach(e=>{e.innerHTML=Object.entries(LANGS).map(([k,t])=>`<option value="${k}" lang="${k}">${t}</option>`).join('');e.value=LG});
  const m=document.querySelector('link[rel=manifest]');if(m)m.href=LG=='ko'?'manifest.json':`manifest.${LG}.json`;
  if(!G)return;memo={};note='';for(let i=1;i<=G.moves.length;i++)S[i].kif=kif(G.moves[i-1],S[i-1].g);judge();closeTip();
  if(lec){const n=lec.n;lec.S=buildLesson(lec.L);lecShow(n)}else if(ed)drawEd();else if(line)endLine();
  syncOpt();drawHome();if(pg=='learn')drawLearn();if(pg=='lib'){libMsg='';drawLib()}if($('intro').open)drawIntro();draw()}
document.addEventListener('change',e=>{if(!e.target.matches('.lang'))return;LG=e.target.value;opt.lang=LG;store.set('opt',opt);hush();applyLang()});

// ───────── 첫 사용 안내 ─────────
const INTRO=[['P','처음입니다','규칙부터 배우고 가장 쉬운 상대와 둡니다',1],['A','규칙은 압니다','초보 상대부터 시작합니다',2],['n','가끔 둡니다','초중급 상대부터 시작합니다',4],['C','자주 둡니다','중상급 상대부터 시작합니다',6]];
function intro(){if(store.get('seen',0)||lib.length||KV.get('study',[]).length||KV.get('log',[]).length||KV.get('days',[]).length||G.moves.length)return;
  drawIntro();$('intro').showModal()}
function drawIntro(){$('introB').innerHTML=INTRO.map(([c,t,d],i)=>`<button class="item" data-n="${i}"><i><img src="${art(c)}" alt=""></i><b>${_(t)}</b><span>${_(d)}</span></button>`).join('')}
$('introB').onclick=e=>{const n=e.target.closest('[data-n]')?.dataset.n;if(n==null)return;const lv=INTRO[n][3];cfg.level=lv;cfg.auto=true;store.set('auto',lv);store.set('cfg',cfg);store.set('seen',1);if(n=='0'){opt.coach=true;opt.danger=true;store.set('opt',opt);syncOpt()}$('intro').close();G.level=lv;G.auto=true;save();draw();drawHome()};
