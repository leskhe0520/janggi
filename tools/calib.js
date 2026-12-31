// 난이도 측정: 두 단계를 대국시켜 승률을 센다. node calib.js 낮은단계 판수 씨앗 [높은단계]
// 단계 대신 [실력값,"깊이",아무 수 확률,신경망] 꼴로 새 설정도 견줄 수 있다.
const fs=require('fs');const[,,lo,N,seed=1,hi]=process.argv;(async()=>{const K=await require('./common')(__dirname+'/../engine/janggi-9991472750de.nnue');const R='janggimodern';
const app=fs.readFileSync(__dirname+'/../web/app.js','utf8'),LV=new Function(/const LEVELS=.*;/.exec(app)[0]+'return LEVELS')();
let a=+seed*7919;const rnd=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},sc=t=>t.mate!=null?(t.mate>0?9000:-9000):t.cp;
const pick=x=>x[0]=="["?["",...JSON.parse(x)]:LV[x];const F=Object.keys(K.FORM),A=pick(lo),B=pick(hi||String(+lo+1));let w=0,d=0,n=0;
const mv=(L,fen,m,s)=>{if(rnd()<L[3]){const l=s.moves.filter(u=>K.parts(u)[0]!=K.parts(u)[1]&&!s.banned.includes(u));if(l.length)return l[rnd()*l.length|0]}K.cmd('setoption name Use NNUE value '+!!L[4]);const u=K.play(fen,m,[L[1],L[2]]);K.cmd('setoption name Use NNUE value true');return u};
for(let g=0;g<+N;g++){const hiCho=g%2==0,fen=K.startFen(F[rnd()*4|0],F[rnd()*4|0],'',false),m=[];let s=K.rules.state(R,fen,m);
  while(!s.over&&m.length<240){let u;if(m.length<6){const t=K.go(fen,m,'nodes 3000',4,R).filter((x,i,l)=>sc(l[0])-sc(x)<50);u=t[rnd()*t.length|0].pv[0]}else u=mv((m.length%2==0)==hiCho?B:A,fen,m,s);if(!s.moves.includes(u))break;m.push(u);s=K.rules.state(R,fen,m)}
  let r=s.result;if(!s.over){const v=Object.values(K.grid(s.fen)).reduce((t,c)=>t+(K.isCho(c)?1:-1)*K.VAL[c.toLowerCase()],-1.5);r=Math.sign(v)}n++;if(!r)d++;else if((r>0)==hiCho)w++}
const p=(w+d/2)/n;console.log(`${lo}단계 대 ${hi||+lo+1}단계: 높은 쪽 ${w}승 ${d}무 ${n-w-d}패, 득점률 ${(100*p).toFixed(0)}%, 차이 ${Math.round(-400*Math.log10(1/Math.min(.985,Math.max(.015,p))-1))}점`)})()
