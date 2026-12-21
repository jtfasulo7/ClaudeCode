"""Puts recorded human motion (CMU mocap) on the rigged man and saves each clip as a skinned, animated GLB for the code engine (src/sheriff).
blender --background --factory-startup --python blender/export_moves.py -- <out dir> <name>=<clip>:<start s>:<seconds> ..."""
import bpy, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import puppet as P
import cretaceous as C

args = sys.argv[sys.argv.index('--') + 1:]; out = args[0]; os.makedirs(out, exist_ok=True)
FPS = 30
for job in args[1:]:
    name, spec = job.split('='); clip, t0, dur = spec.split(':'); t0, dur = float(t0), float(dur)
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    P._bvh.clear()
    M = C.Man(pack=False, red=0); n = int(dur * FPS)
    poses = P.mocap(M.rig, clip, [t0 + i / FPS for i in range(n)])
    P.play(M.rig, poses, list(range(1, n + 1)))
    sc = bpy.context.scene; sc.frame_start, sc.frame_end, sc.render.fps = 1, n, FPS
    for x in list(bpy.data.objects):  # keep only the man and his skeleton (the mocap source skeleton goes)
        if x is not M.rig and x is not M.me and x.parent is not M.rig: bpy.data.objects.remove(x, do_unlink=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=f'{out}/{name}.glb', export_format='GLB', use_selection=True, export_animations=True, export_force_sampling=True, export_frame_range=True, export_anim_single_armature=True,
                              export_image_format='JPEG', export_jpeg_quality=85, export_draco_mesh_compression_enable=False)
    print('saved', name, n, 'frames')
open(f'{out}/done.txt', 'w').write('ok')
