from chars import *
import chars, numpy as np
FONT='/home/user/art3d/Chango.ttf'
R,C,N,Y,G,B,P,V='#e2342d','#fff3d6','#1d2a6b','#ffc42e','#4db648','#2f8df5','#ff6fb0','#7b3ff2'
gold=lambda: mat('#ffc021',.16,.8,.3); steel=lambda: mat('#cfd6e4',.2,.3,.95); wood=lambda c='#c98a4b': mat(c,.6,.15,noise=.25,nscale=5,col2='#b5763a')
shiny=lambda c: mat(c,.12,1); matte=lambda c: mat(c,.6,.1)
D={}
def prop(px=300,elev=10,az=0,k=1):
    def w(f): D[f.__name__]=(f,px,elev,az,k); return f
    return w
def variants(base,cols,px=300,elev=10,az=0):
    def w(f):
        for n,c in cols.items(): D[f'{base}_{n}']=((lambda c=c:f(c)),px,elev,az,1)
        return f
    return w
def fit(elev,az,pad=1.03):
    dg=bpy.context.evaluated_depsgraph_get(); dg.update(); e,a=math.radians(elev),math.radians(az)
    d=Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e))); rt=Vector((math.cos(a),math.sin(a),0)); up=d.cross(rt)
    xs=[];ys=[]
    for o in S.objects:
        if o.type not in('MESH','CURVE','FONT'): continue
        ev=o.evaluated_get(dg); me=ev.to_mesh(); M=o.matrix_world
        if len(me.vertices):
            a_=np.empty(len(me.vertices)*3,'f'); me.vertices.foreach_get('co',a_); a_=a_.reshape(-1,3)@np.array(M.to_3x3()).T+np.array(M.translation)
            for L,u in((xs,rt),(ys,up)): q=a_@np.array(u); L+=[q.min(),q.max()]
        ev.to_mesh_clear()
    w,h=max(xs)-min(xs),max(ys)-min(ys); t=rt*((max(xs)+min(xs))/2)+up*((max(ys)+min(ys))/2)
    cam(t,max(w,h)*pad,elev,az); return w,h
COL=dict(red=R,blue=B,green=G,yellow='#ffc21f',pink=P,purple=V)
# ---- strength
@prop(420)
def mallet(): cyl((0,0,1.3),.07,2.4,wood(),bev=0); cyl((0,0,2.5),.34,.95,mat(R,.35,.5),rot=(0,90,0),bev=.08); [torus((s*.4,0,2.5),.34,.04,gold(),rot=(0,90,0)) for s in(-1,1)]; torus((0,0,.25),.08,.03,mat(N))
@prop(260)
def bell(): lathe(smoothprof([(0,1.0),(.2,.98),(.42,.75),(.5,.35),(.72,.08),(.78,0)]),gold()); ball((0,-.02,-.04),.15,gold()); ball((0,0,1.05),.13,gold())
@prop(160)
def puck(): ball((0,0,0),(.6,.3,.22),shiny(R)); torus((0,0,0),.5,.07,gold()); ball((0,-.22,.05),(.16,.1,.1),shiny(Y))
@prop(620)
def striker():
    w=mat(C,.45,.3); box((0,0,3.6),(1.15,.3,7.4),mat(N,.4,.3),bev=.1); box((0,-.12,3.6),(.86,.2,7.1),w,bev=.05); box((0,-.25,3.6),(.12,.06,6.8),steel(),bev=.02)
    for i in range(14):
        for s in(-1,1): ball((s*.5,-.17,.45+i*.49),.075,mat('#fff2b0',.2,.5,emit=1.4 if i%2 else .7))
    box((0,-.1,-.2),(2.3,1.1,.5),mat(R,.35,.5),bev=.12); cyl((0,-.55,.1),.42,.16,mat('#333a55',.4))
# ---- ducks
def bobduck(c,gd=False):
    m=mat(c,.15,1) if not gd else mat('#ffab05',.14,1,.45,emit=.12); ball((0,.1,.35),(.62,.78,.42),m); ball((0,.8,.6),(.3,.3,.18),m,rot=(38,0,0)); ball((0,-.38,.98),(.42,.42,.4),m); ball((0,-.86,.92),(.22,.24,.08),mat('#ff7a1a',.3,.5)); eyes(0,1.08,.12,'idle',.17)
    for s in(-1,1): ball((s*.56,.18,.42),(.16,.42,.24),m,rot=(10,0,s*-8))
    torus((0,-.3,1.72 if gd else 1.52),.17,.045,steel(),rot=(90,0,0))
    if gd: # the golden one wears a crown, so it can't be taken for a yellow one
        k=mat('#ffe27a',.1,1,.55); lathe([(.33,0),(.36,.2),(.31,.2),(.28,0)],k,(0,-.3,1.27)); ball((0,-.3,1.36),(.29,.29,.24),mat(V,.7)); torus((0,-.3,1.29),.34,.045,k)
        for i in range(8):
            a=i*math.pi/4+.39; x,y=.34*math.cos(a),-.3+.34*math.sin(a); lathe([(.1,0),(0,.26)],k,(x,y,1.44),16); ball((x,y,1.72),.055,mat(R,.1,1)); ball((.37*math.cos(a+.39),-.3+.37*math.sin(a+.39),1.39),.05,mat([R,B][i%2],.1,1))
variants('bob',dict(yellow='#ffc81f',pink='#ff7fbd',blue='#55b4ff',green='#6fd06a'),260,32,24)(bobduck)
D['bob_gold']=((lambda:bobduck('',True)),260,32,24,1)
@prop(200)
def hook(): tube([(0,0,1.6),(0,0,.5)],.05,wood()); curve([(.3*math.sin(a)-0,0,.2-.3*math.cos(a)+0) if False else (.26*math.sin(a),0,.24+.26*math.cos(a)) for a in [i*.15 for i in range(0,31)]],.055,steel())
# ---- rat etc
@prop(300)
def pipe(): cyl((0,0,1),.5,2,mat('#5b86b5',.3,.5,.2),bev=.02); [torus((0,0,z),.52,.09,mat('#476d97',.3,.5,.2)) for z in(.08,1,1.92)]; ball((.5,-.2,1.3),.08,steel())
@prop(300,14)
def ratfall():
    g=mat('#8f94a8',.8,.05,noise=.3,nscale=30);k=mat('#ffb0b8',.5,.2)
    ball((0,0,.7),(.42,.4,.62),g); ball((0,-.2,.66),(.28,.26,.42),mat('#d9dce6',.8,0)); ball((0,-.05,-.1),(.46,.44,.42),g); ball((0,-.42,-.2),(.24,.28,.18),mat('#c3c7d4',.8,0)); ball((0,-.7,-.18),.09,mat('#ff6f86',.2,.8))
    for s in(-1,1): ball((s*.44,.05,.16),(.28,.08,.28),g); ball((s*.43,-.03,.16),(.2,.05,.2),k); tube([(s*.36,0,.7),(s*.62,-.1,.5),(s*.74,-.1,.86)],.08,g); ball((s*.74,-.1,.9),.11,k); ball((s*.26,-.1,1.4),(.12,.12,.2),k)
    eyes(0,.04,.15,'idle',.19); ball((0,-.55,-.4),(.13,.1,.13),mat('#6b1020',.4)); tube([(0,.1,1.2),(.2,.1,1.6),(-.1,.1,2.0),(.15,.1,2.3)],.05,k)
@prop(320,14)
def ratsplat():
    g=mat('#8f94a8',.8,.05,noise=.3,nscale=30);k=mat('#ffb0b8',.5,.2)
    ball((0,.1,.3),(1.05,.4,.3),g); ball((0,-.05,.5),(.62,.42,.34),g); ball((0,-.42,.42),(.26,.25,.16),mat('#c3c7d4',.8,0)); ball((0,-.66,.48),.09,mat('#ff6f86',.2,.8))
    for s in(-1,1):
        ball((s*.62,.05,.82),(.3,.08,.26),g,rot=(0,s*25,0)); ball((s*.62,-.02,.82),(.21,.05,.18),k,rot=(0,s*25,0)); ball((s*1.05,-.2,.12),(.24,.15,.1),k)
        for q in(1,-1): curve([(s*.22-.11,-.45,.66-q*.11),(s*.22+.11,-.45,.66+q*.11)],.035,mat(INK))
    ball((.1,-.62,.24),(.09,.05,.15),mat('#ff6f7d',.3,.5))
@prop(300,14)
def catfall():
    g=mat('#ff9d3b',.8,.05,noise=.3,nscale=30,col2='#f3872a');w=mat('#fff6e8',.8,0)
    ball((0,0,.7),(.42,.4,.6),g); ball((0,-.2,.66),(.28,.26,.42),w); ball((0,-.05,-.12),(.5,.46,.43),g); ball((0,-.4,-.26),(.26,.18,.16),w); ball((0,-.58,-.18),(.07,.05,.05),mat(P,.2,.8))
    for s in(-1,1): lathe([(.2,0),(0,.34)],g,(s*.3,0,.2),24,(0,s*16,0)); tube([(s*.36,0,.7),(s*.62,-.1,.5),(s*.72,-.1,.8)],.09,g); ball((s*.72,-.1,.84),.12,w); ball((s*.26,-.1,1.35),(.14,.14,.18),w); [tube([(s*.2,-.55,-.24+d*.05),(s*.62,-.5,-.22+d*.12)],.012,mat(INK)) for d in(-1,1)]
    eyes(0,.0,.15,'idle',.2); tube([(0,.1,1.2),(-.3,.1,1.6),(.2,.1,2.1)],.08,g)
# ---- coconut shy
def coco(gd=False,bits=False):
    m=mat('#7a4522',.7,.05,noise=.9,nscale=26,col2='#5b3015') if not gd else mat('#ffc23a',.3,.4,.8,noise=.7,nscale=26)
    ball((0,0,0),(.6,.6,.64),m); [ball((x,-.55,z),(.08,.05,.09),mat('#2a1508',.6)) for x,z in((-.15,.2),(.15,.2),(0,-.03))]
    rnd=random.Random(2); [tube([(rnd.uniform(-.1,.1),0,.6),(rnd.uniform(-.25,.25),rnd.uniform(-.2,.2),.84)],.025,mat('#c98d4b',.8,0)) for i in range(12)]
@prop(240)
def coco_nut(): coco()
@prop(240)
def coco_gold(): coco(True)
@prop(300)
def coco_post(): 
    cyl((0,0,-1),.13,2.6,stripes(R,C,2.4,'z'),bev=0); lathe(smoothprof([(.1,.2),(.16,.32),(.42,.55),(.46,.66),(.4,.66),(.2,.45),(0,.4)]),mat(R,.35,.5))
@prop(260,18)
def coco_half():
    m=mat('#7a4522',.7,.05,noise=.9,nscale=26,col2='#5b3015'); ball((0,.12,0),(.62,.5,.62),m); ball((0,-.12,0),(.56,.34,.56),mat('#fffaf0',.4,.3)); ball((0,-.38,0),(.38,.14,.38),mat('#e4ddcd',.5,.2))
@prop(200)
def woodball(): ball((0,0,0),1,mat('#f0b45c',.35,.5,noise=.12,nscale=4,col2='#e2a147')); torus((0,0,0),1,.05,mat(R),rot=(24,20,0))
# ---- candyfloss
@prop(520,90)
def drum(): lathe(smoothprof([(1.75,.0),(2.0,.1),(2.05,.5),(1.95,.56),(1.85,.5),(1.7,-.25),(.7,-.3)],6),steel()); lathe([(.7,-.3),(.68,.1),(.5,.22),(0,.24)],mat(R,.3,.6)); [ball((.58*math.cos(a),.58*math.sin(a),.2),.05,gold()) for a in [i*math.pi/5 for i in range(10)]]
def puff(c): fluff((0,0,0),1,mat(c,.9,0,sss=.3,noise=.9,nscale=7),150,(.2,.36),5)
variants('puff',dict(pink='#ff9fd0',blue='#9adcff'),420,20)(puff)
@prop(300,4)
def stick(): lathe([(.0,-2),(.05,-2),(.22,1.4),(0,1.4)],stripes(C,P,3,'z'))
# ---- jar + sweets
@prop(640,8)
def jar():
    g=mat('#eaf7ff',.05,.6,alpha=.16); lathe(smoothprof([(0,0),(1.2,0),(1.38,.14),(1.4,.4),(1.4,2.7),(1.3,3.05),(1.02,3.25),(1.0,3.4)],6),g)
    cyl((0,0,3.62),1.12,.42,mat(R,.3,.6),bev=.06); [torus((0,0,z),1.13,.035,mat('#b8201b',.3,.6)) for z in(3.5,3.62,3.74)]; ball((0,0,3.95),(.2,.2,.16),mat(R,.3,.6))
    for x,w in((-1.05,.12),(1.12,.06)): ball((x,-1.0,1.7),(w,.03,1.05),mat('#ffffff',.2,0,emit=.6,alpha=.75))
def sweet(c):
    k,h=c
    if k=='hum': ball((0,0,0),(.6,.6,.52),shiny(h)); [ball((0,0,0),(.61,.612,.5),mat('#ffffff',.2,.8)) for _ in ()]; torus((0,0,0),.585,.05,mat('#ffffff',.2,.8),rot=(70,20,0)); torus((0,0,0),.585,.05,mat('#ffffff',.2,.8),rot=(70,-60,0))
    if k=='wrap': ball((0,0,0),(.46,.4,.4),shiny(h)); [lathe([(.05,0),(.12,.1),(.36,.42),(.3,.42),(0,.12)],mat(h,.15,1),(s*.38,0,0),40,(0,s*90,0)) for s in(-1,1)]
    if k=='cube': box((0,0,0),(.8,.8,.7),mat(h,.35,.4),rot=(20,10,30),bev=.14); 
    if k=='bean': ball((0,0,0),(.62,.4,.4),shiny(h),rot=(0,20,0))
variants('sweet',dict(red=('hum',R),green=('hum','#36b04a'),yellow=('wrap','#ffc21f'),purple=('wrap',V),pink=('cube',P),blue=('bean',B)),110,16,20)(sweet)
# big round ones for the jar, so they can be counted
def gob(c):
    ball((0,0,0),.6,mat(c,.14,1)); torus((0,0,0),.58,.075,mat('#ffffff',.2,.8),rot=(62,24,0))
variants('gob',dict(red=R,green='#2fae45',yellow='#ffc21f',purple=V,pink='#ff62ac',blue=B),130,10,0)(gob)
# ---- mirrors
@prop(420)
def frame():
    torus((0,0,0),1.2,.13,gold()).scale=(.82,1,1); bpy.context.object.rotation_euler=(math.pi/2,0,0); ball((0,.06,0),(.96,.04,1.18),mat('#bfe6f5',.1,.6,.3))
    for i in range(14):
        a=i*math.pi/7; ball((1.02*math.sin(a),-.04,1.27*math.cos(a)),(.1,.09,.1),gold())
    ball((0,-.06,1.42),(.24,.1,.18),mat(R,.15,1)); [ball((s*.3,-.03,1.36),(.17,.08,.1),gold(),rot=(0,s*20,0)) for s in(-1,1)]
# ---- waltzer
@prop(560,56)
def waltz_floor(): cyl((0,0,0),2.6,.2,stripes(R,Y,16),seg=96); torus((0,0,.08),2.6,.12,gold()); cyl((0,0,.3),.7,.6,mat(N,.3,.5)); torus((0,0,.6),.6,.07,gold()); [ball((2.6*math.cos(a),2.6*math.sin(a),.2),.08,mat('#fff2b0',.2,.5,emit=1.2)) for a in [i*math.pi/16 for i in range(32)]]
def waltzcar(c):
    m=shiny(c); o=lathe(smoothprof([(0,0),(.75,.02),(.98,.25),(1.05,.7),(.98,.74),(.88,.5),(.6,.28),(0,.24)]),m); torus((0,0,.74),1.02,.06,gold()); ball((0,.62,.72),(.85,.35,.62),mat(c,.2,1)); ball((0,.42,.62),(.66,.3,.46),mat('#4b1f7a',.6,.2)); tube([(-.8,-.45,.7),(0,-.85,.78),(.8,-.45,.7)],.055,steel())
variants('waltz',dict(red=R,blue=B,green=G,purple=V),300,30)(waltzcar)
# ---- auction prizes
@prop(320,16,-24)
def mystery(): box((0,0,.7),(1.4,1.4,1.4),mat(V,.35,.5),bev=.08); box((0,0,1.48),(1.55,1.55,.32),mat('#9a63ff',.3,.6),bev=.08); box((0,-.02,.75),(.26,1.46,1.5),mat(Y,.3,.6),bev=.03); box((0,0,1.5),(.28,1.6,.36),mat(Y,.3,.6),bev=.03); [torus((s*.28,0,1.82),.24,.08,mat(Y,.3,.6),rot=(90,0,s*28)) for s in(-1,1)]; text('?',.8,mat('#ffffff',.3,.5),(-.44,-.74,.66),font=FONT); text('?',.8,mat('#ffffff',.3,.5),(.72,.05,.66),(90,0,90),font=FONT)
@prop(280,14,-16)
def pz_boot(): m=mat('#6d4a34',.7,.1,noise=.4); cyl((0,.2,.9),.36,1.1,m,bev=.06); ball((0,-.22,.3),(.38,.72,.32),m); box((0,-.2,.03),(.72,1.4,.14),mat('#2e2430',.7),bev=.05); ball((0,-.86,.34),(.22,.2,.14),mat('#ffc7a3',.5)); [tube([(-.2,-.2-i*.1,.75-i*.12),(.2,-.24-i*.1,.72-i*.12)],.03,mat(C)) for i in range(3)]
@prop(280,14)
def pz_banana():
    m=mat('#ffd63a',.45,.3)
    for a in(0,72,144,216,288): r=math.radians(a+20); tube([(0,0,.62),(.4*math.cos(r),.4*math.sin(r),.62),(.8*math.cos(r),.8*math.sin(r),.2),(1.2*math.cos(r),1.2*math.sin(r),.06)],.16,m,[.8,1.2,1.1,.3])
    cyl((0,0,.85),.1,.5,m,r2=.07); cyl((0,0,1.12),.08,.1,mat('#5a3a1e',.7))
@prop(280,14)
def pz_fish():
    ball((0,0,1),(.95,.95,.9),mat('#eefaff',.03,.0,alpha=.13)); lathe([(0,.3),(.55,.35),(.88,.75),(.93,1.15),(0,1.15)],mat('#6cc4f5',.1,0,alpha=.3)); torus((0,0,1.72),.5,.07,mat('#e8f7ff',.05,.8)); ball((0,-.2,.85),(.34,.2,.24),mat('#ff7a0a',.25,.7,emit=.5)); ball((.4,-.2,.88),(.14,.05,.24),mat('#ff7a0a',.25,.7,emit=.5)); ball((-.2,-.38,.93),.06,mat(INK,.1)); lathe([(.5,.1),(.3,.32)],mat('#e9c37c',.8),sub=0)
@prop(280,12)
def pz_teddy(): teddy('happy')
@prop(280,14)
def pz_cup(): lathe(smoothprof([(0,.3),(.12,.34),(.12,.6),(.5,.9),(.66,1.3),(.7,1.7),(.62,1.7),(.4,1.1),(0,.95)]),gold()); cyl((0,0,.15),.42,.3,mat(N,.3,.5)); [torus((s*.78,0,1.32),.26,.06,gold(),rot=(90,0,0)) for s in(-1,1)]; flat(star(5,.26,.12),.06,mat(R,.2,.8),(0,-.68,1.32))
@prop(280,14)
def pz_sock(): m=stripes('#5fbf6a','#fff3d6',3,'z'); tube([(0,0,1.7),(0,0,.7),(-.1,0,.3),(-.75,0,.28)],.27,m); ball((-.8,0,.28),(.28,.28,.27),mat(R,.7)); torus((0,0,1.66),.27,.07,mat(R,.7)); ball((-.05,-.24,.28),(.1,.06,.1),mat('#ffc7a3',.5))
@prop(280,14,-18)
def pz_telly(): box((0,0,.9),(1.7,.6,1.3),mat('#c0622d',.35,.4),bev=.12); box((-.18,-.28,.93),(1.15,.12,.95),mat('#1c2c4d',.1,.9),bev=.1); [cyl((.63,-.33,1.2-i*.28),.09,.08,gold(),rot=(90,0,0)) for i in range(2)]; [tube([(0,0,1.5),(s*.5,0,2.2)],.025,steel()) for s in(-1,1)]; [cyl((s*.55,0,.12),.06,.3,mat(INK)) for s in(-1,1)]; ball((-.42,-.35,1.12),(.18,.02,.12),mat('#ffffff',.1,emit=.5,alpha=.5))
@prop(280,14)
def pz_crown(): m=gold(); lathe([(.72,0),(.72,.45),(.66,.45),(.66,0)],m); [(lathe([(.17,0),(0,.6)],m,(.69*math.cos(a),.69*math.sin(a),.4),16),ball((.69*math.cos(a),.69*math.sin(a),1.02),.09,mat(R,.1,1))) for a in [i*math.pi/4+.39 for i in range(8)]]; [ball((.73*math.cos(a),.73*math.sin(a),.22),.09,mat(c,.1,1)) for a,c in((-1.57,R),(-.8,B),(-2.34,G),(-.1,G),(-3.0,B))]; ball((0,0,.4),(.6,.6,.5),mat('#8e1c4a',.7))
# ---- dodgems
def dodgem(c):
    m=shiny(c); box((0,0,.32),(1.5,2.1,.3),mat('#23283d',.6),bev=.14); ball((0,-.1,.55),(.7,1.0,.42),m); box((0,.55,.75),(1.15,.5,.8),m,bev=.2); ball((0,.3,.86),(.46,.4,.3),mat('#2d3350',.7)); torus((0,-.28,1.08),.2,.045,mat(INK),rot=(60,0,0)); [ball((s*.36,-.96,.62),.13,mat('#fff6c4',.1,.8,emit=.8)) for s in(-1,1)]; tube([(.35,.8,1),(.35,.9,2.6)],.035,steel()); box((0,-1.0,.36),(1.3,.12,.12),steel(),bev=.05); flat(star(5,.22,.1),.05,mat('#ffffff',.3,.5),(0,-.98,.62) if False else (0,-1.03,.62))
variants('dodgem',dict(red=R,blue=B,green=G,yellow='#ffb91f'),340,24,-28)(dodgem)
# ---- cans
def can(c): cyl((0,0,.8),.62,1.6,mat(c,.25,.6,.25),bev=.05); [torus((0,0,z),.62,.05,steel()) for z in(.04,1.56)]; box; torus((0,0,.8),.625,.012,mat('#ffffff'))
variants('can',COL,240,12)(can)
# ---- pie
@prop(280,28)
def pie(): lathe(smoothprof([(0,.0),(.8,.02),(1.05,.3),(1.12,.34),(1.0,.36),(0,.3)]),steel()); m=mat('#fffaf0',.45,.3,sss=.2); fluff((0,0,.38),.85,m,60,(.22,.36),3,(1.05,1.05,.5)); ball((0,0,.95),.16,mat(R,.08,1)); tube([(0,0,1.05),(.05,0,1.3),(.18,0,1.42)],.02,mat('#3c7a2a'))
@prop(420,0)
def piesplat():
    m=mat('#fffaf0',.4,.4,sss=.2); rnd=random.Random(7); ball((0,0,0),(.95,.22,.85),m)
    for i in range(15):
        a=i*.419+rnd.uniform(-.1,.1); L=rnd.uniform(.85,1.45); s=rnd.uniform(.14,.3); tube([(.5*math.cos(a),0,.5*math.sin(a)),(L*math.cos(a),0,L*math.sin(a)-.08)],s*.6,m,[1.6,.8]); ball((L*math.cos(a),0,L*math.sin(a)-.1),(s,.14,s*1.1),m)
    [ball((rnd.uniform(-.5,.5),-.15,rnd.uniform(-.5,.5)),(rnd.uniform(.15,.3),.14,rnd.uniform(.15,.3)),m) for _ in range(8)]
# ---- balloons
def bln(c): lathe(smoothprof([(0,-1.12),(.06,-1.1),(.3,-.85),(.82,-.2),(.95,.35),(.72,.88),(.3,1.08),(0,1.1)]),mat(c,.06,1,sss=.2),sub=1); lathe([(.05,-1.08),(.16,-1.28),(0,-1.24)],mat(c,.1,1))
variants('balloon',COL,420,4)(bln)
# ---- Pass the Pump: one giant balloon that gets more and more worried, and the space map's alien egg. Three pictures each, all the same outline, so one can fade into the next.
def stare(z,r,gap,px,look=0): # wide open eyes with little pupils
    for s in(-1,1): p,n=surf(s*gap,z); c=(p.x,p.y+.03,z); ball(c,(r,r*.6,r*1.2),WHT()); ball((c[0]-s*r*.12,c[1]-r*.52,z+look),(px,px*.5,px*1.15),mat(INK,.12,.9)); ball((c[0]-s*r*.12-px*.3,c[1]-r*.52-px*.42,z+look+px*.5),(px*.32,px*.15,px*.34),mat('#ffffff',.1,0,emit=1))
def drop(x,z,s): p,n=surf(x,z); m=mat('#9fe3ff',.05,1); ball((p.x,p.y-.02,z),(s,s*.5,s),m,seg=24); lathe([(s*.93,0),(s*.5,s*1.0),(0,s*1.75)],m,(p.x,p.y-.02,z+s*.32),24)
def gasp(z,w,h): k=Skin(0,z,w*1.4,h*1.5); e=lambda x:h*math.sqrt(max(0,1-(x/w)**2)); k.fill(-w,w,lambda x:z+e(x),lambda x:z-e(x),mat('#5e0d1c',.5,.1),.012,n=40); k.fill(-w*.7,w*.7,lambda x:z-e(x)+h*.55*math.sqrt(max(0,1-(x/w/.7)**2)),lambda x:z-e(x),mat('#ff6f7d',.4,.3),.018,.02); c=curve([(w*math.cos(a),k.at(w*math.cos(a),z+h*math.sin(a))-.016,z+h*math.sin(a)) for a in [i*math.pi/20 for i in range(40)]],.02,mat(INK,.35)); c.data.splines[0].use_cyclic_u=True
def wavy(z,w): k=Skin(0,z,w*1.2,.15); k.line([(u*w,z+.035*math.sin(u*9)) for u in [i/20-1 for i in range(41)]],.028,mat(INK,.35),.01,.3)
def giant(n):
    c=['#ffc21f','#ff8a1c',R][n]; bln(c); z=.38
    if n==0: eyes(0,z,.15,'idle',.25,brow=('#7a4a00',6,.028)); mouth(0,z-.3,.17,'happy',teeth=False); cheeks(.5,z-.2,'#ff9a3c',.09)
    elif n==1: eyes(0,z,.16,'sad',.25,look=(0,.2),brow=('#7a3300',-20,.03)); wavy(z-.33,.17); drop(.6,z+.28,.055)
    else: stare(z+.02,.2,.26,.06); [Skin(s*.27,z+.36,.3,.2).line([(s*(.27+u*.15),z+.36-u*.06) for u in [i/8-1 for i in range(17)]],.032,mat('#5e0d1c',.7,0),.014,.45) for s in(-1,1)]; gasp(z-.4,.13,.17); drop(.66,z+.22,.06); drop(-.68,z+.05,.05)
for i in range(3): D[f'giant_{i}']=((lambda i=i:giant(i)),760,4,0,1)
def egg(n):
    m=mat(['#7ee06a','#8fe04a','#b7ea3a'][n],.22,.8,sss=.2); lathe(smoothprof([(0,-1.2),(.35,-1.14),(.72,-.8),(.88,-.3),(.84,.25),(.62,.75),(.3,1.06),(0,1.14)]),m,sub=1); z=.12; rnd=random.Random(4)
    for x,q,r in((-.5,.62,.13),(.42,.78,.1),(.66,-.2,.12),(-.68,-.35,.14),(-.2,-.82,.13),(.34,-.72,.16),(.05,.9,.07),(-.72,.2,.07)): p,nn=surf(x,q); o=ball(p,(r,.025,r),mat(V,.25,.8)); o.rotation_euler=nn.to_track_quat('Y','Z').to_euler()
    if n==0: eyes(0,z,.17,'blink',.27,skin=m); k=Skin(0,z-.3,.2,.15); k.line([(u*.1,z-.3-.04*(1-u*u)) for u in [i/8-1 for i in range(17)]],.026,mat(INK,.35),.008,.3)
    elif n==1: eyes(0,z,.18,'idle',.27,look=(.3,.3),brow=('#2c6b22',-14,.03)); wavy(z-.34,.15)
    else: stare(z+.02,.22,.28,.07); gasp(z-.42,.14,.16)
    cr=mat('#fffbd0',.4,0,emit=2.2) if n==2 else mat('#2c5a22',.6,0)
    for pts in ([[(-.36,.98),(-.24,.8),(-.32,.68),(-.16,.54)]] if n==1 else [[(-.44,.92),(-.26,.8),(-.34,.66),(-.14,.54),(-.2,.44)],[(.5,.86),(.36,.7),(.46,.56),(.3,.46)],[(-.5,-.5),(-.34,-.62),(-.4,-.76),(-.2,-.9)],[(.52,-.42),(.62,-.56),(.48,-.68)]] if n==2 else []):
        k=Skin(sum(p[0] for p in pts)/len(pts),sum(p[1] for p in pts)/len(pts),.3,.35); q=[]
        for a,b in zip(pts,pts[1:]): q+=[(a[0]+(b[0]-a[0])*t/6,a[1]+(b[1]-a[1])*t/6) for t in range(6)]
        k.line(q+[pts[-1]],.024,cr,.006,.5)
for i in range(3): D[f'egg_{i}']=((lambda i=i:egg(i)),760,4,0,1)
@prop(360,14)
def pump(): cyl((0,0,.9),.3,1.5,mat(R,.3,.6),bev=.05); box((0,0,.1),(1.3,.8,.16),mat(N,.4,.4),bev=.06); torus((0,0,1.64),.3,.06,gold()); tube([(.3,0,.35),(.8,-.1,.3),(1.1,-.1,.8),(.9,0,1.6)],.06,mat('#2e2a3c',.6))
@prop(240,14)
def pumphandle(): cyl((0,0,-.55),.06,1.3,steel(),bev=0); cyl((0,0,.15),.11,1.1,mat(Y,.3,.6),rot=(0,90,0),bev=.05)
# ---- helter
@prop(300,40)
def bucket(): lathe([(.42,0),(.6,.95),(.66,.98),(.6,1.0),(.52,.95),(.38,.05),(0,.05)],mat(B,.3,.6)); torus((0,0,.97),.6,.05,steel()); ball((0,0,.72),(.52,.52,.12),mat('#d7ecff',.1,.6))
@prop(300,34)
def haybale(): box((0,0,.45),(1.5,.9,.9),mat('#e9bf4d',.9,0,noise=1,nscale=18,col2='#d3a233'),bev=.1); [box((x,0,.45),(.07,.93,.93),mat(R),bev=.02) for x in(-.38,.38)]
@prop(300,30)
def pigeon(): m=mat('#8a93b5',.6,.2); ball((0,0,.55),(.5,.72,.45),m); ball((0,-.55,1.05),(.28,.28,.3),mat('#5f7fa8',.4,.5)); ball((0,-.85,1.0),(.07,.16,.06),mat('#ffb347')); torus((0,-.44,.8),.27,.09,mat('#4fae8a',.25,.8),rot=(24,0,0)); [ball((s*.42,.12,.6),(.14,.55,.32),mat('#aeb6d1',.6,.2),rot=(-6,0,0)) for s in(-1,1)]; ball((0,.75,.5),(.22,.4,.08),m); eyes(0,1.12,.09,'idle',.13); [tube([(s*.15,0,.2),(s*.15,-.05,0)],.04,mat('#ff7a5a')) for s in(-1,1)]
@prop(180,10)
def token(): cyl((0,0,0),1,.22,gold(),rot=(90,0,0),bev=.06); torus((0,-.1,0),.78,.05,gold(),rot=(90,0,0)); flat(star(5,.5,.23),.08,mat(R,.2,.8),(0,-.13,0))
@prop(220,10)
def ticket():
    pts=[(-1.3,-.7),(1.3,-.7),(1.3,-.22),(1.12,-.1),(1.12,.1),(1.3,.22),(1.3,.7),(-1.3,.7),(-1.3,.22),(-1.12,.1),(-1.12,-.1),(-1.3,-.22)]
    flat(pts,.12,gold(),rot=(0,-14,0)); o=flat(star(5,.42,.19),.06,mat(R,.2,.8),(0,-.1,0),rot=(0,-14,0))
@prop(300,60)
def mat_(): box((0,0,.06),(1.6,2.1,.12),stripes(R,Y,2,'x'),bev=.05)
# ---- ice cream
@prop(260,6)
def cone():
    lathe([(0,-1.6),(.1,-1.6),(.62,0),(.7,.02),(.7,.2),(.6,.2),(.5,0),(0,-.1)],mat('#e0a04e',.6,.15)); 
    for i in range(12):
        for d in(1,-1): curve([((.1+.52*t)*math.cos(i*math.pi/6+d*t*.9)*1.01,(.1+.52*t)*math.sin(i*math.pi/6+d*t*.9)*1.01,-1.6+1.6*t) for t in(0,.2,.4,.6,.8,1)],.016,mat('#b9762b',.6))
def scoop(c):
    m=mat(c[0],.55,.2,sss=.2,noise=.5,nscale=5,col2=c[1]); ball((0,0,.2),(.7,.7,.62),m); [ball((.62*math.cos(a),.62*math.sin(a),-.1+.05*math.sin(a*5)),(.2,.2,.15),m) for a in [i*.57 for i in range(11)]]
variants('scoop',dict(vanilla=('#fff1c4','#ffe9ae'),strawb=('#ff8fb0','#ff7ba1'),choc=('#7a4627','#6a3a1e'),mint=('#9be8c0','#83dcae')),240,10)(scoop)
@prop(260,10)
def sauce():
    m=mat('#c3122d',.06,1); ball((0,0,.46),(.64,.64,.36),m); rnd=random.Random(3)
    for i in range(9):
        a=i*.698+.3; c,q=math.cos(a),math.sin(a); L=rnd.uniform(.12,.42); tube([(.52*c,.52*q,.55),(.66*c,.66*q,.38),(.71*c,.71*q,.42-L)],.13,m); ball((.71*c,.71*q,.42-L),.145,m)
@prop(200,6)
def flake(): box((0,0,.5),(.24,.24,1.3),mat('#6a3a1c',.75,0,noise=1,nscale=12),rot=(0,14,20),bev=.05)
# ---- cups
def cup(c): lathe([(.78,0),(.8,.04),(.56,1.4),(.5,1.45),(0,1.45)],mat(c,.25,.7)); [torus((0,0,z),r,.045,gold()) for z,r in((.1,.79),(1.2,.6))]; torus((0,0,.02),.79,.05,mat(c,.25,.7))
variants('cup',dict(red=R),320,16)(cup)
# ---- claw
def claw(op):
    m=steel(); cyl((0,0,1.3),.3,.5,mat(R,.3,.6)); cyl((0,0,1.0),.2,.2,m); ball((0,0,.92),.2,gold())
    for i in range(3):
        a=math.radians(-90+120*i); c,s=math.cos(a),math.sin(a); w=.95 if op else .5; e=.62 if op else .1
        curve([(c*.15,s*.15,.92),(c*w*.8,s*w*.8,.72),(c*w,s*w,.3),(c*w*.95,s*w*.95,0),(c*e,s*e,-.35)],.075,m); ball((c*e,s*e,-.36),.09,m)
@prop(300,14)
def claw_open(): claw(1)
@prop(300,14)
def claw_shut(): claw(0)
@prop(260,16)
def pl_alien(): m=mat('#7ee04a',.7,.1,noise=.3,nscale=30); ball((0,0,.5),(.5,.42,.5),m); ball((0,0,1.15),(.66,.5,.48),m); eyes(0,1.2,.2,'idle',.26); mouth(0,.9,.16); [(tube([(s*.25,0,1.55),(s*.4,0,1.95)],.04,m),ball((s*.42,0,2),.12,mat(P,.2,.7))) for s in(-1,1)]; [ball((s*.55,-.1,.55),(.2,.15,.13),m) for s in(-1,1)]; [ball((s*.25,-.2,.08),(.2,.26,.12),m) for s in(-1,1)]
@prop(260,16)
def pl_uni(): m=mat('#ffffff',.7,.1,noise=.2,nscale=30); k=mat(P,.6,.1); ball((0,0,.5),(.52,.48,.5),m); ball((0,-.1,1.2),(.5,.48,.46),m); ball((0,-.5,1.02),(.3,.26,.22),mat('#ffd3e6',.7)); eyes(0,1.32,.12,'idle',.22); lathe([(.12,0),(0,.6)],gold(),(0,-.2,1.6),20,(12,0,0)); [ball((0,.1+.12*i,1.6-.12*i),(.2,.18,.2),mat(c,.6)) for i,c in enumerate((P,'#59c8f5',Y))]; [lathe([(.12,0),(0,.3)],m,(s*.32,0,1.55),16,(0,s*18,0)) for s in(-1,1)]; [ball((s*.28,-.25,.1),(.2,.26,.14),k) for s in(-1,1)]
@prop(260,16)
def pl_penguin(): m=mat('#2b3252',.6,.2); w=mat('#ffffff',.7); ball((0,0,.75),(.6,.52,.75),m); ball((0,-.2,.68),(.44,.38,.58),w); ball((0,-.05,1.45),(.44,.42,.4),m); ball((0,-.22,1.42),(.32,.28,.26),w); eyes(0,1.5,.11,'idle',.16); ball((0,-.55,1.36),(.11,.16,.07),mat('#ff9a1f')); [ball((s*.6,0,.8),(.12,.22,.42),m,rot=(0,s*-16,0)) for s in(-1,1)]; [ball((s*.24,-.25,.05),(.2,.28,.08),mat('#ff9a1f')) for s in(-1,1)]
# ---- cannon
@prop(420,4)
def barrel(): lathe(smoothprof([(0,-1.0),(.5,-.95),(.68,-.6),(.62,0),(.55,1.4),(.66,1.6),(.7,1.72),(.6,1.76)],6)+[(.46,1.76),(.42,.4),(0,.4)],mat(R,.25,.7),rot=(0,90,0)); [torus((x,0,0),r,.07,gold(),rot=(0,90,0)) for x,r in((-.45,.68),(.45,.63),(1.62,.68))]; flat(star(5,.3,.14),.06,mat(Y,.3,.6),(.0,-.68,0))
@prop(300,4)
def carriage(): cyl((0,-.5,0),.7,.16,mat(N,.35,.5),rot=(90,0,0)); torus((0,-.58,0),.62,.1,gold(),rot=(90,0,0)); [box((0,-.6,0),(1.2,.06,.1),gold(),rot=(0,a,0)) for a in(0,45,90,135)]; ball((0,-.64,0),(.16,.1,.16),mat(R,.2,.8))
@prop(420,20)
def paddling():
    torus((0,0,.2),1.3,.27,mat(R,.12,1)); cyl((0,0,.5),1.25,.1,mat('#1478e6',.04,1,noise=.35,nscale=3)); b=lambda a,z,c: ball((1.3*math.cos(a),1.3*math.sin(a),z),(.255,.255,.235),mat(c,.12,1))
    [b(i*math.pi/20,.58,R if i%4<2 else '#ffffff') for i in range(40)]; [ball((1.56*math.cos(a),1.56*math.sin(a),.2),.1,mat(Y,.2,.8)) for a in [i*.45 for i in range(14)]]
# ---- buzz wire
@prop(200,0)
def loop(): torus((0,0,0),1,.13,gold(),rot=(90,0,0)); cyl((0,0,-1.9),.2,1.7,mat(R,.3,.6),bev=.08); cyl((0,0,-1.1),.14,.2,steel())
# ---- coins
def coin(c):
    k,v=c; cu=mat('#c9713a',.25,.3,.85); si=mat('#dfe4ee',.2,.3,.9); go=mat('#f2c14e',.22,.3,.85)
    f=lambda t,m,r=.62: text(t,r,m,(0,-.13,-.02),font=FONT,depth=.04)
    if k=='r': m,rim,dk=v; cyl((0,0,0),1,.2,m,rot=(90,0,0),bev=.05); torus((0,-.09,0),.9,.05,m,rot=(90,0,0))
    if k=='bi': cyl((0,0,0),1,.2,v[0],rot=(90,0,0),bev=.05); cyl((0,-.02,0),.68,.2,v[1],rot=(90,0,0),bev=.03)
    if k=='h': cyl((0,0,0),1.02,.2,si,rot=(90,0,360/14),bev=.07,seg=7).rotation_euler=(math.pi/2,math.pi/14*1,0)
def coins():
    cu=lambda:mat('#c9713a',.25,.3,.85); si=lambda:mat('#dfe4ee',.2,.3,.9); go=lambda:mat('#f2c14e',.22,.3,.85); ink=lambda:mat('#2b2a3a',.5,.2)
    spec={'2':('2p','r',cu,None),'5':('5p','r',si,None),'10':('10p','r',si,None),'20':('20p','h',si,None),'50':('50p','h',si,None),'100':('£1','bi',go,si),'200':('£2','bi',go,si)}
    for n,(t,k,a,b) in spec.items():
        def f(t=t,k=k,a=a,b=b):
            if k=='h': o=cyl((0,0,0),1.03,.2,a(),bev=.08,seg=7); o.rotation_euler=(math.pi/2,0,0); 
            else: cyl((0,0,0),1,.2,a(),rot=(90,0,0),bev=.05); torus((0,-.09,0),.9,.05,a(),rot=(90,0,0))
            if b: cyl((0,-.03,0),.7,.2,b(),rot=(90,0,0),bev=.03)
            text(t,.62 if len(t)<3 else .54,ink(),(0,-.15,-.04),font=FONT,depth=.03)
        D['coin_'+n]=(f,170,3,0,1)
coins()
def disc(m): cyl((0,0,0),1,.24,m,bev=.06); torus((0,0,.1),.84,.05,m); flat(star(5,.42,.2),.05,m,(0,0,.13),rot=(-90,0,0))
D['disc_copper']=((lambda:disc(mat('#cf7a3f',.22,.3,.85))),130,70,0,1); D['disc_gold']=((lambda:disc(gold())),130,70,0,1); D['disc_silver']=((lambda:disc(mat('#e6ebf5',.15,.4,.9))),130,70,0,1)
# ---- plates, cups, tightrope
@prop(300,14)
def plate(): lathe(smoothprof([(0,0),(.4,.0),(.7,.06),(1.05,.26),(1.1,.3),(1.0,.3),(.62,.12),(0,.1)]),mat('#ffffff',.12,1)); torus((0,0,.27),1.02,.03,mat(B,.2,.8)); torus((0,0,.15),.7,.02,mat(R,.2,.8))
@prop(400,8)
def smash(): m=mat('#ffffff',.12,1); rnd=random.Random(5); [flat([(rnd.uniform(-.3,.3),rnd.uniform(-.25,.25)) for _ in range(4)],.05,m if i%3 else mat(B,.2,.8),(rnd.uniform(-1.3,1.3),0,rnd.uniform(-.2,.5)),(rnd.uniform(0,90),rnd.uniform(0,90),0)) for i in range(16)]
def teacup(c): m=mat('#fffdf6',.1,1); lathe(smoothprof([(0,.12),(.9,.14),(1.1,.26),(1.1,.3),(.6,.24),(0,.2)]),m); lathe(smoothprof([(.3,.24),(.55,.4),(.78,.85),(.84,1.14),(.8,1.14),(.6,.5),(0,.4)]),mat(c,.12,1)); torus((0,0,1.14),.82,.035,gold()); cyl((0,0,.98),.72,.02,mat('#8a4b20',.1,.8)); torus((.95,0,.72),.26,.07,mat(c,.12,1),rot=(90,0,0)); [ball((.8*math.cos(a),.8*math.sin(a),.78),(.1,.1,.12),mat('#ffffff',.2,.8)) for a in [i*.785+.4 for i in range(8)]]
variants('tea',dict(red='#ff6b6b',blue='#5ab0ff',green='#6fce7a',yellow='#ffd24a',pink='#ff9ccb'),320,8)(teacup)
@prop(520,0)
def pole(): cyl((0,0,0),.05,6,stripes(R,C,2,'z'),rot=(0,90,0),bev=0); [ball((s*3,0,0),.14,gold()) for s in(-1,1)]
# ---- guard & people
def person(top='#e2342d',hat=None,hc='#2f8df5',skin='#f3c19b',hair='#5a3a1e',glasses=False,item=None,ic='#ffc42e',beard=False,mood='idle',scale=1):
    sk=mat(skin,.5,.15,sss=.1); lathe(smoothprof([(0,0),(.5,.02),(.56,.12),(.46,.7),(.3,1.12),(.2,1.22),(0,1.25)]),mat(top,.6,.1)); ball((0,0,1.6),(.46,.44,.46),sk)
    h=mat(hair,.75,.1)
    if hat!='cap' or True: ball((0,.1,1.72),(.49,.44,.42),h)
    for s in(-1,1): ball((s*.17,-.41,1.64),(.05,.04,.075),mat(INK,.2,.8)); ball((s*.27,-.37,1.5),(.07,.03,.05),mat('#ff9d9d',.6)); ball((s*.52,-.12,.72),(.13,.14,.3),mat(top,.6,.1),rot=(0,s*-14,0)); ball((s*.58,-.18,.42),.11,sk)
    ball((0,-.46,1.57),.055,sk); mouth(0,1.42,.12,mood)
    if beard: ball((0,-.2,1.38),(.38,.3,.24),h); mouth(0,1.43,.1,'idle')
    if glasses: [torus((s*.17,-.45,1.64),.125,.026,mat(INK,.3),rot=(90,0,0)) for s in(-1,1)]; curve([(-.05,-.46,1.64),(.05,-.46,1.64)],.024,mat(INK))
    H=mat(hc,.55,.2)
    if hat=='bobble': ball((0,.02,1.86),(.5,.48,.38),H); torus((0,.0,1.8),.45,.09,mat('#ffffff',.8),rot=(-6,0,0)); ball((0,0,2.3),.15,mat('#ffffff',.9))
    if hat=='top': cyl((0,0,2.24),.34,.6,H); cyl((0,0,1.96),.56,.05,H); torus((0,0,2.02),.345,.04,mat(C))
    if hat=='sun': cyl((0,.02,1.93),.78,.05,H,rot=(-6,0,0)); ball((0,.02,1.95),(.42,.42,.3),H); torus((0,.02,1.99),.41,.04,mat('#ffffff'))
    if hat=='cap': ball((0,.02,1.84),(.5,.48,.3),H); ball((0,-.46,1.86),(.34,.3,.05),H)
    if hat=='party': lathe([(.3,0),(0,.75)],stripes(hc,'#ffffff',3,'z'),(0,0,1.95)); ball((0,0,2.72),.1,mat('#ffffff',.8))
    I=mat(ic,.12,1)
    if item=='balloon': tube([(.58,-.18,.42),(.66,-.15,1.3),(.74,-.1,1.9)],.014,mat('#555566')); ball((.76,-.1,2.3),(.32,.3,.38),I)
    if item=='lolly': cyl((-.62,-.26,.7),.03,.6,mat('#fff')); cyl((-.62,-.28,1.05),.24,.08,I,rot=(90,0,0)); torus((-.62,-.33,1.05),.13,.03,mat('#ffffff'),rot=(90,0,0))
    if item=='scarf': torus((0,-.02,1.2),.3,.11,I); box((.16,-.34,.95),(.18,.07,.45),I)
SK=['#f7cda8','#e8ac7c','#b9794a','#7c4a2b']; HA=['#5a3a1e','#2b2326','#d9a43a','#b5482a','#c9c5c0']
def crowd(i):
    rnd=random.Random(100+i); TC=['#e2342d','#2f8df5','#4db648','#ffc42e','#ff6fb0','#7b3ff2']
    # every one of the 48 is a different mix of top, hat and thing carried
    hats=[None,'bobble','top','sun','cap','party']; its=[None,'balloon','lolly','scarf']; k=(i*7)%48
    return dict(top=TC[i%6],hat=hats[(i//6+i)%6],hc=TC[(i%6+2+i//12)%6],item=its[(i//2+i//12)%4],ic=TC[(i%6+3+i//8)%6],glasses=rnd.random()<.4,skin=rnd.choice(SK),hair=rnd.choice(HA),beard=rnd.random()<.2)
for i in range(48): D[f'p{i:02d}']=((lambda i=i:person(**crowd(i))),150,8,0,1)
def guard(st):
    m=mat('#23408f',.55,.2); sk=mat('#f1b98c',.5,.15,sss=.1)
    lathe(smoothprof([(0,.3),(.7,.34),(.95,.8),(.86,1.4),(.5,1.85),(.3,1.95),(0,2)]),m); [ball((s*.36,-.1,.16),(.3,.42,.17),mat('#1b1b2b',.2,.8)) for s in(-1,1)]; [cyl((s*.36,0,.3),.2,.3,m) for s in(-1,1)]
    ball((0,0,2.3),(.56,.52,.54),sk)
    if st!='back':
        [ball((0,-.86+.09*abs(i-1),.8+i*.3),.055,gold()) for i in range(3)]; ball((0,-.55,2.22),(.16,.14,.13),mat('#e88f6a',.5,.2)); ball((-.17,-.5,2.07),(.24,.12,.1),mat('#5a3a1e',.8),rot=(0,-16,0)); ball((.17,-.5,2.07),(.24,.12,.1),mat('#5a3a1e',.8),rot=(0,16,0))
        if st=='look': eyes(0,2.42,.14,'idle',.2,brow=('#5a3a1e',24,.06)); ball((0,-.46,1.88),(.14,.08,.09),mat('#6b1020'))
        elif st=='sleep':
            for s in(-1,1): curve([(s*.2-.12,-.52,2.42),(s*.2-.05,-.55,2.36),(s*.2+.05,-.55,2.36),(s*.2+.12,-.52,2.42)],.03,mat(INK))
            ball((.02,-.5,1.9),(.08,.07,.09),mat('#6b1020')); ball((.2,-.66,2.2),(.16,.16,.16),mat('#dff4ff',.02,1,alpha=.45))
        else: eyes(0,2.42,.14,'idle',.2,look=(0,0),brow=('#5a3a1e',-4,.06))
    c=mat('#1a2e6b',.4,.4); cyl((0,0,2.76),.6,.2,c,r2=.66); cyl((0,0,2.9),.7,.12,c,bev=.05); torus((0,0,2.68),.58,.045,gold()); 
    if st!='back': ball((0,-.52,2.64),(.42,.3,.05),mat(INK,.1,.9)); ball((0,-.64,2.84),.09,gold())
    for s in(-1,1):
        h=(s*1.02,-.35,1.0) if st=='sleep' else (s*.82,-.5,1.2) if st!='look' else (s*1.25,-.4,2.0); tube([(s*.6,0,1.65),(s*1.05,-.1,1.4),h],.16,m); ball(h,.18,sk)
for st in('sleep','look','back','peek'): D['guard_'+st]=((lambda st=st:guard(st)),420,8,0,1)
# ---- toffee apples and ghost train
def tapple(c): lathe(smoothprof([(0,.1),(.3,.02),(.62,.18),(.84,.6),(.8,1.02),(.55,1.32),(.22,1.34),(0,1.22)]),mat(c,.06,1),sub=1); cyl((0,0,1.85),.07,1.2,mat('#e9c590',.6),bev=.02); lathe(smoothprof([(0,.06),(.36,.0),(.66,.16),(.74,.36),(.7,.42)]),mat('#e8941c',.1,1),sub=1)
variants('apple',COL,280,10)(tapple)
def car(op):
    m=mat('#5b2a9e',.3,.6); box((0,.35,.9),(1.7,.2,1.8),mat('#2b1450',.6),bev=.05); box((0,-.3,.45),(1.7,1.2,.8),m,bev=.16); [torus((s*.55,-.92,.12),.2,.07,gold(),rot=(90,0,0)) for s in(-1,1)]; flat(star(8,.3,.18),.06,mat(Y,.3,.5),(0,-.94,.52))
    if not op: box((0,-.1,1.42),(1.66,.16,1.3),mat('#7b3ff2',.4,.4),bev=.05); [box((x,-.2,1.42),(.05,.05,1.2),mat('#5b2a9e'),bev=.01) for x in(-.4,0,.4)]; ball((.6,-.24,1.4),.09,gold()); torus((0,-.1,2.05),.83,.09,gold(),rot=(90,0,0)) if False else None
    else: ball((0,.3,1.5),(.78,.08,.66),mat('#120824',.9))
@prop(320,10)
def gcar_shut(): car(0)
@prop(320,10)
def gcar_open(): car(1)
@prop(300,8)
def ghost():
    m=mat('#f4f7ff',.45,.3,sss=.3); lathe(smoothprof([(.8,0),(.72,.5),(.66,1.1),(.5,1.6),(.22,1.85),(0,1.88)]),m); [ball((.68*math.cos(a),.68*math.sin(a),.02),(.2,.2,.18),m) for a in [i*.785 for i in range(8)]]; [ball((s*.72,-.2,1.05),(.16,.2,.28),m,rot=(-50,s*20,0)) for s in(-1,1)]; [ball((s*.2,surf(s*.2,1.35)[0].y,1.35),(.1,.05,.16),mat(INK,.2,.8)) for s in(-1,1)]; q=surf(0,1.0)[0]; ball((0,q.y,1.0),(.14,.05,.18),mat('#6b1a5a',.4))
# ---- fair scenery pieces (also used by scenes.py)
def tent(c,r=1.4,h=1.3):
    st=stripes(c,C,14); lathe([(r,0),(r*.98,h)],st); lathe([(r*1.08,h),(r*.55,h+.55),(.16,h+1.2),(0,h+1.4)],st,sub=0); [ball((r*1.08*math.cos(a),r*1.08*math.sin(a),h-.05),(.17*r/1.4,.17*r/1.4,.14),mat(c if i%2 else C,.5)) for i,a in enumerate([k*2*math.pi/28 for k in range(28)])]; cyl((0,0,h+1.6),.03,.5,wood(),bev=0); flat([(0,0),(.5,.13),(0,.26)],.02,mat(Y),(0,0,h+1.6)); box((0,-r*.98,h*.42),(r*.5,.1,h*.84),mat('#3a1d2c',.9),bev=.03)
@prop(420,8)
def tent_red(): tent(R)
@prop(420,8)
def tent_blue(): tent(B)
@prop(560,2)
def helter():
    lathe([(1.25,0),(.72,4.4)],stripes(R,C,10)); lathe([(.95,4.4),(.95,4.5),(0,5.6)],stripes(Y,R,12)); lathe([(.7,4.4),(.7,4.4)],mat(C)); ball((0,0,5.68),.13,gold()); pts=[]
    for i in range(130): t=i/129; a=t*3.2*2*math.pi-1.6; r=1.55-.62*t; pts.append((r*math.cos(a),r*math.sin(a),.25+3.9*t))
    curve(pts,.17,mat(Y,.3,.5)); curve([(x*1.1,y*1.1,z+.16) for x,y,z in pts],.05,mat(B,.3,.5)); box((0,-1.2,.45),(.5,.2,.9),mat('#3a1d2c',.9))
@prop(700,2)
def wheel():
    for y in(-.18,.18): torus((0,y,0),2.6,.07,mat('#ffffff',.3,.5),rot=(90,0,0)); torus((0,y,0),1.5,.045,mat('#ffffff',.3,.5),rot=(90,0,0)); [box((0,y,0),(5.2,.06,.07),mat('#ffffff',.3,.5),rot=(0,a,0),bev=0) for a in range(0,180,18)]
    cyl((0,0,0),.36,.6,mat(R,.3,.6),rot=(90,0,0)); flat(star(8,.3,.17),.05,gold(),(0,-.34,0)); [ball((2.6*math.cos(a),-.2,2.6*math.sin(a)),.08,mat('#fff2b0',.2,emit=1.2)) for a in [i*math.pi/20 for i in range(40)]]
@prop(700,2)
def bigwheel(): wheel(); [ (tube([(s*.1,.3,0),(s*1.5,.5,-3.4)],.1,mat(N,.4,.4))) for s in(-1,1)]; [gond(i) for i in range(10)]
def gond(i):
    a=i*math.pi/5; x,z=2.6*math.cos(a),2.6*math.sin(a); c=[R,B,Y,G,P][i%5]; before=snap(); lathe(smoothprof([(0,-.55),(.28,-.52),(.36,-.25),(.36,-.18)]),mat(c,.25,.7)); cyl((0,0,-.02),.38,.06,mat(c,.25,.7),r2=.1); [cyl((s*.3,0,-.12),.015,.2,steel(),bev=0) for s in(-1,1)]; grp(before,(x,0,z))
@prop(560,8)
def carousel():
    cyl((0,0,.15),1.9,.3,mat(R,.4,.4)); torus((0,0,.3),1.9,.05,gold()); cyl((0,0,1.1),.5,1.8,stripes(C,Y,12)); lathe([(2.0,2.0),(1.2,2.55),(0,3.1)],stripes(R,C,16)); lathe([(2.02,1.75),(2.05,2.0)],mat(Y,.3,.5)); ball((0,0,3.2),.14,gold())
    for i in range(10):
        a=i*.628+.2; x,y=1.45*math.cos(a),1.45*math.sin(a); cyl((x,y,1.1),.03,1.7,gold(),bev=0); b=snap(); c=mat(['#ffffff',P,B,'#ffd98a'][i%4],.3,.6); ball((0,0,0),(.3,.13,.15),c); ball((.28,0,.18),(.1,.08,.18),c,rot=(0,25,0)); ball((.38,0,.32),(.14,.07,.08),c,rot=(0,20,0)); [cyl((q,0,-.2),.03,.24,c) for q in(-.18,.18)]; grp(b,(x,y,.85+.15*math.sin(i*2)),(0,0,math.degrees(a)+90))
@prop(320,8)
def tree(): cyl((0,0,.4),.16,.9,mat('#8a5a35',.8)); fluff((0,0,1.5),.85,mat('#4fb44a',.8,.05,noise=.4,nscale=6,col2='#66c554'),40,(.35,.5),9)
@prop(300,5)
def cloud(): m=mat('#ffffff',.9,0,emit=.25); [ball((x,0,z),r,m) for x,z,r in((-.9,0,.5),(-.35,.25,.68),(.35,.18,.75),(.95,0,.48),(0,-.05,.6))]
@prop(560,4)
def ha_balloon():
    lathe(smoothprof([(.34,0),(.62,.35),(1.25,1.05),(1.62,1.95),(1.5,2.75),(.95,3.35),(.4,3.58),(0,3.62)]),stripes(R,C,8),seg=96); torus((0,0,1.95),1.6,.07,gold()); torus((0,0,.02),.36,.06,gold())
    [ball((1.62*math.cos(a),1.62*math.sin(a),1.72),(.2,.2,.24),mat([Y,B][i%2],.4,.4)) for i,a in enumerate([k*math.pi/8 for k in range(16)])]; [tube([(.32*x,.32*y,0),(.5*x,.4*y,-.75)],.03,wood()) for x in(-1,1) for y in(-1,1)]
@prop(300,6)
def ha_basket():
    lathe(smoothprof([(.0,-.02),(.62,0),(.74,.12),(.82,.7),(.84,.78)]),stripes('#d99a4e','#b9743a',14)); torus((0,0,.78),.83,.09,mat('#8a4f24',.6)); torus((0,0,.12),.75,.05,mat('#8a4f24',.6))
    for i in range(9): a=-math.pi+i*math.pi/8; b=snap(); flat([(-.13,0),(.13,0),(0,-.3)],.03,mat([R,Y,B][i%3],.5),(0,0,0)); grp(b,(.9*math.cos(a),.9*math.sin(a),.68),(0,0,math.degrees(a)+90))
@prop(700,6)
def stall():
    w=wood(); box((0,-.3,.55),(3.6,.5,1.1),stripes(R,C,2.2,'x'),bev=.05); box((0,-.35,1.14),(3.8,.75,.12),w,bev=.04); [cyl((s*1.75,-.3,1.7),.07,2.4,mat(C),bev=0) for s in(-1,1)]; box((0,.6,1.5),(3.5,.1,2.6),mat('#4a2352',.8)); st=stripes(R,C,2,'x'); o=box((0,-.1,2.95),(4.0,1.5,.08),st,rot=(16,0,0),bev=.02); [ball((-1.88+i*.25,-.84,2.72),(.125,.05,.14),mat(R if i%2 else C,.6)) for i in range(16)]
if __name__=='__main__':
    k,n=(int(x) for x in os.environ.get('PART','0/1').split('/')); pick=sys.argv[1:] or list(D); q=float(os.environ.get('Q','1'))
    names=[x for x in D if any(x==p or (p.endswith('*') and x.startswith(p[:-1])) for p in pick)] if sys.argv[1:] else list(D)
    for x in names[k::n]:
        f,px,el,az,_=D[x]; reset(); setup(int(os.environ.get('SM','32')))
        try:
            f(); w,h=fit(el,az); lights(); m=max(w,h)
            if x[0]=='p' and x[1:].isdigit(): cam((.05,0,1.42),3.1,8); render(x,int(px*q*1.15)); continue
            render(x,max(8,int(px*q*w/m)+4),max(8,int(px*q*h/m)+4))
        except Exception as e: import traceback; print('ERR',x,e,traceback.format_exc().splitlines()[-4:-1])
