# Turns the rendered PNGs into the small webp files the site loads.  python pack.py <png folder> <art folder>
import sys,os,glob; from PIL import Image
from concurrent.futures import ThreadPoolExecutor
src,dst=sys.argv[1:3]; os.makedirs(dst,exist_ok=True)
def one(f):
    n=os.path.basename(f)[:-4]; o=f'{dst}/{n}.webp'
    if os.path.exists(o) and os.path.getmtime(o)>os.path.getmtime(f): return
    im=Image.open(f); im=im.convert('RGB' if n.startswith('bg-') else 'RGBA'); im.save(o,quality=84 if n.startswith('bg-') else 88,method=5)
with ThreadPoolExecutor(3) as ex: list(ex.map(one,glob.glob(src+'/*.png')))
print(len(os.listdir(dst)),sum(os.path.getsize(os.path.join(dst,f)) for f in os.listdir(dst))//1024,'KB')
