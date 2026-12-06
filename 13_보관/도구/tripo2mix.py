# Tripo FBX(7400) -> 믹사모용 OBJ zip (Y-up, 키 1.6, 발 y=0, 정면 +Z) + 미리보기 GLB
import sys,io,json,struct,zipfile,numpy as np
sys.path.insert(0,'/tmp/t3tools');import fbx74
from PIL import Image
src,key,outdir=sys.argv[1],sys.argv[2],sys.argv[3]
T=fbx74.read(src);O=T['Objects'];g=O.find('Geometry')[0]
V=g.get('Vertices').props[0].reshape(-1,3).astype(np.float64);PVI=g.get('PolygonVertexIndex').props[0]
ln=g.get('LayerElementNormal');NR=ln.get('Normals').props[0].reshape(-1,3);nmap=ln.get('MappingInformationType').props[0];nref=ln.get('ReferenceInformationType').props[0]
NI=ln.get('NormalsIndex').props[0] if ln.get('NormalsIndex') else None
lu=g.get('LayerElementUV');UV=lu.get('UV').props[0].reshape(-1,2);UI=lu.get('UVIndex').props[0]
m=O.find('Model')[0];pp={q.props[0]:q.props[4:] for q in m.get('Properties70').kids}
rx,ry,rz=np.radians(pp.get(b'Lcl Rotation',[0,0,0]))
def R(a,ax):
    c,s=np.cos(a),np.sin(a)
    return {0:np.array([[1,0,0],[0,c,-s],[0,s,c]]),1:np.array([[c,0,s],[0,1,0],[-s,0,c]]),2:np.array([[c,-s,0],[s,c,0],[0,0,1]])}[ax]
M=R(rz,2)@R(ry,1)@R(rx,0)
yaw=np.radians(float(sys.argv[4])) if len(sys.argv)>4 else 0
M=R(yaw,1)@M
V=V@M.T
# 폴리곤 → 삼각형 (부채꼴), 코너 단위
polys=[];cur=[]
for k,i in enumerate(PVI):
    if i<0:cur.append((~i,k));polys.append(cur);cur=[]
    else:cur.append((i,k))
def nrm(vi,k):
    if nmap==b'ByPolygonVertex':return NR[NI[k] if NI is not None and nref==b'IndexToDirect' else k]
    return NR[vi]
key2={};P=[];Nn=[];U=[];F=[]
for poly in polys:
    ids=[]
    for vi,k in poly:
        kk=(vi,int(UI[k]))
        if kk not in key2:key2[kk]=len(P);P.append(V[vi]);U.append(UV[UI[k]]);Nn.append(M@nrm(vi,k))
        ids.append(key2[kk])
    for j in range(1,len(ids)-1):F.append((ids[0],ids[j],ids[j+1]))
P=np.array(P);Nn=np.array(Nn);U=np.array(U);F=np.array(F)
mn,mx=P.min(0),P.max(0);s=1.6/(mx[1]-mn[1]);P=(P-[ (mn[0]+mx[0])/2,mn[1],(mn[2]+mx[2])/2])*s
Nn=Nn/np.maximum(1e-9,np.linalg.norm(Nn,axis=1,keepdims=True))
import os
tex=Image.open(os.environ['TEX']).convert('RGB') if os.environ.get('TEX') else Image.open(io.BytesIO(O.find('Video')[0].get('Content').props[0])).convert('RGB')
tb=io.BytesIO();tex.save(tb,'JPEG',quality=93);tj=tb.getvalue()
obj=[f'mtllib {key}_Tpose.mtl',f'o {key}',f'usemtl {key}']
obj+=[f'v {a:.5f} {b:.5f} {c:.5f}' for a,b,c in P]+[f'vt {a:.5f} {b:.5f}' for a,b in U]+[f'vn {a:.4f} {b:.4f} {c:.4f}' for a,b,c in Nn]
obj+=[f'f {a+1}/{a+1}/{a+1} {b+1}/{b+1}/{b+1} {c+1}/{c+1}/{c+1}' for a,b,c in F]
z=zipfile.ZipFile(f'{outdir}/{key}_mix.zip','w',zipfile.ZIP_DEFLATED)
z.writestr(f'{key}_Tpose.obj','\n'.join(obj)+'\n');z.writestr(f'{key}_Tpose.mtl',f'newmtl {key}\nKd 1 1 1\nKs 0 0 0\nmap_Kd {key}.jpg\n');z.writestr(f'{key}.jpg',tj);z.close()
# 미리보기 GLB
pb=P.astype('<f4').tobytes();nb=Nn.astype('<f4').tobytes();ub=np.c_[U[:,0],1-U[:,1]].astype('<f4').tobytes();ib=F.astype('<u4').tobytes()
bl=b'';views=[]
for d in [pb,nb,ub,ib,tj]:
    views.append((len(bl),len(d)));bl+=d+b'\0'*((4-len(d)%4)%4)
n=len(P)
J={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0}],'meshes':[{'primitives':[{'attributes':{'POSITION':0,'NORMAL':1,'TEXCOORD_0':2},'indices':3,'material':0}]}],
 'materials':[{'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':1}}],'textures':[{'source':0}],'images':[{'bufferView':4,'mimeType':'image/jpeg'}],
 'buffers':[{'byteLength':len(bl)}],'bufferViews':[{'buffer':0,'byteOffset':o,'byteLength':l} for o,l in views],
 'accessors':[{'bufferView':0,'componentType':5126,'count':n,'type':'VEC3','min':P.min(0).tolist(),'max':P.max(0).tolist()},{'bufferView':1,'componentType':5126,'count':n,'type':'VEC3'},{'bufferView':2,'componentType':5126,'count':n,'type':'VEC2'},{'bufferView':3,'componentType':5125,'count':F.size,'type':'SCALAR'}]}
js=json.dumps(J).encode();js+=b' '*((4-len(js)%4)%4)
glb=struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(bl))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(bl),0x004E4942)+bl
open(f'{outdir}/{key}_preview.glb','wb').write(glb)
print('verts',n,'tris',len(F),'tex',tex.size)
