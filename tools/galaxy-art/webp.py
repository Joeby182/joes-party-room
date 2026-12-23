# Packs galaxy.py's pictures for the game:  python webp.py <folder it wrote to> <art folder>
# Each world gets its glow painted in behind it, so the TV has one picture to draw instead of two. HALO is the frame, in map units, from the world's middle.
import sys; from PIL import Image; import numpy as np
src,dst=sys.argv[1:3]; X0,Y0,W,H=-680,-430,1360,980; Q=1.4
for w,c in dict(candy='#ff5fb0',ice='#4bc8ff',lava='#ff7a2a',jungle='#3fe08a').items():
    y,x=np.mgrid[0:int(H*Q),0:int(W*Q)]; r=np.hypot((x/Q+X0)/678,(y/Q+Y0-60)/488); a=np.interp(r,[0,.45,1],[1,.53,0])*.55; a+=(np.random.default_rng(1).random(a.shape)-.5)/255
    im=np.zeros((*a.shape,4),'u1'); im[...,:3]=[int(c[i:i+2],16) for i in(1,3,5)]; im[...,3]=np.clip(a*255,0,255)
    out=Image.fromarray(im,'RGBA'); p=Image.open(f'{src}/w-{w}.png').convert('RGBA'); f=Image.new('RGBA',out.size); f.paste(p,(int((-580-X0)*Q),int((-440-Y0)*Q))); Image.alpha_composite(out,f).save(f'{dst}/gx-{w}.webp',quality=86,method=5)
Image.open(src+'/sky.jpg').resize((2400,1408),Image.LANCZOS).save(dst+'/gx-sky.webp',quality=80,method=5)
for n in 'blackhole worm gate ticketplanet market twin_a twin_b pad ship p_ring p_band p_green p_pink p_lemon rock'.split(): Image.open(f'{src}/{n}.png').convert('RGBA').save(f'{dst}/gx-{n}.webp',quality=88,method=5)
Image.open(src+'/sp-rocket.png').save(dst+'/sp-rocket.webp',quality=88); Image.open(src+'/sp-wheel.png').save(dst+'/gx-sp-wheel.webp',quality=88)
