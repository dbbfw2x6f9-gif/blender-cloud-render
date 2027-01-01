"""《扎啤小镇规则》Blender render (Owen locked FBX model cast, rigid parts).

Runs inside Blender:  blender -b --python render_blender.py -- \
    --out DIR [--frames A-B] [--stills 0.5,2.0,...] [--res 720x1280]
Model body = Owen's supplied GLB, NO skeleton: 15 part meshes parented to
joint empties, posed by rigid rotation. Clothing textures / hair / expression
decals exported from the locked Three.js cast assets.
Coordinates: Blender x right, y away from camera, z up. Character front = -y.
"""
import argparse, math, os, sys
import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(HERE, "assets")
FPS = 24
DUR = 31.04
B = [0, 3.97, 6.52, 9.19, 12.10, 14.62, 17.07, 19.36, 21.68, 24.40, 27.64, 31.04]

# joint pivots in model space (three.js coords: x, y up, z front), measured
JOINTS = {
    'hips': (0, 0, 0), 'waist': (0, 0.34, 0), 'neck': (0, 1.951, 0),
    'shoulderL': (1, 1.951, 0), 'elbowL': (1.515, 1.031, 0), 'wristL': (1.515, 0.269, 0),
    'shoulderR': (-1, 1.951, 0), 'elbowR': (-1.515, 1.031, 0), 'wristR': (-1.515, 0.269, 0),
    'hipL': (0.481, 0.035, 0), 'kneeL': (0.481, -0.81, 0), 'ankleL': (0.481, -1.763, 0),
    'hipR': (-0.481, 0.035, 0), 'kneeR': (-0.481, -0.81, 0), 'ankleR': (-0.481, -1.763, 0),
}
GROUND = 2.003
PART_OF = {'hips': 'LowerTorso', 'waist': 'UpperTorso', 'neck': 'Head',
           'shoulderL': 'LeftUpperArm', 'elbowL': 'LeftLowerArm', 'wristL': 'LeftHand',
           'shoulderR': 'RightUpperArm', 'elbowR': 'RightLowerArm', 'wristR': 'RightHand',
           'hipL': 'LeftUpperLeg', 'kneeL': 'LeftLowerLeg', 'ankleL': 'LeftFoot',
           'hipR': 'RightUpperLeg', 'kneeR': 'RightLowerLeg', 'ankleR': 'RightFoot'}
PARENT = {'hips': None, 'waist': 'hips', 'neck': 'waist',
          'shoulderL': 'waist', 'elbowL': 'shoulderL', 'wristL': 'elbowL',
          'shoulderR': 'waist', 'elbowR': 'shoulderR', 'wristR': 'elbowR',
          'hipL': 'hips', 'kneeL': 'hipL', 'ankleL': 'kneeL',
          'hipR': 'hips', 'kneeR': 'hipR', 'ankleR': 'kneeR'}

def conv(p):
    """three model space (x,y up,z front) -> blender (x,-z,y) + ground lift"""
    return Vector((p[0], -p[2], p[1] + GROUND))

def three_euler_to_blender(rx, ry, rz):
    """Convert a three.js XYZ euler rotation to blender euler (basis change)."""
    cx, sx, cy, sy, cz, sz = (math.cos(rx), math.sin(rx), math.cos(ry),
                              math.sin(ry), math.cos(rz), math.sin(rz))
    # R = Rx * Ry * Rz applied as three.js 'XYZ' intrinsic: R = Rx@Ry@Rz
    Rx = Matrix(((1, 0, 0), (0, cx, -sx), (0, sx, cx)))
    Ry = Matrix(((cy, 0, sy), (0, 1, 0), (-sy, 0, cy)))
    Rz = Matrix(((cz, -sz, 0), (sz, cz, 0), (0, 0, 1)))
    R = Rx @ Ry @ Rz
    M = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))  # blender = M @ three
    Rb = M @ R @ M.inverted()
    return Rb.to_euler('XYZ')

# ---------------------------------------------------------------- materials
_mats = {}
def mat(name, color, rough=0.85, emit=None, emit_strength=0.0, tex=None, alpha=False):
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = rough
    if tex:
        img = bpy.data.images.load(os.path.join(ASSETS, tex))
        node = m.node_tree.nodes.new('ShaderNodeTexImage')
        node.image = img
        m.node_tree.links.new(node.outputs['Color'], bsdf.inputs['Base Color'])
        if alpha:
            m.node_tree.links.new(node.outputs['Alpha'], bsdf.inputs['Alpha'])
            m.blend_method = 'BLEND'
    else:
        bsdf.inputs["Base Color"].default_value = (*srgb(color), 1)
    if emit:
        bsdf.inputs["Emission Color"].default_value = (*srgb(emit), 1)
        bsdf.inputs["Emission Strength"].default_value = emit_strength
        if tex:
            for node in m.node_tree.nodes:
                if node.type == 'TEX_IMAGE':
                    m.node_tree.links.new(node.outputs['Color'], bsdf.inputs['Emission Color'])
    _mats[name] = m
    return m

def srgb(hexcolor):
    h = hexcolor.lstrip('#')
    rgb = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb)

def box(name, loc, dims, material, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; o.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if material: o.data.materials.append(material)
    return o

def cyl(name, loc, radius, depth, material, rot=(0, 0, 0), verts=24):
    bpy.ops.mesh.primitive_cylinder_add(location=loc, rotation=rot, radius=radius, depth=depth, vertices=verts)
    o = bpy.context.object; o.name = name
    if material: o.data.materials.append(material)
    return o

def sphere(name, loc, radius, material, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(location=loc, radius=radius, segments=20, ring_count=14)
    o = bpy.context.object; o.name = name; o.scale = scale
    if material: o.data.materials.append(material)
    return o

def plane(name, loc, size, material, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_plane_add(location=loc, rotation=rot, size=1)
    o = bpy.context.object; o.name = name; o.dimensions = (size[0], size[1], 0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if material: o.data.materials.append(material)
    return o

# ---------------------------------------------------------------- character
def build_character(name):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS, 'roblox-rig.glb'))
    imported = [o for o in bpy.data.objects if o not in before]
    parts = {}
    for o in imported:
        pname = o.name.replace('_Geo', '')
        if o.type == 'MESH' and pname in PART_OF.values():
            # bake world transform into mesh, drop skinning/parents: rigid part
            mw = o.matrix_world.copy()
            o.parent = None
            o.modifiers.clear()
            o.data.transform(mw)
            o.data.transform(Matrix.Translation((0, 0, GROUND)))
            o.matrix_world = Matrix.Identity(4)
            parts[pname] = o
    for o in imported:
        if o not in parts.values():
            bpy.data.objects.remove(o, do_unlink=True)
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)
    empties = {}
    for jname in JOINTS:
        e = bpy.data.objects.new(f"{name}_{jname}", None)
        bpy.context.collection.objects.link(e)
        e.empty_display_size = 0.2
        empties[jname] = e
    bpy.context.view_layer.update()
    for jname, pivot in JOINTS.items():
        e = empties[jname]
        e.matrix_world = Matrix.Translation(conv(pivot))
    bpy.context.view_layer.update()
    for jname, parent in PARENT.items():
        e = empties[jname]
        e.parent = empties[parent] if parent else root
        e.matrix_parent_inverse = e.parent.matrix_world.inverted()
    bpy.context.view_layer.update()
    for jname, pname in PART_OF.items():
        mesh = parts[pname]
        mesh.name = f"{name}_{pname}"
        tex = f"textures/{name}_{pname}.jpg"
        mesh.data.materials.clear()
        mesh.data.materials.append(mat(f"{name}_{pname}", '#ffffff', 0.72, tex=tex))
        mesh.parent = empties[jname]
        mesh.matrix_parent_inverse = empties[jname].matrix_world.inverted()
    # hair / hat / beard exported from locked cast (head-local coords)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS, 'hair', f'{name}.glb'))
    hair_objs = [o for o in bpy.data.objects if o not in before]
    hair_root = bpy.data.objects.new(f"{name}_hair", None)
    bpy.context.collection.objects.link(hair_root)
    bpy.context.view_layer.update()
    for o in hair_objs:
        if o.parent is None:
            o.parent = hair_root
            o.matrix_parent_inverse = Matrix.Identity(4)
    hair_meshes = [o for o in hair_objs if o.type == 'MESH']
    if len(hair_meshes) > 1:
        bpy.ops.object.select_all(action='DESELECT')
        for o in hair_meshes:
            o.select_set(True)
        bpy.context.view_layer.objects.active = hair_meshes[0]
        bpy.ops.object.join()
        hair_objs = [hair_meshes[0]]
    hair_root.parent = empties['neck']
    hair_root.matrix_parent_inverse = empties['neck'].matrix_world.inverted()
    hair_root.matrix_world = empties['neck'].matrix_world.copy()
    # expression decals
    decals = {}
    for expr in ['smile', 'grin', 'surprised', 'sad', 'blink', 'talk1', 'talk2', 'talk3']:
        d = plane(f"{name}_face_{expr}", (0, 0, 0), (0.98, 0.98),
                  mat(f"expr_{expr}", '#ffffff', 0.6, tex=f"expr/{expr}.png", alpha=True),
                  rot=(math.radians(90), 0, 0))
        d.parent = empties['neck']
        d.matrix_parent_inverse = Matrix.Identity(4)
        d.location = (0, -0.68 if name == 'gary' else -0.62, 0.59)
        d.rotation_euler = (math.radians(90), 0, 0)
        decals[expr] = d
    return {'root': root, 'joints': empties, 'decals': decals, 'name': name}

def make_mug(scale=1.0):
    grp = bpy.data.objects.new('mug', None)
    bpy.context.collection.objects.link(grp)
    glass = cyl('mug_glass', (0, 0, 0), 0.40, 0.95,
                mat('beer', '#f5a623', 0.25, emit='#9a5600', emit_strength=0.35))
    foam_m = mat('foam', '#fff6e0', 0.95)
    objs = [glass]
    for i in range(9):
        a = i / 9 * math.tau
        objs.append(sphere('foam', (math.cos(a) * 0.26, math.sin(a) * 0.26, 0.5),
                           0.19, foam_m, scale=(1, 1, 0.72)))
    objs.append(sphere('foam_cap', (0, 0, 0.56), 0.34, foam_m, scale=(1, 1, 0.62)))
    bpy.ops.mesh.primitive_torus_add(location=(0.48, 0, 0), rotation=(0, math.radians(90), 0),
                                     major_radius=0.3, minor_radius=0.075)
    handle = bpy.context.object; handle.name = 'mug_handle'
    handle.data.materials.append(mat('handle', '#d8dde2', 0.35))
    objs.append(handle)
    for o in objs:
        o.parent = grp
        o.matrix_parent_inverse = Matrix.Identity(4)
    grp.scale = (scale, scale, scale)
    return grp

# ---------------------------------------------------------------- set
def build_set():
    wood = mat('wood', '#ffffff', 0.9, tex='scene/wood.jpg')
    dark_wood = mat('dark_wood', '#4a2c14', 0.9)
    # ground
    g = plane('ground', (0, 4, 0), (90, 90), mat('cobble', '#ffffff', 0.92, tex='scene/cobble.jpg'))
    uv = g.data.uv_layers.active
    for loop in uv.data:
        loop.uv = (loop.uv[0] * 14, loop.uv[1] * 14)
    # tavern facade at y=+11.5
    box('facade', (0, 11.5, 5.75), (21, 1.2, 11.5), wood)
    box('eave', (0, 11.0, 11.9), (23, 3.4, 1.1), dark_wood)
    box('roof', (0, 12.2, 14.2), (22.5, 5.5, 4.6), mat('roof', '#7a2f22', 0.9))
    win = mat('window', '#ffc46a', 0.4, emit='#ff9a2e', emit_strength=1.6)
    frame = mat('frame', '#3a2410', 0.9)
    for wx in (-7.6, -4.6, 4.6, 7.6):
        box('win_frame', (wx, 10.82, 6.4), (2.2, 0.25, 3), frame)
        box('window', (wx, 10.72, 6.4), (1.85, 0.12, 2.65), win)
        box('win_bar_v', (wx, 10.66, 6.4), (0.14, 0.16, 2.65), frame)
        box('win_bar_h', (wx, 10.66, 6.4), (1.85, 0.16, 0.14), frame)
    box('door_frame', (0, 10.82, 2.8), (3.1, 0.3, 5.6), frame)
    box('door', (0, 10.7, 2.6), (2.6, 0.16, 5.2), mat('door', '#54331a', 0.9))
    box('door_win', (0, 10.6, 3.9), (1.5, 0.1, 1.7), win)
    box('sign_back', (0, 10.62, 9.7), (11.5, 0.35, 2.9), mat('sign_back', '#3d2410', 0.85))
    plane('sign', (0, 10.42, 9.7), (11.5, 2.9),
          mat('sign', '#ffffff', 0.7, tex='scene/sign.jpg', emit='#ff9a2e', emit_strength=0.5),
          rot=(math.radians(90), 0, 0))
    # side buildings
    for i, col in enumerate(['#5e4a63', '#6e5540', '#46536e', '#71584a']):
        sx = 1 if i % 2 else -1
        sy = 6 + (i // 2) * 9
        hgt = 10 + (i * 37) % 5
        box('side_bldg', (sx * 14.5, sy, hgt / 2), (8, 8, hgt), mat(f'bldg{i}', col, 0.9))
        box('side_roof', (sx * 14.5, sy, hgt + 0.4), (8.6, 8.6, 0.8), mat('side_roof', '#3c2c20', 0.9))
        for wy in range(3):
            for wx in range(2):
                lit = (i + wy + wx) % 3 != 0
                box('side_win', (sx * 10.42, sy - 1.8 + wx * 3.4, 2.6 + wy * 2.9),
                    (0.16, 1.15, 1.5), win if lit else mat('dark_win', '#22283c', 0.5))
    # barrels (left cluster, clear of centre aisle)
    barrel_m = mat('barrel', '#ffffff', 0.9, tex='scene/barrel.jpg')
    band_m = mat('band', '#33363e', 0.45)
    lid_m = mat('lid', '#9a6c38', 0.9)
    hero_lid = None
    for i, (x, y, s) in enumerate([(-5.8, 4.8, 1.18), (-7.4, 3.2, 0.95), (-6.8, 6.8, 1.25),
                                   (7.2, 7.0, 1.02), (8.8, 5.6, 0.9), (-8.9, -1.8, 1.0)]):
        cyl('barrel', (x, y, 1.15 * s), 1.0 * s, 2.3 * s, barrel_m)
        for bz in (0.35, 1.15, 1.95):
            bpy.ops.mesh.primitive_torus_add(location=(x, y, bz * s),
                                             major_radius=(1.04 if bz == 1.15 else 0.99) * s,
                                             minor_radius=0.055 * s)
            bpy.context.object.data.materials.append(band_m)
        lid = cyl('barrel_lid', (x, y, 2.36 * s), 0.92 * s, 0.14 * s, lid_m)
        if i == 0:
            hero_lid = lid
    # crates at edges
    for (x, y, ry) in [(-8.8, 6.8, 0.3), (8.6, 7.2, -0.2)]:
        box('crate', (x, y, 0.55), (1.7, 1.7, 1.1), wood, rot=(0, 0, ry))
        for i in range(4):
            cyl('bottle', (x - 0.45 + (i % 2) * 0.9, y - 0.4 + (i // 2) * 0.8, 1.5),
                0.14, 0.85, mat('bottle_g' if i % 2 else 'bottle_a',
                                '#2e6e46' if i % 2 else '#7a4a16', 0.35), verts=14)
    # tables foreground sides (clear of walk lanes)
    for (x, y) in [(-4.7, -0.4), (6.2, -0.6)]:
        cyl('table_top', (x, y, 2.05), 1.55, 0.18, wood, verts=30)
        cyl('table_leg', (x, y, 1.0), 0.26, 1.95, dark_wood, verts=16)
        cyl('table_base', (x, y, 0.08), 0.9, 0.16, dark_wood, verts=24)
        for dx, dy in [(-0.55, -0.25), (0.62, 0.3)]:
            m = make_mug(0.9); m.location = (x + dx, y + dy, 2.62)
    # bar counter right back
    box('counter', (6.4, 4.6, 1.1), (5.6, 1.7, 2.2), wood)
    box('counter_top', (6.4, 4.6, 2.34), (6.1, 2.1, 0.28), mat('counter_top', '#54331a', 0.85))
    for i in range(3):
        m = make_mug(0.85); m.location = (4.8 + i * 1.6, 4.5, 2.95)
    # rule board left
    board = box('board', (-7.6, 3.2, 3.1), (3.3, 0.22, 4.4),
                mat('board', '#ffffff', 0.8, tex='scene/board.jpg'), rot=(0, 0, -0.38))
    # lamps
    lamp_bulbs = []
    for (x, y) in [(-8.6, -2.5), (8.6, -2.8), (-9.4, 7.5), (9.4, 8.0)]:
        cyl('lamp_pole', (x, y, 3.2), 0.13, 6.4, mat('pole', '#2c2c30', 0.6), verts=12)
        b = sphere('lamp_bulb', (x, y, 6.65), 0.42,
                   mat('lamp_glow', '#ffd98a', 0.4, emit='#ffa63e', emit_strength=2.2))
        lamp_bulbs.append(b)
        cyl('lamp_cap', (x, y, 7.15), 0.62, 0.35, mat('pole', '#2c2c30', 0.6), verts=16)
    # string lights
    bulb_m = mat('string_bulb', '#ffe2a8', 0.4, emit='#ffb340', emit_strength=2.4)
    for (y0, sag) in [(-1.5, 1.15), (3.5, 1.35), (8.0, 1.2)]:
        for i in range(23):
            u = i / 22
            sphere('string_bulb', (-10.5 + u * 21, y0, 9.3 - math.sin(u * math.pi) * sag),
                   0.13, bulb_m)
    # hanging mug sign
    hm = make_mug(1.7); hm.location = (-8.6, 9.6, 8.6)
    cyl('hang_pole', (-8.6, 9.6, 10.6), 0.08, 2.4, mat('pole', '#2c2c30', 0.6), verts=10)
    # keeper shadow decal + ring
    shadow = plane('keeper_shadow', (3.6, 0.7, 0.04), (3.8, 5.7),
                   mat('shadow', '#ffffff', 1.0, tex='scene/shadow.png', alpha=True),
                   rot=(0, 0, 0.5))
    ring_m = mat('ring', '#ff4040', 0.5, emit='#ff2020', emit_strength=1.2)
    bpy.ops.mesh.primitive_torus_add(location=(4.7, -0.5, 0.09), major_radius=1.0, minor_radius=0.07)
    ring = bpy.context.object; ring.name = 'shadow_ring'
    ring.data.materials.append(ring_m)
    # hero foam-name mug + table (segment 3)
    hero_table = []
    hero_table.append(cyl('hero_table_top', (0, -0.6, 1.95), 2.3, 0.24, wood, verts=34))
    hero_table.append(cyl('hero_table_leg', (0, -0.6, 0.95), 0.36, 1.85, dark_wood, verts=16))
    hero_mug = make_mug(2.15); hero_mug.location = (0, -0.6, 3.15)
    name_plate = plane('foam_name', (0, -1.25, 4.55), (1.95, 0.95),
                       mat('foam_name', '#ffffff', 0.9, tex='scene/name.png', alpha=True),
                       rot=(math.radians(65), 0, 0))
    # foam bubbles
    bubbles = []
    bubble_m = mat('bubble', '#fff6e0', 0.6, emit='#ffd9a0', emit_strength=0.25)
    for i in range(90):
        b = sphere('bubble', (0, 0, -5), 1.0, bubble_m)
        bubbles.append(b)
    return {'hero_lid': hero_lid, 'shadow': shadow, 'ring': ring,
            'hero_table': hero_table, 'hero_mug': hero_mug,
            'name_plate': name_plate, 'bubbles': bubbles, 'hanging_mug': hm}

# ---------------------------------------------------------------- animation
def clamp01(v): return max(0.0, min(1.0, v))
def ease(v):
    v = clamp01(v); return v * v * (3 - 2 * v)
def lerp(a, b, k): return a + (b - a) * k
def seg_of(t):
    for i in range(11):
        if t < B[i + 1]: return i
    return 10

def rest_pose():
    return dict(hipsY=0, hipsYaw=0, hipsRoll=0, waistX=0.02, waistY=0, waistZ=0,
                headX=0, headY=0, headZ=0,
                shLX=0, shLZ=0.10, shRX=0, shRZ=-0.10,
                elLX=-0.18, elRX=-0.18,
                hipLX=0, hipRX=0, kneeLX=0.04, kneeRX=0.04, ankLX=0, ankRX=0)

def gait(P, dist, run=False):
    """Phase from travelled distance: feet plant, no sliding."""
    swing = 0.48 if run else 0.30
    cycle = 4 * 2.04 * math.sin(swing)
    p = math.tau * dist / cycle
    s, c = math.sin(p), math.cos(p)
    P['hipLX'] = -swing * s; P['hipRX'] = swing * s
    knee_amp = 0.95 if run else 0.55
    P['kneeLX'] = 0.05 + knee_amp * max(0, math.sin(p - 2.2)) ** 1.4
    P['kneeRX'] = 0.05 + knee_amp * max(0, math.sin(p + math.pi - 2.2)) ** 1.4
    P['ankLX'] = -(P['hipLX'] + P['kneeLX']) * 0.5
    P['ankRX'] = -(P['hipRX'] + P['kneeRX']) * 0.5
    arm = 0.40 if run else 0.22
    P['shLX'] = arm * s; P['shRX'] = -arm * s
    P['shLZ'] = 0.12; P['shRZ'] = -0.12
    elb = -0.95 if run else -0.38
    P['elLX'] = elb - 0.15 * max(0, s); P['elRX'] = elb - 0.15 * max(0, -s)
    P['hipsY'] = (0.10 if run else 0.045) * abs(c) - 0.03
    P['hipsYaw'] = 0.07 * s; P['hipsRoll'] = 0.028 * c
    P['waistX'] = 0.18 if run else 0.06
    P['waistY'] = -0.08 * s; P['waistZ'] = 0.02 * c
    P['headX'] = -0.08 if run else -0.02
    return P

def gesture(P, kind, t, u):
    if kind == 'idle':
        b = math.sin(math.tau * t / 3.2)
        P['hipsY'] = 0.02 * b; P['waistX'] = 0.03 + 0.015 * b
        P['headY'] = 0.10 * math.sin(math.tau * t / 7.1)
        P['shLX'] = 0.03 * math.sin(math.tau * t / 3.2 + 1); P['shRX'] = -P['shLX']
    elif kind == 'talk':
        g1 = math.sin(math.tau * t / 0.9); g2 = math.sin(math.tau * t / 1.37 + 1.2)
        P['shRX'] = -0.42 - 0.18 * g1; P['elRX'] = -0.62 - 0.22 * g2
        P['shLX'] = -0.24 - 0.14 * g2; P['elLX'] = -0.5 - 0.18 * g1
        P['headX'] = 0.04 * math.sin(math.tau * t / 0.45)
        P['headY'] = 0.08 * g2; P['waistY'] = 0.05 * g2
    elif kind == 'point':
        k = ease(u / 0.25)
        P['shRX'] = -1.02 * k; P['elRX'] = -0.22 * k
        P['shLX'] = 0.18 * k; P['elLX'] = -0.45 * k
        P['waistY'] = -0.16 * k; P['headY'] = -0.12 * k
    elif kind == 'offer':
        k = ease(u / 0.3)
        P['shRX'] = -0.92 * k; P['elRX'] = -0.14 * k
        P['shLX'] = 0.12; P['elLX'] = -0.4
        P['waistX'] = 0.10 * k; P['headZ'] = 0.06 * k
    elif kind == 'hold_mug':
        P['shLX'] = -0.52; P['elLX'] = -0.95
        P['shRX'] = 0.1; P['elRX'] = -0.3
        P['headX'] = 0.14
    elif kind == 'defense':
        k = ease(u / 0.3)
        P['shLX'] = lerp(0, -0.55, k); P['shRX'] = lerp(0, -0.55, k)
        P['shLZ'] = lerp(0.1, 0.5, k); P['shRZ'] = lerp(-0.1, -0.5, k)
        P['elLX'] = P['elRX'] = lerp(-0.18, -1.05, k)
        P['waistX'] = -0.10 * k; P['headX'] = -0.14 * k
        P['hipLX'] = -0.14 * k; P['hipRX'] = 0.14 * k
        P['kneeLX'] = P['kneeRX'] = 0.22 * k; P['hipsY'] = -0.08 * k
    elif kind == 'look_down':
        P['headX'] = 0.42; P['waistX'] = 0.16
        P['shLX'] = P['shRX'] = -0.2; P['elLX'] = P['elRX'] = -0.4
    elif kind == 'freeze':
        P['waistX'] = 0.08; P['headX'] = 0.05
        P['shLZ'] = 0.2; P['shRZ'] = -0.2
        P['hipsY'] = 0.012 * math.sin(t * 26)
    return P

TALK = ['talk1', 'talk2', 'talk3', 'talk2']
def talk_expr(t): return TALK[int(t * 8) % 4]

def char_state(name, t):
    """Returns (x, y, yaw_deg, pose, expr). Blocking keeps clear lanes:
    centre aisle x in [-2.5, 2.5] free of props; tables at foreground sides."""
    s = seg_of(t); u = clamp01((t - B[s]) / (B[s + 1] - B[s]))
    P = rest_pose()
    if name == 'remy':
        if s == 0:
            k = ease(clamp01((t - 0.15) / 3.3))
            y = lerp(6.8, 0.6, k)
            return (-1.1, y, 6, gait(P, 6.8 - y), 'smile')
        if s == 1:
            return (-1.5, 0.2, 38, gesture(P, 'hold_mug', t, u),
                    'surprised' if u > 0.6 else 'smile')
        if s == 2:
            return (2.0, 1.0, -18, gesture(P, 'look_down', t, u), 'surprised')
        if s in (3, 4):
            kind = 'freeze' if s == 4 else 'idle'
            return (-1.6, 0.6, -132, gesture(P, kind, t, u),
                    'surprised' if s == 4 else 'smile')
        if s in (5, 6, 7):
            return (0.6, 0.4, 52, gesture(P, 'idle', t, u),
                    'smile' if s < 7 else 'surprised')
        if s == 8:
            k = ease(u / 0.45)
            return (lerp(0.6, -0.5, k), lerp(0.4, -0.5, k), 40,
                    gesture(P, 'defense', t, u), 'surprised')
        if s == 9:
            k = ease(clamp01((t - B[9]) / 2.7))
            y = lerp(-0.5, -5.0, k); x = lerp(-0.5, -0.7, k)
            return (x, y, 4, gait(P, -0.5 - y, run=True), 'surprised')
        return (0, -3.4, 0, gesture(P, 'talk' if u < 0.5 else 'point', t, u - 0.5),
                talk_expr(t) if u < 0.5 else 'surprised')
    if name == 'mayor':
        if s == 0:
            return (2.3, 1.6, -28, gesture(P, 'talk', t, u), talk_expr(t))
        if s == 1:
            return (1.7, 1.3, -38, gesture(P, 'point', t, u), 'smile')
        if s == 2:
            return (-2.7, 2.3, 22, gesture(P, 'idle', t, u), 'smile')
        if s in (3, 4):
            return (2.2, 1.4, -32, gesture(P, 'talk' if s == 3 else 'freeze', t, u),
                    talk_expr(t) if s == 3 else 'surprised')
        if s in (5, 6, 7, 8):
            return (-3.4, 2.4, 26, gesture(P, 'idle', t, u),
                    'surprised' if s == 8 else 'smile')
        return (-3.6, 2.6, 24, gesture(P, 'defense' if s == 9 else 'idle', t, u),
                'surprised' if s == 9 else 'smile')
    # gary
    if s in (0, 1, 2, 3, 4):
        return (5.6, 3.0, -22, gesture(P, 'idle', t, u), 'smile')
    if s == 5:
        return (4.6, 2.2, -48, gesture(P, 'talk', t, u), talk_expr(t))
    if s in (6, 7, 8, 9, 10):
        return (4.6, 2.2, -48, gesture(P, 'offer', t, u),
                talk_expr(t) if s == 7 else 'grin')
    return (5.6, 3.0, -22, gesture(P, 'idle', t, u), 'smile')

# camera shots per segment: (from_pos, to_pos, from_look, to_look)
SHOTS = [
    ((-3.0, -13.2, 5.2), (-1.4, -11.8, 4.9), (0.2, 2.4, 3.3), (0.2, 1.4, 3.2)),
    ((-5.6, -11.5, 5.0), (-4.6, -10.2, 4.7), (0.0, 0.8, 3.1), (0.1, 0.8, 3.0)),
    ((-3.4, -11.0, 6.0), (-2.6, -9.6, 5.6), (0.3, -0.2, 3.6), (0.4, -0.2, 3.7)),
    ((5.8, -12.5, 5.4), (4.9, -11.2, 5.1), (-2.0, 2.2, 3.2), (-2.4, 2.6, 3.1)),
    ((4.9, -11.2, 5.1), (4.2, -10.0, 4.8), (-2.4, 2.6, 3.1), (-3.0, 3.2, 3.0)),
    ((-3.2, -12.5, 5.2), (-2.2, -11.2, 4.9), (2.4, 1.6, 3.2), (2.8, 1.6, 3.1)),
    ((0.4, -11.5, 4.6), (1.0, -10.4, 3.8), (3.2, 0.8, 2.2), (3.5, 0.4, 1.2)),
    ((-2.4, -12.0, 5.1), (-1.5, -10.8, 4.8), (2.6, 1.4, 3.2), (3.0, 1.4, 3.1)),
    ((-1.2, -11.8, 4.8), (-0.4, -10.6, 4.2), (2.4, 0.8, 2.4), (2.8, 0.4, 1.4)),
    ((-4.2, -16.5, 5.8), (-3.2, -15.0, 5.4), (0, 0.5, 3.2), (0, -1.8, 3.1)),
    ((-1.8, -13.5, 5.0), (-1.0, -12.2, 4.7), (0.2, -1.6, 3.2), (0.2, -1.8, 3.15)),
]

def apply_pose(char, t):
    x, y, yaw, P, expr = char_state(char['name'], t)
    root = char['root']
    root.location = (x, y, 0)
    root.rotation_euler = (0, 0, math.radians(yaw))
    J = char['joints']
    def set_joint(jname, rx, ry, rz):
        J[jname].rotation_euler = three_euler_to_blender(rx, ry, rz)
    J['hips'].location = (0, 0, GROUND + P['hipsY'])
    set_joint('hips', 0, P['hipsYaw'], P['hipsRoll'])
    set_joint('waist', P['waistX'], P['waistY'], P['waistZ'])
    set_joint('neck', P['headX'], P['headY'], P['headZ'])
    set_joint('shoulderL', P['shLX'], 0, P['shLZ'])
    set_joint('shoulderR', P['shRX'], 0, P['shRZ'])
    set_joint('elbowL', P['elLX'], 0, 0)
    set_joint('elbowR', P['elRX'], 0, 0)
    set_joint('wristL', -0.1, 0, 0); set_joint('wristR', -0.1, 0, 0)
    set_joint('hipL', P['hipLX'], 0, 0); set_joint('hipR', P['hipRX'], 0, 0)
    set_joint('kneeL', P['kneeLX'], 0, 0); set_joint('kneeR', P['kneeRX'], 0, 0)
    set_joint('ankleL', P['ankLX'], 0, 0); set_joint('ankleR', P['ankRX'], 0, 0)
    for e, d in char['decals'].items():
        d.hide_render = (e != expr)
        d.hide_viewport = d.hide_render
    return expr

def set_hide(obj, hide, frame=None):
    obj.hide_render = hide
    if frame is not None:
        obj.keyframe_insert('hide_render', frame=frame)
    for ch in obj.children_recursive:
        ch.hide_render = hide
        if frame is not None:
            ch.keyframe_insert('hide_render', frame=frame)

def keyframe_all(char, frame):
    char['root'].keyframe_insert('location', frame=frame)
    char['root'].keyframe_insert('rotation_euler', frame=frame)
    for j in char['joints'].values():
        j.keyframe_insert('rotation_euler', frame=frame)
    char['joints']['hips'].keyframe_insert('location', frame=frame)

# ---------------------------------------------------------------- main
def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    ap.add_argument('--frames', default=None, help='A-B 1-based')
    ap.add_argument('--stills', default=None, help='comma times in seconds')
    ap.add_argument('--res', default='720x1280')
    ap.add_argument('--engine', default='eevee', help='eevee | workbench (local precheck)')
    args = ap.parse_args(argv)
    os.makedirs(args.out, exist_ok=True)

    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()
    scene = bpy.context.scene
    scene.render.engine = {'workbench': 'BLENDER_WORKBENCH', 'cycles': 'CYCLES'}.get(args.engine, 'BLENDER_EEVEE_NEXT')
    if args.engine == 'cycles':
        scene.cycles.samples = 4
        scene.cycles.device = 'CPU'
        scene.cycles.use_denoising = False
    if args.engine != 'workbench':
        scene.eevee.taa_render_samples = 8
        scene.eevee.use_shadows = False  # lean: blob shadows instead (mesa software GL)
        scene.eevee.use_raytracing = False
        scene.eevee.use_fast_gi = False
        scene.eevee.use_gtao = False  # Owen speed standard: AO off
        scene.eevee.shadow_ray_count = 1
        scene.eevee.shadow_step_count = 4
    w, h = (int(v) for v in args.res.split('x'))
    scene.render.resolution_x = w; scene.render.resolution_y = h
    scene.render.resolution_percentage = 100
    scene.render.fps = FPS
    scene.render.image_settings.file_format = 'PNG'
    scene.view_settings.view_transform = 'Standard'
    # world: dusk gradient via simple colour + strength
    world = bpy.data.worlds.new('World'); scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (*srgb('#2c3a6e'), 1)
    bg.inputs[1].default_value = 0.75
    # lights
    bpy.ops.object.light_add(type='SUN', location=(-9, -11, 15))
    sun = bpy.context.object; sun.data.energy = 2.6
    sun.data.color = srgb('#ffd9a8'); sun.rotation_euler = (math.radians(52), 0, math.radians(-38))
    bpy.ops.object.light_add(type='POINT', location=(0, 6, 6.5))
    glow = bpy.context.object; glow.name = 'tavern_glow'
    glow.data.energy = 900; glow.data.color = srgb('#ffa63e')
    bpy.ops.object.light_add(type='POINT', location=(0, -9, 7))
    fill = bpy.context.object; fill.data.energy = 260; fill.data.color = srgb('#9fc0f0')

    props = build_set()
    chars = {n: build_character(n) for n in ('remy', 'mayor', 'gary')}
    animated = {props['hero_lid'], props['shadow'], props['ring'], props['name_plate']}
    animated.update(props['bubbles']); animated.update(props['hero_table'])
    animated.update(props['hero_mug'].children_recursive)
    animated.update(props['hanging_mug'].children_recursive)
    by_mat = {}
    for o in list(bpy.data.objects):
        if o.type != 'MESH' or o in animated:
            continue
        if o.name.startswith(('remy_', 'mayor_', 'gary_')):
            continue
        key = o.data.materials[0].name if o.data.materials else ''
        by_mat.setdefault(key, []).append(o)
    for objs in by_mat.values():
        if len(objs) > 1:
            bpy.ops.object.select_all(action='DESELECT')
            for o in objs:
                o.select_set(True)
            bpy.context.view_layer.objects.active = objs[0]
            bpy.ops.object.join()
    print('OBJECTS_AFTER_MERGE', len(bpy.data.objects))
    blob_m = mat('blob_shadow', '#0a0812', 1.0)
    blob_m.blend_method = 'BLEND'
    blob_m.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.42
    for c in chars.values():
        bpy.ops.mesh.primitive_circle_add(location=(0.35, 0.3, 0.03), radius=1.55, vertices=28)
        blob = bpy.context.object; blob.name = c['name'] + '_blob'
        blob.data.materials.append(blob_m)
        blob.parent = c['root']
        blob.matrix_parent_inverse = Matrix.Identity(4)
        blob.location = (0.35, 0.3, 0.03)
    # hand mugs
    gary_mug = make_mug(0.95)
    gary_mug.parent = chars['gary']['joints']['wristR']
    gary_mug.matrix_parent_inverse = Matrix.Identity(4)
    gary_mug.location = (0, -0.28, -0.9)
    remy_mug = make_mug(0.9)
    remy_mug.parent = chars['remy']['joints']['wristL']
    remy_mug.matrix_parent_inverse = Matrix.Identity(4)
    remy_mug.location = (0, -0.28, -0.9)
    # camera
    bpy.ops.object.camera_add()
    cam = bpy.context.object; scene.camera = cam
    cam.data.lens = 38; cam.data.sensor_width = 36
    cam.data.dof.use_dof = False  # Owen speed standard: no depth of field

    total = int(DUR * FPS)
    if args.stills:
        frame_range = []
    elif args.frames:
        _a, _b = (int(v) for v in args.frames.split('-'))
        frame_range = range(max(1, _a - 1), min(total, _b + 1) + 1)
    else:
        frame_range = range(1, total + 1)
    bubble_seed = []
    for i in range(90):
        bubble_seed.append((-9 + (i * 37 % 180) / 10, -9 + (i * 53 % 150) / 10,
                            (i * 29 % 100) / 100, 0.55 + (i * 17 % 50) / 70,
                            0.07 + (i * 23 % 16) / 90, i < 42))
    for f in frame_range:
        t = (f - 1) / FPS
        s = seg_of(t); u = clamp01((t - B[s]) / (B[s + 1] - B[s])); e = ease(u)
        for c in chars.values():
            apply_pose(c, t)
            keyframe_all(c, f)
            if f in (1, total) or f % 3 == 0 or abs(t - B[s]) < 1.5 / FPS:
                for d in c['decals'].values():
                    d.keyframe_insert('hide_render', frame=f)
        set_hide(remy_mug, s not in (1,), f)
        # props visibility / animation
        hero_on = (s == 2)
        set_hide(props['hero_mug'], not hero_on, f)
        for o in props['hero_table']:
            o.hide_render = not hero_on
            o.keyframe_insert('hide_render', frame=f)
        props['name_plate'].hide_render = not (s == 2 and u > 0.3)
        props['name_plate'].keyframe_insert('hide_render', frame=f)
        props['shadow'].hide_render = not (5 <= s <= 8)
        props['shadow'].keyframe_insert('hide_render', frame=f)
        props['ring'].hide_render = not (s == 8)
        props['ring'].keyframe_insert('hide_render', frame=f)
        lid_bounce = abs(math.sin(t * 5.2)) * (0.34 if s == 4 else 0.16) if s in (3, 4) else 0
        props['hero_lid'].location.z = 2.36 * 1.18 + lid_bounce
        props['hero_lid'].keyframe_insert('location', frame=f)
        props['hanging_mug'].rotation_euler = (0, 0.09 * math.sin(t * 1.7), 0)
        props['hanging_mug'].keyframe_insert('rotation_euler', frame=f)
        flick = 0.35 if (s == 4 and math.sin(t * 47) <= -0.25) else 1.0
        glow.data.energy = 900 * flick * (0.94 + 0.06 * math.sin(t * 3.1))
        glow.data.keyframe_insert('energy', frame=f)
        intensity = 1.35 if s >= 9 else (0.8 if s == 4 else (0.45 if s == 3 else 0.17))
        if f % 2 == 1 or f == total:
            for i, b in enumerate(props['bubbles']):
                bx, by, ph, sp, bs, from_barrel = bubble_seed[i]
                rise = (t * sp * (1.7 if s >= 9 else 1) + ph * 8) % 8
                if from_barrel:
                    bx = -5.8 + math.sin(i * 2.4) * 0.8
                    by = 4.8 + math.cos(i * 1.9) * 0.8
                sc = bs * intensity * (0.6 + rise / 9) * ((8 - rise) * 1.6 if rise > 7.4 else 1)
                b.location = (bx + math.sin(t * 1.3 + i) * 0.22, by, 0.25 + rise)
                b.scale = (max(sc, 0.001),) * 3
                b.keyframe_insert('location', frame=f)
                b.keyframe_insert('scale', frame=f)
        # camera
        sh = SHOTS[s]
        pos = Vector(tuple(lerp(sh[0][i], sh[1][i], e) for i in range(3)))
        look = Vector(tuple(lerp(sh[2][i], sh[3][i], e) for i in range(3)))
        cam.location = pos
        cam.rotation_euler = (look - pos).to_track_quat('-Z', 'Y').to_euler()
        cam.keyframe_insert('location', frame=f)
        cam.keyframe_insert('rotation_euler', frame=f)

    scene.frame_start = 1; scene.frame_end = total
    if args.stills:
        for ts in args.stills.split(','):
            t = float(ts)
            s = seg_of(t); u = clamp01((t - B[s]) / (B[s + 1] - B[s])); e = ease(u)
            for c in chars.values():
                apply_pose(c, t)
            set_hide(remy_mug, s not in (1,))
            set_hide(props['hero_mug'], not (s == 2))
            for o in props['hero_table']:
                o.hide_render = not (s == 2)
            props['name_plate'].hide_render = not (s == 2 and u > 0.3)
            props['shadow'].hide_render = not (5 <= s <= 8)
            props['ring'].hide_render = not (s == 8)
            props['hero_lid'].location.z = 2.36 * 1.18 + (
                abs(math.sin(t * 5.2)) * (0.34 if s == 4 else 0.16) if s in (3, 4) else 0)
            intensity = 1.35 if s >= 9 else (0.8 if s == 4 else (0.45 if s == 3 else 0.17))
            for i, b in enumerate(props['bubbles']):
                bx, by, ph, sp, bs, from_barrel = bubble_seed[i]
                rise = (t * sp * (1.7 if s >= 9 else 1) + ph * 8) % 8
                if from_barrel:
                    bx = -5.8 + math.sin(i * 2.4) * 0.8
                    by = 4.8 + math.cos(i * 1.9) * 0.8
                sc = bs * intensity * (0.6 + rise / 9) * ((8 - rise) * 1.6 if rise > 7.4 else 1)
                b.location = (bx + math.sin(t * 1.3 + i) * 0.22, by, 0.25 + rise)
                b.scale = (max(sc, 0.001),) * 3
            sh = SHOTS[s]
            pos = Vector(tuple(lerp(sh[0][i], sh[1][i], e) for i in range(3)))
            look = Vector(tuple(lerp(sh[2][i], sh[3][i], e) for i in range(3)))
            cam.location = pos
            cam.rotation_euler = (look - pos).to_track_quat('-Z', 'Y').to_euler()
            bpy.context.view_layer.update()
            scene.render.filepath = os.path.join(args.out, f"still-{ts}.png")
            bpy.ops.render.render(write_still=True)
            print('STILL', ts)
    else:
        a, b = (1, total)
        if args.frames:
            a, b = (int(v) for v in args.frames.split('-'))
        scene.frame_start = a; scene.frame_end = b
        scene.render.filepath = os.path.join(args.out, 'f')
        bpy.ops.render.render(animation=True)
        print('RENDERED', a, b)
    print('DONE')

if __name__ == '__main__':
    main()
