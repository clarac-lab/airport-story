import sys,numpy as np
from PIL import Image
src=sys.argv[1:5];out=sys.argv[5];name=sys.argv[6]
V=['1_front','2_left','3_back','4_right']
ims=[Image.open(p).convert('RGB') for p in src]
def bbox(im):
  a=np.asarray(im).astype(int);rb=np.median(np.concatenate([a[:,:12],a[:,-12:]],1),1)
  d=np.abs(a-rb[:,None,:]).sum(2);m=d>60
  import scipy.ndimage as nd
  lab,n=nd.label(m);sz=np.array(nd.sum(m,lab,range(1,n+1)));keep=np.where(sz>0.03*sz.max())[0]+1;m=np.isin(lab,keep)
  bg=np.median(a[:20].reshape(-1,3),0)
  # ignore shadow: rows near bottom with low saturation diff
  ys,xs=np.where(m);bot=ys.max()
  import os
  if os.environ.get('BOTFIX'):  # 흰 신발 밑창처럼 배경과 비슷한 발끝: 몸통 x범위 안에서 약한 차이로 다시 찾기
    x0,x1=xs.min(),xs.max();lo=(d[:,x0:x1+1]>22)
    rows=np.where(lo.sum(1)>8)[0];rows=rows[rows>bot-200]
    if len(rows):
      r=rows[rows<a.shape[0]-int(a.shape[0]*0.03)]
      if len(r):bot=max(bot,int(r.max()))
  return ys.min(),bot,xs.min(),xs.max(),bg,m
B=[bbox(im) for im in ims]
import os
for i,v in enumerate(V):  # BOTSET_3_back=1325 처럼 발끝 직접 지정
  e=os.environ.get('BOTSET_'+v)
  if e:B[i]=(B[i][0],int(e))+B[i][2:]
for v,b in zip(V,B): print(v,'top',b[0],'bot',b[1],'h',b[1]-b[0],'x',b[2],b[3])
H=np.median([b[1]-b[0] for b in B]);W0,H0=ims[0].size;foot=int(H0*0.9)
for v,im,b in zip(V,ims,B):
  s=H/(b[1]-b[0]);im2=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS)
  # horizontal center: body center = median x of mask in lower half (legs/torso)
  m=b[5];ys,xs=np.where(m[(b[0]+b[1])//2:]);cx=np.median(xs)*s
  import cv2
  tx=W0/2-cx;ty=foot-b[1]*s
  M=np.float32([[s,0,tx],[0,s,ty]])
  a=cv2.warpAffine(np.asarray(im),M,(W0,H0),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
  Image.fromarray(a).save(f'{out}/{name}_T_{v}.png')
