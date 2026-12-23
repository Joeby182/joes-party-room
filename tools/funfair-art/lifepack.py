"""Packs the moving rides that board.py filmed into art/life-*.webp; board.png becomes art/board.webp.
  python lifepack.py <board.png> <life folder>
Each ride becomes a sheet of patches that is see-through wherever nothing moves, so it lies on the board with no edges
showing. The sizes go into the RIDES line of games/funfair/board-life.js."""
import sys,glob,re,os,json,math
import numpy as np
from PIL import Image,ImageFilter
HERE=os.path.dirname(os.path.abspath(__file__)); G=os.path.join(HERE,'../../games/funfair/'); A=G+'art/'; board,L=sys.argv[1],sys.argv[2]; Z=1.3
NEED=dict(wheel=18,carousel=24,waltzer=40,rink=1,pond=1)
AREA=dict(wheel=(355,30,410,318),carousel=(464,493,386,304),waltzer=(1509,906,304,212),rink=(1450,568,310,185),pond=(490,923,310,170))
b=Image.open(board).convert('RGB'); src=open(G+'board-life.js').read(); rides=json.loads(re.search(r'RIDES = (\{.*?\});',src).group(1))
a=np.asarray(b).copy(); k=b.size[0]/2080; x0,x1,y0,y1=(round(q*k) for q in(1034,1046,1094,1205)); l,q=a[y0:y1,x0].astype(float),a[y0:y1,x1].astype(float)     # a hairline where the path's two ends meet
for x in range(x0,x1+1): f=(x-x0)/(x1-x0); a[y0:y1,x]=l*(1-f)+q*f
b=Image.fromarray(a); b.save(A+'board.webp',quality=84,method=6); K=b.size[0]/2080; print('board',b.size,os.path.getsize(A+'board.webp')//1024,'KB')
for k,(x,y,w,h) in AREA.items():
    f=sorted(glob.glob(f'{L}/{k}-*.png'))
    if len(f)<NEED[k]: continue
    W,H=round(w*Z),round(h*Z); ref=np.asarray(b.crop(tuple(round(q*K) for q in(x,y,x+w,y+h))).resize((W,H),Image.LANCZOS),np.int16); ims=[Image.open(q).convert('RGB').resize((W,H),Image.LANCZOS) for q in f]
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
