"""손바닥(아래 보는 면) 살색을 손등 쪽 살색에 맞춤 (12/7, 손등 기준).
- 손 = T자세에서 손끝부터 안쪽으로 색이 손끝 살색과 비슷한 데까지 (소매·커프스·장갑 경계에서 멈춤)
- 기준색 = 손의 옆·위 면(정면에서 보이는 손등 쪽) 면적 가중 평균, 바꾸는 곳 = 손의 아래 보는 면
- 명암·결은 그대로, 평균 색 차이만 옮김. 손 밖(소매·팔·얼굴)은 건드리지 않음."""
import sys,numpy as np,cv2
LW=.35;CH=0;EXT=False
def tgt_ok(X):
    return None if len(X)==0 else bool(np.median(X[:,0])>120 and np.median(X[:,1])>132)
def _lab(px):return cv2.cvtColor(px[None].astype(np.uint8),cv2.COLOR_BGR2LAB)[0].astype(float)
def fix(P,U,I,tex,vflip,UI=None,thr=.15,wrist_ratio=None):
    UI=I if UI is None else UI
    H=np.ptp(P[:,1]);cx=np.median(P[:,0]);ax=np.abs(P[:,0]-cx);amax=ax.max();tip=ax>.93*amax
    ya=np.median(P[tip,1]);band=(np.abs(P[:,1]-ya)<.075*H)
    th,tw=tex.shape[:2]
    fv=band[I].all(1)&(ax[I].min(1)>thr*H);tri=I[fv];tuv=UI[fv]
    A,B,C=P[tri[:,0]],P[tri[:,1]],P[tri[:,2]];n=np.cross(B-A,C-A);ar=np.linalg.norm(n,axis=1);ny=n[:,1]/(ar+1e-12)
    uc=U[tuv].mean(1);vv=(1-uc[:,1])*th if vflip else uc[:,1]*th
    lb=_lab(tex[np.clip(vv.astype(int),0,th-1),np.clip((uc[:,0]*tw).astype(int),0,tw-1)])
    fx=ax[tri].mean(1)
    # 손끝 살색: 가장 바깥 3% 면 (색 중앙값)
    tipc=np.median(lb[fx>.97*amax],0)
    # 손끝에서 안쪽으로 2% 폭씩: 그 구간 면 중 손끝 살색과 가까운 비율이 50% 밑으로 두 번 떨어지면 손목
    dist=lambda X:np.sqrt(((X-tipc)*[.35,1,1])**2).sum(1) if False else np.sqrt(((X[:,0]-tipc[0])*.35)**2+(X[:,1]-tipc[1])**2+(X[:,2]-tipc[2])**2)
    near=dist(lb)<26
    # 살색 판정(넓게): 붉은 손바닥·밝은 손등 모두 포함, 소매(초록·남색·흰색·보라)는 제외
    skinF=(lb[:,0]>80)&(lb[:,1]>136)&(lb[:,2]>112)&(np.hypot(lb[:,1]-128,lb[:,2]-128)<50)  # 빨간 머리카락(채도 60쯤) 제외
    # 손 두께(위아래, 살색 면 꼭짓점만 → 머리카락 제외): 손끝 쪽 기준 두께의 1.6배를 넘으면 소매·커프스
    fy0=P[tri,1].min(1);fy1=P[tri,1].max(1)
    def thick(m):
        mm=m&skinF
        return (fy1[mm].max()-fy0[mm].min()) if mm.sum()>=3 else 0
    refs=[thick((fx>q*amax)&(fx<=(q+.02)*amax)) for q in np.arange(.78,.92,.02)];ref=np.median([r for r in refs if r>0]) if any(r>0 for r in refs) else 1e9
    # 손끝에서 안쪽으로 2% 폭씩: 살색 면 비율이 40% 밑이거나 두께가 커지면(소매) 두 번 연속일 때 멈춤
    wrist=thr*H;miss=0;x=amax;last=amax
    while x>thr*H+.02*amax:
        m=(fx<=x)&(fx>x-.02*amax)
        if m.sum()>=5:
            if skinF[m].mean()<.4 or thick(m)>1.6*ref:
                miss+=1
                if miss>=2: break
            else: miss=0;last=x-.02*amax
        x-=.02*amax
    wrist=last-.01*amax  # 소매 안쪽으로 반 칸 더
    if wrist_ratio: wrist=wrist_ratio*amax  # 커프스가 살색과 비슷한 캐릭터는 손목 위치 직접 지정
    hand=(fx>wrist)&skinF
    # 소매·커프스 입구 안쪽으로 들어간 손목 살(팔 축에서 손목 굵기 안쪽인 면)까지 같이 → 손목에 붉은 띠가 남지 않게, 커프스 바깥면은 그대로
    cyz=P[tri][:,:,1:].mean(1);zw=(fx>wrist)&(fx<wrist+.06*amax)&skinF
    if zw.sum()>=5:
        ac=np.median(cyz[zw],0);rad=np.hypot(cyz[:,0]-ac[0],cyz[:,1]-ac[1]);rw=np.percentile(rad[zw],95)
        hand|=(fx>wrist-.04*amax)&(fx<=wrist)&skinF&(rad<1.0*rw)
        prot=(fx>wrist-.12*amax)&(fx<wrist+.03*amax)&(rad>1.15*rw)  # 커프스·소매 바깥면: 절대 안 칠함
    else: prot=np.zeros(len(tri),bool)
    th_=lambda m:(m.sum())
    side=hand&near&(np.abs(ny)<.3);down=hand&(ny<-.45)
    if tgt_ok(lb[side]) is False: return tex,{'note':'손이 살색이 아님(장갑 등) → 건너뜀'}
    if side.sum()<10 or down.sum()<10: return tex,{'note':'손 살색 면 부족 → 건너뜀','side':int(side.sum()),'down':int(down.sum())}
    tgt=np.array([np.average(lb[side][:,k],weights=ar[side]) for k in range(3)]);dnc=np.array([np.average(lb[down][:,k],weights=ar[down]) for k in range(3)])
    # 텍스처에 칠할 가중치: 손 면 중 아래 보는 정도
    wd=np.zeros((th,tw),np.float32);hm=np.zeros((th,tw),np.uint8)
    for t,y,h in zip(tuv,ny,hand):
        if not h: continue
        v=(1-U[t,1])*th if vflip else U[t,1]*th;pts=np.stack([U[t,0]*tw,v],1).astype(np.int32)
        cv2.fillConvexPoly(hm,pts,255);w=float(np.clip((-.05-y)/.45,0,1))
        if w>0: cv2.fillConvexPoly(wd,pts,w)
    pm=np.zeros((th,tw),np.uint8)
    for t,pr in zip(tuv,prot):
        if pr:
            v=(1-U[t,1])*th if vflip else U[t,1]*th;cv2.fillConvexPoly(pm,np.stack([U[t,0]*tw,v],1).astype(np.int32),255)
    lab=cv2.cvtColor(tex,cv2.COLOR_BGR2LAB).astype(np.float32);L,a,b=lab[...,0],lab[...,1],lab[...,2]
    pn=(L>80)&(L<tgt[0]+6)&(a>134)&(b>110)&(np.hypot(a-128,b-128)>CH)  # 손등보다 밝은 건(커프스 등) 손바닥 아님 · 손 면 안의 살색 픽셀 전부 (손바닥·손가락 같은 피부로, 중간 경계 없이)
    k=np.ones((5,5),np.uint8);m=(cv2.dilate(((wd>0)&pn).astype(np.uint8),k)>0)&pn|((wd>0)&pn)
    m&=cv2.dilate(hm,k)>0
    w=cv2.GaussianBlur(cv2.dilate(wd,k)*m,(0,0),1.5)*(cv2.dilate(pm,np.ones((3,3),np.uint8))==0)
    d=tgt-dnc
    out=np.dstack([L+d[0]*.9*w,a+d[1]*w,b+d[2]*w]).clip(0,255).astype(np.uint8)
    return cv2.cvtColor(out,cv2.COLOR_LAB2BGR),{'손목x/팔끝':round(float(wrist/amax),2),'손등(기준)Lab':[round(float(x),1) for x in tgt],'손바닥Lab':[round(float(x),1) for x in dnc],'옆면':int(side.sum()),'아래면':int(down.sum()),'바뀐px':int((w>.3).sum())}
def load_obj(p):
    V=[];T=[];F=[];FT=[]
    for L_ in open(p,encoding='utf8'):
        if L_.startswith('v '):V.append([float(x) for x in L_.split()[1:4]])
        elif L_.startswith('vt '):T.append([float(x) for x in L_.split()[1:3]])
        elif L_.startswith('f '):
            c=[x.split('/') for x in L_.split()[1:4]];F.append([int(x[0])-1 for x in c]);FT.append([int(x[1])-1 for x in c])
    return np.array(V),np.array(T),np.array(F),np.array(FT)
if __name__=='__main__':
    obj,img,out=sys.argv[1:4];CH=float(sys.argv[5]) if len(sys.argv)>5 else 0;P,U,I,UI=load_obj(obj);tex=cv2.imread(img)
    o,info=fix(P,U,I,tex,True,UI,wrist_ratio=float(sys.argv[4]) if len(sys.argv)>4 and float(sys.argv[4])>0 else None);print(info);cv2.imwrite(out,o,[cv2.IMWRITE_JPEG_QUALITY,95])
