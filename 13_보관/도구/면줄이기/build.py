# build mesh.bin for original and decimated, write decimated GLB, render comparison
import sys, json, struct, io, subprocess, os
import numpy as np, cv2
from PIL import Image
D = '/tmp/dec'; src = sys.argv[1]; dec = sys.argv[2]; glb_out = sys.argv[3]; cmp_out = sys.argv[4]
# --- welded positions
f = open(D + '/in.bin', 'rb'); nv, nt = struct.unpack('<ii', f.read(8)); Pw = np.frombuffer(f.read(24 * nv), np.float64).reshape(-1, 3); f.close()
f = open(dec, 'rb'); n2, = struct.unpack('<i', f.read(4)); Td = np.frombuffer(f.read(12 * n2), np.int32).reshape(-1, 3); UVd = np.frombuffer(f.read(24 * n2), np.float32).reshape(-1, 3, 2); f.close()
def smooth_normals(P, I):
    n = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, I[:, k], n)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-20)
# decimated: split vertices by (welded id, uv)
Nw = smooth_normals(Pw, Td.astype(np.int64))
key = np.concatenate([Td.reshape(-1, 1).astype(np.float64), UVd.reshape(-1, 2).astype(np.float64)], 1)
uk, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel()
wid = uk[:, 0].astype(np.int64)
Pd = Pw[wid].astype(np.float32); Nd = Nw[wid].astype(np.float32); Ud = uk[:, 1:3].astype(np.float32); Id = inv.reshape(-1, 3).astype(np.uint32)
print('decimated verts', len(Pd), 'tris', len(Id))
# --- original arrays straight from glb
b = open(src, 'rb').read(); o = 12
while o < len(b):
    ln, ty = struct.unpack('<II', b[o:o+8]); ch = b[o+8:o+8+ln]
    if ty == 0x4E4F534A: J = json.loads(ch)
    elif ty == 0x004E4942: BIN = ch
    o += 8 + ln
CT = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}
def acc(i):
    a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]; st = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.frombuffer(BIN, CT[a['componentType']], a['count'] * NC[a['type']], st).reshape(a['count'], NC[a['type']])
p = J['meshes'][0]['primitives'][0]
Po = acc(p['attributes']['POSITION']).astype(np.float64); Uo = acc(p['attributes']['TEXCOORD_0']).astype(np.float32); Io = acc(p['indices']).reshape(-1, 3).astype(np.int64)
# welded smooth normals for original too (same method)
_, winv = np.unique(Po.astype(np.float32), axis=0, return_inverse=True); winv = winv.ravel()
Nwo = smooth_normals(Pw, winv[Io]); No = Nwo[winv].astype(np.float32)
def wmesh(path, P, N, U, I):
    with open(path, 'wb') as f:
        f.write(struct.pack('<ii', len(P), len(I))); f.write(np.asarray(P, np.float32).tobytes()); f.write(np.asarray(N, np.float32).tobytes()); f.write(np.asarray(U, np.float32).tobytes()); f.write(np.asarray(I, np.int32).tobytes())
wmesh(D + '/m_orig.bin', Po, No, Uo, Io); wmesh(D + '/m_dec.bin', Pd, Nd, Ud, Id)
tex = Image.open(D + '/tex.bin').convert('RGB'); tw, th = tex.size; open(D + '/tex.rgb', 'wb').write(np.asarray(tex).tobytes())
# --- write decimated GLB (same texture, same material)
meta = json.load(open(D + '/meta.json'))
texb = open(D + '/tex.bin', 'rb').read()
bufs = [Pd.tobytes(), Nd.tobytes(), Ud.tobytes(), Id.tobytes(), texb]
offs = []; blob = b''
for x in bufs:
    offs.append(len(blob)); blob += x + b'\0' * ((4 - len(x) % 4) % 4)
gj = {'asset': {'version': '2.0', 'generator': 'airport-story qem'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
      'nodes': [{'name': 'mesh', 'mesh': 0}],
      'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'material': 0}]}],
      'materials': [{'name': 'mat', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0.0, 'roughnessFactor': 1.0}}],
      'textures': [{'source': 0}], 'images': [{'bufferView': 4, 'mimeType': meta['mime']}],
      'buffers': [{'byteLength': len(blob)}],
      'bufferViews': [{'buffer': 0, 'byteOffset': offs[0], 'byteLength': len(bufs[0]), 'target': 34962},
                      {'buffer': 0, 'byteOffset': offs[1], 'byteLength': len(bufs[1]), 'target': 34962},
                      {'buffer': 0, 'byteOffset': offs[2], 'byteLength': len(bufs[2]), 'target': 34962},
                      {'buffer': 0, 'byteOffset': offs[3], 'byteLength': len(bufs[3]), 'target': 34963},
                      {'buffer': 0, 'byteOffset': offs[4], 'byteLength': len(bufs[4])}],
      'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(Pd), 'type': 'VEC3', 'min': Pd.min(0).tolist(), 'max': Pd.max(0).tolist()},
                    {'bufferView': 1, 'componentType': 5126, 'count': len(Pd), 'type': 'VEC3'},
                    {'bufferView': 2, 'componentType': 5126, 'count': len(Pd), 'type': 'VEC2'},
                    {'bufferView': 3, 'componentType': 5125, 'count': Id.size, 'type': 'SCALAR'}]}
js = json.dumps(gj).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
with open(glb_out, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)))
    f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js); f.write(struct.pack('<II', len(blob), 0x004E4942)); f.write(blob)
print('glb', os.path.getsize(glb_out))
# --- render comparison
lo, hi = Pw.min(0), Pw.max(0); c = (lo + hi) / 2; R = np.linalg.norm(hi - lo) / 2
def render(m, yaw, pit, zoom, W, H, cc=None):
    cc = c if cc is None else cc
    subprocess.run([D + '/rast', m, D + '/tex.rgb', str(tw), str(th), str(yaw), str(pit), str(zoom), *[str(x) for x in cc], str(W), str(H), D + '/r.ppm'], check=True)
    return cv2.imread(D + '/r.ppm')
views = [(0, 0), (90, 0), (35, 25), (-150, 20), (0, 89)]
S = 440; zm = S * 0.47 / R
rows = []
for m, lab in [(D + '/m_orig.bin', 'ORIGINAL %d tris' % len(Io)), (D + '/m_dec.bin', 'REDUCED %d tris' % len(Id))]:
    tiles = [render(m, y, p_, zm, S, S) for y, p_ in views]
    row = np.hstack(tiles); cv2.putText(row, lab, (10, 28), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (30, 30, 30), 2); rows.append(row)
# close-ups: cockpit/nose and landing gear
zc = S * 2.2 / R
crops = []
for m in [D + '/m_orig.bin', D + '/m_dec.bin']:
    crops.append(np.hstack([render(m, 35, 25, zc, S + 220, S, c + np.array([0.18 * R, 0.0, 0.0])), render(m, 90, 0, zc, S + 220, S, c + np.array([0.0, -0.12 * R, 0.0]))]))
cl = np.vstack([np.hstack([crops[0][:, :S + 220], crops[1][:, :S + 220]]), np.hstack([crops[0][:, S + 220:], crops[1][:, S + 220:]])])
cv2.putText(cl, 'close-up: left ORIGINAL / right REDUCED', (10, 28), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (30, 30, 30), 2)
cv2.imwrite(cmp_out, np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 88])
cv2.imwrite(cmp_out.replace('.jpg', '_closeup.jpg'), cl, [cv2.IMWRITE_JPEG_QUALITY, 88])
