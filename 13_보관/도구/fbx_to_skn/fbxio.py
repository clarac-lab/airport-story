import struct,zlib,numpy as np
ARR={'f':('<f',np.float32),'d':('<d',np.float64),'l':('<q',np.int64),'i':('<i',np.int32),'b':('<b',np.int8)}
RAWS={}
class Node:
    def __init__(s,name,props,kids,sent): s.name,s.props,s.kids,s.sent=name,props,kids,sent
    def find(s,n): return [k for k in s.kids if k.name==n]
    def get(s,n):
        r=s.find(n); return r[0] if r else None
def _rprop(b,o):
    t=chr(b[o]);o+=1
    if t=='Y': return (t,struct.unpack_from('<h',b,o)[0]),o+2
    if t=='C': return (t,b[o]),o+1
    if t=='I': return (t,struct.unpack_from('<i',b,o)[0]),o+4
    if t=='F': return (t,struct.unpack_from('<f',b,o)[0]),o+4
    if t=='D': return (t,struct.unpack_from('<d',b,o)[0]),o+8
    if t=='L': return (t,struct.unpack_from('<q',b,o)[0]),o+8
    if t in 'SR':
        n=struct.unpack_from('<I',b,o)[0];return (t,bytes(b[o+4:o+4+n])),o+4+n
    if t in ARR:
        n,enc,cl=struct.unpack_from('<III',b,o);orig=bytes(b[o-1:o+12+cl]);o+=12;raw=bytes(b[o:o+cl]);o+=cl
        if enc==1: raw=zlib.decompress(raw)
        a=np.frombuffer(raw,ARR[t][1]).copy();RAWS[id(a)]=(a,orig)
        return (t,a),o
    raise ValueError(t)
def _rnode(b,o):
    end,np_,pl=struct.unpack_from('<QQQ',b,o);nl=b[o+24]
    if end==0: return None,o+25
    name=b[o+25:o+25+nl].decode();p=o+25+nl;props=[]
    for _ in range(np_):
        pr,p=_rprop(b,p);props.append(pr)
    kids=[];sent=False
    while p<end:
        k,p2=_rnode(b,p)
        if k is None: sent=True;p=p2;break
        kids.append(k);p=p2
    return Node(name,props,kids,sent),end
def read(path):
    b=open(path,'rb').read();ver=struct.unpack_from('<I',b,23)[0];o=27;top=[]
    while True:
        n,o2=_rnode(b,o)
        if n is None: o=o2;break
        top.append(n);o=o2
    foot_id=b[o:o+16];magic=b[-16:]
    return {'ver':ver,'top':top,'foot_id':foot_id,'magic':magic,'head':b[:27]}
def _wprop(t,v):
    if t=='Y': return b'Y'+struct.pack('<h',v)
    if t=='C': return b'C'+bytes([v])
    if t=='I': return b'I'+struct.pack('<i',v)
    if t=='F': return b'F'+struct.pack('<f',v)
    if t=='D': return b'D'+struct.pack('<d',v)
    if t=='L': return b'L'+struct.pack('<q',v)
    if t in 'SR': return t.encode()+struct.pack('<I',len(v))+v
    r=RAWS.get(id(v))
    if r is not None and r[0] is v: return r[1]
    a=np.ascontiguousarray(v,dtype=ARR[t][1]);raw=a.tobytes()
    if len(raw)>128: c=zlib.compress(raw);return t.encode()+struct.pack('<III',len(a),1,len(c))+c
    return t.encode()+struct.pack('<III',len(a),0,len(raw))+raw
def _wnode(n,base):
    pb=b''.join(_wprop(t,v) for t,v in n.props);nm=n.name.encode()
    body=pb;p=base+25+len(nm)+len(pb);kb=[]
    for k in n.kids:
        d=_wnode(k,p);kb.append(d);p+=len(d)
    kids=b''.join(kb)+(b'\0'*25 if n.sent else b'')
    end=base+25+len(nm)+len(pb)+len(kids)
    return struct.pack('<QQQB',end,len(n.props),len(pb),len(nm))+nm+pb+kids
def write(f,path):
    out=bytearray(f['head']);
    for n in f['top']: out+=_wnode(n,len(out))
    out+=b'\0'*25;out+=f['foot_id']
    ofs=len(out);pad=((ofs+15)&~15)-ofs
    if pad==0: pad=16
    out+=b'\0'*(pad+4);out+=struct.pack('<I',f['ver']);out+=b'\0'*120;out+=f['magic']
    open(path,'wb').write(out)
