import cv2,numpy as np
N=1024
uv=np.frombuffer(open('/tmp/bal/face_uv.bin','rb').read(),np.float32).reshape(N,N,3)[::-1]
f=cv2.imread('fb_blink.png');t=cv2.imread('blink_clean.png')
T=cv2.imread('/home/claude/airport-story/b/Me_blink.jpg')
hs=cv2.cvtColor(f,cv2.COLOR_BGR2HSV);ht=cv2.cvtColor(t,cv2.COLOR_BGR2HSV)
gf=f.mean(2);gt=t.mean(2)
zone=np.zeros((N,N),np.uint8);cv2.rectangle(zone,(130,460),(340,560),1,-1)
hairT=(t[...,2]>150)&(t[...,1]<95)&((ht[...,0]<3)|(ht[...,0]>165))
bad=(zone>0)&~hairT&(gt>150)&(np.abs(f.astype(int)-t.astype(int)).max(2)>22)&(uv[...,2]>.5)
bad=cv2.dilate(bad.astype(np.uint8),np.ones((3,3),np.uint8))>0
bad&=~hairT
U=np.clip((uv[...,0]*N).astype(int),0,N-1);V=np.clip((uv[...,1]*N).astype(int),0,N-1)
acc=np.zeros((N,N,3));cnt=np.zeros((N,N))
np.add.at(acc,(V[bad],U[bad]),t[bad].astype(float));np.add.at(cnt,(V[bad],U[bad]),1)
h=cnt>0;T[h]=(acc[h]/cnt[h][:,None]).astype(np.uint8)
cv2.imwrite('/home/claude/airport-story/b/Me_blink.jpg',T,[cv2.IMWRITE_JPEG_QUALITY,95]);print('px',int(bad.sum()),'texels',int(h.sum()))
