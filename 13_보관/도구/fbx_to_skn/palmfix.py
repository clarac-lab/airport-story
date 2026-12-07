"""손바닥·팔 안쪽이 바깥쪽보다 붉게 구워진 트리포 텍스처를 바깥쪽 살색에 맞춤.
팔·손 = T자세에서 몸통 바깥으로 뻗은 부분(|x| > 키의 15%). 살색 중 붉은 정도(Lab a)가 바깥쪽보다 큰 곳만 a·b를 맞추고 명암(L)은 거의 그대로."""
import numpy as np,cv2
def fix(P,U,I,tex,vflip,thr=.15,strength=.9):
    H=P[:,1].max()-P[:,1].min();cx=np.median(P[:,0]);ax=np.abs(P[:,0]-cx);tip=ax>.93*ax.max()
    ya=np.median(P[tip,1]);arm=(ax>thr*H)&(np.abs(P[:,1]-ya)<.075*H)  # 손끝 높이 ±7.5% 띠 = 뻗은 팔 (옆머리·볼·귀는 빠짐)
    tri=I[arm[I].all(1)];N=tex.shape[0];mask=np.zeros(tex.shape[:2],np.uint8)
    for t in tri:
        v=U[t,1]*N if not vflip else (1-U[t,1])*N
        cv2.fillConvexPoly(mask,np.stack([U[t,0]*tex.shape[1],v],1).astype(np.int32),255)
    lab=cv2.cvtColor(tex,cv2.COLOR_BGR2LAB).astype(np.float32);hsv=cv2.cvtColor(tex,cv2.COLOR_BGR2HSV)
    skin=(mask>0)&(hsv[...,1]>25)&(hsv[...,1]<170)&(hsv[...,2]>110)&((hsv[...,0]<20)|(hsv[...,0]>165))
    if skin.sum()<200: return tex,{'skin':int(skin.sum()),'note':'살색 팔 없음(소매 등)'}
    a,b,L=lab[...,1],lab[...,2],lab[...,0];A=a[skin];lo=skin&(a<=np.percentile(A,40));ta,tb,tl=np.median(a[lo]),np.median(b[lo]),np.median(L[lo])
    w=np.clip((a-(ta+5))/16,0,1)*skin;w=cv2.GaussianBlur(w.astype(np.float32),(0,0),1.2)*(mask>0)
    red=float((skin&(a>ta+12)).sum())/skin.sum()
    a2=a+(ta-a)*w*strength;b2=b+(tb-b)*w*strength;L2=L+np.clip(tl-L,-30,30)*w*.35
    out=cv2.cvtColor(np.dstack([L2,a2,b2]).clip(0,255).astype(np.uint8),cv2.COLOR_LAB2BGR)
    return out,{'skin':int(skin.sum()),'붉은비율':round(red,3),'목표a':float(ta),'a90':float(np.percentile(A,90)),'바뀐px':int((w>.3).sum())}
