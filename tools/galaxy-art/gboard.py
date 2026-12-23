# The Galaxy board's own small pictures: its spaces and the things you can buy. Run from the art folder:  OUT=xb SM=40 python gboard.py [names]
# Then pack.py; they load as gx-<name>.webp.
import sys,os; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[os.path.join(H,'../funfair-art'),H]
want=sys.argv[1:]; sys.argv=[sys.argv[0]]
from gprops import *
import gprops
ELEV=50; D={}
def pic(px=300,el=12,az=0):
    def w(f): D[f.__name__]=(f,px,el,az); return f
    return w
def disc(c): cyl((0,0,.05),1,.14,mat('#ffffff',.3,.6),bev=.05); cyl((0,0,.12),.86,.1,mat(c,.25,.8),bev=.03)
flatp=lambda p,m,d=.07,r=0,z=.19: flat(p,d,m,(0,0,z),(-90,0,r),.015)
W=lambda: mat('#ffffff',.3,.6)
@pic(260,ELEV)
def sp_bin(): # a black hole: a swirl running into the dark
    disc('#e2342d'); cyl((0,0,.19),.24,.06,mat('#120a2a',.2,.9),bev=.02)
    for q in range(3): curve([((.30+.34*i/24)*math.cos(i*.13+q*2.094),(.30+.34*i/24)*math.sin(i*.13+q*2.094),.2) for i in range(25)],.075,W())
@pic(260,ELEV)
def sp_helter(): # a wormhole: rings inside rings
    disc('#ff8a1f'); torus((0,0,.19),.60,.075,W()); torus((0,0,.19),.38,.07,mat('#8ffbff',.2,.6,emit=.6)); torus((0,0,.19),.17,.065,W())
@pic(260,ELEV)
def sp_tent(): # a flying saucer with a question
    disc('#ff5fa8'); lay=lambda p,m,d=.08,z=.19: flat(p,d,m,(0,0,z),(-90,0,0),.02); e=lambda cx,cy,a,b,n=40:[(cx+a*math.cos(t*2*math.pi/n),cy+b*math.sin(t*2*math.pi/n)) for t in range(n)]
    lay(e(0,.2,.34,.34),mat('#8ffbff',.15,.8)); lay(e(0,.02,.68,.24),W(),.1,.21); [ball((x,-.0,.30),(.075,.075,.05),mat(c,.2,.8)) for x,c in((-.4,Y),(-.13,R),(.13,B),(.4,G))]; lay([(-.26,-.24),(.26,-.24),(.42,-.66),(-.42,-.66)],mat('#ffe88a',.3,.5),.05)
@pic(260,ELEV)
def sp_stall(): # the market moon: a crescent and a coin bag's worth of token
    disc('#3fae49'); n=36; o=[(.62*math.cos(a),.62*math.sin(a)) for a in[math.radians(50+260*i/n) for i in range(n+1)]]; i_=[(.24+.50*math.cos(a),.02+.50*math.sin(a)) for a in[math.radians(292-224*i/n) for i in range(n+1)]]; flatp(o+i_,W(),.1); cyl((.24,0,.21),.24,.09,gold(),bev=.03)
# ---- what the market moon sells
@pic(300)
def fuel(): # rocket fuel, for two dice
    lathe(smoothprof([(0,0),(.62,0),(.68,.1),(.68,1.3),(.55,1.5),(.2,1.55),(.2,1.75),(0,1.75)]),mat('#ff3b57',.2,.9)); [torus((0,0,z),.69,.06,steel()) for z in(.2,1.22)]; cyl((0,0,1.86),.26,.2,mat(N,.3,.6),bev=.04); torus((.42,0,1.6),.2,.06,steel(),rot=(90,0,0))
    flat([(0,.42),(.2,.16),(.3,-.06),(.24,-.3),(0,-.4),(-.24,-.3),(-.3,-.06),(-.12,.06)],.06,mat(Y,.2,.7,emit=.3),(0,-.69,.72),None,.02); flat([(0,.12),(.12,-.08),(.1,-.28),(-.1,-.28),(-.12,-.08)],.06,mat('#ff7a1a',.2,.7),(0,-.74,.66),None,.02)
@pic(300)
def starmap(): # pick your own number
    box((0,0,.8),(1.9,.08,1.35),mat('#2c1a78',.6,.2),bev=.02); [cyl((s*.98,0,.8),.12,1.6,gold(),bev=.03) for s in(-1,1)]; [ball((s*.98,0,z),.15,mat(R,.2,.8)) for s in(-1,1) for z in(-.02,1.62)]
    P_=[(-.65,.35),(-.25,.95),(.2,.6),(.62,1.12)]; tube([(x,-.07,z) for x,z in P_],.028,mat('#8ffbff',.2,emit=.9)); [flat(star(5,.17,.08),.06,mat(Y,.2,.7,emit=.4),(x,-.08,z),None,.01) for x,z in P_[:3]]; torus((.62,-.08,1.12),.2,.05,mat(R,.2,.8),rot=(90,0,0)); ball((.62,-.08,1.12),.09,mat(R,.2,.8))
@pic(420,14)
def ufo(): # a lift to the ticket planet
    saucer('#c9d0ea',1.35,.45,1.5); torus((0,0,.58),1.31,.09,mat('#ff5fb8',.2,.8)); alienhead(0,-.1,1.22,.62); dome((0,0,.95),(.74,.74,.86)); torus((0,0,.94),.72,.06,gold())
@pic(300,28)
def goo(): # slippery space slime
    m=mat('#4fd83a',.06,1,sss=.25,col2='#8df25e',nscale=1.6); [ball((x,y,.06),(r,r*.85,.2),m) for x,y,r in((0,0,.8),(.7,.12,.42),(-.68,-.12,.46),(.25,-.55,.42),(-.3,.5,.44),(.95,-.4,.16),(-1.02,.3,.14))]; ball((-.1,0,.2),(.42,.4,.24),m); eyes(-.1,.36,.15,'idle',.17); [ball((x,y,.26),r,m) for x,y,r in((.55,.1,.12),(.3,-.5,.09))]
@pic(300)
def porter(): # the teleporter: swap places
    cyl((0,0,.1),.95,.22,mat(N,.35,.6),bev=.05); torus((0,0,.22),.86,.06,gold()); cyl((0,0,2.3),.95,.22,mat(N,.35,.6),bev=.05); torus((0,0,2.18),.86,.06,gold()); cyl((0,0,1.2),.82,1.98,mat('#7ff4ff',.05,1,alpha=.38,emit=.35),bev=0); [torus((0,0,z),.83,.045,mat('#c9fbff',.2,emit=1.4)) for z in(.62,1.2,1.78)]; ball((0,0,2.5),(.4,.4,.2),mat('#ff5fb8',.15,.9,emit=.4)); [flat(p,.05,mat('#ffffff',.3,emit=.8),(x,-.84,1.2),None,.01) for x,p in((-.24,[(-.14,-.2),(.14,-.2),(0,-.46)]),(.24,[(-.14,.2),(.14,.2),(0,.46)]))]; [box((x,-.84,z),(.1,.05,.44),mat('#ffffff',.3,emit=.8),bev=.01) for x,z in((-.24,1.2),(.24,1.2))]
@pic(300)
def disco(): # everybody pays for the music
    ball((0,0,1),.85,mat('#dfe6f7',.08,.9,.95)); n=9
    for i in range(1,n):
        a=math.pi*i/n; r=.86*math.sin(a); k=max(6,int(26*math.sin(a)))
        for j in range(k):
            q=2*math.pi*(j+.5*(i%2))/k; 
            if math.sin(q)>.25: continue
            c=['#ffffff','#ffd84a','#ff7fc4','#6fe6ff','#ffffff','#b79bff'][(i*5+j*3)%6]; o=box((r*math.cos(q),r*math.sin(q),1+.86*math.cos(a)),(.19,.19,.04),mat(c,.06,1,.45,emit=.18),bev=.02); v=Vector((math.cos(q)*math.sin(a),math.sin(q)*math.sin(a),math.cos(a))); o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    cyl((0,0,1.92),.16,.16,gold(),bev=.03); torus((0,0,2.1),.13,.04,gold(),rot=(90,0,0))
@pic(300,14,20)
def duckbubble(): F['bob_gold'][0](); ball((0,-.38,1.12),(.78,.78,.82),mat('#d8f6ff',.02,1,alpha=.2)); torus((0,-.38,.55),.62,.07,mat('#ff9a3c',.2,.8)); ball((.55,-.38,1.75),.08,mat(R,.2,.8))
for k in(want or D):
    f,px,el,az=D[k]; reset(); setup(int(os.environ.get('SM','32'))); import lib; lib._sph.clear() if hasattr(lib,'_sph') else None; f(); bpy.context.view_layer.update(); w,h=fit(el,az); lights(); m=max(w,h); render('gx-'+k.replace('sp_','sp-'),int(px*w/m)+4,int(px*h/m)+4); print(k,flush=True)
