const fs=require('fs');(async()=>{const K=await require('./common')();const D='/home/claude/dl/gib/p/janggi_master/assets/puzzles/';const out=[];
const td=new TextDecoder('euc-kr');const seen=new Set;
for(const f of fs.readdirSync(D).filter(f=>f.endsWith('.gib'))){const b=fs.readFileSync(D+f);let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{t=td.decode(b)}
 for(const g of K.scan(t)){const i=K.toItem(g,'');if(!i||i.lost>2||i.moves.length<20)continue;const key=i.fen+i.moves.join();if(seen.has(key))continue;seen.add(key);out.push({fen:i.fen,moves:i.moves,r:i.r,res:i.res})}}
fs.writeFileSync('/tmp/corpus.json',JSON.stringify(out));console.log(out.length);
// 통계: 이름 없이 합계만
const form={},first={},pair={};let cho=0,han=0,len=0;const fm=(f,c)=>{const r=f.split('/');const x=(c?r[9].split(' ')[0]:r[0]).toLowerCase();const s=[...x.slice(1,3)+x.slice(6,8)].map(z=>z=='n'?'마':'상');return(c?s:s.reverse()).join('')};
for(const g of out){if(!/^r[nb]{2}a1a[nb]{2}r/.test(g.fen)||!/w -/.test(g.fen))continue;len+=g.moves.length;if(g.r>0)cho++;else if(g.r<0)han++;const a=fm(g.fen,1),b=fm(g.fen,0);
 for(const[o,k]of[[form,'초 '+a],[form,'한 '+b],[pair,a+'/'+b]]){o[k]??=[0,0,0];o[k][0]++;o[k][g.r>0?1:2]+=g.r?1:0}
 const p=K.grid(g.fen),m=K.kif(g.moves[0],p);first[m]=(first[m]||0)+1}
console.log({cho,han,avg:len/out.length});console.log(form);console.log(Object.entries(pair).sort((a,b)=>b[1][0]-a[1][0]));console.log(Object.entries(first).sort((a,b)=>b[1]-a[1]).slice(0,12));
})()
