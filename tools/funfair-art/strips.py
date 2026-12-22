# Joins the drawings of each loop (c-duck-walk-0.png ...) into one long picture, c-duck-walk.webp, and packs the still poses.  python strips.py <png folder> <art folder>
import sys,glob,os,re; from PIL import Image
src,dst=sys.argv[1:3]; seen={}
for f in glob.glob(src+'/c-*-*-[0-9].png'): m=re.match(r'(.*)-(\d)\.png',os.path.basename(f)); seen.setdefault(m[1],[]).append(int(m[2]))
want={'walk':8,'bw':6,'pole':6,'cheer':6}
for n,fr in seen.items():
    k=want[n.split('-')[2]]
    if len(fr)!=k: print('unfinished',n); continue
    S=300; im=Image.new('RGBA',(S*k,S))
    for i in range(k): im.paste(Image.open(f'{src}/{n}-{i}.png').convert('RGBA').resize((S,S),Image.LANCZOS),(i*S,0))
    im.save(f'{dst}/{n}.webp',quality=82,method=5)
