"""cross_bridge.py — original replica of the Yunjing Town 01 "fine-built" asset
library interface, written from scratch for Owen's blender-cloud-render
Town Story (Blender EEVEE) pipeline. No Yunjing or town-story-engine code.

Conventions (per the 01-style API manual):
  +Z up, ground z=0, 1 unit = 1 metre, rot_z=0 faces -Y, adult ~2.3 m tall.

API:
  spawn_asset(slug, loc=(0,0,0), rot_z=0.0, scale=None, name=None,
              coll=None, **extra) -> root Empty object
  list_assets() -> [slug, ...]
  ASSETS -> {slug: {"kind": ..., "label": ...}}

Integration: drop this file at town-story/overlay/bounce/render/cross_bridge.py
(the workflow copies overlay/ over the engine root). A setlib set module or a
clip story can then `import cross_bridge as CB` from bounce/render (that dir
is already on sys.path in the render) and call CB.spawn_asset(...).
For Town Story stud units pass scale~=2.2 (2.3 m person -> ~5 studs).
"""
import math

import bpy

# ---------------------------------------------------------------- materials
_MATS = {}


def _lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _rgba(hexcol, alpha=1.0):
    h = hexcol.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))
    return (_lin(r), _lin(g), _lin(b), alpha)


def mat(color, rough=0.55, metal=0.0, emit=None, emit_strength=0.0, alpha=1.0):
    key = (color, rough, metal, emit, emit_strength, alpha)
    if key in _MATS:
        return _MATS[key]
    m = bpy.data.materials.new("yj_" + color.lstrip("#"))
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = _rgba(color, alpha)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Alpha"].default_value = alpha
    if emit:
        bsdf.inputs["Emission Color"].default_value = _rgba(emit)
        bsdf.inputs["Emission Strength"].default_value = emit_strength
    if alpha < 1.0:
        m.surface_render_method = "BLENDED"
    _MATS[key] = m
    return m


GLASS = lambda: mat("#9fd4e8", rough=0.08, metal=0.1, alpha=0.55)  # noqa: E731
CHROME = lambda: mat("#d7dde3", rough=0.18, metal=0.9)  # noqa: E731
GOLD = lambda: mat("#e8b73c", rough=0.3, metal=0.85)  # noqa: E731
WHITE = lambda: mat("#f7f5ef", rough=0.5)  # noqa: E731
BLACK = lambda: mat("#1c1e24", rough=0.6)  # noqa: E731

# ---------------------------------------------------------------- primitives
_ROOT = None
_SEQ = [0]


def _finish(ob, material, bevel=0.0):
    _SEQ[0] += 1
    ob.name = "%s_%03d" % (_ROOT.name, _SEQ[0])
    if material:
        ob.data.materials.append(material)
    if bevel > 0 and ob.type == "MESH":
        mod = ob.modifiers.new("bev", "BEVEL")
        mod.width = bevel
        mod.segments = 2
    ob.parent = _ROOT
    return ob


def box(size, loc, material, rot=(0, 0, 0), bevel=0.025):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    ob = bpy.context.object
    ob.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = min(bevel, min(size) * 0.32) if bevel else 0.0
    return _finish(ob, material, b)


def cyl(radius, depth, loc, material, rot=(0, 0, 0), verts=24, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, vertices=verts,
                                        location=loc, rotation=rot)
    return _finish(bpy.context.object, material, bevel)


def cone(r1, r2, depth, loc, material, rot=(0, 0, 0), verts=24):
    bpy.ops.mesh.primitive_cone_add(radius1=r1, radius2=r2, depth=depth, vertices=verts,
                                    location=loc, rotation=rot)
    return _finish(bpy.context.object, material)


def sphere(radius, loc, material, scale=(1, 1, 1), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, segments=24, ring_count=16,
                                         location=loc, rotation=rot)
    ob = bpy.context.object
    ob.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    for p in ob.data.polygons:
        p.use_smooth = True
    return _finish(ob, material)


def torus(major, minor, loc, material, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor,
                                     major_segments=28, minor_segments=10,
                                     location=loc, rotation=rot)
    ob = bpy.context.object
    for p in ob.data.polygons:
        p.use_smooth = True
    return _finish(ob, material)


def text(body, size, loc, material, rot=(math.radians(90), 0, 0), extrude=0.03,
         align="CENTER"):
    """Sign text; default rotation faces -Y and reads correctly from the front."""
    cu = bpy.data.curves.new("txt", "FONT")
    cu.body = body
    cu.size = size
    cu.align_x = align
    cu.align_y = "CENTER"
    cu.extrude = extrude
    cu.bevel_depth = 0.006
    ob = bpy.data.objects.new("txt", cu)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = rot
    return _finish(ob, material)


def flat_shape(points, depth, loc, material, rot=(0, 0, 0)):
    """Extruded 2D polygon (points in XY), thickness along Z, centred."""
    n = len(points)
    verts = [(x, y, -depth / 2) for x, y in points] + [(x, y, depth / 2) for x, y in points]
    faces = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, j + n, i + n))
    me = bpy.data.meshes.new("flat")
    me.from_pydata(verts, [], faces)
    me.update()
    ob = bpy.data.objects.new("flat", me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = rot
    return _finish(ob, material)


def star_points(r_out, r_in, n=5, phase=math.pi / 2):
    pts = []
    for i in range(2 * n):
        r = r_out if i % 2 == 0 else r_in
        a = phase + i * math.pi / n
        pts.append((r * math.cos(a), r * math.sin(a)))
    return pts


def wedge(width, depth, h_front, h_back, loc, material, bevel=0.02):
    """Prism: front (-Y) height h_front, back (+Y) height h_back, base z=loc z."""
    x, y, z = loc
    hw, hd = width / 2, depth / 2
    v = [(-hw, -hd, 0), (hw, -hd, 0), (hw, hd, 0), (-hw, hd, 0),
         (-hw, -hd, h_front), (hw, -hd, h_front), (hw, hd, h_back), (-hw, hd, h_back)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    me = bpy.data.meshes.new("wedge")
    me.from_pydata(v, [], f)
    me.update()
    ob = bpy.data.objects.new("wedge", me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = (x, y, z)
    return _finish(ob, material, bevel)


# ---------------------------------------------------------------- people
def _face(head_c, head_w, skin_dark="#2a2320", smile=True, brows=True, blush=False):
    """Eyes/brows/mouth on the -Y face of a block head centred at head_c."""
    x, y, z = head_c
    fy = y - head_w / 2 - 0.012
    eye = mat(skin_dark, rough=0.35)
    for sx in (-1, 1):
        box((0.085, 0.03, 0.13), (x + sx * 0.16, fy, z + 0.05), eye, bevel=0.01)
        box((0.03, 0.032, 0.045), (x + sx * 0.16 + 0.018, fy - 0.004, z + 0.085),
            WHITE(), bevel=0.005)
        if brows:
            box((0.15, 0.03, 0.04), (x + sx * 0.16, fy, z + 0.19), eye,
                rot=(0, 0, sx * math.radians(-6)), bevel=0.01)
        if blush:
            box((0.11, 0.02, 0.06), (x + sx * 0.27, fy, z - 0.08),
                mat("#f2a18e", rough=0.7), bevel=0.01)
    if smile:
        box((0.2, 0.03, 0.045), (x, fy, z - 0.13), mat("#8a4a3a", rough=0.5), bevel=0.012)
        for sx in (-1, 1):
            box((0.05, 0.03, 0.04), (x + sx * 0.12, fy, z - 0.105),
                mat("#8a4a3a", rough=0.5), rot=(0, 0, sx * math.radians(35)), bevel=0.01)
    box((0.07, 0.05, 0.1), (x, fy - 0.01, z - 0.02), mat("#e8a878", rough=0.65), bevel=0.015)


def _person(skin="#f2b98a", hair=None, top="#3a6fd8", sleeves=None, pants="#2e3a52",
            shoes="#f7f5ef", shoe_sole="#d84a4a", face_kw=None):
    """Blocky adult, 2.3 m. Returns dict of anchor heights for accessories."""
    skin_m, top_m = mat(skin, rough=0.65), mat(top, rough=0.7)
    sleeve_m = mat(sleeves or top, rough=0.7)
    pants_m, shoe_m = mat(pants, rough=0.75), mat(shoes, rough=0.5)
    # legs + shoes
    for sx in (-1, 1):
        box((0.27, 0.3, 0.78), (sx * 0.17, 0, 0.47), pants_m, bevel=0.04)
        box((0.3, 0.46, 0.13), (sx * 0.17, -0.07, 0.065), shoe_m, bevel=0.04)
        box((0.31, 0.47, 0.045), (sx * 0.17, -0.07, 0.023), mat(shoe_sole, rough=0.6),
            bevel=0.015)
    # torso
    box((0.78, 0.44, 0.86), (0, 0, 1.29), top_m, bevel=0.07)
    # arms: shoulder pads + sleeves angled slightly out + hands
    for sx in (-1, 1):
        box((0.26, 0.34, 0.3), (sx * 0.5, 0, 1.62), sleeve_m, bevel=0.06)
        box((0.24, 0.28, 0.66), (sx * 0.56, 0, 1.22), sleeve_m,
            rot=(0, sx * math.radians(6), 0), bevel=0.05)
        box((0.22, 0.24, 0.2), (sx * 0.6, 0, 0.84), skin_m, bevel=0.05)
    # neck + head
    box((0.26, 0.26, 0.16), (0, 0, 1.78), skin_m, bevel=0.04)
    box((0.68, 0.62, 0.66), (0, 0, 2.02), skin_m, bevel=0.09)
    for sx in (-1, 1):  # ears
        box((0.07, 0.14, 0.18), (sx * 0.36, 0, 2.0), skin_m, bevel=0.03)
    _face((0, 0, 2.02), 0.62, **(face_kw or {}))
    if hair:
        hair((0, 0, 2.02))
    return {"head": (0, 0, 2.02), "chest_y": -0.235, "waist_z": 0.92}


def _hair_cap(color, style="sweep"):
    def build(c):
        m = mat(color, rough=0.75)
        box((0.72, 0.66, 0.2), (c[0], c[1] + 0.02, c[2] + 0.32), m, bevel=0.07)
        box((0.72, 0.14, 0.42), (c[0], c[1] + 0.27, c[2] + 0.12), m, bevel=0.05)
        for sx in (-1, 1):
            box((0.1, 0.6, 0.4), (c[0] + sx * 0.33, c[1] + 0.02, c[2] + 0.12), m, bevel=0.04)
        if style == "sweep":  # fringe swept to one side
            box((0.66, 0.12, 0.18), (c[0] - 0.04, c[1] - 0.3, c[2] + 0.27), m,
                rot=(0, 0, math.radians(-7)), bevel=0.05)
            box((0.3, 0.1, 0.14), (c[0] + 0.22, c[1] - 0.31, c[2] + 0.2), m,
                rot=(0, 0, math.radians(18)), bevel=0.04)
        elif style == "neat":  # side part, tidy fringe line
            box((0.7, 0.1, 0.14), (c[0], c[1] - 0.3, c[2] + 0.3), m, bevel=0.04)
            box((0.06, 0.5, 0.05), (c[0] - 0.2, c[1], c[2] + 0.43),
                mat("#000000", rough=0.8), bevel=0.01)
        elif style == "buzz":
            pass
    return build


# ---------------------------------------------------------------- characters
def _larp_blue_star_hero():
    a = _person(skin="#f2b98a", hair=_hair_cap("#3a2a20", "sweep"),
                top="#2f6fe4", pants="#26324a", shoes="#ffffff", shoe_sole="#2f6fe4",
                face_kw={"blush": True})
    hood = mat("#2f6fe4", rough=0.7)
    # hood bunched behind neck + hood rim
    box((0.62, 0.3, 0.42), (0, 0.3, 1.72), hood, bevel=0.1)
    torus(0.3, 0.09, (0, 0.12, 1.86), mat("#2458b8", rough=0.7),
          rot=(math.radians(72), 0, 0))
    # kangaroo pocket + drawstrings + white star emblem
    box((0.5, 0.07, 0.3), (0, -0.24, 1.02), mat("#2a63c8", rough=0.7), bevel=0.03)
    for sx in (-1, 1):
        cyl(0.022, 0.34, (sx * 0.13, -0.26, 1.42), WHITE(),
            rot=(math.radians(8), 0, sx * math.radians(6)), verts=10)
        sphere(0.04, (sx * 0.15, -0.28, 1.25), mat("#ffd23c", rough=0.4))
        box((0.26, 0.3, 0.1), (sx * 0.57, 0, 0.98), mat("#2458b8", rough=0.7),
            rot=(0, sx * math.radians(6), 0), bevel=0.03)  # cuffs
    flat_shape(star_points(0.21, 0.088), 0.045, (0, -0.245, 1.42),
               mat("#ffffff", rough=0.45, emit="#cfe4ff", emit_strength=0.25),
               rot=(math.radians(90), 0, 0))
    # jeans stitching + sneaker stripes
    for sx in (-1, 1):
        box((0.02, 0.02, 0.6), (sx * 0.17, -0.16, 0.47), mat("#e8a33c", rough=0.7),
            bevel=0.005)
        box((0.31, 0.1, 0.05), (sx * 0.17, -0.2, 0.1), mat("#2f6fe4", rough=0.5),
            bevel=0.01)
    return a


def _tony_musk_mayor():
    a = _person(skin="#eec39a", hair=_hair_cap("#4a3a2c", "neat"),
                top="#232936", sleeves="#232936", pants="#232936",
                shoes="#3a2a1e", shoe_sole="#241a12")
    suit, shirt = mat("#232936", rough=0.65), WHITE()
    # shirt triangle, tie, lapels, pocket square, buttons
    flat_shape([(-0.17, 0.3), (0.17, 0.3), (0.05, -0.32), (-0.05, -0.32)], 0.04,
               (0, -0.235, 1.42), shirt, rot=(math.radians(90), 0, 0))
    box((0.11, 0.05, 0.14), (0, -0.26, 1.66), mat("#b02a37", rough=0.45), bevel=0.02)
    flat_shape([(-0.055, 0.22), (0.055, 0.22), (0.085, -0.2), (0, -0.3), (-0.085, -0.2)],
               0.04, (0, -0.265, 1.36), mat("#b02a37", rough=0.45),
               rot=(math.radians(90), 0, 0))
    for sx in (-1, 1):
        flat_shape([(0, 0.34), (0.24, 0.1), (0.1, -0.3), (0, -0.12)], 0.045,
                   (sx * 0.14, -0.24, 1.4), mat("#2c3444", rough=0.6),
                   rot=(math.radians(90), 0, 0) if sx > 0 else (math.radians(90), 0, math.pi))
        cyl(0.035, 0.03, (sx * 0.2, -0.24, 1.08), GOLD(),
            rot=(math.radians(90), 0, 0), verts=14)
    box((0.13, 0.04, 0.09), (-0.27, -0.24, 1.56), mat("#ffd23c", rough=0.5), bevel=0.01)
    flat_shape(star_points(0.055, 0.024), 0.03, (0.27, -0.25, 1.58), GOLD(),
               rot=(math.radians(90), 0, 0))  # mayor pin
    box((0.8, 0.46, 0.09), (0, 0, 0.9), mat("#171c26", rough=0.6), bevel=0.03)  # belt line
    box((0.16, 0.05, 0.1), (0, -0.24, 0.9), GOLD(), bevel=0.015)
    return a


def _orange_prisoner():
    a = _person(skin="#d99a68", hair=_hair_cap("#1e1a16", "buzz"),
                top="#f2761d", sleeves="#f2761d", pants="#e86a14",
                shoes="#e8e4da", shoe_sole="#8a8578", face_kw={"brows": True})
    # buzz-cut scalp tint + stubble jaw
    box((0.7, 0.64, 0.16), (0, 0.01, 2.33), mat("#2a241e", rough=0.85), bevel=0.06)
    box((0.6, 0.06, 0.24), (0, -0.3, 1.82), mat("#8a6a52", rough=0.9), bevel=0.04)
    # white chest panel with prisoner number, back panel
    box((0.46, 0.05, 0.34), (0, -0.235, 1.44), WHITE(), bevel=0.02)
    text("0427", 0.19, (0, -0.27, 1.44), mat("#232936", rough=0.5), extrude=0.012)
    box((0.5, 0.05, 0.3), (0, 0.235, 1.44), WHITE(), bevel=0.02)
    text("0427", 0.17, (0, 0.27, 1.44), mat("#232936", rough=0.5),
         rot=(math.radians(90), 0, math.radians(180)), extrude=0.012)
    # reflective stripes on torso/legs, collar, cuffs
    stripe = mat("#f7f5ef", rough=0.35, emit="#ffffff", emit_strength=0.18)
    box((0.8, 0.46, 0.07), (0, 0, 1.12), stripe, bevel=0.02)
    box((0.5, 0.3, 0.1), (0, 0, 1.74), mat("#d95f0e", rough=0.7), bevel=0.03)
    for sx in (-1, 1):
        box((0.29, 0.32, 0.07), (sx * 0.17, 0, 0.24), stripe, bevel=0.02)
        box((0.26, 0.3, 0.09), (sx * 0.57, 0, 0.99), mat("#d95f0e", rough=0.7),
            rot=(0, sx * math.radians(6), 0), bevel=0.03)
    # ball-and-chain at ankle
    torus(0.11, 0.03, (0.17, 0, 0.18), CHROME(), rot=(math.radians(90), 0, 0))
    for i in range(4):
        torus(0.055, 0.018, (0.3 + i * 0.09, -0.05 - i * 0.02, 0.1 - i * 0.012),
              mat("#6b7280", rough=0.35, metal=0.8),
              rot=(math.radians(90), 0, math.radians(90 * (i % 2))))
    sphere(0.21, (0.78, -0.16, 0.21), mat("#3c424c", rough=0.35, metal=0.75))
    return a


def _smalltown_sheriff():
    a = _person(skin="#e8b088", hair=None, top="#8a6a48", sleeves="#8a6a48",
                pants="#3d4a63", shoes="#4a2f1c", shoe_sole="#2e1d10")
    # moustache + side hair under hat
    for sx in (-1, 1):
        box((0.2, 0.05, 0.07), (sx * 0.11, -0.32, 1.93), mat("#5a4632", rough=0.85),
            rot=(0, 0, sx * math.radians(-14)), bevel=0.02)
        box((0.09, 0.55, 0.34), (sx * 0.33, 0.02, 2.14), mat("#5a4632", rough=0.85),
            bevel=0.04)
    # cowboy hat: wide brim (slightly cupped via two discs), crown, band
    hat = mat("#a67c52", rough=0.8)
    cyl(0.58, 0.045, (0, 0, 2.36), hat, verts=36)
    for sx in (-1, 1):
        box((0.34, 0.7, 0.04), (sx * 0.5, 0, 2.42), hat,
            rot=(0, sx * math.radians(-22), 0), bevel=0.015)
    cyl(0.34, 0.34, (0, 0, 2.53), hat, verts=28)
    sphere(0.34, (0, 0, 2.68), hat, scale=(1, 1, 0.45))
    cyl(0.355, 0.11, (0, 0, 2.42), mat("#5a3a22", rough=0.7), verts=28)
    flat_shape(star_points(0.07, 0.03), 0.03, (0, -0.36, 2.42), GOLD(),
               rot=(math.radians(90), 0, 0))
    # shirt: placket, buttons, chest pockets, gold star badge, neckerchief
    box((0.09, 0.04, 0.8), (0, -0.235, 1.3), mat("#7a5c3e", rough=0.75), bevel=0.01)
    for i in range(4):
        cyl(0.028, 0.03, (0, -0.26, 1.58 - i * 0.19), mat("#e8dcc4", rough=0.4),
            rot=(math.radians(90), 0, 0), verts=12)
    for sx in (-1, 1):
        box((0.24, 0.05, 0.22), (sx * 0.24, -0.235, 1.34), mat("#7a5c3e", rough=0.75),
            bevel=0.02)
        box((0.25, 0.055, 0.07), (sx * 0.24, -0.24, 1.47), mat("#6b4f33", rough=0.75),
            bevel=0.015)
    flat_shape(star_points(0.11, 0.047), 0.04, (-0.24, -0.27, 1.58), GOLD(),
               rot=(math.radians(90), 0, 0))
    flat_shape([(-0.16, 0.1), (0.16, 0.1), (0, -0.22)], 0.04, (0, -0.25, 1.68),
               mat("#b02a37", rough=0.7), rot=(math.radians(90), 0, 0))
    # duty belt: buckle, holster + revolver grip, cuffs ring, boots
    box((0.82, 0.48, 0.13), (0, 0, 0.9), mat("#4a2f1c", rough=0.7), bevel=0.03)
    box((0.2, 0.05, 0.11), (0, -0.25, 0.9), GOLD(), bevel=0.015)
    box((0.16, 0.24, 0.42), (0.48, -0.05, 0.68), mat("#5a3a22", rough=0.75),
        rot=(0, math.radians(5), 0), bevel=0.03)
    box((0.09, 0.14, 0.2), (0.5, -0.08, 0.95), mat("#8a5a34", rough=0.6),
        rot=(math.radians(-18), 0, 0), bevel=0.03)
    torus(0.09, 0.022, (-0.46, -0.12, 0.82), CHROME(), rot=(0, math.radians(90), 0))
    for sx in (-1, 1):
        box((0.32, 0.34, 0.3), (sx * 0.17, 0, 0.2), mat("#4a2f1c", rough=0.65), bevel=0.04)
        cyl(0.05, 0.03, (sx * 0.17, 0.26, 0.09), GOLD(),
            rot=(0, math.radians(90), 0), verts=10)  # spur
    return a


# ---------------------------------------------------------------- buildings
def _window(w, h, loc, frame="#f7f5ef", mullions=2, glow="#ffe9c4"):
    x, y, z = loc
    box((w, 0.08, h), loc, mat(glow, rough=0.6, emit=glow, emit_strength=0.35), bevel=0.01)
    box((w - 0.1, 0.05, h - 0.1), (x, y - 0.035, z), GLASS(), bevel=0.01)
    fm = mat(frame, rough=0.5)
    box((w + 0.08, 0.1, 0.09), (x, y - 0.02, z + h / 2), fm, bevel=0.02)
    box((w + 0.12, 0.14, 0.09), (x, y - 0.04, z - h / 2), fm, bevel=0.02)
    for sx in (-1, 1):
        box((0.09, 0.1, h), (x + sx * w / 2, y - 0.02, z), fm, bevel=0.02)
    for i in range(1, mullions + 1):
        box((0.055, 0.07, h - 0.06), (x - w / 2 + i * w / (mullions + 1), y - 0.045, z),
            fm, bevel=0.01)
    box((w - 0.06, 0.07, 0.055), (x, y - 0.045, z + h * 0.18), fm, bevel=0.01)


def _door(w, h, loc, color="#7a4a2c", glass=True):
    x, y, z = loc  # z = floor
    box((w + 0.16, 0.12, h + 0.1), (x, y, z + h / 2), WHITE(), bevel=0.02)
    box((w, 0.09, h), (x, y - 0.03, z + h / 2), mat(color, rough=0.55), bevel=0.02)
    if glass:
        box((w * 0.62, 0.05, h * 0.42), (x, y - 0.07, z + h * 0.68), GLASS(), bevel=0.01)
        box((w * 0.7, 0.06, 0.06), (x, y - 0.075, z + h * 0.9), WHITE(), bevel=0.01)
    box((w * 0.7, 0.05, h * 0.3), (x, y - 0.07, z + h * 0.22),
        mat(color, rough=0.45), bevel=0.02)
    sphere(0.055, (x + w * 0.36, y - 0.12, z + h * 0.48), GOLD())
    box((w + 0.3, 0.5, 0.09), (x, y - 0.28, z + 0.045), mat("#c9c2b4", rough=0.85),
        bevel=0.02)  # step


def _awning(w, loc, c1="#2e8b74", c2="#f7f5ef", depth=1.15):
    x, y, z = loc
    n = max(6, int(w / 0.55))
    for i in range(n):
        box((w / n - 0.015, depth, 0.05),
            (x - w / 2 + (i + 0.5) * w / n, y - depth / 2 * 0.86, z - depth * 0.22),
            mat(c1 if i % 2 == 0 else c2, rough=0.75),
            rot=(math.radians(-24), 0, 0), bevel=0.012)
        box((w / n - 0.015, 0.05, 0.26),
            (x - w / 2 + (i + 0.5) * w / n, y - depth * 0.92, z - depth * 0.48),
            mat(c1 if i % 2 == 0 else c2, rough=0.75), bevel=0.012)
    for sx in (-1, 1):
        cyl(0.03, depth * 1.02, (x + sx * (w / 2 - 0.08), y - depth * 0.45, z - depth * 0.24),
            mat("#3c424c", rough=0.4, metal=0.6),
            rot=(math.radians(66), 0, 0), verts=10)


def _planter(loc, w=1.1):
    x, y, z = loc
    box((w, 0.42, 0.42), (x, y, z + 0.21), mat("#a85f3c", rough=0.8), bevel=0.03)
    box((w - 0.08, 0.34, 0.08), (x, y, z + 0.44), mat("#4a3826", rough=0.95), bevel=0.02)
    for i, dx in enumerate((-0.32, 0.0, 0.32)):
        sphere(0.21, (x + dx * w, y, z + 0.58), mat("#3f9e4d", rough=0.85),
               scale=(1, 0.85, 0.8))
        for j, (fx, fz, fc) in enumerate(((-0.1, 0.72, "#ff6b9d"), (0.12, 0.66, "#ffd23c"),
                                          (0.0, 0.78, "#ff8a5c"))):
            sphere(0.055, (x + dx * w + fx, y - 0.14, z + fz), mat(fc, rough=0.6))


def _yunjing_cafe():
    wall, trim, roof = mat("#f3e2c7", rough=0.8), mat("#2e8b74", rough=0.6), \
        mat("#b0533c", rough=0.8)
    box((8.4, 5.2, 0.24), (0, 0, 0.12), mat("#c9c2b4", rough=0.9), bevel=0.03)  # slab
    box((8.0, 4.8, 3.5), (0, 0.1, 1.99), wall, bevel=0.05)
    box((8.3, 5.1, 0.32), (0, 0.1, 3.9), trim, bevel=0.04)          # cornice
    wedge(8.5, 5.4, 0.15, 1.15, (0, 0.1, 4.06), roof)               # sloped roof
    for i in range(9):                                               # roof ribs
        box((0.09, 5.45, 0.07), (-3.8 + i * 0.95, 0.1, 4.72), mat("#9c4630", rough=0.8),
            rot=(math.radians(10.5), 0, 0), bevel=0.01)
    box((8.34, 0.18, 0.85), (0, -2.42, 3.42), trim, bevel=0.03)      # sign band
    text("YUNJING CAFE", 0.56, (0, -2.56, 3.42),
         mat("#ffffff", rough=0.4, emit="#ffffff", emit_strength=0.35), extrude=0.05)
    for sx in (-1, 1):                                               # sign lamps
        cyl(0.035, 0.4, (sx * 3.4, -2.62, 3.95), BLACK(),
            rot=(math.radians(55), 0, 0), verts=10)
        cone(0.16, 0.05, 0.18, (sx * 3.4, -2.8, 3.82), mat("#2e8b74", rough=0.5),
             rot=(math.radians(180), 0, 0), verts=18)
        sphere(0.06, (sx * 3.4, -2.8, 3.74),
               mat("#ffe9a3", emit="#ffd98a", emit_strength=2.2))
    _window(2.5, 1.9, (-2.45, -2.32, 1.55), frame="#2e8b74", mullions=2)
    _window(2.5, 1.9, (2.45, -2.32, 1.55), frame="#2e8b74", mullions=2)
    _door(1.15, 2.35, (0, -2.34, 0.24), color="#2e8b74")
    text("OPEN", 0.2, (0, -2.47, 2.78), mat("#ffd23c", emit="#ffb52e", emit_strength=1.4),
         extrude=0.02)
    _awning(7.6, (0, -2.38, 2.95))
    for sx in (-1, 1):                                               # side windows
        box((0.08, 1.7, 1.4), (sx * 4.02, 0.1, 1.9), GLASS(), bevel=0.01)
        box((0.1, 1.86, 0.1), (sx * 4.02, 0.1, 2.65), trim, bevel=0.02)
        box((0.1, 1.86, 0.1), (sx * 4.02, 0.1, 1.15), trim, bevel=0.02)
    # outdoor tables, chairs, parasol, menu board, planters
    for tx in (-2.6, 2.6):
        cyl(0.55, 0.06, (tx, -4.3, 0.78), WHITE(), verts=24)
        cyl(0.05, 0.75, (tx, -4.3, 0.4), CHROME(), verts=12)
        cyl(0.3, 0.05, (tx, -4.3, 0.03), CHROME(), verts=20)
        cyl(0.11, 0.14, (tx + 0.22, -4.42, 0.88), mat("#ff6b9d", rough=0.5), verts=16)
        for cx, cz in ((tx - 0.95, 0), (tx + 0.95, 180)):
            box((0.48, 0.46, 0.07), (cx, -4.3, 0.48), trim, bevel=0.02)
            box((0.48, 0.07, 0.55), (cx + (0.24 if cz == 0 else -0.24), -4.3, 0.78),
                trim, bevel=0.02)
            for lx in (-0.18, 0.18):
                for ly in (-0.16, 0.16):
                    cyl(0.028, 0.48, (cx + lx, -4.3 + ly, 0.24), BLACK(), verts=8)
    cyl(0.045, 2.5, (0, -4.5, 1.25), mat("#8a6a48", rough=0.7), verts=12)
    cone(1.7, 0.06, 0.55, (0, -4.5, 2.62), mat("#ff8a5c", rough=0.75), verts=10)
    box((0.72, 0.06, 1.05), (1.35, -3.35, 0.56), mat("#2c3444", rough=0.6),
        rot=(math.radians(-12), 0, math.radians(-8)), bevel=0.02)
    text("MENU", 0.24, (1.32, -3.42, 0.88), mat("#ffffff", rough=0.5),
         rot=(math.radians(78), 0, math.radians(-8)), extrude=0.01)
    _planter((-3.9, -2.9, 0.24))
    _planter((3.9, -2.9, 0.24))


def _burger(loc, r=0.85):
    x, y, z = loc
    bun = mat("#e8a854", rough=0.65)
    sphere(r, (x, y, z + r * 0.32), bun, scale=(1, 1, 0.52))                    # top bun
    for i in range(9):                                                           # sesame
        a = i * 2.4
        sphere(0.055, (x + math.cos(a) * r * 0.55, y + math.sin(a) * r * 0.55,
                       z + r * 0.78), mat("#fff3d6", rough=0.6), scale=(1, 0.7, 0.45))
    cyl(r * 1.04, r * 0.16, (x, y, z + r * 0.1), mat("#57b34c", rough=0.8), verts=28)
    box((r * 1.72, r * 1.72, r * 0.09), (x, y, z - r * 0.02),
        mat("#ffb52e", rough=0.5), rot=(0, 0, math.radians(18)), bevel=0.02)    # cheese
    cyl(r * 0.98, r * 0.3, (x, y, z - r * 0.22), mat("#7a4a2c", rough=0.85), verts=28)
    cyl(r * 1.02, r * 0.13, (x, y, z - r * 0.42), mat("#e84a4a", rough=0.55), verts=28)
    sphere(r, (x, y, z - r * 0.62), bun, scale=(1, 1, 0.42))                    # bottom bun


def _yunjing_burger_shop():
    wall, red, cream = mat("#fff1d6", rough=0.8), mat("#d83a34", rough=0.55), \
        mat("#ffb52e", rough=0.55)
    box((8.4, 5.2, 0.24), (0, 0, 0.12), mat("#c9c2b4", rough=0.9), bevel=0.03)
    box((8.0, 4.8, 3.3), (0, 0.1, 1.89), wall, bevel=0.05)
    box((8.3, 5.1, 0.55), (0, 0.1, 3.72), red, bevel=0.04)
    box((8.34, 0.16, 0.2), (0, -2.42, 3.38), cream, bevel=0.02)
    text("YUNJING BURGER", 0.52, (0, -2.56, 3.72),
         mat("#ffffff", rough=0.4, emit="#ffffff", emit_strength=0.35), extrude=0.05)
    wedge(8.4, 5.3, 0.12, 0.85, (0, 0.1, 4.0), mat("#8a4a3a", rough=0.85))
    # giant burger on the roof, on a pole + ring
    cyl(0.09, 1.1, (2.7, 0.1, 4.75), CHROME(), verts=14)
    torus(0.95, 0.06, (2.7, 0.1, 5.28), red, rot=(math.radians(90), 0, 0))
    _burger((2.7, 0.1, 5.95), r=0.88)
    _window(2.6, 1.85, (-2.4, -2.32, 1.5), frame="#d83a34", mullions=2)
    _window(2.6, 1.85, (2.4, -2.32, 1.5), frame="#d83a34", mullions=2)
    _door(1.2, 2.35, (0, -2.34, 0.24), color="#d83a34")
    _awning(7.6, (0, -2.38, 2.9), c1="#d83a34", c2="#fff1d6")
    for sx in (-1, 1):  # wall sconces + side stripe + drive-thru style arrow sign
        sphere(0.11, (sx * 3.75, -2.5, 2.55),
               mat("#ffe9a3", emit="#ffd98a", emit_strength=2.0))
        box((0.09, 4.84, 0.5), (sx * 4.02, 0.1, 2.6), red, bevel=0.01)
    cyl(0.07, 2.6, (-4.9, -3.4, 1.3), mat("#3c424c", rough=0.4, metal=0.6), verts=12)
    box((1.7, 0.14, 0.95), (-4.9, -3.4, 2.95), red, bevel=0.06)
    text("EAT ->", 0.42, (-4.9, -3.52, 2.95),
         mat("#ffffff", emit="#ffffff", emit_strength=0.5), extrude=0.03)
    _planter((-3.9, -2.95, 0.24))
    _planter((3.9, -2.95, 0.24))


def _yunjing_central_bank():
    stone, stone_d, gold = mat("#e9e2d2", rough=0.75), mat("#cfc4ab", rough=0.8), GOLD()
    box((12.4, 7.6, 0.3), (0, -0.4, 0.15), mat("#b8b0a0", rough=0.9), bevel=0.03)
    box((11.0, 5.6, 4.6), (0, 0.5, 2.6), stone, bevel=0.05)
    for i in range(5):  # ashlar joints on facade
        box((11.02, 0.04, 0.035), (0, -2.32, 0.95 + i * 0.85), stone_d, bevel=0.005)
    # steps + podium
    for i in range(3):
        box((7.6 - i * 0.7, 0.85, 0.22), (0, -3.35 + i * 0.42, 0.11 + i * 0.22),
            stone_d, bevel=0.02)
    # portico: 6 fluted columns with capitals/bases
    for i in range(6):
        cx = -4.4 + i * 1.76
        cyl(0.34, 0.28, (cx, -3.15, 0.86), stone_d, verts=20)
        cyl(0.27, 3.5, (cx, -3.15, 2.75), stone, verts=20)
        for k in range(8):  # flutes
            a = k * math.pi / 4
            cyl(0.035, 3.44, (cx + math.cos(a) * 0.27, -3.15 + math.sin(a) * 0.27, 2.75),
                stone_d, verts=8)
        cyl(0.36, 0.24, (cx, -3.15, 4.62), stone_d, verts=20)
        box((0.82, 0.82, 0.18), (cx, -3.15, 4.83), stone, bevel=0.02)
    box((11.4, 1.7, 0.62), (0, -3.05, 5.22), stone, bevel=0.03)      # entablature
    box((11.44, 0.1, 0.34), (0, -3.94, 5.22), stone_d, bevel=0.01)
    text("CENTRAL BANK", 0.5, (0, -4.04, 5.22), mat("#6b5a34", rough=0.45, metal=0.4),
         extrude=0.04)
    # pediment (triangular prism) + gold coin emblem + roof
    flat_shape([(-5.7, 0), (5.7, 0), (0, 1.55)], 1.6, (0, -3.05, 5.53), stone,
               rot=(math.radians(90), 0, 0))
    cyl(0.52, 0.12, (0, -3.92, 6.05), gold, rot=(math.radians(90), 0, 0), verts=32)
    text("$", 0.62, (0, -4.02, 6.05), mat("#8a6414", rough=0.35, metal=0.7), extrude=0.03)
    wedge(11.4, 6.2, 0.25, 1.0, (0, 0.45, 4.9), mat("#7d8a99", rough=0.8))
    # bronze double door + tall arched windows
    box((2.3, 0.16, 3.3), (0, -2.36, 2.35), mat("#4a3a26", rough=0.5, metal=0.5),
        bevel=0.03)
    for sx in (-1, 1):
        box((1.02, 0.1, 3.1), (sx * 0.55, -2.46, 2.3),
            mat("#8a6414", rough=0.35, metal=0.8), bevel=0.02)
        box((0.7, 0.06, 1.5), (sx * 0.55, -2.53, 2.95), GLASS(), bevel=0.01)
        cyl(0.035, 0.85, (sx * 0.14, -2.56, 2.15), gold, verts=10)
    for wx in (-3.9, -2.2, 2.2, 3.9):
        _window(1.15, 2.5, (wx, -2.34, 2.45), frame="#cfc4ab", mullions=1)
        cyl(0.58, 0.09, (wx, -2.36, 3.72), GLASS(), rot=(math.radians(90), 0, 0), verts=24)
    for sx in (-1, 1):  # lanterns flanking steps + gold bollards
        cyl(0.06, 2.3, (sx * 4.6, -4.15, 1.15), mat("#2c3444", rough=0.45, metal=0.6),
            verts=12)
        box((0.42, 0.42, 0.55), (sx * 4.6, -4.15, 2.55),
            mat("#ffe9a3", emit="#ffd98a", emit_strength=1.8), bevel=0.04)
        cone(0.4, 0.05, 0.3, (sx * 4.6, -4.15, 2.97), mat("#2c3444", rough=0.5), verts=4)
        for bx in (2.2, 3.4):
            cyl(0.11, 0.72, (sx * bx, -4.5, 0.36), gold, verts=16)
            sphere(0.13, (sx * bx, -4.5, 0.76), gold)


# ---------------------------------------------------------------- vehicle
def _wheel(loc, r=0.42, w=0.34):
    x, y, z = loc
    tire, rim = mat("#17191d", rough=0.9), mat("#c8ccd2", rough=0.25, metal=0.9)
    cyl(r, w, loc, tire, rot=(0, math.radians(90), 0), verts=32)
    cyl(r * 0.62, w + 0.03, loc, rim, rot=(0, math.radians(90), 0), verts=24)
    for i in range(5):
        a = i * math.radians(72)
        box((w + 0.06, r * 0.34, r * 1.05),
            (x, y + math.cos(a) * 0.0, z), mat("#2c3038", rough=0.35, metal=0.7),
            rot=(a, 0, 0), bevel=0.015)
    cyl(r * 0.2, w + 0.09, loc, GOLD(), rot=(0, math.radians(90), 0), verts=16)


def _supercar_lamborghini():
    paint = mat("#f5c518", rough=0.22, metal=0.35)
    carbon, glass = mat("#1c1e24", rough=0.35, metal=0.4), \
        mat("#22303c", rough=0.08, metal=0.2, alpha=0.82)
    # low wedge body: nose wedge + main hull + rear deck (front faces -Y)
    wedge(2.05, 1.7, 0.34, 0.72, (0, -1.55, 0.16), paint, bevel=0.05)
    box((2.12, 2.5, 0.62), (0, 0.45, 0.47), paint, bevel=0.1)
    wedge(2.08, 1.1, 0.78, 0.62, (0, 1.95, 0.16), paint, bevel=0.05)
    box((2.16, 4.7, 0.16), (0, 0.05, 0.18), carbon, bevel=0.04)      # splitter/skirt
    # cabin canopy + roof + engine cover slats
    wedge(1.62, 1.5, 0.34, 0.62, (0, -0.55, 0.72), glass, bevel=0.06)
    box((1.58, 1.35, 0.5), (0, 0.55, 0.98), glass, bevel=0.12)
    box((1.5, 1.15, 0.1), (0, 0.5, 1.26), paint, bevel=0.04)
    for i in range(4):
        box((1.35, 0.16, 0.06), (0, 1.35 + i * 0.3, 0.98 - i * 0.045), carbon,
            rot=(math.radians(-9), 0, 0), bevel=0.015)
    # scissor-door seams + side intakes + mirrors
    for sx in (-1, 1):
        box((0.05, 1.5, 0.05), (sx * 1.07, -0.15, 0.82), carbon, bevel=0.01)
        box((0.06, 0.85, 0.42), (sx * 1.06, 0.95, 0.58), carbon, bevel=0.03)
        box((0.05, 0.6, 0.26), (sx * 1.09, 0.95, 0.58), mat("#0e0f12", rough=0.6),
            bevel=0.02)
        box((0.3, 0.07, 0.07), (sx * 1.12, -0.72, 1.02), paint, bevel=0.02)
        box((0.1, 0.34, 0.2), (sx * 1.3, -0.72, 1.06), paint, bevel=0.04)
        box((0.04, 0.28, 0.15), (sx * 1.36, -0.72, 1.06), CHROME(), bevel=0.01)
    # angular headlights (Y shape) + front intakes + badge
    for sx in (-1, 1):
        box((0.52, 0.09, 0.15), (sx * 0.68, -2.32, 0.56),
            mat("#dff4ff", emit="#bfe8ff", emit_strength=2.4),
            rot=(math.radians(-14), 0, sx * math.radians(-10)), bevel=0.03)
        box((0.1, 0.09, 0.3), (sx * 0.86, -2.3, 0.44),
            mat("#dff4ff", emit="#bfe8ff", emit_strength=1.6), bevel=0.02)
        box((0.62, 0.1, 0.3), (sx * 0.62, -2.38, 0.3), carbon, bevel=0.03)
    flat_shape([(0, 0.14), (0.11, 0.02), (0.07, -0.14), (-0.07, -0.14), (-0.11, 0.02)],
               0.04, (0, -2.42, 0.52), GOLD(), rot=(math.radians(90), 0, 0))
    # rear: light bar, diffuser fins, quad exhausts, spoiler
    box((1.85, 0.09, 0.14), (0, 2.52, 0.72),
        mat("#ff2e3e", emit="#ff2e3e", emit_strength=2.2), bevel=0.03)
    box((1.9, 0.14, 0.34), (0, 2.48, 0.34), carbon, bevel=0.03)
    for i in range(5):
        box((0.07, 0.3, 0.3), (-0.72 + i * 0.36, 2.52, 0.3), carbon, bevel=0.01)
    for sx in (-1, 1):
        for dx in (0.42, 0.68):
            cyl(0.075, 0.22, (sx * dx, 2.56, 0.52), CHROME(),
                rot=(math.radians(90), 0, 0), verts=16)
            cyl(0.055, 0.23, (sx * dx, 2.57, 0.52), mat("#0e0f12", rough=0.7),
                rot=(math.radians(90), 0, 0), verts=14)
        box((0.09, 0.5, 0.42), (sx * 0.78, 2.32, 1.02), carbon,
            rot=(math.radians(14), 0, 0), bevel=0.02)
    box((2.15, 0.55, 0.08), (0, 2.42, 1.28), carbon,
        rot=(math.radians(9), 0, 0), bevel=0.025)
    for sx in (-1, 1):
        box((0.06, 0.55, 0.3), (sx * 1.06, 2.42, 1.22), paint,
            rot=(math.radians(9), 0, 0), bevel=0.02)
    # wheels + arches
    for sx in (-1, 1):
        for wy, wr in ((-1.62, 0.4), (1.68, 0.44)):
            torus(wr + 0.07, 0.07, (sx * 1.02, wy, wr), carbon,
                  rot=(0, math.radians(90), 0))
            _wheel((sx * 0.98, wy, wr), r=wr, w=0.36 if wy > 0 else 0.32)
    text("V12", 0.17, (0, 2.58, 0.95), mat("#1c1e24", rough=0.5),
         rot=(math.radians(90), 0, math.radians(180)), extrude=0.015)


# ---------------------------------------------------------------- registry
_BUILDERS = {
    "larp_blue_star_hero": ("character", "蓝星卫衣主角", _larp_blue_star_hero),
    "tony_musk_mayor": ("character", "镇长 Tony Musk 西装", _tony_musk_mayor),
    "orange_prisoner": ("character", "橙衣囚犯", _orange_prisoner),
    "smalltown_sheriff": ("character", "牛仔帽警长", _smalltown_sheriff),
    "yunjing_cafe": ("shop", "云镜咖啡馆", _yunjing_cafe),
    "yunjing_burger_shop": ("shop", "云镜汉堡店", _yunjing_burger_shop),
    "yunjing_central_bank": ("building", "中央银行", _yunjing_central_bank),
    "supercar_lamborghini": ("vehicle", "兰博基尼超跑", _supercar_lamborghini),
}
ASSETS = {k: {"kind": v[0], "label": v[1]} for k, v in _BUILDERS.items()}


def list_assets():
    return sorted(_BUILDERS)


def list_universal_assets():
    return list_assets()


def spawn_asset(slug, loc=(0, 0, 0), rot_z=0.0, scale=None, name=None, coll=None,
                **extra):
    """Build asset `slug` at loc facing -Y rotated by rot_z (radians).
    scale=None -> 1.0 (metres). Returns the root Empty."""
    global _ROOT
    if slug not in _BUILDERS:
        raise KeyError("unknown asset slug %r; have %s" % (slug, list_assets()))
    prev = _ROOT
    root = bpy.data.objects.new(name or slug, None)
    bpy.context.scene.collection.objects.link(root)
    _ROOT = root
    _SEQ[0] = 0
    try:
        _BUILDERS[slug][2]()
    finally:
        _ROOT = prev
    s = 1.0 if scale is None else float(scale)
    root.location = loc
    root.rotation_euler = (0, 0, rot_z)
    root.scale = (s, s, s)
    root["yj_slug"] = slug
    if coll is not None:
        for ob in [root] + list(root.children_recursive):
            for c in list(ob.users_collection):
                c.objects.unlink(ob)
            coll.objects.link(ob)
    return root
