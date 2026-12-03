import cv2,numpy as np
N=1024
ref=cv2.imread('/tmp/acimg/face_front.png')
uv=np.frombuffer(open('/tmp/bal/face_uv.bin','rb').read(),np.float32).reshape(N,N,3)[::-1]
tex0=cv2.imread('/home/claude/airport-story/b/Me.jpg').astype(np.float32)
def hair(im):
  h=cv2.cvtColor(im,cv2.COLOR_BGR2HSV);return ((h[...,1]>120)&((h[...,0]<8)|(h[...,0]>165))&(h[...,2]>175)).astype(np.uint8)
reg=np.zeros((N,N),np.uint8)
fm=uv[...,2]>.5;front=np.zeros((N,N),bool);front[np.clip((uv[...,1][fm]*N).astype(int),0,N-1),np.clip((uv[...,0][fm]*N).astype(int),0,N-1)]=True
cv2.ellipse(reg,(282,560),(140,105),0,0,360,1,-1);cv2.ellipse(reg,(728,556),(140,105),0,0,360,1,-1);cv2.ellipse(reg,(510,755),(80,45),0,0,360,1,-1)
for nm,f in [('blink','blink_clean.png'),('surprise','surprise_al.png'),('sad','sad_al.png'),('half','half_al.png')]:
  im8=cv2.imread(f);im=im8.astype(np.float32)
  rg=reg.copy()
  if nm=='half':  # 반감음: 입은 기본 얼굴 그대로, 눈가 피부색은 기본 얼굴에 맞춤(경계가 안 보이게)
    rg=np.zeros((N,N),np.uint8);cv2.ellipse(rg,(282,560),(140,105),0,0,360,1,-1);cv2.ellipse(rg,(728,556),(140,105),0,0,360,1,-1)
    bf=cv2.imread('base_front_new.png').astype(np.float32);vb=cv2.cvtColor(bf.astype(np.uint8),cv2.COLOR_BGR2HSV)[...,2];vi=cv2.cvtColor(im8,cv2.COLOR_BGR2HSV)[...,2]
    sk=((hair(im8)==0)&(hair(bf.astype(np.uint8))==0)&(vb>170)&(vi>170)).astype(np.float32)
    Dd=cv2.GaussianBlur((bf-im)*sk[...,None],(0,0),25);Ww=cv2.GaussianBlur(sk,(0,0),25)
    im=np.clip(im+Dd/np.maximum(Ww,1e-3)[...,None],0,255);cv2.imwrite('half_tone.png',im.astype(np.uint8))
  hr=hair(im8) if nm=='half' else cv2.dilate(hair(ref)|hair(im8),np.ones((5,5),np.uint8))  # 반감음은 머리카락 바로 옆까지 그림대로 (눈매 끝이 지워지지 않게)
  d=(rg>0)&(hr==0)
  a=cv2.GaussianBlur(cv2.erode(d.astype(np.uint8),np.ones((9,9),np.uint8)).astype(np.float32),(0,0),4)
  m=(a>0.01)&(uv[...,2]>.5)
  u=np.clip((uv[...,0][m]*N).astype(int),0,N-1);v=np.clip((uv[...,1][m]*N).astype(int),0,N-1)
  acc=np.zeros((N,N,3),np.float32);wsum=np.zeros((N,N),np.float32);aw=np.zeros((N,N),np.float32)
  np.add.at(acc,(v,u),im[m]*a[m][:,None]);np.add.at(wsum,(v,u),a[m]);np.add.at(aw,(v,u),1)
  hit=aw>0;alpha=np.zeros((N,N),np.float32);alpha[hit]=wsum[hit]/aw[hit]
  col=np.zeros_like(tex0);col[hit]=acc[hit]/np.maximum(wsum[hit],1e-6)[:,None]
  gc=col.mean(2);g0=tex0.mean(2);fix=hit&(gc>175)&(g0<gc-40)&(alpha>.05);alpha[fix]=1   # 피부 자리인데 옛 어두운 텍셀이 덜 덮인 곳 → 완전히 덮음
  tex=tex0.copy();tex[hit]=tex0[hit]*(1-alpha[hit,None])+col[hit]*alpha[hit,None]
  # 앞에서 안 보이는 텍셀(구멍)은 주변으로 메움
  full=(alpha>.9).astype(np.uint8)
  hole=(cv2.morphologyEx(full,cv2.MORPH_CLOSE,np.ones((15,15),np.uint8))>0)&(full==0)&~((alpha>0)&(alpha<=.9))
  t8=np.clip(tex,0,255).astype(np.uint8)
  if hole.any(): t8=cv2.inpaint(t8,hole.astype(np.uint8)*255,5,cv2.INPAINT_TELEA)
  # 섬 테두리 여백(밉맵 번짐) 채우기: 앞에서 안 보이는 테두리 텍셀을 새 색으로 확장
  W=((alpha>.5)|hole).astype(np.uint8);P=(cv2.dilate(W,np.ones((11,11),np.uint8))>0)&~front
  cur=W.copy();img=t8.astype(np.float32)
  for _ in range(6):
    k=np.ones((3,3),np.float32);sm=cv2.filter2D(img*cur[...,None],-1,k);cn=cv2.filter2D(cur.astype(np.float32),-1,k)
    nw=P&(cur==0)&(cn>0);img[nw]=sm[nw]/cn[nw][:,None];cur[nw]=1
  t8=np.clip(img,0,255).astype(np.uint8)
  cv2.imwrite(f'/home/claude/airport-story/b/Me_{nm}.jpg',t8,[cv2.IMWRITE_JPEG_QUALITY,92])
  print(nm,int(hit.sum()),int(hole.sum()))
