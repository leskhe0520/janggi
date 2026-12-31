// ───────── 언어 ─────────
// 짧은 말은 한국어 원문을 열쇠로 해서 표(web/i18n/ui.js)에서 찾는다: _('무르기'), _`${n}단계`.
// 말의 순서와 조사가 언어마다 다른 설명문은 아래 TALK에 언어별로 따로 쓴다.
const LANGS={ko:'한국어',en:'English',ja:'日本語',zh:'简体中文'},I18N=JSON.parse($('i18n').textContent);
const sysLang=()=>{for(const l of navigator.languages?.length?navigator.languages:[navigator.language||'en']){const k=l.slice(0,2).toLowerCase();if(LANGS[k])return k}return'en'};
let LG=LANGS[store.get('opt',{}).lang]?store.get('opt',{}).lang:sysLang();
const LOCALE={ko:'ko-KR',en:'en-US',ja:'ja-JP',zh:'zh-CN'},MISS=new Set;
/*UI*/
const fill=(s,v)=>v.length?s.replace(/\{(\d)\}/g,(_,i)=>v[i]):s;
function _(s,...v){const k=Array.isArray(s)?s.reduce((a,x,i)=>a+(i?`{${i-1}}`:'')+x,''):s;if(LG=='ko'||!/[가-힣]/.test(k))return fill(k,v);
  const r=UI[k]?.[{en:0,ja:1,zh:2}[LG]];if(r==null){if(!MISS.has(k)){MISS.add(k);logErr('번역 없음',k)}return fill(k,v)}return typeof r=='function'?r(...v):fill(r,v)}
// 저장된 이름과 결과는 한국어 그대로 두고 보일 때만 바꾼다
const shownName=s=>{const m=/^컴퓨터 (\d+)단계$/.exec(s||'');return m?_`컴퓨터 ${m[1]}단계`:/^(나|초|한|초 승|한 승|무승부|두는 중|내 대국|붙여넣은 기보)$/.test(s||'')?_(s):s||''};
const PN={ko:{r:'차',c:'포',n:'마',b:'상',a:'사',k:'궁'},en:{r:'chariot',c:'cannon',n:'horse',b:'elephant',a:'guard',k:'general'},ja:{r:'車',c:'包',n:'馬',b:'象',a:'士',k:'将'},zh:{r:'车',c:'包',n:'马',b:'象',a:'士',k:'将'}};
const pn=c=>/p/i.test(c)?{ko:c=='P'?'졸':'병',en:'soldier',ja:c=='P'?'卒':'兵',zh:c=='P'?'卒':'兵'}[LG]:PN[LG][c.toLowerCase()];
const PA=x=>LG=='ja'||LG=='zh'?`（${x}）`:` (${x})`;
const cap1=s=>s[0].toUpperCase()+s.slice(1);
const kifText=(c,a,b)=>a==b?{ko:'한수쉼',en:'Pass',ja:'パス',zh:'停一手'}[LG]:LG=='en'?`${cap1(pn(c))} ${a}–${b}`:a+pn(c)+b;
const kifStd=(c,a,b)=>a==b?'pass':LG=='en'?a+{r:'C',c:'P',n:'H',b:'E',a:'G',p:'S',k:'K'}[c.toLowerCase()]+b:kifText(c,a,b);

const bat=w=>(w.charCodeAt(w.length-1)-44032)%28;
const J=(w,a,b)=>w+(bat(w)?a:b), 을=w=>J(w,'을','를'), 이=w=>J(w,'이','가');
const TALK={};
{const me=w=>({me:'나',cpu:'컴퓨터',cho:'초',han:'한'})[w],가=w=>w=='me'?'내가':이(me(w)),의=w=>w=='me'?'내':me(w)+'의',B=['이긴 것과 다름없습니다','크게 유리합니다','조금 유리합니다','팽팽합니다','조금 불리합니다','불리하지만 버티는 수입니다'];
TALK.ko={fix:t=>t.replace(/(\d\d[가-힣]\d[036])로/g,'$1으로'),dot:'.',join:l=>l.join('. ')+'.',gap:' ',
  told:x=>`${가(x.w)} ${x.kif}${x.cap?`, ${을(x.cap)} 잡았습니다`:''}. ${x.check?'장군입니다. ':''}${x.why}`,acts:(w,k)=>`${가(w)} ${k}`,
  pass:()=>'섣불리 움직이면 오히려 나빠지는 장면이라 한 수 쉬는 편이 낫습니다',
  cap:(o,p,re,up)=>`${의(o)} ${을(p)} 잡습니다`+(re?(up?'. 되잡혀도 더 비싼 기물과 바꾸는 셈입니다':''):'. 되잡힐 걱정도 없습니다'),
  mate:()=>'바로 외통입니다',block:()=>'장군을 막습니다',check:()=>'장군을 불러 상대가 응수할 수밖에 없게 합니다',
  escape:(o,p,by)=>`그대로 두면 ${의(o)} ${by}에 잡힐 ${을(p)} 피합니다`,save:(o,by,q,t)=>`그대로 두면 ${의(o)} ${이(by)} ${q}의 ${을(t)} 잡습니다. 이 수로 막습니다`,
  fork:l=>`다음에 ${l.map(([q,t])=>q+'의 '+t).join(', ')} 중 하나를 잡겠다고 한꺼번에 노립니다`,threat:(q,t)=>`다음에 ${q}의 ${을(t)} 잡겠다고 노립니다`,
  open:(q,p,a,b)=>`${q}에 있는 ${p}의 길이 열려 갈 곳이 ${a}곳에서 ${b}곳으로 늘어납니다`,jam:(o,p,a,b)=>`${의(o)} ${p}의 길을 막아 갈 곳을 ${a}곳에서 ${b}곳으로 줄입니다`,
  pair:p=>`옆에 있는 ${p}과 나란히 서서 서로 지켜 줍니다`,cannon:()=>'포를 가운데 줄에 놓아 상대 궁 쪽을 겨눕니다',horse:()=>'뒷줄에 있던 마를 내보내 싸움에 참여시킵니다',king:()=>'궁을 맨 아랫줄로 내려 공격받을 길을 줄입니다',guard:()=>'사를 궁 곁에 붙여 궁을 지킵니다',mob:(p,a,b)=>`${p}의 갈 곳이 ${a}곳에서 ${b}곳으로 늘어납니다`,
  lone:(q,p)=>`${q}의 ${이(p)} 외따로 떨어져 옆에서 지켜 줄 ${이(p)} 없습니다.`,kingOut:()=>'궁이 앞으로 나와 공격받을 길이 늘었습니다.',guardsOff:()=>'궁 곁을 지키던 사가 멀어져 궁이 허술해졌습니다.',cannonOff:()=>'궁 앞을 지키던 면포가 빠져 가운데 줄이 비었습니다.',
  newAtk:(q,t,o,by)=>`${q}의 ${이(t)} ${의(o)} ${by}에게 새로 공격받습니다.`,rookJam:(q,a,b)=>`${q}에 있는 차의 길이 막혀 갈 곳이 ${a}곳에서 ${b}곳으로 줄었습니다.`,dev:()=>'뒷줄에 있는 마나 상을 내보내는 것이 더 급했습니다.',
  drop:(w,a,b)=>`${가(w)} 이길 가능성이 약 ${a}%에서 ${b}%로 떨어졌습니다.`,canMate:(o,k,n)=>`이 수를 두면 ${가(o)} ${k}부터 시작해 ${n}수 만에 외통을 만들 수 있습니다.`,
  moved:(o,p,by)=>`방금 옮긴 ${을(p)} ${의(o)} ${이(by)} 바로 잡을 수 있습니다.`,left:(o,p,by)=>`이미 공격받고 있던 ${을(p)} 피하거나 지키지 않아 ${의(o)} ${by}에 잡힙니다.`,opened:(o,p,by)=>`이 수 때문에 ${이(p)} ${의(o)} ${by}에 잡히는 자리가 됐습니다.`,
  chkLose:(o,k,p)=>`${가(o)} ${k} 장군을 부르면, 장군을 막는 사이에 ${을(p)} 잃습니다.`,multi:(o,k,l)=>`${가(o)} ${k}로 ${l.join(', ')} 여러 기물을 한꺼번에 노립니다. 모두 지킬 수는 없습니다.`,next:(o,k,p)=>`${가(o)} ${k}로 응수하면 이어서 ${이(p)} 잡힙니다.`,later:(o,k)=>`${가(o)} ${k}로 응수하면 몇 수 뒤에 기물을 잃게 됩니다.`,
  missMate:()=>'외통을 만들 기회를 놓쳤습니다.',missGain:()=>'당장 기물을 잃지는 않지만, 기물에서 이득을 볼 기회를 놓쳤습니다.',shape:()=>'당장 기물을 잃는 수는 아니지만 자리에서 손해를 봅니다.',fewer:(p,a,b)=>`옮긴 ${p}의 갈 곳이 ${a}곳에서 ${b}곳으로 줄었습니다.`,passed:()=>'한 수를 쉬는 사이 상대가 먼저 움직입니다.',
  best:(o,k)=>`${의(o)} 가장 좋은 응수는 ${k}입니다. 수순 보기로 그 뒤의 흐름을 확인해 보세요.`,canChk:(o,k)=>`${가(o)} ${k} 장군으로 몰아붙일 수 있습니다.`,better:k=>`대신 ${k}${/[013678]$/.test(k)||k=='한수쉼'?'이':'가'} 더 좋았습니다.`,quiet:()=>'당장 잡거나 위협하는 수는 아니고, 기물 배치를 다듬는 수입니다',mateFrom:(n,same)=>`여기서부터 ${n}수 만에 외통을 만들 수 있${same?'습':'었습'}니다.`,
  trade:(w,L,A,n,rec)=>`이 수순이면 ${가(w)} ${L.length?을(L.join(', '))+' 잃'+(A.length?'고 ':'어 '):''}${A.length?을(A.join(', '))+' 잡아 ':''}${n?Math.abs(n)+'점 '+(n>0?'이득':'손해')+(rec?'이지만, 앞서 뒤진 점수를 되찾는 정도입니다.':'입니다.'):'점수는 그대로입니다.'}`,
  feel:i=>B[i]+'.',after:(w,i)=>`그 뒤 형세는 ${i==3?'':가(w)+' '}${B[i]}.`,mateIn:(w,n)=>`이 길은 ${n}수 안에 ${가(w)} 외통을 만듭니다.`,
  story:x=>{let t=`${가(x.o)} ${x.rep}`;if(!x.ans)return t+(x.rc?`로 ${을(x.rc)} 잡을 수 있습니다.`:x.rpass?'으로 넘길 수 있습니다.':'로 받을 수 있습니다.');
    t+=(x.rc?`로 ${을(x.rc)} 잡으면`:x.rpass?'으로 넘기면':'로 받으면')+(x.rchk?' 장군입니다. 이때 ':', ');
    return t+`${가(x.w)} ${x.ans}`+(x.ac?`로 ${을(x.ac)} ${x.re?'되잡습니다':'잡습니다'}`:x.apass?'으로 받습니다':'로 이어 갑니다')+(x.over?'. 외통입니다':x.check?'. 장군입니다':'')+'.'},
  tooMany:(p,n)=>`${이(p)} 너무 많습니다. ${n}개까지 놓을 수 있습니다.`,often:(k,p)=>`가장 잦은 실수는 <b>${k}</b>이고, ${을(p)} 움직일 때 가장 많이 나왔습니다.`}}

{const W=w=>({me:'you',cpu:'the computer',cho:'Cho',han:'Han'})[w],S=w=>cap1(W(w)),V=(w,a,b)=>w=='me'?a:b,P=w=>({me:'your',cpu:"the computer's",cho:"Cho's",han:"Han's"})[w],an=p=>(/^[aeiou]/.test(p)?'an ':'a ')+p,pt=n=>n==1?'1 point':n+' points',mv=n=>n==1?'1 move':n+' moves';
const and=l=>l.length<2?l.join(''):l.length==2?l.join(' and '):l.slice(0,-1).join(', ')+', and '+l.at(-1),many=l=>and([...new Set(l)].map(p=>{const n=l.filter(x=>x==p).length;return n>1?['two','three','four','five'][n-2]+' '+p+'s':an(p)}));
const B=[['are','is',' all but winning'],['are','is',' much better'],['are','is',' slightly better'],0,['are','is',' slightly worse'],['are','is',' worse off, but still holding on']],T=i=>i==3?'the position is even':'';
TALK.en={fix:t=>t,dot:'.',join:l=>l.join('. ')+'.',gap:' ',
  told:x=>`${S(x.w)} played ${x.kif}${x.cap?` and took ${an(x.cap)}`:''}. ${x.check?'Check. ':''}${x.why}`,acts:(w,k)=>`${S(w)}: ${k}`,
  pass:()=>'Any move would only make things worse here, so passing is the better choice',
  cap:(o,p,re,up)=>`Takes ${P(o)} ${p}`+(re?(up?'. Even if it is recaptured, you trade up':''):', and it cannot be recaptured'),
  mate:()=>'It is checkmate',block:()=>'Gets out of check',check:()=>'Gives check, so the opponent has to respond',
  escape:(o,p,by)=>`Moves the ${p} out of reach of ${P(o)} ${by}`,save:(o,by,q,t)=>`Stops ${P(o)} ${by} from taking the ${t} on ${q}`,
  fork:l=>`Attacks ${and(l.map(([q,t])=>`the ${t} on ${q}`))} at the same time`,threat:(q,t)=>`Threatens to take the ${t} on ${q} next`,
  open:(q,p,a,b)=>`Opens a path for the ${p} on ${q}, which goes from ${mv(a)} to ${b}`,jam:(o,p,a,b)=>`Hems in ${P(o)} ${p}, cutting it from ${mv(a)} to ${b}`,
  pair:()=>'Lines up with the soldier next to it so the two protect each other',cannon:()=>'Puts the cannon on the center file, aiming toward the enemy general',horse:()=>'Brings a horse off the back rank and into the game',king:()=>'Drops the general to the back rank, where fewer attacks can reach it',guard:()=>'Keeps a guard close to the general',mob:(p,a,b)=>`Gives the ${p} more room, from ${mv(a)} to ${b}`,
  lone:q=>`The soldier on ${q} is left on its own, with no soldier beside it for support.`,kingOut:()=>'The general has stepped forward and is easier to attack.',guardsOff:()=>'A guard has moved away from the general, leaving it exposed.',cannonOff:()=>'The central cannon has left its post, so the center file is open.',
  newAtk:(q,t,o,by)=>`The ${t} on ${q} is now under attack from ${P(o)} ${by}.`,rookJam:(q,a,b)=>`The chariot on ${q} is boxed in, down from ${mv(a)} to ${b}.`,dev:()=>'It was more urgent to bring out a horse or an elephant from the back rank.',
  drop:(w,a,b)=>`${cap1(P(w))} winning chances fell from about ${a}% to ${b}%.`,canMate:(o,k,n)=>`After this move, ${W(o)} can force checkmate in ${n}, starting with ${k}.`,
  moved:(o,p,by)=>`${cap1(P(o))} ${by} can simply take the ${p} that just moved.`,left:(o,p,by)=>`The ${p} was already under attack and was left there, so ${P(o)} ${by} can take it.`,opened:(o,p,by)=>`This move leaves the ${p} open to ${P(o)} ${by}.`,
  chkLose:(o,k,p)=>`${S(o)} can give check with ${k}, and the ${p} is lost while the check is being answered.`,multi:(o,k,l)=>`With ${k}, ${W(o)} ${V(o,'attack','attacks')} ${and(l.map(x=>'the '+x))} at once. They cannot all be saved.`,next:(o,k,p)=>`If ${W(o)} ${V(o,'reply','replies')} with ${k}, the ${p} falls next.`,later:(o,k)=>`If ${W(o)} ${V(o,'reply','replies')} with ${k}, a piece will be lost a few moves later.`,
  missMate:()=>'There was a forced checkmate here, and it was missed.',missGain:()=>'Nothing is lost right away, but there was a chance to win material.',shape:()=>'Nothing is lost right away, but the position gets worse.',fewer:(p,a,b)=>`The ${p} now has less room, down from ${mv(a)} to ${b}.`,passed:()=>'Passing gives the opponent a free move.',
  best:(o,k)=>`${cap1(P(o))} best reply is ${k}. Play through the line to see what follows.`,canChk:(o,k)=>`${S(o)} can press the attack with ${k}, check.`,better:k=>`${k} was better.`,quiet:()=>'It does not capture or threaten anything, but it improves the position',mateFrom:(n,same)=>`From here there ${same?'is':'was'} a forced checkmate in ${n}.`,
  trade:(w,L,A,n,rec)=>`In this line ${W(w)} ${L.length?V(w,'lose ','loses ')+many(L)+(A.length?' and ':''):''}${A.length?V(w,'win ','wins ')+many(A):''}, ${n?(n>0?`a gain of ${pt(n)}`:`a loss of ${pt(-n)}`)+(rec?', which only makes up for points already lost':''):'and the points come out even'}.`,
  feel:i=>i==3?'The position is even.':`This side is${B[i][2]}.`,after:(w,i)=>i==3?'After that the position is even.':`After that ${W(w)} ${V(w,B[i][0],B[i][1])}${B[i][2]}.`,mateIn:(w,n)=>`This leads to checkmate by ${w=='me'?'you':W(w)} within ${mv(n)}.`,
  story:x=>{if(!x.ans)return x.rc?`${S(x.o)} can take the ${x.rc} with ${x.rep}.`:x.rpass?`${S(x.o)} can pass.`:`${S(x.o)} can reply with ${x.rep}.`;
    return(x.rc?`If ${W(x.o)} ${V(x.o,'take','takes')} the ${x.rc} with ${x.rep}`:x.rpass?`If ${W(x.o)} ${V(x.o,'pass','passes')}`:`If ${W(x.o)} ${V(x.o,'reply','replies')} with ${x.rep}`)+(x.rchk?', giving check, ':', ')+
      (x.ac?`${W(x.w)} ${x.re?V(x.w,'recapture','recaptures'):V(x.w,'take','takes')} the ${x.ac} with ${x.ans}`:x.apass?`${W(x.w)} can pass`:`${W(x.w)} ${V(x.w,'continue','continues')} with ${x.ans}`)+(x.over?'. Checkmate':x.check?', giving check':'')+'.'},
  tooMany:(p,n)=>`Too many ${p}s. You can place up to ${n}.`,often:(k,p)=>`Your most common mistake is <b>${k}</b>, and it happens most often when you move ${an(p)}.`}}

{const W=w=>({me:'あなた',cpu:'コンピューター',cho:'楚',han:'漢'})[w],l2=l=>l.join('、'),B=['ほぼ勝勢です','大きく優勢です','やや優勢です','互角です','やや劣勢です','劣勢ですが、まだ粘れます'];
TALK.ja={fix:t=>t,dot:'。',join:l=>l.join('。')+'。',gap:'',
  told:x=>`${W(x.w)}の指し手は${x.kif}${x.cap?`、${x.cap}を取りました`:''}。${x.check?'王手です。':''}${x.why}`,acts:(w,k)=>`${W(w)}：${k}`,
  pass:()=>'へたに動くとかえって悪くなる局面なので、パスするほうが得です',
  cap:(o,p,re,up)=>`${W(o)}の${p}を取ります`+(re?(up?'。取り返されても、より価値の高い駒との交換になります':''):'。取り返される心配もありません'),
  mate:()=>'これで詰みです',block:()=>'王手を防ぎます',check:()=>'王手をかけ、相手に受けを強います',
  escape:(o,p,by)=>`${W(o)}の${by}に狙われている${p}を逃がします`,save:(o,by,q,t)=>`放っておくと${W(o)}の${by}に${q}の${t}を取られるので、それを防ぎます`,
  fork:l=>`${l2(l.map(([q,t])=>q+'の'+t))}を同時に狙います`,threat:(q,t)=>`次に${q}の${t}を取る狙いです`,
  open:(q,p,a,b)=>`${q}の${p}の道が開き、動ける場所が${a}か所から${b}か所に増えます`,jam:(o,p,a,b)=>`${W(o)}の${p}の道をふさぎ、動ける場所を${a}か所から${b}か所に減らします`,
  pair:p=>`隣の${p}と並び、互いに守り合います`,cannon:()=>'包を中央の筋に置き、相手の将をにらみます',horse:()=>'後ろの段にいた馬を戦いに参加させます',king:()=>'将をいちばん下の段に下げ、攻められる筋を減らします',guard:()=>'士を将のそばに寄せて守ります',mob:(p,a,b)=>`${p}の動ける場所が${a}か所から${b}か所に増えます`,
  lone:(q,p)=>`${q}の${p}が孤立し、隣で守ってくれる${p}がいません。`,kingOut:()=>'将が前に出て、攻められやすくなりました。',guardsOff:()=>'将を守っていた士が離れ、守りが薄くなりました。',cannonOff:()=>'将の前を守っていた中央の包が離れ、中央の筋が空きました。',
  newAtk:(q,t,o,by)=>`${q}の${t}が新たに${W(o)}の${by}に狙われています。`,rookJam:(q,a,b)=>`${q}の車の道がふさがり、動ける場所が${a}か所から${b}か所に減りました。`,dev:()=>'後ろの段に残っている馬や象を出すほうが急務でした。',
  drop:(w,a,b)=>`${W(w)}の勝率が約${a}%から${b}%に下がりました。`,canMate:(o,k,n)=>`この手を指すと、${W(o)}は${k}から${2*n-1}手で詰ませることができます。`,
  moved:(o,p,by)=>`いま動かした${p}を、${W(o)}の${by}にすぐ取られます。`,left:(o,p,by)=>`狙われていた${p}を逃がしも守りもしなかったため、${W(o)}の${by}に取られます。`,opened:(o,p,by)=>`この手によって、${p}が${W(o)}の${by}に取られる形になりました。`,
  chkLose:(o,k,p)=>`${W(o)}に${k}と王手をかけられると、受けている間に${p}を失います。`,multi:(o,k,l)=>`${W(o)}に${k}と指されると、${l2(l)}を同時に狙われます。すべてを守ることはできません。`,next:(o,k,p)=>`${W(o)}に${k}と応じられると、続いて${p}を取られます。`,later:(o,k)=>`${W(o)}に${k}と応じられると、数手先で駒を失います。`,
  missMate:()=>'詰ませるチャンスを逃しました。',missGain:()=>'すぐに駒を失うわけではありませんが、駒得のチャンスを逃しました。',shape:()=>'すぐに駒を失う手ではありませんが、形の面で損をします。',fewer:(p,a,b)=>`動かした${p}の行ける場所が${a}か所から${b}か所に減りました。`,passed:()=>'パスしている間に、相手が先に動いてきます。',
  best:(o,k)=>`${W(o)}の最善の応手は${k}です。手順を再生して、その後の流れを確かめてみましょう。`,canChk:(o,k)=>`${W(o)}は${k}の王手で攻め立てることができます。`,better:k=>`代わりに${k}のほうが良い手でした。`,quiet:()=>'すぐに取ったり狙ったりする手ではなく、駒の配置を整える手です',mateFrom:(n,same)=>`ここから${2*n-1}手で詰ませることができ${same?'ます':'ました'}。`,
  trade:(w,L,A,n,rec)=>`この手順では、${W(w)}は${L.length?l2(L)+(A.length?'を失い、':'を失って'):''}${A.length?l2(A)+'を取って':''}${n?`${Math.abs(n)}点の${n>0?'得':'損'}${rec?'ですが、それまでの損を取り戻す程度です。':'です。'}`:'、点数は変わりません。'}`,
  feel:i=>B[i]+'。',after:(w,i)=>i==3?'その後の形勢は互角です。':`その後の形勢は${W(w)}が${B[i]}。`,mateIn:(w,n)=>`この順は${2*n-1}手以内に${W(w)}が詰ませます。`,
  story:x=>{if(!x.ans)return x.rc?`${W(x.o)}は${x.rep}で${x.rc}を取ることができます。`:x.rpass?`${W(x.o)}はパスすることができます。`:`${W(x.o)}は${x.rep}と応じることができます。`;
    return`${W(x.o)}が${x.rc?`${x.rep}で${x.rc}を取れば`:x.rpass?'パスすれば':`${x.rep}と応じれば`}${x.rchk?'王手になります。そこで':'、'}${W(x.w)}は`+(x.ac?`${x.ans}で${x.ac}を${x.re?'取り返します':'取ります'}`:x.apass?'パスします':`${x.ans}と続けます`)+(x.over?'。これで詰みです':x.check?'。王手です':'')+'。'},
  tooMany:(p,n)=>`${p}が多すぎます。置けるのは${n}枚までです。`,often:(k,p)=>`いちばん多いミスは<b>${k}</b>で、${p}を動かしたときに最も多く出ています。`}}

{const W=w=>({me:'你',cpu:'电脑',cho:'楚方',han:'汉方'})[w],l2=l=>l.length<2?l.join(''):l.slice(0,-1).join('、')+'和'+l.at(-1),B=['已接近胜势','大占优势','稍占优势','双方均势','稍处下风','处于劣势，但还能坚持'];
TALK.zh={fix:t=>t,dot:'。',join:l=>l.join('。')+'。',gap:'',
  told:x=>`${W(x.w)}走${x.kif}${x.cap?`，吃掉了${x.cap}`:''}。${x.check?'将军。':''}${x.why}`,acts:(w,k)=>`${W(w)}：${k}`,
  pass:()=>'这个局面随便动子反而会变差，不如停一手',
  cap:(o,p,re,up)=>`吃掉${W(o)}的${p}`+(re?(up?'。即使被吃回，也是用低分子换高分子':''):'，而且不会被吃回'),
  mate:()=>'直接将死对方',block:()=>'解除将军',check:()=>'将军，迫使对方应将',
  escape:(o,p,by)=>`避开${W(o)}的${by}，保住${p}`,save:(o,by,q,t)=>`防止${W(o)}的${by}吃掉${q}的${t}`,
  fork:l=>`同时攻击${l2(l.map(([q,t])=>q+'的'+t))}`,threat:(q,t)=>`下一步要吃${q}的${t}`,
  open:(q,p,a,b)=>`打开${q}的${p}的通路，可走的位置从${a}个增加到${b}个`,jam:(o,p,a,b)=>`堵住${W(o)}${p}的去路，可走的位置从${a}个减少到${b}个`,
  pair:p=>`与旁边的${p}并排，互相保护`,cannon:()=>'把包放到中路，瞄准对方的将',horse:()=>'把底线的马调出来参战',king:()=>'把将退到底线，减少受攻击的线路',guard:()=>'让士靠近将，加强防守',mob:(p,a,b)=>`${p}可走的位置从${a}个增加到${b}个`,
  lone:(q,p)=>`${q}的${p}落了单，旁边没有${p}保护。`,kingOut:()=>'将走到前面，更容易受到攻击。',guardsOff:()=>'守在将旁边的士离开了，防守变得薄弱。',cannonOff:()=>'守在将前面的中包离开了，中路变得空虚。',
  newAtk:(q,t,o,by)=>`${q}的${t}现在受到${W(o)}${by}的攻击。`,rookJam:(q,a,b)=>`${q}的车被堵住，可走的位置从${a}个减少到${b}个。`,dev:()=>'当时更应该先把底线的马或象调出来。',
  drop:(w,a,b)=>`${W(w)}的胜率从约${a}%降到${b}%。`,canMate:(o,k,n)=>`走了这步之后，${W(o)}可以从${k}开始，${n}步将死对方。`,
  moved:(o,p,by)=>`刚走动的${p}马上会被${W(o)}的${by}吃掉。`,left:(o,p,by)=>`${p}本来就受到攻击，却没有躲开也没有保护，会被${W(o)}的${by}吃掉。`,opened:(o,p,by)=>`这步棋让${p}暴露在${W(o)}${by}的攻击之下。`,
  chkLose:(o,k,p)=>`${W(o)}走${k}将军，应将的时候就会丢掉${p}。`,multi:(o,k,l)=>`${W(o)}走${k}，可以同时攻击${l2(l)}，没办法全部保住。`,next:(o,k,p)=>`${W(o)}如果应以${k}，接下来${p}就会被吃掉。`,later:(o,k)=>`${W(o)}如果应以${k}，几步之后就会丢子。`,
  missMate:()=>'错过了将死对方的机会。',missGain:()=>'虽然没有马上丢子，但错过了得子的机会。',shape:()=>'虽然没有马上丢子，但阵形吃了亏。',fewer:(p,a,b)=>`走动后的${p}可走的位置从${a}个减少到${b}个。`,passed:()=>'停一手等于让对方先走。',
  best:(o,k)=>`${W(o)}最好的应着是${k}。可以播放后续着法，看看之后的变化。`,canChk:(o,k)=>`${W(o)}可以走${k}将军，继续进攻。`,better:k=>`走${k}会更好。`,quiet:()=>'这步棋不吃子也不直接威胁，而是调整子力位置',mateFrom:(n,same)=>`从这里开始${same?'':'本来'}可以${n}步将死对方。`,
  trade:(w,L,A,n,rec)=>`按这个走法，${W(w)}${L.length?'会丢掉'+l2(L)+(A.length?'，':''):''}${A.length?'吃掉'+l2(A):''}，${n?`${n>0?'净赚':'净亏'}${Math.abs(n)}分${rec?'，不过只是追回之前落后的分数':''}`:'分数不变'}。`,
  feel:i=>B[i]+'。',after:(w,i)=>i==3?'之后双方均势。':`之后${W(w)}${B[i]}。`,mateIn:(w,n)=>`这样走，${W(w)}会在${n}步之内将死对方。`,
  story:x=>{if(!x.ans)return x.rc?`${W(x.o)}可以走${x.rep}吃掉${x.rc}。`:x.rpass?`${W(x.o)}可以停一手。`:`${W(x.o)}可以应以${x.rep}。`;
    return`${W(x.o)}如果${x.rc?`走${x.rep}吃掉${x.rc}`:x.rpass?'停一手':`应以${x.rep}`}${x.rchk?'并将军':''}，${W(x.w)}就`+(x.ac?`走${x.ans}${x.re?'吃回':'吃掉'}${x.ac}`:x.apass?'停一手':`走${x.ans}继续`)+(x.over?'，将死对方':x.check?'，并将军':'')+'。'},
  tooMany:(p,n)=>`${p}太多了，最多只能放${n}个。`,often:(k,p)=>`你最常犯的错误是<b>${k}</b>，走${p}的时候出现得最多。`}}
const T=()=>TALK[LG],CM=()=>LG=='ja'?'、':LG=='zh'?'，':', ',CO=()=>LG=='ja'||LG=='zh'?'：':': ';

// ───────── 강의 글 ─────────
// 번역한 강의에서 {79}는 자리, {S7978}은 기보 한 수다. 화면에는 보기 좋게, 읽을 때는 소리 나는 대로 바꾼다.
const MOVE=/\{([RCNBAPKrcnbapk])(\d\d)(\d\d)\}/g,SQ=/\{(\d\d)\}/g;
const plain=t=>t.replace(MOVE,(_,c,a,b)=>kifText(c,a,b)).replace(SQ,'$1');
const NUM={en:['zero','one','two','three','four','five','six','seven','eight','nine'],ja:['ゼロ','いち','に','さん','よん','ご','ろく','なな','はち','きゅう'],zh:'零一二三四五六七八九'};
const loud=t=>{const d=s=>[...s].map(x=>NUM[LG][x]).join(LG=='zh'?'':' ');t=t.replace(MOVE,(_,c,a,b)=>LG=='en'?`${pn(c)} ${d(a)} to ${d(b)}`:LG=='ja'?`${d(a)} ${pn(c)} ${d(b)}`:`${d(a)}${pn(c)}${d(b)}`).replace(SQ,(_,a)=>d(a));
  return LG=='ja'?t.replace(/車/g,'しゃ').replace(/包/g,'ほう').replace(/士/g,'し').replace(/卒/g,'そつ').replace(/兵/g,'へい'):LG=='zh'?t.replace(/车/g,'居'):t};
function lesText(L){const ko={t:L.t,d:L.d,c:L.c,s:L.s};if(LG=='ko')return ko;const x=I18N[LG]?.[LESSONS.indexOf(L)];return x?{...x,c:_(L.c)}:ko}
const lesT=L=>plain(lesText(L).t),lesD=L=>plain(lesText(L).d);
