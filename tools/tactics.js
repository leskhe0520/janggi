// 주제별 연습 문제 뽑기: node tactics.js 시작 간격 결과파일
const fs=require('fs');const [,,a0,step,out]=process.argv;(async()=>{const K=await require('./common')(''+__dirname+'/../engine/janggi-9991472750de.nnue');const C='janggicasual',st=(f,m=[])=>K.rules.state(C,f,m),sc=t=>t.mate!=null?(t.mate>0?9000:-9000):t.cp;
const G=JSON.parse(fs.readFileSync(process.env.CORPUS||'/tmp/corpus.json')),T=[],n={},t0=Date.now(),V=c=>K.VAL[c.toLowerCase()],turn=(f,t)=>{const p=f.split(' ');p[1]=t;return p.join(' ')};const LIM=36;
for(let i=+a0;i<G.length&&Date.now()-t0<575e3;i+=+step){const g=G[i];let f=st(g.fen).fen,got=0;for(let k=0;k<Math.min(70,g.moves.length)&&got<2;k++){if(k>=14&&(k*7+i)%5==(+process.env.OFF||0)){const keep=f;const bl=K.play(f,[],[-20,'depth 1']);const s9=st(f);if(s9.moves.includes(bl)){f=st(f,[bl]).fen;
 const q=K.go(f,[],'nodes 3000',2,C);if(q[0]&&q[1]&&q[0].mate==null&&q[1].mate==null&&sc(q[0])-sc(q[1])>230&&Math.abs(sc(q[1]))<600){
  const v=K.go(f,[],'nodes 120000',2,C),d=sc(v[0])-sc(v[1]),u=v[0].pv[0];if(v[0].pv[0]==q[0].pv[0]&&v[0].mate==null&&v[1].mate==null&&d>220&&Math.abs(sc(v[0]))<900){
   const w=f.split(' ')[1]=='w',b=K.grid(f),[x,y]=K.parts(u),s0=st(f),s1=st(f,[u]),b1=K.grid(s1.fen),pc=b[x],cap=x!=y&&b[y],re=s1.moves.some(m=>K.parts(m)[1]==y&&K.parts(m)[0]!=y);let th='';
   if(x!=y){const mine=st(turn(s1.fen,w?'w':'b')).moves.filter(m=>K.parts(m)[0]!=K.parts(m)[1]),ck=[...new Set(mine.filter(m=>b1[K.parts(m)[1]]?.toLowerCase()=='k').map(m=>K.parts(m)[0]))],hit=mine.filter(m=>K.parts(m)[0]==y&&K.parts(m)[1]!=y&&b1[K.parts(m)[1]]).map(m=>b1[K.parts(m)[1]].toLowerCase()).filter(z=>z=='k'||V(z)>=5&&V(z)>=V(pc)-2);
    if(ck.length>1||ck.length&&!ck.includes(y))th='disc';else if(!cap&&hit.length>1)th='fork';
    else if(cap&&re&&V(pc)-V(cap)>=4)th='sac';else if(cap&&!re&&V(cap)>=5&&!s0.check)th='take';else if(cap&&V(cap)>V(pc))th='trade';
    else if(!cap&&!s1.check&&!s0.check&&sc(v[1])<-170&&sc(v[0])>-90)th='def'}
   if(th&&!(process.env.SKIP||'').includes(th)&&(n[th]||0)<LIM){n[th]=(n[th]||0)+1;got++;T.push({th,i,k,d,e:sc(v[0]),f:f.split(' ').slice(0,2).join(' '),u,pv:v[0].pv.slice(0,8)})}}}}f=keep}
 f=st(f,[g.moves[k]]).fen}}
fs.writeFileSync(out,JSON.stringify(T));console.log(n,T.length)})()
