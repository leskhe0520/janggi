// 포진 책: 엔진끼리 둔 판의 초반 장면을 엔진이 다시 깊이 읽어 값을 적는다.
// node book.js 나머지 나눔 결과파일 판파일...   /   node book.js pack 결과파일...
const fs=require('fs');(async()=>{if(process.argv[2]=='pack'){const D=__dirname+'/../web/data.json',d=JSON.parse(fs.readFileSync(D));d.book=Object.assign({},...process.argv.slice(3).map(f=>JSON.parse(fs.readFileSync(f))));fs.writeFileSync(D,JSON.stringify(d));return console.log(Object.keys(d.book).length,'장면')}
const[,,q,m,out,...fl]=process.argv,K=await require('./common')(__dirname+'/../engine/janggi-9991472750de.nnue'),R='janggimodern';
const st=fs.readFileSync(__dirname+'/../web/study.js','utf8'),src=st.slice(st.indexOf('const hash=s=>'),st.indexOf('const own=new Map')),{bkey,mirU}=new Function('parts','sq','name',src+'return{bkey,mirU}')(K.parts,K.sq,K.name);
const C=new Map;for(const g of fl.flatMap(f=>JSON.parse(fs.readFileSync(f)))){let s=K.rules.state(R,g.fen,[]);for(let i=0;i<16&&i<g.moves.length;i++){const[k,mm]=bkey(s.fen),e=C.get(k);if(e)e.n++;else C.set(k,{n:1,f:s.fen,mm});s=K.rules.state(R,s.fen,[g.moves[i]])}}
const L=[...C].filter(x=>x[1].n>=2).sort((a,b)=>b[1].n-a[1].n).slice(0,1600),o={},t0=Date.now();let c=0;
for(let i=+q;i<L.length&&Date.now()-t0<1500e3;i+=+m){const[k,e]=L[i],t=K.go(e.f,[],'nodes 90000',5,R),p=x=>x.mate!=null?(x.mate>0?100:0):Math.round(100/(1+Math.exp(-x.cp/350))),seen=new Set;
  o[k]=t.filter(x=>p(t[0])-p(x)<=9&&!seen.has(x.pv[0])&&seen.add(x.pv[0])).map(x=>(e.mm?mirU(x.pv[0]):x.pv[0])+' '+p(x)).join(',');c++}
fs.writeFileSync(out,JSON.stringify(o));console.log(L.length,'가운데',c,((Date.now()-t0)/c|0)+'ms')})()
