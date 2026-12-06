import struct,zlib,numpy as np
ARR={'f':np.float32,'d':np.float64,'l':np.int64,'i':np.int32,'b':np.int8}
class N:
    def __init__(s,name,props,kids):s.name,s.props,s.kids=name,props,kids
    def find(s,n):return [k for k in s.kids if k.name==n]
    def get(s,n):
        r=s.find(n);return r[0] if r else None
def rp(b,o):
    t=chr(b[o]);o+=1
    if t=='Y':return struct.unpack_from('<h',b,o)[0],o+2
    if t=='C':return b[o],o+1
    if t=='I':return struct.unpack_from('<i',b,o)[0],o+4
    if t=='F':return struct.unpack_from('<f',b,o)[0],o+4
    if t=='D':return struct.unpack_from('<d',b,o)[0],o+8
    if t=='L':return struct.unpack_from('<q',b,o)[0],o+8
    if t in 'SR':
        n=struct.unpack_from('<I',b,o)[0];return bytes(b[o+4:o+4+n]),o+4+n
    n,enc,cl=struct.unpack_from('<III',b,o);o+=12;raw=bytes(b[o:o+cl]);o+=cl
    if enc==1:raw=zlib.decompress(raw)
    return np.frombuffer(raw,ARR[t]).copy(),o
def rn(b,o,big):
    if big:end,np_,pl=struct.unpack_from('<QQQ',b,o);h=24
    else:end,np_,pl=struct.unpack_from('<III',b,o);h=12
    nl=b[o+h]
    if end==0:return None,o+h+1
    name=b[o+h+1:o+h+1+nl].decode('latin1');p=o+h+1+nl;props=[]
    for _ in range(np_):
        v,p=rp(b,p);props.append(v)
    kids=[]
    while p<end:
        k,p2=rn(b,p,big)
        if k is None:p=p2;break
        kids.append(k);p=p2
    return N(name,props,kids),end
def read(path):
    b=open(path,'rb').read();ver=struct.unpack_from('<I',b,23)[0];big=ver>=7500;o=27;top=[]
    while o<len(b)-200:
        n,o2=rn(b,o,big)
        if n is None:break
        top.append(n);o=o2
    return {n.name:n for n in top}
