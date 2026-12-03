import cv2,numpy as np,sys,os
def slice_sheet(path,names,expect_rows):
  im=cv2.imread(path,cv2.IMREAD_UNCHANGED)
  if im.shape[2]==4:
    a=im[...,3];im=im[...,:3].copy();im[a<10]=255
  h,w=im.shape[:2]
  g=im.min(2);fg=(g<235).astype(np.uint8)
  fg=cv2.morphologyEx(fg,cv2.MORPH_CLOSE,np.ones((25,25),np.uint8))
  n,lab,st,cen=cv2.connectedComponentsWithStats(fg)
  comps=[(st[i],cen[i]) for i in range(1,n) if st[i,4]>(h*w)*0.004]
  # 행으로 묶기
  comps.sort(key=lambda c:c[1][1]);rows=[];
  for c in comps:
    if rows and abs(c[1][1]-np.mean([q[1][1] for q in rows[-1]]))<h/(expect_rows*2.2):rows[-1].append(c)
    else:rows.append([c])
  order=[c for r in rows for c in sorted(r,key=lambda c:c[1][0])]
  print(os.path.basename(path),'found',len(order),'want',len(names))
  out=[]
  for (s,cn),nm in zip(order,names):
    x,y,ww,hh=s[:4];pad=12;x0,y0,x1,y1=max(0,x-pad),max(0,y-pad),min(w,x+ww+pad),min(h,y+hh+pad)
    crop=im[y0:y1,x0:x1].copy()
    # 바깥 흰 배경만 투명 (가장자리에서 채우기)
    m=np.zeros((crop.shape[0]+2,crop.shape[1]+2),np.uint8);ff=crop.copy()
    for sx,sy in [(0,0),(crop.shape[1]-1,0),(0,crop.shape[0]-1),(crop.shape[1]-1,crop.shape[0]-1)]:
      cv2.floodFill(ff,m,(sx,sy),(0,0,0),(18,18,18),(18,18,18),cv2.FLOODFILL_MASK_ONLY|cv2.FLOODFILL_FIXED_RANGE|(255<<8)|8)
    bg=m[1:-1,1:-1]>0
    alpha=np.where(bg,0,255).astype(np.uint8)
    alpha=cv2.GaussianBlur(cv2.erode(alpha,np.ones((3,3),np.uint8)),(0,0),1.0)
    # 가장자리 흰 번짐 줄이기: 반투명 부분 색을 안쪽 색으로
    rgba=np.dstack([crop,alpha])
    ys,xs=np.where(alpha>20);rgba=rgba[ys.min():ys.max()+1,xs.min():xs.max()+1]
    H,W=rgba.shape[:2];S=max(H,W);sq=np.zeros((S,S,4),np.uint8);sq[(S-H)//2:(S-H)//2+H,(S-W)//2:(S-W)//2+W]=rgba
    sm=cv2.resize(sq,(128,128),interpolation=cv2.INTER_AREA)
    rgb=cv2.cvtColor(sm,cv2.COLOR_BGRA2RGBA)
    from PIL import Image
    Image.fromarray(rgb).save(f'out/{nm}.webp',quality=92);Image.fromarray(rgb).save(f'out/{nm}.png');out.append(nm)
  return out
U='/mnt/user-data/uploads/'
slice_sheet(U+'debb5201-image.png',['steak','starrice','starcookie','berryjuice'],2)
slice_sheet(U+'e1a7598e-image.png',['seed_wheat','seed_rice','seed_potato','seed_tomato','seed_bean','seed_straw','seed_herb'],2)
slice_sheet(U+'04c7bd49-image.png',['rice','bean','worm','shrimp','starmush','bluemush','meat','chicken'],2)
slice_sheet(U+'87df3db8-image.png',['scrap_iron','scrap_alu','scrap_copper'],1)
slice_sheet(U+'db58161a-image.png',['silverore','goldore','silveringot','goldingot','aluingot','scrap_silver'],2)
