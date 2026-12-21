"""Recorded human motion (CMU mocap) on the MakeHuman James (blender/mh_man.py), saved as skinned, animated GLBs for the code engine (src/sheriff).
blender --background --python blender/export_moves_mh.py -- <out dir> <name>=<clip>:<start s>:<seconds>[:grip] ...
Unlike export_moves.py his hands have real fingers: relaxed by default, wrapped round a bottle with :grip (right hand).
Bones keep MakeHuman's names (pelvis, upperarm_r, lowerarm_r, hand_r...): renaming after keying drops the keys."""
import bpy, sys, os, io, math, contextlib, traceback
from mathutils import Vector, Quaternion
sys.path.insert(0, os.path.dirname(__file__))
import puppet as P

args = sys.argv[sys.argv.index('--') + 1:]; out = args[0]; os.makedirs(out, exist_ok=True); LOG = open(f'{out}/export.log', 'w')
def log(*a): print(*a, file=LOG, flush=True)
FPS, BLEND = 30, f'{P.ASSETS}puppets/james.blend'
MAP = {'pelvis': 'Hips', 'spine_01': 'LowerBack', 'spine_02': 'Spine', 'spine_03': 'Spine1', 'neck_01': 'Neck1', 'head': 'Head'}
for s, w in (('l', 'Left'), ('r', 'Right')):
    MAP.update({f'clavicle_{s}': f'{w}Shoulder', f'upperarm_{s}': f'{w}Arm', f'lowerarm_{s}': f'{w}ForeArm', f'hand_{s}': f'{w}Hand', f'thigh_{s}': f'{w}UpLeg', f'calf_{s}': f'{w}Leg', f'foot_{s}': f'{w}Foot', f'ball_{s}': f'{w}ToeBase'})
FINGERS = ('index', 'middle', 'ring', 'pinky')
RELAX = {'index': (8, 14, 10), 'middle': (12, 18, 12), 'ring': (15, 22, 14), 'pinky': (18, 26, 16), 'thumb': (4, 8, 6)}   # degrees a joint, a loose hand at rest
GRIP = {'index': (55, 60, 35), 'middle': (60, 65, 38), 'ring': (62, 66, 38), 'pinky': (64, 66, 36), 'thumb': (25, 30, 20)}  # round a bottle neck


def load():
    with bpy.data.libraries.load(BLEND) as (src, dst): dst.objects = list(src.objects)
    for o in dst.objects: bpy.context.collection.objects.link(o)
    return next(o for o in dst.objects if o.type == 'ARMATURE'), [o for o in dst.objects if o.type == 'MESH']


def mocap(rig, clip, times, grip=''):
    if clip not in P._bvh:
        with contextlib.redirect_stdout(io.StringIO()): bpy.ops.import_anim.bvh(filepath=f'{P.ASSETS}cmu/{clip}.bvh', global_scale=.0254 / .45, use_fps_scale=False, update_scene_fps=False, rotate_mode='NATIVE')
        P._bvh[clip] = bpy.context.object; P._bvh[clip].hide_render = True
    src = P._bvh[clip]; sc = bpy.context.scene; base = P.Pose(rig); W = src.matrix_world.to_quaternion(); M3 = src.matrix_world.to_3x3(); sl = src.data.bones; H = base.heads(); fix = {}
    def sdir(a, b): return M3 @ (sl[b].head_local - sl[a].head_local) if b else M3 @ (sl[a].tail_local - sl[a].head_local)
    for k, c in MAP.items():  # line the two resting skeletons up bone by bone
        a = base.R[k] @ Vector((0, 1, 0)); b = W @ (sl[c].matrix_local.to_quaternion() @ Vector((0, 1, 0))); q = a.rotation_difference(b)
        if k.split('_')[0] in ('clavicle', 'upperarm', 'lowerarm'):  # arms also keep which side faces up, or the bent-elbow rest twists the forearm outward
            up = Vector((0, 0, 1)); q = P.basis(b, up) @ P.basis(a, up).inverted()
        if k.startswith('hand_'):  # the hand also needs its roll: line up fingers-and-thumb, not just the bone
            s = k[-1]; w = 'Left' if s == 'l' else 'Right'
            ta = H[f'middle_01_{s}'] - H[k]; tb = H[f'thumb_01_{s}'] - H[k]
            sa = sdir(f'{w}Hand', f'{w}HandIndex1'); sb = sdir(f'{w}Hand', f'{"L" if s == "l" else "R"}Thumb')
            def fr(x, y): x = x.normalized(); z = (y - x * y.dot(x)).normalized(); return P.basis(x, z)
            q = fr(sa, sb) @ fr(ta, tb).inverted()
        fix[k] = (q @ base.R[k], (W @ sl[c].matrix_local.to_quaternion()).inverted())
    ratio = (H['thigh_l'].z - H['foot_l'].z) / (M3 @ (sl['LeftUpLeg'].head_local - sl['LeftFoot'].head_local)).length
    kids = {s: [b for b in base.order if b.split('_')[0] in FINGERS + ('thumb',) and b.endswith('_' + s)] for s in 'lr'}
    axis = {}
    for s in 'lr':  # each finger curls about the axis its own resting bend shows
        for f in FINGERS + ('thumb',):
            d1 = base.R[f'{f}_01_{s}'] @ Vector((0, 1, 0)); d3 = base.R[f'{f}_03_{s}'] @ Vector((0, 1, 0)); ax = d1.cross(d3)
            if ax.length < 1e-3: n = (H[f'index_01_{s}'] - H[f'hand_{s}']).cross(H[f'pinky_01_{s}'] - H[f'hand_{s}']); ax = d1.cross(n if s == 'l' else -n)
            axis[f, s] = base.R[f'hand_{s}'].inverted() @ ax.normalized()
    outp, k0 = [], None
    for t in times:
        f = 1 + t * 120; sc.frame_set(int(f), subframe=f - int(f)); p = base.copy()
        for k, c in MAP.items(): p.R[k] = (W @ src.pose.bones[c].matrix.to_quaternion()) @ fix[k][1] @ fix[k][0]
        for s in 'lr':
            hq = p.R[f'hand_{s}'] @ base.R[f'hand_{s}'].inverted()
            for b in kids[s]: p.R[b] = hq @ base.R[b]
            amount = GRIP if (grip and s == 'r') else RELAX
            for fg, degs in amount.items():
                ax = p.R[f'hand_{s}'] @ axis[fg, s]
                for j, d in enumerate(degs): p.turn(f'{fg}_0{j + 1}_{s}', ax, d)
        h = (src.matrix_world @ src.pose.bones['Hips'].matrix.translation) * ratio; k0 = k0 or h.copy(); p.root = Vector((h.x - k0.x, h.y - k0.y, h.z))
        Hh = p.heads(); low = min(min(Hh[f'foot_{s}'].z - .07, Hh[f'ball_{s}'].z - .015, p.tail(f'ball_{s}', Hh).z - .012) for s in 'lr'); p.root.z -= low  # boots on the floor
        outp.append(p)
    return outp


try:
    for job in args[1:]:
        name, spec = job.split('='); parts = spec.split(':'); clip, t0, dur = parts[0], float(parts[1]), float(parts[2]); grip = parts[3] if len(parts) > 3 else ''
        for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
        for a in list(bpy.data.actions): bpy.data.actions.remove(a)
        P._bvh.clear(); rig, meshes = load(); n = int(dur * FPS)
        body = next(m for m in meshes if m.name == 'Human'); bpy.context.view_layer.objects.active = body
        for m in meshes:
            if m.data.shape_keys:
                bpy.context.view_layer.objects.active = m
                with bpy.context.temp_override(object=m): bpy.ops.object.shape_key_remove(all=True, apply_mix=True)  # keep the body shape, drop the keys so masks can apply
        bpy.context.view_layer.objects.active = body
        for m in [m for m in body.modifiers if m.type == 'MASK']:
            with bpy.context.temp_override(object=body): bpy.ops.object.modifier_apply(modifier=m.name)
        bones = {b.name for b in rig.data.bones}
        for m in meshes:
            for g in [g for g in m.vertex_groups if g.name not in bones]: m.vertex_groups.remove(g)  # 'body', 'Left'... would take slots from the 4 bone weights glTF keeps
        bpy.ops.object.select_all(action='DESELECT')
        for m in meshes: m.select_set(True)
        bpy.ops.object.join(); meshes = [body]
        bpy.ops.object.mode_set(mode='WEIGHT_PAINT')
        with bpy.context.temp_override(object=body): bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)  # three.js reads 4 weights; do it here, where it can be checked
        bpy.ops.object.mode_set(mode='OBJECT')  # one skinned mesh: separate clothes/hair/eye meshes came apart from the body in three.js
        for pb in rig.pose.bones: pb.rotation_mode = 'QUATERNION'  # MPFB ships Euler bones, which ignore the quaternion keys play() writes
        P.play(rig, mocap(rig, clip, [t0 + i / FPS for i in range(n)], grip), list(range(1, n + 1)))
        act = rig.animation_data.action; act.name = f'{name}Rig'  # the film code picks the clip whose name ends in Rig
        for x in list(bpy.data.actions):
            if x is not act: bpy.data.actions.remove(x)  # the mocap source's own clip would ride along and drive any bone sharing its names (Hips)
        sc = bpy.context.scene; sc.frame_start, sc.frame_end, sc.render.fps = 1, n, FPS
        for x in list(bpy.data.objects):
            if x is not rig and x not in meshes: bpy.data.objects.remove(x, do_unlink=True)
        for m in meshes:
            for md in m.modifiers:
                if md.type == 'ARMATURE': log(m.name, 'preserve volume was', md.use_deform_preserve_volume); md.use_deform_preserve_volume = False  # preview what three.js (linear skinning) will show
        if os.path.exists(f'{out}/still.txt'):  # debug: render the posed man in Blender before export
            import math; sc.frame_set(int(open(f'{out}/still.txt').read())); h = rig.matrix_world @ rig.pose.bones['head'].head
            cam = bpy.data.objects.new('dbgcam', bpy.data.cameras.new('dbgcam')); sc.collection.objects.link(cam); sc.camera = cam; cam.location = (h.x, h.y - 2.2, h.z - 0.5); cam.rotation_euler = (math.radians(90), 0, 0)
            Lt = bpy.data.objects.new('dbgsun', bpy.data.lights.new('dbgsun', 'SUN')); sc.collection.objects.link(Lt); Lt.rotation_euler = (0.6, 0, 0.3)
            sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x, sc.render.resolution_y = 500, 800; sc.render.filepath = os.path.abspath(f'{out}/{name}_still.png'); bpy.ops.render.render(write_still=True)
            bpy.data.objects.remove(cam); bpy.data.objects.remove(Lt)
        bpy.ops.object.select_all(action='SELECT')
        bpy.ops.export_scene.gltf(filepath=f'{out}/{name}.glb', export_format='GLB', use_selection=True, export_animations=True, export_force_sampling=True, export_frame_range=True, export_anim_single_armature=True,
                                  export_apply=False, export_morph=False, export_image_format='JPEG', export_jpeg_quality=85, export_draco_mesh_compression_enable=False)
        log('saved', name, n, 'frames', os.path.getsize(f'{out}/{name}.glb') // 1000, 'kB')
    open(f'{out}/done.txt', 'w').write('ok')
except Exception:
    traceback.print_exc(file=LOG)
LOG.close()
