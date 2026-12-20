"""The Trojan Horse film, shot by shot. Outside Troy is -y, inside is +y. Helmets, backs, distance or darkness keep every face unseen."""
from bronze import *
POSE['fallen'] = {**legs(6, 10, 16, 40), 'head': (-10, 0, 20), 'armL': (24, 60, 0), 'foreL': (20, 0, 0), 'armR': (40, -50, 0), 'foreR': (30, 0, 0), 'fly': (88, .16)}
MOON = (.46, .60, 1.0); SEC = lambda f: f / 30


def sunlamp(color, e, tilt, turn, soft_=.01):
    l = lamp('SUN', (0, 0, 0), color, e, soft_); l.rotation_euler = (R(tilt), 0, R(turn)); return l


def toward(tilt, turn):
    """Direction in the sky that a sunlamp with this tilt and turn shines from."""
    return Euler((R(tilt), 0, R(turn))).to_matrix() @ Vector((0, 0, 1))


def nightsky(n, tilt=52, turn=200, e=1.5, disc=9000): sunlamp(MOON, e, tilt, turn); heaven((.018, .030, .062), (.003, .006, .018), 1, (toward(tilt, turn), (.8, .9, 1), disc, 5), ((.05, .065, .10), .50, .74), stars=.8, n=n)
def look(S, **k): finish(**{**dict(bloom=.35, threshold=1.1, fog_end=90), **k}, **S.look)


def hill(x, y): return 11 * smooth(58, 92, y) + .35 * rough(x, y, .5, .12)
def town(M, rnd, lit=.10, y0=9, y1=88, half=46, skip=lambda x, y: False, glow=None):
    """Troy behind its wall: lanes of houses, an open square at y 42, the palace above."""
    sp = []
    for y in range(y0, y1, 8):
        for x in range(-half, half + 1, 8):
            a, b = x + rnd.uniform(-1.3, 1.3), y + rnd.uniform(-1.2, 1.2)
            if abs(a) < 6.5 and y < 60 or math.hypot(a, b - 42) < 17 or skip(a, b): continue
            sp.append((a, b))
    city(M, rnd, sp, hill, lit, glow); palace(M, (0, 100, 12), rnd); ground('townground', hill, -70, 70, -8, 120, 1.6, M['dust'])


def midnight(S):
    """Over the wall and down to the square, where the horse stands among sleeping houses."""
    n = S.n; fresh(n); M = kitmats(); rnd = random.Random(2); town(M, rnd, .07); walls(M, rnd, 0, -56, 56); box('plain', (400, 220, .2), (0, -110, -.25), M['dust'], 0); horse(M, (0, 42, 0), 180, garland=True); F = firemat(n)
    for i, (x, y) in enumerate(((-9, 33), (9, 33), (-10, 50), (10, 50), (-5, 14), (5, 22))): tubes('post', [((x, y, 0), (x, y, 1.7), .05)], M['old'], 8); flame(F, (x, y, 1.65), .75, n, i); firelight((x, y, 2.3), 260, n, i)
    firelight((-3.5, 34.5, 2.2), 620, n, 7, .5); lamp('AREA', (12, 34, 13), (.5, .65, 1), 1500, 4, (0, 42, 5)); nightsky(n, 56, 62, 1.9); air((130, 150, 26), (0, 45, 12), .0045, (.5, .62, 1), patchy=(.05, .35, .70), drift=(6, 0, 0), n=n); camera([(1, (-13, -30, 25), (0, 30, 6)), (n * .5, (-8, -3, 17), (0, 40, 5)), (n, (-5.6, 22, 5.2), (0, 42, 5.4))], n, 32, .0012); look(S, fog_end=140)


def belly(S):
    """Inside: moonlight through the seams, bronze, held breath."""
    n = S.n; fresh(n); M = kitmats(); T = {'a': man('greek', M, 'red', None, False), 'b': man('greek', M, 'blue', None, False, 'cream')}; crew = []
    planked('barrel', *BARREL, 26, M['wood'], gap=.13, seed=3); planked('neck', *NECK, 18, M['wood'], gap=.11, seed=4); beams('deck', [((x * .21, -2.5, 3.52), (x * .21, 2.3, 3.52), .20, .05) for x in range(-5, 6)], M['old'])
    for y in (-1.9, -.7, .5, 1.6): hose('rib', [(1.22 * math.cos(a), y, 4.62 + 1.22 * math.sin(a)) for a in [i / 14 * math.tau for i in range(14)]], .055, M['old'], closed=True)
    for i in range(8): s = -1 if i % 2 else 1; y = -.35 + (i // 2) * .74 + .2 * (s > 0); m = Man('m%d' % i, [(0, s * .70, y)], [(-2, 'crouch', (90 if s > 0 else -90) + 14 * math.sin(i * 2.3))]); crew.append(('ab'[(i * 7 // 3) % 2], m, .92))
    for r in troop(S, T, crew): r.delta_location.z = 3.56
    hide(*T.values()); boxes('swords', [((.30 * (-1) ** i, -1.0 + i * .5, 3.60), (.045, .62, .012)) for i in range(6)], M['bronze'], .004); sunlamp(MOON, 46, 42, 118, .004); sunlamp((.4, .5, 1), 9, 24, 250, .004); sky((.01, .016, .035), (.008, .012, .03), 1)
    lamp('AREA', (0, -2.3, 5.3), (.40, .52, 1), 26, 1.2, (0, .8, 4.1)); lamp('POINT', (0, 2.1, 4.9), (.5, .62, 1), 18, .3); air((2.5, 5.2, 2.5), (0, -.1, 4.6), .045, (.7, .8, 1), patchy=(1.6, .25, .7), drift=(.2, .5, .1), n=n, aniso=.3)
    camera([(1, (.05, -2.45, 4.85), (0, 1.4, 4.20)), (n, (-.04, -2.05, 4.72), (.1, 1.4, 4.2))], n, 22, .004); look(S, fog_end=14, exposure=.3)


def gaze(S, end=False):
    """The horse's head by moonlight. At the very end something inside it looks back."""
    n = S.n; fresh(n); M = kitmats(); M['eye'] = light_mat('eyeglow', (1, .42, .10), 0) if end else mat('eye', (.012, .008, .006), .04); rnd = random.Random(5); horse(M, garland=end); box('floor', (200, 200, .2), (0, 0, -.1), M['dust'], 0); F = firemat(n)
    if end: walls(M, rnd, -19, -40, 40, gate=(0, 5, 5.4)); p = S.f('gift'); power(M['eye'], [(1, 0), (p - 6, 0), (p + 8, 7), (n, 7)]); fr = [(1, (3.6, 14.5, 2.2), (0, 2.5, 5.4)), (n * .55, (2.9, 10.6, 5.6), (.2, 4.0, 7.2)), (n, (2.0, 7.2, 8.1), (.42, 4.05, 8.42))]
    else: city(M, rnd, [(x, y) for x in range(-36, 37, 8) for y in (-16, -24, -33)], lit=.08); fr = [(1, (2.7, 9.6, 5.3), (.1, 4.2, 7.6)), (n, (2.3, 8.3, 6.4), (.2, 4.1, 8.1))]
    for i, (x, y) in enumerate(((-5, 3), (6.5, -3))): flame(F, (x, y, 1.6), .8, n, i); tubes('post', [((x, y, 0), (x, y, 1.7), .05)], M['old'], 8); firelight((x, y, 2.4), 420, n, i)
    nightsky(n, 50, 218 if end else 60, 2.6); lamp('AREA', (6, 8, 9), (.5, .65, 1), 260, 3, (0, 3.5, 7.5)); air((60, 60, 22), (0, 0, 11), .008, (.5, .62, 1), patchy=(.12, .3, .7), drift=(3, 1, 0), n=n); camera(fr, n, 34 if end else 32, .002, fstop=2.8 if end else 4); look(S, fog_end=70)


def gift(S): gaze(S, True)


def helen(S):
    """One ship runs for Troy into the setting sun."""
    n = S.n; fresh(n); M = kitmats(); sea(n, 60, 6, 9, .75, (0, 60, 0), color=(.012, .035, .05)); sh, banks = shipmesh(M, 'cream', 'red', True); v = 2.6; drive(sh, 'location', 1, n, lambda f: v * SEC(f)); drive(sh, 'location', 2, n, lambda f: .12 * math.sin(f * .045)); drive(sh, 'rotation_euler', 0, n, lambda f: .028 * math.sin(f * .05 + 1)); drive(sh, 'rotation_euler', 1, n, lambda f: .035 * math.sin(f * .037))
    for b, s in zip(banks, (-1, 1)): drive(b, 'rotation_euler', 0, n, lambda f: .055 * math.sin(f * .13)); drive(b, 'rotation_euler', 1, n, lambda f, s=s: s * .05 * math.cos(f * .13))
    w, t = man('robe', M, 'cream', None, False), man('trojan', M, 'blue', None, False); rower = man('trojan', M, 'ochre', None, False); G = {'w': w, 't': t}; c = [('w', Man('helen', [(0, .34, -5.6)], [(-2, 'stand', 18)]), .97), ('t', Man('paris', [(0, -.30, -5.5)], [(-2, 'guard', -10)]), 1.02)]
    for r in troop(S, G, c): r.parent = sh; r.delta_location.z = .78
    sit = statue(rower, 'sit')
    for k in range(10):
        for s in (-1, 1): o = place('rower', sit, (s * .62, k * .95 - 4.2, .42), sh); o.rotation_euler.z = math.pi
    hide(w, t, rower); sunlamp((1, .52, .22), 4.2, 82, 168, .02); heaven((.95, .42, .16), (.10, .15, .34), 1, (toward(84, 168), (1, .62, .28), 900, 6), ((.85, .30, .16), .44, .72), bend=.45, n=n); lamp('SUN', (0, 0, 0), (.4, .5, .9), .5, .5).rotation_euler = (R(35), 0, R(-40)); air((160, 220, 22), (0, 70, 11), .0022, (1, .7, .5), n=n)
    camera([(1, (6.6, -14.5, 2.4), (0, 1.5, 3.2)), (n, (4.6, -14.5 + v * SEC(n) + 4.6, 3.2), (0, v * SEC(n) + 3, 3.4))], n, 30, .003); look(S, fog_end=160, exposure=-.1)


def fleet(S, night=False):
    """A thousand ships. By night they come round the headland and turn for Troy."""
    n = S.n; fresh(n); M = kitmats(); sea(n, 90, 8, 8, .9 if not night else .6, (0, 190, 0), color=(.012, .05, .07) if not night else (.006, .014, .03)); rnd = random.Random(8); kinds = []
    for a, b in ((('cream', 'red'), ('cream', 'cream'), ('ochre', 'cream')) if not night else (('cream', 'cream'), ('blue', 'blue'))): r, _ = shipmesh(M, a, b, True, False); kinds.append(merged(r))
    if not night:
        root = place('fleet', None); drive(root, 'location', 1, n, lambda f: 3.4 * SEC(f))
        for j in range(34):
            for i in range(-14, 15):
                x, y = i * 15 + rnd.uniform(-4, 4) + (j % 2) * 7, j * 22 + rnd.uniform(-6, 6) - 20; o = place('ship', kinds[rnd.randrange(3)], (x, y, rnd.uniform(-.1, .15)), root); o.rotation_euler = (rnd.uniform(-.03, .03), rnd.uniform(-.04, .04), rnd.uniform(-.06, .06)); o.scale = (1.15,) * 3
        sunlamp((1, .83, .62), 3.8, 62, 140, .01); heaven((.78, .70, .62), (.12, .24, .46), 1, (toward(66, 140), (1, .85, .6), 600, 2), ((.95, .90, .84), .46, .70), n=n); air((420, 760, 40), (0, 330, 18), .0011, (.95, .9, .85), n=n); camera([(1, (3, -46, 9), (0, 40, 3)), (n, (10, -22, 46), (0, 120, 0))], n, 30, .0015); look(S, fog_end=420); return
    g = lambda x, y: -2 + 34 * math.exp(-((x + 92) / 62) ** 2 - ((y - 80) / 55) ** 2) * (1 + .5 * noise.noise((x * .05, y * .05, 2)) + .22 * noise.noise((x * .15, y * .15, 5))); ground('island', g, -230, -18, -40, 220, 2.2, mat('isle', (.05, .055, .045), .95, bump=1, size=3, dirt=.5)); go = S.f('turned')
    for k in range(64):
        j, i = divmod(k, 8); x, y = 14 + i * 17 + rnd.uniform(-4, 4) - j * 7, 18 + j * 27 + rnd.uniform(-5, 5); o = place('ship', kinds[k % 2], (x, y, 0)); late = (i + j) * 1.6; o.rotation_euler.y = rnd.uniform(-.03, .03)
        drive(o, 'rotation_euler', 2, n, lambda f, late=late: R(mix(-80, 168, smooth(go - 46 + late, go + 26 + late, f)))); drive(o, 'location', 1, n, lambda f, y=y: y - 3.0 * SEC(max(0, f - go + 18)) * smooth(go - 18, go + 22, f)); drive(o, 'location', 0, n, lambda f, x=x: x - 1.4 * SEC(min(f, go))); ball('lantern', .16, light_mat('lan', (1, .5, .14), 14), (0, 8.0, 3.0), o)
    nightsky(n, 64, 196, 2.6, 3000); air((420, 420, 30), (0, 160, 13), .0016, (.5, .65, 1), n=n); camera([(1, (22, -34, 8), (6, 40, 4)), (n, (16, -25, 6.5), (10, 40, 4))], n, 30, .003); look(S, fog_end=260, exposure=.35)


def turn(S): fleet(S, True)


def army(S, M, rnd, figs, spots, pose='guard', turn_=0):
    """Rows of still soldiers behind the moving ones."""
    st = [statue(f, pose) for f in figs]
    for x, y in spots: o = place('soldier', st[rnd.randrange(len(st))], (x, y, 0)); o.rotation_euler.z = R(turn_ + rnd.uniform(-9, 9)); o.scale = (rnd.uniform(.94, 1.05),) * 3


def siege(S):
    """Years pass across the wall: the sun races, the attack never gets in."""
    n = S.n; fresh(n); M = kitmats(); rnd = random.Random(3); walls(M, rnd, 0, -50, 50, h=9.5); leaves(M, 0, -1.2, 4.6, 5.2); ground('plain', lambda x, y: rough(x, y, .25, .10), -60, 60, -70, 4, .8, M['dust']); city(M, rnd, [(x, 14 + 6 * (i % 2)) for i, x in enumerate(range(-44, 45, 7))], lambda x, y: 3.5, 0); palace(M, (0, 60, 15), rnd)
    figs = {'a': man('greek', M, 'red', 'spear'), 'b': man('greek', M, 'blue', 'spear', True, 'cream')}; crew = []
    for i in range(12): x = -6.5 + i * 1.15 + rnd.uniform(-.3, .3); y = -30 - 2.2 * (i % 3) + rnd.uniform(-.5, .5); crew.append(('ab'[i % 2], Man('g%d' % i, [(0, x, y), (SEC(n) + 1, x * .85, y + 4.4 * (SEC(n) + 1))], [(-2, 'carry')]), 1))
    troop(S, figs, crew); army(S, M, rnd, figs.values(), [(x + rnd.uniform(-.3, .3), y) for y in (-12, -10.4, -8.8) for x in [k * 1.5 - 24 for k in range(33)] if abs(x) > 5], 'charge'); hide(*figs.values()); arrows = []
    for i in range(70):
        x, y, t0 = rnd.uniform(-14, 14), rnd.uniform(-34, -14), rnd.uniform(-12, n); o = tubes('arrow', [((0, -.4, 0), (0, .4, 0), .013)], M['old'], 5); a, b = Vector((x * 1.1, -1, 11)), Vector((x, y, 0))
        for k in range(3): drive(o, 'location', k, n, lambda f, k=k, a=a, b=b, t0=t0: arc(a, b, max(0, min(1, (f - t0) / 34)), 0, 1, 3.2)[k])
        drive(o, 'rotation_euler', 0, n, lambda f, t0=t0: mix(R(-20), R(52), max(0, min(1, (f - t0) / 34)))); o.rotation_euler.z = math.pi
    sun = sunlamp((1, .84, .62), 3.6, 50, 40); drive(sun, 'rotation_euler', 2, n, lambda f: R(-75 + 150 * ((f / n * 2.0) % 1))); drive(sun, 'rotation_euler', 0, n, lambda f: R(72 - 34 * math.sin(math.pi * ((f / n * 2.0) % 1)))); drive(sun.data, 'energy', 0, n, lambda f: 4.4 * math.sin(math.pi * ((f / n * 2.0) % 1)) ** .6 + .05)
    b = heaven((.66, .56, .44), (.16, .26, .44), .8, None, ((.85, .78, .68), .45, .70), n=n * 9); drive(b.inputs[1], 'default_value', 0, n, lambda f: .12 + .75 * math.sin(math.pi * ((f / n * 2.0) % 1))) if False else None
    air((130, 80, 14), (0, -30, 7), .006, (1, .86, .66), patchy=(.10, .30, .7), drift=(14, 2, 0), n=n); camera([(1, (1.5, -41, 1.7), (0, -8, 5.2)), (n, (.2, -33, 2.4), (0, -2, 6.0))], n, 30, .006); look(S, fog_end=90)


def achilles(S):
    """The greatest of them, down in the dust, an arrow in his heel."""
    n = S.n; fresh(n); M = kitmats(); rnd = random.Random(6); g = man('greek', M, 'red', None, True); m = Man('ach', [(0, 0, 0)], [(-2, 'fallen')]); troop(S, {'g': g}, [('g', m, 1)]); hide(g); heel = m.point(0, 'shinR', (.12, -.05, .07)); tubes('arrow', [(heel, heel + Vector((.16, .50, .42)), .009)], M['old'], 8); d = Vector((.16, .50, .42)).normalized(); boxes('fletch', [(heel + Vector((.16, .50, .42)) - d * k, (.012, .05, .05)) for k in (.02, .06, .10)], M['cream'], 0)
    ground('dust', lambda x, y: rough(x, y, .08, .5), -20, 20, -24, 14, .25, M['dust']); walls(M, rnd, -20, -40, 40, None, 9.5); stones(rnd, M, 160, (-5, 5, -7, 5), (.03, .14))
    sunlamp((1, .62, .34), 4.2, 72, 215); heaven((.80, .46, .26), (.18, .20, .32), .8, None, ((.7, .36, .22), .42, .70), n=n); air((50, 50, 8), (0, -5, 4), .016, (1, .72, .5), patchy=(.3, .25, .7), drift=(3, 0, 0), n=n)
    h = tuple(heel); camera([(1, (h[0] + .95, h[1] + 1.25, .42), (h[0] - .05, h[1] - .15, .22)), (n, (h[0] + .75, h[1] + 1.42, .36), (h[0] - .08, h[1] - .3, .25))], n, 32, .004, fstop=2.8, focus=[(1, 1.45), (n, 1.6)]); look(S, fog_end=40)


def plan(S):
    """Odysseus's idea on a table of sand: a ring of stones, little men inside, and one small horse."""
    n = S.n; fresh(n); M = kitmats(); rnd = random.Random(4); r, _, _ = horse(M); toy = merged(r); piece = place('toy', toy); piece.scale = (.030,) * 3; k = {'t': man('trojan', M, 'blue', None, False), 'g': man('greek', M, 'red', 'spear')}; ti, gr = statue(k['t'], 'guard'), statue(k['g'], 'guard'); hide(*k.values()); clay = mat('clay', (.40, .21, .11), .85, bump=.6, size=.05, dirt=.3)
    ground('tablesand', lambda x, y: .006 * noise.noise((x * 7, y * 7, 1)) + .0015 * noise.noise((x * 40, y * 40, 1)) - .012 * math.exp(-((x) / .035) ** 2) * (y < -.12), -.95, .95, -.95, .95, .012, M['sand']); beams('rim', [((-1, s, 0), (1, s, 0), .09, .12) for s in (-1, 1)] + [((s, -1, 0), (s, 1, 0), .09, .12) for s in (-1, 1)], M['old']); st = []
    for i in range(64):
        a = i / 64 * math.tau - math.pi / 2; q = min(abs(a + math.pi / 2), abs(a - 1.5 * math.pi))
        if q > .20: st += [((.48 * math.cos(a), .22 + .40 * math.sin(a), .035 + z * .045), (.042, .042, .042)) for z in (0, 1)]
    boxes('ring', st, M['stone'], .010); boxes('huts', [((x, .22 + y, .03), (.07, .065, .07)) for x, y in ((-.25, .16), (-.12, .25), (.08, .27), (.25, .15), (-.28, -.02), (.29, -.04), (.0, .13))], clay, .006)
    for i, (x, y) in enumerate(((-.12, .05), (.10, .06), (-.20, -.10), (.19, -.12), (.02, -.02), (-.07, -.14), (.12, -.2))): o = place('tm', ti, (x, .22 + y, .0)); o.scale = (.055,) * 3; o.rotation_euler.z = math.pi + rnd.uniform(-.5, .5)
    for i in range(14): o = place('gm', gr, (-.52 + i * .08, -.62 - .05 * (i % 2), 0)); o.scale = (.055,) * 3
    a, b = S.f('he'), S.f('behind'); drive(piece, 'location', 1, n, lambda f: mix(-.46, .17, smooth(a - 10, b + 8, f))); drive(piece, 'location', 2, n, lambda f: .004); stick = place('stick', None); tubes('pointer', [((0, 0, 0), (.10, -1.0, .42), .011)], M['old'], 10, parent=stick); lathe('ptip', [(0, -.0), (.012, -.04), (.013, -.10)], M['bronze'], (0, 0, 0), 'Y', 10, stick); drive(stick, 'location', 1, n, lambda f: mix(-.575, .055, smooth(a - 10, b + 8, f)) - .25 * (1 - smooth(1, a - 14, f)) - .3 * smooth(b + 12, n, f)); drive(stick, 'location', 2, n, lambda f: .07)
    for z in ((-.72, .60), (.74, .42)): lathe('lampbowl', [(0, 0), (.07, .01), (.085, .05), (.07, .06)], clay, (*z, 0)); flame(firemat(n, 9), (*z, .055), .13, n, int(z[0] * 9)); firelight((*z, .20), 7, n, int(z[0] * 9), .03)
    firelight((.5, -.8, .9), 24, n, 4, .12); lamp('AREA', (-.6, -1.4, 1.5), (.4, .5, 1), 4, .8, (0, 0, 0)); sky((.01, .009, .008), (.01, .01, .012), 1); camera([(1, (.62, -1.30, .78), (0, -.12, .02)), (b, (.30, -.95, .50), (0, .10, .05)), (n, (.22, -.74, .40), (0, .22, .06))], n, 32, .003, fstop=5.6, clip=50); look(S, fog_end=8, exposure=.4)


def yard(S, M, rnd, n, sea_=True):
    """The beach: sand, the sea behind, drawn-up hulls."""
    ground('beach', lambda x, y: .9 * smooth(-38, -14, y) - 1.1 + rough(x, y, .18, .14) + .25, -70, 70, -46, 60, .9, M['sand'])
    if sea_: sea(n, 60, 6, 8, .35, (0, -190, -.18), color=(.02, .07, .09))


def build(S):
    """Days in seconds: ribs, then planks, then a door nobody is meant to see."""
    n = S.n; rb, pl, hd, dr = S.f('ribs'), S.f('planks'), S.f('hidden'), S.f('door'); fresh(n); M = kitmats(); rnd = random.Random(7); yard(S, M, rnd, n); root, wheels, door = horse(M, (0, 0, 0)); grow = {'barrel': (pl - 22, 46), 'neck': (pl - 12, 42), 'head': (pl, 38), 'leg': (pl - 34, 34)}
    for o in list(root.children):
        k = o.name.split('.')[0]
        if k in grow: w = o.modifiers.new('b', 'BUILD'); w.frame_start, w.frame_duration = grow[k]; o.modifiers.move(len(o.modifiers) - 1, 0)
        elif k.endswith('core'): appear(o, grow[k[:-4]][0] + grow[k[:-4]][1] - 6)
        elif k in ('hole',): appear(o, pl + 10)
        elif k in ('ear', 'eyering', 'eye', 'nostril', 'tail', 'bridle', 'mane', 'band', 'hoof'): appear(o, pl + 26 + rnd.randrange(14))
    i = 0
    for (sp, ra), ys in ((BARREL, 9), (NECK, 6), (HEAD, 4)):
        P = [path([(j, p[q]) for j, p in enumerate(sp)]) for q in range(3)]; W = [path([(j, r[q]) for j, r in enumerate(ra)]) for q in (0, 1)]
        for k in range(ys):
            u = .25 + k / (ys - 1) * (len(sp) - 1.5); c = Vector([q(u) for q in P]); d = (Vector([q(u + .05) for q in P]) - c).normalized(); up = Vector((1, 0, 0)).cross(d); o = hose('rib', [tuple(c + Vector((1, 0, 0)) * math.cos(a) * W[0](u) * .90 + up * math.sin(a) * W[1](u) * .90) for a in [z / 12 * math.tau for z in range(12)]], .065, M['wood'], closed=True); appear(o, 8 + int(i * (rb + 4) / 19)); i += 1
    for s in (-1, 1):
        for fr in (0, 1): sp, _ = LEG(s, fr); appear(beams('post', [(a, b, .17, .17) for a, b in zip(sp, sp[1:])], M['wood']), 4 + 5 * fr + s)
    sc = [((x, y, 0), (x, y, 7.4), .14, .14) for x in (-2.9, 2.9) for y in (-3.2, 0, 3.2)] + [((x, -3.5, z), (x, 3.5, z), .12, .12) for x in (-2.9, 2.9) for z in (2.4, 4.9, 7.2)] + [((-2.9, y, 7.2), (2.9, y, 7.2), .12, .12) for y in (-3.2, 3.2)]; beams('scaffold', sc, M['old'], seed=9); boxes('walk', [((x * 1.02, 0, z + .09), (.75, 6.8, .05)) for x in (-2.9, 2.9) for z in (2.4, 4.9)], M['old'], .01); beams('stack', [((5.0 + (k % 4) * .30, -3, .15 + (k // 4) * .24), (5.1 + (k % 4) * .30, 2.2, .15 + (k // 4) * .24), .26, .20) for k in range(14)], M['wood'], seed=4)
    T = {'a': man('trojan', M, 'ochre', 'hammer', False), 'b': man('trojan', M, 'red', 'hammer', False)}; crew = [('ab'[i % 2], Man('w%d' % i, [(0, x, y)], [(-2, 'hammer', t)]), 1) for i, (x, y, t) in enumerate(((2.75, -1.6, 90), (2.75, 1.5, 90), (-2.75, -.6, -90), (-2.75, 2.2, -90), (2.5, 4.3, 140), (-1.9, 4.6, 200), (4.4, .4, -90)))]
    for r, z in zip(troop(S, T, crew), (2.52, 5.02, 2.52, 5.02, 0, 0, 0)): r.delta_location.z = z
    hide(*T.values()); boxes('tents', [((x, y, .9), (4, 3.2, 2.2)) for x, y in ((-18, 16), (-12, 21), (14, 20), (21, 15))], M['cream'], .3)
    drive(door, 'rotation_euler', 0, n, lambda f: R(mix(-88, 0, smooth(hd - 6, dr + 10, f)))); sun = sunlamp((1, .82, .60), 4, 50, 0); days = 2.5; ph = lambda f: (f / n * days + .25) % 1; drive(sun, 'rotation_euler', 2, n, lambda f: R(-70 + 140 * ph(f))); drive(sun, 'rotation_euler', 0, n, lambda f: R(74 - 34 * math.sin(math.pi * ph(f)))); drive(sun.data, 'energy', 0, n, lambda f: .3 + 4.0 * math.sin(math.pi * ph(f)) ** .7)
    heaven((.72, .62, .50), (.16, .28, .48), .75, None, ((.92, .84, .74), .44, .70), n=n * 8); air((90, 90, 16), (0, 0, 8), .0035, (1, .88, .7), patchy=(.12, .3, .7), drift=(10, 0, 0), n=n)
    camera([(1, (9.5, 13.5, 2.4), (0, 0, 4.4)), (pl, (5.6, 12.0, 3.2), (0, .5, 5.0)), (hd - 10, (2.0, 7.4, 1.7), (0, .8, 4.2)), (n, (.05, 3.7, 1.42), (0, -.25, 3.15))], n, 28, .003); look(S, fog_end=80)


def climb(S):
    """Up the ladder and into the dark."""
    n = S.n; fresh(n); M = kitmats(); rnd = random.Random(7); yard(S, M, rnd, n, False); _, _, door = horse(M); door.rotation_euler.x = R(-92); L = [((s * .24, 1.25, .95), (s * .24, .05, 3.5), .07, .07) for s in (-1, 1)] + [((-.26, mix(1.25, .05, u), mix(.95, 3.5, u)), (.26, mix(1.25, .05, u), mix(.95, 3.5, u)), .05, .05) for u in [k / 9 for k in range(10)]]; beams('ladder', L, M['old']); T = {'a': man('greek', M, 'red', None, False), 'b': man('greek', M, 'blue', None, False, 'cream')}; crew = [('ab'[i % 2], Man('c%d' % i, [(0, 0, 0)], [(-2, 'climb', 180)]), .94) for i in range(2)]
    for i, r in enumerate(troop(S, T, crew)):
        p = place('lift', None); r.parent = p; u = lambda f, i=i: .50 - i * .48 + .0075 * f; drive(p, 'location', 1, n, lambda f, u=u: mix(1.62, .36, u(f))); drive(p, 'location', 2, n, lambda f, u=u: mix(1.08, 3.2, u(f)))
    g = [('ab'[i % 2], Man('q%d' % i, [(0, x, y)], [(-2, 'guard', t)]), 1) for i, (x, y, t) in enumerate(((-1.7, 5.0, 172), (1.9, 5.4, 190), (2.8, 4.4, 160)))]; troop(S, T, g); hide(*T.values()); F = firemat(n); tubes('post', [((-2.5, 2.4, 0), (-2.5, 2.4, 1.9), .05)], M['old'], 8); flame(F, (-2.5, 2.4, 1.85), .8, n, 1); firelight((-2.4, 2.5, 2.5), 300, n, 1); firelight((.5, 4.4, 2.0), 110, n, 5)
    nightsky(n, 58, 130, 1.6); air((40, 40, 14), (0, 0, 7), .012, (.6, .68, 1), patchy=(.2, .3, .7), drift=(2, 0, 0), n=n); camera([(1, (.25, 5.4, 1.5), (0, .5, 2.6)), (n, (.08, 4.1, 1.45), (0, .1, 2.9))], n, 27, .004); look(S, fog_end=40, exposure=.25)


def dawn(S):
    """Ashes, an empty sea, and then the horse."""
    n = S.n; sh, o = S.f('ships', 1), S.f('one', 2); fresh(n); M = kitmats(); rnd = random.Random(9); yard(S, M, rnd, n); horse(M, (0, 6, 0), 200, garland=True); ash = mat('ash', (.030, .028, .028), .98, bump=1, size=.3, dirt=.6); F = firemat(n, 4)
    for i, (x, y) in enumerate(((-3.2, -13), (4.5, -9), (-9, -5), (9, 2), (-6, 12), (13, -12))): ground('ashpile', lambda a, b, x=x, y=y: -.35 + .62 * math.exp(-(math.hypot(a - x, b - y) / 1.15) ** 2) + .05 * noise.noise((a * 5, b * 5, i)), x - 2.4, x + 2.4, y - 2.4, y + 2.4, .10, ash); beams('char', [((x + rnd.uniform(-1.2, 1.2), y + rnd.uniform(-1.2, 1.2), rnd.uniform(-.1, .2)), (x + rnd.uniform(-1, 1), y + rnd.uniform(-1, 1), rnd.uniform(.1, .8)), .10, .10) for _ in range(9)], M['pitch'], seed=i); air((7, 7, 15), (x, y, 7), .16, (.5, .48, .48), patchy=(.5, .35, .7), drift=(.5, 0, 3), n=n, plume=(.35, 1.8, 2.2))
    for x, y in ((-3.2, -13), (4.5, -9)): flame(F, (x, y, .1), .30, n, int(x)); firelight((x, y, .45), 14, n, int(x), .1)
    sunlamp((1, .60, .34), 3.6, 80, 152, .02); lamp('SUN', (0, 0, 0), (.45, .58, 1), .7, .6).rotation_euler = (R(30), 0, R(-30)); heaven((.98, .55, .34), (.22, .30, .50), .9, (toward(82, 152), (1, .7, .42), 700, 4), ((.92, .46, .34), .42, .70), n=n); air((170, 190, 12), (0, -20, 5), .0030, (1, .74, .6), patchy=(.06, .3, .7), drift=(5, 0, 0), n=n)
    camera([(1, (-5.2, -8.6, .55), (-2.2, -22, .9)), (sh + 8, (-5.8, -7.0, 1.0), (4, -40, 1.6)), (o + 6, (-6.4, -6.6, 1.1), (-.6, 5, 4.2)), (n, (-5.2, -5.6, 1.3), (0, 6, 4.8))], n, 28, .003); look(S, fog_end=150)


def spear(S):
    """The priest throws. The horse answers like a drum. Nobody minds."""
    n = S.n; t, h = S.f('threw'), S.f('at', 1); fresh(n); M = kitmats(); rnd = random.Random(10); yard(S, M, rnd, n); root, _, _ = horse(M, garland=True); G = {'p': man('robe', M, 'cream', None, False), 'a': man('trojan', M, 'ochre', None, False), 'b': man('trojan', M, 'red', None, False), 'c': man('robe', M, 'blue', None, False)}; tr = SEC(t)
    pr = Man('priest', [(0, 7.6, .9)], [(-2, 'guard', 90), (tr - .5, 'heave', 90), (tr + .12, 'loose', 90), (tr + .3, 'sent', 90), (SEC(h) + 1.0, 'stand', 90)]); crew = [('p', pr, 1.02)]; spots = [(3.4, 5.8), (4.6, 3.4), (5.8, 5.2), (-3.6, 5.0), (2.7, 4.5), (6.6, 3.7), (8.6, 5.8)]
    for i, (x, y) in enumerate(spots): crew.append(('abc'[i % 3], Man('v%d' % i, [(0, x, y)], [(-2, 'guard', math.degrees(math.atan2(x, -y)) + 0), (SEC(S.f('nobody')) - .5 + .13 * i, 'cheer', math.degrees(math.atan2(x, -y)))]), 1))
    troop(S, G, crew); hide(*G.values()); a, b = Vector((7.0, 1.1, 1.95)), Vector((1.55, .55, 4.75)); j = place('javelin', None); tubes('shaft', [((-.05, 0, 0), (-2.3, 0, 0), .020)], M['old'], 10, parent=j); lathe('jt', [(0, .32), (.03, .12), (.02, 0)], M['bronze'], (-.05, 0, 0), 'X', 8, j)
    def fly(f):
        if f < t + 3: q = pr.hand(SEC(f), 'R', .08) + Vector((-.9, 0, .05)) * 1; return q, Vector((-1, .0, .16))
        u = min(1, (f - t - 3) / max(1, h - t - 3)); p = arc(a, b, u, 0, 1, .5); d = arc(a, b, min(1, u + .04), 0, 1, .5) - arc(a, b, u - .04, 0, 1, .5); return p, d.normalized()
    rows = []
    for f in range(0, n + 2):
        p, d = fly(f); w = math.sin((f - h) * 2.2) * .10 * math.exp(-(f - h) / 14) if f > h else 0; rows.append((p, (d + Vector((0, 0, w))).to_track_quat('X', 'Z')))
    j.rotation_mode = 'QUATERNION'; fr = list(range(0, n + 2)); [curve(j, 'location', i, fr, [r[0][i] for r in rows]) for i in range(3)]; [curve(j, 'rotation_quaternion', i, fr, [r[1][i] for r in rows]) for i in range(4)]
    appear(flakes(n, (1.2, 0, -1.0), (1.4, 1.9, .2, .9, 4.3, 5.1), 260, .012, M['cream'], .02, 4), h); sunlamp((1, .80, .58), 4.2, 56, 62, .01); heaven((.80, .66, .50), (.16, .30, .54), .85, None, ((.95, .84, .72), .44, .70), n=n); air((80, 80, 12), (0, 0, 6), .0035, (1, .85, .68), patchy=(.1, .3, .7), drift=(5, 0, 0), n=n)
    camera([(1, (13.0, -1.5, 2.1), (2.8, .8, 3.3)), (t + 2, (12.2, -1.3, 2.1), (2.6, .8, 3.5)), (h + 2, (6.0, -1.9, 3.5), (1.5, .6, 4.5)), (S.f('nobody') - 4, (5.5, -2.1, 3.7), (1.5, .6, 4.6)), (n, (11.0, -2.8, 2.5), (1.4, 1.2, 3.8))], n, 30, .003, jolts=[(h, .007, 7)]); look(S, fog_end=70)


def taut(name, n, m, at, r=.021):
    """A rope under tension. at(frame) gives every point it runs through, so it stays in the hands that hold it."""
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 3; R_ = [at(f) for f in range(n + 2)]; s = c.splines.new('POLY'); s.points.add(len(R_[0]) - 1); c.materials.append(m); o = place(name, c)
    for i in range(len(R_[0])):
        s.points[i].co = (*R_[0][i], 1)
        for a in range(3): curve(c, 'splines[0].points[%d].co' % i, a, list(range(n + 2)), [p[i][a] for p in R_])
    return o


def haul(S):
    """Through their own broken wall, pulled by the people it will kill."""
    n = S.n; fresh(n); M = kitmats(); rnd = random.Random(11); walls(M, rnd, 0, -44, 44, None, 9.0, breach=(0, 7.2)); stones(rnd, M, 260, (-7, 7, -7, 8), (.12, .8)); ground('road', lambda x, y: rough(x, y, .14, .2), -40, 40, -50, 40, .7, M['dust']); city(M, rnd, [(s * (11 + 7 * k), y) for s in (-1, 1) for k in range(4) for y in (13, 21)], lit=0); v = 1.15; y0 = -4.2; root, wheels, _ = horse(M, garland=True); drive(root, 'location', 1, n, lambda f: y0 + v * SEC(f)); drive(root, 'rotation_euler', 1, n, lambda f: .010 * math.sin(f * .21))
    for w in wheels: drive(w, 'rotation_euler', 0, n, lambda f: -v * SEC(f) / .65)
    G = {'a': man('trojan', M, 'ochre', None, False), 'b': man('trojan', M, 'red', None, False), 'c': man('trojan', M, 'blue', None, False), 'r': man('robe', M, 'cream', None, False)}; crew = []; teams = []; T = SEC(n) + 1
    for s in (-1, 1):
        team = []; teams.append((s, team))
        for k in range(5): x, y = s * (1.12 + .1 * k), y0 + 5.2 + k * 1.5; crew.append(('abc'[(k + s) % 3], Man('h%d%d' % (s + 1, k), [(0, x, y), (T, x, y + v * T)], [(-2, 'haul')]), 1)); crew[-1][1].side = -s; team.append(crew[-1][1])
    for i, (x, y) in enumerate(((-4.6, 7), (4.8, 6), (-5.4, 10.5), (5.6, 10), (-4.4, 13), (4.6, 13.6))): crew.append(('rabc'[i % 4], Man('ch%d' % i, [(0, x, y)], [(-2, 'cheer', math.degrees(math.atan2(x, 6 + 0 * y)) + (90 if x > 0 else -90) * .5 + 90 * (x > 0) - 90 * (x < 0))]), 1))
    for s, team in teams: taut('rope%d' % s, n, M['rope'], lambda f: [(s * .9, y0 + v * SEC(f) + 3.0, 1.12)] + [m.fist(SEC(f), q) for m in team for q in (('R', 'L') if m.side > 0 else ('L', 'R'))] + [tuple(team[-1].fist(SEC(f), 'L' if team[-1].side > 0 else 'R') + Vector(d)) for d in ((0, .10, -.10), (0, .14, -.45), (0, .02, -.85))])
    troop(S, G, crew); hide(*G.values()); sunlamp((1, .74, .46), 5.0, 66, 168, .012); heaven((.95, .70, .46), (.20, .32, .52), .85, (toward(70, 168), (1, .8, .5), 500, 3), ((.95, .74, .55), .44, .70), n=n); air((60, 60, 14), (0, 0, 7), .013, (1, .80, .58), patchy=(.16, .25, .7), drift=(3, 2, 0), n=n); camera([(1, (.9, 16.2, 1.5), (0, 0, 4.0)), (n, (.3, 15.4, 1.3), (0, 2, 4.6))], n, 28, .006); look(S, fog_end=60)


def feast(S, asleep=False):
    """Round the fire at its feet. Then the fire is low and nobody is standing."""
    n = S.n; fresh(n); M = kitmats(); rnd = random.Random(12); horse(M, (0, -6.5, 0), garland=True); ground('square', lambda x, y: rough(x, y, .06, .3), -30, 30, -30, 24, .5, M['dust']); city(M, rnd, [(x, y) for x in range(-30, 31, 8) for y in (-19, -27)], lit=.25 if not asleep else .03); G = {'a': man('trojan', M, 'ochre', None, False), 'b': man('trojan', M, 'red', None, False), 'c': man('robe', M, 'blue', None, False), 'd': man('robe', M, 'cream', None, False)}; crew = []
    for i in range(11):
        a = i / 11 * math.tau + .2
        if asleep: r, tn = 2.2 + 1.3 * rnd.random(), rnd.uniform(0, 360); crew.append(('abcd'[i % 4], Man('s%d' % i, [(0, r * math.cos(a), r * math.sin(a))], [(-2, 'asleep', tn)]), 1))
        else: way = [(k * .5, 2.7 * math.cos(a + k * .19), 2.7 * math.sin(a + k * .19)) for k in range(0, 9)]; crew.append(('abcd'[i % 4], Man('d%d' % i, way, [(-2, 'dance', math.degrees(a) + 90)]), 1))
    troop(S, G, crew); hide(*G.values()); beams('logs', [((.7 * math.cos(a), .7 * math.sin(a), .08), (-.12 * math.cos(a), -.12 * math.sin(a), .5), .15, .15) for a in [i * math.tau / 7 for i in range(7)]], M['pitch']); F = firemat(n, 8 if not asleep else 4)
    for i in range(5 if not asleep else 2): flame(F, (.22 * math.cos(i * 1.3), .22 * math.sin(i * 1.3), .1), (1.9 - .18 * i) if not asleep else .42, n, i)
    firelight((0, 0, 1.4 if not asleep else .5), 900 if not asleep else 70, n, 2, .5); embers(n, (-1, 1, -1, 1, .4, 5), 340 if not asleep else 30, (.3, .1, 2.0), .012)
    for i in range(7): a = i * 2.2; lathe('cup', [(0, 0), (.05, .01), (.02, .06), (.07, .14), (.085, .22), (.075, .22)], M['gold'], (1.7 * math.cos(a), 1.7 * math.sin(a), .03), seg=20).rotation_euler.x = 1.5 if asleep else 0
    nightsky(n, 54, 40, 1.5 if asleep else .7); air((40, 40, 14), (0, -4, 7), .012, (1, .72, .5) if not asleep else (.55, .65, 1), patchy=(.2, .3, .7), drift=(1, 0, 1), n=n); camera([(1, (-1.4, 7.4, 1.5), (0, -2.5, 3.4)), (n, (.6, 7.0, 1.35), (0, -2.5, 3.6))] if not asleep else [(1, (.6, 7.0, 1.1), (0, -2.5, 2.9)), (n, (.3, 6.2, .9), (0, -3, 3.2))], n, 27, .006 if not asleep else .002); look(S, fog_end=45, exposure=0 if not asleep else .3)


def slept(S): feast(S, True)


def rope(S):
    """The door in the belly falls open. A rope. Then a man."""
    n = S.n; d = S.f('rope'); fresh(n); M = kitmats(); rnd = random.Random(13); _, _, door = horse(M); drive(door, 'rotation_euler', 0, n, lambda f: R(-96 * smooth(3, d - 2, f) + 7 * math.sin((f - d) * .5) * math.exp(-max(0, f - d) / 9) * (f > d - 2))); ground('square', lambda x, y: rough(x, y, .06, .3), -30, 30, -30, 24, .5, M['dust']); city(M, rnd, [(x, y) for x in range(-30, 31, 8) for y in (-15, -23)], lit=.03)
    r = place('ropeobj', None, (0, -.15, 3.3)); hose('drop', [(0, 0, 0), (.02, .01, -.8), (-.02, .015, -1.6), (.01, 0, -2.25)], .026, M['rope'], parent=r); ball('knot', .05, M['rope'], (.01, 0, -2.25), r); drive(r, 'scale', 2, n, lambda f: max(.02, 1 - math.exp(-max(0, f - d) / 3.2) * math.cos(max(0, f - d) * .34)) if f >= d else .02); drive(r, 'rotation_euler', 1, n, lambda f: .10 * math.sin((f - d) * .16) * math.exp(-max(0, f - d) / 40))
    g = {'a': man('greek', M, 'red', None, False), 't': man('trojan', M, 'ochre', None, False)}; m = Man('first', [(0, 0, 0)], [(-2, 'climb', 180)]); q = troop(S, g, [('a', m, .95)])[0]; p = place('slide', None, (0, -.02, 0)); q.parent = p; go = S.f('from', 1); drive(p, 'location', 2, n, lambda f: mix(3.35, 1.10, smooth(go - 6, n + 6, f))); troop(S, g, [('t', Man('sl', [(0, -2.4, 5.0)], [(-2, 'asleep', 110)]), 1)]); hide(*g.values())
    firelight((2.4, 4.2, 1.2), 150, n, 3, .2); lamp('AREA', (0, 4.6, 2.6), (.45, .6, 1), 60, 1, (0, 0, 2.4)); firelight((0, -.2, 3.75), 9, n, 1, .1); nightsky(n, 56, 150, 2.4); lamp('AREA', (-4, 5, 4), (.45, .6, 1), 90, 2, (0, 0, 2.6)); air((30, 30, 12), (0, 0, 6), .014, (.55, .66, 1), patchy=(.25, .3, .7), drift=(1, 0, 0), n=n); camera([(1, (.12, 5.2, 1.55), (0, .2, 2.75)), (n, (.04, 4.2, 1.5), (0, -.1, 2.45))], n, 27, .002); look(S, fog_end=35, exposure=.3)


def gates(S):
    """From the inside. Both leaves swing, and the torches pour in."""
    n = S.n; g = S.f('opened'); fresh(n); M = kitmats(); rnd = random.Random(14); walls(M, rnd, 0, -24, 24, (0, 4.6, 5.2), 9, towers=False); lv = leaves(M, 0, .6, 4.6, 5.1); ground('road', lambda x, y: rough(x, y, .10, .25), -30, 30, -50, 30, .6, M['dust'])
    for p, s in zip(lv, (-1, 1)): drive(p, 'rotation_euler', 2, n, lambda f, s=s: R(-s * 98 * smooth(g - 14, g + 20, f)))
    T = {'a': man('greek', M, 'red', 'torch'), 'b': man('greek', M, 'blue', 'sword', True, 'cream'), 'c': man('greek', M, 'red', 'torch', True, 'cream')}; crew = []; tg = SEC(g); E = SEC(n) + 1; F = firemat(n, 9)
    for i in range(13): x = (-1.5, 0, 1.5)[i % 3] + rnd.uniform(-.3, .3); y = -5.5 - 1.9 * (i // 3) - rnd.uniform(0, .8); sp = 5.0; crew.append(('abc'[i % 3], Man('e%d' % i, [(0, x, y), (tg - .1, x, y + .3), (tg + .5, x, y + 1.6), (E, x * 1.8, y + 1.6 + sp * (E - tg - .5))], [(-2, 'guard'), (tg - .05 + .04 * (i // 3), 'carry')]), 1))
    rigs = troop(S, T, crew)
    for (k, m, _), r in zip(crew, rigs):
        if k == 'b': continue
        for o in flame(F, (0, 0, 0), .62, n, r.location.x):
            for a in range(3): drive(o, 'location', a, n, lambda f, a=a, m=m: (m.point(SEC(f), 'foreR', (.297, .50, .795)))[a])
        l = firelight((0, 0, 0), 120, n, m.ph, .12); [drive(l, 'location', a, n, lambda f, a=a, m=m: (m.point(SEC(f), 'foreR', (.297, .80, .795)) + Vector((0, 0, .2)))[a]) for a in range(3)]
    for s in (-1, 1): troop(S, T, [('b', Man('open%d' % s, [(0, s * .9, 1.45), (tg - .4, s * .9, 1.45), (tg + .7, s * 2.9, 2.3)], [(-2, 'block', 180), (tg + .8, 'guard', 180)]), 1)])
    hide(*T.values()); nightsky(n, 60, 188, 1.8); firelight((0, -16, 3), 900, n, 4, 1.5); air((40, 60, 12), (0, -6, 6), .022, (1, .7, .48), patchy=(.2, .3, .7), drift=(1, 2, 0), n=n); camera([(1, (.7, 9.6, 1.5), (0, 0, 2.6)), (n, (.3, 7.4, 1.25), (0, 0, 2.3))], n, 28, .006); look(S, fog_end=45)


def ash(S):
    """Sunrise over what is left, then out over the wall that never fell."""
    n = S.n; t = S.f('ten', 1); fresh(n); M = kitmats(); rnd = random.Random(2); M['plaster'] = mat('burnt', (.13, .10, .08), .95, bump=.9, size=1.4, dirt=.75, streak=.5); glow = light_mat('burnwin', (1, .20, .025), 3.5); town(M, rnd, .45, glow=glow); walls(M, rnd, 0, -56, 56); box('plain', (400, 220, .2), (0, -110, -.25), M['dust'], 0); horse(M, (0, 42, 0), 180); F = firemat(n, 7)
    for i in range(15): x, y = rnd.choice((-1, 1)) * rnd.uniform(9, 38), rnd.uniform(14, 84); z = hill(x, y) + rnd.uniform(3, 5); flame(F, (x, y, z), rnd.uniform(2.2, 4.4), n, i, w=.42); (firelight((x, y, z + 2), 1600, n, i, 1.0) if i < 8 else None)
    for i, (x, y) in enumerate(((-24, 34), (20, 52), (-12, 74), (34, 24), (6, 88))): air((26, 26, 64), (x + 6, y, hill(x, y) + 34), .085, (.16, .13, .13), patchy=(.11, .35, .68), drift=(1.5, 0, 9), n=n, plume=(2.2, 9, 13))
    embers(n, (-14, 14, -14, 60, 1, 26), 1500, (1.2, -.4, 1.3), .018); sunlamp((1, .50, .24), 4.6, 80, 196, .02); lamp('SUN', (0, 0, 0), (.5, .55, .9), .5, .6).rotation_euler = (R(35), 0, R(20)); heaven((1, .42, .16), (.20, .16, .26), .9, (toward(83, 196), (1, .6, .3), 500, 5), ((.50, .20, .16), .38, .68), n=n); air((180, 170, 34), (0, 40, 16), .0055, (1, .62, .42), patchy=(.04, .3, .7), drift=(6, 0, 1), n=n)
    camera([(1, (-3.6, 22, 4.5), (0, 42, 5.6)), (t - 10, (-5, 12, 14), (0, 46, 7)), (n, (-9, -34, 17), (0, 30, 7))], n, 30, .002); look(S, fog_end=150, exposure=-.1)


def dig(S):
    """The mound today: a trench, a black layer, and an empty square where the horse would be."""
    n = S.n; b, h = S.f('burned'), S.f('nobody', 1); fresh(n); M = kitmats(); rnd = random.Random(15); cols = [(.36, .27, .17), (.28, .20, .13), (.022, .018, .016), (.33, .23, .14), (.24, .18, .12)]; lay = [mat('layer%d' % i, c, .98, bump=1, size=.45, dirt=.45) for i, c in enumerate(cols)]; z = [0, -.55, -1.15, -1.5, -2.2, -3.2]
    def edge(a, s, k): return .07 * noise.noise((a * 1.3, s * 3, k * .9)) + .03 * noise.noise((a * 5, s, k * 3))
    for k in range(5):  # trench walls, one band of earth at a time
        for nm, pt in (('back', lambda a, t: (a, 2.6 + edge(a, 1, t * 3), 0)), ('left', lambda a, t: (-2.1 + edge(a, 2, t * 3), a, 0)), ('right', lambda a, t: (2.1 + edge(a, 3, t * 3), a, 0))):
            rng = [i * .05 - 2.2 for i in range(89)] if nm == 'back' else [i * .05 - 4.5 for i in range(145)]; v, f = [], []; m_ = 9
            for a in rng:
                for j in range(m_): t = j / (m_ - 1); zz = mix(z[k] + (0 if not k else edge(a, 9, k)), z[k + 1] + edge(a, 9, k + 1), t); p = pt(a, zz); v.append((p[0], p[1], zz))
            f = [(i * m_ + j, (i + 1) * m_ + j, (i + 1) * m_ + j + 1, i * m_ + j + 1) for i in range(len(rng) - 1) for j in range(m_ - 1)]; soft(obj('band', v, f, lay[k]), 180)
    ground('pit', lambda x, y: -3.1 + .05 * noise.noise((x * 2, y * 2, 1)) + .02 * noise.noise((x * 9, y * 9, 4)), -2.3, 2.3, -4.6, 2.8, .06, lay[4]); ground('top', lambda x, y: .10 * noise.noise((x * .5, y * .5, 2)) if not (abs(x) < 2.1 and -4.5 < y < 2.6) else -3.4, -30, 30, -20, 40, .5, M['grass'])
    tubes('string', [((x, -4.2, -2.98), (x, 2.3, -2.98), .006) for x in (-1.5, -.5, .5, 1.5)] + [((-1.9, y, -2.98), (1.9, y, -2.98), .006) for y in (-3, -2, -1, 0, 1, 2)], M['cream'], 6); tubes('peg', [((x, y, -3.2), (x, y, -2.9), .014) for x in (-1.5, -.5, .5, 1.5) for y in (-3, -2, -1, 0, 1, 2)], M['wood'], 8)
    pot = [(0, 0), (.10, .01), (.19, .12), (.21, .24), (.14, .36), (.09, .42), (.12, .48), (.11, .48)]; clay = mat('clay', (.36, .17, .08), .8, bump=.6, size=.08, dirt=.4)
    for i, (x, y, rx, ry) in enumerate(((-1.1, 1.4, .9, .4), (1.2, 1.1, 1.3, 1.8), (-1.3, -.6, .5, 2.6), (1.35, -.9, 1.4, .5))): o = lathe('pot', pot, clay, (x, y, -3.12), span=.8); o.rotation_euler = (rx, ry, i)
    boxes('shards', [((rnd.uniform(-1.8, 1.8), rnd.uniform(-2, 2.3), -3.05), (rnd.uniform(.04, .13), rnd.uniform(.04, .12), .02)) for _ in range(46)], clay, .004); boxes('charred', [((s * 2.02, rnd.uniform(-3, 2.2), rnd.uniform(-1.44, -1.2)), (.12, rnd.uniform(.1, .34), .07)) for s in (-1, 1) for _ in range(12)] + [((rnd.uniform(-1.9, 1.9), 2.52, rnd.uniform(-1.44, -1.2)), (rnd.uniform(.1, .35), .12, .07)) for _ in range(14)], M['pitch'], .01)
    boxes('scale', [((.95 + (k // 5) * 0, -.10 + k * .10, -3.02), (.035, .10, .012)) for k in range(0, 10, 2)], M['red'], 0); boxes('scale2', [((.95, -.10 + k * .10, -3.02), (.035, .10, .012)) for k in range(1, 10, 2)], M['cream'], 0); beams('steps', [((-1.95 + .0, 1.9, -3.1), (-1.95, 2.35, .5), .07, .07), ((-1.50, 1.9, -3.1), (-1.50, 2.35, .5), .07, .07)] + [((-1.97, 1.9 + .45 * u, -3.1 + 3.6 * u), (-1.48, 1.9 + .45 * u, -3.1 + 3.6 * u), .05, .05) for u in [k / 11 for k in range(12)]], M['wood'])
    tubes('brush', [((-.22, -.62, -3.0), (-.02, -.50, -2.98), .016)], M['wood'], 10); boxes('bristle', [((.03, -.47, -2.99), (.09, .06, .03))], M['cream'], .01); sunlamp((1, .92, .80), 4.6, 34, 48, .006); heaven((.74, .80, .86), (.16, .34, .66), .9, None, ((1, 1, 1), .48, .70), n=n); flakesd = flakes(n, (.10, .04, .02), (-2, 2, -3, 2.5, -3, 0), 260, .004, M['cream'], .04, 3)
    camera([(1, (.5, -5.6, 1.5), (0, 2.4, -.4)), (b, (.5, -2.2, -1.2), (-.2, 2.5, -1.45)), (h, (.5, -1.6, -1.5), (-.1, 1.4, -2.5)), (n, (.2, -1.9, -1.3), (0, -.1, -3.05))], n, 27, .002); look(S, fog_end=30, exposure=.15)
