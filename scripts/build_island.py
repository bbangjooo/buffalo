"""Blender -b --factory-startup -P scripts/build_island.py -- [day|night] [width] [samples] [portrait] [source-only]
Run from the repo root. The wide ocean leaves room for different viewport crops.
"""

import bpy
import random
import sys
from math import sin, cos, pi, atan2, hypot
from mathutils import Vector
from pathlib import Path

args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
source_only = "source-only" in args
if source_only:
    args.remove("source-only")
portrait = "portrait" in args
if portrait:
    args.remove("portrait")
mode, width, samples = (args + ["day", "1400", "6"][len(args) :])[:3]
night = mode == "night"
rng = random.Random(36)
R = rng.uniform
pick = rng.choice
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = int(samples)
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 5
scene.render.resolution_x = int(width)
scene.render.resolution_y = round(int(width) * (9 / 4 if portrait else 16 / 28))
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.world = bpy.data.worlds.new("Sky")
scene.world.color = (0.085, 0.14, 0.40) if night else (0.64, 0.84, 1.04)
suffix = "-portrait" if portrait else ""
scene.render.filepath = str(Path.cwd() / f"assets/island-{mode}{suffix}.png")
tau = 2 * pi
root = None
materials = {}


def rgb(hexcode):
    return tuple((int(hexcode[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)


def mat(c, glow=0):
    if c not in materials:
        m = bpy.data.materials.new(c)
        m.use_nodes = True
        m.diffuse_color = rgb(c)
        p = m.node_tree.nodes.get("Principled BSDF")
        p.inputs["Base Color"].default_value = rgb(c)
        p.inputs["Roughness"].default_value = 0.57
        if glow:
            p.inputs["Emission Color"].default_value = rgb(c)
            p.inputs["Emission Strength"].default_value = glow
        materials[c] = m
    return materials[c]


cream = "fff3cd"
white = "fffdf3"
navy = "163750"
red = "ed3726"
teal = "117f88"
oak = "ba6130"
wood = "e68f43"
dark = "703321"
gold = "ffb41a"
leaf = ["3c9c48", "6dbd36", "9ed733", "24865a"]
rocks = ["798992", "94a5a4", "687685", "acb4a1"]
lamp = "ffbd54"
glass = "ffb551" if night else "4aabae"
mat(lamp, 5 if night else 1)
mat(glass, 2 if night else 0)
mat("81ffff", 2)
mat("fffbee", 0.22 if night else 0.45)


def obj(name, data, loc, rot=(0, 0, 0)):
    o = bpy.data.objects.new(name, data)
    scene.collection.objects.link(o)
    o.parent = root
    o.location = loc
    o.rotation_euler = rot
    return o


def group(name, loc=(0, 0, 0), yaw=0):
    global root
    root = None
    root = obj(name, None, loc, (0, 0, yaw))
    root.empty_display_size = 0.25


def mesh(name, verts, faces, c, loc=(0, 0, 0), smooth=False, rot=(0, 0, 0)):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.materials.append(mat(c))
    if smooth:
        for f in data.polygons:
            f.use_smooth = True
    return obj(name, data, loc, rot)


def soften(o, b):
    if b:
        m = o.modifiers.new("Soft edges", "BEVEL")
        m.width = b
        m.segments = 4
        m.harden_normals = True
        o.modifiers.new("Face normals", "WEIGHTED_NORMAL")
    return o


def box(loc, dims, c, b=0.035, rot=(0, 0, 0)):
    x, y, z = [v * 0.5 for v in dims]
    verts = [(i * x, j * y, k * z) for k in (-1, 1) for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7)] + [(i, (i + 1) % 4, (i + 1) % 4 + 4, i + 4) for i in range(4)]
    return soften(mesh("Block", verts, faces, c, loc, False, rot), min(b, min(dims) * 0.49))


def rings(name, loc, rows, c, smooth=True, cap=True):
    n = len(rows[0])
    end = n * (len(rows) - 1)
    faces = [
        (k + i, k + (i + 1) % n, k + (i + 1) % n + n, k + i + n) for k in range(0, end, n) for i in range(n)
    ]
    if cap:
        faces.extend([tuple(reversed(range(n))), tuple(range(end, end + n))])
    return mesh(name, [p for row in rows for p in row], faces, c, loc, smooth)


def cyl(loc, r, h, c, r2=None, b=0.015, n=32, rot=(0, 0, 0)):
    rows = [
        [(rad * cos(t * tau / n), rad * sin(t * tau / n), z) for t in range(n)]
        for rad, z in [(r, -h * 0.5), (r if r2 is None else r2, h * 0.5)]
    ]
    o = rings("Turned", loc, rows, c, False)
    o.rotation_euler = rot
    return soften(o, min(h * 0.4, b))


spheres = {}


def ball(loc, size, c, rot=(0, 0, 0)):
    if c not in spheres:
        rows = [
            [
                (
                    cos(t * pi / 12) * cos(a * tau / 20),
                    cos(t * pi / 12) * sin(a * tau / 20),
                    sin(t * pi / 12),
                )
                for a in range(20)
            ]
            for t in range(-6, 7)
        ]
        o = rings("Pebble", loc, rows, c)
        spheres[c] = o.data
    else:
        o = obj("Pebble", spheres[c], loc)
    o.rotation_euler = rot
    o.scale = (size,) * 3 if isinstance(size, (int, float)) else size
    return o


def pole(a, b, r, c):
    d = Vector(b) - Vector(a)
    return cyl(
        (Vector(a) + Vector(b)) * 0.5, r, d.length, c, n=12, rot=d.to_track_quat("Z", "Y").to_euler()
    )


def line(points, r, c):
    data = bpy.data.curves.new("Cord", "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = r
    data.bevel_resolution = 2
    spline = data.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for p, v in zip(spline.points, points):
        p.co = (*v, 1)
    data.materials.append(mat(c))
    return obj("Cord", data, (0, 0, 0))


def hoop(loc, r, t, c, vertical=False):
    x, y, z = loc
    line(
        [
            (x + r * cos(a), y if vertical else y + r * sin(a), z + r * sin(a) if vertical else z)
            for a in (tau * i / 64 for i in range(65))
        ],
        t,
        c,
    )


def light(loc, power, col, size, kind="POINT"):
    data = bpy.data.lights.new(kind, kind)
    data.energy = power
    data.color = col
    if kind == "AREA":
        data.shape = "DISK"
        data.size = size
    else:
        data.shadow_soft_size = size
    return obj(kind, data, loc)


camera = obj("Island chart", bpy.data.cameras.new("Chart"), (0, -30, 19.5), (atan2(30, 18), 0, 0))
camera.data.type = "ORTHO"
camera.data.ortho_scale = 46 if portrait else 33
scene.camera = camera
key = light((-6, -8, 13), 900 if night else 3450, (0.35, 0.51, 1) if night else (1, 0.86, 0.68), 5, "AREA")
key.rotation_euler = (-key.location).to_track_quat("-Z", "Y").to_euler()
rim = light((4, 5, 8), 750 if night else 1100, (0.22, 0.47, 1) if night else (1, 0.94, 0.78), 6, "AREA")
rim.rotation_euler = (-rim.location).to_track_quat("-Z", "Y").to_euler()

# The sea uses two scales of ripples and a shallow turquoise shelf.
group("Lagoon")
sea = "164575" if night else "13c1df"
water = mat(sea)
nodes = water.node_tree.nodes
links = water.node_tree.links


def shader(kind, **values):
    n = nodes.new("ShaderNode" + kind)
    for k, v in values.items():
        if isinstance(v, bpy.types.NodeSocket):
            links.new(v, n.inputs[k])
        else:
            n.inputs[k].default_value = v
    return n


co = shader("TexCoord").outputs["Object"]
noise = shader("TexNoise", Vector=co, Scale=1.78, Detail=2.1, Roughness=0.55)
bump = shader("Bump", Height=noise.outputs[0], Strength=0.24, Distance=0.093)
p = nodes.get("Principled BSDF")
p.inputs["Roughness"].default_value = 0.32
p.inputs["Specular IOR Level"].default_value = 0.19
links.new(bump.outputs[0], p.inputs["Normal"])
dist = shader("VectorMath", Vector=co)
dist.operation = "LENGTH"
plus = shader("Math")
links.new(dist.outputs[1], plus.inputs[0])
links.new(noise.outputs[0], plus.inputs[1])
mix = shader("MapRange", Value=plus.outputs[0], **{"From Min": 5.0, "From Max": 11.0})
colors = shader("MixRGB", Fac=mix.outputs[0], Color1=rgb("219caa" if night else "30dfca"), Color2=rgb(sea))
links.new(colors.outputs[0], p.inputs["Base Color"])
# Keep the far water luminous outside the pool of direct light.
links.new(colors.outputs[0], p.inputs["Emission Color"])
p.inputs["Emission Strength"].default_value = 0.43 if night else 0.88
# Distorted cells leave a faint refracted pattern between the highlights.
warp = shader("VectorMath", Vector=co)
warp.operation = "ADD"
links.new(noise.outputs["Color"], warp.inputs[1])
cell = shader("TexVoronoi", Vector=warp.outputs[0], Scale=1.15)
cell.feature = "DISTANCE_TO_EDGE"
gain = shader(
    "MapRange",
    Value=cell.outputs[0],
    **{"From Max": 0.116, "To Min": 0.61 if night else 1.10, "To Max": 0.43 if night else 0.88},
)
links.new(gain.outputs[0], p.inputs["Emission Strength"])
p.inputs["Roughness"].default_value = 0.42
p.inputs["Specular IOR Level"].default_value = 0.085
box((0, 0, -0.08), (44, 78, 0.16), sea, 0)
for i in range(360):
    x, y = (R(-7.6, 7.6), R(-31, 34)) if portrait else (R(-14, 14), R(-14, 18))
    if hypot(x, y * 1.25) < 5.9:
        continue
    c = pick(["3894ab", "276d98", "549db4"] if night else ["a3f5ed", "74e9eb", "c7f7f2"])
    mat(c, 0.4 if night else 1.5)
    ball((x, y, 0.003), (R(0.045, 0.22), R(0.014, 0.049), 0.006), c)


def coast(a):
    return 1 + 0.035 * sin(5 * a) + 0.028 * cos(3 * a) + 0.013 * sin(9 * a) + 0.013 * cos(7 * a)


def shore(a, s, z):
    return (8.95 * s * cos(a) * coast(a), 7.05 * s * sin(a) * coast(a), z)


def layer(profile, c):
    rings("Shore", (0, 0, 0), [[shore(t * tau / 144, s, z) for t in range(144)] for s, z in profile], c)


mat("55b8b1", 0.64)
mat("308f9e", 0.72)
mat("e6fff6", 0.74)
layer(
    [(1.04, -0.5), (1.04, 0), (1.02, 0.14), (0.97, 0.27), (0.90, 0.36), (0.8, 0.37), (0.4, 0.38)], "ffda87"
)
layer([(0.94, 0.28), (0.925, 0.42), (0.89, 0.56), (0.84, 0.61), (0.7, 0.63), (0.35, 0.63)], "92cf46")
for i in range(3):
    for j in range(16):
        a = j * tau / 16 + R(0, 0.15)
        length = R(0.07, 0.27)
        line(
            [
                shore(a + length * k / 30, 1.053 + 0.051 * i + 0.009 * cos(k * 0.26), 0.014)
                for k in range(31)
            ],
            R(0.012, 0.036),
            pick(["fffbee", "e6fff6"] if not night else ["55b8b1", "308f9e"]),
        )

group("Picket fence", (5.43, 2.421, 0.612), -0.20)
for i in range(8):
    box((-0.92 + i * 0.306, 0, 0.361), (0.185, 0.115, 0.71), white, 0.048)
for h in (0.18, 0.509):
    box((0.14, 0, h), (2.43, 0.098, 0.104), cream)
group("Beacon", (1.98, 2.92, 0.63), -0.38)
cyl((0, 0, 0.15), 1.13, 0.32, navy, b=0.06)
cyl((0, 0, 0.38), 1.02, 0.17, cream)
for i in range(4):
    cyl(
        (0, 0, 0.43 + 0.81 * (i + 0.5)),
        0.97 - 0.071 * i,
        0.82,
        [cream, red, cream, red][i],
        0.97 - 0.071 * (i + 1),
        b=0.02,
        n=56,
    )
for z, r in [(1.56, 0.885), (2.52, 0.8), (3.26, 0.73)]:
    for y, dx in [(-r, 0), (0, r)]:
        cyl((dx, y, z), 0.161, 0.075, navy, rot=(pi / 2, 0, 0) if not dx else (0, pi / 2, 0))
        cyl((dx * 1.04, y * 1.04, z), 0.108, 0.079, glass, rot=(pi / 2, 0, 0) if not dx else (0, pi / 2, 0))
cyl((0, 0, 3.71), 0.76, 0.23, navy, 1.04)
cyl((0, 0, 3.88), 1.07, 0.15, navy, b=0.045)
cyl((0, 0, 4.36), 0.635, 0.81, lamp, n=12)
for i in range(12):
    a = tau * i / 12
    cyl((0.957 * cos(a), 0.957 * sin(a), 4.155), 0.026, 0.44, navy)
    cyl((0.634 * cos(a), 0.634 * sin(a), 4.37), 0.048, 0.86, navy)
for h in [4.15, 4.38]:
    hoop((0, 0, h), 0.957, 0.032, navy)
cyl((0, 0, 4.835), 0.85, 0.14, navy)
cyl((0, 0, 5.105), 0.91, 0.48, red, 0.19, b=0.045)
ball((0, 0, 5.38), 0.14, gold)
cyl((0, 0, 5.74), 0.032, 0.76, navy)
ball((0, 0, 6.13), 0.061, gold)
for i in range(18):
    box(
        (0.058 + i * 0.053, 0.085 * sin(i * 0.39), 5.91 - 0.035 * sin(i * 0.3)),
        (0.081, 0.055, 0.39 - i * 0.019),
        red,
        0.014,
    )
if night:
    light((0, -0.83, 4.35), 105, (1, 0.45, 0.08), 0.55)

group("Keeper cottage", (-1.52, 2.22, 0.63), 0.32)
box((0, 0, 0.2), (3.59, 2.88, 0.39), oak, 0.09)
box((0, 0, 1.37), (3.45, 2.72, 2.15), cream)
for i in range(9):
    box((0, 0, 0.455 + i * 0.238), (3.48, 2.77, 0.232), cream, 0.02)
for x in (-1.69, 1.69):
    for y in (-1.348, 1.348):
        box((x, y, 1.42), (0.17, 0.17, 2.2), white)
# Gable and scalloped sea-green roof
for y in (-1.34, 1.34):
    mesh("Gable", [(-1.74, y, 2.42), (1.74, y, 2.42), (0, y, 3.86)], [(0, 1, 2)], cream)
for side in [-1, 1]:
    angle = 0.66 * side
    box((side * 1, 0, 3.1), (2.68, 3.45, 0.19), teal, 0.06, (0, angle, 0))
    for i in range(6):
        x = 0.19 + 0.34 * i
        for j in range(9):
            box(
                (side * x, (j - 4) * 0.39, 4.08 - 0.78 * x),
                (0.48, 0.408, 0.16),
                pick(["148c8c", "13858a", "1f9993"]),
                0.067,
                (0, angle + 0.07 * side, 0),
            )
    box((side * 1, -1.765, 3.13), (2.72, 0.165, 0.19), white, 0.05, (0, angle, 0))
pole((0, -1.82, 4.03), (0, 1.82, 4.03), 0.132, teal)
box((0.97, 0.72, 3.61), (0.59, 0.68, 1.33), red, 0.05)
box((0.97, 0.72, 4.29), (0.75, 0.8, 0.19), cream)
box((0.97, 0.72, 4.39), (0.45, 0.49, 0.03), dark)
for radius, y, c in [(0.416, -1.385, oak), (0.34, -1.437, glass)]:
    cyl((0, y, 2.965), radius, 0.08, c, rot=(pi / 2, 0, 0))
for w, h in [(0.64, 0.057), (0.057, 0.64)]:
    box((0, -1.49, 2.965), (w, 0.065, h), white)
box((-0.67, -1.433, 1.26), (1.01, 0.14, 1.92), oak, 0.065)
box((-0.67, -1.516, 1.24), (0.845, 0.08, 1.77), red)
for i in range(5):
    box((-0.99 + i * 0.16, -1.56, 1.06), (0.15, 0.042, 1.35), "ef4828")
hoop((-0.67, -1.61, 1.63), 0.234, 0.05, cream, True)
cyl((-0.67, -1.61, 1.63), 0.216, 0.04, glass, rot=(pi / 2, 0, 0))
ball((-0.39, -1.643, 1.015), 0.082, gold)
for step in range(2):
    box((-0.67, -1.72 - step * 0.31, 0.27 - 0.153 * step), (1.38, 0.43, 0.176), wood)
for side in [False, True]:
    for w, h, c, d in [
        (1.36, 1.21, oak, 0),
        (1.2, 1.07, glass, 0.05),
        (1.25, 0.075, white, 0.1),
        (0.085, 1.09, white, 0.1),
        (1.54, 0.16, white, 0.13),
    ]:
        z = 1.38 if w != 1.54 else 0.76
        if side:
            box((1.77 + d, 0, z), (0.1, w, h), c)
        else:
            box((0.766, -1.432 - d, z), (w, 0.1, h), c)
for i in range(9):
    box(
        (0.76 + 0.161 * (i - 4), -1.64, 2.09),
        (0.165, 0.61, 0.14),
        red if i % 2 == 0 else white,
        0.046,
        (0.28, 0, 0),
    )
for i in range(8):
    ball((0.22 + 0.152 * i, -1.67, 0.916), (0.13, 0.132, R(0.11, 0.22)), pick(leaf))
if night:
    light((0.46, -2, 1.6), 85, (1, 0.4, 0.09), 0.75)

group("Jetty", (-0.46, -5.29, 0), -0.41)
for i in range(13):
    box(
        (0, -i * 0.296, 0.614),
        (1.68 + R(-0.07, 0.07), 0.288, 0.141),
        pick(["df8946", "ce7137", "e8984b"]),
        0.026,
    )
    for x in (-0.601, 0.601):
        cyl((x, -i * 0.296, 0.69), 0.025, 0.013, dark)
for x in [-0.71, 0.71]:
    box((x, -1.77, 0.45), (0.18, 3.81, 0.19), dark)
    for y in (0, -1.76, -3.54):
        cyl((x, y, 0.451), 0.133, 1.12, oak)
        cyl((x, y, 1.02), 0.117, 0.01, wood)
        for z in (0.81, 0.859, 0.91):
            hoop((x, y, z), 0.133, 0.027, cream)
    for y in (0, -1.76):
        line([(x, y - i * 0.088, 0.875 - 0.205 * sin(pi * i / 20)) for i in range(21)], 0.031, cream)
hoop((0.13, -3.77, 0.486), 0.311, 0.094, red, True)
for i in range(4):
    a = pi * i / 2 + 0.39
    box(
        (0.13 + 0.311 * cos(a), -3.775, 0.486 + 0.311 * sin(a)),
        (0.196, 0.19, 0.135),
        white,
        0.052,
        (0, -a, 0),
    )

group("Piano", (-6.12, 0.54, 0.64), 0.52)
for i in range(8):
    box((0, 0.62 - i * 0.25, 0.06), (2.55, 0.241, 0.11), wood)
box((0, 0.15, 0.958), (2.07, 0.62, 1.63), "193044", 0.076)
box((0, 0.14, 1.801), (2.17, 0.71, 0.132), navy)
box((0, -0.177, 1.437), (1.818, 0.059, 0.506), "234962")
box((0, -0.36, 1.059), (2.11, 0.61, 0.187), navy)
box((0, -0.674, 1.075), (2.01, 0.045, 0.038), gold)
for i in range(21):
    x = (i - 10) * 0.088
    box((x, -0.442, 1.172), (0.083, 0.421, 0.06), white, 0.009)
    if i % 7 in (0, 1, 3, 4, 5):
        box((x + 0.044, -0.355, 1.233), (0.052, 0.261, 0.073), "101b2a", 0.01)
for s in (-1, 1):
    box((s * 0.992, -0.411, 1.153), (0.125, 0.526, 0.208), navy)
    box((s * 0.916, -0.46, 0.53), (0.135, 0.15, 0.902), navy)
    box((s * 0.916, -0.46, 0.223), (0.152, 0.162, 0.144), gold)
    box((s * 0.176, -0.267, 1.474), (0.345, 0.038, 0.392), cream, 0.019, (-0.24, 0, 0))
    for j in range(4):
        box((s * 0.176, -0.301 + j * 0.017, 1.39 + 0.06 * j), (0.25, 0.017, 0.012), navy)
    box((s * 0.356, -1.059, 0.311), (0.096, 0.113, 0.551), dark)
box((0, -1.05, 0.59), (0.97, 0.44, 0.155), oak)
box((0, -1.05, 0.683), (1, 0.466, 0.151), red, 0.063)
cyl((0.73, 0.12, 1.988), 0.129, 0.25, red, 0.17)
for i in range(7):
    a = tau * i / 7
    ball(
        (0.73 + 0.11 * cos(a), 0.12 + 0.11 * sin(a), 2.17),
        (0.07, 0.075, 0.198),
        pick(leaf),
        (0.62 * sin(a), -0.62 * cos(a), 0),
    )

group("Arcade", (4.85, -2.47, 0.625), -0.55)
box((0, 0, 0.861), (1.24, 0.894, 1.72), red, 0.102)
box((0, -0.407, 0.55), (1.054, 0.18, 0.921), "d62724")
box((0, -0.529, 0.556), (0.371, 0.071, 0.304), navy)
for x in (-0.075, 0.075):
    box((x, -0.57, 0.593), (0.038, 0.026, 0.124), gold)
box((0, -0.332, 1.42), (1.123, 0.35, 0.885), navy, 0.073, (-0.15, 0, 0))
box((0, -0.51, 1.42), (0.962, 0.13, 0.69), "0e213b", 0.063, (-0.15, 0, 0))
for j, row in enumerate(["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"]):
    for i, bit in enumerate(row):
        if bit == "1":
            box(
                ((i - 3) * 0.073, -0.574 - 0.011 * j, 1.622 - 0.073 * j),
                (0.074, 0.034, 0.074),
                "81ffff",
                0.005,
            )
box((0, -0.427, 1.993), (1.31, 0.496, 0.327), red, 0.076)
box((0, -0.68, 1.993), (1.044, 0.042, 0.204), lamp)
for x in [-0.25, 0, 0.25]:
    box((x, -0.712, 1.996), (0.103, 0.031, 0.103), red, 0.014, (0, 0.7854, 0))
box((0, -0.562, 1.009), (1.314, 0.57, 0.211), red, 0.068)
box((0, -0.853, 1.021), (1.165, 0.027, 0.056), gold)
cyl((-0.325, -0.672, 1.24), 0.044, 0.243, navy)
ball((-0.325, -0.672, 1.356), 0.103, gold)
for i, c in enumerate([teal, gold]):
    cyl((0.183 + 0.219 * i, -0.685, 1.149), 0.087, 0.08, c)

group("Post", (6.07, 1.53, 0.628), -0.41)
cyl((0, 0, 0.56), 0.112, 1.14, oak)
box((0, 0, 1.093), (1.04, 0.927, 0.15), dark)
box((0, 0, 1.541), (0.93, 0.97, 0.858), red, 0.17)
box((0, -0.494, 1.712), (0.632, 0.046, 0.113), dark)
box((0, -0.514, 1.425), (0.406, 0.039, 0.253), cream)
line([(-0.2, -0.544, 1.534), (0, -0.544, 1.385), (0.2, -0.544, 1.534)], 0.019, red)
box((0.489, 0, 1.976), (0.068, 0.078, 0.776), gold)
box((0.502, -0.137, 2.216), (0.086, 0.33, 0.268), gold)

group("Dock guide", (0.12, -4.48, 0.65), 0.26)
for s in [-1, 1]:
    box((s * 0.173, 0, 0.196), (0.232, 0.269, 0.348), navy, 0.088)
    box((s * 0.173, -0.07, 0.117), (0.289, 0.409, 0.22), teal, 0.089)
box((0, 0, 0.531), (0.638, 0.449, 0.61), white, 0.184)
box((0, -0.227, 0.514), (0.29, 0.069, 0.166), teal, 0.042)
box((0, -0.26, 0.536), (0.134, 0.03, 0.046), gold)
box((0, 0, 0.832), (0.696, 0.526, 0.168), red, 0.084)
box((-0.311, 0.162, 0.673), (0.33, 0.116, 0.186), red, 0.067, (0, -0.57, 0))
box((0, 0, 1.256), (1.042, 0.811, 0.821), white, 0.244)
box((0, -0.335, 1.238), (0.927, 0.253, 0.608), navy, 0.124)
for s in [-1, 1]:
    box((0.196 * s, -0.467, 1.268), (0.089, 0.039, 0.211), "81ffff", 0.035)
    cyl((s * 0.526, 0, 1.238), 0.173, 0.124, teal, rot=(0, pi / 2, 0))
cyl((0, 0, 1.783), 0.036, 0.33, navy)
ball((0, 0, 1.954), 0.111, red)
for a, b in [((-0.295, 0, 0.661), (-0.502, -0.101, 0.367)), ((0.278, 0, 0.671), (0.737, -0.117, 0.967))]:
    pole(a, b, 0.107, teal)
    ball(a, 0.133, white)
    ball(b, 0.143, white)
for s in [-1, 1]:
    ball((0.754 + 0.071 * s, -0.12, 1.092), (0.063, 0.071, 0.12), white, (0, s * 0.32, 0))

# A bicycle coffee cart with a scalloped canvas roof and a ceramic cup sign.
group("Coffee", (-4.45, -3.13, 0.63), 0.34)
honey = "ffae13"
walnut = "7c3922"
for x in (-0.78, 0.78):
    for y in (-0.405, 0.405):
        cyl((x, y, 0.323), 0.329, 0.135, navy, rot=(pi / 2, 0, 0))
        cyl((x, y * 1.2, 0.323), 0.238, 0.045, cream, rot=(pi / 2, 0, 0))
        cyl((x, y * 1.27, 0.323), 0.101, 0.051, honey, rot=(pi / 2, 0, 0))
    cyl((x, 0, 0.322), 0.053, 1.04, walnut, rot=(pi / 2, 0, 0))
box((0, 0, 0.792), (2.16, 1.02, 0.837), teal, 0.079)
for i in range(10):
    box(((i - 4.5) * 0.205, -0.506, 0.785), (0.188, 0.074, 0.727), "12837f", 0.028)
box((0, 0, 1.202), (2.39, 1.205, 0.155), wood, 0.061)
box((0, 0, 1.269), (2.4, 1.215, 0.063), cream)
for x in (-0.993, 0.993):
    pole((x, 0.051, 1.29), (x, 0.051, 2.51), 0.067, walnut)
    cyl((x, 0.051, 1.4), 0.099, 0.192, honey)
    ball((x, -0.326, 2.135), 0.11, lamp)
    pole((x, -0.326, 2.14), (x, -0.326, 2.35), 0.025, navy)
for i in range(11):
    x = (i - 5) * 0.242
    color = honey if i % 2 == 0 else white
    box((x, 0, 2.441), (0.246, 1.579, 0.157), color, 0.046, (0.195, 0, 0))
    box((x, -0.748, 2.213), (0.246, 0.132, 0.211), color, 0.036)
    cyl((x, -0.748, 2.117), 0.121, 0.131, color, rot=(pi / 2, 0, 0))
# Little espresso machine, syrup bottles, stacked cups and bean jars.
box((-0.518, 0.083, 1.63), (0.66, 0.562, 0.646), red, 0.078)
box((-0.518, -0.212, 1.577), (0.526, 0.089, 0.383), navy)
box((-0.518, -0.273, 1.378), (0.605, 0.32, 0.062), cream)
cyl((-0.518, -0.292, 1.731), 0.072, 0.141, wood)
for x in (-0.717, -0.549):
    ball((x, -0.197, 1.866), 0.041, lamp)
for x, y, z, c in [
    (-0.518, -0.325, 1.431, white),
    (0.523, -0.297, 1.364, cream),
    (0.204, -0.362, 1.364, honey),
]:
    cyl((x, y, z), 0.078, 0.145, c, 0.102)
    cyl((x, y, z + 0.071), 0.079, 0.013, walnut)
for x in [0.17, 0.475, 0.776]:
    cyl((x, 0.241, 1.475), 0.124, 0.347, pick([oak, walnut, wood]), b=0.035)
    cyl((x, 0.241, 1.663), 0.134, 0.054, cream)
    box((x, 0.113, 1.489), (0.118, 0.019, 0.104), white)
# Coffee bean medallion.
cyl((0, -0.565, 0.801), 0.338, 0.07, honey, rot=(pi / 2, 0, 0))
ball((0, -0.62, 0.8), (0.131, 0.049, 0.211), dark, (0, 0.55, 0))
line([(-0.105, -0.67, 0.626), (0.025, -0.67, 0.818), (0.103, -0.67, 0.974)], 0.015, honey)
# Oversize enamel mug on the roof.
cyl((0, 0.036, 2.589), 0.492, 0.078, walnut, b=0.03)
cyl((0, 0.036, 2.878), 0.29, 0.527, white, 0.417, b=0.052)
hoop((0, 0.036, 3.139), 0.394, 0.034, white)
cyl((0, 0.036, 3.142), 0.352, 0.025, dark)
hoop((0.415, 0.032, 2.911), 0.172, 0.056, white, True)
for s in (-1, 1):
    ball((s * 0.109, -0.325, 2.932), (0.036, 0.043, 0.056), navy)
line(
    [(0.064 * sin(a), -0.332, 2.898 - 0.056 * cos(a)) for a in [i * 0.12 for i in range(-11, 12)]],
    0.016,
    navy,
)
if night:
    light((0.12, -0.68, 1.877), 52, (1, 0.55, 0.16), 0.47)


group("Garden")
# Leave the lawn around the fork clear for the little walking companion.
for x, y in [
    (-1.62, -0.59),
    (-1.63, -1.24),
    (-1.48, -1.921),
    (-1.34, -2.612),
    (-1.19, -3.29),
    (-0.873, -3.94),
    (-0.695, -4.673),
    (-2.33, -1.71),
    (-3.03, -1.875),
    (-3.771, -1.944),
    (-4.467, -1.716),
    (-5.14, -1.32),
    (-2.115, -3.221),
    (-2.86, -3.501),
    (-3.331, -4.099),
    (-0.54, -1.444),
    (0.26, -1.235),
    (1.045, -1.06),
    (1.827, -0.842),
    (2.632, -0.551),
    (3.42, -0.31),
    (4.067, 0.072),
    (4.521, 0.678),
    (5.224, 0.934),
    (2.69, -1.323),
    (2.776, -2.059),
    (3.012, -2.74),
    (3.42, -3.294),
]:
    ball(
        (x, y, 0.633),
        (R(0.372, 0.46), R(0.275, 0.36), 0.03),
        pick(["f2c478", "ffd590", "ffe6ac"]),
        (0, 0, R(-0.56, 0.56)),
    )


def pine(x, y, h):
    cyl((x, y, 0.65 + 0.2 * h), 0.065 * h, 0.42 * h, dark, 0.031 * h)
    for i in range(3):
        z = 0.63 + (0.363 + 0.218 * i) * h
        cyl(
            (x, y, z),
            (0.269 - 0.036 * i) * h,
            0.428 * h,
            ["1B7550", "249755", "54b747"][i],
            0.044 * h,
            b=0.053 * h,
            n=11,
        )


for x, y, h in [
    (-6.86, 2.16, 2.232),
    (-5.79, 3.31, 3.315),
    (-4.581, 3.71, 2.542),
    (-4.87, 2.31, 1.965),
    (-7.53, 1.252, 1.521),
    (-2.48, 4.97, 2.72),
    (-0.53, 5.13, 2.34),
    (3.82, 4.32, 3.48),
    (4.865, 3.68, 2.702),
    (6.18, 3.21, 2.033),
    (7.219, 2.272, 1.72),
    (6.892, -1.32, 1.733),
    (6.53, -2.21, 1.264),
]:
    pine(x, y, h)
for x, y, r in [
    (-6.49, -1.14, 0.54),
    (-4.72, 0.246, 0.501),
    (-3.45, 0.755, 0.53),
    (-4.982, 1.403, 0.581),
    (-7.41, -0.2, 0.36),
    (-5.962, -2.86, 0.42),
    (-3.87, -4.255, 0.384),
    (-2.372, -4.834, 0.385),
    (0.85, 1.312, 0.554),
    (3.55, 2.652, 0.724),
    (4.232, 1.801, 0.456),
    (5.334, 1.97, 0.371),
    (7.134, 0.522, 0.494),
    (5.944, -0.848, 0.425),
    (6.095, -3.048, 0.39),
    (4.221, -4.167, 0.472),
    (2.933, -4.698, 0.534),
    (1.153, -5.313, 0.297),
    (-1.618, -5.36, 0.245),
]:
    for j in range(8):
        a = tau * j / 8
        ball(
            (x + 0.62 * r * cos(a), y + 0.62 * r * sin(a), 0.669 + R(0, 0.45) * r),
            R(0.46, 0.74) * r,
            pick(leaf),
        )
    for j in range(3):
        ball((x + R(-0.39, 0.39), y + R(-0.3, 0.3), 0.69 + 0.81 * r), 0.078, pick([red, white, gold]))
for i in range(300):
    x, y = R(-7.75, 7.75), R(-5.56, 5.56)
    if (
        hypot(x, y * 1.23) > 7.47
        or (-3.2 < x < 4.23 and -4.76 < y < 1.1)
        or (-6.58 < x < -3.24 and -4.06 < y < 1.19)
        or (x > 3.4 and -0.65 < y < 1.66)
    ):
        continue
    if i % 3:
        for s in range(-1, 2):
            ball(
                (x + s * 0.058, y, 0.683),
                (0.036, 0.045, R(0.078, 0.148)),
                pick(["69b325", "459e2f", "b6dd4a"]),
                (0, s * 0.523, 0),
            )
    else:
        cyl((x, y, 0.745), 0.017, 0.25, leaf[0])
        c = pick([white, gold, "ff6133"])
        for j in range(5):
            a = tau * j / 5
            ball((x + 0.066 * cos(a), y + 0.044 * sin(a), 0.887 + 0.052 * sin(a)), 0.052, c)
        ball((x, y - 0.035, 0.902), 0.051, gold)
for o in list(root.children):
    if o.location.y < -4.76 and -1.75 < o.location.x < 0.3 and o.location.z > 0.66:
        bpy.data.objects.remove(o, do_unlink=True)
for i in range(74):
    a = R(0, tau)
    x, y, z = shore(a, R(0.94, 1.021), 0.24)
    r = R(0.029, 0.119)
    ball((x, y, z), (r, r * 0.82, r * 0.61), pick(["f4ca83", cream, "e6ac5c"]))
for x, y, s in [
    (-5.96, 0.97, 0.66),
    (-5.68, -2, 0.44),
    (-3.85, -3.44, 0.33),
    (0.94, -4.3, 0.28),
    (4.994, -2.535, 0.616),
    (6.065, 0.67, 0.592),
    (6.593, 1.632, 0.391),
    (-7.36, -3.91, 0.5),
    (7.83, -4.11, 0.43),
    (-8.97, 2.771, 0.343),
    (7.45, 5.9, 0.5),
]:
    if portrait and abs(x) > 7:
        x, y = {-7.36: (-5.64, -10.28), 7.83: (2.75, -14.12), -8.97: (-4.72, 8.01), 7.45: (5.57, 15.73)}[x]
    x *= 1.415
    y *= 1.516
    for j in range(4):
        r = s * (1 if j == 0 else R(0.31, 0.78))
        dx = x + sin(j * 2.44) * j * 0.69 * s
        dy = y + cos(j * 2.44) * j * 0.48 * s
        box(
            (dx, dy, 0.06),
            (r * 1.73, r * 1.48, r * R(1.57, 2.54)),
            pick(rocks),
            0.42 * r,
            (0.33, R(-0.44, 0.44), R(-0.9, 0.88)),
        )
    for a in [0.2, 3.44]:
        line(
            [
                (x + 2.2 * s * cos(a + k * 0.087), y + 1.71 * s * sin(a + k * 0.087), 0.016)
                for k in range(26)
            ],
            0.021,
            "fffbee",
        )

group("Sailboat", (-4.95, 13.64, 0) if portrait else (-10.14, 7.65, 0), -0.43)
for a in [0.28, 3.48]:
    line(
        [(1.55 * cos(a + k * 0.074), 0.83 * sin(a + k * 0.074), 0.019) for k in range(35)], 0.025, "fffbee"
    )
for bottom, top, r1, r2, c in [
    (-0.18, 0.28, 0.66, 1, red),
    (0.28, 0.486, 1, 1.081, white),
    (0.486, 0.54, 1.081, 1.092, oak),
]:
    rings(
        "Hull",
        (0, 0, 0),
        [
            [
                (1.15 * r * cos(a), r * 0.56 * sin(a) * (1 + 0.42 * cos(a)), z)
                for a in (tau * i / 64 for i in range(64))
            ]
            for z, r in [(bottom, r1), (top, r2)]
        ],
        c,
        False,
    )
cyl((0.064, 0, 1.786), 0.036, 2.59, oak)
ball((0.064, 0, 3.09), 0.066, gold)
for s in [-1, 1]:
    for j in range(5):
        rows = []
        for k in [j, j + 1]:
            t = 0.002 + 0.998 * k / 5
            rows.extend(
                [
                    (
                        0.064 + s * (0.066 + t * i * 0.208),
                        -0.31 * t * sin(i * pi / 5),
                        2.9 - t * 2.103 - (1 - t) * (0.46 if s < 0 else 0),
                    )
                    for i in range(6)
                ]
            )
        sail = mesh(
            "Canvas", rows, [(i, i + 1, i + 7, i + 6) for i in range(5)], red if s == 1 and j % 2 else white
        )
        sail.modifiers.new("Canvas", "SOLIDIFY").thickness = 0.026
mesh("Pennant", [(0.07, 0, 3.02), (0.07, 0, 2.76), (0.73, 0, 2.901)], [(0, 1, 2)], red)

group("Buoy", (4.51, -11.53, 0.02) if portrait else (10.58, 1.56, 0.02), 0.23)
cyl((0, 0, 0.19), 0.378, 0.443, red, 0.25)
cyl((0, 0, 0.488), 0.254, 0.21, white, 0.21)
cyl((0, 0, 0.689), 0.21, 0.21, red, 0.15)
hoop((0, 0, 0.907), 0.101, 0.032, navy, True)
hoop((0, 0, 0.018), 0.683, 0.019, "fffbee")


def gull(x, y, z, angle, scale, perch=False):
    group("Gull", (x, y, z), angle)
    root.scale = (scale,) * 3
    ball((0, 0, 0), (0.154, 0.307, 0.141), white)
    ball((0, -0.22, 0.082), 0.143, white)
    ball((0, -0.36, 0.068), (0.064, 0.146, 0.043), gold)
    for s in [-1, 1]:
        ball((s * 0.111, -0.291, 0.12), 0.023, navy)
        if perch:
            ball((s * 0.116, 0.03, 0), (0.078, 0.211, 0.106), "becdd3")
            cyl((s * 0.061, 0, -0.14), 0.016, 0.141, gold)
        else:
            ball((s * 0.301, 0.015, 0.147), (0.354, 0.15, 0.052), white, (0, -s * 0.56, 0))
            ball((s * 0.799, 0.049, 0.237), (0.331, 0.118, 0.046), white, (0, s * 0.297, s * 0.16))
            ball((s * 1.021, 0.095, 0.168), (0.124, 0.079, 0.043), navy, (0, s * 0.297, s * 0.16))
    ball((0, 0.29, 0), (0.104, 0.162, 0.049), white)


gull(3.86 if portrait else 4.99, 9.5 if portrait else 3.75, 3.43, -0.93, 0.729)
gull(5.36 if portrait else 6.47, 9.73 if portrait else 3.98, 2.92, -0.85, 0.48)
if not portrait:
    gull(-4.86, 4.89, 3.769, 0.85, 0.503)
gull(-1.22, -8.82, 1.224, 0.847, 0.92, True)

group("Walkway lamps")
for x, y in [(-3.51, -1.19), (1.52, -4.38), (4.85, -0.23)]:
    cyl((x, y, 0.931), 0.057, 0.646, oak)
    cyl((x, y, 1.221), 0.16, 0.079, navy)
    cyl((x, y, 1.394), 0.117, 0.286, lamp, 0.149)
    cyl((x, y, 1.613), 0.223, 0.161, teal, 0.054)
    ball((x, y, 1.704), 0.051, gold)
    if night:
        light((x, y - 0.118, 1.367), 35, (1, 0.49, 0.126), 0.293)
if night:
    light((-6.22, -0.65, 2.51), 49, (1, 0.54, 0.202), 0.58)
    light((4.26, -3.27, 1.924), 24, (0.273, 0.788, 1), 0.45)
    light((-0.15, -5.37, 2.41), 42, (0.53, 0.87, 1), 0.522)
# Start the editable scene in the same composition as the website.
if (int(width) >= 2400 or source_only) and not portrait:
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type != "VIEW_3D":
                continue
            space = area.spaces.active
            space.overlay.show_overlays = False
            space.shading.color_type = "MATERIAL"
            space.shading.show_cavity = True
            space.region_3d.view_perspective = "CAMERA"
            space.region_3d.view_camera_zoom = 12
    scene.render.filepath = f"//island-{mode}.png"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd() / f"assets/island-{mode}.blend"), compress=True)
if not source_only:
    bpy.ops.render.render(write_still=True)
