"""손바닥(아래 보는 면) 살색을 손등(위 보는 면) 살색에 맞춤. T자세 기준, 팔 띠 안에서 면 방향(법선 y)으로 구분.
명암·결은 그대로 두고 평균 색 차이만 옮김."""
import sys,numpy as np,cv2
def fix(P,U,I,tex,vflip,thr=.15):
    H=P[:,1].max()-P[:,1].min();cx=np.median(P[:,0]);ax=np.abs(P[:,0]-cx);tip=ax>.93*ax.max()
    ya=np.median(P[tip,1]);arm=(ax>thr*H)&(np.abs(P[:,1]-ya)<.075*H)
    tri=I[arm[I].all(1)];A,B,C=P[tri[:,0]],P[tri[:,1]],P[tri[:,2]];n=np.cross(B-A,C-A);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
    ny=n[:,1];th,tw=tex.shape[:2];up=np.zeros((th,tw),np.uint8);wd=np.zeros((th,tw),np.float32);anyM=np.zeros((th,tw),np.uint8)
    for t,y in zip(tri,ny):
        v=(1-U[t,1])*th if vflip else U[t,1]*th
        pts=np.stack([U[t,0]*tw,v],1).astype(np.int32)
        cv2.fillConvexPoly(anyM,pts,255)
        if y>.45: cv2.fillConvexPoly(up,pts,255)
        w=float(np.clip((-.05-y)/.45,0,1))
        if w>0: cv2.fillConvexPoly(wd,pts,w)
    lab=cv2.cvtColor(tex,cv2.COLOR_BGR2LAB).astype(np.float32);hsv=cv2.cvtColor(tex,cv2.COLOR_BGR2HSV)
    skin=(hsv[...,1]>25)&(hsv[...,1]<190)&(hsv[...,2]>90)&((hsv[...,0]<22)|(hsv[...,0]>160))
    ref=skin&(up>0);dn=skin&(wd>.6)
    TGT=globals().get('TGT')
    if ref.sum()<100 or dn.sum()<100: return tex,{'ref':int(ref.sum()),'dn':int(dn.sum()),'note':'skip'}
    L,a,b=lab[...,0],lab[...,1],lab[...,2]
    tL,ta,tb=np.median(L[ref]),np.median(a[ref]),np.median(b[ref]);dL,da,db=np.median(L[dn]),np.median(a[dn]),np.median(b[dn])
    if TGT is not None: tL,ta,tb=[float(x) for x in cv2.cvtColor(np.uint8([[TGT[::-1]]]),cv2.COLOR_BGR2LAB)[0,0]]
    near=np.sqrt((L-dL)**2*.25+(a-da)**2+(b-db)**2)<30  # 손바닥 살색 근처만 (소매·밴드 제외)
    m=cv2.dilate(((wd>0)&near).astype(np.uint8),np.ones((5,5),np.uint8))>0
    w=cv2.GaussianBlur(cv2.dilate(wd,np.ones((5,5),np.uint8))*m,(0,0),1.5)
    out=np.dstack([L+(tL-dL)*.9*w,a+(ta-da)*w,b+(tb-db)*w]).clip(0,255).astype(np.uint8)
    return cv2.cvtColor(out,cv2.COLOR_LAB2BGR),{'손등Lab':[round(float(x),1) for x in (tL,ta,tb)],'손바닥Lab':[round(float(x),1) for x in (dL,da,db)],'ref':int(ref.sum()),'dn':int(dn.sum())}
if __name__=='__main__':
    obj,jpg,out=sys.argv[1:4];V=[];T=[];F=[]
    for L_ in open(obj,encoding='utf8'):
        if L_.startswith('v '):V.append([float(x) for x in L_.split()[1:4]])
        elif L_.startswith('vt '):T.append([float(x) for x in L_.split()[1:3]])
        elif L_.startswith('f '):F.append([int(x.split('/')[0])-1 for x in L_.split()[1:4]])
    TGT=[int(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else None
    o,info=fix(np.array(V),np.array(T),np.array(F),cv2.imread(jpg),True);print(info);cv2.imwrite(out,o,[cv2.IMWRITE_JPEG_QUALITY,95])
