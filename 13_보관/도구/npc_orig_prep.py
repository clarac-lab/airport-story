import sys,os
from PIL import Image
F='/home/claude/final/';N,key=sys.argv[1],sys.argv[2];front=sys.argv[3]
D=f'/home/claude/airport-story/13_보관/인물_3D/{N}/'
for s in ['1_원래그림','2_T자세그림','3_3D','4_리깅']:os.makedirs(D+s,exist_ok=True)
for s in ['2_T자세그림','3_3D','4_리깅']:open(D+s+'/.keep','a').close()
def find(base):
  for ext in ['.png','.webp','.jpg']:
    p=F+base+ext
    if os.path.exists(p):return p
  raise SystemExit('missing '+base)
srcs=[find('4_캐릭터_앞/'+front),find(f'6_캐릭터_옆/{key}_l'),find(f'5_캐릭터_뒤/{key}_back'),find(f'6_캐릭터_옆/{key}_r')]
ims=[]
for s,d in zip(srcs,['1_front','2_left','3_back','4_right']):
  im=Image.open(s).convert('RGB');im.save(D+f'1_원래그림/{N}_원래_{d}.png',optimize=True);ims.append(im)
H=600;ims=[i.resize((int(i.width*H/i.height),H)) for i in ims];c=Image.new('RGB',(sum(i.width for i in ims),H),'white');x=0
for i in ims:c.paste(i,(x,0));x+=i.width
c.save(f'/tmp/pv_{key}.jpg');print('ok',srcs)
