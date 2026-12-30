import json,struct,numpy as np,sys,os
OUT='/home/claude/airport-story/b/fruit9.bin'
os.chdir(os.path.dirname(os.path.abspath(__file__)) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)),'cozy_apple.glb')) else '/home/claude/airport-story/13_보관/과일_GLB')
old=open('/home/claude/airport-story/b/fruit3.bin','rb').read();hl=struct.unpack('<I',old[:4])[0];H=json.loads(old[4:4+hl]);B0=4+hl
def oldgeo(k):
    o=H[k];q=np.frombuffer(old,np.int16,o['nv']*3,B0+o['p']).reshape(-1,3)/32767*o['qs'];return q
for k in H:
    q=oldgeo(k);print(k,'ext',q.min(0).round(3),q.max(0).round(3))
CT={5126:np.float32,5123:np.uint16,5125:np.uint32,5121:np.uint8}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def glb(f):
    d=open(f,'rb').read();l=struct.unpack('<I',d[12:16])[0];J=json.loads(d[20:20+l]);return J,d[20+l+8:]
def acc(J,B,i):
    a=J['accessors'][i];bv=J['bufferViews'][a['bufferView']];off=bv.get('byteOffset',0)+a.get('byteOffset',0);n=NC[a['type']]
    x=np.frombuffer(B,CT[a['componentType']],a['count']*n,off).reshape(-1,n).astype(np.float64)
    if a.get('normalized'):x=x/{5121:255,5123:65535}[a['componentType']]
    return x
GRAD=None
def load(f,skip=(),tf=None):
    J,B=glb(f);P=[];N=[];C=[];I=[];base=0
    for ni,nd in enumerate(J['nodes']):
        if 'mesh' not in nd or any(s in nd['name'] for s in skip):continue
        for pr in J['meshes'][nd['mesh']]['primitives']:
            p=acc(J,B,pr['attributes']['POSITION']);n=acc(J,B,pr['attributes']['NORMAL'])
            if any(k in nd for k in ('translation','rotation','scale')):
                p=p.copy();n=n.copy();S=np.array(nd.get('scale',[1,1,1]));x,y,z,w=nd.get('rotation',[0,0,0,1])
                Rm=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
                p=(p*S)@Rm.T+np.array(nd.get('translation',[0,0,0]));n=(n/S)@Rm.T
            if tf: p,n=tf(nd['name'],p.copy(),n.copy())
            m=J['materials'][pr['material']];bf=np.array(m.get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[:3])
            c=acc(J,B,pr['attributes']['COLOR_0'])[:,:3] if 'COLOR_0' in pr['attributes'] else np.ones((len(p),3))
            c=c*bf
            if 'Stem' in nd['name']: c[:]=STEMCOL
            elif GRAD and not any(k in nd['name'] for k in ('Calyx','Leaf','pedicel')):
                # 12/30 단색 → 위는 밝고 따뜻하게, 아래는 짙게 (부드러운 세로 그라데이션 + 꼭지 둘레 살짝 노릇)
                t=(p[:,1]-p[:,1].min())/(np.ptp(p[:,1])+1e-9);t=t*t*(3-2*t);lo,hi,rim=GRAD
                c=np.array(lo)[None]*(1-t)[:,None]+np.array(hi)[None]*t[:,None];w=np.clip((t-.82)/.18,0,1)[:,None]*.55;c=c*(1-w)+np.array(rim)[None]*w
            idx=acc(J,B,pr['indices']).ravel().astype(int)
            P.append(p);N.append(n);C.append(c);I.append(idx+base);base+=len(p)
    return np.vstack(P),np.vstack(N),np.vstack(C),np.concatenate(I)
out={};blobs=[];off=0
def add(k,P,N,C,I):
    global off
    qs=float(np.abs(P).max())*1.0001;parts={}
    arrs=[('p',(np.round(P/qs*32767)).astype(np.int16)),('n',np.clip(np.round(N/np.linalg.norm(N,axis=1,keepdims=True)*127),-127,127).astype(np.int8)),
          ('c',np.clip(np.round(C**(1/2.2)*255),0,255).astype(np.uint8)),('g',np.zeros(len(P),np.uint8)),('i',I.astype(np.uint16))]
    for nm,a in arrs:
        while off%4: blobs.append(b'\0');off+=1
        parts[nm]=off;bb=a.tobytes();blobs.append(bb);off+=len(bb)
    parts.update(nv=len(P),ni=len(I),qs=qs);out[k]=parts
# target: old apple diameter
oa=oldgeo('apple');od=(oa.max(0)-oa.min(0))[[0,2]].mean()
# 12/29 꼭지 크게(cozy): 꼭지는 굵게 2.6배·길게 1.9배, 열매 몸통은 그만큼 아래로 내려 꼭지가 더 보이게
STEMCOL=np.array([0.03,0.11,0.025]);BEND=0.075
def big(name,p,n):
    if 'Stem' in name:
        SY=1.25 if KK=='apple' else 1.9;p[:,0]*=2.6;p[:,2]*=2.6;p[:,1]*=SY;n[:,1]/=SY;n[:,0]/=2.6;n[:,2]/=2.6
        # 12/29 꼭지 끝을 나무 쪽(+z)으로 휘어 올려 잎 속에 닿게
        yb,yt=p[:,1].min(),p[:,1].max();t=(p[:,1]-yb)/(yt-yb);p[:,2]+=BEND*t**2;p[:,1]+=0.035*t
    elif 'Leaf' in name:
        # 12/29 오렌지 잎: 열매와 같이 내려가 몸통 속에 묻혀 안 보였음 → 꼭지에 붙은 채 1.9배로 키우고, 앞(카메라 -z)으로 35도 기울여 보이게
        p*=1.9;a=np.radians(35);c,s_=np.cos(a),np.sin(a);y,z=p[:,1].copy(),p[:,2].copy();p[:,1]=y*c-z*s_;p[:,2]=y*s_+z*c
        y,z=n[:,1].copy(),n[:,2].copy();n[:,1]=y*c-z*s_;n[:,2]=y*s_+z*c;p[:,1]-=DROP*.4
    elif 'Calyx' in name:
        p*=1.6;p[:,1]-=DROP*.6
    else:
        p[:,1]-=DROP
    return p,n
for k,f,sk in [('apple','cozy_apple.glb',()),('mandarin','cozy_orange.glb',())]:
    KK=k;DROP=0.018 if k=='apple' else 0.03  # 12/30 사과 꼭지 짧게
    GRAD=([0.22,0.006,0.006],[0.72,0.05,0.02],[0.70,0.17,0.03]) if k=='apple' else ([0.40,0.09,0.006],[0.80,0.36,0.03],[0.85,0.52,0.06])
    P,N,C,I=load(f,sk,big);fr=load(f,('Stem','Calyx','Leaf'))[0];d=(fr.max(0)-fr.min(0))[[0,2]].mean();s=od/d*(0.95 if k=='mandarin' else 1)
    print(k,'verts',len(P),'scale',round(s,3),'new ext',(P*s).min(0).round(3),(P*s).max(0).round(3),'col',C.mean(0).round(2))
    add(k,P*s,N,C,I)
# 12/30 커피 체리 한 알(+꼭지 길게): 송이는 게임에서 알마다 기울여 모음
def cof(name,p,n):
    if 'pedicel' in name:
        p[:,1]*=2.8;p[:,0]*=1.6;p[:,2]*=1.6
    else:
        p[:,1]-=0.042
    return p,n
GRAD=None;P,N,C,I=load('soft_coffee_cherry.glb',(),cof);print('coffee',len(P),P.min(0).round(3),P.max(0).round(3))
add('coffee',P,N,C,I)
o=H['cherry'];q=oldgeo('cherry');nn=np.frombuffer(old,np.int8,o['nv']*3,B0+o['n']).reshape(-1,3)/127;cc=(np.frombuffer(old,np.uint8,o['nv']*3,B0+o['c']).reshape(-1,3)/255)**2.2;ii=np.frombuffer(old,np.uint16,o['ni'],B0+o['i'])
add('cherry',q,nn,cc,ii)
hj=json.dumps(out).encode()
while (4+len(hj))%4: hj+=b' '
open(OUT,'wb').write(struct.pack('<I',len(hj))+hj+b''.join(blobs));print(out)
