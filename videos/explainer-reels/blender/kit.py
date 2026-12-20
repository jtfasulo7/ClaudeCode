"""Shared Blender helpers for the reels: materials, shapes, motion, light, fog, camera, finish. Metres, z up, 30 fps."""
import bpy, math, random
from mathutils import Vector, Matrix

# ---------- materials ----------
def mat(name, color, rough=0.6, metal=0.0, emit=0.0, bump=0.0, size=1.0, dirt=0.0, streak=0.0, tiles=False, foot=False):
    """Painted or bare surface with large stains, run-off streaks, fine grain and uneven shine. size = metres per stain."""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; b = N['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Base Color'].default_value = (.01, .01, .01, 1); b.inputs['Emission Color'].default_value = (*color, 1); b.inputs['Emission Strength'].default_value = emit
    if not (bump or dirt): return m

    def node(k, ins=None, **kw):
        n = N.new(k)
        for a, v in kw.items(): setattr(n, a, v)
        for a, v in (ins or {}).items():
            if isinstance(v, bpy.types.NodeSocket): L.new(v, n.inputs[a])
            else: n.inputs[a].default_value = v
        return n

    def calc(op, a, c): return node('ShaderNodeMath', {0: a, 1: c}, operation=op).outputs[0]
    def span(v, a, c, lo, hi): return node('ShaderNodeMapRange', {0: v, 1: a, 2: c, 3: lo, 4: hi}).outputs[0]
    p = node('ShaderNodeUVMap').outputs[0] if tiles else node('ShaderNodeTexCoord').outputs['Object']
    def noise(scale, detail=5): return node('ShaderNodeTexNoise', {'Vector': node('ShaderNodeMapping', {0: p, 'Scale': scale}).outputs[0], 'Scale': 1, 'Detail': detail}).outputs[0]
    big, fine = noise((1 / size,) * 3, 7), noise((14 / size,) * 3, 4); k = span(big, .36, .64, 1 - dirt, 1)
    if streak: k = calc('MULTIPLY', k, span(noise((1.5, 1.5, .07), 4), .45, .68, 1, 1 - streak))
    if foot: k = calc('MULTIPLY', k, span(node('ShaderNodeSeparateXYZ', {0: node('ShaderNodeNewGeometry').outputs['Position']}).outputs[2], 0, 3.5, .45, 1))
    if tiles: k = calc('MULTIPLY', k, node('ShaderNodeTexBrick', {'Vector': p, 'Scale': 1, 'Mortar Size': .022, 'Brick Width': 1, 'Row Height': 1, 'Color1': (.55, .55, .55, 1), 'Color2': (1, 1, 1, 1), 'Mortar': (.08, .08, .08, 1)}, offset=0).outputs[0])
    L.new(node('ShaderNodeVectorMath', {0: color, 'Scale': k}, operation='SCALE').outputs[0], b.inputs['Base Color'])
    L.new(calc('ADD', span(fine, .3, .7, -.12, .14), span(k, 0, 1, min(.95, rough + .15), rough)), b.inputs['Roughness'])
    L.new(node('ShaderNodeBump', {'Height': calc('ADD', calc('MULTIPLY', big, .7), calc('MULTIPLY', fine, .3)), 'Strength': bump, 'Distance': .06}).outputs[0], b.inputs['Normal'])
    return m


# ---------- shapes ----------
def obj(name, v, f, m, at=(0, 0, 0), parent=None, bevel=0.0):
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f)
    for x in (m if isinstance(m, list) else [m]): me.materials.append(x)
    return place(name, me, at, parent, bevel)


def soft(o, deg=40):
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.set_sharp_from_angle(angle=math.radians(deg)); return o


def place(name, me, at=(0, 0, 0), parent=None, bevel=0.0):
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.location = at; o.parent = parent
    if bevel: w = o.modifiers.new('b', 'BEVEL'); w.width = bevel; w.segments = 2; w.limit_method = 'ANGLE'
    return o


CUBE = ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))


def box(name, size, at, m, bevel=.03, parent=None):
    x, y, z = [s / 2 for s in size]
    return obj(name, [(i * x, j * y, k * z) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)], CUBE, m, at, parent, bevel)


def boxes(name, items, m, bevel=.02):
    v, f = [], []
    for at, s in items:
        k = len(v); v += [(at[0] + i * s[0] / 2, at[1] + j * s[1] / 2, at[2] + h * s[2] / 2) for i in (-1, 1) for j in (-1, 1) for h in (-1, 1)]; f += [tuple(k + q for q in w) for w in CUBE]
    return obj(name, v, f, m, bevel=bevel)


def tubes(name, items, m, seg=12, at=(0, 0, 0), parent=None, bevel=0.0):
    """Round bars between two points, joined: (from, to, radius)."""
    v, f = [], []
    for a, b, r in items:
        a, b = Vector(a), Vector(b); q = (b - a).to_track_quat('Z', 'Y'); k = len(v)
        for e in (a, b): v += [tuple(e + q @ Vector((r * math.cos(i / seg * math.tau), r * math.sin(i / seg * math.tau), 0))) for i in range(seg)]
        f += [(k + i, k + (i + 1) % seg, k + seg + (i + 1) % seg, k + seg + i) for i in range(seg)] + [tuple(range(k + seg - 1, k - 1, -1)), tuple(range(k + seg, k + 2 * seg))]
    return soft(obj(name, v, f, m, at, parent, bevel))


def curve(o, path, i, frames, vals):
    """Many keys at once; keyframe_insert is far too slow for hundreds of parts."""
    o.animation_data or o.animation_data_create()
    if not o.animation_data.action: o.animation_data.action = bpy.data.actions.new(o.name)
    c = o.animation_data.action.fcurve_ensure_for_datablock(o, path, index=i); p = c.keyframe_points; p.add(len(frames))
    p.foreach_set('co', [x for q in zip(frames, vals) for x in q])
    for k in p: k.interpolation = 'LINEAR'
    c.update()


def keyval(o, path, pairs):
    for f, v in pairs: setattr(o, path, v); o.keyframe_insert(path, frame=f)


def lathe(name, profile, m, at=(0, 0, 0), axis='Z', seg=64, parent=None, span=1.0):
    """Turned shape from (radius, height) points. span < 1 leaves a wedge open, for cutaways."""
    n = seg if span >= 1 else seg + 1; rows = len(profile); v = []
    for r, z in profile:
        for i in range(n): a = i / seg * math.tau * span; p = (r * math.cos(a), r * math.sin(a), z); v.append(p if axis == 'Z' else (p[2], p[0], p[1]) if axis == 'X' else (p[0], p[2], p[1]))
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(rows - 1) for i in range(n if span >= 1 else n - 1)]
    return soft(obj(name, v, f, m, at, parent))


def ball(name, r, m, at=(0, 0, 0), parent=None, sub=3, squash=(1, 1, 1)):
    import bmesh
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=sub, radius=r); me = bpy.data.meshes.new(name); b.to_mesh(me); b.free(); me.materials.append(m); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = place(name, me, at, parent); o.scale = squash; return o


def hose(name, pts, r, m, seg=14, closed=False, parent=None):
    """Smooth pipe or cable through points."""
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = seg // 4; c.resolution_u = 10; s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1); s.use_cyclic_u = closed
    for b, p in zip(s.bezier_points, pts): b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'
    c.materials.append(m); o = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(o); o.parent = parent; return o


def join(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); return objs[0]


# ---------- node helpers ----------
class Nodes:
    """Short way to write shader maths."""
    def __init__(self, m): self.N, self.L = m.node_tree.nodes, m.node_tree.links
    def __call__(self, kind, ins=None, **kw):
        n = self.N.new(kind)
        for a, v in kw.items(): setattr(n, a, v)
        for a, v in (ins or {}).items():
            if isinstance(v, bpy.types.NodeSocket): self.L.new(v, n.inputs[a])
            else: n.inputs[a].default_value = v
        return n
    def calc(self, op, a, b=0.0): return self('ShaderNodeMath', {0: a, 1: b}, operation=op).outputs[0]
    def span(self, v, a, b, lo, hi): return self('ShaderNodeMapRange', {0: v, 1: a, 2: b, 3: lo, 4: hi}).outputs[0]


def light_mat(name, color, power, per_object=False, see_through=False, soft_edge=0.0):
    """Glow. per_object: each copy's own brightness is its object colour. soft_edge fades towards the outline, for beams and halos."""
    m = bpy.data.materials.new(name); m.use_nodes = True; q = Nodes(m); q.N.clear(); o = q('ShaderNodeOutputMaterial'); k = power; c = (*color, 1)
    if per_object: c = q('ShaderNodeObjectInfo').outputs['Color']; k = q.calc('MULTIPLY', q('ShaderNodeObjectInfo').outputs['Alpha'], power)
    if soft_edge: k = q.calc('MULTIPLY', q.calc('POWER', q.calc('SUBTRACT', 1, q('ShaderNodeLayerWeight', {0: .5}).outputs['Facing']), soft_edge), k)
    e = q('ShaderNodeEmission', {0: c, 1: k}); m['strength'] = k.node.name if soft_edge else e.name  # the unlinked input that power() keys
    if see_through: m.surface_render_method = 'BLENDED'; a = q('ShaderNodeAddShader', {0: q('ShaderNodeBsdfTransparent').outputs[0], 1: e.outputs[0]}); q.L.new(a.outputs[0], o.inputs[0])
    else: q.L.new(e.outputs[0], o.inputs[0])
    return m


def glass(name, color, rough=.05, alpha=.18):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.surface_render_method = 'BLENDED'; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Alpha'].default_value = alpha; b.inputs['Specular IOR Level'].default_value = .8; return m


def power(m, pairs):
    """Key a glow material's strength."""
    s = m.node_tree.nodes[m['strength']].inputs[1]
    for f, v in pairs: s.default_value = v; s.keyframe_insert('default_value', frame=f)


# ---------- light, air, lens ----------
def lamp(kind, at, color, energy, size=.3, to=None, name='lamp', **kw):
    """energy: a number, or [(frame, watts), ...]."""
    l = bpy.data.lights.new(name, kind); l.color = color; o = bpy.data.objects.new(name, l); bpy.context.collection.objects.link(o); o.location = at
    if to is not None: o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    if kind == 'SUN': l.angle = size
    elif kind == 'AREA': l.size = size
    else: l.shadow_soft_size = size
    for k, v in kw.items(): setattr(l, k, v)
    if isinstance(energy, (int, float)): l.energy = energy
    else: keyval(l, 'energy', energy)
    return o


def air(size, at, density, color=(.7, .75, .8), patchy=None, drift=(0, 0, 0), n=100, glow=None, top=None, aniso=.55, plume=None):
    """Box of haze. patchy = (noise scale, low, high) makes drifting banks; glow = (colour, strength) lights it from inside; top = (z0, z1) fades it out with height; plume = (radius low, radius high, lean) shapes it into a rising column."""
    m = bpy.data.materials.new('air'); m.use_nodes = True; q = Nodes(m); q.N.clear()
    if isinstance(density, list): v = q('ShaderNodeValue'); keyval(v.outputs[0], 'default_value', density); density = v.outputs[0]  # [(frame, density), ...]
    d = density
    if patchy:
        mp = q('ShaderNodeMapping', {0: q('ShaderNodeNewGeometry').outputs['Position']}); keyval(mp.inputs['Location'], 'default_value', [(1, (0, 0, 0)), (n, [-x for x in drift])]); fr = m.node_tree.animation_data.action
        ns = q('ShaderNodeTexNoise', {'Vector': mp.outputs[0], 'Scale': patchy[0], 'Detail': 6, 'Distortion': .5}); d = q.calc('MULTIPLY', q.span(ns.outputs[0], patchy[1], patchy[2], 0, 1), density)
    if top: d = q.calc('MULTIPLY', d, q.span(q('ShaderNodeSeparateXYZ', {0: q('ShaderNodeNewGeometry').outputs['Position']}).outputs[2], top[0], top[1], 1, 0))
    if plume:
        s = q('ShaderNodeSeparateXYZ', {0: q('ShaderNodeNewGeometry').outputs['Position']}).outputs; z0, h = at[2] - size[2] / 2, size[2]; u = q.span(s[2], z0, z0 + h, 0, 1); r0, r1, lean = plume
        dx = q.calc('SUBTRACT', s[0], q.calc('ADD', at[0] - lean / 2, q.calc('MULTIPLY', q.calc('MULTIPLY', u, u), lean))); dy = q.calc('SUBTRACT', s[1], at[1]); far = q.calc('SQRT', q.calc('ADD', q.calc('MULTIPLY', dx, dx), q.calc('MULTIPLY', dy, dy)))
        d = q.calc('MULTIPLY', q.calc('MULTIPLY', d, q.span(q.calc('DIVIDE', far, q.calc('ADD', r0, q.calc('MULTIPLY', u, r1 - r0))), .15, 1, 1, 0)), q.span(u, .65, 1, 1, 0))
    p = q('ShaderNodeVolumePrincipled', {'Color': (*color, 1), 'Density': d, 'Anisotropy': aniso}); q.L.new(p.outputs[0], q('ShaderNodeOutputMaterial').inputs['Volume'])
    if glow: p.inputs['Emission Color'].default_value = (*glow[0], 1); q.L.new(q.calc('MULTIPLY', d, glow[1]), p.inputs['Emission Strength'])
    o = box('air', size, at, m, 0); o.visible_shadow = False; return o


def sky(low, high, strength=1, stars=0.0, bend=.35):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; q = Nodes(w); d = q('ShaderNodeTexCoord').outputs['Generated']; z = q('ShaderNodeSeparateXYZ', {0: d}).outputs[2]
    c = q('ShaderNodeMix', {0: q.calc('POWER', q.span(z, 0, 1, 0, 1), bend), 6: (*low, 1), 7: (*high, 1)}, data_type='RGBA').outputs[2]
    if stars:
        s = q.calc('MULTIPLY', q.span(q('ShaderNodeTexVoronoi', {'Vector': d, 'Scale': 130}).outputs['Distance'], .02, .07, stars, 0), q.span(z, .05, .4, 0, 1)); c = q('ShaderNodeVectorMath', {0: c, 1: q('ShaderNodeCombineXYZ', {0: s, 1: s, 2: s}).outputs[0]}, operation='ADD').outputs[0]
    b = w.node_tree.nodes['Background']; q.L.new(c, b.inputs[0]); b.inputs[1].default_value = strength; return b


def smooth(a, b, x): u = max(0.0, min(1.0, (x - a) / (b - a))); return u * u * (3 - 2 * u)
def mix(a, b, k): return a + (b - a) * k


def path(keys):
    """Smooth run through (frame, value) that never overshoots and never stops dead at a key."""
    n = len(keys); d = [(b[1] - a[1]) / (b[0] - a[0]) for a, b in zip(keys, keys[1:])]; m = [0 if i in (0, n - 1) or d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) for i in range(n)]
    def at(t):
        if t <= keys[0][0]: return keys[0][1]
        if t >= keys[-1][0]: return keys[-1][1]
        i = next(i for i in range(n - 1) if t <= keys[i + 1][0]); h = keys[i + 1][0] - keys[i][0]; u = (t - keys[i][0]) / h; a = u * u; b = a * u
        return (2 * b - 3 * a + 1) * keys[i][1] + (b - 2 * a + u) * h * m[i] + (3 * a - 2 * b) * keys[i + 1][1] + (b - a) * h * m[i + 1]
    return at


def drive(o, prop, i, n, fn):
    """Key one channel on every frame from a function of the frame."""
    curve(o, prop, i, list(range(0, n + 2)), [fn(f) for f in range(0, n + 2)])


def camera(keys, n, lens=35, hand=.004, jolts=(), fstop=None, focus=None, clip=800):
    """keys: (frame, from, to). hand: handheld drift as a share of the distance. jolts: (frame, strength, fade in frames). focus: None follows the target, or [(frame, metres)]."""
    sc = bpy.context.scene; c = bpy.data.cameras.new('cam'); c.sensor_fit = 'VERTICAL'; c.sensor_height = 36; c.clip_start, c.clip_end = .02, clip; o = bpy.data.objects.new('cam', c); bpy.context.collection.objects.link(o); sc.camera = o; o.rotation_mode = 'QUATERNION'
    P = [path([(k[0], k[1 + j][i]) for k in keys]) if len(keys) > 1 else (lambda t, v=keys[0][1 + j][i]: v) for j in (0, 1) for i in range(3)]; L = path(lens) if isinstance(lens, list) else (lambda t: lens); FO = path(focus) if focus else None; rows = []; last = None
    for f in range(0, n + 2):
        p, a = Vector([P[i](f) for i in range(3)]), Vector([P[3 + i](f) for i in range(3)]); D = (a - p).length; w = f / 30; sh = sum(s * math.exp(-(f - g) / k) for g, s, k in jolts if f >= g)
        def h(k): return (math.sin(w * .9 * (1 + .13 * k) + k * 1.7) * .6 + math.sin(w * 2.1 + k * 2.9) * .25) * hand * D + (math.sin(w * 47 + k * 2.1) * .6 + math.sin(w * 71 + k) * .4) * sh * D
        p += Vector((h(1), h(2), h(3))); a += Vector((h(4), h(5), h(6))) * .8; q = (a - p).to_track_quat('-Z', 'Y')
        if last and last.dot(q) < 0: q.negate()
        last = q; rows.append((p, q, L(f), FO(f) if FO else D))
    fr = list(range(0, n + 2))
    for i in range(3): curve(o, 'location', i, fr, [r[0][i] for r in rows])
    for i in range(4): curve(o, 'rotation_quaternion', i, fr, [r[1][i] for r in rows])
    curve(c, 'lens', 0, fr, [r[2] for r in rows])
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop; curve(c, 'dof.focus_distance', 0, fr, [r[3] for r in rows])
    return o


def fresh(n):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.frame_start, sc.frame_end, sc.render.fps = 1, n, 30; return sc


def finish(scale=60, samples=24, exposure=0.0, bloom=.4, threshold=1.0, fog_end=60, tile='4', steps=1, shutter=.5, rays=True):
    sc = bpy.context.scene; r, ev = sc.render, sc.eevee; r.engine = 'BLENDER_EEVEE'; r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, scale; r.use_motion_blur = True; r.motion_blur_shutter = shutter; ev.motion_blur_steps = steps; ev.taa_render_samples = samples; ev.use_raytracing = rays
    ev.volumetric_tile_size = tile; ev.volumetric_samples = 96; ev.volumetric_start, ev.volumetric_end = max(.05, fog_end / 200), fog_end; ev.use_volumetric_shadows = True; sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = exposure
    g = bpy.data.node_groups.new('Lens', 'CompositorNodeTree'); N, L = g.nodes, g.links
    for k in ('INPUT', 'OUTPUT'): g.interface.new_socket('Image', in_out=k, socket_type='NodeSocketColor')
    i, o, b, d = [N.new(k) for k in ('NodeGroupInput', 'NodeGroupOutput', 'CompositorNodeGlare', 'CompositorNodeLensdist')]
    for k, v in (('Type', 'Bloom'), ('Quality', 'High'), ('Threshold', threshold), ('Strength', bloom), ('Size', .6)): b.inputs[k].default_value = v
    d.inputs['Distortion'].default_value = -.01; d.inputs['Dispersion'].default_value = .006; d.inputs['Fit'].default_value = True; L.new(i.outputs[0], b.inputs['Image']); L.new(b.outputs[0], d.inputs['Image']); L.new(d.outputs[0], o.inputs[0]); sc.compositing_node_group = g; r.use_compositing = True


# ---------- simulated smoke and fire ----------
def gas(size, at, res, n, cache, flows, density=2.0, fire=.8, color=(.30, .28, .26), grain=.62, dissolve=70, bake=False, buoy=1.5, haze=0.0):
    """Mantaflow smoke. flows: dicts of at, r, kind (SMOKE, FIRE, BOTH), a, b (frames on), density, fuel, vel, temp, spread."""
    plain = bpy.data.materials.get('plain') or mat('plain', (.1, .1, .1)); dom = box('domain', size, at, plain, 0); mod = dom.modifiers.new('f', 'FLUID'); mod.fluid_type = 'DOMAIN'; d = mod.domain_settings; d.domain_type = 'GAS'; d.resolution_max = res; d.cache_directory = cache; d.cache_frame_start, d.cache_frame_end = 1, n; d.cache_type = 'ALL'; d.use_adaptive_domain = False
    d.alpha = .35; d.beta = buoy; d.vorticity = .35; d.use_dissolve_smoke = True; d.dissolve_speed = dissolve; d.burning_rate = .8; d.flame_vorticity = .7; d.flame_smoke = .9; d.flame_max_temp = 2.2; d.cfl_condition = 4; d.timesteps_max = 4; d.use_noise = False
    for k in flows:
        o = ball('flow', k['r'], plain, k['at'], sub=2, squash=(1, 1, .5)); o.hide_render = True; w = o.modifiers.new('f', 'FLUID'); w.fluid_type = 'FLOW'; s = w.flow_settings; s.flow_type = k.get('kind', 'SMOKE'); s.flow_behavior = 'INFLOW'; s.density = k.get('density', .8); s.temperature = k.get('temp', 1); s.fuel_amount = k.get('fuel', 0); s.use_initial_velocity = True; s.velocity_coord = k.get('vel', (0, 0, 5)); s.velocity_normal = k.get('spread', 2); s.surface_distance = .6
        for f, v in ((1, k['a'] <= 1), (max(2, k['a']), True), (k['b'], False)): s.use_inflow = v; s.keyframe_insert('use_inflow', frame=f)
    m = bpy.data.materials.new('gas'); m.use_nodes = True; q = Nodes(m); q.N.clear(); den, fl = [q('ShaderNodeAttribute', attribute_name=a).outputs['Fac'] for a in ('density', 'flame')]; ns = q('ShaderNodeTexNoise', {'Vector': q('ShaderNodeTexCoord').outputs['Object'], 'Scale': grain, 'Detail': 8, 'Distortion': .6}); er = q.span(ns.outputs[0], .40, .60, .05, 1.7)
    ramp = q('ShaderNodeValToRGB', {0: fl}); e = ramp.color_ramp.elements; e[0].position, e[0].color, e[1].position, e[1].color = .08, (0, 0, 0, 1), 1, (1, .30, .035, 1); e.new(.4).color = (.8, .06, .003, 1)
    p = q('ShaderNodeVolumePrincipled', {'Color': (*color, 1), 'Anisotropy': .45, 'Density': q.calc('ADD', q.calc('MULTIPLY', q.calc('MULTIPLY', den, er), density), haze), 'Emission Color': ramp.outputs[0], 'Emission Strength': q.calc('MULTIPLY', q.calc('MULTIPLY', fl, er), fire)}); q.L.new(p.outputs[0], q('ShaderNodeOutputMaterial').inputs['Volume']); dom.data.materials.clear(); dom.data.materials.append(m)
    if bake: bpy.ops.object.select_all(action='DESELECT'); dom.select_set(True); bpy.context.view_layer.objects.active = dom; bpy.ops.fluid.bake_all()
    return dom
