"""First crews on the roof: silhouettes, hoses, and blocks of the core glowing around their boots. Metres; the hole is ahead at +y."""
from kit import *
import room
rnd = random.Random(61); U = rnd.uniform


def fireman(name, at, turn, M, lean, n, ph):
    """Our figure in a heavy canvas coat and helmet, hands forward on a hose. Seen from behind only."""
    B = room.person(name, at, turn, False, M, lean); rig = bpy.data.objects[name]; hm = M['helmet']
    parts = [lathe('helmet', [(.152, 1.715), (.158, 1.73), (.135, 1.775), (.118, 1.84), (.07, 1.885), (0, 1.90)], hm, seg=48), lathe('brim', [(.11, 1.742), (.175, 1.712), (.185, 1.700), (.175, 1.705), (.11, 1.73)], hm, seg=48), boxes('comb', [((0, .0, 1.895), (.022, .26, .035))], hm, .008), tubes('tank', [((0, -.19, 1.02), (0, -.19, 1.38), .075)], M['tank'], 24, bevel=.02)]
    soles = [boxes('boot', [((s * .105, .075, .055), (.115, .31, .11)), ((s * .105, -.01, .17), (.125, .145, .30))], M['boot'], .03) for s in (-1, 1)]
    for o in soles: o.parent = rig
    parts[0].scale = parts[1].scale = (1, 1.12, 1)
    for o, bone in zip(parts, ('head', 'head', 'head', 'chest')):
        o.vertex_groups.new(name=bone).add(range(len(o.data.vertices)), 1, 'REPLACE'); o.parent = rig; w = o.modifiers.new('a', 'ARMATURE'); w.object = rig
    for b, amp, axis, sp in (('chest', 2.2, 0, .11), ('chest', 2.6, 1, .07), ('head', 7, 1, .05), ('head', 3, 0, .09), ('armR', 3.5, 0, .13), ('armL', 3.5, 0, .12)): room.keys(B[b], [(f, amp * math.sin(f * sp + ph + axis)) for f in range(1, n + 3, 3)], axis)
    return B


def roof(S):
    n = S.n; fresh(n); tar = mat('tar', (.030, .030, .032), .42, bump=.7, size=1.3, dirt=.5); conc = mat('conc', (.15, .145, .135), .85, bump=.6, size=1.1, dirt=.5); steel = mat('steel', (.12, .12, .13), .4, .85, bump=.2, size=.6, dirt=.5); graph = mat('graph', (.022, .022, .024), .38, .2, bump=.5, size=.35, dirt=.3); hot = light_mat('hot', (1, .17, .015), 3.2)
    power(hot, [(f, 3 + .9 * math.sin(f * .31) + .5 * math.sin(f * .83)) for f in range(1, n + 2, 3)]); box('roof', (30, 12, .5), (0, 0, -.25), tar, .03); boxes('sheets', [((x * 1.0, U(-.2, .2), .006), (.97, 12, .014)) for x in range(-15, 16)], tar, .004)
    # Torn edge and what's left of the wall beyond
    for k in range(70): x = U(-11, 11); s = (U(.3, 1.5), U(.3, 1.3), U(.15, .6)); o = box('slab', s, (x, 6.1 + U(-.6, 1.6), U(-.1, .5)), conc, .03); o.rotation_euler = (U(-.6, .6), U(-.5, .5), U(0, 3))
    bars = []
    for k in range(60): x, y = U(-11, 11), U(5.6, 7.4); p = Vector((x, y, U(0, .4))); q = p + Vector((U(-.6, .6), U(-.2, .7), U(.5, 1.9))); bars.append((p, q, .012))
    tubes('rebar', bars, steel, 6); boxes('ruin', [((x, 17 + U(-.5, .5), h / 2 - 2), (1.3, .6, h)) for x, h in [(-13 + i * 1.35, U(3, 10)) for i in range(20)]], conc, .04); tubes('beams', [((U(-12, 12), U(9, 16), U(-1, 3)), (U(-12, 12), U(9, 16), U(3, 9)), .14) for _ in range(16)], steel, 8)
    # Graphite: square blocks with a round bore, some whole, most broken, hot inside
    for k in range(64):
        x, y = U(-7, 7), U(-3.4, 5.6)
        if any(math.hypot(x - a, y - b) < .62 for a, b in ((-.95, .2), (.75, 1.5), (2.3, 3.1), (0, -6))): continue
        w, l = U(.11, .15), U(.12, .42); rig = place('g', None, at=(x, y, w * .95)); rig.rotation_euler = (U(-.25, .25), U(-.25, .25), U(0, 6.3)); vs = []; b = boxes('gr', [((0, s * w * .72, 0), (l, w * .56, w * 2)) for s in (-1, 1)] + [((0, 0, s * w * .72), (l, w * .95, w * .56)) for s in (-1, 1)], graph, .012); b.parent = rig
        for v in b.data.vertices: v.co += Vector((U(-.02, .02), U(-.012, .012), U(-.012, .012)))
        if rnd.random() < .72: c = tubes('bore', [((-l * .46, 0, 0), (l * .46, 0, 0), w * .46)], hot, 16, parent=rig); boxes('crack', [((U(-l, l) * .3, 0, 0), (.010, w * 2.02, w * 2.02))], hot, 0).parent = rig
        if k < 22: lamp('POINT', (x, y, .34), (1, .26, .05), U(7, 16), .06, use_shadow=False)
    # Crew
    M = {'coat': room.mat('canvas', (.075, .062, .045), .9, bump=.9, scale=(11, 11, 1.8), grime=.45), 'skin': mat('skin', (.18, .10, .07), .6), 'hair': mat('hair', (.02, .015, .01), .7), 'dark': mat('trouser', (.03, .028, .025), .85), 'helmet': mat('helmet', (.15, .14, .12), .30, .6, bump=.12, size=.3, dirt=.5), 'boot': mat('boot', (.018, .017, .016), .45, bump=.3, size=.25, dirt=.5), 'tank': mat('tank', (.10, .025, .02), .35, .4, bump=.1, size=.3, dirt=.5)}
    fireman('a', (-.95, .2, 0), math.radians(-12), M, .13, n, 0); fireman('b', (.75, 1.5, 0), math.radians(10), M, .10, n, 2.1); fireman('c', (2.3, 3.1, 0), math.radians(-20), M, .16, n, 4.0)
    rubber = mat('rubber', (.10, .085, .06), .7, bump=.3, size=.3, dirt=.4); jet = light_mat('jet', (.75, .60, .48), .5, see_through=True, soft_edge=1.2); drops = light_mat('drops', (1, .66, .40), .9)
    for (x, y), tx, ph in (((-.95, .2), -2.6, 0), ((.75, 1.5), 1.9, 2)):
        t = math.radians(-12 if x < 0 else 10); f = lambda a, b, z, x=x, y=y, t=t: (x + a * math.cos(t) - b * math.sin(t), y + a * math.sin(t) + b * math.cos(t), z); noz = Vector(f(.0, .78, 1.12)); hose('hose', [f(.08, .2, .98), f(.35, -.5, .35), f(.2, -1.4, .05), f(1.0, -2.6, .05), f(.1, -4.4, .05), f(.8, -7, .05)], .042, rubber); tubes('nozzle', [(f(.04, .28, 1.02), tuple(noz), .030)], steel, 16)
        me = ball('drop', 1, drops, (0, 0, -60), sub=1).data; tgt = Vector((tx, 12, .5)); T = .95; v = (tgt - noz) / T + Vector((0, 0, 4.9 * T))
        for k in range(260):
            o = place('drop', me); o.scale = (.012, .05, .012); o.rotation_euler.x = U(.1, .4); s0 = U(0, T); jit = Vector((U(-1, 1), U(-1, 1), U(-1, 1))) * .55; fr = list(range(0, n + 2))
            pts = [noz + (v + jit) * u + Vector((math.sin(g * .06 + ph) * u * .6, 0, -4.9 * u * u)) for g in fr for u in [((g / 30 + s0) % T)]]
            for i in range(3): curve(o, 'location', i, fr, [p[i] for p in pts])
            for kp in [k_ for i in range(3) for k_ in o.animation_data.action.fcurve_ensure_for_datablock(o, 'location', index=i).keyframe_points]: kp.interpolation = 'CONSTANT'
    # Fire below the edge, embers, smoke standing over the hole
    fl = lambda e, sp: [(f, e * (1 + .22 * math.sin(f * sp) + .14 * math.sin(f * sp * 2.7 + 1))) for f in range(1, n + 2, 2)]
    lamp('POINT', (0, 10.5, -1.2), (1, .30, .06), fl(5200, .33), 1.8); lamp('POINT', (-5, 12, 1), (1, .34, .08), fl(2400, .41), 1.5); lamp('POINT', (5, 12, 2.5), (1, .34, .08), fl(2600, .29), 1.5); lamp('AREA', (-5, -7, 6), (.34, .48, .9), 190, 4, to=(0, 2, 0)); emb = light_mat('ember', (1, .32, .04), 9); me = ball('ember', 1, emb, (0, 0, -60), sub=1).data
    for k in range(230):
        o = place('ember', me); sz = U(.008, .026); x, y, ph, v = U(-8, 8), U(3, 13), U(0, 6), U(1.2, 3.2); h0 = U(0, 11); fr = list(range(0, n + 3, 2)); z = [((h0 + v * f / 30) % 11) - 1 for f in fr]; curve(o, 'location', 0, fr, [x + .5 * math.sin(f * .07 + ph) + f * .010 for f in fr]); curve(o, 'location', 1, fr, [y + .4 * math.cos(f * .06 + ph) for f in fr]); curve(o, 'location', 2, fr, z)
        wrap = [(g + 1 < len(z) and z[g + 1] < z[g]) or (g > 0 and z[g] < z[g - 1]) for g in range(len(z))]  # hidden while it jumps back down, or it streaks
        for i in range(3): curve(o, 'scale', i, fr, [0 if w else sz for w in wrap])
    air((34, 12, 20), (0, 13.5, 7), .50, (.34, .30, .28), patchy=(.30, .44, .66), drift=(3.5, 0, 9), n=n); air((34, 16, 12), (0, 0, 5), .016, (.8, .75, .72), patchy=(.3, .35, .7), drift=(3, 0, 1), n=n); sky((.010, .012, .022), (.004, .006, .014), 1)
    camera([(1, (-2.9, -5.2, .62), (.1, 2.6, 1.22)), (n + 1, (-1.3, -4.5, .52), (.35, 3, 1.28))], n, 27, .003); finish(**S.look, fog_end=34, bloom=.45)
