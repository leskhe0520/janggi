// ───────── 저장 (기기 + Claude 계정) ─────────
let kvBox=null;const kvT={};
const KV={get:(k,d)=>store.get(k,d),set(k,v){store.set(k,v);if(!kvBox)return;clearTimeout(kvT[k]);kvT[k]=setTimeout(()=>kvBox.doc(k).set({v:JSON.stringify(v)}).catch(()=>{}),1500)}};
const mergeId=(a,b)=>{const m=new Map;for(const x of[...a,...b]){const y=m.get(x.id);if(!y||(x.up||0)>(y.up||0))m.set(x.id,x)}return[...m.values()]};
async function kvCloud(col){const s=await col.get(),have=Object.fromEntries(s.docs.map(d=>{try{return[d.id,JSON.parse(d.data().v)]}catch{return[d.id,null]}}));
  for(const k of['drill','log']){const v=mergeId(KV.get(k,[]),have[k]||[]).sort((a,b)=>(a.t||0)-(b.t||0)).slice(-300);store.set(k,v)}
  for(const k of['study','solved','days'])store.set(k,[...new Set([...KV.get(k,[]),...(have[k]||[])])]);
  kvBox=col;for(const k of['drill','log','study','solved','days'])KV.set(k,store.get(k,[]))}
const DATA=JSON.parse($('data').textContent), newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

// ───────── 읽어 주기 ─────────
const vo=Object.assign({on:true,auto:true,rate:1},store.get('voice',{}));
const DG='영일이삼사오육칠팔구';
const spoken=t=>LG!='ko'?loud(t):t.replace(/(\d)(\d)([차포마상사졸병궁])(\d)(\d)/g,(_,a,b,p,c,d)=>`${DG[a]}${DG[b]} ${p}, ${DG[c]}${DG[d]}`).replace(/(?<!\d)(\d)([1-9])(?=(에|의|으로|로|과|와|을|를|이|가|은|는|입니다| 자리|,|\.|$))/g,(_,a,b)=>DG[a]+DG[b]);
let ttsP=null,ttsNS=null,ttsOff=false,sayTok=0;
const getTts=()=>ttsP??=window.claude?.use?Promise.race([claude.use('tts').catch(()=>null),new Promise(r=>setTimeout(()=>r(null),4000))]).then(t=>ttsNS=t):Promise.resolve(null);
function hush(){sayTok++;try{ttsNS?.stop?.().catch(()=>{})}catch{}try{speechSynthesis.cancel()}catch{}}
const nap=ms=>new Promise(r=>setTimeout(r,ms));
async function readOut(t){hush();const k=sayTok,wait=()=>nap(t.length*{ko:135,en:62,ja:140,zh:230}[LG]/vo.rate);if(!vo.on)return wait();
  const ns=ttsOff?null:await getTts();if(k!=sayTok)return;
  if(ns&&!ttsOff)try{await ns.speak(spoken(t),{language:LG,rate:vo.rate});return}catch(e){if(k!=sayTok)return;if(e?.code=='not_granted'){ttsOff=true;vo.on=false;lecNote=_('읽어 주기가 꺼져 있습니다. 이 화면의 권한 메뉴에서 켤 수 있습니다.');lecDraw();return wait()}if(e?.code=='stopped')return'stopped'}
  try{const S=speechSynthesis,ko=S.getVoices().find(v=>v.lang.slice(0,2).toLowerCase()==LG&&!/HK|yue/i.test(v.lang));if(!ko&&S.getVoices().length)throw 0;
    const u=new SpeechSynthesisUtterance(spoken(t));u.lang=LOCALE[LG];if(ko)u.voice=ko;u.rate=vo.rate;let began=false;
    await Promise.race([new Promise((r,j)=>{u.onstart=()=>began=true;u.onend=r;u.onerror=j;S.speak(u)}),nap(2500).then(()=>{if(!began)throw 0;return new Promise(()=>{})}),nap(t.length*{ko:400,en:180,ja:400,zh:600}[LG]/vo.rate+4000)]);return}
  catch{if(k!=sayTok)return;lecNote=_('이 브라우저에는 한국어 음성이 없어 글로만 보여 드립니다.');lecDraw();return wait()}}

// ───────── 강의 ─────────
let lec=null,lecNote='';
// 강의가 끝나면 이어서 풀 문제: 주제 이름 또는 외통 수
const TAC={take:['공짜 기물 잡기','되잡히지 않는 기물을 찾습니다'],trade:['이득 보는 바꾸기','되잡혀도 이득인 수를 찾습니다'],def:['좋은 수비 찾기','급한 불을 끄는 한 수를 찾습니다'],fork:['양수걸이','한 수에 둘을 노립니다'],disc:['비키며 부르는 장군','기물을 비켜 장군을 만듭니다'],sac:['버리고 이득 보기','비싼 기물을 내주고 더 크게 얻습니다']};
const PRAC={'공격받았을 때 하는 네 가지':'def','바꾸기 계산':'trade','초반에 자주 나오는 실수':'take','두 기물을 한꺼번에 노리기':'fork','마와 상을 잘 쓰는 법':'fork','기물을 비키며 부르는 장군':'disc','지켜야 할 때: 좋은 수비 찾기':'def','버리고 이기기':'sac','꿰뚫기: 앞을 치우면 뒤가 잡힌다':'take','양수겸장: 두 기물이 함께 부르는 장군':'disc','장군, 멍군, 외통':1,'외통의 기본 모양':1,'몇 수 앞 외통 읽기':2,'종합 시험':3};
const pracList=k=>typeof k=='number'?DATA.puz.filter(p=>p[0]==k):(DATA.tac||[]).filter(p=>p[0]==k);
const pracGo=k=>{const l=pracList(k),d=new Set(KV.get('solved',[])),i=l.findIndex(p=>!d.has(p[1]));startPuz(typeof k=='number'?'mate':'tac',l,Math.max(0,i))};
const wants=s=>!!(s.ask||s.q);
function openLesson(i,at=0){$('learn').close();closeTip();if(busy=='ai'||busy=='coach'){tok++;busy='';brain.cancel()}lec={i,L:LESSONS[i],S:buildLesson(LESSONS[i]),n:0,run:0};lecNote='';document.body.classList.add('inlec');lecShow(Math.min(at,lec.S.length-1));scrollTo(0,0)}
function closeLesson(){if(!lec)return;lec=null;hush();endLine();sel=null;document.body.classList.remove('inlec');$('lec').hidden=true;draw();if(!ended&&G.mode!='view'&&G.mode!='puz')next()}
async function lecShow(n){const l=lec,run=++l.run;hush();l.n=n;KV.set('at',[l.L.t,n]);l.done=false;l.wrong='';sel=null;const s=l.S[n];
  clearTimeout(lt);line={lec:1,flip:l.L.flip,at:0,S:s.steps,m:s.us,k:0,title:lesT(l.L),marks:s};if(n==l.S.length-1&&!wants(s))finishLesson();lecDraw();draw();
  const anim=(async()=>{for(let k=1;k<s.steps.length;k++){await nap(k==1?500:1000);if(lec!=l||l.run!=run)return;line.k=k;clack(!!s.steps[k].cap);if(s.steps[k].check)shout(s.steps[k].over=='mate'?_('외통!'):_('장군!'),true);draw()}})();
  const r=await readOut(s.x);await anim;if(lec!=l||l.run!=run)return;
  if(vo.auto&&!wants(s)&&r!='stopped'&&n<l.S.length-1){await nap(700);if(lec==l&&l.run==run)lecShow(n+1)}}
function finishLesson(){didToday();const d=KV.get('study',[]);if(!d.includes(lec.L.t)){d.push(lec.L.t);KV.set('study',d)}lec.fin=true;lecDraw()}
function lecDraw(){if(!lec)return;const{L,S,n}=lec,s=S[n];$('lec').hidden=false;
  $('lecT').textContent=lesT(L);$('lecN').textContent=`${n+1}/${S.length}`;$('lecB').style.width=100*(n+1)/S.length+'%';if(s.k)$('lecX').innerHTML=`<b>${_('핵심 정리')}</b>`+s.k.map(t=>`<span>${plain(t)}</span>`).join('');else $('lecX').textContent=plain(s.x);$('lecX').classList.toggle('sum',!!s.k);
  const pr=PRAC[L.t],pl=pr&&n==S.length-1?pracList(pr):[];$('lecPr').hidden=!pl.length;$('lecPr').textContent=_`배운 내용으로 연습하기 (${pl.length}문제)`;
  $('lecO').hidden=!s.q;$('lecO').innerHTML=(s.q||[]).map((t,i)=>`<button data-q="${i}" class="${lec.done&&i==s.n?'go':''}" ${lec.done?'disabled':''}>${plain(t)}</button>`).join('');
  $('lecQ').textContent=lec.wrong||(wants(s)?(lec.done?plain(s.ok):s.q?_('하나를 골라 보세요.'):_('판에서 직접 두어 보세요.')):lecNote);$('lecQ').className=lec.done?'ok':'';
  $('lecP').disabled=!n;$('lecNx').textContent=n<S.length-1||wants(s)&&!lec.done?(wants(s)&&!lec.done?_('정답 보기'):_('다음')):lec.i<LESSONS.length-1?_('다음 강의'):_('강의 마치기');$('lecV').checked=vo.on;$('lecA').checked=vo.auto;$('lecR').value=vo.rate}
async function lecPick(i){const l=lec,s=l.S[l.n];if(l.done)return;if(i!=s.n){l.wrong=_('아닙니다. 다시 골라 보세요.');return lecDraw()}
  l.done=true;l.wrong='';lecDraw();const run=++l.run;await readOut(s.ok);if(lec!=l||l.run!=run)return;if(l.n==l.S.length-1)finishLesson();else if(vo.auto){await nap(500);if(lec==l&&l.run==run)lecShow(l.n+1)}}
$('lecPr').onclick=()=>{const k=PRAC[lec.L.t];closeLesson();pracGo(k)};
$('lecO').onclick=e=>{const q=e.target.closest('[data-q]')?.dataset.q;if(q!=null&&lec)lecPick(+q)};
async function lecSolve(right){const l=lec,s=l.S[l.n];if(s.q)return lecPick(s.n);l.done=true;l.wrong='';sel=null;const u=uk(s.ask),b=line.S.at(-1),n=rules.state('janggicasual',b.fen,[u]);n.g=grid(n.fen);n.kif=kif(u,b.g);
  line={...line,S:[...line.S,n],m:[...line.m,u],k:line.S.length,marks:{}};clack(!!b.g[parts(u)[1]]);if(n.check)shout(n.over=='mate'?_('외통!'):_('장군!'),true);lecDraw();draw();
  const run=++l.run;if(right)await readOut(s.ok);else await nap(900);if(lec!=l||l.run!=run)return;if(l.n==l.S.length-1)finishLesson();else if(vo.auto){await nap(500);if(lec==l&&l.run==run)lecShow(l.n+1)}}
function lecTap(q){const s=lec.S[lec.n],st=shown();if(!s.ask||lec.done||line.k<line.S.length-1)return;const c=st.g[q];
  if(sel&&q!=sel){const u=st.moves.find(m=>{const p=parts(m);return p[0]==sel&&p[1]==q});if(u){if(u==uk(s.ask))return lecSolve(true);lec.wrong=_('다른 수를 찾아보세요. 한 번 더 생각해 볼까요?');sel=null;lecDraw();return draw()}}
  sel=c&&isCho(c)==choTurnOf(st)&&q!=sel?q:null;draw()}
$('lecNx').onclick=()=>{const s=lec.S[lec.n];if(wants(s)&&!lec.done)return lecSolve(false);if(lec.n<lec.S.length-1)return lecShow(lec.n+1);finishLesson();if(lec.i<LESSONS.length-1){const i=lec.i+1;lec=null;openLesson(i)}else closeLesson()};
$('lecP').onclick=()=>lecShow(lec.n-1);$('lecAg').onclick=()=>lecShow(lec.n);$('lecC').onclick=()=>{closeLesson()};$('lecL').onclick=()=>{closeLesson();openLearn('lec')};
$('lecV').onchange=e=>{vo.on=e.target.checked;if(vo.on){ttsOff=false;lecNote=''}store.set('voice',vo);lecShow(lec.n)};$('lecA').onchange=e=>{vo.auto=e.target.checked;store.set('voice',vo)};$('lecR').onchange=e=>{vo.rate=+e.target.value;store.set('voice',vo);lecShow(lec.n)};

// ───────── 배우기 창 ─────────
let tab='lec';const DAY=864e5;
const due=()=>KV.get('drill',[]).filter(d=>!d.del&&d.due<=Date.now());
function openLearn(t){tab=t||tab;drawLearn();go('learn')}
const pbar=(a,b)=>`<div class="pb"><i style="width:${b?100*a/b:0}%"></i></div>`;
function drawLearn(){const el=$('learnB'),d=KV.get('study',[]),s=new Set(KV.get('solved',[]));$('ln').textContent={lec:_('배우기'),puz:_('문제'),drill:_('문제'),stat:_('내 기록')}[tab];
  const prog=l=>l.filter(p=>s.has(p[1])).length,row=(attr,ic,t,sub,a,b)=>`<button class="item" ${attr}><i class="${b&&a==b?'on':''}">${ic}</i><b>${t}</b><span>${sub}${sub&&T().gap}${_`${b}문제 중 ${a}문제 풀었습니다.`}</span>${pbar(a,b)}</button>`,im=c=>`<img src="${art(c)}" alt="">`;
  if(tab=='lec'){const n=LESSONS.filter(l=>d.includes(l.t)).length,go=nextLes(),cs=[...new Set(LESSONS.map(l=>l.c))];
    el.innerHTML=`<p>${_`규칙부터 고급 포진까지 차례로 이어집니다. ${LESSONS.length}강 중 ${n}강을 마쳤습니다.`}</p>${pbar(n,LESSONS.length)}`+(go?`<button class="item go" data-lec="${go[0]}" data-at="${go[1]}"><b>${n||go[1]?_('이어서 배우기'):_('첫 강의 시작')}${CO()}${lesT(LESSONS[go[0]])}</b><span>${go[1]?_`${go[1]+1}번째 장면부터`:lesD(LESSONS[go[0]])}</span></button>`:'')+
    cs.map(c=>{const l=LESSONS.filter(x=>x.c==c),k=l.filter(x=>d.includes(x.t)).length;return`<details class="st" ${go&&LESSONS[go[0]].c==c?'open':''}><summary>${_(c)}<small>${k==l.length?_('마침'):_`${k}/${l.length}강`}</small></summary><div class="two2">${l.map(x=>{const i=LESSONS.indexOf(x),y=d.includes(x.t);return`<button class="item" data-lec="${i}"><i class="${y?'on':''}">${y?'✓':i+1}</i><b>${lesT(x)}</b><span>${lesD(x)}</span></button>`}).join('')}</div></details>`}).join('')}
  else if(tab=='puz'||tab=='drill'){const q=daily(),dq=prog(q),a=KV.get('drill',[]).filter(x=>!x.del),n=due().length,IM={take:'c',trade:'R',def:'A',fork:'N',disc:'C',sac:'r'};
    el.innerHTML=`<button class="item go" data-daily="1"><b>${_`오늘의 문제 ${dq}/5`}</b><span>${dq==5?_('모두 풀었습니다. 다시 풀어 볼 수 있습니다'):_('날마다 바뀌는 외통과 전술 다섯 문제')}</span></button>
    <h2>${_('내 실수 다시 풀기')}</h2>`+(a.length?`<p>${_('복기에서 나온 실수 장면입니다. 맞히면 점점 뜸하게, 틀리면 다음 날 또 나옵니다.')}</p><div class="two2"><button class="item" data-drill="due" ${n?'':'disabled'}><i class="${n?'on':''}">${n}</i><b>${_('오늘 풀 문제')}</b><span>${n?_('지금 풀어 보세요'):_`다음 문제는 ${new Date(Math.min(...a.map(d=>d.due))).toLocaleDateString(LOCALE[LG])}에 나옵니다`}</span></button><button class="item" data-drill="all"><i>${a.length}</i><b>${_('모두 다시 풀기')}</b><span>${_('지금까지 모인 문제')}</span></button></div>`:`<p>${_('아직 없습니다. 컴퓨터와 한 판 두고 <b>복기 분석</b>을 누르면 실수한 장면이 여기에 문제로 쌓입니다.')}</p>`)+
    `<h2>${_('전술')}</h2><p>${_('컴퓨터끼리 둔 대국에서 골라낸 문제입니다. 가장 좋은 한 수를 찾으세요.')}</p><div class="two2">`+Object.entries(TAC).map(([k,[t,x]])=>{const l=pracList(k);return l.length?row(`data-tac="${k}"`,im(IM[k]),_(t),_(x)+T().dot,prog(l),l.length):''}).join('')+`</div><h2>${_('박보장기')}</h2><p>${_('대국 끝에서 골라낸 외통 문제입니다. 초로 두어 정해진 수 안에 외통을 만드세요.')}</p><div class="two2">`+
    [1,2,3,4,5,6,7].map(n=>{const l=DATA.puz.filter(p=>p[0]==n);return l.length?row(`data-puz="${n}"`,n,_`${n}수 외통`,'',prog(l),l.length):''}).join('')+'</div>'}
  else el.innerHTML=statsHtml()}
const nextLes=()=>{const d=KV.get('study',[]),at=KV.get('at',null),ai=at?LESSONS.findIndex(l=>l.t==at[0]):-1,nx=LESSONS.findIndex(l=>!d.includes(l.t));return ai>=0&&!d.includes(at[0])?[ai,at[1]]:nx>=0?[nx,0]:null};
const goDaily=()=>{const q=daily(),sv=new Set(KV.get('solved',[])),i=q.findIndex(p=>!sv.has(p[1]));startPuz('mix',q,Math.max(0,i))};
$('learnB').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;if(d.lec)openLesson(+d.lec,+d.at||0);else if(d.puz){const s=new Set(KV.get('solved',[])),l=DATA.puz.filter(p=>p[0]==d.puz),i=l.findIndex(p=>!s.has(p[1]));startPuz('mate',l,Math.max(0,i))}
  else if(d.tac)pracGo(d.tac);else if(d.daily)goDaily();
  else if(d.drill)startPuz('drill',d.drill=='due'?due():KV.get('drill',[]).filter(x=>!x.del),0)};

// ───────── 약점 통계 ─────────
const formOf=(fen,cho)=>{const r=fen.split(' ')[0].split('/')[cho?9:0].toLowerCase();if(!/^r[nb]{2}a1a[nb]{2}r$/.test(r))return'';const s=[...r.slice(1,3)+r.slice(6,8)].map(c=>c=='n'?'마':'상');return(cho?s:s.reverse()).join('')};
const phase=i=>i<=20?0:i<=60?1:2;
function logGame(){const me=G.me=='cho',s=S[last()],cnt=g=>Object.values(g).filter(c=>isCho(c)==me).reduce((o,c)=>(o[c.toLowerCase()]=(o[c.toLowerCase()]||0)+1,o),{}),a=cnt(grid(G.fen)),b=cnt(s.g),lost={};for(const k in a)if(a[k]-(b[k]||0))lost[k]=a[k]-(b[k]||0);
  const l=KV.get('log',[]);G.gid??=newId();const x={hd:G.handi?1:0,hp:opt.arrows||(G.help||0)>1?1:0,id:G.gid,t:Date.now(),up:Date.now(),lv:G.level,me:G.me,f:formOf(G.fen,me),r:!ended.r?0:(ended.r>0)==me?1:-1,n:last(),lost};const i=l.findIndex(y=>y.id==x.id);if(i<0)l.push(x);else l[i]={...l[i],...x};KV.set('log',l.slice(-300))}
function logReview(){ // 복기 결과를 통계와 연습 문제에 넣는다
  if(!solo())return;const errs=[],dr=KV.get('drill',[]);let add=0;
  for(let i=1;i<=last();i++){if(!mine(i)||loss(i)<=.14)continue;const e=explain(i),pc=S[i-1].g[parts(G.moves[i-1])[0]];errs.push([i,pc.toLowerCase(),e.kind,loss(i)>.28?2:1]);
    const id=S[i-1].fen.split(' ').slice(0,2).join(' ');if(!dr.some(d=>d.id==id)&&G.best[i-1]){dr.push({id,t:Date.now(),up:Date.now(),fen:id+' - - 0 1',me:G.me,best:G.best[i-1],pv:G.pv[i-1],w:G.me=='cho'?G.ev[i-1]:1-G.ev[i-1],bad:G.moves[i-1],kind:e.kind,due:Date.now(),box:0});add++}}
  if(add)KV.set('drill',dr.slice(-200));const l=KV.get('log',[]),x=l.find(y=>y.id==G.gid);if(x){x.err=errs;x.up=Date.now();KV.set('log',l)}return add}
const KIND={mate:['외통을 허용한 수','장군, 멍군, 외통'],missmate:['외통 기회를 놓친 수','외통의 기본 모양'],moved:['옮긴 자리에서 바로 잡힌 수','바꾸기 계산'],left:['공격받는 기물을 그냥 둔 수','바꾸기 계산'],opened:['움직이며 다른 기물을 위험하게 한 수','포를 잘 쓰는 법'],later:['몇 수 뒤에 기물을 잃는 수','두 기물을 한꺼번에 노리기'],missgain:['이득 볼 기회를 놓친 수','두 기물을 한꺼번에 노리기'],shape:['모양과 자리에서 손해 본 수','초반의 네 가지 할 일']};
// 실력 점수: 이긴 상대의 점수에 따라 오르내린다. 상대 점수는 단계끼리 둔 판으로 잰 값이다(tools/calib.js).
const RL=[0,400,690,1105,1520,1820,2240,2655,3170,3755,4480];
function rating(){let r=null,n=0;const c=[];for(const x of[...KV.get('log',[])].sort((a,b)=>a.t-b.t)){if(x.hd||x.hp||!RL[x.lv])continue;r??=RL[x.lv]-150;const e=1/(1+10**((RL[x.lv]-r)/400));r=Math.max(100,r+(n<8?160:n<25?80:40)*((x.r+1)/2-e));n++;c.push(Math.round(r))}return{n,r:c.at(-1),c}}
const likeLv=r=>RL.reduce((b,x,i)=>i&&Math.abs(x-r)<Math.abs(RL[b]-r)?i:b,1);
function rateHtml(){const{n,r,c}=rating();if(n<3)return`<h3>${_('실력 점수')}</h3><p>${_`도움 없이 ${3-n}판 더 두면 점수가 나옵니다. 추천 수 화살표를 켜거나 훈수, 무르기를 두 번 넘게 쓴 판, 접장기는 세지 않습니다.`}</p>`;
  const lo=Math.min(...c)-40,hi=Math.max(...c)+40,X=i=>10+660*(c.length<2?1:i/(c.length-1)),Y=v=>150-130*(v-lo)/(hi-lo),k=likeLv(r),ln=RL.map((v,i)=>i&&v>lo&&v<hi?`<path d="M10 ${Y(v)}H670" stroke="#83383f" stroke-dasharray="3 5"/><text x="12" y="${Y(v)-5}" fill="#e9c5bc" font-size="14">${foeName(i)}</text>`:'').join('');
  return`<h3>${_('실력 점수')}</h3><p class="big">${_`${r}점`}</p><p>${_`${k}단계 ${foeName(k)}와 비슷합니다. 도움 없이 둔 ${n}판으로 계산했습니다.`}${n<10?T().gap+_('열 판쯤 두면 더 정확해집니다.'):''}</p><svg class="rate" viewBox="0 0 680 160" role="img" aria-label="${_`실력 점수 변화, 처음 ${c[0]}점에서 지금 ${r}점`}">${ln}<path d="M${c.map((v,i)=>`${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L')}" fill="none" stroke="#bfeee4" stroke-width="3" stroke-linejoin="round"/><circle cx="${X(c.length-1)}" cy="${Y(r)}" r="6" fill="#bfeee4"/></svg>`}
const FT=[...'초한'];
function statsHtml(){const l=KV.get('log',[]);if(!l.length)return`<p>${_('아직 기록이 없습니다. 지금부터 컴퓨터와 끝까지 둔 대국이 여기에 모입니다. 복기 분석까지 하면 약점도 보여 드립니다.')}</p>`;
  const w=l.filter(x=>x.r>0).length,d=l.filter(x=>!x.r).length,bar=(t,v,n)=>`<div class="sb"><span>${t}</span><i><u style="width:${Math.round(100*v)}%"></u></i><b>${n}</b></div>`;
  let h=`<p class="big">${_`${l.length}판 ${wdl(w,d,l.length-w-d)}`}</p>`;
  h+=rateHtml();
  const by=(k,f)=>{const o={};for(const x of l){const v=f(x);if(!v)continue;(o[v]??=[0,0])[0]++;if(x.r>0)o[v][1]++}return Object.keys(o).length?`<h3>${k}</h3>`+Object.entries(o).sort((a,b)=>b[1][0]-a[1][0]).map(([v,[n,y]])=>bar(_(v),y/n,_`${n}판 ${y}승`)).join(''):''};
  h+=by(_('차림별 승률'),x=>x.f)+by(_('진영별 승률'),x=>x.me=='cho'?FT[0]:FT[1]);
  const lost={};for(const x of l.slice(-30))for(const k in x.lost)lost[k]=(lost[k]||0)+x.lost[k];const m=Math.min(30,l.length),tot={r:2,c:2,n:2,b:2,a:2,p:5};const lo=Object.entries(lost).filter(([k])=>tot[k]).map(([k,v])=>[k,v/m/tot[k]]).sort((a,b)=>b[1]-a[1]);
  if(lo.length)h+=`<h3>${_('잃는 비율 (최근 30판)')}</h3>`+lo.map(([k,v])=>bar(k=='p'?_('졸·병'):pn(k),v,Math.round(100*v)+'%')).join('');
  const E=l.flatMap(x=>x.err||[]),r=l.filter(x=>x.err).length;
  if(E.length){const ph=[0,0,0],kd={},pc={};for(const[i,p,k]of E){ph[phase(i)]++;kd[k]=(kd[k]||0)+1;pc[p]=(pc[p]||0)+1}const mx=Math.max(...ph),top=Object.entries(kd).sort((a,b)=>b[1]-a[1]),tp=Object.entries(pc).sort((a,b)=>b[1]-a[1])[0];
    h+=`<h3>${_`실수가 나온 때 (복기한 ${r}판)`}</h3>`+[_('초반 (20수까지)'),_('중반 (60수까지)'),_('종반')].map((t,i)=>bar(t,ph[i]/mx,_`${ph[i]}번`)).join('')+`<h3>${_('실수의 종류')}</h3>`+top.map(([k,v])=>bar(_(KIND[k]?.[0]||k),v/top[0][1],_`${v}번`)).join('');
    const les=LESSONS.findIndex(x=>x.t==KIND[top[0][0]]?.[1]);h+=`<p>${T().often(_(KIND[top[0][0]]?.[0]||''),pn(tp[0]))}</p>`+(les>=0?`<button class="item" data-lec="${les}"><b>${_('추천 강의')}${CO()}${lesT(LESSONS[les])}</b><span>${lesD(LESSONS[les])}</span></button>`:'')}
  else h+=r?`<p>${_`복기한 ${r}판에서는 뚜렷한 실수가 없었습니다.`}</p>`:`<p>${_('복기 분석을 하면 언제, 어떤 실수를 하는지도 나옵니다.')}</p>`;return h}

// ───────── 문제 풀기 (박보장기, 내 실수) ─────────
function startPuz(kind,list,i){if(!list.length)return;$('learn').close();if(G.mode!='view'&&G.mode!='puz'&&G.moves.length&&!ended)store.set('resume',G);loadPuz(kind,list,i)}
function loadPuz(lk,list,i){let p=list[i];stop();const kind=lk=='mix'?(typeof p[0]=='number'?'mate':'tac'):lk;const m=kind=='mate';if(kind=='tac')p={id:p[1],fen:p[1]+' - - 0 1',me:p[1].endsWith('w')?'cho':'han',best:p[2],tac:p[0]};
  G={mode:'puz',level:cfg.level,me:m?'cho':p.me,rule:m?'janggicasual':'janggimodern',fen:m?p[1]+' w - - 0 1':p.fen,moves:[],ev:[],top:[],puz:{kind,lk,list,i,p,need:m?p[0]:0,miss:0}};memo={};sel=arrow=null;rebuild();
  note=m?_`${p[0]}수 안에 외통을 만드세요.`:kind=='tac'?_(TAC[p.tac][0])+CO()+_`${sideName(p.me=='cho')} 차례입니다.`+T().gap+_('가장 좋은 수를 찾아보세요.'):_('이 장면에서 실수했었습니다. 이번에는 더 좋은 수를 찾아보세요.');draw()}
async function puzMove(u){const P=G.puz,i=last(),t=tok,cap=S[i].g[parts(u)[1]];G.moves.push(u);S.push(snap(i+1));view=i+1;sel=arrow=null;note='';clack(!!cap);const s=S[i+1];busy='puz';draw();
  const back=msg=>{P.miss++;note=msg;setTimeout(()=>{if(t!=tok)return;G.moves.length=i;S.length=i+1;view=i;busy='';draw()},1100);draw()};
  if(P.kind=='mate'){if(s.over=='mate'){shout(_('외통!'));return puzDone(true)}if(s.check)shout(_('장군!'));if(P.need<=1)return back(_('외통이 아닙니다. 다시 찾아보세요.'));
    const r=await brain.ask({rule:G.rule,fen:G.fen,moves:G.moves,skill:20,nn:1,go:'nodes 150000'});if(t!=tok)return;if(!(r?.mate<0&&-r.mate<P.need))return back(_`이 수로는 ${P.need}수 안에 외통이 안 됩니다. 다시 찾아보세요.`);
    P.need--;await nap(500);if(t!=tok)return;G.moves.push(r.best);S.push(snap(i+2));view=i+2;clack();busy='';note=_`좋습니다. ${P.need}수 남았습니다.`;return draw()}
  const d=P.p;let ok=u==d.best;if(!ok&&u!=d.bad&&!s.over){const r=await brain.ask({rule:G.rule,fen:G.fen,moves:G.moves,skill:20,nn:1,go:'nodes 120000'});if(t!=tok)return;const b=await brain.ask({rule:G.rule,fen:G.fen,moves:[],skill:20,nn:1,go:'nodes 120000'});if(t!=tok)return;ok=r&&b&&win(b,true)-(1-win(r,true))<.05}else if(!ok&&s.over=='mate')ok=true;
  if(!ok)return back(u==d.bad?_('지난번에 둔 그 수입니다. 다른 수를 찾아보세요.'):_('더 좋은 수가 있습니다. 다시 찾아보세요.'));puzDone(true)}
function puzDone(ok){if(ok)didToday();const P=G.puz;busy='';P.done=true;const p=P.kind=='mate'?P.list[P.i]:P.p;
  if(P.kind=='mate'){if(ok){const s=KV.get('solved',[]);if(!s.includes(p[1])){s.push(p[1]);KV.set('solved',s)}}note=ok?_('정답입니다! 외통입니다.'):note}
  else{if(P.kind=='tac'&&ok){const s=KV.get('solved',[]);if(!s.includes(p.id)){s.push(p.id);KV.set('solved',s)}}const a=KV.get('drill',[]),d=P.kind=='tac'?null:a.find(x=>x.id==p.id);if(d){const good=ok&&!P.miss;d.box=good?Math.min(4,d.box+1):0;d.due=Date.now()+[1,3,7,16,35][good?d.box-0:0]*DAY-36e5;d.up=Date.now();KV.set('drill',a)}
    const w=reasons(0,G.moves[0]||p.best,S[1]||snap(0));note=(ok?_('정답입니다!')+T().gap:'')+(w.length?T().fix(T().join(w.slice(0,2))):'')}
  draw()}
async function puzShow(){const P=G.puz,p=P.kind=='mate'?P.list[P.i]:P.p,t=++tok;brain.cancel();busy='puz';P.miss++;G.moves=[];S.length=1;view=0;sel=null;note=_('정답을 보여 드리겠습니다.');draw();
  if(P.kind!='mate'){await nap(600);if(t!=tok)return;G.moves=[p.best];S.push(snap(1));view=1;clack();return puzDone(false)}
  const r=await brain.ask({rule:G.rule,fen:G.fen,moves:[],skill:20,nn:1,go:'nodes 400000'});if(t!=tok||!r)return;
  for(const u of r.pv.slice(0,2*p[0]-1)){await nap(1000);if(t!=tok)return;if(!S[last()].moves.includes(u))break;const c=S[last()].g[parts(u)[1]];G.moves.push(u);S.push(snap(G.moves.length));view=last();clack(!!c);draw()}
  note=_('이렇게 외통이 됩니다. 다시 풀어 보셔도 좋습니다.');P.done=true;busy='';draw()}
$('pzShow').onclick=()=>puzShow();$('pzAgain').onclick=()=>loadPuz(G.puz.lk,G.puz.list,G.puz.i);$('pzNext').onclick=()=>{const P=G.puz;P.i+1<P.list.length?loadPuz(P.lk,P.list,P.i+1):leavePuz('learn')};$('pzQuit').onclick=()=>leavePuz();
function leavePuz(then){const kind=G.puz.lk,g=store.get('resume',null);stop();if(g){G=g;store.set('resume',null);memo={};sel=arrow=null;rebuild();save();draw();if(!ended&&!then)next()}else begin();if(then&&kind=='mix')openHome();else if(then)openLearn(kind=='drill'?'drill':'puz')}

// ───────── 실시간 코치 ─────────
let coach=null;
async function coachCheck(){const i=last(),t=tok;busy='coach';draw();
  const D={ev:[],best:[],pv:[],mt:[]},read=async(k,go)=>{if(S[k].over)return false;const r=await brain.ask({rule:G.rule,fen:G.fen,moves:G.moves.slice(0,k),skill:20,nn:1,go});if(!r||t!=tok)return false;D.ev[k]=win(r,choTurn(k));D.best[k]=r.best;D.pv[k]=r.pv;D.mt[k]=r.mate;return true};
  for(const go of['nodes 50000','nodes 220000']){if(!await read(i-1,go)||!await read(i,go)||loss(i,D)<=.16){if(t==tok){busy='';aiMove()}return}}
  coach={i,D};busy='wait';draw()}
$('coUndo').onclick=()=>{const i=coach.i;G.help=(G.help||0)+1;cut(i-1)};$('coKeep').onclick=()=>{coach=null;busy='';aiMove()};

// ───────── 시계 ─────────
const CLK={'':['없음'],'5':['5분, 초읽기 30초 3회',3e5,3e4,3],'10':['10분, 초읽기 30초 3회',6e5,3e4,3],'20':['20분, 초읽기 30초 3회',12e5,3e4,3],'0':['초읽기 30초 3회',0,3e4,3],'b10':['한 수 10초',0,1e4,1]};
let clkT=0,beep=0;const clkInit=k=>CLK[k]?.[1]!=null?{k,m:[CLK[k][1],CLK[k][1]],b:[CLK[k][2],CLK[k][2]],n:[CLK[k][3],CLK[k][3]]}:null;
const clkStop=()=>{if(G?.clk){const i=choTurn(last()-1)?0:1;G.clk.b[i]=CLK[G.clk.k][2]}};
const clkTxt=i=>{const c=G.clk;if(!c)return'';const f=ms=>`${Math.floor(ms/6e4)}:${String(Math.floor(ms/1e3)%60).padStart(2,'0')}`;return c.m[i]>0?f(c.m[i]):_`초읽기 ${Math.ceil(c.b[i]/1e3)} (${c.n[i]}회)`};
setInterval(()=>{const now=performance.now(),dt=Math.min(1000,now-clkT);clkT=now;const c=G?.clk;if(!c||ended||line||lec||coach||busy=='coach'||busy=='review'||!G.moves.length||pg!='play'||document.querySelector('dialog[open]'))return;
  const i=choTurn(last())?0:1;if(c.m[i]>0)c.m[i]-=dt;else{c.b[i]-=dt;const s=Math.ceil(c.b[i]/1e3);if(s<=5&&s>0&&s!=beep&&(!solo()||!i==(G.me=='cho'))){beep=s;clack()}
    if(c.b[i]<=0){if(--c.n[i]<=0){tok++;busy='';brain.cancel();G.flag=i?'han':'cho';view=last();sel=arrow=null;judge();save();finish();return draw()}c.b[i]=CLK[c.k][2]}}
  const e=document.querySelector(`.who[data-c="${i}"] .ck`);if(e)e.textContent=clkTxt(i)},250);

// ───────── 포진 도우미 ─────────
const hash=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(const c of s){const x=c.charCodeAt(0);a=Math.imul(a^x,2654435761);b=Math.imul(b^x,1597334677)}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(36)};
const mirF=f=>{const[b,t]=f.split(' ');return b.replace(/10/g,'X').split('/').map(r=>[...r].reverse().join('')).join('/')+' '+t},mirU=u=>parts(u).map(q=>{const[f,r]=sq(q);return name(8-f,r)}).join('');
const bkey=fen=>{const a=fen.split(' ').slice(0,2).join(' '),b=mirF(a);return b<a?[hash(b),true]:[hash(a),false]};
const own=new Map,ownDone=new Set;let ownRun=false;
async function indexOwn(){if(ownRun)return;ownRun=true;let n=0;for(const x of lib){if(ownDone.has(x.id)||x.event=='내 대국')continue;ownDone.add(x.id);let s;try{s=rules.state('janggicasual',x.fen,[])}catch{continue}
    for(const u of x.moves.slice(0,24)){const[k,m]=bkey(s.fen),v=m?mirU(u):u;let e=own.get(k);if(!e)own.set(k,e={});const y=e[v]??=[0,0];y[0]++;if(x.r>0)y[1]++;s=rules.state('janggicasual',s.fen,[u])}
    if(++n%8==0){await nap(0)}}ownRun=false;if(n)drawBook()}
// 책에는 엔진이 깊이 읽은 값이 들어 있다: 수, 둔 쪽이 이길 가능성(%)
function bookOf(st){const[k,m]=bkey(st.fen),o={},at=u=>o[u]??={n:0,w:0,p:null};for(const e of(DATA.book[k]||'').split(',').filter(Boolean)){const[u,p]=e.split(' ');at(u).p=+p}for(const[u,[n,w]]of Object.entries(own.get(k)||{})){const y=at(u);y.n=n;y.w=w}
  return Object.entries(o).map(([u,x])=>({u:m?mirU(u):u,...x})).filter(x=>st.moves.includes(x.u)).sort((a,b)=>(b.p??-1)-(a.p??-1)||b.n-a.n).slice(0,6)}
// 컴퓨터가 늘 같은 수로 시작하지 않도록 초반에는 비슷하게 좋은 수 가운데 하나를 고른다
function bookPick(){if(last()>13||s0().check)return null;const l=bookOf(s0()).filter(x=>x.p!=null&&!s0().banned.includes(x.u));if(!l.length)return null;const g=l.filter(x=>l[0].p-x.p<=(G.level>7?2:4));return g[Math.random()*g.length|0].u}
function drawBook(){const el=$('book'),on=opt.book&&!line&&G&&G.mode!='puz';el.hidden=!on;if(!on)return;const st=S[view],l=bookOf(st),cho=choTurn(view);
  el.innerHTML=`<h3>${_('포진 도우미')}</h3>`+(l.length?l.map(x=>{const w=x.p??Math.round(100*(cho?x.w/x.n:1-x.w/x.n));return`<button class="sb" data-u="${x.u}"><span>${kif(x.u,st.g)}</span><i><u style="width:${w}%"></u></i><b>${x.p!=null?w+'%':''}${x.n?` ${_`내 기보 ${x.n}판`}`:''}</b></button>`}).join('')+`<p class="sm">${_('퍼센트는 엔진이 깊이 읽어 계산한, 그 수를 둔 쪽이 이길 가능성입니다. 누르면 판에 화살표가 나옵니다.')}</p>`:`<p>${_('미리 읽어 둔 장면이 아닙니다. 여기서부터는 스스로 생각할 차례입니다.')}</p>`)}
$('book').onclick=e=>{const b=e.target.closest('[data-u]');if(b){arrow={m:b.dataset.u,c:'#0a7a50'};draw()}};

// ───────── 앱으로 설치 (웹 주소로 열었을 때) ─────────
if(!window.claude&&(location.protocol=='https:'||location.hostname=='localhost')&&'serviceWorker'in navigator){navigator.serviceWorker.register('sw.js').catch(()=>{});let ev=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e;$('install').hidden=false});$('install').onclick=async()=>{if(!ev)return;ev.prompt();await ev.userChoice;ev=null;$('install').hidden=true}}
