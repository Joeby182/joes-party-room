# Pictures for the Galaxy games played on the TV (games/funfair/minis/8-space-tv.js): the alien's mouth, the sumo ring and saucers, the sleeping monster, the moon in bits.
# Run from the art folder, as gprops.py:   OUT=xt python gtv.py [names]   and   OUT=xt SKY=g python gtv.py bg cave
from gprops import *; import gprops
SAUCER=dict(yellow='#ffc21f',pink=P,purple=V); FR=F['dodgem_red'][0]; D.clear(); F_=gprops.F
def state(name,base,px,el=6,az=0):
    """One of several pictures of the same thing: all are framed as base is, so they can be swapped without a jump."""
    def w(f): D[name]=(f,px,el,az,base); return f
    return w
# ---- Alien Dentist. The teeth are pictures of their own, so the gums are left empty here.
SKIN='#6fd94a'
def patient(mood):
    g=mat(SKIN,.35,.5,noise=.06,nscale=14); l=mat('#b9f283',.4,.3); dk=mat('#4fb832',.45,.4)
    lathe(smoothprof([(0,-3.3),(2.6,-3.3),(2.5,-2.6),(1.7,-2.0),(1.2,-1.6)]),g,(0,.5,0)) # shoulders
    ball((0,.35,0),(2.75,1.75,2.15),g); ball((0,.3,1.2),(2.0,1.45,1.35),g); [ball((s*2.75,.45,.45),(.55,.3,.75),g,rot=(0,s*24,0)) for s in(-1,1)]; [ball((s*2.82,.22,.45),(.33,.14,.5),l,rot=(0,s*24,0)) for s in(-1,1)]
    for s in(-1,1): tube([(s*.9,.3,2.3),(s*1.25,.3,2.9),(s*1.7,.25,3.25)],.11,g); ball((s*1.78,.25,3.32),.3,mat(P,.2,.8)); [ball((s*x,-.95+abs(x)*.12,z),(r,.08,r*.8),dk) for x,z,r in((2.0,.75,.16),(2.25,.35,.11),(1.75,1.1,.1))]
    b=snap()
    if mood=='open': eyes(0,1.62,.5,'idle',.62,look=(0,-.7))
    elif mood=='yelp':
        for s in(-1,1): k=Skin(s*.68,1.6,.6,.5); [k.line([(s*.68-s*.42,1.6+q*.3),(s*.68+s*.3,1.6)],.085,mat(INK_,.3),.03) for q in(-1,1)]; ball((s*1.5,-1.0,1.95),(.16,.12,.24),mat('#7fd8ff',.04,1)); ball((s*1.75,-.85,1.5),(.12,.1,.18),mat('#7fd8ff',.04,1))
    else:
        eyes(0,1.62,.5,'idle',.62); [tube([(s*1.2,-1.35,2.32),(s*.2,-1.5,1.98)],.13,mat('#2f7d1c',.5)) for s in(-1,1)]
    if mood!='chomp':
        lip=mat('#58c437',.3,.7); m=ball((0,-.72,-.42),(2.02,.95,1.28),mat('#4a0b2c',.6,.1)); o=torus((0,-1.28,-.42),1,.105,lip,rot=(90,0,0)); o.scale=(2.0,1.26,1.6)
        ball((0,-1.42,-1.12),(1.0,.35,.36),mat('#ff6f9d',.25,.6)); tube([(0,-1.72,-.86),(0,-1.76,-1.2)],.035,mat('#d94a7a',.4)); ball((0,-1.5,.18),(.13,.12,.26),mat('#e85a88',.3,.6))
        gum=mat('#ff86a8',.25,.7); n_=[k/8-1 for k in range(17)]
        for up in(1,-1): tube([(q*1.62,-1.44-.16*(1-q*q),-.42+up*(.62+.36*math.sqrt(max(0,1-.86*q*q)))) for q in n_],.24,gum,[.55 if abs(q)>.95 else 1 for q in n_]); [ball((q*1.62,-1.44,-.42+up*(.62+.36*math.sqrt(1-.86))),.13,gum) for q in(-1,1)]
    else:
        k=Skin(0,-.45,2.1,.7); f=lambda x:-.45-.1*math.cos(x*2.6); k.line([(i/20*1.9-1.9+0,f(i/20*1.9-1.9)) for i in range(41)],.1,mat(INK_,.35),.03,.4); w=mat('#fffdf2',.15,.8)
        [lathe(smoothprof([(0,-.3*q),(.17,-.24*q),(.2,0),(.17,.1*q)]),w,(x,k.at(x,f(x))-.05,f(x)-q*.02),24) for x,q in((-1.2,1),(-.55,1),(.1,1),(.75,1),(1.3,1))]; [ball((s*2.15,-1.0,-.35),(.5,.25,.42),mat('#ff9fb5',.4,.3)) for s in(-1,1)]
    # a dentist's bib on a chain
    bib=mat('#e9f6ff',.6,.1); flat([(-1.5,-2.35),(1.5,-2.35),(1.7,-3.3),(-1.7,-3.3)],.1,bib,(0,-2.3,0),bev=.05); [ball((s*(1.5+.13*i),-2.25+.16*i,-2.33+.12*i),.075,steel()) for s in(-1,1) for i in range(6)]
def _open(): patient('open')
D['big_open']=(_open,860,4,0,None); state('big_yelp',_open,860,4)(lambda:patient('yelp')); state('big_chomp',_open,860,4)(lambda:patient('chomp'))
@prop(150,4)
def tooth(): w=mat('#fffef6',.1,1,sss=.1); lathe(smoothprof([(0,-.62),(.3,-.6),(.43,-.35),(.42,.1),(.36,.5),(0,.62)]),w); ball((-.14,-.36,-.1),(.06,.03,.2),mat('#ffffff',.05,1,emit=.5))
@prop(200,4)
def toothout(): # the whole thing, roots and all
    w=mat('#fffef6',.1,1,sss=.1); ball((0,0,.35),(.62,.42,.5),w); [ball((s*.3,0,.68),(.28,.34,.22),w) for s in(-1,1)]; [tube([(s*.3,0,.1),(s*.34,0,-.4),(s*.24,0,-.85)],.24,w,[1,.8,.35]) for s in(-1,1)]; eyes(0,.42,.1,'happy',.2)
@prop(330,8,-18)
def pliers():
    m=mat('#dfe6f2',.15,.6,.9); r=mat(R,.25,.8)
    for s in(-1,1): tube([(s*.05,0,.1),(-s*.34,0,.6),(-s*.26,0,1.0),(-s*.06,0,1.25)],.12,m,[1,1,.9,.6]); tube([(s*.05,0,.1),(s*.35,0,-.5),(s*.42,0,-1.5)],.12,m); tube([(s*.36,0,-.6),(s*.43,0,-1.0),(s*.42,0,-1.7)],.18,r)
    cyl((0,-.1,.08),.2,.3,gold(),rot=(90,0,0))
# ---- Saucer Sumo
for n_,c_ in SAUCER.items(): D['saucer_'+n_]=((lambda c=c_:bumper(c)),340,24,-28,FR)
@prop(1100,38)
def ring():
    m=mat('#6a45d6',.3,.6); lathe(smoothprof([(0,-.75),(1.2,-.7),(2.6,-.42),(3.05,-.12),(3.05,.0)]),mat('#4a2fa8',.3,.6)); cyl((0,0,-.02),3.06,.16,mat('#ffe9c9',.5,.3),bev=.03,seg=128)
    [torus((0,0,.065),r,w,mat(c,.35,.5)) for r,w,c in((2.0,.035,'#ff6fb8'),(1.0,.035,'#19c3d9'))]; cyl((0,0,.062),.42,.02,mat('#ff6fb8',.4),bev=0); flat(star(5,.34,.15),.03,mat('#fff6e0',.4),(0,0,.09),rot=(-90,0,0)); torus((0,0,.06),3.02,.13,stripes('#ff4f6d','#fffaf0',24,'ang')); [ball((3.1*math.cos(a),3.1*math.sin(a),-.16),.1,glowm(['#fff2a8','#8ffbff'][i%2],1.6)) for i,a in enumerate([k*math.pi/18 for k in range(36)])]
# ---- Shh! It's Asleep
def beast(mood):
    f=mat('#22bdb2',.75,.1,noise=.5,nscale=6,col2='#17a39f'); f2=mat('#6fe0d3',.75,.1,noise=.4,nscale=6); t=mat('#ffd9a0',.7,.1,noise=.3,nscale=5); st_=mat('#0d6f7c',.7,.1); h_=mat('#fff0c8',.35,.5)
    ball((1.5,.9,1.25),(2.5,1.7,1.75),f); fluff((1.5,.9,1.25),1.0,f,190,(.30,.40),3,(2.5,1.7,1.75)); [ball((1.0+i*.75,-.55+.18*i,2.0+.26*math.sin(i*1.5)),(.16,.42,.55),st_,rot=(20,12*i-8,0)) for i in range(4)]
    tube([(3.6,.6,.7),(4.6,.1,.45),(4.5,-.9,.4),(3.3,-1.35,.38)],.42,f,[1,1,.85,.5]); ball((3.1,-1.4,.42),(.5,.42,.42),st_)
    ball((-1.0,-.75,1.2),(1.5,1.2,1.2),f); fluff((-1.0,-.75,1.2),1.0,f,120,(.26,.36),5,(1.5,1.2,1.2),keep=lambda v:v[1]>-.45 or v[2]>.75); ball((-1.05,-1.45,.72),(1.05,.7,.55),t)
    for s in(-1,1): lathe(smoothprof([(.3,0),(.26,.35),(.13,.75),(0,1.0)]),h_,(-1.0+s*.85,-.55,2.05),24,(0,s*24,0)); ball((-1.0+s*1.5,-.5,1.75),(.42,.2,.36),f2,rot=(0,s*-30,0)); ball((-1.05+s*.95,-1.95,.24),(.55,.5,.26),f2); [ball((-1.05+s*.95+(i-1)*.3,-2.36,.17),(.13,.14,.13),h_) for i in range(3)]; ball((-1.05+s*.2,-2.1,.98),(.09,.06,.07),mat('#7a4a2a',.5))
    ball((-1.05,-2.05,1.04),(.36,.2,.2),mat('#ff7fb0',.25,.7)); [ball((-1.05+s*.17,-2.23,1.05),(.07,.05,.06),mat('#5b1030',.5)) for s in(-1,1)]
    e=(-1.0,-1.62,1.75); r=.66
    if mood=='sleep':
        ball(e,(r*1.03,r*.55,r*.92),f2); tube([(e[0]+r*.92*q,e[1]-r*.54*math.sqrt(max(0,1-q*q*.8))-.02,e[2]-.14-.2*(1-q*q)) for q in[i/8-1 for i in range(17)]],.06,mat(INK_,.4)); [tube([(e[0]+q*.42,e[1]-.36,e[2]-.3+.1*abs(q)),(e[0]+q*.56,e[1]-.42,e[2]-.5+.12*abs(q))],.04,mat(INK_,.4)) for q in(-1,0,1)]
    else:
        ball(e,(r,r*.6,r*.95),mat('#fffdf0' if mood=='half' else '#fff2b0',.12,.9,emit=0 if mood=='half' else .35)); ball((e[0]-.05,e[1]-.29,e[2]-(.12 if mood=='half' else .02)),(.33,.13,.36) if mood=='half' else (.27,.15,.3),mat('#ff9a1f' if mood=='half' else '#ff2f2f',.2,.8,emit=.1)); ball((e[0]-.05,e[1]-.39,e[2]-(.12 if mood=='half' else .02)),(.17,.07,.2) if mood=='half' else (.09,.06,.24),mat(INK_,.1,1)); ball((e[0]-.16,e[1]-.44,e[2]+.08),.06,mat('#ffffff',.1,emit=1))
        if mood=='half': o=lid(e,r,.95,f2,.05,0); o.scale=(1.0,1.02,1.0)
        else: tube([(e[0]-.82,e[1]-.2,e[2]+.66),(e[0],e[1]-.42,e[2]+.30),(e[0]+.82,e[1]-.2,e[2]+.66)],.15,st_,[.6,1,.6])
    if mood=='glare': k=mat('#5e0d1c',.5); ball((-1.05,-2.0,.62),(.62,.2,.26),k); [lathe([(.1,0),(0,-.26)],mat('#fffdf2',.15,.8),(-1.05+x,-2.18,.82),16) for x in(-.4,-.14,.14,.4)]
    else: tube([(-1.5,-2.0,.62),(-1.3,-2.12,.54),(-1.05,-2.14,.6),(-.8,-2.12,.54),(-.6,-2.0,.62)],.045,mat(INK_,.4)); [lathe([(.1,0),(0,.24)],mat('#fffdf2',.15,.8),(-1.05+x,-2.12,.52),16) for x in(-.36,.36)]
def _sleep(): beast('glare')
for n_ in('sleep','half','glare'): state('beast_'+n_,_sleep,1000,9,-10)(lambda m=n_:beast(m))
@prop(420,14,-22)
def hoard():
    w=mat('#b5532a',.45,.4,noise=.2,nscale=5); k=gold(); box((0,0,.45),(2.0,1.2,.9),w,bev=.08); [box((x,0,.45),(.16,1.26,.96),k,bev=.04) for x in(-.85,.85)]; box((0,-.62,.72),(.4,.12,.4),k,bev=.05); ball((0,-.7,.72),(.09,.05,.12),mat(INK_,.5))
    o=cyl((0,.75,1.35),.62,2.0,w,rot=(0,90,0)); o.scale=(1,.55,1); [torus((x,.75,1.35),.6,.08,k,rot=(0,90,0)).__setattr__('scale',(1,.6,1)) for x in(-.85,.85)]; q=random.Random(4)
    for i in range(60): o=cyl((q.uniform(-.85,.85),q.uniform(-.45,.45),.9+q.uniform(0,.3)),.17,.05,mat('#ffcf2e',.1,1,.4,emit=.1),bev=.01,seg=24); o.rotation_euler=(q.uniform(-.7,.7),q.uniform(-.7,.7),0)
    for x,y,z,c in((-.5,-.2,1.32,'#ff4f9f'),(.35,.0,1.38,'#36d6ff'),(.0,-.35,1.26,'#4fe08a')): cyl((x,y,z),.02,.26,mat(c,.04,1,emit=.15),r2=.22,bev=0,seg=6); cyl((x,y,z+.18),.22,.1,mat(c,.04,1,emit=.15),r2=.13,bev=0,seg=6)
    at_=star(5,.42,.19); flat(at_,.16,mat('#ffc21f',.12,1,.3,emit=.2),(-.05,.15,1.62),bev=.06)
# ---- Crumbling Moon: one round slice of moon, in a middle and six wedges. Every picture is framed as the whole one is.
RO,RI,TH_=3.0,1.12,1.0
def edge_(a,r,seed=0): return r*(1+.035*math.sin(a*5+seed)+.025*math.sin(a*11+2*seed))
def outline(i):
    gap=.05; jag=lambda t,s: .09*math.sin(t*9+s*2.1)+.05*math.sin(t*23+s)
    if i==0: return [(edge_(a,RI-gap,1)*math.cos(a),edge_(a,RI-gap,1)*math.sin(a)) for a in[k*2*math.pi/90 for k in range(90)]]
    a0=(i-1)*math.pi/3+math.pi/6; a1=a0+math.pi/3; o=[]
    for k in range(40): t=k/39; r=RI+gap+(RO-RI-gap)*t; a=a0+jag(t,i)*.5/r+gap/r; o.append((r*math.cos(a),r*math.sin(a)))
    for k in range(1,46): a=a0+gap/RO+(a1-a0-2*gap/RO)*k/46; r=edge_(a,RO); o.append((r*math.cos(a),r*math.sin(a)))
    j=(i%6)+1
    for k in range(40): t=1-k/39; r=RI+gap+(RO-RI-gap)*t; a=a1+jag(t,j)*.5/r-gap/r; o.append((r*math.cos(a),r*math.sin(a)))
    for k in range(1,24): a=a1-gap/RI-(a1-a0-2*gap/RI)*k/24; r=edge_(a,RI+gap,1); o.append((r*math.cos(a),r*math.sin(a)))
    return o
CRAT=[(0,.25,.3,.26),(0,-.45,-.35,.17)]+[(w,R_*math.cos(math.radians(60*w+d)),R_*math.sin(math.radians(60*w+d)),r) for w in range(1,7) for R_,d,r in((2.05,[9,-8][w%2],[.36,.29,.33][w%3]),([2.5,1.6][w%2],[-15,15][w%2],.15))]
def wedge(i):
    q=random.Random(i*7+3); P_=outline(i); n=len(P_); cx=sum(p[0] for p in P_)/n; cy=sum(p[1] for p in P_)/n; vs=[];fs=[]; rings=[(.965,.0),(.99,-.03),(1.0,-.09),(.995,-.3),(.93,-.55),(.80,-.8),(.55,-1.02),(.25,-1.15)]; ph=q.uniform(0,6)
    for k,(s,z) in enumerate(rings):
        for m_,(x,y) in enumerate(P_): b=1+(0 if k<3 else .06*math.sin(m_*.37+ph+k)+.05*math.sin(m_*.83+k*2)); vs.append((cx+(x-cx)*s*b,cy+(y-cy)*s*b,z*TH_+(0 if k<3 else .06*math.sin(m_*.5+k+ph))))
    for k in range(len(rings)-1):
        for m_ in range(n): a,b=k*n+m_,k*n+(m_+1)%n; fs.append((a,a+n,b+n,b))
    top=list(range(n)); bot=[(len(rings)-1)*n+m_ for m_ in range(n)][::-1]
    side=mat('#e79a3c',.75,.1,noise=.9,nscale=2.6,col2='#c9742a'); face=mat('#ffe58a',.6,.25,noise=.25,nscale=2.4,col2='#ffd763')
    me=bpy.data.meshes.new('w'); me.from_pydata(vs,[],fs+[bot,top]); me.update(); o=bpy.data.objects.new('w',me); S.collection.objects.link(o); me.materials.append(side); me.materials.append(face)
    for f_ in me.polygons: f_.use_smooth=len(f_.vertices)==4; f_.material_index=1 if f_.index==len(me.polygons)-1 or f_.index<n*2 else 0
    for w,x,y,r in CRAT:
        if w==i: c=torus((x,y,.0),r,r*.2,mat('#fff0ae',.6,.2)); c.scale=(1,1,.55); cyl((x,y,.006),r*.93,.02,mat('#e0a83c',.8),bev=0)
def whole(): [wedge(i) for i in range(7)]
D['moon_all']=(whole,1100,40,0,None)
for n_ in range(7): state(f'moon_{n_}',whole,1100,40)(lambda i=n_:wedge(i))
# ---- the monster's den
def cave():
    w=mat('#5a3aa8',.85,.1,noise=.9,nscale=.9,col2='#46298c'); box((0,9,5),(30,.4,24),mat('#3a2180',.9,.05,noise=.9,nscale=.6,col2='#2c1766'),bev=0); box((0,2,-.5),(30,22,1),mat('#8468cf',.85,.1,noise=.3,nscale=.8,col2='#6f52bd'),bev=0); q=random.Random(8)
    for s in(-1,1):
        for i in range(9): ball((s*(5.2+q.uniform(-.5,1.2)),2+i*.7,q.uniform(-.2,8.5)),(q.uniform(1.1,1.9),1.3,q.uniform(1.0,1.9)),w,seg=24)
    for i in range(15): x=-7+i; l=q.uniform(.8,2.6); lathe(smoothprof([(.62,0),(.42,-l*.35),(.17,-l*.8),(0,-l)]),w,(x+q.uniform(-.3,.3),5+q.uniform(-1.5,2),10.3),20)
    for x,y,s,c in((-3.9,5.2,1.25,'#ff6fd0'),(3.7,5.6,1.45,'#4fe8ff'),(-.9,7.6,.9,'#8dff9a'),(1.7,7.8,.8,'#ff6fd0'),(-3.4,-.6,.55,'#4fe8ff'),(3.5,-.9,.6,'#8dff9a')): [cyl((x+.36*s*i,y+.12*abs(i),(.75-.18*abs(i))*s),.2*s,(1.5-.4*abs(i))*s,mat(c,.06,1,emit=.9),r2=.03,bev=0,seg=6,rot=(0,i*17,0)) for i in(-2,-1,0,1,2)]
    for x,y,s,c in((-2.3,6.6,.62,'#ff5fa8'),(2.7,3.9,.4,'#ffb52e'),(-3.1,2.7,.42,'#19c3d9')): at(lambda c=c:shroomtree(c),(x,y,0),s)
    [ball((q.uniform(-4.5,4.5),8.6,q.uniform(3,9.5)),.05,glowm('#fff2a8',3)) for i in range(26)]; pcam((0,-9,4.6),(0,6,3.1),30)
gprops.SC['cave']=cave
if __name__=='__main__': main('xt-')
