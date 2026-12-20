"""Winter kit for the Dyatlov film: snowfields, the tent, skiers, pines, blowing snow. Metres, z up. People are only ever seen from behind or as silhouettes."""
from kit import *
from mathutils import noise
import room


def snowmat(name='snow', tint=(.72, .79, .90), size=1.6, bump=.55):
    m = mat(name, tint, .62, bump=bump, size=size, dirt=.07); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Specular IOR Level'].default_value = .35; return m


def rough(x, y, amp=.22, scale=.16):
    """Wind-carved surface: long drifts, then ridges drawn out along x."""
    return amp * noise.noise((x * scale, y * scale, 0)) + amp * .30 * noise.noise((x * scale * 2.2, y * scale * 7, 3)) + amp * .07 * noise.noise((x * 2.1, y * 5.5, 7))


def skimesh(m):
    """One long wooden ski with a turned-up tip."""
    P = [(-.85, .0, .032), (-.80, .0, .040), (.2, .0, .038), (.90, .0, .043), (1.02, .015, .042), (1.12, .05, .036), (1.20, .11, .022), (1.23, .15, .006)]; v = [(s * w, y, z + t) for y, z, w in P for s, t in ((-1, 0), (1, 0), (1, .016), (-1, .016))]
    f = [(4 * i + a, 4 * i + (a + 1) % 4, 4 * i + 4 + (a + 1) % 4, 4 * i + 4 + a) for i in range(len(P) - 1) for a in range(4)] + [(0, 3, 2, 1), tuple(4 * len(P) - 4 + a for a in range(4))]; return soft(obj('ski', v, f, m), 40)


def ground(name, fn, x0, x1, y0, y1, step, m):
    nx, ny = int((x1 - x0) / step) + 1, int((y1 - y0) / step) + 1; v = [(x0 + i * step, y0 + j * step, 0) for j in range(ny) for i in range(nx)]; v = [(x, y, fn(x, y)) for x, y, _ in v]
    return soft(obj(name, v, [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)], m), 180)


def ridge(name, y, w, peak, m, seed, x0=0, base=0, jag=1.0):
    """A far mountain: one broad dome with smaller shoulders."""
    nx, ny = 260, 120
    def h(i, j):
        u, t = i / (nx - 1) * 2 - 1, j / (ny - 1) * 2 - 1; r = math.hypot(u, t * .9); d = max(0, 1 - r); return base + peak * (d ** 1.25) * (1 + .30 * jag * noise.fractal((u * 3.1 + seed, t * 3.1, seed), 1, 2, 5)) + peak * jag * (.06 - .24 * abs(noise.noise((u * 6, t * 6, seed))) - .10 * abs(noise.noise((u * 15, t * 15, seed))) - .05 * abs(noise.noise((u * 37, t * 37, seed)))) * (d > 0)
    v = [(x0 + (i / (nx - 1) - .5) * w, y + (j / (ny - 1) - .5) * w * .8, h(i, j)) for j in range(ny) for i in range(nx)]
    return soft(obj(name, v, [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)], m), 180)


def rockysnow(name, size, cover=.45, tint=(.60, .67, .78)):
    """Snow with dark rock on the steeper and wind-stripped parts."""
    m = snowmat(name, tint, size, .9); q = Nodes(m); b = m.node_tree.nodes['Principled BSDF']; old = b.inputs['Base Color'].links[0].from_socket; g = q('ShaderNodeNewGeometry')
    z = q('ShaderNodeSeparateXYZ', {0: g.outputs['Normal']}).outputs[2]; k = q('ShaderNodeTexNoise', {'Vector': g.outputs['Position'], 'Scale': 2.2 / size, 'Detail': 8}).outputs[0]
    f = q.span(q.calc('ADD', z, q.calc('MULTIPLY', q.calc('SUBTRACT', k, .5), .9)), cover + .30, cover + .42, 0, 1); q.L.new(q('ShaderNodeMix', {0: f, 6: (.045, .045, .05, 1), 7: old}, data_type='RGBA').outputs[2], b.inputs['Base Color']); return m


def flakes(n, wind, box_, count, r=.006, m=None, sway=.10, seed=5, keep=None):
    """Blowing snow: one mesh of tiny flakes long enough to blow through the box for the whole shot. box_ = (x0, x1, y0, y1, z0, z1)."""
    R = random.Random(seed); T = n / 30; W = Vector(wind); lo, hi = Vector((box_[0], box_[2], box_[4])), Vector((box_[1], box_[3], box_[5])); m = m or light_mat('flake', (.75, .85, 1), .55); v, f = [], []
    for i in range(3):
        if W[i] > 0: lo[i] -= W[i] * T
        else: hi[i] -= W[i] * T
    for _ in range(count):
        c = Vector([R.uniform(lo[i], hi[i]) for i in range(3)]); s = r * R.uniform(.5, 1.6)
        if keep and not keep(c, R): continue
        k = len(v); v += [tuple(c + Vector(d) * s) for d in ((1, 0, -.6), (-.6, .9, -.4), (-.5, -.9, -.3), (0, 0, 1))]; f += [(k, k + 1, k + 2), (k, k + 1, k + 3), (k + 1, k + 2, k + 3), (k + 2, k, k + 3)]
    o = obj('flakes', v, f, m); o.visible_shadow = False
    for i in range(3): drive(o, 'location', i, n, lambda t, i=i: W[i] * (t - 1) / 30 + sway * math.sin(t * .13 + i * 2 + seed))
    return o


def canvas(name='canvas', color=(.17, .145, .085), through=.5):
    """Old tent cloth: woven, stained, lets a lantern glow through."""
    m = mat(name, color, .9, bump=.5, size=.55, dirt=.4); q = Nodes(m); b = m.node_tree.nodes['Principled BSDF']; out = next(x for x in m.node_tree.nodes if x.type == 'OUTPUT_MATERIAL')
    t = q('ShaderNodeBsdfTranslucent', {0: (color[0] * 3.2, color[1] * 2.7, color[2] * 2.0, 1)}); q.L.new(q('ShaderNodeMixShader', {0: through, 1: b.outputs[0], 2: t.outputs[0]}).outputs[0], out.inputs[0]); return m


def tent(M, at=(0, 0, 0), turn=0, fall=lambda u: 0, L=4.3, W=1.8, H=1.15, n=0, wind=.012, parent=None, guys=True):
    """The group's long ridge tent: two tents sewn end to end. fall(u) 0..1 is how far the ridge has dropped at u along its length. Cloth shivers when n is given."""
    P = place('tent', None, at, parent); P.rotation_euler.z = turn; nu, nv = 64, 28; wall = .28
    def pt(u, t):  # t -1..1 across, 0 = ridge
        a = abs(t); s = 1 if t > 0 else -1; drop = fall(u); top = H * (1 - .80 * drop) - .05 * math.sin(u * math.pi * 2) ** 2 * (1 - drop); w2 = W / 2
        if a < .8: k = a / .8; y, z = k * w2, top + (min(wall, top * .6) - top) * k - .07 * math.sin(k * math.pi) * (1 + drop)
        else: k = (a - .8) / .2; y, z = w2 * (1 + .03 * k), min(wall, top * .6) * (1 - k)
        x = (u - .5) * L; fold = .022 * noise.noise((x * 2.3, s * y * 3, 2)) + .05 * drop * noise.noise((x * 2.6, s * y * 4, 9)); return Vector((x, s * y + fold, max(z + fold, .015)))
    v = [pt(i / nu, j / nv * 2 - 1) for i in range(nu + 1) for j in range(nv + 1)]; f = [(i * (nv + 1) + j, (i + 1) * (nv + 1) + j, (i + 1) * (nv + 1) + j + 1, i * (nv + 1) + j + 1) for i in range(nu) for j in range(nv)]
    for e in (0, nu): f.append(tuple(e * (nv + 1) + j for j in range(nv + 1)))
    o = soft(obj('cloth', [tuple(p) for p in v], f, M['canvas'], parent=P), 50)
    if n:
        o.shape_key_add(name='Basis')
        for k in range(2):
            s = o.shape_key_add(name='shiver%d' % k); s.slider_min = -1
            for i, p in enumerate(v): q = math.sin((i // (nv + 1)) / nu * math.pi * 5 + k * 1.6 + (i % (nv + 1)) * .5); s.data[i].co = p + Vector((0, q * wind * 1.5, q * wind)) * min(1, p.z * 3)
            keyval(s, 'value', [(g, math.sin(g * (.83 + k * .37) + k) * (.7 + .3 * math.sin(g * .09))) for g in range(0, n + 3, 2)])
    ropes, poles = [], []
    for e, u in ((-1, 0), (1, 1)):
        x = e * L / 2; z = H * (1 - .8 * fall(u))
        if z > .5: poles.append(((x, 0, 0), (x, 0, z + .16), .016)); guys and (ropes.append(((x, 0, z), (x + e * 1.5, 0, 0), .005)), poles.append(((x + e * 1.5, 0, -.2), (x + e * 1.56, 0, .75), .013)))
    for s in (-1, 1): ropes += [((k * L / 6, s * W / 2, .26 * (1 - .7 * fall(k / 6 + .5))), (k * L / 6, s * (W / 2 + .75), .02), .004) for k in (-3, -1, 1, 3)]
    if ropes: tubes('ropes', ropes, M['rope'], 6, parent=P)
    if poles: tubes('poles', poles, M['wood'], 10, parent=P)
    return P


def people(M, reach=0.0):
    """One hiker's upper body from the Chernobyl figures, re-dressed: padded jacket, wool hat, scarf, rucksack. Returned as a plain mesh so ten can share it."""
    room.person('hiker', (0, 0, 0), 0, False, {'coat': M['jacket'], 'skin': M['glove'], 'hair': M['hat'], 'dark': M['trouser']}, .16); rig = bpy.data.objects['hiker']; B = rig.pose.bones
    for s, k in (('L', 1), ('R', -1)): B['arm' + s].rotation_euler.x = math.radians(reach)
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); parts = []
    for c in list(rig.children):
        if c.name.endswith('-legs'): continue
        parts.append(place('p', bpy.data.meshes.new_from_object(c.evaluated_get(dg))))
    lean = Matrix.Translation((0, 0, .9)) @ Matrix.Rotation(-.16, 4, 'X') @ Matrix.Translation((0, 0, -.9)); extra = [ball('hat', .118, M['hat'], (0, .012, 1.725), sub=3, squash=(1, 1.1, .95)), lathe('cuff', [(.112, 1.69), (.128, 1.70), (.128, 1.745), (.112, 1.755)], M['hat'], seg=32), lathe('scarf', [(.07, 1.49), (.105, 1.50), (.115, 1.54), (.10, 1.585), (.07, 1.59)], M['scarf'], seg=28), ball('bob', .035, M['hat'], (0, .01, 1.85), sub=2)]
    extra += [box('pack', (.36, .24, .50), (0, -.27, 1.22), M['pack'], .07), box('flap', (.37, .26, .12), (0, -.275, 1.46), M['pack'], .05), tubes('roll', [((-.27, -.27, 1.60), (.27, -.27, 1.60), .085)], M['roll'], 18, bevel=.02), boxes('pockets', [((s * .205, -.27, 1.12), (.08, .16, .22)) for s in (-1, 1)], M['pack'], .03), boxes('straps', [((s * .10, -.40, 1.30), (.028, .012, .44)) for s in (-1, 1)], M['roll'], .003)]
    for o in extra:
        for x in list(o.modifiers): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=x.name)
        o.data.transform(lean @ o.matrix_basis); o.matrix_basis = Matrix()
    me = join(parts + extra); d = me.data; bpy.data.objects.remove(me)
    for c in list(rig.children): bpy.data.objects.remove(c)
    bpy.data.objects.remove(rig)
    leg = room.body('leg', [((0, 0, .74), (0, .02, .42), .10, .078, 'h'), ((0, .02, .42), (0, -.01, .12), .078, .062, 'h'), ((0, -.05, .06), (0, .14, .05), .062, .052, 'h')], .012, M['trouser']); ld = leg.data; ld.materials.append(M['boot'])
    for p in ld.polygons: p.material_index = int(p.center.z < .20)
    bpy.data.objects.remove(leg); return d, ld


def dress(M, body, k):
    """The same body in another coat colour."""
    if k == 0: return body
    d = body.copy()
    for i, m in enumerate(d.materials):
        if m == M['jacket']: d.materials[i] = M['jacket%d' % k]
    return d


def skier(body, leg, M, n, route, ph=0.0, stride=.26, rate=.145, stop=None, skis=True, poles=True, scale=1.0, pitch=0.0, lean=0.0):
    """Places a figure on skis. route(frame) -> (x, y, z, heading, pace 0..1)."""
    rig = place('skier', None); rig.scale = (scale,) * 3; R = [route(f) for f in range(0, n + 2)]
    for i in range(3): drive(rig, 'location', i, n, lambda f, i=i: R[int(f)][i])
    drive(rig, 'rotation_euler', 2, n, lambda f: R[int(f)][3]); gait = [0.0]
    for f in range(1, n + 2): gait.append(gait[-1] + rate * R[f][4])
    sw = lambda f, s=1: math.sin(gait[int(f)] + ph) * s * R[int(f)][4]; up = place('upper', body, parent=rig); drive(up, 'rotation_euler', 2, n, lambda f: .10 * sw(f)); drive(up, 'rotation_euler', 0, n, lambda f: -lean - .05 * abs(sw(f))); drive(up, 'location', 2, n, lambda f: -.03 * abs(sw(f)) - .02)
    for s in (-1, 1):
        l = place('leg', leg, (s * .105, 0, .02), rig); drive(l, 'location', 1, n, lambda f, s=s: stride * sw(f, s)); drive(l, 'rotation_euler', 0, n, lambda f, s=s: .34 * sw(f, s))
        if skis:
            k = place('skirig', None, (s * .105, 0, .0), rig); k.rotation_euler.x = pitch; drive(k, 'location', 1, n, lambda f, s=s: stride * sw(f, s)); skimesh(M['wood']).parent = k
        if poles:
            p = place('polerig', None, (s * .27, .36, 1.06), rig); tubes('pole', [((0, 0, .12), (0, -.12, -1.02), .011)], M['wood'], 8, parent=p); lathe('basket', [(.06, -.90), (.068, -.89), (.06, -.88)], M['rope'], (0, -.11, 0), parent=p, seg=16); drive(p, 'rotation_euler', 0, n, lambda f, s=s: -.30 + .42 * sw(f, -s))
    return rig


def kitmats():
    c = lambda name, col, size=.4: mat(name, col, .92, bump=.45, size=size, dirt=.35)
    return {'jacket': c('jacket', (.060, .075, .062)), 'jacket1': c('jacket1', (.085, .060, .042)), 'jacket2': c('jacket2', (.040, .050, .080)), 'hat': c('hat', (.060, .030, .028), .15), 'scarf': c('scarf', (.16, .13, .09), .15), 'glove': c('glove', (.035, .03, .028), .2), 'trouser': c('trouser', (.035, .037, .045)), 'boot': c('boot', (.028, .020, .015), .2), 'pack': c('pack', (.115, .100, .060)), 'roll': c('roll', (.060, .062, .052), .2),
            'wood': mat('wood', (.21, .12, .055), .55, bump=.2, size=.3, dirt=.4, streak=0), 'rope': mat('rope', (.24, .20, .14), .9), 'canvas': canvas()}


def firmesh(h, M, rnd, needles=9000):
    """Northern spruce: narrow, drooping, snow lying on every tier."""
    U = rnd.uniform; parts = [lathe('t', [(h * .020, -.3), (h * .014, h * .4), (.01, h)], M['bark'], seg=9)]; v, f, sv, sf = [], [], [], []; tiers = int(h * 2.6)
    for k in range(tiers):
        z = h * (.10 + .88 * k / tiers); r = h * .17 * (1 - (z / h) ** 1.25) + .12; m = max(5, int(11 - 5 * z / h))
        for a in range(m):
            t = a / m * math.tau + U(-.3, .3) + k * .7; R = r * U(.75, 1.15); d = Vector((math.cos(t), math.sin(t), 0)); side = Vector((-d.y, d.x, 0)); steps = 4; w = R * .30
            for q in range(steps):
                p0, p1 = [d * R * x + Vector((0, 0, z - R * .55 * x ** 1.4)) for x in (q / steps, (q + 1.25) / steps)]; ww = w * (1.05 - q / steps)
                for s in (-1, 1): i = len(v); v += [p0, p1, p0 + side * s * ww + (p1 - p0) * .9 + Vector((0, 0, -ww * .55))]; f.append((i, i + 1, i + 2))
                i = len(sv); up = Vector((0, 0, .035 + .02 * R)); sv += [p0 + up - side * ww * .42, p1 + up * .7, p0 + up + side * ww * .42]; sf.append((i, i + 1, i + 2))
    parts += [obj('needles', [tuple(x) for x in v], f, M['needle']), obj('cap', [tuple(x) for x in sv], sf, M['snowcap'])]; o = join(parts); d = o.data; bpy.data.objects.remove(o); return d


def forest(M, rnd, spots, kinds=4):
    M = dict(M, bark=mat('bark', (.055, .045, .038), .9, bump=.6, size=.4, dirt=.5), needle=mat('needle', (.016, .030, .022), .85), snowcap=snowmat('cap', (.58, .65, .75), .6, .3)); ms = [firmesh(rnd.uniform(7, 12), M, rnd) for _ in range(kinds)]
    for x, y, z in spots: o = place('fir', rnd.choice(ms), (x, y, z)); s = rnd.uniform(.6, 1.15); o.scale = (s, s, s * rnd.uniform(.9, 1.15)); o.rotation_euler.z = rnd.uniform(0, 6)


def foot(x, y, px, py, a, bare, side):
    """Depth of one footprint at (x, y): heel, ball, and toes when barefoot."""
    c, s = math.cos(a), math.sin(a); u, v = (x - px) * c + (y - py) * s, -(x - px) * s + (y - py) * c  # u along the foot
    if abs(u) > .30 or abs(v) > .22: return 0
    d = 0
    for cu, cv, ru, rv, k in ((-.085, 0, .062, .046, 1), (.0, side * -.012, .085, .036, .75), (.075, side * .004, .062, .058, 1)): d = max(d, k * max(0, 1 - ((u - cu) / ru) ** 2 - ((v - cv) / rv) ** 2) ** .6)
    if bare:
        for t in range(5): q = math.hypot((u - .158 + abs(t - 1) * .012) / .019, (v - side * (t - 2) * -.021) / .0125); d = max(d, .7 * max(0, 1 - q * q) ** .4)
    rim = math.exp(-((math.hypot(u / .165, v / .075) - 1) / .20) ** 2) * .22; return -d if d > .02 else rim
