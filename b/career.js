/* 예전 게임(게임_전체)의 경력·8감각·선생님 카드·오늘의 슬롯 창을 그대로 옮김.
   3D 게임과의 연결: window.__GDAY(날짜) · __HOUR(시각) · __GWX(날씨) · __TOAST · __SAVE.
   coin(): 3D엔 아직 가게·돈이 없어서 G.car.coins에 모아 둠 */
(function(){
const $=id=>document.getElementById(id);
const G={lv:0,get day(){try{return window.__GDAY()}catch(e){return 1}},get wx(){try{return window.__GWX()}catch(e){return 'clear'}}};
let paused=false;const me={position:{x:0,z:0}};
const hour=()=>{try{return window.__HOUR()}catch(e){return 9}};
const msg=(t)=>{try{window.__TOAST(t)}catch(e){}};
const sfx=()=>{try{window.__SND&&window.__SND('get')}catch(e){}};
const save=()=>{try{window.__SAVE&&window.__SAVE.save()}catch(e){}};
const party=()=>{};
const coin=n=>{G.car.coins=(G.car.coins||0)+n;carToast('💰 +'+n+' 코인')};
/* ================= 경력 · 8감각 · 레벨업 카드 ================= */
const SENSE=[
 {k:'fly',e:'🎢',n:'비행 감각',sub:'고전역학',T:['활주로 구경꾼','견습 비행사','하늘 산책자','구름 위의 사람']},
 {k:'radio',e:'📡',n:'전파 감각',sub:'전자기학',T:['잡음 듣는 귀','주파수 친구','전파 조율사','전파의 마법사']},
 {k:'engine',e:'🔥',n:'엔진 손맛',sub:'열역학',T:['따끈한 손','엔진 친구','불꽃 조련사','엔진의 장인']},
 {k:'quantum',e:'✨',n:'양자 감각',sub:'양자역학',T:['양자 꼬마','중첩된 마음','얽힘 연구자','양자의 별']},
 {k:'wind',e:'🌬️',n:'바람 감각',sub:'유체역학',T:['산들바람','바람 친구','바람 읽는 사람','바람의 지휘자']},
 {k:'tough',e:'🧱',n:'튼튼함',sub:'고체역학',T:['단단한 손','든든한 기사','강철 기사','무너지지 않는 사람']},
 {k:'ctrl',e:'🎛️',n:'손끝 제어',sub:'제어공학',T:['조심스러운 손','부드러운 손','정밀한 손','황금 손끝']},
 {k:'atc',e:'🎧',n:'관제 감각',sub:'항공교통관제',T:['무전 듣는 귀','관제석 단골','하늘 교통정리사','하늘길 지휘자']}];
const SENSE_FX=['미니게임 과녁 +1%','VOR·DME·ILS 정확도·범위 +2','조명·발전기 내구 +2','양자 시설 +2','기상 시설 +2 · 돌풍 −1%','모든 시설 내구 +2','모든 시설 안정성 +2','레이더·감시 시설 +2'];
const TEACH={han:{n:'한 선배',p:'han'},doc:{n:'최 박사',p:'doc'},lab:{n:'유시온',p:'lab'},haru:{n:'하루',p:'haru'},ria:{n:'리아',p:'yunha'},capt:{n:'백노아 기장',p:'capt'}};
const CARDS=[
 ['han','고장 진단 요령',5,'소리부터 들어. 기계는 아프기 전에 꼭 티를 내.'],
 ['han','동축 케이블 손질',1,'커넥터 하나만 헐거워도 VOR 전체가 울어.'],
 ['han','비상발전기 깨우기',2,'발전기는 매주 한 번은 깨워 줘야 해. 잠꾸러기거든.'],
 ['doc','베르누이 칠판 강의',0,'빠르면 압력이 낮아진다. 그것만 알면 반은 안 거야.'],
 ['doc','도플러 VOR',1,'도는 안테나가 주파수를 살짝 바꾸지. 그게 방향이 되는 거야.'],
 ['doc','제트엔진 분해도',2,'빨아들이고, 누르고, 태우고, 내뿜는다. 네 박자야.'],
 ['doc','양자 얽힘 노트',3,'멀리 있어도 함께 움직이는 것들이 있지. 사람도 그렇고.'],
 ['lab','스펙트럼 분석',1,'봐요 봐요, 이 뾰족한 게 잡음이에요! 귀엽죠?'],
 ['lab','PID 튜닝 실험',6,'P는 세게, I는 꾸준히, D는 미리! 헤헤.'],
 ['lab','재료 피로 시험',5,'같은 힘을 백만 번 주면… 뚝. 무섭죠?'],
 ['lab','원자시계 만지기',3,'이 시계는 3억 년에 1초 틀려요! …제가 떨어뜨리지만 않으면요.'],
 ['haru','활주로 순서 짜기',7,'먼저 내릴 비행기, 먼저 뜰 비행기. 퍼즐 같아요.'],
 ['haru','교신 용어 연습',7,'"라저"는 들었다, "윌코"는 하겠다예요!'],
 ['haru','지상 이동 경로',6,'택시웨이는 꼬이면 안 돼요. 한 방향으로 흐르게.'],
 ['ria','바람장미 그리기',4,'바람은 어디서 불어오는지로 이름을 붙여.'],
 ['ria','ATIS 녹음',7,'정보 알파, 바람 270도 8노트… 매시간 새로 녹음해.'],
 ['capt','3° 접근 감각',0,'3도는 생각보다 완만해. 창밖보다 계기를 믿어.'],
 ['capt','트림 맞추기',6,'힘으로 버티지 말고 트림으로 맞춰. 손이 편해야 오래 날지.'],
 ['capt','측풍 착륙',4,'바람 쪽 날개를 살짝 낮춰. 크랩, 그리고 디크랩!'],
 ['capt','관제 교신 매너',7,'관제사 목소리가 빨라지면, 난 더 천천히 말해 줘.']];
const RANKS=[[1,'수습 기사'],[5,'기사보'],[10,'기사'],[15,'주임'],[20,'선임'],[25,'책임'],[30,'항행 명장']];
function carInit(){if(!G.car)G.car={xp:0,lv:1,sense:[1,1,1,1,1,1,1,1],teach:{han:0,doc:0,lab:0,haru:0,ria:0,capt:0},recent:[],pending:0,mg:{},log:[]};G.sense=G.car.sense}
carInit();
const carNeed=l=>40+25*l;/* 12/1 경력 XP 최종안: 40+25×L (Lv30까지 12,035) */
const carRank=l=>{let r=RANKS[0][1];for(const [L,n] of RANKS)if(l>=L)r=n;return r};
function senseTitleOf(i){const v=G.car.sense[i];return v>=20?SENSE[i].T[3]:v>=15?SENSE[i].T[2]:v>=10?SENSE[i].T[1]:v>=5?SENSE[i].T[0]:''}
function carHud(){let el=$('hCar');const h=$('hud');if(!h)return;if(!el){el=document.createElement('button');el.id='hCar';el.className='rb';el.style.cssText='height:24px;padding:0 8px;font-size:12px;display:inline-flex;align-items:center;gap:5px';el.onclick=e=>{if(e.target.closest&&e.target.closest('.slbx')){e.stopPropagation();slotClaim();return}senseOpen()};h.insertBefore(el,$('bSnd')||null)}
 const C=G.car,need=carNeed(C.lv),q=Math.max(0,Math.min(1,C.xp/need));
 el.innerHTML=`🎓 Lv${C.lv} <span style="display:inline-block;width:46px;height:7px;border-radius:4px;background:#e6dcf3;overflow:hidden"><i style="display:block;height:100%;width:${(q*100).toFixed(0)}%;background:linear-gradient(90deg,#9fd8c0,#b48ee8)"></i></span>${C.pending?' 🃏':''}${(()=>{const s=C.slot;if(slotReady())return ' <span style="padding:0 5px;border-radius:8px;background:#fff0c9;color:#9a5a12">📋 슬롯표</span>';if(!s||s.day!==G.day||!s.ev||s.got)return'';const h=hour(),nm=slotWhoName(s.who||'');if(h<s.h0)return ` <span class="slbx" style="padding:0 5px;border-radius:8px;background:#eee6f7;color:#6b4a2a">📦 ${String(s.h0).padStart(2,'0')}시 · ${nm}</span>`;const on=h<s.h1;return ` <span class="slbx" style="padding:0 6px;border-radius:8px;background:${on?'#ffe08a':'#f3ead9'};color:#6b4a2a;box-shadow:${on?'0 0 0 2px #fff7d6':'none'}">📦 받기${on?' ×'+s.m:''}</span>`})()}`}
function carToast(t){let el=$('carT');if(!el){el=document.createElement('div');el.id='carT';el.style.cssText="position:fixed;left:50%;top:58px;transform:translateX(-50%);z-index:79;padding:4px 12px;border-radius:999px;background:rgba(255,250,240,.95);color:#5a4a7a;font:700 14px 'Jua',sans-serif;box-shadow:0 3px 10px rgba(30,20,60,.25);pointer-events:none;transition:opacity .4s,transform .4s";document.body.appendChild(el)}
 el.textContent=t;el.style.opacity='1';el.style.transform='translateX(-50%) translateY(0)';clearTimeout(carToast.h);carToast.h=setTimeout(()=>{el.style.opacity='0';el.style.transform='translateX(-50%) translateY(-8px)'},1600)}
function slotNow(){const s=G.car&&G.car.slot;if(!s||s.day!==G.day)return 0;const h=hour();return h>=s.h0&&h<s.h1?s.m:0}
function addXP(n,why){carInit();if(!n)return;const C=G.car;C.xp+=n;/* 작은 경력은 조용히 쌓기만 (상단 Lv 막대로 확인). 큰 보상(10↑)만 알림 */if(n>=10)carToast('🎓 +'+n+' 경력'+(why?' · '+why:''));
 if(C.lv>=30){/* Lv30(항행 명장) 이후: 숙련 XP 1,200마다 카드 1장, 감각이 모두 20이면 기록만 */C.mx=(C.mx||0)+C.xp;C.xp=0;while(C.mx>=1200){C.mx-=1200;if(Object.values(C.sense).some(v=>v<20)){C.pending++;msg('🌟 숙련 경력 1,200! 누가 뭔가 가르쳐 주고 싶어 해요 🃏',5000)}}}
 while(C.lv<30&&C.xp>=carNeed(C.lv)){C.xp-=carNeed(C.lv);C.lv++;C.pending++;const r=carRank(C.lv);try{sfx('coin')}catch(e){}msg('🎉 경력 Lv'+C.lv+'!'+(RANKS.some(x=>x[0]===C.lv)?' 이제 '+r+'이에요!':'')+' 누가 뭔가 가르쳐 주고 싶어 해요 🃏',5000)}
 if(C.lv>=30&&C.xp>0){C.mx=(C.mx||0)+C.xp;C.xp=0;while(C.mx>=1200){C.mx-=1200;if(Object.values(C.sense).some(v=>v<20))C.pending++}}
 carHud();try{save()}catch(e){}}
// 3장 고르기: 서로 다른 세 사람, 1장은 가장 오래 못 배운 사람, 같은 사람 3연속이면 쉬어요
function carDeal(){const C=G.car,ok=c=>C.sense[c[2]]<20&&(c[2]!==3||(G.lv||0)>=2);
 const pool=Object.keys(TEACH).filter(t=>CARDS.some(c=>c[0]===t&&ok(c)));
 const r3=C.recent.slice(-3),rest=r3.length===3&&r3.every(x=>x===r3[0])?r3[0]:null;
 let cand=pool.filter(t=>t!==rest);if(cand.length<3)cand=pool.slice();
 const recentN=t=>C.recent.slice(-5).filter(x=>x===t).length;
 const longT=cand.slice().sort((a,b)=>(C.teach[a]||0)-(C.teach[b]||0)||Math.random()-.5)[0];
 const pick=[longT];
 while(pick.length<3&&pick.length<cand.length){const left=cand.filter(t=>!pick.includes(t));let tot=0;const w=left.map(t=>{const v=1/(1+recentN(t));tot+=v;return v});let r=Math.random()*tot,i=0;while(r>w[i]){r-=w[i];i++}pick.push(left[Math.min(i,left.length-1)])}
 const used=new Set();return pick.map((t,k)=>{const cs=CARDS.filter(c=>c[0]===t&&ok(c)&&!used.has(c[2]));const c=(cs.length?cs:CARDS.filter(c=>c[0]===t&&ok(c)))[Math.floor(Math.random()*Math.max(1,cs.length||1))];used.add(c[2]);return {t,c,long:k===0&&(C.teach[t]||0)<Math.max(...Object.values(C.teach))}})}
let CARDO=null;
function cardOpen(){carInit();const C=G.car;if(CARDO||!C.pending)return;const wasP=paused;paused=true;let rer=1,hand=carDeal();
 const o=document.createElement('div');o.id='cardO';CARDO=o;
 o.innerHTML=`<style>#cardO{position:fixed;inset:0;z-index:400;display:flex;align-items:center;justify-content:center;background:rgba(32,24,60,.62);font-family:'Jua','Gowun Dodum',sans-serif;animation:cF .3s}@keyframes cF{from{opacity:0}}
 #cardO .wrap{width:min(860px,96vw);max-height:calc(100dvh - 12px);overflow:auto;text-align:center;color:#fff}
 #cardO h2{margin:4px 0 2px;font-size:clamp(18px,3.2vw,26px);text-shadow:0 3px 0 #6b4a9a}#cardO .sub{font-size:14px;opacity:.9;margin-bottom:8px}
 #cardO .row{display:flex;gap:10px;justify-content:center}
 #cardO .cd{position:relative;flex:1 1 0;max-width:250px;background:#fffaf0;border-radius:20px;border:4px solid var(--c);color:#3e3358;padding:8px 8px 10px;cursor:pointer;box-shadow:0 8px 0 rgba(0,0,0,.18);animation:cIn .5s cubic-bezier(.2,1.3,.4,1) backwards;transition:transform .2s,opacity .3s}
 #cardO .cd:nth-child(2){animation-delay:.1s}#cardO .cd:nth-child(3){animation-delay:.2s}@keyframes cIn{from{transform:translateY(60px) rotate(-6deg);opacity:0}}
 #cardO .cd:hover{transform:translateY(-6px)}#cardO .cd.out{opacity:0;transform:scale(.9);pointer-events:none}#cardO .cd.pick{transform:scale(1.04)}
 #cardO .pt{height:clamp(84px,22vh,150px);display:flex;align-items:flex-end;justify-content:center;background:radial-gradient(circle at 50% 70%,var(--c) 0,transparent 70%);border-radius:14px;overflow:hidden}#cardO .pt img{height:140%;object-fit:contain;margin-bottom:-26%}
 #cardO .who{font-size:13px;color:#8a7aa3;margin-top:4px}#cardO .nm{font-size:clamp(15px,2.2vw,19px);margin:2px 0}
 #cardO .chip{display:inline-block;margin-top:4px;padding:3px 10px;border-radius:999px;background:var(--c);color:#3e3358;font-size:13px}
 #cardO .fx{font:12px 'Gowun Dodum',sans-serif;color:#7a6a93;margin-top:3px}
 #cardO .long{position:absolute;top:-10px;left:50%;transform:translateX(-50%);background:#ffe08a;color:#7a5a1a;font-size:12px;padding:2px 10px;border-radius:999px;white-space:nowrap;box-shadow:0 2px 0 #d9b75a}
 #cardO .say .fb{display:flex;justify-content:center}#cardO .picked .pt{height:78px;align-items:flex-start}#cardO .picked .pt img{height:300%;margin:2px 0 0}#cardO .picked .fx{display:none}#cardO .picked .sub{display:none}#cardO .picked .cd{max-width:300px}#cardO .say{margin-top:8px!important}#cardO .say{display:none;margin:10px auto 0;max-width:560px;background:#fffaf0;color:#3e3358;border-radius:16px;padding:10px 14px;font:15px/1.5 'Gowun Dodum',sans-serif}#cardO .say b{font-family:'Jua';color:#6b4a9a}
 #cardO .bt{margin-top:10px;display:flex;gap:8px;justify-content:center}#cardO button{border:0;border-radius:14px;padding:8px 16px;font:700 15px 'Jua',sans-serif;cursor:pointer}#cardO .re{background:#efe6fb;color:#6b4a9a}#cardO .rc{background:#d8f2e6;color:#2f6f55}#cardO .ok{background:#7cc8a4;color:#fff;display:none}</style>
 <div class="wrap"><h2>🎉 경력 Lv${C.lv} · ${carRank(C.lv)}</h2><div class="sub">누구에게 배울까요? 한 장을 골라요</div><div class="row"></div><div class="say"></div>
 <div class="bt"><button class="re">🔄 다시 뽑기 (1)</button><button class="rc">✨ 추천으로</button><button class="ok">고마워요!</button></div></div>`;
 document.body.appendChild(o);
 const COL=['#cfe3ff','#d9ccff','#ffd2b8','#f3d9ff','#c9f0e1','#e6dccb','#ffe6a8','#bfe7f2'];
 const draw=()=>{const row=o.querySelector('.row');row.innerHTML=hand.map((h,i)=>{const s=SENSE[h.c[2]],v=C.sense[h.c[2]];return `<div class="cd" data-i="${i}" style="--c:${COL[h.c[2]]}">${h.long?'<div class="long">💌 오랜만이에요</div>':''}<div class="pt"><img src="b/pt/${TEACH[h.t].p}_smile.webp" onerror="this.src='b/pt/${TEACH[h.t].p}.png'"></div><div class="who">${TEACH[h.t].n}</div><div class="nm">${h.c[1]}</div><div class="chip">${s.e} ${s.n} ${v} → ${v+1}</div><div class="fx">${SENSE_FX[h.c[2]]}</div></div>`}).join('');
  row.querySelectorAll('.cd').forEach(el=>el.onclick=()=>choose(+el.dataset.i))};
 const choose=i=>{const h=hand[i],si=h.c[2];o.querySelector('.wrap').classList.add('picked');o.querySelectorAll('.cd').forEach((el,k)=>{if(k!==i){el.classList.add('out');setTimeout(()=>el.style.display='none',260)}else{el.classList.add('pick');el.onclick=null;const im=el.querySelector('img');im.src='b/pt/'+TEACH[h.t].p+'_happy.webp'}});
  o.querySelector('.re').style.display='none';o.querySelector('.rc').style.display='none';
  const say=o.querySelector('.say');say.style.display='block';
  instTap(say,g=>{
  // 배움 결과: 타이밍(놓침/GOOD/PERFECT)에 따라 +2·+3 확률이 달라져요. 8번 연속 +1이면 다음은 +2 보장
  C.nb=C.nb||0;const P=[[.10,.01],[.22,.03],[.40,.08]][g];let amt=1;const r=Math.random();if(r<P[1])amt=3;else if(r<P[1]+P[0]||C.nb>=8)amt=2;if(amt>1)C.nb=0;else C.nb++;
  const before=C.sense[si];C.sense[si]=Math.min(20,before+amt);amt=C.sense[si]-before;C.teach[h.t]=(C.teach[h.t]||0)+1;C.recent.push(h.t);if(C.recent.length>8)C.recent.shift();C.pending--;C.log.push([G.day,h.t,h.c[1],amt,g]);
  const v=C.sense[si],ms=[5,10,15,20].some(x=>before<x&&v>=x);
  say.innerHTML=`<div class="fb"></div>`;
  learnGauge(say.querySelector('.fb'),amt,SENSE[si].e+' '+SENSE[si].n,()=>{const ch=o.querySelector('.cd.pick .chip');if(ch)ch.textContent=SENSE[si].e+' '+SENSE[si].n+' '+before+' → '+v;
   say.insertAdjacentHTML('beforeend',`<div style="margin-top:8px"><b>${TEACH[h.t].n}</b> “${h.c[3]}”<br><span style="color:#5a9a7a">${SENSE[si].e} ${SENSE[si].n} ${before} → ${v}점!</span>${amt>1?' <b style="color:#d08a1a">✦ 보너스 배움!</b>':''}${ms?` <b>✦ 새 칭호 「${senseTitleOf(si)}」</b>`:''}</div>`);
   if(ms||amt>1){try{party(me.position.x,2,me.position.z,0)}catch(e){}}
   const ok=o.querySelector('.ok');ok.style.display='inline-block';ok.textContent=C.pending?'고마워요! 다음 카드 →':'고마워요!';});
  carHud();save()},{small:1,kind:INST[h.t]||'radar'});
  const ok=o.querySelector('.ok');ok.style.display='none';
  ok.onclick=()=>{o.remove();CARDO=null;paused=wasP;carHud();save();if(C.pending)setTimeout(cardOpen,250)};carHud();save()};
 o.querySelector('.re').onclick=e=>{if(!rer)return;rer--;hand=carDeal();draw();e.target.textContent='🔄 다시 뽑기 (0)';e.target.disabled=true};
 o.querySelector('.rc').onclick=()=>{let bi=0,bv=99;hand.forEach((h,i)=>{const v=C.sense[h.c[2]];if(v<bv){bv=v;bi=i}});choose(bi)};
 draw()}
function senseOpen(){carInit();if($('senseO'))return;const C=G.car;const o=document.createElement('div');o.id='senseO';
 o.innerHTML=`<style>#senseO{position:fixed;inset:0;z-index:400;display:flex;align-items:center;justify-content:center;background:rgba(32,24,60,.5);font-family:'Jua',sans-serif}#senseO .c{width:min(560px,94vw);max-height:calc(100dvh - 16px);overflow:auto;background:#fffaf0;border:4px solid #f1dcff;border-radius:22px;padding:12px 14px;color:#3e3358}
 #senseO h3{margin:0 0 2px;text-align:center}#senseO .s{text-align:center;font:13px 'Gowun Dodum',sans-serif;color:#8a7aa3;margin-bottom:8px}#senseO .r{display:grid;grid-template-columns:28px 1fr 34px;gap:4px 8px;align-items:center;margin:5px 0}#senseO .r i{font-style:normal;font-size:20px}#senseO .n{font-size:15px}#senseO .n small{font:11px 'Gowun Dodum',sans-serif;color:#9a8fb0;margin-left:4px}#senseO .t{font:12px 'Gowun Dodum',sans-serif;color:#6b4a9a}
 #senseO .bar{grid-column:2;height:8px;border-radius:5px;background:#eee6f7;overflow:hidden}#senseO .bar b{display:block;height:100%;background:linear-gradient(90deg,#9fd8c0,#b48ee8)}#senseO .v{grid-row:span 2;text-align:right;font-size:17px;color:#6b4a9a}
 #senseO button{display:block;margin:10px auto 0;border:0;border-radius:12px;padding:8px 18px;font:700 15px 'Jua',sans-serif;background:#b48ee8;color:#fff;cursor:pointer}#senseO .lock{opacity:.45}</style>
 <div class="c"><h3>🎓 경력 Lv${C.lv} · ${carRank(C.lv)}</h3><div class="s">다음 레벨까지 ${carNeed(C.lv)-C.xp} 경력 · 여러 사람에게 고루 배워요</div>
 ${SENSE.map((s,i)=>{const v=C.sense[i],lock=i===3&&(G.lv||0)<2;const nx=[5,10,15,20].find(x=>x>v);return `<div class="r ${lock?'lock':''}"><i>${s.e}</i><div class="n">${s.n}<small>${s.sub}</small> ${senseTitleOf(i)?`<span class="t">「${senseTitleOf(i)}」</span>`:''}</div><div class="v">${lock?'🔒':v}</div><div class="bar"><b style="width:${v/20*100}%"></b></div></div>`}).join('')}
 ${C.pending?`<button class="pk">🃏 배울 카드 ${C.pending}장 고르기</button>`:''}<button class="cl">닫기</button></div>`;
 document.body.appendChild(o);o.querySelector('.cl').onclick=()=>o.remove();const pk=o.querySelector('.pk');if(pk)pk.onclick=()=>{o.remove();cardOpen()};
 o.addEventListener('click',e=>{if(e.target===o)o.remove()})}
function careerMG(kind,score){carInit();const C=G.car;if(!C.mg[kind]){C.mg[kind]=score||1;addXP(50,'첫 검사 통과')}else if((score||0)>C.mg[kind]){C.mg[kind]=score;addXP(10,'최고 기록')}}
setTimeout(carHud,800);
/* ---- 스플릿 플랩 전광판 (촤라라락-착!) ---- */
const FLAP_CSS=`.flapB{display:inline-flex;flex-direction:column;gap:6px;padding:10px 14px 10px 18px;border-radius:12px;background:#fdf6e6;position:relative;box-shadow:0 1px 0 #fff inset,0 3px 10px rgba(60,40,90,.12);border:1px solid #eadfca}.flapB::before{content:'';position:absolute;left:0;top:0;bottom:0;width:7px;border-radius:12px 0 0 12px;background:#7cc8a4}.flapB.bonus::before{background:#f2b84b}.flapR{display:flex;gap:3px;align-items:center;justify-content:center}.flapR .lb{font:700 11px 'Jua',sans-serif;letter-spacing:.08em;color:#9a8c74;width:62px;text-align:left}.fc{position:relative;min-width:21px;height:30px;padding:0 3px;border-radius:4px;background:linear-gradient(#3a3f52 0 49%,#2a2e3d 51%);color:#fff4dc;font:700 19px/30px 'Jua',monospace;text-align:center;overflow:hidden;box-shadow:0 1px 0 rgba(0,0,0,.25)}.fc::after{content:'';position:absolute;left:0;right:0;top:50%;height:1px;background:rgba(0,0,0,.45)}.fc.fl{animation:fl .07s linear}@keyframes fl{50%{transform:scaleY(.2)}}.fc.sp{background:none;box-shadow:none;min-width:8px}.fc.sp::after{display:none}.flapB.bonus .fc.st{color:#ffd88a;text-shadow:0 0 6px rgba(255,190,80,.8)}@media (max-width:560px){.fc{min-width:17px;height:27px;font-size:16px;line-height:27px;padding:0 2px}.flapR .lb{width:48px;font-size:10px}.flapR{gap:2px}}`;
function flapCSS(){if(!$('flapCss')){const s=document.createElement('style');s.id='flapCss';s.textContent=FLAP_CSS;document.head.appendChild(s)}}
function flapTick(f,v){try{const a=window.__flapAC||(window.__flapAC=new(window.AudioContext||window.webkitAudioContext)());if(a.state==='suspended')a.resume();const o=a.createOscillator(),g=a.createGain();o.type='square';o.frequency.value=f;g.gain.setValueAtTime(v,a.currentTime);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+.035);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.04)}catch(e){}}
function flapRoll(el,rows,cls,done){flapCSS();const POOL='ABCDEFGHJKLMNPRSTUVWXYZ0123456789+×:';
 el.innerHTML='<div class="flapB '+(cls||'')+'">'+rows.map(r=>{const lb=typeof r==='object'?r.l:'',v=typeof r==='object'?r.v:r;return '<div class="flapR">'+(lb?`<span class="lb">${lb}</span>`:'')+[...v].map(ch=>ch===' '?'<span class="fc sp" data-f="&nbsp;">&nbsp;</span>':`<span class="fc" data-f="${ch}">&nbsp;</span>`).join('')+'</div>'}).join('')+'</div>';
 const cells=[...el.querySelectorAll('.fc:not(.sp)')];let left=cells.length,last=0;
 cells.forEach((c,i)=>{const stopAt=380+i*55+(i===cells.length-1?420:0);const t0=performance.now();const iv=setInterval(()=>{const now=performance.now();if(now-t0>=stopAt){clearInterval(iv);c.innerHTML=c.dataset.f;c.classList.remove('fl');void c.offsetWidth;c.classList.add('fl','st');flapTick(220,.03);if(--left===0){if(cls==='bonus'){[0,90,180].forEach((d,k)=>setTimeout(()=>flapTick([880,1175,1568][k],.04),d));try{navigator.vibrate&&navigator.vibrate([20,40,30])}catch(e){}}else{try{navigator.vibrate&&navigator.vibrate(15)}catch(e){}}done&&setTimeout(done,250)}return}
  c.textContent=POOL[Math.floor(Math.random()*POOL.length)];c.classList.remove('fl');void c.offsetWidth;c.classList.add('fl');if(now-last>38){last=now;flapTick(1200+Math.random()*300,.012)}},55)})}
/* ---- 타이밍 원: 큰 원이 작아졌다 커졌다, 초록 원에 겹칠 때 탭! (0 놓침 · 1 GOOD · 2 PERFECT) ---- */
// 초록 칸 폭: 기본 ±12 · 손끝 제어 1점마다 +0.6 · (슬롯은 관제 감각 +0.3) · 날씨가 험하면 좁아지고 빨라져요
const RING_WX={clear:[1,1,''],rain:[.8,1.15,'🌧️ 비'],snow:[.85,1.1,'❄️ 눈'],fog:[.75,1.05,'🌫️ 안개'],heat:[.9,1.05,'🔥 폭염'],solar:[.7,1.25,'🌌 태양폭풍']};
// ---- 사람마다 다른 계기로 타이밍 맞추기 (0 MISS · 1 GOOD · 2 PERFECT) ----
// 값 v(0~1)가 숨 쉬듯 오르내리고, 가운데 초록 칸(손끝 제어·날씨로 폭이 바뀜)에 들어올 때 탭!
const INST={han:'torque',doc:'scope',lab:'spectrum',haru:'radar',ria:'wind',capt:'attitude'};
const INST_TIP={radar:'초록 띠에 들어올 때 탭!',torque:'바늘이 초록 토크에 왔을 때 탭! 딱 맞게 조여요',scope:'파형 꼭대기가 초록 줄에 닿을 때 탭!',spectrum:'신호 봉우리가 초록 칸에 닿을 때 탭!',wind:'풍속 바늘이 초록 칸에 왔을 때 탭!',attitude:'수평선이 가운데 초록 칸에 왔을 때 탭!'};
function instTap(el,cb,opt){opt=opt||{};const kind=opt.kind||'radar',C=G.car||{sense:[1,1,1,1,1,1,1,1]},W=RING_WX[G.wx]||RING_WX.clear,ct=C.sense[6]||1,ex=opt.atc?(C.sense[7]||1)*.3:0;
 const HWp=Math.max(6,Math.min(26,12*W[0]+ct*.6+ex)),hw=HWp/100,pf=Math.max(.025,hw*.33),PER=1.7/W[1],solar=G.wx==='solar',S=220,c0=S/2;
 const why=[`🎛️ 손끝 제어 +${(ct*.6).toFixed(1)}`];if(ex)why.push(`🎧 관제 +${ex.toFixed(1)}`);if(W[2])why.push(`${W[2]} · 칸 좁아짐`);
 const sz=opt.size||(opt.small?132:176),round=kind!=='scope'&&kind!=='spectrum';
 el.innerHTML=`<div style="display:flex;flex-direction:column;align-items:center;gap:4px"><canvas width="${S*2}" height="${S*2}" style="width:${sz}px;height:${sz}px;cursor:pointer;touch-action:manipulation;border-radius:${round?'50%':'14px'};box-shadow:0 6px 16px rgba(20,30,60,.28)"></canvas><button class="tapb" style="margin-top:2px;border:0;border-radius:999px;padding:9px 26px;font:17px 'Jua',sans-serif;color:#fff;background:#e77fa8;box-shadow:0 4px 0 #b95a80;cursor:pointer;animation:tapP 1s ease-in-out infinite">👆 지금! 탭</button><style>@keyframes tapP{50%{transform:scale(1.07)}}</style><div class="rtx" style="font:14px 'Jua',sans-serif;color:#4a3f66">${INST_TIP[kind]}</div><div style="font:11.5px 'Gowun Dodum',sans-serif;color:#8a7f9c">${why.join(' · ')}</div></div>`;
 const cv=el.querySelector('canvas'),x=cv.getContext('2d');x.scale(2,2);let t0=performance.now(),done=false,v=1,res=-1,fr=0,tick=0,seed=Math.random()*9;
 const val=now=>{const q=((now-t0)/1000/PER)%1;return Math.max(0,Math.min(1,.5+.5*Math.cos(q*Math.PI*2)+(solar?.03*Math.sin(now/37):0)))};
 const inB=u=>Math.abs(u-.5)<=hw,hot=()=>done?(res===2?'#ffd57a':res===1?'#8ff0c4':'#9aa6c0'):inB(v)?'#ffd57a':'#f3b0d0';
 const lbl=()=>{if(!done)return;fr++;const lab=['MISS','GOOD','PERFECT'][res],col=hot();x.save();x.globalAlpha=Math.min(1,fr/6);x.font=`900 ${res===2?24:21}px Jua`;x.textAlign='center';x.textBaseline='middle';x.lineWidth=5;x.strokeStyle='rgba(10,14,28,.75)';x.strokeText(lab,c0,kind==='torque'||kind==='wind'?c0+44:c0);x.fillStyle=col;x.fillText(lab,c0,kind==='torque'||kind==='wind'?c0+44:c0);x.restore()};
 const dark=(r)=>{const bg=x.createRadialGradient(c0,c0,10,c0,c0,S/2);bg.addColorStop(0,'#1d2b45');bg.addColorStop(1,'#111a2c');x.fillStyle=bg;if(r){x.beginPath();x.arc(c0,c0,S/2,0,7);x.fill()}else{x.beginPath();x.roundRect(0,0,S,S,18);x.fill()}};
 const dial=(face,ink,unit,maxN)=>{// 둥근 바늘 계기 (토크렌치·풍속계): 240° 눈금, 가운데가 초록 칸
  x.fillStyle=face;x.beginPath();x.arc(c0,c0,S/2,0,7);x.fill();x.strokeStyle='rgba(0,0,0,.25)';x.lineWidth=6;x.beginPath();x.arc(c0,c0,S/2-3,0,7);x.stroke();
  const A=u=>(-120+240*u)*Math.PI/180-Math.PI/2,R=S/2-18;
  x.strokeStyle='rgba(90,190,140,.9)';x.lineWidth=14;x.beginPath();x.arc(c0,c0,R-6,A(.5-hw),A(.5+hw));x.stroke();
  x.strokeStyle='rgba(255,200,90,.95)';x.lineWidth=14;x.beginPath();x.arc(c0,c0,R-6,A(.5-pf),A(.5+pf));x.stroke();
  for(let i=0;i<=20;i++){const a=A(i/20);x.strokeStyle=ink;x.lineWidth=i%5?1:2.2;x.beginPath();x.moveTo(c0+Math.cos(a)*R,c0+Math.sin(a)*R);x.lineTo(c0+Math.cos(a)*(R-(i%5?7:13)),c0+Math.sin(a)*(R-(i%5?7:13)));x.stroke()}
  x.fillStyle=ink;x.font='12px Jua';x.textAlign='center';x.textBaseline='middle';for(let i=0;i<=4;i++){const a=A(i/4);x.fillText(Math.round(maxN*i/4),c0+Math.cos(a)*(R-25),c0+Math.sin(a)*(R-25))}
  x.font='13px Jua';x.fillText(unit,c0,c0+28);
  const a=A(v),col=hot();x.save();x.translate(c0,c0);x.rotate(a+Math.PI/2);x.fillStyle=col;x.shadowColor=col;x.shadowBlur=8;x.beginPath();x.moveTo(-4,10);x.lineTo(0,-(R-10));x.lineTo(4,10);x.closePath();x.fill();x.restore();x.fillStyle=ink;x.beginPath();x.arc(c0,c0,7,0,7);x.fill()};
 const draw=now=>{if(!done)v=val(now);x.clearRect(0,0,S,S);const col=hot();
  if(kind==='radar'){dark(1);const RMIN=8,RMAX=104,RR=u=>RMIN+(RMAX-RMIN)*u,RT=RR(.5),b1=RR(.5-hw),b2=RR(.5+hw);
   x.fillStyle='rgba(120,226,180,.20)';x.beginPath();x.arc(c0,c0,b2,0,7);x.arc(c0,c0,b1,0,7,true);x.fill();
   [b1-22,b1,b2,b2+22].forEach((rr,k)=>{const g=k===1||k===2;x.strokeStyle=g?'rgba(132,236,190,.9)':'rgba(150,190,220,.28)';x.lineWidth=g?1.6:1;x.beginPath();x.arc(c0,c0,Math.max(2,rr),0,7);x.stroke()});
   x.save();x.setLineDash([2,4]);x.strokeStyle='rgba(190,255,225,.75)';x.lineWidth=1.2;x.beginPath();x.arc(c0,c0,RT,0,7);x.stroke();x.restore();
   x.strokeStyle='rgba(150,190,220,.18)';x.lineWidth=1;x.beginPath();x.moveTo(0,c0);x.lineTo(S,c0);x.moveTo(c0,0);x.lineTo(c0,S);x.stroke();
   x.save();x.translate(c0,c0);x.rotate(now/1000*1.8);const sw=x.createLinearGradient(0,0,S/2,0);sw.addColorStop(0,'rgba(120,226,180,0)');sw.addColorStop(1,'rgba(120,226,180,.18)');x.fillStyle=sw;x.beginPath();x.moveTo(0,0);x.arc(0,0,S/2,-.5,0);x.closePath();x.fill();x.restore();
   x.strokeStyle=col;x.lineWidth=done?4:3;x.shadowColor=col;x.shadowBlur=14;x.beginPath();x.arc(c0,c0,Math.max(2,RR(v)),0,7);x.stroke();x.shadowBlur=0}
  else if(kind==='torque'){dial('#f4efe2','#3a3550','N·m',60);x.font='18px sans-serif';x.textAlign='center';x.fillText('🔧',c0,c0-34)}
  else if(kind==='wind'){dial('#e8f3fb','#2d4a66','kt',40);x.font='18px sans-serif';x.textAlign='center';x.fillText('🌬️',c0,c0-34)}
  else if(kind==='scope'){dark(0);x.strokeStyle='rgba(120,226,180,.13)';x.lineWidth=1;for(let i=1;i<8;i++){x.beginPath();x.moveTo(i*S/8,8);x.lineTo(i*S/8,S-8);x.stroke();x.beginPath();x.moveTo(8,i*S/8);x.lineTo(S-8,i*S/8);x.stroke()}
   const AMP=S*.44,Y=u=>u*AMP,bh=Y(.5+hw)-Y(.5-hw);x.fillStyle='rgba(120,226,180,.20)';x.fillRect(10,c0-Y(.5+hw),S-20,bh);x.fillRect(10,c0+Y(.5-hw),S-20,bh);
   x.save();x.setLineDash([3,4]);x.strokeStyle='rgba(190,255,225,.7)';[-1,1].forEach(sg=>{x.beginPath();x.moveTo(10,c0+sg*Y(.5));x.lineTo(S-10,c0+sg*Y(.5));x.stroke()});x.restore();
   x.strokeStyle=col;x.lineWidth=2.6;x.shadowColor=col;x.shadowBlur=10;x.beginPath();for(let i=0;i<=S;i+=3){const yy=c0-Math.sin(i/S*Math.PI*4+now/260)*Y(v);i?x.lineTo(i,yy):x.moveTo(i,yy)}x.stroke();x.shadowBlur=0;
   x.fillStyle='rgba(190,255,225,.6)';x.font='11px Jua';x.textAlign='left';x.fillText('CH1 · 1 V/div',12,18)}
  else if(kind==='spectrum'){dark(0);const base=S-26,TOP=S*.78,Yv=u=>base-u*TOP;
   x.fillStyle='rgba(120,226,180,.20)';x.fillRect(10,Yv(.5+hw),S-20,Yv(.5-hw)-Yv(.5+hw));x.save();x.setLineDash([3,4]);x.strokeStyle='rgba(190,255,225,.7)';x.beginPath();x.moveTo(10,Yv(.5));x.lineTo(S-10,Yv(.5));x.stroke();x.restore();
   const n=22,bw=(S-24)/n;for(let i=0;i<n;i++){const mid=i===11,hh=mid?v:(.08+.12*Math.abs(Math.sin(i*1.7+seed+now/(300+i*17))));x.fillStyle=mid?col:'rgba(140,170,210,.55)';if(mid){x.shadowColor=col;x.shadowBlur=10}x.fillRect(12+i*bw,Yv(hh),bw-2,base-Yv(hh));x.shadowBlur=0}
   x.strokeStyle='rgba(150,190,220,.35)';x.beginPath();x.moveTo(10,base+.5);x.lineTo(S-10,base+.5);x.stroke();x.fillStyle='rgba(190,255,225,.6)';x.font='11px Jua';x.textAlign='left';x.fillText('SPECTRUM · 1090 MHz',12,18)}
  else if(kind==='attitude'){const off=(v-.5)*2*S*.42;x.save();x.beginPath();x.arc(c0,c0,S/2,0,7);x.clip();x.fillStyle='#5aa0dc';x.fillRect(0,0,S,c0+off);x.fillStyle='#a4703f';x.fillRect(0,c0+off,S,S);x.strokeStyle='#fff';x.lineWidth=2;x.beginPath();x.moveTo(0,c0+off);x.lineTo(S,c0+off);x.stroke();
   for(let k=-3;k<=3;k++){if(!k)continue;const yy=c0+off-k*22;x.strokeStyle='rgba(255,255,255,.75)';x.lineWidth=1.4;x.beginPath();x.moveTo(c0-(k%2?14:24),yy);x.lineTo(c0+(k%2?14:24),yy);x.stroke()}
   const bh=hw*2*S*.42;x.fillStyle='rgba(120,226,180,.28)';x.fillRect(16,c0-bh,S-32,bh*2);x.strokeStyle='rgba(132,236,190,.95)';x.lineWidth=1.6;x.strokeRect(16,c0-bh,S-32,bh*2);x.restore();
   x.strokeStyle='#2a2f45';x.lineWidth=10;x.beginPath();x.arc(c0,c0,S/2-5,0,7);x.stroke();
   x.strokeStyle=col;x.lineWidth=5;x.shadowColor=col;x.shadowBlur=8;x.beginPath();x.moveTo(c0-62,c0);x.lineTo(c0-22,c0);x.lineTo(c0-12,c0+10);x.moveTo(c0+62,c0);x.lineTo(c0+22,c0);x.lineTo(c0+12,c0+10);x.stroke();x.shadowBlur=0;x.fillStyle=col;x.beginPath();x.arc(c0,c0,4,0,7);x.fill()}
  lbl();if(!done&&inB(v)&&now-tick>140){tick=now;flapTick(900,.008)}
  if(!done||fr<40)requestAnimationFrame(draw)};
 const hit=()=>{if(done)return;done=true;const d=Math.abs(v-.5);res=d<=pf?2:d<=hw?1:0;
  if(res===2){[0,70,140].forEach((dl,k)=>setTimeout(()=>flapTick([1047,1319,1568][k],.04),dl));try{navigator.vibrate&&navigator.vibrate([18,30,24])}catch(e){}}else if(res===1){flapTick(988,.035);try{navigator.vibrate&&navigator.vibrate(14)}catch(e){}}else{flapTick(330,.03);try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}}
  {const b=el.querySelector('.tapb');if(b){b.style.animation='none';b.style.background=res===2?'#e0a21a':res===1?'#3f9a6f':'#a39bb5';b.style.boxShadow='none';b.textContent=['MISS','GOOD!','PERFECT!'][res]}}el.querySelector('.rtx').textContent=res===2?'완벽한 타이밍! 보너스 확률 UP':res===1?'좋아요! 보너스 확률 조금 UP':'괜찮아요, 기본 확률로 돌려요';window.removeEventListener('keydown',kd);setTimeout(()=>cb(res),750)};
 const kd=e=>{if(e.code==='Space'||e.key==='Enter'){e.preventDefault();hit()}};
 cv.addEventListener('pointerdown',e=>{e.preventDefault();hit()});const tb=el.querySelector('.tapb');tb.addEventListener('pointerdown',e=>{e.preventDefault();hit()});
 const ov=el.closest('#cardO,#slotO');const anyTap=e=>{if(done||e.target.closest('button:not(.tapb)'))return;hit()};if(ov)ov.addEventListener('pointerdown',anyTap);window.addEventListener('keydown',kd);requestAnimationFrame(draw);
 setTimeout(()=>{if(!done){v=1;hit()}},8000)}
function ringTap(el,cb,opt){return instTap(el,cb,Object.assign({kind:'radar'},opt||{}))}
// ---- 배움계: 바늘이 +1 / +2 / +3 중 하나에 출렁이며 멈춰요 ----
function learnGauge(el,amt,label,done){const D=150,S=D*2;el.innerHTML=`<div style="display:flex;align-items:center;gap:12px;justify-content:center"><canvas width="${S}" height="${S}" style="width:${D}px;height:${D}px"></canvas><div style="text-align:left"><div style="font:10.5px 'Jua',sans-serif;letter-spacing:.1em;color:#9a8c74">배움계</div><div style="font:15px 'Jua',sans-serif;color:#4a3f66">${label}</div><div class="lgv" style="font:30px 'Jua',sans-serif;color:#2c3558;min-height:36px">&nbsp;</div></div></div>`;
 const x=el.querySelector('canvas').getContext('2d');x.scale(2,2);const c0=D/2,R=D/2-4,A=u=>(-120+240*u)*Math.PI/180-Math.PI/2,U=a=>(a-.5)/2.6+.1;// +1→.0… 매핑: 0.5~3.5
 const uv=n=>(n-.5)/3,T0=performance.now(),DUR=2100;let fin=false,lt=0;
 const frame=now=>{const e=now-T0;x.clearRect(0,0,D,D);
  const g=x.createRadialGradient(c0,c0-10,4,c0,c0,R+4);g.addColorStop(0,'#4a5270');g.addColorStop(1,'#20263a');x.fillStyle=g;x.beginPath();x.arc(c0,c0,R+3,0,7);x.fill();x.fillStyle='#171c2c';x.beginPath();x.arc(c0,c0,R-4,0,7);x.fill();
  [[.5,1.5,'rgba(124,220,170,.85)'],[1.5,2.5,'rgba(255,214,110,.9)'],[2.5,3.5,'rgba(255,140,170,.9)']].forEach(([a,b,c])=>{x.strokeStyle=c;x.lineWidth=8;x.beginPath();x.arc(c0,c0,R-13,A(uv(a)),A(uv(b)));x.stroke()});
  x.fillStyle='#f2ead6';x.font='15px Jua';x.textAlign='center';x.textBaseline='middle';[1,2,3].forEach(n=>{const a=A(uv(n));x.fillText('+'+n,c0+Math.cos(a)*(R-32),c0+Math.sin(a)*(R-32))});
  let u;if(e<DUR){const q=e/DUR,ez=1-Math.pow(1-q,3);u=(.5+.45*Math.sin(q*Math.PI*6)*(1-q))*(1-ez)+uv(amt)*ez}else{const k=e-DUR;u=uv(amt)+Math.sin(k/55)*.03*Math.exp(-k/200)}
  u=Math.max(0,Math.min(1,u));const st=Math.floor(u*12);if(st!==lt&&e<DUR){lt=st;flapTick(1300,.009)}
  const col=amt>=3?'#ff9fbf':amt>=2?'#ffd57a':'#8ff0c4';x.save();x.translate(c0,c0);x.rotate(A(u)+Math.PI/2);x.fillStyle=col;x.shadowColor=col;x.shadowBlur=8;x.beginPath();x.moveTo(-4,8);x.lineTo(0,-(R-14));x.lineTo(4,8);x.closePath();x.fill();x.restore();x.fillStyle='#e8e2d4';x.beginPath();x.arc(c0,c0,5.5,0,7);x.fill();
  if(e>=DUR&&!fin){fin=true;flapTick(240,.04);el.querySelector('.lgv').textContent='+'+amt+(amt>1?' ✦':'');if(amt>1){[0,90,180].forEach((d,k)=>setTimeout(()=>flapTick([880,1175,1568][k],.04),d));try{navigator.vibrate&&navigator.vibrate([20,40,30])}catch(e){}}else{try{navigator.vibrate&&navigator.vibrate(15)}catch(e){}}setTimeout(()=>done&&done(),400)}
  if(e<DUR+900)requestAnimationFrame(frame)};
 requestAnimationFrame(frame)}

/* ---- 계기판 두 개: 슬롯 시계 + XP 배율계. 바늘이 휘휘 돌다가 출렁이며 멈춰요 ---- */
function gaugeRoll(el,s,bonus,done){const D=118,S=D*2;el.innerHTML=`<div class="gp" style="display:flex;gap:12px;justify-content:center;align-items:flex-start">${['SLOT 시계','보급 배율계'].map((l,k)=>`<div style="display:flex;flex-direction:column;align-items:center;gap:3px"><canvas width="${S}" height="${S}" style="width:${D}px;height:${D}px"></canvas><div class="gr${k}" style="font:15px 'Jua',sans-serif;color:#2c3558;min-height:18px">&nbsp;</div><div style="font:10.5px 'Jua',sans-serif;letter-spacing:.1em;color:#9a8c74">${l}</div></div>`).join('')}</div>`;
 const cs=[...el.querySelectorAll('canvas')].map(c=>{const x=c.getContext('2d');x.scale(2,2);return x}),c0=D/2,R=D/2-4;
 const bezel=x=>{const g=x.createRadialGradient(c0,c0-10,4,c0,c0,R+4);g.addColorStop(0,'#4a5270');g.addColorStop(1,'#20263a');x.fillStyle=g;x.beginPath();x.arc(c0,c0,R+3,0,7);x.fill();x.fillStyle='#171c2c';x.beginPath();x.arc(c0,c0,R-4,0,7);x.fill();
  [45,135,225,315].forEach(a=>{const r=a*Math.PI/180;x.fillStyle='#8a90a8';x.beginPath();x.arc(c0+Math.cos(r)*(R-1),c0+Math.sin(r)*(R-1),1.6,0,7);x.fill()})};
 const needle=(x,a,col)=>{x.save();x.translate(c0,c0);x.rotate(a);x.fillStyle=col;x.shadowColor=col;x.shadowBlur=6;x.beginPath();x.moveTo(-3,6);x.lineTo(0,-(R-12));x.lineTo(3,6);x.closePath();x.fill();x.shadowBlur=0;x.fillStyle='#e8e2d4';x.beginPath();x.arc(0,0,4.5,0,7);x.fill();x.restore()};
 // 시계: 12시간 문자판, 바늘이 여러 바퀴 돌다가 h0에 멈춤
 const hA=h=>((h%12)/12)*Math.PI*2-Math.PI/2+Math.PI/2; // 12시 = 위
 const T0=performance.now(),DUR1=1700,DUR2=2300,goal1=hA(s.h0)+Math.PI*2*3,goal2=0;
 const MA=v=>(-135+(v-1)/(1)*270)*Math.PI/180; // ×1.0 → -135°, ×2.0 → +135°
 let lastTk=[0,0],fin=[false,false],landed=0;
 const ease=q=>1-Math.pow(1-q,3);
 const frame=now=>{const e=now-T0;
  // --- 시계
  {const x=cs[0];x.clearRect(0,0,D,D);bezel(x);
   for(let i=0;i<12;i++){const a=i/12*Math.PI*2-Math.PI/2;x.strokeStyle=i%3?'#7d849c':'#f2ead6';x.lineWidth=i%3?1.2:2;x.beginPath();x.moveTo(c0+Math.cos(a)*(R-8),c0+Math.sin(a)*(R-8));x.lineTo(c0+Math.cos(a)*(R-14),c0+Math.sin(a)*(R-14));x.stroke()}
   x.fillStyle='#d9d2bf';x.font='11px Jua';x.textAlign='center';x.textBaseline='middle';[[12,0],[3,1],[6,2],[9,3]].forEach(([n,k])=>{const a=k/4*Math.PI*2-Math.PI/2;x.fillText(n,c0+Math.cos(a)*(R-23),c0+Math.sin(a)*(R-23))});
   const q=Math.min(1,e/DUR1);let a=goal1*ease(q);if(q>=1){a=goal1+Math.sin((e-DUR1)/60)*.06*Math.exp(-(e-DUR1)/180)}
   if(q>=1){const a0=hA(s.h0)-Math.PI/2,a1=hA(s.h1)-Math.PI/2;x.strokeStyle='rgba(124,220,170,.85)';x.lineWidth=6;x.beginPath();x.arc(c0,c0,R-11,a0,a1);x.stroke()}
   const step=Math.floor(a/(Math.PI/6));if(step!==lastTk[0]&&q<1){lastTk[0]=step;flapTick(1500,.01)}
   needle(x,a,'#ffcf7a');if(q>=1&&!fin[0]){fin[0]=true;flapTick(260,.035);el.querySelector('.gr0').textContent=`${String(s.h0).padStart(2,'0')}:00 – ${String(s.h1).padStart(2,'0')}:00`}}
  // --- 배율계: 바늘이 크게 휘청이다가 감쇠 진동하며 m에 멈춤
  {const x=cs[1];x.clearRect(0,0,D,D);bezel(x);
   const arc=(v0,v1,col)=>{x.strokeStyle=col;x.lineWidth=6;x.beginPath();x.arc(c0,c0,R-11,MA(v0)-Math.PI/2,MA(v1)-Math.PI/2);x.stroke()};
   arc(1,1.3,'rgba(124,220,170,.8)');arc(1.3,1.7,'rgba(255,214,110,.85)');arc(1.7,2,'rgba(255,140,170,.85)');
   for(let i=0;i<=10;i++){const a=MA(1+i/10)-Math.PI/2;x.strokeStyle=i%5?'#7d849c':'#f2ead6';x.lineWidth=i%5?1.1:2;x.beginPath();x.moveTo(c0+Math.cos(a)*(R-15),c0+Math.sin(a)*(R-15));x.lineTo(c0+Math.cos(a)*(R-21),c0+Math.sin(a)*(R-21));x.stroke()}
   x.fillStyle='#d9d2bf';x.font='10.5px Jua';x.textAlign='center';x.textBaseline='middle';[[1,'1.0'],[1.5,'1.5'],[2,'2.0']].forEach(([v,lb])=>{const a=MA(v)-Math.PI/2;x.fillText(lb,c0+Math.cos(a)*(R-30),c0+Math.sin(a)*(R-30))});
   x.fillStyle='#8a90a8';x.font='9px Jua';x.fillText('× XP',c0,c0+R*.45);
   let v;if(e<DUR2){const q=e/DUR2;v=1.5+.5*Math.sin(q*Math.PI*7)*(1-q)*1.0;v=v*(1-ease(q))+s.m*ease(q)}else{const k=(e-DUR2);v=s.m+Math.sin(k/55)*.05*Math.exp(-k/200)}
   v=Math.max(1,Math.min(2,v));const step=Math.floor(v*10);if(step!==lastTk[1]&&e<DUR2){lastTk[1]=step;flapTick(1200,.008)}
   needle(x,MA(v),bonus?'#ff9fbf':'#ffcf7a');if(e>=DUR2&&!fin[1]){fin[1]=true;flapTick(240,.04);el.querySelector('.gr1').textContent='×'+s.m;
    if(bonus){[0,90,180].forEach((d,k)=>setTimeout(()=>flapTick([880,1175,1568][k],.04),d));try{navigator.vibrate&&navigator.vibrate([20,40,30])}catch(e){}}else{try{navigator.vibrate&&navigator.vibrate(15)}catch(e){}}}}
  if(fin[0]&&fin[1]&&!landed){landed=1;setTimeout(()=>done&&done(),350)}
  if(e<DUR2+900)requestAnimationFrame(frame)};
 requestAnimationFrame(frame)}
/* ---- 오늘의 슬롯 배정 (관제탑) ---- 하루 1번, 3시간 동안 받을 수 있는 주민 보급 상자의 배율. 관제 감각이 높을수록 큰 상자 */
function slotRoll(g){g=g||0;const a=G.car.sense[7]||1,r=Math.random(),p2=[.06,.12,.25][g]+a*.006,p15=[.30,.40,.50][g]+a*.008;const m=r<p2?2:r<p2+p15?1.5:1.2;const h0=Math.max(Math.ceil(hour())+1,8)+Math.floor(Math.random()*6);return {day:G.day,h0:Math.min(h0,19),h1:Math.min(h0,19)+3,m}}

/* ---- 오늘의 슬롯 = 주민 보급 상자 (12월 1일 개편) ----
   경력 배율은 없앰. 슬롯표를 받을 때 오늘 상자를 보내 줄 주민이 정해지고, 레이더 띠 결과(×1.2/1.5/2)만큼 상자가 커짐.
   정해진 3시간 안에 상단 📦 칩을 누르면 배율 그대로, 시간이 지나면 같은 날 안에 기본 양(×1)으로 받음.
   [사람, 열리는 날, 날씨(없으면 아무 날), 무게, 제목, 한마디, {보상}]  · '골드'는 G.car.coins */
const SLOT_WHO={haru:['하루',12],ria:['리아',1],han:['한 선배',1],taeo:['태오',1],ij:['강이준',6],sion:['유시온',3],doc:['최 박사',4],sky:['최하늘',29],astro2:['별이',17],woojin:['선우진',8],ian:['서이안',5],noah:['백노아',4],miru:['미르',5],ham:['무선 아저씨',13],oh:['오 사장',3],sty:['미용사',9]};
const SLOT_POOL=[
 ['ria',0,0,2,'✈️ 비행기 귀걸이의 행운','오늘 슬롯 뽑기 잘했다고 리아가 간식비를 챙겨 줬어요.',{'골드':25,'딸기':3}],
 ['ria',0,0,2,'☕ 관제탑 창가 티타임','교대 시간에 같이 마시자고 라떼랑 케이크를 남겨 뒀대요.',{'카페라떼':1,'딸기 케이크':1,'골드':10}],
 ['ria',0,0,2,'🫐 활주로 산책길 열매','산책길 덤불에서 딴 열매를 나눠 줬어요.',{'블루베리':4,'라즈베리':3,'골드':10}],
 ['ria',0,'rain',4,'🌧️ 빗소리 관제실','비 오는 날은 하늘이 조용해요. 따뜻한 거 마시면서 쉬래요.',{'허니라떼':1,'골드':20}],
 ['han',0,0,2,'📏 원칙대로 점검 수당','"점검표는 대충 쓰는 게 아니야." 꼼꼼히 쓴 값이래요.',{'골드':30}],
 ['han',0,0,2,'🌿 한 선배의 텃밭 나눔','관사 앞 텃밭에서 허브랑 씨앗을 덜어 주셨어요.',{'허브':3,'토마토 씨앗':2,'허브 씨앗':2,'골드':10}],
 ['han',0,0,2,'📒 옛 점검 노트','신입 때 쓰던 노트를 빌려주셨어요. 여백에 메모가 빼곡해요.',{'연구 노트':1,'골드':15}],
 ['han',0,'snow',4,'🥛 한 선배의 보온병','눈 오는 날엔 꿀우유가 최고래요.',{'꿀우유':2,'골드':15}],
 ['taeo',0,0,2,'🔩 부품 정리 수당','공방 선반을 같이 정리했더니 남는 부품을 나눠 줬어요.',{'철 스크랩':3,'쇠못':4,'골드':10}],
 ['taeo',0,0,2,'🧮 숫자 헷갈린 발주서','태오가 발주 숫자를 또 헷갈려서 구리가 잔뜩 왔대요. 나눠 쓰재요.',{'구리 스크랩':4,'골드':10}],
 ['taeo',0,0,2,'🥞 공방 간식 시간','"손이 빠르려면 배가 불러야지!" 팬케이크를 구워 왔어요.',{'꿀 팬케이크':1,'우유':2,'골드':10}],
 ['taeo',0,0,1,'🧰 쓰던 공구 물려주기','새 공구를 들였다며 쓰던 걸 깨끗이 닦아 줬어요.',{'공구':1,'목재 판자':3}],
 ['haru',12,0,2,'📻 교신 카드 정리 도우미','하루가 교신 카드를 같이 정리해 줘서 고맙대요.',{'골드':20,'꿀':1,'사과주스':1}],
 ['haru',12,0,2,'🍯 신입의 야식 나눔','야간 근무용으로 산 간식이 너무 많대요.',{'꿀 팬케이크':1,'우유':2,'골드':10}],
 ['haru',12,0,2,'🧁 첫 단독 근무 기념','처음 혼자 근무한 날이라 머핀을 돌렸어요.',{'블루베리 머핀':2,'골드':15}],
 ['haru',12,'fog',4,'🌫️ 안개 낀 관제석','안개라 할 일이 적대요. 같이 오렌지주스 마시재요.',{'오렌지주스':2,'골드':15}],
 ['ij',6,0,2,'💡 등 닦기 동행','강이준과 진입등을 같이 닦았어요. 말없이 구리선을 건넸어요.',{'구리선':2,'골드':15}],
 ['ij',6,0,2,'🔦 야간 등화 점검 수당','밤 점검을 도와준 몫이래요.',{'골드':30}],
 ['ij',6,0,1,'🏮 손수 만든 장식등','"…남아서." 작은 구리 장식등을 내밀었어요.',{'구리 장식등':1,'골드':10}],
 ['ij',6,'fog',4,'🌫️ 안개 속 진입등','안개 날 진입등이 잘 보였다고 고맙대요.',{'허니라떼':1,'골드':20}],
 ['sion',3,0,3,'🌱 씨앗 실험 남은 것','유시온이 실험하고 남은 씨앗을 한 봉지 줬어요.',{'밀 씨앗':4,'감자 씨앗':3,'콩 씨앗':2}],
 ['sion',3,0,3,'🤖 삐뽀의 배달','삐뽀가 씨앗 상자를 들고 삐뽀삐뽀 왔어요.',{'토마토 씨앗':3,'딸기 씨앗':3,'벼 씨앗':2}],
 ['sion',3,0,2,'🍅 온실 수확 나눔','온실에서 너무 많이 열렸대요.',{'토마토':3,'감자':3,'허브':2}],
 ['sion',3,0,2,'🍄 버섯 표본 나눔','표본 찍고 남은 버섯이에요. 먹어도 된대요!',{'밤색버섯':2,'크림버섯':2,'골드':5}],
 ['doc',4,0,2,'🔭 망원경 당번 수당','최 박사님이 밤 관측을 도와준 몫을 주셨어요.',{'골드':30}],
 ['doc',4,0,2,'🍎 연구소 다과','연구소 다과 상자에서 꺼내 주셨어요.',{'꿀우유':1,'건조 사과':2,'골드':10}],
 ['doc',4,0,1,'📒 오래된 연구 노트','"자네라면 읽을 수 있겠지." 낡은 노트를 건네셨어요.',{'연구 노트':1,'골드':15}],
 ['doc',4,'clear',3,'✨ 별 보기 좋은 밤','맑은 날이라 밤 관측 야식을 미리 챙겨 주셨어요.',{'블루베리 머핀':1,'골드':20}],
 ['sky',29,0,2,'🕰️ 10년 지각 사과','"늦어서 미안." 하늘이 쑥스럽게 봉투를 줬어요.',{'골드':40}],
 ['sky',29,0,2,'🛰️ 궤도 간식 반납','우주에서 못 먹은 건조 과일이래요.',{'건조 블루베리':2,'건조 딸기':2,'골드':10}],
 ['sky',29,0,2,'🍊 주스가게 한 잔','퇴근길 주스가게에서 한 잔 더 샀대요.',{'오렌지주스':2,'골드':10}],
 ['astro2',17,0,2,'🎒 훈련 보급품 나눔','훈련 보급품이 남았다며 건조 과일을 나눠 줬어요.',{'건조 사과':2,'건조 오렌지':2,'골드':10}],
 ['astro2',17,0,2,'🚀 고고도 훈련 수당','별이의 훈련 비행을 도와준 몫이에요.',{'골드':30}],
 ['astro2',17,0,2,'🪖 헬멧 닦아 주기','헬멧을 반짝반짝 닦아 줬더니 라떼를 샀어요.',{'블루베리라떼':1,'골드':15}],
 ['woojin',8,0,2,'⏱️ 2분 도착 훈련','같이 뛰어 준 덕에 기록이 줄었대요.',{'골드':25}],
 ['woojin',8,0,2,'🔥 소방서 바비큐','훈련 끝나고 구운 생선이랑 감자를 나눠 줬어요.',{'허브 생선구이':1,'감자':2,'골드':5}],
 ['woojin',8,0,2,'🪱 호스 정리하다가','물가에서 호스를 감다가 지렁이를 한 통 모았대요.',{'지렁이 미끼':3,'골드':10}],
 ['woojin',8,'rain',4,'☔ 빗속 순찰 마치고','비 맞고 돌아와서 따뜻한 걸 같이 마셨어요.',{'카페라떼':1,'골드':15}],
 ['ian',5,0,2,'📋 체크리스트 세 번','"규정대로 했군." 서이안이 수당을 정확히 계산해 줬어요.',{'골드':35}],
 ['ian',5,0,2,'🍊 외가에서 온 과일 상자','외가에서 과일이 너무 많이 왔대요. 무심하게 건넸어요.',{'오렌지':4,'사과':4}],
 ['ian',5,0,2,'🥐 출장 간식','심사 출장길에 산 크루아상이 남았대요.',{'크루아상':2,'골드':10}],
 ['noah',4,0,2,'🛩️ 비행검사 협조 수당','FC-01이 내려오자마자 백노아가 수당을 챙겨 줬어요.',{'골드':30}],
 ['noah',4,0,2,'🔧 빌린 부품 갚기','태오한테 빌린 부품 갚는 김에 하나 더 샀대요.',{'구리선':2,'철 주괴':1,'골드':5}],
 ['noah',4,0,2,'🎣 하늘에서 본 물길','"위에서 보니 물고기 많은 데가 보이더라." 미끼를 줬어요.',{'새우 미끼':2,'특제 혼합 미끼':1,'골드':5}],
 ['noah',4,'clear',3,'☀️ 맑은 날 시험비행','하늘이 맑아서 기분이 좋대요.',{'골드':20,'블루베리':3}],
 ['miru',5,0,2,'📸 사진 모델 사례','미르 사진 모델이 되어 줬더니 사례를 줬어요.',{'골드':20,'사과':2}],
 ['miru',5,0,3,'🥚 맡긴 닭이 낳은 알','미르가 맡긴 닭이 알을 잔뜩 낳았대요.',{'달걀':4,'골드':5}],
 ['miru',5,0,2,'🌌 별 사진 엽서','밤하늘 사진으로 엽서를 만들어 팔았대요. 수익을 나눠 줬어요.',{'골드':25}],
 ['miru',5,'fog',4,'🌫️ 안개 호숫가 촬영','호숫가에서 찍다가 쓰고 남은 미끼래요.',{'곡물 미끼':3,'골드':10}],
 ['ham',13,0,2,'📡 안테나 조정 도우미','집 앞 안테나를 같이 돌렸어요.',{'구리선':2,'골드':15}],
 ['ham',13,0,2,'🐄 축사 들른 길','아침에 축사 들렀다가 우유랑 달걀을 받아 왔대요.',{'우유':3,'달걀':2}],
 ['ham',13,0,2,'📻 멀리서 온 교신','먼 데랑 교신이 닿았다고 신나서 한턱냈어요.',{'골드':25}],
 ['ham',13,0,2,'🧃 주스가게 같이 가기','오후 세 시 주스가게에 같이 가자며 두 잔 샀어요.',{'오렌지주스':1,'사과주스':1,'골드':5}],
 ['oh',3,0,2,'☕ 공항 사람은 커피 공짜','"공항 사람은 공짜!" 아메리카노 두 잔이에요.',{'아메리카노':2,'골드':5}],
 ['oh',3,0,2,'🫘 카페 원두 나눔','볶다 남은 원두랑 커피 체리를 나눠 줬어요.',{'로스팅 원두':2,'커피 체리':3}],
 ['oh',3,0,2,'🪑 의자 나르기 품삯','행사 의자를 같이 날라 준 품삯이래요.',{'골드':25,'식빵':2}],
 ['oh',3,'snow',4,'❄️ 눈 오는 날 꿀우유','눈 치우느라 고생했다고 꿀우유를 데워 줬어요.',{'꿀우유':2,'골드':10}],
 ['sty',9,0,2,'💇 마을 소식 듣기','머리 자르며 들은 마을 이야기를 들려줬어요. 덤도요.',{'골드':15,'딸기':3}],
 ['sty',9,0,2,'✂️ 단골 할인 쿠폰','단골이라고 할인해 준 만큼 돌려줬어요.',{'골드':25}],
 ['sty',9,0,2,'💐 미용실 꽃병 정리','꽃병 옆에 두었던 열매 바구니를 나눠 줬어요.',{'라즈베리':3,'블루베리':3,'골드':5}],
 ['sty',9,'rain',4,'🌧️ 손님 없는 비 오는 날','비 와서 손님이 없대요. 크림라떼 한 잔 같이해요.',{'크림라떼':1,'골드':10}],
 /* 두 사람이 함께 보내는 상자 (스토리 문서의 관계 그대로) */
 ['noah+taeo',4,0,1,'🤝 10년 친구의 부품 상자','백노아와 태오가 부품 상자를 같이 들고 왔어요.',{'철 주괴':1,'쇠못':4,'구리선':1,'골드':15}],
 ['ria+taeo',1,0,1,'🗯️ 티격태격 내기','"닫힌 기지" 소문 내기에서 진 쪽이 쐈대요.',{'딸기라떼':1,'꿀 팬케이크':1,'골드':10}],
 ['han+ian',5,0,1,'🎓 스승과 제자','한 선배와 서이안이 같이 점심을 사 줬어요.',{'토마토 파스타':1,'골드':25}],
 ['sky+astro2',29,0,1,'🌠 사제의 발사대 점검','발사대 점검 끝나고 둘이 같이 보낸 상자예요.',{'건조 오렌지':2,'블루베리 요구르트':1,'골드':25}],
 ['doc+sky',29,0,1,'👨‍👧 부녀의 저녁','최 박사님과 하늘이 저녁 반찬을 나눠 줬어요.',{'버섯수프':1,'식빵':2,'골드':15}],
 ['sty+noah',9,0,1,'💇 헬멧 자국 구조 작전','미용사가 백노아 머리를 살려 준 기념이래요.',{'골드':20,'사과주스':1}]];
const SLOT_SEED=['밀 씨앗','벼 씨앗','감자 씨앗','토마토 씨앗','콩 씨앗','딸기 씨앗','허브 씨앗'];
function slotWhoName(w){return w.split('+').map(k=>(SLOT_WHO[k]||[k])[0]).join(' · ')}
function slotPick(){const C=G.car,rec=C.slotHist||[],wx=G.wx;
 const L=SLOT_POOL.filter(e=>G.day>=Math.max(e[1],...e[0].split('+').map(k=>(SLOT_WHO[k]||[0,1])[1]))&&(!e[2]||e[2]===wx));
 const W=L.map(e=>e[3]*(e[0].split('+').some(k=>rec.includes(k))?.2:1)*(rec.includes(e[4])?.05:1));
 let r=Math.random()*W.reduce((a,b)=>a+b,0);for(let i=0;i<L.length;i++){r-=W[i];if(r<=0)return L[i]}return L[0]}
function slotGift(e,m){const out=[];for(const [k,v] of Object.entries(e[6])){const n=Math.max(1,Math.round(v*m));if(k==='골드'){G.car.coins=(G.car.coins||0)+n}else{try{window.BAG[k]=(window.BAG[k]||0)+n}catch(x){}}out.push(k+' '+n)}return out}
function slotBoxHTML(e,m){return Object.entries(e[6]).map(([k,v])=>`<span style="display:inline-block;margin:2px 4px 0 0;padding:1px 7px;border-radius:9px;background:#fff;color:#6b4a2a">${k==='골드'?'💰':SLOT_SEED.includes(k)?'🌱':'📦'} ${k} ${Math.max(1,Math.round(v*m))}</span>`).join('')}
function slotClaim(){const s=G.car&&G.car.slot;if(!s||s.day!==G.day||!s.ev||s.got)return;const h=hour();if(h<s.h0){msg('📦 '+slotWhoName(s.who)+'의 상자는 '+s.h0+'시에 도착해요');return}
 const m=h<s.h1?s.m:1;const e=SLOT_POOL.find(x=>x[4]===s.ev)||SLOT_POOL[0];const got=slotGift(e,m);s.got=1;sfx();msg('📦 '+slotWhoName(s.who)+'의 보급 상자'+(m>1?' ×'+m:'')+': '+got.join(', '),5000);carHud();save()}

function slotReady(){try{return !!(G.car&&G.day>=1&&(!G.car.slot||G.car.slot.day!==G.day)&&hour()>=7&&hour()<20)}catch(e){return false}}
function slotIcon(){}
let SLOTO=null;
function slotOpen(){carInit();if(SLOTO)return;const C=G.car;C.slot={day:G.day,h0:0,h1:0,m:1};const wasP=paused;paused=true;const who=G.day%2?{n:'하루',p:'haru',r:'관제사'}:{n:'리아',p:'yunha',r:'관제사'};
 const o=document.createElement('div');SLOTO=o;o.id='slotO';
 o.innerHTML=`<style>#slotO{position:fixed;inset:0;z-index:400;display:flex;align-items:center;justify-content:center;background:rgba(24,20,48,.5);backdrop-filter:blur(2px);font-family:'Jua',sans-serif;animation:sF .3s}@keyframes sF{from{opacity:0}}
 #slotO .k{width:min(640px,94vw);max-height:calc(100dvh - 16px);overflow-x:hidden;overflow-y:auto;background:#fffaf2;border-radius:22px;box-shadow:0 20px 50px rgba(20,14,50,.35);display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto 1fr;animation:sIn .4s cubic-bezier(.2,1.2,.4,1)}@keyframes sIn{from{transform:translateY(24px) scale(.97);opacity:0}}
 #slotO .hd{grid-column:1/-1;display:flex;align-items:center;gap:8px;padding:9px 16px;background:#2c3558;color:#fff4de}#slotO .hd .tg{font-size:11px;letter-spacing:.12em;padding:2px 8px;border-radius:999px;background:#7cc8a4;color:#1d3a2e}#slotO .hd b{font-size:17px;font-weight:400}#slotO .hd .dy{margin-left:auto;font-size:12px;opacity:.75;letter-spacing:.06em}
 #slotO .lf{padding:14px 10px 14px 16px;display:flex;align-items:center;justify-content:center}
 #slotO .rt{padding:14px 16px 14px 6px;display:flex;flex-direction:column;justify-content:center;gap:10px;min-width:0}
 #slotO .bb{display:flex;gap:10px;align-items:flex-start}#slotO .av{flex:none;width:52px;height:52px;border-radius:50%;background:#e4eefb;overflow:hidden;box-shadow:0 0 0 3px #fff,0 2px 6px rgba(40,30,80,.2)}#slotO .av img{width:100%;height:auto;margin-top:-4%;transform:scale(1.9);transform-origin:50% 14%}
 #slotO .tx{position:relative;background:#f1ecfa;border-radius:4px 14px 14px 14px;padding:8px 11px;font:14px/1.5 'Gowun Dodum',sans-serif;color:#3e3358}#slotO .tx b{font-family:'Jua';font-weight:400;color:#5b4a8a}
 #slotO .sp{display:flex;justify-content:center;min-height:0}
 #slotO .ok{align-self:flex-end;border:0;border-radius:12px;padding:8px 20px;font:16px 'Jua',sans-serif;background:#2c3558;color:#fff4de;cursor:pointer;visibility:hidden;box-shadow:0 3px 0 #1a2140}
 @media (max-aspect-ratio:1/1){#slotO .k{grid-template-columns:1fr}#slotO .lf{padding:14px 14px 4px}#slotO .rt{padding:6px 16px 16px}}
 @media (max-height:430px){#slotO .hd{padding:6px 14px}#slotO .lf,#slotO .rt{padding-top:8px;padding-bottom:8px}#slotO .rt{gap:7px}}
 /* 가로 폰(낮은 화면): 레이더·게이지·글씨를 줄여 '확인'까지 한 화면에 (새맵 v245) */@media (max-height:560px) and (min-aspect-ratio:1/1){#slotO .k{width:min(760px,96vw)}#slotO .hd{padding:5px 12px}#slotO .hd b{font-size:15px}#slotO .lf{zoom:.72;padding:6px 4px 6px 10px}#slotO .rt{gap:5px;padding:6px 12px 6px 4px}#slotO .av{width:38px;height:38px}#slotO .tx{font-size:12px;line-height:1.4;padding:6px 9px}#slotO .sp{zoom:.52;margin-top:-4px}#slotO .ok{padding:4px 16px;font-size:14px;margin-top:-34px}}</style>
 <div class="k"><div class="hd"><span class="tg">TOWER</span><b>오늘의 슬롯 배정</b><span class="dy">DAY ${G.day}</span></div>
 <div class="lf"><div class="fb"></div></div>
 <div class="rt"><div class="bb"><div class="av"><img src="b/pt/${who.p}_smile.webp" alt="${who.n}"></div><div class="tx"><b>${who.n}</b> · ${who.r}<br><span class="msg">레이더 띠에 맞춰 탭해 주세요. 잘 맞추면 좋은 시간대를 잡아 드릴게요!</span></div></div>
 <div class="sp"></div><button class="ok">확인</button></div></div>`;
 document.body.appendChild(o);
 const hh=x=>String(x).padStart(2,'0'),narrow=innerWidth<innerHeight,rs=Math.max(120,Math.min(narrow?200:190,(narrow?innerWidth*.55:innerHeight*.5)));
 ringTap(o.querySelector('.fb'),g=>{const s=C.slot=slotRoll(g);o.querySelector('.msg').textContent='시간표 맞추는 중…';
  gaugeRoll(o.querySelector('.sp'),s,s.m>=2,()=>{o.querySelector('.av img').src='b/pt/'+who.p+'_happy.webp';
   const ev=slotPick();s.ev=ev[4];s.who=ev[0];C.slotHist=[...ev[0].split('+'),ev[4],...(C.slotHist||[])].slice(0,12);const nm=slotWhoName(ev[0]);o.querySelector('.msg').innerHTML=`오늘 <b>${s.h0}시~${s.h1}시</b>에 <b>${nm}</b>의 보급 상자가 와요. 그 시간에 받으면 <b>×${s.m}</b>!${s.m>=2?' 와, 오늘 운 좋은데요?':''}<span style="display:block;margin-top:7px;padding:6px 9px;border-radius:10px;background:#fff3d6;color:#7a5418"><b style="color:#b06a12">${ev[4]}</b><br>${ev[5]}<span style="display:block;margin-top:5px;font-size:12px">${slotBoxHTML(ev,s.m)}</span><span style="display:block;margin-top:4px;font-size:11px;opacity:.75">시간이 지나도 오늘 안에는 기본 양으로 받을 수 있어요. 위쪽 📦 칩을 누르세요.</span></span>`;const b=o.querySelector('.ok');b.style.visibility='visible';b.onclick=()=>{o.remove();SLOTO=null;paused=wasP;carHud();save()}})},{atc:1,size:rs});
 save()}

/* 경력 단추 자리 (작은 정보창 아래) */
{const h=document.createElement('div');h.id='hud';h.style.cssText='position:fixed;left:10px;top:200px;z-index:7';document.body.appendChild(h);
 const st=document.createElement('style');st.textContent="#hud .rb{border:2px solid rgba(255,255,255,.9);border-radius:999px;background:linear-gradient(135deg,#efe6ff,#dcefff);color:#5a4a8c;font-family:Jua,'Gowun Dodum',sans-serif;box-shadow:0 3px 10px rgba(120,100,200,.25);cursor:pointer}";document.head.appendChild(st)}
carInit();setTimeout(carHud,500);
setInterval(()=>{try{if(slotReady()&&G.car.slotNote!==G.day){G.car.slotNote=G.day;msg('📋 오늘 슬롯표가 관제탑에 도착했어요! 관제탑 앞에서 받아 가요');save()}carHud()}catch(e){}},3000);
window.CAREER={careerMG,addXP,slotOpen,slotReady,slotClaim,senseOpen,cardOpen,carHud,slotNow,get:()=>G.car,set:c=>{if(c&&c.sense){G.car=c;G.sense=c.sense;carHud()}},isOpen:()=>!!(SLOTO||CARDO||document.getElementById('senseO'))};
})();
