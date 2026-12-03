import sys,json,struct,numpy as np
sys.path.insert(0,'/tmp/an4/tool');from conv import conv
def pack(items,out):
  H={};blobs=[];off=0
  for key,f,gemidx in items:
    ps=conv('/tmp/mf/x/'+f);P=[];N=[];C=[];G=[];I=[];b=0
    for pi,(nm,p,n,c,i) in enumerate(ps):
      P.append(p);N.append(n);C.append(np.clip(c,0,1)**(1/2.2));G.append(np.full(len(p),255 if int(nm[:2]) in gemidx else 0,np.uint8));I.append(i+b);b+=len(p)
    P=np.concatenate(P);N=np.concatenate(N);C=np.concatenate(C);G=np.concatenate(G);I=np.concatenate(I).astype(np.uint16)
    QS=float(np.abs(P).max())*1.01;o={}
    for k,bb in zip(['p','n','c','g','i'],[np.round(P/QS*32767).astype(np.int16).tobytes(),np.clip(np.round(N*127),-127,127).astype(np.int8).tobytes(),np.clip(np.round(C*255),0,255).astype(np.uint8).tobytes(),G.tobytes(),I.tobytes()]):
      pad=(-len(bb))%4;o[k]=off;blobs.append(bb+b'\0'*pad);off+=len(bb)+pad
    o.update(nv=len(P),ni=len(I),qs=QS,sz=[round(float(v),3) for v in P.max(0)-P.min(0)]);H[key]=o;print(key,o['nv'],o['sz'],'col',C.mean(0).round(2))
  hj=json.dumps(H).encode();hj+=b' '*((-len(hj))%4);open(out,'wb').write(struct.pack('<I',len(hj))+hj+b''.join(blobs))
pack([('stone','04_stone.glb',[]),('copper_ore','05_copper_ore.glb',[6,7,8,9,10]),('iron_ore','06_iron_ore.glb',[3,4]),('silver_ore','07_silver_ore.glb',[6,7,8]),('gold_ore','08_gold_ore.glb',[6,7,8])],'/home/claude/airport-story/b/cave/ores2.bin')
pack([('iron','01_iron_scrap.glb',[]),('alu','02_aluminum_scrap.glb',[]),('copper','03_copper_scrap.glb',[])],'/home/claude/airport-story/b/fod3d.bin')
