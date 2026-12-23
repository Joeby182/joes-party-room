"""The Galaxy map: four small worlds joined by rockets.
  python galaxy.py map                        check the routes and write layout.json for the pictures (no Blender needed)
  Q=.6 SM=8 python galaxy.py world candy      one world on a clear background (Q=1.75 SM=40 for the finished size)
  SM=32 python galaxy.py bits [name...]       the floating planets, rockets and new space pictures
  python galaxy.py sky                        the nebula, the black hole and the wormhole swirl
Same units and camera as ../funfair-art/board.py: 100 map units is 1 unit in 3D, seen from 50 degrees up."""
import sys,os,math,json,random
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(HERE,'../funfair-art'))
from board import spline,along,SE,CE,ELEV
MAPW,MAPH=2600,1600; GAL=(1300,770)
# each world: its middle, and the loop of its path round that middle (clockwise)
WORLDS=dict(
 candy=dict(at=(640,385),n=14,name='Sugar Rush',loop=[(0,-140),(150,-205),(300,-212),(420,-105),(380,55),(215,165),(0,238),(-215,165),(-380,55),(-420,-105),(-300,-212),(-150,-205)]),
 ice=dict(at=(1960,365),n=14,name='Brass Monkeys',loop=[(0,-190),(200,-210),(390,-125),(410,80),(230,200),(0,215),(-230,200),(-410,80),(-390,-125),(-200,-210)]),
 lava=dict(at=(1965,1135),n=14,name='Hot Pants',loop=[(0,-225),(200,-185),(335,-40),(425,115),(270,205),(0,215),(-270,205),(-425,115),(-335,-40),(-200,-185)]),
 jungle=dict(at=(635,1150),n=14,name='Jungle Bungle',loop=[(-400,0),(-330,-150),(-130,-205),(90,-160),(290,-205),(415,-60),(385,110),(190,205),(-30,180),(-260,195)]))
ORDER=['candy','ice','lava','jungle']; nodes={}; IN={}
for w,d in WORLDS.items():
    cx,cy=d['at']; line=spline([(cx+x,cy+y) for x,y in d['loop']],True); d['line']=line; P,L=along(line,d['n'],True); d['gap']=L/d['n']
    for i,p in enumerate(P): nodes[f'{w}{i}']=dict(x=round(p[0]),y=round(p[1]),world=w,type='token',next=[f'{w}{(i+1)%d["n"]}'])
# where the rockets go: from this space, to that one. The up and down ones leave from the sides, clear of the worlds' undersides.
HOPS=[('candy','ice',3,11),('ice','candy',10,5),('ice','lava',5,2),('lava','ice',13,8),('lava','jungle',10,8),('jungle','lava',7,11),('jungle','candy',5,7),('candy','jungle',9,1)]
PADS={}
for w,v,i,j in HOPS: PADS[w,v]=f'{w}{i}'; nodes[f'{w}{i}']['next'].append(f'{v}{j}'); nodes[f'{w}{i}']['type']='rocket'
MIX=['token','bin','stall','token','tent','token','helter','token','showdown','wheel','token','tent','bin','token','stall']
for i,w in enumerate(ORDER):
    free=[k for k in nodes if nodes[k]['world']==w and nodes[k]['type']!='rocket']; m=MIX[i*3%len(MIX):]+MIX[:i*3%len(MIX)]
    for k,t in zip(free,m): nodes[k]['type']=t
    for j in[j for _,v,_,j in HOPS if v==w]:      # a ticket planet stops two spaces past where each rocket lands, so rockets are real short cuts
        k=f'{w}{(j+2)%WORLDS[w]["n"]}'
        near=lambda k:any((int(k[len(w):])-int(q[len(w):])+d)%14==0 for q in nodes if nodes[q]['world']==w and nodes[q].get('booth') for d in range(-3,4))
        while nodes[k]['type']=='rocket' or near(k): k=nodes[k]['next'][0]
        nodes[k]['booth']=True
def dist(a):
    D={a:0}; q=[a]
    for k in q:
        for m in nodes[k]['next']:
            if m not in D: D[m]=D[k]+1; q.append(m)
    return D
def check():
    from collections import Counter
    print(len(nodes),'spaces',dict(Counter(v['type'] for v in nodes.values())),'gaps',{w:round(d['gap']) for w,d in WORLDS.items()})
    far=[max(D.values()) for D in map(dist,nodes)]; assert all(len(dist(k))==len(nodes) for k in nodes); print('furthest any two spaces are apart',max(far))
    B=[k for k in nodes if nodes[k].get('booth')]; DD={k:dist(k) for k in nodes}; t=[min(DD[k][a],DD[k][b]) for a in B for b in B if nodes[a]['world']!=nodes[b]['world'] for k in nodes]
    print('steps to the nearer of two ticket planets: average',round(sum(t)/len(t),1),'most',max(t)); print({f'{a}>{b}':(k,nodes[k]['next'][1]) for (a,b),k in PADS.items()},'booths',B)
if __name__=='__main__' and 'map' in sys.argv:
    check(); json.dump(dict(w=MAPW,h=MAPH,galaxy=GAL,nodes=nodes,worlds={w:dict(at=d['at'],name=d['name'],line=d['line'][::8]) for w,d in WORLDS.items()},pads=[[a,b,k,nodes[k]['next'][1]] for (a,b),k in PADS.items()]),open(os.environ.get('OUT','.')+'/layout.json','w'))
if __name__=='__main__' and 'sky' in sys.argv:
    import numpy as np; from PIL import Image
    OUT=os.environ.get('OUT','.'); R=np.random.default_rng(7)
    def fbm(h,w,base,oct=6,seed=0,gain=.55):
        r=np.random.default_rng(seed); o=np.zeros((h,w),'f4'); a=1; t=0
        for i in range(oct):
            n=base*2**i; g=r.random((max(2,int(n*h/w))+3,n+3),dtype='f4'); o+=a*np.asarray(Image.fromarray(g).resize((w,h),Image.BICUBIC)); t+=a; a*=gain
        return o/t
    hexc=lambda s:np.array([int(s[i:i+2],16)/255 for i in(1,3,5)],'f4'); sm=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
    # the nebula covers 3000 x 1760 units, 200 and 80 more than the map all round, so a wide TV never sees its edge
    W,H=1500,880; y,x=np.mgrid[0:H,0:W].astype('f4'); M=2400; wx=fbm(M,M,8,6,1)-.5; wy=fbm(M,M,8,6,2)-.5; u=(x-W/2)*.8+(y-H/2)*.6+M/2; v=(y-H/2)*.8-(x-W/2)*.6+M/2      # turned, so the noise's grid never shows
    wx,wy=(q[v.astype(int),u.astype(int)] for q in(wx,wy)); ix=np.clip(u+wx*430,0,M-1).astype(int); iy=np.clip(v+wy*430,0,M-1).astype(int)
    F=lambda b,s,o=7:fbm(M,M,b,o,s,.6)[iy,ix]; a,b,c,d=F(6,3),F(7,4),F(6,5),F(12,6)
    gx,gy=(GAL[0]+200)/2,(GAL[1]+80)/2; dx=(x-gx)/1.0+wx*60; dy=(y-gy)/.62+wy*60; r=np.hypot(dx,dy)+1; th=np.arctan2(dy,dx); arm=.5+.5*np.cos(2*(th-2.1*np.log(r/60)))
    arm=arm**1.6*np.exp(-r/360)*(.65+.9*d); core=np.exp(-r/95)
    im=np.ones((H,W,3),'f4')*hexc('#241068')
    mix=lambda im,col,k:im*(1-k[...,None])+hexc(col)*k[...,None]
    im=mix(im,'#3d1fa8',sm(.3,.7,a)); im=mix(im,'#e0318f',.9*sm(.44,.66,b)); im=mix(im,'#12b8d6',.85*sm(.47,.68,c)); im=mix(im,'#ff7a5c',.7*sm(.53,.70,b*.6+d*.4)); im=mix(im,'#7b3ff2',.6*sm(.5,.72,1-a)); im=mix(im,'#ffd17a',.55*sm(.56,.74,b*.5+c*.2+d*.3))
    im=im*(.42+.95*d[...,None]); im=1-(1-np.clip(im,0,1))*(1-np.clip(arm*.85,0,.8)[...,None]*hexc('#ff9fe0'))*(1-np.clip(core*.6,0,1)[...,None]*hexc('#ffe2b0'))
    im=Image.fromarray((np.clip(im,0,1)*255).astype('u1')).resize((3000,1760),Image.BICUBIC); im=np.asarray(im).astype('f4')
    def dot(cx,cy,s,k,col):
        n=int(s*5)+2; X=int(cx);Y=int(cy)
        if X-n<0 or Y-n<0 or X+n+1>3000 or Y+n+1>1760: return
        yy,xx=np.mgrid[-n:n+1,-n:n+1]; xx=xx-(cx-X); yy=yy-(cy-Y); rr=np.hypot(xx,yy); g=np.exp(-(rr/s)**2)+.25*np.exp(-rr/(s*1.4))
        if s>2.2: g+=.8*np.exp(-np.abs(xx)/(s*1.5))*np.exp(-(yy/(s*.28))**2)+.8*np.exp(-np.abs(yy)/(s*1.5))*np.exp(-(xx/(s*.28))**2)
        p=im[Y-n:Y+n+1,X-n:X+n+1]; p+=(255-p)*np.clip(g*k,0,1)[...,None]*hexc(col)
    for i in range(1700): dot(R.uniform(0,3000),R.uniform(0,1760),R.uniform(.7,1.5),R.uniform(.35,1),R.choice(['#ffffff','#ffe9c0','#c9f3ff','#ffd3f2']))
    for i in range(80): dot(R.uniform(0,3000),R.uniform(0,1760),R.uniform(2.3,4.6),1,R.choice(['#ffffff','#fff0c8','#cdf6ff','#ffdcf6']))
    Image.fromarray(np.clip(im,0,255).astype('u1')).save(f'{OUT}/sky.jpg',quality=93)
    # swirls, seen face on; the page squashes and spins them
    def swirl(name,cols,arms,twist,hole):
        n=900; y,x=np.mgrid[0:n,0:n].astype('f4'); x=(x-n/2)/(n/2); y=(y-n/2)/(n/2); r=np.hypot(x,y)+1e-4; q=fbm(n,n,5,5,9)-.5; th=np.arctan2(y,x); v=.5+.5*np.cos(arms*(th+twist*np.log(r))+q*3); im=np.zeros((n,n,3),'f4')+hexc(cols[0]); im=mix(im,cols[1],sm(.2,.65,v)); im=mix(im,cols[2],sm(.62,.97,v)*.9)
        if hole: # black hole: dark middle, blazing edge, arms fading out
            im=mix(im,'#fff3c8',np.exp(-((r-.30)/.045)**2)); im=mix(im,'#0a0320',1-sm(.23,.29,r)); al=np.where(r<.32,1,(1-sm(.34,1,r))**.8*(.35+.75*v)*(1-sm(.85,1,r)))
        else: im=mix(im,'#ffffff',np.exp(-(r/.2)**2)*.95); im*=(.75+.4*r)[...,None]; al=1-sm(.985,1,r)
        Image.fromarray((np.clip(np.dstack([im,al]),0,1)*255).astype('u1')).save(f'{OUT}/{name}.png')
    swirl('blackhole',['#ff4fa3','#ff9a3c','#ffe9a0'],3,1.7,1); swirl('worm',['#1a0b6b','#22d3ee','#c8fff6'],4,1.3,0)
if __name__=='__main__' and ('world' in sys.argv or 'bits' in sys.argv):
    from props import *
    INK='#1b1330'; E3=lambda x,y,z=0:(x/100,-y/100/SE,z)
    go=lambda:mat('#ffc021',.16,.9,.55)
    def space_light(sun=3.4):
        n=S.world.node_tree.nodes
        for q in n:
            if q.type=='VALTORGB': q.color_ramp.elements[0].color=(*rgb('#a45cf0'),1); q.color_ramp.elements[1].color=(*rgb('#dcd6ff'),1)
            if q.type=='BACKGROUND': q.inputs[1].default_value=.72
        def L(e,c,d,a):
            l=bpy.data.lights.new('l','SUN'); l.energy=e; l.angle=a; l.color=rgb(c); o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler()
        L(sun,'#fff0d8',(4,3.2,-8),.09); L(1.5,'#ff66c8',(5,3,3.2),.3); L(1.1,'#37d6ff',(-6,3,2.2),.3)
    def swirlmat(c1,c2,n=3,tw=5):
        """A lollipop's spiral, round local z."""
        k=('sw',c1,c2,n,tw)
        if k in _m: return _m[k]
        m=bpy.data.materials.new('sw'); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; K=nt.links; b=N['Principled BSDF']; b.inputs['Roughness'].default_value=.15; b.inputs['Coat Weight'].default_value=.9
        tc=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); K.new(tc.outputs['Object'],sp.inputs[0])
        def M(op,*a):
            x=N.new('ShaderNodeMath'); x.operation=op
            for i,v in enumerate(a):
                if isinstance(v,(int,float)): x.inputs[i].default_value=v
                else: K.new(v,x.inputs[i])
            return x.outputs[0]
        X,Y=sp.outputs[0],sp.outputs[1]; r=M('SQRT',M('ADD',M('MULTIPLY',X,X),M('MULTIPLY',Y,Y))); f=M('GREATER_THAN',M('FRACT',M('ADD',M('ADD',M('MULTIPLY',M('ARCTAN2',Y,X),n/(2*math.pi)),M('MULTIPLY',r,tw)),50)),.5)
        mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; K.new(f,mx.inputs['Factor']); mx.inputs[6].default_value=(*rgb(c1),1); mx.inputs[7].default_value=(*rgb(c2),1); K.new(mx.outputs[2],b.inputs['Base Color']); _m[k]=m; return m
    from lib import _m
    def crack(c,hot,scale=.7,emit=1):
        """Dark rock with glowing cracks."""
        m=bpy.data.materials.new('ck'); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; K=nt.links; b=N['Principled BSDF']; tc=N.new('ShaderNodeTexCoord'); v=N.new('ShaderNodeTexVoronoi'); v.feature='DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value=scale; n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2; mx=N.new('ShaderNodeMix'); mx.data_type='VECTOR'; mx.inputs['Factor'].default_value=.22
        K.new(tc.outputs['Object'],n.inputs['Vector']); K.new(tc.outputs['Object'],mx.inputs[4]); K.new(n.outputs['Color'],mx.inputs[5]); K.new(mx.outputs[1],v.inputs['Vector']); r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.03; e[0].color=(*rgb(hot),1); e[1].position=.09; e[1].color=(*rgb(c),1); K.new(v.outputs['Distance'],r.inputs[0]); K.new(r.outputs[0],b.inputs['Base Color'])
        q=N.new('ShaderNodeMapRange'); q.inputs[1].default_value=.025; q.inputs[2].default_value=.08; q.inputs[3].default_value=emit; q.inputs[4].default_value=0; K.new(v.outputs['Distance'],q.inputs[0]); K.new(q.outputs[0],b.inputs['Emission Strength']); b.inputs['Emission Color'].default_value=(*rgb(hot),1); b.inputs['Roughness'].default_value=.75; return m
    def outline(w,margin=.92,n=240):
        cx,cy=WORLDS[w]['at']; pts=[E3(x-cx,y-cy) for x,y in WORLDS[w]['line']]; A=sorted((math.atan2(p[1],p[0]),math.hypot(p[0],p[1])) for p in pts); R=[]
        for i in range(n):
            a=-math.pi+2*math.pi*(i+.5)/n; R.append(min(A,key=lambda q:abs(q[0]-a))[1])
        R=[sum(R[(i+k)%n]*math.exp(-(k/5)**2) for k in range(-12,13))/sum(math.exp(-(k/5)**2) for k in range(-12,13)) for i in range(n)]
        return [(-math.pi+2*math.pi*(i+.5)/n,r+margin) for i,r in enumerate(R)]
    def shell(O,prof,m):
        """A skin round the outline O. prof(angle) gives (scale, offset, z) from the inside out."""
        vs=[];fs=[];n=len(O)
        for a,R in O:
            P=prof(a)
            for s,o,z in P: r=max(0,R*s+o); vs.append((r*math.cos(a),r*math.sin(a),z))
        k=len(P)
        for i in range(n):
            for j in range(k-1): q=(i+1)%n; fs.append((i*k+j,i*k+j+1,q*k+j+1,q*k+j))
        me=bpy.data.meshes.new('sh'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('sh',me); S.collection.objects.link(o); return fin(o,m)
    def island(w,top,body,drip,deep=5.2,rough=0,icing=None):
        O=outline(w); rnd=random.Random(3); wob=[(rnd.uniform(.5,1),rnd.randrange(5,19),rnd.uniform(0,6)) for _ in range(6)]
        shell(O,lambda a:[(s,0,0) for s in(0,.25,.5,.75)]+[(1,-.30,0),(1,-.14,-.02),(1,-.05,-.08),(1,0,-.18)],top)
        dr=lambda a:drip*(.35+max(0,sum(k*math.sin(n*a+p) for k,n,p in wob)/2.6))
        shell(O,lambda a:[(1,0,-.18),(1,.03,-.3),(1,.05,-.42),*[(1,.05-.10*t*t,-.42-dr(a)*t) for t in(.3,.6,.85,.95)],(1,-.10,-.42-dr(a)*1.0),(1,-.22,-.40-dr(a)*.9)],icing or top)
        q=lambda t:max(0,1-t**2.1)**.62; rk=lambda a,t:rough*(math.sin(a*9+t*5)+math.sin(a*17-t*11)*.6)*t*(1-t)*2
        shell(O,lambda a:[(q(t),-.07*(1-t)+rk(a,t),-.3-deep*t) for t in[i/28 for i in range(29)]],body)
    def ribbon(line,cx,cy,w,z,m):
        P=[Vector(E3(x-cx,y-cy,z)) for x,y in line]; P=[p for i,p in enumerate(P) if i==0 or (p-P[i-1]).length>1e-4]
        if (P[0]-P[-1]).length<1e-3: P.pop()
        n=len(P); vs=[]
        for i in range(n): d=(P[(i+2)%n]-P[i-2]).normalized(); v=Vector((-d.y,d.x,0))*w/2; vs+=[p for p in(P[i]+v,P[i]-v)]
        fs=[(2*i,2*i+1,(2*i+3)%(2*n),(2*i+2)%(2*n)) for i in range(n)]; me=bpy.data.meshes.new('r'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('r',me); S.collection.objects.link(o); me.materials.append(m)
    # ---- things that stand on the worlds ----
    def lolly(c,h=1.5,r=.52): cyl((0,0,h/2),.05,h,mat('#fff6e6',.5),bev=0); b=snap(); cyl((0,0,0),r,.17,swirlmat(c,'#fff8f0'),bev=.07); torus((0,0,0),r*.97,.06,mat(c,.15,.9)); grp(b,(0,0,h+r*.8),(66,0,0))
    def gum(c): lathe(smoothprof([(.42,0),(.45,.12),(.36,.42),(.2,.62),(0,.66)]),mat(c,.35,.4,sss=.3,noise=.5,nscale=30))
    def donut(c): torus((0,0,.2),.42,.21,mat('#e2a45c',.6,.1)); torus((0,0,.26),.42,.20,mat(c,.15,.9)); q=random.Random(2); [tube([(.42*math.cos(a)-.05,.42*math.sin(a),.47),(.42*math.cos(a)+.05,.42*math.sin(a)+q.uniform(-.05,.05),.47)],.022,mat(q.choice(['#ffffff','#ffd23c','#4bd3ff','#8a4bff']),.3)) for a in[i*.48 for i in range(13)]]
    def cake(c,c2): lathe([(0,0),(.55,0),(.72,.55),(0,.55)],stripes(c2,'#fff6e6',22)); [ball((0,0,.62+.28*i),(.74-.19*i,.74-.19*i,.24),mat(c,.35,.4,sss=.2)) for i in range(4)]; ball((0,0,1.72),.15,mat('#ff2f4d',.1,1))
    def crystals(cs,seed=1,k=1):
        q=random.Random(seed)
        for i in range(6): a=i*1.05+q.uniform(-.2,.2); t=0 if i==0 else q.uniform(16,34); h=(1.7 if i==0 else q.uniform(.7,1.15))*k; r=h*.17; b=snap(); m=mat(cs[i%len(cs)],.08,1,sss=.3,emit=.22); cyl((0,0,h*.36),r*.8,h*.72,m,r2=r,bev=.015,seg=6); cyl((0,0,h*.86),r,h*.28,m,r2=.01,bev=.01,seg=6); grp(b,(.30*k*(i>0)*math.cos(a),.30*k*(i>0)*math.sin(a),-.05),(math.degrees(-math.sin(a))*t/57.3,math.degrees(math.cos(a))*t/57.3,0))
    def snowlump(): [ball((x,y,0),(r,r,r*.7),mat('#f2fbff',.7,.1,sss=.3)) for x,y,r in((0,0,.42),(.4,.05,.28),(-.36,-.04,.25))]
    def igloo():
        w=mat('#e9f8ff',.45,.4,sss=.3); ball((0,0,0),(1.0,1.0,.95),w); l=mat('#8fd4f0',.6)
        for z in(.22,.48,.70): r=math.sqrt(max(0,1-(z/.95)**2)); torus((0,0,z),r+.0,.016,l)
        cyl((0,-1.0,.0),.44,.6,w,(90,0,0),bev=.05); cyl((0,-1.28,.0),.31,.12,mat('#234a86',.8,0),(90,0,0),bev=0)
    def tree2(c,c2,h=1.3,seed=0): tube([(0,0,0),(.12,0,h*.5),(-.04,0,h)],.1,mat('#7b4bd0',.6,.2),[1.3,.9,.7]); ball((-.04,0,h+.25),(.6,.6,.46),mat(c,.4,.4,sss=.2)); q=random.Random(seed); [ball(((.55*math.cos(a)-.04),.55*math.sin(a),h+.3+.2*math.sin(a*2)),.11,mat(c2,.25,.6,emit=.3)) for a in[i*.9+seed for i in range(7)]]
    def shroom(c,k=1): lathe(smoothprof([(.16,0),(.12,.3),(.11,.62)]),mat('#fff1dc',.6,.1)); lathe(smoothprof([(.10,.56),(.46,.54),(.5,.66),(.34,.9),(0,1.0)]),mat(c,.25,.7,sss=.2)); [ball((.34*math.cos(a),.34*math.sin(a),.86),(.075,.075,.045),mat('#fffbe6',.3,emit=.4)) for a in[i*1.25 for i in range(5)]]; ball((0,0,1.0),(.09,.09,.03),mat('#fffbe6',.3,emit=.4))
    def fern(c): [tube([(0,0,0),(.28*math.cos(a),.28*math.sin(a),.62),(.62*math.cos(a),.62*math.sin(a),.66),(.72*math.cos(a),.72*math.sin(a),.40)],.075,mat(c,.4,.4),[1,1.1,.8,.2]) for a in[i*math.pi*2/7 for i in range(7)]]
    def eyeplant(c): tube([(0,0,0),(.16,0,.5),(0,0,1.0)],.07,mat(c,.4,.4)); ball((0,-.02,1.16),.27,mat('#ffffff',.15,.8)); ball((0,-.20,1.20),(.15,.1,.15),mat('#ff7a1a',.2,.6)); ball((0,-.275,1.22),(.08,.05,.09),mat(INK,.1,.9)); [ball((.22*math.cos(a),.22*math.sin(a),.05),(.2,.1,.05),mat(c,.4,.4),(0,0,math.degrees(a))) for a in(0,1.5,3.1,4.6)]
    def spike(h=1.3): b=mat('#c2527f',.6,.2,noise=.8,nscale=3); [cyl((x,y,k*h/2),.24*k,k*h,b,(rx,ry,0),r2=.02,bev=.01,seg=7) for x,y,k,rx,ry in((0,0,1,0,4),(.26,.06,.62,0,16),(-.24,-.03,.55,0,-14))]
    LAVA=lambda:mat('#ff5a08',.35,.4,emit=.55,col2='#ffb01f',nscale=1.6)
    def volcano():
        lathe(smoothprof([(1.85,-.03),(1.35,.35),(.9,1.0),(.58,1.62),(.44,1.7),(.36,1.55),(0,1.5)]),mat('#6b2a4e',.7,.1,noise=.9,nscale=2.4,col2='#8a3350')); cyl((0,0,1.6),.42,.05,LAVA(),bev=0)
        for a,l in((-1.9,1),(-.9,.75),(3.6,.65),(.2,.55)): P=[(.40,1.68),(.52,1.69),(.66,1.46),(.93,1.02),(1.38,.41),(1.75,.09)]; P=P[:2+round(4*l)]; tube([(r*math.cos(a+.08*math.sin(i*2)),r*math.sin(a+.08*math.sin(i*2)),z) for i,(r,z) in enumerate(P)],.11,LAVA(),[.8,1,1.05,1.1,1.3,1.6][:len(P)])
    def lavapool(): torus((0,0,.0),.62,.09,mat('#54203f',.7,.1)); cyl((0,0,.03),.6,.05,LAVA(),bev=0); [ball((x,y,.06),r,LAVA()) for x,y,r in((.2,.1,.12),(-.22,-.1,.09))]
    def ufo():
        """Crash-landed, nose down, in the hole it made."""
        torus((0,0,.0),1.45,.26,mat('#6d4a3c',.9,0,noise=.8,nscale=4)); cyl((0,0,.02),1.35,.06,mat('#4a3040',.95,0),bev=0); b=snap()
        lathe(smoothprof([(0,-.34),(.6,-.32),(1.3,-.02),(1.42,.08),(1.25,.2),(.7,.38),(0,.42)]),mat('#c4cbe6',.18,.7,.7)); torus((0,0,.08),1.40,.07,mat('#ff5fb8',.2,.8)); [ball((1.08*math.cos(a),1.08*math.sin(a),.27),.12,mat(c,.2,.7,emit=1.2)) for a,c in[(i*math.pi/5,['#ffe14d','#4bf0ff','#ff6fd0'][i%3]) for i in range(10)]]; ball((0,0,.42),(.62,.62,.55),mat('#58e6c8',.05,1,sss=.2)); ball((-.2,-.44,.72),(.09,.04,.14),mat('#ffffff',.1,emit=1),(0,25,0)); grp(b,(0,.05,.52),(16,-22,0))
    def pondice(): cyl((0,0,.02),1.9,.05,mat('#7fe0f7',.05,1,col2='#b6f1ff',nscale=.8),bev=0).scale=(1,.62,1); torus((0,0,.03),1.9,.13,mat('#f2fbff',.6,.2,sss=.3)).scale=(1,.62,1)
    THEME=dict(
     candy=dict(top=('#ff8fcb','#ff7abf'),path=('#fff3df','#ffe6c4'),edge='#e8468f',body=lambda:stripes('#ff5fae','#ffd9ec',1.15,'z',.3,.6),drip=.85,mid=[(lambda:cake('#fff4dc','#36c6f0'),-195,30,1.0),(lambda:donut('#8a5bff'),15,120,.95)],keep=[(200,20,88),(0,0,70)],bits=[lambda:lolly('#ff3f6e'),lambda:lolly('#22c3e8',1.2,.45),lambda:lolly('#8a4bff',1.3,.42),lambda:gum('#ffd23c'),lambda:gum('#4be08a'),lambda:gum('#ff5a4d'),lambda:gum('#36c6f0'),lambda:donut('#ff5fa8'),lambda:gum('#b06bff')]),
     ice=dict(top=('#dff6ff','#c4ecff'),path=('#f7f3ff','#e8e2ff'),edge='#5b7cf0',body=lambda:mat('#39a9ee',.2,.8,sss=.2,noise=.5,nscale=1.2,col2='#6fd8ff'),drip=1.15,mid=[(pondice,40,45,.86),(igloo,-225,10,.78)],bits=[lambda:crystals(['#4bd8ff','#8f7bff','#7af0ff']),lambda:crystals(['#c07bff','#ff8fe6','#8f7bff'],4),lambda:crystals(['#3fe0d0','#4bb8ff'],7,.8),snowlump,snowlump]),
     lava=dict(top=('#8a3558','#7a2d52'),path=('#ffd9a0','#ffc987'),edge='#ff7a1a',body=lambda:crack('#4a1a3c','#ff5a08'),drip=.9,mid=[(volcano,-85,40,.84)],keep=[(170,70,92)],bits=[spike,lambda:spike(1.0),lavapool,lambda:shroom('#ff5a2d'),lambda:shroom('#ffb01f'),lambda:shroom('#ff8fd0'),lambda:crystals(['#ff7a1a','#ff3f6e','#ffc42e'],3)],icing=lambda:LAVA()),
     jungle=dict(top=('#3fd18a','#2fbf86'),path=('#f6f0c4','#ece2a6'),edge='#149a6e',body=lambda:mat('#8b5bd8',.6,.2,noise=.6,nscale=1.3,col2='#6a43c0'),drip=1.0,mid=[(ufo,30,40,.80)],bits=[lambda:tree2('#ff5fa8','#ffe14d'),lambda:tree2('#19c3c9','#ff9fe0',1.0,2),lambda:tree2('#ff9a2f','#fff3b0',1.15,4),lambda:shroom('#ff4f6e'),lambda:shroom('#a45cff'),lambda:fern('#b6f03c'),lambda:fern('#17b37f'),lambda:eyeplant('#7ee03a')]))
    FR=(1160,960,-440)   # each world's picture: 1160 x 960 units, its top 440 above the world's middle
    def world(w):
        T=THEME[w]; reset(); setup(int(os.environ.get('SM','8'))); cx,cy=WORLDS[w]['at']; line=WORLDS[w]['line']
        island(w,mat(T['top'][0],.7,.1,col2=T['top'][1],nscale=.7),T['body'](),T['drip'],rough=.25 if w in('lava','jungle') else .05,icing=T['icing']() if 'icing' in T else None)
        ribbon(line,cx,cy,1.22,.012,mat(T['edge'],.8,0)); ribbon(line,cx,cy,1.06,.02,mat(T['path'][0],.85,0,col2=T['path'][1],nscale=1.4))
        O=outline(w,0); inside=lambda x,y,m:math.hypot(x/100,y/100/SE)<min(O,key=lambda q:abs(q[0]-math.atan2(-y/SE,x)))[1]+m
        done=[]
        def stand(f,x,y,s,r=0): b=snap(); f(); grp(b,E3(x,y),(0,0,r),s)
        for f,x,y,s in T['mid']: stand(f,x,y,s); done.append((x,y,62*s if f not in(pondice,volcano,ufo) else (150 if f is ufo else 170)*s))
        done+=T.get('keep',[])
        q=random.Random(dict(candy=5,ice=8,lava=3,jungle=12)[w]); L=[(x-cx,y-cy) for x,y in line[::4]]; n=0
        for _ in range(3000):
            x,y=q.uniform(-520,520),q.uniform(-330,330); s=q.uniform(.46,.72); dp=min(math.dist((x,y),p) for p in L)
            if not inside(x,y,.55) or dp<74 or any(math.hypot(x-a,(y-b)*1.35)<r+30 for a,b,r in done): continue
            tall=any(30<y-p[1]<120*s+44 and abs(x-p[0])<85 for p in L); f=q.choice(T['bits'])
            if tall and f not in(snowlump,lavapool): s=min(s,.34)
            stand(f,x,y,s,q.uniform(-25,25)); done.append((x,y,72*s)); n+=1
            if n>46: break
        space_light(); W_,H_,t=FR; dg=bpy.context.evaluated_depsgraph_get(); dg.update(); d=Vector((0,-CE,SE)); mid=t+H_/2
        for k,v in nodes.items():
            if v['world']==w:
                hit,l,*_=S.ray_cast(dg,Vector(E3(v['x']-cx,v['y']-cy))+d*30,-d)
                if hit and l.z>.06: print('hidden',k,round(l.z,2))
        cam((0,-mid/100*SE,-mid/100*CE),W_/100,ELEV,0,dist=40); c=S.camera.data; c.ortho_scale=max(W_,H_)/100; Q=float(os.environ.get('Q','.6')); render('w-'+w,int(W_*Q),int(H_*Q))
    # ---- floating things: each its own picture, so the page can bob it ----
    def planet(m,r=1): return ball((0,0,0),r,m,(-32,-16,0),seg=96)
    def craters(c,seed,k=9,r=1.0):
        q=random.Random(seed)
        V=[]
        for i in range(k*4):
            v=Vector((q.uniform(-1,1),-q.uniform(.25,1),q.uniform(-.7,1))).normalized(); s=q.uniform(.09,.2)
            if len(V)>=k or any((v-u).length<s+t+.08 for u,t in V): continue
            V.append((v,s)); o=ball(v*r*.985,(s,s,.03),mat(c,.6,.1),seg=32); o.rotation_euler=v.to_track_quat('Z','Y').to_euler(); t=torus(v*r*.985,s,.03,mat(c,.5,.2)); t.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    def ring(m,R=1.55,w=.34,tilt=(-27,-17,0)): b=snap(); lathe([(R-w,0),(R-w,.03),(R,.03),(R,0),(R-w,0)],m,seg=128); return grp(b,(0,0,0),tilt)
    def ticketplanet():
        g=go(); planet(mat('#ffb61c',.18,.8,.45,col2='#ffd75a',nscale=1.4)); craters('#e8930c',4,8); ring(mat('#ff4f8f',.2,.8),1.62,.16); ring(mat('#fff0b8',.2,.8),1.42,.13)
        b=snap(); ticket(); e=grp(b); bpy.context.view_layer.update(); hs=max((o.matrix_world@Vector(c)).x for o in bpy.data.objects if o.parent is e and o.type in('MESH','CURVE','FONT') for c in o.bound_box); e.scale=(.80/hs,)*3; e.location=(0,.2,1.62)
        box((0,-1.3,-.06),(2.1,.12,.56),mat('#1f2a6b',.6,.1),rot=(-42,0,0),bev=.05); box((0,-1.27,-.09),(2.24,.1,.70),g,rot=(-42,0,0),bev=.06); text('TICKETS',.40,mat('#fff3d6',.8,0),(0,-1.35,-.01),(48,0,0),.004,FONT)
    def market():
        planet(mat('#a98bff',.5,.3,col2='#8f6cf2',nscale=1.6)); craters('#7a55e0',6,9); b=snap()
        box((0,0,.35),(1.3,.8,.7),stripes('#22c98a','#fff6e6',3,'x'),bev=.04); box((0,-.1,.74),(1.5,1.0,.08),wood(),bev=.03); [cyl((s*.6,y,1.1),.05,.7,mat('#fff6e6'),bev=0) for s in(-1,1) for y in(-.35,.35)]; box((0,-.05,1.52),(1.65,1.2,.1),stripes('#22c98a','#fff6e6',3,'x'),rot=(16,0,0),bev=.03)
        for x,c in((-.4,'#ff4f6e'),(-.12,'#ffc42e'),(.16,'#36c6f0'),(.42,'#ff8fcb')): ball((x,-.25,.88),.12,mat(c,.2,.8))
        grp(b,(0,-.05,.86),None,.92)
    def twin(a,b_): planet(stripes(a,b_,2.4,'z',.3,.5)); 
    def pad():
        cyl((0,0,.06),.95,.14,mat('#2b2f6b',.4,.5),bev=.05); cyl((0,0,.15),.78,.05,stripes('#ffc42e','#2b2f6b',16),bev=0); cyl((0,0,.17),.60,.06,mat('#eef1ff',.4,.4),bev=.02); [ball((.88*math.cos(a),.88*math.sin(a),.15),.07,mat('#6ff6ff',.2,emit=2)) for a in[i*math.pi/5 for i in range(10)]]
    def ship():
        w=mat('#f6f8ff',.2,.8); r=mat('#ff2f4d',.15,.9); b=mat('#ffc42e',.2,.8,.2); P=smoothprof([(.34,.40),(.5,.62),(.6,1.0),(.56,1.5),(.40,1.98),(.18,2.36),(0,2.5)]); lathe([(0,.4),*P],w); T=[(q[0]+.018,q[1]) for q in P if q[1]>=1.72]; lathe([(T[0][0]-.05,T[0][1]-.01),*T],r); lathe([(q[0]+.014,q[1]) for q in P if .6<=q[1]<=.78],r); lathe([(.24,.2),(.38,.18),(.36,.4),(.2,.42)],mat('#c9d2e2',.2,.5,.8))
        for a in(-8,188,90): flat([(.42,1.0),(.64,.88),(.9,.5),(.92,.12),(.68,.26),(.36,.5)],.09,r,(0,0,0),(0,0,a),.035)
        torus((0,-.55,1.28),.24,.055,b,(84,0,0)); ball((0,-.50,1.28),(.23,.08,.23),mat('#58d8ff',.05,1))
    def spc(kind):
        w=mat('#ffffff',.25,.6); c={'rocket':'#10b9b0','wheel':'#7b3ff2'}[kind]; cyl((0,0,.05),1,.14,mat('#ffffff',.3,.6),bev=.05); cyl((0,0,.12),.86,.1,mat(c,.25,.8),bev=.03); z=.2
        if kind=='rocket':
            lay=lambda p,m,d=.08,k=0:flat(p,d,m,(0,0,z+k),(-90,0,-32),.02); b=[(.0,.62),(.13,.44),(.19,.2),(.19,-.14),(.12,-.30),(-.12,-.30),(-.19,-.14),(-.19,.2),(-.13,.44)]; lay([(.12,.06),(.42,-.22),(.42,-.44),(.1,-.24),(-.1,-.24),(-.42,-.44),(-.42,-.22),(-.12,.06)],mat('#ff3b57',.2,.8),.07); lay(b,w,.1,.03); lay([(.1,-.36),(0,-.66),(-.1,-.36)],mat('#ffc42e',.2,.8),.08)
            a=math.radians(-32); ball((.18*-math.sin(a),.18*math.cos(a),z+.10),(.09,.09,.05),mat('#2f7df5',.1,.9))
        else:
            ball((0,0,z),(.24,.24,.12),go()); t=torus((0,0,z),.52,.03,w); [ball((.52*math.cos(a),.52*math.sin(a),z+.02),(.15,.15,.1),mat(q,.15,.8)) for a,q in((.6,'#ff5fa8'),(.6+math.pi,'#3fe0f0'))]
    def gate():
        """The wormhole's rim; its swirl is drawn turning inside it."""
        b=snap(); torus((0,0,0),1,.15,mat('#7b3ff2',.2,.9)); torus((0,0,.08),1.0,.09,go()); [ball((math.cos(a),math.sin(a),.17),.075,mat('#8ffbff',.2,emit=1.5)) for a in[i*math.pi/6 for i in range(12)]]; grp(b,(0,0,0),(40,0,0))
    PL=dict(gate=(gate,560),ticketplanet=(ticketplanet,900),market=(market,700),twin_a=(lambda:twin('#ff5fa8','#ffc2e0'),380),twin_b=(lambda:twin('#19c3d9','#a8f4ff'),380),pad=(pad,420),ship=(ship,420),
     p_ring=(lambda:(planet(mat('#ff8a3c',.4,.4,col2='#ffb05c',nscale=1.1)),ring(mat('#8ff0ff',.25,.7),1.65,.42)),520),p_band=(lambda:planet(stripes('#5b5bf0','#9fb0ff',1.7,'z',.4,.4)),400),p_green=(lambda:(planet(mat('#4be08a',.5,.3,col2='#19b8a0',nscale=1.5)),craters('#12a07c',9)),400),p_pink=(lambda:(planet(mat('#ff6fb8',.45,.3)),craters('#e0438f',12,10)),400),p_lemon=(lambda:(planet(stripes('#ffd23c','#fff0a8',2.2,'z',.4,.4)),ring(mat('#ff6fb8',.25,.7),1.5,.2,(-24,20,0))),460),rock=(lambda:ball((0,0,0),(1,.8,.75),mat('#8f6fb0',.8,.05,noise=1,nscale=1.6,col2='#6f5296')),240),
     sp_rocket=(lambda:spc('rocket'),260),sp_wheel=(lambda:spc('wheel'),260))
    if 'world' in sys.argv: [world(w) for w in sys.argv[2:]]
    if 'bits' in sys.argv:
        for k in(sys.argv[2:] or PL):
            f,px=PL[k]; reset(); setup(int(os.environ.get('SM','24'))); f(); bpy.context.view_layer.update()
            try: w,h=fit(ELEV if k not in('ship',) else 12,0)
            except Exception as e: print(k,e); continue
            space_light() if k[:3]!='sp_' else lights(); m=max(w,h); k_=float(os.environ.get('K','1')); render(k.replace('sp_','sp-'),int(px*k_*w/m)+4,int(px*k_*h/m)+4)
