"""Twenty-eight lamps on a wet black floor. Each one goes out. Units: 1 = 10 cm."""
from kit import *
rnd = random.Random(71); U = rnd.uniform


def lights(S):
    n = S.n; fresh(n); died, end = S.f('died') - 4, S.f('months') + 10; floor = mat('floor', (.022, .024, .028), .14, bump=.16, size=3.5, dirt=.5); tin = mat('tin', (.15, .13, .10), .35, .9, bump=.2, size=.4, dirt=.5); wax = mat('wax', (.62, .52, .36), .5); wick = mat('wick', (.01, .01, .01), .9); gl = glass('lampglass', (.9, .95, .9), .04, .10); flame = light_mat('flame', (1, 1, 1), 1, per_object=True, soft_edge=.5)
    w = wax.node_tree.nodes['Principled BSDF']; w.inputs['Subsurface Weight'].default_value = .4; box('floor', (300, 300, 1), (0, 0, -.5), floor, 0); spots = [((c - 1.5) * 3.0 + U(-.12, .12), r * 3.5 + U(-.12, .12)) for r in range(7) for c in range(4)]; order = list(range(28)); rnd.shuffle(order); order.remove(5); order.append(5); outs = {i: died + (end - died) * (k / 27) ** .82 for k, i in enumerate(order)}
    body = join([lathe('cup', [(0, .0), (.62, 0), (.66, .08), (.66, .30), (.60, .34), (0, .34)], tin, seg=40), lathe('wax', [(0, .95), (.30, .94), (.34, .86), (.34, .3)], wax, seg=32), lathe('cap', [(.52, 2.0), (.60, 2.02), (.60, 2.12), (.30, 2.40), (.14, 2.46), (.14, 2.58), (0, 2.58)], tin, seg=40), tubes('wick', [((0, 0, .9), (.02, 0, 1.10), .018)], wick, 6), tubes('posts', [((math.cos(a) * .60, math.sin(a) * .60, .3), (math.cos(a) * .55, math.sin(a) * .55, 2.05), .022) for a in [i / 4 * math.tau + .4 for i in range(4)]], tin, 6)]).data
    pane = lathe('pane', [(.58, .32), (.62, .9), (.60, 1.6), (.53, 2.0)], gl, seg=40).data; fm = lathe('flame', [(0, 0), (.065, .05), (.095, .16), (.075, .32), (.03, .48), (0, .58)], flame, seg=24).data
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o.name != 'floor': bpy.data.objects.remove(o)
    for i, (x, y) in enumerate(spots):
        place('lamp', body, (x, y, 0)).rotation_euler.z = U(0, 6); place('pane', pane, (x, y, 0)); o = place('flame', fm, (x + .02, y, 1.05)); t = outs[i]; ph = U(0, 6); live = lambda f, t=t: 1 - smooth(t, t + 4, f); fr = list(range(0, n + 2)); flick = [1 + .10 * math.sin(f * .7 + ph) + .07 * math.sin(f * 1.9 + ph * 2) - .35 * math.exp(-abs(f - t + 5) / 3) for f in fr]
        for k in range(3): curve(o, 'scale', k, fr, [max(0, live(f)) * (1 if k < 2 else q) for f, q in zip(fr, flick)])
        curve(o, 'rotation_euler', 0, fr, [.09 * math.sin(f * .23 + ph) + .5 * smooth(t - 5, t, f) for f in fr]); o.color = (1, .55, .17, 11); lamp('POINT', (x, y, 1.4), (1, .52, .17), [(f, 85 * live(f) * flick[f]) for f in range(0, n + 1, 2)], .12)
    lamp('AREA', (-18, 20, 16), (.28, .42, .85), 5200, 12, to=(0, 10, 0)); sky((.003, .004, .008), (.003, .004, .008), 1); air((70, 70, 14), (0, 14, 7), .006, (.8, .85, 1), patchy=(.14, .35, .7), drift=(2, 0, .5), n=n)
    camera([(1, (-3.0, -8.2, 4.4), (.0, 4.6, .2)), (died, (-2.0, -8.8, 6.0), (.0, 6, -.4)), (n + 1, (.2, -8.5, 11.0), (.0, 8.2, -1.2))], n, 27, .0015, fstop=.9, focus=[(1, 10.5), (n, 14)]); finish(**S.look, fog_end=60, bloom=.6)
