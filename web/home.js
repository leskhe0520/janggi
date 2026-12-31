// ───────── 오늘의 장기 (첫 화면) ─────────
const dayOf=(d=new Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function didToday(){const a=KV.get('days',[]),t=dayOf();if(!a.includes(t)){a.push(t);KV.set('days',a.slice(-400))}}
function streak(){const a=new Set(KV.get('days',[])),d=new Date;let n=0;if(!a.has(dayOf(d)))d.setDate(d.getDate()-1);while(a.has(dayOf(d))){n++;d.setDate(d.getDate()-1)}return n}
// 날짜로 정해지는 오늘의 문제 다섯 개: 쉬운 외통 둘, 전술 둘, 조금 어려운 외통 하나
function daily(){let x=[...dayOf()].reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619)>>>0,2166136261);const rnd=n=>{x=Math.imul(x^x>>>15,2246822507)>>>0;x=(x+0x6d2b79f5)>>>0;return x%n};
  const hard=KV.get('solved',[]).length>40?3:2,A=DATA.puz.filter(p=>p[0]==1),B=DATA.puz.filter(p=>p[0]==2),C=DATA.puz.filter(p=>p[0]==hard),T=DATA.tac,out=[];for(const l of[A,T,B,T,C]){let p;do p=l[rnd(l.length)];while(out.includes(p));out.push(p)}return out}
const WEEK=()=>[...Array(7)].map((_,i)=>new Date(2024,0,1+i).toLocaleDateString(LOCALE[LG],{weekday:LG=='en'?'short':'narrow'}));   // 월요일부터
function drawHome(){if(!G||!ART)return;const d=KV.get('study',[]),les=nextLes(),q=daily(),sv=new Set(KV.get('solved',[])),done=q.filter(p=>sv.has(p[1])).length,dn=due().length,n=streak(),days=KV.get('days',[]),log=KV.get('log',[]),first=!d.length&&!days.length&&!log.length;
  const c=G.mode!='puz'?G:store.get('resume',null),going=c&&c.moves.length&&!c.resign&&!c.flag&&!(c==G&&ended&&G.mode!='view'),b=(k,t,x='')=>`<button data-h="${k}" class="${x}">${t}</button>`,lt=les&&(les[1]||d.length?_('이어서 배우기'):_('첫 강의 보기'));
  $('heroP').textContent=going?(c.mode=='view'?_`기보를 보고 있었습니다. 모두 ${c.moves.length}수입니다.`:c.mode=='ai'?_`${foeName(c.level)} 상대와 ${c.moves.length}수째 두고 있습니다.`:_`둘이서 ${c.moves.length}수째 두고 있습니다.`):first?_('규칙을 몰라도 괜찮습니다. 첫 강의부터 판을 보며 읽어 드립니다.'):n>1?_`${n}일째 이어서 두고 있습니다. 오늘도 한 판 두어 볼까요?`:_('오늘도 한 판 두어 볼까요?');
  $('heroA').innerHTML=going?b('resume',c.mode=='view'?_('이어 보기'):_('이어 두기'),'go')+b('new',_('새 대국')):first&&cfg.level==1?b('lesson',lt||_('첫 강의 보기'),'go')+b('new',_('새 대국')):b('new',_('대국 시작'),'go')+(les?b('lesson',lt):'');
  const t=new Date,mon=new Date(t);mon.setDate(t.getDate()-(t.getDay()+6)%7);const wk=WEEK().map((w,i)=>{const x=new Date(mon);x.setDate(mon.getDate()+i);const k=dayOf(x);return`<i class="${days.includes(k)?'on':k==dayOf()?'now':''}">${w}</i>`}).join('');
  const w=log.filter(x=>x.r>0).length,l=log.filter(x=>x.r<0).length,rec=store.get('rec',{});
  $('homeB').innerHTML=`<div class="tri"><section><h2>${_('오늘의 문제')}</h2><div class="oc" aria-label="${_`다섯 문제 중 ${done}문제 풀이`}">${q.map((p,i)=>`<i class="${sv.has(p[1])?'on':''}">${i+1}</i>`).join('')}</div><p>${done==5?_('오늘 문제를 모두 풀었습니다.'):_('날마다 바뀌는 외통과 전술 다섯 문제입니다.')}</p>${b('daily',done==5?_('다시 풀기'):done?_('이어서 풀기'):_('문제 풀기'))}${dn?b('drill',_`내 실수 ${dn}개 다시 풀기`):''}</section>
   <section><h2>${les?lesT(LESSONS[les[0]]):_('강의를 모두 마쳤습니다')}</h2><p>${les?lesD(LESSONS[les[0]])+T().dot:_('보고 싶은 강의를 골라 다시 볼 수 있습니다.')}</p><p>${_`${LESSONS.length}강 중 ${LESSONS.filter(x=>d.includes(x.t)).length}강을 마쳤습니다.`}</p>${les?b('lesson',lt):`<button data-go="lec">${_('강의 목록')}</button>`}</section>
   <section><h2>${_('이번 주')}</h2><div class="oc">${wk}</div><p>${log.length?_`지금까지 ${log.length}판 두어 ${wdl(w,0,l)}입니다.`:_('대국을 마치거나 강의, 문제를 끝낸 날에 불이 켜집니다.')}</p><button data-go="stat">${_('내 기록 보기')}</button></section></div>
   <section class="foes"><h2>${_('상대 고르기')}</h2><p>${_('졸부터 궁까지 열 명입니다. 이긴 상대에는 전적이 밝게 표시됩니다.')}</p><div id="foes">${FOE.map((f,i)=>{if(!f)return'';const r=rec[i];return`<button data-lv="${i}"><img src="${art(f[0])}" alt="">${foeName(i)}<small class="${r?.[0]?'w':''}">${r?wdl(r[0],0,r[2]):_`${i}단계`}</small></button>`}).join('')}</div></section>`}
const openHome=()=>{drawHome();go('home')};
$('home').addEventListener('click',e=>{const f=e.target.closest('[data-lv]');if(f&&G)return openDlg(+f.dataset.lv);const k=e.target.closest('[data-h]')?.dataset.h;if(!k||!G)return;
  if(k=='new')return openDlg();if(k=='resume'){if(puz()){go('play',true);leavePuz()}else go('play');return}
  go('play',true);if(k=='daily')goDaily();else if(k=='drill')startPuz('drill',due(),0);else{const l=nextLes();openLesson(...l)}});

// ───────── 복기 총평 ─────────
function accuracy(cho){let t=0,n=0;for(let i=1;i<=last();i++)if(choTurn(i-1)==cho){t+=Math.max(0,Math.min(100,103.17*Math.exp(-4.354*Math.max(0,loss(i)))-3.17));n++}return n?Math.round(t/n):null}
function drawSum(){const el=$('sum'),on=G.best&&busy!='review'&&!line&&!puz();el.hidden=!on;if(!on)return;
  const lab=c=>!solo()?(shownName(G.names?.[c?0:1])||sideName(c)):(G.me=='cho')==c?_('나'):_('컴퓨터'),row=c=>{const a=accuracy(c),k=[0,0,0];for(let i=1;i<=last();i++)if(choTurn(i-1)==c){const m=lev(i)-1;if(m>=0)k[m]++}
    return`<div class="sb"><span></span><i><u style="width:${a}%"></u></i><b>${_`정확도 ${a}`}</b></div><p class="sm">${_`큰 실수 ${k[2]} · 실수 ${k[1]} · 아쉬운 수 ${k[0]}`}</p>`};
  // 승부처: 형세가 가장 크게 바뀐 수
  let bi=0,bd=.1;for(let i=1;i<=last();i++)if(loss(i)>bd){bd=loss(i);bi=i}
  const me=solo()?G.me=='cho':null,ph=[[],[],[]];if(me!=null)for(let i=1;i<=last();i++)if(mine(i))ph[phase(i)].push(loss(i));
  const av=ph.map(a=>a.length>3?a.reduce((x,y)=>x+Math.max(0,y),0)/a.length:-1),w=av.indexOf(Math.max(...av)),PH=[_('초반'),_('중반'),_('종반')],ok=av.filter(x=>x>=0).length>1&&av[w]>.012;
  const tx=me==null?'':ok?_`${PH[w]}에 손해가 가장 많았습니다.`+T().gap+[_('마, 면포, 안궁을 먼저 갖추는 데 집중해 보세요.'),_('두기 전에 상대가 무엇을 노리는지 한 번 더 살펴보세요.'),_('끝판에서는 장군이 되는 수와 궁의 도망길부터 찾아보세요.')][w]:_('처음부터 끝까지 고르게 두었습니다.');
  const top=!flipped();el.innerHTML=`<h3>${_('복기 총평')}</h3>${row(top)}${row(!top)}${tx?`<p>${tx}</p>`:''}${bi?`<button id="turn">${_`승부처 보기: ${bi}수째 ${esc(S[bi].kif)}`}</button>`:''}`;
  [top,!top].forEach((c,i)=>el.querySelectorAll('.sb span')[i].textContent=lab(c));if(bi)$('turn').onclick=()=>show(bi)}

// ───────── 판 꾸미기 ─────────
let ed=null;const toFen=(g,t)=>{const o=[];for(let r=9;r>=0;r--){let l='',n=0;for(let f=0;f<9;f++){const c=g[name(f,r)];if(c){l+=(n||'')+c;n=0}else n++}o.push(l+(n||''))}return o.join('/')+` ${t} - - 0 1`};
const inPal=(q,cho)=>{const[f,r]=sq(q);return f>=3&&f<=5&&(cho?r<=2:r>=7)};
function edErr(){const g=ed.g,v=Object.entries(g),n=c=>v.filter(x=>x[1]==c).length;if(n('K')!=1||n('k')!=1)return _('초와 한의 궁을 하나씩 놓으세요.');
  const lim={r:2,c:2,n:2,b:2,a:2,p:5};for(const c of'RCNBAPrcnbap')if(n(c)>lim[c.toLowerCase()])return T().tooMany(pn(c),lim[c.toLowerCase()]);
  const st=rules.state('janggicasual',toFen(g,ed.t=='w'?'b':'w'),[]);if(st.check)return _`${ed.t=='w'?_('한'):_('초')}의 궁이 이미 장군에 걸려 있습니다. 둘 차례를 바꾸거나 기물을 옮기세요.`;
  const s=rules.state('janggicasual',toFen(g,ed.t),[]);if(s.over||!s.moves.length)return _('이미 끝난 장면입니다.');return''}
function openEd(){if(busy=='ai'||busy=='coach'){tok++;busy='';brain.cancel()}$('dlg').close();closeTip();ed={g:{...S[view].g},t:S[view].fen.split(' ')[1],p:'R'};document.body.classList.add('inlec');drawEd();scrollTo(0,0)}
function closeEd(go){ed=null;endLine();document.body.classList.remove('inlec');$('edit').hidden=true;if(!go){draw();if(!ended&&G.mode!='view'&&!puz())next()}}
function drawEd(){line={lec:1,ed:1,at:0,k:0,m:[],title:_('판 꾸미기'),S:[{g:ed.g,fen:toFen(ed.g,ed.t),moves:[],banned:[],check:0}]};sel=null;$('edit').hidden=false;
  const b=c=>`<button data-c="${c}" class="${ed.p==c?'on':''}" aria-label="${sideName(isCho(c))} ${pn(c)}"><img src="${art(c)}" alt=""></button>`;
  $('edP').innerHTML=[...'KRCNBAPkrcnbap'].map(b).join('');$('edDel').classList.toggle('go',ed.p=='');$('edT').value=ed.t;const e=edErr();$('edMsg').textContent=e||_('준비됐습니다. 아래에서 고르세요.');$('edGo').disabled=$('edDuo').disabled=!!e;draw()}
function edTap(q){const g=ed.g,c=ed.p;if(!c||g[q]==c)delete g[q];else if(/[kKaA]/.test(c)&&!inPal(q,isCho(c))){$('edMsg').textContent=_('궁과 사는 자기 궁성 안에만 놓을 수 있습니다.');return}else{if(/k/i.test(c))for(const k in g)if(g[k]==c)delete g[k];g[q]=c}drawEd()}
$('edP').onclick=e=>{const c=e.target.closest('[data-c]')?.dataset.c;if(c){ed.p=c;drawEd()}};$('edDel').onclick=()=>{ed.p='';drawEd()};$('edT').onchange=e=>{ed.t=e.target.value;drawEd()};
$('edClr').onclick=()=>{ed.g={[name(4,1)]:'K',[name(4,8)]:'k'};drawEd()};$('edStd').onclick=()=>{ed.g=grid(startFen('마상상마','마상상마',''));ed.t='w';drawEd()};$('edX').onclick=()=>closeEd();$('edOpen').onclick=openEd;
function edStart(mode){const fen=toFen(ed.g,ed.t),me=$('edMe').value;closeEd(true);stop();G={mode,level:cfg.level,gid:newId(),clk:null,scored:1,me:mode=='duo'?'cho':me,rule:cfg.rule,fen,moves:[],ev:[],top:[]};memo={};sel=arrow=null;rebuild();save();draw();if(!ended)next()}
$('edGo').onclick=()=>edStart('ai');$('edDuo').onclick=()=>edStart('duo');

// ───────── 백업과 되살리기 ─────────
async function saveFile(nm,data,plain){const d=window.claude?.use?await claude.use('downloads'):null;if(d)await d.save({filename:nm.replace(/\.gib$/,'.txt'),data});
  else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([plain?data:'\ufeff'+data],{type:plain?'application/json':'text/plain'}));a.download=nm;a.click()}}
async function saveBlob(nm,b){const d=window.claude?.use?await claude.use('downloads'):null;if(d)return d.save({filename:nm,data:b});if(window.claude)throw Error('저장 기능 없음');const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=nm;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
const BK=['lib','drill','log','study','solved','days','at','auto','rec','cfg','opt','voice'];
$('bkSave').onclick=async()=>{const o={app:'janggi',v:1,at:dayOf()};for(const k of BK)o[k]=store.get(k,null);try{await saveFile(_`장기 백업 ${dayOf()}.json`,JSON.stringify(o),true);libMsg=_('백업 파일을 만들었습니다. 다른 기기에서 기보 파일 불러오기로 이 파일을 고르면 그대로 옮겨집니다.')}catch(e){libMsg=e?.code=='declined'?_('저장을 취소했습니다.'):_('여기서는 파일로 저장할 수 없습니다.')}drawLib()};
function restore(o){const n0=lib.length;if(Array.isArray(o.lib)){for(const x of o.lib)if(x?.id&&Array.isArray(x.moves)&&typeof x.fen=='string'&&!lib.some(y=>y.id==x.id)){delete x.cloud;lib.push(x);push(x)}lib.sort((a,b)=>b.at-a.at);keep()}
  for(const k of['drill','log'])if(Array.isArray(o[k]))KV.set(k,mergeId(KV.get(k,[]),o[k]).slice(-300));for(const k of['study','solved','days'])if(Array.isArray(o[k]))KV.set(k,[...new Set([...KV.get(k,[]),...o[k]])]);
  for(const k of['at','auto','rec'])if(o[k]!=null&&store.get(k,null)==null)store.set(k,o[k]);return _`백업을 불러왔습니다. 기보 ${lib.length-n0}판과 학습 기록을 더했습니다.`}
