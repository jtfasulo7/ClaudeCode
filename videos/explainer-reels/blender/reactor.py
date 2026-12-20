"""Reactor hall, 8 seconds: rods jump at random, the lid shakes and bursts off, the floor erupts and falls in, a faint blue beam rises.
240 frames, metres, z up. Run it through film.py. Extra job settings: "smoke" (resolution, 0 = none), "bake", "export" (folder for the code engine)."""
import bpy, json, math, os, random, time, traceback
from mathutils import Vector
from kit import *
D, cfg, out = '', {}, {'frame_s': []}  # film.py fills these in
FPS, END, SHAKE, GO, ROOF = 30, 240, 62, 120, 141  # lid shakes from SHAKE, bursts at GO, reaches the roof at ROOF
R, H = 8.5, 27; rnd = random.Random(7); U = rnd.uniform; HOPS = {}


# ---------- motion ----------
def hops():
    """One rod's jumps: random start, random height, random rest. Nothing is shared between rods."""
    z, tx, ty = ([0.0] * (END + 1) for _ in range(3)); s = .25 + 2.6 * rnd.random() ** .8
    while s < GO / FPS:
        ramp = min(1, .35 + s / 3.2); v = ramp * (U(.6, 2.2) if rnd.random() < .6 else U(2.2, 4.6)); d = 2 * v / 9.8; a, b = U(-.07, .07) * v, U(-.07, .07) * v
        for f in range(max(1, math.ceil(s * FPS)), min(GO, int((s + d) * FPS)) + 1):
            q = f / FPS - s; z[f] = max(0, v * q - 4.9 * q * q); w = math.sin(q / d * math.pi); tx[f], ty[f] = a * w, b * w
        s += d + rnd.expovariate(1 / max(.03, .55 - .14 * s))
    loose = U(-7, 9) if rnd.random() < .45 else 0; spin = U(-2, 2), U(-2, 2)
    for f in range(GO, END + 1):
        q = (f - GO) / FPS; z[f] = z[GO] * max(0, 1 - q * 6) + max(0, loose * q)
        if loose > 0: tx[f], ty[f] = spin[0] * q, spin[1] * q
    return z, tx, ty


def lid_pose(f):
    t = f / FPS; u = max(0, min(1, (f - SHAKE) / (GO - SHAKE))); a = .13 * u ** 1.6
    def n(k, w=23): return math.sin(t * w * (1 + .13 * k) + k * 2.4) * .6 + math.sin(t * w * 1.83 + k * 5.1) * .4
    if f < GO: return Vector((n(1) * a, n(2) * a, abs(n(3, 17)) * a * 2.2)), (n(4) * a * .12, n(5) * a * .12, n(6) * a * .03)
    q = (f - GO) / FPS
    return Vector((-1.6 * q, 2.2 * q, 33 * q - 4.9 * q * q)), (math.radians(16) * q + .22 * q * q, math.radians(-38) * q, math.radians(12) * q)


def cells():
    """Floor broken into uneven plates (Voronoi), leaving the round hole."""
    ring = [i / 34 * math.tau for i in range(34)]; P, G = ([(r * math.cos(a), r * math.sin(a)) for a in ring] for r in (R + .95, R - .45))
    while len(P) < 250:
        q = (U(-16, 16), U(-16, 16)); d = math.hypot(*q)
        if d > R + 1.6 and min(math.dist(q, p) for p in P) > .55 + .06 * (d - R): P.append(q)
    for p in P:
        poly = [(-16, -16), (16, -16), (16, 16), (-16, 16)]
        for o in sorted((o for o in P + G if o != p), key=lambda o: math.dist(o, p))[:26]:
            mx, my, nx, ny = (p[0] + o[0]) / 2, (p[1] + o[1]) / 2, o[0] - p[0], o[1] - p[1]; side = [(x - mx) * nx + (y - my) * ny for x, y in poly]; new = []
            for i, a in enumerate(poly):
                b, sa, sb = poly[(i + 1) % len(poly)], side[i], side[(i + 1) % len(poly)]
                if sa <= 0: new.append(a)
                if sa * sb < 0: k = sa / (sa - sb); new.append((a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k))
            poly = new
        if len(poly) > 2: yield poly


def simulate(sc, pieces, still):
    """Real collisions: the flying lid smashes the roof, pressure throws the floor up, then everything is drawn down the hole. The result is stored as plain keys."""
    vl = bpy.context.view_layer
    def add(objs, kind):
        for o in vl.objects: o.select_set(False)
        for o in objs: o.select_set(True)
        vl.objects.active = objs[0]; bpy.ops.rigidbody.objects_add(type=kind)
    bpy.ops.rigidbody.world_add(); w = sc.rigidbody_world; w.substeps_per_frame = 12; w.solver_iterations = 12; w.point_cache.frame_start, w.point_cache.frame_end = 1, END
    add([o for o, _ in pieces], 'ACTIVE'); add(still, 'PASSIVE')
    hull = tubes('lidhull', [((0, 0, -3), (0, 0, .2), R)], bpy.data.materials['dark'], 32); hull.hide_render = True; add([hull], 'PASSIVE'); hull.rigid_body.kinematic = True; hull.rigid_body.collision_shape = 'CONVEX_HULL'
    for f in range(1, END + 1): hull.location, hull.rotation_euler = lid_pose(f); hull.keyframe_insert('location', frame=f); hull.keyframe_insert('rotation_euler', frame=f)
    for o in still: o.rigid_body.collision_shape = 'MESH'; o.rigid_body.friction = .4
    for o, free in pieces:
        b = o.rigid_body; b.collision_shape = 'CONVEX_HULL'; b.mass = 2; b.friction = .5; b.restitution = .12; b.use_margin = True; b.collision_margin = .005; b.linear_damping = .03; b.angular_damping = .08; b.kinematic = True
        if free < END: o.keyframe_insert('rigid_body.kinematic', frame=free - 1); b.kinematic = False; o.keyframe_insert('rigid_body.kinematic', frame=free)
    def field(at, pairs):
        bpy.ops.object.effector_add(type='FORCE', location=at); o = bpy.context.object; o.field.falloff_power = 1
        for f, s in pairs: o.field.strength = s; o.keyframe_insert('field.strength', frame=f)
        return o
    fields = [field((0, 0, -13), [(1, 0), (GO - 1, 0), (GO, 1900), (GO + 7, 1100), (GO + 14, 0)]), field((0, 0, -20), [(1, 0), (GO + 13, 0), (GO + 24, -620), (END, -520)])]
    track = {o: [] for o, _ in pieces}; fr = list(range(GO - 2, END + 1)); moved = 0
    for f in range(1, END + 1):
        sc.frame_set(f)
        if f >= GO - 2:
            for o in track: track[o].append(o.matrix_world.copy())
    bpy.ops.rigidbody.world_remove()
    for o in fields + [hull]: bpy.data.objects.remove(o)
    for o, ms in track.items():
        o.animation_data_clear(); o.rotation_mode = 'QUATERNION'; o.matrix_world = ms[0]
        if (ms[-1].translation - ms[0].translation).length < .02: continue
        moved += 1; last = ms[0].to_quaternion(); qs = []
        for x in ms: q = x.to_quaternion(); last = -q if last.dot(q) < 0 else q; qs.append(last.copy())
        for i in range(3): curve(o, 'location', i, fr, [x.translation[i] for x in ms])
        for i in range(4): curve(o, 'rotation_quaternion', i, fr, [q[i] for q in qs])
    out['moved'] = moved
    if cfg.get('export'):
        from array import array
        at, data, head = cfg['export'], array('f'), []
        for o, ms in track.items():
            go = (ms[-1].translation - ms[0].translation).length >= .02; head.append({'n': o.name.split('.')[0], 'v': [round(c, 3) for v in o.data.vertices for c in v.co], 'f': [list(p.vertices) for p in o.data.polygons], 'p': [round(c, 3) for c in ms[0].translation], 'k': int(go)})
            if go:
                for x in ms[::2]: q = x.to_quaternion(); data.extend((*x.translation, q.x, q.y, q.z, q.w))
        caps = array('f'); spots = []
        for o in bpy.data.objects:
            if o.name.startswith('cap'):
                spots.append([round(o.location.x, 3), round(o.location.y, 3), int(o.data.materials[0].name[-1])]); caps.extend(x for tr in HOPS[o.name] for x in tr[1:])
        os.makedirs(at, exist_ok=True); json.dump({'from': GO - 2, 'step': 2, 'samples': len(range(GO - 2, END + 1, 2)), 'pieces': head, 'caps': spots, 'lid': [[round(c, 4) for part in lid_pose(f) for c in part] for f in range(1, END + 1)]}, open(at + '/scene.json', 'w')); open(at + '/pieces.bin', 'wb').write(data.tobytes()); open(at + '/caps.bin', 'wb').write(caps.tobytes())


# ---------- the shot ----------
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.frame_start, sc.frame_end, sc.render.fps = 1, END, FPS
    wall = mat('wall', (.21, .22, .19), .8, bump=.5, size=2.6, dirt=.5, streak=.55, foot=True); conc = mat('conc', (.17, .165, .15), .9, bump=.9, size=1.1, dirt=.5); tile = mat('tile', (.19, .215, .20), .34, bump=.12, size=1.8, dirt=.55, tiles=True)
    steel = mat('steel', (.17, .18, .18), .42, .85, bump=.2, size=.8, dirt=.5); dark = mat('dark', (.045, .045, .048), .5, .7, bump=.3, size=1.2, dirt=.5); yellow = mat('yellow', (.40, .27, .05), .5, bump=.2, size=1.4, dirt=.6, streak=.4); pipe = mat('pipe', (.30, .31, .30), .3, .9, bump=.1, size=.5, dirt=.35)
    caps = [mat('cap%d' % i, c, .38, .55, bump=.25, size=.5, dirt=.55) for i, c in enumerate([(.30, .31, .29), (.22, .235, .225), (.36, .07, .035), (.05, .20, .12), (.42, .28, .05)])]
    mat('bulb', (1, .86, .6), emit=14); hot = mat('hot', (1, .16, .015), emit=9); core = mat('core', (1, .17, .015), emit=2.4)
    # Floor plates
    pieces = []
    for poly in cells():
        n = len(poly); c = Vector((sum(x for x, _ in poly) / n, sum(y for _, y in poly) / n, -.45)); far = math.hypot(c.x, c.y)
        v = [((x - c.x) * .992, (y - c.y) * .992, .45) for x, y in poly] + [((x - c.x) * U(.72, .97), (y - c.y) * U(.72, .97), -.45 + U(-.1, .25)) for x, y in poly]
        o = obj('plate', v, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], [tile, conc], c); uv = o.data.uv_layers.new(name='UVMap')
        for p in o.data.polygons:
            p.material_index = int(p.index > 0)
            for l in p.loop_indices: q = o.data.vertices[o.data.loops[l].vertex_index].co; uv.data[l].uv = (q.x + c.x, q.y + c.y)
        stay = max(abs(c.x), abs(c.y)) > 14.2 and rnd.random() < .6; pieces.append((o, 999 if stay else GO + 1 + int(max(0, far - 9.4) * 5.5 + U(0, 7))))
    # Pit: broken funnel under the floor, burning core at the bottom
    n, rings = 72, [(19.5, -1.2), (14.5, -4), (12, -9), (10, -16), (9, -24)]
    v = [(r * math.cos(i / n * math.tau), r * math.sin(i / n * math.tau), z + (U(-.5, .5) if j else 0)) for j, (r, z) in enumerate(rings) for i in range(n)]
    funnel = obj('funnel', v, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rings) - 1) for i in range(n)], conc); bed = box('bed', (22, 22, 1), (0, 0, -24.3), dark); lumps = []
    for k in range(260): a, r, s = U(0, math.tau), 8 * math.sqrt(rnd.random()), U(.3, 1.1); lumps.append(((math.cos(a) * r, math.sin(a) * r, -9.6 + U(0, .7)), (s, s * U(.6, 1.2), s * U(.5, 1))))
    g = boxes('lumps', lumps, dark, 0)
    for x in g.data.vertices: x.co += Vector((U(-.12, .12), U(-.12, .12), U(-.12, .12)))
    tubes('glow', [((0, 0, -9.9), (0, 0, -9.35), 8)], core, 64)
    # Lid: drum, and a cap on a rod for every channel
    lid = bpy.data.objects.new('lid', None); bpy.context.collection.objects.link(lid); tubes('drum', [((0, 0, -3), (0, 0, -.12), R)], dark, 96, parent=lid, bevel=.06); tubes('lip', [((0, 0, -.45), (0, 0, -.1), R + .13)], steel, 96, parent=lid, bevel=.04)
    s, fr, models = .78, list(range(1, END + 1)), {}; g = int(R / s) + 1
    for i in range(-g, g + 1):
        for j in range(-g, g + 1):
            if math.hypot(i * s, j * s) > R - .55: continue
            q = rnd.random(); k = 0 if q < .5 else 1 if q < .78 else 2 if q < .87 else 3 if q < .94 else 4; h, e = s * .455, .03 * rnd.randint(0, 2)
            if (k, e) not in models:
                a = obj('cap', [(x * h, y * h, z) for x in (-1, 1) for y in (-1, 1) for z in (-.16, .14 + e)], CUBE, caps[k]); b = tubes('shaft', [((0, 0, -2.4), (0, 0, -.1), .13), ((0, 0, .12), (0, 0, .24 + e), .10), ((0, 0, .2), (0, 0, .30 + e), .055)], pipe)
                for x in bpy.context.view_layer.objects: x.select_set(x in (a, b))
                bpy.context.view_layer.objects.active = a; bpy.ops.object.join(); models[k, e] = a.data; bpy.data.objects.remove(a)
            o = place('cap', models[k, e], (i * s, j * s, .12), lid, .03); z, tx, ty = HOPS[o.name] = hops(); curve(o, 'location', 0, [1], [i * s]); curve(o, 'location', 1, [1], [j * s]); curve(o, 'location', 2, fr, [.12 + x for x in z[1:]]); curve(o, 'rotation_euler', 0, fr, tx[1:]); curve(o, 'rotation_euler', 1, fr, ty[1:])
    bars = []
    for k in range(120): a, r = U(0, math.tau), math.sqrt(rnd.random()) * (R - .6); x, y = math.cos(a) * r, math.sin(a) * r; bars.append(((x, y, -2.9), (x + U(-.2, .2), y + U(-.2, .2), -3.4 - U(.3, 3)), .11))
    tubes('stubs', bars, pipe, 10, parent=lid); ps = [lid_pose(f) for f in fr]
    for i in range(3): curve(lid, 'location', i, fr, [p[0][i] for p in ps]); curve(lid, 'rotation_euler', i, fr, [p[1][i] for p in ps])
    # Hall: walls with a breakable top, columns, catwalks, the fuelling machine
    side = [box('side', (.8, 34, H), (sx * 16.6, 0, H / 2), wall) for sx in (-1, 1)]; back = box('back', (34, .8, 17), (0, 16.6, 8.5), wall)
    for i in range(19):
        for k in range(7): pieces.append((box('block', (1.68, .8, 1.38), (i * 1.7 - 15.3, 16.6, 17.7 + k * 1.4), wall, .04), GO + 16 + int(U(0, 22)) if rnd.random() < .12 + k * .16 else 999))
    boxes('cols', [((x, 15.9, 8.5), (.9, .8, 17)) for x in range(-15, 16, 5)] + [((sx * 15.9, y, H / 2), (.8, .9, H)) for sx in (-1, 1) for y in range(-10, 16, 5)], wall, .06); boxes('bands', [((0, 15.85, z), (33, .45, .5)) for z in (6.5, 12.6)], steel)
    boxes('walk', [((0, 15.2, z - .1), (32, 1.4, .12)) for z in (7, 13.1)], steel)
    rail = [((-16, 14.6, z + h), (16, 14.6, z + h), .03) for z in (7, 13.1) for h in (.55, 1.05)] + [((x * 2 - 16, 14.6, z), (x * 2 - 16, 14.6, z + 1.05), .03) for z in (7, 13.1) for x in range(17)] + [((11.2, 14.55, k * .33), (11.8, 14.55, k * .33), .022) for k in range(40)]
    rail += [((x, 14.55, 0), (x, 14.55, 14), .035) for x in (11.2, 11.8)] + [((sx * 16, y, 2 + h), (sx * 16, y + 6, 2 + h), .12) for sx in (-1, 1) for y in (-12, -6, 0, 6) for h in (0, .5, 1.1)]; tubes('rails', rail, yellow, 8)
    boxes('cabinets', [((x, 15.6, 1.1), (1.1, .7, 2.2)) for x in (-12.6, -11.3, -7.8, 3.4, 4.7, 7.6)], steel, .04); boxes('doors', [((x, 16.15, 1.3), (1.5, .1, 2.6)) for x in (-3, .1)], yellow, .03)
    boxes('gantry', [((0, 11.6, 21.2), (32, .7, 1.5)), ((0, 14, 21.2), (32, .7, 1.5)), ((-9.5, 12.8, 22.1), (4.4, 4, .8))], yellow, .05)
    tubes('machine', [((-9.5, 12.8, 4.2), (-9.5, 12.8, 21.5), 1.25), ((-9.5, 12.8, 3.2), (-9.5, 12.8, 4.3), .6)] + [((-9.5, 12.8, z), (-9.5, 12.8, z + .28), 1.42) for z in (5, 8, 11, 14, 17, 20)], pipe, 40, bevel=.03); tubes('machinepipes', [((-9.5 + math.cos(a) * 1.5, 12.8 + math.sin(a) * 1.5, 5), (-9.5 + math.cos(a) * 1.5, 12.8 + math.sin(a) * 1.5, 20), .09) for a in (3.6, 4.1, 4.6, 5.1, 5.6)], steel, 10)
    for x in [i * 2.2 - 15.4 for i in range(15)]:
        for y in [i * 2.2 - 15.4 for i in range(15)]: far = math.hypot(x, y); pieces.append((box('roof', (2.17, 2.17, .3), (x, y, H), conc, .04), ROOF - 3 + int(max(0, far - 8) * 2 + U(0, 5)) if far < 13.5 or rnd.random() < .45 else 999))
    for y in range(-12, 13, 4):
        for x in range(-14, 15, 4):
            for size, dz in (((3.9, .22, .22), .55), ((3.9, .22, .22), 2.3), ((.14, .14, 1.5), 1.42)): pieces.append((box('truss', size, (x, y, H - dz), steel, .02), ROOF - 4 + int(abs(x) + U(0, 4))))
    if cfg.get('sim', True): t = time.time(); simulate(sc, pieces, [funnel, bed, back] + side); out['sim_s'] = round(time.time() - t)
    # Loose rubble and sparks on plain arcs
    lump = []
    for k in range(8):
        o = box('lump', (1, U(.6, 1.2), U(.5, 1.1)), (0, 0, 0), hot if k < 5 else conc, 0)
        for x in o.data.vertices: x.co *= U(.45, 1.2)
        lump.append(o.data); bpy.data.objects.remove(o)
    for k in range(620):
        spark = k < 380; o = place('bit', lump[rnd.randint(0, 4) if spark else rnd.randint(5, 7)]); o.scale = (.03 + .13 * rnd.random() ** 4 if spark else .07 + .5 * rnd.random() ** 3,) * 3
        a, r = U(0, math.tau), R * (math.sqrt(rnd.random()) if spark else U(.9, 1.35)); p = (math.cos(a) * r, math.sin(a) * r, -2); w = math.cos(a) * U(0, 9), math.sin(a) * U(-1, 8), U(9, 36); s0 = GO + int(U(0, 12) if rnd.random() < .7 else U(12, 90)); f = list(range(s0, END + 4, 3)); spin = [U(-7, 7) for _ in range(3)]
        for i in range(3): curve(o, 'location', i, [s0 - 1] + f, [-60 if i == 2 else 0] + [p[i] + w[i] * q - (4.2 * q * q if i == 2 else 0) for q in [(x - s0) / FPS for x in f]]); curve(o, 'rotation_euler', i, f, [spin[i] * (x - s0) / FPS for x in f])
    light(sc); beam()
    if cfg.get('smoke'): smoke()
    camera(sc); finish(sc)


def light(sc):
    def lamp(kind, at, color, size, keys, **kw):
        l = bpy.data.lights.new(kind, kind); l.color = color; o = bpy.data.objects.new(kind, l); bpy.context.collection.objects.link(o); o.location = at; l.use_custom_distance = True; l.cutoff_distance = 120
        for k, v in kw.items(): setattr(l, k, v)
        setattr(l, 'size' if kind == 'AREA' else 'shadow_soft_size', size); keyval(l, 'energy', keys)
    M = bpy.data.materials; glow = M['bulb'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength']; spots = ((-6, 5, 1), (6.5, 8, .7), (3, -6, .85), (-11, -4, .5))
    vals = [(f, 1 if f < SHAKE else 0 if f >= GO else .08 if rnd.random() < .28 else .75 + .25 * math.sin(f * 2.1)) for f in range(1, GO + 6, 2)]
    for x, y, e in spots: lamp('SPOT', (x, y, 17.6), (1, .80, .55), .28, [(f, 9500 * e * v) for f, v in vals], spot_size=1.9, spot_blend=.7)
    tubes('cables', [((x, y, 18), (x, y, 26), .025) for x, y, _ in spots], M['dark'], 6); tubes('shades', [((x, y, 17.7), (x, y, 18.1), .42) for x, y, _ in spots], M['steel'], 20); tubes('bulbs', [((x, y, 17.62), (x, y, 17.7), .3) for x, y, _ in spots], M['bulb'], 20)
    for f, v in vals: glow.default_value = 14 * v; glow.keyframe_insert('default_value', frame=f)
    lamp('AREA', (0, 2, 25), (.45, .72, .72), 14, [(1, 420)])  # dim spill so the shadows keep some shape
    lamp('POINT', (0, 0, -4.5), (1, .27, .05), 1.6, [(1, 0), (40, 0), (SHAKE, 1500), (GO - 8, 11000), (GO, 18000), (GO + 4, 44000), (GO + 18, 24000), (GO + 50, 15000), (END, 13000)])
    lamp('POINT', (0, 0, 7), (1, .45, .14), 3, [(1, 0), (GO, 0), (GO + 3, 22000), (GO + 12, 8000), (GO + 34, 0)])
    lamp('POINT', (0, 0, 2.5), (.16, .42, 1), 1.5, [(1, 0), (GO + 13, 0), (GO + 20, 6500), (GO + 32, 2600), (END, 3000)]); lamp('POINT', (0, 0, 20), (.16, .42, 1), 2, [(1, 0), (GO + 18, 0), (GO + 28, 1300), (END, 1300)])
    # Night sky with stars
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; bg = N['Background']; bg.inputs[1].default_value = 1; c = N.new('ShaderNodeTexCoord'); vo = N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 95; L.new(c.outputs['Generated'], vo.inputs['Vector']); m = N.new('ShaderNodeMapRange'); L.new(vo.outputs['Distance'], m.inputs[0])
    for i, x in enumerate((.03, .075, .55, 0)): m.inputs[i + 1].default_value = x
    s, r = N.new('ShaderNodeVectorMath'), N.new('ShaderNodeVectorMath'); s.operation, r.operation = 'SCALE', 'ADD'; s.inputs[0].default_value = (.8, .9, 1); r.inputs[1].default_value = (.0035, .006, .013); L.new(m.outputs[0], s.inputs['Scale']); L.new(s.outputs[0], r.inputs[0]); L.new(r.outputs[0], bg.inputs[0])


def beam():
    """Faint glowing column: nested tubes, brightest where you look through their middle, climbing to the sky."""
    for radius, e in ((.5, .12), (1.5, .055), (3.4, .025)):
        m = bpy.data.materials.new('beam'); m.use_nodes = True; m.surface_render_method = 'BLENDED'; N, L = m.node_tree.nodes, m.node_tree.links; N.clear()
        def calc(op, a, b):
            n = N.new('ShaderNodeMath'); n.operation = op
            for i, x in enumerate((a, b)):
                if isinstance(x, bpy.types.NodeSocket): L.new(x, n.inputs[i])
                else: n.inputs[i].default_value = x
            return n
        o, add, tr, em, lw, tc, mp, ns, mr = [N.new(k) for k in ('ShaderNodeOutputMaterial', 'ShaderNodeAddShader', 'ShaderNodeBsdfTransparent', 'ShaderNodeEmission', 'ShaderNodeLayerWeight', 'ShaderNodeTexCoord', 'ShaderNodeMapping', 'ShaderNodeTexNoise', 'ShaderNodeMapRange')]
        em.inputs[0].default_value = (.12, .38, 1, 1); lw.inputs[0].default_value = .5; mp.inputs['Scale'].default_value = (.5, .5, 9); ns.inputs['Detail'].default_value = 4; L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], ns.inputs['Vector']); L.new(ns.outputs[0], mr.inputs[0])
        for i, x in enumerate((.3, .7, .55, 1.15)): mr.inputs[i + 1].default_value = x
        for f, z in ((1, 0), (END, -14)): mp.inputs['Location'].default_value[2] = z; mp.inputs['Location'].keyframe_insert('default_value', frame=f)
        k = calc('MULTIPLY', calc('MULTIPLY', calc('POWER', calc('SUBTRACT', 1, lw.outputs['Facing']).outputs[0], 2.2).outputs[0], mr.outputs[0]).outputs[0], 0)
        for f, v in ((1, 0), (GO + 11, 0), (GO + 15, 2.2 * e), (GO + 30, e), (END, e * 1.1)): k.inputs[1].default_value = v; k.inputs[1].keyframe_insert('default_value', frame=f)
        L.new(k.outputs[0], em.inputs[1]); L.new(tr.outputs[0], add.inputs[0]); L.new(em.outputs[0], add.inputs[1]); L.new(add.outputs[0], o.inputs[0]); t = tubes('beam', [((0, 0, 0), (0, 0, 1), radius)], m, 64, (0, 0, -12)); t.visible_shadow = False
        t.data.polygons.foreach_set('use_smooth', [len(p.vertices) == 4 for p in t.data.polygons])
        for f, z in ((1, .01), (GO + 11, .01), (GO + 20, 190)): t.scale[2] = z; t.keyframe_insert('scale', frame=f)


def smoke():
    plain = bpy.data.materials['dark']; dom = box('domain', (32, 32, 50), (0, 0, 14), plain, 0); mod = dom.modifiers.new('f', 'FLUID'); mod.fluid_type = 'DOMAIN'; d = mod.domain_settings; d.domain_type = 'GAS'; d.resolution_max = cfg['smoke']; d.cache_directory = f"{D}/smoke{cfg['smoke']}"; d.cache_frame_start, d.cache_frame_end = 1, END; d.cache_type = 'ALL'; d.use_adaptive_domain = False
    d.alpha = .35; d.beta = 1.5; d.vorticity = .35; d.use_dissolve_smoke = True; d.dissolve_speed = 70; d.burning_rate = .8; d.flame_vorticity = .7; d.flame_smoke = .9; d.flame_max_temp = 2.2; d.cfl_condition = 4; d.timesteps_max = 4; d.use_noise = False
    def flow(at, r, kind, a, b, density, fuel, vz, temp, spread):
        o = tubes('flow', [((*at, -.25), (*at, .35), r)], plain); o.hide_render = True; w = o.modifiers.new('f', 'FLUID'); w.fluid_type = 'FLOW'; s = w.flow_settings; s.flow_type = kind; s.flow_behavior = 'INFLOW'; s.density = density; s.temperature = temp; s.fuel_amount = fuel; s.use_initial_velocity = True; s.velocity_coord = (0, 0, vz); s.velocity_normal = spread; s.surface_distance = .6
        for f, v in ((1, False), (a, True), (b, False)): s.use_inflow = v; s.keyframe_insert('use_inflow', frame=f)
        return o
    for k in range(11): a = k / 11 * math.tau + U(-.2, .2); flow((math.cos(a) * (R + .2), math.sin(a) * (R + .2)), U(.35, .8), 'SMOKE', SHAKE - 22 + rnd.randint(0, 45), GO + 2, .35, 0, U(8, 17), 1, 1.5)
    for k in range(6): a = k / 5 * math.tau; r = 4.5 if k else 0; flow((math.cos(a) * r, math.sin(a) * r), U(1.8, 3.2), 'BOTH', GO + k // 2, GO + 20 + rnd.randint(0, 14), 1, 1.5, U(26, 42), 2.4, 3).location.z = -3
    for k in range(9): a = k / 9 * math.tau + .2; flow((math.cos(a) * 11.5, math.sin(a) * 11.5), U(1, 2.2), 'SMOKE', GO + 4 + rnd.randint(0, 8), GO + 22 + rnd.randint(0, 12), .45, 0, U(5, 12), .25, 2)
    v = bpy.data.materials.new('smoke'); v.use_nodes = True; N, L = v.node_tree.nodes, v.node_tree.links; N.clear(); o, p, den, fl, c, ns, er, r = [N.new(k) for k in ('ShaderNodeOutputMaterial', 'ShaderNodeVolumePrincipled', 'ShaderNodeAttribute', 'ShaderNodeAttribute', 'ShaderNodeTexCoord', 'ShaderNodeTexNoise', 'ShaderNodeMapRange', 'ShaderNodeValToRGB')]
    def calc(op, a, b):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, x in enumerate((a, b)):
            if isinstance(x, bpy.types.NodeSocket): L.new(x, n.inputs[i])
            else: n.inputs[i].default_value = x
        return n.outputs[0]
    p.inputs['Color'].default_value = (.30, .28, .26, 1); p.inputs['Anisotropy'].default_value = .45; den.attribute_name, fl.attribute_name = 'density', 'flame'; ns.inputs['Scale'].default_value = .62; ns.inputs['Detail'].default_value = 8; ns.inputs['Distortion'].default_value = .6; L.new(c.outputs['Object'], ns.inputs['Vector']); L.new(ns.outputs[0], er.inputs[0])
    for i, x in enumerate((.40, .60, .05, 1.7)): er.inputs[i + 1].default_value = x
    L.new(calc('ADD', calc('MULTIPLY', calc('MULTIPLY', den.outputs['Fac'], er.outputs[0]), cfg.get('density', 3)), .0035), p.inputs['Density'])  # the small constant is the hall's haze
    e = r.color_ramp.elements; e[0].position, e[0].color, e[1].position, e[1].color = .08, (0, 0, 0, 1), 1, (1, .30, .035, 1); e.new(.4).color = (.8, .06, .003, 1); L.new(fl.outputs['Fac'], r.inputs[0]); L.new(r.outputs[0], p.inputs['Emission Color']); L.new(calc('MULTIPLY', calc('MULTIPLY', fl.outputs['Fac'], er.outputs[0]), cfg.get('fire', 1.0)), p.inputs['Emission Strength']); L.new(p.outputs[0], o.inputs['Volume']); dom.data.materials.clear(); dom.data.materials.append(v)
    if cfg.get('bake'):
        t = time.time(); bpy.context.view_layer.objects.active = dom
        for x in bpy.context.view_layer.objects: x.select_set(x == dom)
        out['bake'] = str(bpy.ops.fluid.bake_all()); out['bake_s'] = round(time.time() - t)


def camera(sc):
    cam = bpy.data.cameras.new('cam'); cam.lens = 21; cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 36; cam.clip_end = 500; co = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(co); sc.camera = co; aim = bpy.data.objects.new('aim', None); bpy.context.collection.objects.link(aim); t = co.constraints.new('TRACK_TO'); t.target = aim; t.track_axis = 'TRACK_NEGATIVE_Z'; t.up_axis = 'UP_Y'
    def ease(a, b, f): u = max(0, min(1, (f - a) / (b - a))); return u * u * (3 - 2 * u)
    for f in range(1, END + 1):
        w, q = f / FPS, max(0, f - GO); sh = .012 + (.07 * max(0, (f - SHAKE) / 58) if f < GO else .5 * math.exp(-q / 13)); push, up, rest = ease(1, GO, f), ease(GO + 2, GO + 24, f), ease(GO + 34, GO + 80, f)
        def n(k): return (math.sin(w * 19 * (1 + .17 * k) + k) * .55 + math.sin(w * 31 + k * 3.3) * .45) * sh + .05 * math.sin(w * 1.1 + k)
        co.location = (2.6 - 1.4 * push + n(1), -11.6 - .9 * push - 2.3 * rest + n(2) * .4, 6.4 - .8 * push + 3.6 * rest + n(3)); aim.location = (n(4) * .7, 1.5 + 1.5 * up, .3 + 12.5 * up - 6.3 * rest + n(5)); co.keyframe_insert('location', frame=f); aim.keyframe_insert('location', frame=f)


def finish(sc):
    r, ev = sc.render, sc.eevee; r.engine = 'BLENDER_EEVEE'; r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, cfg.get('scale', 60); r.use_motion_blur = True; r.motion_blur_shutter = .5; ev.motion_blur_steps = 2; ev.taa_render_samples = cfg.get('samples', 24); ev.use_raytracing = True; ev.volumetric_tile_size = cfg.get('tile', '2'); ev.volumetric_samples = 128; ev.volumetric_start, ev.volumetric_end = 1, 60; ev.use_volumetric_shadows = True; sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = cfg.get('exposure', 0)
    g = bpy.data.node_groups.new('Lens', 'CompositorNodeTree'); N, L = g.nodes, g.links
    for k in ('INPUT', 'OUTPUT'): g.interface.new_socket('Image', in_out=k, socket_type='NodeSocketColor')
    i, o, b, d = [N.new(k) for k in ('NodeGroupInput', 'NodeGroupOutput', 'CompositorNodeGlare', 'CompositorNodeLensdist')]
    for k, v in (('Type', 'Bloom'), ('Quality', 'High'), ('Threshold', 1.0), ('Strength', .4), ('Size', .6)): b.inputs[k].default_value = v
    d.inputs['Distortion'].default_value = -.01; d.inputs['Dispersion'].default_value = .008; d.inputs['Fit'].default_value = True; L.new(i.outputs[0], b.inputs['Image']); L.new(b.outputs[0], d.inputs['Image']); L.new(d.outputs[0], o.inputs[0]); sc.compositing_node_group = g; r.use_compositing = True


def hall(S):
    global D, cfg
    D, cfg = S.cache, {'smoke': S.job.get('smoke', 128), 'bake': S.job.get('bake', True), 'tile': '2', **{k: v for k, v in S.look.items() if k != 'tile'}}; os.makedirs(D, exist_ok=True); scene()
