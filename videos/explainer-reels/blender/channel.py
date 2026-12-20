"""The flaw: one control rod channel and its neighbours, cut open. Simplified; lengths compressed. z up, the cut faces -y."""
from kit import *
import core
rnd = random.Random(41); U = rnd.uniform; W = 4.5  # distance between channels


def flaw(S):
    n = S.n; fresh(n); gr, push, back, brake, acc = S.f('graphite'), S.f('pushed'), S.f('back'), S.f('brake'), S.f('accelerator')
    graph = mat('block', (.055, .057, .062), .5, .1, bump=.3, size=1.4, dirt=.4); tube = mat('tube', (.46, .47, .48), .24, .95, bump=.05, size=.6, dirt=.25); boron = mat('boron', (.12, .125, .13), .28, .9, bump=.1, size=.7, dirt=.3); tipm = mat('graphite', (.20, .205, .215), .46, .25, bump=.35, size=.6, dirt=.35); steel = mat('steel', (.36, .37, .38), .28, .95)
    # Stacked graphite blocks with three channels; the front half is gone
    bl = []
    for x in (-W, 0, W):
        for k in range(-6, 8): z = k * 3.2; bl += [((x + s * (W / 4 + .655), 1.5, z), (W / 2 - 1.33, 3, 3.16)) for s in (-1, 1)] + [((x, 2.3, z), (2.7, 1.4, 3.16))]
        lathe('tube', [(1.16, -20), (1.31, -20), (1.31, 24), (1.16, 24), (1.16, -20)], tube, (x, 0, 0), seg=72, span=.5)
    boxes('blocks', bl, graph, .05)
    heat = [(1, .35), (push, .5), (back, 1.5), (acc, 5), (n, 8)]; col = light_mat('fuel', (1, .26, .035), 0, soft_edge=.8); power(col, heat); pins, low = [], []
    for x in (-W, W):
        p = []; core.fuel_bundle(p, x, 0, -18, 22, .74, 14); pins += [((a[0], a[1], -2.2), b, .12) for a, b, _ in p]; low += [(a, (b[0], b[1], -2.2), .12) for a, b, _ in p]
    up = light_mat('upfuel', (.12, .32, 1), 0, soft_edge=.9); power(up, [(1, .9), (acc, .8), (n, 1.3)]); tubes('fuelup', pins, up, 10); tubes('fuellow', low, col, 10); tubes('spacer', [((x, 0, z), (x, 0, z + .25), .96) for x in (-W, W) for z in range(-16, 22, 4)], steel, 32)
    # The rod: absorber above, then a link, then the graphite length
    z = path([(1, 2.6), (gr + 4, 1.8), (push, .9), (back, -5.4), (brake, -6.2), (n + 1, -8.6)]); rig = place('rig', None); drive(rig, 'location', 2, n, z)
    core.rod('absorber', 0, 0, boron, 26, rig, 9.4).scale = (1.9, 1.9, 1); tubes('link', [((0, 0, 7.6), (0, 0, 9.5), .2)], steel, 20, parent=rig); lathe('graphite', [(0, 0), (.80, .05), (.92, .22), (.92, 1.75), (.84, 1.85), (.84, 1.95), (.92, 2.05), (.92, 3.6), (.84, 3.7), (.84, 3.8), (.92, 3.9), (.92, 5.5), (.84, 5.6), (.84, 5.7), (.92, 5.8), (.92, 7.4), (.75, 7.6), (0, 7.65)], tipm, seg=64, parent=rig)
    # Water: full below the graphite at first, squeezed down and out as it comes
    water = light_mat('water', (.02, .26, .9), 1.0, soft_edge=.7); wat = tubes('water', [((0, 0, -1), (0, 0, 0), 1.10)], water, 48); drive(wat, 'location', 2, n, lambda f: z(f) - .06); drive(wat, 'scale', 2, n, lambda f: max(.02, (z(f) + 16) * (1 - .55 * smooth(push, acc, f)) if f > push else z(f) + 16)); top = tubes('watertop', [((0, 0, 9.2), (0, 0, 22), 1.1)], water, 48, parent=rig); top.hide_render = True
    flow = light_mat('flow', (.30, .70, 1), 5); me = ball('drop', .07, flow, (0, 0, -300), sub=1).data
    for k in range(150):
        o = place('drop', me); a, r = U(math.pi, math.tau), U(1.03, 1.12); s = U(push - 6, back + 22); L = U(14, 26); z1 = U(-15, -1)
        curve(o, 'location', 0, [1], [math.cos(a) * r]); curve(o, 'location', 1, [1], [math.sin(a) * r]); curve(o, 'location', 2, [int(s), int(s + L)], [min(z(s) - .3, z1 + 3), min(z(s) - .3, z1 + 3) - 8])
        for i in range(3): curve(o, 'scale', i, [int(s) - 1, int(s), int(s + L), int(s + L) + 1], [0, (.8, .8, 4)[i], (.8, .8, 4)[i], 0])
    # Neutrons cross between the fuel channels: stopped by water, free to pass graphite
    hot = light_mat('neutron', (1, .90, .70), 13); me = ball('neutron', .10, hot, (0, 0, -300), sub=2).data
    for k in range(260):
        s = int(U(-10, n)) if k < 110 else int(mix(push, n, U(0, 1) ** .6)); d = rnd.choice((-1, 1)); zz = U(-14, 4) if k < 110 else U(-13, -1); o = place('neutron', me); L = int(U(11, 18)); wet = zz < z(s + L * .5) and s + L * .5 < acc + 6; slope = U(-1.4, 1.4); x1 = -d * 1.1 if wet else d * (W - .7); y = U(-1.3, -1.05)
        fr = [s, s + int(L * (.45 if wet else 1))]; curve(o, 'location', 0, fr, [-d * (W - .7), x1]); curve(o, 'location', 1, [1], [y]); curve(o, 'location', 2, fr, [zz, zz + slope * (.45 if wet else 1)])
        for i in range(3): curve(o, 'scale', i, [fr[0] - 1, fr[0], fr[1], fr[1] + 1], [0, (4, .8, .8)[i], (4, .8, .8)[i], 0])
    ease = lambda e: [(f, e * v / 8) for f, v in heat]
    for x in (-W, W): lamp('POINT', (x * .8, -2.6, -8), (1, .34, .08), ease(5200), 1.2)
    lamp('POINT', (0, -3, -9), (1, .40, .12), ease(5200), 1.5); lamp('AREA', (-8, -15, 14), (1, .93, .84), [(1, 2600), (gr - 4, 2600), (gr + 8, 4600), (brake, 2600), (n, 1500)], 4, to=(0, 0, 2)); lamp('AREA', (10, -12, 2), (.35, .6, 1), 2000, 5, to=(0, 0, 0)); core.world((.004, .006, .010)); air((40, 26, 50), (0, -8, 0), .006, (.8, .85, 1), patchy=(.12, .35, .7), drift=(0, 0, 2), n=n)
    camera([(1, (5.5, -20, 10.5), (0, 0, 8.6)), (gr, (3.6, -16.5, 6.2), (0, 0, 5.4)), (push + 8, (1.2, -15.5, .6), (0, 0, .2)), (back, (-2.2, -16.5, -3.4), (0, 0, -4)), (acc, (-3, -18, -5.2), (0, 0, -6)), (n + 1, (-2.2, -15.5, -6), (0, 0, -7))], n, 28, .0015, [(acc, .0016, 20)]); finish(**S.look, fog_end=60, bloom=.5)


def boil(S):
    """Water around the fuel flashes to steam; each surge of light is stronger than the last."""
    n = S.n; fresh(n); flash = S.f('flashes'); beats = [S.f('more', 1), S.f('power', 2), S.f('more', 3), S.f('power', 3)]
    def heat(f): return .9 + 2.4 * smooth(1, n, f) + sum((.9 + i * .8) * math.exp(-max(0, f - b) / 9) * (f >= b) for i, b in enumerate(beats)) + 1.0 * math.exp(-abs(f - flash) / 6)
    keys_ = [(f, heat(f)) for f in range(1, n + 2, 2)]; fuel = light_mat('fuel', (1, .26, .035), 0, soft_edge=.9); power(fuel, [(f, .9 * v) for f, v in keys_]); steel = mat('steel', (.36, .37, .38), .28, .95, bump=.05, size=.6, dirt=.3); tube = mat('tube', (.40, .41, .42), .26, .95, bump=.05, size=.6, dirt=.25)
    pins = []; core.fuel_bundle(pins, 0, 0, -14, 14, 1.15, 14); tubes('fuel', [(a, b, .17) for a, b, _ in pins], fuel, 20); tubes('spacer', [((0, 0, z), (0, 0, z + .3), 1.42) for z in range(-12, 14, 5)], steel, 64); c = lathe('tube', [(2.6, -14), (2.85, -14), (2.85, 14), (2.6, 14)], tube, seg=96, span=.5)
    bub = glass('bubble', (.85, .95, 1), .03, .30); b = bub.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (.7, .85, 1, 1); b.inputs['Emission Strength'].default_value = .02; me = ball('bubble', 1, bub, (0, 0, -300), sub=3).data
    for k in range(620):
        wild = k / 620; s = int(mix(-20, n, wild ** .7)) if k > 60 else int(U(-60, 0)); a, r = U(0, math.tau), U(1.25, 2.5); size = U(.03, .12) * (1 + 3.2 * smooth(flash - 6, n, s) * rnd.random() ** 2); z0 = U(-8, 5); v = U(.10, .22) * (1 + 1.4 * smooth(flash, n, s)); o = place('bubble', me); L = int(U(26, 60)); ph = U(0, 6); fr = list(range(s, s + L + 1, 3))
        curve(o, 'location', 0, fr, [math.cos(a) * r + .09 * math.sin(f * .33 + ph) for f in fr]); curve(o, 'location', 1, fr, [math.sin(a) * r + .09 * math.cos(f * .29 + ph) for f in fr]); curve(o, 'location', 2, fr, [z0 + v * (f - s) for f in fr])
        for i in range(3): curve(o, 'scale', i, [s - 1, s, s + 8, s + L - 3, s + L], [0, 0, size, size * 1.5 * (1 if i < 2 else .8), 0])
    air((5.2, 5.2, 28), (0, 0, 0), .10, (.2, .55, 1), patchy=(.5, .3, .7), drift=(0, 0, 5), n=n); st = air((5.2, 5.2, 28), (0, 0, .01), .9, (.92, .95, 1), patchy=(.55, .50, .66), drift=(0, 0, 22), n=n); st.scale = (1, 1, 1); keyval(st, 'location', [(1, (0, 0, -26)), (flash, (0, 0, -22)), (beats[1], (0, 0, -8)), (n, (0, 0, 0))])
    lamp('POINT', (0, -2.2, 0), (1, .42, .12), [(f, 130 * v) for f, v in keys_], .6); lamp('POINT', (0, 0, -5), (1, .42, .12), [(f, 200 * v) for f, v in keys_], .6); lamp('POINT', (0, 0, 5), (1, .42, .12), [(f, 120 * v) for f, v in keys_], .6); lamp('AREA', (-7, -8, 7), (.4, .7, 1), 700, 3, to=(0, 0, 0)); lamp('AREA', (7, -6, -3), (.3, .6, 1), 500, 3, to=(0, 0, 0)); core.world((.004, .010, .022))
    camera([(1, (1.6, -9.5, -1.5), (0, 0, -.6)), (beats[0], (.8, -8.2, .2), (0, 0, .4)), (n + 1, (-.6, -5.8, 1.4), (0, 0, 1.4))], n, 30, .002, [(x, .0022 + .0014 * i, 8) for i, x in enumerate(beats)]); finish(**S.look, fog_end=26, bloom=.5)
