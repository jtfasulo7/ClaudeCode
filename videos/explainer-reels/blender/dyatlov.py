"""Scenes of the Dyatlov Pass film. Uphill is +y on the mountain. The dead are never shown: trails, markers and lights stand in for them."""
import bmesh
from snow import *
rnd = random.Random(59); U = rnd.uniform
MOON, WARM = (.42, .58, 1), (1, .50, .16)


def slope(deg=20, flat=None):
    """Mountainside; flat = (y0, y1) is the ledge cut for the tent."""
    k = math.tan(math.radians(deg))
    def h(x, y):
        z = y * k + rough(x, y)
        if flat and abs(x) < 3.4:
            a, b = flat; e = smooth(3.4, 2.7, abs(x)); f = a * k + .10 + .03 * noise.noise((x, y, 1)); inside = smooth(a - .5, a, y) * (1 - smooth(b, b + .16, y)); z = mix(z, f, inside * e)
        return z
    return h


def ski(M, at, rot):
    o = place('skirig', None, at); o.rotation_euler = rot; skimesh(M['wood']).parent = o


def lit_tent(S, M, h, y, power_, n, **kw):
    z = h(0, y); t = tent(M, (0, y, z), n=n, **kw); lamp('POINT', (-.7, y + .42, z + .46), WARM, power_, .04); lamp('POINT', (1.1, y + .35, z + .40), WARM, [(f, e * .6) for f, e in power_], .04); dark = mat('inside', (.03, .03, .03), .9)
    for x, s in ((-1.6, 1), (-.25, .9), (.35, 1.05), (1.5, .95)): ball('who', .17 * s, dark, (x, y - .22, z + .34), squash=(1, 1, 1.5)); ball('whohead', .10 * s, dark, (x + .02, y - .20, z + .68 * s))
    return t


def packless(body):
    """They left everything behind: the same figure without the rucksack."""
    d = body.copy(); names = [m.name for m in d.materials]; b = bmesh.new(); b.from_mesh(d); bmesh.ops.delete(b, geom=[f for f in b.faces if names[f.material_index].startswith(('pack', 'roll'))], context='FACES'); b.to_mesh(d); b.free(); return d


def moonlight(energy, tilt, turn, soft_=.01): lamp('SUN', (0, 0, 0), MOON, energy, soft_).rotation_euler = (math.radians(tilt), 0, math.radians(turn))


def appear(o, frame):
    o.hide_render = True; o.keyframe_insert('hide_render', frame=1); o.hide_render = False; o.keyframe_insert('hide_render', frame=max(2, frame))


def night(S):
    n = S.n; fresh(n); M = kitmats(); sn = snowmat(); out = S.f('dead'); h = slope(19, (0, 2.0))
    ground('near', h, -9, 9, -10, 9, .07, sn); ground('far', lambda x, y: y * .344 + rough(x, y, .9, .05) - .5, -90, 90, -30, 110, 1.2, sn)
    fl = [(f, 260 * (1 + .10 * math.sin(f * .7) + .07 * math.sin(f * 1.9))) for f in range(1, out, 2)] + [(out, 220), (out + 2, 30), (out + 4, 120), (out + 7, 0), (n + 1, 0)]
    lit_tent(S, M, h, 1.0, fl, n); ridge('peak', 190, 420, 92, rockysnow('rock', 22, .40), 4.2, 30, 20)
    for k in range(9): ski(M, (-2.6 + k * .16, -.25, h(-2.6, -.3) + .55), (math.radians(90 + U(-7, 7)), U(-.06, .06), U(-.1, .1)))
    moonlight(2.3, 52, 118, .02); sky((.030, .045, .085), (.006, .010, .026), 1, stars=1.6)
    flakes(n, (7.5, -2.2, -.9), (-6, 7, -9, 5, -3, 6), 15000, .0052); air((60, 46, 9), (0, 4, 2.6), .030, (.62, .74, 1), patchy=(.22, .40, .70), drift=(30, -8, 0), n=n, top=(1.5, 6.5))
    camera([(1, (9.0, -8.2, .9), (.1, 2.0, 2.5)), (out, (5.6, -4.0, .8), (.15, 1.2, 1.45)), (n + 1, (5.2, -3.7, .8), (.1, 1.2, 1.55))], n, 30, .0035); finish(**S.look, fog_end=60, bloom=.5, exposure=.15)


def ten(S):
    n = S.n; fresh(n); M = kitmats(); sn = snowmat(size=2.2); body, leg = people(M); bodies = [dress(M, body, k) for k in range(3)]; back = S.f('turned'); h = lambda x, y: rough(x, y, .25, .10) + .012 * y
    track = lambda x, y: -.07 * max(math.exp(-((x - s * .105) / .045) ** 2) for s in (-1, 1))
    ground('near', lambda x, y: h(x, y) + track(x, y), -4, 4, -6, 14, .045, sn); ground('far', lambda x, y: h(x, y) - .05, -160, 160, -20, 260, 1.8, sn); v = 1.15 / 30
    for k in range(10):
        y0 = 2.6 + k * 2.9
        def route(f, y0=y0, k=k):
            if k: y = y0 + v * f; return (0, y, h(0, y) - .03, .03 * math.sin(k), 1)
            s = smooth(back - 26, back, f); t = smooth(back + 2, back + 34, f); g = max(0, f - back - 26); y = y0 + v * min(f, back - 26) + v * 13 * smooth(back - 26, back + 8, f) - g * .010; x = t + g * .031
            return (x, y, h(x, y) - .03, -t * math.radians(108), (1 - s) + smooth(back + 2, back + 20, f))
        skier(bodies[k % 3], leg, M, n, route, ph=k * 1.9)
    forest(M, rnd, [(x, y, h(x, y) - .3) for _ in range(230) for x, y in [(rnd.choice((-1, 1)) * U(13, 70), U(26, 130))]]); ridge('peak', 520, 900, 150, rockysnow('rock', 60, .35), 2.1, -60, -6)
    lamp('SUN', (0, 0, 0), (1, .70, .46), 2.5, .03).rotation_euler = (math.radians(78), 0, math.radians(172)); lamp('AREA', (-9, -2, 9), (.5, .66, 1), 420, 9, to=(0, 5, 0)); sky((.46, .42, .42), (.12, .17, .27), .75, bend=.45)
    flakes(n, (1.6, -.6, -.8), (-5, 5, -4, 22, 0, 6), 5200, .006, sway=.2); air((150, 130, 18), (0, 58, 7), .0060, (.85, .88, 1), patchy=(.05, .30, .75), drift=(10, 0, 0), n=n, top=(1, 16))
    camera([(1, (-1.7, -2.6, 1.15), (.15, 8, 1.35)), (n + 1, (-2.1, -2.0, 1.45), (.55, 7, 1.25))], n, 27, .003); finish(**S.look, fog_end=150, bloom=.4, exposure=.05)


def trek(S):
    n = S.n; fresh(n); M = kitmats(); sn = snowmat(size=2.4); body, leg = people(M); bodies = [dress(M, body, k) for k in range(3)]; st = S.f('snowstorm'); h = lambda x, y: .16 * y + rough(x, y, .30, .10) * smooth(.8, 2.4, abs(x))  # a trodden track, so the skis ride on top
    ground('near', h, -7, 7, -6, 26, .08, sn); ground('far', lambda x, y: h(x, y) - .12 + rough(x, y, 1.4, .02) * smooth(3, 10, abs(x)), -240, 240, -20, 320, 2.2, sn); slow = lambda f: f - .35 * max(0, f - st)
    for k in range(9):  # the leader is furthest ahead; the camera climbs past the others
        y0 = -.2 + k * 2.3; sx = .55 * math.sin(k * 1.3)
        skier(bodies[(k + 1) % 3], leg, M, n, lambda f, y0=y0, sx=sx: (sx, y0 + .040 * slow(f), h(sx, y0 + .040 * slow(f)) + .042, .05 * math.sin(y0) + .30 * smooth(st, n, f), 1 - .35 * smooth(st, st + 30, f)), ph=k * 2.3, pitch=math.atan(.16))
    ridge('otorten', 430, 620, 235, rockysnow('rock', 34, .14), 7.7, 40, -22); ridge('side', 520, 700, 130, rockysnow('rock2', 40, .14), 3.3, -330, 10)
    lamp('SUN', (0, 0, 0), (1, .86, .70), [(1, 3.4), (st - 8, 3.2), (st + 40, .5), (n + 1, .35)], .02).rotation_euler = (math.radians(64), 0, math.radians(58)); b = sky((.52, .58, .66), (.10, .20, .42), .8, bend=.5); keyval(b.inputs[1], 'default_value', [(st - 8, .8), (st + 45, 1.15)])
    air((120, 110, 40), (0, 44, 14), [(1, .0030), (st - 14, .0034), (st + 34, .055), (n + 1, .085)], (.80, .86, 1), patchy=(.07, .12, .60), drift=(60, -14, 0), n=n); appear(flakes(n, (13, -4, -1.6), (-6, 7, -5, 12, 0, 9), 21000, .0062), st - 16)
    camera([(1, (1.9, -3.2, 1.7), (.1, 14, 5.4)), (st, (1.9, 1.6, 2.6), (.2, 18, 5.6)), (n + 1, (1.7, 4.0, 3.0), (.3, 14, 4.1))], n, 28, .003, jolts=[(st + 8, .0012, 60)]); finish(**S.look, fog_end=120, bloom=.35)


def digger(body, leg, M, at, turn, n, ph, steel=None):
    """A figure bending and throwing snow."""
    rig = place('digger', None, at); rig.rotation_euler.z = turn; piv = place('hip', None, (0, 0, .92), rig); place('upper', body, (0, 0, -.92), piv); drive(piv, 'rotation_euler', 0, n, lambda f: -.42 - .30 * (.5 - .5 * math.cos(f * .115 + ph))); drive(piv, 'rotation_euler', 2, n, lambda f: .34 * math.sin(f * .115 + ph + .9))
    for s in (-1, 1): place('leg', leg, (s * .16, 0, 0), rig).rotation_euler.x = -.10 * s
    if steel: tubes('shaft', [((.12, .30, .22), (.02, .78, -.62), .016)], M['wood'], 8, parent=piv); box('blade', (.24, .04, .28), (0, .84, -.74), steel, .01, piv).rotation_euler.x = .5


def ledge(S):
    n = S.n; fresh(n); M = kitmats(); sn = snowmat(); body, leg = people(M); bodies = [dress(M, body, k) for k in range(3)]; dead = S.f('dead', 1); h = slope(21, (0, 2.2)); up = S.f('camped'); steel = mat('steel', (.14, .15, .16), .4, .8, bump=.1, size=.2, dirt=.4)
    ground('near', h, -9, 9, -9, 12, .08, sn); ground('far', lambda x, y: y * .384 + rough(x, y, 1.0, .05) - .5, -110, 110, -40, 130, 1.4, sn)
    z = h(0, 1.0); t = tent(M, (0, 1.0, z), n=n); keyval(t, 'scale', [(1, (1, 1, .16)), (max(2, up - 34), (1, 1, .22)), (up - 4, (1, 1, 1.04)), (up + 5, (1, 1, 1))]); lamp('POINT', (0, 1, z + .6), WARM, [(1, 0), (up + 6, 0), (up + 14, 90), (n + 1, 90)], .06)
    for k, (x, y, a) in enumerate(((-2.75, 1.5, .15), (-1.3, 2.35, -.1), (.5, 2.45, .25), (2.1, 2.3, -.2))): digger(bodies[k % 3], leg, M, (x, y + .15, h(x, y + .15) - .04), a, n, k * 1.7, steel)
    for k, (x, y, a) in enumerate(((-2.9, .3, -1.1), (-3.5, -.9, -.9), (-1.5, -1.0, .2))): digger(bodies[(k + 1) % 3], leg, M, (x, y, h(x, y) - .05), a, n, k * 2.1 + 1)
    ridge('dead', 330, 620, 285, rockysnow('rock', 26, .22), 9.4, -30, 10, 1.15); air((420, 330, 260), (0, 170, 130), [(1, .020), (max(2, up), .016), (max(3, dead - 6), .0030), (n + 1, .0010)], (.55, .66, .95), patchy=(.020, .25, .7), drift=(26, -6, 0), n=n)
    lamp('SUN', (0, 0, 0), (.62, .72, 1), 1.5, .03).rotation_euler = (math.radians(56), math.radians(-18), math.radians(128)); lamp('AREA', (6, -8, 7), (.5, .65, 1), 260, 8, to=(0, 2, 1)); sky((.15, .19, .30), (.030, .045, .10), .85, bend=.5)
    flakes(n, (9, -2.6, -1.2), (-8, 9, -14, 6, -4, 9), 17000, .0058)
    camera([(1, (4.6, -2.6, 1.7), (-.2, 1.6, 1.0)), (up, (5.0, -4.4, 1.9), (0, 1.8, 1.8)), (dead, (4.6, -10.6, 1.3), (-.4, 10, 10.4)), (n + 1, (4.4, -11.8, 1.1), (-.5, 11, 12.4))], n, 27, .003); finish(**S.look, fog_end=200, bloom=.4, exposure=.15)


def found(S):
    n = S.n; fresh(n); M = kitmats(); sn = snowmat(tint=(.78, .81, .86)); h0 = slope(20, (0, 2.0)); drift = lambda x, y: .52 * math.exp(-((x - .9) / 1.5) ** 2 - ((y - 1.35) / .62) ** 2) + .22 * math.exp(-((x + 1.9) / .7) ** 2 - ((y - .5) / .5) ** 2)
    h = lambda x, y: h0(x, y) + drift(x, y); ground('near', h, -8, 8, -8, 9, .06, sn); ground('far', lambda x, y: y * .364 + rough(x, y, .9, .05) - .5, -110, 110, -40, 130, 1.4, sn)
    tent(M, (0, 1.0, h0(0, 1.0)), fall=lambda u: smooth(.16, .46, u) * (.86 + .10 * math.sin(u * 14)), n=n, wind=.018)
    for k in range(5): x, y = -3.0 + k * .9 * U(.8, 1.2), U(-.9, -.3); ski(M, (x, y, h(x, y) + .25), (math.radians(U(58, 100)), U(-.3, .3), U(-.5, .5)))
    body, leg = people(M)
    for k, (x, y, sp) in enumerate(((-2.5, -3.9, .020), (-.9, -3.0, .017))): skier(dress(M, body, k + 1), leg, M, n, lambda f, x=x, y=y, sp=sp: (x, y + sp * f, h(x, y + sp * f) - .06, -.25, .7), ph=k * 2, skis=False)
    lamp('SUN', (0, 0, 0), (1, .95, .88), 2.0, .10).rotation_euler = (math.radians(52), 0, math.radians(-50)); sky((.62, .66, .72), (.40, .46, .56), .72); flakes(n, (3.2, -1, -.5), (-5, 6, -8, 4, -2, 5), 4200, .005); air((60, 60, 14), (0, 14, 6), .016, (.86, .90, 1), patchy=(.10, .25, .7), drift=(8, 0, 0), n=n)
    camera([(1, (-6.2, -6.0, 1.0), (.1, .6, 1.0)), (n + 1, (-5.2, -4.7, 1.0), (0, .7, .85))], n, 30, .003); finish(**S.look, fog_end=90, bloom=.25)


def slit(name, M, width, H, gap, n, split=0.0, fold=.05, edge=.006, still=False):
    """A cloth wall in the x-z plane with a vertical cut at x = split. gap(z, frame) is how far each side is pulled apart. Rows of points follow the torn edge."""
    nz, nx = 70, 34; R = random.Random(3); jag = [R.uniform(-1, 1) * edge for _ in range(nz + 1)]; objs = []
    for s in (-1, 1):
        def at(i, j, g): z = j / nz * H; u = i / nx; x = split + s * (u ** 1.35 * width / 2 + g * (1 - u) ** 3) + jag[j] * (1 - u); y = fold * noise.noise((x * 1.9, z * 1.6, 4)) + .02 * noise.noise((x * 7, z * 3, 8)) - g * .9 * (1 - u) ** 5; return (x, y, z)
        def shape(f): return [c for j in range(nz + 1) for g in [gap(j / nz * H, f)] for i in range(nx + 1) for c in at(i, j, g)]
        c0 = shape(1); o = soft(obj(name, [tuple(c0[i:i + 3]) for i in range(0, len(c0), 3)], [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nz) for i in range(nx)], M), 180); objs.append(o)
        if not still:
            o.shape_key_add(name='Basis'); steps = list(range(1, n + 5, 3)); keyed = []
            for f in steps: k = o.shape_key_add(name='k%d' % f); k.data.foreach_set('co', shape(f)); keyed.append(k)
            for a, k in enumerate(keyed): curve(o.data.shape_keys, f'key_blocks["{k.name}"].value', 0, [steps[b] for b in (a - 1, a, a + 1) if 0 <= b < len(steps)], [float(b == a) for b in (a - 1, a, a + 1) if 0 <= b < len(steps)])
        w = o.modifiers.new('t', 'SOLIDIFY'); w.thickness = .004
    return objs


def boots(S):
    """Inside the abandoned tent: nine pairs in a row, then the cut."""
    n = S.n; fresh(n); M = kitmats(); cut = S.f('cut', 1); cl = canvas('cloth', (.16, .13, .075), .55); felt = [mat('felt%d' % k, c, .95, bump=.6, size=.14, dirt=.45) for k, c in enumerate(((.085, .075, .065), (.055, .050, .048), (.10, .075, .05)))]; sole = mat('sole', (.02, .018, .016), .7); frost = snowmat('frost', (.70, .76, .86), .5)
    made = [room.body('b', [((0, 0, .36), (0, 0, .12), .062, .056, 'a'), ((0, -.025, .055), (0, .16, .045), .054, .050, 'a'), ((0, 0, .10), (0, .10, .055), .055, .050, 'a')], .007, f) for f in felt]; mesh = [o.data for o in made]
    for o in made: bpy.data.objects.remove(o)
    blanket = mat('blanket', (.085, .055, .045), .95, bump=.8, size=.22, dirt=.45); g = lambda x, y: .035 * noise.noise((x * 2.4, y * 2.4, 1)) + .015 * noise.noise((x * 8, y * 6, 5)); ground('floor', g, -1.5, 1.5, -2.5, 2.6, .03, blanket)
    for k in range(9):
        for s in (-1, 1):
            x, y = -.60 + U(-.02, .02), -1.15 + k * .34 + s * .072; o = place('boot', mesh[k % 3], (x, y, g(x, y) - .004)); o.rotation_euler = (U(-.03, .03), U(-.05, .05), math.radians(-90 + U(-9, 9))); box('sole', (.10, .27, .02), (0, .055, .006), sole, .009, o)
            if rnd.random() < .8: ball('rime', .052, frost, (0, 0, .395), o, 2, (1, 1, .25))
    for k in range(6): x, y = U(-.1, .8), U(-1.2, 1.4); box('bundle', (U(.25, .5), U(.2, .35), U(.1, .2)), (x, y, g(x, y) + .07), [M['pack'], blanket, M['roll']][k % 3], .06).rotation_euler.z = U(0, 3)
    # Cloth walls, drawn upright and leaned in to the ridge; only the right one is cut
    for s in (-1, 1):
        piv = place('side', None, (s * 1.02, .25, 0)); piv.rotation_euler.z = math.radians(90); lean = place('lean', None, (0, 0, 0), piv); lean.rotation_euler.x = math.radians(s * -38)
        for o in slit('wall', cl, 5.6, 1.62, lambda z, f, s=s: .115 * max(0, 1 - ((z - .68) / .56) ** 2) ** .8 * (1 + .10 * math.sin(f * .17 + z * 3)) if s > 0 else 0, n, split=.55 if s > 0 else 0, edge=.010 if s > 0 else 0, still=s < 0): o.parent = lean
    tubes('ridgepole', [((0, -2.5, 1.265), (0, 2.6, 1.265), .012)], M['rope'], 8); [box('end', (2.6, .02, 1.6), (0, y, .7), cl, 0) for y in (2.72, -2.6)]
    lamp('SUN', (0, 0, 0), (.86, .93, 1), 8.5, .03).rotation_euler = (math.radians(6), math.radians(58), 0); lamp('AREA', (3.4, .8, 1.5), (.80, .90, 1), 170, 1.6, to=(0, .8, .4)); sky((.60, .70, .85), (.60, .70, .85), .75); lamp('AREA', (.5, -1.7, 1.0), (.62, .72, .95), 22, .5, to=(-.5, .6, .1))
    flakes(n, (-.35, .05, -.10), (-1, 1.3, -.6, 1.9, 0, 1.3), 700, .0026, sway=.05); air((2.2, 5, 1.3), (0, 0, .65), .022, (.85, .92, 1), patchy=(1.4, .3, .7), drift=(-1, 0, 0), n=n, aniso=.6)
    camera([(1, (.30, -1.35, .40), (-.62, .10, .16)), (cut - 16, (.20, -.60, .42), (-.50, 1.0, .22)), (cut + 18, (-.42, -.10, .62), (.75, .85, .62)), (n + 1, (-.36, .02, .62), (.75, .86, .64))], n, 24, .003, clip=60); finish(**S.look, fog_end=8, bloom=.5, exposure=.45)


def prints(S):
    """Nine trails run down the mountain in moonlight and fade out."""
    n = S.n; fresh(n); sn = snowmat(size=1.1, bump=.35); P = {}; k_ = -math.tan(math.radians(17)); steps = []
    for k in range(9):
        x0 = (k - 4) * .54 + U(-.10, .10); bare = k in (3, 5); y = -1.0 + U(0, .5); i = 0; ph = U(0, 6)
        while y < 17: side = 1 if i % 2 else -1; x = x0 * (1 + .012 * y) + .13 * math.sin(y * .5 + ph) + side * .085; steps.append((x, y, math.pi / 2 - .05 * x0 + side * -.10, bare, side)); y += .70 + U(-.07, .09); i += 1
    for s in steps: P.setdefault((int(s[0] // .5), int(s[1] // .5)), []).append(s)
    def h(x, y):
        d = r = 0; i, j = int(x // .5), int(y // .5)
        for a in (-1, 0, 1):
            for b in (-1, 0, 1):
                for px, py, t, bare, side in P.get((i + a, j + b), ()): q = foot(x, y, px, py, t, bare, side) * (1 - smooth(9, 15.5, py)); d = min(d, q); r = max(r, q)
        return y * k_ + rough(x, y, .13, .25) + .050 * d + .035 * r
    ground('near', h, -2.5, 2.5, -1.2, 5.2, .0155, sn); ground('mid', h, -7, 7, 5.16, 18, .045, sn); [ground('side', h, a, b, -1.2, 5.2, .06, sn) for a, b in ((-7, -2.48), (2.48, 7))]; ground('wide', lambda x, y: y * k_ + rough(x, y, .5, .08) - .35, -80, 80, -6, 130, 1.1, sn)
    forest(kitmats(), rnd, [(x, y, y * k_ - .4) for _ in range(190) for x, y in [(U(-70, 70), U(58, 118))]])
    lamp('SUN', (0, 0, 0), (.50, .66, 1), 3.4, .008).rotation_euler = (math.radians(70), 0, math.radians(62)); sky((.020, .032, .065), (.005, .009, .022), 1, stars=1.2); pz = lambda y: y * k_
    flakes(n, (2.6, .9, -.12), (-3, 3, -1, 9, -3, .4), 3200, .004); air((90, 70, 90), (0, 26, 22), .016, (.55, .68, 1), patchy=(.12, .35, .7), drift=(9, 3, 0), n=n)
    camera([(1, (-.75, -.95, .62), (-.25, .95, pz(.95))), (S.f('some'), (-.55, .1, .60), (0, 2.1, pz(2.0))), (S.f('barefoot') + 6, (-.30, 1.35, .10), (-.18, 2.35, pz(2.35))), (S.f('thirteen'), (-.1, 2.4, .42), (.1, 6.5, pz(6.5))), (n + 1, (0, 4.2, .95), (.2, 14, pz(13) + .6))], n, 27, .002, clip=300); finish(**S.look, fog_end=90, bloom=.3, exposure=.35)


def bigpine(M, at=(0, 0), top=15, snap=(1.6, 5.2)):
    """The pine at the forest edge: limbs snapped off up to five metres, whole above."""
    bark = mat('pinebark', (.085, .058, .042), .9, bump=1.0, size=.28, dirt=.6, streak=.4); raw = mat('raw', (.52, .34, .17), .7, bump=.4, size=.06, dirt=.3); needle = mat('needle', (.020, .040, .026), .8); cap = snowmat('cap', (.66, .72, .82), .4, .4); x0, y0 = at; nu, nv = 110, 170; R = lambda z: .34 * (1 - z / (top * 1.25)) + .16 * math.exp(-z * 2.2)
    v = [(x0 + r * math.cos(a), y0 + r * math.sin(a), z) for j in range(nv + 1) for z in [-.3 + j / nv * (top + .3)] for i in range(nu) for a in [i / nu * math.tau] for r in [R(max(z, 0)) * (1 + .10 * noise.noise((math.cos(a) * 2.5, math.sin(a) * 2.5, z * .8)) + .13 * abs(noise.noise((math.cos(a) * 7, math.sin(a) * 7, z * .9))) + .05 * noise.noise((math.cos(a) * 22, math.sin(a) * 22, z * 3)))]]
    soft(obj('trunk', v, [(j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i) for j in range(nv) for i in range(nu)], bark), 60); stubs, ends, limbs, nv_, nf, cv = [], [], [], [], [], []
    for k in range(19):
        z = mix(snap[0], snap[1], k / 18) + U(-.1, .1); a = k * 2.4 + U(-.3, .3); d = Vector((math.cos(a), math.sin(a), U(.05, .35))).normalized(); p = Vector((x0, y0, z)) + d * R(max(z, 0)) * .7; l = U(.22, .62); r = U(.022, .048); stubs.append((p, p + d * l, r)); e = p + d * l
        for q in range(7): w = Vector((U(-1, 1), U(-1, 1), U(-1, 1))) * r * .7; ends.append((e + w - d * .05, e + w + d * U(.04, .16), U(.004, .010)))
    for k in range(74):
        z = mix(snap[1] + .4, top, (k / 73) ** .85) + U(-.12, .12); a = k * 2.4 + U(-.4, .4); l = (2.9 * (1 - min(1, abs(z) / top) ** 2.2) + .5) * U(.55, 1.25); d = Vector((math.cos(a), math.sin(a), 0)); side = Vector((-d.y, d.x, 0)); sag = U(.10, .48); pts = [Vector((x0, y0, z)) + d * l * t + Vector((0, 0, sag * l * t - .30 * l * t * t)) for t in (0, .25, .5, .75, 1)]
        limbs += [(p, q, .045 * (1 - i * .2) * (1 - abs(z) / top * .5)) for i, (p, q) in enumerate(zip(pts, pts[1:]))]
        for t in range(3, 22):
            f = t / 21; j = min(3, int(f * 4)); c = pts[j].lerp(pts[j + 1], f * 4 - j)
            for s in (-1, 1):
                tip = c + (side * s * .8 + d * .7 + Vector((0, 0, U(-.25, .35)))).normalized() * l * U(.15, .30) * (1.15 - f); limbs.append((c, tip, .006))
                for g in range(44): b = c.lerp(tip, 1 - U(0, 1) ** 2 * .8); w = Vector((U(-1, 1), U(-1, 1), U(-.5, 1))).normalized() * U(.10, .19); o = w.orthogonal().normalized() * .009; i = len(nv_); nv_ += [b - o, b + o, b + w]; nf.append((i, i + 1, i + 2))
            if f > .3: cv.append(c + Vector((0, 0, .05)))
    tubes('stubs', stubs, bark, 12); tubes('ends', ends, raw, 6); tubes('limbs', limbs, bark, 7); obj('needles', [tuple(p) for p in nv_], nf, needle); [ball('cap', U(.035, .085), cap, tuple(p), sub=2, squash=(1.5, 1.5, .5)) for p in cv[::3]]


def pine(S):
    n = S.n; fresh(n); M = kitmats(); sn = snowmat(size=1.2); up = S.f('branches'); top = S.f('sixteen'); bowl = lambda x, y: -.16 * math.exp(-((x + .1) ** 2 + (y + 1.55) ** 2) / .16) + .16 * math.exp(-((math.hypot(x, y) - .7) / .35) ** 2)
    h = lambda x, y: rough(x, y, .16, .3) + bowl(x, y); ground('near', h, -4, 4, -5, 4, .04, sn); ground('far', lambda x, y: rough(x, y, .5, .08) - .1, -80, 80, -20, 90, 1, sn); bigpine(M); forest(M, rnd, [(x, y, -.3) for _ in range(150) for x, y in [(U(-45, 45), U(6, 60))] if abs(x) > 1.6 or y > 12])
    char = mat('char', (.016, .013, .012), .9, bump=.9, size=.12, dirt=.3); ash = mat('ash', (.16, .155, .15), .95, bump=.6, size=.12, dirt=.4); hot = light_mat('hot', (1, .22, .03), 4); z0 = h(-.1, -1.55); lathe('ashbed', [(0, .035), (.18, .03), (.30, 0), (.33, -.05)], ash, (-.1, -1.55, z0), seg=40)
    for k in range(16):
        a = k * 2.4; r = U(.02, .12); p = Vector((-.1 + math.cos(a) * r, -1.55 + math.sin(a) * r, z0 + .05 + k * .004)); d = Vector((math.cos(a + U(-.5, .5)), math.sin(a + U(-.5, .5)), U(-.05, .25))) * U(.14, .34); tubes('stick', [(p, p + d, U(.010, .022))], char, 9, bevel=.004)
        if k % 2: tubes('glow', [(p - d * .04, p + d * .10, .0125)], hot, 7)
    power(hot, [(f, max(.05, 1 - f / (up + 26)) * (7 + 2.4 * math.sin(f * .37) + 1.2 * math.sin(f * 1.1))) for f in range(1, n + 2, 2)]); lamp('POINT', (-.1, -1.6, z0 + .16), (1, .34, .08), [(f, max(0, 1 - f / (up + 30)) * (9 + 1.7 * math.sin(f * .37))) for f in range(1, n + 2, 2)], .08)
    moonlight(1.5, 50, -38); lamp('AREA', (4, -5, 5), (.45, .6, 1), 80, 3, to=(0, 0, 3)); sky((.024, .036, .070), (.006, .010, .024), 1, stars=1.4)
    flakes(n, (.7, .2, -.35), (-2.5, 2.5, -4, 3, 0, 7), 2600, .0045, sway=.15); air((1.1, 1.1, 2.6), (-.1, -1.5, 1.35), .34, (.55, .60, .72), patchy=(1.6, .40, .72), drift=(.3, 0, 1.6), n=n, plume=(.10, .42, .5)); air((40, 40, 12), (0, 10, 5), .012, (.5, .62, 1), patchy=(.15, .3, .7), drift=(3, 0, 0), n=n)
    camera([(1, (.55, -3.15, .62), (-.08, -1.5, .05)), (up - 12, (.50, -2.95, .66), (-.02, -1.2, .20)), (top, (.95, -3.3, 1.25), (0, 0, 4.3)), (n + 1, (.85, -3.0, 1.6), (0, 0, 4.9))], n, 25, .003, clip=300); finish(**S.look, fog_end=60, bloom=.5, exposure=.2)


def lookback(S):
    """From the top of the pine: a white slope and, very far away, the tent."""
    n = S.n; fresh(n); M = kitmats(); sn = snowmat(size=8); h = lambda x, y: -6 + .10 * max(0, y - 26) + rough(x, y, 1.6, .03); ground('hill', h, -170, 170, -10, 420, 1.9, sn); bigpine(M, (-2.9, 1.6), 11, (-5, -3)); bigpine(M, (3.5, 3.4), 9, (-5, -4))
    forest(M, rnd, [(x, y, h(x, y) - .3) for _ in range(90) for x, y in [(U(-55, 55), U(16, 46))]]); ridge('dead', 520, 620, 130, rockysnow('rock', 34, .2), 9.4, 10, 18, 1.1)
    tent(M, (4, 210, h(4, 210) + .2)).scale = (1.8,) * 3; g = light_mat('far', WARM, 9); ball('glow', .55, g, (4, 208.6, h(4, 208) + 1.2)); power(g, [(f, 9 + 2 * math.sin(f * .5)) for f in range(1, n + 2, 3)])
    moonlight(2.4, 58, -120); sky((.026, .040, .078), (.006, .010, .024), 1, stars=1.5); flakes(n, (2.4, -.7, -.4), (-4, 5, -2, 14, -5, 4), 5200, .0055); air((260, 300, 30), (0, 160, 4), .0030, (.5, .64, 1), patchy=(.02, .3, .7), drift=(16, 0, 0), n=n)
    camera([(1, (.25, -2.8, 1.2), (1.2, 20, 1.6)), (n + 1, (.45, .6, 1.5), (2.2, 60, 5.4))], n, [(1, 30), (n + 1, 46)], .002, clip=900); finish(**S.look, fog_end=300, bloom=.6, exposure=.25)


def three(S):
    """Three markers on the slope, each at the end of a drag trail that points up at the tent."""
    n = S.n; fresh(n); M = kitmats(); sn = snowmat(size=1.4); k = math.tan(math.radians(15)); spots = [(-.55, 1.9), (.70, 5.0), (-.15, 9.4)]
    def h(x, y):
        z = y * k + rough(x, y, .15, .22)
        for a, b in spots:
            if b - 4.5 < y < b + .9: c = a + .14 * math.sin((y - b) * 1.6); e = smooth(b - 4.5, b - 2.6, y) * (1 - smooth(b + .45, b + .9, y)); w = .20 + .10 * smooth(b - .9, b, y); g = (x - c) / w; z += e * (-.15 * math.exp(-g ** 4) + .045 * math.exp(-((abs(g) - 1.35) / .3) ** 2) + .018 * math.sin(y * 13) * math.exp(-g * g))
        return z
    ground('near', h, -6, 6, -2.6, 12, .04, sn); ground('far', lambda x, y: y * k + rough(x, y, .8, .06) - .25, -80, 80, -12, 130, 1.1, sn); flag = mat('flag', (.36, .035, .025), .9, bump=.5, size=.2, dirt=.4)
    for i, (x, y) in enumerate(spots):
        z = h(x + .5, y + .2); tubes('pole', [((x + .5, y + .2, z - .3), (x + .53, y + .2, z + 1.35), .014)], M['wood'], 10); o = obj('cloth', [(a / 10 * .42, .02 * math.sin(a * .9), b / 4 * .24) for a in range(11) for b in range(5)], [(a * 5 + b, a * 5 + 5 + b, a * 5 + 6 + b, a * 5 + 1 + b) for a in range(10) for b in range(4)], flag, (x + .53, y + .2, z + 1.10)); soft(o, 180); o.shape_key_add(name='Basis'); s = o.shape_key_add(name='w')
        for q in s.data: q.co.y += .10 * math.sin(q.co.x * 15 + 1) * q.co.x / .42; q.co.z -= .10 * (q.co.x / .42) ** 2
        s.slider_min = -1; keyval(s, 'value', [(f, math.sin(f * .55 + i * 2)) for f in range(0, n + 3, 2)])
    zt = 27 * k; tent(M, (-2.4, 27, zt + .05), fall=lambda u: smooth(.2, .5, u) * .8, n=n); lamp('POINT', (-3.6, 26.2, zt + .5), WARM, 60, .1)
    lamp('SUN', (0, 0, 0), (.55, .68, 1), 2.8, .01).rotation_euler = (math.radians(72), 0, math.radians(74)); sky((.035, .050, .092), (.008, .012, .028), 1, stars=1); flakes(n, (5.5, -1.4, -.4), (-4, 5, -3, 11, -1, 6), 8500, .005); air((90, 70, 70), (0, 18, 28), .016, (.55, .68, 1), patchy=(.12, .35, .7), drift=(22, -5, 0), n=n)
    camera([(1, (-.35, -2.5, .85), (-.1, 4, 1.35)), (n + 1, (.15, -.3, 1.25), (.05, 8, 2.8))], n, 27, .0025, clip=300); finish(**S.look, fog_end=70, bloom=.45, exposure=.4)


def ravine(S):
    """Cut through four metres of snow: a search probe goes down, and four lights are found beside the stream."""
    n = S.n; fresh(n); D = 4.0; under, down, car = S.f('under'), S.f('snow', 0), S.f('crash'); sn = snowmat(size=1.2, bump=.4)
    face = mat('face', (.50, .57, .68), .75, bump=.8, size=.5, dirt=.18); ice = mat('ice', (.30, .44, .60), .18, bump=.5, size=.4, dirt=.2); rock = mat('rock', (.055, .05, .048), .85, bump=1, size=.4, dirt=.5); water = mat('water', (.015, .035, .05), .04, bump=.35, size=.35)
    cave = lambda x: -D - .05 + .80 * max(0, 1 - (x / 1.75) ** 2) ** .5 + .10 * noise.noise((x * 2.5, 0, 3)); nx, nz = 160, 110; v = []
    for j in range(nz + 1):
        for i in range(nx + 1): x = (i / nx - .5) * 8; z = mix(rough(x, 0, .10, .3), cave(x) if abs(x) < 1.75 else -D, j / nz); v.append((x, .015 * math.sin(z * 17 + noise.noise((x * .6, z, 1)) * 1.6) + .022 * noise.noise((x * 3, z * 9, 2)), z))
    soft(obj('face', v, [(j * (nx + 1) + i, (j + 1) * (nx + 1) + i, (j + 1) * (nx + 1) + i + 1, j * (nx + 1) + i + 1) for j in range(nz) for i in range(nx)], face), 180)
    for z, w in ((-.9, .022), (-1.75, .035), (-2.6, .018), (-3.1, .05)): obj('icelayer', [(x / 10, .015 * math.sin((z + e) * 17) - .036, z + e + .05 * noise.noise((x * .06, z, 5))) for x in range(-40, 41) for e in (-w, w)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(80)], ice)
    ground('top', lambda x, y: rough(x, y, .10, .3), -30, 30, 0, 40, .35, sn); soft(obj('roof', [(x / 10, y * .2, cave(x / 10) + .02 * noise.noise((x * .4, y, 1))) for x in range(-17, 18) for y in range(13)], [(i * 13 + j, i * 13 + j + 1, (i + 1) * 13 + j + 1, (i + 1) * 13 + j) for i in range(34) for j in range(12)], ice), 180)
    box('back', (4.4, .3, 1.4), (0, 2.5, -D + .2), face, .05); box('bed', (9, 5, .8), (0, 1.5, -D - .52), rock, .05); box('stream', (8, .95, .03), (0, 1.35, -D - .09), water, 0)
    for _ in range(70): s = U(.05, .20); ball('stone', s, rock, (U(-2, 2), rnd.choice((U(.02, .8), U(1.8, 2.4))), -D - .12 + s * .25), sub=2, squash=(U(.8, 1.4), U(.8, 1.2), U(.5, .8)))
    probe = place('probe', None, (-.15, -.045, 0)); steel = mat('steel', (.35, .36, .38), .28, .95, bump=.05, size=.4, dirt=.3); tubes('rod', [((0, 0, 0), (0, 0, 5.4), .012)], steel, 12, parent=probe); lathe('tip', [(0, -.09), (.018, 0), (.012, .03)], steel, parent=probe, seg=14); drive(probe, 'location', 2, n, path([(1, .35), (under - 10, -.25), (under + 4, -1.3), (under + 12, -1.35), (down - 14, -2.7), (down - 8, -2.75), (down + 8, -3.36), (n + 1, -3.38)]))
    for k, (x, y) in enumerate(((-1.05, .62), (-.42, .95), (.28, .60), (.92, .88))):
        g0 = down - 6 + k * 5; gone = car + (k if k < 1 else k - 1) * 5; pairs = [(1, 0), (g0, 0), (g0 + 10, 1)] + ([(n + 1, .75)] if k == 1 else [(gone, 1), (gone + 5, 0)])
        m = light_mat('ember%d' % k, WARM, 5); ball('light', .052, m, (x, y, -D + .14)); power(m, [(f, 6 * e) for f, e in pairs]); lamp('POINT', (x, y, -D + .22), WARM, [(f, 5.5 * e) for f, e in pairs], .05); lathe('cup', [(0, 0), (.06, 0), (.066, .03), (.058, .035)], rock, (x, y, -D + .04), seg=20)
    lamp('SUN', (0, 0, 0), (.86, .92, 1), 1.9, .05).rotation_euler = (math.radians(42), 0, math.radians(-24)); lamp('AREA', (-2.5, -4, -1.5), (.50, .66, 1), 60, 3, to=(0, 0, -2)); lamp('AREA', (0, 1.9, -D + .55), (.25, .42, .75), 2.2, 1.2, to=(0, 1, -D)); sky((.50, .58, .68), (.26, .36, .52), .22); flakes(n, (.05, 0, -.12), (-1.5, 1.5, -1.2, 1.8, -D, .6), 420, .004, sway=.04)
    camera([(1, (.35, -3.1, .55), (-.1, 0, -.15)), (under, (.25, -2.9, .1), (-.1, 0, -.55)), (down, (.05, -2.6, -2.6), (-.1, 0, -3.1)), (car, (0, -2.2, -3.35), (-.05, .5, -3.72)), (n + 1, (0, -1.95, -3.42), (-.08, .6, -3.74))], n, 25, .0025, clip=90); finish(**S.look, fog_end=14, bloom=.5, exposure=.15)


def model(S):
    """Section through the slope: the ledge takes away the support, wind loads the snow above, and the slab lets go."""
    n = S.n; fresh(n); M = kitmats(); under, wind, more, dark, go = S.f('undercut'), S.f('wind'), S.f('more', 2), S.f('hours'), S.f('breaks'); K = .40; DY = 3.2
    old = mat('old', (.42, .50, .62), .75, bump=.7, size=.5, dirt=.2); slabm = snowmat('slabm', (.74, .80, .90), .8, .5); new = snowmat('fresh', (.88, .92, 1), .6, .4); earth = mat('earth', (.075, .062, .052), .9, bump=1, size=.5, dirt=.5); weak = light_mat('weak', (1, .56, .10), 1)
    base = lambda x: K * x + .09 * math.sin(x * 1.3); w = lambda x: base(x) + .62 + .05 * math.sin(x * 2.1) + .16 * smooth(1, 2.4, x); s = lambda x: w(x) + .52 - .025 * x; xa, xb = -1.25, 1.05; floor = .60
    def slab(name, xs, lo, hi, m, top2=None):
        """Extruded section between two height curves. top2 is a raised upper curve reached by a shape key."""
        def build(hi):
            c = len(xs); rows, ny = 9, 14; v = [(x, .012 * math.sin(q * 2.6 + noise.noise((x, q, 2)) * 2) if 0 < q < rows else 0, mix(lo(x), hi(x), q / rows)) for q in range(rows + 1) for x in xs]; v += [(x, DY * j / ny, hi(x) + .05 * noise.noise((x * 1.7, j * .5, 6)) * min(1, j / 2)) for j in range(ny + 1) for x in xs]
            for x in (xs[0], xs[-1]): v += [(x, 0, lo(x)), (x, DY, lo(x)), (x, DY, hi(x)), (x, 0, hi(x))]
            return v
        c, v = len(xs), build(hi); b = 10 * c; e = len(v) - 8; f = [(q * c + i, q * c + i + 1, (q + 1) * c + i + 1, (q + 1) * c + i) for q in range(9) for i in range(c - 1)] + [(b + j * c + i, b + j * c + i + 1, b + (j + 1) * c + i + 1, b + (j + 1) * c + i) for j in range(14) for i in range(c - 1)] + [(e, e + 1, e + 2, e + 3), (e + 4, e + 7, e + 6, e + 5)]; o = soft(obj(name, v, f, m), 50)
        if top2: o.shape_key_add(name='Basis'); k = o.shape_key_add(name='more'); k.data.foreach_set('co', [x for p in build(top2) for x in p]); keyval(k, 'value', [(1, 0), (wind, 0), (more + 12, .75), (dark + 10, 1), (n + 1, 1)])
        return o
    span = lambda a, b, d=.06: [a + (b - a) * i / max(1, round((b - a) / d)) for i in range(max(1, round((b - a) / d)) + 1)]; gap = lambda x: w(x) + .022; film_ = lambda x: s(x) + .004
    slab('earth', span(-6.5, 9), lambda x: base(x) - 9, base, earth); stone = mat('stone', (.13, .125, .12), .85, bump=.9, size=.3, dirt=.4); [ball('stone', q, stone, (x, .02, base(x) - .25 - abs(U(0, 3.2))), sub=3, squash=(U(1, 1.6), .5, U(.6, 1))) for _ in range(70) for x, q in [(U(-5, 7), U(.04, .20))]]; slab('oldsnow', span(-6.5, xa), base, w, old); slab('oldR', span(xb, 9), base, w, old); slab('ledge', span(xa, xb), base, lambda x: floor, old); slab('low', span(-6.5, xa), w, s, slabm); slab('upper', span(5.4, 9), gap, s, slabm); slab('upload', span(5.4, 9), s, film_, new, lambda x: s(x) + .34)
    # Snow above the cut: blocks that will slide, each with a fresh layer that grows on the word
    cuts = [xb, 1.75, 2.6, 3.5, 4.5, 5.4]; d = Vector((-1, 0, -K * .80)).normalized()
    for k, (a, b) in enumerate(zip(cuts, cuts[1:])):
        rig = place('rig', None); slab('block', span(a, b), gap, s, slabm).parent = rig; slab('load', span(a, b), s, film_, new, lambda x: s(x) + .50 * smooth(.9, 1.5, x) * (1 - .30 * smooth(3.6, 5.6, x))).parent = rig; g = lambda f, t0=go + k * 2.2, reach=1.55 - k * .12: reach * (1 - math.exp(-(max(0, f - t0) / 7.5) ** 2))
        for i in (0, 2): drive(rig, 'location', i, n, lambda f, i=i, g=g: d[i] * g(f))
    # The weak layer glows as it is named, then the fracture runs through it
    for a, b in zip(span(xb, 7.4, .08), span(xb, 7.4, .08)[1:]): obj('weak', [(x, -.012, w(x) + q) for x in (a, b) for q in (-.018, .026)], [(0, 2, 3, 1)], weak)
    power(weak, [(1, 0), (under - 6, 0), (under + 6, 3.4), (wind, 1.6), (go - 16, 1.4), (go - 12, 7), (go + 8, 9), (go + 24, 0)])
    t = tent(M, (-.12, 1.75, floor), math.radians(90), L=3.0, n=n, guys=False); keyval(t, 'scale', [(1, (1, 1, 1)), (go + 8, (1, 1, 1)), (go + 13, (1, 1.06, .62)), (go + 18, (1, 1.12, .42))]); lamp('POINT', (-.12, 1.2, floor + .55), WARM, [(1, 13), (dark, 13), (dark + 14, 60), (go + 9, 60), (go + 12, 8), (go + 16, 30)], .06); lamp('POINT', (-.12, 2.6, floor + .5), WARM, [(1, 8), (dark, 8), (dark + 14, 35), (go + 9, 35), (go + 12, 0)], .06)
    appear(flakes(n, (-3.6, 0, -1.55), (-3, 7, -.5, 3, 0, 5.5), 15000, .0075, light_mat('drift', (.85, .92, 1), .9)), wind - 10)
    puff = flakes(n, (0, 0, 0), (-1.6, 1.6, -.4, 3, floor, floor + .9), 16000, .0065, light_mat('puff', (.8, .88, 1), .7), keep=lambda c, R: ((c.x + .2) / 1.5) ** 2 + ((c.z - floor) / .85) ** 2 + .35 * noise.noise((c.x * 2.5, c.y * 2.5, c.z * 3)) < R.random()); keyval(puff, 'scale', [(1, (0, 0, 0)), (go + 8, (0, 0, 0)), (go + 9, (.8, 1, .75)), (go + 30, (1.35, 1.1, 1.5))]); air((6, 5, 3.6), (0, 1, floor + 1.2), [(1, 0), (go + 7, 0), (go + 16, .55), (n + 1, .42)], (.8, .87, 1), patchy=(.9, .30, .62), drift=(-2.2, 0, .8), n=n)
    sun = lamp('SUN', (0, 0, 0), (1, .93, .84), [(1, 3.1), (dark - 8, 3.0), (dark + 22, .75), (n + 1, .7)], .03); sun.rotation_euler = (math.radians(50), 0, math.radians(-34)); keyval(sun.data, 'color', [(dark - 8, (1, .93, .84)), (dark + 22, (.42, .58, 1))]); lamp('AREA', (-5, -6, 4), (.55, .70, 1), [(1, 190), (dark - 8, 190), (dark + 22, 60)], 4, to=(0, 0, 1)); b = sky((.16, .22, .33), (.035, .055, .11), 1, bend=.5); keyval(b.inputs[1], 'default_value', [(dark - 8, 1), (dark + 22, .28)])
    camera([(1, (-1.5, -8.8, 3.2), (.9, 0, 1.30)), (under, (.2, -5.8, 2.0), (1.0, 0, 1.15)), (wind, (.9, -5.9, 2.5), (1.6, 0, 1.55)), (dark, (.7, -7.0, 2.4), (1.2, 0, 1.45)), (go, (.2, -6.1, 1.9), (.7, 0, 1.30)), (n + 1, (0, -5.3, 1.75), (.25, 0, 1.15))], n, 27, .0015, jolts=[(go, .0022, 9), (go + 9, .0035, 10)], clip=120); finish(**S.look, fog_end=24, bloom=.45, exposure=.05)


def slash(S):
    """From outside: a blade comes through the canvas and rips down."""
    n = S.n; fresh(n); cl = canvas('cloth', (.17, .14, .08), .62); top, bot = 1.30, .22; t0, t1 = 3, max(14, S.f('out') + 2); tip = lambda f: mix(top, bot, smooth(t0, t1, f) ** 1.1); g = lambda z, f: 0 if z < tip(f) or z > top else .13 * smooth(0, 10, f - t0) * min(1, (top - z) / .55) ** .7 * min(1, (z - tip(f)) / .55) ** .7
    for o in slit('wall', cl, 3.2, 1.75, g, n, edge=.012, fold=.09): o.rotation_euler.x = math.radians(-24)
    lean = place('lean', None); lean.rotation_euler.x = math.radians(-24); steel = mat('steel', (.55, .57, .6), .18, 1, bump=.04, size=.1, dirt=.2); bl = obj('blade', [(0, -.16, 0), (-.004, .05, .026), (.004, .05, .026), (-.004, .05, -.012), (.004, .05, -.012)], [(0, 1, 2), (0, 2, 4), (0, 4, 3), (0, 3, 1), (1, 3, 4, 2)], steel, parent=lean); drive(bl, 'location', 2, n, tip); drive(bl, 'location', 1, n, lambda f: .16 * (1 - smooth(0, 3, f)) - .02 + .2 * smooth(t1, t1 + 3, f))
    box('farwall', (4, .03, 2.4), (0, 1.35, 1.0), cl, 0); box('floor', (4, 1.6, .05), (0, .7, .12), cl, 0); dark = mat('inside', (.035, .03, .028), .9); [ball('who', r, dark, p, squash=q) for r, p, q in ((.15, (-.17, .62, .62), (1, .8, 1.7)), (.10, (-.15, .60, .98), (1, 1, 1.15)), (.14, (.36, .75, .52), (1, .8, 1.5)), (.095, (.34, .74, .83), (1, 1, 1.15)))]; lantern = light_mat('lantern', (1, .62, .25), 14); ball('lantern', .045, lantern, (.10, .95, 1.02)).visible_shadow = False; lamp('POINT', (.10, .95, 1.02), (1, .56, .22), 46, .05); lamp('AREA', (-2, -2.4, 2.4), (.35, .5, 1), 26, 1.2, to=(0, 0, .8)); sky((.010, .016, .032), (.005, .008, .018), 1); ground('snow', lambda x, y: .10 + rough(x, y, .1, .5) - .05 * y, -2, 2, -3, .4, .05, snowmat())
    flakes(n, (5, .3, -.8), (-1.6, 1.6, -2.2, -.1, 0, 2), 2600, .0036); air((5, 4.5, 3), (0, -1, 1.2), .05, (.8, .85, 1), patchy=(1.0, .3, .7), drift=(5, 0, 0), n=n)
    camera([(1, (.42, -1.75, .95), (0, .3, .88)), (n + 1, (.20, -1.50, .78), (0, .3, .72))], n, 29, .004, jolts=[(t0, .004, 12), (t0 + 10, .004, 12)], clip=40); finish(**S.look, fog_end=9, bloom=.6, exposure=.15)


def run(S):
    """Nine figures go down into the dark, and the snow closes over them."""
    n = S.n; fresh(n); M = kitmats(); sn = snowmat(); body, leg = people(M); bare = packless(body); bodies = [dress(M, bare, k) for k in range(3)]; k_ = -math.tan(math.radians(17)); h = lambda x, y: y * k_ + rough(x, y, .18, .2); ground('near', h, -8, 8, -4, 24, .09, sn); ground('far', lambda x, y: y * k_ + rough(x, y, .8, .06) - .25, -70, 70, -10, 120, 1.1, sn)
    for k in range(9):
        x0, y0, v, w = (k - 4) * .50 + U(-.12, .12), 1.2 + (k * 4 % 9) * .75 + U(0, .4), U(.072, .092), U(0, 6)
        skier(bodies[k % 3], leg, M, n, lambda f, x0=x0, y0=y0, v=v, w=w: (x0 * (1 + .004 * f) + .12 * math.sin(f * .05 + w), y0 + v * f, h(x0, y0 + v * f) - .10, .10 * math.sin(f * .06 + w), 1), ph=k * 2.1, stride=.28, rate=.38, lean=.10, skis=False, poles=False)
    lamp('SPOT', (1.6, -3.2, 2.6), (1, .66, .34), 620, .10, to=(0, 8.5, -1.4), spot_size=.62, spot_blend=.8); moonlight(2.0, 60, 40, .02); sky((.020, .030, .058), (.005, .008, .02), 1)
    flakes(n, (11, 2.5, -1.4), (-6, 7, -2, 14, -6, 4), 24000, .0062); air((60, 60, 18), (0, 22, -5), [(1, .045), (n * .5, .075), (n + 1, .11)], (.50, .62, .95), patchy=(.05, .22, .62), drift=(46, 10, 0), n=n)
    camera([(1, (.5, -2.2, 1.75), (.1, 5, -.2)), (n + 1, (.35, -.9, 1.45), (0, 8, -1.5))], n, 27, .006, jolts=[(1, .0018, 40)], clip=200); finish(**S.look, fog_end=50, bloom=.45, exposure=.35)


def tenth(S):
    """The one who turned back, alone, facing the mountain. Nine lights; they go out one by one."""
    n = S.n; fresh(n); M = kitmats(); sn = snowmat(size=2); body, leg = people(M); h = lambda x, y: rough(x, y, .22, .12) + .055 * max(0, y - 26) ** 1.12; ground('near', h, -7, 7, -6, 20, .075, sn); ground('far', lambda x, y: h(x, y) - .1, -190, 190, -20, 330, 1.8, sn)
    skier(dress(M, packless(body), 2), leg, M, n, lambda f: (.15, 2.4, h(.15, 2.4) - .05, .02 * math.sin(f * .02), 0), skis=False, poles=False)
    ridge('dead', 420, 620, 175, rockysnow('rock', 30, .22), 9.4, 10, 20, 1.15); a, z = S.f('question'), S.f('that') + 2; spots = [(-9, 118), (-4.5, 126), (0, 120), (5, 129), (9.5, 121), (-7, 138), (-2.4, 143), (2.4, 141), (12.5, 133)]
    for i, k in enumerate((7, 2, 5, 0, 4, 8, 1, 6, 3)):
        x, y = spots[k]; m = light_mat('soul%d' % k, WARM, 1); ball('soul', .34, m, (x, y, h(x, y) + 1.3)); off = round(mix(a, z, i / 8)); on = 6 + i * 4; pr = [(1, 0), (on, 0), (on + 14, 13)] + [(f, 13 + 2.5 * math.sin(f * .31 + k)) for f in range(on + 18, off - 1, 5)] + [(off, 12), (off + 5, 0), (n + 9, 0)]; power(m, pr); lamp('POINT', (x, y - 1.2, h(x, y) + 1.6), WARM, [(f, e * 55) for f, e in pr], .3, use_shadow=False)
    forest(M, rnd, [(x, y, h(x, y) - .3) for _ in range(110) for x, y in [(rnd.choice((-1, 1)) * U(15, 60), U(28, 90))]]); moonlight(1.7, 64, -140); lamp('AREA', (-4, -3, 4), (.42, .58, 1), 55, 2.5, to=(.1, 2.4, 1.2)); sky((.030, .046, .090), (.006, .010, .026), 1, stars=2.0)
    flakes(n, (1.1, -.3, -.45), (-4, 4, -3, 14, 0, 6), 3600, .0052, sway=.18); air((240, 220, 22), (0, 110, 9), .0032, (.5, .64, 1), patchy=(.03, .3, .7), drift=(12, 0, 0), n=n, top=(2, 20))
    camera([(1, (.75, -.9, 1.75), (.35, 20, 4.2)), (a, (.62, -2.1, 1.72), (.3, 20, 4.6)), (n + 1, (.5, -4.3, 1.9), (.25, 20, 5.6))], n, 33, .0018, clip=900); finish(**S.look, fog_end=260, bloom=.6, exposure=.3)
