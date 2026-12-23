# Props and backdrops for the Galaxy map's mini-games (games/funfair/minis/7-space.js). Run from the art folder (it needs Chango.ttf):
#   OUT=xg python gprops.py [names]          the props, as x-<name>.png
#   OUT=xg python gprops.py bg [names]       the backdrops, bg-x<name>.png. SKY= is galaxy.py's folder, for its nebula and planets
# then pack.py turns them into webp. A prop made with like() stands in for a funfair one, so it keeps exactly the same frame.
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../funfair-art'))
from props import *; import props
F=dict(D); D.clear()
INK_='#1b1330'; glowm=lambda c,e=1.6: mat(c,.2,.6,emit=e)
def like(orig,name):
    """The picture called orig, but with something else in it."""
    f0,px,el,az,_=F[orig]
    def w(f): D[name]=(f,px,el,az,f0); return f
    return w
def dome(loc,r): return ball(loc,r,mat('#d8f6ff',.02,1,alpha=.24))
def saucer(c,r=1.0,z=.45,k=1):
    lathe(smoothprof([(0,-.3*k),(.35*r,-.27*k),(.72*r,-.12*k),(r,.06*k),(.97*r,.13*k),(.62*r,.26*k),(.4*r,.32*k),(0,.33*k)]),mat(c,.14,1),(0,0,z)); torus((0,0,z+.09*k),r*.97,.05*k,steel())
    for i in range(10): a=i*math.pi/5+.3; ball((r*.8*math.cos(a),r*.8*math.sin(a),z+.19*k),.075*k,glowm('#fff2a8' if i%2 else '#8ffbff',1.2))
def alienhead(x,y,z,s,c='#7ee04a',mood='idle'):
    b=snap(); m=mat(c,.4,.5); ball((0,0,0),(.62,.5,.52),m); eyes(0,.06,.21,mood,.26); mouth(0,-.24,.15); [(tube([(q*.2,0,.42),(q*.34,0,.78)],.04,m),ball((q*.35,0,.82),.1,mat(P,.2,.8))) for q in(-1,1)]; return grp(b,(x,y,z),None,s)
# ---- Hook a UFO
def bobufo(c,gd=False):
    b0=snap()
    saucer(c if not gd else '#ffab05',.80 if not gd else .76,.42)
    if gd: torus((0,0,.51),.76,.06,mat('#fff0b0',.1,1,.5))
    alienhead(0,-.2,.93,.62,'#7ee04a' if not gd else '#ff7fd0'); dome((0,-.2,.9),(.52,.52,.6)); torus((0,-.2,.68),.51,.045,gold())
    torus((0,-.3,1.72 if gd else 1.52),.17,.045,steel(),rot=(90,0,0))
    if gd:
        k=mat('#ffe27a',.1,1,.55); lathe([(.27,0),(.31,.13),(.26,.13),(.23,0)],k,(0,-.25,1.42)); [ (lathe([(.08,0),(0,.2)],k,(.28*math.cos(a),-.25+.28*math.sin(a),1.52),12),ball((.28*math.cos(a),-.25+.28*math.sin(a),1.73),.045,mat(R,.1,1))) for a in[i*math.pi/3+.5 for i in range(6)]]
    grp(b0,(.12,0,.07),None,.84)
for n_,c_ in dict(yellow='#ffc81f',pink='#ff6fb8',blue='#3f9bff',green='#37cf7a').items(): D['ufo_'+n_]=((lambda c=c_:bobufo(c)),260,32,24,F['bob_yellow'][0])
D['ufo_gold']=((lambda:bobufo('',True)),260,32,24,F['bob_gold'][0])
# ---- Splat the Alien: head down, like the rat
@like('ratfall','alienfall')
def alienfall():
    g=mat('#7ee04a',.35,.5,noise=.1,nscale=20); l=mat('#c6f58d',.4,.3); ball((0,0,.75),(.36,.34,.52),g); ball((0,-.2,.72),(.22,.2,.34),l); ball((0,0,-.02),(.52,.44,.46),g)
    for s in(-1,1):
        tube([(s*.3,0,.7),(s*.58,-.1,.52),(s*.72,-.1,.84)],.075,g); ball((s*.73,-.1,.9),.12,l); tube([(s*.16,0,1.15),(s*.24,-.05,1.6),(s*.18,-.05,1.95)],.08,g); ball((s*.2,-.12,2.05),(.15,.2,.12),mat(V,.3,.5)); tube([(s*.2,0,-.36),(s*.32,0,-.6)],.035,g); ball((s*.34,0,-.62),.085,mat(P,.2,.8))
    eyes(0,.0,.19,'idle',.23); ball((0,-.43,-.27),(.12,.08,.09),mat('#5b1030',.4))
@like('ratsplat','aliensplat')
def aliensplat():
    g=mat('#7ee04a',.3,.6); l=mat('#c6f58d',.4,.3); ball((0,.1,.24),(1.08,.4,.24),g); ball((0,-.05,.5),(.7,.42,.36),g); [ball((x,-.1,z),(r,r*.7,r*.6),g) for x,z,r in((-1.0,.12,.2),(1.02,.14,.18),(-.72,.1,.24),(.7,.1,.26))]
    for s in(-1,1):
        tube([(s*.4,0,.75),(s*.62,0,1.0)],.04,g); ball((s*.66,0,1.02),.1,mat(P,.2,.8)); ball((s*1.05,-.22,.12),(.22,.15,.1),l)
        for q in(1,-1): curve([(s*.25-.13,-.47,.56-q*.13),(s*.25+.13,-.47,.56+q*.13)],.04,mat(INK))
    ball((.1,-.5,.28),(.1,.06,.15),mat('#ff6f9d',.3,.5))
@like('catfall','spacecat')
def spacecat(): F['catfall'][0](); ball((0,-.05,-.06),(.545,.52,.545),mat('#d8f6ff',.02,1,alpha=.2)); torus((0,-.02,.40),.44,.09,mat('#ffffff',.25,.6)); torus((0,-.02,.40),.45,.035,mat(R,.2,.8))
# ---- Meteor Shy
def rocky(c,c2,seed=1,r=.62,n=9,met=0):
    m=mat(c,.75 if not met else .3,.1,met,noise=.9,nscale=3,col2=c2); ball((0,0,0),(r,r*.97,r*1.0),m); q=random.Random(seed)
    for i in range(n): v=Vector((q.uniform(-1,1),q.uniform(-1,.3),q.uniform(-1,1))).normalized(); ball(v*r*.72,r*q.uniform(.34,.44),m)
def meteor(gd=False):
    rocky('#a06ad8' if not gd else '#ffc23a','#7a48b4' if not gd else '#e89a10',3,.5,12,.8 if gd else 0); eyes(0,.08,.13,'idle',.17); ball((0,-.6,-.2),(.11,.06,.07),mat('#2a1040',.5))
    for x,y,h,w,c in((-.26,.1,.30,.2,'#ff4f1f'),(.0,.12,.38,.24,'#ff7a1f'),(.26,.1,.30,.2,'#ff4f1f'),(.02,-.12,.24,.15,'#ffd23c')): tube([(x*1.1,y,.38),(x,y,.38+h*.55),(x+.1,y,.44+h)],w,glowm(c,.7),[1,.75,.05])
@like('coco_nut','meteor')
def _m1(): meteor()
@like('coco_gold','meteor_gold')
def _m2(): meteor(True)
@like('coco_half','meteor_half')
def _m3():
    m=mat('#a06ad8',.75,.1,noise=.9,nscale=3,col2='#7a48b4'); ball((0,.14,0),(.62,.46,.62),m); ball((0,-.12,0),(.56,.2,.56),mat('#ffd3f2',.3,.6)); q=random.Random(4)
    for i in range(16): a=q.uniform(0,6.3); r=q.uniform(0,.4); o=cyl((r*math.cos(a),-.34,r*math.sin(a)),.08,.3,mat(q.choice(['#ff6fd0','#6ff0ff','#c08bff']),.08,1),r2=.0,bev=0,seg=6); o.rotation_euler=(math.pi/2+q.uniform(-.4,.4),q.uniform(-.4,.4),0)
@like('woodball','moonball')
def moonball():
    ball((0,0,0),1,mat('#fff0b8',.45,.4,noise=.2,nscale=3,col2='#ffdf8a')); [ (lambda v:(ball(v*.97,(s,s,.05),mat('#e8b95a',.6)).__setattr__('rotation_euler',v.to_track_quat('Z','Y').to_euler())))(Vector(p).normalized()) for p,s in(((-.4,-1,.4),.24),((.45,-1,-.1),.3),((-.25,-1,-.55),.2),((.3,-1,.7),.16),((-.95,-.6,-.1),.18))]
# ---- Bumper Saucers: two people sit in it
def bumper(c):
    b0=snap()
    def tor(R_,r_,z,m): torus((0,0,z),R_,r_,m)
    lathe(smoothprof([(0,.1),(.5,.1),(1.0,.3),(1.16,.5),(1.05,.66),(.8,.82),(.72,.84),(.66,.7),(.6,.45),(0,.4)]),shiny(c)); tor(1.1,.13,.5,mat('#23283d',.5,.3)); tor(.73,.06,.84,gold())
    for i in range(12): a=i*math.pi/6+.26; ball((1.24*math.cos(a),1.24*math.sin(a),.5),.09,glowm('#fff2a8' if i%2 else '#8ffbff',1.3))
    ball((0,.1,.55),(.6,.55,.2),mat('#2d3350',.7)); torus((0,-.3,.98),.2,.045,mat(INK),rot=(60,0,0)); flat(star(5,.2,.09),.05,mat('#ffffff',.3,.5),(0,-1.06,.76),rot=(-38,0,0)); tube([(.35,.7,.8),(.35,.8,2.4)],.035,steel()); ball((.35,.8,2.48),.12,mat(P,.2,.8)); grp(b0,(0,0,.05),None,.84)
for n_,c_ in dict(red=R,blue=B,green=G).items(): D['saucer_'+n_]=((lambda c=c_:bumper(c)),340,24,-28,F['dodgem_red'][0])
# ---- Moon Shot
@like('paddling','crater')
def crater():
    m=mat('#c9b6f2',.7,.1,noise=.5,nscale=3,col2='#a78fe0'); torus((0,0,.22),1.3,.3,m); cyl((0,0,.5),1.22,.1,mat('#2fe07a',.04,1,noise=.35,nscale=3,emit=.55)); q=random.Random(3)
    for i in range(22): a=i*math.pi/11; r=q.uniform(.24,.31); ball((1.3*math.cos(a),1.3*math.sin(a),.46+q.uniform(0,.08)),(r,r,.26),mat(['#d9caff','#b9a2ee'][i%2],.6,.15,noise=.4,nscale=4))
    [ball((x,y,.56),r,mat('#a8ffc8',.05,1,emit=.5)) for x,y,r in((-.5,.2,.12),(.4,-.3,.09),(.2,.45,.07),(-.2,-.5,.08))]
@like('tent_blue','peak')
def peak():
    m=mat('#8d6be0',.75,.05,noise=1,nscale=1.6,col2='#6d49c4'); lathe(smoothprof([(1.55,0),(1.25,.4),(.85,1.1),(.5,1.85),(.24,2.5),(0,2.72)]),m); lathe(smoothprof([(.62,1.62),(.52,1.9),(.27,2.5),(0,2.78)]),mat('#fff2fb',.6,.2,sss=.2)); [ball((.6*math.cos(a),.6*math.sin(a),1.62),(.17,.12,.2),mat('#fff2fb',.6,.2)) for a in[i*math.pi/5-1.9 for i in range(10)]]
    for x,y,z,s in((-.5,-1.0,.5,.2),(.55,-.85,.75,.15),(.05,-1.0,.95,.12)): o=ball((x,y,z),(s,s,.05),mat('#55349f',.7)); o.rotation_euler=Vector((x,y,.5)).to_track_quat('Z','Y').to_euler()
    for x,c in((-1.3,'#ff6fd0'),(1.25,'#6ff0ff')): [cyl((x+.14*i,-.75,.2),.09,.5+.14*(i%2),mat(c,.06,1),r2=.02,bev=0,seg=6,rot=(0,i*14,0)) for i in(-1,0,1)]
# ---- Full Saucer: the mothership has a door
@like('tent_blue','mother')
def mother():
    lathe(smoothprof([(0,.62),(.9,.66),(1.5,1.0),(1.62,1.18),(1.5,1.34),(.9,1.62),(0,1.7)]),mat('#8f5bff',.14,1)); torus((0,0,1.18),1.6,.08,steel()); [ball((1.5*math.cos(a),1.5*math.sin(a),1.36),.11,glowm(['#fff2a8','#8ffbff','#ff9fe0'][i%3],1.4)) for i,a in enumerate([k*math.pi/9 for k in range(18)])]
    ball((0,0,1.62),(.85,.85,.75),mat('#66e8ff',.05,1)); torus((0,0,1.66),.84,.07,gold()); cyl((0,-.1,.42),.72,.9,mat('#5b35b8',.3,.6)); box((0,-.82,.42),(.62,.12,.86),mat('#1d0f45',.8),bev=.05); [torus((0,0,z),.74,.05,gold()) for z in(.05,.84)]; [tube([(s*.8,-.1,.8),(s*1.15,-.3,.02)],.07,steel()) for s in(-1,1)]; tube([(0,0,2.3),(0,0,2.6)],.04,steel()); ball((0,0,2.64),.1,mat(R,.2,.9,emit=.5))
# ---- Find the Alien
@like('cup_red','pod')
def pod():
    lathe([(.78,0),(.8,.04),(.6,1.2),(.42,1.42),(0,1.45)],mat('#25c2c9',.16,.9)); [torus((0,0,z),r,.05,gold()) for z,r in((.05,.79),(1.08,.62))]; [ball((.71*math.cos(a),.71*math.sin(a),.52),.09,glowm(['#fff2a8','#ff9fe0'][i%2],1.2)) for i,a in enumerate([k*math.pi/6 for k in range(12)])]
@like('bob_yellow','pip')
def pip():
    b0=snap(); m=mat('#ff6fb8',.2,.8); ball((0,0,.55),(.78,.7,.6),m); ball((0,-.1,1.0),(.56,.5,.45),m); ball((0,-.5,1.05),(.3,.2,.32),mat('#ffffff',.1,.9)); ball((.03,-.68,1.05),(.15,.07,.17),mat(INK_,.05,1)); ball((.08,-.75,1.12),.045,mat('#ffffff',.1,emit=1)); mouth(0,.62,.2); [ball((s*.7,-.2,.5),(.18,.16,.13),m) for s in(-1,1)]; tube([(0,0,1.4),(.06,0,1.62)],.05,m); ball((.07,0,1.66),.1,mat(Y,.2,.8)); grp(b0,(.12,0,.04),(0,0,14),.83)
# ---- new games
@prop(300,18)
def rock1(): rocky('#c2793f','#9a5526',5,.8,16); [ball(Vector(p).normalized()*.96,.17,mat('#7d411c',.9)) for p in((-.3,-1,.3),(.5,-1,-.2))]
@prop(300,18)
def rock2(): rocky('#8f6fc8','#6a4ba6',9,.8,16); [ball(Vector(p).normalized()*.97,.15,mat('#4d3187',.9)) for p in((.3,-1,.4),(-.45,-1,-.1),(.1,-1,-.6))]
@prop(240,0)
def star_(): flat(star(5,1,.52),.34,mat('#ffc21f',.12,1,.25,emit=.15),(0,0,0),bev=.13); [ball((s*.2,-.32,.1),(.075,.05,.13),mat(INK_,.1,1)) for s in(-1,1)]; tube([(-.16,-.31,-.14),(0,-.33,-.24),(.16,-.31,-.14)],.035,mat(INK_,.1,1)); [ball((s*.36,-.29,-.08),(.09,.04,.06),mat('#ff8a5c',.4)) for s in(-1,1)]
def slab(c,c2,cr): lathe(smoothprof([(0,-.42),(.5,-.38),(1.05,-.1),(1.2,.08),(1.12,.22),(.6,.27),(0,.28)]),mat(c,.5,.3,noise=.3,nscale=3,col2=c2)); [ball((x,y,.25),(s,s,.03),mat(cr,.7)) for x,y,s in((-.55,-.35,.2),(.4,-.5,.16),(.1,.1,.22),(.75,.1,.13))]
@prop(420,20)
def plat(): slab('#ffe07a','#ffc94f','#e3a52f')
@prop(420,20)
def plat_weak(): slab('#c4b4f0','#a48fe0','#7c62c8'); [curve([(x,-1.02+abs(x)*.25,.2),(x+.12,-.7,.29),(x-.06,-.3,.3)],.035,mat('#4d3187')) for x in(-.5,.05,.55)]
@prop(420,20)
def plat_boing(): slab('#3fd88a','#22b87a','#149060'); cyl((0,-.1,.36),.5,.2,mat('#fff1dc',.5)); lathe(smoothprof([(.9,.42),(.92,.52),(.7,.78),(.35,.92),(0,.95)]),mat('#ff4f8f',.2,.8),(0,-.1,0)); [ball((x,y-.1,z),(.13,.13,.05),mat('#ffffff',.4)) for x,y,z in((-.4,-.4,.76),(.3,-.55,.73),(.05,-.1,.96),(.6,-.1,.8))]
def slime(c,c2,crown=False):
    m=mat(c,.08,1,emit=.12); lathe(smoothprof([(0,0),(.9,0),(1.0,.12),(.9,.55),(.62,1.0),(.3,1.24),(0,1.3)]),m); [ball((x,y,.1),(r,r,.16),m) for x,y,r in((-.85,-.3,.24),(.8,-.4,.28),(-.2,-.9,.26),(.35,-.88,.2))]; eyes(0,.68,.22,'idle',.3); mouth(0,.32,.24); [ball((x,-.55,z),(.09,.04,.06),mat(c2,.05,1,emit=.4)) for x,z in((-.55,.35),(.6,.42))]
    if crown: k=gold(); lathe([(.34,0),(.38,.2),(.33,.2),(.3,0)],k,(0,0,1.18)); [lathe([(.1,0),(0,.24)],k,(.35*math.cos(a),.35*math.sin(a),1.36),12) for a in[i*math.pi/3 for i in range(6)]]
D['slime_green']=((lambda:slime('#4fdc3a','#d6ff9a')),300,10,0,None); D['slime_pink']=((lambda:slime('#ff5fb0','#ffd3ea')),300,10,0,None); D['slime_gold']=((lambda:slime('#ffb915','#fff3b0',True)),300,10,0,None)
@prop(300,12)
def blaster(): lathe(smoothprof([(0,0),(.42,.02),(.5,.3),(.44,.7),(.26,1.0),(.24,1.75),(.34,1.86),(.34,2.0),(.2,2.0)]),mat(R,.15,1)); [torus((0,0,z),r,.055,gold()) for z,r in((.1,.46),(.72,.44),(1.9,.35))]; ball((0,-.36,.42),(.24,.18,.26),mat('#5ff08a',.05,1,emit=.6)); [ball((s*.5,.05,.35),(.2,.2,.34),mat(B,.15,1)) for s in(-1,1)]
def moo(mood):
    w=mat('#fffaf4',.5,.2,sss=.15); p_=mat('#7b3ff2',.5,.2); k=mat('#ff9fc4',.35,.4,sss=.3)
    ball((0,.2,1.5),(1.5,1.0,1.15),w); [ball((x,-.36+y,z),(a,.42,b),p_,rot=(0,r,0)) for x,y,z,a,b,r in((-.85,.1,1.95,.42,.34,20),(.95,.12,1.5,.34,.44,-10),(.35,.0,2.2,.3,.2,0))]
    for s in(-1,1): tube([(s*1.05,.1,.9),(s*1.15,0,-.35)],.2,w); cyl((s*1.15,0,-.5),.25,.3,p_,bev=.06); ball((s*.5,.0,3.35),(.36,.1,.17),w,rot=(0,s*-18,0)); ball((s*.52,-.07,3.34),(.24,.06,.1),k,rot=(0,s*-18,0)); lathe([(.09,0),(0,.32)],mat('#ffe9a8',.3,.6),(s*.25,-.1,3.6),16,(0,s*18,0))
    ball((0,-.55,2.98),(.62,.5,.62),w); ball((.3,-.88,3.2),(.26,.2,.3),p_); ball((0,-.98,2.72),(.46,.26,.28),k); [ball((s*.17,-1.23,2.76),(.05,.03,.08),mat('#b8507c')) for s in(-1,1)]; b=snap(); eyes(0,3.18,.17,mood,.22); grp(b,(0,-.62,0))
    if mood=='sad' : [tube([(s*.46,-1.13,3.62),(s*.1,-1.2,3.44)],.055,mat(INK_)) for s in(-1,1)]; [ (ball((s*.95,-.7,3.35+.1*i),.15,mat('#ffffff',.9,0,alpha=.85)),ball((s*(1.14+.02*i),-.7,3.5),.12,mat('#ffffff',.9,0,alpha=.85))) for s in(-1,1) for i in range(2)]
    torus((0,-.52,2.45),.5,.1,mat(R,.3,.6)); lathe(smoothprof([(.16,-.2),(.2,-.18),(.13,.05),(.06,.12),(0,.13)]),gold(),(0,-1.05,2.28)); ball((0,-.55,.78),(.72,.5,.46),k)
@prop(760,6)
def cow_ok(): moo('idle')
@prop(760,6)
def cow_cross(): moo('sad')
@prop(150,6)
def teat(): lathe(smoothprof([(0,-.72),(.13,-.7),(.2,-.56),(.2,-.3),(.26,0),(.3,.1),(0,.12)]),mat('#ff8fb8',.3,.5,sss=.3)); ball((0,-.02,-.71),.05,mat('#d9608c'))
# ---- backdrops. The sky is see-through and the nebula goes in behind afterwards.
import scenes; from scenes import at,bunting,pcam
def moonground(c='#a78bea',c2='#8d6fdc'):
    box((0,15,-.5),(120,90,1),mat(c,.85,.05,col2=c2,nscale=.35,noise=.25),bev=0)
def dent(x,y,r): torus((x,y,.0),r,r*.17,mat('#bba4f5',.8)).scale=(1,1,.7); cyl((x,y,.012),r*.95,.02,mat('#7254c4',.9,col2='#6546b4',nscale=1.2),bev=0)
def lampost(c): cyl((0,0,1.1),.07,2.2,mat('#fff6e6',.4),bev=0); ball((0,0,2.4),.36,mat(c,.15,.9,emit=.5)); torus((0,0,2.12),.17,.06,gold())
def shroomtree(c): lathe(smoothprof([(.3,0),(.2,.6),(.2,1.4)]),mat('#fff1dc',.6)); lathe(smoothprof([(.2,1.2),(1.0,1.25),(1.05,1.4),(.8,1.9),(.4,2.15),(0,2.2)]),mat(c,.25,.7)); [ball((.8*math.cos(a),.8*math.sin(a),1.72),(.15,.15,.08),mat('#ffffff',.5)) for a in[i*1.05-.5 for i in range(6)]]
def domehut(c): ball((0,0,0),(1.5,1.5,1.45),mat(c,.2,.8)); torus((0,0,.06),1.5,.13,gold()); cyl((0,-1.42,.4),.42,.3,mat('#2a1457',.8),rot=(90,0,0)); torus((0,-1.55,.42),.42,.08,gold(),rot=(90,0,0)); ball((0,0,1.55),.18,glowm('#8ffbff'))
def bigrocket():
    w=mat('#f6f8ff',.2,.8); r=mat('#ff2f4d',.15,.9); lathe(smoothprof([(.0,.5),(.7,.55),(.95,1.4),(.9,2.6),(.6,3.7),(.28,4.3),(0,4.6)]),w); lathe(smoothprof([(.68,3.52),(.62,3.75),(.3,4.33),(0,4.66)]),r); torus((0,0,1.1),.9,.1,r); torus((0,-.88,2.5),.36,.09,gold(),rot=(88,0,0)); ball((0,-.82,2.5),(.34,.12,.34),mat('#58d8ff',.05,1))
    for a in(-20,200,90): flat([(.7,1.6),(1.2,1.2),(1.55,.1),(1.0,.4),(.6,.8)],.14,r,(0,0,0),(0,0,a),.05)
def moonset(y=0):
    at(F['bigwheel'][0],(-2.7,14+y,5.6),1.5); at(bigrocket,(4.7,10+y,0),1.35); at(lambda:domehut('#ff6fb8'),(-5.0,8+y,0),1.1); at(lambda:domehut('#19c3d9'),(1.5,14+y,0),1.25); at(lambda:domehut('#ffb52e'),(8,17+y,0),1.5)
    for x,q,s,c in((-2.7,8.2,.9,'#ff5fa8'),(7.5,7.5,1.1,'#3fd88a'),(-8.2,10,1.5,'#ffb52e'),(-.6,19,1.6,'#3fd88a'),(5.2,20,1.8,'#ff5fa8')): at(lambda c=c:shroomtree(c),(x,q+y,0),s)
def rocks(l): [at(lambda k=k:rocky('#b79cf0','#8f74d8',k,.8,14),(x,y,0),s) for k,(x,y,s) in enumerate(l)]
def moon():
    moonground(); moonset(); bunting((-5,3,7.6),(1,3,7.9),14,.9); bunting((1,3,7.9),(6,3,7.4),13,.9); [dent(*q) for q in((-3.2,3.5,.8),(3.6,1.2,1.0),(-2.4,-2.4,.7),(2.0,5.6,.5),(-5,.2,.9))]; box((0,4,.003),(2.6,20,.02),mat('#ffe3b0',.9,0,col2='#ffd08f',nscale=1.5),bev=0); [at(lambda i=i:lampost(['#ff8fd0','#8ffbff'][i%2]),(s*1.7,6.5-i*3.2,0),.55) for i in range(3) for s in(-1,1)]; pcam((0,-9,4.6),(0,6,3.1),30)
def pool():
    moonground(); moonset(4); slim=mat('#31d873',.06,.9,noise=.5,nscale=1.3,col2='#6cf08f',emit=.12); box((0,-4,.1),(7.4,18,.5),slim,bev=0)
    for s in(-1,1): box((s*3.85,-4,.3),(.5,18.4,.9),stripes('#7b3ff2','#ffd1f0',1,'y'),bev=.1)
    box((0,5.1,.3),(8.2,.5,.9),stripes('#7b3ff2','#ffd1f0',1,'x'),bev=.1); pcam((0,-10.5,9.6),(0,1.4,.4),30)
def rink():
    box((0,4,-.5),(30,30,1),mat('#2c2268',.12,.8,noise=.05,nscale=2,col2='#372a80'),bev=0); [box((x,4,.004),(.07,30,.01),glowm('#36d6ff',.7),bev=0) for x in range(-9,10,3)]; [box((0,y,.004),(30,.07,.01),glowm('#ff6fd0',.7),bev=0) for y in range(-10,20,3)]
    box((0,11,.7),(22,.5,1.4),stripes('#7b3ff2','#8ffbff',.5,'x'),bev=.1); [box((s*7.2,3,.7),(.5,17,1.4),stripes('#7b3ff2','#8ffbff',.5,'y'),bev=.1) for s in(-1,1)]; [cyl((x,11,4),.14,8,gold(),bev=0) for x in(-7,0,7)]; box((0,11,7.6),(22,.4,1.5),mat('#ff4f9f',.3,.5),bev=.1); [ball((-7+i*.7,10.7,7.6+.5*(1 if i%2 else -1)),.13,mat('#fff0a8',.2,emit=4)) for i in range(21)]
    box((0,40,-.6),(90,58,1),mat('#a78bea',.9,0),bev=0); at(lambda:shroomtree('#ff5fa8'),(-4,18,0),1.5); at(lambda:domehut('#19c3d9'),(3.6,19,0),1.7); pcam((0,-10,8.2),(0,3.6,1.9),30)
def ship():
    # the inside of a cheerful flying saucer: windows on the galaxy, a shelf of toys, and a counter exactly where the stall has one
    wall=mat('#6a45d6',.35,.5); band=mat('#8b67f0',.3,.6); WX=[-2.25,2.25]
    import bmesh
    wl=box((0,3,4),(14,.4,12),wall,bev=0)
    for x in WX: # portholes: a real hole each, so the nebula shows through
        c=cyl((x,3,2.15),1.28,2,wall,rot=(90,0,0),bev=0,seg=96); q=wl.modifiers.new('h','BOOLEAN'); q.object=c; q.operation='DIFFERENCE'; bpy.context.view_layer.objects.active=wl; bpy.ops.object.modifier_apply(modifier='h'); bpy.data.objects.remove(c,do_unlink=True); torus((x,2.78,2.15),1.36,.19,gold(),rot=(90,0,0)); [ball((x+1.36*math.cos(a),2.56,2.15+1.36*math.sin(a)),.07,steel()) for a in[i*math.pi/5 for i in range(10)]]
    [box((x,2.76,4),(.16,.12,12),band,bev=.04) for x in(-4.3,0,4.3)]; [box((0,2.72,z),(14,.14,.22),band,bev=.05) for z in(.35,4.05)]; [ball((x,2.7,z),.07,steel()) for x in(-.0,) for z in(.8,1.4,2.0,2.6,3.2,3.8)]
    box((0,2.6,5.4),(12,.9,.16),mat('#ff6fb8',.25,.7))
    for f,x,s in((F['pl_alien'][0],-3.4,.62),(lambda:bobufo('#ffc81f'),-1.7,.72),(F['pl_uni'][0],0,.62),(lambda:rocky('#ff9a3c','#ffc42e',2,.8,14),1.7,.6),(F['pl_penguin'][0],3.4,.62)): at(f,(x,2.4,5.48+(.4 if x==1.7 else 0)),s)
    st=stripes('#19c3d9','#fff6e6',.9,'x'); box((0,-.6,7.9),(12,4.5,.12),st,rot=(20,0,0),bev=0); [ball((-5.55+i*.555,-2.72,7.02),(.28,.09,.32),mat('#19c3d9' if i%2==0 else '#fff6e6',.6)) for i in range(21)]
    [ball((-4.2+i*.7,-2.6,6.45-.18*math.sin(i*1.57+.7)**2),.1,mat(['#fff0a8','#ff9fe0','#8ffbff'][i%3],.2,emit=3)) for i in range(13)]; [cyl((s*3.7,-1.2,3),.16,12,stripes('#ff6fb8','#fff6e6',.9,'z'),bev=0) for s in(-1,1)]
    box((0,-1.6,-2.2),(12,3.0,4),mat('#5b35c0',.3,.6),bev=.05); box((0,-1.7,-.12),(12,3.5,.24),mat('#c3b2ff',.18,.8,col2='#b19cfa',nscale=.8),bev=.06); [ (torus((x,-3.12,-1.5),.52,.09,gold(),rot=(90,0,0)),cyl((x,-3.12,-1.5),.5,.1,glowm(c,.55),rot=(90,0,0))) for x,c in((-2.6,'#ff6fb8'),(-.87,'#ffd23c'),(.87,'#3fe08a'),(2.6,'#36d6ff'))]; pcam((0,-14,4.4),(0,0,2.55),44)
def space(): pcam((0,-9,4.6),(0,6,3.1),30) # all sky: planets are laid in afterwards
def table():
    # a control desk seen from above
    box((0,0,0),(12,24,.3),mat('#4a2fa8',.35,.5,col2='#5637bc',nscale=.6),bev=0); [box((x,0,.16),(.1,24,.06),mat('#7c5cf0',.3,.6),bev=.02) for x in(-2.6,0,2.6)]; [box((0,y,.16),(12,.1,.06),mat('#7c5cf0',.3,.6),bev=.02) for y in range(-10,11,3)]; [ball((x+d,y+e,.18),.09,steel()) for x in(-2.6,0,2.6) for y in range(-10,11,3) for d in(-.25,.25) for e in(-.25,.25)]; pcam((0,0,20),(0,.001,0),70)
SC=dict(space=space,sky=space,moon=moon,pool=pool,rink=rink,ship=ship,table=table)
CROP=dict(space=(250,0,1),sky=(1150,60,1),moon=(1500,120,1),pool=(420,300,1),rink=(1900,80,1),ship=(1100,20,1)) # which part of the nebula each one looks out on
BITS=dict(space=[('p_ring',560,330,330),('p_pink',130,560,200),('p_green',690,900,170),('p_band',90,1130,250),('p_lemon',610,1330,300),('rock',330,760,60),('rock',480,1080,46),('rock',250,1420,54)],moon=[('p_ring',600,190,240),('p_pink',130,330,120),('p_lemon',330,120,110)],pool=[('p_band',330,60,110)],rink=[('p_ring',560,60,150)],ship=[('p_green',560,1000,120),('p_pink',230,1080,90)])
def backdrop(n,q):
    from PIL import Image; sky=os.environ.get('SKY','g'); W,H=int(780*q),int(1560*q); reset(); setup(int(os.environ.get('SM','40'))); SC[n](); S.world.node_tree.nodes['Background'].inputs[1].default_value=.8
    def Lp(t,e,sz,c,loc,tgt):
        l=bpy.data.lights.new('l',t); l.energy=e; l.color=rgb(c); o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
        if t=='AREA': l.size=sz
        else: l.angle=sz
    if n=='table': Lp('AREA',2600,4,'#f0e8ff',(-5,-12,14),(0,2,3))
    elif n=='ship': Lp('AREA',2700,4,'#fff0e8',(-5,-12,14),(0,2,3)); Lp('AREA',500,3,'#ff8fe0',(5,-5,3),(0,3,3))
    else: Lp('SUN',3.0,.12,'#fff0e0',(0,0,0),(5,6,-8)); Lp('SUN',1.0,.3,'#ff66c8',(0,0,0),(-5,4,-2))
    if n not in('space','sky'): render('raw-'+n,W,H)
    im=Image.new('RGB',(W,H),'#4a2fa8')
    if n in CROP:
        x,y,k=CROP[n]; s=Image.open(sky+'/sky.jpg'); im=s.crop((x,y,x+780,y+1560)).resize((W,H),Image.LANCZOS)
        for p,cx,cy,w in BITS.get(n,[]): t=Image.open(f'{sky}/{p}.png').convert('RGBA'); t=t.resize((int(w*q),int(w*q*t.height/t.width)),Image.LANCZOS); im.paste(t,(int(cx*q-t.width/2),int(cy*q-t.height/2)),t)
    if n not in('space','sky'): t=Image.open(f'{props.OUT}/raw-{n}.png').convert('RGBA'); im.paste(t,(0,0),t); os.remove(f'{props.OUT}/raw-{n}.png')
    im.save(f'{props.OUT}/bg-x{n}.png'); print('ok bg-x'+n)
def main(pre='x-'):
    q=float(os.environ.get('Q','1')); a=sys.argv[1:]
    if a and a[0]=='bg': [backdrop(n,q) for n in(a[1:] or SC)]; sys.exit()
    k,n=(int(x) for x in os.environ.get('PART','0/1').split('/')); names=[x for x in D if any(x==p or(p.endswith('*') and x.startswith(p[:-1])) for p in a)] if a else list(D)
    for x in names[k::n]:
        f,px,el,az,f0=D[x]; reset(); setup(int(os.environ.get('SM','32')))
        try:
            if callable(f0): # frame it as the funfair one, then swap
                f0(); w,h=fit(el,az); c=S.camera
                for o in list(bpy.data.objects):
                    if o is not c: bpy.data.objects.remove(o,do_unlink=True)
                import lib; lib._sph.clear(); f()
            else: f(); w,h=fit(el,az)
            lights(); m=max(w,h); render(pre+x.rstrip('_'),max(8,int(px*q*w/m)+4),max(8,int(px*q*h/m)+4))
        except Exception as e: import traceback; print('ERR',x,traceback.format_exc()[-500:])
if __name__=='__main__': main()
