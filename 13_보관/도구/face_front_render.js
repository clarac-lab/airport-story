const pp=require('/opt/npm-tools/node_modules/puppeteer-core');(async()=>{const b=await pp.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:900000,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--user-data-dir=/tmp/prof/ud_face']});
 const p=await b.newPage();await p.setViewport({width:900,height:600});await p.goto('http://127.0.0.1:8765/cmp_new.html#q=low',{waitUntil:'domcontentloaded',timeout:90000});
 for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,2500));if(await p.evaluate(()=>!document.getElementById('ldO')&&window.__meFoot))break}
 await new Promise(r=>setTimeout(r,5000));
 const res=await p.evaluate(async()=>{let mm=null;window.__S.traverse(o=>{if(o.isMesh&&o.material&&o.material.customProgramCacheKey&&o.material.customProgramCacheKey()==='me6')mm=o});
  const N=1024;const sc=new THREE.Scene();sc.background=new THREE.Color('#ffffff');
  const g=mm.geometry;const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:mm.material.map}));mesh.scale.copy(mm.scale);mesh.position.copy(mm.position);mesh.rotation.copy(mm.rotation);sc.add(mesh);
  /* 주인공 기준(회전 0): 정면 = +z. 머리 가운데쯤 */
  const H=5.4,cy=3.95,w=2.5;const cam=new THREE.OrthographicCamera(-w/2,w/2,w/2,-w/2,.1,50);cam.position.set(0,cy,20);cam.lookAt(0,cy,0);
  const r=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});r.setSize(N,N);r.outputEncoding=THREE.sRGBEncoding;r.render(sc,cam);const img=r.domElement.toDataURL('image/png');
  /* 좌표 지도: 픽셀마다 텍스처 좌표(u,v) */
  const um=new THREE.ShaderMaterial({vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vU;void main(){gl_FragColor=vec4(vU,1.,1.);}'});
  mesh.material=um;sc.background=new THREE.Color(0,0,0);const rt=new THREE.WebGLRenderTarget(N,N,{type:THREE.FloatType,format:THREE.RGBAFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
  r.outputEncoding=THREE.LinearEncoding;r.setRenderTarget(rt);r.render(sc,cam);const buf=new Float32Array(N*N*4);r.readRenderTargetPixels(rt,0,0,N,N,buf);
  const uv=new Float32Array(N*N*3);for(let i=0;i<N*N;i++){uv[i*3]=buf[i*4];uv[i*3+1]=buf[i*4+1];uv[i*3+2]=buf[i*4+2]}
  let s='';const u8=new Uint8Array(uv.buffer);for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));
  return {img,uv:btoa(s),flipY:mm.material.map.flipY}});
 require('fs').writeFileSync('/tmp/acimg/face_front.png',Buffer.from(res.img.split(',')[1],'base64'));require('fs').writeFileSync('/tmp/bal/face_uv.bin',Buffer.from(res.uv,'base64'));console.log('ok flipY',res.flipY);await b.close()})();
