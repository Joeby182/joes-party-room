from props import *
def at(f,loc,s=1,rot=None):
    b=snap(); f(); return grp(b,loc,rot,s)
def ground(c='#6cc250',c2='#5fb546',y0=-30,y1=60): box((0,(y0+y1)/2,-.5),(120,y1-y0,1),mat(c,.9,0,col2=c2,nscale=.35),bev=0)
def bunting(p,q,n=16,sag=1.0,s=.42):
    cs=[R,Y,B,G,P]; pts=[]
    for i in range(n+1): t=i/n; pts.append(tuple(p[k]+(q[k]-p[k])*t-(sag*4*t*(1-t) if k==2 else 0) for k in range(3)))
    curve(pts,.025,mat('#ffffff'))
    for i in range(n): a=[(pts[i][k]+pts[i+1][k])/2 for k in range(3)]; flat([(-s/2,0),(s/2,0),(0,-s*1.15)],.02,mat(cs[i%5],.6),a)
def skyc(top='#3fa9f5',bot='#c9efff',z=.5):
    pass
def fairset(y=0):
    at(bigwheel,(-2.6,14+y,5.6),1.55); at(helter,(4.6,9+y,0),1.12); at(carousel,(1.7,13+y,0),1.25); at(tent_red,(-5.4,7.5+y,0),1.35); at(tent_blue,(1.2,19+y,0),1.7); at(tent_red,(6.8,16+y,0),1.5); at(tent_blue,(-7.5,13+y,0),1.5)
    for x,yy,s in((-3.2,7.6,1),(7.3,6.5,1.25),(3.0,10,.8),(-8.5,8.5,1.4),(9,11,1.6),(-1,20,1.4),(-4,22,1.8),(5,23,1.8)): at(tree,(x,yy+y,0),s)
def clouds(z=11,y=30):
    for x,q,s in((-7,0,1.5),(4,2.6,1.9),(9,-1.5,1.3),(-3,5,1.2),(1,9,1.6),(-8,10,1.7)): at(cloud,(x,y,z+q),s)
def pcam(loc,tgt,lens): 
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); S.collection.objects.link(o); S.camera=o; c.lens=lens; o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def fair():
    ground(); fairset(); clouds(); bunting((-5,3,7.6),(1,3,7.9),14,.9); bunting((1,3,7.9),(6,3,7.4),13,.9)
    box((0,4,0.005),(2.6,20,.02),mat('#ecd6a2',.9,0,col2='#e2c88e',nscale=1.5),bev=0); pcam((0,-9,4.6),(0,6,3.1),30)
def sky():
    ground(); fairset(2); clouds(12,34); at(cloud,(-3,34,24),2); at(cloud,(5,34,29),1.6); pcam((0,-10,2.6),(0,6,8.8),26)
def stallbg():
    box((0,3,4),(14,.2,12),stripes('#ffe9b8','#ffd27a',1.1,'x'),bev=0); 
    for z in(5.4,): box((0,2.6,z),(12,.9,.16),wood('#b9743a'))
    for i,(f,x) in enumerate(((D['pl_alien'][0],-3.4),(D['pz_teddy'][0],-1.7),(D['bob_yellow'][0],0),(D['pl_penguin'][0],1.7),(D['pl_uni'][0],3.4))): at(f,(x,2.4,5.48),.62)
    st=stripes(R,C,.9,'x'); box((0,-.6,7.9),(12,4.5,.12),st,rot=(20,0,0),bev=0); [ball((-5.55+i*.555,-2.72,7.02),(.28,.09,.32),mat(R if i%2==0 else C,.6)) for i in range(21)]
    [ball((-4.2+i*.7,-2.6,6.45-.18*math.sin(i*1.57+.7)**2),.1,mat('#fff0a8',.2,emit=3)) for i in range(13)]
    [cyl((s*3.7,-1.2,3),.16,12,stripes(R,C,.9,'z'),bev=0) for s in(-1,1)]
    box((0,-1.6,-2.2),(12,3.0,4),stripes(R,C,.9,'x'),bev=.05); box((0,-1.7,-.12),(12,3.5,.24),wood(),bev=.06); pcam((0,-14,4.4),(0,0,2.55),44)
def bigtop():
    lathe([(16,0),(16,7.5),(1.5,21)],stripes('#d8322c','#fbe6c0',36),(0,4,0)); box((0,4,-.5),(60,60,1),mat('#dba95c',.95,0,col2='#cf9b4d',nscale=1),bev=0); torus((0,3,.2),5.6,.42,stripes(R,Y,36))
    for r in range(4):
        box((0,14.2+r*1.0,.3+r*1.0),(24,.9,1.1),mat('#7b2d2a',.7),bev=0)
        for i in range(19): x=(i-9)*1.05+.5*(r%2); q=random.Random(i*7+r*31); ball((x,14+r,1.95+r),(.42,.4,.46),mat(q.choice(SK),.6),seg=24); ball((x,14.15+r,1.1+r),(.52,.4,.5),mat(q.choice([R,B,G,Y,P,V]),.6),seg=24); ball((x,14.12+r,2.1+r),(.44,.4,.4),mat(q.choice(HA),.8),seg=24)
    [ball((15.6*math.cos(a),4+15.6*math.sin(a),7.4),.2,mat('#fff0a8',.2,emit=4)) for a in [i*math.pi/28 for i in range(57)]]
    [cyl((s*5.4,9,8),.2,16,stripes(R,C,.6,'z'),bev=0) for s in(-1,1)]; bunting((-5.4,9,9.6),(5.4,9,9.6),16,1.4,.7)
    pcam((0,-10.5,5),(0,5,5.4),25)
def table():
    for i in range(7): box((-4.5+i*1.5,0,0),(1.47,24,.3),mat(['#d79a5a','#cf9150','#dba062'][i%3],.55,.25,noise=.35,nscale=2.2,col2='#c4874a'),bev=.05)
    pcam((0,0,20),(0,.001,0),70)
def pond():
    ground(); fairset(4); clouds(11,34); w=box((0,-4,.1),(7.4,18,.5),mat('#2fa9e8',.06,.9,noise=.5,nscale=1.3,col2='#48bdf5'),bev=0)
    for s in(-1,1): box((s*3.85,-4,.3),(.5,18.4,.9),stripes(R,C,1,'y'),bev=.1)
    box((0,5.1,.3),(8.2,.5,.9),stripes(R,C,1,'x'),bev=.1); pcam((0,-10.5,9.6),(0,1.4,.4),30)
def ghostbg():
    box((0,4,4),(20,.3,16),mat('#4a2590',.8,.05,noise=.3,nscale=1.2,col2='#3d1d7a'),bev=0); box((0,0,-.5),(20,10,1),mat('#2b1450',.8),bev=0); [box((-9+i*.9,-.4,.06),(.3,2.6,.12),mat('#5b2a3e',.8)) for i in range(21)]; [box((0,-1.2+i*1.6,.18),(20,.12,.14),steel()) for i in(0,1)]
    for s in(-1,1): lathe(smoothprof([(0,8.5),(1.0,8.2),(1.5,6.5),(.9,3.4),(1.1,0),(1.3,-.1)]),mat('#7b2ff2',.7,.1),(s*4.4,2,0),24)
    at(ghost,(-2.2,3.4,6.1),.8,(0,14,0)); at(ghost,(2.0,3.4,7.6),.6,(0,-16,0)); at(ghost,(2.6,3.4,4.9),.4)
    [ball((-2.9+i*.72,2.4,9.4-.5*abs(math.sin(i*.9))),.12,mat(c,.2,emit=2.5)) for i,c in enumerate([Y,P,G,Y,P,G,Y,P,G])]; pcam((0,-14,5.0),(0,2,4.2),40)
def cab():
    box((0,3,4),(9,.2,14),mat('#ff86bd',.6,.1),bev=0); [ball((-4+i*1.0+(.5 if j%2 else 0),2.88,-1+j*.9),(.16,.03,.16),mat('#ffd1e6',.6)) for i in range(9) for j in range(14)]; box((0,-4,-.3),(9,14.2,.6),mat('#7b3ff2',.4,.3),bev=0); [box((s*3.6,0,4),(.3,6.2,14),mat('#ff6fb0',.4,.3),bev=0) for s in(-1,1)]
    box((0,1,8.3),(7,.16,.2),steel(),bev=.03); box((0,-1,8.3),(7,.16,.2),steel(),bev=.03); [ball((s*3.4,-3,z),.13,mat('#fff0a8',.2,emit=3)) for s in(-1,1) for z in [i*.7-1 for i in range(16)]]; pcam((0,-13,6.4),(0,0,3.6),38)
def dodge():
    box((0,4,-.5),(30,30,1),mat('#39406a',.12,.8,noise=.05,nscale=2,col2='#434b7a'),bev=0); [box((x,4,.004),(.07,30,.01),mat('#6b76b0',.3),bev=0) for x in range(-9,10,3)]; [box((0,y,.004),(30,.07,.01),mat('#6b76b0',.3),bev=0) for y in range(-10,20,3)]
    box((0,11,.7),(22,.5,1.4),stripes(R,C,.5,'x'),bev=.1); [box((s*7.2,3,.7),(.5,17,1.4),stripes(R,C,.5,'y'),bev=.1) for s in(-1,1)]; [cyl((x,11,4),.14,8,mat(Y,.3,.5),bev=0) for x in(-7,0,7)]; box((0,11,7.6),(22,.4,1.5),mat(V,.4,.4),bev=.1); [ball((-7+i*.7,10.7,7.6+.5*(1 if i%2 else -1)),.13,mat('#fff0a8',.2,emit=4)) for i in range(21)]; at(tree,(-4,18,0),1.6); at(tent_red,(3.5,19,0),1.6); clouds(10,34); box((0,40,-.6),(90,58,1),mat('#6cc250',.9,0),bev=0); pcam((0,-10,8.2),(0,3.6,1.9),30)
def kiosk():
    ground(); fairset(2); clouds(11,34); [box((s*3.55,-3,3),(.9,.4,14),mat('#7fd8d0',.45,.3),bev=.05) for s in(-1,1)]; box((0,-3,8.2),(9,.4,1.5),mat('#7fd8d0',.45,.3),bev=.05); [ball((-3.1+i*.52,-3.3,7.5),(.26,.09,.3),mat(P if i%2 else '#ffffff',.6)) for i in range(13)]
    box((0,-6.0,-4.6),(12,.6,10.3),stripes('#7fd8d0','#eafcfa',1.2,'x'),bev=0); box((0,-4.6,.7),(12,3.6,.24),mat('#fff6e6',.2,.6),bev=.06); pcam((0,-13,4.6),(0,0,2.7),34)
SC=dict(fair=fair,sky=sky,stallbg=stallbg,bigtop=bigtop,table=table,pond=pond,ghostbg=ghostbg,cab=cab,dodge=dodge,kiosk=kiosk)
def skyworld():
    S.render.film_transparent=False; nt=S.world.node_tree; nt.nodes.clear(); N=nt.nodes; L=nt.links; o=N.new('ShaderNodeOutputWorld'); mx=N.new('ShaderNodeMixShader'); lp=N.new('ShaderNodeLightPath'); a=N.new('ShaderNodeBackground'); b=N.new('ShaderNodeBackground'); r=N.new('ShaderNodeValToRGB'); t=N.new('ShaderNodeTexCoord'); z=N.new('ShaderNodeSeparateXYZ')
    a.inputs[0].default_value=(*rgb('#cfe8ff'),1); a.inputs[1].default_value=.85; L.new(t.outputs['Generated'],z.inputs[0]); L.new(z.outputs[2],r.inputs[0]); e=r.color_ramp.elements; e[0].position=0; e[0].color=(*rgb('#c4edff'),1); e[1].position=.55; e[1].color=(*rgb('#2f9bf0'),1); L.new(r.outputs[0],b.inputs[0]); L.new(lp.outputs[0],mx.inputs[0]); L.new(a.outputs[0],mx.inputs[1]); L.new(b.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],o.inputs[0])
if __name__=='__main__':
    q=float(os.environ.get('Q','1'))
    for n in sys.argv[1:] or SC:
        reset(); setup(int(os.environ.get('SM','48'))); skyworld()
        try:
            SC[n]()
            if n in('ghostbg','cab','table','stallbg','bigtop'): # indoor-ish: soft frontal light
                def L(loc,e,sz,c,tgt): l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=sz; l.color=rgb(c); o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
                L((-4,-7,8) if n=='bigtop' else (-5,-12,14),dict(ghostbg=1300,table=2600,bigtop=3600).get(n,3000),4,'#fff0d8',(0,2,3))
            else:
                l=bpy.data.lights.new('l','SUN'); l.energy=3.4; l.angle=.12; l.color=rgb('#fff0d0'); o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.rotation_euler=(Vector((5,6,-8))).to_track_quat('-Z','Y').to_euler()
            render('bg-'+n,int(780*q),int(1560*q))
        except Exception as e: import traceback; traceback.print_exc()
