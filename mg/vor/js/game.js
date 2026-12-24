(()=>{'use strict';
const $=id=>document.getElementById(id),canvas=$('map'),c=canvas.getContext('2d',{alpha:false});
const plane=new Image();plane.src='assets/aircraft/plane-top.png';
const vorTop=new Image();vorTop.src='assets/nav/vor-top.png';
const forestMap=new Image();forestMap.src=(()=>{const q=new URLSearchParams(location.search),se=q.get('season')||'';const hr=+(q.get('hr')||12),k=q.get('wx')==='solar'?'solar':(q.get('wx')==='rain'||+(q.get('lv')||0)===3)?'storm':(hr>=19||hr<5)?'night':hr<7?'dawn':q.get('wx')==='snow'?'winter':se;return (k==='spring'||k==='autumn'||k==='winter'||k==='night'||k==='storm'||k==='dawn'||k==='solar')?'assets/background/world-map-wide-'+k+'.webp?v=1126b':'assets/background/world-map-wide.webp?v=1126b'})();
const dmeTop=new Image();dmeTop.src='assets/nav/dme-top.png';
const PI=Math.PI,R=PI/180,TAU=PI*2,clamp=(v,l,h)=>Math.max(l,Math.min(v,h)),lerp=(a,b,t)=>a+(b-a)*t;
let W=1000,H=620,ratio=1,last=performance.now(),active=false,paused=false,done=false,sound=true,ac=null,engineOsc=null,engineGain=null,markTime=0,markText='',controlFx=0,gustFx=0;
let keys={left:false,right:false,up:false,down:false},yokeInput=0,cameraZoom=1;const initial=()=>({x:2.5,z:64.0,heading:180,alt:6300,bank:0,clock:0,roll:false,rollClock:0,rollStartZ:-1.85,groundSpeed:0,stopHold:0,v:.77,passing:{},passed:0,gatePoints:0,history:[],landing:false,touchdownError:0,touchdownAltError:0,wind:0,turnWear:0,jerks:0,lastDir:0,scorePreview:0,goAround:false,goClock:0,goReason:"",attempt:1,failedAttempts:0,audioMarks:{},alertVoiceAt:-99,cautionLevel:0,offSectorSec:0,offSectorTotal:0,maxSectorDeviation:0,altRate:0,sectorWarnings:0});let s=initial();
const hash=(x,y)=>{let v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v)};
const VOR={x:0,z:0}, DME_STATION={x:.92,z:-.58};
const SELECTED_RADIAL=0; // Aircraft is north of VOR: R360, inbound on 180 degrees TO.
const SECTOR_HALF_DEG=7*(window.MG&&MG.target||1); // GAME visualization/scoring tolerance, NOT literal VOR beamwidth.
const dme=()=>Math.hypot(s.x-DME_STATION.x,s.z-DME_STATION.z,s.alt/6076.12);
const radial=()=>((Math.atan2(s.x-VOR.x,s.z-VOR.z)/R)%360+360)%360;
const signedRadialDeviation=()=>{let d=((radial()-SELECTED_RADIAL+540)%360)-180;if(window.MG&&MG.st&&MG.st.noise)d+=(1-.025*MG.sense.radio)*(2.2*Math.sin(s.clock*1.7)+1.4*Math.sin(s.clock*4.3));return d};
const SECTOR_MIN_W=.95*(window.MG&&MG.target||1);const sectorHalf=()=>Math.max(SECTOR_HALF_DEG,Math.atan2(SECTOR_MIN_W,Math.max(s.z,.05))/R);
const withinSector=()=>s.z>0&&Math.abs(signedRadialDeviation())<=sectorHalf();
const desiredAlt=()=>Math.max(105,160+s.z*96);
/* 12/25 단계 장치 · 📡 DME 체크포인트 (MG.mx==='dme'): 관제가 'DME ○○에서 고도 ○○ 이하/이상'을 지시. 그 거리를 지날 때 고도를 맞췄으면 ✓, 아니면 −40점. 지도에 다음 지점 고리가 그려짐 */
const DMEC=[{d:40,op:'<',a:4600},{d:24,op:'>',a:2000},{d:12,op:'<',a:1500},{d:6,op:'>',a:550}];
const dmeOn=()=>!!(window.MG&&MG.mx==='dme');
const dmeNext=()=>{if(!dmeOn())return null;if(!s.dc)s.dc=DMEC.map(o=>({...o}));return s.dc.find(o=>!o.done)||null};
const dmeTxt=o=>`DME ${o.d}에서 ${o.a.toLocaleString()}ft ${o.op==='<'?'이하':'이상'}`;
function resize(){const b=canvas.getBoundingClientRect();W=Math.max(10,b.width);H=Math.max(10,b.height);ratio=Math.min(1.6,window.devicePixelRatio||1);const w=Math.round(W*ratio),h=Math.round(H*ratio);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}c.setTransform(ratio,0,0,ratio,0,0)}
function music(freq=640,dur=.26,vol=.015){if(!sound)return;try{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume();const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(freq,ac.currentTime);g.gain.setValueAtTime(0.0001,ac.currentTime);g.gain.exponentialRampToValueAtTime(vol,ac.currentTime+.04);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+dur);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+dur+.02)}catch(e){}}

let noiseBuffer=null;
function ensureSound(){if(!sound)return null;
 try{ac??=new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();return ac}catch(err){return null}
}
function toneFx(freq=550,dur=.2,level=.03,type='sine',delay=0,finalFreq=0){
 const ax=ensureSound();if(!ax)return;const at=ax.currentTime+delay;
 const o=ax.createOscillator(),g=ax.createGain();o.type=type;o.frequency.setValueAtTime(freq,at);
 if(finalFreq)o.frequency.exponentialRampToValueAtTime(Math.max(20,finalFreq),at+dur);
 g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(level,at+.015);
 g.gain.exponentialRampToValueAtTime(.0001,at+Math.max(.03,dur));
 o.connect(g);g.connect(ax.destination);o.start(at);o.stop(at+dur+.03);
}
function burstFx(dur=.5,level=.03,cutoff=1300,delay=0){
 const ax=ensureSound();if(!ax)return;const length=Math.round(ax.sampleRate*.9);
 if(!noiseBuffer){noiseBuffer=ax.createBuffer(1,length,ax.sampleRate);const a=noiseBuffer.getChannelData(0);
 let last=0;for(let i=0;i<length;i++){last=(last*.65)+(Math.random()*2-1)*.35;a[i]=last;}}
 const src=ax.createBufferSource(),filter=ax.createBiquadFilter(),gain=ax.createGain();
 src.buffer=noiseBuffer;src.loop=true;filter.type='lowpass';filter.frequency.value=cutoff;
 const at=ax.currentTime+delay;gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(level,at+.06);
 gain.gain.exponentialRampToValueAtTime(.0001,at+dur);
 src.connect(filter);filter.connect(gain);gain.connect(ax.destination);src.start(at);src.stop(at+dur+.03);
}
function terrainAlert(level){
 if(!sound)return;
 if(level>=2){toneFx(830,.31,.064,'square');toneFx(670,.31,.056,'square',.31);}
 else{toneFx(660,.18,.035,'triangle');toneFx(540,.18,.031,'triangle',.21);}
 try{if(navigator.vibrate)navigator.vibrate(level>=2?[85,60,90]:[40,55,35])}catch(e){}
}
function altitudePip(){toneFx(810,.10,.014,'sine')}
function mechanicalClick(){toneFx(175,.09,.026,'triangle');toneFx(235,.07,.013,'sine',.06)}
function touchdownSound(){
 // Tires chirp, landing-gear compression thump, rolling rumble and reverse-thrust whoosh.
 toneFx(135,.34,.065,'sine',0,45);burstFx(.28,.076,3400,0);
 burstFx(2.1,.053,420,.32);burstFx(4.0,.034,1750,.40);
 toneFx(92,.21,.035,'triangle',.25,65);toneFx(680,.18,.012,'sine',.85);
}
function rolloutStoppedSound(){toneFx(440,.18,.019,'sine');toneFx(660,.32,.026,'sine',.14)}
function speak(message,interrupt=false){if(!sound||!('speechSynthesis' in window))return;
 try{const msg=new SpeechSynthesisUtterance(message);msg.lang='en-US';msg.rate=.97;msg.pitch=.78;msg.volume=.83;
 if(interrupt)window.speechSynthesis.cancel();
 if(window.speechSynthesis.pending&&!interrupt)return;
 window.speechSynthesis.speak(msg);
 }catch(err){}
}
function engineSound(){try{
 if(!sound){if(engineGain)engineGain.gain.setTargetAtTime(.00001,ac.currentTime,.15);return}
 ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume();
 if(!engineOsc){engineOsc=ac.createOscillator();engineGain=ac.createGain();const low=ac.createBiquadFilter();low.type='lowpass';low.frequency.value=170;engineOsc.type='triangle';engineOsc.frequency.value=75;engineGain.gain.value=.00001;engineOsc.connect(low);low.connect(engineGain);engineGain.connect(ac.destination);engineOsc.start()}
 engineGain.gain.setTargetAtTime(active&&!paused&&!done?.009:.00001,ac.currentTime,.18)
 }catch(err){}}
function tapSound(kind='turn'){music(kind==='alt'?535:355,.09,.008);try{if(navigator.vibrate)navigator.vibrate(8)}catch(e){}}
function flash(m){markText=m;markTime=2.3;music(670,.23);setTimeout(()=>music(870,.32,.013),100);try{if(navigator.vibrate)navigator.vibrate([17,30,17])}catch(e){}}
function targetZoomForAltitude(alt){
 // At 6300ft: 1.00x; at 7500ft: ~0.49x; at ground: ~3.7x.
 // Above 6300ft, even a small climb reduces map size noticeably but smoothly.
 if(alt>=6300){const t=clamp((alt-6300)/1200,0,1);return 1-.51*Math.pow(t,.68);}
 const t=clamp((6300-alt)/6300,0,1);return 1+2.7*Math.pow(t,.86);
}
function center(){
 // Camera dolly-zoom anchored on the aircraft: close to ground, real world is ~3.7x larger.
 // A spring keeps the zoom smooth even when holding the descent button.
 const sc=(Math.max(W/103,H*.022))*cameraZoom;
 const screenY=H*(s.roll?.43:.40);
 return{x:W*.53,y:screenY+s.z*sc,sc};
}
function pos(x,z){const a=center();return{x:a.x+x*a.sc,y:a.y-z*a.sc};}
function circle(x,y,r,fill,stroke,lw=1){c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
function poly(pts,fill,stroke,lineW=1){if(pts.length<2)return;c.beginPath();c.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)c.lineTo(pts[i].x,pts[i].y);c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lineW;c.stroke()}}
function mapLine(pts,color,width,dash){if(pts.length<2)return;c.save();c.beginPath();c.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)c.lineTo(pts[i].x,pts[i].y);c.strokeStyle=color;c.lineWidth=width;if(dash)c.setLineDash(dash);c.lineCap='round';c.lineJoin='round';c.stroke();c.restore()}
// Visual map coordinates are deliberately independent of VOR/DME nautical miles.
// This preserves the fixed VOR course geometry while visiting the full six-region illustration.
 const MAP_CITY_START=3901, MAP_AIRPORT_START=4869;
 const MAP_STOPS=[
   [64,110], [45,896], [30,1909],
   [23,3127], [14,4251],
   [7,4939], [0,5159],
   [-1.85,5299], [-5.8,5664]
 ];
 function scenicMapY(z){
   if(z>=MAP_STOPS[0][0])return MAP_STOPS[0][1];
   for(let i=1;i<MAP_STOPS.length;i++){
     const a=MAP_STOPS[i-1],b=MAP_STOPS[i];
     if(z>=b[0]){
       let t=(a[0]-z)/(a[0]-b[0]);
       // smooth knots, no visible jump when reaching a new region
       t=.55*t+.45*t*t*(3-2*t);/* 구간 끝에서 속도 0이 되어 비행기가 멈춘 것처럼 보이던 것 고침 */
       return a[1]+(b[1]-a[1])*t;
     }
   }
   return MAP_STOPS.at(-1)[1];
 }
 function landscape(){
   const bg=c.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#bbdf9e');bg.addColorStop(1,'#d8ecae');c.fillStyle=bg;c.fillRect(0,0,W,H);
   if(!(forestMap.complete&&forestMap.naturalWidth))return;
   // Uniform XY scaling: no squashed trees, houses, or runways.
   const scale=(Math.max(W*1.09,H*2.05)/1086)*cameraZoom;
   const anchorY=scenicMapY(s.z)+360;
   // Source area is pixel-perfect in the center; reflected terrain extends all sides
   // so a climb can reveal a wider world instead of blank vertical margins.
   const worldOriginX=560+1086*.51;
   const approachT=clamp((13-s.z)/13,0,1);
   const x0=W*.53-worldOriginX*scale - W*.275*approachT*approachT*(3-2*approachT);
   const y0=H*(s.roll?.43:.40)-anchorY*scale;
   // Crop to visible pixels to keep the large world performant on mobile browsers.
   const sx=clamp(-x0/scale,0,forestMap.naturalWidth);
   const sy=clamp(-y0/scale,0,forestMap.naturalHeight);
   const ex=clamp((W-x0)/scale,0,forestMap.naturalWidth);
   const ey=clamp((H-y0)/scale,0,forestMap.naturalHeight);
   if(ex<=sx||ey<=sy)return;
   c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
   c.drawImage(forestMap,sx,sy,ex-sx,ey-sy,x0+sx*scale,y0+sy*scale,(ex-sx)*scale,(ey-sy)*scale);
   c.restore();
 }

// Foreground woodland: fixed world positions, NOT a screen overlay. Trees get visibly larger as aircraft descends.
const canopyTrees=[];
for(let group=0;group<34;group++){
  const h=hash(group,7.1), h2=hash(group,11.2);
  const z=0.5+h2*96.0;
  const side=group%2===0?-1:1;
  const x=side*(1.30+2.9*h);
  let count=3+Math.floor(hash(group,8.3)*3);
  for(let j=0;j<count;j++){
    const dx=(hash(group*7+j,3.2)-.5)*.98;
    const dz=(hash(group*3+j,5.2)-.5)*1.18;
    const r=.13+hash(j+group*2,8.5)*.15;
    canopyTrees.push({x:x+dx,z:z+dz,r,hue:hash(j,group),tilt:hash(group+4,j)});
  }
}
function forestCanopy(){
 if(s.alt>4200)return; // Distant woodlands already exist in the background; never draw dotted micro-trees.
 const sc=center().sc;
 // Altitude and camera zoom both influence perceived ground proximity.
 const close=1-clamp(s.alt/5500,0,1),focus=.72+close*.80;
 const colors=[['#91b979','#c8e99a','#83b76f'],['#7db897','#bde7a1','#679d87'],['#a0c36f','#daeba7','#83b65b'],['#6ea68d','#acd7a8','#609c83']];
 for(const tr of canopyTrees){
  if(Math.abs(tr.z-s.z)>19)continue;
  const loc=pos(tr.x,tr.z),r=clamp(tr.r*sc*focus,2,32);
  if(loc.x<-r*3||loc.x>W+r*3||loc.y<-r*3||loc.y>H+r*3)continue;
  const pal=colors[Math.floor(tr.hue*colors.length)];
  // Shadows on meadows help make height increase obvious.
  c.save();c.translate(loc.x,loc.y);
  c.fillStyle='rgba(61,106,76,.21)';c.beginPath();c.ellipse(r*.4,r*.6,r*1.12,r*.43,-.18,0,TAU);c.fill();
  c.fillStyle='#886d53';c.fillRect(-r*.11,-r*.05,r*.22,r*.58);
  c.fillStyle=pal[0];c.beginPath();c.ellipse(0,-r*.32,r*1.0,r*.94,-.1,0,TAU);c.fill();
  c.fillStyle=pal[2];c.beginPath();c.ellipse(-r*.53,-r*.35,r*.53,r*.58,0,0,TAU);c.fill();
  c.fillStyle=pal[1];c.beginPath();c.ellipse(r*.33,-r*.65,r*.60,r*.60,0,0,TAU);c.fill();
  c.fillStyle='#ffffff26';c.beginPath();c.ellipse(-r*.15,-r*.91,r*.29,r*.15,-.2,0,TAU);c.fill();
  c.restore();
 }
}
function treeContact(){
 // Dense forests lie outside the clear central approach corridor.
 // Avoid phantom collisions with tiny decorative tree circles.
 return s.alt<430&&s.z<27&&s.z>0&&Math.abs(s.x)>1.65;
}
function airport(){
 // The 3D runway, terminal and hangars are now painted into the actual map.
 // Only a restrained guidance overlay is drawn to connect touchdown physics to the art.
 if(s.z>7.5)return;
 const p=pos(0,-1.85),p2=pos(0,-5.45);const sc=center().sc;
 c.save();c.globalAlpha=clamp((7.5-s.z)/5,0,.68);
 c.shadowColor='#d5fff5';c.shadowBlur=6;
 mapLine([p,p2],'#eafff4',Math.max(1,sc*.045),[sc*.21,sc*.21]);
 circle(p.x,p.y,clamp(sc*.075,2,7),'#a8ffe778','#f6fff2',1.4);
 c.restore();
}
function radioBase(){
  if(s.z>7.0)return; // Distant approach: the station itself is hidden, selected VOR fan remains visible.
  const sc=center().sc;
  // Both facilities are true 90-degree orthographic top views, matching the map camera.
  const vp=pos(VOR.x,VOR.z),dp=pos(DME_STATION.x,DME_STATION.z);
  const vr=clamp(sc*.85,23,48),dr=clamp(sc*.58,19,34);
  function asset(pic,p,sz,backColor){
    c.save();
    c.shadowColor='rgba(46,64,74,.27)';c.shadowBlur=9;c.shadowOffsetY=5;
    if(pic.complete&&pic.naturalWidth){c.drawImage(pic,p.x-sz/2,p.y-sz/2,sz,sz)}
    else{c.fillStyle=backColor;c.beginPath();c.roundRect(p.x-sz/2,p.y-sz/2,sz,sz,sz*.3);c.fill()}
    c.restore();
  }
  asset(vorTop,vp,vr,'#e3d8f0');asset(dmeTop,dp,dr,'#fff5ea');
  if(vp.x>20&&vp.x<W-20&&vp.y>30&&vp.y<H-30){
    c.save();c.textAlign='center';c.textBaseline='middle';c.font='900 12px Jua, Jua, sans-serif';
    c.fillStyle='#fff9f0df';c.strokeStyle='#d2c5df';c.lineWidth=1;
    c.beginPath();c.roundRect(vp.x-21,vp.y+vr*.49,42,19,9);c.fill();c.stroke();
    c.fillStyle='#755e9b';c.fillText('VOR',vp.x,vp.y+vr*.49+10);
    c.fillStyle='#fff9f0df';c.strokeStyle='#dfb4bd';
    c.beginPath();c.roundRect(dp.x-23,dp.y+dr*.48,46,19,9);c.fill();c.stroke();
    c.fillStyle='#bf6479';c.fillText('DME',dp.x,dp.y+dr*.48+10);
    c.restore();
  }
}
function radioWaves(){
  // Important: VOR radial sector is fixed in WORLD coordinates at R360.
  // Aircraft movement and wind cannot rotate the sector.
  // In reality VOR provides 360 radials; the translucent fan is the selected COURSE tolerance.
  const north=76, tan=Math.tan(SECTOR_HALF_DEG*R), station=pos(VOR.x,VOR.z);
  const farLeft=pos(VOR.x-north*tan,north),farRight=pos(VOR.x+north*tan,north);
  const mid=pos(VOR.x,north);
  c.save();c.beginPath();c.rect(0,0,W,H);c.clip();
  const g=c.createLinearGradient(station.x,station.y,mid.x,mid.y);
  g.addColorStop(0,'rgba(161,105,217,.19)');g.addColorStop(.45,'rgba(182,137,236,.21)');g.addColorStop(1,'rgba(166,116,228,.13)');
  const z0=SECTOR_MIN_W/tan;poly([pos(VOR.x-SECTOR_MIN_W,VOR.z),pos(VOR.x-SECTOR_MIN_W,VOR.z+z0),farLeft,farRight,pos(VOR.x+SECTOR_MIN_W,VOR.z+z0),pos(VOR.x+SECTOR_MIN_W,VOR.z)],g);
  // Slim, glowing fixed boundaries. Airplane is free to fly beyond them.
  for(const [edge,sg] of [[farLeft,-1],[farRight,1]]){const color='#c69bedbb';const zz=SECTOR_MIN_W/tan;
    c.save();c.shadowColor='#d8b3ff';c.shadowBlur=6;
    mapLine([pos(VOR.x+sg*SECTOR_MIN_W,VOR.z),pos(VOR.x+sg*SECTOR_MIN_W,VOR.z+zz),edge],color,1.55);c.restore();
  }
  // The selected VOR radial / inbound course center line does not move with the airplane.
  c.save();c.shadowColor='#fff5d0';c.shadowBlur=9;
  mapLine([station,mid],'#eaf8e3ca',3);c.restore();
  mapLine([station,mid],'#fffdf1da',1.2,[9,9]);
  // DME connects the airplane center to the actual DME facility, never to the VOR.
  const P=pos(s.x,s.z),D=pos(DME_STATION.x,DME_STATION.z);
  const distPx=Math.hypot(P.x-D.x,P.y-D.y);
  if(distPx>6){
    c.save();c.shadowColor='#6af8f3';c.shadowBlur=6;c.lineCap='round';
    c.strokeStyle='rgba(102,245,240,.22)';c.lineWidth=2.4;
    c.beginPath();c.moveTo(P.x,P.y);c.lineTo(D.x,D.y);c.stroke();
    c.shadowBlur=3;c.strokeStyle='#f3fffde9';c.lineWidth=.9;
    c.beginPath();c.moveTo(P.x,P.y);c.lineTo(D.x,D.y);c.stroke();c.restore();
    // Distance label follows the line but stays in the playable center, away from the side panels.
    let alpha=Math.min(.58,Math.max(.25,120/distPx));
    let lx=P.x+(D.x-P.x)*alpha,ly=P.y+(D.y-P.y)*alpha;
    lx=clamp(lx,W*.35,W*.68);ly=clamp(ly,H*.20,H*.71);
    c.save();c.font='900 12px Jua, Jua, sans-serif';c.textAlign='center';c.textBaseline='middle';
    const text='↗ '+dme().toFixed(1)+' NM',w=c.measureText(text).width+16;
    c.fillStyle='#183d52d9';c.strokeStyle='#93fbf1c2';c.lineWidth=1;
    c.beginPath();c.roundRect(lx-w*.5,ly-11,w,22,9);c.fill();c.stroke();
    c.fillStyle='#f0fffd';c.fillText(text,lx,ly);c.restore();
  }
  c.restore();
}
function aircraft(){
 const p=pos(s.x,s.z),near=Math.abs(s.x)<.75;
 let t=clamp(Math.abs(s.alt-desiredAlt())/600,0,1);
 circle(p.x,p.y,clamp(H*.032,14,19),near&&t<.5?'#b5fff042':'#ffeab33e',near?'#ecfff6':'#fbe5b7',2);
 const low=1-clamp(s.alt/4500,0,1);const shadow=clamp(H*.020+H*.022*low,10,30);
 c.save();c.fillStyle=`rgba(38,79,55,${.035+.18*low})`;c.beginPath();c.ellipse(p.x+shadow*.58,p.y+shadow*.7,shadow*.65,shadow*.24,0,0,TAU);c.fill();c.restore();
 c.save();c.translate(p.x+Math.sin(s.clock*2.4)*Math.abs(s.wind)*12,p.y);c.rotate((s.heading+s.bank*.13)*R);
 c.shadowColor='#26364d70';c.shadowBlur=8;c.shadowOffsetY=3;
 let size=clamp(H*.115,43,66);
 // Uncropped pastel aircraft sprite, centered at its natural aspect ratio.
 if(plane.complete&&plane.naturalWidth){
  const pw=size,ph=size*(plane.naturalHeight/plane.naturalWidth);
  c.drawImage(plane,-pw*.5,-ph*.5,pw,ph);
 }else{
  c.fillStyle='#f6e7f4';c.beginPath();c.moveTo(0,-size*.45);c.lineTo(-size*.4,size*.12);c.lineTo(-size*.11,size*.10);c.lineTo(0,size*.45);c.lineTo(size*.11,size*.10);c.lineTo(size*.4,size*.12);c.closePath();c.fill();
 }
 c.restore();
 c.font='900 12px Jua, Jua, sans-serif';c.textAlign='center';c.fillStyle='#284a60';
 if(s.z>0&&Math.abs(signedRadialDeviation())>sectorHalf()){const dir=s.x>0?'← 항로로':'항로로 →';c.fillText(dir,p.x,p.y-43)}
 if(Math.abs(s.alt-desiredAlt())>320){const label=s.alt>desiredAlt()?'▼ 조금 하강':'▲ 조금 상승';c.fillStyle='#8e4f44';c.fillText(label,p.x,p.y+49)}
}
function windEffects(){
 if(!active||done||s.roll)return;
 const p=pos(s.x,s.z),f=clamp(Math.abs(s.wind)/.082,0,1);
 c.save();c.lineCap='round';
 for(let k=0;k<6;k++){
  let t=((s.clock*.30+k*.21)%1),xx=p.x-112+(k%3)*32+Math.sin(k*5.2)*13,yy=p.y-90+((k*41)%150);
  c.strokeStyle=`rgba(253,255,245,${(0.07+f*.19)*(1-t)})`;c.lineWidth=1.8+f*1.2;
  c.beginPath();c.moveTo(xx+t*32,yy);c.quadraticCurveTo(xx+20+t*35,yy-5,xx+38+t*44,yy-9);c.stroke();
 }
 if(controlFx>0){const a=clamp(controlFx/.23,0,1);c.beginPath();c.arc(p.x,p.y,32+(1-a)*19,0,TAU);c.lineWidth=2.5*a;c.strokeStyle=`rgba(255,247,202,${a*.75})`;c.stroke()}
 c.restore();
}
function dmeRing(){const cp=dmeNext();if(!cp)return;const a=center(),D=pos(DME_STATION.x,DME_STATION.z),r=cp.d*a.sc;if(r>Math.max(W,H)*3)return;c.save();c.setLineDash([10,8]);c.lineWidth=3;c.strokeStyle='rgba(191,100,121,.75)';c.beginPath();c.arc(D.x,D.y,r,0,TAU);c.stroke();c.setLineDash([]);const p=pos(DME_STATION.x,DME_STATION.z+cp.d);c.font='900 13px Jua, sans-serif';c.textAlign='center';const t=`DME ${cp.d} · ${cp.op==='<'?'≤':'≥'}${cp.a.toLocaleString()}ft`;const w=c.measureText(t).width+14;c.fillStyle='rgba(255,245,234,.92)';c.beginPath();c.roundRect(p.x-w/2,p.y-12,w,22,9);c.fill();c.fillStyle='#a54a63';c.fillText(t,p.x,p.y+4);c.restore()}
function draw(){const b=center();landscape();airport();radioWaves();radioBase();dmeRing();windEffects();aircraft();if(markTime>0){const alpha=clamp(markTime/2,0,1);c.fillStyle=`rgba(41,70,85,${.77*alpha})`;c.beginPath();c.roundRect(W*.35,H*.17,W*.30,34,10);c.fill();c.fillStyle='#fffbe7';c.font='900 15px Jua, Jua, sans-serif';c.textAlign='center';c.fillText(markText,W*.5,H*.17+22)}
 const vignette=c.createLinearGradient(0,0,0,H);vignette.addColorStop(0,'#2b597020');vignette.addColorStop(1,'#2b5c7008');c.fillStyle=vignette;c.fillRect(0,0,W,H);
}
function evaluate(){
 const data=s.history.length?s.history:[[Math.abs(signedRadialDeviation()),Math.abs(s.alt-desiredAlt())]];
 const lateral=data.reduce((n,r)=>n+Math.pow(clamp(1-r[0]/SECTOR_HALF_DEG,0,1),1.25),0)/data.length;
 const vertical=data.reduce((n,r)=>n+clamp(1-r[1]/850,0,1),0)/data.length;
 const track=Math.round(400*lateral),altitude=Math.round(200*vertical);
 const gates=Math.round(clamp(s.gatePoints,0,200));
 const landing=s.landing?Math.round(120*clamp(1-s.touchdownError/.43,0,1)*clamp(1-s.touchdownAltError/550,0,1)):0;
 const stability=Math.round(clamp(80-s.jerks*4.8-s.turnWear*1.15,0,80));
 const penalty=Math.min(420,s.failedAttempts*70+Math.round(s.offSectorTotal*10)+(s.dmeMiss||0)*40);let total=Math.max(0,track+altitude+gates+landing+stability-penalty);
 if(!s.landing)total=Math.min(total,720);
 let stars=window.MG&&MG.half?MG.half(total,[450,540,620,700,775,840,900,940,975]):(total>=975?5:total>=900?4:total>=775?3:total>=620?2:1);if(stars>=5&&s.failedAttempts>0)stars=4.5;
 return{track,altitude,gates,landing,stability,penalty,total,stars};
}
function score(){const r=evaluate();const titles=['새싹 조종사','성장하는 조종사','안정적인 조종사','능숙한 조종사','하늘길 마스터'];
 $('title').textContent=s.landing?'🛬 안전하게 도착했습니다!':'✈ 항법 비행 종료';
 $('description').innerHTML=`<div class="result-points">${r.total}<small> / 1,000점</small></div><div class="result-stars">${window.MG&&MG.starHTML?MG.starHTML(r.stars):'★'.repeat(r.stars)}</div><b>${titles[Math.max(0,Math.ceil(r.stars)-1)]}</b><div class="score-grid"><span>🧭 항로 정확도</span><strong>${r.track} / 400</strong><span>📏 고도 유지</span><strong>${r.altitude} / 200</strong><span>📡 VOR/DME 지점</span><strong>${r.gates} / 200</strong><span>🛬 착륙 정밀도</span><strong>${r.landing} / 120</strong><span>🍃 조종 안정성</span><strong>${r.stability} / 80</strong>${dmeOn()?`<span>📡 DME 체크포인트</span><strong>${(s.dc||[]).filter(o=>o.ok).length} / ${DMEC.length}</strong>`:''}<span>⚠ 항로 이탈 ${s.offSectorTotal.toFixed(1)}초 · 복행 ${s.failedAttempts}회${s.dmeMiss?` · DME 놓침 ${s.dmeMiss}`:''}</span><strong>−${r.penalty}점</strong></div><div class="grade-tip">별 5개: 975점 이상·복행 0회 / 별 4개: 900점 이상<br>최대 VOR 편차 ${s.maxSectorDeviation.toFixed(1)}° · 횡풍과 고도 이탈 점수 반영</div><div class="finish-note">${s.landing?'활주로에서 완전히 정지했습니다.':'활주로 중앙에 맞춰 다시 도전해 보세요.'}</div>`;
 if(window.MG){if(s.landing&&r.stars>=2)MG.pass(r.total,'VOR/DME 비행 '+r.total+'점 · 별 '+r.stars.toFixed(1));else if(s.landing&&r.stars>=1)MG.hard('착륙은 했지만 기준(별 2개)보다 거칠었어요. 하드랜딩이에요.','vor');else MG.goaround(s.landing?'이 정도로 흔들리면 내리지 말고 고어라운드가 정답이었어요.':'공항까지 안정적으로 오지 못했어요.')}$('go').textContent='↻ 다시 비행하기';$('popup').hidden=false;active=false;done=true;engineSound();music(720,.55,.025)
}


// Hazard cues combine lateral deviation, descent, and proximity to modeled canopy trees.
// Visual scenery is decorative; this is an arcade terrain-risk model, not a certified GPWS.
let lastTerrainAudioAt=-99;
function closestCanopyDist(){let nearest=99;for(const t of canopyTrees){const dx=s.x-t.x,dz=s.z-t.z;const d=Math.hypot(dx,dz)-t.r*.9;if(d<nearest)nearest=d;}return nearest;}
function hazardLevel(){
 if(s.roll||s.goAround||s.z>23)return 0;
 const x=Math.abs(s.x),nearTree=closestCanopyDist();
 if((s.alt<690&&(x>1.20||nearTree<.42))||(s.z<4&&s.alt<900&&x>1.05))return 2;
 if((s.alt<1750&&(x>1.55||nearTree<.72))||(s.z<10&&x>2.1))return 1;
 return 0;
}
function updateThreatSounds(){
 const level=hazardLevel();s.cautionLevel=level;
 const banner=$('hazardBanner');banner.classList.toggle('active',level>0);banner.classList.toggle('critical',level===2);
 $('hazardText').textContent=level===2?'⚠ TERRAIN · PULL UP':level===1?'⚠ 지형 접근 주의':'';
 if(level>0&&s.clock-lastTerrainAudioAt>(level===2?1.12:2.15)){
   lastTerrainAudioAt=s.clock;
   terrainAlert(level);
   if(level===2&&(!s.alertVoiceAt||s.clock-s.alertVoiceAt>5.0)){
     speak('Terrain. Pull up!',true);s.alertVoiceAt=s.clock;
   }
 }
}
// Callouts resemble common cockpit height announcements. Actual voices depend on browser support.
function heightCallouts(prevAlt){
 if(s.roll||s.goAround||done)return;
 if(!s.audioMarks)s.audioMarks={};
 for(const [threshold,phrase] of [[2500,'Two thousand five hundred'],[1000,'One thousand'],[500,'Five hundred'],[200,'Two hundred'],[100,'One hundred'],[50,'Fifty'],[30,'Thirty'],[20,'Twenty'],[10,'Ten']]){
  if(prevAlt>threshold&&s.alt<=threshold&&!s.audioMarks[threshold]){
    s.audioMarks[threshold]=true;
    speak(phrase,false);altitudePip();
    const hint=$('soundHint');hint.textContent='🔊 '+phrase;hint.classList.add('show');
    clearTimeout(window.__soundHintTimer);window.__soundHintTimer=setTimeout(()=>hint.classList.remove('show'),1050);
  }
 }
 if(s.z<12&&!s.audioMarks.flap1){s.audioMarks.flap1=true;mechanicalClick();}
 if(s.z<5&&!s.audioMarks.flap2){s.audioMarks.flap2=true;mechanicalClick();}
}
function goAround(reason){
 if(s.goAround||s.roll||done)return;
 s.goAround=true;s.goClock=0;s.goReason=reason;
 s.failedAttempts++;
 for(const k in keys)keys[k]=false;
 $('goHead').textContent='↗ 복행!';
 $('goSub').textContent=reason+' · 고도를 회복한 뒤 자동으로 재도전합니다';
 $('goBanner').classList.add('active');
 markTime=0;$('hazardBanner').classList.remove('active');terrainAlert(2);speak('Go around',true);
 music(375,.24,.02);setTimeout(()=>music(490,.30,.018),120);
 try{if(navigator.vibrate)navigator.vibrate([25,35,30])}catch(e){}
}
function update(dt){if(!active||paused||done)return;
 // v18: Two-way altitude-based optical scale. In v17 altitudes >=6300ft were
 // clamped to a constant 1.0, so climbing could never zoom the map OUT.
 const zoomTarget=targetZoomForAltitude(s.alt);
 cameraZoom=lerp(cameraZoom,zoomTarget,1-Math.exp(-dt*3.4));
 s.clock+=dt;markTime=Math.max(0,markTime-dt);controlFx=Math.max(0,controlFx-dt);gustFx=Math.max(0,gustFx-dt);
  if(s.goAround){
    s.goClock+=dt;s.alt=clamp(s.alt+420*dt,0,6200);
    s.bank=lerp(s.bank,0,clamp(dt*1.5,0,1));
    s.heading=lerp(s.heading,180,clamp(dt*.6,0,1));
    s.x=lerp(s.x,0,clamp(dt*.18,0,1));s.z+=.60*dt;
    if(s.goClock>=4.4){
      const tries=s.attempt+1,failed=s.failedAttempts;
      s=initial();s.attempt=tries;s.failedAttempts=failed;
      $('goBanner').classList.remove('active');
      flash('✈ 재접근 '+tries+'회차!');
    }
    setHUD();return;
  }
  if(s.roll){
    const STOP_TIME=9.5,START_SPEED=.42;
    s.rollClock=Math.min(STOP_TIME,s.rollClock+dt);
    const t=s.rollClock/STOP_TIME;
    s.groundSpeed=START_SPEED*(1-t);
    // Integral of a linearly decreasing speed. Exactly zero displacement after STOP_TIME.
    s.z=s.rollStartZ-START_SPEED*STOP_TIME*(t-.5*t*t);
    s.x=clamp(s.x,-.22,.22);s.heading=180;s.alt=0;
    if(s.rollClock>=STOP_TIME){
      s.groundSpeed=0;
      if(s.stopHold===0){rolloutStoppedSound();flash('✅ 항공기 완전 정지!');}
      s.stopHold+=dt;
      setHUD();
      if(s.stopHold>=1.65){score();return}
      return;
    }
    setHUD();return;
  }
 const prevAlt=s.alt;const dir=Math.abs(yokeInput)>.025?yokeInput:((keys.right?1:0)-(keys.left?1:0));if(dir!==s.lastDir){if(s.lastDir!==0)s.jerks++;s.lastDir=dir;controlFx=.23;}s.bank=lerp(s.bank,dir*27,clamp(dt*7.0,0,1));s.turnWear+=Math.abs(s.bank)/24*dt;const fin=s.z<3.2;/* 자동 착륙 (새맵 v232): 최종 접근(3 NM 안)에 항로 안으로 들어오면 비행기가 알아서 활주로 중심선·180°·강하선에 맞춰 내림. 조작 무시 */if(fin&&!s.auto&&s.offSectorSec<1.5&&s.z>-1.5){s.auto={x0:s.x,z0:s.z};flash('🛬 자동 착륙! 이제 비행기가 알아서 내려요');speak('Autoland',false)}if(s.auto){s.bank=lerp(s.bank,0,clamp(dt*4,0,1));s.heading=lerp(s.heading,180,clamp(dt*2.5,0,1));}else{if(Math.abs(dir)>.025){s.heading+=dt*dir*50;}}s.heading=clamp(s.heading,118,242);// No vertical autopilot: the player must manually manage altitude.
  // Neutral = slight natural descent, up/down = deliberate climb/descent.
  const requestedRate=keys.up?235:keys.down?-250:-20;
  s.altRate=lerp(s.altRate,requestedRate,clamp(dt*3.8,0,1));
  s.alt+=s.altRate*dt;
 const gust=(.039*Math.sin(s.clock*.45+.5)+.022*Math.sin(s.clock*.16+1.5)+.016*Math.sin(s.clock*.96))*(window.MG?(MG.gust*(MG.st?MG.st.g:1)):1);s.wind=lerp(s.wind,s.auto?0:gust+((window.MG&&MG.st&&MG.st.xw)||0),clamp(dt*2,0,1));s.x+=Math.sin(s.heading*R)*s.v*dt+s.wind*dt;s.z+=Math.cos(s.heading*R)*s.v*clamp(1/Math.max(cameraZoom,.3),1,1.45)*dt;
 const target=desiredAlt();s.alt=clamp(s.alt,0,7500);if(s.auto){const k=clamp((s.z+1.85)/Math.max(.1,s.auto.z0+1.85),0,1);s.x=s.auto.x0*k;s.alt=lerp(s.alt,target,clamp(dt*2.2,0,1));s.altRate=0;s.offSectorSec=0}
 // Track VOR angular deviation and penalize / eventually reset sustained off-course flight.
 const off=s.z>0&&!withinSector();
 const absDev=Math.abs(signedRadialDeviation());
 if(s.z>0){s.maxSectorDeviation=Math.max(s.maxSectorDeviation,absDev);
   s.offSectorSec=off?s.offSectorSec+dt:Math.max(0,s.offSectorSec-dt*2.2);
   if(off)s.offSectorTotal+=dt;
   if(off&&Math.floor(s.offSectorSec) > s.sectorWarnings){s.sectorWarnings=Math.floor(s.offSectorSec);toneFx(570,.12,.016,'triangle');}
   if(s.offSectorSec>=7.5){goAround('VOR 목표 방위에서 장시간 이탈했습니다');setHUD();return;}
 }
 if(s.z<25&&s.z>-1.85){s.history.push([Math.abs(signedRadialDeviation())*SECTOR_HALF_DEG/sectorHalf(),Math.abs(s.alt-target)]);if(s.history.length>2400)s.history.shift();}
 for(const gate of [20,12,6,3]){if(dme()<=gate&&!s.passing[gate]){s.passing[gate]=true;const ok=withinSector()&&Math.abs(s.alt-target)<550;if(ok)s.passed++;const precise=Math.abs(signedRadialDeviation())<1.2&&Math.abs(s.alt-target)<160;const good=Math.abs(signedRadialDeviation())<3.2&&Math.abs(s.alt-target)<350;const add=!ok?0:precise?50:good?38:24;s.gatePoints+=add;flash(add?`✧ ${gate} NM 게이트 +${add}점!`:`${gate} NM 통과 · 정확도 미달`)}}
 {const cp=dmeNext();if(cp&&s.clock<.6&&!s.dmeHi){s.dmeHi=1;flash('📡 관제: '+dmeTxt(cp))}if(cp&&dme()<=cp.d){cp.done=1;const ok=cp.op==='<'?s.alt<=cp.a+60:s.alt>=cp.a-60;cp.ok=ok;if(!ok)s.dmeMiss=(s.dmeMiss||0)+1;flash(ok?`✓ DME ${cp.d} 체크포인트 통과!`:`✗ DME ${cp.d} 고도 미달 −40`);ok?music(880,.25,.02):toneFx(300,.25,.02,'triangle');const nx=dmeNext();if(nx)setTimeout(()=>flash('📡 다음: '+dmeTxt(nx)),2400)}}
 heightCallouts(prevAlt);updateThreatSounds();if(treeContact()){goAround("나무 위로 너무 낮게 접근했어요");setHUD();return;}
 if(s.z<=-1.85){s.touchdownError=Math.abs(s.x);s.touchdownAltError=Math.abs(s.alt-target);s.landing=s.touchdownError<.31&&s.touchdownAltError<105&&s.alt<185&&Math.abs(s.heading-180)<14&&s.offSectorSec<1.5;if(s.landing){s.roll=true;s.rollClock=0;s.stopHold=0;s.rollStartZ=-1.85;s.groundSpeed=.42;s.z=-1.85;s.heading=180;s.alt=0;touchdownSound();speak('Touchdown',false);flash('🛬 활주로 접지! 점점 느려집니다')}else{goAround('활주로를 벗어나 나무 위로 접근했어요');setHUD();return}}
 setHUD()}
function setHUD(){
 const zDisplay=targetZoomForAltitude(s.alt);
 const zLabel=$('zoomReadout');
 if(zLabel){zLabel.textContent=`지도 ${cameraZoom.toFixed(2)}×`;
 zLabel.setAttribute('aria-label',`현재 지도 배율 ${cameraZoom.toFixed(2)}배. 상승하면 축소, 하강하면 확대`);}
 const d=dme(),dev=Math.abs(s.x),ad=s.alt-desiredAlt();
 const signed=signedRadialDeviation(),deg=Math.abs(signed),off=s.z>0&&deg>sectorHalf();
 $('radial').textContent=`${String(Math.round(radial())%360).padStart(3,'0')}°`;
 $('dme').textContent=d.toFixed(1);
 $('alt').textContent=String(Math.round(s.alt/10)*10).replace(/\B(?=(\d{3})+(?!\d))/g,',');
 const time=Math.floor(s.clock);$('clock').textContent=`${String(Math.floor(time/60)).padStart(2,'0')}:${String(time%60).padStart(2,'0')}`;
 $('phase').textContent=s.goAround?'↗ 복행 · 고도 회복':s.roll?(s.groundSpeed>0?'🛬 활주로 감속 '+Math.round(s.groundSpeed/.42*100)+'%':'✅ 완전 정지 · 0%') :s.z>20?'⛰️ 원거리 VOR 진입':s.z>8?'🧭 선택 방위 추적':s.z>3?'📡 VOR 접근':'🛬 최종 접근';
 const cdi=$('vorCdi');
 cdi.textContent=s.z>0?`R360 · 180° TO · ${signed>0?'우':signed<0?'좌':'중앙'}측 편차 ${deg.toFixed(1)}° / 허용 ±${sectorHalf().toFixed(0)}°${off?' ⚠':''}`:'VOR 통과 · 활주로 정렬';
 cdi.classList.toggle('off',off);
 $('navHint').classList.toggle('danger',off);
 $('navHint').textContent=s.goAround?'✈ 복행 · 새로운 접근을 준비합니다':s.roll?'✅ 활주로 감속 중':off?`⚠ 부채꼴 밖! ${s.x>0?'왼쪽':'오른쪽'}으로 수정 (${s.offSectorSec.toFixed(1)}/7.5초)`:
    ad>450?'▼ 목표 강하선보다 높아요':ad< -350?'▲ 너무 낮아요 · 상승하세요':deg>2.5?`↶↷ VOR 중심선으로 조정 (${deg.toFixed(1)}°)`:'✓ 고정 VOR 방위 안에 있습니다';
 {const cp=dmeNext();if(cp&&!s.goAround&&!s.roll&&!off){const ok=cp.op==='<'?s.alt<=cp.a:s.alt>=cp.a;$('navHint').textContent=`📡 ${dmeTxt(cp)} · 지금 ${d.toFixed(1)} NM ${ok?'✓':cp.op==='<'?'▼ 내려요':'▲ 올려요'}`}}
 $('msg').textContent=s.goAround?`↗ 복행 중 · ${Math.ceil(Math.max(0,4.4-s.goClock))}초 후 재접근`:s.roll?(s.groundSpeed>0?`🛬 감속 중 · 속도 ${Math.round(100*s.groundSpeed/.42)}% → 0%`:'✅ 활주로 완전 정지'):
   off?`⚠ VOR 항로 이탈! ${s.x>0?'◀ 왼쪽으로 선회':'오른쪽으로 선회 ▶'}`:ad>450?'▼ 하강 조작으로 목표 고도 따라가기':ad< -350?'▲ 상승 조작으로 고도 회복':'✦ 항로 유지 중 · 횡풍 주의';
 updateAltimeter();const wkt=Math.round(Math.abs(s.wind)*270);
 $('windLabel').textContent=s.roll?'🍃 착륙 완료':(s.wind>=0?`🍃 횡풍 → ${wkt} kt`:`🍃 횡풍 ← ${wkt} kt`);
 $('windLabel').classList.toggle('gust',!s.roll&&Math.abs(s.wind)>.05);
 $('precision').textContent=`VOR ${Math.max(0,Math.round(100*(1-deg/(sectorHalf()*1.6))))}점`;
 $('attemptLabel').textContent=`${s.attempt}회차`;
}
function updateAltimeter(){
 const alt=clamp(s.alt,0,8000),tgt=clamp(desiredAlt(),0,8000);
 const planeY=107-alt/8000*84,targetY=107-tgt/8000*84;
 $('altPlaneLayer').setAttribute('transform',`translate(0 ${planeY.toFixed(2)})`);
 $('heightLine').setAttribute('y1',planeY.toFixed(2));
 $('heightLine').setAttribute('y2','110');
 $('targetHeightLine').setAttribute('y1',targetY.toFixed(2));
 $('targetHeightLine').setAttribute('y2',targetY.toFixed(2));
 $('altitudeReadout').textContent=`${Math.round(s.alt).toLocaleString('en-US')} ft`;
 $('targetAltValue').textContent=`${Math.round(desiredAlt()).toLocaleString('en-US')} ft`;
 const gap=Math.round(s.alt-desiredAlt());
 $('altState').textContent=s.goAround?'↗ 복행 중':s.roll?(s.groundSpeed>0?'🛬 착륙 감속':'✅ 정지 완료'):
  gap>220?`▼ ${gap.toLocaleString('en-US')} ft 하강`:
  gap< -220?`▲ ${Math.abs(gap).toLocaleString('en-US')} ft 상승`:'✓ 목표 고도 근접';
 $('altState').classList.toggle('alt-warn',!s.roll&&!s.goAround&&Math.abs(gap)>220);
}
function bind(id,field){const el=$(id);function down(e){e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch(ex){}keys[field]=true;el.classList.add('on');controlFx=.23;tapSound(field==='up'||field==='down'?'alt':'turn')}function up(e){keys[field]=false;el.classList.remove('on')}el.addEventListener('pointerdown',down);['pointerup','pointercancel','lostpointercapture'].forEach(evt=>el.addEventListener(evt,up));}
for(let x of ['left','right','up','down'])bind(x,x);
// 조종간은 기존 선회 키 상태(keys.left/right)에 직접 연결되어 게임 물리 로직을 유지합니다.
(()=>{const zone=$('yokeZone'),wheel=$('yokeAssembly'),caption=$('yokeCaption');let activePointer=null,startX=0,angle=0;
function setAngle(v){angle=Math.max(-32,Math.min(32,v));yokeInput=Math.max(-1,Math.min(1,angle/32));wheel.style.transform=`rotate(${angle}deg)`;wheel.style.transition=activePointer===null?'transform .18s ease-out':'none';keys.left=angle< -5;keys.right=angle>5;if(keys.left||keys.right)controlFx=.19;zone.setAttribute('aria-valuenow',String(Math.round(angle)));caption.textContent=keys.left?'↶ 좌선회 중':keys.right?'우선회 중 ↷':'조금만 움직여도 빠르게 선회';}
zone.addEventListener('pointerdown',e=>{if(activePointer!==null)return;e.preventDefault();activePointer=e.pointerId;startX=e.clientX;zone.setPointerCapture(e.pointerId);
 const rect=zone.getBoundingClientRect();let rel=(e.clientX-(rect.left+rect.width/2))/(rect.width/2);setAngle(rel*66);tapSound('turn');});
zone.addEventListener('pointermove',e=>{if(e.pointerId!==activePointer)return;e.preventDefault();const rect=zone.getBoundingClientRect();const rel=(e.clientX-(rect.left+rect.width/2))/(rect.width/2);setAngle(rel*80);});
function release(e){if(e.pointerId!==activePointer)return;activePointer=null;setAngle(0);}
['pointerup','pointercancel','lostpointercapture'].forEach(type=>zone.addEventListener(type,release));
zone.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setAngle(e.key==='ArrowLeft'?-28:28)}});
zone.addEventListener('keyup',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight')setAngle(0)});
window.addEventListener('blur',()=>{activePointer=null;setAngle(0)});
})();
window.addEventListener('blur',()=>{for(let k in keys)keys[k]=false;document.querySelectorAll('.drive').forEach(el=>el.classList.remove('on'))});
function start(){cameraZoom=1;yokeInput=0;const wheel=$('yokeAssembly');wheel.style.transform='rotate(0deg)';s=initial();active=true;done=false;paused=false;markTime=0;markText='';controlFx=0;for(let k in keys)keys[k]=false;$('goBanner').classList.remove('active');$('hazardBanner').classList.remove('active');$('popup').hidden=true;$('pause').textContent='⏸ 정지';lastTerrainAudioAt=-99;ensureSound();engineSound();setHUD()};$('go').onclick=start;$('reset').onclick=start;$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'▶ 계속':'⏸ 정지';last=performance.now();engineSound()};$('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'🔊 소리 끄기':'🔈 소리';engineSound();if(sound){ensureSound();music(620,.23)}else if('speechSynthesis' in window)window.speechSynthesis.cancel()};
function frame(now){let dt=clamp((now-last)/1000,0,.04);last=now;update(dt);draw();requestAnimationFrame(frame)}window.addEventListener('resize',resize);resize();setHUD();requestAnimationFrame(frame);
})();