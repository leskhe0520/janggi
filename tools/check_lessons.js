const fs=require('fs');(async()=>{const K=await require('./common')(__dirname+'/../engine/janggi-9991472750de.nnue');
const src=fs.readFileSync(__dirname+'/../web/lessons.js','utf8')+'\n'+fs.readFileSync(__dirname+'/../web/lessons2.js','utf8')+'\n'+fs.readFileSync(__dirname+'/../web/lessons3.js','utf8');const{LESSONS,buildLesson,uk,sqk}=new Function(...Object.keys(K),src+';return{LESSONS,buildLesson,uk,sqk}')(...Object.values(K));let bad=0;const E=(...a)=>{bad++;console.log('✗',...a)};
for(const L of LESSONS){let S;try{S=buildLesson(L)}catch(e){E(e.message);continue}
 S.forEach((s,i)=>{const end=s.steps.at(-1),id=L.t+' '+(i+1);if(s.chk&&!end.check)E(id,'장군 아님');if(s.pin){const q=sqk(s.pin);if(!end.g[q]||end.moves.some(m=>K.parts(m)[0]==q&&K.parts(m)[1]!=q))E(id,'묶이지 않음')}
  if(s.q&&!(s.n>=0&&s.n<s.q.length&&s.ok))E(id,'문제 형식');if(s.ask&&!s.ok)E(id,'ok 없음');
  if(s.mate&&end.over!='mate')E(id,'외통 아님');if(!s.mate&&end.over&&(s.m||s.f||s.p||s.s))E(id,'끝난 장면',end.over);
  if(s.go&&!end.g[sqk(s.go)])E(id,'go 기물 없음');if(s.go){const q=sqk(s.go),n=end.moves.filter(m=>K.parts(m)[0]==q&&K.parts(m)[1]!=q);if(process.argv[2])console.log(id,s.go,'→',n.map(m=>K.co(K.parts(m)[1])).join(' '))}
  for(const h of(s.h||'').split(' ').filter(Boolean))if(!K.sq)E(h);
  if(s.ask){const u=uk(s.ask);if(!end.moves.includes(u))E(id,'ask 불가');else if(!s.any){const t=K.go(end.fen,[],'nodes 200000',2,'janggicasual');if(t[0].pv[0]!=u)E(id,'최선 아님',t.map(x=>K.kif(x.pv[0],end.g)+' '+(x.cp??'#'+x.mate)).join(' / '))}}
  for(const a of(s.a||'').split(' ').filter(Boolean)){const k=a.replace(/^[rg]/,''),u=uk(k),[x,y]=K.parts(u);const p=end.g[x];if(!p){E(id,'화살표 빈자리',a);continue}
   const f=end.fen.split(' ');f[1]=K.isCho(p)?'w':'b';let ok=K.rules.state('janggicasual',f.join(' '),[]).moves.includes(u);if(!ok&&end.g[y]&&K.isCho(end.g[y])==K.isCho(p)){const b={...end.g};b[y]=K.isCho(p)?'p':'P';let o=[];for(let r=9;r>=0;r--){let l='',n=0;for(let c=0;c<9;c++){const v=b[K.name(c,r)];if(v){l+=(n||'')+v;n=0}else n++}o.push(l+(n||''))}ok=K.rules.state('janggicasual',o.join('/')+' '+f[1]+' - - 0 1',[]).moves.includes(u)}
   if(!ok&&a[0]!='r')E(id,'갈 수 없는 화살표',a);else if(!ok)console.log('  (확인)',id,a)}
 })}
if(new Set(LESSONS.map(l=>l.t)).size!=LESSONS.length)E('제목 중복');
console.log('강의',LESSONS.length,'장면',LESSONS.reduce((t,l)=>t+l.s.length,0),'오류',bad)})()
