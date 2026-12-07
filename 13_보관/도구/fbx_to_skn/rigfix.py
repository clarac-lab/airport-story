"""믹사모 With Skin FBX 가중치 정리: 손가락→손, 머리 부분(귀걸이·헤드셋·머리카락·귀)→머리 뼈, 목 경계는 부드럽게.
python3 rigfix.py in.fbx out.fbx"""
import sys,numpy as np
sys.path.insert(0,'/tmp/star/tools');import fbxio
src,dst=sys.argv[1],sys.argv[2]
f=fbxio.read(src);T={n.name:n for n in f['top']};O=T['Objects']
ids={k.props[0][1]:k for k in O.kids}
conns=[(c.props[0][1],c.props[1][1],c.props[2][1]) for c in T['Connections'].kids]
nm=lambda n:n.props[1][1].split(b'\x00')[0].decode()
B={m.props[0][1]:m for m in O.find('Model') if m.props[2][1]==b'LimbNode'}
clus={}
for typ,a,b in conns:
    if a in B and b in ids and ids[b].name=='Deformer' and ids[b].props[2][1]==b'Cluster': clus[nm(B[a])]=ids[b]
g=O.find('Geometry')[0];V=g.get('Vertices').props[0][1].reshape(-1,3);nv=len(V)
names=sorted(clus);bi={n:i for i,n in enumerate(names)};W=np.zeros((nv,len(names)))
TL={}
for n,c in clus.items():
    TL[n]=c.get('TransformLink').props[0][1].reshape(4,4).T
    ix=c.get('Indexes');wt=c.get('Weights')
    if ix is not None and len(ix.props[0][1]): W[ix.props[0][1],bi[n]]+=wt.props[0][1]
J=lambda n:TL['mixamorig:'+n][:3,3]
# 1) 손가락 → 손
fm=0
for n in names:
    for side in ('Left','Right'):
        if n.startswith('mixamorig:'+side+'Hand') and n!='mixamorig:'+side+'Hand':
            W[:,bi['mixamorig:'+side+'Hand']]+=W[:,bi[n]];fm+=int((W[:,bi[n]]>0).sum());W[:,bi[n]]=0
# 2) 머리
hN,hH=J('Neck'),J('Head');cx,cz=hN[0],hN[2];yN,yH=hN[1],hH[1]
r=np.hypot(V[:,0]-cx,V[:,2]-cz);span=abs(J('LeftArm')[0]-J('RightArm')[0])
sl=(V[:,1]>=yN)&(V[:,1]<yH)
rN=max(np.percentile(r[sl],20)*1.35 if sl.sum()>20 else 0,.14*span)
iH,iN=bi['mixamorig:Head'],bi['mixamorig:Neck']
hn=W[:,iH]+W[:,iN];tot=W.sum(1)+1e-9
yS=max(J('LeftShoulder')[1],J('RightShoulder')[1])
hd=hn/tot
full=((V[:,1]>=yH)&(hd>.5))|(sl&(r>rN*1.15)&(hd>.5))|((V[:,1]<yN)&(V[:,1]>yS-.25*(yH-yN))&(r>rN*1.15)&(hd>.6))
blend=sl&~full&(hd>.5)
t=np.clip((V[:,1]-yN)/(yH-yN+1e-9),0,1);t=t*t*(3-2*t)
cnt_full=int(full.sum());cnt_blend=int(blend.sum())
W[full]=0;W[full,iH]=1
W[blend]=0;W[blend,iH]=t[blend];W[blend,iN]=1-t[blend]
# 3) 정리: 4개까지, 합 1
W[W<.01]=0
top=np.argsort(-W,1)[:,4:];np.put_along_axis(W,top,0,1)
s=W.sum(1,keepdims=True);s[s==0]=1;W/=s
for n,c in clus.items():
    k=bi[n];ix=np.where(W[:,k]>0)[0].astype(np.int32);wt=W[ix,k].astype(np.float64)
    for key,arr,t_ in (('Indexes',ix,'i'),('Weights',wt,'d')):
        node=c.get(key)
        if node is None:
            node=fbxio.Node(key,[(t_,arr)],[],False);c.kids.insert(2,node)
        else: node.props=[(t_,arr)]
fbxio.write(f,dst)
print('verts',nv,'finger verts merged',fm,'head full',cnt_full,'neck blend',cnt_blend,'rN',round(rN,2),'neck',np.round(hN,1),'head',np.round(hH,1))
