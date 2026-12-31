{
const $=i=>document.getElementById(i), NS='http://www.w3.org/2000/svg';
const store={get(k,d){try{return JSON.parse(localStorage.getItem('janggi.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('janggi.'+k,JSON.stringify(v));return true}catch{if(!full&&k!='opt'){full=true;snack(_('이 브라우저에 저장하지 못했습니다. 저장 공간이 찼거나 비공개 창일 수 있습니다. 기보함에서 전체 백업을 받아 두세요.'),9e3)}return false}}};
const VER='2.1';let full=false,snT=0;
function snack(t,ms=3200){const e=$('snack');e.textContent=t;e.hidden=false;clearTimeout(snT);snT=setTimeout(()=>e.hidden=true,ms)}
// 생긴 오류를 모아 두었다가 설정의 '문제 신고'에서 복사하게 한다. 어디로도 보내지 않는다.
const ERR=[],logErr=(w,e)=>{ERR.push(`${new Date().toISOString()} ${w}: ${e?.message||e}`);if(ERR.length>30)ERR.shift()};
addEventListener('error',e=>logErr('page',e.message));addEventListener('unhandledrejection',e=>logErr('promise',e.reason));

/*TALK*/
// ───────── 엔진 연결 ─────────
// 규칙 판정은 화면 쪽 인스턴스가 바로 하고, 수읽기는 별도 워커가 맡는다.
// [이름, 실력값, 읽는 깊이, 아무 수나 둘 확률, 신경망 사용]. 이웃한 단계의 차이가 고르도록 서로 두게 해서 맞췄다(tools/calib.js).
const LEVELS=[null,['입문',-20,'depth 1',.5,0],['초보',-20,'depth 1',.2,0],['초급',-8,'depth 3',0,0],['초중급',-4,'depth 3',0,0],['중급',-2,'depth 4',0,0],['중상급',2,'depth 5',0,0],['상급',5,'depth 5',0,0],['고수',7,'depth 6',0,1],['최고수',14,'depth 8',0,1],['장기왕',20,'movetime 4000',0,1]];
function wrapEngine(m,lines){
  const raw=m.cwrap('jg_cmd',null,['string']),had={};let net=false;
  const cmd=c=>{const o=/^setoption name (UCI_Variant|MultiPV|Use NNUE|Skill Level) /.exec(c);if(o){if(had[o[1]]==c)return;had[o[1]]=c}raw(c)}, st=m.cwrap('jg_state','string',[]);m._jg_init();
  return{load(b){const f='/janggi-9991472750de.nnue';m.FS.writeFile(f,b);raw('setoption name EvalFile value '+f);net=true},
    state(rule,fen,moves){cmd('setoption name UCI_Variant value '+rule);cmd(posCmd(fen,moves));return JSON.parse(st())},
    go(q){cmd('setoption name UCI_Variant value '+q.rule);cmd('setoption name Skill Level value '+q.skill);cmd('setoption name MultiPV value '+(q.multi||1));cmd('setoption name Use NNUE value '+(net&&q.nn!==0));cmd(posCmd(q.fen,q.moves));lines.length=0;cmd('go '+q.go);
      let best=null;const top=[];
      for(const l of lines){const s=/ multipv (\d+) score (cp|mate) (-?\d+)( \w+bound)?.* pv (.+)$/.exec(l);
        if(s&&(!s[4]||!top[s[1]-1]))top[s[1]-1]={cp:s[2]=='cp'?+s[3]:null,mate:s[2]=='mate'?+s[3]:null,pv:s[5].trim().split(' ').slice(0,10)};
        const b=/^bestmove (\S+)/.exec(l);if(b)best=b[1]}
      return{id:q.id,best,cp:top[0]?.cp??null,mate:top[0]?.mate??null,pv:top[0]?.pv||[],top:top.filter((x,i)=>x&&top.findIndex(y=>y&&y.pv[0]==x.pv[0])==i)}}};
}
const posCmd=(f,m)=>'position fen '+f+(m.length?' moves '+m.join(' '):'');
async function bytes(){const b=Uint8Array.from(atob($('wasm').textContent.trim()),c=>c.charCodeAt(0));
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}
class Thinker{
  constructor(bin,local){this.bin=bin;this.local=local;this.wait=new Map;this.n=0;
    this.url=URL.createObjectURL(new Blob([$('engine').textContent,'\nconst posCmd='+posCmd+';\n'+wrapEngine+`
let ready;onmessage=e=>{const d=e.data;if(d.bin){const L=[];ready=JanggiEngine({wasmBinary:d.bin,print:s=>L.push(s),printErr(){}}).then(m=>wrapEngine(m,L));return}if(d.net){ready.then(g=>g.load(d.net));return}ready.then(g=>postMessage(g.go(d))).catch(x=>postMessage({id:d.id,fail:String(x)}))}`],{type:'text/javascript'}));
    this.spawn()}
  spawn(){try{this.w=new Worker(this.url);this.w.onmessage=e=>{const r=this.wait.get(e.data.id);this.wait.delete(e.data.id);r?.(e.data)};
      this.w.onerror=()=>{this.w=null;const old=[...this.wait.values()];this.wait.clear();old.forEach(r=>r(null))};this.w.postMessage({bin:this.bin});if(this.net)this.w.postMessage({net:this.net})}catch{this.w=null}}
  useNet(b){this.net=b;this.w?.postMessage({net:b})}
  // 엔진이 멈추거나 답이 없으면 새로 띄워 한 번 더 묻고, 그래도 안 되면 화면 쪽 엔진으로 얕게 읽는다
  async ask(q,again){if(!this.w)return new Promise(r=>setTimeout(()=>{try{r(this.local.go({...q,nn:0,go:/movetime|nodes/.test(q.go)?'nodes 30000':q.go}))}catch(e){logErr('엔진',e);r(null)}},60));
    q={...q,id:++this.n};const lim=(+/movetime (\d+)/.exec(q.go)?.[1]||0)+25e3;let tm;
    const r=await new Promise(r=>{this.wait.set(q.id,r);tm=setTimeout(()=>{if(this.wait.delete(q.id))r({fail:'timeout'})},lim);this.w.postMessage(q)});clearTimeout(tm);
    if(!r?.fail)return r;logErr('엔진',r.fail);if(this.dead)return null;this.w?.terminate();this.w=null;const old=[...this.wait.values()];this.wait.clear();old.forEach(f=>f({fail:'restart'}));if(!this.w)this.spawn();if(again)this.w=null;return this.ask(q,true)}
  quit(){this.dead=true;this.w?.terminate();this.w=null;URL.revokeObjectURL(this.url);const old=[...this.wait.values()];this.wait.clear();old.forEach(r=>r(null))}
  cancel(){if(!this.wait.size)return;this.w?.terminate();const old=[...this.wait.values()];this.wait.clear();old.forEach(r=>r(null));this.spawn()}
}

// ───────── 장기 상수 ─────────
const FORM={'상마상마':'bnbn','마상마상':'nbnb','마상상마':'nbbn','상마마상':'bnnb'};
const RULES=[['janggimodern','빅장 없음 (온라인 장기 방식)'],['janggi','빅장이면 점수로 승부'],['janggitraditional','빅장이면 무승부']];
const RND='무작위';
const HANDI=[['','없음'],['b','상 하나'],['n','마 하나'],['c','포 하나'],['r','차 하나'],['rn','차와 마'],['rc','차와 포'],['rr','차 둘']];
const VAL={r:13,c:7,n:5,b:3,a:3,p:2,k:0};
const HJ={R:'車',C:'包',N:'馬',B:'象',A:'士',P:'卒',K:'楚',r:'車',c:'包',n:'馬',b:'象',a:'士',p:'兵',k:'漢'};
const HG={R:'차',C:'포',N:'마',B:'상',A:'사',P:'졸',K:'초',r:'차',c:'포',n:'마',b:'상',a:'사',p:'병',k:'한'};
const isCho=c=>c<'a';
const sq=s=>[s.charCodeAt(0)-97,+s.slice(1)-1];           // [줄 0-8, 단 0-9] 초 진영이 단 0
const parts=u=>/^([a-i]\d+)([a-i]\d+)/.exec(u).slice(1);
const name=(f,r)=>'abcdefghi'[f]+(r+1);
function grid(fen){const g={};fen.split(' ')[0].split('/').forEach((row,i)=>{let f=0;for(const c of row){if(c>'0'&&c<='9')f+=+c;else g[name(f++,9-i)]=c}});return g}
function points(g){let c=0,h=1.5;for(const p of Object.values(g))isCho(p)?c+=VAL[p.toLowerCase()]:h+=VAL[p];return[c,h]}
function startFen(cho,han,handi,handiHan){
  const row=f=>'r'+f[0]+f[1]+'a1a'+f[2]+f[3]+'r';
  const h=[...FORM[han]].reverse().join('');              // 한은 맞은편에서 보므로 좌우를 뒤집는다
  let back=[row(h),row(FORM[cho])],can=['1c5c1','1c5c1'];const i=handiHan?0:1;
  for(const p of handi)if(p=='c')can[i]=can[i].replace('c','1');else back[i]=back[i].replace(p,'1');
  const fix=s=>s.replace(/\d+/g,d=>[...d].reduce((a,b)=>a+ +b,0));
  return `${fix(back[0])}/4k4/${fix(can[0])}/p1p1p1p1p/9/9/P1P1P1P1P/${fix(can[1]).toUpperCase()}/4K4/${fix(back[1]).toUpperCase()} w - - 0 1`}
const co=s=>{const[f,r]=sq(s);return`${(10-r)%10}${f+1}`};  // 기보 좌표: 단(위에서 1…9, 0) + 줄(1…9)
function kif(u,g){const[a,b]=parts(u);return kifText(g[a],co(a),co(b))}

// ───────── 상태 ─────────
let rules,brain,S=[],view=0,sel=null,arrow=null,busy='',tok=0,ended=null,G=null;
let line=null;                                             // 복기에서 재생 중인 가상 수순
const opt=Object.assign({arrows:false,skin:'wood',hangul:false,sound:true,voice:true,vol:.8,bar:true,dots:true},store.get('opt',{}));
let cfg=Object.assign({mode:'ai',level:3,side:'cho',mine:'마상상마',theirs:RND,handi:'',rule:'janggimodern',auto:false,clock:''},store.get('cfg',{}));
const save=()=>{if(!puz())store.set('game',G)};
const last=()=>S.length-1, live=()=>view==last();
const choTurn=i=>(i%2==0)!=(G.fen.split(' ')[1]=='b');       // 접장기 기보는 한이 먼저 두기도 한다
const solo=()=>G.mode=='ai', puz=()=>G.mode=='puz';
const myTurn=()=>!ended&&live()&&!(puz()&&(G.puz.done||choTurn(last())!=(G.me=='cho')))&&(!solo()||choTurn(last())==(G.me=='cho'));
const flipped=()=>line?.lec?!!line.flip:G.me=='han'&&(solo()||puz());
const sideName=c=>c?_('초'):_('한');
const win=(r,cho)=>{if(!r)return null;const v=r.mate!=null?(r.mate>0?1:0):1/(1+Math.exp(-(r.cp??0)/350));return cho?v:1-v};  // 초 기준 0…1

function rebuild(){S=[];for(let i=0;i<=G.moves.length;i++)S.push(snap(i));view=last();judge()}
function snap(i){const s=rules.state(G.rule,G.fen,G.moves.slice(0,i));s.g=grid(s.fen);if(i)s.kif=kif(G.moves[i-1],S[i-1].g);return s}
function judge(){
  const s=S[last()];ended=null;
  if(puz())return;
  if(G.flag){ended={r:G.flag=='cho'?-1:1,why:_`${sideName(G.flag=='cho')}의 시간이 다 됐습니다.`};return}
  if(G.mode=='view'){ended={r:G.r||0,why:G.res?_`기록된 결과는 '${shownName(G.res)}'입니다.`:_('결과가 적혀 있지 않은 기보입니다.')};return}
  if(G.resign)ended={r:G.resign=='cho'?-1:1,why:_`${sideName(G.resign=='cho')}가 기권했습니다.`};
  else if(s.over){const[c,h]=points(s.g),sc=_`점수는 초 ${c}, 한 ${h}입니다.`,p=G.moves.slice(-2);
    const passes=p.length==2&&p.every(u=>{const[a,b]=parts(u);return a==b});
    const pts=!/traditional|casual/.test(G.rule);
    ended={r:s.result,why:s.over=='mate'?_('외통수로 끝났습니다.'):(s.over=='agree'?(passes?_('양쪽이 한수씩 쉬었습니다.'):_('빅장입니다.')):s.rule50>=100?_('오랫동안 잡은 기물이 없습니다.'):_('같은 수순이 반복됐습니다.'))+(pts&&(s.over=='agree'||s.rule50>=100||s.result)?T().gap+sc:'')}}
}

const wipe=n=>{delete G.best;delete G.pv;delete G.mt;G.ev.length=Math.min(G.ev.length,n+1);(G.top??=[]).length=Math.min(G.top.length,n+1);memo={}};
const shown=()=>line?line.S[line.k]:S[view];
const shownMove=()=>line&&line.k?line.m[line.k-1]:G.moves[(line?line.at:view)-1];
const shownCho=()=>shown().fen.split(' ')[1]=='w';
let memo={};

// ───────── 판 그리기 ─────────
const X=f=>80+100*(flipped()?8-f:f), Y=r=>80+100*(flipped()?r:9-r);
const SIZE={k:49,r:44,c:44,n:44,b:44,a:36,p:36};
let ART=null,nodes=[],skinNow='';
function blobs(o){for(const k in o)if(typeof o[k]=='object')blobs(o[k]);else{const b=atob(o[k].split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);o[k]=URL.createObjectURL(new Blob([u],{type:'image/webp'}))}return o}
const art=c=>ART[opt.skin][opt.hangul?'kor':'han'][c];
function sprite(c){const k=SIZE[c.toLowerCase()]/82;return`<image href="${art(c)}" x="${-100*k}" y="${-100*k}" width="${208*k}" height="${208*k}"/>`}
function initBoard(){ART=blobs(JSON.parse($('art').textContent));$('board').innerHTML='<image id="bg" width="960" height="1100"/><g id="co"></g><g id="un"></g><g id="pc"></g><g id="ov"></g>'}
// 알은 지우고 다시 그리지 않고 같은 알을 옮긴다. 그래서 움직임이 이어져 보인다.
function setPieces(g){
  const skin=opt.skin+opt.hangul;if(skin!=skinNow){nodes.forEach(n=>n.el.innerHTML=sprite(n.c));skinNow=skin}
  const left={...g},keep=[],free=[];
  for(const n of nodes)if(left[n.s]==n.c){delete left[n.s];keep.push(n)}else free.push(n);
  for(const[q,c]of Object.entries(left)){let i=free.findIndex(n=>n.c==c),n;
    if(i>=0){n=free.splice(i,1)[0];$('pc').append(n.el)}
    else{const el=document.createElementNS(NS,'g');el.innerHTML=sprite(c);$('pc').append(el);n={c,el}}
    n.s=q;keep.push(n)}
  free.forEach(n=>{n.el.style.opacity=0;setTimeout(()=>n.el.remove(),200)});nodes=keep;
  for(const n of nodes){const[f,r]=sq(n.s),up=n.s==sel;n.el.style.transform=`translate(${X(f)}px,${Y(r)-(up?7:0)}px) scale(${up?1.1:1})`}
}
function drawBoard(){
  const s=shown(),g=s.g,N=opt.skin=='nacre';let h='';
  if($('bg').getAttribute('href')!=ART[opt.skin].board)$('bg').setAttribute('href',ART[opt.skin].board);
  const lab=(x,y,t)=>(N?`<circle cx="${x}" cy="${y-6}" r="13" fill="#1d0c10"/>`:'')+`<text x="${x}" y="${y}">${t}</text>`;
  for(let f=0;f<9;f++)h+=lab(X(f),1049,f+1);for(let r=0;r<10;r++)h+=lab(17,Y(r)+6,(10-r)%10);
  $('co').innerHTML=`<g font-size="19" text-anchor="middle" fill="${N?'#f0e2dc':'#f0cf94'}">${h}</g>`;h='';
  const u=shownMove(),ring=(q,R,c,w,o=1)=>{const[f,r]=sq(q);return`<circle cx="${X(f)}" cy="${Y(r)}" r="${R}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`};
  if(u){const[a,b]=parts(u);for(const q of new Set([a,b])){const[f,r]=sq(q);h+=`<circle cx="${X(f)}" cy="${Y(r)}" r="${q==b?55:30}" fill="${N?'#ffe9a8':'#fff6c4'}" opacity="${N?.38:.62}"/>`}}
  const M=line?.marks;if(M&&line.k==line.S.length-1)for(const k of(M.h||'').split(' ').filter(Boolean))h+=ring(sqk(k),54,N?'#ffd76a':'#e07a00',7);
  if(sel)h+=ring(sel,56,N?'#bfeee4':'#0a5a4e',6);
  if(s.check){const k=Object.keys(g).find(q=>g[q]==(shownCho()?'K':'k'));h+=ring(k,60,'#ff2a2a',9,.9)}
  $('un').innerHTML=h;setPieces(g);h='';
  if(sel&&opt.dots)for(const m of s.moves){const[a,b]=parts(m);if(a!=sel||b==a)continue;const[f,r]=sq(b),ban=s.banned.includes(m);
    h+=ban?`<path d="M${X(f)-14} ${Y(r)-14}l28 28m0 -28l-28 28" stroke="#d5242b" stroke-width="7"/>`:g[b]?ring(b,53,N?'#bfeee4':'#0a5a4e',7):`<circle cx="${X(f)}" cy="${Y(r)}" r="14" fill="${N?'#bfeee4':'#0a5a4e'}" stroke="${N?'#0d3a34':'#e9fffa'}" stroke-width="3"/>`}
  if(M&&line.k==line.S.length-1){if(M.go)for(const m of s.moves){const[a,b]=parts(m);if(a!=sqk(M.go)||a==b)continue;const[f,r]=sq(b);h+=g[b]?ring(b,53,N?'#bfeee4':'#0a5a4e',7):`<circle cx="${X(f)}" cy="${Y(r)}" r="15" fill="${N?'#bfeee4':'#0a5a4e'}" stroke="${N?'#0d3a34':'#e9fffa'}" stroke-width="3"/>`}
    for(const x of(M.a||'').split(' ').filter(Boolean))h+=arrowSvg(uk(x.replace(/^[rg]/,'')),14,.85,x[0]=='r'?'#d5242b':x[0]=='g'?'#0a8a5c':N?'#5aa9ff':'#0b57c9')}
  if(!line){if(arrow)h+=arrowSvg(arrow.m,17,.92,arrow.c);
    else{const t=tops();[...t].map((x,i)=>[x,i]).reverse().forEach(([x,i])=>{h+=`<g data-t="${i}">`+arrowSvg(x.m,[22,13,8][i],[.92,.72,.55][i],N?'#5aa9ff':'#0b57c9')+'</g>'})}}
  if(opt.danger&&!line&&!s.check&&!s.over&&busy!='ai'&&G.mode!='view'&&!puz()){const c=solo()?G.me=='cho':shownCho();for(const[q,x]of Object.entries(threats(s,!c))){const[f,r]=sq(q),R=SIZE[g[q].toLowerCase()];h+=`<g transform="translate(${X(f)+R*.72} ${Y(r)-R*.78})"><circle r="15" fill="#e01b22" stroke="#fff" stroke-width="3"/><path d="M0 -8V2M0 6.5V7.5" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`}}
  if(kc&&document.activeElement==$('board')){const[f,r]=sq(kc);h+=`<rect x="${X(f)-52}" y="${Y(r)-52}" width="104" height="104" rx="8" fill="none" stroke="#fff" stroke-width="9"/><rect x="${X(f)-52}" y="${Y(r)-52}" width="104" height="104" rx="8" fill="none" stroke="#0b57c9" stroke-width="5"/>`}
  $('ov').innerHTML=h;
}
// 지금 화살표로 보여 줄 추천 수
function tops(){if(!opt.arrows||line||arrow||busy=='ai'||busy=='review'||(live()&&G.mode!='view'&&!myTurn()))return[];const t=G.top?.[view]||[];return t.filter((x,i)=>!i||t[0].w-x.w<=.25)}
function arrowSvg(u,w,op,c){const[a,b]=parts(u).map(sq),x=X(a[0]),y=Y(a[1]),x2=X(b[0]),y2=Y(b[1]),d=Math.hypot(x2-x,y2-y);
  if(!d)return`<circle cx="${x}" cy="${y}" r="56" fill="none" stroke="${c}" stroke-width="${w*.6}" opacity="${op}"/>`;
  const ux=(x2-x)/d,uy=(y2-y)/d,H=w*1.5+14,W=w*.95+6,bx=x2-ux*H,by=y2-uy*H;
  return`<g opacity="${op.toFixed(2)}" fill="${c}"><path d="M${x+ux*22} ${y+uy*22}L${bx+ux*2} ${by+uy*2}" stroke="${c}" stroke-width="${w}"/><path d="M${x2} ${y2}L${bx-uy*W} ${by+ux*W}L${bx+uy*W} ${by-ux*W}Z"/></g>`}
function strip(el,cho){const s=shown(),pt=points(s.g)[cho?0:1];
  // 이 대국자가 잡은 기물
  const cnt=g=>Object.values(g).reduce((o,c)=>(o[c]=(o[c]||0)+1,o),{}),a=cnt(grid(G.fen)),b=cnt(s.g),got=[...(cho?'rcnbap':'RCNBAP')].flatMap(c=>Array(Math.max(0,(a[c]||0)-(b[c]||0))).fill(c));
  const human=!solo()||(G.me=='cho')==cho,nm=shownName(G.names?.[cho?0:1]),foe=!human&&!line?.lec,label=line?.lec?sideName(cho):puz()?((G.me=='cho')==cho?_`나 (${sideName(cho)})`:_`상대 (${sideName(cho)})`):!solo()?(nm?nm+PA(sideName(cho)):sideName(cho)):human?_`나 (${sideName(cho)})`:foeName(G.level)+PA(sideName(cho));
  el.dataset.c=cho?0:1;el.className='who'+((line||!ended||G.mode=='view')&&shownCho()==cho?' on':'');
  el.innerHTML=`<span class="av"><img src="${art(foe?FOE[G.level][0]:cho?'K':'k')}" alt=""></span><b></b><i>${foe?(busy=='ai'?`<span class="think" title="생각하고 있습니다"><u></u><u></u><u></u></span>`:_`${G.level}단계`):''}</i><span class="got">${(line?.lec||puz()?[]:got).map(c=>`<img src="${art(c)}" alt="${pn(c)}">`).join('')}</span>${G.clk&&!line?.lec?`<span class="ck">${clkTxt(cho?0:1)}</span>`:''}<span class="pt">${_`${pt}점`}</span>`;el.querySelector('b').textContent=label}
function draw(){
  drawBoard();const low=!flipped();strip($('bot'),low);strip($('top'),!low);
  const e=G.ev?.[view];$('bar').hidden=!opt.bar||puz()||!!line?.lec;$('bar').className=flipped()?'flip':'';if(e!=null)$('bar').firstChild.style.height=Math.round(4+92*e)+'%';
  const n=last(),t=myTurn()&&!busy;
  $('undo').disabled=!undoTo().ok||busy=='review';$('hint').disabled=!t;$('resign').disabled=!!ended||!n||busy=='review';
  $('pass').disabled=!t||!passMove();$('review').disabled=n<2||busy!=''||!ended&&solo()&&choTurn(n)!=(G.me=='cho');$('review').textContent=busy=='review'?_`분석 중 ${G.done}/${n+1}`:G.best?_('다시 분석'):_('복기 분석');
  $('fork').hidden=busy!=''||(live()&&G.mode!='view')||!!S[view].over;$('fork').textContent=G.mode=='view'?_('이 장면부터 컴퓨터와 두기'):_('이 장면부터 다시 두기');
  $('back').hidden=G.mode!='view'||!store.get('resume',null);
  document.querySelectorAll('#nav button').forEach(b=>b.disabled=/first|prev/.test(b.dataset.n)?!view:live());
  $('pz').hidden=!puz();$('acts').hidden=puz()||G.mode=='view'||!!(ended&&G.best);$('review').hidden=puz();if(puz()){$('fork').hidden=$('back').hidden=true;$('pzShow').disabled=busy=='puz'||G.puz.done;$('pzNext').textContent=G.puz.i+1<G.puz.list.length?_('다음 문제'):_('목록으로')}
  $('outs').hidden=puz()||!n;$('keep').hidden=G.mode=='view';
  drawLog();drawGraph();say();drawWhy();drawSum();drawBook();
}
function drawLog(){let h='';for(let i=1;i<=last();i++){if(i%2)h+=`<span>${(i+1)/2}</span>`;const m=mkTag(i);
    h+=`<button data-i="${i}" class="${i==view?'cur':''}" ${m?`title="${mark(i)}"`:''}>${S[i].kif}${S[i].check?LG=='ko'?' 장군':'+':''}${m?`<em>${m}</em>`:''}</button>`}
  $('log').innerHTML=h||`<p style="grid-column:1/4;margin:6px;color:var(--soft)">${_('둔 수가 여기에 차례로 적힙니다.')}</p>`;
  const c=$('log').querySelector('.cur');if(c){const L=$('log');L.scrollTop=c.offsetTop-L.offsetTop-L.clientHeight/2+18;L.scrollLeft=c.offsetLeft-L.offsetLeft-L.clientWidth/2+40}}
const loss=(i,D=G)=>!D.best||D.ev[i]==null||D.ev[i-1]==null||D.best[i-1]==G.moves[i-1]?0:(D.ev[i-1]-D.ev[i])*(choTurn(i-1)?1:-1);
const MK=['','아쉬운 수','실수','큰 실수'],lev=i=>{const d=loss(i);return d>.28?3:d>.14?2:d>.07?1:0},mark=i=>lev(i)&&_(MK[lev(i)]),mkTag=i=>LG=='en'?['','?!','?','??'][lev(i)]:mark(i);
const mine=i=>!solo()||choTurn(i-1)==(G.me=='cho');
function drawGraph(){const el=$('graph');el.toggleAttribute('hidden',!G.best);if(!G.best)return;const w=el.clientWidth||340,n=last()||1,x=i=>6+(w-12)*i/n,y=v=>90-84*v;
  const p=S.map((_,i)=>G.ev[i]==null?'':`${x(i).toFixed(1)} ${y(G.ev[i]).toFixed(1)}`).filter(Boolean).join('L');
  el.setAttribute('viewBox',`0 0 ${w} 96`);
  el.innerHTML=`<path d="M0 48H${w}" stroke="#83383f"/><path d="M${p}" fill="none" stroke="#bfeee4" stroke-width="2.5"/>`+S.map((_,i)=>loss(i)>.14?`<circle cx="${x(i)}" cy="${y(G.ev[i])}" r="4.5" fill="#ffc36b"/>`:'').join('')+`<path d="M${x(view)} 0V96" stroke="#fff3ea"/><text x="6" y="15" fill="#8fe0c4" font-size="13">${_('초 유리')}</text><text x="6" y="91" fill="#ffaaa6" font-size="13">${_('한 유리')}</text>`}
let note='';
function say(){let t;const s=S[view];
  if(line?.lec)t=line.title;
  else if(coach)t=_('잠깐! 이 수는 다시 생각해 보세요.');
  else if(line)t=line.k?`${line.title} ${line.k}/${line.m.length}: ${sideName(choTurn(line.at+line.k-1))} ${line.S[line.k].kif}`:line.title;
  else if(note)t=note;
  else if(busy=='review')t=_('처음부터 한 수씩 다시 읽고 있습니다.');
  else if(!live()||(ended&&G.best)){const bad=view&&mark(view);t=view?_`${view}수째 ${sideName(choTurn(view-1))} ${s.kif}.`:_('시작 장면입니다.');
    if(bad)t+=T().gap+['',_('아쉬운 수입니다.'),_('실수입니다.'),_('큰 실수입니다.')][lev(view)];else if(G.best&&view)t+=T().gap+(G.best[view-1]==G.moves[view-1]?_('가장 좋은 수입니다.'):_('괜찮은 수입니다.'));if(ended&&live())t=result()+T().gap+ended.why}
  else if(ended)t=result()+T().gap+ended.why;
  else if(busy=='ai')t=_('컴퓨터가 생각하고 있습니다…');
  else if(busy=='coach')t=_('코치가 방금 둔 수를 살펴보고 있습니다…');
  else if(busy=='puz')t=_('확인하고 있습니다…');
  else if(busy=='hint')t=_('좋은 수를 찾고 있습니다…');
  else t=(!solo()?_`${sideName(choTurn(last()))} 차례입니다.`:_('내 차례입니다.'))+(s.check?T().gap+_('장군을 막으세요.'):s.bikjang?T().gap+_('빅장입니다. 피하지 않으면 대국이 끝납니다.'):'');
  $('say').textContent=t}
const result=()=>G.mode=='view'?_('기보의 마지막 장면입니다.'):!ended.r?_('무승부입니다.'):!solo()?_`${sideName(ended.r>0)} 승리!`:(ended.r>0)==(G.me=='cho')?_('이겼습니다!'):_('졌습니다.');

// ───────── 왜 실수인가 ─────────
// 엔진이 읽은 수순을 규칙대로 따라가며, 실제로 확인되는 사실만 문장으로 만든다.
const who=cho=>!solo()?(cho?'cho':'han'):(G.me=='cho')==cho?'me':'cpu';                 // 설명문에서 가리키는 쪽
const val=c=>VAL[c.toLowerCase()];
const turnTo=(fen,cho)=>{const p=fen.split(' ');p[1]=cho?'w':'b';return p.join(' ')};
// 기물 q를 cho 쪽이 지금 잡을 수 있나
function takers(st,q,cho){const m=(choTurnOf(st)==cho?st:rules.state(G.rule,turnTo(st.fen,cho),[])).moves;return m.filter(u=>{const[a,b]=parts(u);return b==q&&a!=b})}
const choTurnOf=st=>st.fen.split(' ')[1]=='w';
const reach=(st,q)=>{const cho=isCho(st.g[q]);return(choTurnOf(st)==cho?st:rules.state(G.rule,turnTo(st.fen,cho),[])).moves.filter(u=>{const[a,b]=parts(u);return a==q&&b!=q}).length};
function walk(i,mv){ // i수째 장면에서 mv를 차례로 둔다
  const base=G.moves.slice(0,i),out=[S[i]],m=[],cap=[];
  for(const u of mv){const p=out.at(-1);if(p.over||!p.moves.includes(u))break;m.push(u);const s=rules.state(G.rule,G.fen,[...base,...m]);s.g=grid(s.fen);s.kif=kif(u,p.g);const[a,b]=parts(u);cap.push(a!=b&&p.g[b]||null);out.push(s)}
  while(m.length>1&&cap.at(-1)&&!out.at(-1).over){m.pop();cap.pop();out.pop()}   // 주고받는 도중에 끊긴 끝수는 뺀다
  return{at:i,S:out,m,cap}}
const net=(w,cho)=>w.cap.reduce((t,c)=>t+(c?(isCho(c)==cho?-val(c):val(c)):0),0);
const list=(w,mineCho)=>w.cap.filter(c=>c&&isCho(c)==mineCho).map(pn);
function trade(w,cho,rec){const lost=list(w,cho),got=list(w,!cho);return lost.length||got.length?T().trade(who(cho),lost,got,net(w,cho),rec):''}
// 상대가 되잡는 것까지 따져서, cho 쪽이 지금 잡으면 이득인 기물들: 자리 → {t,by,gain,u}
const thMemo=new Map;
function threats(st,cho){const fen=turnTo(st.fen,cho),key=G.rule+fen;if(thMemo.has(key))return thMemo.get(key);if(thMemo.size>3000)thMemo.clear();
  const out={},base=rules.state(G.rule,fen,[]);
  for(const u of base.moves){const[a,b]=parts(u),t=st.g[b];if(a==b||!t||t.toLowerCase()=='k')continue;
    const back=rules.state(G.rule,fen,[u]).moves.some(m=>parts(m)[1]==b&&parts(m)[0]!=b),gain=val(t)-(back?val(st.g[a]):0);
    if(gain>0&&!(out[b]?.gain>=gain))out[b]={t,by:st.g[a],gain,u}}
  thMemo.set(key,out);return out}
// i수째 장면에서 u를 두는 이유. 규칙으로 확인되는 것만 적는다.
function reasons(i,u,s1){
  const pre=S[i],cho=choTurn(i),opp=!cho,O=who(opp),[a,b]=parts(u),pc=pre.g[a],P=pn(pc),k=pc.toLowerCase(),cap=a!=b&&pre.g[b],out=[],L=T();
  if(a==b)return[L.pass()];
  if(cap)out.push(L.cap(O,pn(cap),!s1.over&&s1.moves.some(m=>parts(m)[1]==b&&parts(m)[0]!=b),val(cap)>val(pc)));
  if(s1.over=='mate')return[...out,L.mate()];
  if(pre.check)out.push(L.block());if(s1.check)out.push(L.check());
  if(!pre.check&&!s1.check){const t0=threats(pre,opp),t1=threats(s1,opp);
    if(t0[a]&&!t1[b])out.push(L.escape(O,P,pn(t0[a].by)));
    const saved=Object.entries(t0).filter(([q])=>q!=a&&q!=b&&!t1[q]&&s1.g[q]);
    if(saved.length)out.push(L.save(O,pn(saved[0][1].by),co(saved[0][0]),pn(saved[0][1].t)))}
  if(!s1.check){const m0=pre.check?{}:threats(pre,cho),m1=threats(s1,cho),nw=Object.entries(m1).filter(([q])=>!m0[q]).sort((x,y)=>y[1].gain-x[1].gain).slice(0,3).map(x=>[co(x[0]),pn(x[1].t)]);
    if(nw.length)out.push(nw.length>1?L.fork(nw):L.threat(...nw[0]))}
  if(!pre.check&&!s1.check&&out.length<3){
    const mob=(st,c)=>{const o={};for(const m of(choTurnOf(st)==c?st:rules.state(G.rule,turnTo(st.fen,c),[])).moves){const[x,y]=parts(m);if(x!=y)o[x]=(o[x]||0)+1}return o};
    const A=mob(pre,cho),B=mob(s1,cho),C=mob(pre,opp),D=mob(s1,opp);
    const best=Object.keys(s1.g).filter(q=>q!=b&&isCho(s1.g[q])==cho&&/[rcnb]/i.test(s1.g[q])).map(q=>[q,(B[q]||0)-(A[q]||0)]).sort((x,y)=>y[1]-x[1])[0];
    const worst=Object.keys(s1.g).filter(q=>isCho(s1.g[q])!=cho&&/[rcnb]/i.test(s1.g[q])&&pre.g[q]==s1.g[q]).map(q=>[q,(C[q]||0)-(D[q]||0)]).sort((x,y)=>y[1]-x[1])[0];
    if(best?.[1]>=2)out.push(L.open(co(best[0]),pn(s1.g[best[0]]),A[best[0]]||0,B[best[0]]));
    if(worst?.[1]>=3)out.push(L.jam(O,pn(s1.g[worst[0]]),C[worst[0]],D[worst[0]]||0));
    const[f,ra]=sq(b),[f0,r0]=sq(a),home=cho?0:9,adj=[f-1,f+1].filter(x=>x>=0&&x<9).map(x=>name(x,ra));
    if(k=='p'&&adj.some(q=>q!=a&&s1.g[q]==pc)&&!([f0-1,f0+1].some(x=>x>=0&&x<9&&pre.g[name(x,r0)]==pc)))out.push(L.pair(P));
    if(k=='c'&&f==4&&f0!=4)out.push(L.cannon());
    if(k=='n'&&r0==home&&ra!=home)out.push(L.horse());
    if(k=='k'&&ra==home&&r0!=home)out.push(L.king());
    if(k=='a'){const K=Object.keys(s1.g).find(q=>s1.g[q]==(cho?'K':'k')),[x,y]=sq(K);if(Math.max(abs(x-f),abs(y-ra))<=1)out.push(L.guard())}
    if(!out.length&&(B[b]||0)>(A[a]||0))out.push(L.mob(P,A[a]||0,B[b]))}
  return out}
const abs=Math.abs;
// 배치에서 나빠진 점: 둔 수의 장면을 그 전 장면, 그리고 좋은 수를 둔 장면과 견준다
function harm(pre,post,best,cho,ua,ub){const out=[],L=T(),O=who(!cho),P=cho?'P':'p',K=cho?'K':'k',A=cho?'A':'a',opp=!cho,home=cho?0:9;
  const pawns=g=>Object.keys(g).filter(q=>g[q]==P),lone=g=>pawns(g).filter(q=>{const[f,r]=sq(q);return![f-1,f+1].some(x=>x>=0&&x<9&&g[name(x,r)]==P)&&![[f-1,r-(cho?1:-1)],[f+1,r-(cho?1:-1)]].some(([x,y])=>x>=0&&x<9&&y>=0&&y<10&&g[name(x,y)]==P)});
  const l0=lone(pre.g),l1=lone(post.g),lb=best?lone(best.g):l0,nl=l1.filter(q=>!l0.includes(q)&&!lb.includes(q));
  if(nl.length)out.push(L.lone(co(nl[0]),pn(P)));
  const guard=g=>{const[x,y]=sq(Object.keys(g).find(q=>g[q]==K));return[Object.keys(g).filter(q=>g[q]==A&&Math.max(abs(sq(q)[0]-x),abs(sq(q)[1]-y))<=1).length,abs(y-home)]};
  const a=guard(pre.g),b=guard(post.g);if(b[1]>a[1])out.push(L.kingOut());else if(b[0]<a[0])out.push(L.guardsOff());
  const mid=name(4,cho?2:7),C=cho?'C':'c';if(pre.g[mid]==C&&post.g[mid]!=C)out.push(L.cannonOff());
  if(!pre.check&&!post.check){const t0=threats(pre,opp),t1=threats(post,opp),tb=best&&!best.over&&!best.check?threats(best,opp):{},nt=Object.entries(t1).filter(([q])=>!t0[q]&&!tb[q]).sort((x,y)=>y[1].gain-x[1].gain)[0];
    if(nt)out.push(L.newAtk(co(nt[0]),pn(nt[1].t),O,pn(nt[1].by)));
    const R=cho?'R':'r',mob=(st,q)=>reach(st,q);for(const q of Object.keys(post.g).filter(q=>post.g[q]==R&&pre.g[q]==R)){const x=mob(pre,q),y=mob(post,q);if(x-y>=4){out.push(L.rookJam(co(q),x,y));break}}}
  if(!out.length&&best&&!best.over){const dev=g=>Object.keys(g).filter(q=>isCho(g[q])==cho&&/[nb]/i.test(g[q])&&sq(q)[1]==home).length;if(dev(best.g)<dev(post.g))out.push(L.dev())}
  return out.slice(0,2)}
function explain(i,D=G){
  if(D==G&&memo[i])return memo[i];let kind='shape';const L=T(),cho=choTurn(i-1),opp=!cho,W=who(cho),O=who(opp),pre=S[i-1],post=S[i],u=G.moves[i-1],b=D.best[i-1],[ua,ub]=parts(u),out=[],d=loss(i,D);
  const pct=v=>Math.round(100*(cho?v:1-v));
  const bad=post.over?null:walk(i,D.pv[i]||[]),good=b?walk(i-1,D.pv[i-1]||[]):null,flawed=d>.07;
  if(flawed){
    out.push(L.drop(W,pct(D.ev[i-1]),pct(D.ev[i])));
    const om=D.mt[i],n=bad?net(bad,cho)+(pre.g[ub]&&ua!=ub?val(pre.g[ub]):0):0,rep=bad?.m[0],rk=rep&&kif(rep,post.g);
    if(om>0)kind='mate',out.push(L.canMate(O,rk,om));
    else if(rep&&n<0){
      const[ra,rb]=parts(rep),c0=bad.cap[0],by=pn(post.g[ra]),k2=bad.cap[2],chk=bad.S[1].check;
      if(c0&&rb==ub)kind='moved',out.push(L.moved(O,pn(c0),by));
      else if(c0){const was=!pre.check&&takers(pre,rb,opp).length;kind=was?'left':'opened';out.push(L[kind](O,pn(c0),by))}
      else{kind='later';const st=rules.state(G.rule,turnTo(bad.S[1].fen,opp),[]),hit=[...new Set(st.moves.filter(x=>{const[a,q]=parts(x);return a==rb&&q!=rb&&bad.S[1].g[q]&&val(bad.S[1].g[q])>=5}).map(x=>parts(x)[1]))].map(q=>pn(bad.S[1].g[q]));
        out.push(chk&&k2?L.chkLose(O,rk,pn(k2)):hit.length>1&&k2?L.multi(O,rk,hit):k2?L.next(O,rk,pn(k2)):L.later(O,rk))}
      const t=trade(bad,cho);if(t)out.push(t)}
    else{const f=ua!=ub&&!post.over?[reach(pre,ua),reach(post,ub)]:null,few=f&&f[1]<f[0];
      const gain=good?net(good,cho):0,sh=D.mt[i-1]>0||gain>Math.max(n,0)?[]:harm(pre,post,good?.S[1],cho,ua,ub);kind=D.mt[i-1]>0?'missmate':gain>Math.max(n,0)?'missgain':'shape';
      out.push([kind=='missmate'?L.missMate():kind=='missgain'?L.missGain():L.shape(),...sh,!sh.length&&few&&L.fewer(pn(pre.g[ua]),f[0],f[1]),ua==ub&&L.passed(),!sh.length&&!few&&ua!=ub&&rep&&!bad.S[1].check&&L.best(O,rk),rep&&bad.S[1].check&&L.canChk(O,rk)].filter(Boolean).join(L.gap))}
  }
  if(b&&(flawed||b==u)&&good?.m.length){
    const s1=good.S[1],gm=D.mt[i-1],why=reasons(i-1,b,s1);
    out.push((b==u?'':L.better(kif(b,pre.g))+L.gap)+(why.length?L.join(why):L.quiet()+L.dot));
    if(gm>0&&s1.over!='mate')out.push(L.mateFrom(gm,b==u));
    else if(net(good,cho)>0&&good.m.length>1)out.push(trade(good,cho));
  }
  const res={kind,out:out.map(L.fix),bad:flawed&&bad?.m.length?bad:null,good:b&&b!=u&&good?.m.length?good:null};if(D==G)memo[i]=res;return res}
// ───────── 추천 수 설명 카드 ─────────
let tip=null,tipT=0;const vars=new Map;
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function hoverHint(e,tap){const t=tops();if(!t.length)return;
  let i=e.target.closest?.('[data-t]')?.dataset.t;
  if(i==null){const b=$('board').getBoundingClientRect(),x=(e.clientX-b.left)/b.width*960,y=(e.clientY-b.top)/b.height*1100;let f=Math.round((x-80)/100),r=Math.round((y-80)/100);if(flipped())f=8-f;else r=9-r;const q=name(f,r);
    i=t.findIndex(x=>parts(x.m)[0]==q);if(i<0)i=t.findIndex(x=>parts(x.m)[1]==q);if(i<0){if(!tap)leaveTip();return}}
  clearTimeout(tipT);tipT=0;i=+i;if(tip&&tip.at==view&&tip.m==t[i].m)return;if(tip?.at==view&&!tap&&parts(tip.m)[0]==parts(t[i].m)[0]&&!e.target.closest?.('[data-t]'))return;openTip(i)}
const leaveTip=()=>{if(tip&&!tip.pin&&!tipT)tipT=setTimeout(closeTip,900)};
function closeTip(){clearTimeout(tipT);tipT=0;tip=null;$('tip').hidden=true}
function openTip(i,pin){const x=tops()[i];if(!x)return;tip={at:view,i,m:x.m,x,pin,v:0};drawTip();loadVars(tip)}
async function loadVars(t){const key=G.rule+S[t.at].fen+t.m;if(vars.has(key)){t.vars=vars.get(key);return drawTip()}
  const s1=walk(t.at,[t.m]).S[1];if(!s1||s1.over){t.vars=[];return drawTip()}
  const r=await brain.ask({rule:G.rule,fen:G.fen,moves:[...G.moves.slice(0,t.at),t.m],skill:20,multi:3,go:'movetime 900'});
  if(!r){t.vars=[];if(tip==t)drawTip();return}
  const top=r.top.map(y=>({pv:y.pv,w:1-win(y,true),mate:y.mate}));                // w는 추천 수를 둔 쪽 기준
  const v=top.filter((y,n)=>!n||y.w-top[0].w<=.45);vars.set(key,v);if(vars.size>200)vars.delete(vars.keys().next().value);
  t.vars=v;if(tip==t)drawTip()}
const feel=w=>w>.9?0:w>.68?1:w>.56?2:w>=.44?3:w>=.32?4:5;
// "컴퓨터가 A로 받으면, 내가 B로 …" 꼴의 설명
function story(w,cho,v){const L=T(),W=who(cho),O=who(!cho),rep=w.m[1],R=w.S[2],ans=w.m[2],same=u=>parts(u)[0]==parts(u)[1];
  if(!rep)return L.feel(feel(v.w));
  const rc=w.cap[1],ac=w.cap[2],out=[L.story({o:O,w:W,rep:kif(rep,w.S[1].g),rc:rc&&pn(rc),rpass:same(rep),rchk:R.check,ans:ans&&kif(ans,R.g),ac:ac&&pn(ac),re:ans&&parts(ans)[1]==parts(rep)[1],apass:ans&&same(ans),over:ans&&w.S[3].over=='mate',check:ans&&w.S[3].check})];
  if(v.mate!=null&&v.mate<0)out.push(L.mateIn(W,-v.mate));
  else{const tr=trade(w,cho,net(w,cho)>=4&&v.w<.56);if(tr)out.push(tr);out.push(L.after(W,feel(v.w)))}
  return L.fix(out.join(L.gap))}
function mini(st,mv,cap,label,k){const g=st.g;let h='';for(let i=0;i<10;i++)h+=`M80 ${80+100*i}H880`;for(let i=0;i<9;i++)h+=`M${80+100*i} 80V980`;h+='M380 80L580 280M580 80L380 280M380 780L580 980M580 780L380 980';
  let o=`<path d="${h}" stroke="#8a5a2c" stroke-width="5" fill="none"/>`;const[a,b]=parts(mv).map(sq);
  o+=`<circle cx="${X(a[0])}" cy="${Y(a[1])}" r="40" fill="#fff3b0"/><circle cx="${X(b[0])}" cy="${Y(b[1])}" r="66" fill="#fff3b0"/>`;
  for(const[q,c]of Object.entries(g)){const[f,r]=sq(q),R=/k/i.test(c)?50:/[ap]/i.test(c)?38:46;o+=`<circle cx="${X(f)}" cy="${Y(r)}" r="${R}" fill="${isCho(c)?'#0a6a50':'#b4161b'}"/><text x="${X(f)}" y="${Y(r)+R*.46}" font-size="${R*1.3}" text-anchor="middle" fill="#fff" font-weight="700">${(opt.hangul?HG:HJ)[c]}</text>`}
  if(a[0]!=b[0]||a[1]!=b[1])o+=arrowSvg(mv,20,.85,'#0b57c9');
  return`<button class="fr" data-k="${k}"><svg viewBox="20 20 920 1020" aria-hidden="true"><rect x="20" y="20" width="920" height="1020" rx="20" fill="#ecc58a"/>${o}</svg><span>${label}</span></button>`}
function drawTip(){const t=tip;if(!t)return;const el=$('tip'),cho=choTurn(t.at),pre=S[t.at],list=tops();
  const v=t.vars?.[t.v],w=walk(t.at,v?[t.m,...v.pv]:t.x.pv.length?t.x.pv:[t.m]),s1=w.S[1];t.w=w;
  const rs=reasons(t.at,t.m,s1),pct=Math.round(100*t.x.w);
  const pick=[...new Set([1,2,3,w.m.length])].filter(k=>k<=w.m.length).slice(0,4);
  el.innerHTML=`<div class="tabs">${list.map((x,i)=>`<button data-i="${i}" class="${x.m==t.m?'on':''}">${i+1}. ${kif(x.m,pre.g)}</button>`).join('')}<button data-x class="ib" aria-label="${_('설명 닫기')}">${icon('x')}</button></div>
  <h2>${T().acts(who(cho),esc(kif(t.m,pre.g)))}</h2><p class="pc">${_`이길 가능성 약 ${pct}%`}${t.x.mate>0?CM()+_`${t.x.mate}수 안에 외통`:''}</p>
  <ul>${(rs.length?rs:[T().quiet()]).map(x=>`<li>${x}${T().dot}</li>`).join('')}</ul>
  ${s1.over?'':`<h3>${_('다음에 벌어질 일')}</h3>`+`<div class="film">${pick.map(k=>mini(w.S[k],w.m[k-1],w.cap[k-1],`${k}. ${sideName(choTurn(t.at+k-1))} ${w.S[k].kif}`,k)).join('')}</div><button data-p class="go">${_('판에서 이 수순 재생')}</button><h3>${_('상대가 어떻게 받느냐에 따라')}</h3>`+(t.vars?t.vars.map((v,i)=>{const wv=walk(t.at,[t.m,...v.pv]),slip=i&&v.w-t.vars[0].w>.1;return`<button class="var ${i==t.v?'on':''}" data-v="${i}"><b>${i?(slip?_('상대가 실수하면'):_('다르게 받으면')):_('상대의 가장 좋은 응수')}</b>${story(wv,cho,v)}</button>`}).join(''):`<p class="wait">${_('상대의 응수를 읽고 있습니다…')}</p>`)}
  `;
  el.hidden=false}
$('tip').onclick=e=>{if(!tip)return;const b=e.target.closest('button');tip.pin=true;clearTimeout(tipT);tipT=0;if(!b)return;const d=b.dataset;
  if('x'in d)closeTip();else if(d.i)openTip(+d.i,true);else if(d.v){tip.v=+d.v;drawTip()}
  else{const w=tip.w,k=+d.k;closeTip();if(k){endLine();line={...w,k,title:_('추천 수순')};sel=null;draw()}else playLine(w,_('추천 수순'))}};
$('tip').onpointerenter=()=>{clearTimeout(tipT);tipT=0};$('tip').onpointerleave=e=>{if(e.pointerType=='mouse')leaveTip()};
$('board').addEventListener('pointermove',e=>{if(G&&e.pointerType=='mouse')hoverHint(e)});$('board').addEventListener('pointerleave',e=>{if(e.pointerType=='mouse')leaveTip()});

const nextBad=()=>S.findIndex((_,i)=>i>view&&mark(i)&&mine(i));
const arrowCoach=()=>{};
function drawWhy(){$('cobox').hidden=!coach;if(coach){$('coText').innerHTML=explain(coach.i,coach.D).out.map(t=>`<p>${t}</p>`).join('');arrowCoach()}const el=$('why'),on=(G.best||line)&&!line?.lec&&!puz()&&busy!='review';el.hidden=!on;if(!on)return;
  const e=G.best&&view?explain(view):null,nb=G.best?nextBad():-1,c=[0,0,0];if(G.best)for(let i=1;i<=last();i++)if(mine(i)){const k=lev(i)-1;if(k>=0)c[k]++}
  if(G.best)$('whyText').innerHTML=(e?.out.length?e.out:[view?'':solo()?_`나는 큰 실수 ${c[2]}번, 실수 ${c[1]}번, 아쉬운 수 ${c[0]}번이 있었습니다.`:_`이 판에는 큰 실수 ${c[2]}번, 실수 ${c[1]}번, 아쉬운 수 ${c[0]}번이 있었습니다.`]).filter(Boolean).map(t=>`<p>${t}</p>`).join('');
  $('seeBad').hidden=!e?.bad;$('seeGood').hidden=!e?.good;$('nextBad').disabled=nb<0;$('nextBad').hidden=!G.best;if(!G.best){$('whyText').textContent=_('앞으로 벌어질 수순을 미리 보는 중입니다.')}$('nextBad').textContent=nb<0?_('남은 실수 없음'):_('다음 실수');$('lineBack').hidden=!line}
let lt=0;
function playLine(w,title){clearTimeout(lt);closeTip();const t=line={...w,k:0,title};sel=null;draw();
  const step=()=>{if(line!=t||t.k>=t.m.length)return;t.k++;clack(!!t.cap[t.k-1]);draw();lt=setTimeout(step,1100)};lt=setTimeout(step,500)}
const endLine=()=>{clearTimeout(lt);line=null};

// ───────── 소리 ─────────
// 두꺼운 나무판에 나무알이 닿는 소리를 여러 울림을 겹쳐 만든다. [진동수, 세기, 사라지는 시간]
let ac,out,hits=null;
const MODES=[[172,.9,.050],[415,.62,.034],[905,.5,.022],[1460,.42,.015],[2310,.3,.010],[3620,.2,.006],[5200,.12,.004]];
function audio(){ac??=new AudioContext;if(ac.state=='suspended')ac.resume();if(!out){const c=ac.createDynamicsCompressor();c.threshold.value=-3;c.knee.value=3;c.ratio.value=8;out=ac.createGain();out.connect(c).connect(ac.destination)}out.gain.value=opt.vol;return ac}
function tone(sec,f){const b=ac.createBuffer(1,sec*ac.sampleRate|0,ac.sampleRate),d=b.getChannelData(0);f(d,ac.sampleRate);let m=0;for(const x of d)m=Math.max(m,Math.abs(x));for(let i=0;i<d.length;i++)d[i]*=.9/m;return b}
const wood=(k,body)=>tone(.3,(d,R)=>{for(const[f,a,t]of MODES){const w=2*Math.PI*f*k/R,q=f<300?a*body:a,ph=0;for(let i=0;i<d.length;i++)d[i]+=q*Math.sin(w*i+ph)*Math.exp(-i/(t*R))}for(let i=0;i<R*.004;i++)d[i]+=(Math.random()*2-1)*.8*(1-i/(R*.004))});
function hitAt(b,t,g,rate=1){const n=ac.createBufferSource(),v=ac.createGain();n.buffer=b;n.playbackRate.value=rate;v.gain.value=g;n.connect(v).connect(out);n.start(t)}
function clack(hard){if(!opt.sound)return;try{audio();hits??=[wood(1,1),wood(1.09,.8),wood(.8,1.7),wood(1.9,.2)];const t=ac.currentTime+.004,j=.96+Math.random()*.08;
  if(hard){hitAt(hits[3],t,.5,j);hitAt(hits[2],t+.055,1,j)}else hitAt(hits[Math.random()*2|0],t,.8,j)}catch{}}
// 가야금처럼 뜯는 소리: 이기면 올라가고 지면 내려온다
function jingle(won){if(!opt.sound)return;try{audio();const N=won?[293.7,349.2,392,440,523.3,587.3]:[440,392,349.2,293.7],t0=ac.currentTime+.25;
  N.forEach((f,i)=>{const last=i==N.length-1,b=tone(last?2.2:1.2,(d,R)=>{const n=Math.round(R/f),q=Array.from({length:n},()=>Math.random()*2-1);for(let k=0;k<2;k++)for(let j=0;j<n;j++)q[j]=(q[j]+q[(j+1)%n])/2;for(let j=0;j<d.length;j++){const a=j%n,v=q[a];d[j]=v*Math.min(1,(d.length-j)/(R*.1));q[a]=.4985*(v+q[(a+1)%n])}});hitAt(b,t0+i*(won?.13:.24),.5)})}catch{}}
function shout(t){const e=$('toast');e.textContent=t;e.classList.remove('show');void e.offsetWidth;e.classList.add('show');
  if(opt.sound&&opt.voice)try{const u=new SpeechSynthesisUtterance(t);u.lang=LOCALE[LG];u.rate=1.1;u.volume=opt.vol;speechSynthesis.cancel();speechSynthesis.speak(u)}catch{}}

// ───────── 대국 진행 ─────────
const passMove=()=>S[last()].moves.find(m=>{const[a,b]=parts(m);return a==b});
function play(u,human){
  const was=S[last()],cap=was.g[parts(u)[1]];endLine();wipe(G.moves.length);G.moves.push(u);S.push(snap(G.moves.length));
  view=last();sel=arrow=null;note='';closeTip();clkStop();judge();save();const s=S[view],still=parts(u)[0]==parts(u)[1];
  if(!still)clack(!!cap);tell(T().told({w:who(choTurn(view-1)),kif:s.kif,cap:cap&&!still&&pn(cap),check:s.check,why:ended?ended.why:''}));
  if(ended){finish()}else if(s.check)shout(_('장군!'));else if(was.check)shout(_('멍군!'));else if(s.bikjang)shout(_('빅장!'));else if(still)shout(_('한수쉼'));
  draw();if(!ended){if(human&&solo()&&opt.coach)coachCheck();else next()}
}
function finish(){if(s0().over=='mate')shout(_('외통!'));
  if(G.mode=='ai'&&!G.scored){G.scored=1;didToday();logGame();autoLevel();save();const r=store.get('rec',{}),k=r[G.level]??=[0,0,0];k[!ended.r?1:(ended.r>0)==(G.me=='cho')?0:2]++;store.set('rec',r)}
  const my=G,t=tok;setTimeout(()=>{if(G==my&&tok==t&&ended)showEnd()},s0().over=='mate'?1000:300)}
const s0=()=>S[last()];
const wdl=(w,d,l)=>d?_`${w}승 ${d}무 ${l}패`:_`${w}승 ${l}패`;
function showEnd(){const r=store.get('rec',{})[G.level];$('end').querySelector('h2').textContent=result();$('end').classList.toggle('won',!!ended.r&&(!solo()||(ended.r>0)==(G.me=='cho')));
  $('end').querySelector('p').textContent=ended.why+(G.mode=='ai'&&r?T().gap+_`${G.level}단계 전적은 ${wdl(r[0],r[1],r[2])}입니다.`:'')+lvMsg;$('end').hidden=false;const w=!solo()?1:ended.r?((ended.r>0)==(G.me=='cho')?1:0):-1;if(w>=0)jingle(!!w)}
function next(){if(puz()||pg!='play')return;if(solo()&&choTurn(last())!=(G.me=='cho'))aiMove();else look()}
async function aiMove(){
    busy='ai';draw();const t=tok,L=LEVELS[G.level],t0=performance.now(),st=s0();
    let r;if(Math.random()<L[3]){const m=st.moves.filter(u=>{const[a,b]=parts(u);return a!=b&&!st.banned.includes(u)});r={best:m[Math.random()*m.length|0]}}
    if(!r?.best&&G.level>3){const u=bookPick();if(u)r={best:u}}
    if(!r?.best)r=await brain.ask({rule:G.rule,fen:G.fen,moves:G.moves,skill:L[1],go:G.clk&&G.level>9?'movetime 2500':L[2],nn:L[4]});
    await new Promise(z=>setTimeout(z,Math.max(0,650-(performance.now()-t0))));
    if(t!=tok)return;busy='';
    if(!r?.best||!s0().moves.includes(r.best)){note=_('컴퓨터가 수를 찾지 못했습니다. 무르기를 눌러 다시 시도해 주세요.');return draw()}
    play(r.best)}
// 자동 난이도: 도움 없이 이기면 오르고, 지면 내려간다
let lvMsg='';
function autoLevel(){lvMsg='';if(!G.auto)return;const w=!ended.r?0:(ended.r>0)==(G.me=='cho')?1:-1,helped=opt.arrows||(G.help||0)>1;let a=store.get('auto',G.level);if(w>0&&!helped)a+=.7;else if(w<0)a-=.5;a=Math.max(1,Math.min(10,a));store.set('auto',a);const n=Math.round(a);
  lvMsg=n!=G.level?T().gap+_`다음 대국은 ${n}단계로 둡니다.`:w>0&&helped?T().gap+_('도움을 받아 둔 판이라 단계는 그대로입니다.'):''}
// 보고 있는 장면을 분석한다: 형세 막대, 그리고 켜져 있으면 추천 수 화살표
let lk=0;
function look(){clearTimeout(lk);lk=setTimeout(async()=>{
  if(!G||busy||line||puz())return;const t=tok,i=view,arr=opt.arrows;G.top??=[];
  if(S[i].over||(live()&&ended&&!arr&&G.mode!='view')||(live()&&!ended&&!myTurn()))return;
  if(arr?G.top[i]?.[0]?.pv:!opt.bar||G.ev[i]!=null)return;
  const r=await brain.ask({rule:G.rule,fen:G.fen,moves:G.moves.slice(0,i),skill:20,multi:arr?3:1,go:arr?'movetime 900':'nodes 40000'});
  if(t!=tok||!r||G.moves.length<i)return;
  if(G.ev[i]==null)G.ev[i]=win(r,choTurn(i));
  if(arr)G.top[i]=r.top.slice(0,3).map(x=>({m:x.pv[0],w:win(x,true),pv:x.pv,mate:x.mate}));   // w는 둘 차례인 쪽 기준
  save();if(view==i&&!busy)draw();else if(!busy)look()},view==last()?0:220)}
function stop(){tok++;dropCrew();coach=null;endLine();closeTip();busy='';note='';brain.cancel();$('end').hidden=true}
function undoTo(){let n=G.moves.length;if(!n||G.mode=='view'||puz())return{ok:false};if(!solo()||G.resign)return{ok:true,n:G.resign?n:n-1};
  const mine=i=>choTurn(i)==(G.me=='cho');do n--;while(n>0&&!mine(n));return{ok:mine(n),n}}
function cut(n){stop();G.moves.length=n;wipe(n);delete G.resign;delete G.flag;S.length=n+1;view=n;sel=arrow=null;judge();save();draw();if(!ended)next()}
async function hint(){busy='hint';G.help=(G.help||0)+1;const t=tok;draw();const r=await brain.ask({rule:G.rule,fen:G.fen,moves:G.moves,skill:20,go:'movetime 1500'});if(t!=tok)return;busy='';
  if(r?.best){arrow={m:r.best,c:'#0b57c9'};G.ev[last()]=win(r,choTurn(last()));note=parts(r.best)[0]==parts(r.best)[1]?_('지금은 한수 쉬는 것이 좋습니다.'):_`훈수: ${kif(r.best,s0().g)}`}draw()}
let crews=[];const dropCrew=()=>{crews.forEach(c=>c.quit());crews=[]};
async function review(){stop();busy='review';const t=tok,n=last(),best=[],ev=[],pv=[],mt=[];G.done=0;wipe(n);arrow=null;draw();
  // 엔진을 여러 개 띄워 나누어 읽는다
  const cn=Math.max(1,Math.min(4,(navigator.hardwareConcurrency||2)-1,(navigator.deviceMemory||8)<4?2:4,Math.ceil(n/8))),crew=[brain];for(let k=1;k<cn;k++){const c=new Thinker(brain.bin,rules);if(!c.w)break;if(brain.net)c.useNet(brain.net);crew.push(c)}
  crews=crew.slice(1);const share=async(jobs,f)=>{let k=0,ok=true;await Promise.all(crew.map(async c=>{while(ok&&k<jobs.length){const j=jobs[k++];if(!await f(c,j))ok=false}}));return ok&&t==tok};
  const read=async(c,i,go)=>{if(S[i].over){ev[i]=S[i].result?(S[i].result>0?1:0):.5;return true}
    const r=await c.ask({rule:G.rule,fen:G.fen,moves:G.moves.slice(0,i),skill:20,go});if(t!=tok)return false;
    if(r){ev[i]=win(r,choTurn(i));best[i]=r.best;pv[i]=r.pv;mt[i]=r.mate}return true};
  const bar=(a,b,x)=>$('review').textContent=`${x} ${a}/${b}`;
  if(!await share([...Array(n+1).keys()],async(c,i)=>{const ok=await read(c,i,'nodes 50000');if(ok)bar(++G.done,n+1,_('분석 중'));return ok}))return dropCrew();
  // 실수로 보이는 곳은 더 깊이 읽어 확인한다
  const sus=[];for(let i=1;i<=n;i++)if(best[i-1]!=G.moves[i-1]&&(ev[i-1]-ev[i])*(choTurn(i-1)?1:-1)>.06)sus.push(i);
  const deep=[...new Set(sus.flatMap(i=>[i-1,i]))];let dn=0;if(!await share(deep,async(c,i)=>{const ok=await read(c,i,'nodes 250000');if(ok)bar(++dn,deep.length,_('실수 확인 중'));return ok}))return dropCrew();dropCrew();
  Object.assign(G,{ev,best,pv,mt});memo={};busy='';save();const add=logReview();if(add)note=_`실수한 장면 ${add}개를 연습 문제로 넣었습니다.`;if(G.item)putItem({...lib.find(x=>x.id==G.item),an:{ev,best,pv,mt}});view=0;const bad=nextBad();view=last();
  if(bad>0){const m=note;show(bad);if(m){note='';$('say').textContent+=T().gap+m}}else if(!note){note=_('뚜렷한 실수가 없습니다.');draw()}}
function show(i){i=Math.max(0,Math.min(last(),i));const fwd=!line&&i==view+1;endLine();view=i;sel=null;note='';arrow=i&&mark(i)?{m:G.best[i-1],c:'#0a7a50'}:null;
  closeTip();if(fwd)clack();draw();look()}
function begin(){stop();const c=cfg,pick=f=>f==RND?Object.keys(FORM)[Math.random()*4|0]:f;
  const me=c.mode=='duo'?'cho':c.side=='rand'?(Math.random()<.5?'cho':'han'):c.side,mine=pick(c.mine),th=pick(c.theirs);
  G={mode:c.mode,level:c.auto?Math.round(store.get('auto',c.level)):c.level,auto:!!c.auto,gid:newId(),clk:clkInit(c.clock),handi:c.mode=='ai'?c.handi:'',me,rule:c.rule,fen:startFen(me=='cho'?mine:th,me=='cho'?th:mine,c.mode=='ai'?c.handi:'',me=='cho'),moves:[],ev:[],top:[]};memo={};
  sel=arrow=null;rebuild();save();draw();next()}

// ───────── 조작 ─────────
const ptAt=e=>{const b=$('board').getBoundingClientRect();return[(e.clientX-b.left)/b.width*960,(e.clientY-b.top)/b.height*1100]};
const sqAt=([px,py])=>{let f=Math.round((px-80)/100),r=Math.round((py-80)/100);if(f<0||f>8||r<0||r>9)return null;if(flipped())f=8-f;else r=9-r;return name(f,r)};
const canAct=()=>ed||lec||!(busy||line||!myTurn());
function tapSq(q){if(ed)return edTap(q);if(lec)return lecTap(q);const s=s0(),c=s.g[q];note='';
  if(sel&&q!=sel){const u=s.moves.find(m=>{const p=parts(m);return p[0]==sel&&p[1]==q});
    if(u){if(s.banned.includes(u)&&s.banned.length<s.moves.length){note=_('같은 수를 계속 반복할 수 없습니다. 다른 수를 두세요.');return draw()}return puz()?puzMove(u):play(u,true)}}
  if(c&&isCho(c)==choTurn(last())&&q!=sel){sel=q;if(!s.moves.some(m=>{const p=parts(m);return p[0]==q&&p[1]!=q}))note=s.check?_('이 기물로는 장군을 막을 수 없습니다.'):_('이 기물은 지금 갈 곳이 없습니다.')}
  else sel=null;draw()}
// 누르거나 끌어서 둔다. 끌 수 있는 알을 잡았을 때만 화면 스크롤을 막는다.
let grab=null;const mySq=q=>{const s=shown();return q&&s.g[q]&&!ed&&isCho(s.g[q])==shownCho()&&(!lec||lec.S[lec.n].ask&&!lec.done)};
$('board').addEventListener('touchstart',e=>{if(!G||!canAct()||e.touches.length>1)return;if(mySq(sqAt(ptAt(e.touches[0]))))e.preventDefault()},{passive:false});
$('board').addEventListener('pointerdown',e=>{if(!G||e.button)return;grab={id:e.pointerId,x:e.clientX,y:e.clientY,q:sqAt(ptAt(e)),on:false}});
addEventListener('pointermove',e=>{const d=grab;if(!d||e.pointerId!=d.id)return;if(!d.on){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<9||!canAct()||!mySq(d.q))return;d.on=true;if(sel!=d.q)tapSq(d.q);d.n=nodes.find(n=>n.s==d.q);if(!d.n){grab=null;return}d.n.el.style.transition='none';$('pc').append(d.n.el)}
  const[x,y]=ptAt(e);d.n.el.style.transform=`translate(${x}px,${y-(e.pointerType=='mouse'?0:46)}px) scale(1.16)`;d.t=sqAt([x,y])});
const drop=e=>{const d=grab;if(!d||e.pointerId!=d.id)return;grab=null;if(d.n)d.n.el.style.transition='';if(e.type=='pointercancel'){if(d.on)draw();return}
  if(d.on){if(d.t&&d.t!=d.q&&shown().moves.some(m=>{const p=parts(m);return p[0]==d.q&&p[1]==d.t}))tapSq(d.t);else if(lec&&d.t&&d.t!=d.q){sel=null;draw()}else draw();return}
  if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>14||!$('board').contains(e.target))return;if(e.pointerType!='mouse'&&!lec&&!ed)hoverHint(e,true);if(d.q&&canAct())tapSq(d.q)};
addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
$('undo').onclick=()=>{const u=undoTo();if(u.ok){G.help=(G.help||0)+1;cut(u.n)}};
$('hint').onclick=hint;$('pass').onclick=()=>{const u=passMove();if(u&&myTurn()&&!busy)puz()?puzMove(u):play(u,true)};
let sure=0;$('resign').onclick=()=>{if(!sure){sure=setTimeout(()=>{sure=0;$('resign').lastChild.textContent=_('기권')},3000);$('resign').lastChild.textContent=_('정말요?');return}
  clearTimeout(sure);sure=0;$('resign').lastChild.textContent=_('기권');stop();G.resign=!solo()?(choTurn(last())?'cho':'han'):G.me;view=last();sel=arrow=null;judge();save();finish();draw()};
$('review').onclick=review;$('nextBad').onclick=()=>show(nextBad());$('lineBack').onclick=()=>show(view);
$('seeBad').onclick=()=>playLine(explain(view).bad,_('실수한 뒤의 수순'));$('seeGood').onclick=()=>playLine(explain(view).good,_('좋은 수를 뒀을 때'));
$('fork').onclick=()=>{const n=view;if(G.mode=='view'){const me=choTurn(n)?'cho':'han';stop();G={mode:'ai',level:cfg.level,me,rule:'janggimodern',fen:G.fen,moves:G.moves.slice(0,n),ev:[],top:[]};memo={};sel=arrow=null;store.set('resume',null);rebuild();G.gid=newId();save();draw();if(!ended)next();else finish()}else cut(n)};
$('back').onclick=()=>{const g=store.get('resume',null);if(!g)return;stop();G=g;store.set('resume',null);memo={};sel=arrow=null;rebuild();save();draw();if(!ended)next()};
$('log').onclick=e=>{const b=e.target.closest('[data-i]');if(b&&busy!='review')show(+b.dataset.i)};
$('graph').onclick=e=>{const b=$('graph').getBoundingClientRect();show(Math.round((e.clientX-b.left-6)/(b.width-12)*last()))};
$('nav').onclick=e=>{const n=e.target.closest('button')?.dataset.n;if(n&&busy!='review')show({first:0,prev:view-1,next:view+1,last:last()}[n])};
addEventListener('keydown',e=>{if(pg!='play'||document.querySelector('dialog[open]')||ed||!G||busy=='review'||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  if(lec){if(e.key=='ArrowRight')$('lecNx').click();else if(e.key=='ArrowLeft'&&lec.n)lecShow(lec.n-1);else if(e.key=='Escape')closeLesson();else return;e.preventDefault();return}
  if(document.activeElement==$('board')&&boardKey(e))return;
  if(e.key=='ArrowLeft'&&view){show(view-1);e.preventDefault()}if(e.key=='ArrowRight'&&!live()){show(view+1);e.preventDefault()}if(e.key=='Escape'){sel=null;closeTip();draw()}});
$('endNew').onclick=()=>openDlg();$('endAgain').onclick=()=>begin();$('endClose').onclick=()=>{$('end').hidden=true};$('endReview').onclick=()=>{$('end').hidden=true;review()};

// ───────── 자판과 화면 읽기 프로그램 ─────────
let kc=null;const tell=t=>{$('live').textContent=t};
const sayAt=q=>{const c=shown().g[q],to=sel&&q!=sel&&shown().moves.some(m=>{const p=parts(m);return p[0]==sel&&p[1]==q});return[co(q)+' '+(c?`${sideName(isCho(c))} ${pn(c)}`:_('빈자리')),q==sel?_('골랐습니다'):to?_('갈 수 있습니다'):''].filter(Boolean).join(CM())};
function boardKey(e){const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];kc??=name(4,flipped()?8:1);
  if(d){const s=flipped()?-1:1,[f,r]=sq(kc);kc=name(Math.max(0,Math.min(8,f+d[0]*s)),Math.max(0,Math.min(9,r+d[1]*s)));drawBoard();tell(sayAt(kc))}
  else if(e.key=='Enter'||e.key==' '){if(canAct()){const n=G.moves.length;tapSq(kc);if(G.moves.length==n)tell(T().join([sayAt(kc)])+(note?T().gap+note:''))}}else return false;e.preventDefault();return true}
$('board').onfocus=()=>{if($('board').matches(':focus-visible')){kc??=name(4,flipped()?8:1);if(G)drawBoard()}else kc=null};$('board').onblur=()=>{if(G&&ART)drawBoard()};

// ───────── 그림과 글로 내보내기 ─────────
const load=u=>new Promise((r,j)=>{const i=new Image;i.onload=()=>r(i);i.onerror=j;i.src=u});
async function picture(){const st=shown(),g=st.g,T=92,B=70,c=document.createElement('canvas');c.width=960;c.height=1100+T*2+B;const x=c.getContext('2d'),N=opt.skin=='nacre';x.fillStyle='#471018';x.fillRect(0,0,c.width,c.height);
  x.drawImage(await load(ART[opt.skin].board),0,T,960,1100);const at=(f,r)=>[X(f),Y(r)+T];
  x.font='19px JU,sans-serif';x.textAlign='center';x.fillStyle=N?'#f0e2dc':'#f0cf94';for(let f=0;f<9;f++)x.fillText(f+1,X(f),1049+T);for(let r=0;r<10;r++)x.fillText((10-r)%10,17,Y(r)+6+T);
  const u=shownMove();if(u){const[a,b]=parts(u);for(const q of new Set([a,b])){x.globalAlpha=N?.38:.62;x.fillStyle='#ffe9a8';x.beginPath();x.arc(...at(...sq(q)),q==b?55:30,0,7);x.fill()}x.globalAlpha=1}
  const im={};for(const k of new Set(Object.values(g)))im[k]=await load(art(k));for(const[q,k]of Object.entries(g)){const s=SIZE[k.toLowerCase()]/82,[a,b]=at(...sq(q));x.drawImage(im[k],a-100*s,b-100*s,208*s,208*s)}
  const pt=points(g),who=(cho,y)=>{x.textAlign='left';x.fillStyle='#fff3ea';x.font='bold 34px '+getComputedStyle(document.body).fontFamily;x.fillText(document.querySelector(`.who[data-c="${cho?0:1}"] b`).textContent,28,y);x.textAlign='right';x.font='700 34px '+getComputedStyle(document.documentElement).getPropertyValue('--serif');x.fillText(_`${pt[cho?0:1]}점`,932,y)},low=!flipped();who(!low,58);who(low,1100+T+58);
  x.textAlign='left';x.fillStyle='#e9c5bc';x.font='26px '+getComputedStyle(document.body).fontFamily;x.fillText(view?_`${view}수째 ${shown().kif||''}`:_('시작 장면'),28,1100+T*2+38);x.textAlign='right';x.font='700 28px '+getComputedStyle(document.documentElement).getPropertyValue('--serif');x.fillText(_('한국 장기'),932,1100+T*2+38);
  return new Promise(r=>c.toBlob(r,'image/png'))}
$('shot').onclick=async()=>{const nm=_`장기 ${dayOf()} ${view}수.png`;try{const b=await picture(),f=new File([b],nm,{type:'image/png'});if(!window.claude&&matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]}))await navigator.share({files:[f],title:_('한국 장기')});else{await saveBlob(nm,b);snack(_('판 그림을 저장했습니다.'))}}catch(e){if(e?.name!='AbortError'&&e?.code!='declined'){logErr('그림',e);snack(_('여기서는 그림을 저장할 수 없습니다.'))}}};
$('copy').onclick=async()=>{const p=G.names||[solo()?(G.me=='cho'?'나':cpuName(G.level)):'초',solo()?(G.me=='han'?'나':cpuName(G.level)):'한'],H=LG=='ko'?['초대국자','한대국자']:['Cho','Han'];
  const t=H.map((h,i)=>`[${h} "${LG=='ko'?p[i]:shownName(p[i])}"]\n`).join('')+`[FEN "${G.fen}"]\n`+G.moves.map((u,i)=>{const[a,b]=parts(u);return`${i+1}. ${LG=='ko'?S[i+1].kif:kifStd(S[i].g[a],co(a),co(b))}`}).join(' ');
  try{await navigator.clipboard.writeText(t);snack(_('기보를 복사했습니다. 붙여넣으면 다시 열 수 있습니다.'))}catch{snack(_('여기서는 복사할 수 없습니다. 기보함의 파일로 저장을 써 주세요.'))}};
const cpuName=n=>'컴퓨터 '+n+'단계';                       // 저장용 이름: 보일 때 shownName으로 바꾼다
$('keep').onclick=()=>{const had=lib.some(x=>x.fen==G.fen&&x.moves.join()==G.moves.join());if(had)return snack(_('이미 기보함에 있는 판입니다.'));putItem(curItem());snack(_('기보함에 넣었습니다.'))};

// 새 대국 창
const SEG={mode:[['ai','컴퓨터와'],['duo','둘이서']],side:[['cho','초 (먼저)'],['han','한 (나중)'],['rand','무작위']],mine:Object.keys(FORM).map(f=>[f,f]),theirs:[...Object.keys(FORM),RND].map(f=>[f,f])};
const sel1=(id,l)=>{const v=$(id).value;$(id).innerHTML=l.map(([k,t])=>`<option value="${k}">${_(t)}</option>`).join('');$(id).value=v||''};
function buildDlg(){document.querySelectorAll('[data-k]').forEach(el=>{const k=el.dataset.k,v=$('form')[k]?.value;if(SEG[k])el.innerHTML=SEG[k].map(([v,t],i)=>`<label><input type="radio" name="${k}" id="${k}-${i}" value="${v}">${_(t)}</label>`).join('');if(v)$('form')[k].value=v});
  sel1('handi',HANDI);sel1('rule',RULES);sel1('clock',Object.entries(CLK).sort((a,b)=>(a[0]!='')-(b[0]!='')).map(([v,t])=>[v,t[0]]))}
const form=$('form');
const going=()=>G&&(G.mode=='ai'||G.mode=='duo')&&!ended&&G.moves.length>5;
function sync(){$('start').textContent=going()?_('두던 판을 접고 새로 시작'):_('대국 시작');$('level').disabled=$('auto').checked;const ai=form.mode.value=='ai';document.querySelectorAll('.ai').forEach(e=>e.hidden=!ai);$('lvout').textContent=_`${$('level').value}단계 ${foeName($('level').value)}`;if($('auto').checked){const n=Math.round(store.get('auto',cfg.level));$('level').value=n;$('lvout').textContent=''}
  drawFoes();$('myt').textContent=ai?_('내 차림 (왼쪽부터)'):_('초 차림 (왼쪽부터)');$('opt').textContent=ai?_('상대 차림'):_('한 차림')}
form.oninput=sync;
function openDlg(lv){for(const k in SEG)form[k].value=cfg[k];$('level').value=lv||cfg.level;$('handi').value=cfg.handi;$('rule').value=cfg.rule;$('auto').checked=cfg.auto&&!lv;if(lv)form.mode.value='ai';$('clock').value=cfg.clock;sync();$('dlg').showModal()}
$('new').onclick=()=>G&&openDlg();$('cancel').onclick=()=>$('dlg').close();
form.onsubmit=()=>{for(const k in SEG)cfg[k]=form[k].value;cfg.auto=$('auto').checked;cfg.clock=$('clock').value;if(!cfg.auto){cfg.level=+$('level').value;store.set('auto',cfg.level)}cfg.handi=$('handi').value;cfg.rule=$('rule').value;store.set('cfg',cfg);store.set('seen',1);go('play',true);begin()};
new ResizeObserver(()=>G&&drawGraph()).observe($('graph'));
addEventListener('resize',()=>{if(G&&pg=='play')drawLog()});

/*LIB*/
/*STUDY*/
// ───────── 시작 ─────────
async function loadNet(){ // 신경망은 뒤에서 받는다. 못 받으면 기본 평가로 둔다.
  try{const r=await fetch('janggi-net.bin');if(!r.ok)throw 0;const b=new Uint8Array(await r.arrayBuffer());if(b.length<1e7)throw 0;brain.useNet(b);netOn=1}catch{netOn=2}netMsg()}
let netOn=0;const netMsg=()=>$('net').textContent=[_('장기용 신경망을 받고 있습니다…'),_('장기용 신경망이 켜져 있습니다.'),_('신경망을 받지 못해 기본 평가로 둡니다.')][netOn];
const hot=window.claude?.hot;
async function boot(d){
  applyLang();
  initBoard();
  try{const bin=await bytes(),L=[];rules=wrapEngine(await JanggiEngine({wasmBinary:bin,print:s=>L.push(s),printErr(){}}),L);brain=new Thinker(bin,rules);loadNet()}
  catch(e){console.error(e);$('heroP').textContent=_('수읽기 엔진을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 열어 주세요. 그래도 안 되면 최신 크롬이나 엣지, 사파리를 써 주세요.');$('heroA').innerHTML=`<button class="go" onclick="location.reload()">${_('다시 열기')}</button>`;return}
  G=d?.G??store.get('game',null);
  try{if(!G?.fen)throw 0;G.ev??=[];G.top??=[];if(!G.pv)delete G.best;rebuild();if(puz())throw 0;draw();if(opt.book)setTimeout(indexOwn,1500)}catch{begin()}syncOpt();
  hot?.snapshot?.(()=>({G,pg,tab}));cloud();
  drawHome();if(d?.G&&d.pg){tab=d.tab||tab;if(d.pg=='learn')drawLearn();if(d.pg=='lib')drawLib();go(d.pg)}else{paint();intro()}
}
hot?.ready?hot.ready(boot):boot(hot?.data);
}
