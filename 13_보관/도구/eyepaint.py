# 3D 눈 텍스처를 T자세 정면 그림에서 다시 투영해 칠하기
import sys,json,struct,io,numpy as np
from PIL import Image
from scipy import ndimage
glb,ref,out=sys.argv[1],sys.argv[2],sys.argv[3];RX0,RX1,RY0,RY1=map(int,sys.argv[4].split(','))  # 칠할 그림 영역
b=open(glb,'rb').read();l=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+l]);B=b[20+l+8:]
def acc(i):
    a=J['accessors'][i];bv=J['bufferViews'][a['bufferView']];o=bv.get('byteOffset',0);n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];dt={5126:np.float32,5125:np.uint32}[a['componentType']]
    r=np.frombuffer(B,dt,a['count']*n,o);return r.reshape(-1,n) if n>1 else r
pr=J['meshes'][0]['primitives'][0];P=acc(pr['attributes']['POSITION']).astype(float);UV=acc(pr['attributes']['TEXCOORD_0']).astype(float);I=acc(pr['indices']).reshape(-1,3)
bv=J['bufferViews'][J['images'][0]['bufferView']];tex=np.array(Image.open(io.BytesIO(B[bv['byteOffset']:bv['byteOffset']+bv['byteLength']])).convert('RGB'));TH,TW=tex.shape[:2]
R=np.asarray(Image.open(ref).convert('RGB')).astype(np.float32);H,W=R.shape[:2]
bg=R[5,5];mm=(np.abs(R-bg).sum(2)>30);ys,xs=np.where(mm)
# 1차 맞춤: 전체 윤곽
sx=(xs.max()-xs.min())/(P[:,0].max()-P[:,0].min());sy=(ys.max()-ys.min())/(P[:,1].max()-P[:,1].min())
ox=xs.min()-P[:,0].min()*sx;oy=ys.max()+P[:,1].min()*sy
def proj(Q,sx,sy,ox,oy):return np.c_[Q[:,0]*sx+ox,-Q[:,1]*sy+oy]
# 정면 래스터 (보이는 면 id + 색)
def raster(sx,sy,ox,oy):
    X=proj(P,sx,sy,ox,oy);Z=P[:,2];zb=np.full((H,W),-1e9);fid=np.full((H,W),-1,np.int32);col=np.zeros((H,W,3),np.uint8)
    for f,(a,c,d) in enumerate(I):
        x=X[[a,c,d],0];y=X[[a,c,d],1];den=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0])
        if den>=0:continue
        x0,x1=max(0,int(x.min())),min(W-1,int(x.max())+1);y0,y1=max(0,int(y.min())),min(H-1,int(y.max())+1)
        if x1<x0 or y1<y0:continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
        w0=((x[1]-gx)*(y[2]-gy)-(x[2]-gx)*(y[1]-gy))/den;w1=((x[2]-gx)*(y[0]-gy)-(x[0]-gx)*(y[2]-gy))/den;w2=1-w0-w1;m=(w0>=0)&(w1>=0)&(w2>=0)
        z=w0*Z[a]+w1*Z[c]+w2*Z[d];sub=zb[y0:y1+1,x0:x1+1];m&=z>sub
        if not m.any():continue
        sub[m]=z[m];fid[y0:y1+1,x0:x1+1][m]=f
        u=w0*UV[a,0]+w1*UV[c,0]+w2*UV[d,0];v=w0*UV[a,1]+w1*UV[c,1]+w2*UV[d,1]
        col[y0:y1+1,x0:x1+1][m]=tex[np.clip((v*TH).astype(int),0,TH-1),np.clip((u*TW).astype(int),0,TW-1)][m]
    return fid,col
fid,col=raster(sx,sy,ox,oy)
# 2차 맞춤: 두 눈동자(파란 덩어리) 위치·크기로 다시 맞춤
def irises(img):
    a=img.astype(int);m=(a[...,2]>a[...,0]+40)&(a[...,2]>120);m[:int(H*.2)]=0;m[int(H*.5):]=0
    lab,n=ndimage.label(m);s=ndimage.sum(m,lab,range(1,n+1));o=np.argsort(-s)[:2];bb=[]
    for i in o:
        yy,xx=np.where(lab==i+1);bb.append((xx.min(),xx.max(),yy.min(),yy.max()))
    return sorted(bb)
A=irises(col);Bb=irises(R)
print('model eyes',A,'ref eyes',Bb)
# x: 두 눈 바깥 끝, y: 눈 위아래 평균
ax0,ax1=A[0][0],A[1][1];bx0,bx1=Bb[0][0],Bb[1][1];k=(bx1-bx0)/(ax1-ax0)
ay0=(A[0][2]+A[1][2])/2;ay1=(A[0][3]+A[1][3])/2;by0=(Bb[0][2]+Bb[1][2])/2;by1=(Bb[0][3]+Bb[1][3])/2;ky=(by1-by0)/(ay1-ay0)
sx2,ox2=sx*k,(ox-bx0)*0+bx0-(ax0-ox)*k;sy2,oy2=sy*ky,by0-(ay0-oy)*ky
fid,col=raster(sx2,sy2,ox2,oy2)
print('after',irises(col))
Image.fromarray(col).crop((RX0-60,RY0-60,RX1+60,RY1+60)).save('/tmp/r6/eye_dbg_model.png')
# 칠할 면: 영역 안에서 보이는 면
vis=np.unique(fid[RY0:RY1,RX0:RX1]);vis=vis[vis>=0]
X=proj(P,sx2,sy2,ox2,oy2);tex2=tex.copy();cnt=0
for f in vis:
    a,c,d=I[f];uv=UV[[a,c,d]]*[TW,TH];x=uv[:,0];y=uv[:,1];den=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0])
    if abs(den)<1e-9:continue
    x0,x1=max(0,int(x.min())-1),min(TW-1,int(x.max())+1);y0,y1=max(0,int(y.min())-1),min(TH-1,int(y.max())+1)
    gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
    w0=((x[1]-gx)*(y[2]-gy)-(x[2]-gx)*(y[1]-gy))/den;w1=((x[2]-gx)*(y[0]-gy)-(x[0]-gx)*(y[2]-gy))/den;w2=1-w0-w1;m=(w0>=-.02)&(w1>=-.02)&(w2>=-.02)
    px=w0*X[a,0]+w1*X[c,0]+w2*X[d,0];py=w0*X[a,1]+w1*X[c,1]+w2*X[d,1]
    inr=(px>=RX0)&(px<RX1)&(py>=RY0)&(py<RY1);m&=inr
    if not m.any():continue
    # 영역 가장자리는 부드럽게 섞음
    e=np.minimum.reduce([px-RX0,RX1-px,py-RY0,RY1-py]);al=np.clip(e/6,0,1)[...,None]
    c2=R[np.clip(py.astype(int),0,H-1),np.clip(px.astype(int),0,W-1)]
    sub=tex2[y0:y1+1,x0:x1+1];sub[m]=(sub[m]*(1-al[m])+c2[m]*al[m]).astype(np.uint8);cnt+=m.sum()
print('painted texels',cnt)
Image.fromarray(tex2).save(out,quality=95)
