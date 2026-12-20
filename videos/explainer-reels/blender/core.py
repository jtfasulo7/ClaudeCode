"""Inside the reactor: fuel, control rods, neutrons, xenon. Simplified and not to scale. Metres-ish, z up."""
from kit import *
rnd = random.Random(31); U = rnd.uniform


def fuel_bundle(parts, x, y, z0, z1, r=.42, pins=12):
    """One fuel assembly: a ring of thin rods."""
    for i in range(pins): a = i / pins * math.tau; parts.append(((x + math.cos(a) * r, y + math.sin(a) * r, z0), (x + math.cos(a) * r, y + math.sin(a) * r, z1), .075))
    for i in range(5): a = i / 5 * math.tau; parts.append(((x + math.cos(a) * r * .5, y + math.sin(a) * r * .5, z0), (x + math.cos(a) * r * .5, y + math.sin(a) * r * .5, z1), .075))


def rod(name, x, y, m, length=16, parent=None, bottom=0):
    """Control rod: dark ribbed segments on a thin spine, bottom end at `bottom`."""
    prof = []; seg = 1.9; k = 0
    while k * seg < length: z = k * seg; prof += [(.16, z), (.46, z + .04), (.50, z + .14), (.50, z + seg - .26), (.46, z + seg - .16), (.16, z + seg - .12)]; k += 1
    return lathe(name, [(0, 0)] + [(r, z) for r, z in prof], m, (x, y, bottom), seg=32, parent=parent)


def lattice(S, pairs, center=False, depth=22):
    """Fuel channels in a grid, with a control rod place at every third crossing. The camera stands at -y, outside the grid, unless center. Returns the rod places."""
    steel = mat('steel', (.20, .22, .24), .34, .9, bump=.06, size=.8, dirt=.3); fuel = light_mat('fuel', (.07, .34, 1), 1, soft_edge=1.1); power(fuel, pairs); pins, spacers, free = [], [], []
    for i in range(-4, 5):
        for j in range(-3, 4) if center else range(0, 6):
            x, y = i * 3.0, j * 3.0
            if (i + j) % 3 == 0: free.append((x, y)); continue
            fuel_bundle(pins, x, y, -depth, depth, .55); spacers += [((x, y, z), (x, y, z + .3), .70) for z in range(-depth, depth, 5)]
    tubes('fuel', pins, fuel, 14); tubes('spacers', spacers, steel, 28); plate = []
    if not center:
        for z in (-9.5, 9.5): boxes('plate', [((i * 3.0 - 13.5, 7.5, z), (.12, 18, .25)) for i in range(10)] + [((0, j * 3.0 - 1.5, z), (27, .12, .25)) for j in range(7)], steel, .02)
    return free


def neutrons(n, count, box3, speed, life=None, m=None, size=.075):
    """Bright streaks in straight lines. life(k) gives (start, end) frames."""
    m = m or light_mat('neutron', (.75, .92, 1), 14); me = ball('neutron', size, m, (0, 0, -500), sub=2).data; out = []
    for k in range(count):
        o = place('neutron', me); p = Vector([U(-b, b) for b in box3]); d = Vector((U(-1, 1), U(-1, 1), U(-.45, .45))).normalized(); v = speed * U(.7, 1.3); a, b = life(k) if life else (1, n + 1); a, b = int(a), max(int(a) + 2, int(b)); o.rotation_euler = d.to_track_quat('X', 'Z').to_euler()
        for i in range(3): curve(o, 'location', i, [a, b], [p[i] - d[i] * v * (b - a) / 60, p[i] + d[i] * v * (b - a) / 60])
        fr = [a - 1, a, a + 1, b - 1, b]; vals = [(0, 0, 0), (0, 0, 0), (4.5, .75, .75), (4.5, .75, .75), (0, 0, 0)]
        for i in range(3): curve(o, 'scale', i, fr, [q[i] for q in vals])
        out.append(o)
    return out


def world(low=(.002, .008, .02)): sky(low, low, 1)


def dive(S):
    """Down through the reactor's lid, between the channel caps, into the blue."""
    n = S.n; fresh(n); lattice(S, [(1, 1.0)], center=True); steel = bpy.data.materials['steel']; dark = mat('lid', (.06, .062, .066), .45, .6, bump=.25, size=1.2, dirt=.45); caps = [mat('cap%d' % i, c, .4, .5, bump=.2, size=.5, dirt=.5) for i, c in enumerate([(.28, .29, .27), (.22, .23, .22), (.34, .07, .035), (.05, .19, .12), (.40, .27, .05)])]
    for c in range(5): boxes('cap', [((i * 1.02, j * 1.02, 34.2 + .04 * rnd.randint(0, 3)), (.96, .96, .7)) for i in range(-15, 16) for j in range(-15, 16) if (i, j) not in ((0, 0), (0, -1), (1, 0), (1, -1), (0, 1), (1, 1)) and (i * 7 + j * 13 + i * j) % 11 % 5 == c], caps[c], .05)
    slab = lathe('bore', [(1.55, 33.9), (1.5, 22.5)], dark, (.5, 0, 0), seg=64); tubes('rings', [((.5 + math.cos(a) * 1.5, math.sin(a) * 1.5, z), (.5 + math.cos(a + .2) * 1.5, math.sin(a + .2) * 1.5, z), .06) for z in [23 + k * 1.1 for k in range(10)] for a in [i / 32 * math.tau for i in range(32)]], steel, 8); lathe('plate', [(1.5, 22.4), (40, 22.4)], dark, (.5, 0, 0), seg=64)
    neutrons(n, 90, (8, 8, 14), 12); lamp('AREA', (-8, -6, 46), (.9, .95, .8), 5200, 4, to=(0, 0, 34)); lamp('AREA', (10, 8, 44), (.4, .7, .6), 2200, 6, to=(0, 0, 34)); lamp('POINT', (.5, 0, 18), (.15, .5, 1), 5200, 1.5); lamp('POINT', (.5, 0, 4), (.15, .5, 1), 4200, 2); world()
    air((24, 24, 44), (0, 0, 0), .035, (.25, .6, 1), patchy=(.16, .3, .7), drift=(0, 0, 3), n=n)
    camera([(1, (-4.5, -6, 45), (.4, 0, 34)), (n * .42, (.2, -.8, 38), (.5, 0, 30)), (n * .8, (.5, -.15, 27), (.6, .1, 10)), (n + 1, (.5, -.1, 21.5), (.6, .1, 4))], n, 26, .001, clip=300); finish(**S.look, fog_end=60, bloom=.5, steps=2)


def atoms(S):
    """One uranium nucleus is struck, splits, and its neutrons split the next ones."""
    n = S.n; fresh(n); hit = S.f('splitting') + 6; fly = S.f('neutrons'); second = S.f('split') + 8; third = S.f('atoms', 1) + 6
    warm = room_skin('proton', (.78, .20, .08), .30); cool = room_skin('neutronball', (.20, .30, .42), .30); hot = light_mat('streak', (.75, .92, 1), 16)
    def nucleus(at, start, d, drift):
        """92 + 143 balls is too many to read; 74 packed on two shells. Splits along d at frame start."""
        d = Vector(d).normalized(); pts = []
        for R, c in ((.0, 1), (.52, 12), (.98, 34), (1.22, 28)):
            for i in range(c): z = 1 - 2 * (i + .5) / c; t = i * 2.39996; s = math.sqrt(max(0, 1 - z * z)); pts.append(Vector((s * math.cos(t), s * math.sin(t), z)) * R)
        seeds = [(p, U(0, 6), 1 if p.dot(d) > 0 else -1) for p in pts]
        for p, ph, side in seeds:
            o = ball('nucleon', .345, warm if rnd.random() < .42 else cool, sub=3); fr = list(range(0, n + 2)); rows = []; half = p - d * side * .62
            for f in fr:
                q = f - start; w = f / 30; jig = Vector((math.sin(w * 9 + ph), math.sin(w * 11 + ph * 2), math.sin(w * 10 + ph * 3))) * .028; base = Vector(at) + Vector(drift) * (f / 30)
                if q < 0: rows.append(base + p + jig); continue
                # stretch, neck, then fly apart
                st = smooth(0, 9, q); go = max(0, q - 7) / 30; pos = p + d * p.dot(d) * .55 * st * math.cos(min(q, 9) * .25); part = half * (1 - .10 * smooth(7, 16, q)) + d * side * (.75 + 2.5 * go * (1 - .25 * min(1, go)) + .9 * smooth(6, 10, q)); rows.append(base + pos.lerp(part, smooth(5, 9, q)) + jig * (1 + 3 * math.exp(-q / 14)))
            for i in range(3): curve(o, 'location', i, fr, [x[i] for x in rows])
        b = Vector(at) + Vector(drift) * (start / 30); lamp('POINT', b, (.6, .85, 1), [(1, 0), (start + 4, 0), (start + 7, 5200), (start + 14, 900), (start + 34, 0)], .5)
        for r, e in ((.5, 30), (1.6, 3.2)): fl = light_mat('flash', (.55, .82, 1), 0, see_through=True, soft_edge=2.5); power(fl, [(1, 0), (start + 5, 0), (start + 8, e), (start + 13, e * .3), (start + 22, 0)]); g = ball('flash', r, fl, b, sub=4); keyval(g, 'scale', [(start + 5, (.5, .5, .5)), (start + 22, (3, 3, 3))]); g.visible_shadow = False
        return b
    def shoot(a, b, f0, f1, past=0.0):
        a, b = Vector(a), Vector(b); o = ball('shot', .12, hot, sub=2); o.rotation_euler = (b - a).to_track_quat('X', 'Z').to_euler(); e = b + (b - a) * past; f2 = f1 + (f1 - f0) * past
        for i in range(3): curve(o, 'location', i, [f0, f2], [a[i], e[i]]); curve(o, 'scale', i, [f0 - 1, f0, f2, f2 + 1], [0, (3.2, .8, .8)[i], (3.2, .8, .8)[i], 0])
        return o
    A = (0, 0, 0); c0 = nucleus(A, hit, (.75, .2, .62), (0, 0, 0)); B, C, D_ = (3.4, 7, 3.6), (-3.6, 8, .6), (2.4, 9.5, -4.2); b1 = nucleus(B, second, (.2, .5, .85), (-.1, 0, 0)); c1 = nucleus(C, second + 5, (.9, .3, -.2), (.1, 0, .05)); d1 = nucleus(D_, third, (-.5, .2, .8), (0, 0, .08))
    shoot((-5.5, -13, 1.6), c0, hit - 26, hit + 2); mid = fly - 2
    for to, t1 in ((b1, second), (c1, second + 5), (d1, third)): shoot(c0, to, hit + 8, t1)
    for b, t in ((b1, second), (c1, second + 5), (d1, third)):
        for _ in range(3): shoot(b, b + Vector((U(-1, 1), U(-1.2, .3), U(-1, 1))).normalized() * 16, t + 8, t + 46)
    # Far away: the glow of the fuel
    pins = []
    for x, y in ((-16, 26), (-7, 33), (4, 30), (14, 27), (22, 34), (-25, 36)): fuel_bundle(pins, x, y, -40, 40, 1.7, 14)
    tubes('fuel', [(a, b, .3) for a, b, _ in pins], light_mat('far', (.04, .20, .7), .5, soft_edge=1.3), 10); rnd.seed(5); neutrons(n, 60, (18, 10, 14), 10, m=light_mat('dust', (.5, .8, 1), 5), size=.04)
    lamp('AREA', (-7, -8, 9), (1, .93, .85), 1500, 4, to=A); lamp('AREA', (9, 2, -6), (.25, .55, 1), 900, 5, to=A); lamp('AREA', (2, 18, 16), (.25, .5, 1), 1500, 8, to=(0, 8, 0)); world()
    air((60, 60, 50), (0, 14, 0), .012, (.3, .6, 1), patchy=(.07, .35, .7), drift=(2, 0, 1), n=n)
    camera([(1, (3.6, -12.5, 2.0), (0, 0, .3)), (hit, (1.4, -8.0, .8), (0, 0, .1)), (fly - 4, (.2, -9.6, .5), (0, .6, .1)), (second, (-1.0, -9.5, 1.6), (.3, 7, .6)), (n + 1, (-.2, -11.5, 2.6), (.3, 7.5, .4))], n, 30, .002, [(hit + 5, .004, 7)], fstop=.22, focus=[(1, 12.8), (hit, 8.5), (fly, 10), (second, 17), (n, 20)]); finish(**S.look, fog_end=70, bloom=.5)


def room_skin(name, color, rough):
    m = mat(name, color, rough, bump=.10, size=.8, dirt=.35); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Coat Weight'].default_value = .35; b.inputs['Coat Roughness'].default_value = .2; return m


def soak(S):
    """Control rods slide in; neutrons that meet them are gone, and the glow falls."""
    n = S.n; fresh(n); a, b = S.f('control'), S.f('up'); free = lattice(S, [(1, .95), (a + 10, .95), (b + 4, .22), (n, .2)]); boron = mat('boron', (.10, .105, .11), .30, .85, bump=.1, size=.7, dirt=.35)
    for x, y in free: o = rod('rod', x, y, boron, 26); lag = U(0, 7); drive(o, 'location', 2, n, lambda f, lag=lag: mix(11, -9, smooth(a - 6 + lag, b + 6 + lag, f) ** .9))
    neutrons(n, 190, (8, 8, 7), 15, life=lambda k: (U(-40, n * .4), 0) if k < 0 else (lambda s: (s, s + U(18, 46) * (1 if s < a + 12 else .45)))(U(-20, n * (1 if k % 4 == 0 else .55))))
    lamp('POINT', (1.5, -1.5, 1), (.16, .5, 1), [(1, 1500), (a + 10, 1500), (b + 4, 400), (n, 350)], 1.5); lamp('POINT', (-4.5, 4.5, -3), (.16, .5, 1), [(1, 1500), (a + 10, 1500), (b + 4, 400), (n, 350)], 2); lamp('AREA', (-7, -11, 10), (.75, .88, 1), 2600, 3, to=(0, 0, 0)); world()
    air((40, 24, 40), (0, 4, 0), .02, (.25, .6, 1), patchy=(.16, .3, .7), drift=(0, 0, 2), n=n); camera([(1, (4.6, -13, 4.2), (.6, 1.5, 1.6)), (n + 1, (2.6, -11.2, .6), (.3, 1.5, -.6))], n, 25, .0015); finish(**S.look, fog_end=45, bloom=.5)


def xenon(S):
    """A heavy gas seeps between the fuel and swallows the neutrons; the core goes nearly dark."""
    n = S.n; fresh(n); a, b, c = S.f('gas'), S.f('soaking'), S.f('choking'); lv = [(1, 1.0), (a, 1.0), (b, .55), (c, .16), (c + 14, .05), (n, .04)]; free = lattice(S, [(f, .8 * v) for f, v in lv]); boron = mat('boron', (.10, .105, .11), .30, .85, bump=.1, size=.7, dirt=.35); [rod('rod', x, y, boron, 26, bottom=6.5) for x, y in free]
    air((34, 20, 30), (0, 6, 0), .10, (.30, .42, .12), patchy=(.22, .46, .66), drift=(1.5, -2.5, 4), n=n, glow=((.30, .46, .06), .16)); air((40, 14, 40), (0, -7, 0), .012, (.25, .6, 1))
    gasball = room_skin('xenon', (.13, .19, .035), .22); halo = light_mat('halo', (.40, .70, .08), .10, see_through=True, soft_edge=1.6); atoms_ = []
    for k in range(64):
        p = Vector((U(-6, 6), U(-3.5, 8), U(-8, 8))); t = a - 10 + k / 64 * (c - a) + U(0, 8); root = place('xe', None); s = U(.34, .62)
        for i in range(7): z = 1 - 2 * (i + .5) / 7; q = math.sqrt(1 - z * z); ball('xeb', .62, gasball, (q * math.cos(i * 2.4) * .55, q * math.sin(i * 2.4) * .55, z * .55), root, sub=2)
        h = ball('halo', 1.9, halo, (0, 0, 0), root, sub=3); h.visible_shadow = False; ph = U(0, 6)
        for i in range(3): drive(root, 'location', i, n, lambda f, i=i, p=p, ph=ph: p[i] + .25 * math.sin(f / 30 * .9 + ph + i * 2)); drive(root, 'scale', i, n, lambda f, t=t, s=s: s * smooth(t, t + 16, f) + .0001)
        atoms_.append((p, t))
    hot = light_mat('neutron', (.75, .92, 1), 14); me = ball('neutron', .075, hot, (0, 0, -500), sub=2).data
    for k in range(150):  # neutrons fly into the nearest xenon and vanish
        p, t = rnd.choice(atoms_); d = Vector((U(-1, 1), U(-1, 1), U(-.5, .5))).normalized(); s = int(U(-10, c + 6)); L = int(U(14, 26)); far = 5.5; o = place('neutron', me); end = p if s + L > t + 8 else p + d * far; o.rotation_euler = d.to_track_quat('X', 'Z').to_euler()
        for i in range(3): curve(o, 'location', i, [s, s + L], [p[i] - d[i] * far, end[i]]); curve(o, 'scale', i, [s - 1, s, s + L - 1, s + L], [0, (4.5, .75, .75)[i], (4.5, .75, .75)[i], 0])
    k = lambda e: [(f, e * v) for f, v in lv]; lamp('POINT', (1.5, -1.5, 1), (.16, .5, 1), k(1500), 1.5); lamp('POINT', (-4.5, 4.5, -3), (.16, .5, 1), k(1500), 2); lamp('AREA', (-5, -11, 12), (.75, .9, .8), [(1, 2200), (c, 1500), (n, 900)], 3, to=(0, 0, 0)); lamp('AREA', (7, -8, -6), (.5, .8, .2), [(1, 0), (a, 0), (b, 1800), (c, 1300), (n, 800)], 4, to=(0, 0, 0)); world()
    camera([(1, (2.4, -11.4, .8), (.3, 1.5, -.4)), (b, (-.6, -10.2, .2), (.1, 1.2, .2)), (n + 1, (-2.2, -8.8, -.4), (.2, 1, .5))], n, 26, .0015); finish(**S.look, fog_end=45, bloom=.5)


def whole(S, levels):
    """The entire core in one look: 211 control rods over a low disc of fuel glow."""
    frame = mat('frame', (.10, .11, .12), .4, .8, bump=.1, size=.8, dirt=.35); bed = light_mat('bed', (1, 1, 1), 1, per_object=True, soft_edge=.9); spots = []
    g = [(i * 1.5, j * 1.5) for i in range(-9, 10) for j in range(-9, 10)]; g.sort(key=lambda p: math.hypot(*p) + .001 * math.atan2(p[1], p[0])); spots = g[:211]; rad = 13.2
    for x in range(-17, 18):
        for y in range(-17, 18):
            p = (x * .75, y * .75)
            if math.hypot(*p) > 12.9 or (x % 2 == 0 and y % 2 == 0): continue
            if not BED: t0 = tubes('fuel', [((0, 0, -9), (0, 0, 0), .15)], bed, 16); t0.hide_render = True; BED['m'] = t0.data
            o = place('fuel', BED['m'], (*p, 0)); k = U(.6, 1.25)
            for f, v, c in levels: o.color = (*c, v * k * (1.25 - .05 * math.hypot(*p))); o.keyframe_insert('color', frame=f)
    lathe('vessel', [(rad + .2, -9.4), (rad + .2, -.3), (rad + .55, .05), (rad + 1.5, .05), (rad + 1.5, -9.4)], frame, seg=128); lathe('ring', [(rad + .25, .1), (rad + .25, .35), (rad + .6, .35), (rad + .6, .1)], frame, seg=128); lathe('floor', [(0, -9.5), (60, -9.5)], mat('floor', (.03, .032, .036), .28, bump=.1, size=3, dirt=.5), seg=64); return spots, frame


BED = {}


def cap_rod(x, y, dark, tip):
    """Rod with a lit head so every one can be counted."""
    o = tubes('rod', [((0, 0, -8.5), (0, 0, 6.4), .27)], dark, 20, (x, y, 0)); t = tubes('tip', [((0, 0, 6.4), (0, 0, 6.75), .30)], tip, 20, parent=o); return o, t


def pull(S):
    """Rods leave the core until only eight are left in."""
    n = S.n; fresh(n); BED.clear(); a, fif, eig = S.f('pulled'), S.f('fifteen'), S.f('eight'); blue, warm = (.10, .34, .9), (.9, .30, .06)
    spots, frame = whole(S, [(1, .5, blue), (a, .5, blue), (fif, .42, (.20, .22, .42)), (eig - 14, .5, (.62, .20, .08)), (eig, 1.0, (.95, .24, .03)), (n, 1.15, (1, .25, .03))]); dark = mat('boron', (.15, .16, .17), .28, .9, bump=.08, size=.8, dirt=.3); tip = light_mat('tip', (1, 1, 1), 1, per_object=True)
    stay = [40, 63, 88, 97, 121, 140, 166, 183]; late = [12, 52, 75, 108, 133, 158, 196]; order = [i for i in range(211) if i not in stay and i not in late]; rnd.shuffle(order); when = {i: a - 4 + (k / len(order)) ** .75 * (fif - a - 14) for k, i in enumerate(order)}; when.update({i: fif + 8 + k * (eig - fif - 16) / 7 for k, i in enumerate(late)})
    for i, (x, y) in enumerate(spots):
        o, t = cap_rod(x, y, dark, tip); t.color = (.75, .9, 1, 1.1); t.keyframe_insert('color', frame=1)
        if i in stay:
            for f, c in ((eig - 8, (.75, .9, 1, 1.3)), (eig, (1, .75, .4, 8)), (n, (1, .7, .35, 6))): t.color = c; t.keyframe_insert('color', frame=f)
            continue
        s = when[i]; d = U(15, 22); drive(o, 'location', 2, n, lambda f, s=s, d=d: 17.5 * smooth(s, s + d, f)); t.keyframe_insert('color', frame=max(2, int(s + d * .5))); t.color = (.2, .25, .3, 0); t.keyframe_insert('color', frame=int(s + d))
        for q in range(3): curve(o, 'scale', q, [int(s + d), int(s + d) + 1], [1, 0])
    lamp('AREA', (-16, -18, 24), (.7, .85, 1), 9000, 8, to=(0, 0, 0)); lamp('AREA', (20, 8, 14), (.35, .6, 1), 5200, 8, to=(0, 0, 0)); lamp('POINT', (0, 0, 1.5), (1, .40, .12), [(1, 0), (fif, 150), (n, 1600)], 4); world((.004, .007, .014)); air((60, 60, 30), (0, 0, 5), .008, (.5, .7, 1), patchy=(.08, .35, .7), drift=(2, 0, 1), n=n)
    camera([(1, (3, -22, 13), (0, 0, 2.6)), (fif, (-8, -23, 19), (0, 0, .8)), (n + 1, (-9.5, -15, 22), (0, .5, 0))], n, 27, .0015); finish(**S.look, fog_end=70, bloom=.5)


def drop(S):
    """Every rod starts down at once."""
    n = S.n; fresh(n); BED.clear(); a = S.f('start'); warm = (1, .24, .03); spots, frame = whole(S, [(1, 1.1, (1, .25, .03)), (n, 1.5, warm)]); dark = mat('boron', (.15, .16, .17), .28, .9, bump=.08, size=.8, dirt=.3); tip = light_mat('tip', (.75, .9, 1), 1.4)
    for x, y in spots: o, t = cap_rod(x, y, dark, tip); lag = U(0, 4); drive(o, 'location', 2, n, lambda f, lag=lag: 11.6 - 1.35 * max(0, f - a + 3 - lag) / 30 * min(1, max(0, f - a + 3 - lag) / 14) * 2.4)
    lamp('AREA', (-16, -18, 24), (.7, .85, 1), 9000, 8, to=(0, 0, 6)); lamp('AREA', (20, 8, 14), (.35, .6, 1), 5200, 8, to=(0, 0, 6)); lamp('POINT', (0, 0, 1), (1, .42, .3), 3200, 4); world((.004, .007, .014)); air((60, 60, 30), (0, 0, 5), .008, (.6, .7, 1), n=n)
    camera([(1, (-6, -17.5, 4.6), (0, 0, 8.2)), (n + 1, (-4.6, -16.2, 2.6), (0, 0, 4.6))], n, 25, .0015, [(a, .0012, 14)]); finish(**S.look, fog_end=70, bloom=.5)
