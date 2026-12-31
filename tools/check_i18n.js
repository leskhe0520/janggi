// 번역 검사: 코드와 화면에 나오는 한국어가 표에 모두 있는지, 강의 번역의 장면·보기 수가 맞는지. node tools/check_i18n.js
const fs=require('fs'),W=__dirname+'/../web/',rd=f=>fs.readFileSync(W+f,'utf8'),H=/[가-힣]/;let bad=0;const E=(...a)=>{bad++;console.log('✗',...a)};
const UI=new Function(rd('i18n/ui.js')+';return UI')(),need=new Set;
for(const f of['app','kibo','study','home','shell']){const s=rd(f+'.js');for(const m of s.matchAll(/(?<![\w$])_\('((?:[^'\\]|\\.)*)'\)/g))need.add(eval("'"+m[1]+"'"));
 for(let i=-1;(i=s.indexOf('_`',i+1))>=0;){if(/[\w$]/.test(s[i-1]||''))continue;let k='',n=0,j=i+2;for(;s[j]!='`';j++){if(s[j]=='\\'){k+=s[++j];continue}if(s[j]=='$'&&s[j+1]=='{'){let d=1,q=null;j+=2;const st=[];for(;d;j++){const c=s[j];if(st.at(-1)=='`'){if(c=='\\'){j++;continue}if(c=='`')st.pop();else if(c=='$'&&s[j+1]=='{'){st.push('{');j++}continue}if(st.at(-1)=="'"){if(c=="'")st.pop();continue}if(c=="'"||c=='`')st.push(c);else if(c=='{')st.push('{');else if(c=='}'){if(st.at(-1)=='{')st.pop();else d--}}j--;k+=`{${n++}}`;continue}k+=s[j]}need.add(k)}}
const grab=(f,re)=>{const m=re.exec(rd(f));if(!m)return E('표 없음',f,re);for(const x of m[0].matchAll(/'([^'\n]*[가-힣][^'\n]*)'/g))need.add(x[1])};
grab('app.js',/const LEVELS=.*/);grab('app.js',/const FORM=.*/);grab('app.js',/const RULES=.*/);grab('app.js',/const RND=.*\n?const HANDI=.*/);grab('app.js',/const SEG=.*/);grab('app.js',/const MK=\[[^\]]*\]/);grab('study.js',/const CLK=.*/);grab('study.js',/const TAC=.*/);grab('shell.js',/const FOE=.*/);grab('shell.js',/const OPT=[\s\S]*?\]\]\];/);grab('shell.js',/const INTRO=.*/);
for(const m of/const KIND=.*/.exec(rd('study.js'))[0].matchAll(/\['([^']+)','/g))need.add(m[1]);for(const k of['컴퓨터 {0}단계','나','초 승','한 승','무승부','두는 중','내 대국','붙여넣은 기보','한국 장기'])need.add(k);
let body=rd('page.html').replace(/<style>[\s\S]*?<\/style>/g,'').replace(/<!--[\s\S]*?-->/g,'');body=body.slice(body.indexOf('<body')).replace(/<(\w+)([^>]*)\sdata-i([^>]*)>([\s\S]*?)<\/\1>/g,(_,t,a,b,x)=>{need.add(x.trim());return''});
for(const m of body.matchAll(/>([^<>]*[가-힣][^<>]*)</g))need.add(m[1].trim());for(const m of body.matchAll(/(?:aria-label|title|placeholder|alt)="([^"]*[가-힣][^"]*)"/g))need.add(m[1]);
const src=['lessons','lessons2','lessons3'].map(f=>rd(f+'.js')).join('\n'),LES=new Function('name','parts','startFen','rules',src+';return LESSONS')();for(const l of LES)need.add(l.c);
for(const k of need)if(H.test(k)&&!UI[k])E('번역 없음:',k);const ph=s=>[...new Set(s.match(/\{\d\}/g)||[])].sort().join();
for(const[k,v]of Object.entries(UI)){if(!need.has(k)&&k!='개인정보 처리방침과 이용 안내 전문')console.log('  (안 쓰임)',k);if(v.length!=3)E('세 언어 아님',k);v.forEach((x,i)=>{if(typeof x=='string'){if(ph(x)!=ph(k))E('끼움 자리 다름',k,x);if(H.test(x))E('한글 남음',x)}})}
const{parse}=require('./les.js');for(const lg of['en','ja','zh']){if(!fs.existsSync(W+`i18n/lessons.${lg}.txt`)){E('강의 번역 없음',lg);continue}const T=parse(rd(`i18n/lessons.${lg}.txt`));if(T.length!=LES.length)E(lg,'강의 수',T.length);
 LES.forEach((l,i)=>{const t=T[i];if(!t)return;if(!t.t||!t.d)E(lg,i,'제목');if(t.s.length!=l.s.length)return E(lg,i,l.t,'장면 수',t.s.length,'≠',l.s.length);
  l.s.forEach((s,j)=>{const x=t.s[j],id=`${lg} ${i} ${l.t} ${j}`;if(!x.x)E(id,'글 없음');if(!!s.ok!=!!x.ok)E(id,'ok');if((s.q||[]).length!=(x.q||[]).length)E(id,'보기 수');if((s.k||[]).length!=(x.k||[]).length)E(id,'정리 수');
   const all=[x.x,x.ok,...(x.q||[])].join(' ');if(H.test(all))E(id,'한글 남음');if(/\{(?![RCNBAPKrcnbapk]?\d\d(\d\d)?\})/.test(all))E(id,'괄호',all.slice(0,80));
   // 원문에 나온 자리 숫자가 번역에도 모두 있는지
   const ko=[s.x,s.ok,...(s.q||[])].join(' '),sqs=t=>new Set([...t.matchAll(/(?<![\d.])([0-9])([1-9])(?=(에|의|으로|로|과|와|을|를|이|가|은|는|입니다| 자리|,|\.|차|포|마|상|사|졸|병|$))(?!점|수|강|판)/g)].map(m=>m[1]+m[2])),got=new Set([...all.matchAll(/\{[a-zA-Z]?(\d\d)(\d\d)?\}/g)].flatMap(m=>[m[1],m[2]].filter(Boolean)));if(!s.k)for(const q of sqs(ko))if(!got.has(q)&&!new RegExp(`(?<!\\d)${q}(?!\\d)`).test(all))E(id,'자리 빠짐',q)})})}
console.log('화면 글',need.size,'오류',bad);process.exit(bad?1:0);
