# 신규 작물 5종(4단계) + 거대 작물 12종 → b/crops2.bin (crops.bin과 같은 형식, 4000삼각형 넘으면 _lo 추가)
import sys,json,struct,glob,os,numpy as np
sys.path.insert(0,'/tmp/an4/tool');from conv import conv
out={};chunks=[];off=0
def put(a):
  global off
  x=a.tobytes();pad=(-len(x))%4;chunks.append(x+b'\0'*pad);o=off;off+=len(x)+pad;return o
def write(name,P,N,C,I):
  mn=P.min(0);mx=P.max(0);sp=np.where(mx-mn<1e-9,1,mx-mn)
  q=np.round((P-mn)/sp*65535-32768).clip(-32768,32767).astype(np.int16);n8=np.round(N*127).clip(-127,127).astype(np.int8)
  i32=len(P)>=65536;out[name]={'nv':len(P),'ni':I.size,'min':mn.round(5).tolist(),'max':mx.round(5).tolist(),'p':put(q),'n':put(n8),'c':put(C.astype(np.uint8)),'i':put(I.ravel().astype(np.uint32 if i32 else np.uint16)),'i32':int(i32)}
def lo(P,N,C,I,cell=.06):
  ax=np.argmax(np.abs(N),1);sg=np.sign(N[np.arange(len(N)),ax]).astype(np.int64)
  key=np.concatenate([np.floor(P/cell).astype(np.int64),C.astype(np.int64),(ax*2+(sg>0))[:,None]],1)
  u,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel();n=len(u)
  cnt=np.bincount(inv,minlength=n)[:,None].astype(np.float64)
  P2=np.zeros((n,3));np.add.at(P2,inv,P);P2/=cnt
  N2=np.zeros((n,3));np.add.at(N2,inv,N);l=np.linalg.norm(N2,axis=1);l[l<1e-9]=1;N2/=l[:,None]
  C2=np.zeros((n,3));np.add.at(C2,inv,C.astype(np.float64));C2=np.round(C2/cnt)
  J=inv[I];ok=(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2]);J=J[ok]
  _,first=np.unique(np.sort(J,1),axis=0,return_index=True);J=J[np.sort(first)]
  used=np.unique(J);remap=-np.ones(n,np.int64);remap[used]=np.arange(len(used))
  return P2[used],N2[used],C2[used],remap[J]
def add(name,f):
  ps=conv(f);P=np.concatenate([p[1] for p in ps]).astype(np.float64);N=np.concatenate([p[2] for p in ps]).astype(np.float64);C=np.clip(np.round(np.concatenate([p[3] for p in ps])*255),0,255)
  I=[];b=0
  for p in ps:I.append(np.asarray(p[4]).reshape(-1,3)+b);b+=len(p[1])
  I=np.concatenate(I).astype(np.int64);write(name,P,N,C,I);t=len(I)
  if t>=4000:
    r=lo(P,N,C,I);write(name+'_lo',*r);print(name,t,'->',len(r[3]))
  else:print(name,t)
NM={'10':'carrot','11':'cabbage','12':'corn','13':'pumpkin','14':'onion'}
for f in sorted(glob.glob(sys.argv[1]+'/1*_*.glb')):
  b=os.path.basename(f)[:-4];n,c,st=b.split('_');add(c+'_'+st,f)
for f in sorted(glob.glob(sys.argv[2]+'/*_giant.glb')):
  b=os.path.basename(f)[:-4];n,c,_=b.split('_');add('giant_'+c,f)
Hs=json.dumps(out,separators=(',',':')).encode();Hs+=b' '*((-len(Hs))%4)
open(sys.argv[3],'wb').write(struct.pack('<I',len(Hs))+Hs+b''.join(chunks));print('bytes',os.path.getsize(sys.argv[3]))
