import bpy, math, os, sys, random
from mathutils import Vector, Matrix, Euler
S=bpy.context.scene
def rgb(h):
    h=h.lstrip('#'); h=h if len(h)==6 else ''.join(x*2 for x in h); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(((x/12.92) if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)
_sph={}
def reset():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
    for coll in (bpy.data.meshes,bpy.data.curves,bpy.data.materials,bpy.data.lights,bpy.data.cameras):
        for b in list(coll): coll.remove(b)
    _m.clear(); _sph.clear()
_m={}
def mat(col,rough=.38,coat=.35,metal=0,sss=.0,emit=0,alpha=1,trans=0,noise=0,nscale=8,col2=None):
    k=(col,rough,coat,metal,sss,emit,alpha,trans,noise,nscale,col2)
    if k in _m: return _m[k]
    m=bpy.data.materials.new('m'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    c=(*rgb(col),1); I=b.inputs
    I['Base Color'].default_value=c; I['Roughness'].default_value=rough; I['Metallic'].default_value=metal
    I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.12
    if sss: I['Subsurface Weight'].default_value=sss; I['Subsurface Radius'].default_value=(.3,.15,.1); I['Subsurface Scale'].default_value=.3
    if emit: I['Emission Color'].default_value=c; I['Emission Strength'].default_value=emit
    if alpha<1: I['Alpha'].default_value=alpha
    if trans: I['Transmission Weight'].default_value=trans; I['IOR'].default_value=1.15
    if noise or col2:
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=nscale; n.inputs['Detail'].default_value=6
        tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],n.inputs['Vector'])
        if noise:
            bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=noise; bp.inputs['Distance'].default_value=.08
            nt.links.new(n.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],I['Normal'])
        if col2:
            r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.38; r.color_ramp.elements[1].position=.62
            r.color_ramp.elements[0].color=c; r.color_ramp.elements[1].color=(*rgb(col2),1)
            nt.links.new(n.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],I['Base Color'])
    _m[k]=m; return m
def stripes(c1,c2,n=12,axis='ang',rough=.5,coat=.15):
    """Striped cloth: 'ang' stripes round z, or 'x','y','z' straight ones (n per unit)."""
    k=('st',c1,c2,n,axis,rough)
    if k in _m: return _m[k]
    m=bpy.data.materials.new('st'); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links; b=N['Principled BSDF']
    b.inputs['Roughness'].default_value=rough; b.inputs['Coat Weight'].default_value=coat
    tc=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'],sp.inputs[0])
    def M(op,*a):
        x=N.new('ShaderNodeMath'); x.operation=op
        for i,v in enumerate(a):
            if isinstance(v,(int,float)): x.inputs[i].default_value=v
            else: L.new(v,x.inputs[i])
        return x.outputs[0]
    if axis=='ang': v=M('MULTIPLY',M('ARCTAN2',sp.outputs[1],sp.outputs[0]),n/(2*math.pi))
    else: v=M('MULTIPLY',sp.outputs['xyz'.index(axis)],n)
    f=M('GREATER_THAN',M('FRACT',M('ADD',v,100.25)),.5)
    mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; L.new(f,mx.inputs['Factor'])
    mx.inputs[6].default_value=(*rgb(c1),1); mx.inputs[7].default_value=(*rgb(c2),1); L.new(mx.outputs[2],b.inputs['Base Color'])
    _m[k]=m; return m
def fin(o,m,smooth=True,sub=0,bev=0):
    if m: o.data.materials.append(m)
    if bev: x=o.modifiers.new('b','BEVEL'); x.width=bev; x.segments=4; x.limit_method='ANGLE'
    if sub: x=o.modifiers.new('s','SUBSURF'); x.levels=x.render_levels=sub
    if smooth and hasattr(o.data,'polygons'):
        for p in o.data.polygons: p.use_smooth=True
    return o
def _rot(o,r):
    if r: o.rotation_euler=[math.radians(a) for a in r]
_sph={}
def ball(loc,s,m,rot=None,seg=48):
    if isinstance(s,(int,float)): s=(s,)*3
    k=(seg,m.name)
    try: me=_sph[k]; me.name
    except Exception:
        import bmesh; me=bpy.data.meshes.new('s'); bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg//2,radius=1); bm.to_mesh(me); bm.free()
        for p in me.polygons: p.use_smooth=True
        me.materials.append(m); _sph[k]=me
    o=bpy.data.objects.new('b',me); S.collection.objects.link(o); o.location=loc; o.scale=s; _rot(o,rot); bpy.context.view_layer.objects.active=o; return o
def box(loc,s,m,rot=None,bev=.04):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.scale=s; _rot(o,rot)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return fin(o,m,False,0,bev)
def cyl(loc,r,h,m,rot=None,r2=None,bev=.02,seg=64):
    bpy.ops.mesh.primitive_cone_add(radius1=r,radius2=r if r2 is None else r2,depth=h,location=loc,vertices=seg)
    o=bpy.context.object; _rot(o,rot); fin(o,m,False,0,bev)
    try: bpy.ops.object.shade_auto_smooth(angle=.7)
    except Exception: bpy.ops.object.shade_smooth_by_angle(angle=.7)
    return o
def torus(loc,R,r,m,rot=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,location=loc,major_segments=72,minor_segments=20)
    o=bpy.context.object; _rot(o,rot); return fin(o,m)
def tube(pts,r,m,radii=None,cyc=False):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=8; c.resolution_u=16; c.use_fill_caps=True
    s=c.splines.new('NURBS' if len(pts)>2 else 'POLY'); s.points.add(len(pts)-1)
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=radii[i] if radii else 1
    if len(pts)>2: s.use_endpoint_u=True; s.order_u=3
    s.use_cyclic_u=cyc
    o=bpy.data.objects.new('t',c); S.collection.objects.link(o); c.materials.append(m); return o
def lathe(prof,m,loc=(0,0,0),seg=72,rot=None,sub=0):
    vs=[];fs=[];n=len(prof)
    for i in range(seg):
        a=2*math.pi*i/seg
        for r,z in prof: vs.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(seg):
        for j in range(n-1): fs.append((i*n+j,((i+1)%seg)*n+j,((i+1)%seg)*n+j+1,i*n+j+1))
    me=bpy.data.meshes.new('l'); me.from_pydata(vs,[],fs); me.update()
    o=bpy.data.objects.new('l',me); S.collection.objects.link(o); o.location=loc; _rot(o,rot); fin(o,m,True,sub)
    bpy.context.view_layer.objects.active=o; o.select_set(True); 
    try: bpy.ops.object.shade_auto_smooth(angle=.8)
    except Exception: pass
    return o
def smoothprof(pts,n=8):
    """Catmull-Rom through profile points, for soft lathed shapes."""
    P=[pts[0]]+list(pts)+[pts[-1]]; out=[]
    for i in range(1,len(P)-2):
        a,b,c,d=P[i-1:i+3]
        for k in range(n):
            t=k/n; out.append(tuple(.5*((2*b[q])+(-a[q]+c[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(-a[q]+3*b[q]-3*c[q]+d[q])*t**3) for q in (0,1)))
    out.append(pts[-1]); return [(max(0,r),z) for r,z in out]
def flat(pts,depth,m,loc=(0,0,0),rot=None,bev=.02):
    """Extruded polygon in the xz plane, facing the camera."""
    c=bpy.data.curves.new('f','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=depth/2; c.bevel_depth=bev; c.bevel_resolution=3
    s=c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=True
    for i,p in enumerate(pts): s.points[i].co=(p[0],p[1],0,1)
    o=bpy.data.objects.new('f',c); S.collection.objects.link(o); c.materials.append(m); o.location=loc
    o.rotation_euler=Euler([math.radians(a) for a in (rot or (0,0,0))]).to_matrix().to_4x4().__matmul__(Matrix.Rotation(math.pi/2,4,'X')).to_euler(); return o
def star(n,R,r): return [((R if i%2==0 else r)*math.sin(math.pi*i/n),(R if i%2==0 else r)*math.cos(math.pi*i/n)) for i in range(2*n)]
def text(s,size,m,loc,rot=None,depth=.03,font=None):
    c=bpy.data.curves.new('x','FONT'); c.body=s; c.size=size; c.align_x='CENTER'; c.align_y='CENTER'; c.extrude=depth; c.bevel_depth=.008
    if font: c.font=bpy.data.fonts.load(font,check_existing=True)
    o=bpy.data.objects.new('x',c); S.collection.objects.link(o); c.materials.append(m); o.location=loc
    o.rotation_euler=[math.radians(a) for a in (rot or (90,0,0))]; return o
def fluff(center,R,m,n=90,r=(.16,.3),seed=1,sq=(1,1,1),keep=lambda v:True):
    rnd=random.Random(seed); 
    for i in range(n):
        z=1-2*(i+.5)/n; a=i*2.399963; q=math.sqrt(1-z*z); v=Vector((q*math.cos(a),q*math.sin(a),z))
        if not keep(v): continue
        s=rnd.uniform(*r)*R; p=[center[k]+v[k]*sq[k]*R*(1-.35*s/R) for k in range(3)]; ball(p,s,m,seg=20)
    ball(center,[R*q*.93 for q in sq],m,seg=32)
def grp(before,loc=(0,0,0),rot=None,scale=1):
    """Parent everything made since `before` to an empty, so it can be moved as one."""
    e=bpy.data.objects.new('e',None); S.collection.objects.link(e)
    for o in bpy.data.objects:
        if o not in before and o is not e and o.parent is None: o.parent=e
    e.location=loc; _rot(e,rot); e.scale=(scale,)*3 if isinstance(scale,(int,float)) else scale; return e
def snap(): return set(bpy.data.objects)
def setup(samples=48):
    S.render.engine='CYCLES'; S.cycles.samples=samples; S.cycles.use_denoising=True; S.cycles.max_bounces=6; S.cycles.transparent_max_bounces=16
    S.cycles.caustics_reflective=S.cycles.caustics_refractive=False
    S.render.film_transparent=True; S.view_settings.view_transform='Khronos PBR Neutral'; S.view_settings.exposure=0
    S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'; S.render.threads_mode='FIXED'; S.render.threads=int(os.environ.get('TH','4'))
    w=bpy.data.worlds.get('W') or bpy.data.worlds.new('W'); S.world=w; w.use_nodes=True; nt=w.node_tree; nt.nodes.clear()
    o=nt.nodes.new('ShaderNodeOutputWorld'); b=nt.nodes.new('ShaderNodeBackground'); r=nt.nodes.new('ShaderNodeValToRGB'); g=nt.nodes.new('ShaderNodeSeparateXYZ'); t=nt.nodes.new('ShaderNodeTexCoord')
    mp=nt.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value=-1; mp.inputs[2].default_value=1
    nt.links.new(t.outputs['Generated'],g.inputs[0]); nt.links.new(g.outputs[2],mp.inputs[0]); nt.links.new(mp.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs[0]); nt.links.new(b.outputs[0],o.inputs[0])
    e=r.color_ramp.elements; e[0].position=.3; e[0].color=(*rgb('#c9b28a'),1); e[1].position=.75; e[1].color=(*rgb('#bfe3ff'),1); b.inputs[1].default_value=.75
def lights(k=1):
    def L(t,loc,e,sz,c,tgt=(0,0,1)):
        l=bpy.data.lights.new('l',t); l.energy=e; l.color=rgb(c); o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.location=loc
        if t=='AREA': l.size=sz
        else: l.angle=sz
        o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
    L('SUN',(-4,-5,7),3.1*k,.25,'#fff1d6'); L('AREA',(4,4,5),420*k,3,'#d8ecff'); L('AREA',(-3.5,-5,4),130*k,2.2,'#ffffff')
def cam(target=(0,0,1),size=2.6,elev=10,az=0,persp=None,dist=20):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); S.collection.objects.link(o); S.camera=o
    e,a=math.radians(elev),math.radians(az); d=Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))
    if persp: c.lens=persp
    else: c.type='ORTHO'; c.ortho_scale=size
    o.location=Vector(target)+d*dist; o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); return o
OUT=os.environ.get('OUT','/home/user/art3d/out')
def render(name,w,h=None):
    os.makedirs(OUT,exist_ok=True); h=h or w
    S.render.resolution_x=w; S.render.resolution_y=h; S.render.filepath=f'{OUT}/{name}.png'
    sys.stdout.flush(); fd=os.dup(1); nul=os.open(os.devnull,os.O_WRONLY); os.dup2(nul,1)
    try: bpy.ops.render.render(write_still=True)
    finally: os.dup2(fd,1); os.close(fd); os.close(nul)
    print('ok',name)
