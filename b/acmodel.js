/* 예전 게임(게임_전체)의 코드 비행기 모델을 그대로 옮김: acModel(종류,띠색,몸통색) · gaModel(경비행기)
   툰 재질 + 보라 외곽선. 원점 = 동체 가운데, 기수 = +x. userData.y0 = 바퀴 바닥까지 높이 */
(function(){const T=THREE;
const gm=(()=>{const d=new Uint8Array([112,112,130,255,186,183,196,255,255,255,255,255]);const t=new T.DataTexture(d,3,1,T.RGBAFormat);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t})();
const MC={};function M(col){if(!MC[col]){MC[col]=new T.MeshToonMaterial({color:new T.Color(col).convertSRGBToLinear(),gradientMap:gm})}return MC[col]}
const OUT=new T.MeshBasicMaterial({color:0x3a2c4a,side:T.BackSide,fog:false});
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
function acModel(type,col,body,gl){if(type!=='atr'&&JT[type])return jetModel(type,col,body);if(FT[type])return fighterModel(type,col);const o=ACT[type]||ACT.a320,g=new T.Group(),B=body||'#ffffff',W='#e6eef8',r=o.r,L=o.L,ry=o.deck?1.32:1;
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
/* ==== ✈ 제트 여객기 7종 (v261) — 5-2_항공기_사진 그림 + 실제 기종 특징 보고 기종마다 동체부터 따로 만듦. 단위 m(실제 크기), 기수 +x ====
   · A320neo: 둥근 돌고래 코, 길고 굵은 꼬리 원뿔, 동그란 엔진, 위로 꺾인 샤클렛
   · 737-800: 뾰족한 코, 짧고 뭉툭한 꼬리, 아래가 납작한 엔진(햄스터 볼), 위아래로 갈라진 윙렛, 꼬리 앞 등지느러미, 낮은 다리
   · 787: 매끈한 총알 코(아래가 평평), 창 4장, 크게 휘어 올라간 날개 + 뒤로 젖힌 날개끝, 톱니 엔진 꼬리
   · A350: 너구리 가면(검은 조종석 테), 끝이 말려 올라간 날개끝, 바퀴 4개 대차
   · 777: 제일 큰 엔진, 칼날처럼 납작한 꼬리 끝, 바퀴 6개 대차, 젖힌 날개끝
   · 747: 앞쪽 2층 혹, 엔진 4개, 비스듬한 윙렛, 주 바퀴 대차 4개
   · A380: 처음부터 끝까지 2층(키 큰 동체·창 2줄), 엔진 4개, 날개끝 울타리, 바퀴 22개
   도색: 기종마다 다른 파스텔(민트·보라·노랑·핑크·자홍) + 꼬리 초승달 */
const JV=(x,y,z)=>new T.Vector3(x||0,y||0,z||0);
const MCX={};function MX(col,o){o=o||{};const k=col+'|'+(o.em||'')+'|'+(o.dec?1:0);if(!MCX[k]){const m=new T.MeshToonMaterial({color:new T.Color(col).convertSRGBToLinear(),gradientMap:gm});if(o.em){m.emissive=new T.Color(o.em).convertSRGBToLinear();m.emissiveIntensity=.45}if(o.dec){m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-4}MCX[k]=m}return MCX[k]}
function gNew(P,I,N){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));if(N)g.setAttribute('normal',new T.Float32BufferAttribute(N,3));if(I)g.setIndex(I);if(!N)g.computeVertexNormals();return g}
function outN(m,t){const g=m.geometry.clone();const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+n.getX(i)*t,p.getY(i)+n.getY(i)*t,p.getZ(i)+n.getZ(i)*t);m.add(new T.Mesh(g,OUT));return m}
/* 삼각형 방향 맞추기: 각 면이 기준점(ref)에서 멀어지는 쪽을 보게 */
function orient(P,I,refOf){for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3;const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const cx=(P[a]+P[b]+P[c])/3,cy=(P[a+1]+P[b+1]+P[c+1])/3,cz=(P[a+2]+P[b+2]+P[c+2])/3;const r=refOf(i/3,cx,cy,cz);if(nx*(cx-r[0])+ny*(cy-r[1])+nz*(cz-r[2])<0){const t=I[i+1];I[i+1]=I[i+2];I[i+2]=t}}}
/* 날개·꼬리판: 단면(앞전·윗면·뒷전·아랫면 6점)을 이어 붙인 판. st=[{le,te,n,t}] */
function loft(st){const F=[0,.06,.32,1,.32,.06],H=[0,.42,.5,0,-.34,-.28],K=6,P=[],I=[],C=[];
 for(const s of st){let cx=0,cy=0,cz=0;for(let k=0;k<K;k++){const x=s.le.x+(s.te.x-s.le.x)*F[k]+s.n.x*s.t*H[k],y=s.le.y+(s.te.y-s.le.y)*F[k]+s.n.y*s.t*H[k],z=s.le.z+(s.te.z-s.le.z)*F[k]+s.n.z*s.t*H[k];P.push(x,y,z);cx+=x;cy+=y;cz+=z}C.push([cx/K,cy/K,cz/K])}
 const own=[];for(let i=0;i<st.length-1;i++)for(let k=0;k<K;k++){const a=i*K+k,b=i*K+(k+1)%K,c=a+K,d=b+K;I.push(a,b,c,b,d,c);own.push(i,i)}
 const e=(st.length-1)*K;for(let k=1;k<K-1;k++){I.push(0,k,k+1);own.push(-1);I.push(e,e+k,e+k+1);own.push(-2)}
 const n=st.length-1;orient(P,I,t=>{const o=own[t];if(o===-1)return C[0].map((v,j)=>(v+C[1][j])/2);if(o===-2)return C[n].map((v,j)=>(v+C[n-1][j])/2);return C[o].map((v,j)=>(v+C[o+1][j])/2)});
 return gNew(P,I)}
function mirZ(g){const h=g.clone();const p=h.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,-p.getZ(i));const ix=h.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=t}h.computeVertexNormals();return h}
function jm(g,geo,col,o){const m=new T.Mesh(geo,o&&o.mat||MX(col));m.castShadow=!(o&&o.noSh);m.receiveShadow=true;if(!(o&&o.noOut))outN(m,(o&&o.ot)||.06);g.add(m);return m}

/* 기종 치수: 전체 길이·날개폭(윙렛 포함)·높이(꼬리 끝)를 실제 값에 맞춤 (제조사 제원). 동체는 그림처럼 1.25배 통통하게, 대신 꼬리 높이로 전체 높이를 맞춤.
   실제 → A320neo 37.57×35.8×11.76 · 737-800 39.47×35.79×12.55 · 787-9 62.8×60.12×17.0 · A350-900 66.8×64.75×17.05 · 777-300ER 73.86×64.8×18.5 · 747-400 70.66×64.44×19.41 · A380 72.72×79.75×24.09 (m) */
const JT={
 a320:{L:37.6,D:3.95,hf:1.03,nose:'round',Ln:2.45,dr:.30,Lt:5.2,we:.13,tt:.22,tb:.62,ck:'ab',
  wing:{b:17.06,c0:6.4,ct:1.5,sw:25,xr:4.4,dh:5.1,tip:'shark'},eng:[{s:.33,Re:1.18,len:4.3}],
  fin:{h:4.83,c0:6.2,ct:2.0,sw:38,dx:1.3},hs:{b:6.4,c0:3.6,ct:1.3,sw:31},gear:{h:1.55,rw:.58,legs:[{dx:0,z:3.8,ax:1}]},
  win:{w:.36,h:.46,r:.14,p:1.0,rows:[.30]},doors:[0,.42,1],liv:'swoosh'},
 b737:{L:39.5,D:3.76,hf:1.05,nose:'pointy',Ln:3.25,dr:.36,Lt:4.0,we:.24,tt:.12,tb:.55,ck:'bo',
  wing:{b:16.76,c0:6.8,ct:1.3,sw:25,xr:5.2,dh:6,tip:'split'},eng:[{s:.31,Re:1.05,len:4.0,flat:1}],
  fin:{h:6.32,c0:5.8,ct:1.9,sw:36,dx:1.6,dorsal:3.8},hs:{b:6.6,c0:3.4,ct:1.1,sw:30},gear:{h:.95,rw:.55,legs:[{dx:0,z:2.9,ax:1}]},
  win:{w:.30,h:.42,r:.12,p:.95,rows:[.34]},doors:[0,.45,1],liv:'belly'},
 b787:{L:62.8,D:5.77,hf:1.0,nose:'smooth',Ln:3.5,dr:.14,flatNose:1,Lt:5.4,we:.12,tt:.25,tb:.6,ck:'b7',
  wing:{b:28.05,c0:10.5,ct:1.6,sw:32.2,xr:7.5,dh:4,flex:1,tip:'rake'},eng:[{s:.31,Re:1.85,len:7.0,chev:1}],
  fin:{h:7.07,c0:9.4,ct:3.0,sw:40,dx:2.4,curve:1},hs:{b:10.0,c0:5.4,ct:1.6,sw:33},gear:{h:1.9,rw:.68,legs:[{dx:0,z:4.9,ax:2}]},
  win:{w:.44,h:.70,r:.2,p:1.05,rows:[.26]},doors:[0,.3,.66,1],liv:'sweep'},
 a350:{L:66.8,D:5.96,hf:1.0,nose:'round',Ln:2.9,dr:.22,Lt:5.6,we:.12,tt:.24,tb:.62,ck:'mask',
  wing:{b:29.69,c0:11.5,ct:1.6,sw:31.9,xr:8.2,dh:5,tip:'curl'},eng:[{s:.31,Re:1.95,len:7.4}],
  fin:{h:6.72,c0:10.0,ct:3.2,sw:40,dx:2.4},hs:{b:10.6,c0:5.6,ct:1.7,sw:33},gear:{h:1.9,rw:.7,legs:[{dx:0,z:5.3,ax:2}]},
  win:{w:.42,h:.62,r:.1,p:1.05,rows:[.27]},doors:[0,.3,.66,1],liv:'tailwave'},
 b777:{L:73.9,D:6.2,hf:1.0,nose:'round',Ln:2.75,dr:.26,Lt:5.0,we:.035,tt:.42,tb:.5,blade:1,ck:'bo',
  wing:{b:30.24,c0:13,ct:1.8,sw:31.6,xr:9,dh:6,tip:'rake'},eng:[{s:.3,Re:2.3,len:8.0}],
  fin:{h:7.39,c0:10.5,ct:3.4,sw:40,dx:2.4},hs:{b:11.4,c0:6,ct:1.8,sw:33},gear:{h:2.1,rw:.72,legs:[{dx:0,z:5.5,ax:3}]},
  win:{w:.40,h:.62,r:.2,p:1.05,rows:[.27]},doors:[0,.28,.62,1],liv:'cheat'},
 b747:{L:70.7,D:6.5,hf:1.0,nose:'round',Ln:2.6,dr:.18,Lt:5.0,we:.12,tt:.24,tb:.6,hump:.34,ck:'bo',
  wing:{b:30.75,c0:14,ct:2.0,sw:37.5,xr:6.5,dh:7,tip:'wl'},eng:[{s:.38,Re:1.45,len:5.6},{s:.66,Re:1.38,len:5.3}],
  fin:{h:9.66,c0:11,ct:3.6,sw:44,dx:2.0},hs:{b:11,c0:6.4,ct:1.9,sw:36},gear:{h:1.7,rw:.66,legs:[{dx:1.4,z:5.6,ax:2},{dx:-2.2,z:1.9,ax:2}]},
  win:{w:.34,h:.50,r:.15,p:1.0,rows:[.22]},up:{w:.32,h:.46,c:.6},doors:[0,.25,.5,.78,1],liv:'belly'},
 a380:{L:72.7,D:7.14,hf:1.24,nose:'round',Ln:2.25,dr:.17,Lt:4.6,we:.12,tt:.2,tb:.6,ck:'ab',
  wing:{b:39.58,c0:17,ct:2.4,sw:33.5,xr:7.5,dh:5.6,tip:'fence'},eng:[{s:.33,Re:1.6,len:6.0},{s:.6,Re:1.52,len:5.8}],
  fin:{h:11.5,c0:12.5,ct:4,sw:42,dx:2.4},hs:{b:15,c0:8,ct:2.4,sw:34},gear:{h:1.7,rw:.68,legs:[{dx:1.2,z:6.2,ax:2},{dx:-2.8,z:2.3,ax:3}]},
  win:{w:.38,h:.5,r:.16,p:1.0,rows:[.52,-.12]},doors:[0,.3,.6,1],liv:'twotone'}};
/* 기종별 파스텔 도색: 꼬리·띠·가는 줄·엔진·엔진 입술·윙렛 */
const JL={
 a320:{tail:'#8fd8c6',st:'#b7a1ee',ln:'#7fcfbd',eng:'#a6e3d6',lip:'#e6f8f3',wl:'#8fd8c6'},
 b737:{tail:'#f6d47a',st:'#f6a9c7',ln:'#f2c25c',eng:'#f9c3d6',lip:'#fff0d2',wl:'#f6d47a'},
 b787:{tail:'#b9a2ec',st:'#c3acf3',ln:'#9fe0d0',eng:'#a8e6d8',lip:'#ece6fb',wl:'#b9a2ec'},
 a350:{tail:'#f4a6c7',st:'#f5a3c6',ln:'#e47fb3',eng:'#f7bcd4',lip:'#fde9f1',wl:'#f4a6c7'},
 b777:{tail:'#e88cc0',st:'#c4aaf0',ln:'#9fe0d0',eng:'#a6e3d6',lip:'#f1ecfb',wl:'#e88cc0'},
 b747:{tail:'#a58fe0',st:'#cdbdf4',ln:'#f6d47a',eng:'#c9b8ee',lip:'#f6f1ff',wl:'#a58fe0'},
 a380:{tail:'#86d0cf',st:'#f4a5c5',ln:'#c3b0ee',eng:'#f7bfd3',lip:'#fdeef4',wl:'#86d0cf'}};
const mixC=(a,b,t)=>'#'+new T.Color(a).lerp(new T.Color(b),t).getHexString();

function jetModel(type,col,body){const o=JT[type],g=new T.Group(),B=body||'#fbf9ff',WG='#f2eff9';
 const lv=Object.assign({},JL[type]);if(col){lv.tail=col;lv.wl=col;lv.ln=col;lv.st=mixC(col,'#ffffff',.55);lv.eng=mixC(col,'#ffffff',.35)}
 const R=o.D/2*1.25,hf=o.hf,Lt=o.Lt*R,Ln=o.Ln*R,xt=-o.L/2,xn=o.L/2,xa=xt+Lt,xb=xn-Ln;
 const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
 const nsh=u=>o.nose==='pointy'?Math.pow(Math.max(0,1-Math.pow(u,1.5)),.6):o.nose==='smooth'?Math.pow(Math.max(0,1-Math.pow(u,1.75)),.55):Math.pow(Math.max(0,1-Math.pow(u,2.4)),.5);
 const hx0=o.hump?xn-o.hump*o.L:0;
 const ring=x=>{let w,yc,ht,hb;
  if(x>xb){const u=Math.min(1,(x-xb)/Ln),s=nsh(u);w=R*s;yc=-R*hf*o.dr*u*u;ht=R*hf*s;hb=ht*(o.flatNose?1-.45*u:1);if(o.flatNose)yc-=R*.12*u*u}
  else if(x<xa){const v=Math.min(1,(xa-x)/Lt);w=R*(1-(1-o.we)*Math.pow(v,1.45));const top=R*hf*(1-o.tt*Math.pow(v,2)),bot=-R*hf+R*hf*(2-o.tt-o.tb)*Math.pow(v,1.25);yc=(top+bot)/2;ht=hb=Math.max(.05,(top-bot)/2)}
  else{w=R;yc=0;ht=hb=R*hf}
  if(o.hump){let k=ss(hx0,hx0+R*2.6,x);if(x>xb){const u=(x-xb)/Ln;k*=Math.pow(Math.max(0,1-Math.pow(u,1.25)),.7)}ht+=R*.5*k}
  return {w,yc,ht,hb}};
 const SP=(x,th,out)=>{const r=ring(x),c=Math.cos(th);out=out||JV();return out.set(x,r.yc+(c>=0?r.ht:r.hb)*c,r.w*Math.sin(th))};
 const NRM=(x,th)=>{const e=.03;const a=SP(x+e,th,JV()),b=SP(x-e,th,JV()),c=SP(x,th+e,JV()),d=SP(x,th-e,JV());const n=JV().crossVectors(c.sub(d),a.sub(b));if(n.lengthSq()<1e-12){const r=ring(x);return JV(x>0?1:-1,0,0)}return n.normalize()};
 /* 동체 */
 {const xs=[],nT=20,nN=24;for(let i=0;i<=nT;i++)xs.push(xa-.985*(1-i/nT)*Lt);for(let x=xa+1;x<xb-.5;x+=1.1)xs.push(x);for(let i=0;i<=nN;i++)xs.push(xb+.993*(1-Math.pow(1-i/nN,1.7))*Ln);
  const M=36,P=[],I=[],tv=JV();for(const x of xs)for(let k=0;k<M;k++){SP(x,k/M*Math.PI*2,tv);P.push(tv.x,tv.y,tv.z)}
  const nr=xs.length;for(let r=0;r<nr-1;r++)for(let k=0;k<M;k++){const a=r*M+k,b=r*M+(k+1)%M,c=a+M,d=b+M;I.push(a,b,c,b,d,c)}
  const t0=P.length/3;{const r=ring(xt+1e-3);P.push(xt,r.yc,0)}for(let k=0;k<M;k++)I.push(t0,(k+1)%M,k);
  const t1=P.length/3;{const r=ring(xn-1e-3);P.push(xn,r.yc,0)}const L0=(nr-1)*M;for(let k=0;k<M;k++)I.push(t1,L0+k,L0+(k+1)%M);
  jm(g,gNew(P,I),B,{ot:R*.035})}
 /* 동체 위 그림(창문·문·띠·조종석): (x, θ) 평면 도형을 동체 면에 감아 붙임. θ=0 위, π/2 옆, π 아래 */
 const DEC={};
 const dAdd=(key,poly,lim,eps,one)=>{const c2=poly.map(p=>new T.Vector2(p[0],p[1]));if(T.ShapeUtils.isClockWise(c2))c2.reverse(),poly=poly.slice().reverse();const tri=T.ShapeUtils.triangulateShape(c2,[]);let tris=tri.map(t=>[poly[t[0]],poly[t[1]],poly[t[2]]]);
  const L2=(a,b)=>Math.hypot(a[0]-b[0],(a[1]-b[1])*R),mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  for(let it=0;it<7;it++){let sp=0;const nt=[];for(const t of tris){if(Math.max(L2(t[0],t[1]),L2(t[1],t[2]),L2(t[2],t[0]))>lim){sp=1;const ab=mid(t[0],t[1]),bc=mid(t[1],t[2]),ca=mid(t[2],t[0]);nt.push([t[0],ab,ca],[ab,t[1],bc],[ca,bc,t[2]],[ab,bc,ca])}else nt.push(t)}tris=nt;if(!sp)break}
  const d=DEC[key]||(DEC[key]={P:[],N:[]});
  for(const s of (one?[1]:[1,-1]))for(const t of tris){const q=t.map(p=>SP(p[0],p[1]*s,JV())),nn=t.map(p=>NRM(p[0],p[1]*s));q.forEach((v,j)=>v.addScaledVector(nn[j],eps));
   const fn=JV().crossVectors(JV().subVectors(q[1],q[0]),JV().subVectors(q[2],q[0]));const ord=fn.dot(nn[0])<0?[0,2,1]:[0,1,2];for(const j of ord){d.P.push(q[j].x,q[j].y,q[j].z);d.N.push(nn[j].x,nn[j].y,nn[j].z)}}};
 const thAt=(x,c)=>Math.acos(Math.max(-1,Math.min(1,c)));
 const rrect=(xc,thc,w,h,r,Rl)=>{const pts=[],n=4;const cs=[[w/2-r,-(h/2-r),-Math.PI/2],[w/2-r,h/2-r,0],[-(w/2-r),h/2-r,Math.PI/2],[-(w/2-r),-(h/2-r),Math.PI]];
  for(const [cx,cy,a0] of cs)for(let i=0;i<=n;i++){const a=a0+i/n*Math.PI/2;pts.push([xc+cx+Math.cos(a)*r,thc+(cy+Math.sin(a)*r)/Rl])}return pts};
 /* 문 자리 */
 const cA=xb-.25*R,cB=xa+.55*R,doorX=o.doors.map(f=>cA+(cB-cA)*f);
 for(const dx of doorX){const r=ring(dx);dAdd('door',rrect(dx,thAt(dx,.08),.95,1.9,.22,r.ht),.5,.03)}
 /* 객실 창문 줄 */
 const W0=o.win,W={w:W0.w*1.45,h:W0.h*1.45,r:W0.r*1.4,p:W0.p*1.35,rows:W0.rows};for(const cr of W.rows){const th=thAt(0,cr);for(let x=cA-1.1;x>cB+.9;x-=W.p){if(doorX.some(d=>Math.abs(d-x)<1.05))continue;const r=ring(x);if(r.w<R*.8)continue;dAdd('win',rrect(x,th,W.w,W.h,W.r,r.ht),.6,.035)}}
 if(o.up){/* 747 2층 창: 혹 위쪽 */const x1=xb-.4,x0=hx0+R*2.8;for(let x=x1;x>x0;x-=1.35){const r=ring(x);dAdd('win',rrect(x,thAt(0,o.up.c),o.up.w*1.4,o.up.h*1.4,.2,r.ht),.6,.035)}
  /* 혹 테두리 띠 */const pl=[];for(let x=hx0+R*1.2;x<=xb+Ln*.25;x+=.6)pl.push([x,thAt(0,.36)]);for(let x=xb+Ln*.25;x>=hx0+R*1.2;x-=.6)pl.push([x,thAt(0,.30)]);dAdd('ln',pl,1,.03)}
 /* 도색 띠 */
 const band=(x0,x1,thF,wF,key)=>{const up=[],dn=[],n=60;for(let i=0;i<=n;i++){const p=i/n,x=x0+(x1-x0)*p,c=thF(p),w=wF(p);up.push([x,c-w/2]);dn.push([x,c+w/2])}dAdd(key,up.concat(dn.reverse()),1.2,.03)};
 const lowTh=thAt(0,Math.min(...W.rows)-.42);
 if(o.liv==='swoosh'||o.liv==='sweep'||o.liv==='tailwave'){const x0=o.liv==='tailwave'?xb-o.L*.35:xb+Ln*.15,x1=xa-Lt*.55,rise=o.liv==='sweep'?1.05:.8;
  band(x0,x1,p=>lowTh+.05-rise*Math.pow(p,2.4),p=>(o.liv==='tailwave'?.5:.34)*Math.min(1,p/.1)*(1-.55*Math.pow(p,3)),'st');
  band(x0,x1,p=>lowTh+.05-rise*Math.pow(p,2.4)+(o.liv==='tailwave'?.33:.25)*Math.min(1,p/.1),p=>.07*Math.min(1,p/.1)*(1-.5*Math.pow(p,3)),'ln')}
 if(o.liv==='belly'){/* 배 쪽 파스텔 + 가는 줄 */const x0=xb+Ln*.55,x1=xa-Lt*.35;band(x0,x1,p=>(lowTh+Math.PI)/2+.03*p,p=>(Math.PI-lowTh)*Math.min(1,p/.06)*(1-.6*Math.pow(p,2.5)),'st');band(x0,x1,p=>lowTh-.02*Math.min(1,p/.06)-.04*p,p=>.07*Math.min(1,p/.06),'ln')}
 if(o.liv==='cheat'){/* 창 아래 두 줄 (777) */const x0=xb+Ln*.3,x1=xa-Lt*.5;band(x0,x1,p=>lowTh+.02-.25*p*p,p=>.13*Math.min(1,p/.05),'st');band(x0,x1,p=>lowTh+.2-.25*p*p,p=>.07*Math.min(1,p/.05),'ln')}
 if(o.liv==='twotone'){/* A380: 민트 아래띠 + 핑크 위띠가 꼬리로 올라감 */const x0=xb+Ln*.2,x1=xa-Lt*.55;band(x0,x1,p=>lowTh+.12-.7*Math.pow(p,2.2),p=>.3*Math.min(1,p/.08),'st');band(x0,x1,p=>lowTh+.12-.7*Math.pow(p,2.2)+.22,p=>.1*Math.min(1,p/.08),'tl')}
 /* 조종석 창 (u: 기수 구간 비율 → x) */
 const U=u=>xb+u*Ln;const cp=(pts,key)=>dAdd(key||'ck',pts.map(p=>[U(p[0]),p[1]]),.25,.035);
 /* 조종석 창: 기수가 앞으로 꺾이는 자리에 한 줄로 둘러 붙임. 판 사이 틈은 가늘게. pn(θ1,θ2, 위쪽 u1·u2, 아래쪽 u1·u2) */
 const pn=(t1,t2,a1,a2,b1,b2,key)=>cp([[a1,t1],[a2,t2],[b2,t2],[b1,t1]],key);
 if(o.ck==='ab'){pn(.025,.42,.56,.555,.70,.685);pn(.47,.80,.545,.53,.675,.655);pn(.85,1.08,.52,.505,.645,.63)}/* 에어버스: 아래 선이 반듯 */
 if(o.ck==='bo'){pn(.025,.40,.58,.575,.72,.705);pn(.45,.78,.565,.55,.70,.67);pn(.83,1.05,.54,.53,.665,.59)}/* 보잉: 맨 뒤 창 아래가 비스듬히 올라감 */
 if(o.ck==='b7'){pn(.025,.56,.46,.45,.66,.63);pn(.62,1.02,.43,.40,.60,.50)}/* 787: 큰 창 4장, 뒤로 쓸린 모양 */
 if(o.ck==='mask'){cp([[.47,0],[.47,.6],[.45,.95],[.40,1.22],[.48,1.3],[.62,1.12],[.72,.6],[.74,0]],'mask');const dk=(t1,t2,a1,a2,b1,b2)=>dAdd('ck2',[[a1,t1],[a2,t2],[b2,t2],[b1,t1]].map(p=>[U(p[0]),p[1]]),.25,.07);dk(.03,.42,.54,.535,.68,.665);dk(.47,.80,.525,.51,.655,.635);dk(.85,1.08,.50,.485,.625,.61)}/* A350: 검은 너구리 가면 */
 /* 날개 */
 const w=o.wing,zr=R*.4,yw=-R*hf*.5,tS=Math.tan(w.sw*Math.PI/180),tD=Math.tan(w.dh*Math.PI/180),zk=zr+(w.b-zr)*.36;
 const LE=z=>w.xr-(z-zr)*tS,WY=z=>yw+(z-zr)*tD+(w.flex?Math.pow((z-zr)/(w.b-zr),2)*w.b*.07:0);
 const TE=z=>{const tk=w.xr-w.c0+(zk-zr)*tS*.3;if(z<=zk)return w.xr-w.c0+(z-zr)*tS*.3;const f=(z-zk)/(w.b-zk);return tk+(LE(w.b)-w.ct-tk)*f};
 const NW=z=>{const d=Math.atan(tD+(w.flex?2*(z-zr)/Math.pow(w.b-zr,2)*w.b*.07:0));return JV(0,Math.cos(d),-Math.sin(d))};
 const WS=z=>({le:JV(LE(z),WY(z),z),te:JV(TE(z),WY(z),z),n:NW(z),t:Math.max(.25,(LE(z)-TE(z))*.13)});
 const wst=[WS(zr),WS(zk),WS(zr+(w.b-zr)*.7),WS(w.b)];
 if(w.tip==='rake'){const rk=w.b*.07,z=w.b+rk,le=LE(w.b)-rk*Math.tan((w.sw+22)*Math.PI/180);wst.push({le:JV(le,WY(w.b)+rk*(tD+.06),z),te:JV(le-w.ct*.32,WY(w.b)+rk*(tD+.06),z),n:NW(w.b),t:.16})}
 const wing=loft(wst);jm(g,wing,WG,{ot:.06});jm(g,mirZ(wing),WG,{ot:.06});
 /* 날개끝 윙렛: 끝 단면에서 휘어 올라가는 판 */
 const T0=wst[wst.length-1];
 const curl=(rc,A,steps,H,kx,cEnd,sg)=>{const st=[],ch0=T0.le.x-T0.te.x,tot=rc*A+H;for(let i=0;i<=steps+1;i++){let a,zz,yy,s;if(i<=steps){a=A*i/steps;zz=T0.le.z+rc*Math.sin(a);yy=T0.le.y+sg*(rc-rc*Math.cos(a));s=rc*a}else{a=A;zz=T0.le.z+rc*Math.sin(A)+H*Math.cos(A);yy=T0.le.y+sg*(rc-rc*Math.cos(A)+H*Math.sin(A));s=tot}
   const f=s/tot,ch=ch0+(cEnd-ch0)*f,lx=T0.le.x-kx*s;st.push({le:JV(lx,yy,zz),te:JV(lx-ch,yy,zz),n:JV(0,Math.cos(a),-sg*Math.sin(a)),t:Math.max(.08,T0.t*(1-.6*f))})}
  const gg=loft(st);jm(g,gg,lv.wl,{ot:.04});jm(g,mirZ(gg),lv.wl,{ot:.04})};
 if(w.tip==='shark')curl(.6,1.48,4,1.9,.75,.45,1);
 if(w.tip==='split'){curl(.7,1.4,4,2.2,1.0,.4,1);curl(.4,1.1,3,.55,.9,.35,-1)}
 if(w.tip==='curl')curl(2.6,1.5,8,.2,.6,.4,1);
 if(w.tip==='wl')curl(.45,.95,3,1.8,1.1,.5,1);
 if(w.tip==='fence'){curl(.12,1.57,2,.9,1.3,.25,1);curl(.12,1.57,2,.6,1.0,.25,-1)}
 /* 날개 뿌리 배 아래 덮개 */
 {const m=jm(g,new T.SphereGeometry(1,20,12),B,{ot:.05});m.scale.set(w.c0*.78,R*hf*.42,R*.92);m.position.set(w.xr-w.c0*.5,-R*hf*.6,0)}
 /* 꼬리 날개 */
 /* 꼬리 날개 (12/2 다시): 그림처럼 높고 뒤로 젖힌 판. 높이 = 동체 지름×1.35, 뿌리 길이 = 높이×1.0, 끝 = 높이×0.42, 앞전 40° 이상 → 뒷전도 뒤로 젖힘.
    뿌리는 꼬리 원뿔 윗선을 따라 비스듬히 붙고, 뒷전 뿌리는 꼬리 끝 가까이에서 끝남 */
 const fh=2*R*hf*1.35,fin={h:fh,c0:fh*1.0,ct:fh*.42,sw:Math.max(40,o.fin.sw),dorsal:o.fin.dorsal,curve:o.fin.curve};
 const top=x=>{const r=ring(x);return r.yc+r.ht};const fte=xt+Lt*.2,xf=fte+fin.c0,tF=Math.tan(fin.sw*Math.PI/180);
 const fy=top(xf)-.15;const fst=[];
 if(fin.dorsal)fst.push({le:JV(xf+fin.dorsal*1.4,top(xf+fin.dorsal*1.4)-.1,0),te:JV(fte,top(fte)-.1,0),n:JV(0,0,1),t:.35});
 fst.push({le:JV(xf,fy,0),te:JV(fte,top(fte)-.12,0),n:JV(0,0,1),t:fin.c0*.1});
 if(fin.curve)fst.push({le:JV(xf-fin.h*.45*tF*.85,fy+fin.h*.45,0),te:JV(fte-fin.h*.45*Math.tan(fin.sw*Math.PI/180*.75),fy+fin.h*.45,0),n:JV(0,0,1),t:fin.c0*.08});
 const ftx=xf-fin.h*tF;fst.push({le:JV(ftx,fy+fin.h,0),te:JV(ftx-fin.ct,fy+fin.h,0),n:JV(0,0,1),t:fin.ct*.09});
 jm(g,loft(fst),lv.tail,{ot:.06});
 /* 꼬리 초승달 + 별 (양쪽) */
 {const yh=fy+fin.h*.55,xh=xf-fin.h*.55*tF-(fin.c0+(fin.ct-fin.c0)*.55)*.42,rr=fin.h*.13,th=fin.c0*.1*.5*.42+.06;
  const cr=new T.Shape(),a1=.9,c=rr*.42,q=Math.hypot(rr*Math.cos(a1)-c,rr*Math.sin(a1)),b1=Math.atan2(rr*Math.sin(a1),rr*Math.cos(a1)-c);
  for(let i=0;i<=24;i++){const a=a1+(Math.PI*2-2*a1)*i/24;const x=rr*Math.cos(a),y=rr*Math.sin(a);i?cr.lineTo(x,y):cr.moveTo(x,y)}for(let i=0;i<=24;i++){const a=(Math.PI*2-b1)-(Math.PI*2-2*b1)*i/24;cr.lineTo(c+q*Math.cos(a),q*Math.sin(a))}
  const st=new T.Shape();for(let i=0;i<8;i++){const a=i/8*Math.PI*2+Math.PI/2,r2=i%2?rr*.12:rr*.32;const x=rr*.95+Math.cos(a)*r2,y=rr*.75+Math.sin(a)*r2;i?st.lineTo(x,y):st.moveTo(x,y)}
  for(const sd of[1,-1])for(const sh of[cr,st]){const m=new T.Mesh(new T.ShapeGeometry(sh),MX('#f8df92',{dec:1}));m.position.set(xh,yh,sd*th);m.rotation.z=.5;if(sd<0)m.rotation.y=Math.PI;m.receiveShadow=true;g.add(m)}}
 /* 수평 꼬리날개 */
 {const h=o.hs,xh=xa-Lt*.18,yh=ring(xh-h.c0*.4).yc+(o.blade?.15:0),z0=R*.25,tH=Math.tan(h.sw*Math.PI/180),tdh=Math.tan(6*Math.PI/180);
  const hst=[{le:JV(xh,yh,z0),te:JV(xh-h.c0,yh,z0),n:JV(0,1,0),t:h.c0*.11},{le:JV(xh-(h.b-z0)*tH,yh+(h.b-z0)*tdh,h.b),te:JV(xh-(h.b-z0)*tH-h.ct,yh+(h.b-z0)*tdh,h.b),n:JV(0,Math.cos(.1),-Math.sin(.1)),t:h.ct*.1}];
  const hg=loft(hst);jm(g,hg,WG,{ot:.05});jm(g,mirZ(hg),WG,{ot:.05})}
 /* 엔진 */
 let engBot=0;
 for(const e of o.eng){const z=e.s*w.b,Re=e.Re*1.2,len=e.len*1.05,ex=LE(z)+len*.42-len*.5,ey=WY(z)-Re*1.1-.15;engBot=Math.min(engBot,ey-Re*(e.flat?.8:1));
  for(const sd of[1,-1]){const eg=new T.Group();
   const prof=a=>a.map(p=>new T.Vector2(p[0]*Re,p[1]*len));
   const flat=geo=>{if(!e.flat)return geo;const p=geo.attributes.position;for(let i=0;i<p.count;i++)if(p.getX(i)>0)p.setX(i,p.getX(i)*.8);geo.computeVertexNormals();return geo};
   const lath=(pts,c)=>{const geo=flat(new T.LatheGeometry(prof(pts),28));const p=geo.attributes.position,n=geo.attributes.normal,i=Math.floor(p.count/2);if(p.getX(i)*n.getX(i)+p.getZ(i)*n.getZ(i)<0){const ix=geo.index.array;for(let j=0;j<ix.length;j+=3){const t=ix[j+1];ix[j+1]=ix[j+2];ix[j+2]=t}geo.computeVertexNormals()}const m=new T.Mesh(geo,MX(c));m.castShadow=true;m.receiveShadow=true;outN(m,.05);eg.add(m);return m};
   lath([[.64,-.5],[.8,-.34],[.94,-.08],[1,.2],[1,.34]],lv.eng);lath([[1,.34],[.98,.43],[.92,.49],[.83,.5],[.79,.45]],lv.lip);
   {const geo=flat(new T.CircleGeometry(Re*.8,28).rotateX(-Math.PI/2));const m=new T.Mesh(geo,MX('#3d3654'));m.position.y=len*.44;eg.add(m)}
   {const m=new T.Mesh(new T.ConeGeometry(Re*.3,Re*.55,18),MX('#efe9f8'));m.position.y=len*.44+Re*.27;eg.add(m)}
   {const m=new T.Mesh(new T.CylinderGeometry(Re*.5,Re*.4,len*.2,20),MX('#d9d2e8'));m.position.y=-len*.58;eg.add(m);const c2=new T.Mesh(new T.ConeGeometry(Re*.3,Re*.6,16),MX('#bdb4d2'));c2.rotation.x=Math.PI;c2.position.y=-len*.68-Re*.3;eg.add(c2)}
   if(e.chev)for(let k=0;k<14;k++){const a=k/14*Math.PI*2;const m=new T.Mesh(new T.ConeGeometry(Re*.1,Re*.26,3),MX(lv.eng));m.rotation.x=Math.PI;m.position.set(Math.cos(a)*Re*.62,-len*.5-Re*.1,Math.sin(a)*Re*.62);eg.add(m)}
   eg.rotation.z=-Math.PI/2;eg.position.set(ex,ey,sd*z);g.add(eg);
   {const wyz=WY(z),h=wyz-(ey+Re*.7)+.5;const m=jm(g,new T.BoxGeometry(len*.72,h,Re*.32),WG,{ot:.04});m.position.set(ex-len*.05,ey+Re*.7+h/2-.1,sd*z)}}}
 /* 바퀴 */
 const G=o.gear,gy=Math.min(-R*hf-G.h*1.15,engBot-.6),rw=G.rw*1.4,xm=w.xr-w.c0*.62;
 const tireM=MX('#4a4060'),hubM=MX(lv.eng),legM=MX('#c9c2da');
 const wheel=(x,y,z,r)=>{const t=new T.Mesh(new T.CylinderGeometry(r,r,r*.75,16),tireM);t.rotation.x=Math.PI/2;t.position.set(x,y,z);t.castShadow=true;g.add(t);const h=new T.Mesh(new T.CylinderGeometry(r*.48,r*.48,r*.78,12),hubM);h.rotation.x=Math.PI/2;h.position.set(x,y,z);g.add(h)};
 const leg=(x,z,y0,y1)=>{const m=new T.Mesh(new T.CylinderGeometry(.24,.24,y0-y1,8),legM);m.position.set(x,(y0+y1)/2,z);m.castShadow=true;g.add(m)};
 for(const L of G.legs)for(const sd of[1,-1]){const x=xm+L.dx,z=sd*L.z,ay=gy+rw,sp=rw*2.15;leg(x,z,yw+.2,ay);
  if(L.ax>1){const bm=new T.Mesh(new T.BoxGeometry(sp*(L.ax-1)+.4,.3,.36),legM);bm.position.set(x,ay,z);g.add(bm)}
  for(let k=0;k<L.ax;k++){const wx=x+(k-(L.ax-1)/2)*sp;for(const s2 of[1,-1])wheel(wx,ay,z+s2*(rw*.48+.16),rw)}}
 const ngx=xb+Ln*.08,rn=rw*.72;leg(ngx,0,-R*hf*.6,gy+rn);for(const s2 of[1,-1])wheel(ngx,gy+rn,s2*(rn*.45+.1),rn);
 /* 동체 그림 붙이기 */
 const DM={win:MX('#3d4a6a',{dec:1}),door:MX('#e4dcef',{dec:1}),st:MX(lv.st,{dec:1}),ln:MX(lv.ln,{dec:1}),tl:MX(lv.tail,{dec:1}),ck:MX('#3d4a6a',{dec:1}),ck2:MX('#4b5a80',{dec:1}),mask:MX('#2a2230',{dec:1})};
 for(const k of ['st','tl','ln','door','win','mask','ck','ck2'])if(DEC[k]){const m=new T.Mesh(gNew(DEC[k].P,null,DEC[k].N),DM[k]);m.receiveShadow=true;m.renderOrder=1;g.add(m)}
 g.userData.y0=-gy;g.userData.type=type;g.userData.nose=ngx;g.userData.realL=o.L;g.userData.span=w.b*2;
 return jetMerge(g)}
/* 같은 재질끼리 합쳐서 그리기 횟수 줄이기 (비행기 1대 ≈ 20번) */
function jetMerge(g){g.updateMatrixWorld(true);const B={},inv=new T.Matrix4().copy(g.matrixWorld).invert();
 g.traverse(m=>{if(!m.isMesh)return;let geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();if(!geo.attributes.normal)geo.computeVertexNormals();for(const k of Object.keys(geo.attributes))if(k!=='position'&&k!=='normal')geo.deleteAttribute(k);const mt=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld);geo.applyMatrix4(mt);
  if(mt.determinant()<0){const p=geo.attributes.position.array,n=geo.attributes.normal.array;for(let i=0;i<p.length;i+=9)for(const A of[p,n])for(let j=0;j<3;j++){const t=A[i+3+j];A[i+3+j]=A[i+6+j];A[i+6+j]=t}}
  const k=m.material.uuid;(B[k]=B[k]||{mat:m.material,P:[],N:[],sh:m.castShadow,ro:m.renderOrder}).P.push(geo.attributes.position.array);B[k].N.push(geo.attributes.normal.array)});
 const out=new T.Group();for(const k in B){const b=B[k];const cat=a=>{let n=0;for(const x of a)n+=x.length;const r=new Float32Array(n);let o=0;for(const x of a){r.set(x,o);o+=x.length}return r};const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(cat(b.P),3));geo.setAttribute('normal',new T.BufferAttribute(cat(b.N),3));const m=new T.Mesh(geo,b.mat);m.castShadow=b.mat!==OUT&&b.sh&&!b.mat.polygonOffset;m.receiveShadow=b.mat!==OUT;m.renderOrder=b.ro||0;out.add(m)}
 out.userData=g.userData;return out}

/* ==== ✈ 전투기 5종 (v261) — 박물관 '전투기 복원'용. 5-2_항공기_사진 그림(은빛 몸체 + 파스텔 띠 + 꼬리 초승달) + 실제 기종 특징. 단위 m(실제 크기), 기수 +x ====
   · A-37B: 짧고 통통한 몸, 나란히 앉는 넓은 캐노피, 날개 뿌리 공기흡입구, 곧은 날개 + 날개끝 연료탱크
   · F-4D: 크고 길쭉, 뾰족한 레이돔, 앞뒤 2인 캐노피, 큰 옆 흡입구, 바깥 날개만 위로 12° 꺾임, 아래로 처진(23°) 수평꼬리, 쌍발 배기구
   · F-51D(머스탱): 프로펠러 4날 + 노란 스피너, 배 아래 냉각기 통, 물방울 캐노피, 꼬리바퀴(앉으면 기수가 들림)
   · F-5A: 길고 뾰족한 상어 코, 작은 날개 + 날개끝 탱크, 옆 흡입구, 쌍발 배기구
   · F-86F(세이버): 코 앞 동그란 흡입구, 뒤로 젖힌 날개, 물방울 캐노피
   실제 크기(길이×날개폭×높이 m): A-37B 8.93×10.93×2.70 · F-4D 19.2×11.7×5.02 · F-51D 9.83×11.28×4.17 · F-5A 14.38×7.70×4.01 · F-86F 11.44×11.31×4.5 */
const FT={
 a37:{n:'A-37B 드래곤플라이',acc:'#f4a6c7',acc2:'#c9b8ee',
  P:[[-4.45,.18,.42,.2],[-3.6,.36,.55,-.18],[-2,.6,.78,-.5],[0,.8,.86,-.62],[1.6,.8,.84,-.6],[3,.66,.64,-.48],[3.9,.48,.42,-.36],[4.35,.26,.16,-.2],[4.47,.06,-.02,-.08]],
  can:{x0:-.2,x1:2.7,w:.74,h:.66,bows:[.4,-.35]},seats:[[-.05,.36],[-.05,-.36]],panel:[.45,.62],
  wing:[[.75,1.55,2.1,-.32],[5.0,1.25,1.4,-.08]],tank:{len:2.7,r:.36},
  fin:{x:-2.2,c0:2.0,ct:1.0,h:1.9,sw:28},stab:{x:-2.9,b:2.3,c0:1.2,ct:.75,sw:8,y:.6,dh:0},
  nac:[{x0:-1.8,x1:1.6,r:.4,z:.7,y:-.28}],noz:[{x:-2.15,r:.3,z:.7,y:-.28}],
  gear:{h:.55,rw:.33,mz:1.55,mx:-.3,nx:3.2}},
 f4d:{n:'F-4D 팬텀',acc:'#b9a2ec',acc2:'#a8e3d8',
  P:[[-9.6,.66,.55,-.32],[-8.4,.95,.8,-.6],[-5,1.2,.95,-.8],[-1,1.3,1.02,-.88],[2.5,1.15,1.05,-.84],[4.6,.82,.95,-.68],[6.6,.62,.7,-.52],[8.4,.4,.34,-.3],[9.3,.16,.06,-.1],[9.6,.04,-.02,-.04]],
  can:{x0:2.2,x1:7.0,w:.56,h:.6,bows:[.55,.05,-.5]},seats:[[.38,0],[-.32,0]],
  wing:[[1.1,3.2,6.8,-.42],[3.9,.4,3.6,-.42],[5.86,-1.6,1.45,.0]],dog:1,
  fin:{x:-5.2,c0:4.6,ct:1.3,h:3.3,sw:52},stab:{x:-7.5,b:2.75,c0:2.6,ct:1.0,sw:43,yTop:-.18,dh:-23},
  intake:{x0:.2,x1:4.9,w:.86,h:1.35,z:1.42,y:-.1},noz:[{x:-10.05,r:.48,z:.5,y:-.08},{x:-10.05,r:.48,z:-.5,y:-.08,one:1}],
  gear:{h:1.2,rw:.45,mz:2.7,mx:-1.4,nx:6.6}},
 f51:{n:'F-51D 머스탱',acc:'#8fd8c6',acc2:'#c9b8ee',prop:1,
  P:[[-4.9,.08,.42,.24],[-4.2,.22,.5,-.08],[-2.6,.4,.62,-.38],[-.6,.5,.66,-.58],[1.2,.52,.64,-.6],[2.8,.5,.6,-.56],[3.9,.46,.5,-.5],[4.45,.42,.44,-.44]],
  can:{x0:-.1,x1:1.7,w:.4,h:.52,bows:[.45]},seats:[[-.05,0]],
  wing:[[.5,1.75,2.7,-.48],[5.64,.85,1.15,-.06]],scoop:1,
  fin:{x:-3.2,c0:1.8,ct:.9,h:1.55,sw:22,dorsal:1.6},stab:{x:-3.9,b:2.05,c0:1.25,ct:.7,sw:6,y:.24,dh:0},
  gear:{h:1.15,rw:.45,mz:1.8,mx:1.2,tail:-4.3}},
 f5a:{n:'F-5A 프리덤 파이터',acc:'#86d0cf',acc2:'#f4a6c7',
  P:[[-7.2,.55,.46,-.34],[-5.8,.66,.64,-.5],[-2.5,.74,.68,-.58],[0,.74,.68,-.58],[2,.62,.72,-.52],[3.6,.5,.62,-.44],[5.2,.36,.34,-.32],[6.5,.2,.14,-.16],[7.1,.06,.02,-.04],[7.19,.02,-.01,-.02]],
  can:{x0:1.9,x1:4.2,w:.38,h:.5,bows:[.45,-.1]},seats:[[0,0]],
  wing:[[.6,.6,4.3,-.28],[3.55,-1.7,1.0,-.18]],tank:{len:2.9,r:.28},
  fin:{x:-3.4,c0:3.1,ct:.95,h:2.35,sw:40},stab:{x:-6.2,b:2.1,c0:1.6,ct:.7,sw:30,y:-.05,dh:0},
  intake:{x0:-1.6,x1:1.5,w:.62,h:.8,z:.78,y:-.06},noz:[{x:-7.55,r:.3,z:.27,y:-.02},{x:-7.55,r:.3,z:-.27,y:-.02,one:1}],
  gear:{h:1.15,rw:.33,mz:1.35,mx:-1.6,nx:3.9}},
 f86:{n:'F-86F 세이버',acc:'#e88cc0',acc2:'#c9b8ee',
  P:[[-5.7,.36,.36,-.36],[-4.6,.5,.56,-.5],[-2.2,.72,.8,-.7],[0,.78,.84,-.76],[2.2,.76,.8,-.74],[4.2,.66,.66,-.64],[5.3,.56,.52,-.54],[5.72,.52,.46,-.5]],
  can:{x0:1.0,x1:3.2,w:.42,h:.58,bows:[.45]},seats:[[-.05,0]],noseIn:1,
  wing:[[.7,1.4,3.3,-.34],[5.66,-2.6,1.3,-.06]],
  fin:{x:-2.9,c0:2.6,ct:1.0,h:2.5,sw:42},stab:{x:-4.6,b:2.5,c0:1.5,ct:.7,sw:35,y:.12,dh:0},
  noz:[{x:-6.05,r:.34,z:0,y:0}],
  gear:{h:1.05,rw:.38,mz:1.25,mx:-.6,nx:3.9}}};
/* 캐노피 유리: 헬기 앞창과 같은 재질 (Phong + 하얀 반사광) */
const GLC={};function GLS(col,sh){const k=col+sh;if(!GLC[k])GLC[k]=new T.MeshPhongMaterial({color:new T.Color(col).convertSRGBToLinear(),specular:new T.Color('#ffffff').convertSRGBToLinear(),shininess:sh});return GLC[k]}
const SILV='#e8e2ef',SILW='#efebf5',DKN='#3d3654';
/* 은빛 금속 (그림처럼 반짝이는 은색에 분홍·보라 기운): Phong + 반사광. 툰 외곽선은 그대로 */
const MPC={};function MP(col){if(!MPC[col])MPC[col]=new T.MeshPhongMaterial({color:new T.Color(col).convertSRGBToLinear(),specular:new T.Color('#fff4fb').convertSRGBToLinear(),shininess:55});return MPC[col]}
const GLASS=new T.MeshPhongMaterial({color:new T.Color('#a9b4f2').convertSRGBToLinear(),specular:new T.Color('#ffffff'),shininess:140,transparent:true,opacity:.62,depthWrite:false});
function fighterModel(type,col){const o=FT[type],g=new T.Group(),acc=col||o.acc,acc2=o.acc2;
 /* 몸통 선: 기준점을 매끈한 3차 곡선(PCHIP)으로 이음 — 예전 코사인 방식은 점마다 기울기가 0이 돼서 몸통이 쭈글쭈글했음 (12/2) */
 const P=o.P,n=P.length,SL=[1,2,3].map(j=>{const h=[],d=[],m=new Array(n).fill(0);for(let i=0;i<n-1;i++){h.push(P[i+1][0]-P[i][0]);d.push((P[i+1][j]-P[i][j])/h[i])}m[0]=d[0];m[n-1]=d[n-2];
  for(let i=1;i<n-1;i++){if(d[i-1]*d[i]<=0){m[i]=0;continue}const w1=2*h[i]+h[i-1],w2=h[i]+2*h[i-1];m[i]=(w1+w2)/(w1/d[i-1]+w2/d[i])}return m});
 const ip=(x,j)=>{if(x<=P[0][0])return P[0][j];for(let i=0;i<n-1;i++)if(x<=P[i+1][0]){const h=P[i+1][0]-P[i][0],t=(x-P[i][0])/h,m=SL[j-1],t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*P[i][j]+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*P[i+1][j]+(t3-t2)*h*m[i+1]}return P[n-1][j]};
 const CH=1.15;/* 그림처럼 장난감 같이 통통하게 */const ring=x=>{const w=ip(x,1)*CH,tp=ip(x,2),bt=ip(x,3);return {w,yc:(tp+bt)/2,h:Math.max(.02,(tp-bt)/2*CH)}};
 const SP=(x,th,out)=>{const r=ring(x);return (out||JV()).set(x,r.yc+r.h*Math.cos(th),r.w*Math.sin(th))};
 const NRM=(x,th)=>{const e=.02;const a=SP(x+e,th),b=SP(x-e,th),c=SP(x,th+e),d=SP(x,th-e);const n=JV().crossVectors(c.sub(d),a.sub(b));return n.lengthSq()<1e-12?JV(1,0,0):n.normalize()};
 const top=x=>{const r=ring(x);return r.yc+r.h},x0=P[0][0],x1=P[P.length-1][0];
 /* 몸통 */
 {const xs=[];const n=70;for(let i=0;i<=n;i++)xs.push(x0+(x1-x0)*(.002+.996*i/n));const M=32,Pp=[],I=[],tv=JV();for(const x of xs)for(let k=0;k<M;k++){SP(x,k/M*Math.PI*2,tv);Pp.push(tv.x,tv.y,tv.z)}
  const nr=xs.length;for(let r=0;r<nr-1;r++)for(let k=0;k<M;k++){const a=r*M+k,b=r*M+(k+1)%M,c=a+M,d=b+M;I.push(a,b,c,b,d,c)}
  const t0=Pp.length/3;{const r=ring(x0);Pp.push(x0,r.yc,0)}for(let k=0;k<M;k++)I.push(t0,(k+1)%M,k);const t1=Pp.length/3;{const r=ring(x1);Pp.push(x1,r.yc,0)}const L0=(nr-1)*M;for(let k=0;k<M;k++)I.push(t1,L0+k,L0+(k+1)%M);
  jm(g,gNew(Pp,I),SILV,{ot:.035,mat:MP(SILV)})}
 /* 몸통 둘레 띠 (뒤쪽 파스텔 두 줄) + 기수 끝 색 */
 const band=(xa,xb,c,eps)=>{const Pp=[],N=[],I=[],M=32,n=3;for(let i=0;i<=n;i++){const x=xa+(xb-xa)*i/n;for(let k=0;k<=M;k++){const th=k/M*Math.PI*2;const v=SP(x,th),nn=NRM(x,th);v.addScaledVector(nn,eps||.02);Pp.push(v.x,v.y,v.z);N.push(nn.x,nn.y,nn.z)}}for(let i=0;i<n;i++)for(let k=0;k<M;k++){const a=i*(M+1)+k,b=a+1,c2=a+M+1,d=c2+1;I.push(a,b,c2,b,d,c2)}
  const m=new T.Mesh(gNew(Pp,I,N),MX(c,{dec:1}));m.receiveShadow=true;g.add(m)};
 const L=x1-x0;band(x0+L*.2,x0+L*.25,acc);band(x0+L*.265,x0+L*.285,acc2);/* 그림의 가는 분홍 판 줄 */for(const k of (o.panel||[.42,.6,.78]))band(x0+L*k,x0+L*k+.035,'#eab9d2',.015);
 /* 캐노피: 물방울(앞은 둥글고 뒤로 길게 빠짐) 투명 유리 + 은색 틀(앞창 틀·가운데 틀·뒤 틀) + 안에 좌석 */
 {const c=o.can,xc=(c.x0+c.x1)/2,hl=(c.x1-c.x0)/2,yb=top(xc)-.1;const pts=[];for(let i=0;i<=24;i++){const t=i/24;const r=Math.pow(Math.sin(Math.PI*Math.pow(t,.78)),.62);pts.push(new T.Vector2(Math.max(1e-3,r),-1+2*t))}
  const lg=new T.LatheGeometry(pts,32);lg.rotateZ(-Math.PI/2);lg.scale(hl,c.h,c.w);const gl=new T.Mesh(lg,GLASS);gl.position.set(xc,yb,0);gl.renderOrder=4;g.add(gl);
  const sec=u=>{/* u: -1(뒤)~1(앞) 자리의 유리 단면 반지름 */const t=(u+1)/2;return Math.pow(Math.sin(Math.PI*Math.pow(t,.78)),.62)};
  for(const u of (o.can.bows||[.42,-.05])){const k=sec(u);const fr=new T.Mesh(new T.TorusGeometry(1,.028/Math.max(.3,c.w*k),6,24,Math.PI),MP('#c9bfd8'));fr.scale.set(c.w*k*1.02,c.h*k*1.02,1);fr.rotation.y=Math.PI/2;fr.position.set(xc+u*hl,yb,0);g.add(fr)}
  /* 아래 테두리 */{const fr=new T.Mesh(new T.TorusGeometry(1,.035,5,48),MP('#c9bfd8'));fr.scale.set(hl*.96,c.w*.98,1);fr.rotation.x=Math.PI/2;fr.position.set(xc,yb+.04,0);g.add(fr)}
  const seat=(x,z)=>{const sh=Math.min(.42,c.h*.62);const s=new T.Mesh(new T.BoxGeometry(.36,sh,.34),MX('#a998cf'));s.position.set(x-.08,yb+sh/2-.02,z);s.rotation.z=.2;g.add(s);const cu=new T.Mesh(new T.BoxGeometry(.4,.1,.36),MX('#c5b8e6'));cu.position.set(x+.08,yb+.06,z);g.add(cu)};
  for(const [sx,sz] of (o.seats||[[0,0]]))seat(xc+sx*hl,sz)}
 /* 날개 (오른쪽 단면들 → 거울) */
 const wst=o.wing.map(([z,xl,ch,y],i)=>{const nx=o.wing[i+1]||o.wing[i-1];const d=Math.atan2((nx[3]-y)*(o.wing[i+1]?1:-1),(nx[0]-z)*(o.wing[i+1]?1:-1));return {le:JV(xl,y,z),te:JV(xl-ch,y,z),n:JV(0,Math.cos(d),-Math.sin(d)),t:Math.max(.14,ch*.1)}});
 const wg=loft(wst);jm(g,wg,SILW,{ot:.03,mat:MP(SILW)});jm(g,mirZ(wg),SILW,{ot:.03,mat:MP(SILW)});
 if(o.dog){/* 팬텀: 접히는 자리 앞 톱니 */}
 const tip=o.wing[o.wing.length-1];
 if(o.tank)for(const sd of[1,-1]){const tx=tip[1]-tip[2]*.45,tz=sd*(tip[0]+o.tank.r*.55);const m=jm(g,new T.SphereGeometry(1,24,14),SILV,{ot:.03,mat:MP(SILV)});m.scale.set(o.tank.len/2,o.tank.r,o.tank.r);m.position.set(tx,tip[3],tz);
  const bd=new T.Mesh(new T.CylinderGeometry(o.tank.r*1.01,o.tank.r*1.01,.16,24,1,true),MX(acc));bd.rotation.z=Math.PI/2;bd.scale.set(1,1,1);bd.position.set(tx+o.tank.len*.12,tip[3],tz);g.add(bd)}
 /* 꼬리 날개: 아래 은빛 + 위 30% 색 */
 {const f=o.fin,y0=top(f.x-f.c0*.4)-.06,tS=Math.tan(f.sw*Math.PI/180),st=[];if(f.dorsal)st.push({le:JV(f.x+f.dorsal,top(f.x+f.dorsal)-.04,0),te:JV(f.x-f.c0,y0,0),n:JV(0,0,1),t:.12});
  const at=h=>{const k=h/f.h,c=f.c0+(f.ct-f.c0)*k,le=f.x-h*tS;return {le:JV(le,y0+h,0),te:JV(le-c,y0+h,0),n:JV(0,0,1),t:Math.max(.08,c*.08)}};
  st.push(at(f.dorsal?.35:0),at(f.h*.68));jm(g,loft(st),SILV,{ot:.03,mat:MP(SILV)});jm(g,loft([at(f.h*.68),at(f.h)]),acc,{ot:.03});
  /* 초승달 */const rr=f.h*.15,xh=f.x-f.h*.4*tS-(f.c0+(f.ct-f.c0)*.4)*.5,yh=y0+f.h*.42,th=Math.max(.08,f.c0*.08)*.25+.05;
  const cr=new T.Shape(),a1=.9,c=rr*.42,q=Math.hypot(rr*Math.cos(a1)-c,rr*Math.sin(a1)),b1=Math.atan2(rr*Math.sin(a1),rr*Math.cos(a1)-c);
  for(let i=0;i<=24;i++){const a=a1+(Math.PI*2-2*a1)*i/24;const x=rr*Math.cos(a),y=rr*Math.sin(a);i?cr.lineTo(x,y):cr.moveTo(x,y)}for(let i=0;i<=24;i++){const a=(Math.PI*2-b1)-(Math.PI*2-2*b1)*i/24;cr.lineTo(c+q*Math.cos(a),q*Math.sin(a))}
  for(const sd of[1,-1]){const m=new T.Mesh(new T.ShapeGeometry(cr),MX('#f8df92',{dec:1}));m.position.set(xh,yh,sd*th);m.rotation.z=.5;if(sd<0)m.rotation.y=Math.PI;g.add(m)}}
 {const s=o.stab,tS=Math.tan(s.sw*Math.PI/180),dh=Math.tan(s.dh*Math.PI/180),y=s.yTop!==undefined?top(s.x-s.c0*.4)+s.yTop:ring(s.x-s.c0*.4).yc+s.y,z0=ring(s.x-s.c0*.4).w*.6;
  const hg=loft([{le:JV(s.x,y,z0),te:JV(s.x-s.c0,y,z0),n:JV(0,1,0),t:s.c0*.07},{le:JV(s.x-(s.b-z0)*tS,y+(s.b-z0)*dh,s.b),te:JV(s.x-(s.b-z0)*tS-s.ct,y+(s.b-z0)*dh,s.b),n:JV(0,Math.cos(Math.atan(dh)),-Math.sin(Math.atan(dh))),t:s.ct*.07}]);jm(g,hg,SILW,{ot:.03,mat:MP(SILW)});jm(g,mirZ(hg),SILW,{ot:.03,mat:MP(SILW)})}
 /* 공기흡입구·엔진 덮개·배기구 */
 const dk=(x,y,z,r,ry)=>{const m=new T.Mesh(new T.CircleGeometry(1,24),MX(DKN));m.scale.set(r,ry||r,1);m.rotation.y=Math.PI/2;m.position.set(x,y,z);g.add(m)};
 /* 흡입구 통: 앞이 뚫린 통 + 둥근 입술 + 안쪽 어두운 면 (앞에서 보면 구멍) */
 const duct=(xa,xb,ry,rz,y,z)=>{const len=xb-xa,pts=[[.25,-.5],[.62,-.3],[.9,-.05],[1,.25],[1,.5]].map(p=>new T.Vector2(p[0],p[1]*len));const lg=new T.LatheGeometry(pts,28);lg.rotateZ(-Math.PI/2);lg.scale(1,ry,rz);
  const m=new T.Mesh(lg,MP(SILV).clone());m.material.side=T.DoubleSide;m.position.set((xa+xb)/2,y,z);m.castShadow=true;outN(m,.03);g.add(m);
  const lip=new T.Mesh(new T.TorusGeometry(1,.07,8,28),MP(SILW));lip.scale.set(rz,ry,1);lip.rotation.y=Math.PI/2;lip.position.set(xb,y,z);g.add(lip);
  const d=new T.Mesh(new T.CircleGeometry(1,28),MX(DKN));d.scale.set(rz*.97,ry*.97,1);d.rotation.y=Math.PI/2;d.position.set(xb-Math.min(.35,len*.12),y,z);g.add(d)};
 if(o.noseIn){const r=ring(x1);dk(x1+.02,r.yc,0,r.w*.8,r.h*.8);const lip=new T.Mesh(new T.TorusGeometry(1,.09,8,32),MP(SILW));lip.scale.set(r.w*.86,r.h*.86,1);lip.rotation.y=Math.PI/2;lip.position.set(x1-.02,r.yc,0);g.add(lip)}
 if(o.nac)for(const nc of o.nac)for(const sd of[1,-1]){const m=jm(g,new T.SphereGeometry(1,24,14,0,Math.PI*2,0,Math.PI),SILV,{ot:.03,mat:MP(SILV)});m.scale.set((nc.x1-nc.x0)/2*.82,nc.r*.98,nc.r*.98);m.position.set(nc.x0+(nc.x1-nc.x0)*.41,nc.y,sd*nc.z);
  duct(nc.x1-(nc.x1-nc.x0)*.42,nc.x1+.12,nc.r*1.0,nc.r*1.0,nc.y,sd*nc.z)}
 if(o.intake)for(const sd of[1,-1]){/* 몸통 옆에 반쯤 묻힌 흡입구: 뒤는 몸에 녹아드는 볼록한 덮개, 앞은 뚫린 통 + 분리판 */const it=o.intake,len=it.x1-it.x0,ry=it.h/2,rz=it.w/2;
  const m=jm(g,new T.SphereGeometry(1,24,14),SILV,{ot:.03,mat:MP(SILV)});m.scale.set(len*.5,ry*.96,rz*.96);m.position.set(it.x0+len*.42,it.y,sd*it.z);
  duct(it.x1-len*.4,it.x1,ry,rz,it.y,sd*it.z);
  const sp=jm(g,new T.BoxGeometry(len*.32,it.h*.9,.05),SILW,{ot:.02,mat:MP(SILW)});sp.position.set(it.x1-len*.12,it.y,sd*(it.z-rz*1.05))}
 if(o.noz)for(const nz of o.noz){/* 배기구: 몸통 끝에서 밖으로 0.45m 나온 청동 통 + 테두리 + 안쪽 어두운 면 */const ln=1.2,xe=nz.x;const m=new T.Mesh(new T.CylinderGeometry(nz.r*.9,nz.r,ln,24,1,true),MP('#b8a08c'));m.material=m.material.clone();m.material.side=T.DoubleSide;m.rotation.z=Math.PI/2;m.position.set(xe+ln/2,nz.y,nz.z);m.castShadow=true;g.add(m);
  const rg=new T.Mesh(new T.TorusGeometry(nz.r*.9,.05,6,24),MP('#a08a78'));rg.rotation.y=Math.PI/2;rg.position.set(xe,nz.y,nz.z);g.add(rg);const d=new T.Mesh(new T.CircleGeometry(nz.r*.86,24),MX(DKN));d.rotation.y=-Math.PI/2;d.position.set(xe+.18,nz.y,nz.z);g.add(d)}
 if(o.scoop){const m=jm(g,new T.SphereGeometry(1,20,12),SILV,{ot:.03});m.scale.set(1.5,.38,.42);m.position.set(-1.2,ring(-1.2).yc-ring(-1.2).h+.05,0);dk(.25,ring(-1.2).yc-ring(-1.2).h+.02,0,.32,.24)}
 if(o.prop){for(const sd of[1,-1])for(let k=0;k<6;k++){const x=x1-.55-k*.3,r=ring(x);const m=new T.Mesh(new T.BoxGeometry(.18,.12,.14),MX('#6f6680'));m.position.set(x,r.yc+r.h*.25,sd*(r.w*.97));g.add(m)}}/* 머스탱 배기관 */
 /* 바퀴 */
 const G=o.gear,rw=G.rw*1.1,tireM=MX('#8a8498'),hubM=MP('#dcd6e4'),legM=MP('#d6d0de');let gy=-G.h-ring(G.mx).h+ring(G.mx).yc;
 const wheel=(x,y,z,r)=>{const t=new T.Mesh(new T.CylinderGeometry(r,r,r*.62,16),tireM);t.rotation.x=Math.PI/2;t.position.set(x,y,z);t.castShadow=true;g.add(t);const h=new T.Mesh(new T.CylinderGeometry(r*.5,r*.5,r*.66,12),hubM);h.rotation.x=Math.PI/2;h.position.set(x,y,z);g.add(h)};
 const leg=(x,z,y0,y1,rad)=>{const m=new T.Mesh(new T.CylinderGeometry(rad||.1,rad||.1,y0-y1,8),legM);m.position.set(x,(y0+y1)/2,z);m.castShadow=true;g.add(m)};
 for(const sd of[1,-1]){const yt=ring(G.mx).yc-ring(G.mx).h*.3;leg(G.mx,sd*G.mz,yt,gy+rw);wheel(G.mx,gy+rw,sd*(G.mz+rw*.3),rw);const dr=new T.Mesh(new T.BoxGeometry(rw*1.6,(yt-gy-rw)*.7,.05),MP(SILW));dr.position.set(G.mx,(yt+gy+rw)/2+.1,sd*(G.mz-.16));g.add(dr)}/* 바퀴 덮개 */
 if(G.nx){const rn=rw*.78;leg(G.nx,0,ring(G.nx).yc,gy+rn,.07);wheel(G.nx,gy+rn,0,rn)}
 const TAIL_A=11*Math.PI/180;/* 머스탱이 땅에 앉았을 때 기수가 들린 각도 약 11° */let tailOn=false;if(G.tail){const rt=.2,yb=ring(G.tail).yc-ring(G.tail).h,wb=gy+(G.mx-G.tail)*Math.tan(TAIL_A);leg(G.tail,0,yb+.05,wb+rt,.05);wheel(G.tail,wb+rt,0,rt);tailOn=true}
 /* 프로펠러 (머스탱): 노란 스피너 + 4날, 따로 돌도록 합치기 전에 빼 둠 */
 let prop=null;if(o.prop){prop=new T.Group();prop.position.set(x1+.05,ring(x1).yc,0);const sp=new T.Mesh(new T.ConeGeometry(.42,.95,20),MX('#f6d47a'));sp.rotation.z=-Math.PI/2;sp.position.x=.4;outN(sp,.03);prop.add(sp);
  for(let k=0;k<4;k++){const h=new T.Group();h.rotation.x=k/4*Math.PI*2+.4;const bl=blade(1.65,.36,.08,'#d9d6e6');bl.position.y=.18;h.add(bl);prop.add(h)}pdisc(prop,1.8)}
 g.userData.type=type;
 const out=jetMerge(g);
 if(prop){out.add(prop);out.userData.props=[prop]}
 /* 꼬리바퀴 비행기: 앞바퀴·꼬리바퀴 바닥에 닿게 기수를 들어 올림 */
 if(tailOn){/* 주바퀴 닿는 점을 축으로 기수를 들어 꼬리바퀴도 땅에 닿게 */const pv=new T.Group(),rot=new T.Group();out.position.set(-G.mx,-gy,0);rot.add(out);rot.rotation.z=TAIL_A;rot.position.set(G.mx,gy,0);pv.add(rot);pv.userData=Object.assign({},out.userData,{y0:-gy});return pv}
 out.userData.y0=-gy;return out}

/* 별빛 6호 F-4E 팬텀 II (12/2): F-4D 몸체에 기수만 길고 뾰족하게 + 턱 아래 기관포 덮개(아래로 더 처짐). 박물관 앞 No.6 단상에 '돌아올' 기체 — 지금은 빈 단상만 */
FT.f4e=Object.assign({},FT.f4d,{n:'F-4E 팬텀 II · 별빛 6호',acc:'#f2c46b',acc2:'#9fb8f0',
  P:[[-9.6,.66,.55,-.32],[-8.4,.95,.8,-.6],[-5,1.2,.95,-.8],[-1,1.3,1.02,-.88],[2.5,1.15,1.05,-.86],[4.6,.82,.95,-.78],[6.6,.6,.66,-.7],[8.6,.42,.38,-.56],[9.9,.22,.18,-.36],[10.55,.07,.05,-.12],[10.7,.02,-.02,-.04]],
  gear:Object.assign({},FT.f4d.gear,{nx:6.9})});

window.ACM={ac:acModel,ga:gaModel,ACT,JT,FT,jet:jetModel,fighter:fighterModel};})();
