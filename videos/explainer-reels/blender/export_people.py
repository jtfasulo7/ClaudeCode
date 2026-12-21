"""Poses the rigged man and saves each pose as a plain mesh (GLB) for the code engine (src/sheriff).
blender --background --factory-startup --python blender/export_people.py -- <out dir>"""
import bpy, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector
import puppet as P
import cretaceous as C

out = sys.argv[sys.argv.index('--') + 1]; os.makedirs(out, exist_ok=True)
Z = Vector((0, 0, 1))
# (name, hands (out, forward, height) for left and right, lean, look)
POSES = [
    ('torch', ((.20, .05, .90), (.10, .42, 1.30)), 4, 0),     # right arm out, a flashlight held at shoulder height
    ('turned', ((.22, .02, .88), (.24, .02, .86)), 2, 38),    # arms down, head turned to his left
    ('hips', ((.30, .06, 1.00), (.30, .06, 1.00)), 0, -10),   # hands on his belt
]
for name, hands, lean, look in POSES:
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    M = C.Man(pack=False, red=0); p = M.stand((0, 0), 0, 0.0, hands, lean, look); P.play(M.rig, [p], [1]); bpy.context.scene.frame_set(1)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(M.me.evaluated_get(dg)); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for x in list(bpy.data.objects):
        if x is not o: bpy.data.objects.remove(x, do_unlink=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=f'{out}/{name}.glb', export_format='GLB', use_selection=True, export_apply=True, export_image_format='JPEG', export_jpeg_quality=85, export_draco_mesh_compression_enable=False)
    print('saved', name)
open(f'{out}/done.txt', 'w').write('ok')
