import sys, json, struct, io
import numpy as np, cv2
from PIL import Image

path, out = sys.argv[1], sys.argv[2]
b = open(path, 'rb').read()
assert b[:4] == b'glTF'
o = 12; J = None; BIN = None
while o < len(b):
    ln, ty = struct.unpack('<II', b[o:o+8]); ch = b[o+8:o+8+ln]
    if ty == 0x4E4F534A: J = json.loads(ch)
    elif ty == 0x004E4942: BIN = ch
    o += 8 + ln
CT = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def acc(i):
    a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]
    st = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    dt = CT[a['componentType']]; n = NC[a['type']]
    stride = bv.get('byteStride', 0); isz = np.dtype(dt).itemsize * n
    if stride and stride != isz:
        raw = np.frombuffer(BIN, np.uint8, a['count'] * stride, st).reshape(a['count'], stride)[:, :isz]
        return np.ascontiguousarray(raw).view(dt).reshape(a['count'], n)
    return np.frombuffer(BIN, dt, a['count'] * n, st).reshape(a['count'], n)
print('meshes', len(J['meshes']), 'nodes', len(J.get('nodes', [])), 'mats', len(J.get('materials', [])))
for nd in J.get('nodes', []): print('node', {k: v for k, v in nd.items() if k != 'children'})
Vs = []; Ts = []; Fs = []; texs = []; off = 0
for mi, m in enumerate(J['meshes']):
    for p in m['primitives']:
        V = acc(p['attributes']['POSITION']).astype(np.float64)
        T = acc(p['attributes']['TEXCOORD_0']).astype(np.float64)
        I = acc(p['indices']).reshape(-1, 3).astype(np.int64)
        mat = J['materials'][p.get('material', 0)]
        ti = mat['pbrMetallicRoughness']['baseColorTexture']['index']
        img = J['images'][J['textures'][ti]['source']]; bv = J['bufferViews'][img['bufferView']]
        tex = np.asarray(Image.open(io.BytesIO(BIN[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']])).convert('RGB'))
        print('prim verts', len(V), 'tris', len(I), 'tex', tex.shape, 'mat', {k: v for k, v in mat.items() if k != 'pbrMetallicRoughness'}, mat['pbrMetallicRoughness'].keys())
        Vs.append(V); Ts.append((T, tex)); Fs.append(I)
V = np.vstack(Vs)
lo, hi = V.min(0), V.max(0); print('bbox size', hi - lo)
c = (lo + hi) / 2; R = np.linalg.norm(hi - lo) / 2
views = [('front', 0, 0), ('right', 90, 0), ('back', 180, 0), ('left', 270, 0), ('3/4', 35, 25), ('top', 0, 89)]
S = 520; tiles = []
for name, yaw, pit in views:
    zb = np.full((S, S), -1e9); img = np.full((S, S, 3), (230, 200, 200)[::-1], np.uint8)
    a = np.radians(yaw); e = np.radians(pit)
    Ry = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    Rx = np.array([[1, 0, 0], [0, np.cos(e), -np.sin(e)], [0, np.sin(e), np.cos(e)]])
    Rm = Rx @ Ry
    for (T, tex), I, V0 in zip(Ts, Fs, Vs):
        P = (V0 - c) @ Rm.T
        tri = P[I]; nrm = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); nl = np.linalg.norm(nrm, axis=1) + 1e-12; nz = nrm[:, 2] / nl
        uv = T[I].mean(1); th, tw = tex.shape[:2]
        col = tex[np.clip(((uv[:, 1]) * th).astype(int), 0, th - 1), np.clip((uv[:, 0] * tw).astype(int), 0, tw - 1)].astype(float)
        sh = np.clip(0.6 + 0.4 * np.abs(nz), 0.3, 1)[:, None]
        cc = (col * sh).clip(0, 255).astype(np.uint8)
        sc = S * 0.47 / R
        xy = np.stack([S / 2 + tri[:, :, 0] * sc, S / 2 - tri[:, :, 1] * sc], -1)
        zc = tri[:, :, 2].mean(1)
        order = np.argsort(zc)
        for i in order:
            cv2.fillConvexPoly(img, np.round(xy[i] * 4).astype(np.int32), tuple(int(x) for x in cc[i][::-1]), lineType=cv2.LINE_8, shift=2)
    cv2.putText(img, name, (8, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (40, 40, 40), 2)
    tiles.append(img)
row1 = np.hstack(tiles[:3]); row2 = np.hstack(tiles[3:])
cv2.imwrite(out, np.vstack([row1, row2]), [cv2.IMWRITE_JPEG_QUALITY, 85])
