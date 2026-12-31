// 문제와 포진 자료의 원본: 엔진끼리 둔 판을 만든다. node selfplay.js 씨앗 초 결과파일
// 인터넷 기보를 쓰지 않으므로 여기서 나온 자료는 이 프로젝트 것이다.
const fs=require('fs');const[,,seed,sec,out]=process.argv;(async()=>{const K=await require('./common')(__dirname+'/../engine/janggi-9991472750de.nnue');
let a=+seed*2654435761>>>0;const rnd=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const F=Object.keys(K.FORM),R='janggimodern',G=[],t0=Date.now(),sc=t=>t.mate!=null?(t.mate>0?9000:-9000):t.cp;
while(Date.now()-t0<sec*1e3){const c=F[rnd()*4|0],h=F[rnd()*4|0],fen=K.startFen(c,h,'',false),mv=[],sk=[0,1].map(()=>[-4,2,8,14,20][rnd()*5|0]);let s=K.rules.state(R,fen,mv);
  while(!s.over&&mv.length<220){let u;
    if(mv.length<18){const t=K.go(fen,mv,'nodes 4000',5,R),b=sc(t[0]),l=t.filter(x=>b-sc(x)<45),w=l.map(x=>Math.exp((sc(x)-b)/22));let r=rnd()*w.reduce((x,y)=>x+y,0),i=0;while(i<l.length-1&&(r-=w[i])>0)i++;u=l[i].pv[0]}
    else u=K.play(fen,mv,[sk[mv.length%2],'nodes 2500']);
    if(!s.moves.includes(u))break;mv.push(u);s=K.rules.state(R,fen,mv)}
  if(mv.length>40)G.push({fen,moves:mv,r:s.result||0,over:s.over||'',c,h});if(G.length%25==0)fs.writeFileSync(out,JSON.stringify(G))}
fs.writeFileSync(out,JSON.stringify(G));console.log(G.length,'판',G.reduce((t,g)=>t+g.moves.length,0)/G.length|0,'수 평균',G.filter(g=>g.over=='mate').length,'외통')})()
