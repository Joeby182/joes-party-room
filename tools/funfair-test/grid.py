import sys; from PIL import Image
f=sys.argv[3:]; c=int(sys.argv[2]); im=[Image.open(x) for x in f]; w,h=im[0].size; k=float(__import__('os').environ.get('K','1')); w2,h2=int(w*k),int(h*k)
o=Image.new('RGB',((w2+6)*c,(h2+6)*-(-len(im)//c)),'white')
for i,m in enumerate(im): o.paste(m.resize((w2,h2),Image.LANCZOS),(i%c*(w2+6),i//c*(h2+6)))
o.save(sys.argv[1],quality=85)
