import sys; from PIL import Image
d,out,px=sys.argv[1],sys.argv[2],int(sys.argv[3]); ns=sys.argv[4].split(','); ps=sys.argv[5].split(',')
im=Image.new('RGB',(len(ns)*px,len(ps)*px),'#cfe6f5')
for i,n in enumerate(ns):
    for j,p in enumerate(ps):
        try: a=Image.open(f'{d}/c-{n}-{p}.png').resize((px,px),Image.LANCZOS)
        except Exception: continue
        im.paste(a,(i*px,j*px),a)
im.save(out)
