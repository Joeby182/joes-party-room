"""Cuts the biggest board pictures into small tiles, so a TV stick never has to stop and unpack a whole one while somebody walks.
  python tiles.py [name ...]   reads games/funfair/art/{board,gx-*,life-*}.webp and writes art/<name>.tiles. Run it again whenever one of them changes.
A .tiles file: 4 bytes (how long the next bit is), then { w, h, cols, rows, tw, th, m, n: [bytes in each, 0 for an empty one] }, then the tiles as webp, one after another.
m is a margin of the neighbours' dots round each tile, so no join shows. A ride's tiles are its drawings, one each. Fair.tiles in engine.js reads them."""
import os,io,re,sys,json,struct
import numpy as np
from PIL import Image
G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../games/funfair/'); A=G+'art/'; M=4
rides=json.loads(re.search(r'RIDES = (\{.*?\});',open(G+'board-life.js').read()).group(1))
def save(name,head,parts):
    raw=[]
    for p in parts:
        if p.mode=='RGBA' and not p.getchannel('A').getbbox(): raw.append(b''); continue   # nothing on it
        f=io.BytesIO(); p.save(f,'webp',quality=93,alpha_quality=100,method=6); raw.append(f.getvalue())
    head['n']=[len(r) for r in raw]; h=json.dumps(head,separators=(',',':')).encode(); open(A+name+'.tiles','wb').write(struct.pack('<I',len(h))+h+b''.join(raw)); print(name,head['w'],head['h'],len(raw),'tiles',os.path.getsize(A+name+'.tiles')//1024,'KB')
def cut(name,cols,rows):
    im=Image.open(A+name+'.webp'); im=im.convert('RGBA' if 'A' in im.getbands() else 'RGB'); w,h=im.size; tw,th=-(-w//cols),-(-h//rows); a=np.asarray(im); a=np.pad(a,((M,rows*th-h+M),(M,cols*tw-w+M),(0,0)),'edge')
    save(name,dict(w=w,h=h,cols=cols,rows=rows,tw=tw,th=th,m=M),[Image.fromarray(a[y*th:(y+1)*th+2*M,x*tw:(x+1)*tw+2*M]) for y in range(rows) for x in range(cols)])
WHAT=sys.argv[1:]; want=lambda n:not WHAT or n in WHAT
for n,cols,rows in (('board',5,4),('gx-sky',3,2),('gx-candy',4,3),('gx-ice',4,3),('gx-lava',4,3),('gx-jungle',4,3)):   # each tile costs a little to draw as well, so not too many
    if want(n): cut(n,cols,rows)
for k in ('wheel','carousel','waltzer'):
    if not want('life-'+k): continue
    im=Image.open(A+f'life-{k}.webp').convert('RGBA'); n,c=rides[k]['n'],rides[k]['cols']; w,h=im.size[0]//c,im.size[1]//-(-n//c); save('life-'+k,dict(w=w,h=h,cols=n,rows=1,tw=w,th=h,m=0),[im.crop((i%c*w,i//c*h,(i%c+1)*w,(i//c+1)*h)) for i in range(n)])
s=Image.open(A+'gx-sky.webp').convert('RGB'); s.resize((480,round(480*s.size[1]/s.size[0])),Image.LANCZOS).save(A+'gx-sky-s.webp',quality=90,method=6)   # for the little map in the corner
