"""James, built with MakeHuman (MPFB): real fingers and a game skeleton with 15 finger joints a hand.
blender --background --python blender/mh_man.py -- <out.blend> [preview.png] [clothes folder names, default the sheriff outfit]
Needs the MPFB extension and the CC0 asset packs unpacked into its data folder (see C:/Users/jtfas/BlenderAssets/makehuman)."""
import bpy, addon_utils, os, sys, math, traceback
args = sys.argv[sys.argv.index('--') + 1:]; out = args[0]; preview = args[1] if len(args) > 1 else None; WEAR = args[2:] or ['sheriff_uniform', 'shoes02']
LOG = open(os.path.splitext(out)[0] + '.log', 'w')
def log(*a): print(*a, file=LOG, flush=True)
try:
    addon_utils.enable('bl_ext.user_default.mpfb', default_set=True)
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    from bl_ext.user_default.mpfb.services.locationservice import LocationService
    from bl_ext.user_default.mpfb.services.targetservice import TargetService
    D = LocationService.get_user_data()
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    macro = TargetService.get_default_macro_info_dict()
    macro.update({'gender': 1.0, 'age': 0.62, 'muscle': 0.62, 'weight': 0.58, 'height': 0.6, 'proportions': 0.5, 'race': {'caucasian': 0.9, 'african': 0.05, 'asian': 0.05}})  # a fit man around forty; proportions stay 0.5 (that target set is not in this MPFB build)
    h = HumanService.create_human(macro_detail_dict=macro)
    HumanService.add_builtin_rig(h, 'game_engine')
    HumanService.set_character_skin(f'{D}/skins/middleage_caucasian_male/middleage_caucasian_male.mhmat', h, skin_type='MAKESKIN')
    for kind, f in [('Eyes', 'eyes/high-poly/high-poly.mhclo'), ('Eyebrows', 'eyebrows/eyebrow001/eyebrow001.mhclo'), ('Eyelashes', 'eyelashes/eyelashes01/eyelashes01.mhclo'),
                    ('Hair', 'hair/short02/short02.mhclo')] + [('Clothes', f'clothes/{c}/{c}.mhclo') for c in WEAR]:
        p = f'{D}/{f}'
        if not os.path.exists(p): log('missing', p); continue
        HumanService.add_mhclo_asset(p, h, asset_type=kind, subdiv_levels=0, material_type='MAKESKIN'); log('added', f)
    rig = h.parent; log('rig', rig and rig.name, len(rig.data.bones) if rig else 0, 'objects', [o.name for o in bpy.data.objects])
    bpy.ops.wm.save_as_mainfile(filepath=out, compress=True); log('saved', out)
    if preview:  # front three-quarter look-dev still
        sc = bpy.context.scene; sc.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items.keys() else 'BLENDER_EEVEE'
        sc.render.resolution_x, sc.render.resolution_y = 720, 1080
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
        cam.location = (1.4, -3.4, 1.25); cam.rotation_euler = (math.radians(86), 0, math.radians(22)); cam.data.lens = 50
        for loc, e in (((2, -2, 3), 900), ((-2.5, -1, 2), 300), ((0, 3, 2.5), 500)):
            l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'POINT')); l.data.energy = e; l.location = loc; sc.collection.objects.link(l)
        sc.render.filepath = preview; bpy.ops.render.render(write_still=True); log('preview', preview)
except Exception:
    traceback.print_exc(file=LOG)
LOG.close()
