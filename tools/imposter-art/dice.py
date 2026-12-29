"""Renders the two dice for Find the Imposter with Blender (pip install bpy): a tumbling loop of each, and each face the right way up.
   python3 dice.py <Fraunces .ttf> <folder for the frames> [letters|numbers]      then pack.py's dice() turns the frames into art/."""
import bpy, sys, math, os
from mathutils import Quaternion, Vector, Euler
FONT, OUT, ONLY = sys.argv[1], sys.argv[2], sys.argv[3:] ; os.makedirs(OUT, exist_ok=True)
FRAMES = 24
def mat(name, col, rough, metal=0, sss=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if sss: b.inputs["Subsurface Weight"].default_value = sss; b.inputs["Subsurface Radius"].default_value = (.3, .18, .1); b.inputs["Coat Weight"].default_value = .5
    return m
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
ivory = mat("ivory", (.86, .74, .52), .3, 0, .15); ink = mat("ink", (.012, .06, .035), .35); gold = mat("gold", (.86, .5, .14), .22, 1)
font = bpy.data.fonts.load(FONT)
# Which way each face points: front, right, back, left, top, bottom.
TURN = [Euler((math.pi / 2, 0, 0)), Euler((math.pi / 2, 0, math.pi / 2)), Euler((math.pi / 2, 0, math.pi)), Euler((math.pi / 2, 0, -math.pi / 2)), Euler((0, 0, 0)), Euler((math.pi, 0, 0))]
def die(faces):
    hub = bpy.data.objects.new("hub", None); S.collection.objects.link(hub); hub.rotation_mode = "QUATERNION"
    bpy.ops.mesh.primitive_cube_add(size=2); c = bpy.context.object; b = c.modifiers.new("b", "BEVEL"); b.width = .3; b.segments = 10; bpy.ops.object.shade_smooth(); c.data.materials.append(ivory); c.parent = hub
    for t, e in zip(faces, TURN):
        q = e.to_quaternion(); up = q @ Vector((0, 0, 1))
        cu = bpy.data.curves.new("t", "FONT"); cu.body = t; cu.font = font; cu.size = 1.75; cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.extrude = .012; cu.bevel_depth = .008; o = bpy.data.objects.new("t", cu); S.collection.objects.link(o); o.data.materials.append(ink)
        bpy.context.view_layer.update(); mid = sum((Vector(k) for k in o.bound_box), Vector()) / 8
        o.rotation_mode = "QUATERNION"; o.rotation_quaternion = q; o.location = up * 1.004 - q @ Vector((mid.x, mid.y, 0)); o.parent = hub
        cu = bpy.data.curves.new("r", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = .018; s = cu.splines.new("POLY"); P = [(math.copysign(abs(math.cos(a)) ** .35, math.cos(a)) * .72, math.copysign(abs(math.sin(a)) ** .35, math.sin(a)) * .72) for a in [i / 96 * 2 * math.pi for i in range(96)]]; s.points.add(95); s.use_cyclic_u = True
        for p, (x, y) in zip(s.points, P): p.co = (x, y, 0, 1)
        o = bpy.data.objects.new("r", cu); S.collection.objects.link(o); o.data.materials.append(gold); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = q; o.location = up * 1.0; o.parent = hub
    return hub
def lamp(loc, size, power, col):
    l = bpy.data.lights.new("l", "AREA"); l.size = size; l.energy = power; l.color = col; o = bpy.data.objects.new("l", l); S.collection.objects.link(o); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
lamp((-5, -6, 6), 3, 650, (1, .86, .66)); lamp((6, -5, 1), 5, 160, (.75, .86, 1)); lamp((2, 6, 5), 2, 500, (1, .9, .7))
w = bpy.data.worlds.new("w"); S.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.5, .6, .55, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .45
cam = bpy.data.cameras.new("c"); cam.lens = 85; co = bpy.data.objects.new("c", cam); S.collection.objects.link(co); co.location = (0, -10.6, 0); co.rotation_euler = (math.pi / 2, 0, 0); S.camera = co
S.render.engine = "CYCLES"; S.cycles.device = "CPU"; S.cycles.samples = 40; S.cycles.use_denoising = True; S.render.film_transparent = True; S.render.image_settings.file_format = "PNG"; S.render.image_settings.color_mode = "RGBA"; S.view_settings.view_transform = "Standard"; S.render.threads_mode = "FIXED"; S.render.threads = 2
def shot(n, size): S.render.resolution_x = S.render.resolution_y = size; S.render.filepath = f"{OUT}/{n}.png"; bpy.ops.render.render(write_still=True)
for name, faces, axis, lean in [("letters", "ABCD??", (.5, .25, .83), (.2, .26)), ("numbers", "1234??", (-.62, .2, .75), (.22, -.24))]:
    if ONLY and name not in ONLY: continue
    hub = die(faces); tilt = Euler((lean[0], 0, lean[1])).to_quaternion()
    # Each face turned to the front, then leaned a little so the sides show.
    for t, e in list(zip(faces, TURN))[:5]: hub.rotation_quaternion = tilt @ (TURN[0].to_quaternion() @ e.to_quaternion().inverted()); shot(f"{name}-{'q' if t == '?' else t}", 420)
    for i in range(FRAMES): hub.rotation_quaternion = Quaternion(Vector(axis).normalized(), i / FRAMES * 2 * math.pi) @ tilt; shot(f"{name}-roll{i:02}", 300)
