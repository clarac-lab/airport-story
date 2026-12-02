# 소품 GLB → b/props3d.js  (정점색·양자화, 부품별 분리, 알록달록 색 조정)
import sys,json,struct,base64,os,glob,colorsys
import numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
# 보라 계열 → 소품마다 다른 포인트 색 (색상환 각도, 채도 보정)
HUE={'01_picnic_table':200,'02_street_lamp':165,'04_daisy_pot':335,'07_safety_rope':352,'08_luggage_cart':205,'09_maintenance_cart':160,'10_fountain':330,
 '12_well':8,'13_vending_machine':345,'14_boarding_stairs':205,'15_weather_station':160,'16_airport_seats':205,'17_trash_bin':150,'18_tow_tractor':40,
 '19_fire_extinguisher_cabinet':355,'20_aircraft_tire_rack':200,'22_market_stall':345,'26_papi':205,'27_barricade':15,'28_airport_fence':200,'28a_fence_panel_2m':200,
 '28b_fence_post':200,'28c_fence_extension_2m':200,'29_gate':355,'30_cctv_pole':205,'03_safety_cone':225,'21_taxiway_sign':265,'11_bicycle':None,'31_flower_box':None}
def recolor(rgb,key):
    r,g,b=rgb;h,l,s=colorsys.rgb_to_hls(r,g,b);hd=h*360
    tgt=HUE.get(key,None)
    if s>.12 and 245<=hd<=300 and tgt is not None:
        hd=tgt;s=min(1,s*1.45+.18);l=min(.8,max(.2,l*.9))
        if tgt in (40,) : l=min(.9,l*1.05)
    elif s>.12:
        s=min(1,s*1.35+.08);l=min(.86,l*.96)
    h=(hd%360)/360;return colorsys.hls_to_rgb(h,l,s)
def lin2s(c): return np.where(c<=.0031308,c*12.92,1.055*np.power(np.maximum(c,0),1/2.4)-.055)
def s2lin(c): return np.where(c<=.04045,c/12.92,np.power((c+.055)/1.055,2.4))
res={}
for f in sorted(sys.argv[2:]):
  key=os.path.splitext(os.path.basename(f))[0]
  b=open(f,'rb').read();o=12;J=None;BIN=None
  while o<len(b):
    L,T=struct.unpack('<II',b[o:o+8]);d=b[o+8:o+8+L]
    if T==0x4E4F534A:J=json.loads(d)
    elif T==0x004E4942:BIN=d
    o+=8+L
  def acc(i):
    a=J['accessors'][i];bv=J['bufferViews'][a['bufferView']];dt=CT[a['componentType']];n=NC[a['type']]
    off=bv.get('byteOffset',0)+a.get('byteOffset',0);st=bv.get('byteStride',0);cnt=a['count'];isz=np.dtype(dt).itemsize*n
    arr=np.stack([np.frombuffer(BIN,dt,n,off+k*st) for k in range(cnt)]) if st and st!=isz else np.frombuffer(BIN,dt,cnt*n,off).reshape(cnt,n)
    arr=arr.astype(np.float32)
    if a.get('normalized'):arr=arr/{np.uint8:255.,np.uint16:65535.,np.int8:127.,np.int16:32767.}[dt]
    return arr
  def trs(nd):
    M=np.eye(4)
    if 'matrix' in nd: return np.array(nd['matrix']).reshape(4,4).T
    t=nd.get('translation',[0,0,0]);r=nd.get('rotation',[0,0,0,1]);s=nd.get('scale',[1,1,1]);x,y,z,w=r
    R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    M[:3,:3]=R*np.array(s);M[:3,3]=t;return M
  parts={};pivot=None
  def add(k,p,n,c,idx):
    P=parts.setdefault(k,{'P':[],'N':[],'C':[],'I':[],'b':0});P['P'].append(p);P['N'].append(n);P['C'].append(c);P['I'].append(idx+P['b']);P['b']+=len(p)
  def walk(ni,PM,tag):
    global pivot
    nd=J['nodes'][ni];M=PM@trs(nd);nm=nd.get('name','')
    if nm=='GateArmPivot':tag='arm';pivot=M[:3,3].tolist()
    if 'mesh' in nd:
      for pr in J['meshes'][nd['mesh']]['primitives']:
        at=pr['attributes'];p=acc(at['POSITION']);n=acc(at['NORMAL']) if 'NORMAL' in at else None
        mt=J['materials'][pr['material']] if 'material' in pr else {};mn=mt.get('name','')
        bc=np.array(mt.get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[:3],np.float32)
        cs=lin2s(bc);cs=np.array(recolor(tuple(cs),key),np.float32)
        idx=acc(pr['indices']).astype(np.uint32).ravel() if 'indices' in pr else np.arange(len(p),dtype=np.uint32)
        if n is None:
          tri=idx.reshape(-1,3);fn=np.cross(p[tri[:,1]]-p[tri[:,0]],p[tri[:,2]]-p[tri[:,0]]);n=np.zeros_like(p)
          for cc in range(3):np.add.at(n,tri[:,cc],fn)
        p=(np.c_[p,np.ones(len(p))]@M.T)[:,:3];n=n@np.linalg.inv(M[:3,:3]).T;n/=np.maximum(1e-9,np.linalg.norm(n,axis=1,keepdims=True))
        k=tag
        if nm.startswith('PAPI_lens'):k=nm;cs=np.array([.96,.93,.87],np.float32)
        elif key in('10_fountain','12_well') and 'blue' in (nm+mn):k='water'
        elif key=='02_street_lamp' and nm=='light':k='glow'
        add(k,p,n,np.tile(cs,(len(p),1)),idx)
    for ch in nd.get('children',[]):walk(ch,M,tag)
  for ni in J['scenes'][J.get('scene',0)]['nodes']:walk(ni,np.eye(4),'body')
  out={'parts':{}}
  allp=np.concatenate([np.concatenate(v['P']) for v in parts.values()]);out['min']=allp.min(0).round(3).tolist();out['max']=allp.max(0).round(3).tolist()
  if pivot:out['pivot']=[round(v,4) for v in pivot]
  e=lambda a:base64.b64encode(a.tobytes()).decode()
  for k,v in parts.items():
    p=np.concatenate(v['P']).astype(np.float32);n=np.concatenate(v['N']);c=np.concatenate(v['C']);i=np.concatenate(v['I'])
    if k=='arm' and pivot:p=p-np.array(pivot,np.float32)
    i=i.astype(np.uint16) if i.max()<65535 else i.astype(np.uint32)
    mn=p.min(0);mx=p.max(0);sc=np.maximum(mx-mn,1e-6)
    out['parts'][k]={'q':1,'p':e(np.round((p-mn)/sc*65535-32768).astype(np.int16)),'n':e(np.round(n*127).astype(np.int8)),'c':e(np.round(np.clip(c,0,1)*255).astype(np.uint8)),'i':e(i),'i32':int(i.dtype==np.uint32),'min':mn.round(5).tolist(),'max':mx.round(5).tolist()}
  res[key]=out
  print(key,{k:len(np.concatenate(v['P'])) for k,v in parts.items()},'size',(allp.max(0)-allp.min(0)).round(2))
open(sys.argv[1],'w').write('window.PROPS3D=%s;'%json.dumps(res,separators=(',',':')))
print('KB',os.path.getsize(sys.argv[1])//1024)
