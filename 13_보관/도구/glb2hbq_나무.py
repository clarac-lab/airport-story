# GLB(한 메시) -> HBQS js + jpg. 사용: glb2hbq.py in.glb key out_js out_jpg rotY_deg [height=6.5]
import sys,json,struct,base64,io,math,numpy as np
from PIL import Image
src,key,ojs,ojpg,rot=sys.argv[1:6];H=float(sys.argv[6]) if len(sys.argv)>6 else 6.5
b=open(src,'rb').read();jl=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+jl]);bin0=20+jl+8;BIN=b[bin0:]
def acc(i):
    a=J['accessors'][i];bv=J['bufferViews'][a['bufferView']];o=bv.get('byteOffset',0)+a.get('byteOffset',0)
    dt={5126:np.float32,5125:np.uint32,5123:np.uint16,5121:np.uint8}[a['componentType']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    st=bv.get('byteStride');isz=np.dtype(dt).itemsize*n
    if st and st!=isz:
        raw=np.frombuffer(BIN,np.uint8,a['count']*st,o).reshape(a['count'],st)[:,:isz].copy();return raw.view(dt).reshape(a['count'],n)
    return np.frombuffer(BIN,dt,a['count']*n,o).reshape(a['count'],n) if n>1 else np.frombuffer(BIN,dt,a['count'],o)
Ps=[];Ns=[];Us=[];Is=[];off=0;img=None
# 노드 변환 적용
def nodemat(n):
    M=np.eye(4)
    if 'matrix' in n:M=np.array(n['matrix']).reshape(4,4).T
    else:
        T=np.eye(4);T[:3,3]=n.get('translation',[0,0,0])
        x,y,z,w=n.get('rotation',[0,0,0,1]);R=np.eye(4);R[:3,:3]=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]
        S=np.diag(list(n.get('scale',[1,1,1]))+[1]);M=T@R@S
    return M
def walk(ni,P):
    global off,img
    n=J['nodes'][ni];M=P@nodemat(n)
    if 'mesh' in n:
        for pr in J['meshes'][n['mesh']]['primitives']:
            p=acc(pr['attributes']['POSITION']).astype(np.float64);p=(np.c_[p,np.ones(len(p))]@M.T)[:,:3]
            nn=acc(pr['attributes']['NORMAL']).astype(np.float64)@M[:3,:3].T if 'NORMAL' in pr['attributes'] else np.zeros_like(p)
            u=acc(pr['attributes']['TEXCOORD_0']).astype(np.float64)
            I=acc(pr['indices']).astype(np.int64) if 'indices' in pr else np.arange(len(p))
            Ps.append(p);Ns.append(nn);Us.append(u);Is.append(I+off);off+=len(p)
            mi=pr.get('material');
            if mi is not None and img is None:
                t=J['materials'][mi].get('pbrMetallicRoughness',{}).get('baseColorTexture')
                if t:
                    im=J['images'][J['textures'][t['index']]['source']];bv=J['bufferViews'][im['bufferView']];o=bv.get('byteOffset',0);img=Image.open(io.BytesIO(BIN[o:o+bv['byteLength']])).convert('RGB')
    for c in n.get('children',[]):walk(c,M)
for r in J['scenes'][J.get('scene',0)]['nodes']:walk(r,np.eye(4))
P=np.vstack(Ps);U=np.vstack(Us);I=np.concatenate(Is)
a=math.radians(float(rot));R=np.array([[math.cos(a),0,math.sin(a)],[0,1,0],[-math.sin(a),0,math.cos(a)]]);P=P@R.T
mn=P.min(0);mx=P.max(0);c=(mn+mx)/2;P[:,0]-=c[0];P[:,2]-=c[2];P[:,1]-=mn[1];P*=H/(mx[1]-mn[1])
# 매끈한 법선: 같은 위치 정점끼리 면 법선 평균
tri=I.reshape(-1,3);fn=np.cross(P[tri[:,1]]-P[tri[:,0]],P[tri[:,2]]-P[tri[:,0]])
key_=np.round(P*1e4).astype(np.int64);_,inv=np.unique(key_,axis=0,return_inverse=True);inv=inv.ravel()
acc_=np.zeros((inv.max()+1,3))
for k in range(3):np.add.at(acc_,inv[tri[:,k]],fn)
N=acc_[inv];N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
mn=P.min(0);mx=P.max(0);umn=U.min(0);umx=U.max(0)
qp=np.round((P-mn)/(mx-mn+1e-12)*65535-32768).astype(np.int16)
qn=np.zeros((len(N),4),np.int8);qn[:,:3]=np.clip(np.round(N*127),-127,127)
qu=np.round((U-umn)/(umx-umn+1e-12)*65535).astype(np.uint16)
v=len(P);i=len(I);big=v>65535
out=struct.pack('<4I',0x31514248,v,i,1 if big else 0)+struct.pack('<10f',*mn,*mx,*umn,*umx)
out+=qp.tobytes();out+=b'\0'*((4-len(out)%4)%4);out+=qn.tobytes();out+=qu.tobytes();out+=b'\0'*((4-len(out)%4)%4)
out+=I.astype(np.uint32 if big else np.uint16).tobytes()
open(ojs,'w').write("(window.HBQS=window.HBQS||{})['%s']='%s';\n"%(key,base64.b64encode(out).decode()))
img.resize((1024,1024),Image.LANCZOS).save(ojpg,quality=85)
print(key,v,i//3,len(out),'bbox',mn.round(2),mx.round(2))
