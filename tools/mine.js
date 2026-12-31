const fs=require('fs');const [,,from,to,out]=process.argv;(async()=>{const K=await require('./common')(''+__dirname+'/../engine/janggi-9991472750de.nnue');
const G=JSON.parse(fs.readFileSync(process.env.CORPUS||'/tmp/corpus.json')),P=[],T=[];
const swap=s=>[...s].map(c=>c==c.toUpperCase()?c.toLowerCase():c.toUpperCase()).join('');
const rot=f=>{const[b,t]=f.split(' ');return swap([...b.replace(/10/g,'X')].reverse().join('')).replace(/X/g,'10')+' '+(t=='w'?'b':'w')+' - - 0 1'};
const rs=q=>{const[f,r]=K.sq(q);return K.name(8-f,9-r)},rm=u=>K.parts(u).map(rs).join('');
const turn=(f,t)=>{const p=f.split(' ');p[1]=t;return p.join(' ')};const V=c=>K.VAL[c.toLowerCase()];
const t0=Date.now();
for(let gi=+from;gi<Math.min(+to,G.length);gi++){const g=G[gi],n=g.moves.length;if(Date.now()-t0>560e3)break;
 const fens=[];{let f=g.fen,s=K.rules.state('janggicasual',f,[]);fens.push(s.fen);for(const u of g.moves){s=K.rules.state('janggicasual',s.fen,[u]);fens.push(s.fen)}}
 let got=0;for(let i=n-1;i>=Math.max(20,n-14)&&got<2;i--){const f=fens[i],q=K.go(f,[],'nodes 6000')[0];if(!q?.mate||q.mate<2||q.mate>7)continue;
  const a=K.go(f,[],'nodes 120000',2);if(!(a[0]?.mate>0))continue;const N=a[0].mate;if(a[1]?.mate>0&&(N<2?a[1].mate<=N:a[1].mate<=N+1))continue;
  if(P.some(p=>p.g==gi&&p.n==N))continue;const w=f.split(' ')[1]=='w';P.push({g:gi,n:N,f:w?f.split(' ').slice(0,2).join(' ')+' - - 0 1':rot(f),pv:w?a[0].pv:a[0].pv.map(rm),c:f.split(' ')[0].replace(/[\d\/]/g,'').length});got++}
 if(gi%3==0)for(let i=16;i<n-4;i+=1){const f=fens[i],s=K.rules.state('janggicasual',f,[]),b=K.grid(f),w=f.split(' ')[1]=='w';if(s.check)continue;
  for(const u of s.moves){const[x,y]=K.parts(u);if(x==y||b[y])continue;const pc=b[x];if(!/[nbrc]/i.test(pc))continue;const s1=K.rules.state('janggicasual',f,[u]),b1=K.grid(s1.fen);
   const hit=K.rules.state('janggicasual',turn(s1.fen,w?'w':'b'),[]).moves.filter(m=>{const[p,q]=K.parts(m);return p==y&&b1[q]&&V(b1[q])>=5&&V(b1[q])>=V(pc)||p==y&&b1[q]?.toLowerCase()=='k'}).length;
   let kind='';if(hit>=2)kind='fork';if(s1.check){const mv=K.rules.state('janggicasual',turn(s1.fen,w?'w':'b'),[]).moves.filter(m=>b1[K.parts(m)[1]]?.toLowerCase()=='k').map(m=>K.parts(m)[0]);if(mv.length&&!mv.includes(y))kind='disc';else if(mv.length>1)kind='double'}
   if(!kind)continue;const a=K.go(f,[],'nodes 25000',2);if(a[0].pv[0]!=u||a[0].mate||a[1]?.mate)break;const d=a[0].cp-(a[1]?.cp??0);if(d<200||Math.abs(a[1]?.cp??0)>500)break;
   T.push({kind,p:pc.toLowerCase(),f:w?f:rot(f),pv:(w?a[0].pv:a[0].pv.map(rm)).slice(0,8),d,c:f.split(' ')[0].replace(/[\d\/]/g,'').length});break}}
}
fs.writeFileSync(out,JSON.stringify({P,T}));const c={};P.forEach(p=>c[p.n]=(c[p.n]||0)+1);const k={};T.forEach(t=>k[t.kind+t.p]=(k[t.kind+t.p]||0)+1);console.log(c,k)})()
