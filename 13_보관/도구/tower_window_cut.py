# 관제실 그림의 창(바깥 풍경)만 투명하게 뚫은 복사본 → b/tw/tower3*_cut.webp (원본 pix/tower3*.webp는 그대로)
import numpy as np,cv2,sys
from PIL import Image,ImageDraw,ImageFilter
SRC='/home/claude/airport-story/pix/';OUT='/home/claude/airport-story/b/tw/'
W,H=3168,1344
WIN=[[(0,0),(150,0),(298,630),(190,630),(190,582),(0,582)],
     [(226,0),(530,0),(530,642),(380,642)],
     [(796,84),(1078,118),(1166,470),(1172,488),(862,488),(848,330),(822,200)],
     [(1112,124),(2008,122),(1938,458),(1226,458)],
     [(2078,112),(2362,88),(2292,330),(2250,470),(1992,470)],
     [(2625,48),(2800,0),(2935,0),(2820,690),(2625,690)],
     [(3045,0),(3168,0),(3168,700),(2897,700)]]
FG=[[(760,150),(805,100),(838,140),(842,250),(826,392),(786,392),(765,250)],
    [(858,470),(870,440),(900,432),(935,445),(940,470),(920,500),(915,525),(875,525),(870,500)],
    [(2160,430),(2185,395),(2250,392),(2285,430),(2270,470),(2250,525),(2190,525),(2170,470)],
    [(2300,340),(2420,335),(2410,420),(2370,545),(2330,545),(2305,420)],
    [(2618,575),(2660,545),(2760,520),(2850,535),(2852,590),(2780,620),(2770,700),(2700,700),(2690,650),(2622,640)],
    [(2950,700),(2960,668),(3000,655),(3100,655),(3125,700)]]
def mask():
  m=Image.new('L',(W,H),0);d=ImageDraw.Draw(m)
  for p in WIN:d.polygon(p,fill=255)
  for p in FG:d.polygon(p,fill=0)
  return np.asarray(m.filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)/255
if __name__=='__main__':
  M=mask()
  for k in ['','_night','_rain','_snow']:
    im=np.asarray(Image.open(SRC+'tower3'+k+'.webp').convert('RGB'))
    a=(255*(1-M)).astype(np.uint8)
    Image.fromarray(np.dstack([im,a]),'RGBA').save(OUT+'tower3'+k+'_cut.webp',quality=90,method=6)
  vis=np.asarray(Image.open(SRC+'tower3.webp').convert('RGB')).astype(float);vis=vis*(1-M[...,None])+np.array([0,255,0])*M[...,None]
  Image.fromarray(vis.astype(np.uint8)).resize((1584,672)).save('/tmp/acimg/tw_cut.png')
