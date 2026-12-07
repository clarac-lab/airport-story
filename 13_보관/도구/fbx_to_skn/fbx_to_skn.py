import sys,io,struct,base64,numpy as np
sys.path.insert(0,'/tmp/star/tools');import fbxio
from PIL import Image
from collections import defaultdict
KT=46186158000
def G(n,k):
    c=n.get(k);return c.props[0][1] if c else None
def p70(m):
    d={}
    pp=m.get('Properties70')
    for q in (pp.kids if pp else []): d[q.props[0][1].decode()]=[v for t,v in q.props[4:]]
    return d
def eul(v):
    x,y,z=np.radians(v);cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z)
    Rx=np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]);Ry=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]);Rz=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
    return Rz@Ry@Rx
def mat(T,R,S=(1,1,1),Pre=(0,0,0)):
    M=np.eye(4);M[:3,:3]=eul(Pre)@eul(R)@np.diag(S);M[:3,3]=T;return M
def scene(path):
    f=fbxio.read(path);T={n.name:n for n in f['top']};O=T['Objects']
    ids={k.props[0][1]:k for k in O.kids}
    conns=[(c.props[0][1],c.props[1][1],c.props[2][1],c.props[3][1] if len(c.props)>3 else None) for c in T['Connections'].kids]
    return f,T,O,ids,conns
def nm(n): return n.props[1][1].split(b'\x00')[0].decode()
def bones_of(O,ids,conns):
    B={};par={}
    for m in O.find('Model'):
        if m.props[2][1]==b'LimbNode': B[m.props[0][1]]=m
    for typ,a,b,prop in conns:
        if a in B and b in B: par[a]=b
    return B,par
def local_default(m):
    d=p70(m);return d.get('Lcl Translation',[0,0,0]),d.get('Lcl Rotation',[0,0,0]),d.get('Lcl Scaling',[1,1,1]),d.get('PreRotation',[0,0,0])
def world(B,par,locals_):
    W={}
    def w(i):
        if i in W: return W[i]
        M=locals_[i];W[i]=(w(par[i])@M) if i in par else M;return W[i]
    for i in B: w(i)
    return W
# ---------- model file
def load_model(path):
    f,T,O,ids,conns=scene(path);g=O.find('Geometry')[0]
    V=G(g,'Vertices').reshape(-1,3);PVI=G(g,'PolygonVertexIndex');PV=np.where(PVI<0,~PVI,PVI).reshape(-1,3)
    ln=g.get('LayerElementNormal');NR=G(ln,'Normals').reshape(-1,3);NI=G(ln,'NormalsIndex').reshape(-1,3)
    lu=g.get('LayerElementUV');UV=G(lu,'UV').reshape(-1,2);UI=G(lu,'UVIndex').reshape(-1,3)
    tex=Image.open(io.BytesIO(O.find('Video')[0].get('Content').props[0][1])).convert('RGB')
    B,par=bones_of(O,ids,conns)
    clus={}
    for typ,a,b,prop in conns:
        if a in B and b in ids and ids[b].name=='Deformer' and ids[b].props[2][1]==b'Cluster': clus[a]=ids[b]
    loc={i:mat(*[np.array(x,float) for x in (local_default(m)[0],local_default(m)[1],local_default(m)[2])],Pre=local_default(m)[3]) for i,m in B.items()}
    Wd=world(B,par,loc)
    err=0;TL={};TF=None
    for i,c in clus.items():
        tl=G(c,'TransformLink').reshape(4,4).T;tf=G(c,'Transform').reshape(4,4).T;TL[i]=tl;TF=tf
        err=max(err,np.abs(tl-Wd[i]).max())
    print('bind check max err',err,'mesh Transform identity?',np.abs(TF-np.eye(4)).max() if TF is not None else None)
    W=defaultdict(dict)
    for i,c in clus.items():
        if c.get('Indexes') is None: continue
        for vi,w in zip(G(c,'Indexes'),G(c,'Weights')): W[int(vi)][i]=float(w)
    return dict(V=V,PV=PV,NR=NR,NI=NI,UV=UV,UI=UI,tex=tex,B=B,par=par,TL=TL,TF=TF,W=W,bindW=Wd)
def load_anim(path,fps_out):
    f,T,O,ids,conns=scene(path)
    B,par=bones_of(O,ids,conns)
    byname={nm(m):i for i,m in B.items()}
    cn={}
    for typ,a,b,prop in conns:
        if a in ids and ids[a].name=='AnimationCurveNode' and b in B and prop: cn[(b,prop.decode())]=a
    cv={}
    for typ,a,b,prop in conns:
        if a in ids and ids[a].name=='AnimationCurve' and b in ids and ids[b].name=='AnimationCurveNode': cv[(b,prop.decode())]=ids[a]
    tmax=0
    for c in O.find('AnimationCurve'): tmax=max(tmax,G(c,'KeyTime').max())
    dur=tmax/KT;n=int(round(dur*fps_out))+1
    ts=np.linspace(0,tmax,n)
    def samp(node,ch,default):
        c=cv.get((node,ch))
        if c is None: return np.full(n,default)
        kt=G(c,'KeyTime').astype(float);kv=G(c,'KeyValueFloat').astype(float)
        return np.interp(ts,kt,kv)
    frames=[]
    chan={}
    for i,m in B.items():
        t0,r0,s0,pre=local_default(m)
        out=[]
        for prop,dflt in (('Lcl Translation',t0),('Lcl Rotation',r0),('Lcl Scaling',s0)):
            node=cn.get((i,prop))
            if node is None: out.append(np.tile(dflt,(n,1)));continue
            out.append(np.stack([samp(node,'d|'+a,dflt[k]) for k,a in enumerate('XYZ')],1))
        chan[i]=(out,pre)
    Ws=[]
    for fi in range(n):
        loc={i:mat(chan[i][0][0][fi],chan[i][0][1][fi],chan[i][0][2][fi],Pre=chan[i][1]) for i in B}
        Wd=world(B,par,loc);Ws.append({nm(B[i]):Wd[i] for i in B})
    print(path,'frames',n,'dur',round(dur,3))
    return Ws,dur
def q_from_m(R):
    t=np.trace(R)
    if t>0:
        s=np.sqrt(t+1)*2;w=.25*s;x=(R[2,1]-R[1,2])/s;y=(R[0,2]-R[2,0])/s;z=(R[1,0]-R[0,1])/s
    elif R[0,0]>R[1,1] and R[0,0]>R[2,2]:
        s=np.sqrt(1+R[0,0]-R[1,1]-R[2,2])*2;w=(R[2,1]-R[1,2])/s;x=.25*s;y=(R[0,1]+R[1,0])/s;z=(R[0,2]+R[2,0])/s
    elif R[1,1]>R[2,2]:
        s=np.sqrt(1+R[1,1]-R[0,0]-R[2,2])*2;w=(R[0,2]-R[2,0])/s;x=(R[0,1]+R[1,0])/s;y=.25*s;z=(R[1,2]+R[2,1])/s
    else:
        s=np.sqrt(1+R[2,2]-R[0,0]-R[1,1])*2;w=(R[1,0]-R[0,1])/s;x=(R[0,2]+R[2,0])/s;y=(R[1,2]+R[2,1])/s;z=.25*s
    q=np.array([x,y,z,w]);return q/np.linalg.norm(q)

def m_from_q(q):
    x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def rot_between(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=np.dot(a,b);s=np.linalg.norm(v)
    if s<1e-8: return np.eye(3)
    K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K*((1-c)/(s*s))
def drink_ik(arr,bnames,TLn,side='Left',mouth=(0.0,0.985,0.30),off=(0,-0.04,0.04),nod=0.0):
    """마시기: 팔이 짧은 체형이라 컵 든 손이 입까지 안 옴 → 손을 입 앞으로 당기고(2뼈 IK) 고개를 살짝 숙임. 원래 손이 얼굴에 가까워지는 만큼만 섞음"""
    ix={n:i for i,n in enumerate(bnames)};S_,E_,H_,Hd=[ix['mixamorig:'+side+k] for k in ('Arm','ForeArm','Hand')]+[ix['mixamorig:Head']]
    kids=[i for n,i in ix.items() if n.startswith('mixamorig:'+side+'Hand') and i!=H_];hk=[i for n,i in ix.items() if n.startswith('mixamorig:HeadTop')]
    hb=TLn['mixamorig:Head'];off0=np.array(mouth)-hb[:3,3];Rb=hb[:3,:3]/np.linalg.norm(hb[:3,0])
    d0=np.array([np.linalg.norm(arr[f,H_,:3]-arr[f,Hd,:3]) for f in range(len(arr))]);far,near=d0.max(),d0.min()
    for f in range(len(arr)):
        w=np.clip((far-d0[f])/max(1e-6,far-near),0,1);w=w*w*(3-2*w)
        if w<=0: continue
        # 고개 숙이기 (머리와 머리끝 뼈를 머리 관절 기준으로 앞으로)
        hp=arr[f,Hd,:3].copy();ang=nod*w;Rn=np.array([[1,0,0],[0,np.cos(ang),-np.sin(ang)],[0,np.sin(ang),np.cos(ang)]])
        for k in [Hd]+hk:
            arr[f,k,:3]=hp+Rn@(arr[f,k,:3]-hp);arr[f,k,3:]=q_from_m(Rn@m_from_q(arr[f,k,3:]))
        Rh=m_from_q(arr[f,Hd,3:])@np.linalg.inv(Rb);M=arr[f,Hd,:3]+Rh@off0;T=M+np.array(off)
        S=arr[f,S_,:3];E=arr[f,E_,:3];H=arr[f,H_,:3];a=np.linalg.norm(E-S);b=np.linalg.norm(H-E)
        Hn=H+w*(T-H);dv=Hn-S;d=np.linalg.norm(dv);d=min(d,(a+b)*.995);u=dv/np.linalg.norm(dv);Hn=S+u*d
        n=np.cross(E-S,H-S);n=n/np.linalg.norm(n) if np.linalg.norm(n)>1e-6 else np.array([0,0,1.])
        v=np.cross(n,u);v/=np.linalg.norm(v)
        if np.dot(v,E-S)<0: v=-v
        cA=np.clip((a*a+d*d-b*b)/(2*a*d),-1,1);En=S+a*(u*cA+v*np.sqrt(1-cA*cA))
        R1=rot_between(E-S,En-S);R2=rot_between(R1@(H-E),Hn-En)@R1
        arr[f,S_,3:]=q_from_m(R1@m_from_q(arr[f,S_,3:]))
        arr[f,E_,:3]=En;arr[f,E_,3:]=q_from_m(R2@m_from_q(arr[f,E_,3:]))
        for k in [H_]+kids:
            arr[f,k,:3]=Hn+R2@(arr[f,k,:3]-H);arr[f,k,3:]=q_from_m(R2@m_from_q(arr[f,k,3:]))
def build(model_path,anims,out_js,out_tex,key,texsize=1024):
    M=load_model(model_path)
    V,PV,NR,NI,UV,UI,W,B=M['V'],M['PV'],M['NR'],M['NI'],M['UV'],M['UI'],M['W'],M['B']
    pass
    used=sorted({b for d in W.values() for b in d},key=lambda i:nm(B[i]))
    bidx={b:k for k,b in enumerate(used)};bnames=[nm(B[b]) for b in used]
    print('bones used',len(used))
    # unweld per corner (pos,uv,normal)
    keys={};vp=[];vn=[];vt=[];vs=[];idx=[]
    for fi in range(len(PV)):
        for k in range(3):
            v=PV[fi,k];p_=V[v];u_=UV[UI[fi,k]];n_=NR[NI[fi,k]];kk=(round(p_[0]*1e5),round(p_[1]*1e5),round(p_[2]*1e5),round(u_[0]*2e5),round(u_[1]*2e5),round(n_[0]*200),round(n_[1]*200),round(n_[2]*200))
            if kk not in keys:
                keys[kk]=len(vp);vp.append(V[v]);vn.append(NR[NI[fi,k]]);vt.append(UV[UI[fi,k]]);vs.append(v)
            idx.append(keys[kk])
    vp=np.array(vp,np.float32);vn=np.array(vn,np.float32);vt=np.array(vt,np.float32);vs=np.array(vs);idx=np.array(idx)
    nv=len(vp);print('render verts',nv,'tris',len(idx)//3)
    si=np.zeros((nv,4),np.uint8);sw=np.zeros((nv,4),np.uint8)
    for j,v in enumerate(vs):
        d=sorted(W[v].items(),key=lambda x:-x[1])[:4];tot=sum(w for b,w in d)
        ws=[w/tot for b,w in d];q=np.round(np.array(ws)*255).astype(int);q[0]+=255-q.sum()
        for k,(b,w) in enumerate(d): si[j,k]=bidx[b];sw[j,k]=q[k]
    mn=vp.min(0);mx=vp.max(0);qp=np.round((vp-mn)/(mx-mn)*65535-32768).astype(np.int16)
    nn=vn/np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-9);qn=np.zeros((nv,4),np.int8);qn[:,:3]=np.round(nn*127)
    print('uv range',vt.min(0),vt.max(0))
    qu=np.round(np.clip(vt,0,1)*65535).astype(np.uint16)
    I=idx.astype(np.uint16 if nv<65536 else np.uint32)
    binv=[np.linalg.inv(M['TL'][b]).astype(np.float32) for b in used]
    out=io.BytesIO()
    clips=[]
    for name,path,fps in anims:
        Ws,dur=load_anim(path,fps)
        nf=len(Ws);arr=np.zeros((nf,len(used),7),np.float32)
        for fi,Wd in enumerate(Ws):
            for k,bn in enumerate(bnames):
                Mw=Wd[bn];arr[fi,k,:3]=Mw[:3,3];arr[fi,k,3:]=q_from_m(Mw[:3,:3]/np.linalg.norm(Mw[:3,0]))
            # quaternion continuity
        for k in range(len(used)):
            for fi in range(1,nf):
                if np.dot(arr[fi,k,3:],arr[fi-1,k,3:])<0: arr[fi,k,3:]*=-1
        hi=bnames.index('mixamorig:Hips');tt=np.arange(nf)
        for ax in (0,2):
            c=np.polyfit(tt,arr[:,hi,ax],1);drift=c[0]*tt;drift-=drift.mean()*0
            arr[:,:,ax]-=(c[0]*tt)[:,None]
        if name=='drink':
            TLn={bnames[k]:M['TL'][b] for k,b in enumerate(used)};drink_ik(arr,bnames,TLn)
            for k in range(len(used)):
                for fi in range(1,nf):
                    if np.dot(arr[fi,k,3:],arr[fi-1,k,3:])<0: arr[fi,k,3:]*=-1
        if name in ('jump',):  # 점프는 게임이 몸을 띄우므로 동작 속 엉덩이가 위로 뜨는 만큼은 모든 뼈에서 뺌 (웅크림은 남김)
            dy=np.maximum(0,arr[:,hi,1]-arr[0,hi,1]);arr[:,:,1]-=dy[:,None]
        print(name,'removed drift per frame',(c[0]))
        clips.append((name,fps,nf,arr))
    hdr=struct.pack('<4sIIII','SKN1'.encode(),nv,len(I),len(used),len(clips))
    out.write(hdr);out.write(np.concatenate([mn,mx]).astype(np.float32).tobytes())
    def pad():
        while out.tell()%4: out.write(b'\0')
    out.write(qp.tobytes());pad();out.write(qn.tobytes());out.write(qu.tobytes());out.write(si.tobytes());out.write(sw.tobytes());out.write(I.tobytes());pad()
    for b in binv: out.write(b.T.ravel().tobytes())   # column-major like three
    for name,fps,nf,arr in clips:
        nb_=name.encode();out.write(struct.pack('<I',len(nb_)));out.write(nb_);pad()
        out.write(struct.pack('<If',nf,fps));out.write(arr.astype(np.float32).tobytes())
    data=out.getvalue();print('bin bytes',len(data))
    open(out_js,'w').write("(window.SKNS=window.SKNS||{})['%s']='%s';"%(key,base64.b64encode(data).decode()))
    t=M['tex']
    try:  # 12/7 손바닥 살색 → 손등 쪽 살색 (palmfix3_손등기준.py: 손만 골라 바꿈, 소매·커프스·장갑은 그대로)
        import cv2,os,importlib.util;_sp=importlib.util.spec_from_file_location('palmfix3',os.path.join(os.path.dirname(os.path.abspath(__file__)),'palmfix3_손등기준.py'));palmfix3=importlib.util.module_from_spec(_sp);_sp.loader.exec_module(palmfix3)
        bgr=cv2.cvtColor(np.array(t),cv2.COLOR_RGB2BGR);fx,st=palmfix3.fix(vp.astype(float),vt.astype(float),idx.reshape(-1,3),bgr,True);print('palmfix3',st);t=Image.fromarray(cv2.cvtColor(fx,cv2.COLOR_BGR2RGB))
    except Exception as e: print('palmfix skip',e)
    t=t.resize((texsize,texsize),Image.LANCZOS);t.save(out_tex,'WEBP',quality=88)
    import json;print(json.dumps(bnames))
if __name__=='__main__':
    key=sys.argv[1];model=sys.argv[2];idle=sys.argv[3];walk=sys.argv[4];outdir=sys.argv[5]
    ex=[(a.split('=')[0],a.split('=',1)[1],30) for a in sys.argv[6:]]  # 추가 동작: 이름=경로 (예: fish=Fishing_Cast.fbx)
    build(model,[('idle',idle,15),('walk',walk,30)]+ex,outdir+'/n3d_'+key+'.js',outdir+'/n3d_'+key+'.webp',key)
