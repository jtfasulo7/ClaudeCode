"""Football kit: stadium, jointed players with real names and numbers, and plays that run on a clock that can be slowed, frozen or rewound.
Plays are written in yards from the ball: x across the field, y downfield (the offense attacks +y). Helmets hide every face; no team or league logos."""
import bmesh, os
from kit import *
from mathutils import Euler, Quaternion, noise
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
import room
YD = .9144; FONT = 'C:/Windows/Fonts/impact.ttf'
ORANGE, GOLD, ICE = (1, .20, .015), (1, .62, .08), (.25, .62, 1)
R = math.radians

ROSTER = {  # name on the jersey, number, build, dark or light arms
    'burrow': ('BURROW', 9, 'mid', 0), 'brown': ('BROWN', 30, 'short', 1), 'chase': ('CHASE', 1, 'slim', 1), 'higgins': ('HIGGINS', 5, 'tall', 1), 'young': ('YOUNG', 86, 'tall', 1), 'gesicki': ('GESICKI', 88, 'tall', 0),
    'obrown': ('BROWN JR.', 75, 'big', 1), 'fairchild': ('FAIRCHILD', 63, 'big', 0), 'karras': ('KARRAS', 64, 'big', 0), 'risner': ('RISNER', 66, 'big', 0), 'mims': ('MIMS', 71, 'big', 1),
    'williams': ('WILLIAMS', 92, 'big', 1), 'clark': ('CLARK', 97, 'big', 1), 'gary': ('GARY', 7, 'mid', 1), 'ezeiruaku': ('EZEIRUAKU', 6, 'mid', 1), 'james': ('JAMES', 50, 'mid', 1), 'winters': ('WINTERS', 53, 'mid', 1),
    'porter': ('PORTER JR.', 25, 'slim', 1), 'durant': ('DURANT', 2, 'slim', 1), 'downs': ('DOWNS', 13, 'slim', 1), 'thompson': ('THOMPSON', 34, 'slim', 1), 'hooker': ('HOOKER', 24, 'slim', 1)}
OFFENSE = list(ROSTER)[:11]; SIZE = {'big': (1.13, 1.06), 'mid': (1.03, 1.03), 'tall': (1.0, 1.06), 'slim': (.96, 1.0), 'short': (1.02, .97)}

# ---------- bodies ----------
BONES = {'hips': ((0, 0, .95), (0, 0, 1.15), None), 'chest': ((0, 0, 1.15), (0, 0, 1.45), 'hips'), 'head': ((0, 0, 1.53), (0, .01, 1.80), 'chest')}
for q, s in (('L', -1), ('R', 1)): BONES.update({'arm' + q: ((s * .235, 0, 1.43), (s * .285, -.01, 1.14), 'chest'), 'fore' + q: ((s * .285, -.01, 1.14), (s * .295, .03, .88), 'arm' + q), 'thigh' + q: ((s * .105, 0, .93), (s * .12, .02, .52), None), 'shin' + q: ((s * .12, .02, .52), (s * .12, -.015, .10), 'thigh' + q)})



def wing(q):
    """The suit is built with its arms held out, or the hands fuse to the hips. Poses are still written for hanging arms."""
    s = -1 if q == 'L' else 1; return Vector((s * .235, 0, 1.43)), Quaternion((0, 1, 0), -s * R(42))
def out_(q, v): p, w = wing(q); return tuple(p + w @ (Vector(v) - p))
def back_(q, v): p, w = wing(q); return p + w.inverted() @ (Vector(v) - p)


def figure(big):
    """One bare suit in a standing pose: jersey over pads, pants, socks, shoes, gloves."""
    b = .035 if big else 0
    P = [((-.07, 0, .97), (.07, 0, .97), .135 + b, .135 + b, 'hips'), ((-.045, .01 + b * .8, 1.08), (-.045, .0, 1.24), .152 + b * 1.4, .158 + b, 'hips'), ((.045, .01 + b * .8, 1.08), (.045, .0, 1.24), .152 + b * 1.4, .158 + b, 'hips'), ((-.08, 0, 1.30), (.08, 0, 1.30), .142 + b, .142 + b, 'chest'), ((-.15, -.005, 1.43), (.15, -.005, 1.43), .112, .112, 'chest'), ((-.10, .05, 1.36), (.10, .05, 1.36), .095, .095, 'chest'), ((-.10, -.06, 1.40), (.10, -.06, 1.40), .10, .10, 'chest'), ((0, 0, 1.46), (0, 0, 1.56), .10, .068, 'chest'), ((-.13, .035, 1.42), (.13, .035, 1.42), .118, .118, 'chest'), ((-.13, -.05, 1.43), (.13, -.05, 1.43), .118, .118, 'chest'), ((-.06, 0, 1.0), (.06, 0, 1.0), .152 + b, .152 + b, 'hips')]
    for q, s in (('L', -1), ('R', 1)):
        (sh, el, _), (_, wr, _), (hp, kn, _), (_, an, _) = [BONES[k + q] for k in ('arm', 'fore', 'thigh', 'shin')]; w = Vector(wr)
        P += [((s * .20, 0, 1.465), (s * .262, 0, 1.445), .108, .098, 'chest'), ((s * .25, 0, 1.43), (s * .280, -.005, 1.285), .104, .096 + b * .3, 'arm' + q), (sh, el, .080 + b * .3, .056 + b * .2, 'arm' + q), (el, wr, .056 + b * .2, .036, 'fore' + q), (wr, tuple(w + Vector((s * .004, .015, -.07))), .036, .042, 'fore' + q), (tuple(w + Vector((0, .02, -.08))), tuple(w + Vector((-s * .012, .045, -.145))), .034, .018, 'fore' + q), (tuple(w + Vector((-s * .03, .03, -.05))), tuple(w + Vector((-s * .052, .06, -.095))), .015, .012, 'fore' + q),
              (hp, kn, .108 + b, .074 + b * .4, 'thigh' + q), ((s * .12, .045, .55), (s * .12, .045, .49), .058, .052, 'thigh' + q), ((s * .12, .01, .48), (s * .12, -.035, .32), .064 + b * .3, .064 + b * .4, 'shin' + q), ((s * .12, -.035, .32), an, .060 + b * .3, .042, 'shin' + q), ((s * .12, -.045, .05), (s * .125, .15, .042), .046, .042, 'shin' + q), ((s * .12, -.02, .10), (s * .12, .02, .07), .050, .05, 'shin' + q)]
    P = [(out_(d[-1], a), out_(d[-1], e), ra, re, d) if d[:3] in ('arm', 'for') else (a, e, ra, re, d) for a, e, ra, re, d in P]; o = room.body('suit', P, .0125, M0(), 6)
    cut = bmesh.new(); cut.from_mesh(o.data)  # real edges where one cloth meets the next, so no stair steps
    for ax, at in [(2, z) for z in (.115, .475, .965, 1.0)] + [(0, s * (.172 + b)) for s in (-1, 1)]: d = [0, 0, 0]; d[ax] = 1; bmesh.ops.bisect_plane(cut, geom=cut.verts[:] + cut.edges[:] + cut.faces[:], plane_co=[at * q for q in d], plane_no=d)
    for q in 'LR':
        for z in (.90, 1.235, 1.262, 1.292): bmesh.ops.bisect_plane(cut, geom=cut.verts[:] + cut.edges[:] + cut.faces[:], plane_co=out_(q, (wing(q)[0].x, 0, z)), plane_no=wing(q)[1] @ Vector((0, 0, 1)))
    cut.to_mesh(o.data); cut.free()
    for p in o.data.polygons:
        c = p.center; x = abs(c.x); h = back_('L' if c.x < 0 else 'R', c); arm = x > .27 and h.z < 1.36 and c.z > .7
        p.material_index = (0 if h.z > 1.235 else 4 if h.z > .90 else 5) if arm else 0 if c.z > 1.0 else 5 if c.z > .965 else (2 if x > .172 + b and abs(c.y) < .035 else 1) if c.z > .475 else 3 if c.z > .115 else 5
        if arm and 1.262 < h.z < 1.292: p.material_index = 2
    return o


def M0(): return bpy.data.materials.get('m0') or bpy.data.materials.new('m0')


def helmet(kind):
    """Shell with an open face, dark visor, cage, and painted stripes."""
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=5, radius=1); c0 = Vector((0, .020, 1.690)); rad = Vector((.128, .158, .140)); me = bpy.data.meshes.new('shell')
    bmesh.ops.delete(b, geom=[f for f in b.faces for c in [f.calc_center_median()] if c.z < -.80 or (c.y > .42 and c.z < .20 and abs(c.x) < .80 - .25 * max(0, -c.z)) or (c.z < -.55 and c.y > .1)], context='FACES')
    lay = b.verts.layers.float.new('mark')  # painted by height of a smooth field, so stripes have clean edges
    for f in b.faces: f.smooth = True
    for v in b.verts: c = v.co; a = abs(c.x); w = .5 + .5 * math.sin((c.y + .28 * a) * 9.2 + .5); v[lay] = max(min(w - .70 - .28 * smooth(.35, .95, a), c.z + .35, a - .03), min(.10 - a, w - .42, c.z)) if kind == 'cin' else a
    for v in b.verts: v.co = c0 + Vector([v.co[i] * rad[i] for i in range(3)])
    b.to_mesh(me); b.free(); shell = place('shell', me); w = shell.modifiers.new('s', 'SOLIDIFY'); w.thickness = .010; w.offset = -1
    arc = lambda z, y, x0=.098: [(x0 * math.sin(t), y * math.cos(t) + .012 + .030 * (1 - math.cos(t)), z) for t in [R(-92 + i * 184 / 12) for i in range(13)]]; bars = []
    for z, y in ((1.675, .186), (1.630, .194), (1.587, .184)): l = arc(z, y); bars += [(p, q, .0048) for p, q in zip(l, l[1:])]
    bars += [((s * .034, .012 + .184, 1.677), (s * .030, .012 + .180, 1.585), .0045) for s in (-1, 1)] + [((s * .098, .03, 1.715), (s * .098, .012, 1.575), .0048) for s in (-1, 1)]
    cage = tubes('cage', bars, M0(), 8); vis = ball('visor', 1, M0(), tuple(c0 + Vector((0, .0, -.015))), sub=4, squash=(.112, .140, .118)); strap = tubes('strap', [((s * .10, .035, 1.60), (s * .03, .12, 1.56), .009) for s in (-1, 1)] + [((-.03, .12, 1.56), (.03, .12, 1.56), .016)], M0(), 8)
    return shell, cage, vis, strap


def painted(name, base, metal, bands, sign=1):
    """Glossy shell whose colour changes where the painted field passes each level."""
    m = mat(name, base, .16, metal); q = Nodes(m); b = q.N['Principled BSDF']; k = q.calc('MULTIPLY', q('ShaderNodeAttribute', attribute_name='mark').outputs['Fac'], sign); c = (*base, 1)
    for at, col in bands: c = q('ShaderNodeMix', {0: q.span(k, at - .006, at + .006, 0, 1), 6: c, 7: (*col, 1)}, data_type='RGBA').outputs[2]
    q.L.new(c, b.inputs['Base Color']); return m


def lettering(text, size, at, back, suit, m, lift, spread=0.0):
    """Text wrapped onto the jersey, front or back, cut fine enough to follow the body."""
    c = bpy.data.curves.new('t', 'FONT'); c.body = text; c.font = bpy.data.fonts.load(FONT, check_existing=True); c.size = size; c.align_x, c.align_y = 'CENTER', 'CENTER'; c.offset = spread; c.resolution_u = 3; c.space_character = 1.06; o = place('t', c)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); b = bmesh.new(); b.from_mesh(me)
    if not b.verts: return None
    for ax in (0, 1):
        lo, hi = min(v.co[ax] for v in b.verts), max(v.co[ax] for v in b.verts)
        for i in range(1, int((hi - lo) / .014) + 1): p = [0, 0, 0]; p[ax] = lo + i * .014; d = [0, 0, 0]; d[ax] = 1; bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=p, plane_no=d)
    s = -1 if back else 1; far = 0
    for v in b.verts:
        x, z = at[0] - s * v.co.x, at[1] + v.co.y; hit = suit.ray_cast(Vector((x, s * .6, z)), Vector((0, -s, 0)), 1); y = hit[0].y if hit[0] else far; far = y; v.co = (x, y + s * lift, z)
    b.to_mesh(me); b.free(); me.materials.clear(); me.materials.append(m); return place('letters', me)


def cast(names):
    """Builds every named player. Returns {name: rig}."""
    cl = lambda n, c, r=.75, me=0, b=.35: mat(n, c, r, me, bump=b, size=.10, dirt=.16); skin = [mat('skin0', (.50, .29, .19), .5), mat('skin1', (.115, .058, .034), .45)]; blk = cl('black', (.010, .010, .012), .55); wht = cl('white', (.74, .74, .74)); org = cl('orange', (.90, .165, .012), .6); blu = cl('royal', (.008, .035, .22), .6); sil = cl('silver', (.36, .40, .45), .42, .55); visor = mat('visor', (.006, .006, .008), .06)
    shiny = lambda n, c, me=0: mat(n, c, .16, me); cage = {'cin': shiny('cageb', (.012, .012, .014)), 'dal': shiny('cagew', (.45, .47, .50))}
    kit_ = {'cin': [blk, wht, org, blk, None, blk], 'dal': [wht, sil, blu, wht, None, wht]}; shells = {'cin': [painted('ho', (.92, .14, .006), 0, [(0, (.006, .006, .007))])], 'dal': [painted('hs', (.42, .47, .54), .6, [(-.15, (.75, .75, .75)), (-.085, (.006, .030, .20))], -1)]}
    suits = {}; kds = {}; heads = {}; out = {}
    for k in names:
        name, num, build, tone = ROSTER[k]; team = 'cin' if k in OFFENSE else 'dal'; big = build == 'big'
        if big not in suits: s = figure(big); suits[big] = (s, BVHTree.FromObject(s, bpy.context.evaluated_depsgraph_get())); s.hide_render = True; kd = KDTree(len(s.data.vertices)); [kd.insert(v.co, v.index) for v in s.data.vertices]; kd.balance(); kds[big] = kd
        if team not in heads: heads[team] = helmet(team); [setattr(h, 'hide_render', True) for h in heads[team]]
        src, tree = suits[big]; o = src.copy(); o.data = src.data.copy(); bpy.context.collection.objects.link(o); o.hide_render = False; ids = [p.material_index for p in src.data.polygons]; o.data.materials.clear()
        for m in kit_[team]: o.data.materials.append(m or skin[tone])
        o.data.polygons.foreach_set('material_index', ids)
        parts = []
        for h, ms in zip(heads[team], (shells[team], [cage[team]], [visor], [cage[team]])):
            me = bpy.data.meshes.new_from_object(h.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.transform(h.matrix_basis); ids = [p.material_index for p in me.polygons]; me.materials.clear(); [me.materials.append(m) for m in ms]; me.polygons.foreach_set('material_index', ids); p = place('h', me); p.vertex_groups.new(name='head').add(range(len(me.vertices)), 1, 'REPLACE'); parts.append(p)
        ink, trim = (wht, org) if team == 'cin' else (blu, None); n = str(num); z = 1.275
        for back in (0, 1):
            zz = z - .005 if back else z; sz = .30 if back else .25
            for m, lift, spr in ((trim, .007, .010), (ink, .0105, 0)):
                if m: parts.append(lettering(n, sz, (0, zz), back, tree, m, lift, spr))
        parts.append(lettering(name, .082 if len(name) < 8 else .068, (0, 1.462), 1, tree, ink, .009))
        for p in parts[4:]:  # letters bend with the cloth under them
            for v in p.data.vertices:
                for g in src.data.vertices[kds[big].find(v.co)[1]].groups: gn = src.vertex_groups[g.group].name; (p.vertex_groups.get(gn) or p.vertex_groups.new(name=gn)).add([v.index], g.weight, 'REPLACE')
        for p in parts: p.data.polygons.foreach_set('use_smooth', [True] * len(p.data.polygons))
        o = join([o] + parts); o.name = k + '-body'
        arm = bpy.data.armatures.new(k); rig = bpy.data.objects.new(k, arm); bpy.context.collection.objects.link(rig); bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
        for b, (h, t, p) in BONES.items(): e = arm.edit_bones.new(b); e.head, e.tail = (out_(b[-1], h), out_(b[-1], t)) if b[:3] in ('arm', 'for') else (h, t); e.parent = arm.edit_bones[p] if p else None
        bpy.ops.object.mode_set(mode='OBJECT'); o.parent = rig; w = o.modifiers.new('a', 'ARMATURE'); w.object = rig; w.use_deform_preserve_volume = True; a, h = SIZE[build]; rig.scale = (a, a, h); out[k] = rig
    for s, _ in suits.values(): bpy.data.objects.remove(s)
    for hs in heads.values(): [bpy.data.objects.remove(h) for h in hs]
    return out


# ---------- poses: degrees about x (+ swings a limb forward, - leans the trunk forward), y, z. 'fly' = (pitch, height) lifts the whole body off its feet ----------
def legs(a, ka, b, kb): return {'thighL': (a, 0, 0), 'shinL': (-ka, 0, 0), 'thighR': (b, 0, 0), 'shinR': (-kb, 0, 0)}
POSE = {
    'stand': {**legs(2, 4, -2, 4), 'armL': (4, 9, 0), 'armR': (4, -9, 0), 'foreL': (14, 0, 0), 'foreR': (14, 0, 0)},
    'hipshands': {**legs(6, 8, -4, 5), 'hips': (3, 0, 0), 'armL': (-22, 42, 0), 'armR': (-22, -42, 0), 'foreL': (30, -88, 0), 'foreR': (30, 88, 0)},
    'three': {**legs(82, 100, 58, 92), 'hips': (-44, 0, 0), 'chest': (-22, 0, 0), 'head': (46, 0, 0), 'armL': (78, 0, 0), 'foreL': (22, -25, 0), 'armR': (74, 0, 0), 'foreR': (4, 0, 0)},
    'center': {**legs(78, 98, 78, 98), 'hips': (-48, 0, 0), 'chest': (-24, 0, 0), 'head': (44, 0, 0), 'armL': (76, 0, 0), 'foreL': (20, -25, 0), 'armR': (78, 8, 0), 'foreR': (2, 10, 0)},
    'snap': {**legs(70, 92, 62, 88), 'hips': (-40, 0, 0), 'chest': (-18, 0, 0), 'head': (40, 0, 0), 'armL': (90, 0, 0), 'foreL': (40, 0, 0), 'armR': (-5, 6, 0), 'foreR': (4, 0, 0)},
    'split': {**legs(34, 44, -16, 22), 'hips': (-20, 0, 0), 'chest': (-8, 0, 0), 'head': (18, 0, 0), 'armL': (26, 6, 0), 'armR': (26, -6, 0), 'foreL': (36, 0, 0), 'foreR': (36, 0, 0)},
    'gun': {**legs(22, 30, 4, 22), 'hips': (-10, 0, 0), 'chest': (-5, 0, 0), 'head': (8, 0, 0), 'armL': (36, 0, 0), 'armR': (36, 0, 0), 'foreL': (62, -22, 0), 'foreR': (62, 22, 0)},
    'call': {**legs(20, 28, 2, 20), 'hips': (-6, 0, 0), 'head': (10, 0, 0), 'armL': (72, 22, 0), 'armR': (58, -10, 0), 'foreL': (52, -30, 0), 'foreR': (96, 25, 0)},
    'ready': {**legs(44, 62, 36, 60), 'hips': (-26, 0, 0), 'chest': (-12, 0, 0), 'head': (28, 0, 0), 'armL': (52, 10, 0), 'armR': (52, -10, 0), 'foreL': (48, -10, 0), 'foreR': (48, 10, 0)},
    'block': {**legs(50, 62, 4, 48), 'hips': (-30, 0, 0), 'chest': (-10, 0, 0), 'head': (30, 0, 0), 'armL': (88, -6, 0), 'armR': (88, 6, 0), 'foreL': (38, 0, 0), 'foreR': (38, 0, 0)},
    'fend': {**legs(42, 56, 24, 52), 'hips': (-14, 0, 0), 'chest': (-5, 0, 0), 'head': (14, 0, 0), 'armL': (74, -4, 0), 'armR': (74, 4, 0), 'foreL': (30, 0, 0), 'foreR': (30, 0, 0)},
    'give': {**legs(26, 30, -6, 24), 'hips': (-12, 0, -32), 'chest': (-6, 0, -22), 'head': (8, 0, 20), 'armL': (34, 10, 0), 'armR': (52, 12, 0), 'foreL': (44, 0, 0), 'foreR': (18, 0, 0)},
    'cock': {**legs(20, 22, -18, 26), 'hips': (2, 0, -34), 'chest': (4, 0, -26), 'head': (0, 0, 56), 'armL': (62, 18, 0), 'foreL': (40, -20, 0), 'armR': (-8, -98, 0), 'foreR': (6, -92, 0)},
    'hold': {**legs(22, 30, -8, 28), 'hips': (-4, 0, -30), 'chest': (-2, 0, -20), 'head': (2, 0, 46), 'armL': (40, 0, 0), 'foreL': (86, -24, 0), 'armR': (34, -14, 0), 'foreR': (104, 22, 0)},
    'loose': {**legs(34, 30, -26, 20), 'hips': (-8, 0, 12), 'chest': (-8, 0, 18), 'head': (6, 0, -16), 'armL': (10, 30, 0), 'foreL': (70, 0, 0), 'armR': (84, -70, 0), 'foreR': (18, -24, 0)},
    'follow': {**legs(40, 36, -32, 26), 'hips': (-22, 0, 24), 'chest': (-12, 0, 20), 'head': (20, 0, -30), 'armL': (-10, 24, 0), 'foreL': (50, 0, 0), 'armR': (62, 34, 0), 'foreR': (24, 0, 0)},
    'reach': {**legs(26, 20, -34, 50), 'hips': (-12, 0, 0), 'head': (14, 0, 0), 'armL': (112, -4, 0), 'armR': (112, 4, 0), 'foreL': (14, 0, 0), 'foreR': (14, 0, 0)},
    'dive': {**legs(-8, 18, -20, 44), 'hips': (6, 0, 0), 'chest': (8, 0, 0), 'head': (34, 0, 0), 'armL': (158, -5, 0), 'armR': (158, 5, 0), 'foreL': (10, 0, 0), 'foreR': (10, 0, 0), 'fly': (-80, .62)},
    'slide': {**legs(-6, 30, -14, 62), 'hips': (8, 0, 0), 'chest': (12, 0, 0), 'head': (30, 0, 0), 'armL': (120, -10, 0), 'armR': (120, 10, 0), 'foreL': (60, -20, 0), 'foreR': (60, 20, 0), 'fly': (-90, .17)},
    'tackle': {**legs(-4, 34, -26, 40), 'hips': (-4, 0, 0), 'head': (30, 0, 0), 'armL': (104, -14, 0), 'armR': (104, 14, 0), 'foreL': (34, -40, 0), 'foreR': (34, 40, 0), 'fly': (-62, .18)},
    'down': {**legs(10, 40, -6, 22), 'hips': (6, 0, 8), 'chest': (4, 0, 8), 'head': (20, 0, 10), 'armL': (70, 40, 0), 'armR': (60, -20, 0), 'foreL': (60, 0, 0), 'foreR': (50, 0, 0), 'fly': (-88, .17)},
    'smother': {**legs(6, 24, -10, 30), 'head': (26, 0, 8), 'armL': (96, -8, 0), 'armR': (80, 20, 0), 'foreL': (40, -30, 0), 'foreR': (50, 20, 0), 'fly': (-84, .24)},
    'flat': {**legs(30, 50, 12, 24), 'hips': (-8, 0, 0), 'chest': (-8, 0, 0), 'head': (-18, 0, 0), 'armL': (36, 62, 0), 'armR': (30, -62, 0), 'foreL': (30, 0, 0), 'foreR': (30, 0, 0), 'fly': (88, .20)},
}
MOVING = {'run', 'carry', 'back', 'shuffle'}


def blend(a, b, k):
    if k <= 0: return a
    if k >= 1: return b
    o = {j: tuple(mix(x, y, k) for x, y in zip(a.get(j, (0, 0, 0)), b.get(j, (0, 0, 0)))) for j in set(a) | set(b) if j not in ('fly', 'w')}; fa, fb = a.get('fly'), b.get('fly')
    if fa or fb: wa, wb = a.get('w', 1.0 if fa else 0), b.get('w', 1.0 if fb else 0); o['fly'] = tuple(mix(x, y, k) for x, y in zip(fa or (0, fb[1]), fb or (0, fa[1]))); o['w'] = mix(wa, wb, k)
    return o


class Player:
    """way: [(second, x, y)] in yards. acts: [(second, pose, heading in degrees or None)]. Heading None follows the run."""
    def __init__(s, name, way, acts, t0=-9.0, t1=9.0):
        s.name, s.acts = name, acts; s.off = name in OFFENSE; s.home = 0 if s.off else math.pi; s.ph = (sum(map(ord, name)) % 63) / 10; way = way if len(way) > 1 else way + [(way[0][0] + 50, *way[0][1:])]; s.X, s.Y = path([(t, x * YD) for t, x, _ in way]), path([(t, y * YD) for t, _, y in way]); s.t0, s.dt = t0, 1 / 60; n = int((t1 - t0) / s.dt) + 2
        pts = [(s.X(t0 + i * s.dt), s.Y(t0 + i * s.dt)) for i in range(n + 1)]; v = [((b[0] - a[0]) / s.dt, (b[1] - a[1]) / s.dt) for a, b in zip(pts, pts[1:])]; s.speed = [math.hypot(*q) for q in v]; s.gait, s.head = [s.ph], []; h = None
        for i, q in enumerate(v):
            t = t0 + i * s.dt; act = s.act(t); fixed = act[2] if len(act) > 2 else None; want = s.home + R(fixed) if fixed is not None else math.atan2(-q[0], q[1]) if act[1] in ('run', 'carry', 'reach', 'dive', 'slide', 'tackle', 'down') and s.speed[i] > 1.2 else (h if h is not None and act[1] in ('run', 'carry', 'reach', 'dive', 'slide', 'tackle', 'down', 'flat') else s.home)
            h = want if h is None else h + ((want - h + math.pi) % math.tau - math.pi) * .13; s.head.append(h); s.gait.append(s.gait[-1] + s.speed[i] * s.dt * math.tau / (1.5 + .33 * s.speed[i]))
    def act(s, t): return [a for a in s.acts if a[0] <= t][-1] if s.acts[0][0] <= t else s.acts[0]
    def at(s, arr, t): return arr[max(0, min(len(arr) - 1, int((t - s.t0) / s.dt)))]
    def where(s, t): return Vector((s.X(t), s.Y(t), 0))
    def moving(s, kind, t):
        v = s.at(s.speed, t); g = s.at(s.gait, t); k = min(1, v / 6.5); a = math.sin(g); kn = lambda q: 14 + (66 * k + 10) * max(0, math.cos(q)) ** 1.3; A = 10 + 40 * k
        if kind == 'back': return {**legs(26 - 24 * a * k, 46 + 20 * a, 26 + 24 * a * k, 46 - 20 * a), 'hips': (-20, 0, 0), 'chest': (-6, 0, 0), 'head': (16, 0, 0), 'armL': (30 + 22 * a, 6, 0), 'armR': (30 - 22 * a, -6, 0), 'foreL': (64, 0, 0), 'foreR': (64, 0, 0)}
        if kind == 'shuffle': return {**legs(40 + 12 * a, 60, 40 - 12 * a, 60), 'hips': (-24, 0, 0), 'chest': (-8, 0, 0), 'head': (24, 0, 0), 'armL': (50, 14, 0), 'armR': (50, -14, 0), 'foreL': (40, 0, 0), 'foreR': (40, 0, 0)}
        p = {**legs(8 + A * a, kn(g), 8 - A * a, kn(g + math.pi)), 'hips': (-8 - 9 * k, 0, 7 * a), 'chest': (-5, 0, -13 * a), 'head': (14 + 4 * k, 0, 6 * a), 'armL': (4 - 46 * k * a, 7, 0), 'armR': (4 + 46 * k * a, -7, 0), 'foreL': (58 + 30 * k, -8, 0), 'foreR': (58 + 30 * k, 8, 0)}
        if kind == 'carry': p['armR'] = (6 + 8 * a, -4, 0); p['foreR'] = (108, 26, 0)
        return p
    def raw(s, kind, t):
        if kind in MOVING: return s.moving(kind, t)
        p = POSE[kind]
        if kind in ('block', 'fend'): q = 15 * math.sin(t * 11 + s.ph); p = dict(p); p.update(legs(p['thighL'][0] + q, -p['shinL'][0] + q * .6, p['thighR'][0] - q, -p['shinR'][0] - q * .6))
        else: q = 1.2 * math.sin(t * 2.1 + s.ph); p = dict(p); p['chest'] = tuple(x + y for x, y in zip(p.get('chest', (0, 0, 0)), (q, 0, 0)))
        return p
    def pose(s, t):
        i = max([0] + [j for j, a in enumerate(s.acts) if a[0] <= t]); a = s.acts[i]; now = s.raw(a[1], t)
        if i and t - a[0] < .24: now = blend(s.raw(s.acts[i - 1][1], t), now, smooth(0, .24, t - a[0]))
        return now
    def frame(s, t):
        """Root matrix and pose at a moment."""
        p = s.pose(t); w, h = SIZE[ROSTER[s.name][2]]; low = min(.93 - .41 * math.cos(R(p.get('thigh' + q, (0,))[0])) - .42 * math.cos(R(p.get('thigh' + q, (0,))[0] + p.get('shin' + q, (0,))[0])) for q in 'LR'); z = -(low - .10) * h; v = s.at(s.speed, t); pitch = 0
        if s.act(t)[1] in ('run', 'carry'): z += .035 * min(1, v / 6) * abs(math.cos(s.at(s.gait, t)))
        if 'fly' in p: k = p.get('w', 1); z = mix(z, p['fly'][1], k); pitch = p['fly'][0] if 'w' not in p else p['fly'][0]
        return s.where(t) + Vector((0, 0, z)), s.at(s.head, t), R(pitch), p
    def point(s, t, bone, at):
        """World place of a point fixed to a bone (given where it sits in the standing pose)."""
        loc, head, pitch, p = s.frame(t); q = Vector(at)
        while bone: h, _, up = BONES[bone]; h = Vector(h); q = h + Euler([R(x) for x in p.get(bone, (0, 0, 0))]).to_matrix() @ (q - h); bone = up
        w, h = SIZE[ROSTER[s.name][2]]; return loc + Euler((pitch, 0, head)).to_matrix() @ Vector((q.x * w, q.y * w, q.z * h))
    def hand(s, t, side='R', out=.10): x = 1 if side == 'R' else -1; return s.point(t, 'fore' + side, (x * .285, .06, .88 - out))
    def tuck(s, t): return s.point(t, 'chest', (.205, .135, 1.20))


def animate(rig, pl, n, clock):
    fr = list(range(0, n + 2)); F = [pl.frame(clock(f)) for f in fr]
    for i in range(3): curve(rig, 'location', i, fr, [a[0][i] for a in F])
    curve(rig, 'rotation_euler', 0, fr, [a[2] for a in F]); curve(rig, 'rotation_euler', 2, fr, [a[1] for a in F])
    for b in rig.pose.bones:
        q = b.bone.matrix_local.to_quaternion(); rows = []; b.rotation_mode = 'QUATERNION'; W = wing(b.name[-1])[1] if b.name[:3] in ('arm', 'for') else Quaternion(); U = W if b.name[:3] == 'for' else Quaternion()
        for a in F:
            w = q.inverted() @ U @ Euler([R(x) for x in a[3].get(b.name, (0, 0, 0))]).to_quaternion() @ W.inverted() @ q
            if rows and rows[-1].dot(w) < 0: w.negate()
            rows.append(w)
        for i in range(4): curve(rig, f'pose.bones["{b.name}"].rotation_quaternion', i, fr, [w[i] for w in rows])


# ---------- the ball ----------
def football(n, clock, track):
    """track(t) -> (place, pointing direction, spin in turns)."""
    hide = mat('leather', (.20, .062, .022), .5, bump=.5, size=.05, dirt=.2); lace = mat('lace', (.8, .8, .78), .6); prof = [(.085 * max(0, 1 - abs(u) ** 2.1) ** .62, u * .143) for u in [i / 20 - 1 for i in range(41)]]; b = lathe('ball', prof, hide, axis='Y', seg=40)
    band = [lathe('band', [(r + .0012, y) for r, y in prof if .075 < s * y < .098], lace, axis='Y', seg=40, parent=b) for s in (-1, 1)]; boxes('laces', [((0, -.030 + i * .0105, .0855), (.030, .0035, .004)) for i in range(7)] + [((0, 0, .0862), (.005, .085, .004))], lace, .001).parent = b
    b.rotation_mode = 'QUATERNION'; rows = []
    for f in range(0, n + 2):
        p, d, spin = track(clock(f)); q = Vector(d).normalized().to_track_quat('Y', 'Z') @ Quaternion((0, 1, 0), spin * math.tau)
        if rows and rows[-1][1].dot(q) < 0: q.negate()
        rows.append((p, q))
    for i in range(3): curve(b, 'location', i, list(range(0, n + 2)), [a[0][i] for a in rows])
    for i in range(4): curve(b, 'rotation_quaternion', i, list(range(0, n + 2)), [a[1][i] for a in rows])
    return b


def arc(a, b, t, t0, t1, top=None):
    """Thrown or pitched ball between two places, with gravity."""
    u = (t - t0) / (t1 - t0); T = t1 - t0; p = a.lerp(b, u); p.z += .5 * 9.8 * T * T * u * (1 - u) if top is None else 4 * top * u * (1 - u); return p


# ---------- stadium ----------
def stadium(near=(-9, 9, -11, 9), los=35, day=False, crowd=True):
    """Striped turf, painted lines, two-deck stands full of people, light towers. los = the offense's own yard line where y is 0."""
    rnd = random.Random(7); U = rnd.uniform; W = 26.67 * YD; y0, y1 = -(los + 10) * YD, (110 - los) * YD; turf = mat('turf', (.026, .105, .026), .85, bump=.8, size=.12, dirt=.35); turf2 = mat('turf2', (.034, .135, .034), .85, bump=.8, size=.12, dirt=.35); paint = mat('paint', (.66, .68, .66), .8, bump=.5, size=.10, dirt=.25); org = mat('paintorange', (.70, .13, .015), .8, bump=.5, size=.1, dirt=.3); blk = mat('paintblack', (.02, .02, .022), .8, bump=.5, size=.1)
    v, f = [], []
    for i in range(24): a = y0 + i * 5 * YD; k = len(v); v += [(-W, a, 0), (W, a, 0), (W, a + 5 * YD, 0), (-W, a + 5 * YD, 0)]; f.append((k, k + 1, k + 2, k + 3))
    g = obj('field', v, f, [turf, turf2, org]); [setattr(p, 'material_index', 2 if i in (0, 1, 22, 23) else i % 2) for i, p in enumerate(g.data.polygons)]; box('apron', (W * 2 + 22, y1 - y0 + 22, .02), (0, (y0 + y1) / 2, -.016), turf, 0)
    q = []; z = .004; goal = [-los * YD, (100 - los) * YD]
    for yd in range(0, 101, 5): y = (yd - los) * YD; q.append(((0, y, z), (W * 2, .105 if yd % 100 else .2, .002)))
    for yd in range(1, 100): y = (yd - los) * YD; q += [((s * x, y, z), (.61, .10, .002)) for s in (-1, 1) for x in (2.82, W - .45)] if yd % 5 else [((s * 2.82, y, z), (.10, .61, .0024)) for s in (-1, 1)]
    q += [((s * (W + .9), (y0 + y1) / 2, z), (1.8, y1 - y0 + 3.6, .002)) for s in (-1, 1)] + [((0, y + s * .9, z), (W * 2, 1.8, .002)) for y, s in ((y0, -1), (y1, 1))]; boxes('lines', q, paint, 0)
    for yd in range(10, 100, 10):
        for s in (-1, 1): turfword(str(50 - abs(50 - yd)), 2.9, (s * (W - 9.5), (yd - los) * YD), s * 90, paint, space=1.5)
    for y, r_ in ((goal[0] - 5 * YD, 180), (goal[1] + 5 * YD, 0)): turfword('CINCINNATI', 6.6, (0, y), r_, blk, space=1.1)
    blades(near, rnd); gold = mat('goal', (.85, .62, .04), .35)
    for y, s in ((y0, -1), (y1, 1)): tubes('post', [((0, y + s * 1.8, 0), (0, y + s * 1.8, 2.2), .10), ((0, y + s * 1.8, 2.2), (0, y, 3.05), .09), ((-2.82, y, 3.05), (2.82, y, 3.05), .08)] + [((k * 2.82, y, 3.05), (k * 2.82, y, 13.5), .05) for k in (-1, 1)], gold, 14)
    for s in (-1, 1):  # benches, staff, pylons
        box('bench', (.6, 22, .5), (s * (W + 5.2), 10, .25), mat('bench', (.12, .12, .13), .5), .04); boxes('wall', [((s * (W + 8.2), (y0 + y1) / 2, .65), (.3, y1 - y0 + 18, 1.3))], blk, .02)
    stands(W + 8.6, y0 - 10.5, y1 + 10.5, rnd, day); return g


def turfword(text, size, at, turn, m, space=1.0, z=.0075, parent=None):
    c = bpy.data.curves.new('w', 'FONT'); c.body = text; c.font = bpy.data.fonts.load(FONT, check_existing=True); c.size = size; c.align_x, c.align_y = 'CENTER', 'CENTER'; c.space_character = space; c.materials.append(m); o = place('w', c, (*at, z), parent); o.rotation_euler.z = R(turn); return o


def blades(b, rnd, count=150000):
    """Real blades of turf where the camera gets low."""
    if not b: return
    import numpy as np
    g = np.random.default_rng(3); n = count; x, y = g.uniform(b[0], b[1], n) * YD, g.uniform(b[2], b[3], n) * YD; a = g.uniform(0, math.tau, n); h = g.uniform(.016, .036, n); w = .0022; lx, ly = g.normal(0, .010, n), g.normal(0, .010, n); dx, dy = np.cos(a) * w, np.sin(a) * w; v = np.empty((n, 3, 3)); v[:, 0] = np.stack([x - dx, y - dy, 0 * x], 1); v[:, 1] = np.stack([x + dx, y + dy, 0 * x], 1); v[:, 2] = np.stack([x + lx, y + ly, h], 1)
    me = bpy.data.meshes.new('blades'); me.vertices.add(n * 3); me.vertices.foreach_set('co', v.ravel()); me.loops.add(n * 3); me.loops.foreach_set('vertex_index', np.arange(n * 3)); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(n) * 3); me.polygons.foreach_set('loop_total', np.full(n, 3)); me.update(); line = mat('bladew', (.55, .58, .55), .8); gr = mat('bladeg', (.040, .16, .036), .7); me.materials.append(gr); me.materials.append(line)
    yd = y / YD; on = (np.abs(yd / 5 - np.round(yd / 5)) * 5 * YD < .052); me.polygons.foreach_set('material_index', on.astype(int)); o = place('blades', me); o.visible_shadow = False


def stands(x0, ya, yb, rnd, day):
    """A bowl of two decks. The crowd is one mesh of small figures in team colours."""
    U = rnd.uniform; con = mat('concrete', (.10, .10, .11), .85, bump=.4, size=3, dirt=.4); people = [mat('p%d' % i, c, .9) for i, c in enumerate(((.62, .12, .015), (.025, .025, .028), (.42, .42, .42), (.10, .11, .14), (.55, .20, .04), (.03, .06, .18)))]; v, f, mi, sv, sf = [], [], [], [], []
    xe = x0; sides = [((xe, ya), (xe, yb), (1, 0)), ((-xe, yb), (-xe, ya), (-1, 0)), ((xe, yb), (-xe, yb), (0, 1)), ((-xe, ya), (xe, ya), (0, -1))]
    for a, b, o in sides:
        a, b, o = Vector((*a, 0)), Vector((*b, 0)), Vector((*o, 0)); L = (b - a).length; d = (b - a) / L
        for deck, (off, z0, rows, rise) in enumerate(((0, 1.3, 22, .42), (15, 14.5, 20, .62))):
            for r in range(rows):
                p = a + o * (off + r * .85); z = z0 + r * rise; e = (off + r * .85); k = len(sv); A, B = p - d * e, p + d * (L + e); sv += [tuple(A + Vector((0, 0, z))), tuple(B + Vector((0, 0, z))), tuple(B + o * .85 + Vector((0, 0, z))), tuple(A + o * .85 + Vector((0, 0, z))), tuple(A + Vector((0, 0, z - rise))), tuple(B + Vector((0, 0, z - rise)))]; sf += [(k, k + 1, k + 2, k + 3), (k, k + 4, k + 5, k + 1)]
                w = L + 2 * e; s = U(0, .6)
                while s < w:
                    if (s % 17) > 1.3 and rnd.random() < (.004 if day else .93):
                        c = A + d * s + o * .4; h = U(.75, 1.15); i = rnd.choices(range(6), (5, 4, 2, 2, 3, 1))[0]
                        for wx, zz0, zz1 in ((.21, .0, h * .68), (.105, h * .70, h * .95)): k = len(v); v += [tuple(c + d * sx * wx + o * sy * wx * .6 + Vector((0, 0, z + q))) for q in (zz0, zz1) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; f += [(k, k + 1, k + 5, k + 4), (k + 4, k + 5, k + 6, k + 7), (k + 1, k + 2, k + 6, k + 5), (k + 3, k, k + 4, k + 7)]; mi += [i if zz0 == 0 else 3] * 4
                    s += U(.55, .72) * (1.25 if deck else 1.1)
            face = a + o * (off - .15); k = len(sv); A, B = face - d * off, face + d * (L + off); sv += [tuple(A + Vector((0, 0, z0 - 2.2))), tuple(B + Vector((0, 0, z0 - 2.2))), tuple(B + Vector((0, 0, z0 + .5))), tuple(A + Vector((0, 0, z0 + .5)))]; sf.append((k, k + 1, k + 2, k + 3))
    obj('stands', sv, sf, con); c = obj('crowd', v, f, people); c.data.polygons.foreach_set('material_index', mi); c.visible_shadow = False
    top = 14.5 + 20 * .62; bulb = light_mat('floods', (.86, .93, 1), 26); steel = mat('steel', (.12, .12, .13), .5, .6)
    for sx in (-1, 1):
        for y in (ya + 20, (ya + yb) / 2, yb - 20):
            x = sx * (x0 + 34); tubes('mast', [((x, y + k, 8), (x, y + k, top + 17), .28) for k in (-5, 5)], steel, 10); boxes('bank', [((x - sx * .4, y - 8 + i * 1.8, top + 10 + j * 1.7), (.3, 1.25, 1.15)) for i in range(10) for j in range(5)], bulb, 0)
    ribbon = light_mat('ribbon', (1, .25, .03), 1.1); boxes('ribbon', [((s * (x0 + 14.75), (ya + yb) / 2, 13.2), (.1, yb - ya + 26, .7)) for s in (-1, 1)] + [((0, y, 13.2), (2 * x0 + 26, .1, .7)) for y in (ya - 14.75, yb + 14.75)], ribbon, 0)


def floodlights(k=1.0, n=100):
    """Night game: four banks, so every player throws soft crossed shadows."""
    for a, e, c in ((58, 2.5, (.92, .96, 1)), (-122, 1.5, (.92, .96, 1)), (-40, 1.1, (1, .95, .88)), (140, .9, (.9, .95, 1))): lamp('SUN', (0, 0, 0), c, e * k, .035).rotation_euler = (R(52), 0, R(a))
    sky((.013, .019, .042), (.003, .005, .014), 1, stars=.5); air((130, 190, 44), (0, 12, 22), .0007, (.8, .88, 1), patchy=(.05, .30, .75), drift=(6, 0, 0), n=n)


# ---------- marks on the grass ----------
def ring(n, clock, pl, color, a, b, r=.78, tag=True, face=0, power_=5, shift=0, size=.52):
    """Glowing ring under a player from frame a to b, with their name and number on the grass on the side the camera is on."""
    m = light_mat('ring-' + pl.name, color, 1); power_ *= .24; e = [(1, 0), (max(1, a), 0), (a + 6, power_), (b - 5, power_), (b, 0), (n + 9, 0)]; power(m, [x for i, x in enumerate(e) if not i or x[0] > e[i - 1][0]]); k = 64; o = obj('ring', [(q * math.cos(i / k * math.tau), q * math.sin(i / k * math.tau), .045) for i in range(k) for q in (r, r + .075)], [(2 * i, 2 * i + 1, (2 * i + 3) % (2 * k), (2 * i + 2) % (2 * k)) for i in range(k)], m); o.visible_shadow = False
    for i in range(2): drive(o, 'location', i, n, lambda f, i=i: pl.point(clock(f), 'hips', (0, 0, .95))[i])
    keyval(o, 'scale', [(1, (.01,) * 3), (max(2, a), (.01, .01, 1)), (a + 9, (1, 1, 1)), (b - 4, (1, 1, 1)), (b, (.01, .01, 1))])
    if tag: name, num, *_ = ROSTER[pl.name]; d = Vector((math.sin(R(face)), -math.cos(R(face)))); w = turfword(f'{num}  {name}', size, tuple(d * (r + .22 + size / 2) + Vector((-d.y, d.x)) * shift), face, m, z=.05, parent=o); w.visible_shadow = False
    return o


def trail(n, pts, color, a, b, off=None, width=.07, arrow=True, z=.05, strength=4):
    """A route drawn on the grass between frames a and b. pts in yards."""
    off = off or n + 5; strength *= .24; m = light_mat('trail', color, strength); power(m, [(1, strength), (max(2, off - 6), strength), (off, 0)]); P = [Vector((x * YD, y * YD, z)) for x, y in pts]; L = [0]
    for p, q in zip(P, P[1:]): L.append(L[-1] + (q - p).length)
    X, Y = path([(l, p.x) for l, p in zip(L, P)]), path([(l, p.y) for l, p in zip(L, P)]); N = max(12, int(L[-1] / .12)); C = [Vector((X(L[-1] * i / N), Y(L[-1] * i / N), z)) for i in range(N + 1)]; cells = 40; step = max(1, N // cells)
    for j in range(0, N, step):
        v, f = [], []; seg = C[j:j + step + 1]
        for i, p in enumerate(seg): g = min(j + i, N - 1); d = (C[g + 1] - C[g]).normalized(); s = Vector((-d.y, d.x, 0)) * width; v += [tuple(p - s), tuple(p + s)]
        o = obj('trail', v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(seg) - 1)], m); o.visible_shadow = False; appear(o, round(mix(a, b, j / N)))
    if arrow: d = (C[-1] - C[-4]).normalized(); s = Vector((-d.y, d.x, 0)); o = obj('tip', [tuple(C[-1] - s * .34), tuple(C[-1] + s * .34), tuple(C[-1] + d * .62)], [(0, 1, 2)], m); o.visible_shadow = False; appear(o, b)


def appear(o, frame):
    o.hide_render = True; o.keyframe_insert('hide_render', frame=0); o.hide_render = frame > 1; o.keyframe_insert('hide_render', frame=1); o.hide_render = False; o.keyframe_insert('hide_render', frame=max(2, frame))
