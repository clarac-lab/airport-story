set -e
cd /tmp/dec
python3 prep.py "$1" /tmp/dec | tail -1
./qem in.bin out.bin $3 2>&1 | tail -1
python3 -c "
import numpy as np,struct
f=open('/tmp/dec/in.bin','rb');nv,nt=struct.unpack('<ii',f.read(8));np.save('/tmp/dec/pw.npy',np.frombuffer(f.read(24*nv),np.float64).reshape(-1,3))"
rm -f in.bin
python3 build.py "$1" out.bin "$2" /tmp/dec/cmp.jpg | tail -2
rm -f m_orig.bin r.ppm tex.rgb pw.npy
df -h / | tail -1
