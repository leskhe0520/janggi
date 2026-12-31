// 외통 문제를 다시 검증해 web/data.json에 넣는다: node pack.js 결과파일...
const fs=require('fs');(async()=>{const K=await require('./common')();
let P=[],T=[];for(const f of process.argv.slice(2)){const m=JSON.parse(fs.readFileSync(f));P.push(...m.P);T.push(...m.T)}
// 긴 외통의 마지막 한 수를 한 수 외통 문제로 쓴다. 답이 하나뿐인 것만.
for(const p of[...P]){let s=K.rules.state('janggicasual',p.f,[]),good=true;for(const u of p.pv.slice(0,2*p.n-2)){if(!s.moves.includes(u)){good=false;break}s=K.rules.state('janggicasual',s.fen,[u])}if(!good||s.check||s.over)continue;
 const m=s.moves.filter(u=>K.rules.state('janggicasual',s.fen,[u]).over=='mate');if(m.length==1)P.push({n:1,f:s.fen.split(' ').slice(0,2).join(' ')+' - - 0 1',pv:m,c:s.fen.split(' ')[0].replace(/[\d\/]/g,'').length})}
const seen=new Set;P=P.filter(p=>{const k=p.f+p.n;if(seen.has(p.f))return false;seen.add(p.f);return true}).sort((a,b)=>a.n-b.n||a.c-b.c);
const ok=[];for(const p of P){let pv=p.pv;const mate=v=>{let s=K.rules.state('janggicasual',p.f,[]);for(const u of v){if(!s.moves.includes(u)||K.parts(u)[0]==K.parts(u)[1]&&K.rules)return 0;s=K.rules.state('janggicasual',s.fen,[u])}return s.over=='mate'&&v.length==2*p.n-1};
 if(!mate(pv)){const a=K.go(p.f,[],'nodes 150000',2,'janggicasual');if(a[0]?.mate!=p.n||a[1]?.mate>0&&a[1].mate<=p.n)continue;pv=a[0].pv;if(!mate(pv))continue}ok.push({...p,pv})}console.log('검증',P.length,ok.length);P=ok;for(const p of P){const s=K.rules.state('janggicasual',p.f,[]);if(s.check&&p.n<2)p.x=1}P=P.filter(p=>!p.x);
const lim={1:60,2:90,3:70,4:50,5:30,6:20,7:8},cnt={};P=P.filter(p=>(cnt[p.n]=(cnt[p.n]||0)+1)<=lim[p.n]);console.log(P.length,cnt);
const D=__dirname+'/../web/data.json',data=JSON.parse(fs.readFileSync(D));data.puz=P.map(p=>[p.n,p.f.split(' ')[0],p.pv[0]]);fs.writeFileSync(D,JSON.stringify(data));
const show=f=>f.split(' ')[0].split('/').map((r,i)=>(i+1)%10+' '+r.replace(/\d+/g,d=>'·'.repeat(+d)).split('').map(c=>c=='·'?'· ':c+' ').join('')).join('\n');
const line=(f,pv)=>{let s=K.rules.state('janggicasual',f,[]),o=[];for(const u of pv){const g=K.grid(s.fen);if(!s.moves.includes(u))break;const b=K.parts(u)[1];s=K.rules.state('janggicasual',s.fen,[u]);o.push(K.kif(u,g)+(g[b]?'x'+K.HG[g[b]]:'')+(s.check?'+':'')+(s.over=='mate'?'#':''))}return o.join(' ')};
let out='';for(const kd of['fork','disc','double'])for(const pc of'nbrc'){const l=T.filter(t=>t.kind==kd&&t.p==pc).sort((a,b)=>a.c-b.c).slice(0,2);for(const t of l)out+=`${kd} ${pc} d${t.d} ${t.f}\n${show(t.f)}\n${line(t.f,t.pv)}\n\n`}
for(const n of[1,2,3])for(const p of P.filter(p=>p.n==n).slice(0,n==1?8:4))out+=`mate${n} ${p.f}\n${show(p.f)}\n${line(p.f,p.pv)}\n\n`;
fs.writeFileSync('/tmp/cand.txt',out)})()
