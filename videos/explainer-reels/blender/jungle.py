"""The Cretaceous set: a miniature forest and river, built for a low camera. Metres, z up, man is 1.82 tall. Nothing here comes from the older films."""
import bpy, math, random
from mathutils import Vector, Matrix, noise
from kit import obj, soft, place, curve, keyval, Nodes, lamp, box, lathe
import puppet as P
U = random.Random(7).uniform
FPS = 24


def curves(idb):
    a = idb.animation_data.action; return [c for l in a.layers for s in l.strips for bag in s.channelbags for c in bag.fcurves]


def step(idb):
    """Hold every key until the next one, like pictures taken one at a time."""
    if idb.animation_data and idb.animation_data.action:
        for c in curves(idb):
            for k in c.keyframe_points: k.interpolation = 'CONSTANT'


# ---------- surfaces ----------
def clay(m, marks=.35, size=.045, dull=.62, rough=.12, dark=1.0, grime=0.0):
    """Turn a model's own colours into a drained, matte, hand-worked surface: thumbprints and tool dents that stay put on the skin when it bends."""
    q = Nodes(m); b = next(n for n in q.N if n.type == 'BSDF_PRINCIPLED'); L = q.L
    def wire(name): return b.inputs[name].links[0].from_socket if b.inputs[name].links else None
    c, r, mt, n0 = [wire(k) for k in ('Base Color', 'Roughness', 'Metallic', 'Normal')]
    if c: L.new(q('ShaderNodeHueSaturation', {'Saturation': dull, 'Value': dark, 'Color': c}).outputs[0], b.inputs['Base Color'])
    if c and grime:  # mud worked into the cloth, heaviest low down
        g = q('ShaderNodeAttribute', attribute_name='rest').outputs['Vector']; n = q('ShaderNodeTexNoise', {'Vector': g, 'Scale': 7, 'Detail': 7, 'Roughness': .7}).outputs[0]; z = q('ShaderNodeSeparateXYZ', {0: g}).outputs[2]
        k = q.calc('MULTIPLY', q.span(q.calc('ADD', n, q.span(z, 0, 1.3, .22, -.02)), .50, .66, 0, 1), grime); L.new(q('ShaderNodeMix', {0: k, 6: b.inputs['Base Color'].links[0].from_socket, 7: (.030, .023, .016, 1)}, data_type='RGBA').outputs[2], b.inputs['Base Color'])
    if r: L.new(q.calc('MINIMUM', q.calc('ADD', r, rough), .95), b.inputs['Roughness'])
    if mt: L.new(q.calc('MULTIPLY', mt, .5), b.inputs['Metallic'])
    off = q('ShaderNodeVectorMath', {0: q('ShaderNodeAttribute', attribute_name='rest').outputs['Vector'], 1: (0, 0, 0)}, operation='ADD'); m['boil'] = off.name; p = off.outputs[0]
    tool = q('ShaderNodeTexNoise', {'Vector': q('ShaderNodeMapping', {0: p, 'Scale': (1, 1, .28), 'Rotation': (.5, .4, 0)}).outputs[0], 'Scale': 5 / size, 'Detail': 3, 'Distortion': .8}).outputs[0]  # fine strokes of a modelling tool
    dent = q('ShaderNodeTexNoise', {'Vector': p, 'Scale': .55 / size, 'Detail': 3}).outputs[0]; hgt = q.calc('ADD', q.calc('MULTIPLY', tool, .30), q.calc('MULTIPLY', dent, .9))
    L.new(q('ShaderNodeBump', {'Height': hgt, 'Strength': marks, 'Distance': size * .25, **({'Normal': n0} if n0 else {})}).outputs[0], b.inputs['Normal']); return m


def boil(mats, frames, amount=.004):
    """Marks in the clay move a hair every time the puppet is touched."""
    for m in mats:
        if 'boil' not in m: continue
        s = m.node_tree.nodes[m['boil']].inputs[1]
        for f in frames: s.default_value = [U(-amount, amount) for _ in range(3)]; s.keyframe_insert('default_value', frame=f)
        step(m.node_tree)


def stuff(name, dark, light, rough=.9, size=.4, bump=.5, moss=None, wet=0.0, vary=0.0):
    """Earth, bark, stone: two tones broken up by noise, optional moss on upward faces, wet = shine in the hollows."""
    m = bpy.data.materials.new(name); m.use_nodes = True; q = Nodes(m); b = q.N['Principled BSDF']; p = q('ShaderNodeTexCoord').outputs['Object']
    def nz(s, det=6): return q('ShaderNodeTexNoise', {'Vector': p, 'Scale': s, 'Detail': det, 'Roughness': .62}).outputs[0]
    big, fine = nz(1 / size), nz(9 / size, 8); both = q.calc('ADD', q.calc('MULTIPLY', big, .6), q.calc('MULTIPLY', fine, .4)); c = q('ShaderNodeMix', {0: q.span(both, .36, .64, 0, 1), 6: (*dark, 1), 7: (*light, 1)}, data_type='RGBA').outputs[2]; r = q.span(fine, .3, .7, rough - .1, rough + .08)
    if vary: c = q('ShaderNodeHueSaturation', {'Value': q.span(q('ShaderNodeObjectInfo').outputs['Random'], 0, 1, 1 - vary, 1 + vary), 'Color': c}).outputs[0]
    if moss:
        up = q('ShaderNodeSeparateXYZ', {0: q('ShaderNodeNewGeometry').outputs['Normal']}).outputs[2]; w = q.calc('MULTIPLY', q.span(up, .35, .85, 0, 1), q.span(nz(.8 / size, 4), .46, .56, 0, 1)); g = q('ShaderNodeMix', {0: fine, 6: (*[x * .35 for x in moss], 1), 7: (*moss, 1)}, data_type='RGBA').outputs[2]
        c = q('ShaderNodeMix', {0: w, 6: c, 7: g}, data_type='RGBA').outputs[2]; r = q.calc('MAXIMUM', r, w)
    if wet: r = q.calc('MAXIMUM', .30, q.calc('SUBTRACT', r, q.calc('MULTIPLY', q.span(big, .40, .56, 1, 0), wet)))
    b.inputs['Specular IOR Level'].default_value = .22 if wet else .4
    q.L.new(c, b.inputs['Base Color']); q.L.new(r, b.inputs['Roughness']); q.L.new(q('ShaderNodeBump', {'Height': both, 'Strength': bump, 'Distance': size * .12}).outputs[0], b.inputs['Normal']); return m


def leaf(name, dark, light, rough=.55):
    """Painted tissue on wire: matt, a little light coming through, each plant slightly different."""
    m = bpy.data.materials.new(name); m.use_nodes = True; q = Nodes(m); b = q.N['Principled BSDF']; out = next(x for x in q.N if x.type == 'OUTPUT_MATERIAL'); n = q('ShaderNodeTexNoise', {'Vector': q('ShaderNodeTexCoord').outputs['Object'], 'Scale': 22, 'Detail': 5}).outputs[0]; rnd = q('ShaderNodeObjectInfo').outputs['Random']
    c = q('ShaderNodeMix', {0: q.span(q.calc('ADD', n, q.calc('MULTIPLY', rnd, .35)), .42, .85, 0, 1), 6: (*dark, 1), 7: (*light, 1)}, data_type='RGBA').outputs[2]; q.L.new(c, b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; q.L.new(q('ShaderNodeBump', {'Height': n, 'Strength': .35, 'Distance': .004}).outputs[0], b.inputs['Normal'])
    q.L.new(q('ShaderNodeMixShader', {0: .18, 1: b.outputs[0], 2: q('ShaderNodeBsdfTranslucent', {0: c}).outputs[0]}).outputs[0], out.inputs[0]); return m


# ---------- plants, stones, twigs ----------
class Set:
    """Shared pieces, made once for each scene."""
    def __init__(s, dry=False):
        s.mud = stuff('mud', (.012, .010, .008), (.055, .046, .036), .72, .5, .9, moss=(.030, .040, .012), wet=0 if dry else .55); s.stone = stuff('stone', (.035, .036, .038), (.16, .155, .145), .7, .10, .5, vary=.35, wet=.25); s.stick = stuff('stick', (.030, .022, .016), (.13, .10, .075), .85, .06, .8, vary=.3)
        s.green = leaf('fern', (.010, .022, .010), (.050, .080, .034)); s.pine = leaf('pine', (.004, .008, .005), (.014, .022, .013), .8); s.mossy = leaf('moss', (.014, .020, .005), (.060, .072, .018), .95)
        s.ferns = [s.fern(k) for k in range(4)]; s.stones = [s.pebble(k) for k in range(6)]; s.tufts = [s.tuft(k) for k in range(3)]; s.twigs = [s.twig(k) for k in range(5)]; s.sprigs = [s.sprig() for _ in range(4)]

    def frond(s, v, f, base, heading, length, rise, pairs=22, width=.20, droop=1.0, wild=.06):
        """One fern leaf: a bent wire with toothed leaflets down both sides."""
        pts = []; p = Vector(base); a = rise; d = Vector((math.cos(heading), math.sin(heading), 0)); side = Vector((-d.y, d.x, 0)); twist = U(-.25, .25)
        for i in range(pairs + 1): pts.append((p.copy(), a)); a -= droop * (1.9 / pairs) * (.35 + i / pairs); p = p + (d * math.cos(a) + Vector((0, 0, math.sin(a)))) * (length / pairs)
        for (q0, _), (q1, _) in zip(pts, pts[1:]):
            r = .0045 * length; k = len(v); up = Vector((0, 0, r * 1.6)); v += [q0 + side * r, q0 - side * r, q0 + up, q1 + side * r, q1 - side * r, q1 + up]; f += [(k, k + 3, k + 5, k + 2), (k + 1, k + 2, k + 5, k + 4), (k, k + 1, k + 4, k + 3)]
        for i, (q0, a0) in enumerate(pts[2:], 2):
            t = i / pairs; w = width * length * math.sin(math.pi * min(1, .12 + t * .93)) ** .75; along = d * math.cos(a0) + Vector((0, 0, math.sin(a0))); nrm = along.cross(side).normalized(); nrm = nrm if nrm.z > 0 else -nrm
            for sg in (1, -1):
                o = (side * sg * math.cos(.38 + twist * sg) + along * math.sin(.42 + .25 * t)).normalized(); o = (o + Vector((U(-wild, wild), U(-wild, wild), U(-wild, wild) - .10))).normalized(); c = o.cross(nrm).normalized(); h = length / pairs * .62; k = len(v)
                for j in range(6):  # pointed, notched, curling down at the tip
                    u = j / 5; ww = h * (1 - u) ** .6 * (1 if j % 2 == 0 else .68); m = q0 + o * w * u - Vector((0, 0, 1)) * w * .30 * u * u; v += [m + c * ww - nrm * h * .25, m + nrm * h * .10, m - c * ww - nrm * h * .25]
                for j in range(5): b = k + j * 3; f += [(b, b + 1, b + 4, b + 3), (b + 1, b + 2, b + 5, b + 4)]

    def keep(s, name, v, f, m):
        """Store a shape for copying, with no copy of its own in the scene."""
        o = obj(name, v, f, m); me = o.data; me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); bpy.data.objects.remove(o); return me

    def fern(s, seed):
        v, f = [], []; n = (7, 9, 6, 8)[seed]
        for i in range(n): s.frond(v, f, (U(-.02, .02), U(-.02, .02), 0), i / n * math.tau + U(-.3, .3), U(.62, 1.0), U(.75, 1.3), 20, U(.17, .23), U(.8, 1.25))
        return s.keep('fern', v, f, s.green)

    def sprig(s):
        """One or two fern leaves pointing along +x."""
        v, f = [], []; s.frond(v, f, (0, 0, 0), 0, 1, .45, 18, .24, .9); s.frond(v, f, (0, 0, 0), U(-.8, .8), .7, .6, 14, .24, 1.1); return s.keep('fern', v, f, s.green)

    def bough(s):
        """Hanging conifer branch for the far trees."""
        v, f = [], []; s.frond(v, f, (0, 0, 0), 0, 1, .25, 16, .34, 1.0, .25)
        for i in (4, 7, 10): s.frond(v, f, (i / 16 * .9, 0, .1), U(-1, 1), .5, 0, 9, .34, 1.2, .25)
        return s.keep('bough', v, f, s.pine)

    def pebble(s, seed):
        import bmesh
        b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=3, radius=1); sq = Vector((U(.7, 1.2), U(.6, 1), U(.4, .7)))
        for x in b.verts: g = noise.noise(x.co * 1.3 + Vector((seed * 9, 0, 0))); x.co = Vector([x.co[i] * sq[i] for i in range(3)]) * (1 + .28 * g)
        me = bpy.data.meshes.new('stone'); b.to_mesh(me); b.free(); me.materials.append(s.stone); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); return me

    def tuft(s, seed):
        """A pinch of moss: hundreds of tiny blades over a low dome."""
        v, f = [], []
        for _ in range(420):
            a, r = U(0, math.tau), math.sqrt(U(0, 1)); p = Vector((math.cos(a) * r, math.sin(a) * r, .30 * (1 - r * r) * U(.7, 1.1))); t = U(0, 3.14); w = Vector((math.cos(t), math.sin(t), 0)) * .030; up = (Vector((p.x * .5, p.y * .5, .8)) + Vector((U(-.5, .5), U(-.5, .5), 0))).normalized() * U(.08, .20); k = len(v); v += [p - w - up * .5, p + w - up * .5, p + up * .6 + w * .4, p + up]; f.append((k, k + 1, k + 2, k + 3))
        k = len(v)
        for j in range(5):
            for i in range(14): a = i / 14 * math.tau; r = j / 4; v.append(Vector((math.cos(a) * r, math.sin(a) * r, .27 * (1 - r * r) - .02)))
        f += [(k + j * 14 + i, k + j * 14 + (i + 1) % 14, k + j * 14 + 14 + (i + 1) % 14, k + j * 14 + 14 + i) for j in range(4) for i in range(14)]; return s.keep('tuft', v, f, s.mossy)

    def twig(s, seed, length=1.0, r=.022):
        v, f, rows = [], [], []; p = Vector((-length / 2, 0, 0)); d = Vector((1, 0, 0)); n = 9
        for i in range(n + 1): rows.append((p.copy(), d.copy(), r * (1 - .55 * i / n) * U(.85, 1.15))); d = (d + Vector((0, U(-.22, .22), U(-.12, .12)))).normalized(); p = p + d * length / n
        s.rod(v, f, rows)
        for i in (3, 6): q, e, rr = rows[i]; e = (e + Vector((0, U(-1, 1), U(.1, .6)))).normalized(); s.rod(v, f, [(q + e * length * .11 * j, e, rr * .6 * (1 - j * .2)) for j in range(4)])
        return s.keep('twig', v, f, s.stick)

    @staticmethod
    def rod(v, f, rows, seg=7):
        k = len(v)
        for p, d, r in rows: q = d.to_track_quat('Z', 'Y'); v += [p + q @ Vector((r * math.cos(i / seg * math.tau), r * math.sin(i / seg * math.tau), 0)) for i in range(seg)]
        f += [(k + j * seg + i, k + j * seg + (i + 1) % seg, k + (j + 1) * seg + (i + 1) % seg, k + (j + 1) * seg + i) for j in range(len(rows) - 1) for i in range(seg)] + [tuple(range(k + seg - 1, k - 1, -1)), tuple(range(k + (len(rows) - 1) * seg, k + len(rows) * seg))]


# ---------- laying out the set ----------
def lumps(x, y): v = Vector((x, y, 0)); return .22 * noise.noise(v * .45) + .08 * noise.noise(v * 1.6 + Vector((5, 2, 0))) + .022 * noise.noise(v * 6) + .010 * noise.noise(v * 17)


def ground(S, height, wide=26, back=-6, front=34, fine=.07, m=None):
    """Sheet of earth whose height is height(x, y), finest near the origin."""
    def axis(lo, hi):
        out, t = [0.0], fine
        while out[-1] < max(-lo, hi): out.append(out[-1] + t); t *= 1.028
        return [-q for q in reversed(out[1:]) if -q >= lo] + [q for q in out if q <= hi]
    X, Y = axis(-wide / 2, wide / 2), axis(back, front); n = len(X); v = [(x, y, height(x, y)) for y in Y for x in X]; f = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(len(Y) - 1) for i in range(n - 1)]; o = obj('ground', v, f, m or S.mud); o.data.polygons.foreach_set('use_smooth', [True] * len(f)); return o


def scatter(shapes, places, size, height, sink=0.0, tilt=.15):
    for x, y in places:
        o = place(shapes[0].name, random.choice(shapes), (x, y, height(x, y) - sink)); k = U(*size); o.scale = (k * U(.85, 1.15), k, k * U(.85, 1.15)); o.rotation_euler = (U(-tilt, tilt), U(-tilt, tilt), U(0, math.tau))


def spots(n, box4, keep):
    """n random places inside (x0, x1, y0, y1) where keep(x, y) allows it."""
    out = []; tries = 0
    while len(out) < n and tries < n * 40:
        tries += 1; x, y = U(box4[0], box4[1]), U(box4[2], box4[3])
        if keep(x, y): out.append((x, y))
    return out


def prop(name, at, turn=0, scale=1.0, tilt=(0, 0), **kw):
    """Copy of a finished set piece. The model itself is loaded once per scene."""
    me = bpy.data.meshes.get('set_' + name)
    if not me:
        _, o = P.load(name); me = o.data; me.name = 'set_' + name; bpy.data.objects.remove(o); [clay(m, **{'size': .12, 'dull': .55, **kw}) for m in me.materials]
    o = place(name, me, at); o.rotation_euler = (math.radians(tilt[0]), math.radians(tilt[1]), math.radians(turn)); o.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale; return o


def forest(S, trees, far=(), height=lambda x, y: 0):
    """trees: (x, y, scale, turn) big trunks. far: (x, y, height) dark conifers behind."""
    for x, y, k, a in trees: prop('trunk', (x, y, height(x, y) - .12 * k), a, (k * .62, k * .62, k), dark=.55)
    b = S.bough() if far else None
    for x, y, h in far:
        z0 = height(x, y); v, f = [], []; S.rod(v, f, [(Vector((x + U(-.1, .1), y, z0 + h * t)), Vector((0, 0, 1)), .028 * h * (1 - .85 * t)) for t in (0, .25, .5, .75, 1)], 9); soft(obj('far', v, f, S.stick))
        for i in range(int(h * 7)): t = U(.16, 1) ** .8; o = place('bough', b, (x, y, z0 + h * t)); k = h * .30 * (1.15 - t) + .25; o.scale = (k, k, k * U(.8, 1.2)); o.rotation_euler = (U(-.3, .3), U(0, .5), U(0, math.tau))


def water(size, at, n, depth=(.010, .016, .014), ripple=.35, rings=()):
    """Poured resin: dark, clear, hard-edged reflections. Ripples jump every second frame. rings: (x, y, first frame, strength)."""
    m = bpy.data.materials.new('water'); m.use_nodes = True; q = Nodes(m); b = q.N['Principled BSDF']; m.surface_render_method = 'BLENDED'
    for k, v in (('Base Color', (*depth, 1)), ('Roughness', .045), ('IOR', 1.33), ('Alpha', .80)): b.inputs[k].default_value = v
    p = q('ShaderNodeNewGeometry').outputs['Position']; mv = q('ShaderNodeVectorMath', {0: p, 1: (0, 0, 0)}, operation='ADD'); s = mv.inputs[1]
    for f in range(1, n + 2, 2): s.default_value = (f * .006, f * .0025, f * .010); s.keyframe_insert('default_value', frame=f)
    h = q.calc('ADD', q('ShaderNodeTexNoise', {'Vector': mv.outputs[0], 'Scale': 2.6, 'Detail': 3, 'Distortion': .6}).outputs[0], q.calc('MULTIPLY', q('ShaderNodeTexNoise', {'Vector': mv.outputs[0], 'Scale': 13, 'Detail': 2}).outputs[0], .22)); h = q.calc('MULTIPLY', h, ripple)
    for x, y, f0, k in rings:
        d = q('ShaderNodeVectorMath', {0: p, 1: (x, y, at[2])}, operation='DISTANCE').outputs['Value']; t = q('ShaderNodeValue').outputs[0]
        for f in range(1, n + 2, 2): t.default_value = (f - f0) / FPS; t.keyframe_insert('default_value', frame=f)
        front = q.calc('SUBTRACT', q.calc('MULTIPLY', t, 1.1), d); env = q.calc('MULTIPLY', q.span(front, 0, .12, 0, 1), q.span(front, .1, .9, 1, 0)); h = q.calc('ADD', h, q.calc('MULTIPLY', q.calc('MULTIPLY', q.calc('SINE', q.calc('MULTIPLY', front, 34)), env), q.calc('MULTIPLY', q.span(t, 0, 2.4, 1, 0), k)))
    step(m.node_tree); q.L.new(q('ShaderNodeBump', {'Height': h, 'Strength': .9, 'Distance': .08}).outputs[0], b.inputs['Normal']); return box('water', (*size, .004), at, m, 0)


def rain(n, box3, at, count=1500, length=.22, slant=(.05, .02), bright=.5, width=.0016, sets=5):
    """Rain as bits of fishing line: a few arrangements swapped every second frame."""
    m = bpy.data.materials.new('rain'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; m.surface_render_method = 'BLENDED'; fr = list(range(1, n + 2, 2))
    for k, v in (('Base Color', (.55, .6, .65, 1)), ('Roughness', .2), ('Alpha', bright)): b.inputs[k].default_value = v
    for j in range(sets):
        v, f = [], []
        for _ in range(count // 2):
            p = Vector([at[i] + U(-.5, .5) * box3[i] for i in range(3)]); e = p + Vector((slant[0], slant[1], -1)) * length * U(.6, 1.3)
            for w in (Vector((width, 0, 0)), Vector((0, width, 0))): k = len(v); v += [p - w * .3, p + w * .3, e + w, e - w]; f.append((k, k + 1, k + 2, k + 3))
        o = obj('rain', v, f, m); o.visible_shadow = False; curve(o, 'hide_render', 0, fr, [int(i % sets != j) for i in range(len(fr))]); step(o)


def bottle(level=.6, r=.040, tall=.25):
    """Clear plastic water bottle packed with gravel. Origin at the middle, standing up."""
    import bmesh
    g = bpy.data.materials.new('plastic'); g.use_nodes = True; g.surface_render_method = 'BLENDED'; b = g.node_tree.nodes['Principled BSDF']
    for k, v in (('Base Color', (.20, .23, .23, 1)), ('Roughness', .10), ('Alpha', .17), ('Specular IOR Level', 1)): b.inputs[k].default_value = v
    h = tall / 2; o = lathe('bottle', [(0, -h), (r * .9, -h), (r, -h + .008), (r, -.03), (r * .94, -.026), (r * .94, -.016), (r, -.012), (r, h * .42), (r * .8, h * .62), (.014, h * .82), (.013, h), (.016, h), (.016, h * .86)], g, seg=36); R = random.Random(3); me = bpy.data.meshes.new('gravel'); bm = bmesh.new()
    for _ in range(int(230 * level)): a, q = R.uniform(0, math.tau), (r - .008) * math.sqrt(R.uniform(0, 1)); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=R.uniform(.004, .0078), matrix=Matrix.Translation((math.cos(a) * q, math.sin(a) * q, -h + .007 + R.uniform(0, 1) * tall * .72 * level)) @ Matrix.Diagonal((1, R.uniform(.6, 1), R.uniform(.5, .9), 1)))
    bm.to_mesh(me); bm.free(); me.materials.append(stuff('gravel', (.03, .03, .03), (.15, .14, .13), .6, .02, .4)); place('gravel', me, parent=o); return o


# ---------- light and camera ----------
def lens(at, to, mm=35, fstop=None, focus=None):
    """Camera bolted to the set."""
    c = bpy.data.cameras.new('cam'); c.sensor_fit = 'VERTICAL'; c.sensor_height = 36; c.lens = mm; c.clip_start, c.clip_end = .02, 300; o = bpy.data.objects.new('cam', c); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o; o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = focus or (Vector(to) - Vector(at)).length
    return o


def dome(low, high, strength=1.0, cloud=.5, flash=None):
    """Painted cloud backdrop. flash: (direction, colour) lights the clouds from inside around one spot. Returns the strength input, and the flash input when there is one."""
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; q = Nodes(w); d = q('ShaderNodeTexCoord').outputs['Generated']; z = q('ShaderNodeSeparateXYZ', {0: d}).outputs[2]; n = q('ShaderNodeTexNoise', {'Vector': q('ShaderNodeMapping', {0: d, 'Scale': (1.2, 1.2, 3.6)}).outputs[0], 'Scale': 2.1, 'Detail': 5, 'Distortion': .4}).outputs[0]
    c = q('ShaderNodeMix', {0: q.span(z, -.05, .55, 0, 1), 6: (*low, 1), 7: (*high, 1)}, data_type='RGBA').outputs[2]; c = q('ShaderNodeVectorMath', {0: c, 'Scale': q.span(n, .35, .68, 1 - cloud, 1 + cloud)}, operation='SCALE').outputs[0]; b = w.node_tree.nodes['Background']; b.inputs[1].default_value = strength; hit = None
    if flash:
        near = q('ShaderNodeVectorMath', {0: q('ShaderNodeVectorMath', {0: d}, operation='NORMALIZE').outputs[0], 1: Vector(flash[0]).normalized()}, operation='DOT_PRODUCT').outputs['Value']; k = q.calc('MULTIPLY', q.calc('POWER', q.span(near, .90, 1, 0, 1), 2.6), q.span(n, .38, .64, .06, 1)); k = q('ShaderNodeMath', {0: k, 1: 1}, operation='MULTIPLY'); hit = k.inputs[1]
        c = q('ShaderNodeVectorMath', {0: c, 1: q('ShaderNodeVectorMath', {0: flash[1], 'Scale': k.outputs[0]}, operation='SCALE').outputs[0]}, operation='ADD').outputs[0]
    q.L.new(c, b.inputs[0]); return (b.inputs[1], hit) if flash else b.inputs[1]


def wrap(scale=100, samples=32, exposure=0.0, engine='EEVEE'):
    """Render settings: no bloom, no lens tricks, no motion blur (each picture is a still of a puppet)."""
    sc = bpy.context.scene; r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, scale; r.fps = FPS; r.use_motion_blur = False; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = exposure
    if engine == 'CYCLES':
        r.engine = 'CYCLES'; c = sc.cycles; c.samples = samples; c.use_denoising = True; c.max_bounces = 5; c.transparent_max_bounces = 12; pr = bpy.context.preferences.addons['cycles'].preferences
        try: pr.compute_device_type = 'ONEAPI'; pr.get_devices(); gpu = [d for d in pr.devices if d.type == 'ONEAPI']; [setattr(d, 'use', True) for d in gpu]; c.device = 'GPU' if gpu else 'CPU'
        except Exception: c.device = 'CPU'
        return c.device
    r.engine = 'BLENDER_EEVEE'; e = sc.eevee; e.taa_render_samples = samples; e.use_raytracing = True; e.ray_tracing_options.resolution_scale = '2'; e.use_fast_gi = True; e.fast_gi_method = 'GLOBAL_ILLUMINATION'; e.shadow_ray_count = 2; e.shadow_step_count = 6; return 'EEVEE'


def nest(S, at, turn=0, r=.95, tall=1.45, vines=80, leaves=130):
    """The bush he hides in: a hollow of bent stems with ferns tied over it, open to the front (-y)."""
    v, f = [], []; Q = Matrix.Translation(at) @ Matrix.Rotation(math.radians(turn), 4, 'Z'); tops = []
    for i in range(vines):  # hoops from the floor, over the top, to the floor
        y = U(-.12, .95) * r; k = math.sqrt(max(.1, 1 - (max(0, y) / r * .75) ** 2)); w, hgt = r * k * U(.9, 1.1), tall * k * U(.86, 1.06); lean = U(-.25, .25); s0, s1 = (0, U(.45, 1)) if i % 3 else (0, 1); s0, s1 = (1 - s1, 1) if i % 2 else (s0, s1); n = 14; seed = U(0, 50); rad = U(.004, .011); rows = []
        for j in range(n + 1): t = (s0 + (s1 - s0) * j / n) * math.pi; p = Vector((-math.cos(t) * w, y + lean * math.sin(t) * .5, math.sin(t) ** .8 * hgt - .03)); rows.append(p + Vector(noise.noise_vector(Vector((seed, j * .45, i)))) * .09)
        S.rod(v, f, [(p, (rows[min(j + 1, n)] - rows[max(j - 1, 0)]).normalized(), rad * (1 - .5 * abs(j / n - .5))) for j, p in enumerate(rows)], 6); tops += [rows[j] for j in (3, 6, 9, 11)]
    soft(obj('nest', v, f, S.stick)).matrix_world = Q
    for p in random.sample(tops, leaves):
        o = place('fern', random.choice(S.sprigs), (0, 0, 0)); out = (Vector((p.x * 1.1, (p.y - .3) * .6 - U(0, .5), .45)) + Vector((U(-.4, .4), U(-.4, .4), U(-.3, .3)))).normalized(); k = U(.34, .62); o.matrix_world = Q @ Matrix.Translation(p) @ (Vector((1, 0, 0)).rotation_difference(out)).to_matrix().to_4x4() @ Matrix.Rotation(U(-.6, .6), 4, 'X') @ Matrix.Scale(k, 4)


def bolt(a, b, m, seed=1, width=.10, forks=4):
    """A lightning stroke from a to b, with forks."""
    R = random.Random(seed); v, f = [], []; a, b = Vector(a), Vector(b)
    def run(a, b, w, n, j):
        pts = [a.lerp(b, i / n) + Vector((R.uniform(-1, 1), 0, R.uniform(-.5, .5))) * (j if 0 < i < n else 0) for i in range(n + 1)]; Set.rod(v, f, [(p, (pts[min(i + 1, n)] - pts[max(i - 1, 0)]).normalized(), w * (1 - .7 * i / n)) for i, p in enumerate(pts)], 5); return pts
    pts = run(a, b, width, 16, (b - a).length * .045)
    for _ in range(forks): p = pts[R.randrange(3, 12)]; run(p, p + Vector((R.uniform(-.35, .35), 0, -R.uniform(.12, .35))) * (b - a).length, width * .4, 7, (b - a).length * .02)
    o = obj('bolt', v, f, m); o.visible_shadow = False; return o
