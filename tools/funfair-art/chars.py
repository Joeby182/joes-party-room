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
def fibres(paths,r,m):
    """Many hair-thin strands as one object: spun sugar, coconut husk."""
    c=bpy.data.curves.new('fi','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=1
    for P in paths:
        s=c.splines.new('POLY'); s.points.add(len(P)-1)
        for i,p in enumerate(P): s.points[i].co=(*p,1); s.points[i].radius=.25+.75*math.sin(math.pi*(i+.5)/len(P))
        s.use_smooth=True
    o=bpy.data.objects.new('fi',c); S.collection.objects.link(o); c.materials.append(m); return o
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
    """A coconut split open at the front: hairy shell, a thick rim, and the face in the white flesh."""
    m=mat('#6e3d1d',.8,.03,noise=.9,nscale=26,col2='#4f2911'); f=FACE[p]; lm=mat('#8b5a33',.6,.1); C=Vector((0,0,1.18)); R=.82
    ball(C,(R,R*.95,R),m); rnd=random.Random(4); H=[[],[]]
    for i in range(1500):
        z=rnd.uniform(-.95,.98); a=rnd.uniform(0,6.283); q=math.sqrt(1-z*z); v=Vector((q*math.cos(a),q*math.sin(a),z))
        if v.y<-.45: continue
        t=(Vector((0,0,1))-v*v.z)*rnd.choice((1,1,1,-1))+Vector((rnd.uniform(-.5,.5),rnd.uniform(-.5,.5),0)); t=(t-v*t.dot(v)).normalized(); L=rnd.uniform(.12,.3); up=rnd.uniform(.0,.10)
        H[i%2].append([C+Vector((w.x*R,w.y*R*.95,w.z*R))*(1.004+up*k*k) for k in(0,.33,.66,1) for w in[(v+t*L*k).normalized()]])
    fibres(H[0],.011,mat('#b57a40',.85,0)); fibres(H[1],.011,mat('#8a5629',.85,0))
    # the split: a jagged shell edge, then flesh
    n=120; jag=lambda a:.665+.012*math.sin(a*7+1)+.008*math.sin(a*13); fl=mat('#fffaf0',.45,.3,sss=.12)
    ball((0,-.36,1.16),(.665,.45,.655),fl); E=[]
    for i in range(n): a=2*math.pi*i/n; r=jag(a); x,z=r*math.cos(a),r*math.sin(a); E.append((x,-.95*math.sqrt(max(.01,R*R-x*x-z*z))-.02,1.17+z))
    e=curve(E,.058,mat('#5a2d12',.7,.05,noise=.25,nscale=30)); e.data.splines[0].use_cyclic_u=True
    T=[[(x,y,1.90),(x*1.7,y*1.7,2.14+rnd.uniform(0,.16)),(x*2.7+rnd.uniform(-.12,.12),y*2.4,2.16+rnd.uniform(-.05,.24))] for i in range(46) for a in[rnd.uniform(0,6.28)] for r in[rnd.uniform(.02,.30)] for x,y in[(r*math.cos(a),r*math.sin(a))]]
    for t in T: tube(t,.028,mat('#c98d4b',.8,0),[1.2,1,.2])
    eyes(0,1.25,.18,f,.22,brow=('#4a2510',20,.055),skin=fl); mouth(0,.90,.21,'sad' if f in('idle','blink') else f)
    for sx,h in zip((-1,1),hands(p,.74,1.1)): arm(sx,(sx*.74,0,1.12),h,lm,.085)
    legs(lm,mat('#2f9e4f',.4,.4),top=.6)
def floss(p):
    """Candyfloss: a big soft cloud of spun sugar wound round a striped paper cone."""
    f=FACE[p]; rnd=random.Random(7); C=Vector((0,0,1.66)); FZ=1.42
    # the cloud: a ball of overlapping puffs; ray lengths from the middle give its outline
    PF=[(Vector((0,0,1.62)),.70),(Vector((.10,0,2.24)),.36),(Vector((.02,.0,2.50)),.20)]
    for z,r,q,n,o in((1.16,.52,.30,7,.2),(1.48,.70,.33,8,.55),(1.84,.62,.33,8,.1),(2.14,.38,.30,6,.4)): PF+=[(Vector((r*math.cos(a),r*.90*math.sin(a),z+.05*math.sin(i*2.1+z))),q*(1+.12*math.sin(i*3.7+z*5))) for i in range(n) for a in[o+i*2*math.pi/n]]
    def rad(v):
        b=0
        for c,r in PF:
            d=c-C; k=d.dot(v); e=r*r-(d.length_squared-k*k)
            if e>0: b=max(b,k+math.sqrt(e))
        return b
    NA,NZ=128,80; tab=[[rad(Vector((math.sin(t)*math.cos(a),math.sin(t)*math.sin(a),math.cos(t)))) for t in[math.pi*j/NZ for j in range(NZ+1)]] for a in[2*math.pi*i/NA for i in range(NA)]]
    for _ in range(3): tab=[[(tab[i][j]*2+tab[i-1][j]+tab[(i+1)%NA][j]+tab[i][max(0,j-1)]+tab[i][min(NZ,j+1)])/6 for j in range(NZ+1)] for i in range(NA)]
    def pt(a,t,o):
        u=(a/(2*math.pi)*NA)%NA; w=max(0,min(NZ-1e-6,t/math.pi*NZ)); i,j=int(u)%NA,int(w); u-=int(u); w-=j; g=tab[(i+1)%NA]; r=(tab[i][j]*(1-u)+g[j]*u)*(1-w)+(tab[i][j+1]*(1-u)+g[j+1]*u)*w+o
        return C+Vector((math.sin(t)*math.cos(a),math.sin(t)*math.sin(a),math.cos(t)))*r
    face=lambda q,g=1:q.y<0 and (q.x/(.53*g))**2+((q.z-FZ)/(.39*g))**2<1
    vs=[]; 
    for i in range(NA):
        for j in range(NZ+1): q=pt(2*math.pi*i/NA,math.pi*j/NZ,-.015); vs.append(q if not face(q,1.08) else q.lerp(C,.25))
    me=bpy.data.meshes.new('fl'); me.from_pydata(vs,[],[(i*(NZ+1)+j,i*(NZ+1)+j+1,((i+1)%NA)*(NZ+1)+j+1,((i+1)%NA)*(NZ+1)+j) for i in range(NA) for j in range(NZ)]); o=bpy.data.objects.new('fl',me); S.collection.objects.link(o); fin(o,mat('#ffa6d6',1,0,sss=.4,noise=.3,nscale=14))
    sk=mat('#ffd3ea',.7,.05,sss=.25); ball((0,-.42,FZ),(.60,.50,.45),sk)
    # spun sugar: very fine threads lying round it, and a few flying loose
    B=[[],[],[]]
    for i in range(22000):
        a=rnd.uniform(0,6.283); t=math.acos(rnd.uniform(-.93,.99)); L=rnd.uniform(.15,.6); cl=rnd.uniform(-.35,.35); loose=rnd.random()**5*.10; ph=rnd.uniform(0,6); P=[]
        for j in range(7):
            u=j/6; q=pt(a+L*u/max(.3,math.sin(t)),max(.02,min(3.05,t+cl*u*L+.03*math.sin(ph+u*5))),loose*math.sin(math.pi*u)+.012*math.sin(ph+u*4))
            if face(q): break
            P.append(q)
        if len(P)>3: B[i%3].append(P)
    for q,c in zip(B,('#ff9ed2','#ffaedb','#ffbfe3')): o=fibres(q,.003,mat(c,1,0,sss=.3,emit=.18)); o.visible_shadow=False   # no shadows between threads, or it looks like hair
    eyes(0,1.53,.19,f,.22,skin=sk); mouth(0,1.20,.19,f); cheeks(.42,1.30,'#ff7fb8',.075)
    # the paper cone, with its stripes winding down
    pp=mat('#fffaf0',.55,.15); rd=mat('#ff4f8b',.5,.2); z0,z1,r0,r1=.30,1.02,.15,.44; lathe([(0,z0),(r0,z0),(r1,z1),(r1-.03,z1)],pp)
    for s in range(5):
        vs=[];fs=[];N=30
        for j in range(N+1):
            t=j/N; r=r0+(r1-r0)*t+.006; a=s*2*math.pi/5+t*1.6
            for q in range(7): b=a+q/6*math.pi/5; vs.append((r*math.cos(b),r*math.sin(b),z0+(z1-z0)*t))
        for j in range(N):
            for q in range(6): fs.append((j*7+q,j*7+q+1,(j+1)*7+q+1,(j+1)*7+q))
        me=bpy.data.meshes.new('sp'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('sp',me); S.collection.objects.link(o); fin(o,rd)
    st=mat('#fff6e6',.5)
    for sx,h in zip((-1,1),hands(p,.80,1.2)): arm(sx,(sx*.74,0,1.2),h,st,.06,mat('#59c8f5',.4,.4))
    legs(st,mat('#59c8f5',.4,.5),top=.42,r=.06,gap=.13)
def toffee(p):
    """A shiny red apple on a chunky stick, with golden toffee poured over the top and running down."""
    r=mat('#d3131f',.1,1); f=FACE[p]
    P0=smoothprof([(0,.5),(.3,.42),(.62,.58),(.84,1.0),(.8,1.42),(.55,1.72),(.22,1.74),(0,1.62)],16); lathe(P0,r,sub=1)
    t=mat('#f0a01c',.08,1,sss=.1); P=P0[::-1]; vs=[];fs=[];n=192;kk=40
    # each run of toffee: where it is, how far down it gets, how wide
    D=[(-2.62,.86,.17),(-2.12,1.30,.15),(-1.57,1.44,.16),(-1.02,1.26,.14),(-.50,.78,.18),(.05,1.15,.17),(.62,.80,.19),(1.2,1.1,.16),(1.8,.72,.19),(2.4,1.05,.17),(3.05,1.12,.15)]
    for i in range(n):
        a=2*math.pi*i/n-math.pi; lim=1.56
        for c,z,w in D: d=abs((a-c+math.pi)%(2*math.pi)-math.pi)/w; lim=min(lim,1.56-(1.56-z)*max(0,1-d**2.6)**.5 if d<1 else 1.56)
        e=next(j for j,q in enumerate(P) if q[0]>.6 and q[1]<=lim)
        for j in range(kk):
            u=j/(kk-1)*e; q=int(min(e-1,u)); u-=q; r0=P[q][0]*(1-u)+P[q+1][0]*u; z0=P[q][1]*(1-u)+P[q+1][1]*u; g=max(0,(j/(kk-1)-.8)/.2); th=(.045+.03*(1.56-lim)*(j/(kk-1))**3)*math.sqrt(max(0,1-g*g))-.004*(j==kk-1); k=max(0,min(1,(1.75-z0)/.5))
            vs.append(((r0+th*k)*math.cos(a),(r0+th*k)*math.sin(a),z0+th*(1-k*.8)))
    for i in range(n):
        for j in range(kk-1): fs.append((i*kk+j,i*kk+j+1,((i+1)%n)*kk+j+1,((i+1)%n)*kk+j))
    me=bpy.data.meshes.new('cml'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('cml',me); S.collection.objects.link(o); fin(o,t,True,1)
    tube([(0,0,1.5),(.02,0,2.1),(.05,0,2.66)],.105,mat('#eccb98',.65,.05,noise=.25,nscale=18)); ball((.05,0,2.66),(.105,.105,.05),mat('#eccb98',.65,.05)); torus((0,0,1.70),.13,.06,t)
    eyes(0,1.24,.19,f,.24,skin=r); mouth(0,.88,.2,f)
    lm=mat('#eccb98',.6,.1)
    for sx,h in zip((-1,1),hands(p,.76,1.15)): arm(sx,(sx*.78,0,1.12),h,lm,.065,mat('#ffffff',.45,.3))
    legs(lm,mat('#3fae49',.35,.5),top=.55,r=.065)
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
    """A proper rat, not a mouse: long pointed snout, small ears, big front teeth and a thick bare tail."""
    g=mat('#7d8296',.85,.03,noise=.35,nscale=30); lt=mat('#cfd3df',.8,0); k=mat('#ff9fab',.5,.25); f=FACE[p]
    ball((0,0,.86),(.56,.48,.58),g); ball((0,-.22,.80),(.38,.31,.42),lt); ball((0,.02,1.66),(.47,.45,.42),g)
    ball((0,-.34,1.52),(.33,.40,.25),g,rot=(14,0,0)); ball((0,-.62,1.43),(.21,.36,.155),lt,rot=(16,0,0)); ball((0,-.98,1.42),(.115,.10,.095),mat('#ff5f7a',.22,.7))
    for sx in(-1,1):
        ball((sx*.42,.06,2.00),(.205,.08,.23),g,rot=(0,sx*24,sx*-14)); ball((sx*.415,-.01,2.0),(.135,.05,.155),k,rot=(0,sx*24,sx*-14))
        for d in(-1,0,1): tube([(sx*.12,-.84,1.40+d*.03),(sx*.38,-.86,1.42+d*.09),(sx*.62,-.76,1.38+d*.16)],.012,mat('#2f3040',.5))
    eyes(0,1.80,.15,f,.18,skin=g); y=-.80
    if f=='happy': ball((0,-.66,1.22),(.16,.16,.13),mat('#5e0d1c',.5)); ball((0,-.74,1.16),(.09,.08,.05),mat('#ff6f7d',.4))
    for sx in(-1,1): box((sx*.052,y,1.205),(.098,.05,.21),mat('#fff3c4',.25,.6),bev=.024)
    q=Skin(0,1.30,.22,.09); e=-1 if f=='sad' else 1; q.line([(u*.19,1.305+e*(.06*u*u-.015)) for u in[i/10-1 for i in range(21)]],.024,mat(INK,.35),.012,.4)
    cp=mat('#3f6b52',.85,0,noise=.5,nscale=60); ball((0,.02,2.09),(.40,.42,.15),cp,rot=(6,0,0)); ball((0,-.36,2.07),(.28,.2,.05),cp,rot=(14,0,0)); ball((0,.02,2.24),.05,cp)
    tl=[(0,.4,.42),(.5,.62,.22),(1.02,.45,.34),(1.16,.25,.86),(.92,.2,1.22),(1.10,.2,1.56)]; tube(tl,.085,k,[1.5,1.3,1.05,.8,.55,.2])
    for sx,h in zip((-1,1),hands(p,.42,1.05)): arm(sx,(sx*.42,0,1.08),h,g,.09,k,.13,cuff=False)
    with leg():
        for i,sx in enumerate((-1,1)):
            y,z,a=foot(i); ball((sx*.28,y*.45,.36+z*.4),(.21,.23,.27),g,rot=(y*-50,0,0)); tube([(sx*.28,y*.45,.34+z*.4),(sx*.3,y,.10+z)],.10,g); q=snap(); ball((0,-.12,.07),(.13,.24,.07),k); [ball((d*.09,-.36,.05),(.05,.12,.05),k,rot=(0,0,d*-14)) for d in(-1,0,1)]; gg=grp(q,(sx*.3,y,z)); gg.rotation_euler=(math.radians(a),0,0)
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
REAR=('happy','go','fly','cheer'); UPRIGHT=('back','pull','pole')
def balloon(p):
    """A twisted balloon dog, seen from the side: on all fours to stand and walk, reared up on its back legs to celebrate, and upright when it has to hold something."""
    b=mat('#2f8df5',.07,1,sss=.12); f=FACE[p]
    def s(a,c,r):
        A,C=Vector(a),Vector(c); d=C-A; L=d.length; e=min(r*1.15,L*.48); P=[(r*math.sin(t*math.pi/2)**.85,-L/2+e*(1-math.cos(t*math.pi/2))) for t in[i/9 for i in range(10)]]; o=lathe(P+[(x,-z) for x,z in reversed(P)],b,seg=48); o.location=(A+C)/2; o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return o
    def knot(a,r=.075): ball(a,r,b,seg=24)
    # head: made looking straight ahead, then turned a little towards us
    h=snap(); ball((0,.02,0),(.39,.38,.37),b); bpy.context.view_layer.update(); eyes(0,.13,.155,f,.18,skin=b)
    s((0,-.22,-.10),(0,-.90,-.12),.225); knot((0,-.90,-.12),.075); cyl((0,-1.0,-.12),.05,.11,b,(90,0,0),r2=.10,bev=.01)
    if f=='happy': ball((0,-.52,-.32),(.14,.24,.11),mat('#5e0d1c',.5)); ball((0,-.60,-.37),(.09,.19,.065),mat('#ff6f7d',.4,.3))
    else:
        e=-1 if f=='sad' else 1
        for sx in(-1,1): curve([(sx*.215,-.40-.32*t,-.17-e*.07*math.sin(t*math.pi)) for t in[i/12 for i in range(13)]],.02,mat(INK,.35))
    for sx in(-1,1): s((sx*.10,.14,.26),(sx*.36,.50,.80),.185); knot((sx*.11,.14,.27))
    if p in UPRIGHT:
        grp(h,(0,-.04,1.78),(4,0,-22)); s((0,.02,1.44),(0,0,.62),.27); knot((0,0,1.44),.10); s((0,.22,.72),(0,.62,1.30),.125); knot((0,.64,1.34),.08)
        for sx,q in zip((-1,1),hands(p,.34,1.12)): s((sx*.14,-.02,1.24),q,.145); knot((sx*.15,-.02,1.24))
        with leg():
            for i,sx in enumerate((-1,1)): y,z,a=foot(i); s((sx*.12,0,.70),(sx*.30,y-.04,.02+z),.185)
    elif p in REAR:
        # hips over the back feet, chest up and forward
        grp(h,(0,-.44,1.86),(-6,0,-22)); s((0,-.30,1.24),(0,-.42,1.66),.185); knot((0,-.29,1.26),.10); s((0,-.27,1.28),(0,.34,.66),.25); knot((0,.35,.66),.10); s((0,.40,.70),(0,.90,1.14),.125); knot((0,.93,1.17),.08)
        w=PH or 0
        for sx in(-1,1): k=.16*math.sin(w+(sx>0)*math.pi); s((sx*.13,-.32,1.22),(sx*.32,-1.02,1.26+k+(.12 if p=='fly' else 0)),.165); knot((sx*.12,-.33,1.22))
        with leg():
            for i,sx in enumerate((-1,1)): y,z,a=foot(i); s((sx*.11,.32,.68),(sx*.28,.10+y,.02+z),.185)
    else:
        lo=.10*(f=='sad'); grp(h,(0,-.60,1.72-lo),(10 if lo else 0,0,-24 if p!='bw' else 0)); s((0,-.48,1.02),(0,-.56,1.52),.185); knot((0,-.48,1.0),.10); s((0,-.44,.98),(0,.54,.98),.26); knot((0,.54,1.0),.10)
        s((0,.58,1.04),(0,.84,1.64-lo*2),.125); knot((0,.85,1.68-lo*2),.08)
        with leg():
            for i,(sx,y0) in enumerate(((-1,-.42),(1,-.42),(1,.50),(-1,.50))): y,z,a=foot(i); s((sx*.10,y0,.94),(sx*.25,y0+y*.8,.02+z),.185)
CH={'duck':duck,'coconut':coconut,'floss':floss,'toffee':toffee,'teddy':teddy,'rat':rat,'whippy':whippy,'balloon':balloon}
# How each pose moves: number of drawings in the loop, and which way we see them from.
LOOPS={'walk':8,'bw':6,'pole':6,'cheer':6}; AZ={'back':180,'bw':180,'pull':-24,'go':-14,'walk':-42}
# The balloon dog is long, so it is seen from more of an angle.
TURN={'balloon':{'idle':-44,'blink':-44,'sad':-44,'walk':-58,'bw':168,'happy':-44,'cheer':-44,'fly':-44,'go':-44,'pole':-14,'back':156}}
def view(name,pose): return TURN.get(name,{}).get(pose,AZ.get(pose,0))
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
                az=view(n,p); bk=AZ.get(p)==180
                if bk: grp(b0,rot=(0,0,180))   # seen from behind, so lit from behind
                cam((-.1 if p=='pull' else 0,0,1.36 if not bk else 1.3),3.2,18 if bk else 9,az)
                render(f'c-{n}-{p}'+(f'-{fr}' if p in LOOPS else ''),px)
