"""Stop-motion puppets: the man and the creature, rigged from their 3D models, posed from recorded human motion or by hand.
Models live outside the repo in BlenderAssets/puppets. A pose is {bone: world rotation} plus where the hips are."""
import bpy, contextlib, io, math
from mathutils import Vector, Matrix, Quaternion
from kit import curve, Nodes

ASSETS = 'C:/Users/jtfas/BlenderAssets/'
TALL = 1.82 / 1.151  # the man's model is 1.151 units high

# bone: (parent, head, tail), model units, facing -y, his left is +x
_side = {
    'Clav': ('Chest', (.022, .022, .905), (.110, .036, .912)), 'Arm': ('Clav', (.110, .036, .912), (.204, .026, .798)), 'Fore': ('Arm', (.204, .026, .798), (.333, -.020, .690)),
    'Hand': ('Fore', (.333, -.020, .690), (.372, -.052, .622)), 'Fing': ('Hand', (.372, -.052, .622), (.386, -.070, .595)), 'Tip': ('Fing', (.386, -.070, .595), (.396, -.088, .566)), 'Thumb': ('Hand', (.345, -.048, .675), (.385, -.108, .672)),
    'Thigh': ('Hips', (.060, .030, .545), (.094, .020, .305)), 'Shin': ('Thigh', (.094, .020, .305), (.113, .040, .080)), 'Foot': ('Shin', (.113, .040, .080), (.120, -.045, .022)), 'Toe': ('Foot', (.120, -.045, .022), (.125, -.100, .018))}
MAN = {'Hips': (None, (0, .030, .575), (0, .030, .665)), 'Spine': ('Hips', (0, .030, .665), (0, .028, .775)), 'Chest': ('Spine', (0, .028, .775), (0, .024, .935)), 'Neck': ('Chest', (0, .024, .935), (0, .012, .995)), 'Head': ('Neck', (0, .012, .995), (0, .005, 1.150))}
for s, k in (('L', 1), ('R', -1)):
    for b, (p, h, t) in _side.items(): MAN[b + s] = (p + s if p + s in MAN else p, (h[0] * k, h[1], h[2]), (t[0] * k, t[1], t[2]))

CMU = {'Hips': 'Hips', 'Spine': 'Spine', 'Chest': 'Spine1', 'Neck': 'Neck1', 'Head': 'Head'}
for s, w in (('L', 'Left'), ('R', 'Right')): CMU.update({'Clav' + s: w + 'Shoulder', 'Arm' + s: w + 'Arm', 'Fore' + s: w + 'ForeArm', 'Hand' + s: w + 'Hand', 'Thigh' + s: w + 'UpLeg', 'Shin' + s: w + 'Leg', 'Foot' + s: w + 'Foot', 'Toe' + s: w + 'ToeBase'})


# The creature, model units (0.894 high), facing -y. Wing1 and Wing2 are the folded flight finger.
BIG = 5.2 / .894
BIRD = {'Body': (None, (0, .215, .335), (0, .060, .425)), 'Neck1': ('Body', (0, .030, .435), (0, -.075, .505)), 'Neck2': ('Neck1', (0, -.075, .505), (0, -.150, .600)), 'Neck3': ('Neck2', (0, -.150, .600), (0, -.188, .700)), 'Neck4': ('Neck3', (0, -.188, .700), (0, -.215, .795)), 'Head': ('Neck4', (0, -.215, .795), (0, -.670, .676)), 'Jaw': ('Head', (0, -.262, .765), (0, -.660, .668)), 'Tail': ('Body', (0, .225, .325), (0, .345, .282))}
_limb = {'Arm': ('Body', (.057, .056, .405), (.100, .085, .330)), 'Fore': ('Arm', (.100, .085, .330), (.080, -.030, .255)), 'Palm': ('Fore', (.080, -.030, .255), (.088, -.040, .035)), 'Hand': ('Palm', (.088, -.040, .035), (.130, -.085, .010)), 'Wing1': ('Palm', (.098, -.005, .045), (.154, .142, .262)), 'Wing2': ('Wing1', (.154, .142, .262), (.114, .281, .517)), 'Thigh': ('Body', (.045, .205, .315), (.058, .180, .190)), 'Shin': ('Thigh', (.058, .180, .190), (.058, .232, .076)), 'Foot': ('Shin', (.058, .232, .076), (.068, .170, .012))}
for s, k in (('L', 1), ('R', -1)):
    for b, (p, h, t) in _limb.items(): BIRD[b + s] = (p if p == 'Body' else p + s, (h[0] * k, h[1], h[2]), (t[0] * k, t[1], t[2]))


def open_beak(o, scale):
    """Cut the fused beak along the mouth line so the jaw can drop. Both cut faces are closed with a dark mouth surface."""
    import bmesh
    a, b = Vector((0, -.300, .7983)) * scale, Vector((0, -.670, .6767)) * scale; n = (b - a).cross(Vector((1, 0, 0))).normalized(); n = n if n.z > 0 else -n
    m = bpy.data.materials.new('mouth'); m.use_nodes = True; q = m.node_tree.nodes['Principled BSDF']; q.inputs['Base Color'].default_value = (.045, .012, .010, 1); q.inputs['Roughness'].default_value = .35; o.data.materials.append(m)
    bm = bmesh.new(); bm.from_mesh(o.data); F = [f for f in bm.faces if f.calc_center_median().y < a.y and f.calc_center_median().z > .55 * scale]; G = list({v for f in F for v in f.verts}) + list({e for f in F for e in f.edges}) + F
    def bow(v, k): t = max(0, min(1, (v.co.y - a.y) / (b.y - a.y))); v.co.z += k * .0172 * scale * t * (1 - t)  # the mouth line is slightly arched: flatten it, cut straight, put it back
    for v in bm.verts: bow(v, -1) if v.co.z > .55 * scale else None
    cut = [e for e in bmesh.ops.bisect_plane(bm, geom=G, plane_co=a, plane_no=n)['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]; bmesh.ops.split_edges(bm, edges=cut); fill = []
    for side in (1, -1):  # close the roof of the mouth and the floor of the mouth on their own, or the fill joins them
        rim = [e for e in bm.edges if e.is_boundary and (e.link_faces[0].calc_center_median() - a).dot(n) * side > 0]; deg = {}
        for e in rim:
            for v in e.verts: deg[v] = deg.get(v, 0) + 1
        ends = [v for v, k in deg.items() if k % 2]
        while len(ends) > 1: v = ends.pop(); w = min(ends, key=lambda x: (x.co - v.co).length); ends.remove(w); rim.append(bm.edges.get((v, w)) or bm.edges.new((v, w)))
        fill += [f for f in bmesh.ops.triangle_fill(bm, edges=rim, use_beauty=True)['geom'] if isinstance(f, bmesh.types.BMFace)]
    for f in fill:
        if f.is_valid: f.material_index = 1
    for v in bm.verts: bow(v, 1) if v.co.z > .55 * scale else None
    bm.to_mesh(o.data); bm.free(); return a, n, len(cut)


def skeleton(name, bones, scale):
    a = bpy.data.armatures.new(name); o = bpy.data.objects.new(name, a); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT')
    for b, (p, h, t) in bones.items():
        e = a.edit_bones.new(b); e.head, e.tail = Vector(h) * scale, Vector(t) * scale
        if p: e.parent = a.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT')
    for b in o.pose.bones: b.rotation_mode = 'QUATERNION'
    return o


def tidy(o, px):
    """Smaller pictures, and the resting shape kept on the mesh so clay marks stay put when the puppet bends."""
    for i in bpy.data.images:
        if i.size[0] > (px if 'normal' not in i.name and 'metallic' not in i.name else 2048): i.scale(*([px if 'normal' not in i.name and 'metallic' not in i.name else 2048] * 2)); i.pack()
    a = o.data.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', [x for v in o.data.vertices for x in v.co])


def prop(which, tall, faces, turn=0):
    """A set piece with no skeleton, standing on the floor over the origin."""
    import bmesh
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{ASSETS}puppets/{which}.glb'); o = next(x for x in bpy.context.scene.objects if x.type == 'MESH'); mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = Matrix(); o.data.transform(mw)
    for x in list(bpy.context.scene.objects):
        if x is not o: bpy.data.objects.remove(x)
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); b.to_mesh(o.data); b.free(); P = [v.co for v in o.data.vertices]; lo, hi = [[f(p[i] for p in P) for i in range(3)] for f in (min, max)]; k = tall / (hi[2] - lo[2]); o.data.transform(Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Scale(k, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))); o.name = which; bpy.context.view_layer.objects.active = o; o.select_set(True)
    if faces < len(o.data.polygons): d = o.modifiers.new('d', 'DECIMATE'); d.ratio = faces / len(o.data.polygons); bpy.ops.object.modifier_apply(modifier='d')
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); tidy(o, 2048); bpy.ops.wm.save_as_mainfile(filepath=f'{ASSETS}puppets/{which}.blend', compress=True); return len(o.data.vertices), [round(x, 2) for x in o.dimensions]


def make(which, bones, scale, faces):
    """Model + skeleton + skin weights, saved once as a .blend next to the model."""
    import bmesh
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{ASSETS}puppets/{which}.glb'); o = next(x for x in bpy.context.scene.objects if x.type == 'MESH'); mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = Matrix(); o.data.transform(Matrix.Scale(scale, 4) @ mw)
    for x in list(bpy.context.scene.objects):
        if x is not o: bpy.data.objects.remove(x)
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5 * scale); b.to_mesh(o.data); b.free(); o.name = which; bpy.context.view_layer.objects.active = o; o.select_set(True)
    if faces < len(o.data.polygons): d = o.modifiers.new('d', 'DECIMATE'); d.ratio = faces / len(o.data.polygons); bpy.ops.object.modifier_apply(modifier='d')
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); tidy(o, 4096 if which in ('man', 'bird') else 2048)
    rig = skeleton(which + 'Rig', bones, scale); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig; bpy.ops.object.parent_set(type='ARMATURE_AUTO'); beak = open_beak(o, scale) if 'Jaw' in bones else None  # weights first: they fail on a mesh that is already cut
    if beak:  # the jaw bone owns everything under the cut, fading out at the hinge; nothing else may pull on it
        o.data.set_sharp_from_angle(angle=math.radians(60)); g = {x.name: x for x in o.vertex_groups}; a, n, cut = beak
        import bmesh
        bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); arch = lambda c: .0172 * scale * (t := max(0, min(1, (a.y - c.y) / (.37 * scale)))) * (1 - t); side = lambda v: sum((f.calc_center_median() - Vector((0, 0, arch(f.calc_center_median()))) - a).dot(n) for f in v.link_faces) < 0
        low = {v.index for v in bm.verts if v.co.y < a.y + .035 * scale and v.co.z > .60 * scale and (v.co - a).dot(n) < .006 * scale and side(v)}  # both lips share their end points, so go by the faces, not by what is connected
        for v in bm.verts:
            if v.co.y < -.262 * scale and v.co.z > .6 * scale:
                k = max(0, min(1, (a.y + .035 * scale - v.co.y) / (.05 * scale))) if v.index in low else 0
                for x in g.values(): x.remove([v.index])
                if k: g['Jaw'].add([v.index], k, 'REPLACE')
                if k < 1: g['Head'].add([v.index], 1 - k, 'REPLACE')
        bm.free(); o["jaw"] = f"{len(low)} points, {cut} cut edges"
    bare = sum(1 for v in o.data.vertices if not v.groups); bpy.ops.wm.save_as_mainfile(filepath=f'{ASSETS}puppets/{which}.blend', compress=True); return len(o.data.vertices), bare


def load(which):
    with bpy.data.libraries.load(f'{ASSETS}puppets/{which}.blend') as (src, dst): dst.objects = list(src.objects)
    for o in dst.objects: bpy.context.collection.objects.link(o)
    return next((o for o in dst.objects if o.type == 'ARMATURE'), None), next(o for o in dst.objects if o.type == 'MESH')


class Pose:
    """World-space pose of a rig. turn(bone) rotates a bone and everything hanging from it."""
    def __init__(s, rig):
        s.rig = rig; s.b = rig.data.bones; s.rest = {b.name: b.matrix_local.copy() for b in s.b}; s.order = [b.name for b in s.b]; s.up = {b.name: b.parent.name if b.parent else None for b in s.b}; s.R = {k: m.to_quaternion() for k, m in s.rest.items()}; s.root = s.rest[s.order[0]].translation.copy()
    def copy(s): c = object.__new__(Pose); c.__dict__.update(s.__dict__); c.R = {k: q.copy() for k, q in s.R.items()}; c.root = s.root.copy(); return c
    def heads(s):
        """Where every joint is now."""
        out = {}
        for k in s.order:
            p = s.up[k]
            if p is None: out[k] = s.root.copy(); continue
            out[k] = out[p] + s.R[p] @ (s.rest[p].inverted() @ s.rest[k].translation)
        return out
    def tail(s, k, H=None): return (H or s.heads())[k] + s.R[k] @ Vector((0, s.b[k].length, 0))
    def kids(s, k): return [k] + [c for j in s.order if s.up[j] == k for c in s.kids(j)]
    def turn(s, k, axis, deg):
        q = Quaternion(Vector(axis), math.radians(deg))
        for c in s.kids(k): s.R[c] = q @ s.R[c]
        return s
    def spin(s, deg, about=None):
        """Turn the whole puppet round the vertical."""
        q = Quaternion((0, 0, 1), math.radians(deg)); c = Vector(about) if about else s.root.copy(); s.root = c + q @ (s.root - c)
        for k in s.R: s.R[k] = q @ s.R[k]
        return s
    def aim(s, k, to, child=None, w=1.0):
        """Swing a bone so it points at a place."""
        H = s.heads(); a = (H[child] if child else s.tail(k, H)) - H[k]; b = Vector(to) - H[k]; q = a.rotation_difference(b)
        if w < 1: q = Quaternion().slerp(q, w)
        for c in s.kids(k): s.R[c] = q @ s.R[c]
        return s
    def reach(s, a, b, c, to, pole=None):
        """Two-bone reach: joint c (hand or foot) goes to a place, the elbow or knee bends towards pole. c keeps its own rotation."""
        keep = {k: s.R[k].copy() for k in s.kids(c)}; H = s.heads(); A, B, C = H[a], H[b], H[c]; T = Vector(to); l1, l2 = (B - A).length, (C - B).length; d = T - A; D = max(abs(l1 - l2) + 1e-4, min(l1 + l2 - 1e-4, d.length)); n = d.normalized()
        side = Vector(pole) - A if pole is not None else B - A; side = side - n * side.dot(n); side = side.normalized() if side.length > 1e-5 else n.orthogonal(); x = (l1 * l1 - l2 * l2 + D * D) / (2 * D); knee = A + n * x + side * math.sqrt(max(0, l1 * l1 - x * x))
        s.aim(a, knee, b); s.aim(b, A + n * D, c)
        for k, q in keep.items(): s.R[k] = q
        return s
    def blend(s, o, w):
        c = s.copy(); c.root = s.root.lerp(o.root, w)
        for k in c.R: q = o.R[k]; c.R[k] = s.R[k].slerp(q if s.R[k].dot(q) > 0 else -q, w)
        return c


def basis(d, n):
    d = Vector(d).normalized(); n = Vector(n); n = (n - d * n.dot(d)).normalized(); return Matrix((d, n, d.cross(n))).transposed().to_quaternion()


def grip(p, s, along, palm, curl=55, thumb=35, spread=1.0):
    """Set a hand: fingers point along, palm faces palm, fingers close by curl degrees a joint. Returns the middle of the palm."""
    k = 1 if s == 'L' else -1; D, N = (.46 * k, -.377, -.80), (-.59 * k, -.63, -.05); q = basis(along, palm) @ basis(D, N).inverted(); r = {b: p.rest[b + s].to_quaternion() for b in ('Hand', 'Fing', 'Tip', 'Thumb')}
    for b in r: p.R[b + s] = q @ r[b]
    a = Vector(along).normalized(); n = Vector(palm); n = (n - a * n.dot(a)).normalized(); ax = a.cross(n); p.turn('Fing' + s, ax, curl); p.turn('Tip' + s, ax, curl); p.turn('Thumb' + s, p.R['Thumb' + s] @ Vector((0, 1, 0)), 0)
    t = p.R['Thumb' + s] @ Vector((0, 1, 0)); p.turn('Thumb' + s, t.cross(n), thumb); H = p.heads(); return H['Hand' + s] + a * p.b['Hand' + s].length * .62 + n * .028


def attach(o, rig, bone, world, p=None):
    """Fix an object to a bone. world: where it is when the puppet is in pose p (resting if none)."""
    b = rig.data.bones[bone]; rest = b.matrix_local
    if p: world = rest @ (Matrix.Translation(p.heads()[bone]) @ p.R[bone].to_matrix().to_4x4()).inverted() @ world
    o.parent, o.parent_type, o.parent_bone = rig, 'BONE', bone; o.matrix_parent_inverse = (rest @ Matrix.Translation((0, b.length, 0))).inverted(); o.matrix_basis = world; return o


def play(rig, poses, frames):
    """Keys poses on frames. Each pose is held until the next, like moving a real puppet by hand."""
    rows = {}; loc = []; first = rig.data.bones[0].name; last = {}
    for p in poses:
        for k in p.order:
            u = p.up[k]; rel = (p.rest[u].to_quaternion().inverted() @ p.rest[k].to_quaternion()) if u else p.rest[k].to_quaternion(); q = rel.inverted() @ ((p.R[u].inverted() @ p.R[k]) if u else p.R[k])
            if k in last and last[k].dot(q) < 0: q.negate()
            last[k] = q; rows.setdefault(k, []).append(q)
        loc.append(p.rest[first].to_quaternion().inverted() @ (p.root - p.rest[first].translation))
    def hold(path, i, v):
        curve(rig, path, i, frames, v); c = rig.animation_data.action.fcurve_ensure_for_datablock(rig, path, index=i)
        for k in c.keyframe_points: k.interpolation = 'CONSTANT'
    for k, q in rows.items():
        for i in range(4): hold(f'pose.bones["{k}"].rotation_quaternion', i, [x[i] for x in q])
    for i in range(3): hold(f'pose.bones["{first}"].location', i, [x[i] for x in loc])


THICK = {'Hips': .13, 'Spine': .12, 'Chest': .13, 'Head': .10, 'Arm': .07, 'Fore': .05, 'Hand': .035, 'Fing': .02, 'Thigh': .09, 'Shin': .065, 'Foot': .115, 'Toe': .030}
def settle(p, floor=0.0, all_over=False):
    """Put the puppet's lowest point on the floor. all_over: any part may touch (crawling, lying), not just the boots."""
    H = p.heads(); low = min([min(H['Foot' + s].z - .115, H['Toe' + s].z - .030, p.tail('Toe' + s, H).z - .026) for s in 'LR'] + ([H[k].z - THICK.get(k.rstrip('LR'), .05) for k in H if k.rstrip('LR') in THICK] if all_over else [])); p.root.z -= low - floor; return p


_bvh = {}
def mocap(rig, clip, times, ground=True):
    """Recorded human motion put on the man: one Pose per time in seconds. Facing and place are as recorded, starting over the origin."""
    if clip not in _bvh:
        with contextlib.redirect_stdout(io.StringIO()): bpy.ops.import_anim.bvh(filepath=f'{ASSETS}cmu/{clip}.bvh', global_scale=.0254 / .45, use_fps_scale=False, update_scene_fps=False, rotate_mode='NATIVE')  # it prints, and there is no console here
        _bvh[clip] = bpy.context.object; _bvh[clip].hide_render = True
    src = _bvh[clip]; sc = bpy.context.scene; now = sc.frame_current; base = Pose(rig); W = src.matrix_world.to_quaternion(); fix = {}
    for k, c in CMU.items():  # line the resting skeletons up, limb by limb
        r = src.data.bones[c]; a = base.R[k] @ Vector((0, 1, 0)); b = W @ (r.matrix_local.to_quaternion() @ Vector((0, 1, 0))); palm = Quaternion((1, 0, 0), math.radians({'Hand': 90, 'Fore': 45}.get(k[:-1], 0)))  # his palms rest facing forward, theirs facing down
        fix[k] = (palm @ (a.rotation_difference(b) if k[:-1] in ('Arm', 'Fore', 'Thigh', 'Shin', 'Hand') else Quaternion()) @ base.R[k], (W @ r.matrix_local.to_quaternion()).inverted())
    H = base.heads(); out = []; k0 = None; sl = src.data.bones; ratio = (H['ThighL'].z - H['FootL'].z) / (src.matrix_world.to_3x3() @ (sl['LeftUpLeg'].head_local - sl['LeftFoot'].head_local)).length
    for t in times:
        f = 1 + t * 120; sc.frame_set(int(f), subframe=f - int(f)); p = base.copy()
        for k, c in CMU.items(): q = (W @ src.pose.bones[c].matrix.to_quaternion()) @ fix[k][1]; p.R[k] = q @ fix[k][0]
        for s in 'LR':
            for k in ('Fing', 'Tip', 'Thumb'): p.R[k + s] = p.R['Hand' + s] @ base.R['Hand' + s].inverted() @ base.R[k + s]
        h = (src.matrix_world @ src.pose.bones['Hips'].matrix.translation) * ratio; k0 = k0 or h.copy(); p.root = Vector((h.x - k0.x, h.y - k0.y, h.z))
        if ground: settle(p, all_over=ground == 'all')
        out.append(p)
    sc.frame_set(now); return out


def fur(rig, me, bones, n, length, colours, seed=2, root=.0035):
    """Tufts stuck into the clay, one by one, over the parts that follow these bones. They bend with the skin."""
    import random
    R = random.Random(seed); m = me.data; ids = {me.vertex_groups[b].index: b for b in bones if b in me.vertex_groups}; w = [{g.group: g.weight for g in v.groups} for v in m.vertices]; on = [sum(x.get(i, 0) for i in ids) for x in w]
    polys = [p for p in m.polygons if min(on[i] for i in p.vertices) > .75]; area = [p.area for p in polys]; v, f, who = [], [], []
    for p in R.choices(polys, area, k=n):
        a = [m.vertices[i].co for i in p.vertices[:3]]; s, t = sorted((R.random(), R.random())); c = a[0] * s + a[1] * (t - s) + a[2] * (1 - t); nr = p.normal; flow = Vector((R.uniform(-.25, .25), .55, -.85)); flow = (flow - nr * flow.dot(nr)); d = (flow.normalized() if flow.length > .1 else Vector((0, 0, -1))) + nr * R.uniform(.22, .60); d.normalize()
        L = length * R.uniform(.5, 1.25); side = d.cross(nr).normalized() * root * R.uniform(.6, 1.3); k = len(v); v += [c - nr * .004 - side, c - nr * .004 + side, c + d * L * .55 + side * .7, c + d * L * .55 - side * .7, c + d * L - nr * L * .12]; f += [(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4)]; who.append((k, p.vertices[0]))
    fm = bpy.data.meshes.new('fur'); fm.from_pydata(v, [], f); fm.polygons.foreach_set('use_smooth', [True] * len(f)); o = bpy.data.objects.new('fur', fm); bpy.context.collection.objects.link(o); groups = {}
    for k, i in who:
        for g, x in w[i].items():
            if x > .03: groups.setdefault(g, []).append((k, x))
    for g, items in groups.items():
        vg = o.vertex_groups.new(name=me.vertex_groups[g].name)
        for k, x in items: vg.add(range(k, k + 5), x, 'REPLACE')
    mt = bpy.data.materials.new('fur'); mt.use_nodes = True; q = Nodes(mt); b = q.N['Principled BSDF']; col = fm.color_attributes.new('tint', 'FLOAT_COLOR', 'POINT'); lo, hi = colours; data = []
    for _ in who:
        t = R.random() ** 1.6
        for j in range(5): data += [(lo[i] + (hi[i] - lo[i]) * t) * (.55 + .12 * j) for i in range(3)] + [1]
    col.data.foreach_set('color', data); q.L.new(q('ShaderNodeAttribute', attribute_name='tint').outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .8; fm.materials.append(mt); o.parent = rig; md = o.modifiers.new('a', 'ARMATURE'); md.object = rig; md.use_bone_envelopes = False; return o


# The T-Rex, model units (0.572 high) after turning its model a quarter turn so it faces -y; its left is +x. Rest pose is mid-stride:
# the left leg is the back one. Measured from the model's own surface (scratchpad measrex.py, groove.py), 2026-12-20.
REX_TALL = 5.2 / .558  # 5.2 m to the top of the head, 10.4 m nose to tail, hips 3.4 m up: a large adult
REX = {'Hips': (None, (0, .150, .370), (0, .020, .390)), 'Chest': ('Hips', (0, .020, .390), (0, -.100, .410)), 'Neck': ('Chest', (0, -.100, .410), (0, -.190, .470)),
       'Head': ('Neck', (0, -.190, .470), (0, -.430, .470)), 'Jaw': ('Head', (0, -.225, .440), (0, -.370, .330)),
       'Tail1': ('Hips', (0, .170, .370), (0, .330, .370)), 'Tail2': ('Tail1', (0, .330, .370), (0, .490, .350)), 'Tail3': ('Tail2', (0, .490, .350), (0, .690, .315)),
       'ArmL': ('Chest', (.065, -.100, .340), (.075, -.120, .290)), 'ForeL': ('ArmL', (.075, -.120, .290), (.080, -.140, .250)),
       'ArmR': ('Chest', (-.065, -.100, .340), (-.075, -.120, .290)), 'ForeR': ('ArmR', (-.075, -.120, .290), (-.080, -.140, .250)),
       'ThighL': ('Hips', (.090, .150, .370), (.085, .160, .230)), 'ShinL': ('ThighL', (.085, .160, .230), (.075, .250, .120)), 'FootL': ('ShinL', (.075, .250, .120), (.080, .240, .025)), 'ToeL': ('FootL', (.080, .240, .025), (.100, .160, .010)),
       'ThighR': ('Hips', (-.090, .150, .370), (-.110, .070, .220)), 'ShinR': ('ThighR', (-.110, .070, .220), (-.122, .100, .120)), 'FootR': ('ShinR', (-.122, .100, .120), (-.135, .060, .030)), 'ToeR': ('FootR', (-.135, .060, .030), (-.150, -.030, .010))}


def make_rex(faces=200000):
    """T-Rex model (made with its mouth open) + skeleton + skin weights. Jaw range: turn Jaw about X from -24 (nearly shut) to +12 (full roar); past -26 the upper teeth go through the lower jaw. The jaw takes everything below the line through the open mouth, so closing it needs no cut. Saved as rex.blend."""
    import bmesh
    scale = REX_TALL
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{ASSETS}puppets/trex.glb'); o = next(x for x in bpy.context.scene.objects if x.type == 'MESH'); mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = Matrix(); o.data.transform(Matrix.Scale(scale, 4) @ Matrix.Rotation(math.radians(90), 4, 'Z') @ mw)
    for x in list(bpy.context.scene.objects):
        if x is not o: bpy.data.objects.remove(x)
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5 * scale); b.to_mesh(o.data); b.free(); o.name = 'rex'; bpy.context.view_layer.objects.active = o; o.select_set(True)
    if faces < len(o.data.polygons): d = o.modifiers.new('d', 'DECIMATE'); d.ratio = faces / len(o.data.polygons); bpy.ops.object.modifier_apply(modifier='d')
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); tidy(o, 4096)
    rig = skeleton('rexRig', REX, scale); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    a = Vector(REX['Jaw'][1]) * scale; s = math.tan(math.radians(19))  # the line halfway between the open jaws, 19 degrees down from the hinge
    g = {x.name: x for x in o.vertex_groups}; jaw = 0
    for v in o.data.vertices:
        p = v.co / scale; h = REX['Jaw'][1]
        if p.y > -.19 or p.z < .28: continue
        below = (h[2] - s * (h[1] - p.y)) - p.z  # how far under the mouth line
        k = max(0, min(1, below / .03 + .5)) * max(0, min(1, (-.19 - p.y) / .07))  # soft at the line and at the throat behind the hinge
        for x in g.values(): x.remove([v.index])
        if k: g['Jaw'].add([v.index], k, 'REPLACE'); jaw += k > .5
        if k < 1: g['Head' if p.y < -.205 else 'Neck'].add([v.index], 1 - k, 'REPLACE')
    o['jaw'] = f'{jaw} points'; bare = sum(1 for v in o.data.vertices if not v.groups)
    bpy.ops.wm.save_as_mainfile(filepath=f'{ASSETS}puppets/rex.blend', compress=True); return len(o.data.vertices), bare
