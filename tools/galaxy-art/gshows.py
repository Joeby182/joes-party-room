# Pictures for the four big TV games on the Galaxy map (games/funfair/minis/9-galaxy-shows.js): Gravity Golf, Spaceship Panic, Alien Catwalk, Paint the Planet.
# Run in a Python that has bpy:  OUT=xz python gshows.py [names, or start*]     then pack.py turns them into webp.
# The catwalk's parts (hd_ heads, bd_ outfits, lg_ one leg, ht_ hats) all share one scale, so the game can stack them: see FRAME.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from gprops import *; import gprops
D.clear(); FONT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../funfair-art/Chango.ttf'); W_='#fffaf0'; wh=lambda: mat(W_,.45,.4); ink=lambda: mat(INK_,.3,.6); red=lambda: mat(R,.2,.8); FRAME={}
def part(z,size=3.2):
    """One catwalk part, in a square frame 'size' units wide whose middle is at height z."""
    def w(f): D[f.__name__]=(f,380,7,0,None); FRAME[f.__name__]=(z,size); return f
    return w
# ---------------- Gravity Golf
@prop(300,14)
def hole():
    ball((0,0,0),1,mat('#fff0b8',.5,.4,noise=.3,nscale=3,col2='#ffe28a')); [ (ball(Vector(p).normalized()*.97,(.17,.17,.17),mat('#e8c35a',.7))) for p in((-.7,-1,-.4),(.6,-1,-.55),(.75,-1,.35))]; torus((0,-.28,.95),.36,.09,mat('#ffffff',.3,.6),rot=(16,0,0)); ball((0,-.28,.95),(.34,.34,.08),mat('#1d0f45',.9),rot=(16,0,0))
    cyl((.0,-.2,1.75),.045,1.7,wh(),bev=0); flat([(0,0),(1.0,-.3),(0,-.62)],.05,red(),(.04,-.2,2.6),bev=.03)
@prop(160,0)
def golfball():
    ball((0,0,0),1,mat('#ffffff',.25,.8)); n=70
    for i in range(n): z=1-2*(i+.5)/n; a=i*2.4; q=math.sqrt(1-z*z); v=Vector((q*math.cos(a),q*math.sin(a),z)); (ball(v*1.005,(.09,.09,.03),mat('#c3c8dc',.6)).__setattr__('rotation_euler',v.to_track_quat('Z','Y').to_euler()) if v.y<.2 else 0)
# ---------------- Spaceship Panic
@prop(1100,8)
def ship_():
    # side on, nose to the right. The crew sit along the top (the game draws them behind it) and their names go on the side
    b=mat('#ff9a2e',.16,.9); c=mat('#fff3da',.2,.9); P=smoothprof([(0,-4.6),(.95,-4.45),(1.42,-3.6),(1.6,-2),(1.6,1.2),(1.4,2.9),(.9,4.1),(.35,4.8),(0,4.9)],12); o=lathe(P,c,rot=(0,90,0),seg=96)
    lathe([(r+.02,z) for r,z in P if z>=3.0],red(),rot=(0,90,0),seg=96); lathe([(r+.025,z) for r,z in P if -4.3<=z<=-3.5],red(),rot=(0,90,0),seg=96); lathe([(r+.03,z) for r,z in P if 2.72<=z<=3.02],b,rot=(0,90,0),seg=96)
    [ball((-3.0+.55*i,-1.60+.04*(i>8),s_*.0-1.02+0),.055,steel()) for i in range(11) for s_ in(1,)]; [torus((x,0,0),1.61,.03,mat('#e8d8b4',.4,.3),rot=(0,90,0)) for x in(-3.3,2.6)]
    flat([(-4.3,1.0),(-2.2,1.35),(-3.2,2.6),(-4.9,3.0)],.2,red(),(0,0,0),bev=.1); flat([(-4.3,-1.0),(-2.2,-1.35),(-3.2,-2.4),(-4.9,-2.8)],.2,red(),(0,0,0),bev=.1)
    lathe([(.5,-4.3),(1.05,-5.05),(.95,-5.1),(.45,-4.5)],steel(),rot=(0,90,0)); box((3.55,-.72,.62),(.9,.5,.5),mat('#58d8ff',.04,1),rot=(0,24,0),bev=.2)
@prop(420,10)
def comet():
    rocky('#ff7a2e','#ffb23c',4,.8,14); eyes(0,.12,.2,'idle',.27); curve([(-.25,-.86,-.28),(0,-.92,-.18),(.25,-.86,-.28)],.05,ink()); [tube([(x,.2,.5),(x*1.2,.25,1.3),(x*.5,.3,h)],w,glowm(c,.9),[1.2,.9,.05]) for x,h,w,c in((-.5,2.0,.3,'#ff4f1f'),(.5,2.1,.3,'#ff4f1f'),(0,2.7,.42,'#ff7a1f'),(.1,1.9,.3,'#ffd23c'))]
@prop(300,6)
def fire(): [lathe(smoothprof([(0,0),(w,.1),(w*1.1,h*.3),(w*.6,h*.68),(0,h)]),glowm(c,1.1),(x,y,0)) for x,y,w,h,c in((-.55,.1,.4,1.5,'#ff3b1f'),(.55,.1,.42,1.7,'#ff3b1f'),(0,.05,.55,2.3,'#ff5a1f'),(-.2,-.4,.38,1.35,'#ff9a1f'),(.25,-.42,.36,1.2,'#ff9a1f'),(0,-.7,.27,.85,'#ffe03c'))]
@prop(300,14)
def frozen():
    ic=mat('#a8ecff',.05,1,col2='#e2fbff',nscale=2); [cyl((x,y,z),.34*k,1.5*k,ic,rot=(rx,ry,0),r2=.03,seg=6,bev=.02) for x,y,z,k,rx,ry in((0,0,.7,1.25,0,0),(-.55,0,.45,1,0,-34),(.58,0,.5,1.05,0,32),(-.25,-.3,.4,.75,24,-14),(.35,-.35,.35,.7,26,16))]; [ball((x,-.2,.05),(r,r*.7,r*.45),mat('#ffffff',.7)) for x,r in((-.6,.42),(0,.55),(.6,.42))]
@prop(720,6)
def monster():
    m=mat('#5b7cff',.3,.7,noise=.1,nscale=6,col2='#4a66ee'); l=mat('#cfe0ff',.4,.5); b=snap(); ball((0,0,0),(1.9,1.3,1.35),m); ball((0,-.25,-.55),(1.6,1.15,.9),l); eyes(0,.62,.34,'idle',.6); mouth(0,-.18,.78,'happy',teeth=False); [ (tube([(s*1.6,0,-.2),(s*2.3,-.2,.1),(s*2.6,-.2,.7)],.26,m,[1,.9,.6])) for s in(-1,1)]; [tube([(x,0,1.2),(x*1.3,0,1.65),(x*1.6,0,1.75)],.09,m) for x in(-.5,0,.5)]; [ball((x*1.62,0,1.8),.16,mat(P,.2,.8)) for x in(-.5,0,.5)]; [ball((x,y,z),(.16,.1,.13),mat('#8fa6ff',.4)) for x,y,z in((-1.3,-.88,.35),(1.35,-.85,.2),(-1.5,-.7,.0))]
@prop(480,12)
def police():
    saucer('#ffffff',1.25,.5); torus((0,0,.52),1.27,.1,mat('#2f6df5',.2,.8)); alienhead(0,-.2,1.1,.8,'#7ee04a','sad'); dome((0,-.2,1.05),(.72,.72,.75)); cyl((0,-.2,1.78),.3,.1,mat('#1d2a6b',.4,.4)); lathe(smoothprof([(0,.25),(.2,.24),(.27,.1),(.27,0)]),mat('#1d2a6b',.4,.4),(0,-.2,1.82)); [ball((s*.8,-.2,.85),.17,glowm(c,2)) for s,c in((-1,'#ff2f3c'),(1,'#2f7dff'))]
@prop(480,12)
def friendly():
    saucer('#ff8fd0',1.25,.5); alienhead(0,-.2,1.12,.82,'#ffd23c'); dome((0,-.2,1.05),(.72,.72,.78)); [flat(star(5,.13,.06),.03,mat(Y,.2,.8),(x,-1.18,.42)) for x in(-.3,0,.3)]; tube([(.75,-.4,.7),(1.15,-.5,1.1),(1.3,-.5,1.55)],.09,mat('#ffd23c',.4,.5)); ball((1.32,-.5,1.66),.18,mat('#ffd23c',.4,.5))
def slug(c,c2): 
    m=mat(c,.12,1); lathe(smoothprof([(0,0),(.9,0),(1.0,.15),(.8,.55),(.5,1.2),(.42,1.5),(0,1.75)]),m); [ (tube([(s*.2,0,1.6),(s*.32,-.05,2.15)],.07,m),ball((s*.33,-.08,2.3),.25,WHT()),ball((s*.3,-.29,2.3),(.12,.06,.15),ink()),tube([(s*.1,-.31,2.6),(s*.52,-.31,2.72)],.05,ink())) for s in(-1,1)]; mouth(0,1.0,.3,'happy',fangs=True); [ball((x,-.86+abs(x)*.2,.25),(.13,.07,.09),mat(c2,.1,1)) for x in(-.55,0,.55)]
D['slug_red']=((lambda:slug('#ff2f3c','#ffb0a8')),340,8,0,None); D['slug_blue']=((lambda:slug('#2f7dff','#b0d4ff')),340,8,0,None)
# ---------------- Alien Catwalk: heads. The neck is at 0 and the crown at about 1.25, so any hat sits on any head.
def skin_(c,c2=None): return mat(c,.35,.5,sss=.12,col2=c2,nscale=3)
def ball_eye(x,z,r,look=0,y=-.55): ball((x,y,z),(r,r*.7,r),WHT()); ball((x+look,y-r*.62,z),(r*.5,r*.25,r*.58),ink()); ball((x+look-r*.15,y-r*.85,z+r*.25),r*.14,mat('#ffffff',.1,0,emit=1))
@part(.7)
def hd_zog(): m=skin_('#7ee03a'); ball((0,0,.68),(.74,.58,.58),m); [(tube([(s*.72,0,.75),(s*1.05,0,1.0),(s*1.12,0,1.3)],.05,m),ball((s*1.12,0,1.38),.13,mat(P,.2,.8))) for s in(-1,1)]; eyes(0,.78,.21,'idle',.27); mouth(0,.38,.24,'happy')
@part(.7)
def hd_cyclops(): m=skin_('#ff7fc4'); ball((0,0,.65),(.72,.6,.62),m); ball_eye(0,.8,.33,.05,-.42); mouth(0,.3,.22); [ball((s*.74,0,.6),(.16,.1,.2),m) for s in(-1,1)]; [ball((x,-.5,z),(.06,.03,.06),mat('#e0489a',.5)) for x,z in((-.5,.4),(.52,.45),(-.42,.27))]
@part(.7)
def hd_three(): m=skin_('#9b6bff','#8450f0'); lathe(smoothprof([(.25,0),(.72,.15),(.8,.5),(.62,1.0),(.4,1.24),(0,1.27)]),m); [ball_eye(x,z,.2,.03,y) for x,z,y in((-.36,.75,-.52),(.36,.75,-.52),(0,1.02,-.60))]; mouth(0,.36,.32,'happy',fangs=True)
@part(.7)
def hd_squid(): m=skin_('#28c4c9'); ball((0,0,.85),(.66,.56,.46),m); eyes(0,.9,.2,'idle',.26); [tube([(x,-.3,.6),(x*1.25,-.5,.25),(x*1.1+.08*math.sin(i*2),-.48,-.2-.1*(i%2))],.12,m,[1.1,.9,.35]) for i,x in enumerate((-.5,-.26,0,.26,.5))]; [ball((x,-.5,1.12),(.07,.04,.06),mat('#8ff0f0',.4)) for x in(-.22,.05,.28)]
@part(.7)
def hd_cheese(): m=mat('#ffc93c',.45,.4); lathe([(0,0),(.78,0),(.78,1.2),(0,1.2)],m); [cyl((x,y,z),r,.1,mat('#e39a12',.7),rot=(90,0,0),bev=0) for x,y,z,r in((-.5,-.6,1.0,.12),(.55,-.55,.3,.14),(.15,-.76,1.08,.07),(-.6,-.48,.22,.09))]; eyes(0,.72,.2,'idle',.25); mouth(0,.33,.2,'happy')
@part(.7)
def hd_bowl(): [cyl((0,0,.04),.5,.14,gold(),bev=.04)]; ball((0,.02,.66),(.68,.64,.62),mat('#5fc8ff',.05,1,alpha=.38)); f=mat('#ff7a1a',.25,.7); ball((-.02,-.1,.62),(.36,.2,.26),f); flat([(0,0),(.32,.26),(.26,0),(.32,-.26)],.08,f,(.28,-.1,.62),bev=.04); ball_eye(-.18,.70,.12,-.02,-.27); torus((0,.02,1.2),.36,.06,mat('#d8f6ff',.05,1)); [ball((x,-.3,z),r,mat('#ffffff',.05,1,alpha=.8)) for x,z,r in((-.45,.9,.05),(-.38,1.02,.04),(.35,.95,.05))]
@part(.7)
def hd_brain(): m=skin_('#ff9fb8'); [torus((0,0,.12),.4,.1,steel())]; ball((0,0,.5),(.6,.5,.42),mat('#8ee070',.35,.5)); fluff((0,.05,.95),.6,m,46,(.28,.4),3,(1.1,.95,.55)); eyes(0,.55,.17,'idle',.24); mouth(0,.24,.17,'sad')
@part(.7)
def hd_telly(): box((0,0,.62),(1.5,.8,1.12),mat('#d8572e',.3,.6),bev=.16); box((0,-.4,.65),(1.2,.08,.84),mat('#123a4a',.1,.9),bev=.08); g=glowm('#8ffbff',1.4); [curve([(s*.28+u*.15,-.47,.78+.1*(1-u*u)) for u in[i/6-1 for i in range(13)]],.04,g) for s in(-1,1)]; curve([(u*.3,-.47,.5-.12*(1-u*u)) for u in[i/8-1 for i in range(17)]],.04,g); [ball((s*.6,-.42,.14),.06,gold()) for s in(-1,1)]
# outfits: hips at 0, neck at about 1.25
def torso(m,wide=1): lathe(smoothprof([(0,-.05),(.42*wide,-.04),(.5*wide,.2),(.47*wide,.62),(.52,.95),(.36,1.17),(.2,1.26),(0,1.28)]),m)
def arms(m,h,sk='#7ee03a',r=.13):  # one hand on the hip, the other thrown out
    hand=mat(sk,.35,.5); tube([(-.46,0,1.0),(-1.0,-.1,.65),(-.52,-.22,.28)],r,m); ball((-.52,-.26,.26),.15,h or hand); tube([(.46,0,1.0),(.95,-.1,.95),(1.18,-.15,1.38)],r,m); ball((1.2,-.17,1.48),.16,h or hand)
@part(.6)
def bd_tux(): k=mat('#23264a',.4,.5); torso(k); w=Skin(0,.75,.4,.55); w.fill(-.26,.26,lambda x:1.12,lambda x:.18+abs(x)*2.0,wh(),.012); [ball((0,-.52,z),.035,ink()) for z in(.85,.65,.45)]; [ball((s*.13,-.42,1.12),(.14,.07,.1),red()) for s in(-1,1)]; ball((0,-.46,1.12),.06,red()); arms(k,wh()); ball((.34,-.44,.82),(.09,.06,.09),red())
@part(.6)
def bd_bride(): w=mat('#ffffff',.5,.5,sss=.15); lathe(smoothprof([(0,-.55),(1.15,-.55),(1.05,-.3),(.6,.2),(.38,.5),(.5,.9),(.34,1.1),(0,1.14)]),w); [ball((1.08*math.cos(a),1.08*math.sin(a),-.5),.15,w) for a in[i*math.pi/11 for i in range(22)]]; torus((0,0,.5),.4,.06,mat(P,.3,.5)); arms(mat('#ffb0dc',.4,.4),None,'#ffb0dc',.1); [ball((1.2+x,-.32,1.55+z),.12,mat(c,.4)) for x,z,c in((-.12,0,R),(.12,.02,P),(0,.14,Y))]
@part(.6)
def bd_hawaii(): m=mat('#ff7a3c',.5,.3); torso(m,1.14); [flat(star(5,.13,.07),.02,mat(c,.5),(x,-.6+abs(x)*.36,z),bev=.02) for x,z,c in((-.3,.95,Y),(.28,.85,'#fff'),(-.12,.6,'#fff'),(.33,.45,Y),(-.36,.32,P),(.05,.22,Y),(.03,1.0,P))]; arms(m,None,'#8fd8ff'); torus((0,-.04,1.02),.42,.1,mat(P,.5),rot=(22,0,0)); [ball((.44*math.cos(a),-.04+.44*math.sin(a),1.02-.17*-math.sin(a)),.12,mat([R,Y,'#ffffff'][i%3],.5)) for i,a in enumerate([k*math.pi/7 for k in range(14)])]
@part(.6)
def bd_hero(): m=mat('#2f6df5',.3,.6); torso(m); flat([(-.5,1.1),(.5,1.1),(1.15,-.6),(.4,-.45),(0,-.65),(-.4,-.45),(-1.15,-.6)],.06,red(),(0,.45,0),bev=.04); torus((0,0,.12),.5,.08,gold()); flat(star(5,.3,.14),.05,mat(Y,.2,.8),(0,-.52,.72)); arms(m,red())
@part(.6)
def bd_space(): m=mat('#f4f6fb',.45,.3); ball((0,0,.6),(.72,.58,.66),m); torus((0,0,1.18),.32,.08,mat('#ff7a1a',.3,.6)); box((0,-.56,.62),(.55,.1,.4),mat('#8b93ab',.4),bev=.05); [ball((x,-.63,.65),.07,glowm(c)) for x,c in((-.16,R),(0,Y),(.16,G))]; arms(m,mat('#ff7a1a',.3,.6),r=.19)
@part(.6)
def bd_footie(): m=stripes(R,'#ffffff',3,'x'); torso(m,1.05); arms(red(),None,'#ffc48a')
@part(.6)
def bd_gown(): m=mat('#b48ad8',.9,0,noise=.5,nscale=16); lathe(smoothprof([(0,-.5),(.62,-.5),(.58,0),(.5,.4),(.58,.9),(.36,1.16),(0,1.2)]),m); k=Skin(0,.4,.5,.9); k.line([(.22-.5*t,1.1-1.3*t) for t in[i/12 for i in range(13)]],.07,mat('#fff3d6',.8)); torus((0,0,.35),.52,.075,mat('#fff3d6',.8)); [tube([(0,-.56,.35),(x,-.62,.05),(x*1.2,-.6,-.2)],.05,mat('#fff3d6',.8)) for x in(-.1,.12)]; arms(m,None,'#ffd23c',.17); cyl((1.24,-.34,1.58),.13,.24,mat(B,.2,.8)); torus((1.4,-.34,1.58),.08,.03,mat(B,.2,.8),rot=(90,0,0))
@part(.6)
def bd_disco(): m=mat('#ff4fb8',.18,.9,.55); torso(m,1.05); q=random.Random(4); [ball((x,-.50+.55*x*x,z),(.05,.03,.05),mat('#ffffff',.05,1,.6,emit=.35)) for x,z in[(q.uniform(-.42,.42),q.uniform(.1,1.0)) for _ in range(34)]]; [flat([(0,0),(s*.42,.2),(s*.34,-.2)],.05,wh(),(0,-.42,1.12),bev=.04) for s in(-1,1)]; arms(m,None,'#c8f060'); [lathe(smoothprof([(.12,0),(.3,-.2),(.28,-.24)]),wh(),(x,y,z),rot=r_) for x,y,z,r_ in((.98,-.12,1.02,(0,-150,0)),)]
# one leg: the hip is at 0, the floor at -1.1
def legy(m,r=.13): tube([(0,0,.05),(.02,-.03,-.5),(0,0,-1.0)],r,m)
@part(-.5,2.2)
def lg_wellies(): legy(mat('#7ee03a',.4),.1); m=mat('#2fae5a',.1,1); cyl((0,0,-.72),.22,.6,m,bev=.03); ball((0,-.14,-.98),(.24,.38,.17),m); torus((0,0,-.43),.22,.045,mat(Y,.3))
@part(-.5,2.2)
def lg_heels(): legy(mat('#ffb0dc',.4),.1); m=mat('#ff2f6d',.08,1); ball((.04,-.2,-.98),(.17,.34,.13),m); cyl((.0,.16,-1.0),.05,.3,m,bev=0); torus((0,.02,-.78),.12,.035,m)
@part(-.5,2.2)
def lg_flippers(): legy(mat('#8fd8ff',.4),.12); m=mat('#ffb51e',.2,.8); flat([(-.12,.2),(-.42,-.62),(-.14,-.5),(0,-.66),(.14,-.5),(.42,-.62),(.12,.2)],.1,m,(0,-.2,-.86),rot=(-52,0,0),bev=.05); ball((0,0,-.94),(.18,.24,.15),m)
@part(-.5,2.2)
def lg_skates(): legy(mat('#ffffff',.4),.12); m=mat('#7b3ff2',.2,.8); ball((0,-.1,-.8),(.21,.36,.2),m); cyl((0,.03,-.66),.17,.24,m,bev=.03); [cyl((.0,y,-1.03),.12,.3,mat(R,.2,.8),rot=(0,90,0),bev=.03) for y in(-.3,.14)]; box((0,-.08,-.94),(.3,.62,.06),steel(),bev=.02)
@part(-.5,2.2)
def lg_tentacle(): m=skin_('#28c4c9'); tube([(0,0,.05),(.2,-.05,-.4),(-.12,-.1,-.75),(.1,-.2,-1.02),(.42,-.25,-1.0)],.19,m,[1.1,1,.85,.7,.25]); [ball((x,y,z),(.07,.05,.07),mat('#c8fbf5',.4)) for x,y,z in((.14,-.2,-.25),(.06,-.24,-.55),(-.04,-.27,-.8))]
@part(-.5,2.2)
def lg_slippers(): cyl((0,0,-.4),.2,1.0,stripes('#8fc8ff','#ffffff',6,'z'),bev=.03); m=mat('#ff8fc4',.95,0,noise=.6,nscale=20); ball((0,-.14,-.98),(.26,.4,.17),m); [ball((s*.12,-.3,-.76),(.06,.05,.17),m) for s in(-1,1)]; [ball((s*.08,-.5,-.94),.035,ink()) for s in(-1,1)]; ball((0,-.54,-.98),.045,mat('#ff3b6d',.3))
@part(-.5,2.2)
def lg_boots(): legy(mat('#ffc48a',.45),.12); cyl((0,0,-.52),.15,.56,stripes(R,'#ffffff',4,'z'),bev=.02); m=mat('#23264a',.15,.9); ball((0,-.12,-.94),(.2,.36,.15),m); [cyl((x,y,-1.09),.04,.08,wh(),bev=0) for x in(-.1,.1) for y in(-.3,.05)]; [tube([(-.1,-.32+i*.1,-.80+i*.02),(.1,-.32+i*.1,-.80+i*.02)],.02,wh()) for i in range(3)]
@part(-.5,2.2)
def lg_chicken(): m=mat('#ffb01e',.4,.4); fluff((0,0,-.12),.3,mat('#fff6e6',.9,0),40,(.3,.45),2); tube([(0,0,-.2),(.03,.06,-.6),(0,0,-1.0)],.065,m); [tube([(0,0,-1.0),(x,y,-1.05)],.055,m) for x,y in((-.3,-.35),(0,-.45),(.3,-.35),(0,.25))]
# hats: the brim is at 0
@part(.45,3.2)
def ht_top(): k=mat('#23264a',.25,.8); cyl((0,0,.03),.78,.08,k,bev=.03); cyl((0,0,.5),.46,.95,k,r2=.52,bev=.04); cyl((0,0,.2),.475,.2,red(),bev=.01)
@part(.45,3.2)
def ht_veil(): b=snap(); lathe([(.42,0),(.46,.16),(.4,.16),(.38,0)],mat('#ffe27a',.1,1,.5)); [ball((.44*math.cos(a),.44*math.sin(a),.22),.07,mat('#ffffff',.05,1)) for a in[i*math.pi/6 for i in range(12)]]
@part(-.4,3.2)
def veilback(): flat([(-.42,.12),(.42,.12),(.8,-.6),(1.05,-1.7),(-1.05,-1.7),(-.8,-.6)],.03,mat('#f3ecff',.6,.2),(0,0,0),bev=.03); [tube([(x*.4,-.03,.05),(x*.8,-.04,-.7),(x,-.04,-1.68)],.02,mat('#cfc2ee',.6)) for x in(-.7,-.25,.25,.7)]
@part(.45,3.2)
def ht_cone(): o=mat('#ff6a1f',.4,.4); lathe([(.6,.08),(.56,.12),(.12,1.35),(0,1.36)],o); lathe([(.495,.35),(.375,.68)],wh()); lathe([(.29,.93),(.2,1.17)],wh()); box((0,0,.05),(1.35,1.2,.1),o,bev=.05)
@part(.45,3.2)
def ht_prop(): lathe(smoothprof([(.6,0),(.58,.2),(.36,.44),(0,.52)]),stripes(R,Y,6)); ball((0,-.55,.03),(.42,.32,.05),mat(B,.3,.6)); cyl((0,0,.6),.035,.24,steel(),bev=0); [ball((s*.32,0,.74),(.32,.1,.05),mat(c,.2,.8),rot=(24*s,0,0)) for s,c in((-1,G),(1,B))]; ball((0,0,.74),.07,red())
@part(.45,3.2)
def ht_crown(): b=snap(); pz_crown(); grp(b,(0,0,.02),None,.8)
@part(.45,3.2)
def ht_night(): m=stripes('#8fc8ff','#ffffff',5,'x'); lathe(smoothprof([(.62,0),(.56,.24),(.4,.5),(.24,.66),(0,.74)]),m); tube([(0,0,.6),(.35,-.05,.9),(.75,-.1,.62),(.9,-.12,.15)],.24,m,[1.1,.85,.55,.25]); fluff((.92,-.12,0),.18,mat('#ffffff',.9),30,(.3,.4),1); torus((0,0,.03),.6,.1,mat('#ffffff',.9))
@part(.45,3.2)
def ht_chef(): w=mat('#ffffff',.8,.05,sss=.2); cyl((0,0,.25),.5,.5,w,bev=.04); [ball((.38*math.cos(a),.34*math.sin(a),.72),(.32,.32,.3),w) for a in[i*math.pi/3 for i in range(6)]]; ball((0,0,.84),(.42,.4,.32),w)
@part(.45,3.2)
def ht_sun(): m=mat('#ffd77a',.85,.05,noise=.5,nscale=14); lathe(smoothprof([(1.12,.0),(1.05,.06),(.55,.08),(.5,.42),(.3,.54),(0,.56)]),m); cyl((0,0,.16),.545,.17,mat(P,.5),bev=.01); [ball((-.34,-.52,.2),.1,mat(Y,.4)),*[ball((-.34+.14*math.cos(a),-.53,.2+.14*math.sin(a)),.085,wh()) for a in[i*math.pi/3 for i in range(6)]]]
# the stage, as wide as the TV
def runway():
    fl=mat('#4a2fa8',.5,.3,col2='#3f2696',nscale=.6); box((0,10,-1.3),(80,60,1),fl,bev=0); cr=mat('#ffe9ff',.22,.9); box((0,2.2,-.25),(34,4.2,.5),cr,bev=.1); [ball((-16+i*.8,.06,-.12),.12,glowm(['#fff2a8','#ff9fe0','#8ffbff'][i%3],2.2)) for i in range(41)]
    box((0,8.5,4.5),(60,.4,14),mat('#5a35c4',.6,.2),bev=0); q=random.Random(3)
    [tube([(x+.25*math.sin(z_*2+x),8.0,z_) for z_ in(-1,1.5,4,6.5,9,11)],.62,mat('#e0408f' if abs(x)>3.6 else '#7b3ff2',.55,.3)) for x in[i*1.1 for i in range(-15,16)]]
    text('ALIEN CATWALK',1.05,glowm('#fff2a8',1.5),(0,6.9,6.35),font=FONT,depth=.12)
    for s in(-1,1):
        for i in range(9): x=s*(1.4+i*1.25); c=['#7ee04a','#ff7fd0','#4fc3d9','#ffc93c','#b06cf0'][(i*3+(s>0))%5]; m=mat(c,.45,.3); ball((x,-2.5+.25*(i%2),-1.05),(.5,.42,.46),m); [ (tube([(x+d*.18,-2.5,-.7),(x+d*.3,-2.5,-.32)],.05,m),ball((x+d*.31,-2.5,-.26),.1,mat(P,.3))) for d in(-1,1)]
    [(cyl((x,7.2,8.2),.4,.6,ink(),rot=(24,0,0),r2=.55),ball((x,6.95,7.9),(.42,.3,.42),glowm(c,3))) for x,c in((-7.5,'#fff2a8'),(-4.6,'#ff9fe0'),(4.6,'#8ffbff'),(7.5,'#fff2a8'))]
    pcam((0,-14.5,3.2),(0,3,2.9),30)
D['runway']=(runway,1680,0,0,'wide')
@prop(520,8)
def judge():
    box((0,-.2,.3),(4.6,.9,.7),mat(V,.3,.6),bev=.08); box((0,-.25,.7),(4.9,1.1,.12),gold(),bev=.05)
    for x,c,k in((-1.5,'#4fc3d9',0),(0,'#ff8a3c',1),(1.5,'#ff7fc4',2)): b=snap(); m=skin_(c); ball((0,0,0),(.55,.45,.52),m); eyes(0,.1,.17,'sad' if k==1 else 'idle',.22); mouth(0,-.2,.16,'sad' if k==1 else 'idle'); [torus((s*.22,-.5,.1),.2,.035,ink(),rot=(90,0,0)) for s in(-1,1)] if k==0 else ([ball((q*.2,0,.52),.2,mat('#ffffff',.9)) for q in(-1.6,-.8,0,.8,1.6)] if k==1 else fluff((0,.05,.5),.45,mat('#7b3ff2',.8),40,(.3,.4),2,(1.1,.9,.8))); grp(b,(x,.1,1.3))
# ---------------- Paint the Planet. The planet is nearly white, because the paint is laid over it and takes its shading.
@prop(900,0)
def planet():
    ball((0,0,0),1,mat('#fbf6ff',.75,.1,noise=.35,nscale=2.4),seg=128); q=random.Random(8); VV=[]
    for i in range(300):
        v=Vector((q.uniform(-1,1),-q.uniform(.12,1),q.uniform(-1,1))).normalized(); s=q.uniform(.06,.16)
        if len(VV)>12 or any((v-u).length<s+t+.1 for u,t in VV) or abs(v.x)<.42 and -.42<v.z<.4: continue
        VV.append((v,s)); e=v.to_track_quat('Z','Y').to_euler(); o=ball(v*.985,(s,s,.035),mat('#d9d0ee',.8)); o.rotation_euler=e; t=torus(v*.99,s,.026,mat('#fbf6ff',.6)); t.rotation_euler=e
def pface(mood):
    b=ball((0,0,0),1,mat('#ffffff',.5),seg=96); eyes(0,.12,.15,mood,.2) if mood!='ouch' else [tube([(s*.32,-.97,.22),(s*.1,-1.0,.13),(s*.32,-.97,.04)],.032,ink()) for s in(-1,1)]; 
    if mood=='ouch': ball((0,-.96,-.2),(.1,.05,.12),mat('#5e0d1c',.5))
    else: mouth(0,-.18,.16,mood)
    bpy.data.objects.remove(b,do_unlink=True)
for m_ in('idle','happy','ouch'): D['pf_'+m_]=((lambda m=m_:pface(m)),420,0,0,(0,.95))
if __name__=='__main__':
    a=sys.argv[1:]; k,n=(int(x) for x in os.environ.get('PART','0/1').split('/')); names=[x for x in D if any(x==p or(p.endswith('*') and x.startswith(p[:-1])) for p in a)] if a else list(D)
    for x in names[k::n]:
        f,px,el,az,how=D[x]; reset(); setup(int(os.environ.get('SM','32')))
        try:
            f(); h=px
            if x in FRAME: z,s=FRAME[x]; cam((0,0,z),s,el,0)
            elif how=='wide': h=px//2
            elif isinstance(how,tuple): cam((0,0,how[0]),how[1],0,0)
            else:
                w,h_=fit(el,az); h=max(8,round(px*h_/w)) if w>=h_ else px; pw=px if w>=h_ else max(8,round(px*w/h_)); px=pw
                S.camera.data.ortho_scale=max(w,h_)*1.03
            lights(); render('xz-'+x.strip('_'),px,h)
        except Exception as e: print('BAD',x,repr(e))
