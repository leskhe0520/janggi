// ───────── 기보 읽기 ─────────
// 카카오장기 등에서 쓰는 .gib(EUC-KR/UTF-8), "79졸78"식 글, a4b4식 좌표를 읽는다.
async function readText(file){const b=new Uint8Array(await file.arrayBuffer());
  if(b[0]==0xff&&b[1]==0xfe)return new TextDecoder('utf-16le').decode(b);
  try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{return new TextDecoder('euc-kr').decode(b)}}
function scan(text){ // 글을 판 단위로 나눈다
  const re=/\[\s*([^\]"\n]+?)\s*"([^"\n]*)"\s*\]|(?<![\d-])(\d)(\d)\s?([^\d\s.,"\[\]]{1,3})\s?(\d)(\d)(?!\d)|\b([a-i](?:10|[1-9]))([a-i](?:10|[1-9]))\b|(한\s?수\s?쉼|한수쉬기|패스|\bpass\b)/gi;
  const games=[];let g=null;const fresh=()=>games.push(g={h:{},m:[]});
  for(const x of text.matchAll(re)){
    if(x[1]!=null){if(!g||g.m.length)fresh();g.h[x[1].trim().toLowerCase()]=x[2].trim()}
    else{if(!g)fresh();g.m.push(x[3]!=null?{a:x[3]+x[4],b:x[6]+x[7],t:x[5]}:x[8]?{u:x[8].toLowerCase()+x[9].toLowerCase()}:{pass:1})}}
  return games.filter(g=>g.m.length)}
function panFen(p,first){ // [판 "차마상사1사상차/…"] : 한글은 한, 한자는 초
  const K={차:'r',포:'c',마:'n',상:'b',사:'a',졸:'p',병:'p',장:'k',궁:'k',車:'R',包:'C',馬:'N',象:'B',士:'A',兵:'P',卒:'P',將:'K',楚:'K',漢:'K'};
  const rows=p.split(/\s/)[0].split('/');if(rows.length!=10)return null;
  const out=rows.map(r=>{let o='',n=0;for(const c of r){if(/\d/.test(c)){o+=c;n+=+c}else if(K[c]){o+=K[c];n++}else return null}if(n>9)return null;if(n<9)o+=9-n;return o.replace(/\d+/g,d=>[...d].reduce((a,b)=>a+ +b,0))});
  return out.includes(null)?null:`${out.join('/')} ${first} - - 0 1`}
const flip4=f=>[...f].reverse().join('');
function fitGame(g){ // 차림과 좌표 방식을 바꿔 가며 끝까지 규칙에 맞는 해석을 고른다
  const h=g.h,get=(...k)=>k.map(x=>h[x]).find(Boolean),starts=[],first=g.m.find(m=>m.t)?.t||'',turn=/^[漢한]/.test(first)&&first.length>1?'b':'w';
  const fen=get('fen','initialfen');if(fen)starts.push(fen);const pan=get('판','board','position');if(pan){const f=panFen(pan,turn);if(f)starts.push(f)}
  const A=get('초차림','초포진','setupblue'),B=get('한차림','한포진','setupred');
  if(FORM[A]&&FORM[B])starts.push(startFen(A,flip4(B),''),startFen(A,B,''));                 // 카카오는 한 차림도 화면 왼쪽부터 적는다
  if(!g.m[0].u||!fen)for(const c in FORM)for(const d in FORM)starts.push(startFen(c,d,''));
  const at=(s,rf)=>{const r=+(rf?s[0]:s[1]),f=+(rf?s[1]:s[0]);return f?name(f-1,r?10-r:0):null};
  let best={n:-1};const seen=new Set;
  for(const rf of[true,false])for(const f0 of starts){const key=rf+f0;if(seen.has(key))continue;seen.add(key);
    let f=f0,out=[],st;
    for(const m of g.m){try{st=rules.state('janggicasual',f,out.length?[out.at(-1)]:[])}catch{break}if(out.length)f=st.fen;
      let u=m.u;if(m.pass)u=st.moves.find(x=>{const[a,b]=parts(x);return a==b});else if(!u){const a=at(m.a,rf),b=at(m.b,rf);u=a&&b?a+b:null}
      if(!u||!st.moves.includes(u))break;if(out.length)out=[...out,u];else out=[u];}
    if(out.length>best.n)best={n:out.length,fen:f0,moves:out};if(best.n==g.m.length)return best;}
  return best}
function toItem(g,file){const b=fitGame(g);if(b.n<1)return null;const h=g.h,get=(...k)=>k.map(x=>h[x]).find(v=>v&&v!='미상')||'';
  const cho=get('초대국자','cho','blueplayer','초','white'),han=get('한대국자','han','redplayer','한','black'),res=get('대국결과','result');
  return{id:crypto.randomUUID?.()??String(Math.random()).slice(2),cho,han,res,r:/초[^한]*승|^1-0/.test(res)?1:/한[^초]*승|^0-1/.test(res)?-1:0,event:get('대회명','event'),date:get('대국일자','date'),
    file,fen:b.fen,moves:b.moves,lost:g.m.length-b.n,at:Date.now()}}
function toGib(g,it){const s=[],t=(k,v)=>s.push(`[${k} "${String(v||'미상').replace(/"/g,"'")}"]`);
  t('대회명',it.event||'친선');t('대국일자',it.date);t('초대국자',it.cho);t('한대국자',it.han);t('총수',g.moves.length);t('대국결과',it.res);t('FEN',g.fen);s.push('');
  let st=rules.state('janggicasual',g.fen,[]);const m=[];g.moves.forEach((u,i)=>{const gr=grid(st.fen),cho=st.fen.split(' ')[1]=='w',[a,b]=parts(u);
    st=rules.state('janggicasual',st.fen,[u]);m.push(`${i+1}. `+(a==b?'한수쉼':co(a)+(cho?'楚':'漢')+HJ[gr[a]].replace(/[楚漢]/,'將')+co(b)+(gr[b]?HJ[gr[b]]:'')+(st.check?'장군':'')))});
  for(let i=0;i<m.length;i+=6)s.push(m.slice(i,i+6).join(' '));return s.join('\r\n')+'\r\n'}

// ───────── 기보함: 이 브라우저에 저장하고, Claude에서 열면 계정에도 함께 저장한다 ─────────
let lib=store.get('lib',[]),box=null,libMsg='';
const packItem=x=>JSON.parse(JSON.stringify(x));
function keep(){try{localStorage.setItem('janggi.lib',JSON.stringify(lib));return true}catch{libMsg=_('이 브라우저의 저장 공간이 가득 찼습니다. 필요 없는 기보를 지워 주세요.');return false}}
let chain=Promise.resolve();
const push=x=>{if(box)chain=chain.then(()=>box.doc(x.id).set(packItem({...x,cloud:1}))).then(()=>{const y=lib.find(z=>z.id==x.id);if(y&&!y.cloud){y.cloud=1;keep()}}).catch(()=>{})};
function putItem(x){if(!x?.id)return;const i=lib.findIndex(y=>y.id==x.id);if(i<0)lib.unshift(x);else lib[i]=x;keep();push(x)}
function dropItem(id){const x=lib.find(y=>y.id==id);lib=lib.filter(y=>y.id!=id);keep();if(box)chain=chain.then(()=>box.doc(id).delete()).catch(()=>{});return x}
async function cloud(){try{navigator.storage?.persist?.();if(!window.claude?.use)return;
  const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return;const id=await user.id();if(!id)return;const col=db.collection('data/users/'+id);
  kvCloud(db.collection('data/users/'+id+'/lists/kv')).catch(e=>console.warn('kv',e));const snap=await col.get();box=col;const have=new Map(snap.docs.map(d=>[d.id,d.data()]));
  if(!snap.metadata?.fromCache)lib=lib.filter(x=>!x.cloud||have.has(x.id));            // 다른 기기에서 지운 기보
  for(const[k,d]of have)if(!lib.some(x=>x.id==k)&&Array.isArray(d.moves))lib.push(packItem(d));
  lib.sort((a,b)=>b.at-a.at);keep();lib.filter(x=>!x.cloud).forEach(push);if($('lib').open)drawLib()}catch(e){console.warn('cloud',e)}}
const title=x=>x.cho||x.han?_`${shownName(x.cho)||_('초')} 대 ${shownName(x.han)||_('한')}`:shownName(x.event)||shownName(x.file)||_('이름 없는 기보');
async function importTexts(list){let ok=0,bad=0,part=0,dup=0,lastIt=null;
  for(const[text,file]of list){if(/^\s*\{/.test(text))try{const o=JSON.parse(text);if(o.app=='janggi'){libMsg=restore(o);return drawLib()}}catch{}
    const gs=scan(text);if(!gs.length)bad++;
    for(let i=0;i<gs.length;i++){if(i%4==0){libMsg=_`읽는 중… ${ok}판`;drawLib();await new Promise(z=>setTimeout(z))}
      const it=toItem(gs[i],file);if(!it){bad++;continue}
      const same=lib.find(x=>x.fen==it.fen&&x.moves.join()==it.moves.join()&&x.cho==it.cho);if(same){dup++;lastIt=same;continue}
      if(it.lost)part++;lib.unshift(it);lastIt=it;ok++}}
  const fresh=lib.slice(0,ok);if(!keep()){lib=lib.slice(ok);keep();return drawLib()}fresh.forEach(push);
  libMsg=[ok?_`${ok}판을 기보함에 넣었습니다.`:'',dup?_`${dup}판은 이미 있습니다.`:'',part?_`${part}판은 규칙에 맞지 않는 수가 있어 그 앞까지만 읽었습니다.`:'',bad?_`읽지 못한 기보가 ${bad}개 있습니다.`:''].filter(Boolean).join(T().gap)||_('기보를 찾지 못했습니다.');
  if(opt.book)indexOwn();if(ok+dup==1&&!bad){openItem(lastIt.id);return}drawLib()}
function openItem(id){const x=lib.find(y=>y.id==id);if(!x)return;$('lib').close();
  if(G.mode!='view'&&!puz()&&G.moves.length&&!ended)store.set('resume',G);stop();
  G={mode:'view',level:cfg.level,me:'cho',rule:'janggicasual',fen:x.fen,moves:[...x.moves],ev:[],top:[],item:x.id,names:[x.cho,x.han],res:x.res,r:x.r,...(x.an?packItem(x.an):{})};memo={};sel=arrow=null;
  rebuild();view=0;save();draw();look()}
function drawLib(){const q=$('libq').value.trim().toLowerCase(),l=lib.filter(x=>!q||(title(x)+x.event+x.file+x.res).toLowerCase().includes(q));
  $('libmsg').textContent=libMsg;$('libq').hidden=lib.length<6;$('libn').textContent=_`${lib.length}판`;$('keepCur').disabled=$('saveCur').disabled=!G?.moves.length;$('keepCur').hidden=G?.mode=='view'||G?.mode=='puz';
  $('liblist').innerHTML=l.slice(0,200).map(x=>`<li><button data-o="${esc(x.id)}"><b>${esc(title(x))}</b><span>${esc([shownName(x.res),_`${x.moves.length}수`,x.an?_('분석함'):'',shownName(x.event),shownName(x.file)].filter(Boolean).join(' · '))}</span></button><button data-d="${esc(x.id)}">${_('삭제')}</button></li>`).join('')||`<li class="none">${lib.length?_('찾는 기보가 없습니다.'):_('아직 기보가 없습니다. 파일을 불러오거나 지금 판을 보관해 보세요.')}</li>`}
const curItem=()=>{const it=lib.find(x=>x.id==G.item);if(it)return it;const lv=cpuName(G.level),d=new Date;return{id:crypto.randomUUID?.()??String(Math.random()).slice(2),cho:solo()?(G.me=='cho'?'나':lv):'초',han:solo()?(G.me=='han'?'나':lv):'한',res:ended?(ended.r>0?'초 승':ended.r<0?'한 승':'무승부'):'두는 중',r:ended?.r||0,event:'내 대국',
  date:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,file:'',fen:G.fen,moves:[...G.moves],at:Date.now(),...(G.best?{an:packItem({ev:G.ev,best:G.best,pv:G.pv,mt:G.mt})}:{})}};
$('libq').oninput=drawLib;
$('file').onchange=async e=>{const fs=[...e.target.files];e.target.value='';importTexts(await Promise.all(fs.map(async f=>[await readText(f),f.name])))};
$('pasteGo').onclick=()=>{const t=$('paste').value;if(t.trim()){$('paste').value='';importTexts([[t,'붙여넣은 기보']])}};
$('keepCur').onclick=()=>{const x=curItem();x.date+='';putItem(x);libMsg=_('지금 판을 기보함에 넣었습니다.');drawLib()};
$('saveCur').onclick=async()=>{const it=curItem(),data=toGib(G,it),nm=_`장기_${title(it)}`.replace(/[^\p{L}\p{N} ._-]/gu,'').slice(0,60);
  try{await saveFile(nm+'.gib',data);libMsg=_('기보 파일을 만들었습니다.')}
  catch(e){libMsg=e?.code=='declined'?_('저장을 취소했습니다.'):_('여기서는 파일로 저장할 수 없습니다.')}drawLib()};
let delId=null;
$('liblist').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.o)return openItem(b.dataset.o);
  if(delId!=b.dataset.d){delId=b.dataset.d;b.textContent=_('정말요?');setTimeout(()=>{if(b.isConnected)b.textContent=_('삭제');delId=null},3000);return}
  delId=null;if(G.item==b.dataset.d)delete G.item;dropItem(b.dataset.d);libMsg=_('기보를 지웠습니다.');drawLib()};
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',async e=>{e.preventDefault();const fs=[...e.dataTransfer.files];if(!fs.length||!G)return;$('dlg').close();if(!$('lib').open)$('lib').showModal();importTexts(await Promise.all(fs.map(async f=>[await readText(f),f.name])))});
