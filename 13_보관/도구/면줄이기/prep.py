import sys, json, struct, io
import numpy as np
src, outdir = sys.argv[1], sys.argv[2]
b = open(src, 'rb').read()
o = 12; J = None; BIN = None
while o < len(b):
    ln, ty = struct.unpack('<II', b[o:o+8]); ch = b[o+8:o+8+ln]
    if ty == 0x4E4F534A: J = json.loads(ch)
    elif ty == 0x004E4942: BIN = ch
    o += 8 + ln
CT = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}
def acc(i):
    a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]
    st = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.frombuffer(BIN, CT[a['componentType']], a['count'] * NC[a['type']], st).reshape(a['count'], NC[a['type']])
p = J['meshes'][0]['primitives'][0]
P = acc(p['attributes']['POSITION']).astype(np.float32)
T = acc(p['attributes']['TEXCOORD_0']).astype(np.float32)
I = acc(p['indices']).reshape(-1, 3).astype(np.int64)
# weld by exact position
u, inv = np.unique(P, axis=0, return_inverse=True)
inv = inv.ravel()
W = inv[I].astype(np.int32)
TUV = T[I].reshape(-1, 6).astype(np.float32)
# drop degenerate (welded) triangles
ok = (W[:, 0] != W[:, 1]) & (W[:, 1] != W[:, 2]) & (W[:, 0] != W[:, 2])
W = W[ok]; TUV = TUV[ok]
print('orig verts', len(P), 'welded', len(u), 'tris', len(I), 'kept', len(W))
with open(outdir + '/in.bin', 'wb') as f:
    f.write(struct.pack('<ii', len(u), len(W)))
    f.write(u.astype(np.float64).tobytes()); f.write(W.tobytes()); f.write(TUV.tobytes())
mat = J['materials'][p.get('material', 0)]
ti = mat['pbrMetallicRoughness']['baseColorTexture']['index']
img = J['images'][J['textures'][ti]['source']]; bv = J['bufferViews'][img['bufferView']]
open(outdir + '/tex.bin', 'wb').write(BIN[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']])
json.dump({'mime': img.get('mimeType', 'image/jpeg'), 'node': J['nodes'][0], 'mat': mat}, open(outdir + '/meta.json', 'w'))
