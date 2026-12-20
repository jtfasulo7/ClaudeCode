"""Control room from behind the operators, who face +y. Metres, z up. Also the source of people for other scenes."""
import bpy, bmesh, math, random
from mathutils import Vector
import kit
END = 120; rnd = random.Random(4)


def mat(name, color, rough=0.6, metal=0.0, power=0.0, bump=0.0, scale=(1, 1, 1), grime=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if power: b.inputs['Emission Color'].default_value = (*color, 1); b.inputs['Emission Strength'].default_value = power
    if bump or grime:
        c = n.nodes.new('ShaderNodeTexCoord'); g = n.nodes.new('ShaderNodeMapping'); g.inputs['Scale'].default_value = scale; t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1; t.inputs['Detail'].default_value = 6
        n.links.new(c.outputs['Object'], g.inputs[0]); n.links.new(g.outputs[0], t.inputs['Vector'])
        if bump: k = n.nodes.new('ShaderNodeBump'); k.inputs['Strength'].default_value = bump; k.inputs['Distance'].default_value = 0.03; n.links.new(t.outputs[0], k.inputs['Height']); n.links.new(k.outputs[0], b.inputs['Normal'])
        if grime: r = n.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[1].position = 0.35, 0.65; e[0].color = (*[x * (1 - grime) for x in color], 1); e[1].color = (*color, 1); n.links.new(t.outputs[0], r.inputs[0]); n.links.new(r.outputs[0], b.inputs['Base Color'])
    return m


def obj(name, verts, faces, m, bevel=0.0):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.materials.append(m); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if bevel: w = o.modifiers.new('b', 'BEVEL'); w.width = bevel; w.segments = 2
    return o


def boxes(name, items, m, bevel=0.004):
    """Many boxes as one mesh: (centre, size, tilt about x)."""
    v, f = [], []
    for at, s, *a in items:
        c, d = math.cos(a[0] if a else 0), math.sin(a[0] if a else 0); k = len(v)
        for i in (-.5, .5):
            for j in (-.5, .5):
                for h in (-.5, .5): y, z = j * s[1], h * s[2]; v.append((at[0] + i * s[0], at[1] + y * c - z * d, at[2] + y * d + z * c))
        f += [tuple(k + q for q in w) for w in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))]
    return obj(name, v, f, m, bevel)


def discs(name, items, m, seg=20):
    """Round dials facing the room (-y): (centre, radius, depth)."""
    v, f = [], []
    for (x, y, z), r, d in items:
        k = len(v)
        for yy in (y, y - d): v += [(x + r * math.cos(i / seg * math.tau), yy, z + r * math.sin(i / seg * math.tau)) for i in range(seg)]
        f.append(tuple(k + seg + i for i in range(seg))); f += [(k + i, k + (i + 1) % seg, k + seg + (i + 1) % seg, k + seg + i) for i in range(seg)]
    return obj(name, v, f, m)


def body(name, parts, voxel, m, smooth=6):
    """Tapered limbs merged into one skin. parts: (from, to, radius, radius, bone). Each point follows the bones of the limbs it lies on."""
    bm = bmesh.new()
    for a, b, ra, rb, _ in parts:
        t = bmesh.new()
        for p, r in ((a, ra), (b, rb)): bmesh.ops.create_icosphere(t, subdivisions=3, radius=r, matrix=__import__('mathutils').Matrix.Translation(p))
        h = bmesh.ops.convex_hull(t, input=t.verts); bmesh.ops.delete(t, geom=list({g for g in h['geom_interior'] + h['geom_unused'] if isinstance(g, bmesh.types.BMVert)}), context='VERTS')
        me = bpy.data.meshes.new('t'); t.to_mesh(me); t.free(); bm.from_mesh(me)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.use_smooth_shade = True; s = o.modifiers.new('s', 'SMOOTH'); s.factor = 0.5; s.iterations = smooth
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me; me.materials.clear(); me.materials.append(m)
    groups = {}
    for v in me.vertices:
        w = {}
        for a, b, ra, rb, bone in parts:
            a, b = Vector(a), Vector(b); d = b - a; u = max(0, min(1, (v.co - a).dot(d) / max(d.length_squared, 1e-9))); q = (v.co - a - d * u).length - (ra + (rb - ra) * u); w[bone] = max(w.get(bone, 0), math.exp(-max(q, 0) / 0.018))
        s = sum(w.values())
        for bone, x in w.items():
            if x / s > 0.02: (groups.get(bone) or groups.setdefault(bone, o.vertex_groups.new(name=bone))).add([v.index], x / s, 'REPLACE')
    return o


def person(name, at, turn, cap, M, lean=0.0):
    """White coat, cap or bare hair. Right hand reaches for the desk, left hand rests on it."""
    parts = [((-.06, 0, .95), (.06, 0, .95), .15, .15, 'hips'), ((-.05, 0, 1.0), (-.065, -.005, 1.24), .135, .14, 'hips'), ((.05, 0, 1.0), (.065, -.005, 1.24), .135, .14, 'hips'),
             ((-.09, -.015, 1.30), (.09, -.015, 1.30), .128, .128, 'chest'), ((-.165, 0, 1.415), (.165, 0, 1.415), .066, .066, 'chest'), ((-.14, -.01, 1.43), (-.02, -.005, 1.50), .05, .05, 'chest'), ((.14, -.01, 1.43), (.02, -.005, 1.50), .05, .05, 'chest'),
             ((-.07, 0, .92), (-.10, 0, .52), .15, .165, 'hips'), ((.07, 0, .92), (.10, 0, .52), .15, .165, 'hips'), ((0, 0, .92), (0, 0, .50), .152, .172, 'hips'),
             ((-.20, 0, 1.405), (-.315, .06, 1.135), .066, .054, 'armL'), ((-.315, .06, 1.135), (-.25, .29, 1.02), .054, .043, 'foreL'), ((.20, 0, 1.405), (.315, .09, 1.14), .066, .054, 'armR'), ((.315, .09, 1.14), (.20, .35, 1.10), .054, .043, 'foreR')]
    coat = body(name + '-coat', parts, 0.011, M['coat'], 5)
    skull = [((0, -.005, 1.705), (0, .03, 1.70), .096, .09, 'head'), ((0, .05, 1.655), (0, .065, 1.625), .068, .05, 'head'), ((0, .004, 1.535), (0, 0, 1.63), .053, .054, 'head'), ((-.096, .012, 1.655), (-.1, .0, 1.685), .012, .017, 'head'), ((.096, .012, 1.655), (.1, .0, 1.685), .012, .017, 'head')]
    head = body(name + '-head', skull, 0.005, M['skin'], 3); head.data.materials.append(M['hair'])
    for p in head.data.polygons:
        c = p.center
        if c.z > 1.615 + 0.5 * max(0, c.y + .03) and abs(c.x) < .0975 and c.y < .085: p.material_index = 1
    hands = []
    for s, w, d, bone in ((-1, (-.25, .29, 1.02), Vector((.02, .10, -.035)), 'foreL'), (1, (.20, .35, 1.10), Vector((-.02, .095, -.03)), 'foreR')):
        w = Vector(w); k = w + d * .75; side = Vector((1, 0, 0)); hands.append((tuple(w - d * .4), tuple(w), .03, .028, bone))
        for i in range(4): q = k + side * (i - 1.5) * .019; hands += [(tuple(w + side * (i - 1.5) * .012), tuple(q), .015, .0125, bone), (tuple(q), tuple(q + d * (.42 if i in (1, 2) else .34)), .0105, .0095, bone), (tuple(q + d * (.42 if i in (1, 2) else .34)), tuple(q + d * .62 + Vector((0, 0, -.026))), .0095, .0075, bone)]
        hands.append((tuple(w + side * -s * .02), tuple(w + d * .62 + side * -s * .048 + Vector((0, 0, -.015))), .013, .0095, bone))
    hand = body(name + '-hands', hands, 0.0035, M['skin'], 2)
    legs = body(name + '-legs', [((s * .1, 0, .6), (s * .1, 0, .1), .08, .058, 'hips') for s in (-1, 1)] + [((s * .1, -.04, .05), (s * .11, .14, .04), .05, .04, 'hips') for s in (-1, 1)], 0.012, M['dark'])
    collar = body(name + '-collar', [((math.cos(a) * .078, math.sin(a) * .07 - .006, 1.508 - .022 * math.sin(a)), (math.cos(b) * .078, math.sin(b) * .07 - .006, 1.508 - .022 * math.sin(b)), .0175, .0165, 'chest') for a, b in [(i / 18 * math.tau, (i + 1) / 18 * math.tau) for i in range(18)]], 0.006, M['coat'], 3)
    belt = boxes(name + '-belt', [((x, -.142 + abs(x) ** 2 * 2.2, 1.09), (.026, .012, .042)) for x in [i * .022 - .11 for i in range(11)]], M['coat'], .002); belt.vertex_groups.new(name='hips').add(range(88), 1, 'REPLACE')
    skins = [coat, head, hand, legs, collar, belt]
    if cap: skins.append(body(name + '-cap', [((math.cos(a) * .088, math.sin(a) * .098 + .008, 1.725 + .012 * math.sin(a)), (math.cos(a) * .082, math.sin(a) * .092 + .005, 1.808), .0165, .0165, 'head') for a in [i / 26 * math.tau for i in range(26)]] + [((0, .01, 1.80), (0, .0, 1.80), .05, .05, 'head'), ((-.04, 0, 1.79), (.04, 0, 1.79), .045, .045, 'head')], 0.006, M['coat'], 4))
    arm = bpy.data.armatures.new(name); rig = bpy.data.objects.new(name, arm); bpy.context.collection.objects.link(rig); bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
    for b, h, t, p in (('hips', (0, 0, .9), (0, 0, 1.22), None), ('chest', (0, 0, 1.22), (0, 0, 1.48), 'hips'), ('head', (0, 0, 1.52), (0, 0, 1.8), 'chest'), ('armL', (-.2, 0, 1.405), (-.315, .06, 1.135), 'chest'), ('foreL', (-.315, .06, 1.135), (-.25, .29, 1.02), 'armL'), ('armR', (.2, 0, 1.405), (.315, .09, 1.14), 'chest'), ('foreR', (.315, .09, 1.14), (.2, .35, 1.1), 'armR')):
        e = arm.edit_bones.new(b); e.head, e.tail = h, t; e.parent = arm.edit_bones[p] if p else None
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in skins: o.parent = rig; w = o.modifiers.new('a', 'ARMATURE'); w.object = rig; w.use_deform_preserve_volume = True
    rig.location = at; rig.rotation_euler = (0, 0, turn); B = rig.pose.bones
    for b in B: b.rotation_mode = 'XYZ'
    B['hips'].rotation_euler.x = -lean
    return B


def keys(b, pairs, axis):
    for f, deg in pairs: b.rotation_euler[axis] = math.radians(deg); b.keyframe_insert('rotation_euler', index=axis, frame=f)


def night(S, alarm=False):
    sc = kit.fresh(S.n)
    M = {'coat': mat('coat', (.62, .64, .60), .85, bump=.75, scale=(13, 13, 1.7), grime=.16), 'skin': mat('skin', (.55, .34, .25), .5), 'hair': mat('hair', (.028, .02, .015), .6, bump=.6, scale=(120, 120, 18)), 'dark': mat('trouser', (.03, .032, .036), .8)}
    wall = mat('wall', (.23, .27, .23), .7, bump=.1, scale=(2, 2, 2), grime=.45); desk = mat('desk', (.30, .33, .29), .45, bump=.08, scale=(9, 9, 9), grime=.3); steel = mat('steel', (.16, .17, .17), .4, .8); black = mat('black', (.015, .016, .017), .4); floor = mat('floor', (.10, .085, .065), .35, bump=.05, scale=(3, 3, 3), grime=.5)
    glow = {'amber': mat('amber', (1, .48, .10), power=1.5), 'green': mat('green', (.22, .8, .34), power=.75), 'white': mat('white', (.78, .95, .72), power=.28), 'face': mat('face', (.80, .86, .62), power=.16), 'tube': mat('tubeglow', (.8, 1, .82), power=1.6), 'red': mat('red', (1, .05, .02), power=5), 'dead': mat('dead', (.09, .11, .10), .25)}
    boxes('room', [((0, 4.5, 1.75), (12, .2, 3.5)), ((-3.4, 1, 1.75), (.2, 9, 3.5)), ((3.4, 1, 1.75), (.2, 9, 3.5))], wall, 0); boxes('floor', [((0, 1, -.05), (12, 9, .1))], floor, 0)
    boxes('ceil', [((x * .62, y * .62, 3.42), (.6, .6, .04)) for x in range(-6, 7) for y in range(-4, 8)], wall, .006); boxes('panelseam', [((x * .8 - .4, 4.36, 1.75), (.784, .12, 3.4)) for x in range(-3, 5)], desk, .008)
    # Wall: the round core map, then rows of gauges either side
    cx, cz, lit = .22, 2.16, {k: [] for k in glow}; discs('map', [((cx, 4.30, cz), 1.16, .05)], black, 96); discs('maprim', [((cx, 4.30, cz), 1.2, .035)], steel, 96)
    for i in range(-11, 12):
        for j in range(-11, 12):
            if math.hypot(i, j) < 11.2: q = rnd.random(); lit['amber' if q < .07 else 'green' if q < .19 else 'white' if q < .45 else 'dead'].append(((cx + i * .098, 4.25, cz + j * .098), .034, .012))
    for k, v in lit.items(): discs('lamp-' + k, v, glow[k], 14)
    faces, needles, rims = [], [], []
    for sx in [-2.72, -2.4, -2.08, -1.76, -1.44] + [1.86, 2.18, 2.5, 2.82]:
        for z in [1.15, 1.47, 1.79, 2.11, 2.43, 2.75]: rims.append(((sx, 4.29, z), (.25, .05, .25))); faces.append(((sx, 4.262, z), (.205, .012, .205))); a = rnd.uniform(-.9, .9); needles.append((sx, z, a))
    boxes('rims', rims, black, .01); boxes('faces', faces, glow['face'], 0)
    obj('needles', [p for x, z, a in needles for p in ((x - .006 * math.cos(a), 4.25, z - .07 + .006 * math.sin(a)), (x + .006 * math.cos(a), 4.25, z - .07 - .006 * math.sin(a)), (x + .145 * math.sin(a), 4.25, z - .07 + .145 * math.cos(a)))], [(i * 3, i * 3 + 1, i * 3 + 2) for i in range(len(needles))], black)
    boxes('alarm', [((x * .17 - .63, 4.27, 3.42 - .18 + 0), (.15, .03, .07)) for x in range(0, 11) if x % 4 != 1], glow['dead'], .004); boxes('alarm-on', [((.17 * x - .63, 4.27, 3.24), (.15, .03, .07)) for x in (1, 5, 9)], glow['red'], .004)
    # Desk: flat ledge, sloped face packed with switches, upright gauge strip
    tilt = .42; boxes('desk', [((0, 1.0, .80), (6, .46, .05)), ((0, 1.42, .915), (6, .52, .05), tilt), ((0, 1.72, 1.14), (6, .14, .30)), ((0, 1.10, .39), (6, .5, .78))], desk, .012); boxes('seams', [((x * .75 - 2.6, 1.42, .917), (.008, .52, .052), tilt) for x in range(8)], black, 0)
    sw = {k: [] for k in ('steel', 'amber', 'green', 'red', 'white', 'black')}
    for i in range(-44, 45):
        for j in range(6):
            x, u = i * .052, -.19 + j * .075
            if i % 14 == 0 or (j == 3 and (i // 7) % 2): continue
            q = rnd.random(); k = 'steel' if q < .42 else 'black' if q < .72 else 'white' if q < .86 else 'green' if q < .93 else 'amber' if q < .975 else 'red'; sw[k].append(((x, 1.42 + u * math.cos(tilt) - .03 * math.sin(tilt), .915 + u * math.sin(tilt) + .03 * math.cos(tilt)), (.026, .03, .022), tilt))
    for k, v in sw.items(): boxes('sw-' + k, v, {'steel': steel, 'black': black}.get(k) or glow[k], .003)
    discs('strip', [((i * .19, 1.655, 1.15), .07, .02) for i in range(-14, 15)], black, 28); discs('stripface', [((i * .19, 1.64, 1.15), .058, .008) for i in range(-14, 15)], glow['face'], 28)
    obj('stripneedle', [p for i in range(-14, 15) for a in [rnd.uniform(-1, 1)] for p in ((i * .19 - .004, 1.628, 1.13), (i * .19 + .004, 1.628, 1.13), (i * .19 + .045 * math.sin(a), 1.628, 1.13 + .06 * math.cos(a)))], [(i * 3, i * 3 + 1, i * 3 + 2) for i in range(29)], black)
    boxes('paper', [((-.02, .93, .828), (.21, .29, .004)), ((-.62, .95, .828), (.29, .21, .006))], M['coat'], 0); boxes('phone', [((1.0, .98, .86), (.2, .2, .07)), ((1.0, .98, .915), (.22, .05, .045))], black, .015)
    # People
    a = person('foreman', (-.25, .44, 0), math.radians(-5), True, M, .05); b = person('operator', (.46, .40, -.40), math.radians(7), False, M, .06); c = person('far', (-1.12, 3.75, 0), math.radians(12), True, M)
    boxes('chair', [((.46, .12, .70), (.40, .05, .46), -.12), ((.46, .30, .47), (.44, .42, .07)), ((.46, .30, .23), (.06, .06, .46))], black, .02)
    keys(a['head'], [(1, -16), (38, -14), (62, 20), (120, 23)], 1); keys(a['head'], [(1, 9), (62, 4), (120, 6)], 0); keys(a['chest'], [(1, 0), (40, 1.2), (80, -.4), (120, 1)], 0); keys(a['armR'], [(1, 4), (56, 4), (80, -7), (90, -5), (120, -5)], 0); keys(a['foreR'], [(1, 3), (56, 3), (80, -5), (84, -8), (94, -4), (120, -4)], 0)
    keys(b['head'], [(1, 12), (48, 10), (74, -26), (120, -28)], 1); keys(b['head'], [(1, 12), (74, 2), (120, 2)], 0); keys(b['chest'], [(1, .5), (50, -.6), (100, .8), (120, 0)], 0); keys(c['head'], [(1, 10), (120, -8)], 1)
    # Light: one green tube past the desk, the dials, and a slow red alarm
    def lamp(kind, at, color, e, size, rot=(0, 0, 0), long=None):
        l = bpy.data.lights.new(kind, kind); l.color = color; l.energy = e; o = bpy.data.objects.new(kind, l); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = rot
        if kind == 'AREA': l.shape = 'RECTANGLE'; l.size, l.size_y = size, long or size
        else: l.shadow_soft_size = size
        return l
    tube = lamp('AREA', (-.1, 1.9, 3.3), (.66, 1, .74), 62, 2.4, (math.radians(-14), 0, 0), .25); lamp('AREA', (-2.3, -.4, 2.9), (.55, .8, .85), 26, .7, (math.radians(30), math.radians(-40), 0)); lamp('AREA', (.22, 4.1, 2.1), (.85, 1, .62), 11, 2, (math.radians(-90), 0, 0))
    boxes('tube', [((-.1, 1.9, 3.38), (2.4, .12, .03))], glow['tube'], .01); red = lamp('POINT', (.22, 3.9, 3.1), (1, .06, .02), 0, .3); rm = glow['red'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
    for f in range(1, END + 1, 3): p = max(0, math.sin((f + (12 if alarm else -46)) / 30 * math.tau * .8)) if alarm or f > 46 else 0; red.energy = (110 if alarm else 42) * p; red.keyframe_insert('energy', frame=f); rm.default_value = .25 + 7 * p; rm.keyframe_insert('default_value', frame=f)
    for f, e in ((1, 62), (20, 62), (22, 22), (24, 58), (27, 30), (29, 62), (120, 62)): tube.energy = e if not alarm else 2.5; tube.keyframe_insert('energy', frame=f)
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (.02, .035, .035, 1); wd.node_tree.nodes['Background'].inputs[1].default_value = .15
    hz = boxes('haze', [((0, 1.5, 1.7), (6.6, 5.6, 3.3))], mat('hz', (0, 0, 0)), 0); n = hz.data.materials[0].node_tree; n.nodes.clear(); o = n.nodes.new('ShaderNodeOutputMaterial'); p = n.nodes.new('ShaderNodeVolumePrincipled'); p.inputs['Density'].default_value = .013; p.inputs['Color'].default_value = (.75, .9, .8, 1); n.links.new(p.outputs[0], o.inputs['Volume'])
    if alarm: M_t = glow['tube'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength']; M_t.default_value = .04
    cam = bpy.data.cameras.new('cam'); cam.lens = 44; cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 36; co = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(co); sc.camera = co; cam.dof.use_dof = True; cam.dof.aperture_fstop = 2.4
    for f in range(1, END + 1, 4): u = f / END; w = f / 30; co.location = (.02 + .05 * u + .006 * math.sin(w * 2.1), (-2.35 if not alarm else -1.75) + (.42 if not alarm else -.5) * u, 1.63 - .03 * u + .005 * math.sin(w * 2.9 + 1)); co.rotation_euler = (math.radians(88.5 + .2 * math.sin(w * 1.7)), 0, math.radians(-1 + .25 * math.sin(w * 1.3))); cam.dof.focus_distance = (2.75 if not alarm else 2.15) + (-.42 if not alarm else .5) * u; co.keyframe_insert('location', frame=f); co.keyframe_insert('rotation_euler', frame=f); cam.dof.keyframe_insert('focus_distance', frame=f)
    kit.finish(**S.look, fog_end=12, bloom=.35)


def alarm(S): night(S, True)
