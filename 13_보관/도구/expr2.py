"""표정 그림(챗GPT로 뽑은 정면 얼굴)을 새 모델 텍스처에 '텍셀 기준'으로 정확히 옮김.
 1) 정면 직교 렌더(키 5.4 틀 x[-1.25,1.25] y[2.7,5.2])로 깊이·삼각형 번호 지도
 2) 얼굴 근처 삼각형을 UV 공간(텍스처 해상도)에서 그리며 텍셀마다 화면 위치를 구해, 정렬한 그림에서 그 자리 색을 가져옴(보이는 텍셀만)"""
import sys,numpy as np,cv2
sys.path.insert(0,'/home/claude/airport-story/13_보관/도구/fbx_to_skn');from verify_skn import dec
N=1024;TS=2048;SRC='/home/claude/airport-story/13_보관/표정_원본/'
P,U,I,si,sw,binv,clips=dec('/tmp/rig1/out/n3d_me.js');P=P*(5.4/1.6)
X=(P[:,0]+1.25)/2.5*N;Y=(5.2-P[:,1])/2.5*N;Z=P[:,2]
zb=np.full((N,N),-1e9);tid=np.full((N,N),-1,np.int32)
for ti,t in enumerate(I):
    xs,ys=X[t],Y[t];x0,x1=int(max(0,np.floor(xs.min()))),int(min(N-1,np.ceil(xs.max())));y0,y1=int(max(0,np.floor(ys.min()))),int(min(N-1,np.ceil(ys.max())))
    if x1<x0 or y1<y0: continue
    gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);d=(ys[1]-ys[2])*(xs[0]-xs[2])+(xs[2]-xs[1])*(ys[0]-ys[2])
    if abs(d)<1e-9: continue
    a=((ys[1]-ys[2])*(gx-xs[2])+(xs[2]-xs[1])*(gy-ys[2]))/d;b=((ys[2]-ys[0])*(gx-xs[2])+(xs[0]-xs[2])*(gy-ys[2]))/d;c=1-a-b
    m=(a>=-1e-4)&(b>=-1e-4)&(c>=-1e-4);z=a*Z[t[0]]+b*Z[t[1]]+c*Z[t[2]];sub=zb[y0:y1+1,x0:x1+1];w=m&(z>sub)
    sub[w]=z[w];tid[y0:y1+1,x0:x1+1][w]=ti
vis=np.zeros(len(I),bool);vis[np.unique(tid[tid>=0])]=True
tex_full=cv2.imread('/tmp/rig1/tex.jpg');base_tex=cv2.resize(tex_full,(TS,TS),interpolation=cv2.INTER_AREA).astype(np.float32)
# 텍셀 → 화면 위치 지도 (얼굴 근처 보이는 삼각형만)
mapX=np.full((TS,TS),-1,np.float32);mapY=np.full((TS,TS),-1,np.float32);ok=np.zeros((TS,TS),bool)
cx=(X[I].mean(1));cy=(Y[I].mean(1));sel=np.where(vis&(cx>100)&(cx<930)&(cy>380)&(cy<880))[0]
UX=U[:,0]*TS;UY=(1-U[:,1])*TS
for ti in sel:
    t=I[ti];us,vs=UX[t],UY[t];x0,x1=int(max(0,np.floor(us.min()))),int(min(TS-1,np.ceil(us.max())));y0,y1=int(max(0,np.floor(vs.min()))),int(min(TS-1,np.ceil(vs.max())))
    if x1<x0 or y1<y0 or (x1-x0)*(y1-y0)>40000: continue
    gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);d=(vs[1]-vs[2])*(us[0]-us[2])+(us[2]-us[1])*(vs[0]-vs[2])
    if abs(d)<1e-12: continue
    a=((vs[1]-vs[2])*(gx-us[2])+(us[2]-us[1])*(gy-vs[2]))/d;b=((vs[2]-vs[0])*(gx-us[2])+(us[0]-us[2])*(gy-vs[2]))/d;c=1-a-b
    m=(a>=-.02)&(b>=-.02)&(c>=-.02)
    sx=a*X[t[0]]+b*X[t[1]]+c*X[t[2]];sy=a*Y[t[0]]+b*Y[t[1]]+c*Y[t[2]];sz=a*Z[t[0]]+b*Z[t[1]]+c*Z[t[2]]
    ix=np.clip(sx.astype(int),0,N-1);iy=np.clip(sy.astype(int),0,N-1);m&=sz>=zb[iy,ix]-.03  # 그 자리에서 실제로 보이는 점만
    mapX[y0:y1+1,x0:x1+1][m]=sx[m];mapY[y0:y1+1,x0:x1+1][m]=sy[m];ok[y0:y1+1,x0:x1+1][m]=True
np.savez_compressed('/tmp/expr/texmap.npz',mapX=mapX,mapY=mapY,ok=ok)
def frontof(T):
    m=tid>=0;H=T.shape[0];img=np.full((N,N,3),255,np.float32);t=I[tid[m]]
    # 삼각형 중심 UV로 대충 (톤 맞춤용)
    uu=U[t].mean(1);img[m]=T[np.clip(((1-uu[:,1])*(H-1)).astype(int),0,H-1),np.clip((uu[:,0]*(H-1)).astype(int),0,H-1)];return img
front=np.clip(frontof(base_tex),0,255).astype(np.uint8);cv2.imwrite('/tmp/expr/new_front2.png',front)
def hair(im):
  h=cv2.cvtColor(im,cv2.COLOR_BGR2HSV);return ((h[...,1]>120)&((h[...,0]<8)|(h[...,0]>165))&(h[...,2]>175)).astype(np.uint8)
def align(im):
  im=cv2.resize(im,(N,N),interpolation=cv2.INTER_AREA);a=cv2.cvtColor(front,cv2.COLOR_BGR2GRAY).astype(np.float32)/255;b=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32)/255
  msk=np.zeros((N,N),np.uint8);cv2.rectangle(msk,(150,350),(870,880),1,-1);W=np.eye(2,3,dtype=np.float32)
  cc,W=cv2.findTransformECC(cv2.GaussianBlur(a,(0,0),2),cv2.GaussianBlur(b,(0,0),2),W,cv2.MOTION_AFFINE,(cv2.TERM_CRITERIA_EPS|cv2.TERM_CRITERIA_COUNT,300,1e-6),msk,5)
  return cv2.warpAffine(im,W,(N,N),flags=cv2.INTER_CUBIC+cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE),cc
EYE=[(322,585),(686,599)];MOUTH=(505,765)
def region(mouth):
  r=np.zeros((N,N),np.uint8)
  for k,e in enumerate(EYE):cv2.ellipse(r,(e[0]+(-22 if k==0 else 22),e[1]-8),(185,125),0,0,360,1,-1)
  if mouth:cv2.ellipse(r,MOUTH,(80,45),0,0,360,1,-1)
  return r
def tone(im,ref):
  ref8=np.clip(ref,0,255).astype(np.uint8);im8=np.clip(im,0,255).astype(np.uint8);vb=cv2.cvtColor(ref8,cv2.COLOR_BGR2HSV)[...,2];vi=cv2.cvtColor(im8,cv2.COLOR_BGR2HSV)[...,2]
  sk=((hair(im8)==0)&(hair(ref8)==0)&(vb>170)&(vi>170)&(np.abs(ref.mean(2)-im.mean(2))<40)).astype(np.float32)
  ex=np.zeros((N,N),np.uint8)
  for e in EYE:cv2.ellipse(ex,e,(150,95),0,0,360,1,-1)
  sk*=(ex==0);D=cv2.GaussianBlur((ref-im)*sk[...,None],(0,0),30);Ww=cv2.GaussianBlur(sk,(0,0),30);return np.clip(im+D/np.maximum(Ww,1e-3)[...,None],0,255)
def paint(tex_in,al8,mouth):
  im=tone(al8.astype(np.float32),frontof(tex_in));hr=cv2.dilate(hair(al8),np.ones((3,3),np.uint8))
  a=cv2.GaussianBlur(cv2.erode(((region(mouth)>0)&(hr==0)).astype(np.uint8),np.ones((7,7),np.uint8)).astype(np.float32),(0,0),6)
  col=cv2.remap(im.astype(np.float32),mapX,mapY,cv2.INTER_LINEAR);al=cv2.remap(a,mapX,mapY,cv2.INTER_LINEAR)*ok
  return tex_in*(1-al[...,None])+col*al[...,None]
out={};bal,cc=align(cv2.imread(SRC+'base_clean_chatgpt.png'));print('base',round(cc,3));out['base']=paint(base_tex,bal,False)
for nm,f in [('blink','blink_chatgpt.png'),('surprise','surprise_chatgpt.png'),('sad','sad_chatgpt.png'),('half','half_chatgpt_점제거.png')]:
  al,cc=align(cv2.imread(SRC+f));print(nm,round(cc,3));cv2.imwrite('/tmp/expr/al_'+nm+'.png',al);out[nm]=paint(out['base'],al,nm!='half')
cv2.imwrite('/tmp/expr/al_base.png',bal)
for k,v in out.items():cv2.imwrite('/tmp/expr/Me_'+k+'.jpg',np.clip(v,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,90])
