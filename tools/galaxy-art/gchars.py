"""The eight space characters, built from the same parts as the funfair cast (../funfair-art/chars.py), so every pose and walk works.
  OUT=out PX=700 SM=48 python gchars.py all idle,happy"""
import os,sys
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../funfair-art'))
import chars
from chars import *
def helmet(z,r,ring,rz):
    """A clear bubble helmet: a thin shell that only shows where it catches the light, and its collar."""
    m=bpy.data.materials.new('glass'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*rgb('#dff4ff'),1); b.inputs['Roughness'].default_value=.04; b.inputs['Coat Weight'].default_value=1
    lw=nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.22; mp=nt.nodes.new('ShaderNodeMapRange'); mp.inputs[3].default_value=.07; mp.inputs[4].default_value=.8
    nt.links.new(lw.outputs['Facing'],mp.inputs[0]); nt.links.new(mp.outputs[0],b.inputs['Alpha'])
    o=ball((0,-.02,z),r,m,seg=64); o.visible_shadow=False; torus((0,-.02,rz),r*.80,.075,ring)
    s=ball((-r*.52,-r*.66,z+r*.48),(r*.05,r*.03,r*.17),mat('#ffffff',.2,0,emit=1.5),rot=(0,38,0)); s.visible_shadow=False
def alien(p):
    g=mat('#7ee03a',.35,.5,sss=.15); d=mat('#4fb524',.4,.4); f=FACE[p]
    lathe(smoothprof([(0,.42),(.34,.44),(.5,.64),(.46,.92),(.32,1.12),(.26,1.2)]),g); ball((0,-.2,.76),(.31,.3,.3),mat('#d4f7a0',.45,.3))
    ball((0,0,1.66),(.74,.6,.56),g)
    for s in(-1,1):
        tube([(s*.3,0,2.08),(s*.42,-.02,2.36),(s*.56,-.06,2.54)],.045,d); ball((s*.58,-.07,2.6),.125,mat('#ff5fb8',.2,.8,emit=.25))
        ball((s*.76,.04,1.66),(.2,.08,.13),g,rot=(0,s*-22,0)); ball((s*.79,-.02,1.67),(.12,.04,.07),d,rot=(0,s*-22,0))
    eyes(0,1.74,.225,f,.27,tall=1.3,skin=g); mouth(0,1.3,.19,f); cheeks(.5,1.42,'#4fb524',.07)
    bl=mat('#7b3ff2',.4,.5); torus((0,0,.6),.47,.07,bl); ball((0,-.5,.6),(.12,.06,.12),mat('#ffc42e',.2,.8,.4))
    for sx,h in zip((-1,1),hands(p,.44,1.02)): arm(sx,(sx*.38,0,1.0),h,g,.075,None,.14)
    legs(g,bl,top=.55,gap=.2)
def spaceman(p):
    w=mat('#f4f6fb',.5,.3); o=mat('#ff7a1a',.4,.5); gr=mat('#8b93ab',.4,.4); f=FACE[p]
    ball((0,0,.92),(.56,.47,.52),w); ball((0,.42,1.05),(.42,.26,.48),gr); torus((0,0,.66),.5,.06,o)
    for s in(-1,1): cyl((s*.3,.52,1.1),.13,.7,mat('#c9d2e2',.3,.5),bev=.05)
    ball((0,0,1.74),(.68,.6,.6),w); torus((0,0,1.26),.38,.085,o)
    # the open visor: a rim round a face
    sk=mat('#f0b98d',.55,.15,sss=.15); ball((0,-.24,1.72),(.53,.44,.44),sk); r=torus((0,-.40,1.72),.51,.07,o,(90,0,0)); r.scale=(1,.84,1)
    ball((0,-.38,2.03),(.30,.2,.11),mat('#6b3a1e',.8,.1)); ball((.12,-.52,2.02),(.16,.1,.09),mat('#6b3a1e',.8,.1),rot=(0,20,0))
    eyes(0,1.78,.145,f,.19,skin=sk); mouth(0,1.50,.13,f); ball((0,-.70,1.65),(.075,.07,.06),mat('#e59f74',.5,.2))
    for s in(-1,1): cyl((s*.7,0,1.74),.17,.12,o,(0,90,0),bev=.04)
    tube([(.62,.05,2.1),(.7,.05,2.42)],.025,gr); ball((.7,.05,2.46),.07,mat('#ff3b57',.2,.8,emit=.5))
    k=Skin(0,.98,.3,.2); k.fill(-.2,.2,lambda x:1.1,lambda x:.86,gr,.02,.02); q=k.at(0,.98)-.07
    for x,c in((-.11,'#ff3b57'),(0,'#ffc42e'),(.11,'#41c95a')): ball((x,q,.98),.042,mat(c,.2,.8,emit=.4),seg=16)
    for sx,h in zip((-1,1),hands(p,.52,1.14)): tube([(sx*.46,0,1.12),((sx*.46+h[0])/2+sx*.1,h[1]/2,(1.12+h[2])/2),h],.15,w); ball((sx*.46,0,1.12),.155,w); arm(sx,(sx*.5,0,1.1),h,w,.12,o,.16)
    legs(w,o,top=.62,r=.15,gap=.22,fr=(.21,.28,.16))
def robot(p):
    t=mat('#22c3c9',.28,.7,.15); dk=mat('#16707e',.35,.5,.2); cu=mat('#ff8a3c',.25,.6,.4); st=mat('#c9d2e2',.2,.5,.8); f=FACE[p]
    box((0,0,.92),(.92,.66,.74),t,bev=.13); box((0,-.32,.92),(.62,.06,.44),mat('#fff1c9',.5,.3),bev=.04)
    q=[(-.18+.0*i,0) for i in range(1)]; cyl((-.13,-.37,.96),.13,.05,mat('#ffffff',.3,.6),(90,0,0)); tube([(-.13,-.41,.96),(-.06,-.41,1.04)],.017,mat('#ff3b57',.3))
    for i,c in enumerate(('#ff3b57','#ffc42e','#41c95a')): ball((.13,-.36,1.06-.11*i),.042,mat(c,.2,.8,emit=.4),seg=16)
    curve([(.14*math.cos(i*.42),.14*math.sin(i*.42),1.26+.0042*i) for i in range(76)],.032,st)
    b=snap(); box((0,0,0),(1.18,.82,.8),t,bev=.17); 
    for s in(-1,1): cyl((s*.63,0,0),.17,.14,cu,(0,90,0),bev=.04); cyl((s*.72,0,0),.08,.1,st,(0,90,0),bev=.02)
    tube([(.12,0,.38),(.12,0,.56),(.26,0,.68),(.14,0,.80)],.03,st); ball((.14,0,.86),.1,mat('#ff5fb8',.2,.8,emit=.4))
    for x,z in((-.5,.3),(.5,.3),(-.5,-.3),(.5,-.3)): ball((x,-.39,z),.035,st,seg=12)
    grp(b,(0,0,1.95),(0,-5,0)); bpy.context.view_layer.update()
    # one eye is bigger than the other
    for s,r in((-1,.225),(1,.155)):
        z=1.99+s*.02; n0=surf(s*.27,z)[0]; cyl((s*.27,n0.y,z),r*1.34,.1,cu,(90,0,0),bev=.03)
        if f in('happy','blink'): cyl((s*.27,n0.y-.04,z),r*1.1,.06,mat('#133b46',.3,.6),(90,0,0),bev=.01); y=n0.y-.085; k=1 if f=='happy' else -.5; curve([(s*.27+u*r*.7,y,z-.05*k+k*r*.75*(1-u*u)) for u in[i/8-1 for i in range(17)]],.035,mat('#aef6ff',.2,.5,emit=1))
        else: cyl((s*.27,n0.y-.03,z),r*1.12,.08,WHT(),(90,0,0),bev=.03); lz=-.3*r if f=='sad' else 0; ball((s*.27-s*.03,n0.y-.08,z+lz),(r*.55,.03,r*.62),mat(INK,.12,.9)); ball((s*.27-s*.03-r*.16,n0.y-.105,z+lz+r*.25),r*.15,mat('#ffffff',.1,0,emit=1),seg=16)
    y=surf(0,1.68)[0].y; s=-1 if f=='sad' else 1; h=.17 if f=='happy' else .1; box((0,y,1.68),(.52,.05,h+.06),dk,bev=.03); box((0,y-.02,1.68),(.45,.04,h),mat('#fffdf6',.3,.5),bev=.02)
    for i in(-2,-1,0,1,2): box((i*.085,y-.042,1.68),(.018,.01,h),dk,bev=0)
    box((0,y-.042,1.68),(.45,.01,.016),dk,bev=0)
    for sx,h_ in zip((-1,1),hands(p,.52,1.12)):
        m=[(.5*sx+h_[0])/2+sx*.1,h_[1]/2,(1.1+h_[2])/2-.06]; tube([(sx*.46,0,1.1),m,h_],.075,st); [torus(Vector((sx*.46,0,1.1)).lerp(Vector(m),k)+Vector((sx*.02,0,-.01)),.075,.028,dk,(0,60*sx,0)) for k in(.35,.7)]; ball((sx*.48,0,1.1),.13,cu); ball(h_,.15,cu); v=(Vector(h_)-Vector(m)).normalized()
    legs(st,cu,top=.6,gap=.22,r=.075)
def moon(p):
    c=mat('#ffe27a',.55,.25,sss=.15); h=mat('#eeb83a',.6,.15); f=FACE[p]; ball((0,0,1.32),(.86,.8,.86),c)
    # cheese holes, pressed in: a darker dish with a soft lip
    for x,z,r in((-.56,1.72,.15),(.60,1.62,.12),(.30,2.0,.13),(-.16,2.02,.075),(-.66,1.18,.085),(.63,.98,.14),(-.42,.72,.12),(.12,.60,.08),(-.74,1.44,.05)):
        q,n=surf(x,z); o=ball(q+n*-.004,(r,r,.03),h,seg=32); o.rotation_euler=n.to_track_quat('Z','Y').to_euler(); t=torus(q,r,.028,c); t.rotation_euler=n.to_track_quat('Z','Y').to_euler()
    eyes(0,1.44,.2,f,.25,skin=c); mouth(0,1.06,.21,f); cheeks(.49,1.18,'#ffab4a',.085)
    # a wizardy nightcap with stars on (no white fur: it must not look like a Santa hat)
    cp=mat('#6a35e8',.75,.05,noise=.3,nscale=40); go=mat('#ffc42e',.25,.7,.3); tube([(-.05,.05,2.06),(.06,.05,2.42),(.30,.02,2.74),(.62,-.04,2.74),(.80,-.08,2.5)],.3,cp,[1.4,1.02,.66,.4,.16]); torus((-.05,.04,2.09),.41,.075,cp,(0,-5,0))
    flat(star(5,.15,.07),.06,go,(.81,-.08,2.36),(0,12,0))
    for x,z,r in((-.16,2.36,.085),(.13,2.52,.07),(.36,2.72,.06)): q,n=surf(x,z); flat(star(5,r,r*.48),.02,go,(q.x,q.y-.012,q.z),(-18,18,0),.008)
    lm=mat('#ffd34d',.55,.2)
    for sx,q in zip((-1,1),hands(p,.80,1.2)): arm(sx,(sx*.8,0,1.2),q,lm,.075,mat('#ffffff',.45,.3))
    legs(lm,mat('#4a5be0',.35,.5),top=.6)
def star5(p):
    y=mat('#ff9d1c',.25,.6,sss=.1); f=FACE[p]
    # a plump star: five fat lobes melted together
    mb=bpy.data.metaballs.new('mb'); mb.resolution=mb.render_resolution=.045; mb.threshold=.12; o=bpy.data.objects.new('mb',mb); S.collection.objects.link(o); o.location=(0,0,1.4)
    def el(x,z,r): e=mb.elements.new(); e.co=(x,0,z); e.radius=r; e.stiffness=2
    el(0,0,.80)
    for i in range(5):
        a=math.pi/2+i*2*math.pi/5
        for k in range(1,6): t=k/5; el(math.cos(a)*t*.84,math.sin(a)*t*.84,.66-.36*t)
    mb.materials.append(y); bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); o=bpy.data.objects.new('st',me); S.collection.objects.link(o); o.location=(0,0,1.4); o.scale=(1,.72,1)
    if not me.materials: me.materials.append(y)
    for q in me.polygons: q.use_smooth=True
    ff='sad' if f=='idle' else f
    eyes(0,1.46,.175,f,.215,brow=('#7a3206',24,.075),skin=y); mouth(0,1.12,.17,ff)
    for s in(-1,1): ball((s*.62,-.2,1.42),(.075,.03,.055),mat('#ff5a3c',.6,0))
    for sx,h in zip((-1,1),hands(p,.66,1.1)): arm(sx,(sx*.52,0,1.16),h,y,.07,mat('#fff3d6',.45,.3),.14)
    legs(y,mat('#e8322e',.35,.5),top=.75,gap=.3,r=.075)
def cow(p):
    w=mat('#fbf7ff',.6,.15); v=mat('#7a4bd6',.6,.15); k=mat('#ffb3c7',.5,.3,sss=.2); f=FACE[p]
    ball((0,0,.86),(.54,.48,.54),w); ball((0,-.2,.66),(.32,.32,.26),k)
    for s in(-1,1): ball((s*.1,-.50,.58),(.045,.06,.045),mat('#ff8fae',.5,.3))
    def patch(X,Z,a,b,sk): sk.fill(X-a,X+a,lambda x:Z+b*(1+.25*math.sin((x-X)/a*4))*max(0,1-abs((x-X)/a)**2.6)**.5,lambda x:Z-b*(1+.25*math.cos((x-X)/a*5))*max(0,1-abs((x-X)/a)**2.6)**.5,v,.01,.01)
    patch(-.30,1.04,.15,.15,Skin(-.30,1.04,.2,.25)); patch(.38,.92,.12,.17,Skin(.38,.92,.16,.25))
    ball((0,0,1.70),(.47,.42,.44),w); patch(.21,1.84,.19,.2,Skin(.21,1.84,.22,.26)); ball((0,-.30,1.49),(.36,.26,.22),k)
    for s in(-1,1):
        ball((s*.13,-.545,1.54),(.045,.03,.055),mat('#c9557a',.6)); ball((s*.55,.02,1.76),(.19,.07,.11),w if s<0 else v,rot=(0,s*16,0)); ball((s*.55,-.035,1.75),(.12,.04,.065),k,rot=(0,s*16,0))
        tube([(s*.23,0,2.03),(s*.32,0,2.17),(s*.27,-.02,2.29)],.075,mat('#ffe7a8',.35,.5),[1.1,.8,.3])
    ball((0,-.10,2.10),(.15,.13,.12),v)
    eyes(0,1.82,.135,f,.17,skin=w); 
    if f=='happy': mouth(0,1.40,.12,f,teeth=False)
    else: q=Skin(0,1.41,.25,.1); e=-1 if f=='sad' else 1; q.line([(u*.15,1.40+e*(.05*u*u-.02)) for u in[i/8-1 for i in range(17)]],.024,mat(INK,.35),.008,.3)
    helmet(1.76,.80,mat('#ffc42e',.25,.6,.3),1.22)
    tube([(.1,.42,.7),(.5,.6,.6),(.82,.5,.8),(.88,.42,1.06)],.04,w); ball((.89,.42,1.12),(.09,.09,.13),v)
    for sx,h in zip((-1,1),hands(p,.5,1.0)): tube([(sx*.42,0,1.02),((sx*.42+h[0])/2+sx*.1,h[1]/2,(1.02+h[2])/2),h],.12,w); ball((sx*.42,0,1.02),.125,w); ball(h,(.15,.15,.15),v)
    legs(w,v,top=.5,r=.125,gap=.22,fr=(.18,.22,.16))
def rocket(p):
    w=mat('#f6f8ff',.2,.8); r=mat('#ff2f4d',.15,.9); b=mat('#2f7df5',.2,.8); f=FACE[p]; st=mat('#c9d2e2',.2,.5,.8)
    P=smoothprof([(.36,.56),(.52,.74),(.62,1.1),(.60,1.5),(.47,1.94),(.27,2.32),(.06,2.62),(0,2.66)]); lathe([(0,.56),*P],w)
    cut=1.98; T=[(q[0]+.018,q[1]) for q in P if q[1]>=cut]; lathe([(T[0][0]-.05,T[0][1]-.01),*T],r); torus((0,0,cut),T[0][0]-.0,.035,mat('#ffc42e',.2,.7,.4)); ball((0,0,2.70),.075,mat('#ffc42e',.2,.7,.4))
    lathe([(.30,.42),(.42,.40),(.40,.58),(.30,.6)],st); lo=[(q[0]+.014,q[1]) for q in P if .74<=q[1]<=.90]; lathe(lo,r)
    for a in(0,180): e=flat([(.50,1.12),(.70,1.02),(.92,.70),(.96,.40),(.72,.50),(.44,.62)],.09,b,(0,.12,0),(0,0,a),.035)
    flat([(.40,1.1),(.62,1.0),(.84,.68),(.86,.42),(.66,.5),(.36,.62)],.09,b,(0,0,0),(0,0,90),.035)
    fp=mat('#cfeaff',.35,.5); y=surf(0,1.42)[0].y; ball((0,y+.28,1.42),(.46,.35,.42),fp); eyes(0,1.52,.155,f,.19,skin=fp); mouth(0,1.23,.14,f)
    k=Skin(0,1.42,.5,.5); k.line([(.43*math.sin(i*math.pi/24),1.42+.40*math.cos(i*math.pi/24)) for i in range(49)],.05,mat('#ffc42e',.2,.7,.4),0)
    for sx,h in zip((-1,1),hands(p,.56,1.14)): arm(sx,(sx*.56,0,1.18),h,st,.06,r,.15)
    legs(st,r,top=.55,gap=.2,r=.065)
def blob(p):
    g=mat('#c04bf0',.12,1,sss=.5); f=FACE[p]; d=mat('#ff8df0',.2,.9,sss=.3)
    n=96; pr=smoothprof([(0,.10),(.62,.08),(.86,.24),(.80,.62),(.70,1.05),(.62,1.5),(.42,1.86),(.16,2.02),(0,2.04)]); vs=[];fs=[]; m=len(pr)
    for i in range(n):
        a=2*math.pi*i/n
        for r,z in pr: k=1+.10*max(0,1-z/.7)*math.sin(a*7+.5); vs.append((r*k*math.cos(a),r*k*math.sin(a)*.86,z))
    for i in range(n):
        for j in range(m-1): fs.append((i*m+j,((i+1)%n)*m+j,((i+1)%n)*m+j+1,i*m+j+1))
    me=bpy.data.meshes.new('bl'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('bl',me); S.collection.objects.link(o); fin(o,g,True,1)
    for x,z,r in((-.52,.62,.09),(.50,.52,.12),(.58,.95,.07),(-.46,1.0,.055),(.14,.36,.07),(-.2,.42,.05)): q,nn=surf(x,z); s=ball(q,(r,r,.03),d,seg=24); s.rotation_euler=nn.to_track_quat('Z','Y').to_euler()
    for x,h,t in((-.22,2.3,-.36),(.04,2.46,.06),(.27,2.28,.42)): tube([(x*.7,0,1.86),(x,0,(1.86+h)/2+.06),(t,-.02,h)],.055,g,[1.3,1,.8]); ball((t,-.02,h+.05),.105,d)
    # one enormous eye
    R=.36; z=1.36; q=surf(0,z)[0]
    if f=='happy': k=Skin(0,z,.45,.45); k.line([(u*.33,z-.12+.32*math.sqrt(max(0,1-abs(u)**2.3))) for u in[math.sin((i/14-1)*math.pi/2) for i in range(29)]],.055,mat(INK,.3),.014,.35)
    else:
        c=(0,q.y+.07,z); ball(c,(R,R*.6,R*1.05),WHT() if f!='blink' else g); lz=-.10 if f=='sad' else 0
        if f=='blink': k=Skin(0,z,.4,.4); k.line([(u*.3,z-.08-.1*(1-u*u)) for u in[i/8-1 for i in range(17)]],.04,mat(INK,.35),.006,.35)
        else: ball((0,q.y+.07-R*.50,z+lz),(R*.60,R*.16,R*.64),mat('#19b7c4',.15,.8)); ball((0,q.y+.07-R*.60,z+lz),(R*.36,R*.12,R*.42),mat(INK,.12,.9)); ball((-R*.18,q.y+.07-R*.72,z+lz+R*.24),(R*.15,R*.05,R*.17),mat('#ffffff',.1,0,emit=1)); lid(c,R,1.05,g,.62 if f=='idle' else .35,0)
    mouth(0,.80,.24,f,fangs=False)
    for sx,h in zip((-1,1),hands(p,.66,1.06)): tube([(sx*.64,0,1.0),((sx*.64+h[0])/2+sx*.1,h[1]/2,(1.0+h[2])/2-.04),h],.10,g,[1.3,1,1]); ball(h,.155,g)
G={'alien':alien,'spaceman':spaceman,'robot':robot,'moon':moon,'star':star5,'cow':cow,'rocket':rocket,'blob':blob}
NAMES=dict(alien='Zog',spaceman='Major Wobble',robot='Bolts',moon='Brie',star='Twinkle',cow='Moona',rocket='Whoosh',blob='Gloop')
CH.clear(); CH.update(G)
if __name__=='__main__':
    names=list(G) if sys.argv[1]=='all' else sys.argv[1].split(','); px=int(os.environ.get('PX','300'))
    for n in names:
        for p in sys.argv[2].split(','):
            for fr in range(LOOPS.get(p,1)):
                f=f'c-{n}-{p}'+(f'-{fr}' if p in LOOPS else ''); reset(); setup(int(os.environ.get('SM','32'))); build(n,p,fr); b0=snap(); lights()
                if AZ.get(p)==180: grp(b0,rot=(0,0,180))
                cam((0,0,1.36 if AZ.get(p,0)!=180 else 1.3),3.2,18 if AZ.get(p)==180 else 9,AZ.get(p,0)); render(f,px)
