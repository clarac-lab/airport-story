import cv2,numpy as np,sys
# 렌더(정면) ↔ 목표 그림 비교: 다른 곳의 텍셀을 목표 평균색으로 바로 고침
N=1024;nm,src=sys.argv[1],sys.argv[2]
uv=np.frombuffer(open('/tmp/bal/face_uv.bin','rb').read(),np.float32).reshape(N,N,3)[::-1]
f=cv2.imread(f'fb_{nm}.png');t=cv2.imread(src);P=f'/home/claude/airport-story/b/Me_{nm}.jpg';T=cv2.imread(P)
ht=cv2.cvtColor(t,cv2.COLOR_BGR2HSV)
hairT=(t[...,2]>150)&(t[...,1]<95)&((ht[...,0]<3)|(ht[...,0]>165))&(ht[...,2]>175)
reg=np.zeros((N,N),np.uint8);cv2.ellipse(reg,(272,555),(165,110),0,0,360,1,-1);cv2.ellipse(reg,(740,552),(165,110),0,0,360,1,-1)
fm=uv[...,2]>.5
bad=(reg>0)&~cv2.dilate(hairT.astype(np.uint8),np.ones((3,3),np.uint8)).astype(bool)&(np.abs(f.astype(int)-t.astype(int)).max(2)>28)&fm
U=np.clip((uv[...,0]*N).astype(int),0,N-1);V=np.clip((uv[...,1]*N).astype(int),0,N-1)
tex_bad=np.zeros((N,N),bool);tex_bad[V[bad],U[bad]]=True
ok=fm&(reg>0)&~hairT&tex_bad[V,U]
acc=np.zeros((N,N,3));cnt=np.zeros((N,N));np.add.at(acc,(V[ok],U[ok]),t[ok].astype(float));np.add.at(cnt,(V[ok],U[ok]),1)
h=cnt>0;T[h]=(acc[h]/cnt[h][:,None]).astype(np.uint8)
cv2.imwrite(P,T,[cv2.IMWRITE_JPEG_QUALITY,95]);print(nm,'bad px',int(bad.sum()),'texels',int(h.sum()))
# 머리카락 텍셀은 기본 얼굴 그대로 (표정 그림 때문에 머리에 얼룩이 생기지 않게)
b=cv2.imread('/home/claude/airport-story/b/Me.jpg');h=cv2.imread(P);hs=cv2.cvtColor(b,cv2.COLOR_BGR2HSV)
hairB=(b[...,2]>150)&(b[...,1]<95)&(b[...,0]<110)&((hs[...,0]<4)|(hs[...,0]>165))&(hs[...,2]>170)
hairB=cv2.morphologyEx(hairB.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2),np.uint8))>0
fx=hairB&(np.abs(h.astype(int)-b.astype(int)).max(2)>25);h[fx]=b[fx];cv2.imwrite(P,h,[cv2.IMWRITE_JPEG_QUALITY,95])
