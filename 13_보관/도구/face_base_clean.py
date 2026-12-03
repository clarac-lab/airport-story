import cv2,numpy as np
N=1024
ref=cv2.imread('/tmp/acimg/face_front.png');nw=cv2.imread('base3_al.png')
uv=np.frombuffer(open('/tmp/bal/face_uv.bin','rb').read(),np.float32).reshape(N,N,3)[::-1]
tex0=cv2.imread('/home/claude/airport-story/13_보관/표정_원본/Me_원본텍스처.jpg').astype(np.float32)
def cls(im):
  hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV);B,G,R=[im[...,i].astype(int) for i in range(3)]
  iris=(hsv[...,0]>=8)&(hsv[...,0]<=30)&(hsv[...,1]>110)&(hsv[...,2]>90)
  scl=(B>200)&(G>195)&(R>200)&(B>=R-12);hair=(R>150)&(G<95)&(B<110)&((hsv[...,0]<3)|(hsv[...,0]>165))  # 주황 눈동자 제외
  return iris,scl,hair
# 1) 이마 점 (그대로)
out=ref.copy();g=cv2.cvtColor(ref,cv2.COLOR_BGR2GRAY);dm=np.zeros((N,N),np.uint8);cv2.circle(dm,(533,495),11,1,-1);dm=((g<185)&(dm>0)).astype(np.uint8);dm=cv2.dilate(dm,np.ones((5,5),np.uint8))
out=cv2.inpaint(out,dm*255,5,cv2.INPAINT_TELEA);A=cv2.GaussianBlur(cv2.dilate(dm,np.ones((7,7),np.uint8)).astype(np.float32),(0,0),2)
front=out.astype(np.float32)
ir,sr,hr=cls(ref);_,_,hn=cls(nw)
reg=np.zeros((N,N),np.uint8);cv2.ellipse(reg,(262,545),(172,112),0,0,360,1,-1);cv2.ellipse(reg,(752,543),(165,108),0,0,360,1,-1)
# 눈알(눈동자+흰자)은 원본: 눈동자 덩어리 볼록껍질 + 그 주변 흰자
irm=(ir&(reg>0)).astype(np.uint8);irm=cv2.morphologyEx(irm,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
n,lab,st,cen=cv2.connectedComponentsWithStats(irm);ball=np.zeros((N,N),np.uint8);cs=[]
for i in range(1,n):
  if st[i,4]>2000:
    c=cv2.findContours((lab==i).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)[0][0];cv2.drawContours(ball,[cv2.convexHull(c)],-1,1,-1);cs.append(cen[i])
scl=(sr&(reg>0)).astype(np.uint8);scl=cv2.morphologyEx(scl,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
# 흰자는 눈동자에 붙어 있는 덩어리만 (눈 바깥 밝은 피부 제외)
nn,lb=cv2.connectedComponents(scl);near=cv2.dilate(ball,np.ones((7,7),np.uint8))>0;ok=np.unique(lb[near&(scl>0)]);scl=(np.isin(lb,ok[ok>0])).astype(np.uint8)
ball=cv2.erode(cv2.morphologyEx(((ball>0)|(scl>0)).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((15,15),np.uint8)),np.ones((3,3),np.uint8))
# 새 그림에서 머리카락인데 원본은 피부인 곳 → 새 그림 피부로 메움
fx=(hn&~hr&(reg>0)).astype(np.uint8)
nn,lb,st,_=cv2.connectedComponentsWithStats(cv2.morphologyEx(fx,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)));fx=np.isin(lb,[i for i in range(1,nn) if st[i,4]>120]).astype(np.uint8)  # 큰 머리카락 덩어리만
print('fx',[st[i,4] for i in range(1,nn) if st[i,4]>120])
# 새 그림만 머리카락인 곳 → 원본 피부를 쓰되, 원본의 어두운 선·점은 지움
fxD=cv2.dilate(fx,np.ones((5,5),np.uint8));vR0=cv2.cvtColor(ref,cv2.COLOR_BGR2HSV)[...,2]
dk=((fxD>0)&(vR0<190)&~hr).astype(np.uint8);dk=cv2.dilate(dk,np.ones((5,5),np.uint8))
refC=cv2.inpaint(ref,dk*255,7,cv2.INPAINT_TELEA)
bl=cv2.imread('blink_clean.png');vNw=cv2.cvtColor(nw,cv2.COLOR_BGR2HSV)[...,2]
_,_,hb=cls(bl);vB=cv2.cvtColor(bl,cv2.COLOR_BGR2HSV)[...,2]
sk=(~hn&~hb&(vNw>170)&(vB>170)&(reg>0)).astype(np.float32)
D=(nw.astype(np.float32)-bl.astype(np.float32))*sk[...,None];Ds=cv2.GaussianBlur(D,(0,0),12);Ws=cv2.GaussianBlur(sk,(0,0),12)
blm=np.clip(bl.astype(np.float32)+Ds/np.maximum(Ws,1e-3)[...,None],0,255).astype(np.uint8)   # 눈감은 그림 피부 색을 새 그림 피부 색에 맞춤
fxD[cv2.dilate(ball,np.ones((11,11),np.uint8))>0]=0
src=nw.copy();src[fxD>0]=blm[fxD>0]   # 새 그림이 머리카락으로 덮은 눈가 → 눈감은 그림의 깨끗한 피부
lnr=(fxD>0)&(vNw<140)&~hn;src[lnr]=nw[lnr]
keep=np.zeros((N,N),bool)  # 눈 둘레 전체를 보내주신 그림대로 (눈알도 그림과 거의 같음)
low=np.zeros((N,N),bool)
cs.sort(key=lambda c:c[0]);print('cs',cs)
for (cx,cy),x0,x1 in [(cs[0],0,512),(cs[-1],512,N)]: low[int(cy)+28:int(cy)+95,x0:x1]=True
vR=cv2.cvtColor(ref,cv2.COLOR_BGR2HSV)[...,2]
lash=(low&(vR<175)&~hr&(reg>0)).astype(np.uint8)   # 아래 속눈썹: 원본의 어두운 점만 그대로
lash=cv2.morphologyEx(lash,cv2.MORPH_OPEN,np.ones((2,2),np.uint8));lash=cv2.dilate(lash,np.ones((3,3),np.uint8))
a=cv2.GaussianBlur(((reg>0)&~keep).astype(np.float32),(0,0),1.5)*(~keep)
a*=cv2.GaussianBlur(cv2.erode(reg,np.ones((15,15),np.uint8)).astype(np.float32),(0,0),5)
front=front*(1-a[...,None])+src.astype(np.float32)*a[...,None];A=np.maximum(A,a)
lA=cv2.GaussianBlur(lash.astype(np.float32),(0,0),.8)
front=front*(1-lA[...,None])+ref.astype(np.float32)*lA[...,None]
np.save('a3.npy',a);np.save('keep3.npy',keep);cv2.imwrite('src3.png',src)
# 얼굴 쪽 모델인데 머리색(잉크 번짐)인 곳 → 눈감은 그림의 깨끗한 피부로
U_=np.clip((uv[...,0]*N).astype(int),0,N-1);V_=np.clip((uv[...,1]*N).astype(int),0,N-1)
_,_,hT=cls(tex0.astype(np.uint8));gh=(cv2.blur(hT.astype(np.float32),(5,5))>.5)[V_,U_]
fu=np.clip(front,0,255).astype(np.uint8);hsF=cv2.cvtColor(fu,cv2.COLOR_BGR2HSV);Bf,Gf,Rf=[fu[...,i].astype(int) for i in range(3)]
redish=(Rf>Gf+60)&(Rf>Bf+40)&((hsF[...,0]<10)|(hsF[...,0]>165))&(hsF[...,2]>140)
up=np.zeros((N,N),bool)
for (cx,cy),x0,x1 in [(cs[0],0,512),(cs[-1],512,N)]: up[:int(cy)-15,x0:x1]=True
nearH=cv2.dilate(gh.astype(np.uint8),np.ones((25,25),np.uint8))>0;farB=cv2.dilate(ball,np.ones((25,25),np.uint8))==0
ink=((reg>0)&up&~gh&redish&(uv[...,2]>.5)&nearH&farB).astype(np.uint8);ink=cv2.dilate(ink,np.ones((3,3),np.uint8))&(~gh).astype(np.uint8)
ib=cv2.GaussianBlur(ink.astype(np.float32),(0,0),.7);front=front*(1-ib[...,None])+blm.astype(np.float32)*ib[...,None];A=np.maximum(A,ib)
print('ink',int(ink.sum()))
cv2.imwrite('base_front_new.png',front.astype(np.uint8))
m=(A>0.01)&(uv[...,2]>.5)
u=np.clip((uv[...,0][m]*N).astype(int),0,N-1);v=np.clip((uv[...,1][m]*N).astype(int),0,N-1)
acc=np.zeros((N,N,3),np.float32);ws=np.zeros((N,N),np.float32);aw=np.zeros((N,N),np.float32)
np.add.at(acc,(v,u),front[m]*A[m][:,None]);np.add.at(ws,(v,u),A[m]);np.add.at(aw,(v,u),1)
hit=aw>0;al=np.zeros((N,N),np.float32);al[hit]=ws[hit]/aw[hit];col=np.zeros_like(tex0);col[hit]=acc[hit]/np.maximum(ws[hit],1e-6)[:,None]
tex=tex0.copy();tex[hit]=tex0[hit]*(1-al[hit,None])+col[hit]*al[hit,None]
np.save('tex3.npy',tex);cv2.imwrite('/home/claude/airport-story/b/Me.jpg',np.clip(tex,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,93]);print('texels',int(hit.sum()))
f=front.astype(np.uint8)
cv2.imwrite('base_cmp.png',cv2.resize(np.vstack([ref[430:660,90:930],f[430:660,90:930]]),None,fx=1.0,fy=1.0))
