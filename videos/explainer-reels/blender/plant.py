"""The power station from outside, at night. 1 unit = 10 metres. Reactor Four is on the right, the striped stack between it and Reactor Three."""
from kit import *
rnd = random.Random(11); U = rnd.uniform


def station(S, go=None, lit=1.0):
    wall = mat('wall', (.20, .205, .20), .75, bump=.35, size=1.6, dirt=.45, streak=0); pale = mat('pale', (.30, .31, .30), .7, bump=.3, size=1.1, dirt=.4); dark = mat('dark', (.035, .037, .04), .6, bump=.3, size=.8, dirt=.4); steel = mat('steel', (.13, .14, .15), .4, .8, bump=.1, size=.5, dirt=.5); red = mat('red', (.34, .05, .035), .6, bump=.2, size=.5, dirt=.4); white = mat('white', (.46, .46, .44), .6, bump=.2, size=.5, dirt=.35)
    ground = mat('ground', (.045, .047, .05), .22, bump=.16, size=1.4, dirt=.5); pane = mat('pane', (.02, .03, .04), .08); warm = light_mat('warm', (1, .62, .26), 1.5 * lit); cool = light_mat('cool', (.62, 1, .68), 1.0 * lit)
    box('ground', (260, 260, .1), (0, 60, -.05), ground, 0)
    # Long turbine hall in front: bays, tall windows, parapet
    box('turbine', (44, 5, 3), (0, 2.5, 1.5), wall, .02); cols, frames, glow, dim = [], [], [], []
    for i in range(74):
        x = -21.9 + i * .6; cols.append(((x, -.05, 1.5), (.12, .12, 3)))
        for z, h in ((.75, .7), (1.95, 1.1)):
            (glow if rnd.random() < .13 else dim).append(((x + .3, -.012, z), (.42, .03, h))); frames += [((x + .3, -.035, z + k * h / 4), (.42, .02, .018)) for k in (-1, 0, 1)] + [((x + .3 + k, -.035, z), (.018, .02, h)) for k in (-.07, .07)]
    boxes('cols', cols + [((0, -.06, 3.02), (44.1, .16, .16)), ((0, -.04, 1.2), (44, .08, .1))], pale, .01); boxes('panes', dim, pane, 0); boxes('lit', glow, warm, 0); boxes('frames', frames, dark, 0)
    boxes('roofkit', [((U(-21, 21), U(.6, 4.4), 3.1), (U(.2, .9), U(.2, .7), U(.12, .4))) for _ in range(60)], steel, .01); tubes('roofpipes', [((-21, y, 3.2), (21, y, 3.2), .05) for y in (.8, 1.1, 3.9)] + [((x, 1, 3), (x, 1, 3.9), .07) for x in range(-20, 21, 5)], steel, 10)
    # Stepped blocks behind
    b = [((0, 6.2, 2.35), (44, 2.4, 4.7)), ((6.5, 11.5, 2.6), (8.4, 8.2, 5.2)), ((-8.5, 11.5, 2.6), (8.4, 8.2, 5.2)), ((-1, 11, 3), (6.8, 6, 6)), ((-8.5, 11.5, 6.3), (6, 6, 2.6))]; boxes('blocks', b, wall, .02)
    seams = [((x, y - d / 2 - .01, z), (.03, .03, h)) for (cx, y, z), (w, d, h) in b for x in [cx - w / 2 + k * 1.2 for k in range(int(w / 1.2) + 1)]] + [((cx, y - d / 2 - .01, z - h / 2 + k * .6), (w, .025, .02)) for (cx, y, z), (w, d, h) in b for k in range(1, int(h / .6) + 1)]; boxes('seams', seams, dark, 0)
    boxes('ledges', [((cx, y, z + h / 2 + .04), (w + .14, d + .14, .09)) for (cx, y, z), (w, d, h) in b], pale, .01)
    w1, w2 = [], []
    for i in range(60):
        x = -21.5 + i * .73
        if abs(x - 6) > .7: (w2 if rnd.random() < .1 else w1).append(((x, 4.985, 4.1), (.34, .03, .3)))
    boxes('decks', w1, pane, 0); boxes('decklit', w2, warm, 0); boxes('control', [((6 + k * .31, 4.975, 4.1), (.27, .03, .36)) for k in (-1, 0, 1)], cool, 0); boxes('controlframe', [((6, 4.95, 4.1 + k), (1.02, .06, .04)) for k in (-.2, .2)] + [((6 + k, 4.95, 4.1), (.04, .06, .44)) for k in (-.49, -.155, .155, .49)], pale, .005)
    for x, h in ((5.83, .0), (6.2, -.03), (6.36, -.05)): ball('head', .035, dark, (x, 4.955, 4.10 + h), squash=(1, .3, 1.2)); ball('body', .075, dark, (x, 4.955, 3.97 + h), squash=(1, .2, 1))
    tubes('ducts', [((x, 4.9, 0), (x, 4.9, 4.6), .06) for x in (-15, -3.4, 2.6, 12)] + [((10.9, 9, 5.5), (2, 9, 5.5), .14), ((2, 9, 5.5), (2, 9, 6.6), .14)], steel, 12)
    rails = [((x, y0, z + h), (x2, y1, z + h), .012) for x, x2, y0, y1, z in ((-22, 22, 5.02, 5.02, 4.78), (2.4, 10.6, 7.5, 7.5, 5.28), (-12.6, -4.4, 7.5, 7.5, 5.28), (-4.4, 2.4, 8.05, 8.05, 6.08)) for h in (.08, .16)]; tubes('rails', rails, steel, 6)
    # Stack with red and white bands inside a lattice
    cx, cy = -.6, 11; tubes('stackw', [((cx, cy, 6 + k * 1.1), (cx, cy, 7.1 + k * 1.1), .43) for k in range(0, 9, 2)], white, 40); tubes('stackr', [((cx, cy, 6 + k * 1.1), (cx, cy, 7.1 + k * 1.1), .432) for k in range(1, 9, 2)], red, 40); lat = []
    for a in range(8):
        for k in range(9): p = lambda j, q: (cx + math.cos(j / 8 * math.tau) * .72, cy + math.sin(j / 8 * math.tau) * .72, 6 + q * 1.1); lat += [(p(a, k), p(a, k + 1), .022), (p(a, k), p(a + 1, k), .016), (p(a, k), p(a + 1, k + 1), .012)]
    tubes('lattice', lat, steel, 6); beacons = light_mat('beacon', (1, .05, .02), 1); power(beacons, [(f, 9 if (f // 22) % 2 else 2) for f in range(1, S.n + 2, 2)]); boxes('beacons', [((cx + x, cy - .75, z), (.07, .07, .07)) for x in (-.4, .4) for z in (9.4, 12.6, 15.8)], beacons, 0)
    # Reactor Four's upper hall: separate slabs, so it can burst
    hall = []
    for iz in range(5):
        for k in range(10): hall += [((3.8 + k * .6, 8.45, 5.5 + iz * .55), (.585, .14, .535)), ((3.8 + k * .6, 14.5, 5.5 + iz * .55), (.585, .14, .535)), ((3.45, 8.8 + k * .6, 5.5 + iz * .55), (.14, .585, .535)), ((9.5, 8.8 + k * .6, 5.5 + iz * .55), (.14, .585, .535))]
    for i in range(10):
        for j in range(10): hall.append(((3.8 + i * .6, 8.8 + j * .6, 8.02), (.585, .585, .1)))
    bits = [(at, size, pale, 0) for at, size in hall]
    if go: bits += [((6.5 + U(-2.6, 2.6), 11.5 + U(-2.6, 2.6), U(5, 7.5)), [U(.04, .32) * k for k in (1, U(.5, 1), U(.3, 1))], rnd.choice([dark, wall, pale]), 1) for _ in range(420)]
    for at, size, m, loose in bits:
        o = box('slab', size, at, m, .012 if not loose else 0)
        if not go: continue
        d = Vector(at) - Vector((6.5, 11.5, 4.4)); far = d.length
        if not loose and at[2] < 6.2 and rnd.random() < .55 + (6.2 - at[2]) * .3: continue
        s0 = go + int(far * .9 + U(0, 3)); v = d.normalized() * U(1.6, 7 if loose else 4.6) * (1.25 if at[2] > 7.9 else 1) + Vector((U(-.8, .8), U(-.8, .8), U(.6, 3.4))); sp = [U(-5, 5) for _ in range(3)]; fr = list(range(s0, S.n + 3, 2))
        if len(fr) < 2: continue
        if loose: o.scale = (0, 0, 0); o.keyframe_insert('scale', frame=s0 - 1); o.scale = (1, 1, 1); o.keyframe_insert('scale', frame=s0)
        for i in range(3): curve(o, 'location', i, fr, [at[i] + v[i] * q - (.6 * q * q if i == 2 else 0) for q in [(f - s0) / 30 for f in fr]]); curve(o, 'rotation_euler', i, fr, [sp[i] * (f - s0) / 30 for f in fr])
    # Yard: lamps, fence, pylons and wires, trees
    posts = []; sod = light_mat('sodium', (1, .55, .18), 14 * lit)
    for x in (-17, -10, -3, 4, 11, 18): posts += [((x, -2.2, 0), (x, -2.2, 1.5), .03), ((x, -2.2, 1.5), (x, -1.9, 1.56), .02)]; box('head', (.16, .1, .03), (x, -1.85, 1.54), sod, 0); lamp('SPOT', (x, -1.85, 1.5), (1, .58, .22), 90 * lit, .06, to=(x, -1.2, 0), spot_size=2.3, spot_blend=.6)
    posts += [((x * .5, -6, 0), (x * .5, -6, .36), .014) for x in range(-50, 51)] + [((-25, -6, z), (25, -6, z), .006) for z in (.08, .16, .24, .33)]
    for px, py in ((-19, -3.6), (15.5, -3.6), (27, 10)):
        for s in (-1, 1):
            for u in (-1, 1): posts.append(((px + s * .5, py + u * .5, 0), (px + s * .07, py + u * .07, 5), .035))
            posts += [((px + s * (.5 - .085 * k), py - .5 + .085 * k, k), (px - s * (.415 - .085 * k), py - .415 + .085 * k, k + 1), .018) for k in range(5)]
        posts += [((px - 1.3, py, z), (px + 1.3, py, z), .04) for z in (3.7, 4.4)]
    tubes('posts', posts, steel, 8)
    for z in (3.62, 4.32):
        for s in (-1.25, 1.25): hose('wire', [(-19 + s, -3.6, z), (-2 + s * .5, -3.6, z - .9), (15.5 + s, -3.6, z)], .012, dark); hose('wire', [(15.5 + s, -3.6, z), (21, 3, z - .5), (27 + s, 10, z)], .012, dark)
    v, f = [], []
    for _ in range(420):
        x, y, h = U(-60, 60), U(22, 46), U(.9, 2.1)
        for k in range(4):
            r, z = h * (.24 - .05 * k), h * (.12 + .22 * k); b0 = len(v); v += [(x + math.cos(a) * r * U(.7, 1.2), y + math.sin(a) * r * U(.7, 1.2), z) for a in [i / 7 * math.tau for i in range(7)]] + [(x, y, z + h * .36)]; f += [(b0 + i, b0 + (i + 1) % 7, b0 + 7) for i in range(7)]
    obj('trees', v, f, mat('tree', (.012, .02, .015), .9))


def night(moon=1.1):
    sky((.035, .05, .075), (.004, .008, .02), 1, stars=.8); lamp('SUN', (0, -6, 40), (.55, .7, 1), moon, .02, to=(34, 16, 14)); lamp('AREA', (-12, -14, 16), (.4, .6, 1), 900, 14, to=(2, 8, 2))


def push(S, **_):
    """Creeps in from the dark to the one green-lit window."""
    fresh(S.n); station(S); night(); n = S.n
    lamp('POINT', (6, 4.5, 4.1), (.7, 1, .72), 22, .3); air((90, 60, 14), (0, 10, 7), .012, (.6, .75, 1), patchy=(.09, .35, .7), drift=(3, 0, 0), n=n, top=(1, 13))
    camera([(1, (-9, -27, 1.5), (1.5, 8, 6.6)), (n * .5, (-1.5, -16, 2.5), (4, 7, 5.2)), (n + 1, (5.5, -1.2, 4), (6, 5, 4.12))], n, 30, .0015); finish(**S.look, fog_end=90, bloom=.5)


def boom(S, word, view):
    """The building bursts. far: whole station, the moment of the blast. near: closer and lower, the blue beam follows."""
    near = view == 'near'; go = max(2, S.f(*word) + (-2 if near else 0)); n = S.n; fresh(n); station(S, go, 1 if not near else .35); night(.45)
    flows = [dict(at=(6.5 + U(-1.5, 1.5), 11.5 + U(-1.5, 1.5), 5), r=U(.7, 1.3), kind='BOTH', a=go + k // 2, b=go + 10 + k * 2, density=.9, fuel=1.4, vel=(U(-3, 3), U(-3, 2), U(11, 19)), temp=2.4, spread=2.2) for k in range(7)] + [dict(at=(6.5 + math.cos(a) * 3, 11.5 + math.sin(a) * 3, 5.3), r=.7, a=go + 1, b=go + 22, density=.7, vel=(math.cos(a) * 6, math.sin(a) * 6, 3), temp=.3) for a in [k / 8 * math.tau for k in range(8)]]
    gas((20, 18, 24), (6.5, 11.5, 16.5), S.job.get('smoke', 112), n, S.cache, flows, density=5, fire=1.6, grain=1.1, bake=S.job.get('bake', True), buoy=1.2, haze=.004)
    lamp('POINT', (6.5, 11, 7.6), (1, .45, .13), [(1, 0), (go - 1, 0), (go + 1, 26000), (go + 6, 13000), (go + 24, 6000), (n, 4200)], 1.2); lamp('POINT', (6.5, 6, 9.5), (1, .5, .16), [(1, 0), (go - 1, 0), (go + 2, 9000), (go + 12, 2600), (n, 1500)], 1)
    hot = light_mat('spark', (1, .34, .05), 16); me = ball('spark', 1, hot, (0, 0, -50), sub=1).data
    for _ in range(260):
        o = place('spark', me); o.scale = (U(.012, .05),) * 3; a = U(0, math.tau); s0 = go + int(U(0, 8)); v = (math.cos(a) * U(0, 6), math.sin(a) * U(0, 6), U(3, 13)); fr = [s0 - 1] + list(range(s0, n + 3, 2))
        for i in range(3): curve(o, 'location', i, fr, [(6.5, 11.5, -30)[i]] + [(6.5, 11.5, 5.5)[i] + v[i] * q - (1.4 * q * q if i == 2 else 0) for q in [(f - s0) / 30 for f in fr[1:]]])
    if near:
        for r, e in ((.28, .26), (.7, .10), (1.5, .055), (2.8, .03)): m = light_mat('beam', (.10, .36, 1), 0, see_through=True, soft_edge=3); power(m, [(1, 0), (go + 7, 0), (go + 12, 1.7 * e), (n, e)]); t = lathe('beam', [(r, 0), (r, 1)], m, (6.5, 11.5, 5), seg=48); t.visible_shadow = False; keyval(t, 'scale', [(1, (1, 1, .01)), (go + 7, (1, 1, .01)), (go + 10, (1, 1, 70))])
        lamp('POINT', (6.5, 9.5, 11), (.15, .42, 1), [(1, 0), (go + 8, 0), (go + 13, 5200), (n, 3800)], 1)
        camera([(1, (-3.5, -12.5, 1.2), (5.6, 10, 7)), (n + 1, (-4.4, -14.5, 1.0), (5.8, 10, 10.5))], n, 24, .0015, [(go, .010, 12)])
    else: camera([(1, (-6.5, -22, 1.3), (3.2, 9, 6.4)), (n + 1, (-5.6, -20, 1.4), (3.6, 9, 7.4))], n, 27, .0015, [(go + 3, .006, 12)])
    finish(**S.look, fog_end=80, bloom=.5)
