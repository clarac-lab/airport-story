# 온실 바닥을 '건조한 흙(B)' 색으로: 원본 그림은 그대로 두고 b/gh/green_dry*.webp 새로 만듦
import numpy as np,sys
from PIL import Image
SRC='/home/claude/airport-story/pix/';OUT='/home/claude/airport-story/b/gh/'
Bm=np.array([98.7,60.1,52.9]);Bs=np.array([7.8,5.6,3.5])*1.35
def stats(im):
  F=im[1500:2500,200:3000].reshape(-1,3);return F.mean(0),F.std(0)
day=np.asarray(Image.open(SRC+'green.webp').convert('RGB')).astype(float);Dm,Ds=stats(day)
for k in ['','_dusk','_mist','_night','_rain','_snow']:
  im=np.asarray(Image.open(SRC+'green'+k+'.webp').convert('RGB')).astype(float);m,sd=stats(im)
  lum=lambda c:.3*c[0]+.59*c[1]+.11*c[2];r=lum(m)/lum(Dm)
  Tm=Bm*r*.5+Bm*(m/Dm)*.5;Ts=Bs*(sd/Ds)/2+Bs*r/2/1  # 밝기는 그 시간대대로, 색은 건조한 흙 쪽으로 반쯤
  # 바닥 반짝이 점(흙 알갱이) 줄이기: 주변 평균에서 많이 튀는 점은 80% 지움
  from PIL import ImageFilter
  bl=np.asarray(Image.fromarray(im.astype(np.uint8)).filter(ImageFilter.BoxBlur(6))).astype(float)
  dz=np.sqrt((((im-bl)/sd)**2).sum(2)/3);rng=np.random.default_rng(7).random(dz.shape)
  lt=(im.mean(2)-bl.mean(2))/sd.mean();gr=(im[...,1]-im[...,0])-(bl[...,1]-bl[...,0])
  sp=(lt>.9)|(gr>12)|(dz>1.3)
  sp=np.asarray(Image.fromarray((sp*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)))>0
  kill=sp&(rng<.85);im2=im.copy();im2[kill]=bl[kill]
  out=(im2-m)/sd*Ts+Tm
  # 바닥 마스크: 1185px 아래 + 바닥 색 분포 안(물건·벽은 그대로), 경계는 부드럽게
  z=np.sqrt((((im2-m)/sd)**2).sum(2)/3);w=np.clip((3.2-z)/1.0,0,1)
  yy=np.arange(im.shape[0])[:,None];w*=np.clip((yy-1180)/14,0,1)
  res=im*(1-w[...,None])+out*w[...,None]
  Image.fromarray(np.clip(res,0,255).astype(np.uint8)).save(OUT+'green_dry'+k+'.webp',quality=88,method=6)
  print(k,m.round(0),'->',Tm.round(0))
