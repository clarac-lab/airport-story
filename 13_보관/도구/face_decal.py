"""주인공 표정 = 챗GPT로 뽑은 얼굴 그림을 그대로 얼굴 앞에서 비춰 씀(데칼). 텍스처를 고치지 않아 그림과 똑같이 나옴.
출력: me_face_<표정>.webp (얼굴 잘라낸 그림 + 투명도: 눈·입 둘레만, 머리카락 자리는 투명), me_face_z.png (정면 깊이, 가려진 면엔 안 칠하게)
틀: 키 5.4 기준 정면 x[-1.25,1.25] y[2.7,5.2] 1024px 중 x 120~900, y 430~760"""
import sys,numpy as np,cv2
sys.path.insert(0,'/home/claude/airport-story/13_보관/도구/fbx_to_skn');from verify_skn import dec
N=1024;X0,X1,Y0,Y1=100,924,250,820;OUT=sys.argv[1];SRC='/home/claude/airport-story/13_보관/표정_원본/'
P,U,I,*_=dec('/tmp/rig1/out/n3d_me.js');P=P*(5.4/1.6);X=(P[:,0]+1.25)/2.5*N;Y=(5.2-P[:,1])/2.5*N;Z=P[:,2]
zb=np.full((N,N),-1e9)
for t in I:
    xs,ys=X[t],Y[t];x0,x1=int(max(0,np.floor(xs.min()))),int(min(N-1,np.ceil(xs.max())));y0,y1=int(max(0,np.floor(ys.min()))),int(min(N-1,np.ceil(ys.max())))
    if x1<x0 or y1<y0 or x1<X0-4 or x0>X1+4 or y1<Y0-4 or y0>Y1+4: continue
    gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);d=(ys[1]-ys[2])*(xs[0]-xs[2])+(xs[2]-xs[1])*(ys[0]-ys[2])
    if abs(d)<1e-9: continue
    a=((ys[1]-ys[2])*(gx-xs[2])+(xs[2]-xs[1])*(gy-ys[2]))/d;b=((ys[2]-ys[0])*(gx-xs[2])+(xs[0]-xs[2])*(gy-ys[2]))/d;c=1-a-b
    m=(a>=-1e-4)&(b>=-1e-4)&(c>=-1e-4);z=a*Z[t[0]]+b*Z[t[1]]+c*Z[t[2]];sub=zb[y0:y1+1,x0:x1+1];w=m&(z>sub);sub[w]=z[w]
zc=zb[Y0:Y1,X0:X1];ZMIN,ZMAX=-1.0,2.0;q=np.clip((zc-ZMIN)/(ZMAX-ZMIN),0,1);q[zc<-1e8]=0;v=np.round(q*65535).astype(np.uint32)
zimg=np.zeros(zc.shape+(3,),np.uint8);zimg[...,2]=(v>>8).astype(np.uint8);zimg[...,1]=(v&255).astype(np.uint8)  # BGR: R=상위, G=하위
cv2.imwrite(OUT+'/me_face_z.png',zimg);print('z range face',zc[zc>-1e8].min(),zc[zc>-1e8].max())
front=cv2.imread('/tmp/expr/new_front.png')  # 새 모델 원래 텍스처 정면 (톤 맞춤 기준)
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
  for k,e in enumerate(EYE):cv2.ellipse(r,(e[0]+(-22 if k==0 else 22),e[1]-22),(190,148),0,0,360,1,-1)
  if mouth:cv2.ellipse(r,MOUTH,(80,45),0,0,360,1,-1)
  return r
def tone(im,ref):
  ref=ref.astype(np.float32);ref8=ref.astype(np.uint8);im8=np.clip(im,0,255).astype(np.uint8);vb=cv2.cvtColor(ref8,cv2.COLOR_BGR2HSV)[...,2];vi=cv2.cvtColor(im8,cv2.COLOR_BGR2HSV)[...,2]
  sk=((hair(im8)==0)&(hair(ref8)==0)&(vb>170)&(vi>170)&(np.abs(ref.mean(2)-im.mean(2))<40)).astype(np.float32)
  ex=np.zeros((N,N),np.uint8)
  for e in EYE:cv2.ellipse(ex,e,(150,95),0,0,360,1,-1)
  sk*=(ex==0);D=cv2.GaussianBlur((ref-im)*sk[...,None],(0,0),30);Ww=cv2.GaussianBlur(sk,(0,0),30);return np.clip(im+D/np.maximum(Ww,1e-3)[...,None],0,255)
BASE=align(cv2.imread(SRC+'base_clean_chatgpt.png'))[0]
for nm,f,mouth in [('base','base_clean_chatgpt.png',False),('blink','blink_chatgpt.png',True),('half','half_chatgpt_점제거.png',False),('surprise','surprise_chatgpt.png',True),('sad','sad_chatgpt.png',True)]:
  al8,cc=align(cv2.imread(SRC+f))
  # 그림 속 머리카락 자리(모델엔 머리카락이 없는 곳)는 주변 피부·눈매로 메움 → 모델 원래 눈매가 비치지 않게 깨끗이 덮음
  im=tone(al8.astype(np.float32),front)
  # 12/7: 앞머리·눈썹·눈·입까지 그림 그대로 (머리카락도 그림대로). 가장자리만 부드럽게 이어 붙임
  r=np.zeros((N,N),np.uint8);cv2.ellipse(r,(512,560),(400,300),0,0,360,1,-1)
  a=cv2.GaussianBlur(cv2.erode(r,np.ones((15,15),np.uint8)).astype(np.float32),(0,0),14)
  rgba=np.dstack([im,a*255]).astype(np.uint8)[Y0:Y1,X0:X1]
  cv2.imwrite(OUT+'/me_face_'+nm+'.webp',rgba,[cv2.IMWRITE_WEBP_QUALITY,92]);print(nm,round(cc,3))
