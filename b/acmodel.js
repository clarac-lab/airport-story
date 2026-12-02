/* 예전 게임(게임_전체)의 코드 비행기 모델을 그대로 옮김: acModel(종류,띠색,몸통색) · gaModel(경비행기)
   툰 재질 + 보라 외곽선. 원점 = 동체 가운데, 기수 = +x. userData.y0 = 바퀴 바닥까지 높이 */
(function(){const T=THREE;
const gm=(()=>{const d=new Uint8Array([112,112,130,255,186,183,196,255,255,255,255,255]);const t=new T.DataTexture(d,3,1,T.RGBAFormat);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t})();
const MC={};function M(col){if(!MC[col]){MC[col]=new T.MeshToonMaterial({color:new T.Color(col).convertSRGBToLinear(),gradientMap:gm})}return MC[col]}
const OUT=new T.MeshBasicMaterial({color:0x3a2c4a,side:T.BackSide});
function mesh(g,col,x,y,z,opt){const m=new T.Mesh(g,M(col));m.position.set(x||0,y||0,z||0);m.castShadow=!(opt&&opt.noShadow);m.receiveShadow=true;return m}
/* 프로펠러 (v225): 끝이 좁아지고 살짝 비틀린 날 + 빨리 돌 때 보이는 반투명 원판(잔상) */
function blade(len,w,t,col){const g=box(t,len,w);g.translate(0,len/2,0);const P=g.attributes.position;for(let i=0;i<P.count;i++){const y=P.getY(i)/len,k=.55+.45*Math.sin(Math.min(1,y*1.15)*Math.PI*.5)*(1-.45*y);const a=.35*y,z=P.getZ(i)*k,x=P.getX(i);P.setZ(i,z*Math.cos(a)-x*Math.sin(a));P.setX(i,z*Math.sin(a)+x*Math.cos(a))}g.computeVertexNormals();return mesh(g,col)}
function pdisc(p,r){const m=new T.MeshBasicMaterial({color:0xece8f6,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});const d=new T.Mesh(new T.CircleGeometry(r,36),m);d.rotation.y=Math.PI/2;d.userData.noShadow=true;d.renderOrder=3;p.add(d);p.userData.disc=d;return d}
function outline(m,s){const o=new T.Mesh(m.geometry,OUT);o.scale.setScalar(s||1.06);m.add(o);return m}
const segR=r=>r<.2?7:r<.45?10:r<1?14:20;const box=(w,h,d)=>new T.BoxGeometry(w,h,d),cyl=(rt,rb,h,n)=>new T.CylinderGeometry(rt,rb,h,n||segR(Math.max(rt,rb))),sph=(r,n)=>{n=n||segR(r);return new T.SphereGeometry(r,n,Math.max(5,n*.6|0))},cone=(r,h,n)=>new T.ConeGeometry(r,h,n||Math.min(16,segR(r)));
const ACT={
 atr:{n:'ATR 72',mk:'에어버스 계열 ATR',r:.85,L:6,hs:4.2,c0:1.25,ct:.85,sw:.15,wy:.82,eng:[{z:1.6,er:.42,prop:1}],tail:'C',/* 수평 안정판을 동체 높이로 내리고 수직 안정판이 위로 솟게 (위에서 보는 카메라에서 T자 꼬리는 수직판이 가려졌음, 12/1) */gl:.55,s:.9,tip:'none'},
 a320:{n:'A320neo',mk:'에어버스',r:1.05,L:7.4,hs:4.8,c0:2.1,ct:.65,sw:1.5,wy:-.6,eng:[{z:1.95,er:.5}],tip:'shark',gl:.75,s:1.1},
 b737:{n:'737-800',mk:'보잉',r:1.0,L:7.8,hs:4.6,c0:2.0,ct:.6,sw:1.5,wy:-.62,eng:[{z:1.8,er:.46,flat:1}],tip:'split',gl:.6,s:1.1,pointy:1,dorsal:1},
 b787:{n:'787 드림라이너',mk:'보잉',r:1.25,L:9.4,hs:6.0,c0:2.8,ct:.6,sw:2.4,wy:-.66,eng:[{z:2.5,er:.68,chev:1}],tip:'rake',gl:.85,s:1.35},
 a350:{n:'A350',mk:'에어버스',r:1.3,L:9.8,hs:6.2,c0:2.9,ct:.6,sw:2.3,wy:-.66,eng:[{z:2.6,er:.72}],tip:'curl',gl:.85,s:1.35,mask:1},
 b777:{n:'777',mk:'보잉',r:1.35,L:10.4,hs:6.4,c0:3.0,ct:.7,sw:2.6,wy:-.66,eng:[{z:2.6,er:.85}],tip:'rake',gl:.95,s:1.4,gear6:1,blade:1},
 b747:{n:'747',mk:'보잉',r:1.38,L:10.8,hs:6.4,c0:3.1,ct:.7,sw:2.8,wy:-.66,eng:[{z:2.2,er:.55},{z:4.2,er:.5}],tip:'shark',gl:.95,s:1.5,hump:1},
 a380:{n:'A380',mk:'에어버스',r:1.45,L:10.6,hs:6.6,c0:3.4,ct:.8,sw:2.6,wy:-.85,eng:[{z:2.3,er:.58},{z:4.3,er:.52}],tip:'fence',gl:1,s:1.5,deck:1}};
function hwing(g,pts,col,y,th,dh){for(const mir of[0,1]){const m=pform(pts,col,th,mir);m.rotation.x=-Math.PI/2;m.position.y=y;if(dh)m.rotation.x+=mir?-dh:dh;g.add(m)}}
function vtail(g,pts,col,z){const m=pform(pts,col,.1,0);m.position.z=(z||0)-.05;g.add(m);return m}
function pform(pts,col,th,mir){const sh=new T.Shape();sh.moveTo(pts[0][0],pts[0][1]*(mir?-1:1));for(let i=1;i<pts.length;i++)sh.lineTo(pts[i][0],pts[i][1]*(mir?-1:1));const geo=new T.ExtrudeGeometry(sh,{depth:th||.1,bevelEnabled:false});const m=new T.Mesh(geo,new T.MeshToonMaterial({color:new T.Color(col).convertSRGBToLinear(),gradientMap:gm,side:T.DoubleSide}));m.castShadow=true;return outline(m,1.02)}
function acModel(type,col,body,gl){const o=ACT[type]||ACT.a320,g=new T.Group(),B=body||'#ffffff',W='#e6eef8',r=o.r,L=o.L,ry=o.deck?1.32:1;
 const bd=outline(mesh(cyl(r,r,L,18),B),1.035);bd.rotation.z=Math.PI/2;bd.scale.set(ry,1,1);g.add(bd);
 {const nl=r*(o.pointy?1.55:o.mask?1.35:o.r<.9?1.0:1.15),nr=r*(o.pointy?.32:.45);const nc=outline(mesh(cyl(nr,r,nl,18),B,L/2+nl/2,-r*.06,0),1.035);nc.rotation.z=-Math.PI/2;nc.scale.set(ry,1,1);g.add(nc);
  const tip=outline(mesh(sph(nr,14),B,L/2+nl,-r*.12,0),1.035);tip.scale.set(1.25,ry,1);g.add(tip);
  const tlL=r*(o.blade?2.9:2.5),th=.2,dx=Math.cos(th),dy=Math.sin(th);const tc=outline(mesh(cyl(r*(o.blade?.18:.26),r,tlL,18),B,-L/2-dx*tlL/2,dy*tlL/2,0),1.035);tc.rotation.z=Math.PI/2-th;tc.scale.set(ry,1,o.blade?.75:1);g.add(tc);
  const tt2=outline(mesh(sph(r*(o.blade?.2:.27),10),B,-L/2-dx*tlL,dy*tlL,0),1.035);tt2.scale.set(1,ry,o.blade?.7:1);g.add(tt2);if(o.prop||o.r<.9)g.add(mesh(sph(.06,4),B))}
 // 창문·띠
 g.add(mesh(box(L*.86,.13*r,2*r*(o.deck?1:1)+.04),'#3d4a6a',-.1,.32*r*ry,0));if(o.deck)g.add(mesh(box(L*.8,.13*r,1.46*r),'#3d4a6a',-.2,.95*r,0));
 g.add(mesh(box(L*.98,.14*r,2*r+.06),col,0,.02*r,0));g.add(mesh(box(L*.7,.06*r,2*r+.07),'#ffd36b',-.6,-.12*r,0));
 // 조종석 창
 const cw=mesh(box(.5*r,.3*r,1.3*r),o.mask?'#2a2230':'#3d4a6a',L/2+.62*r*(o.pointy?1.15:1),.38*r*ry,0);cw.rotation.z=-.5;g.add(cw);if(o.mask){const mk=mesh(sph(.5*r,12),'#2a2230',L/2+.75*r,.32*r*ry,0);mk.scale.set(.6,.45,1.65);g.add(mk)}
 if(o.hump){const h=outline(mesh(sph(r*.85,16),B,L*.22,.72*r,0),1.035);h.scale.set(2.6,.8,.82);g.add(h);for(const sd of[-1,1])g.add(mesh(box(L*.26,.11*r,.06),'#3d4a6a',L*.23,1.1*r,sd*.6*r))}
 if(o.dorsal){const d=mesh(box(1.4,.5,.12),col,-L/2+.4,r*.85,0);d.rotation.z=-.35;g.add(d)}
 // 날개
 const wy=o.wy*r*(o.deck?1.1:1),x0=o.wy>0?-.1:.25;hwing(g,[[x0+o.c0/2,r*.6],[x0-o.c0/2,r*.6],[x0-o.c0/2-o.sw-o.ct*.2,o.hs],[x0+o.c0/2-o.sw-o.c0+o.ct,o.hs]],W,wy,.16,o.wy>0?-.02:.07);
 const tipX=x0+o.c0/2-o.sw-o.c0+o.ct-o.ct*.5,tipY=wy+o.hs*(o.wy>0?-.02:.07);
 for(const sd of[-1,1]){const z=sd*o.hs;
  if(o.tip==='shark'||o.tip==='curl'){const f=pform([[0,0],[-.7,0],[-.95,o.tip==='curl'?1.1:.9],[-.6,o.tip==='curl'?1.1:.9]],col,.06,0);f.position.set(tipX+.3,tipY,z-sd*.03);f.rotation.x=sd*(o.tip==='curl'?.35:.2);g.add(f)}
  if(o.tip==='split'){for(const up of[1,-1]){const f=pform([[0,0],[-.6,0],[-.85,.75*up],[-.55,.75*up]],col,.06,0);f.position.set(tipX+.3,tipY,z-sd*.03);f.rotation.x=sd*.25*up;g.add(f)}}
  if(o.tip==='fence'){for(const up of[1,-1]){const f=pform([[0,0],[-.8,0],[-.4,.45*up]],col,.06,0);f.position.set(tipX+.4,tipY,z-sd*.03);g.add(f)}}
  // 엔진
  o.eng.forEach(e=>{const ez=sd*e.z,ex=x0+o.c0*.15-(e.z/o.hs)*o.sw*.9+(e.prop?.2:1.05),ey=e.prop?wy+.15:wy-e.er*1.05;
   const n=outline(mesh(cyl(e.er,e.er*.82,e.prop?1.6:e.er*3,14),'#f4f1ff',ex,ey,ez),1.05);n.rotation.z=Math.PI/2;if(e.flat)n.scale.set(1,1,1),n.scale.x=.78;g.add(n);
   g.add(mesh(cyl(e.er*.98,e.er*.98,.08,14),col,ex+(e.prop?.5:e.er*1.2),ey,ez).rotateZ(Math.PI/2));
   if(!e.prop){const di=mesh(cyl(e.er*.85,e.er*.85,.05,14),'#3d3654',ex+e.er*1.52,ey,ez);di.rotation.z=Math.PI/2;g.add(di);g.add(mesh(cone(e.er*.28,e.er*.5,10),'#e3dbef',ex+e.er*1.7,ey,ez).rotateZ(-Math.PI/2));g.add(mesh(box(e.er*1.6,e.er*.9,.14),W,ex-.1,(ey+wy)/2+.1,ez))}
   if(e.chev){for(let k=0;k<8;k++){const a=k/8*Math.PI*2;const c=mesh(cone(.1,.28,4),'#f4f1ff',ex-e.er*1.6,ey+Math.cos(a)*e.er*.78,ez+Math.sin(a)*e.er*.78);c.rotation.z=Math.PI/2;g.add(c)}}
   if(e.prop){const p=new T.Group();p.position.set(ex+.85,ey,ez);for(let k=0;k<6;k++){const bl=blade(1.2,.26,.07,'#4a4060');bl.position.y=.12;const h=new T.Group();h.rotation.x=k/6*Math.PI*2;h.add(bl);p.add(h)}{const sp=mesh(cone(.26,.55,12),col);sp.rotation.z=-Math.PI/2;sp.position.x=.12;p.add(sp)}pdisc(p,1.32);g.add(p);(g.userData.props=g.userData.props||[]).push(p)}})}
 // 꼬리날개
 const tx=-L/2-r*.9,th=r*(o.deck?2.4:1.9)+.4;vtail(g,[[tx+1.4,r*.55],[tx-.8,r*.55],[tx-1.9,r*.55+th],[tx-.9,r*.55+th]],col);
 const hy=o.tail==='T'?r*.55+th-.05:r*.25;hwing(g,[[tx+.4,.05],[tx-.7,.05],[tx-1.4,(o.tail==='T'?1.7:2.4)+r*.3],[tx-.8,(o.tail==='T'?1.7:2.4)+r*.3]],o.tail==='T'?col:W,hy,.1,.04);
 // 바퀴
 const gy=-r*ry-o.gl;const wheel=(x,z)=>{const w=mesh(cyl(.26,.26,.22,10),'#3d3654',x,gy+.26,z);w.rotation.x=Math.PI/2;g.add(w)};
 g.add(mesh(cyl(.07,.07,o.gl+.3,6),'#9aa0b8',L/2-.4,gy+.55+o.gl/2,0));wheel(L/2-.4,.16);wheel(L/2-.4,-.16);
 for(const sd of[-1,1]){const mz=sd*(o.wy>0?r*.85:r*.95);g.add(mesh(cyl(.09,.09,o.gl+.4,6),'#9aa0b8',-.2,gy+.6+o.gl/2,mz));const nw=o.gear6?3:o.deck?2:1;for(let k=0;k<nw;k++){wheel(-.2-k*.6+(nw-1)*.3,mz+.18);wheel(-.2-k*.6+(nw-1)*.3,mz-.18)}if(o.wy>0)g.add(outline(mesh(box(1.6,.5,.5),B,-.2,-r*.7,sd*r*.82),1.04))}
 g.traverse(o2=>{if(o2.isMesh&&o2.material!==OUT)o2.castShadow=true});g.userData.y0=-gy;g.userData.type=type;return g}
function gaModel(col,body){const g=new T.Group(),B=body||'#fffaf5',W='#f4f1ff',DK='#3d4a6a';
 const cab=outline(mesh(cyl(.62,.62,1.7,14),B,.95,0,0),1.04);cab.rotation.z=-Math.PI/2;g.add(cab);
 const cw=outline(mesh(cyl(.5,.6,.75,14),B,2.15,-.04,0),1.04);cw.rotation.z=-Math.PI/2;g.add(cw);
 const tc=outline(mesh(cyl(.6,.2,3.1,12),B,-1.45,.08,0),1.04);tc.rotation.z=-Math.PI/2;g.add(tc);
 g.add(mesh(box(5.4,.12,1.26),col,-.2,-.12,0));g.add(mesh(box(3.2,.07,1.0),col,-1.6,.18,0));
 const ws=mesh(box(.5,.42,1.04),DK,1.75,.42,0);ws.rotation.z=-.6;g.add(ws);for(const sd of[-1,1]){g.add(mesh(box(.75,.36,.04),DK,1.2,.28,sd*.62));g.add(mesh(box(.6,.32,.04),DK,.4,.28,sd*.6))}
 const sp=mesh(cone(.22,.45,10),col,2.75,-.04,0);sp.rotation.z=-Math.PI/2;g.add(sp);
 const pr=new T.Group();pr.position.set(2.62,-.04,0);for(let k=0;k<2;k++){const h=new T.Group();h.rotation.x=k*Math.PI;const bl=blade(1.15,.22,.07,'#4a4060');bl.position.y=.06;h.add(bl);pr.add(h)}pdisc(pr,1.22);g.add(pr);g.userData.prop=pr;
 hwing(g,[[1.45,.45],[.35,.45],[.3,4.6],[1.3,4.6]],W,.66,.12,.03);for(const sd of[-1,1])g.add(mesh(box(1.0,.13,.06),col,.8,.7+.12*.03*4,sd*4.55));
 for(const sd of[-1,1]){const y0=-.32,z0=sd*.55,y1=.62,z1=sd*2.5,len=Math.hypot(y1-y0,z1-z0);const st=mesh(box(.1,len,.16),W,.85,(y0+y1)/2,(z0+z1)/2);st.rotation.x=Math.atan2(z1-z0,y1-y0);g.add(st)}
 vtail(g,[[-1.9,.3],[-3.0,.3],[-3.35,1.55],[-2.75,1.55]],col);hwing(g,[[-2.3,.1],[-3.05,.1],[-3.2,1.55],[-2.75,1.55]],W,.2,.08);
 for(const sd of[-1,1]){const lg=mesh(box(.1,.75,.12),'#6a6f90',.5,-.72,sd*.75);lg.rotation.x=sd*.5;g.add(lg);const wp=outline(mesh(sph(.24,10),B,.5,-1.05,sd*.95),1.06);wp.scale.set(1.6,1,.7);g.add(wp)}
 g.add(mesh(box(.08,.6,.08),'#6a6f90',2.1,-.62,0));const nw=outline(mesh(sph(.2,10),B,2.1,-.98,0),1.06);nw.scale.set(1.5,1,.7);g.add(nw);
 g.traverse(o2=>{if(o2.isMesh&&o2.material!==OUT)o2.castShadow=true});return g}
window.ACM={ac:acModel,ga:gaModel,ACT};})();
