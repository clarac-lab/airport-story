import cv2,numpy as np
from PIL import Image
U='/mnt/user-data/uploads/'
SH=[('debb5201-image.png',['steak','starrice','starcookie','berryjuice']),('e1a7598e-image.png',['seed_wheat','seed_rice','seed_potato','seed_tomato','seed_bean','seed_straw','seed_herb']),
 ('04c7bd49-image.png',['rice','bean','worm','shrimp','starmush','bluemush','meat','chicken']),('87df3db8-image.png',['scrap_iron','scrap_alu','scrap_copper']),('db58161a-image.png',['silverore','goldore','silveringot','goldingot','aluingot','scrap_silver'])]
for f,names in SH:
  im=np.array(Image.open(U+f).convert('RGBA'));a=im[...,3];h,w=a.shape
  m=cv2.morphologyEx((a>40).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((25,25),np.uint8))
  n,lab,st,cen=cv2.connectedComponentsWithStats(m);cs=[(st[i],cen[i],i) for i in range(1,n) if st[i,4]>h*w*.004]
  rows=[];cs.sort(key=lambda c:c[1][1])
  for c in cs:
    if rows and abs(c[1][1]-np.mean([q[1][1] for q in rows[-1]]))<h/5:rows[-1].append(c)
    else:rows.append([c])
  order=[c for r in rows for c in sorted(r,key=lambda c:c[1][0])];assert len(order)==len(names),(f,len(order))
  for (s,_,li),nm in zip(order,names):
    x,y,ww,hh=s[:4];c=im[y:y+hh,x:x+ww].copy();keep=cv2.dilate((lab[y:y+hh,x:x+ww]==li).astype(np.uint8),np.ones((5,5),np.uint8))
    al=np.where(keep>0,c[...,3],0);al[al<12]=0;c[...,3]=al;H,W=c.shape[:2];S=max(H,W)+8
    sq=np.zeros((S,S,4),np.uint8);sq[(S-H)//2:(S-H)//2+H,(S-W)//2:(S-W)//2+W]=c
    Image.fromarray(sq,'RGBA').resize((128,128),Image.LANCZOS).save(f'/home/claude/airport-story/b/ic/{nm}.webp',quality=92)
  print(f,'ok')
