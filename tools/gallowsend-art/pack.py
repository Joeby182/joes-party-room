from PIL import Image
import os
O='/home/user/joes-party-room/games/gallowsend/art/';S='/tmp/ge/'
def sv(im,n,q=80): im.convert('RGB').save(O+n+'.webp',quality=q,method=6)
C='vivienne gideon hester rupert cassius ivy dolores tommy'.split()
for c in C+['chauffeur','housemaid']:
    f='/mnt/project-files/the-will/murder-in-the-library-painted.jpg' if c=='rupert' else S+f'scene_{c}.jpg'
    if c=='rupert' and not os.path.exists(f):
        import glob;print(glob.glob('/mnt/project-files/the-will/murder-in-the-library-painted*'));f=glob.glob('/mnt/project-files/the-will/murder-in-the-library-painted*')[0]
    a=Image.open(f);print(c,a.size);h=int(a.width*9/16)
    if h<a.height:a=a.crop((0,(a.height-h)//2,a.width,(a.height-h)//2+h))
    sv(a.resize((1280,720),3),'s-'+c)
for c in C: sv(Image.open(S+f'kill_{c}.jpg').resize((1280,720),3),'k-'+c)
for c in ['envelope','cellar','wall']: sv(Image.open(S+c+'.jpg').resize((1280,720),3),c,74 if c=='wall' else 80)
for c in ['chauffeur','housemaid']:
    a=Image.open(S+c+'.jpg');print(a.size);sv(a.resize((640,800),3),'p-'+c)
    w=a.width;b=int(w*.42);x={'chauffeur':.27,'housemaid':.27}[c]*w;y={'chauffeur':.10,'housemaid':.03}[c]*a.height
    sv(a.crop((int(x),int(y),int(x)+b,int(y)+b)).resize((200,200),3),'f-'+c)
