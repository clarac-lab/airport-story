/* 작은 동물들: 기본 도형으로 만든 클레이 스타일 (날개·다리·꼬리 따로 → 움직임 가능) */
window.CRIT=(()=>{const T=THREE;
 const M={};const mat=c=>M[c]||(M[c]=new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:.82,metalness:0}));
 const vmat=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:0});
 const blob=(r,sx,sy,sz,c,seg)=>{const m=new T.Mesh(new T.SphereGeometry(r,seg||28,Math.round((seg||28)*.7)),mat(c));m.scale.set(sx,sy,sz);m.castShadow=true;return m};
 const at=(o,x,y,z,rx,ry,rz)=>{o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,rz||0);return o};
 /* 두 색 몸통: fn(x,y,z)→0..1 (1이면 c2) */
 const two=(r,sx,sy,sz,c1,c2,fn)=>{const g=new T.SphereGeometry(r,36,26),p=g.attributes.position,a=new T.Color(c1).convertSRGBToLinear(),b=new T.Color(c2).convertSRGBToLinear(),col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const k=fn(p.getX(i)/r,p.getY(i)/r,p.getZ(i)/r);col[i*3]=a.r+(b.r-a.r)*k;col[i*3+1]=a.g+(b.g-a.g)*k;col[i*3+2]=a.b+(b.b-a.b)*k}
  g.setAttribute('color',new T.BufferAttribute(col,3));const m=new T.Mesh(g,vmat);m.scale.set(sx,sy,sz);m.castShadow=true;return m};
 const ss=(e0,e1,x)=>{const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t)};
 /* ---- 새: 앞 = -X ----
    sp: 참새 / pg: 비둘기 / mg: 까치 */
 const BIRD={sp:{top:'#d6844b',bel:'#f8e4bd',wing:'#d6844b',tip1:'#b9693f',tip2:'#8e5a46',beak:'#a06e50',leg:'#8d5e42',tail:'#d6844b',tailL:.5,eye:'#4a3438'},
  pg:{top:'#c6c4d8',bel:'#c6c4d8',hood:'#9d9cbf',wing:'#d3d2e3',beak:'#ea8f9c',cere:'#f7d9df',leg:'#ef93a2',tail:'#c6c4d8',tailL:.48,eye:'#4a3438',stripe:'#a9a8c0'},
  mg:{top:'#514c58',bel:'#f4e6c9',wing:'#514c58',patch:'#f4e6c9',beak:'#4b4045',leg:'#3e3a42',tail:'#6b6676',tailL:1.05,eye:'#3a2a30'}};
 const bird=(k)=>{const S=BIRD[k],g=new T.Group();
  /* 몸통(머리 포함, 세로로 긴 달걀) */
  const fn=k==='pg'?(x,y,z)=>0:(x,y,z)=>{const b=-.18-.17*x;return ss(b+.07,b-.07,y)};
  let body;if(k==='pg'){body=two(1,.95,1.15,.9,S.hood,S.top,(x,y,z)=>ss(.22-.12*x,.08-.12*x,y))}else body=two(1,.95,1.15,.9,S.top,S.bel,fn);body.position.y=1.45;g.add(body);
  
  /* 부리 (살짝 아래로) */const bk=new T.Mesh(new T.ConeGeometry(.2,.42,16),mat(S.beak));at(bk,-1.05,1.67,0,0,0,Math.PI/2+.25);bk.castShadow=true;g.add(bk);
  if(S.cere){const c=blob(.12,1.1,.85,1.25,S.cere);at(c,-.94,1.85,0);g.add(c)}
  /* 눈 */for(const s of[-1,1]){const e=blob(.12,.7,1.1,.7,S.eye,16);at(e,-.55,1.87,.64*s);g.add(e)}
  /* 날개: 어깨 축(피벗)에 붙여 퍼덕일 수 있게 */
  const wings=[];for(const s of[-1,1]){const pv=new T.Group();at(pv,0,1.65,.8*s);const w=blob(1,.6,.55,.15,S.wing);at(w,.32,-.35,.02*s,0,0,-.35);pv.add(w);
   if(S.patch){const p=blob(1,.4,.42,.12,S.patch);at(p,.12,-.18,.08*s,0,0,-.2);pv.add(p)}
   if(S.stripe)for(const dx of[.5,.66]){const st=blob(1,.05,.34,.08,S.stripe);at(st,dx,-.48,.1*s,0,0,-.5);pv.add(st)}
   if(k==='sp'){for(let i=0;i<3;i++){const f=blob(1,.36,.12,.11,i?S.tip2:S.tip1);at(f,.78+i*.02,-.62-i*.12,.08*s,0,0,-.5-i*.12);pv.add(f)}}
   pv.userData.s=s;g.add(pv);wings.push(pv)}
  /* 꼬리 */const tail=new T.Group();at(tail,.82,1.2,0);if(k==='mg'){const t=blob(1,S.tailL,.13,.2,S.tail);at(t,S.tailL*.82,.6,0,0,0,.72);tail.add(t)}else{for(let i=-1;i<=1;i++){const t=blob(1,S.tailL,.13,.15,S.tail);at(t,S.tailL*.7,.1+i*.05,i*.15,0,i*.25,.18);tail.add(t)}}g.add(tail);
  /* 다리·발 (더 길게) */const legs=[];for(const s of[-1,1]){const lg=new T.Group();at(lg,.05,.38,.3*s);const l=new T.Mesh(new T.CylinderGeometry(.07,.07,.7,10),mat(S.leg));l.castShadow=true;lg.add(l);const f=blob(1,.24,.085,.11,S.leg);at(f,-.14,-.35,0);lg.add(f);if(k==='pg'){for(const dz of[-.1,.1]){const t2=blob(1,.17,.075,.075,S.leg);at(t2,-.18,-.35,dz,0,dz*4,0);lg.add(t2)}}g.add(lg);legs.push(lg)}
  g.userData={kind:k,body,wings,tail,legs,ph:Math.random()*6};return g};
 /* 움직임: mode 'idle'(종종·쪼기) / 'fly'(퍼덕) */
 const animBird=(b,t,mode)=>{const u=b.userData,p=u.ph;if(mode==='fly'){const f=Math.sin(t*22+p);u.wings.forEach(w=>w.rotation.x=w.userData.s*(.25+f*.9));u.legs.forEach(l=>l.rotation.z=.6);u.body.rotation.z=0;return}
  const peck=Math.max(0,Math.sin(t*1.7+p))**12;u.body.rotation.z=peck*.5;u.wings.forEach(w=>w.rotation.x=w.userData.s*.04*Math.sin(t*3+p));u.tail.rotation.z=.08*Math.sin(t*5+p);u.legs.forEach(l=>l.rotation.z=0)};
 return {bird,animBird}})();
