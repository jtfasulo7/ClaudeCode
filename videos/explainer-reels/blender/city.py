"""Pripyat the next day: the buses leave in one long line and the windows stay dark. Metres. The avenue runs along y; the plant's smoke stands on the horizon."""
from kit import *
rnd = random.Random(81); U = rnd.uniform


def block(x, y, w, d, floors, M, face):
    """Panel-built slab block: seams, balconies, windows. face: +1 if its front looks towards +x."""
    h = floors * 2.9 + 1; box('slab', (d, w, h), (x, y, h / 2), M['wall'], .05); fx = x + face * d / 2; seams, win, frames, balc, rails, glow = [], [], [], [], [], []
    for k in range(floors + 1): seams.append(((fx + face * .01, y, .9 + k * 2.9), (.05, w, .05)))
    cols = int(w / 3.2)
    for i in range(cols + 1): seams.append(((fx + face * .01, y - w / 2 + i * 3.2, h / 2), (.05, .05, h)))
    for i in range(cols):
        for k in range(floors):
            yy, z = y - w / 2 + 1.6 + i * 3.2, 2.45 + k * 2.9; win.append(((fx + face * .02, yy, z), (.05, 1.7, 1.45))); frames += [((fx + face * .05, yy + q, z), (.05, .06, 1.5)) for q in (-.85, .15, .85)] + [((fx + face * .05, yy, z + q), (.05, 1.75, .06)) for q in (-.73, .73)]
            if i % 3 == 1: balc.append(((fx + face * .55, yy, z - 1.25), (1.1, 2.7, .12))); rails.append(((fx + face * 1.08, yy, z - .75), (.05, 2.7, .95)))
            if rnd.random() < .16: glow.append(((fx + face * .015, yy + U(-.4, .4), z), (.052, U(.4, .8), 1.4)))
    for yy in (y - w / 2, y + w / 2):  # end walls
        s = -1 if yy < y else 1; seams += [((x, yy + s * .01, .9 + k * 2.9), (d, .05, .05)) for k in range(floors + 1)]
    boxes('seams', seams, M['seam'], 0); boxes('win', win, M['pane'], 0); boxes('frames', frames, M['white'], 0); boxes('curtain', glow, M['curtain'], 0); boxes('balc', balc, M['wall'], .02); boxes('rails', rails, M['rail%d' % rnd.randint(0, 1)], .01)
    boxes('rooftop', [((x, y + U(-w / 2.4, w / 2.4), h + .6), (2.4, 3, 1.4)) for _ in range(3)] + [((x, y, h + .12), (d + .3, w + .3, .28))], M['wall'], .03); tubes('aerial', [((x + U(-3, 3), y + U(-w / 2.3, w / 2.3), h), (x + U(-3, 3), y + U(-w / 2.3, w / 2.3), h + U(1.5, 3.5)), .03) for _ in range(6)], M['seam'], 6)


def bus(M):
    """Rounded city bus, nose towards -y. Returns one merged mesh; wheels stay separate so they can turn."""
    P = []; prof = [(-4.6, .45), (-4.75, .9), (-4.7, 1.6), (-4.45, 2.75), (-4.1, 3.0), (4.4, 3.0), (4.65, 2.8), (4.75, 1.2), (4.65, .45)]; w = 1.22; v = [(s * w * (1 if z < 1.7 else .94), y, z) for s in (-1, 1) for y, z in prof]; m = len(prof); f = [tuple(range(m)), tuple(range(2 * m - 1, m - 1, -1))] + [(i, m + i, m + (i + 1) % m, (i + 1) % m) for i in range(m)]; P.append(obj('shell', v, f, M['cream'], bevel=.10))
    P.append(boxes('stripe', [((s * 1.235, 0, 1.12), (.02, 9.2, .42)) for s in (-1, 1)] + [((0, -4.74, 1.12), (2.3, .04, .42))], M['busred'], .005)); P.append(boxes('side', [((s * 1.19, -3.5 + i * 1.12, 2.12), (.05, .96, .82)) for s in (-1, 1) for i in range(8)], M['pane'], .04)); P.append(boxes('front', [((s * .55, -4.60, 2.12), (1.02, .10, .92)) for s in (-1, 1)], M['pane'], .04)); P.append(boxes('rear', [((0, 4.72, 2.15), (1.9, .06, .75))], M['pane'], .04))
    P.append(boxes('bumper', [((0, -4.80, .58), (2.35, .12, .22)), ((0, 4.80, .58), (2.35, .12, .22))], M['seam'], .03)); P.append(tubes('lamps', [((s * .85, -4.78, .95), (s * .85, -4.84, .95), .13) for s in (-1, 1)], M['head'], 20)); P.append(tubes('tail', [((s * .95, 4.76, 1.0), (s * .95, 4.80, 1.0), .09) for s in (-1, 1)], M['tail'], 16)); P.append(boxes('vents', [((0, -2 + i * 2, 3.06), (1.1, .9, .10)) for i in range(3)], M['cream'], .03)); P.append(tubes('arches', [((s * 1.10, y, .52), (s * 1.245, y, .52), .58) for s in (-1, 1) for y in (-3.0, 2.6)], M['seam'], 28))
    P.append(boxes('heads', [((s * .62, -2.9 + i * 1.12, 1.92), (.22, .20, .30)) for s in (-1, 1) for i in range(7)], M['seam'], .09)); return join(P).data


def city(S):
    n = S.n; fresh(n); M = {'wall': mat('wall', (.34, .335, .31), .85, bump=.22, size=3.2, dirt=.28, streak=.30), 'seam': mat('seam', (.05, .052, .055), .8), 'pane': mat('pane', (.035, .050, .060), .06, .3), 'white': mat('white', (.42, .42, .40), .6), 'curtain': mat('curtain', (.34, .28, .20), .9), 'rail0': mat('rail0', (.10, .22, .26), .6, bump=.1, size=1, dirt=.3), 'rail1': mat('rail1', (.36, .24, .10), .6, bump=.1, size=1, dirt=.3), 'cream': mat('cream', (.50, .45, .33), .34, bump=.05, size=1.5, dirt=.35), 'busred': mat('busred', (.40, .045, .03), .36, bump=.05, size=1.2, dirt=.3), 'head': light_mat('head', (1, .86, .62), 9), 'tail': light_mat('tail', (1, .04, .02), 3.5)}
    road = mat('road', (.060, .060, .062), .55, bump=.35, size=3, dirt=.4); kerb = mat('kerb', (.28, .275, .26), .8, bump=.3, size=1.2, dirt=.4); grass = mat('grass', (.055, .085, .028), .95, bump=.9, size=.8, dirt=.5); tyre = mat('tyre', (.015, .015, .016), .8); line = mat('line', (.45, .45, .42), .7, bump=.1, size=.8, dirt=.5)
    box('ground', (900, 900, .2), (0, 260, -.22), grass, 0); box('road', (12, 700, .1), (0, 250, -.05), road, 0); boxes('walks', [((s * 8.6, 250, .04), (4.4, 700, .16)) for s in (-1, 1)], kerb, .03); boxes('dash', [((0, -20 + i * 6, .004), (.14, 2.6, .01)) for i in range(60)], line, 0); boxes('joints', [((s * 8.6, -30 + i * 2, .125), (4.4, .03, .01)) for s in (-1, 1) for i in range(90)], M['seam'], 0)
    for k in range(6): block(-27 - (k % 2) * 4, 18 + k * 46, 38, 12, 9, M, 1); block(27 + (k % 2) * 5, 30 + k * 46, 38, 12, 9 if k % 3 else 16, M, -1)
    for k in range(5): block(-62, 20 + k * 60, 44, 12, 9, M, 1); block(64, 40 + k * 60, 44, 12, 9, M, -1)
    # Street lamps and birches just coming into leaf
    posts = []
    for i in range(16):
        for s in (-1, 1): y = 4 + i * 17; posts += [((s * 6.9, y, 0), (s * 6.9, y, 8), .07), ((s * 6.9, y, 8), (s * 4.9, y, 8.5), .05), ((s * 5.4, y, 8.35), (s * 4.5, y, 8.6), .12)]
    tubes('posts', posts, M['seam'], 10); bark = mat('bark', (.34, .33, .30), .8, bump=.3, size=.5, dirt=.6); leaf = mat('leaf', (.13, .19, .045), .8); trunks, lv, lf = [], [], []
    for _ in range(70):
        s = rnd.choice((-1, 1)); x, y, h = s * U(11.5, 16), U(2, 230), U(5, 9); top = Vector((x + U(-.4, .4), y + U(-.4, .4), h)); trunks.append(((x, y, 0), top, .10)); near = y < 70
        for _ in range(10 if near else 5): q = Vector((x, y, 0)).lerp(top, U(.4, .95)); e = q + Vector((U(-1, 1), U(-1, 1), U(.2, 1.2))) * 1.3; trunks.append((q, e, .022))
        for _ in range(420 if near else 130):
            c = Vector((x, y, h * .72)) + Vector((rnd.gauss(0, .75), rnd.gauss(0, .75), rnd.gauss(0, h * .16))); a = Vector((U(-1, 1), U(-1, 1), U(-1, 1))).normalized() * (.10 if near else .17); b = a.orthogonal(); k = len(lv); lv += [c - a, c + b * .6, c + a]; lf.append((k, k + 1, k + 2))
    tubes('trunks', trunks, bark, 7); obj('leaves', lv, lf, leaf)
    # A slide and a still swing beside the road: the only other things here
    tubes('swing', [((-10.6, y, 0), (-11.4 + s * .9, y, 2.4), .05) for y in (9, 11.6) for s in (0,)] + [((-12.2, y, 0), (-11.4, y, 2.4), .05) for y in (9, 11.6)] + [((-11.4, 9, 2.4), (-11.4, 11.6, 2.4), .05)], M['rail0'], 10)
    for k, y in enumerate((9.8, 10.9)): s = place('seat', None, at=(-11.4, y, 2.4)); tubes('chain', [((0, q, 0), (0, q, -1.75), .012) for q in (-.22, .22)], M['seam'], 6, parent=s); box('plank', (.24, .52, .04), (0, 0, -1.77), M['rail1'], .01, s); drive(s, 'rotation_euler', 1, n, lambda f, k=k: .30 * math.exp(-f / 160) * math.sin(f * .105 + k * 1.4))
    body = bus(M); wheel = join([tubes('tyre', [((-.14, 0, 0), (.14, 0, 0), .48)], tyre, 32, bevel=.04), tubes('hub', [((-.15, 0, 0), (.15, 0, 0), .22)], M['white'], 12)]).data
    for o in list(bpy.data.objects):
        if o.data in (body, wheel): bpy.data.objects.remove(o)
    v = 8.2
    for k in range(26):  # nose to tail, heading away from the camera
        rig = place('bus', body, (2.9 + U(-.12, .12), -12 + k * 13.4 + U(-.8, .8), 0)); rig.rotation_euler.z = math.pi; y0 = rig.location.y; ph = U(0, 6); drive(rig, 'location', 1, n, lambda f, y0=y0: y0 + v * f / 30); drive(rig, 'location', 2, n, lambda f, ph=ph: .018 * math.sin(f * .55 + ph)); drive(rig, 'rotation_euler', 1, n, lambda f, ph=ph: .006 * math.sin(f * .38 + ph))
        for x in (-1.05, 1.05):
            for y in (-3.0, 2.6): w = place('wheel', wheel, (x, y, .48), rig); drive(w, 'rotation_euler', 0, n, lambda f: v * f / 30 / .48)
    # Smoke from the plant on the horizon, low sun, morning haze
    lamp('SUN', (0, 0, 0), (1, .74, .46), 5.2, .012).rotation_euler = (math.radians(66), 0, math.radians(-62)); sky((.62, .50, .38), (.14, .22, .34), .62, bend=.5)
    air((260, 420, 46), (0, 190, 20), .0030, (1, .88, .72), aniso=.7, top=(4, 44)); air((190, 80, 230), (30, 380, 112), .085, (.13, .12, .125), patchy=(.030, .30, .62), drift=(16, 0, 14), n=n, plume=(13, 62, 90))
    camera([(1, (-2.6, -5, 1.0), (1.9, 14, 3.7)), (n * .5, (-2.9, -5.6, 2.9), (1.8, 16, 5.0)), (n + 1, (-3.4, -7, 8.0), (1.8, 26, 8.8))], n, 25, .0015, clip=900); finish(**S.look, fog_end=420, bloom=.3, exposure=.1)
