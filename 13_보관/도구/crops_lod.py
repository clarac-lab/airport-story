# crops.bin에 먼 거리용 _lo 모델 추가 (꼭짓점 묶기: 같은 칸·같은 색·같은 면 방향끼리 합침)
import struct,json,sys,numpy as np
src,dst,cell=sys.argv[1],sys.argv[2],float(sys.argv[3]) if len(sys.argv)>3 else .06
b=open(src,'rb').read();hl=struct.unpack('<I',b[:4])[0];H=json.loads(b[4:4+hl]);B0=4+hl
def load(o):
  q=np.frombuffer(b,np.int16,o['nv']*3,B0+o['p']).reshape(-1,3).astype(np.float64);mn=np.array(o['min']);mx=np.array(o['max'])
  P=mn+(q+32768)/65535*(mx-mn);N=np.frombuffer(b,np.int8,o['nv']*3,B0+o['n']).reshape(-1,3)/127
  C=np.frombuffer(b,np.uint8,o['nv']*3,B0+o['c']).reshape(-1,3);I=np.frombuffer(b,np.uint32 if o['i32'] else np.uint16,o['ni'],B0+o['i']).astype(np.int64).reshape(-1,3)
  return P,N,C,I
out={};chunks=[];off=0
def put(a):
  global off
  x=a.tobytes();pad=(-len(x))%4;chunks.append(x+b'\0'*pad);o=off;off+=len(x)+pad;return o
def write(name,P,N,C,I):
  mn=P.min(0);mx=P.max(0);sp=np.where(mx-mn<1e-9,1,mx-mn)
  q=np.round((P-mn)/sp*65535-32768).clip(-32768,32767).astype(np.int16);n8=np.round(N*127).clip(-127,127).astype(np.int8)
  i32=len(P)>=65536;out[name]={'nv':len(P),'ni':I.size,'min':mn.round(5).tolist(),'max':mx.round(5).tolist(),'p':put(q),'n':put(n8),'c':put(C.astype(np.uint8)),'i':put(I.ravel().astype(np.uint32 if i32 else np.uint16)),'i32':int(i32)}
for k,o in H.items():
  P,N,C,I=load(o);write(k,P,N,C,I)
  if o['ni']//3<4000: continue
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
  write(k+'_lo',P2[used],N2[used],C2[used],remap[J])
  print(k,o['ni']//3,'->',len(J))
Hs=json.dumps(out,separators=(',',':')).encode();Hs+=b' '*((-len(Hs))%4)
open(dst,'wb').write(struct.pack('<I',len(Hs))+Hs+b''.join(chunks))
import os;print('bytes',os.path.getsize(src),'->',os.path.getsize(dst))
