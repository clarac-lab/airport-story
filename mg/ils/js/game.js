(()=>{'use strict';
const canvas=document.getElementById('game'),front=canvas.getContext('2d',{alpha:false});const back=document.createElement('canvas');back.width=canvas.width;back.height=canvas.height;const ctx=back.getContext('2d',{alpha:false});
const W=1920,H=810,SC=canvas.width/W,box={x:357,y:66,w:1206,h:691},joys={loc:{x:177,y:584},gp:{x:1742,y:584}},rt=Math.PI*2;
const RING=[0,88,52,26].map(r=>r*(window.MG&&MG.target||1)),RING_W=[.08,.38,.7,1];let tier=0,tierFx=0,tierFxT=9,tierLast=[0,-9,-9,-9];
function curTier(){const d=Math.hypot(guide.dx,guide.dy);return d<=RING[3]?3:d<=RING[2]?2:d<=RING[1]?1:0}
let revPos=0,spoilerT=0,revSoundT=0,pedalWas=false,round2=false;
const LEVER={x:1600,y:412,w:128,h:324},PEDAL={x:1744,y:412,w:142,h:324};
const inRect=(p,r)=>p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h;
function pedalBrake(){let v=(keys.space||keys.down)?1:0;for(const a of touch.values())if(a.type==='pedal')v=1;return Math.max(v,brakeLatch)}
ctx.setTransform(SC,0,0,SC,0,0);
const SEASON=(()=>{const q=new URLSearchParams(location.search);return q.get('wx')==='snow'?'winter':(q.get('season')||'')})(),SG={spring:1,autumn:1,winter:1},SS={spring:1,autumn:1,winter:1};const WXK=(()=>{const q=new URLSearchParams(location.search);return(q.get('wx')==='rain'||+(q.get('lv')||0)===3)?'storm':q.get('wx')==='fog'?'fog':q.get('wx')==='solar'?'solar':''})();const HRN=+(new URLSearchParams(location.search).get('hr')||12);const src={scene:WXK?'assets/scene_'+WXK+'.webp':(HRN>=19||HRN<5)?'assets/scene_night.webp':(HRN>=5&&HRN<7)?'assets/scene_dawn.webp':SS[SEASON]?'assets/scene_'+SEASON+'.webp':'assets/scene.webp',aircraft:'assets/aircraft.png',ground:(()=>{const h=+(new URLSearchParams(location.search).get('hr')||12);const q2=new URLSearchParams(location.search);if(WXK==='solar')return 'assets/ground_night.webp';if(WXK)return 'assets/ground_'+WXK+'.webp';return(h>=19||h<5)?'assets/ground_night.webp':h<7?'assets/ground_dawn.webp':SG[SEASON]?'assets/ground_'+SEASON+'.webp':'assets/ground.webp'})()};
const imgs={};let loaded=0;
for(const [key,url] of Object.entries(src)){const im=new Image();im.onload=()=>{imgs[key]=im;loaded++};im.src=url}
// Fixed world coordinates for the final runway end (game units; visual standard simulation).
// All visual ground features share this world-space coordinate system.
// The original 4090m end disappeared under the aircraft during rollout; extend
// the usable strip to 3.7km after the threshold, with margin beyond the 30s mission.
const RUNWAY_THRESHOLD=3020, RUNWAY_END=6750, APPROACH_TIME=20, ROLLOUT_TIME=10, TOTAL_TIME=30;
const weatherNames=['맑음 · 연습','산들바람 · 기본','돌풍 · 도전'];
const weatherStrength=[.32,1,1.85];let difficulty=(()=>{const q=new URLSearchParams(location.search);const v=+q.get('dif');return q.has('dif')&&v>=0&&v<=2?v:1})(),brake=0,brakeLatch=0,brakeEverUsed=false,stableT=0,stableAccum=0,bestStableT=0,comboBonus=0,warningT=0,assistedT=0,touchdownFX=0,fxClock=0,stopWasAssisted=false,runwayDrift=0,recordBeaten=false;
let bestScore=0;try{bestScore=Number(localStorage.getItem('ils-cozy-best-v12'))||0}catch(_){}
const safeLanding=()=>Math.abs(loc)<.26&&Math.abs(gp)<.26&&stableT>=1.05&&Math.abs(locVel)<.34&&Math.abs(gpVel)<.34;
const markers=[{name:'OM',pos:935,color:'#74aaff'},{name:'MM',pos:2315,color:'#ffd47f'},{name:'IM',pos:2900,color:'#e8b5ff'}];
const ranks=['신입 조종사','견습 조종사','정규 조종사','베테랑 조종사','전설의 조종사'];
let markerHit=[false,false,false],markerGlow={index:-1,remaining:0},markerBonus=0,landingBonus=0,stopBonus=0;
let qualityLOC=0,qualityGP=0,rollT=0,landingT=0,ambientNote=-1,landingScore=0;
let audioEnabled=true,audioCtx=null,windNode=null;
function initAudio(){if(!audioEnabled)return;try{if(!audioCtx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audioCtx=new AC();}
 if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
 }catch(e){}}
function tone(freq,delay=0,dur=.24,vol=.013,type='sine'){
 if(!audioEnabled||!audioCtx||audioCtx.state==='closed')return;
 try{const t=audioCtx.currentTime+Math.max(0,delay);const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.connect(g);g.connect(audioCtx.destination);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol),t+.028);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.start(t);o.stop(t+dur+.03);}catch(e){}
}
function chime(kind='marker'){
 if(!audioEnabled)return;initAudio();
 if(kind==='marker'){tone(698,0,.34,.012);tone(1047,.11,.47,.009);tone(1397,.26,.36,.006);}
 else if(kind==='land'){tone(523,0,.4,.012);tone(659,.12,.45,.009);tone(784,.24,.65,.01);}
 else if(kind==='end'){tone(587,0,.45,.009);tone(784,.14,.55,.009);tone(1047,.31,.8,.009);}
 else if(kind==='warning'){tone(493,0,.27,.009);tone(392,.21,.34,.009);}
 else{tone(493,0,.22,.007)}
}
function ambientMusic(){if(!audioEnabled||!audioCtx||audioCtx.state!=='running'||!['approach','rollout'].includes(phase))return;
 const bar=Math.floor(elapsed/2.6);if(bar===ambientNote)return;ambientNote=bar;
 const arp=[392,440,523,587,523,440,392,349,392,440,587,523];const f=arp[bar%arp.length];tone(f,0,.75,.0046,'sine');tone(f*1.5,.24,.55,.0024,'sine')}
/* 12/25 단계 장치 · 🌬 옆바람 크랩 (MG.mx==='crab'): 한쪽에서 계속 부는 옆바람 → LOC 조종간을 바람 쪽으로 계속 대고 버텨야 함(크랩).
   접지 2.5초 전 '디크랩!' → 바람을 날개로 받으니 조종간을 가운데로 돌려놔야 함. 접지 때 조종간이 가운데(±0.22)면 +40, 아니면 접지 점수 ×0.7 */
const XW=(()=>{try{return new URLSearchParams(location.search).get('mx')==='crab'}catch(e){return false}})();const XWS=.16*(Math.random()<.5?-1:1);let xwDe=0,xwRes=0;
function recalcScore(){score=Math.min(1000,Math.round(205*qualityLOC/APPROACH_TIME+205*qualityGP/APPROACH_TIME+markerBonus+landingBonus+stopBonus+comboBonus+(xwRes>0?40:0)));}
function getStars(n){return window.MG&&MG.half?MG.half(n,[250,330,410,500,600,680,760,840,930]):(n>=900?5:n>=760?4:n>=600?3:n>=410?2:1)}
const ri=v=>Math.max(0,Math.min(4,Math.ceil(v)-1));
// The yellow guidance cursor is persistent across all approach stages.
// Never change its position formula just because the training step changed.
const guide={dx:0,dy:0,init:false,locGlow:1,gpGlow:1,alignedGlow:0};
let travel=0,speed=0;let locVel=0,gpVel=0;let phase='ready',step=0,stepT=0,hold=0,stepDone=[false,false,false],attempt=1,fuel=5,score=0,stars=0,loc=.48,gp=0,joy={loc:0,gp:0},render={loc:.48,gp:0,p:0,jloc:0,jgp:0},notice='',noticeT=0,elapsed=0,goT=0,finishedT=0,lastFrame=0,drawAt=0,pausedFrom='approach';
const keys={left:false,right:false,up:false,down:false,space:false};const touch=new Map(),stepTitle=['LOC + GP 동시 정렬'];
function wS(){const M=window.MG;return weatherStrength[difficulty]*(M&&M.gust||1)*(M&&M.st?[1,1,1,1.25,1.1][M.stage]:1)}
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
function round(x,y,w,h,r,fill,stroke=null,line=1){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}}
function dot(x,y,r,fill,stroke=null,line=1){ctx.beginPath();ctx.arc(x,y,r,0,rt);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}}
// Text is drawn inside Canvas, so applying CSS to <body> alone is not enough.
// Jua is the default readable, rounded UI face. Jua Bold is reserved for titles.
// Font loading is asynchronous; requestAnimationFrame keeps rendering during load.
function text(s,x,y,size=24,color='#fff',weight=800,align='center',font='Jua'){
 const isTitle=font==='Jua';
 ctx.font=isTitle?`700 ${Math.round(size*.78)}px 'Jua','Malgun Gothic',sans-serif`:
                   `400 ${size}px 'Jua','Malgun Gothic',sans-serif`;
 ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,x,y);
}
function line(x,y,xx,yy,color,width=2){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function poly(points,fill,stroke=null,sw=1){ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=sw;ctx.stroke()}}
// v12.10: The single, glossy v12.8-style handle is centred on the base.
// Its pivot lives UNDER the handle, at the constant centre of the circular plate.
// There is deliberately NO extra socket/ball below the knob.
function joystickPose(which,value){
 const c=joys[which],k=clamp(value,-1,1);
 const left=which==='loc';
 const pivot={x:c.x,y:c.y+14}; // fixed, aligned with centre of base disc
 const ball={
   x:c.x+(left?k*76:0),
   y:c.y-55+(left?Math.abs(k)*7:k*38),
   scale:left?1:1+k*.10
 };
 return {pivot,ball,k};
}
function drawJoystick(which){
 const left=which==='loc',c=joys[which],k=left?render.jloc:render.jgp;
 const {pivot,ball}=joystickPose(which,k),cx=c.x,cy=c.y;
 // Plate and concentric rings: EXACTLY the original pretty v12.8 design,
 // never translated with the ball (their centre is always cx,cy).
 ctx.save();ctx.shadowColor='#513b7988';ctx.shadowBlur=19;ctx.shadowOffsetY=11;
 dot(cx,cy+17,152,'#ba8dd6','#fff9e9',6);ctx.restore();
 const ring=ctx.createRadialGradient(cx-37,cy-48,5,cx,cy,154);
 ring.addColorStop(0,'#ffeafa');ring.addColorStop(.58,'#d3a9ec');ring.addColorStop(.81,'#9d71c6');ring.addColorStop(1,'#fdf0f5');
 dot(cx,cy,144,ring,'#fff0f3',5);
 dot(cx,cy+6,113,'#9a70bf','#fce4ff',6);
 dot(cx,cy+6,91,'#76569d','#cea6ed',4);
 ctx.save();ctx.lineWidth=7;ctx.lineCap='round';
 for(let q=0;q<4;q++){
  const a=q*Math.PI/2+Math.PI*.07;ctx.beginPath();ctx.arc(cx,cy+6,122,a,a+.36);
  ctx.strokeStyle=q%2?'#ffe5a1':'#fef6de';ctx.stroke();
 }ctx.restore();
 // One smoothly tapered, polished stem. It always joins the stationary pivot
 // to the centre of the moving sphere and is covered by that sphere at its tip.
 const dx=ball.x-pivot.x,dy=ball.y-pivot.y,dist=Math.max(1,Math.hypot(dx,dy));
 const nx=-dy/dist,ny=dx/dist;
 const pt=(x,y,w,side)=>[x+nx*w*side,y+ny*w*side];
 const bottomL=pt(pivot.x,pivot.y,16, 1),bottomR=pt(pivot.x,pivot.y,16,-1);
 const topL=pt(ball.x,ball.y,13*ball.scale,1),topR=pt(ball.x,ball.y,13*ball.scale,-1);
 const shaft=ctx.createLinearGradient(bottomL[0],bottomL[1],bottomR[0],bottomR[1]);
 shaft.addColorStop(0,'#79539d');shaft.addColorStop(.22,'#bb93d9');
 shaft.addColorStop(.47,'#fff0fd');shaft.addColorStop(.73,'#ca9edd');shaft.addColorStop(1,'#68478c');
 ctx.save();ctx.shadowColor='#32234866';ctx.shadowBlur=7;ctx.shadowOffsetY=5;
 poly([bottomL,topL,topR,bottomR],shaft,'#f9dff3',1.8);ctx.restore();
 const glint0=pt(pivot.x,pivot.y,3,1),glint1=pt(ball.x,ball.y,3,1);
 line(glint0[0],glint0[1],glint1[0],glint1[1],'#fff7ffbd',3);
 // Restore the v12.8 glossy orange/purple spherical knob: just ONE ball.
 const r=55*ball.scale;
 const knob=ctx.createRadialGradient(ball.x-r*.36,ball.y-r*.37,3,ball.x,ball.y-r*.05,r*1.13);
 if(left){knob.addColorStop(0,'#fff9cf');knob.addColorStop(.28,'#ffe4a0');
   knob.addColorStop(.74,'#ffad65');knob.addColorStop(1,'#cc763e')}
 else{knob.addColorStop(0,'#fff1fe');knob.addColorStop(.28,'#e9c5ff');
   knob.addColorStop(.72,'#bc82e9');knob.addColorStop(1,'#804daf')}
 ctx.save();ctx.shadowColor='#4030547d';ctx.shadowBlur=11;ctx.shadowOffsetY=4;
 dot(ball.x,ball.y,r,knob,'#fff0e9',4);ctx.restore();
 dot(ball.x-r*.34,ball.y-r*.35,12*ball.scale,'#ffffffa9');
 if(left){text('◀',cx-137,cy+8,30,'#ffdd8d');text('▶',cx+138,cy+8,30,'#ffdd8d')}
 else{text('▲',cx,cy-155,30,'#fff0cf');text('▼',cx,cy+166,32,'#fce7b6')}
}
// Light/shadow primitives for tactile cozy 3D UI (real Canvas controls, not baked art).
function glassCard(x,y,w,h,r,fill='#f7e8f9',stroke='#fff4ec'){
 ctx.save();ctx.shadowColor='#27234b66';ctx.shadowBlur=14;ctx.shadowOffsetY=6;
 round(x,y,w,h,r,fill,stroke,3);ctx.restore();
 ctx.save();ctx.globalAlpha=.38;
 line(x+r*.7,y+4,x+w-r*.8,y+4,'#ffffff',Math.min(4,r*.23));ctx.restore();
}
function raisedBtn(x,y,w,h,r,upper,lower,border='#fff6e9'){
 ctx.save();ctx.shadowColor='#2c245966';ctx.shadowBlur=10;ctx.shadowOffsetY=7;
 round(x,y+4,w,h,r,lower,border,2.5);ctx.restore();
 const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#ffffff77');g.addColorStop(.1,upper);g.addColorStop(.76,upper);g.addColorStop(1,lower);
 round(x,y,w,h,r,g,border,3);
 ctx.save();ctx.globalAlpha=.6;line(x+r,y+5,x+w-r,y+5,'#ffffff',3);ctx.restore();
}
function note(msg){notice=msg;noticeT=2.1;document.getElementById('screenHelp').textContent=msg}
function state(){return {phase,step:1,simultaneous:true,stickPivotFixed:true,loc,gp,locVel,gpVel,elapsed,rollT,travel,speed,brake,stableT,comboBonus,difficulty,weather:weatherNames[difficulty],brakeLatch,brakeEverUsed,runwayRemaining:Math.max(0,Math.round(RUNWAY_END-travel)),score,bestScore,rank:ranks[ri(getStars(score))],guideX:guide.dx,guideY:guide.dy,attempt,fuel,stars,assisted:stopWasAssisted,markerHit:markerHit.slice(),stepDone:stepDone.slice()}}
function emit(name,info={}){if(window.MG){if(name==='success'){const st=state();if(!st.assisted&&st.stars>=2){if(!round2)setTimeout(showLesson,1300);else MG.pass(st.score,'1차 맑은 날 + 2차 젖은 활주로 모두 통과! · '+st.score+'점');}else if(st.assisted)MG.hard('직접 제동이 늦어서 자동 제동이 걸렸어요. 하드랜딩으로 보고해요.','ils');else if(st.stars>=1)MG.hard('착륙은 했지만 기준(별 2개)보다 거칠었어요. 하드랜딩이에요.','ils');else MG.goaround('이 정도로 흔들리면 내리지 말고 고어라운드가 정답이었어요.')}else if(name==='attempts-exhausted')MG.goaround('복행 기회를 다 썼어요. 처음부터 다시 접근해요.')}window.dispatchEvent(new CustomEvent('ils:'+name,{detail:{...state(),...info}}));if(typeof window.ILSGame?.onEvent==='function')window.ILSGame.onEvent(name,state())}
function showLesson(){
 if(document.getElementById('ilsLesson'))return;
 const sc=score,stx=(window.MG&&MG.starText?MG.starText(stars):'★'.repeat(stars))+' '+stars.toFixed(1);
 const SL=[
 {t:'🎉 1차 착륙 성공!',s:`${stx} · ${sc}점`,d:'방금 비행기 안에서 무슨 일이 있었는지 하나씩 볼까요?',svg:`
  <rect x="0" y="118" width="320" height="52" fill="#a9d98f"/><rect x="40" y="128" width="240" height="26" rx="4" fill="#6f7088"/>
  <g class="dash">${[0,1,2,3,4,5].map(i=>`<rect x="${56+i*38}" y="139" width="20" height="4" fill="#fff"/>`).join('')}</g>
  <g class="land"><g transform="translate(160 112)"><ellipse cx="0" cy="6" rx="34" ry="5" fill="#0002"/><rect x="-30" y="-8" width="60" height="14" rx="7" fill="#f3e6ff"/><path d="M-6 -2 L-38 4 L-38 8 L-4 4Z M6 -2 L38 4 L38 8 L4 4Z" fill="#d9c2f2"/><rect x="-32" y="-18" width="8" height="12" rx="3" fill="#c8a8ec"/><circle cx="2" cy="-2" r="2" fill="#7aa9d6"/><circle cx="10" cy="-2" r="2" fill="#7aa9d6"/><circle cx="18" cy="-2" r="2" fill="#7aa9d6"/><path d="M26 -4 Q31 -1 28 2" stroke="#7aa9d6" stroke-width="2" fill="none"/></g></g>
  ${[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>`<rect class="conf" style="animation-delay:${(i*.13).toFixed(2)}s" x="${20+i*25}" y="-10" width="7" height="11" rx="2" fill="${['#ffb3c7','#ffe08a','#9fe3c4','#b9a6ff','#8fd0ff'][i%5]}"/>`).join('')}
  <g class="stamp"><circle cx="262" cy="46" r="30" fill="none" stroke="#e0679a" stroke-width="4"/><text x="262" y="44" text-anchor="middle" font-size="15" fill="#e0679a">1차</text><text x="262" y="62" text-anchor="middle" font-size="14" fill="#e0679a">통과 ✓</text></g>`},
 {t:'🧭 LOC · GP',s:'활주로가 쏘는 전파 두 줄',d:'<b style="color:#f0a03a">LOC</b>는 <b>좌우</b> 중앙선을, <b style="color:#8a6fd1">GP</b>는 <b>3°로 내려가는 길</b>을 알려줘요. 두 줄이 만나는 곳을 따라 내려오면 정확히 활주로예요!',svg:`
  <rect x="0" y="0" width="320" height="170" fill="#dff1ff"/><rect x="0" y="130" width="320" height="40" fill="#a9d98f"/>
  <rect x="200" y="132" width="110" height="10" rx="3" fill="#6f7088"/><circle cx="300" cy="137" r="5" fill="#f0a03a" class="blink"/>
  <path d="M300 137 L0 40" stroke="#8a6fd1" stroke-width="16" stroke-opacity=".18"/><path d="M300 137 L0 40" stroke="#8a6fd1" stroke-width="2.5" stroke-dasharray="7 6" class="flow"/>
  <text x="70" y="52" font-size="15" fill="#8a6fd1">GP 3°</text>
  <g class="glide"><ellipse cx="0" cy="0" rx="16" ry="6" fill="#f3e6ff" stroke="#c8a8ec"/><path d="M-4 0 L-10 -11 L-5 -11 L4 0Z" fill="#d9c2f2"/><path d="M-14 -1 L-18 -8 L-14 -8 L-10 -1Z" fill="#c8a8ec"/></g>
  <g transform="translate(26 92)"><rect width="74" height="60" rx="10" fill="#3f3166"/><line x1="37" y1="8" x2="37" y2="52" stroke="#f0a03a" stroke-width="3"/><line x1="8" y1="30" x2="66" y2="30" stroke="#8a6fd1" stroke-width="3"/><circle class="dotc" cx="37" cy="30" r="6" fill="#ffe08a"/></g>`},
 {t:'🪶 스포일러',s:'접지 순간 “팍!” 펴져요',d:'날개 위 판이 일어나서 <b>양력을 없애요</b>. 비행기가 땅에 <b>꾹 눌려서</b> 바퀴 브레이크가 잘 먹게 돼요.',svg:`
  <rect width="320" height="170" fill="#e9e4ff"/>
  <path d="M30 100 Q120 62 290 92 L290 102 Q140 112 30 106Z" fill="#f3e6ff" stroke="#c8a8ec" stroke-width="2"/>
  <g class="spo"><rect x="150" y="76" width="70" height="8" rx="4" fill="#9fe3c4" stroke="#5bb88a"/></g>
  ${[0,1,2].map(i=>`<path class="air" style="animation-delay:${i*.35}s" d="M${40+i*20} ${70-i*8} Q150 ${50-i*8} 300 ${62-i*6}" stroke="#8fd0ff" stroke-width="3" fill="none" stroke-dasharray="14 10"/>`).join('')}
  ${[0,1,2].map(i=>`<g class="push" style="animation-delay:${i*.2}s"><path d="M${120+i*40} 120 l0 22 m-7 -8 l7 8 l7 -8" stroke="#e0679a" stroke-width="4" fill="none" stroke-linecap="round"/></g>`).join('')}
  <text x="160" y="164" text-anchor="middle" font-size="13" fill="#6b4a9a">꾹! 땅으로</text><text x="40" y="30" font-size="13" fill="#5bb88a">↑ 스포일러</text>`},
 {t:'🔄 역추진',s:'엔진 바람을 앞으로!',d:'엔진 뒤 덮개가 열리고 바람을 <b>앞쪽 비스듬히</b> 돌려요. <b>빠를 때</b> 효과 만점! 느려지면 접고, <b>뒤로 가진 않아요</b>.',svg:`
  <rect width="320" height="170" fill="#fff1e6"/>
  <g transform="translate(110 85)"><rect x="-50" y="-26" width="120" height="52" rx="26" fill="#f3e6ff" stroke="#c8a8ec" stroke-width="3"/><circle cx="-44" cy="0" r="22" fill="#d9c2f2" stroke="#b39ad8" stroke-width="3"/><g class="fan"><path d="M-44 -18 L-40 0 L-44 18 L-48 0Z M-62 0 L-44 -4 L-26 0 L-44 4Z" fill="#8a6fd1"/></g>
  <g class="door"><rect x="22" y="-32" width="30" height="8" rx="4" fill="#ffb3a6"/></g><g class="door2"><rect x="22" y="24" width="30" height="8" rx="4" fill="#ffb3a6"/></g></g>
  ${[0,1,2].map(i=>`<path class="rev" style="animation-delay:${i*.3}s" d="M150 ${50+i*0} Q175 30 120 18" stroke="#ff9f8a" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="10 9"/><path class="rev" style="animation-delay:${i*.3}s" d="M150 120 Q175 140 120 152" stroke="#ff9f8a" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="10 9"/>`).join('')}
  <g transform="translate(250 85)"><text text-anchor="middle" y="-8" font-size="15" fill="#6b4a9a">비행기 진행 방향</text><path d="M30 8 L-30 8 M-18 -2 L-30 8 L-18 18" stroke="#6b4a9a" stroke-width="4" fill="none" stroke-linecap="round"/><text text-anchor="middle" y="40" font-size="13" fill="#e0679a" class="blink">감속 중…</text></g>`},
 {t:'🦶 브레이크 페달',s:'멈추는 진짜 주인공',d:'발밑 러더 페달의 <b>윗부분을 발끝으로</b> 꾹! 바퀴 브레이크가 끝까지 세워줘요. 왼발은 왼쪽 바퀴, 오른발은 오른쪽 바퀴.',svg:`
  <rect width="320" height="170" fill="#e6fbf1"/>
  <g transform="translate(90 40)"><rect x="-6" y="70" width="12" height="40" fill="#b39ad8"/><g class="pedal"><path d="M-34 0 L34 0 L28 80 L-28 80Z" fill="#9fe3c4" stroke="#5bb88a" stroke-width="3"/>${[0,1,2,3].map(i=>`<rect x="-20" y="${14+i*16}" width="40" height="6" rx="3" fill="#5bb88a"/>`).join('')}</g>
  <g class="foot"><path d="M-22 -40 Q-30 -10 -14 -2 L24 -2 Q34 -6 26 -14 L10 -18 L8 -44Z" fill="#ffd9c7" stroke="#e6a98c" stroke-width="2"/></g></g>
  <g transform="translate(230 92)"><circle r="44" fill="#4d4a5e"/><circle r="30" fill="#8a879c"/><g class="wheel">${[0,1,2,3,4].map(i=>`<rect x="-3" y="-28" width="6" height="16" rx="3" fill="#cfcde0" transform="rotate(${i*72})"/>`).join('')}</g><circle r="34" fill="none" stroke="#ff8f6b" stroke-width="5" class="glow"/></g>`},
 {t:'🌧 2차 도전!',s:'비에 젖은 활주로 + 💨 돌풍',d:'바람에 정렬이 흔들리고, 젖은 바닥이라 <b>브레이크가 덜 먹어요</b>. 접지하자마자 <b>역추진부터 쭉 당기고</b> 페달을 꾹!',svg:`
  <rect width="320" height="170" fill="#c9d6ec"/><rect y="124" width="320" height="46" fill="#7fae7a"/><rect x="30" y="132" width="260" height="24" rx="4" fill="#5d6178"/><rect x="30" y="132" width="260" height="24" rx="4" fill="#bfe3ff" opacity=".35" class="shine"/>
  <g class="cloud"><ellipse cx="90" cy="34" rx="44" ry="20" fill="#eef2fb"/><ellipse cx="120" cy="26" rx="30" ry="20" fill="#f6f8ff"/><ellipse cx="60" cy="38" rx="24" ry="14" fill="#e3e9f7"/></g>
  <g class="cloud c2"><ellipse cx="240" cy="30" rx="40" ry="18" fill="#eef2fb"/><ellipse cx="262" cy="22" rx="24" ry="16" fill="#f6f8ff"/></g>
  ${Array.from({length:22},(_,i)=>`<line class="rain" style="animation-delay:${(i*.09%1).toFixed(2)}s" x1="${10+i*14}" y1="40" x2="${4+i*14}" y2="58" stroke="#6f9fd8" stroke-width="2.5" stroke-linecap="round"/>`).join('')}
  ${[0,1,2].map(i=>`<path class="gust" style="animation-delay:${i*.4}s" d="M-40 ${78+i*14} q40 -10 80 0 t80 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`).join('')}
  <g class="wob"><ellipse cx="160" cy="104" rx="20" ry="7" fill="#f3e6ff" stroke="#c8a8ec"/><path d="M155 104 L146 92 L152 92 L164 104Z" fill="#d9c2f2"/></g>`}
 ];
 const d=document.createElement('div');d.id='ilsLesson';
 d.innerHTML=`<style>#ilsLesson{color-scheme:only light;position:fixed;inset:0;z-index:2147482990;display:flex;align-items:center;justify-content:center;background:rgba(40,28,70,.5);font-family:'Jua','Gowun Dodum',sans-serif;animation:lF .35s}
 @keyframes lF{from{opacity:0}}
 #ilsLesson .c{position:relative;width:min(560px,94vw);max-height:calc(100dvh - 16px);overflow:auto;background:#fffaf0;border-radius:26px;padding:12px 16px 12px;box-shadow:0 14px 40px rgba(30,20,60,.45);color:#3e3358;border:4px solid #f1dcff;text-align:center}
 #ilsLesson svg{width:100%;height:calc(100dvh - 250px);max-height:46vh;min-height:90px;cursor:pointer;border-radius:18px;display:block;background:#fff;font-family:'Jua',sans-serif}
 #ilsLesson .sl{animation:lIn .45s cubic-bezier(.2,1.3,.4,1)}@keyframes lIn{from{transform:translateX(40px) scale(.96);opacity:0}}
 #ilsLesson h2{margin:6px 0 0;font-size:22px}@media (max-height:480px){#ilsLesson h2{font-size:19px;margin-top:3px}#ilsLesson .s{font-size:13px;margin:0 0 2px}#ilsLesson p{font-size:13px;line-height:1.35;margin:0 4px 3px}#ilsLesson .dots{margin:2px 0 4px}#ilsLesson button{padding:7px 18px;font-size:15px}#ilsLesson .c{padding:8px 12px}}#ilsLesson .s{font-size:15px;color:#8a6fd1;margin:2px 0 4px}
 #ilsLesson p{margin:2px 4px 6px;font-family:'Gowun Dodum','Jua',sans-serif;font-size:14.5px;line-height:1.5}#ilsLesson p b{color:#6b4a9a}
 #ilsLesson .dots{display:flex;gap:6px;justify-content:center;margin:4px 0 6px}#ilsLesson .dots i{width:9px;height:9px;border-radius:9px;background:#e6d8f5;transition:.3s}#ilsLesson .dots i.on{width:24px;background:#b48ee8}
 #ilsLesson .bt{display:flex;gap:8px;justify-content:center}#ilsLesson button{border:0;border-radius:14px;padding:10px 22px;font:700 17px 'Jua',sans-serif;cursor:pointer}
 #ilsLesson .nx{background:#b48ee8;color:#fff;box-shadow:0 4px 0 #8f6bc7}#ilsLesson .go{background:#7cc8a4;color:#fff;box-shadow:0 4px 0 #5aa585;animation:pulse 1.2s infinite}#ilsLesson .pv{background:#efe6fb;color:#6b4a9a}
 @keyframes pulse{50%{transform:scale(1.06)}}
 .land{animation:land 2.4s ease-out infinite}@keyframes land{0%{transform:translate(-120px,-70px)}55%,100%{transform:translate(0,0)}}
 .dash{animation:dash 1s linear infinite}@keyframes dash{to{transform:translateX(-38px)}}
 .conf{animation:conf 2.2s linear infinite}@keyframes conf{to{transform:translateY(190px) rotate(300deg)}}
 .stamp{transform-origin:262px 46px;animation:stamp .6s .4s cubic-bezier(.3,1.8,.5,1) backwards}@keyframes stamp{from{transform:scale(2.4) rotate(-25deg);opacity:0}}
 .flow{animation:flow 1s linear infinite}@keyframes flow{to{stroke-dashoffset:-26}}
 .glide{animation:glide 3.2s ease-in infinite}@keyframes glide{from{transform:translate(10px,43px) rotate(18deg)}to{transform:translate(285px,132px) rotate(18deg)}}
 .dotc{animation:dotc 3.2s ease-in-out infinite}@keyframes dotc{0%{transform:translate(14px,-12px)}60%,100%{transform:translate(0,0)}}
 .blink{animation:blink 1s infinite}@keyframes blink{50%{opacity:.25}}
 .spo{transform-origin:150px 80px;animation:spo 2.4s ease-in-out infinite}@keyframes spo{0%,25%{transform:rotate(0)}40%,85%{transform:rotate(-32deg)}100%{transform:rotate(0)}}
 .air{animation:flow 1.2s linear infinite}.push{animation:push 2.4s ease-in-out infinite}@keyframes push{0%,35%{opacity:0;transform:translateY(-8px)}50%,85%{opacity:1;transform:translateY(4px)}100%{opacity:0}}
 .fan{transform-origin:-44px 0;animation:spin .35s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
 .door{animation:door 2.6s ease-in-out infinite}.door2{animation:door2 2.6s ease-in-out infinite}@keyframes door{0%,20%{transform:none}40%,85%{transform:translate(6px,-8px)}}@keyframes door2{0%,20%{transform:none}40%,85%{transform:translate(6px,8px)}}
 .rev{animation:rev 2.6s linear infinite}@keyframes rev{0%,30%{opacity:0;stroke-dashoffset:0}45%,85%{opacity:1}100%{opacity:0;stroke-dashoffset:-60}}
 .pedal{transform-origin:0 80px;animation:ped 1.8s ease-in-out infinite}.foot{animation:foot 1.8s ease-in-out infinite}@keyframes ped{0%,30%{transform:none}50%,80%{transform:translateY(10px) scaleY(.9)}}@keyframes foot{0%,30%{transform:none}50%,80%{transform:translateY(12px)}}
 .wheel{animation:spin 1.8s cubic-bezier(.1,.6,.4,1) infinite}.glow{animation:glow 1.8s ease-in-out infinite}@keyframes glow{0%,35%{opacity:0}55%,80%{opacity:1}}
 .rain{animation:rain .6s linear infinite}@keyframes rain{from{transform:translateY(-10px);opacity:0}30%{opacity:1}to{transform:translate(-14px,90px);opacity:0}}
 .gust{animation:gust 1.6s linear infinite}@keyframes gust{from{transform:translateX(-60px);opacity:0}30%{opacity:.8}to{transform:translateX(360px);opacity:0}}
 .cloud{animation:cl 4s ease-in-out infinite alternate}.c2{animation-duration:5s}@keyframes cl{to{transform:translateX(14px)}}
 .wob{transform-origin:160px 104px;animation:wob 1.1s ease-in-out infinite alternate}@keyframes wob{from{transform:translate(-8px,-3px) rotate(-6deg)}to{transform:translate(8px,3px) rotate(6deg)}}
 .shine{animation:blink 1.6s infinite}</style><div class="c"></div>`;
 document.body.appendChild(d);
 const box=d.querySelector('.c');let i=0;
 const draw=()=>{const s=SL[i],last=i===SL.length-1;
  box.innerHTML=`<div class="sl"><svg viewBox="0 0 320 170">${s.svg}</svg><h2>${s.t}</h2><div class="s">${s.s}</div><p>${s.d}</p></div>
  <div class="dots">${SL.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</div>
  <div class="bt">${i>0?'<button class="pv">◀</button>':''}${last?'<button class="go">▶ 2차 도전 시작</button>':'<button class="nx">다음 ▶</button>'}</div>`;
  try{chime(last?'warning':'marker')}catch(e){}
  const pv=box.querySelector('.pv');if(pv)pv.onclick=()=>{i--;draw()};
  const nx=box.querySelector('.nx');const next=()=>{if(i<SL.length-1){i++;draw()}};if(nx)nx.onclick=next;box.querySelector('svg').onclick=next;
  const go=box.querySelector('.go');if(go)go.onclick=()=>{d.remove();round2=true;difficulty=2;restart(true);note('🌧 2차 · 젖은 활주로 + 돌풍');};
 };
 draw();
}

function restart(full=true){
 if(full){fuel=5;attempt=1}step=0;stepT=0;hold=0;stepDone=[false,false,false];elapsed=0;rollT=0;goT=0;travel=0;speed=0;locVel=gpVel=0;
 loc=(.41+Math.random()*.10)*(Math.random()<.5?-1:1);gp=(.36+Math.random()*.11)*(Math.random()<.5?-1:1);guide.init=false;guide.alignedGlow=0;joy.loc=joy.gp=0;brake=brakeLatch=0;brakeEverUsed=false;stableT=stableAccum=bestStableT=comboBonus=0;warningT=0;recordBeaten=false;assistedT=0;touchdownFX=0;stopWasAssisted=false;runwayDrift=0;touch.clear();
 markerHit=[false,false,false];markerGlow={index:-1,remaining:0};markerBonus=landingBonus=stopBonus=0;qualityLOC=qualityGP=0;score=0;stars=0;ambientNote=-1;xwDe=0;xwRes=0;phase='approach';initAudio();chime('start');note('LOC 좌우 + GP 상하를 동시에 맞추세요!');emit('start');
}
function reset(){phase='ready';fuel=5;score=0;stars=0;step=0;attempt=1;stepDone=[false,false,false];elapsed=0;rollT=0;travel=0;speed=0;locVel=gpVel=0;loc=.3;gp=.18;joy.loc=joy.gp=0;brake=brakeLatch=0;brakeEverUsed=false;stableT=stableAccum=bestStableT=comboBonus=0;recordBeaten=false;assistedT=0;touchdownFX=0;stopWasAssisted=false;touch.clear();qualityLOC=qualityGP=0;markerBonus=landingBonus=stopBonus=0;markerHit=[false,false,false];markerGlow={index:-1,remaining:0};ambientNote=-1;render={loc:.3,gp:.18,p:0,jloc:0,jgp:0};guide.init=false;guide.alignedGlow=0;note('난이도를 선택하고 시작하세요')}
function pause(){if(phase==='approach'||phase==='rollout'){phase=phase==='approach'?'paused-approach':'paused-rollout';joy.loc=joy.gp=0;brake=0;touch.clear();sync();note('일시정지')}else if(phase==='paused-approach'||phase==='paused-rollout'){phase=phase==='paused-approach'?'approach':'rollout';initAudio();note('다시 시작!')}else if(phase==='ready'||phase==='success'||phase==='failed')restart(true)}
// No LOC->GP stage transition: both axes stay active from start to touchdown.
function fail(reason='경로가 불안정합니다'){if(phase!=='approach')return;fuel--;phase='goaround';goT=0;joy.loc=joy.gp=0;brake=brakeLatch=0;touch.clear();sync();note(reason+' · 안전 복행');chime('warning');emit('goaround',{reason})}
function finishLanding(assisted=false){stopWasAssisted=assisted;speed=0;
 let room=clamp((RUNWAY_END-travel)/1000,0,1),center=clamp(1-Math.abs(loc)*.7,0,1);
 stopBonus=assisted?20:Math.round(170*(.56+.44*room)*center);
 recalcScore();if(assisted)score=Math.min(score,630);stars=getStars(score);recordBeaten=score>bestScore;if(recordBeaten){bestScore=score;try{localStorage.setItem('ils-cozy-best-v12',String(bestScore))}catch(_){}}phase='success';note(assisted?'자동 제동으로 안전하게 정지했습니다':'안전 정지! '+ranks[ri(stars)]);chime('end');emit('success',{rank:ranks[ri(stars)],assisted});}
function advance(dt){
 fxClock+=dt;
 if(phase==='goaround'){goT+=dt;if(goT>2.9){if(fuel>0){attempt++;restart(false)}else{phase='failed';emit('attempts-exhausted')}}return}
 if(phase==='assisted'){assistedT+=dt;speed=Math.max(0,speed-125*dt);touchdownFX=Math.max(0,touchdownFX-dt);if(assistedT>=1.9)finishLanding(true);return}
 if(phase!=='approach'&&phase!=='rollout')return;
 const was=travel;
 if(phase==='approach'){
  elapsed=Math.min(APPROACH_TIME,elapsed+dt);stepT+=dt;
  speed+=(160-speed)*(1-Math.exp(-dt*1.7));travel+=speed*dt;
  const gust=wS(),windRamp=1-Math.exp(-elapsed/2.2);
  // Coherent gusts: weather intensity changes drift; never random jumps between frames.
  const sideWind=(.021*Math.sin(elapsed*.55+.3)+.020*Math.sin(elapsed*1.7)+.014*Math.sin(elapsed*2.65+.2))*windRamp*gust;
  const updraft=(.027*Math.sin(elapsed*.72+.2)+.017*Math.sin(elapsed*1.2+.6))*windRamp*gust;
  const settle=1-Math.exp(-dt*3.0);
  let xwF=0;if(XW){const late=elapsed>=APPROACH_TIME-2.5;if(late&&!xwDe){xwDe=1;note('🦶 디크랩! LOC 조종간을 가운데로 돌려놓으세요');chime('marker')}xwF=late?0:XWS*Math.min(1,elapsed/3)*(window.MG&&MG.gust||1)}
  locVel+=(joy.loc*.70+sideWind+xwF-locVel)*settle;
  gpVel+=(-joy.gp*.70+updraft-gpVel)*settle;
  loc=clamp(loc+locVel*dt,-1.12,1.12);gp=clamp(gp+gpVel*dt,-1.12,1.12);
  const l=Math.abs(loc)<.32,g=Math.abs(gp)<.32;
  const good=l&&g; // BOTH axes must remain aligned; there are no axis-specific phases.
  hold=good?Math.min(9,hold+dt):Math.max(0,hold-dt*.7);
  if(hold>=.82&&!stepDone[0]){stepDone[0]=true;note('✦ LOC + GP 동시 정렬 성공!');chime('start');emit('challenge',{type:'both-axes',seconds:.82})}
  if(hold>=3&&!stepDone[1]){stepDone[1]=true;note('✦ 동시 정렬 3초 유지!');chime('marker');emit('challenge',{type:'stable-hold',seconds:3})}
  if(hold>=6&&!stepDone[2]){stepDone[2]=true;note('✦ 정밀 접근 콤보!');chime('marker');emit('challenge',{type:'stable-hold',seconds:6})}
  const steady=Math.abs(loc)<.22&&Math.abs(gp)<.22&&Math.abs(locVel)<.35&&Math.abs(gpVel)<.35;
  stableT=steady?stableT+dt:Math.max(0,stableT-dt*1.9);bestStableT=Math.max(bestStableT,stableT);
  if(elapsed>=12.5&&steady){stableAccum+=dt;comboBonus=Math.min(70,Math.round(70*stableAccum/5.5));}
  qualityLOC+=dt*RING_W[tier];
  qualityGP+=dt*RING_W[tier];
  for(let i=0;i<markers.length;i++){
   const m=markers[i];if(!markerHit[i]&&was<m.pos&&travel>=m.pos){markerHit[i]=true;
   const acc=[0,.3,.65,1][tier];
   markerBonus+=Math.round(8+52*acc);
   markerGlow={index:i,remaining:1.7};note('✦ '+m.name+' 통과! '+(acc>.8?'정확한 접근!':'정렬 계속 유지!'));chime('marker');emit('marker',{marker:m.name,quality:acc});}
  }
  if(elapsed>15.0){const unsafe=Math.max(Math.abs(loc),Math.abs(gp))>.83;
   warningT=unsafe?warningT+dt:Math.max(0,warningT-dt*2);
   if(warningT>1.1){fail('최종 접근에서 경로 이탈');return;}}
  recalcScore();
  if(elapsed>=APPROACH_TIME){
   if(!safeLanding()){fail('LOC·GP 안정 접근 미확보');return}
   joy.lastLoc=joy.loc;phase='rollout';rollT=0;speed=160;joy.loc=joy.gp=0;brake=brakeLatch=0;brakeEverUsed=false;revPos=0;spoilerT=0;pedalWas=false;touch.clear();sync();touchdownFX=1.35;
   landingScore=clamp(1-(Math.abs(loc)+Math.abs(gp))*.8-(Math.abs(locVel)+Math.abs(gpVel))*.25,0,1);
   if(XW){const ok=Math.abs(joy.lastLoc!=null?joy.lastLoc:0)<.22;xwRes=ok?1:-1;if(!ok)landingScore*=.7}
   landingBonus=Math.round(170*landingScore);note(XW?(xwRes>0?'✦ 디크랩 착륙 성공 +40! 역추진 ↓ · 페달 꾹!':'↘ 옆으로 미끄러지며 접지했어요 · 역추진 ↓ · 페달 꾹!'):'✦ 착륙! 스포일러 펼침 · 역추진 ↓ 당기고 페달 꾹!');chime('land');emit('touchdown');
  }
 }else if(phase==='rollout'){
  const before=rollT;rollT=Math.min(ROLLOUT_TIME,rollT+dt);elapsed=APPROACH_TIME+rollT;
  brake=pedalBrake();spoilerT+=dt;if(brake>.15||revPos>.5)brakeEverUsed=true;if(brake>.5&&!pedalWas){tone(196,0,.12,.02,'triangle');tone(147,.05,.16,.016,'triangle')}pedalWas=brake>.5;revSoundT-=dt;if(revPos>.4&&speed>20&&revSoundT<=0){revSoundT=.22;tone(70+speed*.35,0,.3,.006+revPos*.01,'sawtooth')}
  const drift=wS()*(.017*Math.sin(elapsed*.62)+.010*Math.cos(elapsed*1.8));
  // LOC becomes steering on ground; GP lever and a tap-to-latch control handle braking.
  locVel+=(joy.loc*.72+drift-locVel)*(1-Math.exp(-dt*3.4));
  loc=clamp(loc+locVel*dt,-1.04,1.04);
  speed=Math.max(0,speed-(5.5+6+revPos*18*(.35+speed/160)+30*brake*(round2?.62:1))*dt);if(speed<45&&revPos>0)revPos=Math.max(0,revPos-dt*.6);
  travel+=speed*(rollT-before);
  gp=gp*Math.exp(-dt*2.6);gpVel*=Math.exp(-dt*4);
  touchdownFX=Math.max(0,touchdownFX-dt);
  if(travel>=RUNWAY_END-92||rollT>=ROLLOUT_TIME||Math.abs(loc)>.90){
   phase='assisted';assistedT=0;speed=Math.min(speed,90);score=Math.min(score,630);touch.clear();sync();note('✦ 자동 제동 지원! 안전하게 정지합니다');chime('warning');emit('assisted-brake');return;}
  if(speed<=4){finishLanding(false);return}
  recalcScore();
 }
 markerGlow.remaining=Math.max(0,markerGlow.remaining-dt);
 ambientMusic();
}
function drawFrame(){
 const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#b5a1ee');bg.addColorStop(.42,'#9582d5');bg.addColorStop(1,'#7964b9');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 // Plush pastel chassis, depth-shadowed side pods and top highlights.
 ctx.save();ctx.shadowColor='#26254cbd';ctx.shadowBlur=28;ctx.shadowOffsetY=12;
 round(7,10,1906,786,57,'#c9a8e7','#fff0f3',8);ctx.restore();
 const shell=ctx.createLinearGradient(0,15,0,785);
 shell.addColorStop(0,'#f9ddef');shell.addColorStop(.45,'#e9cce9');shell.addColorStop(1,'#be9ce0');
 round(13,19,1894,764,50,shell,'#f8ecff',6);
 for(const [x,w] of [[22,323],[1576,322]]){
  const g=ctx.createLinearGradient(x,35,x+w,750);g.addColorStop(0,'#fbeaf8');g.addColorStop(.55,'#edceed');g.addColorStop(1,'#efd7f7');
  ctx.save();ctx.shadowColor='#8161a572';ctx.shadowBlur=17;ctx.shadowOffsetY=4;round(x,42,w,722,34,g,'#fff9f5',5);ctx.restore();
  round(x+9,52,w-18,701,26,null,'#c79ed8',2.8);
 }
 // Frame around the uninterrupted playable center view.
 ctx.save();ctx.shadowColor='#33225b88';ctx.shadowBlur=14;ctx.shadowOffsetY=5;
 round(box.x-14,box.y-13,box.w+28,box.h+29,31,'#d0a3e2','#fff7ed',6);ctx.restore();
 round(box.x-6,box.y-5,box.w+12,box.h+11,24,'#fdf1d8','#9567c6',4);
 // Cute cloud motif and small flight-control tower badge above LOC side.
 for(const c of [[84,109,19],[106,102,28],[130,110,18]])dot(...c,'#fff7fb');
 for(const c of [[1758,91,17],[1784,78,24],[1811,91,18]])dot(...c,'#fff6fb');
 round(139,60,65,33,12,'#ffe6bc','#bd8fdc',2);round(159,35,24,30,7,'#d7b6ef','#fff5e5',2);
 line(170,33,170,26,'#fff1b7',3);dot(170,24,5,'#ffd88b');
 // Top winged nameplate; sits ABOVE the playfield, never masks the runway.
 raisedBtn(722,3,476,60,27,'#aa78d6','#7854bb','#fff5ed');
 for(const side of [-1,1]){let px=side<0?726:1194;poly([[px,16],[px+side*72,11],[px+side*50,39],[px,47]],'#ffe5c0','#fff7df',2)}
 text('✦ ILS 착륙 훈련 ✦',960,32,32,'#fff8eb',700);
 for(let x of [47,320,1598,1879])for(let y of [62,748]){dot(x,y,6,'#d9b3b9','#fff8e8',2);dot(x-1,y-2,2,'#fffdf4')}
}
function drawEnv(progress){const {x,y,w,h}=box;
 let im=imgs.scene||imgs.ground;
 const sky=ctx.createLinearGradient(0,y,0,y+h);sky.addColorStop(0,'#79b8f1');sky.addColorStop(.43,'#c3dcde');sky.addColorStop(.44,'#90c57c');sky.addColorStop(1,'#88bd5c');ctx.fillStyle=sky;ctx.fillRect(x,y,w,h);
 if(im){const srcAspect=im.width/im.height,asp=w/h;let dw,dh,xx,yy;if(srcAspect>asp){dh=h;dw=dh*srcAspect;xx=x+(w-dw)/2-render.loc*9;yy=y}else{dw=w;dh=dw/srcAspect;xx=x;yy=y+(h-dh)/2}ctx.drawImage(im,xx,yy,dw,dh)}
 // Slight verdant tint for runway edges at close range.
 const grd=ctx.createLinearGradient(0,y+h*.58,0,y+h);grd.addColorStop(0,'#7ab85100');grd.addColorStop(1,'#6dad4355');ctx.fillStyle=grd;ctx.fillRect(x,y+h*.55,w,h*.45);
 // Small drifting cloud shadows and edge haze add depth without obscuring the runway.
 if(phase==='approach'&&difficulty===2){const fog=.04+.025*(1+Math.sin(elapsed*.65));ctx.fillStyle='rgba(232,241,250,'+fog.toFixed(3)+')';ctx.fillRect(x,y,w,h*.36)}
 const breeze=wS();for(let i=0;i<5;i++){const xx=x+((i*281+fxClock*(16+i*3)*breeze)%(w+350))-170;const yy=y+50+(i%3)*38;ctx.save();ctx.globalAlpha=.07*breeze;dot(xx,yy,16,'#fffafa');dot(xx+18,yy-8,19,'#fffafa');dot(xx+37,yy+3,12,'#fffafa');ctx.restore()}
}
function drawRunway(progress){
 const mid=box.x+box.w*.5, y=box.y,h=box.h;
 // True perspective: runway extends towards the horizon and expands continuously.
 // Align runway vanishing point with the visible field horizon in scene.png.
 // Previous fixed hz=y+143 placed the runway above the grass/hills ("floating runway").
 const hz=y+h*.415, bottom=y+h+150;
 // Draw all 3.7km of runway right back to its FAR end; do not clip at 3800.
 const zFar=7600,endZ=Math.max(0,RUNWAY_END-travel),startZ=Math.max(0,RUNWAY_THRESHOLD-travel);
 const project=z=>{let t=1/(1+Math.max(0,z)/600);return {y:hz+(bottom-hz)*t,x:mid-render.loc*160*t,half:410*t,t};};
 // Everything on the ground is anchored to a world coordinate (meters).
 // The player advances through it: grass patches and signs glide down the screen,
 // instead of flashing or jumping to new random spots every frame.
 // No random() calls during drawing — the same world location always looks the same.
 const hash=(k,s=0)=>{const a=Math.sin((k*31.23+s*91.7)*12.9898)*43758.5453;return a-Math.floor(a)};
 const grassPal=['#5eac50','#80c25d','#a5ca70','#5fa54c','#94bc56'];
 // Draw from back to front to produce continuous parallax depth.
 const space=118,first=Math.floor((travel-200)/space),last=Math.floor((travel+zFar)/space)+1;
 for(let n=last;n>=first;n--){
   const world=n*space+57,z=world-travel;
   if(z<-150||z>zFar+100)continue;
   const near=project(Math.max(0,z-74)),far=project(z+74);
   const distanceAlpha=Math.min(1,Math.max(0,(zFar-z)/850));
   if(distanceAlpha<=.01)continue;
   ctx.globalAlpha=.42*distanceAlpha;
   for(let side of [-1,1]){
     const shift=hash(n,side)*114;
     const sDist=465+shift,wide=75+hash(n,side+6)*82;
     const offset=side*sDist,width=wide;
     const a=near.x+offset*near.t,b=far.x+offset*far.t;
     const wa=width*near.t,wb=width*far.t;
     // Round-feeling uneven mowing/grass fields, not rectangular tiles.
     poly([[a-wa,near.y],[a+wa*.83,near.y-8*near.t],
       [b+wb,far.y],[b-wb*.91,far.y+3*far.t]],grassPal[(n+Math.abs(side)*11+50)%grassPal.length]);
   }
 }
 ctx.globalAlpha=1;
 // Sparse flower tufts and grass islands, individually moving past the aircraft.
 const tuftSpace=82,tuftFirst=Math.floor((travel-150)/tuftSpace),tuftLast=Math.floor((travel+zFar)/tuftSpace)+1;
 for(let n=tuftLast;n>=tuftFirst;n--){
   const z=n*tuftSpace+25-travel;if(z<-150||z>zFar)continue;
   const q=project(Math.max(0,z)),alpha=Math.min(1,Math.max(0,(zFar-z)/1200));
   if(alpha<=0)continue;
   for(let side of [-1,1]){
     if(hash(n,side+90)>.73)continue;
     const dist=450+hash(n,side+30)*330;
     const x=q.x+side*dist*q.t,y=q.y;
     const r=Math.max(.4,(9+hash(n,side+20)*7)*q.t);
     ctx.globalAlpha=.44*alpha;
     dot(x,y,r,hash(n,side+3)>.51?'#467c37':'#d8d58b');
     dot(x+side*r*.85,y-r*.22,r*.55,'#94c868');
   }
 }
 ctx.globalAlpha=1;
 // Before reaching the threshold the near foreground is grass/approach lights,
 // NOT pavement. From the threshold onward, the asphalt stays under the aircraft.
 let far=project(Math.min(zFar,endZ)),near=project(Math.min(zFar,startZ));
 // Soft, ground-anchored runway shoulders. The horizon is below the mountain skyline.
 // All runway surfaces are a single ground-plane projection (no billboard geometry).
 ctx.save();ctx.globalAlpha=.33;
 poly([[far.x-far.half*1.32,far.y+2],[far.x+far.half*1.32,far.y+2],
       [near.x+near.half*1.32,near.y+5],[near.x-near.half*1.32,near.y+5]],'#548644');
 ctx.restore();
 // Soft shoulders, asphalt and edge lines. Geometry stays continuous between frames.
 // Shoulder and runway surface share a true finite footprint, never a fixed painted texture.
 poly([[far.x-far.half*1.11,far.y],[far.x+far.half*1.11,far.y],[near.x+near.half*1.11,near.y],[near.x-near.half*1.11,near.y]],'#b6b2aa');
 poly([[far.x-far.half,far.y],[far.x+far.half,far.y],[near.x+near.half,near.y],[near.x-near.half,near.y]],'#454d61');
 // Soft longitudinal pavement texture enhances depth without disguising the centerline.
 for(let f of [-.78,.77]){
   const a=far.x+far.half*f, b=near.x+near.half*f;
   line(a,far.y,b,near.y,'#62697a88',Math.max(1,2.7*near.t));
 }
 line(far.x-far.half,far.y,near.x-near.half,near.y,'#f6f2e8',4);
 line(far.x+far.half,far.y,near.x+near.half,near.y,'#f6f2e8',4);
 // Runway centerline dashes stream toward the viewer in world-distance units.
 // Each marker has a fixed physical length; forward motion controls parallax.
 const period=95, dashLength=47;
 for(let n=0;n<125;n++){
   let z=n*period-(travel%period);if(z<startZ||z>zFar||z>endZ)continue;
   const v0=project(z),v1=project(Math.min(z+dashLength,zFar)),hw0=Math.max(.7,6*v0.t),hw1=Math.max(.7,6*v1.t);
   poly([[v0.x-hw0,v0.y],[v0.x+hw0,v0.y],[v1.x+hw1,v1.y],[v1.x-hw1,v1.y]],'#f8f7ed');
 }
 // Recurring edge lamps move at the same forward speed as the runway markings.
 for(let n=0;n<200;n++){
   let z=n*52-(travel%52);if(z<startZ||z>zFar||z>endZ)continue;
   const world=travel+z, dist=RUNWAY_END-world,v=project(z),r=Math.max(1,5*v.t);
   const edgeColor=dist<=600?'#ffe0a0':'#fff4d3';
   dot(v.x-v.half-9*v.t,v.y,r,edgeColor);dot(v.x+v.half+9*v.t,v.y,r,edgeColor);
 }
 // ICAO Annex 14-inspired color sequence: white, alternate red/white (900–300 m), red (last 300 m).
 // The lighting pattern is a simplified gameplay illustration, not a certified simulator.
 for(let n=0;n<220;n++){
   const world=n*42,z=world-travel;if(z<startZ||z>zFar||z>endZ)continue;
   const v=project(z),dist=RUNWAY_END-world,clr=dist<=300?'#ff777e':dist<=900?(n%2?'#fff8e8':'#ff838a'):'#fff8e7';
   ctx.save();ctx.shadowColor=clr;ctx.shadowBlur=Math.min(11,4+v.t*8);
   dot(v.x,v.y,Math.max(.8,3.9*v.t),clr);ctx.restore();
 }
 // A physically finite runway: the asphalt and its lights terminate at the far end.
 if(endZ>0&&endZ<zFar){
   const v=project(endZ);ctx.save();ctx.shadowColor='#ff5c69';ctx.shadowBlur=9;
   line(v.x-v.half,v.y,v.x+v.half,v.y,'#f4e5de',Math.max(2,v.t*5));
   for(let j=0;j<=12;j++){const xx=v.x-v.half+2*v.half*j/12;
     dot(xx,v.y,Math.max(1.2,5*v.t),'#ff5e70','#ffd2c5',Math.max(.4,v.t));}
   ctx.restore();
 }
 // A very thin decorative marker crossing line and a local sparkle (NOT a physical ICAO ground marking).
 for(let i=0;i<markers.length;i++){
   const m=markers[i],z=m.pos-travel;if(z<0||z>zFar)continue;
   const v=project(z),ww=Math.max(25,v.half*2.25),strong=markerGlow.index===i?markerGlow.remaining:0;
   ctx.save();ctx.globalAlpha=.45+Math.min(.35,strong*.3);ctx.shadowColor=m.color;ctx.shadowBlur=12+strong*7;
   line(v.x-ww*.5,v.y,v.x+ww*.5,v.y,m.color,Math.max(1.3,2.8*v.t));ctx.restore();
 }
 if(markerGlow.remaining>0){const m=markers[markerGlow.index],p=markerGlow.remaining;
   const px=box.x+box.w*.5,py=box.y+box.h*.71,amp=Math.min(1,p*1.6);
   ctx.save();ctx.globalAlpha=.7*amp;ctx.shadowColor=m.color;ctx.shadowBlur=14;
   line(box.x+75,py,box.x+box.w-75,py,m.color,2);
   for(let j=0;j<9;j++){const x=px+(j-4)*67,y=py-8-24*Math.sin((1.55-p)*3+j);
     dot(x,y,3.2+amp*1.8,'#fff6da');}ctx.restore();
 }
 // Far-away threshold slides gradually toward the aircraft, then passes beneath it.
 let thresholdZ=RUNWAY_THRESHOLD-travel;
 if(thresholdZ>0&&thresholdZ<zFar){let a=project(thresholdZ),b=project(Math.max(0,thresholdZ-34));
   for(let i=-5;i<=5;i++){if(i===0)continue;let off0=i*a.half*.145,off1=i*b.half*.145;
     poly([[a.x+off0-3*a.t,a.y],[a.x+off0+3*a.t,a.y],[b.x+off1+3*b.t,b.y],[b.x+off1-3*b.t,b.y]],'#f8f8f2');
   }
 }
 // White aiming-point rectangles appear AFTER the threshold, on the pavement.
 const aimZ=RUNWAY_THRESHOLD+300-travel;
 if(aimZ>startZ && aimZ<zFar && aimZ<endZ){
   const a=project(aimZ),b=project(aimZ+70);
   for(const side of [-1,1]){
     poly([[a.x+side*a.half*.52-22*a.t,a.y],[a.x+side*a.half*.52+22*a.t,a.y],
       [b.x+side*b.half*.52+22*b.t,b.y],[b.x+side*b.half*.52-22*b.t,b.y]],'#f8f8ed');
   }
 }
 // Yellow/black taxiway location signs also approach continuously in world space.
 // They are placed outside both runway edges, never over the aircraft's flight path.
 const signGap=530,signFirst=Math.floor((travel-160)/signGap),signLast=Math.floor((travel+zFar)/signGap);
 for(let n=signLast;n>=signFirst;n--){
   const z=n*signGap+310-travel;if(z<-160||z>zFar)continue;
   const q=project(Math.max(0,z));
   const alpha=Math.min(1,Math.max(0,(zFar-z)/950));
   if(alpha<.01)continue;
   const scale=Math.min(1.8,Math.max(.16,q.t*1.45));
   ctx.save();ctx.globalAlpha=alpha;
   for(let side of [-1,1]){
     const xx=q.x+side*535*q.t, yy=q.y-35*q.t;
     const ww=47*scale, hh=27*scale;
     round(xx-ww/2,yy-hh/2,ww,hh,Math.max(2,4*scale),'#282c2e','#ffda6c',Math.max(1,2*scale));
     if(scale>.35)text((n%2===0?'A':'B')+(Math.abs(n)%3+1),xx,yy+2*scale,16*scale,'#fbe67c',900);
   }
   ctx.restore();
 }
}
// The airplane is rendered as a true rear-view sprite. Do not stretch it to a square.
// Trim alpha padding from user-uploaded PNGs so different asset sizes remain usable.
const planeBounds=new WeakMap();
function visiblePlaneBounds(im){
 if(planeBounds.has(im))return planeBounds.get(im);
 let b={sx:0,sy:0,sw:im.naturalWidth||im.width,sh:im.naturalHeight||im.height};
 try{
  const c=document.createElement('canvas');c.width=b.sw;c.height=b.sh;
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
  const pixels=g.getImageData(0,0,b.sw,b.sh).data;
  let l=b.sw,r=-1,t=b.sh,bt=-1;
  for(let y=0;y<b.sh;y+=2)for(let x=0;x<b.sw;x+=2){
   if(pixels[(y*b.sw+x)*4+3]>18){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);bt=Math.max(bt,y)}
  }
  if(r>=l&&bt>=t)b={sx:Math.max(0,l-2),sy:Math.max(0,t-2),sw:Math.min(b.sw,r-l+5),sh:Math.min(b.sh,bt-t+5)};
 }catch(_){} // Cross-origin uploads fall back to full-image dimensions.
 planeBounds.set(im,b);return b;
}
function drawPlane(){
 const lift=phase==='goaround'?clamp(goT/2.6,0,1):0;
 const x=box.x+box.w/2+clamp(render.loc*18,-25,25)+lift*34;
 const y=box.y+box.h*.67-clamp(render.gp*78,-86,86)+16*Math.min(1,Math.max(0,(elapsed-14)/6))-lift*230;
 const w=(465+render.p*73)*(1-lift*.44);
 if(imgs.aircraft){
  const im=imgs.aircraft,b=visiblePlaneBounds(im),h=w*b.sh/b.sw;
  ctx.save();ctx.translate(x,y);ctx.rotate(clamp(render.loc*.025,-.028,.028));
  // Soft, translucent shadow helps the silhouette read over bright pavement.
  ctx.save();ctx.globalAlpha=.24*(1-lift*.75);ctx.filter='blur(9px)';
  ctx.fillStyle='#243b55';ctx.beginPath();ctx.ellipse(5,h*.40,w*.35,h*.19,0,0,rt);ctx.fill();ctx.restore();
  ctx.shadowColor='#1e2e4e55';ctx.shadowBlur=3;
  ctx.drawImage(im,b.sx,b.sy,b.sw,b.sh,-w*.5,-h*.52,w,h);
  ctx.restore();
  // Red left / green right wing-tip navigation lamps, with a gentle pulse.
  const blink=.70+.30*Math.sin(fxClock*5.2);
  ctx.save();ctx.globalAlpha=blink;ctx.shadowBlur=12;
  for(const [side,color] of [[-1,'#ff7e8f'],[1,'#a9ffaf']]){
   const lx=x+side*w*.488,ly=y-h*.16;
   ctx.shadowColor=color;dot(lx,ly,3.3*(1-lift*.35),color,'#ffffffc9',1.2);
  }ctx.restore();
 }else{dot(x,y,52,'#f5f0f8','#8ab6d7',3);text('✈',x,y,64,'#5062a0')}
 return {x,y};
}
function drawHUD(p){
 // Both LOC (horizontal) and GP (vertical) stay ACTIVE simultaneously.
 // Stable fixed white target, continuous yellow 2D moving cursor; no phase switching.
 const x=box.x+box.w/2,y=box.y+box.h*.407;
 if(phase==='rollout'||phase==='assisted'||phase==='success'){
   const active=brake>.2;
   glassCard(x-237,box.y+159,474,53,19,active?'#236655dd':'#233e5ee6',active?'#9ff6cc':'#aee6e5');
   text(phase==='success'?'✓ 활주로 안전 정지':phase==='assisted'?'✦ 안전 제동 지원':active?'⬇ 브레이크 '+Math.round(brake*100)+'%':'↓ 역추진 당기고 · 페달 꾹!',x,box.y+187,23,'#f7fff7');
   return;
 }
 const tx=x+guide.dx,ty=y+guide.dy;
 const goodX=Math.abs(loc)<.13,goodY=Math.abs(gp)<.13,aligned=goodX&&goodY;
 const locHint=loc>.13?'← 왼쪽':loc<-.13?'오른쪽 →':'LOC ✓';
 const gpHint=gp>.13?'↓ 아래':gp<-.13?'↑ 위':'GP ✓';
 const hint=aligned?'✓ LOC + GP 동시에 정렬 중':locHint+'     +     '+gpHint;
 ctx.save();
 glassCard(x-300,y-154,600,48,17,'#1d3d5fe7',aligned?'#8fffd3':'#fee7ac');
 text('✦ 노란 점을 흰 십자 중앙에 맞추세요!',x,y-129,23,'#fff8e8');
 ctx.save();ctx.setLineDash([7,8]);
 line(x-165,y,x+165,y,'#faffff',3.5);
 line(x,y-103,x,y+103,'#faffff',3.5);
 ctx.setLineDash([]);ctx.restore();
 ctx.save();ctx.shadowColor='#12445c';ctx.shadowBlur=12;
 const a=28,l=14;
 for(const dx of [-1,1])for(const dy of [-1,1]){
  const xx=x+dx*a,yy=y+dy*a;
  line(xx,yy,xx-dx*l,yy,'#fffefa',5);
  line(xx,yy,xx,yy-dy*l,'#fffefa',5);
 }
 dot(x,y,5,'#fffefa','#15405b',2);
 ctx.restore();

 // Target rings: 1 wide, 2 middle, 3 bullseye. Entering a ring pops it.
 {const col=['','#bfe6ff','#9fffd2','#ffe27a'],nowS=performance.now()/1000;
  for(let k=1;k<=3;k++){const on=tier>=k,cur=tier===k,popP=tierFx===k?clamp(tierFxT/.45,0,1):1,pop=1+.24*(1-popP)*(1-popP);
   const r=RING[k]*pop;ctx.save();
   if(cur){ctx.globalAlpha=k===3?.22+.16*Math.sin(nowS*9):.16;dot(x,y,r,col[k]);}
   if(popP<1){ctx.globalAlpha=(1-popP)*.55;dot(x,y,r,'#ffffff');}
   ctx.globalAlpha=on?(cur?.95:.55):.38;ctx.setLineDash(on?[]:[6,7]);ctx.shadowColor=col[k];ctx.shadowBlur=on?14:0;
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.strokeStyle=on?col[k]:'#ffffff';ctx.lineWidth=cur?4.5:2.5;ctx.stroke();ctx.restore();}
  const lbl=['','좋아!','훌륭해!','완벽해! ✦'];
  if(tierFxT<.9&&tierFx){const q=tierFxT/.9,s=1+.35*Math.max(0,1-q*4);ctx.save();ctx.globalAlpha=1-q*q;ctx.translate(x+RING[1]+70,y-38-q*26);ctx.scale(s,s);text(lbl[tierFx],0,0,tierFx===3?30:25,col[tierFx],900,'center','Jua');ctx.restore();}
  text(['','×0.4','×0.7','×1.0'][tier]||'',x+RING[1]+14,y+RING[1]-6,15,tier?col[tier]:'#ffffff',700,'left');}
 ctx.save();ctx.setLineDash([4,6]);line(tx,ty,x,y,aligned?'#b3ffdc':'#ffe9a1',2.7);ctx.setLineDash([]);ctx.restore();
 const pulse=1+Math.sin(fxClock*4.2)*.04;
 ctx.save();ctx.shadowColor=aligned?'#8bffcf':'#ffce64';ctx.shadowBlur=17;
 if(guide.alignedGlow>.01){ctx.save();ctx.globalAlpha=guide.alignedGlow*.45;dot(tx,ty,30*pulse,'#53e9ae','#eefff4',2);ctx.restore()}
 dot(tx,ty,20*pulse,'#ffd84c','#765924',3);
 ctx.shadowBlur=0;dot(tx-5,ty-6,5.4,'#fff9da');dot(tx,ty,6.5,'#fff9c9');ctx.restore();
 glassCard(x-227,y+110,454,46,15,aligned?'#216a52e8':'#2a4068e5',aligned?'#baffd7':'#ffe5a2');
 text(hint,x,y+134,20,aligned?'#daffe4':'#fff3d0');
 if(aligned&&hold>0.2){
  const q=clamp(hold/6,0,1);round(x-107,y+167,214,9,4,'#274b5d','#d2e9dc',1);
  if(q>.002)round(x-105,y+169,q*210,5,3,'#96f4cc');
 }
 ctx.restore();
}
function label(which){let e=which==='loc'?loc:gp;if(Math.abs(e)<.13)return '✓ 정렬 양호';if(which==='loc')return e>0?'← 왼쪽으로 밀기':'오른쪽으로 밀기 →';return e>0?'↓ 아래로 밀기':'↑ 위로 밀기'}
function drawStopGear(){
 const x=1742,now=performance.now()/1000,live=phase==='rollout';
 glassCard(x-147,120,294,119,29,'#4a3678','#e9cbff');
 dot(x-125,158,11,'#9ff0c8','#fff5e5',2.2);
 text('STOP  감속 장치',x+12,162,22,'#fff8ef');
 text(phase==='success'?'✓ 활주로 안전 정지':(spoilerT>.5?'스포일러 ✓ · ':'스포일러… · ')+Math.round(speed*.9)+' kt',x,205,20,spoilerT>.5?'#b8ffd9':'#fff7dd');
 // ---- Reverse-thrust lever ----
 const L=LEVER;glassCard(L.x,L.y,L.w,L.h,28,'#3f3166','#f4d6ff');
 const sx=L.x+L.w/2,sy0=L.y+72,sy1=L.y+L.h-70;
 round(sx-15,sy0-6,30,sy1-sy0+12,15,'#261b3d','#8f6fb8',2);
 for(let i=0;i<=4;i++){const yy=sy0+(sy1-sy0)*i/4;line(sx-30,yy,sx-21,yy,'#cdb2ee',3);line(sx+21,yy,sx+30,yy,'#cdb2ee',3)}
 const ky=sy0+(sy1-sy0)*revPos;
 ctx.save();ctx.shadowColor='#1c123399';ctx.shadowBlur=12;ctx.shadowOffsetY=6;
 line(sx,sy0-4,sx,ky,'#e9dcff',9);
 const g=ctx.createLinearGradient(0,ky-26,0,ky+26);g.addColorStop(0,'#fff4ea');g.addColorStop(1,revPos>.9?'#ffb8a6':'#ffcfe0');
 round(sx-44,ky-24,88,48,22,g,'#fff8ef',3);ctx.restore();
 round(sx-30,ky-6,60,12,6,revPos>.9?'#e07f6a':'#e9a4c2');
 text('REV',sx,ky-14+28,13,'#8a4a5e');
 if(live&&revPos<.5){const b=Math.sin(now*6)*6;text('↓',sx,sy0+78+b,34,'#ffe39a');text('당기기',sx,sy0+112+b,18,'#ffe39a')}
 text(revPos>.9?'역추진 ✓':'역추진 '+Math.round(revPos*100)+'%',L.x+L.w/2,L.y+L.h-30,19,revPos>.9?'#b8ffd9':'#fff0d3');
 // ---- Toe-brake pedal ----
 const P=PEDAL,pressed=brake>.5;glassCard(P.x,P.y,P.w,P.h,28,'#3f3166','#f4d6ff');
 const px=P.x+P.w/2,py=P.y+60+(pressed?12:0),pw=96,ph=170;
 // hinge arm
 line(px,P.y+P.h-58,px,py+ph-10,'#8f6fb8',10);
 ctx.save();ctx.shadowColor='#1c1233aa';ctx.shadowBlur=pressed?4:16;ctx.shadowOffsetY=pressed?2:10;
 const pg=ctx.createLinearGradient(0,py,0,py+ph);pg.addColorStop(0,pressed?'#9fe7c4':'#d7fbe9');pg.addColorStop(1,pressed?'#6fc9a0':'#a9ecc9');
 ctx.beginPath();ctx.moveTo(px-pw/2+6,py);ctx.lineTo(px+pw/2-6,py);ctx.quadraticCurveTo(px+pw/2,py,px+pw/2,py+10);ctx.lineTo(px+pw/2-10,py+ph-12);ctx.quadraticCurveTo(px+pw/2-12,py+ph,px+pw/2-24,py+ph);ctx.lineTo(px-pw/2+24,py+ph);ctx.quadraticCurveTo(px-pw/2+12,py+ph,px-pw/2+10,py+ph-12);ctx.lineTo(px-pw/2,py+10);ctx.quadraticCurveTo(px-pw/2,py,px-pw/2+6,py);ctx.closePath();
 ctx.fillStyle=pg;ctx.fill();ctx.strokeStyle='#fffaf0';ctx.lineWidth=3;ctx.stroke();ctx.restore();
 for(let i=0;i<5;i++){const yy=py+24+i*27;round(px-30+i*1.5,yy,60-i*3,8,4,pressed?'#5fb48d':'#8fd8b4')}
 if(live&&!pressed){const b=(Math.sin(now*5)+1)/2;ctx.save();ctx.globalAlpha=.35+.4*b;round(px-pw/2-6,py-6,pw+12,ph+12,24,null,'#ffe39a',4);ctx.restore()}
 text(pressed?'✓ 브레이크':'페달 꾹',P.x+P.w/2,P.y+P.h-30,19,pressed?'#b8ffd9':'#ffe39a');
 text(live?'↓ 당기고 · 꾹 누르기':'안전 정지 완료',x,756+4,18,'#795f91');
}

function drawSide(which){
 const left=which==='loc',x=left?177:1742,j=joys[which];
 const ground=['rollout','assisted','success'].includes(phase),e=left?loc:gp,good=Math.abs(e)<.22;
 if(ground&&!left){drawStopGear();return}
 glassCard(x-147,120,294,119,29,'#4a3678',left?'#ffd6a5':'#e9cbff');
 dot(x-125,158,11,left?'#ffae41':'#d487f7','#fff5e5',2.2);
 text(left?'LOC  로컬라이저 ← →':ground?'BRAKE  제동 ↓':'GP  글라이드패스 ↑ ↓',x+12,162,22,'#fff8ef');
 const status=ground?(left?label('loc'):(brake>.15?'브레이크 '+Math.round(brake*100)+'%':'오른쪽 조종간 터치')):label(which);
 text(status,x,205,20,ground?'#fff7dd':good?'#b8ffd9':'#fff0d3');
 // Analogue meter in a recessed horizontal slot.
 glassCard(x-124,258,248,38,18,'#453561','#dfc6f5');
 round(x-66,267,132,20,10,'#437b69');
 const nx=x+clamp(e,-1,1)*91;
 line(x,264,x,290,'#caffdb',3);
 round(nx-9,262,18,28,8,'#fff0c8','#b58c76',2.3);
 raisedBtn(x-124,309,248,59,22,left?'#ffe3a0':ground?'#f6c5d7':'#dfb7ff',left?'#f4b55d':ground?'#df9dbb':'#b991e4');
 text(left?(ground?'↔ 방향 유지':'←   좌우 조종   →'):ground?'터치 제동 / ↓':'↑   상하 조종   ↓',x,339,25,left?'#7c5029':'#674080');
 // A real articulated joystick: fixed gimbal, telescoping angled stem, moving ball.
 drawJoystick(which);
 // Lower trim and a dedicated reliable mobile tap area for braking.
 if(ground&&!left){
  const on=brakeLatch>.15;
  raisedBtn(1604,739,275,49,19,on?'#b8f4d8':'#ffe4e8',on?'#81d5af':'#f6b7cc');
  text(on?'✓ 제동 중':'● 여기 터치 = 브레이크',1742,764,21,on?'#235d43':'#824360');
 }else{text(left?'드래그 · ← → 키':'드래그 · ↑ ↓ 키',x,756,19,'#795f91')}
}
function drawTop(){
 round(box.x+29,box.y+20,560,68,18,'#18385de6','#c0f9e7',2);
 const title=phase==='ready'?'ILS 코지 착륙 챌린지':phase==='success'?'안전 착륙 완료!':phase==='failed'?'다시 도전해 주세요':phase.startsWith('paused')?'일시정지':phase==='goaround'?'↗ 안전 복행 중':phase==='assisted'?'자동 제동 지원':phase==='rollout'?'✦ 착륙 후 활주':'✦ LOC + GP 동시 정렬';
 text(title,box.x+51,box.y+53,29,'#f8fdff',900,'left');
 round(box.x+box.w-255,box.y+20,228,58,16,'#203c59e5','#f9e1af',2);
 text(Math.min(30,Math.floor(elapsed))+' / 30초',box.x+box.w-140,box.y+49,28,'#ffe9bd');
 round(box.x+box.w-463,box.y+25,192,49,14,'#344a59da','#d2f9ef',2);
 text(['☀ 맑음','🍃 산들바람','🌬 돌풍'][difficulty],box.x+box.w-367,box.y+50,21,'#eafff4');
 const progress=Math.min(1,elapsed/TOTAL_TIME);
 round(box.x+31,box.y+box.h-28,box.w-62,12,6,'#102c4eac','#b5e3dd',1);
 if(progress>.005)round(box.x+33,box.y+box.h-26,(box.w-66)*progress,8,4,'#95e8cb');
 for(let i=0;i<3;i++){
  const x=box.x+box.w/2-111+i*111,y=box.y+115,done=markerHit[i];
  dot(x,y,23,done?markers[i].color:'#405778',done?'#fff7d9':'#9aa5c4',3);
  text(markers[i].name,x,y+1,17,done?'#233249':'#f3f4ff',900);
 }
 if(phase==='rollout'||phase==='assisted'){
  round(box.x+box.w/2-159,box.y+273,318,49,15,'#214a5acf','#d3ffdd',2);
  text('속도 '+Math.round(speed/160*100)+'%  ·  제동 '+Math.round(brake*100)+'%  ·  남은 활주로 '+Math.round(Math.max(0,RUNWAY_END-travel))+'m',box.x+box.w/2,box.y+298,20,'#f5ffef');
 }
}
function drawButtons(){
 const btns=[{name:phase==='ready'||phase==='success'||phase==='failed'?'▶ 시작':phase.startsWith('paused')?'▶ 계속':'⏸ 정지',act:'start',x:1590,y:35,w:145,h:66,col:'#6abfe9',low:'#4990db'},
 {name:'↻ 다시',act:'reset',x:1743,y:35,w:139,h:66,col:'#ffdb98',low:'#f0ad65'},
 {name:'🏠 공항으로',act:'home',x:1590,y:256,w:292,h:55,col:'#e7cefb',low:'#b8a0e7'},
 {name:audioEnabled?'♪ 소리 켬':'♪ 소리 끔',act:'audio',x:1590,y:316,w:292,h:49,col:'#c2f4e8',low:'#89d4c6'}];
 for(const b of btns){raisedBtn(b.x,b.y,b.w,b.h,18,b.col,b.low);text(b.name,b.x+b.w/2,b.y+b.h/2,22,'#443568')}
 return btns;
}
function drawTopRightInfo(){
 // Keep the entire score panel above the highest GP knob (no overlap at UP).
 glassCard(1597,372,278,69,21,'#fff5e5','#ffe2c0');
 text('⭐ '+Math.round(score)+' / 1000',1736,391,25,'#4b3f6c');
 text('✈ 재도전 '+fuel+'회 · 최고 '+bestScore+'점',1736,420,18,'#624f81');
 text('★'.repeat(getStars(score))+'☆'.repeat(5-getStars(score)),1736,430,18,'#b78029');
}
function drawAvionics(){
 // Mini LOC/GP cross-needle monitor, kept in the pilot's field of view.
 const x=box.x+36,y=box.y+box.h-269,w=225,h=205,cx=x+w/2,cy=y+106;
 round(x,y,w,h,21,'#172b47e9','#b8e9f1',3);
 round(x+12,y+12,w-24,h-24,13,'#0b1c33e8','#5a879c',1.5);
 text('ILS  |  LOC + GP',cx,y+34,19,'#e1f9ff',850);
 ctx.save();ctx.strokeStyle='#507086a0';ctx.lineWidth=1.8;
 for(let k=-2;k<=2;k++){line(cx+k*28,cy-48,cx+k*28,cy+48,'#69829961',1.4);line(cx-70,cy+k*20,cx+70,cy+k*20,'#69829961',1.4)}
 // Center target square, then independent guidance needles.
 round(cx-14,cy-14,28,28,5,'#245c4880','#c5ffcd',2);
 const bx=cx-clamp(render.loc,-1,1)*67,by=cy+clamp(render.gp,-1,1)*48;
 ctx.shadowBlur=9;ctx.shadowColor='#ffdc9a';line(bx,cy-49,bx,cy+49,'#ffd4a4',4);
 ctx.shadowColor='#e1bbff';line(cx-69,by,cx+69,by,'#d9bafa',4);ctx.restore();
 text('세로선: 좌우',cx-48,y+h-20,12,'#b9def1',700);text('가로선: 상하',cx+49,y+h-20,12,'#b9def1',700);
}
function drawStablePanel(){
 const x=box.x+box.w-289,y=box.y+box.h-207,w=252,h=137;
 const ground=['rollout','assisted','success'].includes(phase);
 round(x,y,w,h,17,'#1b344fda','#c2e5e8',2);
 text(ground?'활주로 중앙선':'안정 접근',x+20,y+26,21,'#f4fcff',900,'left');
 const q=ground?clamp(1-Math.abs(loc),0,1):clamp(stableT/1.05,0,1);
 round(x+18,y+52,w-36,16,8,'#274461','#78a8a4',1);
 if(q>0){round(x+20,y+54,(w-40)*q,12,6,ground?'#ffe09a':'#8effc8')}
 const msg=ground?(brake>.2?'✦ 브레이크 '+Math.round(brake*100)+'% 작동 중':'역추진 ↓ · 페달 꾹!'):(q>=1?'✦ 안정 확보!':elapsed>15?'착륙 전 정렬 유지!':'노란 점을 흰 십자에!' );
 text(msg,x+w/2,y+92,20,q>=.99?'#afffd0':'#f9e5b4',850);
 text(ground?'남은 활주로 '+Math.round(Math.max(0,RUNWAY_END-travel))+'m':'접지 전 약 1초 안정 유지',x+w/2,y+119,13,'#bed6e0',650);
}
function drawEffects(){
 // Soft perspective gust streaks: atmosphere, not a false depiction of radio beams.
 if(phase==='approach'&&difficulty>0){
  const amp=wS(),x=box.x,y=box.y,w=box.w,h=box.h;
  ctx.save();ctx.globalAlpha=.08*amp;
  for(let i=0;i<8;i++){const t=(fxClock*(.12+i*.007)+i*.19)%1;
   const xx=x+((i*123.5+fxClock*76*amp)%(w+300))-150,yy=y+205+t*h*.45;
   line(xx-60,yy,xx+12,yy-12,'#f9fffc',2.1)}ctx.restore();
 }
 if(touchdownFX>0){const a=touchdownFX/1.35,cx=box.x+box.w/2,cy=box.y+box.h*.74;
  ctx.save();ctx.globalAlpha=.38*a;
  for(let i=0;i<11;i++){const theta=i*rt/11,r=42+(1-a)*120;
    dot(cx+Math.cos(theta)*r,cy+Math.sin(theta)*r*.32,4+(1-a)*12,'#f6f5ee')}
  ctx.restore();}
 if(phase==='goaround'){
  const t=clamp(goT/2.6,0,1),cx=box.x+box.w/2,cy=box.y+box.h*.47;
  ctx.save();ctx.globalAlpha=.85*(1-Math.max(0,t-.72));
  for(let i=0;i<8;i++){const q=(fxClock*.82+i*.127)%1;line(cx+(i-3.5)*73,cy+130*q,cx+(i-3.5)*73,cy+130*q+60,'#ddf5ff',2+i%2)}ctx.restore();}
 if(phase==='success'){
  const t=fxClock;ctx.save();
  for(let i=0;i<55;i++){const seed=i*19.73,xx=box.x+((i*115.1+31)%box.w),yy=box.y+((i*41+t*(28+i%7*12))%(box.h+110))-55;
   ctx.globalAlpha=.5+.30*Math.sin(t*1.4+i);ctx.save();ctx.translate(xx,yy);ctx.rotate(t*.7+i);round(-3,-6,6,12,2,['#ffcf89','#a8eeed','#dfa5fb','#ffdce7'][i%4]);ctx.restore();}
  ctx.restore();}
}
function drawOverlay(){
 const cx=box.x+box.w/2;
 if(phase==='ready'){
  const y=box.y+box.h*.275;
  round(cx-395,y,790,325,29,'#1c3453ef','#c5fff2',3);
  text('✈ ILS 코지 착륙 챌린지',cx,y+52,45,'#f5fcff',700,'center','Jua');
  text('LOC(좌우) + GP(상하)를 처음부터 동시에 맞추세요!',cx,y+105,22,'#d7faf0');
  text('날씨를 선택하면 바람과 난이도가 달라집니다',cx,y+143,19,'#ffe5b8');
  for(let i=0;i<3;i++){const xx=cx-337+i*233,sel=i===difficulty;
   round(xx,y+165,208,64,16,sel?'#e9ffde':'#415271',sel?'#a1ffb4':'#98b6dc',sel?3:2);
   text(['☀ 맑음','🍃 산들바람','🌬 돌풍'][i],xx+104,y+188,21,sel?'#23504d':'#f5f1fa',900);
   text(['쉬움','보통 · 추천','도전'][i],xx+104,y+212,15,sel?'#2e6b54':'#c8d9eb',750);
  }
  text('두 조이스틱 동시 조작 · 접지 후 역추진 레버 + 브레이크 페달',cx,y+258,17,'#e4f8ff');{const pu=1+.05*Math.sin(performance.now()/180);ctx.save();ctx.translate(cx,y+300);ctx.scale(pu,pu);round(-135,-24,270,48,20,'#7cc8a4','#ffffff',3);text('▶ 여기 눌러 출발!',0,1,22,'#ffffff',900);ctx.restore();}
 }
 if(phase==='success'){
  const x=cx,y=box.y+box.h*.19;
  round(x-371,y,742,365,30,'#20394ff3','#ffefb8',4);
  text(stopWasAssisted?'✦ 안전 제동 완료!':'✈ 안전 착륙 완료!',x,y+54,45,'#fff9ed',700,'center','Jua');
  if(window.MG&&MG.drawStars)MG.drawStars(ctx,stars,x,y+110,52,'#ffdf82','rgba(255,255,255,.22)');else text('★'.repeat(stars),x,y+116,52,'#ffdf82');
  text(ranks[ri(stars)],x,y+173,44,'#beffdc',700,'center','Jua');
  text('총점  '+score+' / 1000점'+(recordBeaten?'  ✨ 최고 기록!':''),x,y+221,29,'#f0ffff');
  text('LOC·GP '+Math.round(205*qualityLOC/APPROACH_TIME+205*qualityGP/APPROACH_TIME)+' · 마커 '+markerBonus+' · 안정 '+comboBonus,x,y+263,19,'#ffead8');
  text('접지 '+landingBonus+' · 정지 점수 '+stopBonus+(stopWasAssisted?' · 자동 제동 지원':' · '+(brakeEverUsed?'직접 브레이크 사용':'직접 제동 없음')),x,y+293,19,'#ffead8');
  text('▶ 시작 = 다시 도전    ·    1 / 2 / 3 = 날씨 선택',x,y+333,17,'#caf6ff');
 }
 if(phase==='paused-approach'||phase==='paused-rollout'||phase==='goaround'||phase==='failed'||phase==='assisted'){
  const msg=phase.startsWith('paused')?'⏸ 일시정지':phase==='failed'?'재도전 기회 소진':phase==='assisted'?'✦ 안전 제동 지원':'↗ GO AROUND';
  round(cx-293,box.y+box.h*.37,586,185,23,'#203f53e9','#f1dcb3',3);
  text(msg,cx,box.y+box.h*.37+59,44,'#fff5dc',700,'center','Jua');
  text(phase==='goaround'?'이탈 감지 → 안전하게 상승 → 자동 재도전':phase==='assisted'?'활주로 끝 전에 안전하게 정지합니다':phase==='failed'?'파란 시작 버튼으로 처음부터 다시 도전':'P 키 또는 시작 버튼으로 계속',cx,box.y+box.h*.37+111,20,'#d4f9f3');
  if(phase==='goaround'){
   round(cx-200,box.y+box.h*.37+143,400,11,6,'#43627a');
   round(cx-198,box.y+box.h*.37+145,396*clamp(goT/2.9,0,1),7,4,'#a5f1dc');
  }
 }
 if(noticeT>0&&(phase==='approach'||phase==='rollout')){
  round(cx-315,box.y+box.h-107,630,52,15,'#172b49e9','#a5dbe4',2);
  text(notice,cx,box.y+box.h-81,20,'#f3ffff');
 }
 if(phase==='approach'&&elapsed>15&&Math.max(Math.abs(loc),Math.abs(gp))>.65){
  ctx.save();ctx.globalAlpha=.25+.1*Math.sin(fxClock*8);round(box.x+5,box.y+5,box.w-10,box.h-10,17,null,'#ffcb83',9);ctx.restore();
 }
}
function renderAll(){drawFrame();ctx.save();ctx.beginPath();ctx.roundRect(box.x,box.y,box.w,box.h,18);ctx.clip();drawEnv(render.p);drawRunway(render.p);drawEffects();if(window.MG&&MG.st&&MG.st.storm){const q=(fxClock%6.3);if(q<.09||(q>.18&&q<.24)){ctx.save();ctx.globalAlpha=.42;ctx.fillStyle='#f4f6ff';ctx.fillRect(box.x,box.y,box.w,box.h);ctx.restore()}}if(round2||(window.MG&&MG.st&&MG.st.rain)){const tt=performance.now()/1000;ctx.save();ctx.globalAlpha=.32;for(let i=0;i<70;i++){const sx=box.x+((i*197.3+tt*260)%box.w),sy=box.y+((i*83.7+tt*900)%box.h);line(sx,sy,sx-7,sy+24,'#e8f4ff',2)}ctx.restore()}const p=drawPlane();drawHUD(p);if(XW&&phase==='approach'){const late=elapsed>=APPROACH_TIME-2.5,bx=box.x+box.w/2,by=box.y+box.h*.86;ctx.save();ctx.fillStyle=late?'rgba(255,214,120,.94)':'rgba(40,60,110,.66)';ctx.beginPath();ctx.roundRect(bx-170,by-20,340,38,16);ctx.fill();text(late?'🦶 디크랩! 조종간 가운데로':`🌬 옆바람 ${XWS>0?'→':'←'} · 크랩 ${Math.round(Math.abs(joy.loc)*14)}° 버티기`,bx,by+7,20,late?'#6a3d00':'#fff');ctx.restore()}if(phase!=='ready'&&!phase.startsWith('paused')){drawAvionics();drawStablePanel()}ctx.restore();drawTop();drawSide('loc');drawSide('gp');drawTopRightInfo();drawOverlay();drawButtons()}
function tick(now){const dt=lastFrame?Math.min((now-lastFrame)/1000,.08):0;lastFrame=now;if(phase==='approach'||phase==='rollout'||phase==='goaround'||phase==='assisted'){advance(dt);if(noticeT>0)noticeT-=dt}
 const k=1-Math.exp(-dt*7),kj=1-Math.exp(-dt*18),kp=1-Math.exp(-dt*1.5);
 render.loc+=(loc-render.loc)*k;render.gp+=(gp-render.gp)*k;render.jloc+=(joy.loc-render.jloc)*kj;render.jgp+=(joy.gp-render.jgp)*kj;
 const desired=Math.min(1,elapsed/TOTAL_TIME);
 render.p+=(clamp(desired,0,1)-render.p)*kp;
 // Persistent 2D signal cursor. Convert LOC/GP to a position every frame,
 // independent of the active tutorial stage. Spring toward it with speed caps.
 const M_=window.MG,nz=(M_&&M_.st&&M_.st.noise&&phase==='approach')?(1-.025*M_.sense.radio):0;
 const gx=-clamp(render.loc,-1,1)*146+nz*(11*Math.sin(now/170)+7*Math.sin(now/53)), gy=clamp(render.gp,-1,1)*96+nz*(8*Math.sin(now/210+1)+6*Math.sin(now/61));
 if(!guide.init){guide.dx=gx;guide.dy=gy;guide.init=true}
 else {
   const smoothing=1-Math.exp(-dt*5.3),maxX=175*dt,maxY=135*dt;
   guide.dx+=clamp((gx-guide.dx)*smoothing,-maxX,maxX);
   guide.dy+=clamp((gy-guide.dy)*smoothing,-maxY,maxY);
 }
 // Also fade the guide-line emphasis and success glow in/out, never pop.
 const smoothGlow=1-Math.exp(-dt*5);
 guide.locGlow=guide.gpGlow=1;
 const ok=Math.abs(loc)<.13&&Math.abs(gp)<.13;
 guide.alignedGlow+=((ok?1:0)-guide.alignedGlow)*smoothGlow;
 {const nt=phase==='approach'?curTier():0,nowS=now/1000;tierFxT+=dt;
  if(nt>tier&&nowS-tierLast[nt]>.8){tierFx=nt;tierFxT=0;tierLast[nt]=nowS;
   if(nt===1)tone(523,0,.16,.016,'triangle');else if(nt===2){tone(659,0,.16,.017,'triangle');tone(784,.07,.18,.014,'triangle')}else{tone(784,0,.14,.018,'triangle');tone(1047,.07,.22,.016,'triangle');tone(1568,.14,.26,.008,'sine')}}
  tier=nt;}
 // The complete scene is drawn to one offscreen frame, then copied once; no whole-screen clearing flash.
 // Render as smoothly as the phone can sustain at up to 60 fps.
 if(now-drawAt>15||!drawAt){renderAll();front.drawImage(back,0,0);drawAt=now}
 requestAnimationFrame(tick)}
function difficultyAreas(){const cx=box.x+box.w/2,y=box.y+box.h*.275;return [0,1,2].map(i=>({x:cx-337+i*233,y:y+165,w:208,h:64,index:i}))}
function coords(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
function controls(p){if(phase==='ready'){{const cx=box.x+box.w/2,y=box.y+box.h*.275;if(p.x>=cx-140&&p.x<=cx+140&&p.y>=y+272&&p.y<=y+328)return {type:'button',name:'start'}}for(const a of difficultyAreas())if(p.x>=a.x&&p.x<=a.x+a.w&&p.y>=a.y&&p.y<=a.y+a.h)return {type:'difficulty',index:a.index}}for(let a of buttonAreas())if(p.x>=a.x&&p.x<=a.x+a.w&&p.y>=a.y&&p.y<=a.y+a.h)return {type:'button',name:a.act};
 if(phase==='rollout'){const jl=joys.loc;if(Math.hypot(p.x-jl.x,p.y-jl.y)<190)return {type:'loc'};if(inRect(p,LEVER))return {type:'rev'};if(inRect(p,PEDAL))return {type:'pedal'};return null}for(const key of ['loc','gp']){let j=joys[key];if(Math.hypot(p.x-j.x,p.y-j.y)<190)return {type:key}}return null}
function buttonAreas(){return [{act:'start',x:1590,y:35,w:145,h:66},{act:'reset',x:1743,y:35,w:139,h:66},{act:'home',x:1590,y:256,w:292,h:55},{act:'audio',x:1590,y:316,w:292,h:49}]}
function act(name){if(name==='home'){window.MG&&MG.close();return}if(name==='start')pause();else if(name==='reset')reset();else if(name==='asset')document.getElementById('tools').classList.add('open');else if(name==='full')toggleFull();else if(name==='audio'){audioEnabled=!audioEnabled;if(audioEnabled){initAudio();chime('start')}else if(audioCtx)audioCtx.suspend().catch(()=>{});note(audioEnabled?'소리를 켰습니다':'소리를 껐습니다')}}
async function toggleFull(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();if(screen.orientation?.lock)await screen.orientation.lock('landscape').catch(()=>{})}catch(e){note('브라우저에서 전체화면이 제한됩니다')}}
function sync(){joy.loc=joy.gp=0;for(const a of touch.values())joy[a.type]=a.v;
 if(keys.left&&!keys.right)joy.loc=-1;else if(keys.right&&!keys.left)joy.loc=1;
 if(keys.up&&!keys.down)joy.gp=-1;else if(keys.down&&!keys.up)joy.gp=1;
 if(phase==='rollout'){if(keys.up)revPos=1;brake=pedalBrake()}}
function setJoy(a,p){
 if(a.type==='rev'){const old=revPos;revPos=clamp(a.startValue+(p.y-a.initial.y)/210,0,1);if(old<.95&&revPos>=.95)tone(110,0,.12,.02,'square');sync();return}
 if(a.type==='pedal'){a.v=1;sync();return}
 // Grab and drag the sphere relative to the finger's initial touch position.
 // Pressing the centered ball does not make it jump to the touch coordinate.
 const delta=a.type==='loc'?p.x-a.initial.x:p.y-a.initial.y;
 a.v=clamp(a.startValue+delta/79,-1,1);
 if(Math.abs(a.v)<.035)a.v=0;
 sync();
}
function toggleBrake(){if(phase!=='rollout')return;brakeLatch=1;brakeEverUsed=true;sync();note('✓ 브레이크! 그대로 두면 멈춰요');emit('brake',{value:brakeLatch})}
canvas.addEventListener('pointerdown',e=>{e.preventDefault();const p=coords(e),z=controls(p);if(!z)return;if(z.type==='button'){act(z.name);return}if(z.type==='difficulty'){difficulty=z.index;note(weatherNames[difficulty]+' 선택');return}if(z.type==='brakeToggle'){toggleBrake();return}if(phase!=='approach'&&phase!=='rollout')return;try{canvas.setPointerCapture(e.pointerId)}catch(_){/* synthetic tests may lack capture */}const sv=z.type==='rev'?revPos:z.type==='pedal'?1:joy[z.type];const a={type:z.type,v:sv,startValue:sv,initial:p,dragged:false};touch.set(e.pointerId,a);setJoy(a,p)});
canvas.addEventListener('pointermove',e=>{const a=touch.get(e.pointerId);if(!a)return;e.preventDefault();const p=coords(e);if(Math.hypot(p.x-a.initial.x,p.y-a.initial.y)>12)a.dragged=true;setJoy(a,p)});
function release(e){const a=touch.get(e.pointerId);if(!a)return;
 if(phase==='rollout'&&a.type==='gp'){
   // Tapping the right round control toggles 85%. Dragging sets 0..100% and latches it.
   brakeLatch=a.dragged?clamp(a.v,0,1):(brakeLatch>.15?0:.85);
   note(brakeLatch?'브레이크 '+Math.round(brakeLatch*100)+'% 유지':'브레이크 해제');emit('brake',{value:brakeLatch});
 }
 touch.delete(e.pointerId);sync()}canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);
const keyMap={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'left',d:'right',w:'up',s:'down'};
window.addEventListener('keydown',e=>{if(e.target instanceof HTMLInputElement)return;if(e.code==='Space'){e.preventDefault();keys.space=true;sync()}const k=keyMap[e.key];if(k){e.preventDefault();keys[k]=true;sync()}if(e.repeat)return;if(['ready','success','failed'].includes(phase)&&['1','2','3'].includes(e.key)){difficulty=Number(e.key)-1;note(weatherNames[difficulty]+' 선택')}if(e.key==='Enter'&&phase==='ready')restart(true);if(e.key==='p'||e.key==='P')pause();if(e.key==='r'||e.key==='R')reset()});
window.addEventListener('keyup',e=>{if(e.code==='Space'){e.preventDefault();keys.space=false;sync()}const k=keyMap[e.key];if(k){e.preventDefault();keys[k]=false;sync()}});window.addEventListener('blur',()=>{touch.clear();for(const k in keys)keys[k]=false;sync()});
document.getElementById('closeTools').addEventListener('click',()=>document.getElementById('tools').classList.remove('open'));
for(let k of ['scene','aircraft'])document.getElementById(k+'File').addEventListener('change',e=>{const f=e.target.files?.[0];if(!f)return;const url=URL.createObjectURL(f);const im=new Image();im.onload=()=>{imgs[k]=im;URL.revokeObjectURL(url);note('이미지 교체 완료!')};im.onerror=()=>{URL.revokeObjectURL(url);note('이미지를 읽지 못했습니다')};im.src=url});
window.ILSGame={version:'v12.10-centered-cozy-single-knob',start:()=>restart(true),pause,reset,getState:state,getJoystickGeometry:()=>({loc:joystickPose('loc',render.jloc),gp:joystickPose('gp',render.jgp)}),setDifficulty:(n)=>{if(['ready','success','failed'].includes(phase)&&Number.isInteger(n)&&n>=0&&n<=2)difficulty=n},setBrake:(n)=>{if(phase==='rollout'){brakeLatch=clamp(Number(n)||0,0,1);sync()}},setImage:(key,url)=>{const im=new Image();im.onload=()=>imgs[key]=im;im.src=url},onEvent:null};
function fit(){const vp=window.visualViewport,w=Math.max(280,vp?.width||innerWidth),h=Math.max(140,vp?.height||innerHeight);const cw=Math.min(w,h*W/H),ch=cw*H/W;canvas.style.width=cw+'px';canvas.style.height=ch+'px'}
window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);window.addEventListener('orientationchange',()=>setTimeout(fit,100));document.addEventListener('fullscreenchange',fit);
if(window.MG&&MG.st){difficulty=[0,1,2,2,1][MG.stage]}fit();note('날씨를 고르고 가운데 초록 버튼을 누르세요');requestAnimationFrame(tick);
})();
