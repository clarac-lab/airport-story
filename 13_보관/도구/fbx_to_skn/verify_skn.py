import sys,base64,struct,numpy as np
sys.path.insert(0,'/tmp/star/tools');from rz import render
from PIL import Image
def dec(js):
    s=open(js).read();b=base64.b64decode(s.split("']='",1)[1].rstrip("';"));o=0
    mg,nv,ni,nb,nc=struct.unpack_from('<4sIIII',b,0);o=20
    mn=np.frombuffer(b,np.float32,3,o);mx=np.frombuffer(b,np.float32,3,o+12);o+=24
    def al():
        nonlocal o
        o+=(4-o%4)%4
    qp=np.frombuffer(b,np.int16,nv*3,o).reshape(-1,3);o+=nv*6;al()
    qn=np.frombuffer(b,np.int8,nv*4,o).reshape(-1,4);o+=nv*4
    qu=np.frombuffer(b,np.uint16,nv*2,o).reshape(-1,2);o+=nv*4
    si=np.frombuffer(b,np.uint8,nv*4,o).reshape(-1,4);o+=nv*4
    sw=np.frombuffer(b,np.uint8,nv*4,o).reshape(-1,4);o+=nv*4
    dt=np.uint16 if nv<65536 else np.uint32;I=np.frombuffer(b,dt,ni,o);o+=ni*np.dtype(dt).itemsize;al()
    binv=np.frombuffer(b,np.float32,nb*16,o).reshape(nb,4,4).transpose(0,2,1);o+=nb*64
    clips={}
    for c in range(nc):
        l=struct.unpack_from('<I',b,o)[0];o+=4;name=b[o:o+l].decode();o+=l;al()
        nf,fps=struct.unpack_from('<If',b,o);o+=8
        arr=np.frombuffer(b,np.float32,nf*nb*7,o).reshape(nf,nb,7);o+=nf*nb*28;clips[name]=(fps,arr)
    P=(qp.astype(float)+32768)/65535*(mx-mn)+mn;U=qu/65535.
    return P,U,I.reshape(-1,3),si,sw/255.,binv,clips
def qm(q):
    x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def pose(P,si,sw,binv,fr):
    Ms=[]
    for k in range(len(binv)):
        M=np.eye(4);M[:3,:3]=qm(fr[k,3:]);M[:3,3]=fr[k,:3];Ms.append(M@binv[k])
    Ms=np.array(Ms);Ph=np.c_[P,np.ones(len(P))];out=np.zeros((len(P),3))
    for j in range(4): out+=sw[:,j,None]*np.einsum('nij,nj->ni',Ms[si[:,j]],Ph)[:,:3]
    return out
if __name__=='__main__':
    js,tex,outp=sys.argv[1],sys.argv[2],sys.argv[3]
    P,U,I,si,sw,binv,clips=dec(js);T=np.array(Image.open(tex).convert('RGB'))
    ims=[]
    for P2 in (P,pose(P,si,sw,binv,clips['idle'][1][0]),pose(P,si,sw,binv,clips['walk'][1][8]),pose(P,si,sw,binv,clips['walk'][1][24])):
        PP=P2[I.ravel()];UU=U[I.ravel()];F=np.arange(len(PP)).reshape(-1,3)
        ang=0 if len(ims)<2 else np.radians(-90)
        ims.append(render(PP,UU,F,T,ang,0,0.8,0.95,300)[0])
    Image.fromarray(np.hstack(ims)).save(outp)
