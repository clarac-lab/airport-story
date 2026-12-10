import sys,zipfile,io,numpy as np
from PIL import Image,ImageDraw
zp,out=sys.argv[1],sys.argv[2]
z=zipfile.ZipFile(zp);obj=[n for n in z.namelist() if n.endswith('.obj')][0];jp=[n for n in z.namelist() if n.endswith('.jpg')][0]
tex=np.asarray(Image.open(io.BytesIO(z.read(jp))).convert('RGB'))
V=[];T=[];F=[];N=[]
for l in z.read(obj).decode().split('\n'):
  if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
  elif l.startswith('vt '):T.append([float(x) for x in l.split()[1:3]])
  elif l.startswith('vn '):N.append([float(x) for x in l.split()[1:4]])
  elif l.startswith('f '):F.append([int(p.split('/')[0])-1 for p in l.split()[1:4]])
V=np.array(V);T=np.array(T);F=np.array(F);N=np.array(N)
th,tw=tex.shape[:2]
uv=T[F].mean(1);col=tex[np.clip(((1-uv[:,1])*th).astype(int),0,th-1),np.clip((uv[:,0]*tw).astype(int),0,tw-1)].astype(float)
nn=N[F].mean(1);nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9
S=380;imgs=[]
for yaw in [0,90,180,270]:  # front(+Z toward viewer), then rotate
  a=np.radians(yaw);R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
  P=V@R.T;n2=nn@R.T
  sh=np.clip(0.55+0.45*n2[:,2],0.3,1)[:,None]
  c=(col*sh).astype(int)
  im=Image.new('RGB',(S,S+20),(200,190,230));d=ImageDraw.Draw(im)
  sc=S/1.75;tri=P[F];zc=tri[:,:,2].mean(1);order=np.argsort(zc)
  for i in order:
    if n2[i,2]<-0.05:continue
    pts=[(S/2+x*sc,S+5-y*sc) for x,y,_ in tri[i]]
    d.polygon(pts,fill=tuple(c[i]))
  imgs.append(im)
W=Image.new('RGB',(S*4,S+20));[W.paste(im,(i*S,0)) for i,im in enumerate(imgs)];W.save(out)
