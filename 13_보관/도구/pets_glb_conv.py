import struct,json,io,numpy as np,glob,os,sys
from PIL import Image
CT={5126:np.float32,5123:np.uint16,5125:np.uint32,5121:np.uint8,5122:np.int16}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def load(f):
  d=open(f,'rb').read();jl=struct.unpack('<I',d[12:16])[0];J=json.loads(d[20:20+jl]);o=20+jl;bl=struct.unpack('<I',d[o:o+4])[0];B=d[o+8:o+8+bl]
  def acc(i):
    a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];off=v.get('byteOffset',0)+a.get('byteOffset',0);dt=CT[a['componentType']];n=NC[a['type']]
    stride=v.get('byteStride',0);item=np.dtype(dt).itemsize*n
    if stride and stride!=item:
      raw=np.frombuffer(B,np.uint8,count=stride*(a['count']-1)+item,offset=off)
      arr=np.stack([np.frombuffer(raw[k*stride:k*stride+item].tobytes(),dt) for k in range(a['count'])])
    else: arr=np.frombuffer(B,dt,count=a['count']*n,offset=off).reshape(a['count'],n)
    if a.get('normalized'):
      arr=arr.astype(np.float32)/{np.uint8:255,np.uint16:65535,np.int16:32767}[dt]
    return arr.astype(np.float32) if dt!=np.uint16 and dt!=np.uint32 else arr
  imgs=[]
  for im in J.get('images',[]):
    v=J['bufferViews'][im['bufferView']];imgs.append(np.asarray(Image.open(io.BytesIO(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB')).astype(np.float32)/255)
  return J,acc,imgs
def mat_of(n):
  from math import sqrt
  M=np.eye(4)
  if 'matrix' in n: return np.array(n['matrix']).reshape(4,4).T
  T=np.eye(4);T[:3,3]=n.get('translation',[0,0,0])
  q=n.get('rotation',[0,0,0,1]);x,y,z,w=q
  R=np.eye(4);R[:3,:3]=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]
  S=np.diag(list(n.get('scale',[1,1,1]))+[1]);return T@R@S
def conv(f):
  J,acc,imgs=load(f);nodes=J['nodes']
  parent={};[parent.__setitem__(c,i) for i,n in enumerate(nodes) for c in n.get('children',[])]
  def world(i):
    M=mat_of(nodes[i]);p=parent.get(i)
    return world(p)@M if p is not None else M
  parts=[]
  for i,n in enumerate(nodes):
    if 'mesh' not in n:continue
    W=world(i);nm=n.get('name','')
    for pr in J['meshes'][n['mesh']]['primitives']:
      A=pr['attributes'];P=acc(A['POSITION']);UV=acc(A['TEXCOORD_0']) if 'TEXCOORD_0' in A else None
      C=acc(A['COLOR_0'])[:,:3] if 'COLOR_0' in A else np.ones((len(P),3),np.float32)
      I=acc(pr['indices']).reshape(-1).astype(np.int64) if 'indices' in pr else np.arange(len(P))
      if 'NORMAL' in A:N=acc(A['NORMAL'])
      else:
        T=I.reshape(-1,3);fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);N=np.zeros_like(P)
        for j in range(3):np.add.at(N,T[:,j],fn)
        N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
      col=C.copy()
      m=J['materials'][pr['material']] if 'material' in pr else {}
      pb=m.get('pbrMetallicRoughness',{});bf=np.array(pb.get('baseColorFactor',[1,1,1,1])[:3],np.float32)
      if 'baseColorTexture' in pb and UV is not None:
        tx=imgs[J['textures'][pb['baseColorTexture']['index']]['source']];h,w=tx.shape[:2]
        u=np.clip((UV[:,0]%1)*w,0,w-1).astype(int);v=np.clip((UV[:,1]%1)*h,0,h-1).astype(int)
        # 텍스처는 sRGB → 선형으로 바꾸지 않고 그대로 곱함 (게임에서 감마 처리)
        col=col*tx[v,u]
      col=col*bf
      Pw=(np.c_[P,np.ones(len(P))]@W.T)[:,:3];Nw=N@W[:3,:3].T;Nw/=np.linalg.norm(Nw,axis=1,keepdims=True)+1e-9
      parts.append((nm,Pw,Nw,col,I))
  return parts
if __name__=='__main__':
  for f in sorted(glob.glob('/tmp/an4/x/*.glb')):
    ps=conv(f);allP=np.concatenate([p[1] for p in ps]);print(os.path.basename(f),'verts',len(allP),'bbox',allP.min(0).round(2),allP.max(0).round(2))
    for nm,P,N,C,I in ps:
      if any(k in nm for k in ['Head','Body','Tail','Leg_0_-1','Leg_1_-1']):print('   ',nm,P.mean(0).round(2),P.min(0).round(2),P.max(0).round(2),'col',C.mean(0).round(2))
