"""Bronze Age kit for the Trojan Horse film: the horse, armed men, ships, sea, walls, city, fire, skies. Metres, z up, the horse faces +y.
Men move on the football film's skeleton and poses. Helmets or distance hide every face."""
from gridiron import *
from snow import ground, ridge, flakes, rough
import room


# ---------- surfaces ----------
def wood(name, color, grain=26, rough_=.62, wet=0.0):
    """Planks: each one a little lighter or darker, grain along its length."""
    m = bpy.data.materials.new(name); m.use_nodes = True; q = Nodes(m); b = q.N['Principled BSDF']; uv = q('ShaderNodeUVMap').outputs[0]; tone = q('ShaderNodeAttribute', attribute_name='tone').outputs['Fac']
    def ns(s, d): return q('ShaderNodeTexNoise', {'Vector': q('ShaderNodeMapping', {0: uv, 'Scale': s}).outputs[0], 'Scale': 1, 'Detail': d, 'Distortion': .4}).outputs[0]
    g, big = ns((1.1, grain, 1), 6), ns((.9, 2.5, 1), 3); k = q.calc('MULTIPLY', q.calc('MULTIPLY', q.span(g, .3, .7, .45, 1.25), q.span(big, .3, .7, .7, 1.15)), q.span(tone, 0, 1, .62, 1.30))
    q.L.new(q('ShaderNodeVectorMath', {0: color, 'Scale': k}, operation='SCALE').outputs[0], b.inputs['Base Color']); q.L.new(q.span(g, .3, .7, rough_ + .15 - wet, rough_ - .1 - wet), b.inputs['Roughness']); q.L.new(q('ShaderNodeBump', {'Height': g, 'Strength': .55, 'Distance': .02}).outputs[0], b.inputs['Normal']); return m


def kitmats():
    return {'wood': wood('horsewood', (.235, .118, .048)), 'old': wood('oldwood', (.13, .085, .05)), 'dark': mat('dark', (.004, .003, .003), .9), 'bronze': mat('bronze', (.46, .255, .085), .34, .9, bump=.35, size=.10, dirt=.45), 'gold': mat('gold', (.72, .44, .12), .25, .95, bump=.15, size=.1, dirt=.2), 'iron': mat('iron', (.10, .08, .06), .5, .7, bump=.4, size=.1, dirt=.3), 'rope': mat('rope', (.30, .22, .12), .9, bump=.8, size=.05, dirt=.3),
            'leather': mat('leather2', (.075, .038, .018), .65, bump=.5, size=.08, dirt=.3), 'skin': mat('skinA', (.36, .185, .105), .55), 'hair': mat('hairA', (.018, .012, .008), .7, bump=.8, size=.03), 'red': mat('red', (.30, .018, .012), .8, bump=.5, size=.12, dirt=.25), 'cream': mat('cream', (.50, .42, .29), .85, bump=.5, size=.12, dirt=.25), 'blue': mat('bluecloth', (.03, .07, .17), .85, bump=.5, size=.12, dirt=.25), 'ochre': mat('ochre', (.38, .20, .045), .85, bump=.5, size=.12, dirt=.25),
            'stone': mat('stone', (.29, .25, .19), .9, bump=.9, size=1.1, dirt=.45), 'brick': mat('mudbrick', (.33, .23, .145), .95, bump=.9, size=.7, dirt=.35), 'plaster': mat('plaster', (.46, .37, .26), .9, bump=.6, size=1.6, dirt=.4, streak=.3), 'dust': mat('dust', (.30, .215, .13), .95, bump=.9, size=1.0, dirt=.35), 'sand': mat('sand', (.40, .30, .19), .95, bump=.9, size=.7, dirt=.25), 'pitch': mat('pitch', (.018, .014, .012), .45, bump=.5, size=.3, dirt=.3), 'grass': mat('drygrass', (.14, .12, .05), .95, bump=1, size=.8, dirt=.5)}


def planked(name, spine, radii, count, m, gap=.07, thick=.05, seed=1, joint=1.6, parent=None, rows=34, keep=None):
    """A wooden shell built the way a shipwright would: long planks bent round a spine. radii = (sideways, across). keep(angle, share) can leave planks out."""
    rnd = random.Random(seed); P = [Vector(p) for p in spine]; L = [0]
    for a, b in zip(P, P[1:]): L.append(L[-1] + (b - a).length)
    C = [path([(l, p[i]) for l, p in zip(L, P)]) for i in range(3)]; W = [path([(l, r[i]) for l, r in zip(L, radii)]) for i in (0, 1)]; T = L[-1]; v, f, uv, tone = [], [], [], []
    def ring(s):
        c = Vector([q(s) for q in C]); d = (Vector([q(min(T, s + .02)) for q in C]) - Vector([q(max(0, s - .02)) for q in C])).normalized(); return c, d
    for k in range(count):
        a0, a1 = (k + gap / 2) / count * math.tau, (k + 1 - gap / 2) / count * math.tau; s0 = 0; cuts = [0]
        while cuts[-1] < T: cuts.append(cuts[-1] + joint * rnd.uniform(.7, 1.6) * (1 if len(cuts) > 1 else rnd.uniform(.4, 1)))
        for s0, s1 in zip(cuts, cuts[1:]):
            s1 = min(s1, T) - .012; lift = rnd.uniform(-.010, .016); t = rnd.random(); n = max(2, int((s1 - s0) / T * rows)); off = rnd.uniform(0, 9)
            if s1 - s0 < .05 or keep and not keep((a0 + a1) / 2, (s0 + s1) / 2 / T): continue
            b = len(v)
            for i in range(n + 1):
                s = s0 + (s1 - s0) * i / n; c, d = ring(s); side = (Vector((1, 0, 0)) - d * d.x).normalized(); up = side.cross(d)
                for j in range(4): a = mix(a0, a1, j / 3); v.append(tuple(c + side * math.cos(a) * (W[0](s) + lift) + up * math.sin(a) * (W[1](s) + lift))); uv.append((s + off, j / 3 * .22 + k * .7)); tone.append(t)
            f += [(b + i * 4 + j, b + i * 4 + j + 1, b + i * 4 + j + 5, b + i * 4 + j + 4) for i in range(n) for j in range(3)]
    o = obj(name, v, f, m, parent=parent); wooduv(o.data, uv, tone); o.data.polygons.foreach_set('use_smooth', [True] * len(f)); w = o.modifiers.new('s', 'SOLIDIFY'); w.thickness = thick; w.offset = 0; return o


def wooduv(me, uv, tone):
    l = me.uv_layers.new(name='UVMap').data; a = me.attributes.new('tone', 'FLOAT', 'POINT').data; a.foreach_set('value', tone)
    for p in me.loops: l[p.index].uv = uv[p.vertex_index]


def beams(name, items, m, seed=2, parent=None, at=(0, 0, 0)):
    """Squared timbers between two points: (from, to, width, depth)."""
    rnd = random.Random(seed); v, f, uv, tone = [], [], [], []
    for a, b, w, h in items:
        a, b = Vector(a), Vector(b); q = (b - a).to_track_quat('Y', 'Z'); L = (b - a).length; t, off = rnd.random(), rnd.uniform(0, 9); c = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        for i in range(4):
            j = (i + 1) % 4; k = len(v)
            for (x, z), vv in ((c[i], 0), (c[j], .2)):
                for y in (0, L): v.append(tuple(a + q @ Vector((x * w / 2, y, z * h / 2)))); uv.append((y + off, vv + i)); tone.append(t)
            f.append((k, k + 2, k + 3, k + 1))
        for y in (0, L):
            k = len(v); v += [tuple(a + q @ Vector((x * w / 2, y, z * h / 2))) for x, z in c]; uv += [(off + x * .05, z * .1) for x, z in c]; tone += [t * .6] * 4; f.append((k, k + 1, k + 2, k + 3) if y else (k + 3, k + 2, k + 1, k))
    o = obj(name, v, f, m, at, parent); wooduv(o.data, uv, tone); return o


# ---------- the horse ----------
BARREL = ([(0, -2.95, 4.75), (0, -2.45, 4.78), (0, -1.2, 4.62), (0, .4, 4.52), (0, 1.8, 4.75), (0, 2.65, 5.0)], [(.30, .34), (1.05, 1.15), (1.36, 1.40), (1.32, 1.38), (1.20, 1.34), (.55, .7)])
NECK = ([(0, 1.65, 5.0), (0, 2.6, 6.3), (0, 3.25, 7.5), (0, 3.65, 8.35)], [(.95, 1.28), (.68, 1.02), (.50, .78), (.42, .58)]); HEAD = ([(0, 3.15, 8.62), (0, 3.75, 8.5), (0, 4.55, 7.95), (0, 5.2, 7.35), (0, 5.42, 7.12)], [(.26, .30), (.50, .56), (.42, .46), (.31, .34), (.20, .22)])
def LEG(s, front): return ([(s * .78, 1.75, 4.6), (s * .86, 1.85, 3.2), (s * .86, 1.72, 2.2), (s * .86, 1.85, 1.35)], [(.50, .66), (.34, .42), (.25, .28), (.29, .33)]) if front else ([(s * .78, -1.95, 4.7), (s * .88, -1.80, 3.3), (s * .88, -2.28, 2.2), (s * .88, -2.1, 1.35)], [(.52, .72), (.36, .46), (.25, .28), (.29, .33)])
HATCH = (0, -.2, 3.10)


def horse(M, at=(0, 0, 0), turn=0, shell=True, core=True, garland=False, keep=None):
    """Returns (root, wheels, door). Wheels turn about x; the door in the belly swings about x."""
    root = place('horse', None, at); root.rotation_euler.z = R(turn); W = M['wood']
    if shell:
        for i, (nm, (sp, ra), c) in enumerate((('barrel', BARREL, 26), ('neck', NECK, 18), ('head', HEAD, 14))):
            planked(nm, sp, ra, c, W, seed=i + 3, parent=root, keep=keep)
            if core: planked(nm + 'core', sp, [(a * .93, b * .93) for a, b in ra], 20, M['dark'], gap=0, joint=99, thick=.01, parent=root)
        for s in (-1, 1):
            for fr in (0, 1):
                sp, ra = LEG(s, fr); planked('leg', sp, ra, 11, W, seed=7 + s + 2 * fr, parent=root, keep=keep); planked('legcore', sp, [(a * .9, b * .9) for a, b in ra], 10, M['dark'], gap=0, joint=99, thick=.01, parent=root); e = Vector(sp[-1]); tubes('hoof', [(e + Vector((0, .05, -.26)), e + Vector((0, 0, .04)), .40)], M['bronze'], 18, parent=root, bevel=.03)
        for y, rx, rz, z in ((-2.0, 1.28, 1.33, 4.72), (-.95, 1.40, 1.44, 4.60), (.75, 1.35, 1.41, 4.56), (1.9, 1.20, 1.36, 4.78)): hose('band', [(rx * math.cos(a), y, z + rz * math.sin(a)) for a in [i / 14 * math.tau for i in range(14)]], .045, M['bronze'], closed=True, parent=root)
        mane = []
        for i in range(17): u = i / 16; c = Vector((0, mix(1.35, 3.1, u) - .25 * math.sin(u * 3.1), mix(6.1, 9.05, u))); d = Vector((0, -.82, .58 - .3 * u)); mane += [(c + Vector((s * .07, 0, 0)), c + Vector((s * .13, 0, 0)) + d * (.62 + .10 * math.sin(i * 2.3)), .13, .20) for s in (-1, 1)]
        beams('mane', mane, M['old'], parent=root)
        for s in (-1, 1): ball('ear', 1, M['old'], (s * .27, 3.35, 9.12), root, squash=(.10, .09, .30)).rotation_euler = (R(-12), R(s * 10), 0); lathe('eyering', [(.10, 0), (.17, .02), (.19, .06), (.15, .07)], M['gold'], (s * .455, 4.0, 8.48), 'X', 24, root).rotation_euler.z = 0 if s > 0 else math.pi; ball('eye', .13, M['eye'] if 'eye' in M else mat('eye', (.01, .008, .006), .05), (s * .44, 4.0, 8.48), root); ball('nostril', .06, M['dark'], (s * .20, 5.32, 7.28), root)
        for i in range(9): x = (i - 4) * .045; hose('tail', [(x, -2.85, 5.1), (x * 2, -3.35, 4.7), (x * 3.4, -3.5 - .05 * (i % 3), 3.6), (x * 3, -3.35, 2.5 + .12 * (i % 4))], .05, M['rope'], parent=root)
        hose('bridle', [(.46 * math.cos(a), 4.72 + .30 * math.sin(a), 7.82 + .42 * math.sin(a)) for a in [i / 12 * math.tau for i in range(12)]], .035, M['gold'], closed=True, parent=root)
    plat = [((x * .29 - 1.3, -3.2, 1.02), (x * .29 - 1.3, 3.2, 1.02), .27, .16) for x in range(10)] + [((-1.55, y, .82), (1.55, y, .82), .30, .26) for y in (-2.7, -2.1, 0, 2.1, 2.7)]; beams('platform', plat, M['old'], parent=root); wheels = []
    for s in (-1, 1):
        for y in (-2.1, 2.1):
            w = place('wheel', None, (s * 1.68, y, .64), root); lathe('tyre', [(.0, -.11), (.64, -.11), (.64, .11), (0, .11)], M['old'], axis='X', seg=36, parent=w); lathe('rim', [(.60, -.125), (.655, -.125), (.655, .125), (.60, .125)], M['bronze'], axis='X', seg=36, parent=w); lathe('hub', [(0, -.2), (.15, -.2), (.15, .2), (0, .2)], M['bronze'], axis='X', seg=18, parent=w); tubes('spoke', [((.12 * s, 0, 0), (.12 * s, .58 * math.cos(a), .58 * math.sin(a)), .035) for a in [i * math.tau / 6 for i in range(6)]], M['iron'], 8, parent=w); wheels.append(w)
    hole = box('hole', (.98, 1.28, .5), (0, -.2, 3.36), M['dark'], 0, root); door = place('door', None, (0, -.86, 3.08), root); beams('doorplanks', [((x * .19 - .38, 0, 0), (x * .19 - .38, 1.30, 0), .18, .06) for x in range(5)] + [((-.46, y, .05), (.46, y, .05), .12, .05) for y in (.2, 1.08)], W, parent=door, seed=5)
    if garland:
        rnd = random.Random(4); petals = [(mat('pet%d' % i, c, .7), []) for i, c in enumerate(((.55, .03, .03), (.65, .5, .35), (.6, .28, .03)))]; leaf = []
        for i in range(330): a = i / 330 * math.tau; c = Vector((.92 * math.cos(a), 2.55 + .9 * math.sin(a) * .75, 6.0 - 1.25 * math.sin(a) * .62 - .55 * (1 - abs(math.cos(a))))) + Vector([rnd.gauss(0, .07) for _ in range(3)]); (petals[i % 3][1] if i % 2 else leaf).append(c)
        for m, ps in petals + [(mat('leaf', (.05, .10, .02), .7), leaf)]: boxes('flower', [(c, (rnd.uniform(.09, .16),) * 3) for c in ps], m, .03).parent = root
    return root, wheels, door


# ---------- people ----------
def man(kind, M, cloth='red', weapon=None, shield=True, crest='red'):
    """One figure on the shared skeleton. kind: 'greek' armoured, 'trojan' tunic, 'robe' long dress. Returns a skinned mesh object waiting for a rig."""
    long = kind == 'robe'; arm = kind == 'greek'; P = [((-.06, 0, .98), (.06, 0, .98), .128, .128, 'hips'), ((0, 0, 1.06), (0, 0, 1.22), .142, .15, 'hips'), ((-.08, .01, 1.32), (.08, .01, 1.32), .138, .138, 'chest'), ((-.16, 0, 1.43), (.16, 0, 1.43), .078, .078, 'chest'), ((0, 0, 1.46), (0, 0, 1.56), .065, .056, 'chest')]
    if arm: P += [((s * .20, 0, 1.455), (s * .25, 0, 1.42), .088, .078, 'chest') for s in (-1, 1)]
    hem = .24 if long else .64; P += [((s * .06, 0, 1.0), (s * .105, 0, hem + .16), .135, .165 if long else .150, 'thigh' + q) for q, s in (('L', -1), ('R', 1))] + [((0, 0, 1.0), (0, 0, hem + .18), .15, .16, 'hips')]
    for q, s in (('L', -1), ('R', 1)):
        (sh, el, _), (_, wr, _), (hp, kn, _), (_, an, _) = [BONES[k + q] for k in ('arm', 'fore', 'thigh', 'shin')]; w = Vector(wr)
        A = [(sh, el, .070, .050, 'arm' + q), (el, wr, .050, .035, 'fore' + q), (wr, tuple(w + Vector((0, .012, -.085))), .036, .043, 'fore' + q)]; P += [(out_(q, a), out_(q, e), ra, re, d) for a, e, ra, re, d in A]
        P += [(hp, kn, .092, .064, 'thigh' + q), ((s * .12, .01, .48), (s * .12, -.03, .32), .058, .062, 'shin' + q), ((s * .12, -.03, .32), an, .060, .040, 'shin' + q), ((s * .12, -.045, .05), (s * .125, .15, .042), .044, .038, 'shin' + q), ((s * .12, -.02, .10), (s * .12, .02, .07), .046, .046, 'shin' + q)]
    o = room.body('body', P, .0135, M0(), 4); mats = [M['bronze'] if arm else M[cloth], M[cloth], M['skin'], M['bronze'], M['leather']]
    for p in o.data.polygons:
        c = p.center; h = back_('L' if c.x < 0 else 'R', c); limb = abs(c.x) > .235 and h.z < 1.38 and c.z > .7
        p.material_index = ((2 if h.z < (1.36 if arm else 1.22) else 0) if not (arm and h.z < 1.06 and h.z > .93) else 3) if limb else 2 if c.z > 1.50 else 0 if c.z > 1.03 else 4 if c.z > .985 else 1 if c.z > hem else 2 if c.z > .50 else (3 if arm else 2) if c.z > .12 else 4
    ids = [p.material_index for p in o.data.polygons]; o.data.materials.clear(); [o.data.materials.append(m) for m in mats]; o.data.polygons.foreach_set('material_index', ids); parts = []
    def add(x, bone): x.vertex_groups.clear(); x.vertex_groups.new(name=bone).add(range(len(x.data.vertices)), 1, 'REPLACE'); x.data.polygons.foreach_set('use_smooth', [True] * len(x.data.polygons)); parts.append(x)
    if arm:
        b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=5, radius=1); bmesh.ops.delete(b, geom=[f for f in b.faces for c in [f.calc_center_median()] if c.z < -.86 or (c.y > .35 and -.80 < c.z < .10 and .10 < abs(c.x) < .50 - .34 * max(0, -.2 - c.z)) or (c.y > .3 and c.z < -.28 and abs(c.x) < .14)], context='FACES')
        for v in b.verts: v.co = Vector((v.co.x * .118, v.co.y * .145 + .015 + .02 * max(0, -v.co.z), v.co.z * .155 + 1.695))
        me = bpy.data.meshes.new('helm'); b.to_mesh(me); b.free(); me.materials.append(M['bronze']); h = place('helm', me); w = h.modifiers.new('s', 'SOLIDIFY'); w.thickness = .008; bpy.context.view_layer.objects.active = h; h.select_set(True); bpy.ops.object.modifier_apply(modifier='s'); add(h, 'head'); d = ball('inside', 1, M['dark'], (0, 0, 0), sub=3); d.data.transform(Matrix.Translation((0, .012, 1.69)) @ Matrix.Diagonal((.104, .128, .135, 1))); add(d, 'head')
        rnd = random.Random(3); v, f = [], []
        for i in range(70):
            a = R(62 - i * 3.0); k = len(v); r0, r1 = .150, .255 + .030 * math.sin(i * .045) + rnd.uniform(-.008, .008); w = R(1.45)
            v += [(x, .015 + r * math.sin(a + e), 1.695 + r * 1.02 * math.cos(a + e)) for x in (-.020, .020) for e in (-w, w) for r in (r0, r1)]; f += [tuple(k + q for q in z) for z in CUBE]
        add(obj('crest', v, f, M[crest]), 'head')
    else:
        sk = room.body('head', [((0, -.005, 1.705), (0, .03, 1.70), .096, .09, 'head'), ((0, .05, 1.655), (0, .065, 1.625), .068, .05, 'head'), ((0, .078, 1.64), (0, .060, 1.60), .050, .040, 'head')], .008, M0(), 3); sk.data.materials.clear(); [sk.data.materials.append(m) for m in (M['skin'], M['hair'])]
        for p in sk.data.polygons: c = p.center; p.material_index = int(c.z > 1.63 + .85 * max(0, c.y + .03) or (c.z < 1.632 and c.y > .05 and not long))
        add(sk, 'head')
        for s in (-1, 1): add(ball('white', 1, M['cream'], (0, 0, 0), sub=2), 'head'); add(ball('iris', 1, M['dark'], (0, 0, 0), sub=2), 'head'); add(ball('brow', 1, M['hair'], (0, 0, 0), sub=2), 'head'); [x.data.transform(Matrix.Translation(c) @ Matrix.Diagonal((*z, 1))) for x, c, z in zip(parts[-3:], ((s * .034, .108, 1.700), (s * .034, .1155, 1.700), (s * .036, .113, 1.722)), ((.0150, .008, .0080), (.0068, .0050, .0068), (.021, .007, .0045)))]
        add(ball('nose', 1, M['skin'], (0, 0, 0), sub=2), 'head'); parts[-1].data.transform(Matrix.Translation((0, .122, 1.678)) @ Matrix.Diagonal((.011, .016, .022, 1)))
    if shield and arm:
        s = lathe('shield', [(0, .105), (.09, .10), (.10, .085), (.30, .060), (.315, .066), (.40, .030), (.43, .012), (.43, -.01), (.0, .02)], M['bronze'], seg=40, axis='X'); s.data.materials.append(M[crest]); s.data.materials.append(M['cream'])
        for p in s.data.polygons: r = math.hypot(p.center.y, p.center.z); p.material_index = 1 if .10 < r < .30 and int((math.atan2(p.center.z, p.center.y) / math.tau + 1) * 8) % 2 else 2 if .10 < r < .30 else 0
        s.data.transform(Matrix.Translation((-.345, .03, .99)) @ Matrix.Rotation(math.pi, 4, 'Z'))
        for v in s.data.vertices: v.co = out_('L', v.co)
        add(s, 'foreL')
    if weapon:
        x, z = .297, .795; back, front = {'spear': (-.95, 1.35), 'sword': (-.08, .10), 'torch': (-.25, .42), 'hammer': (-.12, .34)}[weapon]; t = tubes('haft', [((x, back, z), (x, front, z), .016 if weapon != 'sword' else .018)], M['old'] if weapon != 'sword' else M['leather'], 10)
        ex = {'spear': lambda: lathe('tip', [(.0, .30), (.030, .10), (.022, .0), (.016, -.05)], M['bronze'], (0, 0, 0), 'Y', 8), 'sword': lambda: boxes('blade', [((0, .30, 0), (.012, .58, .050)), ((0, .0, 0), (.03, .03, .16))], M['bronze'], .004), 'torch': lambda: lathe('wrap', [(.03, -.08), (.045, -.05), (.05, .05), (.03, .08)], M['leather'], (0, 0, 0), 'Y', 12), 'hammer': lambda: boxes('mallet', [((0, 0, 0), (.10, .09, .20))], M['old'], .01)}[weapon]()
        ex.data.transform(Matrix.Translation((x, front, z)))
        for q in (t, ex):
            for v in q.data.vertices: v.co = out_('R', v.co)
            add(q, 'foreR')
    parts = [o] + parts
    for p in parts:
        for mod in list(p.modifiers): p.modifiers.remove(mod)
    o = join(parts); o.name = kind; return o


def rigged(src, name):
    """A copy of a figure on its own skeleton."""
    o = src.copy(); bpy.context.collection.objects.link(o); o.hide_render = False; arm = bpy.data.armatures.new(name); rig = bpy.data.objects.new(name, arm); bpy.context.collection.objects.link(rig); bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
    for b, (h, t, p) in BONES.items(): e = arm.edit_bones.new(b); e.head, e.tail = (out_(b[-1], h), out_(b[-1], t)) if b[:3] in ('arm', 'for') else (h, t); e.parent = arm.edit_bones[p] if p else None
    bpy.ops.object.mode_set(mode='OBJECT'); o.parent = rig; w = o.modifiers.new('a', 'ARMATURE'); w.object = rig; w.use_deform_preserve_volume = True; return rig


POSE.update({
    'crouch': {**legs(96, 112, 88, 104), 'hips': (-16, 0, 0), 'chest': (-10, 0, 0), 'head': (16, 0, 0), 'armL': (44, 14, 0), 'foreL': (62, -20, 0), 'armR': (26, -6, 0), 'foreR': (70, 0, 0)}, 'guard': {**legs(4, 6, -6, 6), 'armL': (18, 8, 0), 'foreL': (40, 0, 0), 'armR': (12, -10, 0), 'foreR': (78, 0, 0)},
    'charge': {**legs(44, 40, -30, 34), 'hips': (-18, 0, 0), 'head': (14, 0, 0), 'armL': (52, 10, 0), 'foreL': (48, -20, 0), 'armR': (30, -70, 0), 'foreR': (20, 0, 0)}, 'sit': {**legs(86, 88, 82, 86), 'hips': (-10, 0, 0), 'head': (-14, 0, 0), 'armL': (40, 8, 0), 'armR': (40, -8, 0), 'foreL': (30, 0, 0), 'foreR': (30, 0, 0)},
    'asleep': {**legs(20, 46, 8, 22), 'head': (-12, 0, 24), 'armL': (-4, 62, 0), 'armR': (2, -24, 0), 'foreL': (12, 30, 0), 'foreR': (10, -12, 0), 'fly': (88, .16)}, 'heave': {**legs(18, 16, -22, 30), 'hips': (-4, 0, -30), 'chest': (4, 0, -24), 'head': (0, 0, 50), 'armL': (80, 10, 0), 'foreL': (10, 0, 0), 'armR': (30, -86, 0), 'foreR': (96, -40, 0)}, 'sent': {**legs(40, 34, -32, 24), 'hips': (-24, 0, 26), 'chest': (-12, 0, 20), 'head': (20, 0, -30), 'armL': (-20, 20, 0), 'foreL': (30, 0, 0), 'armR': (70, 10, 0), 'foreR': (16, 0, 0)}})


# arm angles that close both fists on a rope at the man's right (1) or left (-1)
HAUL = {1: {'armR': (5.6, 22, 0), 'foreR': (95, -9, 0), 'armL': (119, 89, 0), 'foreL': (15, -7, 0)}, -1: {'armL': (5.6, -22, 0), 'foreL': (95, 9, 0), 'armR': (119, -89, 0), 'foreR': (15, 7, 0)}}


class Man(Player):
    """A Player in metres, with a few more ways to move."""
    def __init__(s, name, way, acts, turn=0, t0=-2.0, t1=12.0):
        ROSTER[name] = ('', 0, 'plain', 0); SIZE.setdefault('plain', (1.0, 1.0)); OFFENSE.append(name) if name not in OFFENSE else None
        super().__init__(name, [(t, x / YD, y / YD) for t, x, y in way], [(a[0], a[1], a[2] if len(a) > 2 else turn) if a[1] not in ('run', 'carry', 'haul') else a for a in acts], t0, t1)
    side = 1
    def fist(s, t, q): return s.point(t, 'fore' + q, ((1 if q == 'R' else -1) * .295, .042, .835))
    def raw(s, k, t):
        w = math.sin(t * 6.5 + s.ph * 3); g = s.at(s.gait, t)
        if k == 'haul': p = s.moving('run', t); a = math.sin(g); p.update({**legs(26 + 26 * a, 30 + 22 * max(0, math.cos(g)), 26 - 26 * a, 30 + 22 * max(0, -math.cos(g))), 'hips': (-34, 0, 0), 'chest': (-10, 0, 0), 'head': (30, 0, 2 * a), **HAUL[s.side]}); return p
        if k in ('cheer', 'dance'): b = abs(w); q = 1 if k == 'dance' else .4; return {**legs(10 + 34 * q * max(0, w), 12 + 50 * q * max(0, w), 10 + 34 * q * max(0, -w), 12 + 50 * q * max(0, -w)), 'hips': (-2, 4 * w, 10 * w * q), 'head': (-10, 0, 0), 'armL': (150 + 14 * w, 22, 0), 'armR': (150 - 14 * w, -22, 0), 'foreL': (24 + 16 * b, 0, 0), 'foreR': (24 + 16 * b, 0, 0)}
        if k == 'hammer': h = max(0, math.sin(t * 7 + s.ph)) ** .6; return {**legs(26, 34, -8, 22), 'hips': (-14, 0, -8), 'chest': (-8, 0, 0), 'head': (12, 0, 0), 'armL': (70, 0, 0), 'foreL': (36, 0, 0), 'armR': (50 + 64 * h, -8, 0), 'foreR': (40 + 50 * h, 0, 0)}
        if k == 'climb': a = math.sin(t * 5 + s.ph); return {**legs(46 + 34 * a, 70 + 30 * a, 46 - 34 * a, 70 - 30 * a), 'hips': (-6, 0, 0), 'head': (-24, 0, 0), 'armL': (140 - 26 * a, 4, 0), 'armR': (140 + 26 * a, -4, 0), 'foreL': (40 + 20 * a, 0, 0), 'foreR': (40 - 20 * a, 0, 0)}
        return super().raw(k, t)


def troop(S, figures, crew, clock=lambda f: f / 30, size=1.0):
    """crew: [(figure key, Man, scale)]. Puts each on the skeleton and animates it."""
    out = []
    for k, m, sc in crew: r = rigged(figures[k], m.name); r.scale = (sc,) * 3; animate(r, m, S.n, clock); out.append(r)
    return out


def statue(src, pose, name='statue'):
    """A still copy of a figure in a pose, cheap enough to repeat by the hundred."""
    m = Man('tmp', [(0, 0, 0)], [(-2, pose)]); r = rigged(src, 'tmp'); animate(r, m, 1, lambda f: 0); bpy.context.scene.frame_set(1); bpy.context.view_layer.update(); o = r.children[0]; dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); me = bpy.data.meshes.new_from_object(e); me.transform(e.matrix_world); me.name = name; bpy.data.objects.remove(o); bpy.data.objects.remove(r); return me


def hide(*figs):
    for f in figs: f.hide_render = True


# ---------- walls and houses ----------
def masonry(rnd, x, y, w, d, z0, z1, batter=.12, course=.62, stone=1.25, skip=None, rough_=.05):
    """Blocks round the four sides of a tower or wall, leaning inwards as they rise. Returns box items."""
    out = []; z = z0
    while z < z1 - .05:
        h = min(course * rnd.uniform(.85, 1.15), z1 - z); k = (z - z0) * batter
        for ax, L, off, sg in ((0, w / 2 - k, d / 2 - k, -1), (0, w / 2 - k, d / 2 - k, 1), (1, d / 2 - k, w / 2 - k, -1), (1, d / 2 - k, w / 2 - k, 1)):
            s = -L
            while s < L - .05:
                b = min(stone * rnd.uniform(.6, 1.4), L - s); c = s + b / 2; o = off * sg - sg * .25 + rnd.gauss(0, rough_) ; p = (x + c, y + o, z + h / 2) if ax == 0 else (x + o, y + c, z + h / 2)
                if not (skip and skip(p)): out.append((p, ((b - .03, .6, h - .025) if ax == 0 else (.6, b - .03, h - .025))))
                s += b
        z += h
    return out


def merlons(x, y, w, d, z):
    out = []
    for ax, L, off in ((0, w / 2, d / 2 - .2), (1, d / 2, w / 2 - .2)):
        n = max(2, int(2 * L / 1.5))
        for i in range(n):
            for s in (-1, 1): c = -L + .4 + i * (2 * L - .8) / (n - 1); p = (x + c, y + s * off) if ax == 0 else (x + s * off, y + c); out += [((*p, z + .45), (.8, .42, .9) if ax == 0 else (.42, .8, .9)), ((*p, z + 1.02), (.5, .42, .28) if ax == 0 else (.42, .5, .28))]
    return out


def walls(M, rnd, y=0, x0=-60, x1=60, gate=(0, 4.6, 5.2), h=8.5, breach=None, towers=True):
    """Troy's front: sloping stone below, mudbrick above, towers, and a gate of (x, width, height). breach = (x, width) tears a ragged gap to the ground."""
    g, gw, gh = gate if gate else (999, 0, 0); gap = lambda p: (abs(p[0] - g) < gw / 2 + .2 and p[2] < gh) or (breach is not None and abs(p[0] - breach[0]) < breach[1] / 2 + .9 * math.sin(p[2] * 2.1) + .12 * p[2]); low, high = [], []
    low += masonry(rnd, (x0 + x1) / 2, y, x1 - x0, 5, 0, 5, .13, skip=gap); high += masonry(rnd, (x0 + x1) / 2, y, x1 - x0, 3.7, 5, h, 0, .32, .8, gap, .02); high += [m for m in merlons((x0 + x1) / 2, y, x1 - x0, 3.7, h) if not gap(m[0]) and abs(m[0][0] - g) > gw / 2]
    tw = ([g - gw / 2 - 2.9, g + gw / 2 + 2.9] if gate else []) + ([x for x in range(int(x0) + 8, int(x1), 18) if abs(x - g) > 10 and not (breach and abs(x - breach[0]) < breach[1] / 2 + 5)] if towers else [])
    for x in tw: low += masonry(rnd, x, y - 1.6, 6.2, 7, 0, 6.2, .09); high += masonry(rnd, x, y - 1.6, 5.0, 5.8, 6.2, h + 3.4, 0, .32, .8, rough_=.02); high += merlons(x, y - 1.6, 5.0, 5.8, h + 3.4); high.append(((x, y - 1.6, h + 3.2), (4.6, 5.4, .2)))
    a = boxes('stones', low, M['stone'], .05); b = boxes('bricks', high, M['brick'], .02); boxes('slab', [(((x0 + x1) / 2, y, h - .1), (x1 - x0, 3.2, .2))], M['brick'], 0) if not breach else None
    if gate: beams('lintel', [((g - gw / 2 - .8, y + k, gh + .25), (g + gw / 2 + .8, y + k, gh + .25), .7, .5) for k in (-1.6, -.8, 0, .8, 1.6)], M['old'])
    return a, b


def leaves(M, x, y, w, h):
    """The two halves of a gate. Each turns about z."""
    out = []
    for s in (-1, 1):
        p = place('leaf', None, (x + s * w / 2, y, 0)); n = 7; k = w / 2 / n; beams('gateplanks', [((-s * k * (i + .5), 0, .05), (-s * k * (i + .5), 0, h - .05), k * .94, .16) for i in range(n)] + [((-s * .06, -.12, z), (-s * (w / 2 - .05), -.12, z), .12, .34) for z in (.8, h / 2, h - .7)], M['old'], parent=p, seed=3 + s); boxes('studs', [((-s * k * (i + .5), -.20, z), (.10, .06, .10)) for i in range(n) for z in (.8, h / 2, h - .7)], M['bronze'], .02).parent = p; out.append(p)
    return out


def house(x, y, w, d, h, rnd, base=0.0, face=-1):
    """Flat-roofed house: walls, parapet, dark windows, roof beams poking out."""
    b = [((x, y, base + h / 2 - 1.5), (w, d, h + 3))]; z = base + h; b += [((x, y + s * (d / 2 - .1), z + .22), (w, .2, .44)) for s in (-1, 1)] + [((x + s * (w / 2 - .1), y, z + .22), (.2, d, .44)) for s in (-1, 1)]
    if rnd.random() < .4: b.append(((x + rnd.uniform(-.2, .2) * w, y + d * .12, z + 1.1), (w * .5, d * .5, 2.2)))
    win, beam = [], []
    for s in (-1, 1):
        for i in range(max(1, int(w / 1.7))): win.append(((x - w / 2 + .9 + i * 1.7, y + s * d / 2, base + h * .68), (.42, .06, .62)))
        for i in range(max(1, int(d / 1.9))): win.append(((x + s * w / 2, y - d / 2 + .9 + i * 1.9, base + h * .68), (.06, .42, .62)))
        beam += [((x - w / 2 + .3 + i * .6, y + s * d / 2, z - .32), (.14, .6, .14)) for i in range(int(w / .6))]
    win.append(((x + rnd.uniform(-.2, .2) * w, y + face * d / 2, base + 1.0), (.95, .08, 2.0))); return b, win, beam


def city(M, rnd, spots, rise=lambda x, y: 0.0, lit=.12, glow=None):
    """spots: [(x, y)]. Houses on a hillside; a few windows are lit."""
    B, W, K, G = [], [], [], []
    for x, y in spots:
        b, w, k = house(x, y, rnd.uniform(4.2, 6.6), rnd.uniform(4, 6), rnd.uniform(2.8, 5.4), rnd, rise(x, y)); B += b; K += k
        for q in w: (G if rnd.random() < lit else W).append(q)
    boxes('houses', B, M['plaster'], .05); boxes('windows', W, M['dark'], 0); boxes('roofbeams', K, M['old'], 0)
    if G: boxes('litwindows', G, glow or light_mat('lampwin', (1, .50, .14), 2.2), 0)


def palace(M, at, rnd):
    """Columned hall on the summit."""
    x, y, z = at; boxes('palace', [((x, y, z - 3), (26, 18, 8)), ((x, y, z + 4.2), (18, 12, 6.5)), ((x, y, z + 7.8), (20, 14, .7)), ((x, y + 1, z + 9.8), (11, 7, 3.6)), ((x, y + 1, z + 11.8), (12.4, 8.4, .6))], M['plaster'], .1)
    for k in range(7): lathe('col', [(.34, 0), (.36, .2), (.48, 4.6), (.62, 4.8), (.66, 5.2), (.4, 5.4), (.0, 5.4)], M['red'], (x - 9 + k * 3, y - 7.4, z + 1.2), seg=20)


# ---------- sea and ships ----------
def sea(n, size=60, repeat=5, res=9, wave=.9, at=(0, 0, 0), speed=1.0, color=(.010, .045, .060), wind=9, chop=1.2):
    m = mat('water', color, .09, bump=.12, size=.9, dirt=.1); m.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.33; o = obj('sea', [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)], [(0, 1, 2, 3)], m, (at[0] - size * repeat / 2, at[1] - size * repeat / 2, at[2])); w = o.modifiers.new('o', 'OCEAN'); w.geometry_mode = 'GENERATE'; w.repeat_x = w.repeat_y = repeat; w.resolution = w.viewport_resolution = res; w.spatial_size = size; w.wave_scale = wave; w.choppiness = chop; w.wind_velocity = wind; w.random_seed = 4
    for f, t in ((1, 1.0), (n + 1, 1 + n / 30 * speed)): w.time = t; w.keyframe_insert('time', frame=f)
    for c in o.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
        for k in c.keyframe_points: k.interpolation = 'LINEAR'
    return o


def hullform(u):
    """u from -1 (stern) to 1 (prow): half beam, keel height, rail height."""
    return 1.55 * max(0, 1 - abs(u) ** 2.6) ** .7 + .05, -.55 + 1.5 * max(0, abs(u) - .72) ** 1.25 * 3.2, 1.05 + 1.0 * abs(u) ** 3.2 + .5 * max(0, abs(u) - .8) * 4


def shipmesh(M, sail='cream', stripe='red', oars=True, eye=True, L=8.5):
    """A whole galley as separate objects under one root, 17 m long. Returns (root, oar banks)."""
    root = place('ship', None); v, f, idx = [], [], []; N, K = 48, 8
    for i in range(N + 1):
        u = i / N * 2 - 1; b, k, r = hullform(u)
        for j in range(-K, K + 1): a = abs(j) / K; step = .028 * (a * K % 2); v.append((math.copysign(b * (a ** .55) + step, j) if j else 0, u * L, k + (r - k) * a ** 2.1))
    f = [(i * (2 * K + 1) + j, (i + 1) * (2 * K + 1) + j, (i + 1) * (2 * K + 1) + j + 1, i * (2 * K + 1) + j + 1) for i in range(N) for j in range(2 * K)]; h = obj('hull', v, f, [M['pitch'], M['red'], M['cream']], parent=root)
    h.data.polygons.foreach_set('material_index', [1 if min(q % (2 * K), 2 * K - 1 - q % (2 * K)) == 0 else 2 if min(q % (2 * K), 2 * K - 1 - q % (2 * K)) == 1 else 0 for q in range(len(f))]); w = h.modifiers.new('s', 'SOLIDIFY'); w.thickness = .07
    beams('deck', [((x * .24, -6.4, .42), (x * .24, 6.4, .42), .22, .05) for x in range(-5, 6)] + [((-hullform(y / L)[0], y, .78), (hullform(y / L)[0], y, .78), .26, .07) for y in [k * .95 - 4.8 for k in range(11)]], M['old'], parent=root)
    hose('prow', [(0, L - .9, .5), (0, L + .1, 1.8), (0, L + .5, 3.2), (0, L + .1, 4.2), (0, L - .35, 4.1)], .13, M['red'], parent=root); hose('stern', [(0, -L + .9, .5), (0, -L - .2, 2.0), (0, -L - .1, 3.6), (0, -L + .9, 4.5), (0, -L + 1.6, 4.2)], .13, M['red'], parent=root); tubes('ram', [((0, L - 1.2, .05), (0, L + 1.1, .10), .16)], M['bronze'], 12, parent=root)
    if eye:
        for s in (-1, 1): e = lathe('eye', [(0, .03), (.10, .03)], M['dark'], (s * .70, L - 1.75, 1.22), 'X', 20, root); lathe('white', [(0, .015), (.24, .015)], M['cream'], (s * .68, L - 1.75, 1.22), 'X', 24, root); e.rotation_euler.z = 0 if s > 0 else math.pi
    banks = []
    if oars:
        for s in (-1, 1): b = place('bank', None, (0, 0, 0), root); tubes('oars', [((s * 1.1, y, 1.12), (s * 4.6, y - .25, -.35), .035) for y in [k * .95 - 4.6 for k in range(10)]], M['old'], 8, parent=b); boxes('blades', [((s * 4.45, y - .24, -.30), (.55, .05, .20)) for y in [k * .95 - 4.6 for k in range(10)]], M['old'], .01).parent = b; banks.append(b)
        for s in (-1, 1): [lathe('rail shield', [(0, .07), (.28, .04), (.33, 0)], M[('bronze', 'red')[k % 2]], (s * (hullform(y / L)[0] + .05), y, 1.15), 'X', 18, root).rotation_euler.__setitem__(2, 0 if s > 0 else math.pi) for k, y in enumerate([q * .95 - 4.1 for q in range(9)])]
    if sail:
        tubes('mast', [((0, .4, .3), (0, .4, 8.6), .11), ((-3.7, .5, 7.9), (3.7, .5, 7.9), .075)], M['old'], 12, parent=root); sv = [(x / 14 * 3.5 * (1 - .06 * (1 - z / 14)), .55 + 1.15 * math.sin(math.pi * (z / 14 * .9 + .1)) * (1 - (x / 14) ** 2 * .6), 2.6 + z / 14 * 5.25) for z in range(15) for x in range(-14, 15)]; sf = [(z * 29 + x, z * 29 + x + 1, z * 29 + x + 30, z * 29 + x + 29) for z in range(14) for x in range(28)]
        cloth = soft(obj('sail', sv, sf, [M[sail], M[stripe]], parent=root), 180); cloth.data.polygons.foreach_set('material_index', [int(x // 4 % 2) for z in range(14) for x in range(28)]); tubes('rig', [((s * 3.5, .55, 2.6), (s * 1.3, -4.2, 1.2), .018) for s in (-1, 1)] + [((0, .4, 8.5), (0, L - .6, 2.4), .02), ((0, .4, 8.5), (0, -L + 1, 3.2), .02)] + [((s * 3.6, .5, 7.9), (s * 1.4, -3.5, 1.2), .016) for s in (-1, 1)], M['rope'], 6, parent=root)
    return root, banks


def merged(root):
    """One plain mesh from a model, for repeating."""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); b = bmesh.new(); mats = []; stack = [root]
    while stack:
        o = stack.pop(); stack += list(o.children)
        if o.type in ('MESH', 'CURVE'):
            me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); ids = []
            for m in o.data.materials:
                if m not in mats: mats.append(m)
                ids.append(mats.index(m))
            k = len(b.faces); b.from_mesh(me); b.faces.ensure_lookup_table()
            for f in b.faces[k:]: f.material_index = ids[f.material_index] if f.material_index < len(ids) else 0
        bpy.data.objects.remove(o)
    me = bpy.data.meshes.new('merged'); b.to_mesh(me); b.free(); [me.materials.append(m) for m in mats]; return me


# ---------- sky and fire ----------
def heaven(low, high, strength=1, sun=None, clouds=None, stars=0.0, bend=.4, n=100):
    """Sky with a glowing sun and drifting streaks of cloud. sun = (direction, colour, size power, strength); clouds = (colour, low, high)."""
    b = sky(low, high, strength, stars, bend); w = bpy.context.scene.world; q = Nodes(w); c = b.inputs[0].links[0].from_socket; d = q('ShaderNodeTexCoord').outputs['Generated']; s = q('ShaderNodeSeparateXYZ', {0: d}).outputs
    if clouds:
        z = q.calc('ADD', q.calc('MAXIMUM', s[2], 0), .10); mp = q('ShaderNodeMapping', {0: q('ShaderNodeCombineXYZ', {0: q.calc('DIVIDE', s[0], z), 1: q.calc('DIVIDE', s[1], z)}).outputs[0], 'Scale': (.55, 1.5, 1)}); keyval(mp.inputs['Location'], 'default_value', [(1, (0, 0, 0)), (n, (.0006 * n, .0003 * n, .0008 * n))])
        k = q.span(q('ShaderNodeTexNoise', {'Vector': mp.outputs[0], 'Scale': 1.0, 'Detail': 9, 'Roughness': .58, 'Distortion': .35}).outputs[0], clouds[1], clouds[2], 0, .92); k = q.calc('MULTIPLY', k, q.span(s[2], .0, .12, 0, 1)); c = q('ShaderNodeMix', {0: k, 6: c, 7: (*clouds[0], 1)}, data_type='RGBA').outputs[2]
    if sun:
        a = q.calc('MAXIMUM', q('ShaderNodeVectorMath', {0: q('ShaderNodeVectorMath', {0: d}, operation='NORMALIZE').outputs[0], 1: Vector(sun[0]).normalized()}, operation='DOT_PRODUCT').outputs['Value'], 0); g = q.calc('ADD', q.calc('MULTIPLY', q.calc('POWER', a, sun[2]), sun[3]), q.calc('MULTIPLY', q.calc('POWER', a, sun[2] * .06), sun[3] * .10)); c = q('ShaderNodeVectorMath', {0: c, 1: q('ShaderNodeVectorMath', {0: sun[1], 'Scale': g}, operation='SCALE').outputs[0]}, operation='ADD').outputs[0]
    q.L.new(c, b.inputs[0]); return b


def firemat(n, power_=7.0):
    """Flames: noise racing upwards, hot at the root and torn at the tip."""
    m = bpy.data.materials.new('fire'); m.use_nodes = True; m.surface_render_method = 'BLENDED'; q = Nodes(m); q.N.clear(); g = q('ShaderNodeTexCoord'); z = q('ShaderNodeSeparateXYZ', {0: g.outputs['Generated']}).outputs[2]; r = q('ShaderNodeObjectInfo').outputs['Random']; tm = q('ShaderNodeValue'); keyval(tm.outputs[0], 'default_value', [(1, 0), (n + 1, n / 30 * 2.6)])
    for c in m.node_tree.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
        for k in c.keyframe_points: k.interpolation = 'LINEAR'
    s = q('ShaderNodeSeparateXYZ', {0: g.outputs['Generated']}).outputs; v = q('ShaderNodeCombineXYZ', {0: q.calc('ADD', q.calc('MULTIPLY', s[0], 3.0), q.calc('MULTIPLY', r, 40)), 1: q.calc('MULTIPLY', s[1], 3.0), 2: q.calc('SUBTRACT', q.calc('MULTIPLY', z, 2.2), tm.outputs[0])}).outputs[0]
    ns = q('ShaderNodeTexNoise', {'Vector': v, 'Scale': 1.4, 'Detail': 4, 'Distortion': .5}).outputs[0]; k = q.span(q.calc('SUBTRACT', q.calc('ADD', ns, .34), q.calc('MULTIPLY', z, .62)), .34, .62, 0, 1); rim = q.calc('POWER', q.calc('SUBTRACT', 1, q('ShaderNodeLayerWeight', {0: .5}).outputs['Facing']), 1.6); k = q.calc('MULTIPLY', k, rim)
    ramp = q('ShaderNodeValToRGB', {0: k}); e = ramp.color_ramp.elements; e[0].position, e[0].color, e[1].position, e[1].color = .0, (.5, .03, .002, 1), .85, (1, .62, .16, 1); e.new(.4).color = (1, .20, .015, 1)
    a = q('ShaderNodeAddShader', {0: q('ShaderNodeBsdfTransparent').outputs[0], 1: q('ShaderNodeEmission', {0: ramp.outputs[0], 1: q.calc('MULTIPLY', k, power_)}).outputs[0]}); q.L.new(a.outputs[0], q('ShaderNodeOutputMaterial').inputs[0]); return m


def flame(m, at, h, n, seed=0, parent=None, w=.34):
    """Two nested tongues that sway."""
    out = []
    for i, k in enumerate((1.0, .62)):
        o = lathe('flame', [(w * h * k * math.sin(math.pi * min(1, (u + .04) ** .62)) ** .8 + .001, h * k * u) for u in [j / 22 for j in range(23)]], m, at, seg=28, parent=parent); o.visible_shadow = False; out.append(o)
        for ax in (0, 1): drive(o, 'rotation_euler', ax, n, lambda f, ax=ax, i=i: .09 * math.sin(f * .31 + seed * 2.1 + ax * 2 + i) + .05 * math.sin(f * .77 + seed + i * 3))
        drive(o, 'scale', 2, n, lambda f, i=i: 1 + .13 * math.sin(f * .43 + seed * 1.7 + i * 2) + .07 * math.sin(f * 1.1 + seed))
    return out


def firelight(at, e, n, seed=0, size=.4, color=(1, .42, .11), **kw):
    """A warm light that flickers."""
    l = lamp('POINT', at, color, 1, size, **kw); drive(l.data, 'energy', 0, n, lambda f: e * (1 + .12 * math.sin(f * .53 + seed) + .09 * math.sin(f * 1.31 + seed * 2.3) + .05 * math.sin(f * 2.7 + seed))); return l


def embers(n, box_, count=900, wind=(.6, .2, 2.2), r=.018): return flakes(n, wind, box_, count, r, light_mat('ember', (1, .33, .05), 7), .25, 8)


def stones(rnd, M, count, area, size=(.05, .25), h=lambda x, y: 0, m='stone'):
    return boxes('rubble', [((x, y, h(x, y) + s * .2), (s * rnd.uniform(.7, 1.4), s * rnd.uniform(.7, 1.4), s * .7)) for x, y, s in [(rnd.uniform(area[0], area[1]), rnd.uniform(area[2], area[3]), rnd.uniform(*size)) for _ in range(count)]], M[m], .03)
