"""Packs the moving rides that board.py filmed into art/life-*.webp, and joins the skirt on to board.webp.
  python lifepack.py <board.png> <life folder>
Each ride becomes a sheet of patches that is see-through wherever nothing moves, so it lies on the board with no edges
showing. The sizes go into the RIDES line of games/funfair/board-life.js."""
import sys,glob,re,os,json,math
import numpy as np
from PIL import Image,ImageFilter
HERE=os.path.dirname(os.path.abspath(__file__)); G=os.path.join(HERE,'../../games/funfair/'); A=G+'art/'; board,L=sys.argv[1],sys.argv[2]; Z=1.3
NEED=dict(wheel=18,carousel=24,waltzer=40,rink=1,pond=1)
AREA=dict(wheel=(250,0,540,300),carousel=(335,370,330,260),waltzer=(1090,665,280,195),rink=(1075,405,310,185),pond=(320,690,310,170))
b=Image.open(board).convert('RGB'); src=open(G+'board-life.js').read(); rides=json.loads(re.search(r'RIDES = (\{.*?\});',src).group(1))
if os.path.exists(L+'/skirt.png'):
    s=Image.open(L+'/skirt.png').convert('RGB'); out=Image.new('RGB',(3200,2180)); out.paste(b.crop((0,0,3200,2000)),(0,0)); m=Image.new('L',s.size,255); m.paste(Image.linear_gradient('L').resize((3200,60)),(0,0)); out.paste(s,(0,2180-s.size[1]),m); b=out
    a=np.asarray(b).copy(); l,q=a[1688:1772,1590].astype(float),a[1688:1772,1606].astype(float)     # a hairline where the path's two ends meet
    for x in range(1590,1607): f=(x-1590)/16; a[1688:1772,x]=l*(1-f)+q*f
    b=Image.fromarray(a); b.save(A+'board.webp',quality=84,method=6); print('board',b.size)
for k,(x,y,w,h) in AREA.items():
    f=sorted(glob.glob(f'{L}/{k}-*.png'))
    if len(f)<NEED[k]: continue
    W,H=round(w*Z),round(h*Z); ref=np.asarray(b.crop((x*2,y*2,(x+w)*2,(y+h)*2)).resize((W,H),Image.LANCZOS),np.int16); ims=[Image.open(q).convert('RGB').resize((W,H),Image.LANCZOS) for q in f]
    d=np.max([np.abs(np.asarray(Image.fromarray(np.abs(np.asarray(i,np.int16)-ref).max(2).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)))) for i in ims],0)
    m=Image.fromarray(((d>14)*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(2)); bx=m.getbbox(); m=m.crop(bx); cw,ch=m.size
    n=len(f); cols=max(1,min(n,3900//cw,math.ceil(math.sqrt(n*ch/cw)))); sh=Image.new('RGBA',(cols*cw,math.ceil(n/cols)*ch))
    for i,q in enumerate(ims): q=q.crop(bx).convert('RGBA'); q.putalpha(m); sh.paste(q,(i%cols*cw,i//cols*ch))
    sh.save(A+f'life-{k}.webp',quality=80,method=6); rides[k]=dict(x=round(x+bx[0]/Z,2),y=round(y+bx[1]/Z,2),w=round(cw/Z,2),h=round(ch/Z,2),n=n,cols=cols); print(k,sh.size,os.path.getsize(A+f'life-{k}.webp')//1024,'KB',rides[k])
for n in ['car_'+c for c in('red','blue','yellow','green')]+['duck_'+c for c in('yellow','pink','blue','green','gold')]+['gond']:
    f=sorted(glob.glob(f'{L}/{n}-*.png') or (glob.glob(f'{L}/gond_*-00.png') if n=='gond' else []))
    if not f: continue
    s=Image.open(f[0]).size[0]; cols=8; sh=Image.new('RGBA',(min(len(f),cols)*s,math.ceil(len(f)/cols)*s))
    for i,q in enumerate(f): sh.paste(Image.open(q).convert('RGBA'),(i%cols*s,i//cols*s))
    sh.save(A+f'life-{n}.webp',quality=86,method=6); print(n,sh.size,os.path.getsize(A+f'life-{n}.webp')//1024,'KB')
open(G+'board-life.js','w').write(re.sub(r'RIDES = \{.*?\};',lambda _:'RIDES = '+json.dumps(rides)+';',src))
