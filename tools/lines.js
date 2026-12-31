
const fs=require('fs');(async()=>{const K=await require('./common')('/home/claude/dl/nn/janggi-9991472750de.nnue');const G=JSON.parse(fs.readFileSync('/tmp/corpus.json'));
for(const[c,h]of[['마상마상','상마상마'],['상마상마','마상상마'],['마상상마','상마상마'],['상마마상','마상상마']]){const f=K.startFen(c,h,'');const gs=G.filter(g=>g.fen.split(' ')[0]==f.split(' ')[0]);let mv=[],l=gs,o=[],s=K.rules.state('janggicasual',f,[]);
 while(mv.length<22){const c={};l.forEach(g=>{const u=g.moves[mv.length];if(u)c[u]=(c[u]||0)+1});const t=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];if(!t)break;if(t[1]<2)break;const g=K.grid(s.fen);o.push(K.kif(t[0],g)+':'+t[1]);mv.push(t[0]);l=l.filter(g=>g.moves[mv.length-1]==t[0]);s=K.rules.state('janggicasual',s.fen,[t[0]])}
 const a=K.go(f,mv,'nodes 300000')[0];console.log(c,h,gs.length,o.join(' '),'cp',a.cp,s.fen.split(' ')[0]);
 // 사람이 두는 자리의 빈도: 20수 뒤 초의 배치
 const cnt={};for(const g of gs){let x=K.rules.state('janggicasual',f,[]);for(const u of g.moves.slice(0,24))x=K.rules.state('janggicasual',x.fen,[u]);const b=K.grid(x.fen);for(const[q,p]of Object.entries(b))if(K.isCho(p)){const k=K.co(q)+K.HG[p];cnt[k]=(cnt[k]||0)+1}}
 console.log(Object.entries(cnt).filter(x=>x[1]>gs.length*.3).map(x=>x[0]+' '+Math.round(100*x[1]/gs.length)+'%').join(', '));
 const e=K.go(f,[],'nodes 1500000')[0];let y=K.rules.state('janggicasual',f,[]);console.log('엔진:',e.cp,e.pv.slice(0,16).map(u=>{const k=K.kif(u,K.grid(y.fen));y=K.rules.state('janggicasual',y.fen,[u]);return k}).join(' '))}
})()