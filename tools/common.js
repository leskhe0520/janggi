// 엔진과 게임 코드의 규칙·기보 부분을 Node에서 쓴다
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');
module.exports=async nnue=>{
  let L=[];const m=await require(R+'/engine/janggi-engine.js')({print:s=>L.push(s),printErr(){}});m._jg_init();
  const c0=m.cwrap('jg_cmd',null,['string']);let last='';const c=x=>{if(x.startsWith('setoption name UCI_Variant')){if(x==last)return;last=x}c0(x)},st=m.cwrap('jg_state','string',[]);
  if(nnue){m.FS.writeFile('/janggi-9991472750de.nnue',fs.readFileSync(nnue));c('setoption name EvalFile value /janggi-9991472750de.nnue');c('setoption name Use NNUE value true')}
  const pos=(f,mv)=>'position fen '+f+(mv.length?' moves '+mv.join(' '):'');
  const rules={state(r,f,mv){c('setoption name UCI_Variant value '+r);c(pos(f,mv));return JSON.parse(st())}};
  const go=(f,mv,q,multi=1,rule='janggimodern')=>{c('setoption name UCI_Variant value '+rule);c('setoption name MultiPV value '+multi);c('setoption name Skill Level value 20');c(pos(f,mv));L=[];c('go '+q);const top=[];
    for(const l of L){const s=/ multipv (\d+) score (cp|mate) (-?\d+)( \w+bound)?.* pv (.+)$/.exec(l);if(s&&(!s[4]||!top[s[1]-1]))top[s[1]-1]={cp:s[2]=='cp'?+s[3]:null,mate:s[2]=='mate'?+s[3]:null,pv:s[5].trim().split(' ')}}return top.filter(Boolean)};
  const play=(f,mv,l)=>{c('setoption name UCI_Variant value janggimodern');c('setoption name MultiPV value 1');c('setoption name Skill Level value '+l[0]);c(pos(f,mv));L=[];c('go '+l[1]);return L.at(-1).split(' ')[1]};
  const app=fs.readFileSync(R+'/web/app.js','utf8'),kibo=fs.readFileSync(R+'/web/kibo.js','utf8');
  const a=app.slice(app.indexOf('const FORM='),app.indexOf('function kif(u,g)')),k=kibo.slice(0,kibo.indexOf('// ───────── 기보함'));
  const kif=app.slice(app.indexOf('function kif(u,g)'),app.indexOf('\n',app.indexOf('function kif(u,g)')));
  const talk="const LG='ko',_=(s,...v)=>Array.isArray(s)?String.raw({raw:s},...v):s,N={r:'차',c:'포',n:'마',b:'상',a:'사',k:'궁',p:'병',P:'졸'};const kifText=(c,a,b)=>a==b?'한수쉼':a+(N[c]||N[c.toLowerCase()])+b,kifStd=kifText;\n";
  const f=new Function('rules','crypto',talk+a+kif+'\n'+k+'\nreturn{FORM,startFen,grid,sq,name,parts,co,kif,scan,fitGame,toItem,HG,HJ,VAL,isCho}');
  return{rules,go,play,cmd:c,...f(rules,globalThis.crypto)}};
