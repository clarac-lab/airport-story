/* 12/25 단계 장치 · ⚠ 윈드시어 (MG.mx==='ws'): 14초쯤 경보 → 2초 동안 훅 떠오르고 → 4초 동안 세게 가라앉음. 그동안 PAPI가 흰4/빨4로 안 가면 +60 '탈출 성공' */
const WSX=(()=>{try{return new URLSearchParams(location.search).get('mx')==='ws'}catch(e){return false}})();let wsPh=0,wsT0=0,wsOk=true,shear=0;
function WM(){const M=window.MG;return (M&&M.gust||1)*(M&&M.st?M.st.g:1)}
(()=>{'use strict';
const $=id=>document.getElementById(id),canvas=$('view'),ctx=canvas.getContext('2d',{alpha:false});
const C=(v,a,b)=>Math.min(b,Math.max(a,v));const mix=(a,b,t)=>a+(b-a)*t;
const START=4.40,END=.095,FT_NM=6076.12,THRESHOLD=44,GLIDE_DEG=3,DEG=Math.PI/180,SPEED=.115;
let w=800,h=340,dpr=1,last=0,state='ready',t=0,flightTime=0,perfectTime=0,score=0,dist=START,alt=THRESHOLD+START*FT_NM*Math.tan((3.23)*DEG),wind=0,windPhase=0,control=0,smoothed=0,audioOn=true,audio=null,prevWhite=3,hintHandle=0,viewAim=0,yaw=0,yawSmooth=0,worldRoll=0,manualLookX=0,finalReason='',yokeDrag=null,buttonControl=0;
let worldLookX=0,worldPitch=0,lookDrag=null;
// v7: A safe go-around is always possible. Never show a crash.
let cautionHold=0,dangerHold=0,alarmClock=0,goaroundClock=0,goaroundType='',goaroundCause='',warningLevel=0,goaroundStartDist=0;
// v8: visual/audio reward state is purely cosmetic, PAPI colors still depend ONLY on actual approach angle.
let perfectHold=0,imperfectHold=0,entryPlayed=false,streakPlayed=false,fxCooldown=0,fxClock=0,fxChimeCount=0,fxStreakCount=0;
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let seed=127;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const trees=Array.from({length:70},(_,i)=>({side:i%2===0?-1:1,d:0.09+rnd()*.92,offset:15+rnd()*65,kind:Math.floor(rnd()*3),shade:rnd(),size:.65+rnd()*.8}));
const clouds=Array.from({length:9},()=>({x:rnd(),y:.02+rnd()*.24,scale:.7+rnd()*.9,rate:.001+rnd()*.002}));
function resize(){const r=canvas.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);}window.addEventListener('resize',resize);resize();
function progress(){return C((START-dist)/(START-END),0,1)}function angle(){return Math.atan2(alt-THRESHOLD,Math.max(.025,dist)*FT_NM)/DEG}
function countWhite(a){return a>=3.56?4:a>=3.22?3:a>=2.78?2:a>=2.45?1:0}
// The real aircraft altitude determines the approach angle. One reading drives
// the runway-side four light housings, the magnifying panel, and the small gauge.
function papiReadout(){const approachAngle=angle();return {approachAngle,white:countWhite(approachAngle)};}
function playBeep(freq=690,dur=.12){if(!audioOn)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.0001,audio.currentTime);g.gain.exponentialRampToValueAtTime(.036,audio.currentTime+.018);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+dur);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+dur+.02)}catch(_){}}
// v8: soft toy-bell "뾰롱♪" generated locally by WebAudio. No music file needed.
function unlockSound(){if(!audioOn)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume()}catch(_){}}
function plingNote(f,when,dur,gain=.034){
 if(!audio||audio.state!=='running')return;
 const o=audio.createOscillator(),second=audio.createOscillator(),volume=audio.createGain();
 o.type='sine';second.type='triangle';o.frequency.setValueAtTime(f,when);second.frequency.setValueAtTime(f*2,when);
 const secondVol=audio.createGain();secondVol.gain.value=.11;
 volume.gain.setValueAtTime(.00001,when);volume.gain.exponentialRampToValueAtTime(gain,when+.012);
 volume.gain.exponentialRampToValueAtTime(.00001,when+dur);
 o.connect(volume);second.connect(secondVol);secondVol.connect(volume);volume.connect(audio.destination);
 o.start(when);second.start(when);o.stop(when+dur+.02);second.stop(when+dur+.02);
}
function playCuteChime(kind='hit'){
 if(!audioOn)return;unlockSound();if(!audio)return;
 const now=audio.currentTime+.012;
 const notes=kind==='streak'?[[988,0,.21],[1175,.11,.20],[1568,.23,.24],[2093,.36,.38]]:[[1047,0,.21],[1319,.115,.25],[1760,.24,.38]];
 for(const [f,offset,dur] of notes)plingNote(f,now+offset,dur,kind==='streak'?.026:.028);
}
function alertNotes(level){
 if(!audioOn)return;
 if(level==='danger') { playBeep(620,.13); setTimeout(()=>playBeep(510,.18),185); }
 else if(level==='go') {playBeep(560,.11);setTimeout(()=>playBeep(710,.12),145);setTimeout(()=>playBeep(840,.16),310);}
 else playBeep(520,.12);
}
function setWarning(level){
 if(warningLevel===level)return;
 warningLevel=level;
 const box=$('warningBanner');box.classList.toggle('visible',level>0);box.classList.toggle('urgent',level===2);
 $('warningLabel').textContent=level===2?'⚠ 지면 접근 주의':'접근 경로 확인';
 $('warningDetail').textContent=level===2?'접근이 위험합니다 · 안전하면 복행하세요':'PAPI 불빛을 직접 확인하세요';
 if(level===2)alertNotes('danger');
 else if(level===1)alertNotes('caution');
}
function beginGoAround(cause='manual'){
 if(state!=='playing')return;
 state='goaround';goaroundClock=0;goaroundStartDist=dist;resetFx();
 goaroundCause=cause;goaroundType=cause==='manual'?'manual':'automatic';
 setControl(0);yaw=0;smoothed=0;buttonControl=0;wind=0;
 releaseYoke(); // release visual controls immediately
 setWarning(0);$('goBtn').disabled=true;$('goBtn').classList.remove('attention');
 $('goaroundBanner').classList.add('visible');
 $('goBannerTitle').textContent=cause==='manual'?'안전 복행!':'자동 안전 복행';
 $('goBannerDesc').textContent=cause==='manual'?'안전한 판단이에요 · 기수를 올려 다시 접근해요':'위험한 접근 감지 · 충돌 없이 안전하게 상승합니다';
 $('modeLabel').textContent='복행 중';
 flash(cause==='manual'?'🌿 안전한 판단! 복행을 시작합니다':'🛟 안전장치 작동 · 복행합니다',1800);
 alertNotes('go');
 sync();
}
function emitParticles(kind){
 if(reducedMotion)return;
 const game=$('game').getBoundingClientRect(),scope=$('papiScope').getBoundingClientRect();
 if(!scope.width||!game.width)return;
 const cx=scope.left-game.left+scope.width*.5,cy=scope.top-game.top+scope.height*.62;
 const layer=$('fxOverlay'),n=kind==='streak'?21:13;
 for(let i=0;i<n;i++){
   const a=(i/n)*Math.PI*2+(kind==='streak'?.16:0),radius=(kind==='streak'?100:57)*(0.6+Math.random()*.7);
   const item=document.createElement('i');item.className='fxParticle '+(i%4===0?'fxStar':'fxDot');
   item.style.left=(cx+(Math.random()-.5)*scope.width*.47)+'px';item.style.top=(cy+(Math.random()-.5)*16)+'px';
   item.style.setProperty('--dx',(Math.cos(a)*radius).toFixed(1)+'px');item.style.setProperty('--dy',(Math.sin(a)*radius*.58).toFixed(1)+'px');
   item.style.setProperty('--delay',(Math.random()*.14).toFixed(2)+'s');
   item.style.setProperty('--tint',['#ffe79a','#a7fff1','#ffc5e6','#ffffff'][i%4]);
   layer.appendChild(item);setTimeout(()=>item.remove(),1600);
 }
 // A few soft racing lines emphasize an earned stable approach, not a crash effect.
 if(kind==='streak')for(let i=0;i<7;i++){
   const line=document.createElement('i');line.className='fxRibbon';line.style.left=(cx+(i-3)*17)+'px';line.style.top=(cy+32)+'px';
   line.style.setProperty('--dx',((i-3)*15)+'px');line.style.setProperty('--delay',(i*.038)+'s');
   layer.appendChild(line);setTimeout(()=>line.remove(),1700);
 }
}
function celebratePerfect(kind){
 if(state!=='playing')return;
 fxClock=kind==='streak'?1.5:1.0;
 $('papiScope').classList.remove('fxBurst');void $('papiScope').offsetWidth;$('papiScope').classList.add('fxBurst');
 emitParticles(kind);
 if(kind==='streak'){
   fxStreakCount++;score=Math.min(1000,score+25);
   $('fxMessage').textContent='✦ 안정 유지 +25';$('fxMessage').classList.add('show');
   playCuteChime('streak');
 }else{
   fxChimeCount++;$('fxMessage').textContent='✦ 뾰롱♪';$('fxMessage').classList.add('show');
   playCuteChime('hit');
 }
 clearTimeout(celebratePerfect.hideTimer);
 celebratePerfect.hideTimer=setTimeout(()=>{$('fxMessage').classList.remove('show');$('papiScope').classList.remove('fxBurst')},kind==='streak'?1550:1100);
}
function updatePerfectFeedback(dt,white){
 fxCooldown=Math.max(0,fxCooldown-dt);fxClock=Math.max(0,fxClock-dt);
 if(white===2){
   imperfectHold=0;perfectHold+=dt;
   if(!entryPlayed&&perfectHold>=.35&&fxCooldown<=0){entryPlayed=true;fxCooldown=2.6;celebratePerfect('hit')}
   if(!streakPlayed&&perfectHold>=2.35){streakPlayed=true;celebratePerfect('streak')}
 }else{
   perfectHold=0;imperfectHold+=dt;
   if(imperfectHold>=.72){entryPlayed=false;streakPlayed=false}
 }
}
function resetFx(){perfectHold=0;imperfectHold=0;entryPlayed=false;streakPlayed=false;fxCooldown=0;fxClock=0;fxChimeCount=0;fxStreakCount=0;
 clearTimeout(celebratePerfect.hideTimer);$('fxOverlay').replaceChildren();$('fxMessage').classList.remove('show');$('papiScope').classList.remove('fxBurst','isPerfect');}
function flash(msg,dur=2000){$('tip').textContent=msg;$('tip').classList.add('show');clearTimeout(hintHandle);hintHandle=setTimeout(()=>$('tip').classList.remove('show'),dur)}
function sync(){const {approachAngle:a,white:n}=papiReadout();for(let i=0;i<4;i++)$('lamp'+i).className='lamp '+(i<n?'white':'red');$('lightCaption').textContent='빛을 관찰';$('lightHint').textContent='등화를 보고 맞혀 보세요';$('lightHint').classList.remove('ok');for(let i=0;i<4;i++)$('scopeLamp'+i).className='scopeBulb '+(i<n?'white':'red');$('papiScope').classList.toggle('isPerfect',n===2&&state==='playing');$('angleText').textContent=a.toFixed(1)+'°';$('altText').textContent=Math.round(alt).toLocaleString()+' ft';$('distText').textContent=dist.toFixed(2)+' NM';$('progressBar').style.width=Math.round(progress()*100)+'%';$('progressText').textContent='진행 '+Math.round(progress()*100)+'%';$('scoreText').textContent=Math.round(C(score,0,1000))+'점';$('modeLabel').textContent=state==='playing'?'접근 중 · 관측 진행':state==='goaround'?'↗ 복행 상승 중':state==='paused'?'일시 정지':state==='ended'?'검사 결과':'시험비행 준비';$('goBtn').disabled=state!=='playing';}
function start(){unlockSound();resetFx();wsPh=0;wsOk=true;shear=0;state='playing';t=0;flightTime=0;perfectTime=0;score=0;dist=START;alt=THRESHOLD+START*FT_NM*Math.tan((3.23)*DEG);wind=0;windPhase=0;buttonControl=0;control=0;smoothed=0;worldLookX=0;worldPitch=0;viewAim=0;worldRoll=0;manualLookX=0;yaw=0;yawSmooth=0;prevWhite=countWhite(angle());cautionHold=0;dangerHold=0;alarmClock=0;goaroundClock=0;goaroundType='';goaroundCause='';warningLevel=0;goaroundStartDist=0;$('warningBanner').classList.remove('visible','urgent');$('goaroundBanner').classList.remove('visible');$('goBtn').classList.remove('attention');$('goBtn').disabled=false;$('resultBadge').hidden=true;yokeDrag=null;$('yokeZone').classList.remove('active');$('yoke').style.transform='translateY(0px)';$('startOverlay').classList.add('hidden');$('endOverlay').classList.add('hidden');$('pauseBtn').textContent='⏸ 일시정지';sync();}
function finish(reason){
 if(state!=='playing' && state!=='goaround')return;
 state='ended';finalReason=reason;setControl(0);buttonControl=0;setWarning(0);
 $('goaroundBanner').classList.remove('visible');$('goBtn').disabled=true;
 const a=angle(),accuracy=flightTime?perfectTime/flightTime:0;
 let finalScore=Math.round(C(score+C(1-Math.abs(a-3)/.48,0,1)*90,0,1000));
 const isGo=reason==='manual' || reason==='automatic';
 if(isGo)finalScore=Math.round(C(score+(reason==='manual'?110:50),0,1000));
 const stars=window.MG&&MG.half?MG.half(finalScore,[200,280,350,470,595,690,785,860,930]):(finalScore>=930?5:finalScore>=785?4:finalScore>=595?3:finalScore>=350?2:1);
 $('resultBadge').hidden=!isGo;
 $('resultBadge').textContent=reason==='manual'?'🛟 안전한 복행 판단 · 안전 배지 획득':'🛟 위험 접근 방지 · 안전 복행 완료';
 $('endIcon').textContent=isGo?'🛟':stars>=4?'🏆':'🛬';
 $('endTitle').textContent=reason==='manual'?'안전한 복행 성공':reason==='automatic'?'안전 복행 완료':'PAPI 3° 접근 완료';
 if(window.MG&&MG.starHTML)$('stars').innerHTML=MG.starHTML(stars);else $('stars').textContent='★'.repeat(stars)+'☆'.repeat(5-stars);
 $('accuracy').textContent=Math.round(accuracy*100)+'%';$('finalScore').textContent=finalScore+'점';
 $('endDescription').textContent=reason==='manual'?'위험을 느껴 직접 복행했습니다. 안전한 선택이에요! 다시 3°로 접근해 보세요.':reason==='automatic'?'고도가 낮아 안전장치가 복행을 실행했습니다. 다음에는 PAPI의 빨간 불빛을 더 일찍 확인해 보세요.':stars>=4?'3° 접근 경로와 2백·2적을 잘 유지했습니다!':'다음에는 조종간을 작게 움직여 2백·2적을 더 오래 유지해 보세요.';
 if(window.MG){if(!isGo&&stars>=3)MG.pass(finalScore,'PAPI 접근 '+finalScore+'점 · 별 '+stars.toFixed(1));else if(isGo)MG.goaround('안전한 판단이었어요! 다음엔 복행 없이 착륙까지 해봐요.');else if(stars>=2)MG.hard('착륙은 했지만 기준(별 3개)보다 거칠었어요. 하드랜딩이에요.','papi');else MG.goaround('이 정도로 흔들리면 내리지 말고 고어라운드가 정답이었어요.')}$('endOverlay').classList.remove('hidden');playBeep(isGo?610:880,.22);sync();
}
function tick(dt){
 dt=Math.min(.055,dt);
 if(state==='goaround'){
   goaroundClock+=dt;const q=C(goaroundClock/4.9,0,1);
   // Continue flying forward; do not reverse time/distance or simulate a crash.
   dist=Math.max(.015,dist-.04*dt);
   alt+=dt*(82+155*C(goaroundClock/3.1,0,1));
   // Pitch-up is smoothed, pushing the runway down and leaving upright clouds.
   const skyPitch=.58*C(q*1.8,0,1);
   worldPitch+=(skyPitch-worldPitch)*C(dt*1.7,0,1);
   viewAim=worldPitch;worldRoll+=(Math.sin(goaroundClock*1.4)*.02-worldRoll)*C(dt*1.5,0,1);
   worldLookX+=(0-worldLookX)*C(dt*.8,0,1);
   if(goaroundClock>=5.1)finish(goaroundType==='manual'?'manual':'automatic');
   sync();return;
 }
 if(state!=='playing')return;t+=dt;flightTime+=dt;dist=Math.max(END,dist-SPEED*dt);if(t>9&&windPhase===0){windPhase=1;wind=1.0*WM();flash('🍃 바람 변화 · 불빛을 계속 관찰하세요',1600)}if(t>21&&windPhase===1){windPhase=2;wind=-1.35*WM();flash('🌬️ 바람이 바뀝니다',1300)}wind*=Math.exp(-.3*dt);
 shear=0;if(WSX){if(t>14&&wsPh===0){wsPh=1;wsT0=t;wsOk=true;flash('⚠ 윈드시어! 잠깐 떠오르다가 훅 가라앉아요 · 조종간을 당길 준비!',2600);try{alertNotes(2)}catch(_){}}
  if(wsPh===1){const u=t-wsT0,k=.85+.15*WM();shear=u<2?28*k:u<6?-44*k:0;const wn=countWhite(angle());if(u>.6&&(wn===0||wn===4))wsOk=false;
   if(u>=6){wsPh=2;if(wsOk){score=Math.min(1000,score+60);flash('✦ 윈드시어 탈출 성공 +60!',1800);try{playCuteChime('streak')}catch(_){}}else flash('윈드시어에 크게 흔들렸어요 · 다음엔 일찍 당겨요',1800)}}}
// The pilot's physical nose/camera follows yoke smoothly and has a limited pitch range.
// One source of truth: altitude and distance drive both the visible runway angle and PAPI.
smoothed+=(control-smoothed)*C(dt*2.0,0,1);
yawSmooth+=(yaw-yawSmooth)*C(dt*2.0,0,1);
const lookTarget=C(smoothed*.22,-.22,.22);
worldPitch+=(lookTarget-worldPitch)*C(dt*1.10,0,1);
viewAim=worldPitch;
worldLookX+=(C(manualLookX+yawSmooth*.16,-.75,.75)-worldLookX)*C(dt*1.05,0,1);
worldRoll+=(yawSmooth*.025-worldRoll)*C(dt*1.65,0,1);
const response=54*(.78+.22*C(dist/.8,0,1));
alt+=(-FT_NM*Math.tan(GLIDE_DEG*DEG)*SPEED + smoothed*response+wind+shear)*dt;
const a=angle(),white=countWhite(a),ideal=C(1-Math.abs(a-3)/.3,0,1);prevWhite=white;updatePerfectFeedback(dt,white);if(white===2){perfectTime+=dt;score+=dt*(24+7*ideal)}else score+=dt*((white===3||white===1)?6:1);// Non-instructional PAPI: warning only after a real persistent danger,
 // not every time the PAPI is not exactly 2 white + 2 red.
 const caution=(dist<2.8 && (a<2.4||a>3.7));
 const danger=(dist<2.25 && a<2.05);
 cautionHold=C(cautionHold+(caution?dt:-dt*1.6),0,20);
 dangerHold=C(dangerHold+(danger?dt:-dt*1.8),0,20);
 alarmClock+=dt;
 setWarning(dangerHold>.70?2:cautionHold>1.75?1:0);
 $('goBtn').classList.toggle('attention',dangerHold>.7);
 if(warningLevel===2 && alarmClock>2.7){alarmClock=0;alertNotes('danger')}
 // The flight MUST go around before ground impact; no collision or explosion state.
 const critical=(dist<1.55 && a<1.55 && dangerHold>1.20) || a<.95 || alt<THRESHOLD+10;
 if(critical){beginGoAround('automatic');return}
 if(dist<=END){if(a>2.70 && a<3.35){finish('complete')}else{beginGoAround('automatic')}return}
 sync();}
function path(points,fill,stroke,line=1){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}}
function ellipse(x,y,rx,ry,color,angle=0){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,Math.max(1,rx),Math.max(1,ry),angle,0,Math.PI*2);ctx.fill()}
function round(x,y,wi,he,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,wi,he,r);ctx.fill()}
function drawCloud(x,y,s){ctx.globalAlpha=.72;ellipse(x,y,26*s,11*s,'#ffffff');ellipse(x-17*s,y+1*s,15*s,9*s,'#fffef7');ellipse(x+14*s,y+1*s,16*s,9*s,'#fdfefe');ellipse(x-2*s,y-7*s,18*s,14*s,'#ffffff');ctx.globalAlpha=1}
function tree(x,y,s,variant){if(x<-35||x>w+35||y<-35||y>h+75)return;const r=s;ctx.fillStyle='#8c7b58';ctx.fillRect(x-r*.1,y-r*.6,r*.2,r*.66);ellipse(x+2,y+.8*r,r*.9,r*.25,'#2a625b28');const palette=[['#3a947a','#6dc18c','#9edc9f'],['#2f8f87','#66b5a3','#c1dc79'],['#539f76','#9ed38a','#b0d87f']][variant%3];ellipse(x-r*.38,y-r*.5,r*.55,r*.66,palette[0]);ellipse(x+r*.4,y-r*.64,r*.6,r*.72,palette[1]);ellipse(x,y-r*1.04,r*.7,r*.83,palette[2]);ellipse(x-r*.15,y-r*1.2,r*.26,r*.34,'#cceba1b5')}
function barn(x,y,s,color='#f5d6bb'){round(x-s*.66,y-s*.63,s*1.32,s*.89,s*.06,color);path([[x-s*.79,y-s*.6],[x,y-s*1.13],[x+s*.79,y-s*.6]],'#d77a71');round(x-s*.15,y-s*.3,s*.3,s*.58,s*.03,'#a67465');round(x+s*.35,y-s*.3,s*.18,s*.2,s*.03,'#fff2db')}
// v9: one CLEAN source scene. Avoid the duplicated lamps/near-runway photo that
// previously filled the entire windshield already at ~0.7 NM (visually a crash).
const STORM=(()=>{const q=new URLSearchParams(location.search);return q.get('wx')==='rain'||+(q.get('lv')||0)===3})();const approachArt=new Image();approachArt.src=(()=>{const q=new URLSearchParams(location.search),se=q.get('season')||'',wx=q.get('wx')||'';const hr=+(q.get('hr')||12);if(wx==='solar')return 'assets/bg_solar.webp';if(hr>=19||hr<5)return 'assets/bg_night.webp';if(hr<7)return 'assets/bg_dawn.webp';if(STORM)return 'assets/bg_storm.webp';if(q.get('wx')==='fog')return 'assets/bg_fog.webp';if(wx==='snow'||se==='winter')return 'assets/bg_winter.webp';if(se==='spring')return 'assets/bg_spring.webp';if(se==='autumn')return 'assets/bg_autumn.webp';return 'assets/source-center-clean.webp'})();
const LAND={w:1672,h:941,runwayX:835,runwayY:692,papiX:741,papiY:690};
const skyCanvas=document.createElement('canvas'),skyCtx=skyCanvas.getContext('2d');
function drawPapiWorld(cx,cy,s,n){
  // Real runway lights are deliberately modest; the cockpit magnifier carries legibility.
  const stride=11.5*s,bodyW=6.3*s,hh=8*s;
  for(let i=0;i<4;i++){
    const x=cx+i*stride,y=cy;
    ctx.save();
    ctx.fillStyle='#536a6f';ctx.fillRect(x-1*s,y+2*s,2*s,hh*.55);
    round(x-bodyW*.58,y-hh*.42,bodyW*1.16,hh*.90,Math.max(.7,1.4*s),'#5d777c');
    const white=i<n,col=white?'#fffbea':'#ff2949';
    ctx.shadowBlur=Math.max(1.2,4*s);ctx.shadowColor=col;
    ellipse(x,y,Math.max(1.35,2.8*s),Math.max(1.35,2.8*s),col);
    ctx.shadowBlur=0;
    ctx.restore();
  }
}
function ease01(v){const q=C(v,0,1);return q*q*(3-2*q)}
function drawForward(){
 const {approachAngle:a,white:n}=papiReadout();
 const land=approachArt;
 const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#67b9f6');sky.addColorStop(1,'#c8e9fa');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 if(!land.complete||!land.naturalWidth)return;
 // Apparent angular size grows progressively with REAL remaining range, never jumps at 1.2 NM.
 const range=Math.max(dist,.085);
 const near=Math.log(START/range);
 const zoom=1.05+.92*near + 1.16*ease01((.45-dist)/.36);
 const s=(w/1672)*zoom;
 // Pitch/altitude/range all affect the visible aiming point.
 // In a pilot view, an elevated nose sends the runway LOWER in the windshield.
 const depression=Math.atan2(Math.max(0,alt-THRESHOLD),Math.max(.025,dist)*FT_NM);
 const visualAngle=C(depression+worldPitch,-.30,.62);
 const horizonY=h*.425 + 1.42*h*worldPitch;
 const aimY=horizonY+Math.tan(depression)*h*.92;
 const aimX=w*.51-worldLookX*w*.32;
 const drawX=aimX-LAND.runwayX*s;
 const drawY=aimY-LAND.runwayY*s;
 // Wide, upright sky: never rotate/mirror clouds or repeat the ground as sky.
 ctx.save();ctx.translate(w*.5,h*.5);ctx.rotate(worldRoll);ctx.translate(-w*.5,-h*.5);
 ctx.drawImage(land,drawX,drawY,land.naturalWidth*s,land.naturalHeight*s);
 // Horizon/sky is a long-distance layer: it must NOT grow at the runway's rate.
 // Maintain sky visible on 3° approach as runway gets nearer, rather than a
 // wall of grass implying ground impact at .76 NM.
 const farS=w/1672*1.06;
 const skyHorizon=C(h*.27+worldPitch*h*2.45,-h*.15,h*1.35);
 const farDrawX=aimX-LAND.runwayX*farS-worldLookX*w*.05;
 const farDrawY=skyHorizon-520*farS;
 if(skyCanvas.width!==Math.round(w)||skyCanvas.height!==Math.round(h)){skyCanvas.width=Math.round(w);skyCanvas.height=Math.round(h);}
 skyCtx.setTransform(1,0,0,1,0,0);
 skyCtx.clearRect(0,0,w,h);
 skyCtx.drawImage(land,farDrawX,farDrawY,land.naturalWidth*farS,land.naturalHeight*farS);
 skyCtx.globalCompositeOperation='destination-in';
 const cut=skyCtx.createLinearGradient(0,Math.max(-30,skyHorizon-h*.055),0,Math.max(1,skyHorizon+h*.025));
 cut.addColorStop(0,'rgba(255,255,255,1)');cut.addColorStop(1,'rgba(255,255,255,0)');
 skyCtx.fillStyle=cut;skyCtx.fillRect(0,0,w,h);
 skyCtx.globalCompositeOperation='source-over';
 ctx.drawImage(skyCanvas,0,0,w,h);
 // Never place mirrored grass or upside-down clouds in the windshield.
 if(drawY>0){const g=ctx.createLinearGradient(0,0,0,Math.max(1,drawY));g.addColorStop(0,'#68b9f8');g.addColorStop(1,'#8fd0f8');ctx.fillStyle=g;ctx.fillRect(0,0,w,drawY);}
 // Draw exactly FOUR dynamic world lamps; the source is PAPI-clean, no duplicates.
 const lx=drawX+LAND.papiX*s,ly=drawY+LAND.papiY*s;
 if(lx>-100&&lx<w+45&&ly>-40&&ly<h*.9)drawPapiWorld(lx,ly,Math.max(.48,s*.85),n);
 ctx.restore();
 const tint=ctx.createLinearGradient(0,0,0,h);tint.addColorStop(0,'#fff8ee12');tint.addColorStop(.75,'#ffffff00');tint.addColorStop(1,'#254f4314');ctx.fillStyle=tint;ctx.fillRect(0,0,w,h);
 // A little transparent aiming-point cue, NOT a command to climb or descend.
}
// Touch the outside view and swipe left/right to look across the extended panorama.
canvas.style.touchAction='none';
canvas.addEventListener('pointerdown',e=>{if(state!=='playing')return;lookDrag={id:e.pointerId,x:e.clientX};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!lookDrag||lookDrag.id!==e.pointerId)return;manualLookX=C(manualLookX+(lookDrag.x-e.clientX)/Math.max(220,w*1.8),-.85,.85);lookDrag.x=e.clientX});
['pointerup','pointercancel','lostpointercapture'].forEach(ev=>canvas.addEventListener(ev,()=>lookDrag=null));
// Public debug inspection hook for visual QA; does not affect game scoring.
window.PAPI_VIEW={setYaw(v){worldLookX=C(v,-1,1)},setPitch(v){viewAim=C(v,-.22,.22);worldPitch=viewAim},setDistance(v){dist=C(v,END,START);alt=THRESHOLD+dist*FT_NM*Math.tan(GLIDE_DEG*DEG);worldPitch=0;sync()},
 setAltitudeFeet(v){alt=C(v,THRESHOLD+2,7000);sync()},
 get(){return {state,worldLookX,worldPitch,worldRoll,dist,altitudeFeet:alt,angle:angle(),whiteLights:countWhite(angle()),progress:progress(),control,yaw,warningLevel,goaroundClock,goaroundType,perfectHold,fxChimeCount,fxStreakCount,score}},goAround(){beginGoAround('manual')}};

function setControl(v){control=C(v,-1,1);$('yokeZone').setAttribute('aria-valuenow',Math.round(control*100));}
function inputForYoke(dx,dy){
  // 135 pixels for full pitch, 145 pixels for full lateral bank input.
  setControl(C(dy/92,-1,1));yaw=C(dx/145,-1,1);
  const ty=C(dy*.28,-25,25),tx=C(dx*.18,-17,17),r=C(dx/150,-1,1)*14;
  $('yoke').style.transform=`translate(${tx}px,${ty}px) rotate(${r}deg)`;
  $('holdNote').textContent='PAPI 네 불빛을 관찰하세요';
}
const yokeZone=$('yokeZone');yokeZone.addEventListener('pointerdown',ev=>{
  if(state!=='playing')return;ev.preventDefault();
  yokeDrag={id:ev.pointerId,x:ev.clientX,y:ev.clientY};
  yokeZone.setPointerCapture(ev.pointerId);yokeZone.classList.add('active');
});
yokeZone.addEventListener('pointermove',ev=>{
  if(!yokeDrag||ev.pointerId!==yokeDrag.id||state!=='playing')return;
  ev.preventDefault();inputForYoke(ev.clientX-yokeDrag.x,ev.clientY-yokeDrag.y);
});
function releaseYoke(ev){if(!yokeDrag)return;
  if(ev&&ev.pointerId!=null&&ev.pointerId!==yokeDrag.id)return;
  yokeDrag=null;yokeZone.classList.remove('active');
  $('yoke').style.transform='translate(0px,0px) rotate(0deg)';
  $('holdNote').textContent='조종간을 부드럽게 움직여 주세요';setControl(0);yaw=0;
}
['pointerup','pointercancel','lostpointercapture'].forEach(e=>yokeZone.addEventListener(e,releaseYoke));
yokeZone.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',ev=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','s','W','S','a','d','A','D'].includes(ev.key)){if(state==='playing'&&!yokeDrag){if(['ArrowUp','ArrowDown','w','s','W','S'].includes(ev.key))setControl(['ArrowUp','w','W'].includes(ev.key)?1:-1);else yaw=['ArrowRight','d','D'].includes(ev.key)?1:-1;}ev.preventDefault()}if((ev.key==='g'||ev.key==='G')&&state==='playing'){beginGoAround('manual');ev.preventDefault()}if(ev.key===' '){if(state==='ready'||state==='ended')start();else togglePause();ev.preventDefault()}});window.addEventListener('keyup',ev=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','s','W','S','a','d','A','D'].includes(ev.key)){if(!yokeDrag){setControl(0);yaw=0;}ev.preventDefault()}});
function togglePause(){if(state==='playing'){state='paused';setControl(0);buttonControl=0;yaw=0;releaseYoke();$('pauseBtn').textContent='▶ 계속';flash('일시 정지',1200)}else if(state==='paused'){state='playing';$('pauseBtn').textContent='⏸ 일시정지'}sync()}
$('goBtn').addEventListener('click',()=>beginGoAround('manual'));$('pauseBtn').addEventListener('click',togglePause);$('startBtn').addEventListener('click',start);
// One-time animated magnifier: users learn the colors before they fly.
document.querySelectorAll('.rule').forEach(b=>b.addEventListener('click',()=>{
 document.querySelectorAll('.rule').forEach(k=>k.classList.toggle('chosen',k===b));
 const n=Number(b.dataset.white);
 document.querySelectorAll('.demoBulb').forEach((lamp,i)=>{lamp.className='demoBulb '+(i<n?'white':'red')});
}));$('restartBtn').addEventListener('click',start);$('againBtn').addEventListener('click',start);$('soundBtn').addEventListener('click',()=>{audioOn=!audioOn;$('soundBtn').textContent=audioOn?'🔔 소리':'🔇 소리';if(audioOn){unlockSound();playCuteChime('hit')}});window.addEventListener('blur',()=>{setControl(0);buttonControl=0;yaw=0;releaseYoke();if(state==='playing')togglePause()});
function frame(now){if(!last)last=now;const dt=(now-last)/1000;last=now;tick(dt);drawForward();if(STORM)stormFx(now);requestAnimationFrame(frame)}function stormFx(now){const W=ctx.canvas.width,H=ctx.canvas.height;ctx.save();ctx.setTransform(1,0,0,1,0,0);const T=now/1000;
 if(!stormFx.d){stormFx.d=[];for(let i=0;i<140;i++)stormFx.d.push([Math.random(),Math.random(),.6+Math.random()*.8])}
 ctx.strokeStyle='rgba(220,235,255,.45)';ctx.lineWidth=Math.max(1,W/900);ctx.beginPath();for(const d of stormFx.d){const y=((d[1]+T*d[2]*1.4)%1)*H,x=((d[0]+T*.08)%1)*W;ctx.moveTo(x,y);ctx.lineTo(x-W*.008,y+H*.05)}ctx.stroke();
 if(!stormFx.n||now>stormFx.n){stormFx.n=now+4000+Math.random()*6000;stormFx.f=now}const k=(now-(stormFx.f||-9e9))/1000;
 if(k<.5){const a=k<.08?.55:k<.16?.1:k<.24?.4:Math.max(0,.4-(k-.24)*1.5);ctx.fillStyle='rgba(235,240,255,'+a+')';ctx.fillRect(0,0,W,H);
  if(k<.3){ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=Math.max(2,W/400);ctx.beginPath();let x=W*(.25+((stormFx.f/1000)%1)*.5),y=0;ctx.moveTo(x,y);while(y<H*.42){x+=(Math.sin(y*.37+stormFx.f)*.5)*W*.03;y+=H*.04;ctx.lineTo(x,y)}ctx.stroke()}}
 ctx.restore()}
requestAnimationFrame(frame);sync();$('startOverlay').classList.remove('hidden');
})();
