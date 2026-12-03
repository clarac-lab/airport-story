import sys,json,struct,numpy as np,glob,os
sys.path.insert(0,'/tmp/an4/tool');from conv import conv
H={};blobs=[];off=0
for f in sorted(glob.glob('/tmp/lost3/*.glb')):
  k=os.path.basename(f)[:-4];parts=conv(f)
  P=np.concatenate([p[1] for p in parts]);N=np.concatenate([p[2] for p in parts]);C=np.concatenate([p[3] for p in parts])
  I=[];b=0
  for p in parts:I.append(p[4]+b);b+=len(p[1])
  I=np.concatenate(I)
  mn,mx=P.min(0),P.max(0);ctr=np.array([(mn[0]+mx[0])/2,mn[1],(mn[2]+mx[2])/2]);P=P-ctr;sz=float((mx-mn).max())
  QS=float(np.abs(P).max())*1.01
  Q=np.round(P/QS*32767).astype(np.int16);Nq=np.clip(np.round(N*127),-127,127).astype(np.int8);Cq=np.clip(np.round(C*255),0,255).astype(np.uint8);Iq=I.astype(np.uint16)
  o={}
  for name,bb in zip(['p','n','c','i'],[Q.tobytes(),Nq.tobytes(),Cq.tobytes(),Iq.tobytes()]):
    pad=(-len(bb))%4;o[name]=off;blobs.append(bb+b'\0'*pad);off+=len(bb)+pad
  o.update(nv=len(P),ni=len(I),qs=QS,sz=sz,dim=[round(float(v),3) for v in (mx-mn)]);H[k]=o;print(k,o['nv'],o['ni']//3,o['dim'],'col',C.mean(0).round(2))
hj=json.dumps(H,separators=(',',':')).encode();hj+=b' '*((-len(hj))%4)
open('/home/claude/airport-story/b/lost3d.bin','wb').write(struct.pack('<I',len(hj))+hj+b''.join(blobs))
