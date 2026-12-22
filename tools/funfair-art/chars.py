from lib import *
INK='#1b1330'
WHT=lambda: mat('#ffffff',.18,.6)
def surfs(pts):
    """Depth of the front of the body at many (x,z) points, measured before anything new is added."""
    dg=bpy.context.evaluated_depsgraph_get(); dg.update(); out=[]
    for x,z in pts:
        h,l,*_=S.ray_cast(dg,Vector((x,-8,z)),Vector((0,1,0))); out.append(l.y if h else None)
    good=[y for y in out if y is not None] or [-.5]; m=max(good); return [m if y is None else y for y in out]
def surf(x,z,back=False):
    dg=bpy.context.evaluated_depsgraph_get(); dg.update()
    y=-8 if not back else 8
    hit,loc,nor,*_=S.ray_cast(dg,Vector((x,y,z)),Vector((0,1 if not back else -1,0)))
    return (loc,nor) if hit else (Vector((x,-.5,z)),Vector((0,-1,0)))
class Skin:
    """Shapes laid on the body so that they follow its curve, like paint or an inlay, instead of floating in front."""
    def __init__(s,cx,z,w,h):
        s.n=24; s.cx,s.z,s.w,s.h=cx,z,w,h; pts=[(cx+(i/s.n*2-1)*w,z+(j/s.n*2-1)*h) for j in range(s.n+1) for i in range(s.n+1)]; s.y=surfs(pts)
    def at(s,x,z):
        u=max(0,min(s.n-1e-6,((x-s.cx)/s.w+1)/2*s.n)); v=max(0,min(s.n-1e-6,((z-s.z)/s.h+1)/2*s.n)); i,j=int(u),int(v); u-=i; v-=j; q=lambda a,b:s.y[b*(s.n+1)+a]
        return (q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v
    def fill(s,x0,x1,top,bot,m,off,puff=0,n=30,k=10):
        vs=[];fs=[]
        for i in range(n+1):
            x=x0+(x1-x0)*i/n; a,b=top(x),bot(x); b=min(a,b); e=math.sqrt(max(0,1-(i/n*2-1)**2))
            for j in range(k+1): t=j/k; z=a+(b-a)*t; vs.append((x,s.at(x,z)-off-puff*e*math.sqrt(max(0,1-t*t)),z))
        for i in range(n):
            for j in range(k): p=i*(k+1)+j; fs.append((p,p+1,p+k+2,p+k+1))
        me=bpy.data.meshes.new('k'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('k',me); S.collection.objects.link(o); return fin(o,m)
    def line(s,pts,r,m,off=.0,taper=0):
        P=[(x,s.at(x,z)-off,z) for x,z in pts]; o=curve(P,r,m); n=len(P)
        if taper:
            for i in range(n): o.data.splines[0].points[i].radius=1-taper*abs(i/(n-1)*2-1)**2.5
        e=r*(1-taper)
        for q in (P[0],P[-1]): ball(q,e,m,seg=16)
        return o
def lid(p,r,tall,m,h,ang):
    """An eyelid: the top of a slightly bigger ball, from height h (1 top, -1 bottom) upwards, tilted."""
    vs=[];fs=[];n=40;k=16; t1=math.acos(max(-1,min(1,h))); R=r*1.09
    for j in range(k+1):
        t=t1*j/k
        for i in range(n): a=2*math.pi*i/n; vs.append((math.sin(t)*math.cos(a)*R,math.sin(t)*math.sin(a)*r*.62*1.13,math.cos(t)*R*tall))
    for j in range(k):
        for i in range(n): fs.append((j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n))
    me=bpy.data.meshes.new('lid'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('lid',me); S.collection.objects.link(o); o.location=p; o.rotation_euler=(0,math.radians(ang),0); fin(o,m)
    x=o.modifiers.new('t','SOLIDIFY'); x.thickness=.018; x.offset=1; return o
def eyes(cx,z,r=.2,mood='idle',gap=.24,look=(0,0),tall=1.25,brow=None,skin=None):
    for sx in (-1,1):
        x0=cx+sx*gap
        if brow:
            c,ang,th=brow; a={'sad':-20,'happy':-4}.get(mood,ang); zz=z+r*tall+(.12 if mood=='happy' else .07); b=Skin(x0,zz,r*1.5,r); d=math.tan(math.radians(a))
            b.line([(x0+u*r*1.05,zz+sx*u*r*1.05*d+.03*(1-u*u)) for u in [i/8-1 for i in range(17)]],th,mat(c,.7,0),th*.45,.45)
        if mood=='happy':
            w=r*.95; k=Skin(x0,z,w*1.2,r*1.3); k.line([(x0+u*w,z-.05+r*1.05*math.sqrt(max(0,1-abs(u)**2.3))) for u in [math.sin((i/14-1)*math.pi/2) for i in range(29)]],.042,mat(INK,.3),.014,.35); continue
        p,n=surf(x0,z); c=(p.x,p.y+.03,z)
        ball(c,(r,r*.62,r*tall),WHT())
        if mood=='blink':
            ball(c,(r*1.09,r*.70,r*tall*1.09),skin or WHT()); k=Skin(x0,z,r*1.1,r*tall); k.line([(x0+u*r*.86,z-r*.2-r*.32*(1-u*u)) for u in [i/8-1 for i in range(17)]],.03,mat(INK,.35),.006,.35); continue
        pr=r*.56; lx,lz=look; 
        if mood=='sad': lz-=.35
        px=p.x-sx*r*.16+lx*r*.4; pz=z+lz*r*.5; py=p.y+.03-r*.62*.80
        ball((px,py,pz),(pr,pr*.45,pr*1.22),mat(INK,.12,.9)); ball((px-pr*.3,py-pr*.40,pz+pr*.55),(pr*.3,pr*.15,pr*.34),mat('#ffffff',.1,0,emit=1))
        if mood=='sad' and skin: lid(c,r,tall,skin,.42,sx*20)
def mouth(cx,z,w=.22,mood='idle',fangs=False,teeth=True):
    """A closed smile or frown, or an open grin whose teeth and tongue sit inside the lips."""
    m=mat(INK,.35); k=Skin(cx,z-.06*(mood=='happy'),w*1.25,w*1.5)
    tooth=mat('#fffdf6',.22,.6)
    if mood=='happy':
        z0=z+w*.42; h=w*1.28; W=w*1.02; u=lambda x:max(-1,min(1,(x-cx)/W))
        top=lambda x:z0+w*.16*u(x)**2; bot=lambda x:top(x)-h*(max(0,1-abs(u(x))**2.4))**.55*(1-.0*u(x))
        k.fill(cx-W,cx+W,top,bot,mat('#5e0d1c',.5,.1),.010,n=40)
        tw=W*.62; k.fill(cx-tw,cx+tw,lambda x:bot(x)+(h*.42)*math.sqrt(max(0,1-((x-cx)/tw)**2)),bot,mat('#ff6f7d',.4,.3),.016,.02)
        if teeth or fangs:
            ln=h*.23; W2=W*.93
            def tb(x):
                a=abs(x-cx)/W; e=ln*(max(0,1-(abs(x-cx)/W2)**8))**.5
                if fangs: e=ln*.62*(1 if a<.9 else 0)+h*.42*max(0,1-abs(a-.52)/.19)**.75
                return max(bot(x)+.004,top(x)-e)
            k.fill(cx-W2,cx+W2,top,tb,tooth,.024,.012,n=64)
        ring=[(cx+W*math.sin(t),0) for t in [(-1+i/20)*math.pi/2 for i in range(41)]]; pts=[(x,top(x)) for x,_ in ring]+[(x,bot(x)) for x,_ in reversed(ring)][1:]
        c=curve([(x,k.at(x,q)-.014,q) for x,q in pts],.021,m); c.data.splines[0].use_cyclic_u=True
    else:
        q=1 if mood!='sad' else -1; f=lambda x:z+q*(((x-cx)/w/.8)**2*.42-.2)*w
        if fangs:
            for sx in(-1,1):
                c0=cx+sx*w*.40; fw=.062; ln=.175; tp=lambda x:f(x)+.012
                k.fill(c0-fw,c0+fw,tp,lambda x:tp(x)-ln*max(0,1-(abs(x-c0)/fw)**1.7)**.8,tooth,.006,.034,n=24,k=12)
        k.line([(cx+(i/10-1)*w*.8,f(cx+(i/10-1)*w*.8)) for i in range(21)],.034,m,.01,.3)
def curve(pts,r,m):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=6
    s=c.splines.new('POLY'); s.points.add(len(pts)-1)
    for i,p in enumerate(pts): s.points[i].co=(*p,1)
    s.use_smooth=True; o=bpy.data.objects.new('t',c); S.collection.objects.link(o); c.materials.append(m); return o
def cheeks(gap,z,c='#ff8fa0',r=.11):
    for sx in (-1,1):
        p,n=surf(sx*gap,z); q=n.to_track_quat('Y','Z').to_euler(); o=ball(p,(r,.02,r*.75),mat(c,.6,0)); o.rotation_euler=q
LEGS=[]; PH=None
def foot(i):
    """Where a foot is in the walk: (forward, up, toe tilt). Standing still when PH is None."""
    if PH is None: return 0,0,0
    a=PH+i*math.pi; up=max(0,-math.sin(a)); return -.30*math.cos(a),.20*up,28*math.cos(a+.6)*(1 if up>0 or math.cos(a)>.5 else .25)
class leg:
    def __enter__(s): s.b=snap()
    def __exit__(s,*a): LEGS.extend(o for o in bpy.data.objects if o not in s.b)
def arm(sx,sh,hand,m,r=.075,hm=None,hr=.15,cuff=True):
    mid=[(sh[i]+hand[i])/2 for i in range(3)]; mid[0]+=sx*.1; mid[2]-=.06
    tube([sh,mid,hand],r,m); ball(sh,r*1.02,m,seg=24); g=hm or m; ball(hand,(hr,hr*.92,hr),g)
    v=(Vector(hand)-Vector(mid)).normalized(); t=Vector((-sx,-.25,0)); t=(t-v*t.dot(v)).normalized(); q=Vector(hand)+t*hr*.82+v*hr*.05; o=ball(q,(hr*.36,hr*.36,hr*.56),g,seg=24); o.rotation_euler=(t*.75+v*.65).to_track_quat('Z','Y').to_euler()
    if hm and cuff: c=torus(Vector(hand)-v*hr*.86,r*1.18,r*.46,hm); c.rotation_euler=v.to_track_quat('Z','Y').to_euler()
def legs(m,shoe,gap=.24,top=.5,r=.08,lift=(0,0),fr=(.19,.27,.14)):
    with leg():
        for i,sx in enumerate((-1,1)):
            y,z,a=foot(i); x=sx*gap*1.12; tube([(sx*gap,0,top),(sx*gap*1.08,y*.45-(.10 if z else 0),top/2+z*.6+.05),(x,y,.13+z)],r,m)
            b=snap(); ball((0,-.09,.125),fr,shoe); ball((0,-.09,.055),(fr[0]*1.05,fr[1]*1.05,.055),mat('#ffffff',.5)); torus((0,0,.215),r*1.25,r*.5,shoe); g=grp(b,(x,y,z)); g.rotation_euler=(math.radians(a),0,0)
# hand positions by pose, relative to shoulder height
def hands(pose,wx,z):
    return {'idle':((-wx-.24,-.15,z-.36),(wx+.24,-.15,z-.36)),
            'happy':((-wx-.3,-.1,z+.62),(wx+.3,-.1,z+.62)),
            'sad':((-wx-.1,-.2,z-.55),(wx+.1,-.2,z-.55)),
            'go':((-wx-.38,-.1,z+.2),(wx-.05,-.62,z+.02)),
            'back':((-wx-.42,-.1,z+.34),(wx+.42,-.1,z+.34)),
            'fly':((-wx-.05,-.1,z+.75),(wx+.05,-.1,z+.75)),
            'pull':((-wx-.35,-.35,z+.02),(-wx-.75,-.4,z-.02)),
            'pole':((-wx-.32,-.42,z-.12),(wx+.32,-.42,z-.12)),
            'walk':((-wx-.2,-.02+.36*math.cos(PH or 0),z-.30+.10*abs(math.cos(PH or 0))),(wx+.2,-.02-.36*math.cos(PH or 0),z-.30+.10*abs(math.cos(PH or 0)))),
            'bw':((-wx-.2,-.02+.36*math.cos(PH or 0),z-.30+.10*abs(math.cos(PH or 0))),(wx+.2,-.02-.36*math.cos(PH or 0),z-.30+.10*abs(math.cos(PH or 0)))),
            'cheer':((-wx-.32-.10*math.sin(PH or 0),-.12,z+.50+.20*math.cos(PH or 0)),(wx+.32-.10*math.sin(PH or 0),-.12,z+.50-.20*math.cos(PH or 0))),
            'blink':((-wx-.24,-.15,z-.36),(wx+.24,-.15,z-.36))}[pose]
FACE={'idle':'idle','happy':'happy','sad':'sad','go':'happy','back':'idle','fly':'happy','pull':'sad','pole':'idle','walk':'idle','bw':'idle','cheer':'happy','blink':'blink'}
def duck(p):
    y=mat('#ffc81f',.3,.5); o=mat('#ff7a1a',.35,.5); f=FACE[p]
    lathe(smoothprof([(0,.38),(.42,.42),(.66,.66),(.7,.92),(.56,1.16),(.4,1.3),(.3,1.4)]),y); ball((0,-.02,1.68),(.56,.54,.52),y)
    ball((0,.62,.86),(.22,.3,.16),y,rot=(35,0,0)); 
    for i in(-1,0,1): ball((i*.1,.02,2.22-abs(i)*.05),(.06,.08,.17),y,rot=(0,i*28,0))
    ball((0,-.42,.78),(.42,.32,.36),mat('#fff0b8',.4,.3))
    eyes(0,1.8,.17,f,.22,skin=y)
    bz=1.54
    if f=='happy': ball((0,-.62,bz+.06),(.25,.26,.07),o,rot=(-14,0,0)); ball((0,-.55,bz-.13),(.2,.22,.055),o,rot=(20,0,0)); ball((0,-.48,bz-.03),(.19,.17,.11),mat('#5e0d1c',.5)); ball((0,-.6,bz-.09),(.12,.13,.035),mat('#ff6f7d',.4),rot=(16,0,0))

    else: ball((0,-.62,bz+.03),(.26,.27,.075),o,rot=(8 if f=='sad' else -4,0,0)); ball((0,-.58,bz-.06),(.2,.21,.05),o)
    # sailor scarf
    torus((0,-.02,1.3),.4,.085,mat('#e8322e',.5)); 
    for s in(-1,1): ball((s*.1,-.5,1.18),(.08,.05,.16),mat('#e8322e',.5),rot=(0,s*-22,0))
    torus((0,.0,2.36),.13,.035,mat('#c9d2e2',.15,.5,1),rot=(90,0,0))
    for sx,h in zip((-1,1),hands(p,.58,1.12)):
        tube([(sx*.56,0,1.1),((sx*.56+h[0])/2+sx*.08,-.05,(1.1+h[2])/2),h],.12,y,[1.05,1.45,1.15]); ball((sx*.56,0,1.1),.126,y); ball(h,.138,y)
    with leg():
        for i,sx in enumerate((-1,1)):
            yy,z,a=foot(i); tube([(sx*.24,0,.5),(sx*.25,yy*.45-(.08 if z else 0),.3+z*.6),(sx*.27,yy,.08+z)],.06,o); b=snap()
            ball((0,-.10,.055),(.15,.2,.055),o)
            for d in(-1,0,1): ball((d*.11,-.25,.05),(.075,.13,.05),o,rot=(0,0,d*-16))
            g=grp(b,(sx*.28,yy,z)); g.rotation_euler=(math.radians(a),0,0)
def coconut(p):
    m=mat('#7a4522',.7,.05,noise=.9,nscale=26,col2='#5b3015'); f=FACE[p]; lm=mat('#8b5a33',.6,.1)
    ball((0,0,1.18),(.8,.76,.8),m)
    rnd=random.Random(4)
    for i in range(46):
        a=rnd.uniform(0,6.28); r=rnd.uniform(.02,.34); x,y=r*math.cos(a),r*math.sin(a)
        tube([(x,y,1.92),(x*1.7,y*1.7-.03,2.14+rnd.uniform(0,.12)),(x*2.6+rnd.uniform(-.1,.1),y*2.4,2.2+rnd.uniform(-.05,.2))],.03,mat('#c98d4b',.8,0),[1.2,1,.2])
    fp=mat('#f3d3a4',.5,.15); ball((0,-.36,1.1),(.6,.46,.5),fp)
    mouth(0,.9,.2,'sad' if f in('idle','blink') else f); eyes(0,1.26,.17,f,.2,brow=('#3a1d0c',22,.07),skin=fp)
    for sx,h in zip((-1,1),hands(p,.72,1.1)): arm(sx,(sx*.7,0,1.12),h,lm,.085)
    legs(lm,mat('#2f9e4f',.4,.4),top=.6)
def floss(p):
    k=mat('#ff8fc7',.85,0,sss=.25,noise=.8,nscale=9); f=FACE[p]
    fluff((0,0,1.35),.68,k,150,(.22,.32),2,(1.12,.98,1.05),keep=lambda v:not(v.y<-.3 and (v.x/.70)**2+((v.z+.05)/.60)**2<1)); fluff((.06,0,2.12),.3,k,30,(.3,.5),3); ball((.2,-.02,2.44),(.13,.12,.16),k,rot=(0,25,0))
    sk=mat('#ffb8dc',.6,.05,sss=.2); ball((0,-.30,1.29),(.60,.46,.50),sk)
    eyes(0,1.42,.19,f,.22,skin=sk); mouth(0,1.06,.2,f,fangs=True)
    cheeks(.40,1.17,'#ff7fb8',.075)
    st=mat('#fff6e6',.5)
    for sx,h in zip((-1,1),hands(p,.74,1.2)): arm(sx,(sx*.7,0,1.2),h,st,.06,mat('#59c8f5',.4,.4))
    legs(st,mat('#59c8f5',.4,.5),top=.75,r=.06)
def toffee(p):
    r=mat('#d3131f',.08,1); f=FACE[p]
    lathe(smoothprof([(0,.5),(.3,.42),(.62,.58),(.84,1.0),(.8,1.42),(.55,1.72),(.22,1.74),(0,1.62)]),r,sub=1)
    t=mat('#e8941c',.1,1); P=smoothprof([(0,.5),(.3,.42),(.62,.58),(.84,1.0),(.8,1.42)],16); vs=[];fs=[];n=144;kk=26
    for i in range(n):
        a=2*math.pi*i/n; lim=.80+.10*math.sin(a*6+.6)*(.7+.3*math.sin(a*2.3))+.02*math.sin(a*11)
        L=[q for q in P if q[1]<=lim or q[0]<.3]; e=len(L)-1
        for j in range(kk):
            u=j/(kk-1)*e; q=int(min(e-1,u)); u-=q; r0=L[q][0]*(1-u)+L[q+1][0]*u; z0=L[q][1]*(1-u)+L[q+1][1]*u; th=.05*math.sqrt(max(0,1-(max(0,j/(kk-1)-.8)/.2)**2))-.004*(j==kk-1); vs.append(((r0+th)*math.cos(a),(r0+th)*math.sin(a),z0-.03*(1-j/(kk-1))))
    for i in range(n):
        for j in range(kk-1): fs.append((i*kk+j,((i+1)%n)*kk+j,((i+1)%n)*kk+j+1,i*kk+j+1))
    me=bpy.data.meshes.new('cml'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('cml',me); S.collection.objects.link(o); fin(o,t,True,1)
    tube([(0,0,1.6),(.02,0,2.0),(.1,0,2.42)],.075,mat('#e9c590',.6,.1)); ball((.24,-.02,2.0),(.24,.06,.12),mat('#4db648',.35,.4),rot=(0,-28,0))
    eyes(0,1.28,.19,f,.24,skin=r); mouth(0,.92,.2,f)
    if f!='happy':
        for sx in(-1,1):
            zt={'sad':1.42,'blink':1.22}.get(f,1.49); dr=-1 if f=='blink' else 1; q,_=surf(sx*.24,1.5)
            for d in(-1,0,1): x0=sx*.24+d*.085+sx*.05; tube([(x0,q.y-.10,zt-(.035*abs(d+.3) if dr>0 else 0)),(x0+d*.02+sx*.035,q.y-.17,zt+dr*.06),(x0+d*.035+sx*.075,q.y-.19,zt+dr*.12)],.022,mat(INK,.4),[1.1,.9,.35])
    lm=mat('#e9c590',.6,.1)
    for sx,h in zip((-1,1),hands(p,.76,1.15)): arm(sx,(sx*.78,0,1.12),h,lm,.065,mat('#ffffff',.45,.3))
    legs(lm,mat('#ffc42e',.35,.5),top=.55,r=.065)
def teddy(p):
    b=mat('#c07a3a',.9,0,noise=.7,nscale=40,col2='#b26c2f'); c=mat('#f1cf9b',.85,0,noise=.4,nscale=40); f=FACE[p]
    ball((0,0,.92),(.58,.5,.6),b); ball((0,-.24,.88),(.42,.34,.42),c); ball((0,-.02,1.72),(.62,.54,.54),b)
    for sx in(-1,1): ball((sx*.48,.02,2.13),(.22,.14,.22),b); ball((sx*.48,-.09,2.13),(.13,.08,.13),c)
    ball((0,-.46,1.58),(.28,.2,.21),c); ball((0,-.66,1.69),(.1,.07,.075),mat(INK,.15,.9))
    eyes(0,1.84,.14,f,.25,skin=b); mouth(0,1.485,.13,f,teeth=False)
    # patch and bow tie
    X,Z=.27,.76; k=Skin(X,Z,.2,.2); k.fill(X-.13,X+.13,lambda x:Z+.12+(x-X)*.12,lambda x:Z-.12+(x-X)*.12,mat('#4a7de0',.85,0,noise=.4,nscale=60),.012,.012)
    for a in range(12):
        t=a/12*4; e=int(t); u=(t-e)*2-.75; c0=[(u,1),(1,-u),(-u,-1),(-1,u)][e]; nx,nz=[(0,1),(1,0),(0,-1),(-1,0)][e]; x,z=X+c0[0]*.13,Z+c0[1]*.12+c0[0]*.0156; k.line([(x-nx*.028,z-nz*.028),(x+nx*.028,z+nz*.028)],.011,mat('#fff6e0',.6),.024)
    bw=mat('#7b3ff2',.45,.3)
    for sx in(-1,1): ball((sx*.17,-.5,1.26),(.17,.07,.12),bw,rot=(0,sx*12,0))
    ball((0,-.54,1.26),.075,bw)
    for sx,h in zip((-1,1),hands(p,.5,1.12)): tube([(sx*.46,0,1.14),((sx*.46+h[0])/2+sx*.1,h[1]/2,(1.14+h[2])/2),h],.17,b); ball((sx*.46,0,1.14),.172,b); ball(h,.19,b); ball((h[0],h[1]-.13,h[2]),(.11,.08,.11),c)
    with leg():
        for i,sx in enumerate((-1,1)):
            y,z,a=foot(i); ball((sx*.3,-.05+y*.45,.34+z*.4),(.22,.24,.3),b,rot=(y*-50,0,0)); q=snap(); ball((0,-.13,.15),(.22,.28,.16),b); ball((0,-.37,.18),(.14,.06,.12),c); g=grp(q,(sx*.32,-.05+y,z)); g.rotation_euler=(math.radians(a),0,0)
def rat(p):
    g=mat('#8f94a8',.8,.05,noise=.3,nscale=30); k=mat('#ffb0b8',.5,.2); f=FACE[p]
    ball((0,0,.88),(.52,.46,.56),g); ball((0,-.22,.82),(.36,.3,.4),mat('#d9dce6',.8,0)); ball((0,0,1.6),(.5,.46,.44),g); ball((0,-.42,1.48),(.27,.34,.2),mat('#c3c7d4',.8,0)); ball((0,-.78,1.55),.1,mat('#ff6f86',.25,.7))
    for sx in(-1,1):
        ball((sx*.5,.04,1.98),(.33,.09,.33),g,rot=(0,0,sx*-14)); ball((sx*.49,-.04,1.98),(.24,.06,.24),k,rot=(0,0,sx*-14))
        for d in(-1,0,1): tube([(sx*.14,-.7,1.46+d*.03),(sx*.36,-.72,1.48+d*.09),(sx*.56,-.64,1.46+d*.15)],.011,mat('#3a3a4a',.5))
    eyes(0,1.72,.155,f,.19,skin=g); mz=1.40
    if f=='happy': ball((0,-.60,mz-.10),(.15,.10,.13),mat('#5e0d1c',.5)); ball((0,-.66,mz-.17),(.09,.06,.05),mat('#ff6f7d',.4))
    k2=Skin(0,mz,.3,.14); q=-1 if f=='sad' else 1; yy=k2.at(0,mz)
    for sx in(-1,1): box((sx*.044,yy-.012,mz-.075),(.084,.045,.15),mat('#fffdf6',.22,.6),bev=.022)
    k2.line([(u*.2,mz+q*(.05*u*u*1.2-.02)+.012*abs(u)) for u in [i/10-1 for i in range(21)]],.026,mat(INK,.35),.02,.4)
    # flat cap
    cp=mat('#3f6b52',.85,0,noise=.5,nscale=60); ball((0,-.02,2.02),(.44,.46,.16),cp,rot=(10,0,0)); ball((0,-.42,1.98),(.3,.2,.05),cp,rot=(14,0,0)); ball((0,-.02,2.18),.05,cp)
    tube([(0,.4,.5),(.5,.6,.3),(.95,.4,.5),(1.0,.2,.95),(.85,.2,1.2)],.055,k,[1.4,1.2,1,.7,.3])
    for sx,h in zip((-1,1),hands(p,.42,1.05)): arm(sx,(sx*.42,0,1.08),h,g,.09,k,.13,cuff=False)
    with leg():
        for i,sx in enumerate((-1,1)):
            y,z,a=foot(i); ball((sx*.28,y*.45,.36+z*.4),(.2,.22,.26),g,rot=(y*-50,0,0)); tube([(sx*.28,y*.45,.34+z*.4),(sx*.3,y,.10+z)],.10,g); q=snap(); ball((0,-.18,.08),(.15,.3,.08),k); gg=grp(q,(sx*.3,y,z)); gg.rotation_euler=(math.radians(a),0,0)
def whippy(p):
    f=FACE[p]; w=mat('#fff4dc',.4,.35,sss=.2); c=mat('#e0a04e',.6,.15)
    lathe([(0,.36),(.24,.38),(.5,1.02),(.54,1.06),(.54,1.2),(.6,1.22),(.6,1.3),(0,1.3)],c)
    for i in range(12):
        a=i*math.pi/6
        for d in(1,-1): tube([( (.24+.27*t)*1.0*math.cos(a+d*t*.9), (.24+.27*t)*math.sin(a+d*t*.9), .4+.62*t) for t in(0,.25,.5,.75,1)],.014,mat('#b9762b',.6))
    pts=[];R=[]
    for i in range(64):
        t=i/63; a=t*4*2*math.pi; r=.5*(1-t)**.8*min(1,.55+t*5); pts.append((r*math.cos(a),r*math.sin(a),1.36+t*1.05)); R.append((1.0-.62*t)*min(1,.35+t*9))
    tube(pts,.24,w,R); ball((0,0,1.66),(.56,.54,.42),w); ball((0,0,1.4),(.62,.6,.2),w)
    box((.36,.12,2.18),(.17,.17,.72),mat('#6a3a1c',.75,0,noise=1,nscale=14),rot=(6,24,10),bev=.04)
    for i in range(16):
        a=i*2.4; z=1.5+.05*(i%9); r=.6-.02*i; 
        if math.sin(a)>-.35: continue
        #sprinkles kept off the face
    for x,z,cc in((-.44,1.98,'#ff4f8b'),(.1,2.16,'#33b7f0'),(-.12,2.3,'#ffc42e'),(.5,1.5,'#4db648'),(-.56,1.52,'#ffc42e')): q,_=surf(x,z); tube([(x-.05,q.y,z-.03),(x+.05,q.y,z+.03)],.025,mat(cc,.3,.5))
    ball((0,-.26,1.60),(.47,.36,.33),w); eyes(0,1.72,.18,f,.22,skin=w); mouth(0,1.44,.16,f); cheeks(.36,1.50,'#ffab8a',.07)
    lm=mat('#c98a3c',.6,.1)
    for sx,h in zip((-1,1),hands(p,.5,1.12)): arm(sx,(sx*.5,0,1.14),h,lm,.065,mat('#ff5c8d',.45,.3))
    legs(lm,mat('#ff5c8d',.35,.5),top=.5,r=.065,gap=.17)
def balloon(p):
    b=mat('#2f8df5',.08,1,sss=.15); f=FACE[p]
    def s(a,c,r,kn=True):
        A,C=Vector(a),Vector(c); d=(C-A); o=ball((A+C)/2,(r,r,d.length/2),b); o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    s((0,0,.72),(0,0,1.42),.3) ; ball((0,-.02,1.76),(.46,.44,.42),b); s((0,-.3,1.6),(0,-.86,1.56),.2); ball((0,-.87,1.625),(.085,.07,.065),mat('#1b3e99',.2,.9))
    for sx in(-1,1): s((sx*.24,.02,2.02),(sx*.52,.04,2.66),.17); 
    s((0,.3,.86),(0,.72,1.34),.11); ball((0,.76,1.42),.1,b)
    eyes(0,1.88,.16,f,.2,skin=b); q=Skin(0,1.52,.2,.12)
    if f=='happy': mouth(0,1.475,.115,f,teeth=False)
    else: e=-1 if f=='sad' else 1; q.line([(u*.115,1.485+e*(.045*u*u-.02)) for u in [i/8-1 for i in range(17)]],.022,mat(INK,.35),.008,.3)
    torus((0,0,1.33),.2,.065,mat('#ffc42e',.3,.6))
    for sx,h in zip((-1,1),hands(p,.34,1.1)):
        s((sx*.24,0,1.12),h,.13); ball(h,.145,b); ball((sx*.24,0,1.12),.07,b)
    with leg():
        for i,sx in enumerate((-1,1)): y,z,a=foot(i); s((sx*.16,0,.8),(sx*.3,y-.02,.16+z),.17); ball((sx*.32,y-.1,.12+z),(.17,.23,.12),b,rot=(a,0,0))
CH={'duck':duck,'coconut':coconut,'floss':floss,'toffee':toffee,'teddy':teddy,'rat':rat,'whippy':whippy,'balloon':balloon}
# How each pose moves: number of drawings in the loop, and which way we see them from.
LOOPS={'walk':8,'bw':6,'pole':6,'cheer':6}; AZ={'back':180,'bw':180,'pull':-24,'go':-14,'walk':-42}
def build(name,pose,frame=0):
    global PH; LEGS.clear(); n=LOOPS.get(pose); PH=2*math.pi*frame/n if n else None
    if pose=='cheer': ph=PH; hold=globals()['foot']; globals()['foot']=lambda i:(0,0,0); CH[name](pose); globals()['foot']=hold
    else: CH[name](pose)
    if n:
        # the body rolls over the standing foot, turns with the stride and rises as the legs pass
        c,sn=math.cos(PH),math.sin(PH); k={'walk':1,'bw':1,'pole':.5,'cheer':.8}[pose]
        M=Matrix.Translation((0,0,.045*k*(abs(sn)-.4)))@Matrix.Translation((0,0,.4))@Matrix.Rotation(math.radians(6*k*(sn if pose!='cheer' else c)),4,'Y')@Matrix.Rotation(math.radians(9*k*c*(pose!='cheer')),4,'Z')@Matrix.Rotation(math.radians(5*(pose in('walk','bw'))),4,'X')@Matrix.Translation((0,0,-.4))
        bpy.context.view_layer.update()
        for o in bpy.data.objects:
            if o.parent is None and o not in LEGS: o.matrix_world=M@o.matrix_world
if __name__=='__main__':
    names=sys.argv[1].split(',') if len(sys.argv)>1 and sys.argv[1]!='all' else list(CH); poses=(sys.argv[2] if len(sys.argv)>2 else 'idle').split(',')
    px=int(os.environ.get('PX','300')); only=os.environ.get('FR')
    for n in names:
        for p in poses:
            for fr in ([int(q) for q in only.split(',')] if only and p in LOOPS else range(LOOPS.get(p,1))):
                f=f'c-{n}-{p}'+(f'-{fr}' if p in LOOPS else '')
                if os.environ.get('SKIP') and os.path.exists(f'{OUT}/{f}.png') and os.path.getmtime(f'{OUT}/{f}.png')>os.path.getmtime(__file__): continue
                reset(); setup(int(os.environ.get('SM','32'))); build(n,p,fr); b0=snap(); lights()
                if AZ.get(p)==180: grp(b0,rot=(0,0,180))   # seen from behind, so lit from behind
                cam((-.1 if p=='pull' else 0,0,1.36 if AZ.get(p,0)!=180 else 1.3),3.2,18 if AZ.get(p)==180 else 9,AZ.get(p,0))
                render(f'c-{n}-{p}'+(f'-{fr}' if p in LOOPS else ''),px)
