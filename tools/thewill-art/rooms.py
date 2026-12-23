from PIL import Image
o='/home/user/joes-party-room/games/thewill/art/'
m=Image.open('/tmp/w/mansion-painted.jpg').convert('RGB'); k=5440/1600
# room boxes in the 1600x900 view, matches BOX in game.js
R=dict(attic=(470,95,1130,250),bedroom=(297,262,622,442),gallery=(636,262,966,442),study=(980,262,1303,442),library=(297,470,622,660),hall=(636,468,966,662),dining=(980,470,1303,660),kitchen=(303,680,617,872),cellar=(645,682,957,872),crypt=(985,682,1297,872),graveyard=(0,470,276,725),hothouse=(1322,420,1512,665))
for n,(a,b,c,d) in R.items():
    # widen to 16:9 round the middle so a room can fill a screen
    w,h=c-a,d-b; cx,cy=(a+c)/2,(b+d)/2
    if w/h<16/9: w=h*16/9
    else: h=w*9/16
    x0=max(0,min(1600-w,cx-w/2)); y0=max(0,min(900-h,cy-h/2))
    m.crop(tuple(round(v*k) for v in (x0,y0,x0+w,y0+h))).resize((1280,720),Image.LANCZOS).save(f'{o}r-{n}.webp',quality=82,method=6)
F=dict(vivienne=(.5,.29,.2),gideon=(.47,.27,.2),hester=(.45,.3,.2),rupert=(.5,.29,.2),cassius=(.47,.28,.2),ivy=(.49,.29,.2),dolores=(.5,.3,.22),tommy=(.48,.27,.2),ledger=(.49,.25,.17))
S=Image.new('RGB',(9*200,200))
for i,(n,(x,y,r)) in enumerate(F.items()):
    p=Image.open(f'/tmp/w/{n}.jpg').convert('RGB'); W,H=p.size
    p.resize((640,800),Image.LANCZOS).save(f'{o}p-{n}.webp',quality=84,method=6)
    r*=W; f=p.crop((int(x*W-r),int(y*H-r),int(x*W+r),int(y*H+r))).resize((200,200),Image.LANCZOS); f.save(f'{o}f-{n}.webp',quality=84,method=6); S.paste(f,(i*200,0))
S.save('/tmp/w/faces.jpg')
