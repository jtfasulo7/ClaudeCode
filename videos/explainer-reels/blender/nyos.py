"""Lake Nyos, 21 August 1986, in Blender. The same world, shots and timings as src/Nyos.tsx (the code-engine version).
One unit = 10 m, z up. The code version's (x, y, z) is (x, -z, y) here, so its 'z' (downhill, towards the village) is -y.
The gas is faint teal: invisible in life. Nobody's face is shown; the dead are implied by fires, lamps and cattle."""
import bpy, math, random
from mathutils import Vector, noise
from kit import *

CX, CZ, YL, LR = 0.0, -160.0, 58.0, 44.0   # lake centre (code coords), water level, radius
CUT = Vector((0, 2000, 0))                  # the lake cut in half, far from everything
clamp = lambda v, a=0.0, b=1.0: max(a, min(b, v))


def valley(z): return 58 * clamp((100 - z) / 260) ** 1.1


def height(x, z):
    r, a = math.hypot(x - CX, z - CZ), math.atan2(x - CX, z - CZ)  # a = 0 points down the valley
    y = valley(z) + min(42, .0032 * x * x) + ((CZ - z) * .35 if z < CZ else 0)
    y += 16 * (1 - .75 * math.exp(-a * a / .08)) * math.exp(-((r - 54) / 13) ** 2)
    if r < 52: y = mix(y, YL - 22 * (1 - (r / 52) ** 2) + 2 * (r / 52) ** 6, smooth(66, 44, r))
    return y + noise.fractal((x / 90, z / 90, .3), 1, 2, 5) * 4.5


def front(t): return mix(CZ, 140, smooth(39.6, 53.5, t) * .55 + clamp((t - 39.6) / 14) * .45)
def level(z): return valley(z) + 5.5 + 4 * smooth(-40, -150, z)
def P(x, z, up=0.0): return Vector((x, -z, height(x, z) + up))  # a point on the ground, code coords in


rnd = random.Random(40)
VILLAGE = [(mix(-26, 24, rnd.random()) + (4 if i % 2 else -4), mix(52, 98, rnd.random())) for i in range(26)]
HERO = max(VILLAGE, key=lambda v: v[1]); HERO_FIRE = (HERO[0] + 2.3, HERO[1] + 1.8)
FIRES = [v for i, v in enumerate(VILLAGE) if i % 3 == 0 and v != HERO] + [HERO_FIRE]
CATTLE = [(mix(32, 50, rnd.random()), mix(60, 80, rnd.random()), rnd.random() * math.tau) for i in range(14)]


def fire_k(i, t, z):
    """1 = burning. The opening flash-forward puts them out from the lake side down; then on 'The cooking fires go out first'."""
    hero = i == len(FIRES) - 1
    if t < 6.8: a = 1.0 + (z - 50) * .03; return 1 - smooth(a, a + .4, t)
    b = 55.0 if hero else 54.7 + (i % 6) * .15; return 1 - smooth(b, b + (.9 if hero else .5), t)


def lamp_k(t): return 1 - smooth(4.4, 5.0, t) if t < 6.8 else 1 - smooth(56.8, 57.2, t) if t > 56.6 else 1


# ---------------------------------------------------------------- the valley
def valley_set(S, t0, night=True, day=False, dusk=False):
    n = S.n; T = lambda f: t0 + (f - 1) / 30
    grass = mat('grass', (.10, .16, .07), .95, bump=.4, size=30, dirt=.35)
    xs, zs = range(-320, 321, 2), range(-320, 360, 2); nx = len(xs)
    v = [(x, -z, height(x, z)) for z in zs for x in xs]
    soft(obj('ground', v, [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(len(zs) - 1) for i in range(nx - 1)], grass), 60)
    water = mat('lake', (.03, .07, .09), .06, metal=.1)
    if day or dusk: water.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.36, .08, .03, 1) if day else (.16, .05, .04, 1)
    lathe('lake', [(0, 0), (LR + 8, 0)], water, (CX, -CZ, YL), seg=96)
    # trees, kept off the village and out of the lake
    bark, leaf = mat('bark', (.13, .09, .06), .9), mat('leaf', (.05, .12, .05), .85, bump=.3, size=2, dirt=.3)
    tree = [lathe('trunk', [(.26, 0), (.18, 2)], bark, seg=8), ball('crown', 1, leaf, (0, 0, 2.6), sub=1, squash=(1.3, 1.3, 1.6))]; tree[1].parent = tree[0]
    r = random.Random(5)
    for i in range(500):
        while True:
            x, z = (r.random() - .5) * 300, r.random() * 260 - 140
            if not ((abs(x) < 34 and 40 < z < 110) or math.hypot(x - CX, z - CZ) < 50): break
        s = .7 + r.random() * .7; o = tree[0].copy(); bpy.context.collection.objects.link(o); o.location = P(x, z); o.scale = (s, s, s)
        c = tree[1].copy(); bpy.context.collection.objects.link(c); c.parent = o; c.rotation_euler.z = r.random() * 6.3
    # huts: mud walls, thatch roofs, a doorway lamp
    wall, thatch = mat('mud', (.35, .20, .11), .9, bump=.5, size=1, dirt=.4), mat('thatch', (.26, .21, .10), .95, bump=.8, size=.4, dirt=.3)
    hut = lathe('hut', [(1.6, 0), (1.6, 2.1), (2.1, 2.05), (0, 3.95)], [wall], seg=18)
    hut.data.materials.append(thatch)
    for k, p in enumerate(hut.data.polygons): p.material_index = 1 if k >= 18 else 0
    glow = light_mat('doorway', (1, .62, .25), 3)
    power(glow, [(f, 3 * (lamp_k(T(f)) if T(f) < 6.8 or T(f) > 56.6 else 1)) for f in range(1, n + 2, 2)])
    for x, z in VILLAGE:
        o = hut.copy(); bpy.context.collection.objects.link(o); o.location = P(x, z)
        box('door', (.7, .04, 1.2), P(x, z, .75) + Vector((0, -1.62, 0)), glow, 0)
    hut.location = (0, 0, -500)
    # the hero hut's lamp, and the cooking fires
    lamp('POINT', P(HERO[0], HERO[1], 1.0) + Vector((0, -1.2, 0)), (1, .7, .3), [(f, 900 * lamp_k(T(f)) * (0 if day else 1)) for f in range(1, n + 2, 2)], .2)
    stone = mat('stone', (.2, .19, .18), .8)
    for i, (x, z) in enumerate(FIRES):
        c = P(x, z)
        for k in range(7): ball('stone', .22, stone, c + Vector((math.cos(k / 7 * 6.28) * .6, math.sin(k / 7 * 6.28) * .6, .1)), sub=1)
        tubes('log', [(c + Vector((-.5, 0, .15)), c + Vector((.5, 0, .15)), .08)], bark)
        fm = light_mat(f'flame{i}', (1, .45, .1), 6); fl = lathe('flame', [(.35, 0), (.25, .5), (0, 1.1)], fm, c, seg=10)
        ks = [(f, fire_k(i, T(f), z) * (0 if T(f) > 60 else 1)) for f in range(0, n + 2)]
        for j in range(3): curve(fl, 'scale', j, [f for f, _ in ks], [k * (1 + .12 * math.sin(f * .43 + i) * (j == 2)) for f, k in ks])
        lamp('POINT', c + Vector((0, 0, 1)), (1, .5, .2), [(f, 1800 * k * (.85 + .15 * math.sin(f * .43 + i))) for f, k in ks[::2]], .3)
    # cattle: they lie down when the gas reaches them
    hide, pale = mat('hide', (.22, .13, .08), .8), mat('hidepale', (.55, .48, .38), .8)
    for i, (x, z, a) in enumerate(CATTLE):
        m = pale if i % 3 == 0 else hide; e = Vector((0, 0, 0)); root = bpy.data.objects.new('cow', None); bpy.context.collection.objects.link(root); root.location = P(x, z); root.rotation_euler.z = a
        body = box('body', (2.2, .9, 1.0), (0, 0, 1.25), m, .3, root); box('head', (.7, .5, .55), (1.35, 0, 1.5), m, .18, body).location.z = .25
        legs = [tubes('leg', [((lx, ly, 0), (lx, ly, .9), .11)], hide) for lx, ly in ((.8, .3), (.8, -.3), (-.8, .3), (-.8, -.3))]
        for l in legs: l.parent = root
        d = [smooth(57.8 + (i % 5) * .3, 58.9 + (i % 5) * .3, T(f)) for f in range(0, n + 2)]; fr = list(range(0, n + 2))
        curve(body, 'location', 2, fr, [1.25 - .75 * k for k in d]); curve(root, 'rotation_euler', 0, fr, [.12 * k * (1 if i % 2 else -1) for k in d])
        for l in legs: curve(l, 'scale', 2, fr, [1 - .75 * k for k in d])
    # the gas: a skin over the valley that shows where the cloud lies, revealed behind its moving front
    gas_skin(S, T, n)
    # the fountain, the wave, the raft
    spray = mat('spray', (.85, .9, .95), .3); spray.surface_render_method = 'BLENDED'; b = spray.node_tree.nodes['Principled BSDF']; b.inputs['Alpha'].default_value = .75; b.inputs['Emission Color'].default_value = (.5, .6, .7, 1); b.inputs['Emission Strength'].default_value = .4
    col = lathe('fountain', [(3, 0), (2.2, .4), (1.4, .8), (.6, 1.0), (0, 1.05)], spray, (CX, -CZ, YL), seg=40)
    jet = lambda t: smooth(36.4, 37.6, t) * (1 - smooth(41.5, 43.5, t))
    fr = list(range(0, n + 2)); curve(col, 'scale', 2, fr, [.01 + 9.5 * jet(T(f)) * (1 + .04 * math.sin(f * .9)) for f in fr])
    for j in (0, 1): curve(col, 'scale', j, fr, [.05 + 1.4 * jet(T(f)) * (1 + .3 * smooth(37, 40, T(f))) for f in fr])
    ring = mat('wave', (.75, .82, .86), .4); wave = lathe('wave', [(1, 0), (1.15, .5), (1.3, 0)], ring, (CX, -CZ, YL + .1), seg=64)
    curve(wave, 'scale', 0, fr, [4 + smooth(37, 40.5, T(f)) * (LR - 4) if 37 < T(f) < 41 else .001 for f in fr]); curve(wave, 'scale', 1, fr, [4 + smooth(37, 40.5, T(f)) * (LR - 4) if 37 < T(f) < 41 else .001 for f in fr])
    curve(wave, 'scale', 2, fr, [2 * (1 - smooth(37, 40.5, T(f))) + .3 for f in fr])
    if day or dusk: raft(S, T, n, dusk)
    # sky and light
    if day:
        sky((.55, .62, .70), (.30, .45, .68), 1.0); lamp('SUN', (0, 0, 0), (1, .95, .86), 3.2, .02).rotation_euler = (math.radians(40), 0, math.radians(150))
        air((700, 700, 160), (0, -40, 60), .0009, (.75, .8, .85))
    elif dusk:
        sky((.55, .28, .18), (.10, .10, .22), .8, stars=.3); lamp('SUN', (0, 0, 0), (1, .55, .3), 1.2, .02).rotation_euler = (math.radians(80), 0, math.radians(200))
        air((700, 700, 160), (0, -40, 60), .0012, (.7, .55, .5))
    else:
        dawn = [(f, smooth(63.6, 66, T(f))) for f in range(1, n + 2, 4)]
        b = sky((.020, .030, .055), (.004, .007, .018), 1, stars=1.4); keyval(b.inputs[1], 'default_value', [(f, 1 + 5 * k) for f, k in dawn])
        moon = lamp('SUN', (0, 0, 0), (.55, .65, 1), [(f, .7 + .8 * k) for f, k in dawn], .02); moon.rotation_euler = (math.radians(55), 0, math.radians(-30))
        air((700, 700, 160), (0, -40, 60), .0011, (.45, .55, .75))


def gas_skin(S, T, n):
    xs, zs = range(-130, 131, 2), range(-130, 141, 2); nx = len(xs); v = []
    for z in zs:
        for x in xs: g = height(x, z); d = level(z) - g; v.append((x, -z, g + d - .25 if d > 0 else g - 1))
    m = bpy.data.materials.new('gas'); m.use_nodes = True; m.surface_render_method = 'BLENDED'; q = Nodes(m); b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (.37, .88, .80, 1); b.inputs['Emission Color'].default_value = (.18, .66, .57, 1); b.inputs['Emission Strength'].default_value = .5; b.inputs['Roughness'].default_value = .6
    fv = q('ShaderNodeValue'); keyval(fv.outputs[0], 'default_value', [(f, front(T(f))) for f in range(1, n + 2, 3)])
    thin = q('ShaderNodeValue'); keyval(thin.outputs[0], 'default_value', [(f, (.33 if 38.8 < T(f) < 68.2 else 0) * (1 - smooth(64.1, 68, T(f)))) for f in range(1, n + 2, 3)])
    pos = q('ShaderNodeNewGeometry').outputs['Position']; y = q('ShaderNodeSeparateXYZ', {0: pos}).outputs[1]
    lead = q.span(q.calc('SUBTRACT', q.calc('MULTIPLY', y, -1), fv.outputs[0]), -12, 0, 1, 0)
    wisp = q.span(q('ShaderNodeTexNoise', {'Vector': pos, 'Scale': .05, 'Detail': 6}).outputs[0], .3, .7, .55, 1.15)
    q.L.new(q.calc('MULTIPLY', q.calc('MULTIPLY', lead, wisp), thin.outputs[0]), b.inputs['Alpha'])
    soft(obj('gas', v, [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(len(zs) - 1) for i in range(nx - 1)], m), 60)
    # the cloud filling the crater first
    pool = lathe('pool', [(0, 0), (56, 0)], m, (CX, -CZ, YL + 6.5), seg=96); fr = list(range(0, n + 2))
    for j in (0, 1): curve(pool, 'scale', j, fr, [.001 + smooth(38.8, 41.5, T(f)) for f in fr])


def raft(S, T, n, dusk):
    at = Vector((CX + 6, -(CZ - 4), YL)); white, steel, red = mat('raft', (.8, .78, .72), .7), mat('pipe', (.18, .21, .24), .4, .6), mat('float', (.5, .12, .08), .6)
    box('deck', (6, 6, .6), at + Vector((0, 0, .2)), white, .1); tubes('pipe', [(at, at + Vector((0, 0, 3.8)), .45)], steel)
    for x, y in ((2.6, 2.6), (-2.6, 2.6), (2.6, -2.6), (-2.6, -2.6)): tubes('float', [(at + Vector((x, y, -.2)), at + Vector((x, y, .8)), .5)], red)
    spray = bpy.data.materials['spray']; j = lathe('jet', [(.5, 0), (.35, 4), (.9, 7), (0, 7.4)], spray, at + Vector((0, 0, 3.8)), seg=24); fr = list(range(0, n + 2))
    curve(j, 'scale', 2, fr, [(.12 if dusk else 1) * (1 + .05 * math.sin(f * .7)) for f in fr])


def cam(n, keys, lens, hand=.003):
    """keys: (frame, from, to) in this file's coords."""
    camera(keys, n, lens, hand, clip=1600)


def look(fr, frm, to, fov):
    return fr, frm, to


def fov(deg): return 18 / math.tan(math.radians(deg) / 2)  # vertical field of view -> lens on a 36 mm tall sensor


# ---------------------------------------------------------------- the shots (times as in src/Nyos.tsx)
def shot(S, k, t0):
    n = S.n; fresh(n); T = lambda f: t0 + (f - 1) / 30; F = lambda t: 1 + round((t - t0) * 30)
    if k == 'cut': return cutaway(S, t0)
    day, dusk = k in ('red', 'raft'), k == 'dusk'
    valley_set(S, t0, day=day, dusk=dusk)
    hx, hz = HERO; e = n + 1
    if k == 'open': keys, L = [(1, P(-30, 150, 60), P(0, 72)), (e, P(-30, 150, 52), P(0, 72))], 40
    elif k == 'lamp': keys, L = [(1, P(hx + 1.2, hz + 7, 1.3), P(hx, hz + 1.6, .8)), (e, P(hx + 1.2, hz + 6, 1.3), P(hx, hz + 1.6, .8))], 34
    elif k == 'village': keys, L = [(1, P(40, 130, 22), P(0, 72, 2)), (e, P(30, 130, 22), P(0, 72, 2))], 42
    elif k == 'tilt': keys, L = [(1, P(10, 120, 14), Vector((0, -72, 10))), (e, P(10, 120, 14), Vector((0, 120, 70)))], 46
    elif k == 'crater':
        def at(a): return Vector((CX + math.sin(a) * 95, -(CZ + math.cos(a) * 95), YL + 45))
        keys, L = [(1, at(.5), Vector((CX, -CZ, YL))), (e // 2, at(.32), Vector((CX, -CZ, YL))), (e, at(.15), Vector((CX, -CZ, YL)))], 40
    elif k == 'fountain':
        c = Vector((CX + 8, -(CZ + 38), YL + 4)); keys, L = [(f, c, Vector((CX, -CZ, YL + 1 + 5 * smooth(36.5, 38.6, T(f))))) for f in range(1, e + 1, 6)] + [(e, c, Vector((CX, -CZ, YL + 6)))], 46
    elif k == 'spill': keys, L = [(1, P(-40, -80, 30), Vector((CX, -(CZ + 50), YL + 2))), (e, P(-40, -80, 30), Vector((CX, -(CZ + 50), YL + 2)))], 46
    elif k == 'flood':
        def at(f): t = T(f); z = min(front(t), 120); return f, P(32, z + 26, 16 - 10 * smooth(47, 49.5, t)), P(0, z - 6, 2)
        keys, L = [at(f) for f in range(1, e + 1, 10)] + [at(e)], 46
    elif k == 'reach': keys, L = [(1, P(-30, 110, 22), P(0, 72)), (e, P(-28, 108, 21), P(0, 72))], 42
    elif k == 'fire': x, z = HERO_FIRE; keys, L = [(1, P(x - 3.2, z + 3.6, 1.6), P(x, z, .5)), (e, P(x - 3.0, z + 3.4, 1.5), P(x, z, .5))], 34
    elif k == 'lamp2': keys, L = [(1, P(hx + 1.2, hz + 6, 1.3), P(hx, hz + 1.6, .8)), (e, P(hx + 1.2, hz + 5.8, 1.3), P(hx, hz + 1.6, .8))], 34
    elif k == 'cattle': keys, L = [(1, P(26, 88, 4), P(41, 70, .8)), (e, P(26.5, 87.5, 4), P(41, 70, .8))], 38
    elif k == 'still': keys, L = [(1, P(hx - 8, hz + 12, 3), P(hx, hz, 1.2)), (e, P(hx - 8, hz + 12, 4), P(hx, hz, 1.2))], 40
    elif k == 'dawn': keys, L = [(1, P(-26, 128, 12), P(0, 72)), (e, P(-26, 128, 30), P(0, 72))], 42
    elif k == 'red': keys, L = [(1, Vector((CX - 60, -(CZ + 90), YL + 40)), Vector((CX, -CZ, YL))), (e, Vector((CX - 60, -(CZ + 80), YL + 34)), Vector((CX, -CZ, YL)))], 40
    elif k == 'raft':
        p = Vector((CX + 6, -(CZ - 4), YL)); keys, L = [(1, p + Vector((26, -24, 6)), p + Vector((0, 0, 2))), (e, p + Vector((16, -14, 6)), p + Vector((0, 0, 2)))], 38
    else: keys, L = [(1, Vector((CX + 40, -(CZ + 60), YL + 18)), Vector((CX, -CZ, YL))), (e, Vector((CX + 70, -(CZ + 110), YL + 34)), Vector((CX, -CZ, YL)))], 40
    cam(n, keys, fov(L)); finish(**S.look, exposure=.1 if not (day or dusk) else 0, bloom=.5, fog_end=700)


# ---------------------------------------------------------------- inside the lake
def cutaway(S, t0):
    n = S.n; T = lambda f: t0 + (f - 1) / 30; fr = list(range(0, n + 2)); C = CUT
    def flat(name, pts, m, y):
        return obj(name, [(C.x + x, C.y + y, C.z + z) for x, z in pts], [tuple(range(len(pts)))], m)
    bowl = lambda w, d: [(-w, 0)] + [(u * w * .92, -d * (1 - u * u) ** .8) for u in [-1 + 2 * i / 40 for i in range(41)]] + [(w, 0)]
    rock = [(-60, 14), (-48, 16), (-44, 0)] + [(u * 44 * .92, -21 * (1 - u * u) ** .8 - .5) for u in [-1 + 2 * i / 40 for i in range(41)]] + [(44, 0), (48, 16), (60, 14), (60, -40), (-60, -40)]
    flat('rock', rock[::-1], mat('rockface', (.35, .29, .23), .9, bump=.6, size=3, dirt=.4), .5)
    for name, w, d, c, y in (('top', 44, 7, (.18, .50, .66), 0), ('mid', 42, 14, (.14, .37, .53), -.1), ('deep', 40, 21, (.09, .25, .39), -.2)):
        m = mat(name, c, .3); flat(name, bowl(w, d)[::-1], m, y)
        if name == 'deep':
            b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (.06, .2, .32, 1); keyval(b.inputs['Emission Strength'], 'default_value', [(f, .15 + .3 * smooth(18.4, 21, T(f))) for f in range(1, n + 2, 15)])
    lathe('vent', [(1.8, 0), (0, 4)], light_mat('vent', (1, .35, .1), 2.5), C + Vector((4, -.3, -26)), seg=10)
    bub = light_mat('bubble', (.75, .95, 1), 1.6); r = random.Random(21); rise, grow = lambda t: smooth(32.4, 36.2, t), lambda t: smooth(33.2, 36.2, t)
    for i in range(170):
        a, b, c, d = r.random(), r.random(), r.random(), r.random(); o = ball('b', 1, bub, C, sub=1)
        if i < 30:  # seeping in at the bottom, dissolving as it rises
            def p(t): life = (t * .35 + a) % 1; return (4 + (b - .5) * 3 + math.sin(life * 9 + c) * .6, mix(-23, -13, life), (.35 * (1 - life)) if 16.9 < t < 36.5 else 0)
        else:
            def p(t, a=a, b=b, c=c, d=d):
                x = (a - .5) * 72; base = mix(-14.8, -20.5, b) * max(0, 1 - (x / 37) ** 2) ** .8; held = smooth(18.4, 20.4, t)
                up = rise(t) * (8 + 30 * grow(t) * (1 - abs(x) / 40)) * (.4 + c); z = min(base + up * smooth(0, 1, rise(t) * 1.2 - d * .3), 1)
                s = mix(.25, .25 + 1.4 * grow(t) * c, rise(t)) * (1 + .12 * math.sin(t * 3 + d * 9) * smooth(21.4, 22.4, t) * (1 - smooth(23.5, 24, t)))
                return x * mix(1, .35, grow(t)), z, held * s * (0 if z >= 1 else 1)
        vals = [p(T(f)) for f in fr]
        curve(o, 'location', 0, fr, [C.x + v[0] for v in vals]); curve(o, 'location', 1, fr, [C.y - .45] * len(fr)); curve(o, 'location', 2, fr, [C.z + v[1] for v in vals])
        for j in range(3): curve(o, 'scale', j, fr, [max(.001, v[2]) for v in vals])
    slide = mat('slide', (.25, .21, .17), .9)
    rocks = [ball('rock', 1.2 + (i % 3) * .5, slide, C + Vector((-46 + i * 1.6, -.6, 10 - i * .7)), sub=1) for i in range(9)]
    for o in rocks:
        x0, z0 = o.location.x, o.location.z; curve(o, 'location', 0, fr, [x0 + 5 * smooth(27.9, 29, T(f)) for f in fr]); curve(o, 'location', 2, fr, [z0 - 14 * smooth(27.9, 29, T(f)) if T(f) > 27.5 else z0 + 200 for f in fr])
    drop = light_mat('rain', (.6, .75, 1), .8)
    for i in range(80):
        x, ph = -44 + r.random() * 88, r.random() * 30; o = box('drop', (.08, .08, 1.2), C, drop, 0)
        curve(o, 'location', 0, fr, [C.x + x] * len(fr)); curve(o, 'location', 1, fr, [C.y - .7] * len(fr))
        curve(o, 'location', 2, fr, [C.z + 30 - ((T(f) * 40 + ph) % 30) if 29.4 < T(f) < 31.2 else C.z - 900 for f in fr])
    sky((.006, .01, .02), (.002, .004, .01), 1); lamp('AREA', C + Vector((0, -60, 20)), (.75, .85, 1), 60000, 60, to=C + Vector((0, 0, -8)))
    keys = [(f, C + Vector((mix(-6, 0, smooth(16.9, 36.5, T(f))), -(mix(118, 100, smooth(16.9, 36.5, T(f))) - 20 * smooth(32.4, 36, T(f))), -6)), C + Vector((0, 0, -8))) for f in range(1, n + 2, 20)] + [(n + 1, None, None)]
    keys[-1] = (n + 1, keys[-2][1], keys[-2][2])
    cam(n, keys, fov(40), .002); finish(**S.look, bloom=.6, fog_end=200)
