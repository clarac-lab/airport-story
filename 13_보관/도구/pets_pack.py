import sys,json,struct,numpy as np,glob,os
sys.path.insert(0,'/tmp/an4/tool');from conv import conv
KEY={'01_beagle_main':'beagle','02_orange_tabby_main':'tabby','03_german_shepherd':'shepherd','04_gray_cat':'graycat','05_calico_cat':'calico','06_fox':'fox','07_rabbit':'rabbit','08_tanuki':'tanuki','09_deer':'deer','10_fox_cub':'foxcub','11_antlerless_deer':'doe'}
def grp(nm):
  l=nm.lower()
  if l.startswith('leg_'):
    p=nm.split('_');f=p[1];s=p[2];return ('legF' if f=='0' else 'legB')+('R' if s=='-1' else 'L')
  if 'tail' in l:return 'tail'
  if any(k in l for k in ['head','ear','eye','nose','muzzle','smile','antler','cheek','mask','brow','whisker','mouth']):return 'head'
  return 'body'
H={};blobs=[];off=0;QS=3.0
for f in sorted(glob.glob('/tmp/an4/x/*.glb')):
  k=KEY[os.path.basename(f)[:-4]];parts=conv(f);G={}
  for nm,P,N,C,I in parts:
    g=grp(nm);G.setdefault(g,[]).append((P,N,C,I))
  allP=np.concatenate([p[1] for p in parts]);ent={'h':float(allP[:,1].max()),'parts':{}}
  for g,L in G.items():
    P=[];N=[];C=[];I=[];b=0
    for (p,n,c,i) in L:P.append(p);N.append(n);C.append(c);I.append(i+b);b+=len(p)
    P=np.concatenate(P);N=np.concatenate(N);C=np.concatenate(C);I=np.concatenate(I)
    mn,mx=P.min(0),P.max(0)
    if g.startswith('leg'):pv=[(mn[0]+mx[0])/2,mx[1]-.04,(mn[2]+mx[2])/2]
    elif g=='head':pv=[0,mn[1]+(mx[1]-mn[1])*.22,mn[2]+(mx[2]-mn[2])*.3]
    elif g=='tail':
      zmax=mx[2];sel=P[:,2]>zmax-.12;pv=[float(P[sel,0].mean()),float(P[sel,1].mean()),float(zmax)]
    else:pv=[0,0,0]
    pv=np.array(pv,np.float32);Q=np.clip(np.round((P-pv)/QS*32767),-32767,32767).astype(np.int16)
    Nq=np.clip(np.round(N*127),-127,127).astype(np.int8);Cq=np.clip(np.round(C*255),0,255).astype(np.uint8)
    assert len(P)<65536;Iq=I.astype(np.uint16)
    seg=[Q.tobytes(),Nq.tobytes(),Cq.tobytes(),Iq.tobytes()];o={}
    for name,bb in zip(['p','n','c','i'],seg):
      pad=(-len(bb))%4;o[name]=off;blobs.append(bb+b'\0'*pad);off+=len(bb)+pad
    o.update(nv=len(P),ni=len(I),pv=[round(float(v),4) for v in pv]);ent['parts'][g]=o
  H[k]=ent;print(k,{g:(v['nv'],v['ni']//3) for g,v in ent['parts'].items()})
H['_qs']=QS
hj=json.dumps(H,separators=(',',':')).encode();hj+=b' '*((-len(hj))%4)
out=struct.pack('<I',len(hj))+hj+b''.join(blobs)
open('/home/claude/airport-story/b/pets.bin','wb').write(out);print('bytes',len(out))
