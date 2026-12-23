"""The board: its map (games/funfair/board-map.js), its picture (bg-board) and the space pictures (sp-*, booth).
  python board.py map                 write the map only
  Q=.5 SM=8 python board.py picture   a quick look; Q=2 SM=40 for the finished 3200x2000 picture
  python board.py spaces              the seven spaces and the ticket booth
  python board.py life [ride...]      the rides turning (out/life); python board.py movers for the dodgems, ducks and wheel cars
  python lifepack.py                  packs those into art/life-*.webp for board-life.js
Map units: 1600 x 1000, seen from 50 degrees up. 100 units across is 1 unit in the 3D scene."""
import sys,os,math,json,random
HERE=os.path.dirname(os.path.abspath(__file__)); ELEV=50; SE=math.sin(math.radians(ELEV)); CE=math.cos(math.radians(ELEV))
def spline(pts,closed=False,step=40):
    n=len(pts); g=(lambda i:pts[i%n]) if closed else (lambda i:pts[max(0,min(n-1,i))]); out=[]
    for i in range(n if closed else n-1):
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for k in range(step):
            t=k/step; out.append(tuple(.5*((2*b[q])+(-a[q]+c[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(-a[q]+3*b[q]-3*c[q]+d[q])*t**3) for q in(0,1)))
    out.append(g(n) if closed else pts[-1]); return out
def along(line,n,closed=False):
    L=[0]
    for p,q in zip(line,line[1:]): L.append(L[-1]+math.dist(p,q))
    out=[]
    for i in range(n):
        d=L[-1]*i/(n if closed else n-1); k=min(range(len(L)),key=lambda j:abs(L[j]-d)); out.append(line[k])
    return out,L[-1]
# clockwise from the start mat at the bottom
RING=[(800,893),(640,888),(470,900),(300,880),(172,800),(140,690),(120,560),(165,430),(300,358),(455,345),(610,325),(720,240),(870,195),(1010,235),(1090,330),(1210,378),(1340,372),(1450,450),(1484,560),(1440,660),(1480,765),(1390,860),(1220,896),(1010,880)]
ring_line=spline(RING,True); RP,RL=along(ring_line,40,True)
near=lambda x,y:min(range(len(RP)),key=lambda i:math.dist(RP[i],(x,y)))
nodes={}
def add(i,p,t='token'): nodes[i]=dict(x=round(p[0]),y=round(p[1]),type=t,next=[])
for i,p in enumerate(RP): add(f'r{i}',p)
for i in range(len(RP)): nodes[f'r{i}']['next'].append(f'r{(i+1)%len(RP)}')
LINES=[ring_line+[ring_line[0]]]
def branch(name,a,mid,b,n):
    """n spaces from node a, by way of the points in mid, to node b."""
    P=lambda k:(nodes[k]['x'],nodes[k]['y']); line=spline([P(a),*mid,P(b)]); LINES.append(line); pts,L=along(line,n+2); prev=a
    for i,p in enumerate(pts[1:-1]): add(f'{name}{i}',p); nodes[prev]['next'].append(f'{name}{i}'); prev=f'{name}{i}'
    nodes[prev]['next'].append(b); return L/(n+1)
W,E,T,S_=(f'r{near(*q)}' for q in((140,690),(1440,660),(690,265),(1010,880)))
gaps=[RL/40,branch('m',W,[(300,672),(470,665),(640,640),(800,590),(950,565),(1100,610),(1270,650)],E,12)]
mids=[k for k in nodes if k[0]=='m']; at=lambda x,y:min(mids,key=lambda k:math.dist((nodes[k]['x'],nodes[k]['y']),(x,y)))
gaps+=[branch('n',T,[(690,400),(715,500)],at(770,600),3),branch('c',at(955,565),[(975,680),(965,780)],S_,2)]
START='r0'
# what is on each space; anything not named is a token
KIND=dict(bin='r4 r10 r14 r21 r29 r39 m4 n1',stall='r6 r17 r26 r34 m1',tent='r2 r12 r19 r28 r35 m3 m11',showdown='r8 r23 r37 m10',wheel='r15 r32',helter='r24 m8')
for t,ks in KIND.items():
    for k in ks.split(): nodes[k]['type']=t
nodes['r24']['to']='r3'; nodes['m8']['to']='r11'          # where each slide comes out
for k in 'r5 r13 r20 r36 m9'.split(): nodes[k]['booth']=True   # the ticket booth moves between these
def write():
    out=os.path.join(HERE,'../../games/funfair/board-map.js'); rows=',\n'.join(f'    {k}: {json.dumps(v)}' for k,v in nodes.items())
    open(out,'w').write('/* The funfair board: every space, where it is on art/board.webp (1600 x 1000) and where it leads.\n * Made by tools/funfair-art/board.py. Two entries in next is a fork. */\n'+f'window.FairMap = {{\n  w: 1600, h: 1000, ph: 1090, start: "{START}",\n  nodes: {{\n{rows},\n  }},\n}};\n')
def check():
    from collections import Counter
    print(len(nodes),'spaces',dict(Counter(v['type'] for v in nodes.values())),'gaps',[round(g) for g in gaps],'forks',[k for k,v in nodes.items() if len(v['next'])>1])
    ks=list(nodes)
    for i,a in enumerate(ks):
        for b in ks[i+1:]:
            d=math.dist((nodes[a]['x'],nodes[a]['y']),(nodes[b]['x'],nodes[b]['y']))
            if d<82: print('tight',a,b,round(d))
    for k in nodes:
        seen={k}; q=[k]
        while q:
            for m in nodes[q.pop()]['next']:
                if m not in seen: seen.add(m); q.append(m)
        assert len(seen)==len(nodes),k
if __name__=='__main__' and 'map' in sys.argv: check(); write()
if __name__=='__main__' and len(sys.argv)>1 and sys.argv[1]!='map':
    from props import *
    def G_(X,Y,z=0): return ((X-800)/100,(500-Y)/100/SE,z)
    PLACED=[]
    def put(f,X,Y,s=1,rot=0):
        # faces are drawn by looking along the scene from the front, so build each thing alone and only then move it into place
        b=snap(); f(); e=grp(b,(0,0,1000+len(PLACED)*50),(0,0,rot),s); PLACED.append((e,G_(X,Y))); return e
    def settle():
        for e,l in PLACED: e.location=l
    def ribbon(line,w,z,m):
        pts=[Vector(G_(*p,z)) for p in line]; pts=[p for i,p in enumerate(pts) if i==0 or (p-pts[i-1]).length>1e-4]; vs=[]; fs=[]
        for i,p in enumerate(pts):
            d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized(); n=Vector((-d.y,d.x,0))*w/2; vs+=[p+n,p-n]
        fs=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(pts)-1)]; me=bpy.data.meshes.new('r'); me.from_pydata(vs,[],fs); me.update(); o=bpy.data.objects.new('r',me); S.collection.objects.link(o); me.materials.append(m)
        for q in(line[0],line[-1]): cyl((*G_(*q)[:2],z-.003+.0003*random.random()),w/2,.004,m,bev=0)
    def sun():
        l=bpy.data.lights.new('l','SUN'); l.energy=3.5; l.angle=.09; l.color=rgb('#fff0d2'); o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.rotation_euler=Vector((4,3.2,-8)).to_track_quat('-Z','Y').to_euler()
    def bush(c='#4fb44a'): fluff((0,0,.3),.5,mat(c,.8,.05,noise=.4,nscale=6,col2='#66c554'),24,(.35,.5),4,(1.2,1,.8))
    def flowers(seed):
        q=random.Random(seed)
        for i in range(12): a=q.uniform(0,6.3); r=q.uniform(0,.45); ball((r*math.cos(a),r*math.sin(a),.09),(.07,.07,.05),mat(q.choice([R,Y,P,'#ffffff',V]),.6),seg=12)
    def pondm(ducks=True):
        cyl((0,0,.12),1.5,.24,stripes(R,C,30),bev=.04).scale=(1,.62,1); cyl((0,0,.2),1.38,.14,mat('#2fa9e8',.06,.9,noise=.4,nscale=2,col2='#48bdf5'),bev=0).scale=(1,.58,1)
        for i,c in enumerate(['#ffc81f','#ff7fbd','#55b4ff','#6fd06a','','#ffc81f','#ff7fbd'] if ducks else []):
            a=i*.9+.3; b=snap(); bobduck(c,c==''); grp(b,((.98 if i%2 else .5)*math.cos(a),(.55 if i%2 else .24)*math.sin(a),.24),(0,0,math.degrees(a)+200),.26)
    def rink(cars=True):
        box((0,0,.05),(3.1,1.9,.1),mat('#39406a',.15,.8,col2='#434b7a',nscale=2),bev=.02)
        for s in(-1,1): box((0,s*1.0,.16),(3.3,.14,.3),stripes(R,C,2.4,'x'),bev=.04); box((s*1.6,0,.16),(.14,2.1,.3),stripes(R,C,2.4,'y'),bev=.04)
        for c,x,y,r in((R,-.95,.25,40),(B,-.15,-.4,-70),('#ffb91f',.65,.35,150),(G,1.1,-.42,20)) if cars else(): b=snap(); dodgem(c); grp(b,(x,y,.1),(0,0,r),.27)
        for x in(-1.6,1.6):
            for y in(-1,1): cyl((x,y,.6),.04,1.2,mat(Y,.3,.5),bev=0); ball((x,y,1.24),.09,mat('#fff0a8',.2,emit=2))
    def waltzer():
        waltz_floor()
        for i,c in enumerate((R,B,G,V,P)): a=i*1.2566+.4; b=snap(); waltzcar(c); grp(b,(1.75*math.cos(a),1.75*math.sin(a),.12),(0,0,math.degrees(a)+90),.62)
    def kiosk(c,c2,name,top=None):
        box((0,0,.5),(1.5,1,1),stripes(c,c2,3,'x'),bev=.04); box((0,-.1,1.02),(1.7,1.2,.09),wood(),bev=.03); [cyl((s*.7,y,1.45),.05,.9,mat(C),bev=0) for s in(-1,1) for y in(-.45,.4)]; box((0,.4,1.4),(1.4,.05,.8),mat('#4a2352',.8)); box((0,-.05,2.0),(1.8,1.35,.1),stripes(c,c2,3,'x'),rot=(14,0,0),bev=.03)
        box((0,-.74,2.0),(1.6,.09,.52),mat(N,.6,.1),rot=(-42,0,0),bev=.05); box((0,-.71,1.97),(1.72,.07,.64),gold(),rot=(-42,0,0),bev=.05); text(name,.4,mat('#fff3d6',.8,0),(0,-.78,2.045),(48,0,0),.004,FONT)
        if top: b=snap(); top[0](); grp(b,(0,.1,2.25),None,top[1])
    def booth():
        """The golden ticket booth. It moves from space to space, so it is its own picture."""
        g=gold(); cyl((0,0,.08),.95,.16,mat(N,.35,.5),bev=.04,seg=8); cyl((0,0,.62),.78,1.0,stripes(R,C,16),bev=.03); torus((0,0,1.14),.8,.07,g); cyl((0,.1,1.62),.6,.95,mat('#5a2a86',.6,.2),bev=0); [cyl((.72*math.cos(a),.72*math.sin(a),1.62),.055,.95,g,bev=0) for a in [i*math.pi/3+math.pi/6 for i in range(6)]]
        lathe([(1.0,2.08),(1.02,2.16),(.55,2.62),(0,3.0)],stripes(Y,R,16)); [ball((1.0*math.cos(a),1.0*math.sin(a),2.08),.075,mat('#fff2b0',.2,emit=2)) for a in [i*math.pi/9 for i in range(18)]]
        b=snap(); ticket(); e=grp(b,(0,0,3.5),(0,0,0),1); dg=bpy.context.evaluated_depsgraph_get(); dg.update(); hs=max(max((o.matrix_world@Vector(c)).x for c in o.bound_box) for o in bpy.data.objects if o.parent is e and o.type in('MESH','CURVE','FONT')); e.scale=(.85/hs,)*3
        box((0,-1.0,1.22),(1.92,.1,.5),mat(N,.6,.1),rot=(-42,0,0),bev=.05); box((0,-.97,1.19),(2.04,.08,.62),g,rot=(-42,0,0),bev=.06); text('TICKETS',.36,mat('#fff3d6',.8,0),(0,-1.04,1.265),(48,0,0),.004,FONT)
    SPC=dict(token=(B,'#dff0ff'),bin=(R,'#ffe0dc'),helter=('#ff9a1f','#fff0d2'),wheel=(V,'#eee0ff'),stall=(G,'#e2f8dc'),tent=(P,'#ffe6f1'),showdown=('#2b2f55','#ffdf7a'))
    def space(t):
        c,l=SPC[t]; w=mat(l,.35,.6); g=gold(); cyl((0,0,.05),1,.14,mat('#ffffff',.3,.6),bev=.05); cyl((0,0,.12),.86,.1,mat(c,.25,.8),bev=.03); z=.19
        lay=lambda p,m,d=.07,loc=(0,0),r=0: flat(p,d,m,(loc[0],loc[1],z),(-90,0,r),.015)
        if t=='token': cyl((0,0,z),.5,.09,g,bev=.03); lay(star(5,.36,.17),mat(R,.2,.8),.1,(0,0))
        if t=='bin': box((0,0,z),(.86,.24,.1),w,bev=.05)
        if t=='helter': curve([((.12+.4*i/40)*math.cos(i*.27+1),(.12+.4*i/40)*math.sin(i*.27+1),z) for i in range(41)],.085,w)
        if t=='wheel': torus((0,0,z),.52,.06,w); [box((0,0,z),(1.0,.05,.05),w,rot=(0,0,a),bev=0) for a in(0,45,90,135)]; [ball((.52*math.cos(a),.52*math.sin(a),z+.02),.11,mat(q,.2,.8)) for a,q in((i*math.pi/4,[R,Y,G,B][i%4]) for i in range(8))]; ball((0,0,z),.13,g)
        if t=='stall': box((0,-.14,z),(.72,.56,.1),w,bev=.05); torus((0,.18,z),.2,.05,w)
        if t=='tent': text('?',1.05,w,(0,0,z),(0,0,0),.05,FONT)
        if t=='showdown': text('VS',.72,mat('#ffc021',.2,.8,.2),(0,0,z),(0,0,0),.05,FONT)
    def one(name,f,px,sm):
        reset(); setup(sm); f(); w,h=fit(ELEV,0); lights(); m=max(w,h); render(name,int(px*w/m)+4,int(px*h/m)+4); print(name,'units wide',round(w,2),'high',round(h,2))
    LIFE={}
    def scene():
        box((0,0,-.5),(60,60,1),mat('#74c95a',.95,0,col2='#63b94b',nscale=.45),bev=0)
        for k,(w,z,c,c2) in enumerate(((1.2,.012,'#c98f52','#c08548'),(1.06,.02,'#f6e3b6','#efd8a4'))):
            for i,l in enumerate(LINES): ribbon(l,w,z+i*.0012,mat(c,.9,0,col2=c2,nscale=1.6))
        def standing(): b=snap(); bigwheel(); grp(b,(0,0,3.45))
        put(LIFE.get('wheel',standing),455,252,.62)
        put(helter,1215,232,.6); put(LIFE.get('carousel',carousel),460,538,.53); put(tent_red,880,418,.8); put(LIFE.get('rink',rink),1225,505,.86); put(LIFE.get('pond',pondm),470,782,.92); put(LIFE.get('waltzer',waltzer),1215,768,.39)
        put(lambda:kiosk(P,C,'FLOSS'),760,812,.6); put(lambda:fluff((0,0,2.75),.4,mat('#ff9fd0',.9,0,noise=.9,nscale=7),60,(.22,.36),5),760,812,.6)
        put(lambda:kiosk(B,C,'ICES'),1040,470,.52); put(lambda:kiosk('#ff9a1f',C,'PIES'),275,520,.55)
        put(tent_blue,1420,215,.9); put(tent_red,95,250,.85); put(tent_blue,700,95,.75); put(tent_red,1040,85,.7); put(tent_blue,1565,330,.8); put(stall,240,215,.42)
        text('START',.62,mat('#ffffff',.6,.1),G_(800,962,.03),(0,0,0),.02,FONT)
        q=random.Random(11); clear=lambda x,y,r:all(math.dist((x,y),p)>r for l in LINES for p in l[::6]) and all(abs(x-a)>w or not(-u<y-b<d) for a,b,w,u,d in BLOCK)
        BLOCK=[(455,252,190,280,40),(1215,232,125,270,80),(460,538,135,150,100),(880,418,135,190,95),(1225,505,165,95,95),(470,782,150,70,65),(1215,768,120,95,95),(760,812,75,120,50),(1040,470,65,95,45),(275,520,70,100,45),(1420,215,150,190,100),(95,250,140,190,100),(700,95,125,150,85),(1040,85,120,150,85),(1565,330,130,170,90),(240,215,95,120,40),(800,962,190,40,110)]
        n=0
        for _ in range(900):
            x,y=q.uniform(-20,1620),q.uniform(20,1060); e=min(x,1600-x,y-20,1010-y)
            if not clear(x,y,112 if e<70 else 96) : continue
            s=q.uniform(.42,.66) if e<75 else q.uniform(.3,.42); f=tree if q.random()<(.75 if e<75 else .3) else bush
            # nothing tall just below a path: it would stand in front of it
            if f is tree and not all(not(0<y-p[1]<2.4*s*64+52 and abs(x-p[0])<s*85+48) for l in LINES for p in l[::6]): f=bush
            put(f,x,y,s,q.uniform(0,360)); BLOCK.append((x,y,s*95,s*110,s*95)); n+=1
            if n>95: break
        n=0
        for _ in range(900):
            x,y=q.uniform(60,1540),q.uniform(60,960)
            if not clear(x,y,74): continue
            i=q.randrange(48); put(lambda:person(**crowd(i)),x,y,q.uniform(.27,.33),q.uniform(-70,70)); BLOCK.append((x,y,24,45,16)); n+=1
            if n>46: break
        for i in range(60):
            x,y=q.uniform(30,1570),q.uniform(40,980)
            if clear(x,y,78): put(lambda:flowers(i),x,y,.7)
        # below the board: a strip the players' cards can cover (y 1000 to 1090)
        q=random.Random(5); low=[(800,962,190,40,75)]
        for _ in range(400):
            x,y=q.uniform(-10,1610),q.uniform(1040,1150); s=q.uniform(.34,.6); f=tree if q.random()<.5 else bush
            if y<1075 and f is tree: f=bush
            if any(abs(x-a)<w+s*60 and abs(y-b)<40 for a,b,w,*_ in low): continue
            put(f,x,y,s,q.uniform(0,360)); low.append((x,y,s*70,0,0))
        for x,y in((250,1012),(330,1022),(566,1030),(1010,1034),(1062,1024),(1235,1016)):
            if all(math.dist((x,y),(b[0],b[1]))>30 for b in low if b[1]<1075): put(lambda:person(**crowd(q.randrange(48))),x,y,.3,q.uniform(-60,60))
        settle()
    def skirt():
        """The bottom of the picture, y 940 to 1090. lifepack.py joins it on."""
        reset(); setup(int(os.environ.get('SM','22'))); S.render.film_transparent=False; scene(); sun(); cam((0,-.45*SE,-.45*CE),16,ELEV,0,dist=40)
        r=S.render; r.use_border=r.use_crop_to_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=0,1,0,150/1090; os.makedirs(os.path.join(OUT,'life'),exist_ok=True); render('life/skirt',3200,2180)
    def signs():
        """Only the three food stalls, to paste over a finished picture at twice the map's size."""
        reset(); setup(int(os.environ.get('SM','40'))); S.render.film_transparent=False; S.render.use_persistent_data=True; scene(); sun(); cam((0,0,0),16,ELEV,0,dist=40); r=S.render; r.use_border=r.use_crop_to_border=True
        for k,(x,y,w,h) in SIGNS.items(): r.border_min_x,r.border_max_x,r.border_max_y,r.border_min_y=x/1600,(x+w)/1600,1-y/1000,1-(y+h)/1000; render('life/sign_'+k,3200,2000)
    SIGNS=dict(floss=(690,640,140,180),ices=(980,310,130,170),pies=(210,360,130,170))
    def picture():
        reset(); setup(int(os.environ.get('SM','8'))); S.render.film_transparent=False; scene(); sun(); cam((0,0,0),16,ELEV,0,dist=40); Q=float(os.environ.get('Q','.5'))
        dg=bpy.context.evaluated_depsgraph_get(); dg.update(); d=Vector((0,-CE,SE))
        for k,v in nodes.items():
            for dx,dy in((0,0),(-38,0),(38,0),(0,30),(0,-30)):
                p=Vector(G_(v['x']+dx,v['y']+dy)); hit,loc,*_=S.ray_cast(dg,p+d*30,-d)
                if hit and loc.z>.06: print('hidden',k,dx,dy,round(loc.z,2),(v['x'],v['y'])); break
        render('board',int(1600*Q),int(1000*Q))
    # ---- the moving parts: each ride is filmed turning in its place on the board, for board-life.js ----
    MOVES=[]
    def turn_wheel():
        def inner():
            b=snap(); wheel(); flat(star(10,.31,.2),.05,gold(),(0,-.35,0)); w=grp(b)
            [tube([(s*.1,.3,0),(s*1.5,.5,-3.4)],.1,mat(N,.4,.4)) for s in(-1,1)]; g=[]
            for i in range(10):
                b=snap(); gond(i); e=grp(b); g.append(e)
                for o in bpy.data.objects:
                    if o not in b and o is not e: o.visible_camera=False      # its shadow only: the cars are pictures of their own
            def go(f):
                t=f*math.pi/5; w.rotation_euler=(0,-t,0)
                for i,e in enumerate(g): a=i*math.pi/5; e.location=(2.6*(math.cos(a+t)-math.cos(a)),0,2.6*(math.sin(a+t)-math.sin(a)))
            MOVES.append(go)
        b=snap(); inner(); grp(b,(0,0,3.45))
    def turn_carousel():
        b=snap(); cyl((0,0,.15),1.9,.3,mat(R,.4,.4)); torus((0,0,.3),1.9,.05,gold()); grp(b)
        b=snap(); cyl((0,0,1.1),.5,1.8,stripes(C,Y,10)); lathe([(2.0,2.0),(1.2,2.55),(0,3.1)],stripes(R,C,15)); lathe([(2.02,1.75),(2.05,2.0)],mat(Y,.3,.5)); ball((0,0,3.2),.14,gold()); [ball((2.04*math.cos(a),2.04*math.sin(a),1.87),.06,mat('#fff2b0',.2,.5,emit=1.2)) for a in [i*math.pi/15 for i in range(30)]]; hs=[]
        for i in range(10):
            a=i*math.pi/5; x,y=1.45*math.cos(a),1.45*math.sin(a); cyl((x,y,1.1),.03,1.7,gold(),bev=0); k=snap(); c=mat(['#ffffff',P][i%2],.3,.6); ball((0,0,0),(.3,.13,.15),c); ball((.28,0,.18),(.1,.08,.18),c,rot=(0,25,0)); ball((.38,0,.32),(.14,.07,.08),c,rot=(0,20,0)); [cyl((q,0,-.2),.03,.24,c) for q in(-.18,.18)]; hs.append(grp(k,(x,y,.85),(0,0,math.degrees(a)+90)))
        e=grp(b)
        def go(f):
            e.rotation_euler=(0,0,f*math.pi*.4)
            for i,h in enumerate(hs): h.location.z=.85+.17*math.sin(f*2*math.pi+i*math.pi)
        MOVES.append(go)
    def turn_waltzer():
        b=snap(); cyl((0,0,0),2.6,.2,stripes(R,Y,15),seg=96); torus((0,0,.08),2.6,.12,gold()); cyl((0,0,.3),.7,.6,mat(N,.3,.5)); torus((0,0,.6),.6,.07,gold()); [ball((2.6*math.cos(a),2.6*math.sin(a),.2),.08,mat('#fff2b0',.2,.5,emit=1.2)) for a in [i*math.pi/15 for i in range(30)]]; cs=[]
        for i in range(6): a=i*math.pi/3; k=snap(); waltzcar(['#2f8df5','#ff6fb0'][i%2]); cs.append((i,a,grp(k,(1.72*math.cos(a),1.72*math.sin(a),.12),None,.6)))
        e=grp(b)
        def go(f):
            e.rotation_euler=(0,0,f*math.pi*2/3)
            for i,a,c in cs: q=f+.5*(i%2); c.rotation_euler=(0,0,a+math.pi/2+2*math.pi*(q+.11*math.sin(2*math.pi*q)))
        MOVES.append(go)
    AREA=dict(wheel=(250,0,540,300,18),carousel=(335,370,330,260,24),waltzer=(1090,665,280,195,40),rink=(1075,405,310,185,1),pond=(320,690,310,170,1))
    def life(only):
        reset(); setup(int(os.environ.get('SM','16'))); S.render.film_transparent=False; S.render.use_persistent_data=True
        LIFE.update(wheel=turn_wheel,carousel=turn_carousel,waltzer=turn_waltzer,rink=lambda:rink(False),pond=lambda:pondm(False)); scene(); sun(); cam((0,0,0),16,ELEV,0,dist=40); Q=float(os.environ.get('Q','1.6'))
        os.makedirs(os.path.join(OUT,"life"),exist_ok=True)
        for k,(x,y,w,h,n) in AREA.items():
            if only and k not in only: continue
            r=S.render; r.use_border=r.use_crop_to_border=True; r.border_min_x,r.border_max_x,r.border_max_y,r.border_min_y=x/1600,(x+w)/1600,1-y/1000,1-(y+h)/1000
            for f in range(n):
                [go(f/n) for go in MOVES]; render(f'life/{k}-{f:02d}',int(1600*Q),int(1000*Q))
    def movers():
        """Dodgems and ducks from 24 sides, and the big wheel's cars."""
        def strip(name,f,scale,size,n,px):
            reset(); setup(24); b=snap(); f(); e=grp(b,(0,0,0),None,scale); sun(); cam((0,0,.12 if n>1 else 0),size,ELEV,0,dist=12)
            for i in range(n): e.rotation_euler=(0,0,2*math.pi*i/n); render(f'life/{name}-{i:02d}',px,px)
        for k,c in dict(red=R,blue=B,yellow='#ffb91f',green=G).items(): strip('car_'+k,lambda:dodgem(c),.232,.78,24,125)
        for k,c in dict(yellow='#ffc81f',pink='#ff7fbd',blue='#55b4ff',green='#6fd06a',gold='').items(): strip('duck_'+k,lambda:bobduck(c,c==''),.24,.62,24,99)
        for i in range(5):
            def one_(): b=snap(); gond(i); e=grp(b); a=i*math.pi/5; e.location=(-2.6*math.cos(a),0,-2.6*math.sin(a))
            strip(f'gond_{i}',one_,.62,.62,1,99)
    if 'life' in sys.argv: life(sys.argv[2:])
    if 'movers' in sys.argv: movers()
    if 'skirt' in sys.argv: skirt()
    if 'signs' in sys.argv: signs()
    if 'picture' in sys.argv: picture()
    if 'spaces' in sys.argv:
        sm=int(os.environ.get('SM','32'))
        for t in SPC:
            if 'booth' in sys.argv: break
            one('sp-'+t,lambda:space(t),260,sm)
        one('booth',booth,620,sm)
