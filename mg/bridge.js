/* 작은 공항 이야기 ↔ 미니게임 연결 (공용) */
(()=>{'use strict';
const Q=new URLSearchParams(location.search);
const inFrame=window.parent&&window.parent!==window;
const MG=window.MG={
 kind:Q.get('k')||document.documentElement.dataset.mg||'',
 ap:Q.get('ap')||'작은 공항',
 fac:Q.get('fac')||'',
 wx:Q.get('wx')||'',
 lv:Math.max(0,parseInt(Q.get('lv')||'0',10)||0),
 test:Q.get('test')==='1',
 inFrame,passed:false,
 post(type,data){if(inFrame)try{window.parent.postMessage({src:'airport-mg',type,kind:MG.kind,...(data||{})},'*')}catch(_){}},
 close(){if(inFrame)MG.post('close');else history.back()},
 pass(score,line){MG.passed=true;MG.score=score|0;show(true,line||'');},
 fail(line){show(false,line||'')},
 goaround(line){show('ga',line||'')}
};
// ---- 하드랜딩 → 자율보고 (처벌 없는 안전 보고) ----
const RPT={
 ils:{what:['LOC 좌우 정렬이 늦었어요','GP보다 높게(또는 낮게) 내려왔어요','접지 후 감속이 늦었어요','돌풍에 흔들렸어요'],next:['더 일찍 노란 점을 가운데로','조종간을 작게 여러 번','접지하자마자 역추진부터','바람 방향을 미리 보기']},
 vor:{what:['부채꼴 밖으로 자주 나갔어요','고도를 늦게 낮췄어요','활주로 중심선에서 벗어났어요','횡풍에 밀렸어요'],next:['바늘을 보고 일찍 수정','DME 거리 보며 미리 강하','활주로 정렬을 일찍','바람 반대쪽으로 살짝 보정']},
 papi:{what:['빨간 불이 많은 채로 내려왔어요 (낮음)','흰 불이 많은 채로 내려왔어요 (높음)','조종간을 크게 움직였어요','바람이 바뀔 때 늦게 대응했어요'],next:['2백 2적을 계속 유지','조종간은 살짝살짝','불빛 변화를 일찍 보기','바람 알림이 뜨면 바로 보정']}
};
MG.hard=(line,kind)=>{
 const k=kind||MG.kind,R=RPT[k]||RPT.ils;let old=document.getElementById('mgRpt');if(old)old.remove();
 const o=document.createElement('div');o.id='mgRpt';
 o.innerHTML=`<style>#mgRpt{color-scheme:only light;position:fixed;inset:0;z-index:2147483003;display:flex;align-items:center;justify-content:center;background:rgba(36,26,66,.55);font-family:'Jua','Gowun Dodum',sans-serif;animation:rF .3s}@keyframes rF{from{opacity:0}}
 #mgRpt .c{width:min(520px,94vw);max-height:calc(100dvh - 16px);overflow:auto;background:#fffaf0;border:4px solid #f1dcff;border-radius:24px;padding:12px 16px;color:#3e3358;box-shadow:0 14px 40px rgba(20,10,50,.45)}
 #mgRpt h3{margin:2px 0;font-size:21px;text-align:center}#mgRpt .s{text-align:center;font:14px 'Gowun Dodum',sans-serif;opacity:.8;margin-bottom:6px}
 #mgRpt .q{font-size:15px;margin:8px 0 4px;color:#6b4a9a}#mgRpt .ops{display:flex;flex-wrap:wrap;gap:6px}
 #mgRpt .ops button{border:2px solid #e3d3f5;background:#fff;border-radius:12px;padding:6px 10px;font:14px 'Gowun Dodum',sans-serif;color:#3e3358;cursor:pointer}#mgRpt .ops button.on{background:#efe3ff;border-color:#b48ee8;color:#4a2f7a;font-weight:700}
 #mgRpt .go{display:block;margin:12px auto 2px;border:0;border-radius:14px;padding:10px 22px;font:700 17px 'Jua',sans-serif;background:#b48ee8;color:#fff;box-shadow:0 4px 0 #8f6bc7;cursor:pointer}#mgRpt .go:disabled{opacity:.45}
 #mgRpt .skip{display:block;margin:6px auto 0;border:0;background:none;color:#9a8fb0;font:13px 'Gowun Dodum',sans-serif;text-decoration:underline;cursor:pointer}
 #mgRpt .noah{display:flex;gap:10px;align-items:flex-start;text-align:left;background:#eef6ff;border-radius:16px;padding:10px;margin:6px 0}#mgRpt .noah i{font-style:normal;font-size:36px;line-height:1}#mgRpt .noah b{color:#2f6f95}#mgRpt .noah p{margin:2px 0;font:14.5px/1.5 'Gowun Dodum',sans-serif}
 #mgRpt .stamp{display:none;text-align:center}#mgRpt .stamp b{display:inline-block;margin:8px 0;padding:6px 16px;border:4px solid #5bb88a;border-radius:14px;color:#3f9a6f;font-size:22px;transform:rotate(-6deg);animation:st .5s cubic-bezier(.3,1.8,.5,1)}@keyframes st{from{transform:scale(2.2) rotate(-20deg);opacity:0}}
 #mgRpt .stamp p{font:14px 'Gowun Dodum',sans-serif;margin:4px 0}</style>
 <div class="c"><div class="f"><h3>🛬 하드랜딩 · 📝 자율보고</h3><div class="s">${line||'기준보다 거칠게 내렸어요.'}<br>무슨 일이 있었는지 짧게 남겨 두면, 다음 비행이 더 안전해져요.</div>
 <div class="q">① 무슨 일이 있었나요? (여러 개 골라도 돼요)</div><div class="ops w">${R.what.map(s=>`<button>${s}</button>`).join('')}</div>
 <div class="q">② 다음엔 어떻게 해볼까요?</div><div class="ops n">${R.next.map(s=>`<button>${s}</button>`).join('')}</div>
 <button class="go" disabled>📮 보고서 제출</button><button class="skip">보고 안 하고 넘어가기</button></div>
 <div class="stamp"><b>접수 완료 ✓</b><p>보고해 줘서 고마워요! 이런 기록이 모여서 공항이 더 안전해져요.</p><p>🛡️ 안전문화 기록 <span class="cnt"></span>번째</p><button class="go again">✈️ 다시 도전</button></div></div>`;
 document.body.appendChild(o);
 const LS=(k,v)=>{try{if(v===undefined)return +localStorage.getItem(k)||0;localStorage.setItem(k,v)}catch(e){return 0}};
 const hl=LS('mgHL')+1;LS('mgHL',hl);
 const after=()=>{if(hl%3!==0)return;const un=LS('mgUnrep');LS('mgUnrep',0);noah(un)};
 o.querySelector('.skip').onclick=()=>{LS('mgUnrep',LS('mgUnrep')+1);MG.post('report-skip',{});o.remove();after()};
 const sel={w:new Set(),n:new Set()},go=o.querySelector('.f .go');
 const chk=()=>go.disabled=!(sel.w.size&&sel.n.size);
 for(const g of ['w','n'])o.querySelectorAll('.ops.'+g+' button').forEach(b=>b.onclick=()=>{b.classList.toggle('on');b.classList.contains('on')?sel[g].add(b.textContent):sel[g].delete(b.textContent);chk()});
 go.onclick=()=>{let n=1;try{n=(+localStorage.getItem('mgReports')||0)+1;localStorage.setItem('mgReports',n)}catch(e){}
  o.querySelector('.cnt').textContent=n;o.querySelector('.f').style.display='none';o.querySelector('.stamp').style.display='block';
  MG.post('report',{what:[...sel.w],next:[...sel.n]})};
 o.querySelector('.again').onclick=()=>{o.remove();after()};
};
// 하드랜딩 3번마다 서이안 감독관(항공당국)이 찾아와요. 보고를 다 했으면 페널티 없음, 빠뜨렸으면 한마디 + 과태료
function noah(un){const o=document.createElement('div');o.id='mgRpt';
 const good=un===0,pen=un*10;
 o.innerHTML=`<style>#mgRpt{color-scheme:only light;position:fixed;inset:0;z-index:2147483004;display:flex;align-items:center;justify-content:center;background:rgba(36,26,66,.55);font-family:'Jua','Gowun Dodum',sans-serif}#mgRpt .c{width:min(500px,94vw);background:#fffaf0;border:4px solid #e6dcc0;border-radius:24px;padding:14px 16px;color:#3e3358;box-shadow:0 14px 40px rgba(20,10,50,.45);text-align:center}#mgRpt h3{margin:2px 0 6px;font-size:20px}#mgRpt .noah{display:flex;gap:10px;align-items:flex-start;text-align:left;background:#f4f1e8;border-radius:16px;padding:10px;margin:6px 0}#mgRpt .noah img{width:118px;height:auto;align-self:flex-end;margin:-34px -4px -10px -6px;filter:drop-shadow(0 4px 6px rgba(40,30,80,.25));animation:nIn .45s cubic-bezier(.2,1.3,.4,1)}@keyframes nIn{from{transform:translateX(-40px);opacity:0}}#mgRpt .noah{align-items:center;overflow:visible}#mgRpt .noah b{color:#55607a}#mgRpt .noah p{margin:3px 0;font:14.5px/1.5 'Gowun Dodum',sans-serif}#mgRpt .pen{color:#c06a6a;font-size:15px;margin:6px 0}#mgRpt .go{display:block;margin:10px auto 2px;border:0;border-radius:14px;padding:10px 22px;font:700 17px 'Jua',sans-serif;background:${good?'#7cc8a4':'#7aa9d6'};color:#fff;cursor:pointer}</style>
 <div class="c"><h3>서이안 감독관이 찾아왔어요</h3><div class="noah"><img src="../../portraits/insp_${good?'smile':'think'}.png" alt="서이안 감독관"><div><b>서이안 · 항공당국 감독관</b>${good?
 `<p>하드랜딩 세 건, 보고서 세 건. 서류가 맞네요.</p><p>스스로 보고한 건에는 페널티 없습니다. …잘했어요. 방금 그 말은 서류에 안 적습니다.</p>`:
 `<p>하드랜딩 세 건인데, 보고서는 ${un}건 비어 있네요.</p><p>규정은 전부 누군가의 사고에서 나온 문장이에요. 숨긴 하드랜딩은 다음 사람의 사고가 됩니다.</p><p>이번엔 과태료로 끝냅니다. 다음엔 짧게라도 남기세요.</p>`}</div></div>
 ${good?'<div class="pen" style="color:#3f9a6f">✓ 페널티 없음 · 감독관 확인 완료</div>':`<div class="pen">⚠️ 미보고 ${un}건 · 과태료 코인 −${pen}</div>`}<button class="go">${good?'감사합니다!':'다음엔 꼭 보고할게요'}</button></div>`;
 document.body.appendChild(o);MG.post(good?'noah-praise':'noah-penalty',{unreported:un,coins:pen});o.querySelector('.go').onclick=()=>o.remove()}
// ---- 감각(스킬) · 맵 단계 · 반별 ----
{const S=(Q.get('sense')||'').split(',').map(Number),sv=i=>Math.max(1,Math.min(20,S[i]||1));
 MG.sense={fly:sv(0),radio:sv(1),engine:sv(2),quantum:sv(3),wind:sv(4),tough:sv(5),ctrl:sv(6),atc:sv(7)};
 MG.target=1+MG.sense.fly*.01;            // 비행 감각: 과녁 +1%/점
 MG.gust=1-MG.sense.wind*.01;             // 바람 감각: 돌풍 -1%/점
 MG.STAGES=[{n:'맑은 날',e:'☀️',g:.55},{n:'산들바람',e:'🍃',g:1},{n:'비와 돌풍',e:'🌧️',g:1.4},{n:'폭풍우',e:'⛈️',g:1.85,rain:1,storm:1},{n:'태양폭풍 교란',e:'🌞',g:1.15,noise:1}];
 MG.stage=Q.has('lv')?Math.max(0,Math.min(4,MG.lv)):null;
 MG.st=MG.stage==null?null:MG.STAGES[MG.stage];
 /* 12/24 공항 쪽 '단계 고르기'에서 온 값이 있으면 그걸로 (게임마다 6단계: 이름·바람·잡음·비·폭풍·옆바람·판정 너그러움) */
 if(Q.has('st')){MG.stage=Math.max(0,+Q.get('st')||0);MG.st={n:Q.get('sn')||'',e:Q.get('se')||'✈️',g:+(Q.get('g')||1),noise:+(Q.get('noise')||0),rain:+(Q.get('rain')||0),storm:+(Q.get('storm')||0),xw:+(Q.get('xw')||0)};MG.target*=+(Q.get('tol')||1);MG.stN=+(Q.get('stn')||6)}
 /* 12/25 게임마다 고유 장치: dme(VOR) · crab(ILS) · ant(MLAT) · ws(PAPI) */MG.mx=Q.get('mx')||'';
 MG.half=(v,thr)=>{let s=.5;for(let i=0;i<thr.length;i++)if(v>=thr[i])s=1+i*.5;return s};
 MG.rankIdx=v=>Math.max(0,Math.min(4,Math.ceil(v)-1));
 MG.starHTML=v=>{let h='';for(let i=1;i<=5;i++)h+=v>=i?'<span class="mgS">★</span>':v>=i-.5?'<span class="mgS mgH">★</span>':'<span class="mgS mgE">★</span>';return h+` <span class="mgSv">${v.toFixed(1)}</span>`};
 MG.starText=v=>'★'.repeat(Math.floor(v))+(v%1?'⯪':'')+'☆'.repeat(5-Math.ceil(v));
 // 캔버스용 반별 그리기
 MG.drawStars=(ctx,v,cx,cy,size,on,off)=>{const gap=size*1.08,x0=cx-gap*2;ctx.save();ctx.font=`900 ${size}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
  for(let i=0;i<5;i++){const x=x0+gap*i,f=Math.max(0,Math.min(1,v-i));ctx.fillStyle=off;ctx.fillText('★',x,cy);if(f>0){ctx.save();ctx.beginPath();ctx.rect(x-size/2,cy-size,size*f,size*2);ctx.clip();ctx.fillStyle=on;ctx.fillText('★',x,cy);ctx.restore()}}ctx.restore()};
}
// 공항 이름 바꿔 넣기
function rename(root){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(n.nodeValue.includes('구름공항'))n.nodeValue=n.nodeValue.replaceAll('구름공항',MG.ap)}}
const css=`#mgHome{position:fixed;left:max(8px,env(safe-area-inset-left));bottom:max(8px,env(safe-area-inset-bottom));z-index:2147483000;border:0;border-radius:999px;padding:7px 13px;font:700 14px 'Jua','Gowun Dodum',sans-serif;background:rgba(255,250,240,.92);color:#4a3b62;box-shadow:0 3px 10px rgba(30,20,60,.28);cursor:pointer}
#mgRes{position:fixed;left:50%;top:14px;transform:translate(-50%,-160%);z-index:2147483001;min-width:min(420px,88vw);max-width:92vw;padding:12px 16px 14px;border-radius:18px;background:#fffaf0;color:#3e3358;box-shadow:0 10px 32px rgba(30,20,60,.35);font-family:'Jua','Gowun Dodum',sans-serif;text-align:center;transition:transform .35s cubic-bezier(.2,1.4,.4,1)}
#mgRes.on{transform:translate(-50%,0)}#mgRes b{display:block;font-size:20px;margin-bottom:3px}#mgRes small{display:block;font-family:'Gowun Dodum',sans-serif;font-size:13px;opacity:.8;margin-bottom:8px;white-space:pre-line}
#mgRes button{border:0;border-radius:12px;padding:9px 16px;margin:2px 4px;font:700 15px 'Jua',sans-serif;cursor:pointer}#mgRes .go{background:#7cc8a4;color:#fff}#mgRes .no{background:#ece4f4;color:#4a3b62}
#mgRes.fail b{color:#c06a6a}
.mgS{display:inline-block}.mgE{opacity:.28}.mgH{color:transparent!important;background:linear-gradient(90deg,#f6c64f 50%,rgba(200,195,214,.45) 50%);-webkit-background-clip:text;background-clip:text}.mgSv{font-size:.55em;opacity:.8;vertical-align:middle}
#mgStage{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:2147482999;padding:5px 14px;border-radius:999px;background:rgba(255,250,240,.92);color:#4a3b62;font:700 14px 'Jua',sans-serif;box-shadow:0 3px 10px rgba(30,20,60,.25);pointer-events:none;transition:opacity .6s}`;

// ---- 시작 전 약자 설명 카드 ----
const AB={
 vor:{e:'🧭',k:'초단파 전방향 무선표지',w:[['V','HF'],['O','mnidirectional'],['R','ange']],c:['#e0679a','#f0a03a','#4aa3d8'],
  d:['공항의 <b>전파 등대</b>예요. 360개 방향으로 저마다 다른 전파 길(<b>래디얼</b>)을 쏴요.','비행기는 “나는 등대에서 <b>몇 도 방향</b>에 있구나”를 알 수 있어요.'],
  g:'보라색 부채꼴(선택한 래디얼) 안에 머물면서, 고도를 맞춰 공항까지 날아가요!'},
 dme:{e:'📏',k:'거리측정장비',w:[['D','istance'],['M','easuring'],['E','quipment']],c:['#5bb88a','#e0679a','#8a6fd1'],
  d:['비행기가 “삐!” 하고 물어보면 땅의 DME가 “삐!” 하고 대답해요.','그 <b>왕복 시간</b>으로 거리(<b>NM</b>, 해리)를 재요. VOR와 짝꿍이라 <b>방향 + 거리 = 내 위치</b>!'],
  g:'화면 아래 NM 숫자가 줄어드는 걸 보면서 공항까지 다가가요!'},
 ils:{e:'🛬',k:'계기착륙장치',w:[['I','nstrument'],['L','anding'],['S','ystem']],c:['#4aa3d8','#f0a03a','#5bb88a'],
  d:['활주로가 쏘는 전파 두 줄로 <b>안개 속에서도</b> 착륙할 수 있게 해줘요.','<span class="ab" style="color:#f0a03a">LOC</span> 로컬라이저: <b>좌우</b> 중앙선<br><span class="ab" style="color:#8a6fd1">GP</span> 글라이드패스: <b>내려가는 각도 3°</b>'],
  g:'노란 점을 십자 가운데에 맞춰 내려오고,<br>접지하면 역추진 + 브레이크로 멈춰요!'}
};
function intro(){
 let keys=[];
 if(MG.kind==='vor')keys=MG.fac==='dme'?['dme','vor']:MG.fac==='vor'?['vor','dme']:['vor','dme'];
 else if(MG.kind==='ils')keys=['ils'];
 if(!keys.length||MG.test)return;
 const card=k=>{const a=AB[k];return `<div class="it"><div class="big">${a.w.map((x,i)=>`<span style="color:${a.c[i]}">${x[0]}</span>`).join('')}</div>
  <div class="full">${a.w.map((x,i)=>`<span><b style="color:${a.c[i]}">${x[0]}</b>${x[1]}</span>`).join(' ')}</div>
  <div class="ko">${a.e} ${a.k}</div>${a.d.map(s=>`<p>${s}</p>`).join('')}</div>`};
 const main=AB[keys[0]];
 const o=document.createElement('div');o.id='mgIntro';
 o.innerHTML=`<style>#mgIntro{color-scheme:light;position:fixed;inset:0;z-index:2147483002;display:flex;align-items:center;justify-content:center;background:rgba(36,26,66,.55);font-family:'Jua','Gowun Dodum',sans-serif;animation:mgiF .35s}
@keyframes mgiF{from{opacity:0}}@keyframes mgiP{from{transform:scale(.6);opacity:0}}
#mgIntro .c{width:min(${keys.length>1?720:460}px,94vw);max-height:94vh;overflow:auto;background:#fffaf0;border:4px solid #f1dcff;border-radius:26px;padding:14px 16px 14px;box-shadow:0 14px 40px rgba(20,10,50,.45);color:#3e3358;text-align:center}
#mgIntro .row{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}
#mgIntro .it{flex:1 1 280px;background:#f6edff;border-radius:18px;padding:10px 12px 8px}
#mgIntro .big{font-size:58px;line-height:1;letter-spacing:4px;text-shadow:0 3px 0 #fff,0 5px 10px rgba(80,50,130,.18)}
#mgIntro .big span{display:inline-block;animation:mgiP .5s cubic-bezier(.2,1.6,.4,1) backwards}
#mgIntro .big span:nth-child(2){animation-delay:.12s}#mgIntro .big span:nth-child(3){animation-delay:.24s}
#mgIntro .full{font-size:15px;margin:6px 0 2px;color:#8a7aa3}#mgIntro .full b{font-size:19px}
#mgIntro .ko{font-size:19px;margin:2px 0 6px}
#mgIntro p{font-family:'Gowun Dodum','Jua',sans-serif;font-size:14px;line-height:1.5;margin:4px 0;text-align:left}
#mgIntro p b{color:#6b4a9a}#mgIntro .ab{font-family:'Jua';font-size:15px}
#mgIntro .g{margin:10px 2px 4px;background:#e6f7ff;border:2px dashed #9fd3ee;border-radius:14px;padding:8px 10px;font-size:15px;color:#2f6f95}
#mgIntro button{margin-top:10px;border:0;border-radius:14px;padding:11px 26px;font:700 18px 'Jua',sans-serif;background:#7cc8a4;color:#fff;box-shadow:0 4px 0 #5aa585;cursor:pointer}
/* 가로 폰처럼 낮은 화면: 글씨를 줄여 '시작' 버튼까지 한 화면에 (새맵 v233) */
@media (max-height:560px){#mgIntro .c{padding:8px 12px 8px;border-width:3px;border-radius:20px;max-height:96vh}#mgIntro .row{gap:8px}#mgIntro .it{padding:5px 10px 4px;border-radius:14px}
#mgIntro .big{font-size:30px;letter-spacing:2px}#mgIntro .full{font-size:11px;margin:2px 0 0}#mgIntro .full b{font-size:13px}#mgIntro .ko{font-size:14px;margin:1px 0 2px}
#mgIntro p{font-size:11.5px;line-height:1.35;margin:2px 0}#mgIntro .ab{font-size:12px}#mgIntro .g{margin:6px 2px 2px;padding:4px 8px;font-size:12px;border-radius:10px}
#mgIntro button{margin-top:6px;padding:6px 20px;font-size:15px;border-radius:12px;box-shadow:0 3px 0 #5aa585}}
@media (max-height:400px){#mgIntro .big{display:none}#mgIntro .ko{font-size:13px}#mgIntro p{font-size:11px;line-height:1.3}}</style>
<div class="c"><div class="row">${keys.map(card).join('')}</div>
<div class="g">🎮 ${keys.length>1?'이번 비행: ':''}${main.g}</div><button>✈️ 알겠어요, 시작!</button></div>`;
 document.body.appendChild(o);
 o.querySelector('button').onclick=()=>o.remove();
}

function ui(){
 if(!document.querySelector('link[data-mgfont]')){const l=document.createElement('link');l.rel='stylesheet';l.dataset.mgfont=1;l.href='https://fonts.googleapis.com/css2?family=Gowun+Dodum&family=Jua&display=swap';document.head.appendChild(l)}
 const fs=document.createElement('style');fs.textContent=`html,body,button,input,h1,h2,h3,h4,b,strong,.chip{font-family:'Jua','Gowun Dodum',sans-serif}
p,small,li,.tip,.introNotes,.miniTip,.lightHint,.demoPrompt,.grade-tip,#description,#missionDesc,#laneHelp,#dialogText,.dialog p,.yoke-caption,#msg,#navHint,.holdNote,#warningDetail,#goBannerDesc,#endDescription,#screenHelp{font-family:'Gowun Dodum','Jua',sans-serif!important}`;document.head.appendChild(fs);
 const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
 if(inFrame){const b=document.createElement('button');b.id='mgHome';b.textContent='🏠 공항으로';b.onclick=()=>MG.close();document.body.appendChild(b)}
 const r=document.createElement('div');r.id='mgRes';document.body.appendChild(r);
 rename(document.body);
 try{intro()}catch(e){}
 if(MG.st){const s=document.createElement('div');s.id='mgStage';s.textContent=MG.st.e+' '+(MG.stage+1)+'단계 · '+MG.st.n;document.body.appendChild(s);setTimeout(()=>s.style.opacity='0',6000)}
 MG.post('ready');
}
function show(ok,line){
 const r=document.getElementById('mgRes');if(!r)return;
 r.className=ok===true?'':'fail';
 if(ok===true){r.innerHTML=`<b>✅ 검사 기준 통과!</b><small>${line||''}${line?'\n':''}이제 비행검사기가 실제 하늘에서 한 번 더 확인해요.</small>`+(inFrame?`<button class="go">✈️ 3D 비행검사 보러 가기</button>`:'')+`<button class="no">결과 더 보기</button>`;
  const g=r.querySelector('.go');if(g)g.onclick=()=>{r.classList.remove('on');MG.post('result',{ok:true,score:MG.score})};
 }else if(ok==='ga'){r.className='fail';r.innerHTML=`<b>↗️ 고어라운드 (복행)</b><small>${line||''}${line?'\n':''}불안정하면 내리지 않고 다시 올라가는 게 정답이에요. 다시 접근해 봐요!</small><button class="no">다시 접근</button>`}
 else{r.innerHTML=`<b>🔁 아직 기준에 못 미쳤어요</b><small>${line||'다시 도전해 보세요!'}</small><button class="no">확인</button>`}
 r.querySelector('.no').onclick=()=>r.classList.remove('on');
 requestAnimationFrame(()=>r.classList.add('on'));
}
addEventListener('keydown',e=>{if(e.key==='Escape'&&inFrame){e.preventDefault();MG.close()}});
addEventListener('message',e=>{const d=e.data;if(!d||d.src!=='airport-host')return;if(d.type==='pause'){/* 부모가 숨길 때 */}});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ui);else ui();
})();
