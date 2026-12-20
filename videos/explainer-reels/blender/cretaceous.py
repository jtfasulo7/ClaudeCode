"""Cretaceous, part 1: the scenes. Each function builds one set and poses the puppets on it. S gives the length (S.n pictures, 24 a second) and S.f(word), the picture a word starts on."""
import bpy, math, random
from mathutils import Vector, Matrix, Quaternion, noise
from kit import *
import puppet as P, jungle as J
Z = Vector((0, 0, 1))


def yaw(deg): return Quaternion((0, 0, 1), math.radians(deg))


def begin(seed):
    fresh(8); random.seed(seed); J.U = random.Random(seed).uniform; return J.U


def draw(S, exposure): J.wrap(S.look['scale'], S.look['samples'], exposure)


# ---------- the cast ----------
class Man:
    """The traveller, with his torn suit, dead device and pack."""
    def __init__(s, pack=True, grime=.8, red=1.0, dark=.46, who='man'):
        s.rig, s.me = P.load(who); s.mats = [J.clay(m, .5, .030, .70, .16, dark, grime) for m in s.me.data.materials]; s.rest = P.Pose(s.rig)
        if red: s.device(red)
        if pack: s.pack = J.prop('pack', (0, 0, 0), dark=.7, grime=.5); P.attach(s.pack, s.rig, 'Chest', Matrix.Translation((0, .23, 1.00)) @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Diagonal((.82, .82, .82, 1)))

    def device(s, red):
        """Box and strap on the outside of his left wrist, with the only strong colour in the film."""
        p = s.rest; H = p.heads(); e = H['HandL']; d = (H['ForeL'] - e).normalized(); w = e + d * .038; n = Vector((.8, -.2, .55)); n = (n - d * d.dot(n)).normalized(); s.out = n; M = Matrix((n.cross(d), d, n)).transposed().to_4x4(); blk = mat('strap', (.014, .014, .015), .55); shell = mat('shell', (.09, .09, .085), .5); s.glow = light_mat('red', (1, .015, .01), 8)
        for nm, sz, off, m in (('case', (.046, .050, .016), .046, shell), ('face', (.034, .036, .004), .055, blk), ('lamp', (.013, .013, .005), .057, s.glow)): o = box(nm, sz, (0, 0, 0), m, .003); P.attach(o, s.rig, 'ForeL', Matrix.Translation(w + n * off) @ M); s.box = o if nm == 'case' else s.box if nm != 'case' else None
        o = lathe('strap', [(.040, -.013), (.045, -.013), (.045, .013), (.040, .013)], blk, seg=28); P.attach(o, s.rig, 'ForeL', Matrix.Translation(w) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()); o = lamp('POINT', (0, 0, 0), (1, .02, .01), .05 * red, .008); P.attach(o, s.rig, 'ForeL', Matrix.Translation(w + n * .095)); s.lamp = o.data

    def stand(s, at, turn, floor=0.0, hands=((.24, .02, .86), (.24, .02, .86)), lean=0, look=0):
        """On his feet. hands: (out to the side, forward, height) for left and right. lean: degrees forward from the hips up. look: head turn, his left is plus."""
        p = s.rest.copy(); p.root += Vector((at[0], at[1], floor)); p.spin(turn, (at[0], at[1], 0)); F = yaw(turn); p.fwd, p.left, p.O, p.g = F @ Vector((0, -1, 0)), F @ Vector((1, 0, 0)), Vector((at[0], at[1], 0)), floor
        for k, d in (('Spine', lean * .5), ('Chest', lean * .5), ('Neck', -lean * .15)): p.turn(k, p.left, d)
        p.turn('Neck', Z, look * .4); p.turn('Head', Z, look * .6)
        for c, k, (out, fw, z) in (('L', 1, hands[0]), ('R', -1, hands[1])):
            t = p.O + p.left * out * k + p.fwd * fw + Z * (floor + z); along = (t - p.heads()['Fore' + c]).normalized() if fw > .1 else -Z + p.fwd * .25; s.hand(p, c, t, along, -p.left * k, 28, 12, t + p.left * .35 * k - p.fwd * .6 - Z * .2)
        return p

    def act(s, S, fn):
        """fn(picture) gives the pose; one new pose every second picture, with the small shifts a hand-moved puppet has."""
        fr = list(range(1, S.n + 1, 2)); R = random.Random(len(s.me.name) + S.n); poses = []
        for f in fr:
            p = fn(f); br = math.sin(f / 24 * 1.7 + len(s.me.name))
            for k, a in (('Chest', .55 * br), ('Neck', R.uniform(-.25, .25)), ('Head', R.uniform(-.35, .35) - .3 * br)): p.turn(k, p.left, a) if hasattr(p, 'left') else None
            poses.append(p)
        P.play(s.rig, poses, fr); J.boil(s.mats, fr)

    def crouch(s, at, turn, h=lambda x, y: 0, low=.36, lean=(16, 12, 8, 4, -6), stance=(.12, -.06), width=.15):
        """On his haunches with both boots planted. turn: 0 faces the viewer (-y)."""
        p = s.rest.copy(); p.spin(turn); F = yaw(turn); fwd, left = F @ Vector((0, -1, 0)), F @ Vector((1, 0, 0)); O = Vector((at[0], at[1], 0)); g = h(*at); p.root = O + Z * (g + low) - fwd * .14; p.fwd, p.left, p.O, p.g = fwd, left, O, g
        for k, d in zip(('Hips', 'Spine', 'Chest', 'Neck', 'Head'), lean): p.turn(k, left, d)
        for c, k, st in (('L', 1, stance[0]), ('R', -1, stance[1])):
            a = O + left * width * k + fwd * st; a.z = h(a.x, a.y) + .105; p.reach('Thigh' + c, 'Shin' + c, 'Foot' + c, a, a + fwd * 1.2 + left * .3 * k + Z * .8)
            for b in ('Foot', 'Toe'): p.R[b + c] = F @ p.rest[b + c].to_quaternion()
        return p

    def hand(s, p, c, at, along, palm, curl=20, thumb=10, elbow=None):
        """Put one hand somewhere with its palm facing a given way. Returns the middle of the palm."""
        k = 1 if c == 'L' else -1; at = Vector(at); p.reach('Arm' + c, 'Fore' + c, 'Hand' + c, at, elbow or at + p.left * .7 * k - Z * .7 - p.fwd * .5); return P.grip(p, c, along, palm, curl, thumb)


class Beast:
    """The creature, with fur stuck on tuft by tuft."""
    def __init__(s, dark=.62, fur=26000):
        s.rig, s.me = P.load('bird'); s.mats = [J.clay(m, .55, .16, .72, .10, dark) for m in s.me.data.materials if m.name != 'mouth']; s.rest = P.Pose(s.rig)
        if fur: s.fur = P.fur(s.rig, s.me, ('Body', 'Neck1', 'Neck2', 'Neck3', 'Neck4'), fur, .16, ((.022, .020, .020), (.20, .175, .145)))

    def stand(s, at, turn, neck=(14, 13, 11, 6), head=4, jaw=3, swing=(0, 0, 0, 0, 0), floor=0.0):
        """neck/head/jaw: degrees down from its upright rest. swing: degrees left or right along neck and head."""
        p = s.rest.copy(); p.spin(turn); ax = yaw(turn) @ Vector((1, 0, 0)); p.ax = ax
        for k, d, w in zip(('Neck1', 'Neck2', 'Neck3', 'Neck4', 'Head'), (*neck, head), swing): p.turn(k, ax, d); p.turn(k, Z, w)
        p.turn('Jaw', yaw(sum(swing)) @ ax, jaw); p.root += Vector((at[0] - p.root.x, at[1] - p.root.y, floor)); return p


    def walk(s, f, at, turn, speed=.055, stride=1.5, lift=.42, begin_=0, stop=1e9, **kw):
        """Four-legged walk along its facing, feet planted between steps. at: where it would be at picture 0. Stops at picture stop."""
        g = max(0, min(f, stop) - begin_); go = speed * g; F = yaw(turn); fwd = F @ Vector((0, -1, 0)); x = Vector((at[0], at[1], 0)) + fwd * go; p = s.stand((x.x, x.y), turn, **kw); R0 = s.rest.heads(); root = s.rest.root; bob = .05 * math.sin(go / stride * math.tau * 2); p.root.z += bob - .05; base = Vector((p.root.x, p.root.y, kw.get('floor', 0)))
        for c, lag in (('L', 0), ('R', .5)):
            for a, b, e, ph in (('Arm', 'Fore', 'Palm', .25), ('Thigh', 'Shin', 'Foot', 0)):
                u = (go / stride + lag + ph) % 1; off, up = (stride * (.36 - u), 0) if u < .72 else (stride * (-.36 + .72 * smooth(.72, 1, u)), math.sin((u - .72) / .28 * math.pi) * lift); r0 = R0[e + c] - Vector((root.x, root.y, 0)); p.reach(a + c, b + c, e + c, base + F @ r0 + fwd * off + Z * up)
        return p

    def act(s, S, fn):
        fr = list(range(1, S.n + 1, 2)); P.play(s.rig, [fn(f) for f in fr], fr); J.boil(s.mats, fr, .008)


# ---------- scenes ----------
def thicket(S, seed, clear, trees, wet=True, ferns=70, near=(), gap=0.0):
    """Forest floor with an open patch in the middle. clear(x, y) says where nothing may grow."""
    U = begin(seed); K = J.Set(dry=not wet); h = lambda x, y: J.lumps(x, y) * .5 * smooth(.4, 2.5, math.hypot(x, y)) - .03; J.ground(K, h); free = lambda x, y: not clear(x, y)
    J.scatter(K.stones, J.spots(900, (-1.8, 1.8, -2.2, 1.2), lambda x, y: noise.noise(Vector((x, y, 9)) * 1.3) > -.15), (.008, .028), h, .003, 1); J.scatter(K.twigs, J.spots(30, (-2.2, 2.2, -2, 4), free), (.2, .7), h, -.01, .08)
    J.scatter(K.tufts, J.spots(230, (-3.2, 3.2, -2, 5), lambda x, y: free(x, y) and noise.noise(Vector((x, y, 3)) * 1.2) > -.08), (.06, .20), h, .02); J.scatter(K.ferns, near, (.45, .72), h); J.scatter(K.ferns, J.spots(ferns, (-7, 7, 1.5, 13), free), (.6, 1.35), h)
    J.forest(K, trees, [(x, y, U(6, 12)) for x, y in J.spots(34, (-16, 16, 11, 25), lambda x, y: abs(x - .4) > gap)], h); return K, h, U


FLASH = (1, .25, .85, .5, .6, .3, .16, .08, .04)


def storm(S, strikes, at=(-.06, 1, .42), key=(-5.5, 11, 11), to=(.6, 6.5, 4), power_=5000, ends=((-3.2, 30, 20), (-.9, 30, 9.5)), low=.34, front=240):
    """Night rain light: almost nothing, until a strike (picture, strength). Returns the brightness at each picture."""
    fr = list(range(1, S.n + 1, 2)); lv = [max([k * FLASH[int((f - f0) // 2)] for f0, k in strikes if 0 <= f - f0 < 18] or [0]) for f in fr]
    s, hit = J.dome((.020, .026, .040), (.008, .010, .016), .8, .7, (at, (.42, .52, .74))); wd = bpy.context.scene.world.node_tree
    for f, v in zip(fr, lv): hit.default_value = v; hit.keyframe_insert('default_value', frame=f)
    J.step(wd); m = light_mat('bolt', (.80, .88, 1), 30)
    for i, (f0, k) in enumerate(strikes):
        if k > .7: o = J.bolt(*ends, m, 5 + i, .085); J.curve(o, 'hide_render', 0, [1, f0, f0 + 2, f0 + 4, f0 + 8], [0 if f0 <= 1 else 1, 0, 1, 0, 1]); J.step(o)
    for a, t, e, base in ((key, to, power_, 0), ((3.5, 5, 6), (0, .3, .9), 650, .42), ((-2.6, -2.8, 3.4), (0, .2, .75), front, low), ((-1.5, 2.8, 7), (.5, 7, 3.6), 700, 0)):
        l = lamp('SPOT', a, (.76, .86, 1), e, .07, to=t, spot_size=1.0); J.curve(l.data, 'energy', 0, fr, [e * (base + (1 - base * .5) * v) for v in lv]); J.step(l.data)
    return dict(zip(fr, lv))


def fours(M, at, turn, h=lambda x, y: 0, sag=0.0, step=(0, 0, 0, 0), look=0):
    """On hands and knees. step: how far forward left hand, right hand, left knee, right knee are."""
    p = M.rest.copy(); p.spin(turn); F = yaw(turn); fwd, left = F @ Vector((0, -1, 0)), F @ Vector((1, 0, 0)); O = Vector((at[0], at[1], 0)); g = h(*at); p.fwd, p.left, p.O, p.g = fwd, left, O, g; p.root = O + Z * (g + .56 - sag)
    p.turn('Hips', left, 74 + sag * 30); p.turn('Chest', left, 6); p.turn('Neck', left, -28 + look * .4); p.turn('Head', left, -22 + look * .6)
    for c, k, a, b in (('L', 1, step[0], step[2]), ('R', -1, step[1], step[3])):
        lf = lambda q: .16 * max(0, q[1]); q = a if isinstance(a, tuple) else (a, 0); t = O + left * .21 * k + fwd * (.60 + q[0]); t.z = h(t.x, t.y) + .075 + lf(q); p.reach('Arm' + c, 'Fore' + c, 'Hand' + c, t, t + left * .25 * k - fwd * .5 + Z * .4); P.grip(p, c, fwd + left * .15 * k, -Z, 8, 4)
        q = b if isinstance(b, tuple) else (b, 0); t = O + left * .13 * k + fwd * (-.40 + q[0]); t.z = h(t.x, t.y) + .10 + lf(q) * .6; p.reach('Thigh' + c, 'Shin' + c, 'Foot' + c, t, t + fwd * .7 - Z * .6)
    return p


def land(S):
    """He drops out of nowhere into mud, on hands and knees, in the rain."""
    K, h, U = thicket(S, 31, lambda x, y: math.hypot(x, y) < 1.2, [(-2.7, 2.9, .75, 40), (2.9, 3.8, .85, 200), (-4.8, 7.5, .9, 100), (1.4, 8.2, .9, 10)], near=[(-1.5, .9), (1.6, .8), (-1.35, -1.0), (1.3, -1.35), (.4, 2.0)]); J.water((1.7, 1.5), (0, -.25, -.030), S.n, ripple=.7, rings=((.2, -.5, 3, .9), (-.25, -.4, 5, .7)))
    M = Man(True, 1.0, 1); up = S.f('device') - 8; sc = bpy.context.scene; R = random.Random(4)
    def fn(f):
        fall = max(0, 5 - f) * .34; hit = smooth(5, 8, f) - smooth(12, 26, f); a = fours(M, (0, .15), 14, h, .17 * hit, look=24 * hit + 10 * math.sin(f / 13)); a.root.z += fall
        if f < up - 14: return a
        k = smooth(up - 14, up + 8, f); b = M.crouch((0, -.05), 14, h, .34, (6, 8, 8, 10, 12), (.10, -.12)); H = b.O + b.fwd * .46 + Z * .66; M.hand(b, 'L', H - b.left * .02, -b.left * .95 + Z * .12 + b.fwd * .1, -Z * .5 - b.fwd, 22, 14); M.hand(b, 'R', H + b.left * .02 - Z * .16, b.left * .9 + b.fwd * .3, Z * .8 - b.fwd * .3, 34, 20); c = a.blend(b, k); c.left, c.fwd = b.left, b.fwd; return c
    M.act(S, fn); fr = list(range(1, S.n + 1, 2)); J.curve(M.lamp, 'energy', 0, fr, [.22 * R.uniform(.55, 1) for _ in fr]); J.step(M.lamp); J.rain(S.n, (9, 9, 8), (0, 3.2, 3.2), 3000, .26, (.06, .03), .38, .0014); J.rain(S.n, (2.4, 1.6, 3), (0, -1.4, 1.2), 260, .13, (.06, .03), .4, .0008)
    storm(S, [(1, 1.1), (S.f('dark') + 10, .75)], low=1, front=420); J.lens((.30, -2.55, .42), (-.02, .3, .62), 30, 2.6, 2.5); draw(S, 1.0)


def device(S):
    """The thing on his wrist: built for minutes. Its light fades and goes out."""
    K, h, U = thicket(S, 32, lambda x, y: math.hypot(x, y) < 1.0, [(-2.2, 2.6, .75, 40), (2.4, 3.2, .85, 200), (.6, 6.5, .9, 10)], near=[(-1.2, 1.1), (1.3, 1.0)]); M = Man(True, 1.0, 1); die = S.f('died'); R = random.Random(8)
    def fn(f):
        b = M.crouch((0, 0), 8, h, .34, (8, 10, 10, 14, 16), (.10, -.12)); t = .004 * math.sin(f * 2.3); H = b.O + b.fwd * .50 + Z * (.64 + t); M.hand(b, 'L', H - b.left * .02, -b.left * .95 + Z * .12 + b.fwd * .1, -Z * .5 - b.fwd, 22, 14); M.hand(b, 'R', b.heads()['ShinR'] + Z * .09, b.fwd * .8 - Z * .3, -Z, 24, 10); return b
    M.act(S, fn); fr = list(range(1, S.n + 1, 2)); lv = [(1 if f < S.f('crossed') else mix(1, .30, smooth(S.f('crossed'), die - 6, f))) * R.uniform(.55, 1) if f < die - 2 else (.5 if f in range(die + 2, die + 5) else .12 if f < die + 8 else 0) for f in fr]
    J.curve(M.lamp, 'energy', 0, fr, [.16 * v for v in lv]); J.step(M.lamp); power(M.glow, [(f, .05 + 8 * v) for f, v in zip(fr, lv)]); J.step(M.glow.node_tree); J.rain(S.n, (6, 6, 5), (0, 2.8, 2.4), 1600, .22, (.06, .03), .35, .0012); J.rain(S.n, (1.2, .7, 1.4), (0, -.55, 1.1), 90, .09, (.06, .03), .35, .0005)
    storm(S, [(S.f('million'), .55)], low=1, front=260); bpy.context.scene.frame_set(1); bpy.context.view_layer.update(); W = M.box.matrix_world; w, n = W.translation.copy(), (W.to_3x3() @ Z).normalized(); J.lens(w + n * .36 + Vector((.10, -.10, .05)), w + Vector((.0, 0, .035)), 36, 7, .40); lamp('POINT', w + Vector((.3, -.6, .5)), (.8, .9, 1), 5, .15); draw(S, 1.2)


def calls(S):
    """He stands small in front of the trees. Two flashes, and something is there, then closer."""
    K, h, U = thicket(S, 33, lambda x, y: abs(x) < .9 and y < 9, [(-2.6, 2.6, .85, 40), (3.0, 3.4, .9, 200), (-4.6, 7.2, 1.0, 100), (5.0, 8.0, 1.0, 10)], ferns=90, near=[(-1.3, -.5), (1.4, -.7), (-1.6, .6), (1.7, .7)]); M = Man(True, 1.0, 0)
    M.act(S, lambda f: M.stand((-.42, 0), 172, h(-.4, 0), ((.26, .06, .88), (.25, .10, .92)), 8, mix(18, -24, smooth(S.f('something', 1) - 2, S.f('something', 1) + 8, f)) + 3 * math.sin(f / 7)))
    a = Beast(.5, 14000); b = Beast(.5, 14000); a.act(S, lambda f: a.walk(f, (3.5, 10.5), -80, .030, neck=(2, 4, 6, 6), head=2, jaw=3 + 14 * smooth(4, 14, f))); b.act(S, lambda f: b.walk(f, (-5.6, 17.5), 72, .03, neck=(0, 2, 4, 6), head=-6, jaw=3 + 16 * smooth(S.f('something', 1), S.f('something', 1) + 10, f)))
    J.rain(S.n, (10, 10, 8), (0, 3.5, 3.5), 3200, .26, (.06, .03), .36, .0015); storm(S, [(S.f('moaned') - 2, 1.0), (S.f('answered') - 2, 1.15)], key=(-7, 16, 12), to=(.5, 12, 3.5), power_=7500, low=.9, front=420); J.lens((.12, -2.9, 1.30), (.05, 4, 2.10), 26, 4, 4.8); draw(S, 1.1)


def crawl(S):
    """Hands and knees, fast, for the thickest cover he can see."""
    K, h, U = thicket(S, 34, lambda x, y: abs(y) < .7 or math.hypot(x + 1.2, y) < 1.1, [(-3.4, 3.2, .8, 40), (1.7, 3.0, .9, 200), (-.8, 6.5, 1.0, 100)], near=[(-.2, 1.0), (.9, .95), (1.5, -1.1), (-2.4, -.9)]); J.nest(K, (-1.75, .1, -.02), 80); M = Man(True, 1.0, 0)
    def fn(f):
        go = .024 * f; st = .46; q = []
        for ph in (0, .5, .5, 0): u = (go / st + ph) % 1; q.append((st * (.32 - u), 0) if u < .64 else (st * (-.32 + .64 * smooth(.64, 1, u)), math.sin((u - .64) / .36 * math.pi)))
        return fours(M, (.72 - go, .05), -90, h, .05 + .02 * math.sin(go / st * math.tau), q, 6 + 5 * math.sin(f / 5))
    M.act(S, fn); J.rain(S.n, (8, 7, 6), (0, 2.5, 2.6), 2400, .24, (.06, .03), .36, .0014); J.rain(S.n, (2.6, 1, 2), (0, -1.3, 1), 180, .13, (.06, .03), .36, .0008); storm(S, [(8, .7), (S.n - 16, .5)], low=.8, front=420); J.lens((.22, -3.1, .42), (-.22, .4, .74), 27, 3, 3.1); draw(S, 1.05)



def water_side(S, rings=(), seed=4, sky_=1.0, near=True, skip=None):
    """The river bend, evening. Near bank where he is, a spit across the water, dark trees behind."""
    U = begin(seed); K = J.Set()
    def bank(x): return .98 + .16 * math.sin(x * .9 + .4) + .06 * math.sin(x * 3.1)
    def far(x): return 3.0 + .40 * math.sin(x * .8 + 4.2) + .14 * math.sin(x * 2.3)
    def back(x): return 7.4 + .5 * math.sin(x * .5)
    def h(x, y):
        d = max(min(y - bank(x), far(x) - y), min(y - back(x), back(x) + 2.6 - y)); z = J.lumps(x, y) * .55
        return (z + .13) * smooth(0, .45, -d) - .02 if d < 0 else -.02 - .5 * smooth(0, .9, d) + z * .45
    dry = lambda x, y: h(x, y) > .03; moss = lambda x, y, s, t: dry(x, y) and noise.noise(Vector((x, y, 3)) * s) > t
    J.ground(K, h); J.water((40, 16), (0, 5, -.045), S.n, rings=rings)
    J.scatter(K.stones, J.spots(2600, (-1.6, 1.8, -1.6, 1.4), lambda x, y: noise.noise(Vector((x, y, 9)) * 1.1) > -.22), (.007, .026), h, .003, 1); J.scatter(K.stones, J.spots(260, (-3.5, 3.5, -1.5, 9), lambda x, y: -.07 < h(x, y) < .05), (.02, .09), h, .015, .4)
    J.scatter(K.twigs, [(.75, .55), (.95, -.35), (-.85, -.9), (.6, 3.5), (1.9, 3.5), (-.4, 4.1)], (.5, .95), h, -.012, .08); J.scatter(K.twigs, J.spots(40, (-3, 3, -1.5, 7), dry), (.12, .4), h, -.006, .08)
    J.scatter(K.tufts, J.spots(230, (-2.2, 2.2, -1.6, 1.0), lambda x, y: abs(x + .1) > .62 and moss(x, y, 1.3, -.12)), (.05, .15), h, .02); J.scatter(K.tufts, J.spots(260, (-3.6, 3.6, 2.7, 7.4), lambda x, y: moss(x, y, 1.1, .02)), (.07, .22), h, .03); J.scatter(K.tufts, J.spots(200, (-8, 8, 9.9, 14), dry), (.2, .5), h, .05)
    J.scatter(K.ferns, [(-1.05, .42), (1.12, .42), (-.72, -1.28), (1.5, .1), (-1.5, -.2)], (.34, .48), h); J.scatter(K.ferns, [(-1.3, 3.5), (2.2, 3.3), (2.7, 4.2), (-2.6, 4.4)], (.4, .6), h); J.scatter(K.ferns, J.spots(60, (-9, 9, 10, 17), dry), (.7, 1.6), h)
    J.prop('log', (-1.15, .12, h(-1.15, .12) - .03), 118, .42); J.prop('log', (2.0, 3.75, h(2, 3.7) - .05), 80, .55); J.prop('log', (-2.9, 6.2, .05), 70, .8)
    J.forest(K, [(-6.2, 13.5, .9, 20), (6.4, 12.6, .8, 130)], [(U(-14, 14), U(13, 27), U(4.5, 10)) for _ in range(44)], h)
    s = J.dome((.16, .20, .28), (.025, .034, .056), .62, .75); lamp('SPOT', (-5, -1, 7.5), (.86, .93, 1), 1500, .12, to=(0, 5, 2.4), spot_size=.9); lamp('SPOT', (-2.4, -1.6, 3.0), (.88, .94, 1), 170, .05, to=(-.2, .5, .3), spot_size=.9); lamp('SPOT', (5.5, 10, 6), (.62, .76, 1), 2200, .15, to=(.6, 5, 3), spot_size=.9); lamp('SPOT', (3.5, 3.5, 5), (.8, .9, 1), 260, .08, to=(.3, .4, 0), spot_size=.7); return K, h, U


def filling(M, h, lift=0.0, back=0.0, still=1.0, f=0, look=0, dip=False):
    """Crouched at the water with the bottle in his left hand. lift raises it out, back draws it to his chest."""
    if dip:  # right at the edge, the bottle lying in the water
        p = M.crouch((-.22, .60), 146, h, .34, (24, 18, 12, 2, -10), (.12, -.08)); p.turn('Neck', p.left, -look * .4); p.turn('Head', p.left, -look * .6); c = p.O + p.fwd * .66 - Z * (.005 - .10 * lift - .004 * math.sin(f * 2.1) * (1 - still)) + p.left * .05; p.palm = M.hand(p, 'L', c - p.fwd * .085 + p.left * .03, p.fwd * .9 - Z * .35, -p.left, 48, 40); M.hand(p, 'R', p.heads()['ShinR'] + Z * .085 - p.fwd * .06, p.fwd * .8 - Z * .25 + p.left * .2, -Z + p.fwd * .2); return p
    p = M.crouch((-.42, .18), 128, h); p.turn('Neck', p.left, -look * .4); p.turn('Head', p.left, -look * .6); sh = .004 * math.sin(f * 2.1) * (1 - still); c = p.O + p.fwd * (.60 - .22 * back) + Z * (p.g + .60 + .05 * lift + .06 * back + sh) + p.left * .06
    q = M.hand(p, 'L', c + p.left * .03 - p.fwd * .105 + Z * .01, p.fwd * .85 + Z * .12 + p.left * .1, -p.left, 48, 40); kn = p.heads()['ShinR']; M.hand(p, 'R', kn + Z * .085 - p.fwd * .06, p.fwd * .8 - Z * .25 + p.left * .2, -Z + p.fwd * .2); p.palm = q; return p


def hold_bottle(M, p, level=.6): bo = J.bottle(level); P.attach(bo, M.rig, 'HandL', Matrix.Translation(p.palm - p.left * .040) @ Matrix.Rotation(.10, 4, 'X'), p); return bo


DRINK = dict(neck=(34, 30, 24, 14), head=-30)


def river(S):
    """It drinks. He does not breathe. It has not noticed him."""
    rise = S.f('took') - 10; K, h, U = water_side(S, [(-1.1, 2.6, f, .8) for f in range(1, rise, 34)]); B = Beast(); fl = h(1.4, 5) - .02; a = B.stand((1.75, 5.9), -48, jaw=2, floor=fl, **DRINK); b = B.stand((1.75, 5.9), -48, jaw=8, floor=fl)
    def beast(f): k = smooth(rise, rise + 26, f); c = a.blend(b, k); c.turn('Neck4', c.ax if hasattr(c, 'ax') else a.ax, 1.2 * math.sin(f / 7) * (1 - k)); c.turn('Jaw', a.ax, 3 * math.sin(f / 4) * (1 - k)); return c
    B.act(S, beast); M = Man(); go = S.f('took') + 4; first = filling(M, h); M.act(S, lambda f: filling(M, h, smooth(go, go + 18, f), smooth(go + 6, go + 34, f), 0, f, 16)); hold_bottle(M, first); J.lens((.02, -2.85, 2.02), (.02, 2.0, 1.22), 30, 2.4, 4.2); draw(S, 1.25)


def bush(S, day=False):
    """Night, rain. He hides; lightning shows what is standing behind him. By day: the same place, the same man, and it was no dream."""
    U = begin(11); K = J.Set(); h = lambda x, y: J.lumps(x, y) * .5 * smooth(.4, 2.5, math.hypot(x, y)) - .03
    J.ground(K, h); J.water((1.1, .6), (.20, -1.25, -.028), S.n, ripple=.15 if day else .6)
    J.scatter(K.stones, J.spots(900, (-1.5, 1.5, -2.0, .2), lambda x, y: noise.noise(Vector((x, y, 9)) * 1.3) > -.15), (.008, .030), h, .003, 1); J.scatter(K.stones, [(-1.15, -.15), (-1.45, .35), (1.3, .1), (1.55, -.5), (-1.2, -.95)], (.16, .30), h, .06, .3); J.scatter(K.twigs, J.spots(26, (-1.6, 1.6, -1.9, 1), lambda x, y: True), (.25, .7), h, -.01, .08)
    J.scatter(K.tufts, J.spots(150, (-2.6, 2.6, -2, 3), lambda x, y: math.hypot(x, y) > 1.0 and noise.noise(Vector((x, y, 3)) * 1.2) > -.05), (.06, .18), h, .02)
    J.nest(K, (0, .25, -.02)); J.scatter(K.ferns, [(-1.15, -.55), (1.2, -.45), (-1.5, .1), (1.6, .2), (-.75, -1.75), (.85, -1.7), (-1.9, -.6), (1.9, -.8)], (.5, .75), h); J.scatter(K.ferns, J.spots(70, (-6, 6, 2, 12), lambda x, y: abs(x - .8) > .8), (.7, 1.5), h)
    J.forest(K, [(-2.5, 2.3, .78, 40), (2.6, 2.7, .80, 200), (-4.4, 7.2, .9, 100), (5.2, 6.5, 1.0, 10)], [(x, y, U(5, 9)) for x, y in J.spots(40, (-15, 15, 11, 24), lambda x, y: abs(x) > 2.6 or y > 19)], h)
    M = Man(grime=1.0, pack=False, red=0 if day else .0001); strike = S.f('told') + 2 if not day else 0; wake = S.f('dream', 1) - 6 if day else 0
    def fn(f):
        k = smooth(strike + 8, strike + 20, f) if not day else 0; a = smooth(wake, wake + 14, f) if day else 1; p = M.crouch((.05, .12), -38, lambda x, y: -.03, .34 + (.012 if day else 0), (14 + 8 * (1 - a), 10 + 5 * (1 - a), 8, 6 * (1 - a), 14 * (1 - a)), (.16, -.10)); p.turn('Neck', Z, mix(-4, 10, a) + 10 * k * .3); p.turn('Head', Z, mix(-6, 16, a) + 10 * k); p.turn('Head', p.left, mix(4, -20, a) - 5 * k); sh = 0 if day else .006 * math.sin(f * 2.6)
        kn = p.heads()['ShinL']; M.hand(p, 'L', kn + Z * (.075 + sh) - p.left * .05 - p.fwd * .05, p.fwd * .35 - p.left * .8 - Z * .2, -Z - p.fwd * .2, 35, 10); M.hand(p, 'R', kn + Z * (.105 + sh) - p.left * .20 - p.fwd * .03, p.fwd * .4 + p.left * .7 - Z * .15, -Z - p.fwd * .2, 35, 10); return p
    M.act(S, fn)
    if day:
        daylight(strength=.90, key=480); fly(S, [((-7, 34, 17), (4.4, 0, -.4), 2.6), ((6, 46, 24), (-2.0, 0, .2), 2.2)])
    else:
        B = Beast(.5); B.act(S, lambda f: B.stand((2.15, 6.3), -62, (-4, 2, 6, 6), 6 + 2 * math.sin(f / 16), 6 + 4 * smooth(strike, strike + 12, f), (0, 0, 0, 2 * math.sin(f / 22), 4 * math.sin(f / 22))))
        J.rain(S.n, (9, 9, 8), (0, 3.2, 3.2), 2600, .26, (.06, .03), .35, .0014); J.rain(S.n, (2.4, 1.2, 3), (0, -1.5, 1.2), 160, .13, (.06, .03), .35, .0007); storm(S, [(strike, 1.05), (strike + 26, .8)], low=.85, front=330)
    J.lens((-.02, -3.05, .62), (.05, 1.0, 1.36), 30, 2.2, 3.2); draw(S, .9 if day else 1.0)


def dawn(S): bush(S, True)


def daylight(low=(.30, .34, .37), high=(.14, .165, .19), strength=1.0, key=260):
    """Flat, gray and cold: nowhere to hide."""
    d = J.dome(low, high, strength, .45); lamp('AREA', (-3.5, -3.5, 7), (.90, .95, 1), key, 3.5, to=(0, 1, .5)); lamp('AREA', (5, 8, 9), (.82, .90, 1), key * 1.6, 5, to=(0, 2, .5)); return d


def flyer():
    """Something with a ten-metre wingspan, seen from far below. Skin stretched on three bones a side."""
    if (me := bpy.data.meshes.get('flyer')): return me
    m = J.stuff('hide', (.030, .030, .034), (.080, .076, .074), .8, .3, .3); v = [(0, -.34, .02), (0, .30, .02), (0, -.30, -.04), (0, .26, -.03)]; f = []
    for k in (1, -1):
        b = len(v); v += [(.05 * k, -.16, .03), (.30 * k, -.22, .07), (.56 * k, -.17, .09), (1.0 * k, .06, .10), (.62 * k, .06, .06), (.30 * k, .16, .03), (.05 * k, .24, .02)]; q = [(b, b + 1, b + 5, b + 6), (b + 1, b + 2, b + 4, b + 5), (b + 2, b + 3, b + 4), (0, b, b + 6, 1), (2, b, 0), (2, 3, b + 6, b), (3, 1, b + 6)]; f += q if k > 0 else [t[::-1] for t in q]
    J.Set.rod(v, f, [(Vector((0, -.16, .02)), Vector((0, -1, .1)), .045), (Vector((0, -.42, .05)), Vector((0, -1, .1)), .026), (Vector((0, -.60, .06)), Vector((0, -1, 0)), .034), (Vector((0, -.98, .04)), Vector((0, -1, 0)), .003)], 8); J.Set.rod(v, f, [(Vector((0, -.60, .065)), Vector((0, 1, .4)), .020), (Vector((0, -.46, .13)), Vector((0, 1, .4)), .002)], 6)
    for k in (1, -1): J.Set.rod(v, f, [(Vector((.04 * k, .24, 0)), Vector((0, 1, 0)), .014), (Vector((.06 * k, .52, -.01)), Vector((0, 1, 0)), .006)], 6)
    o = obj('flyer', v, f, m); me = o.data; me.name = 'flyer'; bpy.data.objects.remove(o); return me


def fly(S, birds):
    """birds: (start, metres a second, half wingspan). Gliding, with a slow beat now and then."""
    t = list(range(1, S.n + 1, 2))
    for i, (a, v, k) in enumerate(birds):
        o = place('flyer', flyer(), a); o.scale = (k, k, k); v = Vector(v); o.rotation_mode = 'XYZ'; head = math.atan2(v.x, -v.y)
        for j in range(3): J.curve(o, 'location', j, t, [a[j] + v[j] * f / 24 + (.05 * k * math.sin(f / 9 + i) if j == 2 else 0) for f in t])
        for j, g in ((0, lambda f: .05 * math.sin(f / 15 + i)), (1, lambda f: .22 * math.sin(f / 21 + i * 2)), (2, lambda f: head)): J.curve(o, 'rotation_euler', j, t, [g(f) for f in t])
        J.curve(o, 'scale', 2, t, [k * (1 + 1.6 * max(0, math.sin(f / 5 + i)) * (math.sin(f / 23 + i) > .4)) for f in t]); J.step(o)


# ---------- the lab, year 2214 ----------
LAMPS = []


def lab(S, front=1.0, people=True):
    """A windowless round hall with the machine in the middle. Sickly light, real clutter."""
    U = begin(21); wall, dark, floor, rub = J.stuff('wall', (.150, .172, .158), (.270, .298, .278), .75, 1.3, .25), J.stuff('steel', (.035, .040, .040), (.090, .100, .095), .55, .5, .25), J.stuff('floor', (.060, .068, .064), (.120, .132, .124), .42, 1.8, .15), J.stuff('rubber', (.010, .010, .011), (.026, .026, .027), .6, .3, .3)
    box('floor', (16, 16, .1), (0, 0, -.05), floor, 0); seams = [((x, 0, .001), (.012, 16, .004)) for x in (-4, -2, 0, 2, 4)] + [((0, y, .001), (16, .012, .004)) for y in (-4, -2, 0, 2, 4)]; boxes('seams', seams, rub, 0)
    W, ribs, rails = [], [], []; R_ = 5.6
    for i in range(22):  # curved wall of hand-cut panels
        a = math.radians(-20 + i * 10); Q = Matrix.Rotation(a, 4, 'Z')
        for j in range(5): o = box('panel', (.95, .07, .98), (0, 0, 0), wall, .012); o.matrix_world = Q @ Matrix.Translation((R_ + U(-.012, .012), 0, .55 + j * 1.02)) @ Matrix.Rotation(math.pi / 2 + U(-.006, .006), 4, 'Z')
        if i % 3 == 0: o = box('rib', (.16, .20, 5.3), (0, 0, 0), dark, .01); o.matrix_world = Q @ Matrix.Translation((R_ - .10, .49, 2.65))
        if i % 4 == 1:
            o = box('rack', (.80, .42, 1.95), (0, 0, 0), dark, .015); B = Q @ Matrix.Translation((R_ - .34, 0, .98)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z'); o.matrix_world = B
            for r_ in range(7): q = box('unit', (.70, .03, .20), (0, 0, 0), wall if r_ % 3 else rub, .006); q.matrix_world = B @ Matrix.Translation((0, .215, -.78 + r_ * .255)); [setattr(ball('pip', .010, pip, sub=1), 'matrix_world', B @ Matrix.Translation((-.28 + c * .055 + U(-.01, .01), .238, -.78 + r_ * .255 + U(-.04, .04)))) for c in range(random.randint(1, 6))] if (pip := bpy.data.materials.get('pip') or light_mat('pip', (.65, .95, .75), 3)) else None
    for z, r in ((3.3, .05), (3.45, .035), (4.0, .07)): hose('pipe', [(math.cos(math.radians(a)) * (R_ - .2), math.sin(math.radians(a)) * (R_ - .2), z) for a in range(-20, 201, 20)], r, dark)
    tube = light_mat('tube', (.80, 1, .86), 5); LAMPS.clear()
    for a in range(0, 360, 45): x, y = math.cos(math.radians(a)) * 2.9, math.sin(math.radians(a)) * 2.9; o = box('tube', (1.5, .06, .06), (x, y, 4.1), tube, .01); o.rotation_euler.z = math.radians(a + 90); o = box('tray', (1.6, .20, .05), (x, y, 4.17), dark, .01); o.rotation_euler.z = math.radians(a + 90)
    for at, e in (((0, -2.6, 4.0), 115), ((-2.7, .8, 4.0), 90), ((2.7, 1.2, 4.0), 90), ((0, 3.4, 4.0), 80)): l = lamp('AREA', at, (.78, 1, .85), e * front, .55, to=(at[0] * .8, at[1] * .8, 0)); LAMPS.append(l)
    m = J.prop('machine', (0, .4, 0), 0, 1.0, dull=.5, size=.10); bpy.context.view_layer.update(); hit, loc, *_ = m.ray_cast(m.matrix_world.inverted() @ Vector((0, .4, 1.5)), (0, 0, -1)); top = (m.matrix_world @ loc).z if hit else .5
    for i in range(9): a = U(0, math.tau); p = Vector((math.cos(a) * 1.4, .4 + math.sin(a) * 1.4, .08)); d = Vector((math.cos(a), math.sin(a), 0)); hose('cable', [p, p + d * .5 + Z * -.05, p + d * 1.4 + Vector((U(-.6, .6), U(-.6, .6), -.055)), p + d * 2.9 + Vector((U(-.8, .8), U(-.8, .8), -.055))], U(.016, .034), rub)
    S.glow = light_mat('coil', (.72, .92, 1), 1.0); S.coils = []
    inv = m.matrix_world.inverted()
    for k in range(4):  # small lamps set into the inside of each arm
        for j in range(7):
            o = Vector((0, .4, top + .35 + j * .27)); best = None
            for w in range(-18, 19, 3):
                a = math.radians(45 + 90 * k + w); d = Vector((math.cos(a), math.sin(a), 0)); hit, at, *_ = m.ray_cast(inv @ (o + d * .35), inv.to_3x3() @ d); q = m.matrix_world @ at
                if hit and (q - o).length < 1.7 and (not best or (q - o).length < best[0]): best = ((q - o).length, q - d * .02)
            if best: S.coils.append((j, ball('coil', .028, S.glow, best[1])))
    box('ceiling', (14, 14, .1), (0, 0, 5.3), dark, 0); boxes('beams', [((0, y, 5.1), (12, .16, .3)) for y in (-4, -2.4, -.8, .8, 2.4, 4)], dark, .01)
    S.core = lamp('POINT', (0, .4, top + 2.3), (.74, .92, 1), 8, .10); dm = J.dome((.05, .06, .055), (.03, .035, .032), 1, .1); return top


def team(S, top, who, gesture=None):
    """Everyone else in the room: (model, place, turn, colour value, pose options)."""
    out = []
    for i, (m, at, turn, dk, kw) in enumerate(who):
        M = Man(False, 0, 0, dk, m); R = random.Random(i + 3); a, b = R.uniform(0, 6), R.uniform(.5, .9)
        def fn(f, M=M, at=at, turn=turn, kw=kw, a=a, b=b, i=i):
            o = dict(kw); s = math.sin(f / 24 * b * 2 + a); h = o.get('hands', ((.24, .02, .86), (.24, .02, .86))); o['hands'] = tuple((x + .02 * s * q, y + .02 * math.sin(f * .31 + a + q), z + .012 * math.sin(f * .47 + q * 2)) if y > .1 else (x, y, z) for q, (x, y, z) in zip((1, -1), h)); o['look'] = o.get('look', 0) + 5 * s; return gesture(i, f, M, at, turn, o) if gesture else M.stand(at, turn, **o)
        M.act(S, fn); out.append(M)
    return out


WORK = ((.16, .42, 1.06), (.16, .40, 1.04))


def push(S, by, start=1, stop=None):
    """The camera creeps towards what it is looking at, a little each picture."""
    c = bpy.context.scene.camera; d = (c.rotation_euler.to_matrix() @ Vector((0, 0, -1))).normalized(); p, z = c.location.copy(), c.data.dof.focus_distance
    for f in range(1, S.n + 1, 2): k = by * smooth(start - S.n * .25, (stop or S.n) + S.n * .25, f); c.location = p + d * k; c.data.dof.focus_distance = z - k; c.keyframe_insert('location', frame=f); c.data.keyframe_insert('dof.focus_distance', frame=f)


def wait(S):
    """First picture of the film: he is on the machine, checking his wrist. The old man finds something in the numbers, and throws up a hand."""
    top = lab(S); call = S.f('wait') - 5; see = call - 22; M = Man(True, 0, 1, .62)
    def he(f):
        up = smooth(1 - 12, 12, f) * (1 - smooth(52, 70, f)); hear = smooth(call + 3, call + 8, f); p = M.stand((.05, .40), 4, top, ((mix(.25, .10, up), mix(.04, .30, up), mix(.88, 1.16, up)), (mix(.24, .10, up), mix(.04, .32, up), mix(.88, 1.04, up))), 2 + 5 * up - 5 * hear, (1 - up) * (1 - hear) * 22 * math.sin((f - 60) / 14) + 12 * hear); p.turn('Neck', p.left, 14 * up); p.turn('Head', p.left, 18 * up); return p
    M.act(S, he)
    def g(i, f, A, at, turn, o):
        if i: return A.stand(at, turn, **o)
        n, k = smooth(see, see + 6, f), smooth(call, call + 5, f); o['hands'] = ((.12, .36, 1.14), (.12, .36, 1.14)); o['lean'] = 14 - 6 * n + 4 * k; o['look'] = -10 + 8 * n + 3 * math.sin(f / 5) * (1 - n); p = A.stand((at[0] + .02 * k, at[1] + .16 * k), turn, **o); p.turn('Neck', p.left, 12 * (1 - n)); p.turn('Head', p.left, 16 * (1 - n))
        if k > 0: a = p.heads()['HandR']; t = a.lerp(p.O - p.left * .20 + p.fwd * .60 + Z * (p.g + 1.58), k); A.hand(p, 'R', t, Z * k + p.fwd * (1.05 - k), p.fwd * k - p.left * -.3 * (1 - k) - Z * .6 * (1 - k), mix(28, 3, k), 4, t - p.left * .30 - p.fwd * .30 - Z * .40)
        return p
    team(S, top, [('marcus', (-.50, -2.00), 160, .62, {}), ('woman', (2.2, 2.2), -70, .55, {'hands': WORK, 'lean': 10})], g)
    power(S.glow, [(f, 3 + 2.4 * math.sin(f * .9) * (f % 3 > 0)) for f in range(1, S.n + 1, 2)]); J.step(S.glow.node_tree); J.lens((.34, -4.75, 1.40), (-.10, .4, 1.58), 32, 2.8, 4.8); push(S, 1.0); draw(S, .55)


def team_(S):
    """The whole room from behind the desk: six people, nine years."""
    top = lab(S); M = Man(True, 0, 1, .62); M.act(S, lambda f: M.stand((.1, .4), 12, top, ((.22, .12, 1.05), (.12, .22, 1.22)), 4, 20 * math.sin(f / 60)))
    J.prop('desk', (-.42, -2.55, 0), 4, 1.0, size=.06, dull=.5); team(S, top, [('marcus', (-.50, -3.32), 186, .62, {'hands': ((.2, .46, 1.02), (.18, .42, 1.00)), 'lean': 14}), ('woman', (1.45, -1.15), 150, .55, {'hands': WORK, 'lean': 12}), ('marcus', (2.1, 1.9), 60, .40, {'hands': WORK}), ('woman', (-2.0, 1.2), -70, .72, {'hands': WORK, 'look': 10}), ('marcus', (.75, 3.4), 12, .75, {'look': -20})])
    power(S.glow, [(1, 1.2)]); J.lens((.50, -5.75, 2.60), (-.08, .1, 1.05), 27, 5, 4.8); push(S, 0.8); draw(S, .6)


def works(S):
    """The lamps climb the arms of the machine, one ring at a time."""
    top = lab(S, .55); M = Man(True, 0, 1, .62); M.act(S, lambda f: M.stand((0, .4), 10, top, ((.25, .05, .88), (.24, .05, .88)), -3, 8 * math.sin(f / 30))); t0 = S.f('finally')
    off = mat('unlit', (.10, .11, .11), .4)
    for j, o in S.coils:  # dark caps come off one ring at a time
        c = ball('cap', .0295, off, o.location); J.curve(c, 'hide_render', 0, [1, t0 - 8 + j * 5], [0, 1]); J.step(c)
    power(S.glow, [(1, 7)]); t = range(1, S.n + 1, 2); J.curve(S.core.data if hasattr(S.core, 'data') else S.core, 'energy', 0, list(t), [4 + 150 * smooth(t0 - 8, t0 + 30, f) * (1 - .18 * (f // 2 % 3 == 0)) for f in t]); J.lens((.55, -2.35, .85), (-.02, .5, 2.12), 25); push(S, 0.45); draw(S, .6)


def dial(S):
    """A hand turns the aim back, and the needle with it."""
    U = begin(5); steel, rub, face = J.stuff('panel', (.130, .150, .136), (.235, .262, .240), .6, .25, .35), J.stuff('rubber', (.010, .010, .011), (.030, .030, .031), .5, .06, .3), J.stuff('face', (.38, .37, .32), (.56, .54, .47), .7, .08, .1)
    box('panel', (1.6, .05, 1.2), (0, 0, 1.25), steel, .008); boxes('strips', [((x, -.030, 1.25), (.006, .012, 1.2)) for x in (-.42, .42)], rub, .001); C = Vector((0, -.026, 1.40))
    ring = lathe('ring', [(.150, 0), (.176, .004), (.180, .030), (.166, .040), (.156, .034), (.150, .010)], rub, seg=72); ring.matrix_world = Matrix.Translation(C) @ Matrix.Rotation(math.pi / 2, 4, 'X'); d = lathe('face', [(0, .008), (.155, .008)], face, seg=64); d.matrix_world = ring.matrix_world.copy()
    for k in range(41): a = math.radians(-130 + k * 6.5); L = .022 if k % 5 == 0 else .011; o = box('tick', (.0026 if k % 5 else .0046, .002, L), (0, 0, 0), rub, 0); o.matrix_world = Matrix.Translation(C + Vector((0, -.0095, 0))) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Translation((0, 0, .140 - L / 2))
    piv = bpy.data.objects.new('needle', None); bpy.context.collection.objects.link(piv); piv.location = C + Vector((0, -.016, 0)); obj('needle', [(-.005, 0, -.03), (.005, 0, -.03), (.0012, 0, .122), (-.0012, 0, .122)], [(0, 1, 2, 3)], rub, parent=piv); ball('hub', .012, rub, parent=piv, squash=(1, .5, 1))
    kp = Vector((.07, -.052, 1.115)); kn = lathe('knob', [(0, .052), (.026, .052), (.031, .046), (.033, .004), (.040, 0)], rub, seg=36); tip = box('mark', (.004, .003, .018), (0, 0, 0), face, 0); tip.parent = kn; tip.location = (0, .020, .0525); tip.rotation_euler.x = math.pi / 2
    t = list(range(1, S.n + 1, 2)); go = lambda f: smooth(4, S.f('past') - 2, f) + .02 * math.sin(f * 1.3) * smooth(4, 14, f); J.curve(piv, 'rotation_euler', 1, t, [math.radians(mix(-8, -74, go(f)) + U(-.8, .8)) for f in t]); J.step(piv); kn.rotation_mode = 'XYZ'; kn.location = (kp.x, -.026, kp.z); kn.rotation_euler = (math.pi / 2, 0, 0); J.curve(kn, 'rotation_euler', 1, t, [math.radians(mix(20, -60, go(f))) for f in t]); J.step(kn)
    for i in range(16): x, z = -.36 + (i % 8) * .103, 1.02 - (i // 8) * .07; lathe('switch', [(0, .022), (.006, .021), (.0075, 0), (.014, 0), (.014, -.004)], rub, seg=20).matrix_world = Matrix.Translation((x, -.030, z)) @ Matrix.Rotation(math.pi / 2 + (.35 if i % 3 else -.35), 4, 'X') if abs(x - .07) > .08 or i > 7 else Matrix.Translation((0, 5, 0))
    A = Man(False, 0, 0, .55, 'woman')
    def fn(f):
        p = A.stand((.20, -.60), 184, lean=12); w = mix(16, -34, go(f)); al = (p.fwd * .86 + Z * .10 - p.left * .0); pr = (p.left * math.cos(math.radians(w)) - Z * math.sin(math.radians(w))); A.hand(p, 'R', kp + Vector((-.030, -.125, -.085)), al, pr, 34, 46, Vector((.62, -.62, .85))); return p
    A.act(S, fn); J.dome((.05, .06, .055), (.03, .035, .032), .8, .1); lamp('SPOT', (-.9, -1.3, 2.5), (.80, 1, .87), 60, .05, to=(0, 0, 1.3), spot_size=.7); lamp('AREA', (1.4, -1.6, 1.9), (.7, .95, .9), 7, .4, to=(0, 0, 1.3)); J.lens((-.15, -.74, 1.42), (.015, 0, 1.285), 40, 4, .74); draw(S, .7)


def marcus(S):
    """He reads his own numbers again, stops, and looks up."""
    top = lab(S, .55); A = Man(False, 0, 0, .62, 'marcus'); up = S.f('wrong') - 4; sheet = J.stuff('paper', (.40, .39, .34), (.56, .54, .48), .9, .1, .2)
    def fn(f):
        k = smooth(up, up + 5, f); read = math.sin(f / 9) * 3 * (1 - k); p = A.stand((.02, -1.42), 0, 0, ((.10, .30, mix(1.30, 1.16, k)), (.10, .30, mix(1.30, 1.16, k))), 12 - 8 * k, read); p.turn('Head', p.left, mix(20, -6, k)); p.turn('Neck', p.left, mix(8, 0, k))
        for c, q in (('L', 1), ('R', -1)): A.hand(p, c, p.O + p.left * .155 * q + p.fwd * .33 + Z * mix(1.22, 1.08, k), p.fwd * .25 + Z * .9 - p.left * .35 * q, -p.left * q * .8 + p.fwd * .4, 46, 40)
        return p
    A.act(S, fn); p0 = fn(1); H = p0.heads(); mid = (H['FingL'] + H['FingR']) / 2; page = box('page', (.235, .0016, .31), (0, 0, 0), sheet, 0); P.attach(page, A.rig, 'HandR', Matrix.Translation(mid + Z * .06 - p0.fwd * .004) @ Matrix.Rotation(-.30, 4, 'X'), p0)
    lamp('SPOT', (.25, -2.75, 1.00), (.80, 1, .86), 34, .05, to=(0, -1.45, 1.62), spot_size=.9); power(S.glow, [(1, 4)]); J.lens((.10, -2.62, 1.40), (.0, -1.42, 1.53), 36, 2.4, 1.15); push(S, 0.22); draw(S, .7)


def jump(S):
    """He works out what the old man is shouting. Then the machine fires."""
    top = lab(S, .8); see = S.f('platform'); go = S.n - 22; M = Man(True, 0, 1, .62); sc = bpy.context.scene
    def fn(f):
        k = smooth(see + 4, see + 12, f); w = smooth(go - 14, go - 4, f); return M.stand((0, .40), 2, top, ((mix(.25, .12, k), mix(.05, .34, k), mix(.88, 1.20, k)), (mix(.24, .34, w), mix(.05, .22, w), mix(.88, 1.20, w))), mix(0, 9, k) - 12 * w, mix(-6, 4, k))
    M.act(S, fn); t = list(range(1, S.n + 1, 2)); U = random.Random(2).uniform; rise = [smooth(1, go, f) ** 2 for f in t]; power(S.glow, [(f, 3 + 45 * k * U(.5, 1)) for f, k in zip(t, rise)]); J.step(S.glow.node_tree); J.curve(S.core.data, 'energy', 0, t, [8 + 1500 * k * k * U(.45, 1) for k in rise]); J.step(S.core.data)
    for l in LAMPS: e = l.data.energy; J.curve(l.data, 'energy', 0, t, [e * (1 - .85 * k * U(.3, 1)) for k in rise]); J.step(l.data)
    J.lens((.08, -2.15, 1.55), (0, .4, 1.80), 36, 2.8, 2.5); push(S, 0.35); draw(S, .55)
    for f, e in [(1, .55), (go, .55), (go + 2, 3), (go + 4, 8), (go + 6, 10), (go + 10, -30), (S.n, -30)]: sc.view_settings.exposure = e; sc.view_settings.keyframe_insert('exposure', frame=f)
    J.step(sc); S.still = True


def memory(S):
    """Back in the lab: an empty platform, and people who know exactly where he went."""
    top = lab(S, .42); J.prop('desk', (-.42, -2.55, 0), 4, 1.0, size=.06, dull=.5)
    team(S, top, [('marcus', (-.62, -3.30), 184, .62, {'hands': ((.2, .46, 1.02), (.22, .40, 1.00)), 'lean': 22}), ('woman', (.30, -2.95), 150, .55, {'hands': ((.2, .02, .9), (.14, .44, 1.14)), 'lean': 14, 'look': 12})])
    power(S.glow, [(f, .25 + .5 * (f // 8 % 2)) for f in range(1, S.n + 1, 2)]); lamp('SPOT', (.1, -2.3, 1.5), (.75, 1, .85), 22, .05, to=(-.4, -3.3, 1.4), spot_size=1.3); J.lens((.10, -5.35, 1.95), (-.10, 0, 1.15), 29, 3.2, 3.6); push(S, 0.5); draw(S, .75)


# ---------- the first day ----------
def vista(S):
    """From the edge of the trees: how big it is, and how alone he is."""
    K, h0, U = thicket(S, 41, lambda x, y: abs(x) < 1.1 + y * .5, [(-2.7, 2.4, .85, 40), (3.0, 3.2, .9, 200)], ferns=50, near=[(-1.5, .6), (1.6, .9), (1.3, -.8)], gap=4.2); M = Man(True, 1.0, 0)
    M.act(S, lambda f: M.stand((-.40, .2), 176, h0(-.4, .2), ((.27, .06, .88), (.27, .06, .88)), 3, mix(26, -26, smooth(8, S.n - 14, f)))); B = Beast(.55, 12000); B.act(S, lambda f: B.walk(f, (4.6, 23), -86, .045, neck=(-4, 0, 4, 6), head=4, jaw=1)); daylight(strength=.90, key=480); fly(S, [((-11, 42, 20), (3.6, -1, 0), 2.8), ((2, 60, 29), (-2.6, 0, .2), 2.6), ((10, 70, 31), (-2.4, 0, -.1), 2.4)]); J.lens((.16, -2.7, 1.25), (.10, 4, 2.0), 27, 5, 5); draw(S, .8)


def alive(S): vista(S)


def camp(S, seed=42, dusk=0.0, ferns=60):
    """The clearing where he builds."""
    K, h, U = thicket(S, seed, lambda x, y: math.hypot(x, y - .6) < 1.9, [(-3.0, 3.6, .9, 40), (3.3, 4.4, 1.0, 200), (-1.4, 8.5, 1.0, 100), (5.6, 8, 1.0, 10)], ferns=ferns, near=[(-2.1, .2), (2.2, .4), (-1.7, 2.6), (2.0, 2.5)]); daylight(strength=.95 - .45 * dusk, key=520 - 300 * dusk); return K, h, U


def stick(K, length, r, at, up=(0, 0, 1)):
    v, f = [], []; n = 7; J.Set.rod(v, f, [(Vector((.012 * math.sin(i * 1.9), .010 * math.cos(i * 2.3), length * i / n)), Vector((0, 0, 1)), r * (1 - .25 * i / n)) for i in range(n + 1)], 8); o = soft(obj('stick', v, f, K.stick), 40); o.matrix_world = Matrix.Translation(at) @ Vector((0, 0, 1)).rotation_difference(Vector(up)).to_matrix().to_4x4(); return o


def club(S):
    """He finds the first stick, and turns it over in his hands."""
    K, h, U = camp(S); M = Man(True, 1.0, 0); pick = S.f('parents'); L = Vector((.46, -.40, 0))
    def fn(f):
        k = smooth(pick - 16, pick, f) * (1 - smooth(pick + 6, pick + 26, f)); t = smooth(pick + 6, pick + 26, f); p = M.crouch((0, .05), 22, h, .38 - .05 * k, (16 + 22 * k, 12 + 12 * k, 8 + 8 * k, 6, 6 + 4 * t), (.14, -.10)); rest = p.heads()['ShinL'] + Z * .09 - p.fwd * .04; g = p.O + p.left * -.04 + p.fwd * .52 + Z * (p.g + .035); up = p.O + p.fwd * .42 + Z * (p.g + .72)
        q = M.hand(p, 'R', rest.lerp(p.O + p.fwd * .42 - p.left * .22 + Z * .55, .5).lerp(g + Z * .05 - p.fwd * .06, k).lerp(up - p.left * .16, t), p.fwd * .9 - Z * mix(.5, .0, t) + p.left * .3 * t, Vector(-Z).lerp(p.left, t), 50 * max(t, smooth(pick - 2, pick + 2, f)), 40); w = .03 * math.sin(f / 6) * t
        M.hand(p, 'L', rest, p.fwd * .9 - Z * .2, -Z, 20, 12); p.palm = q; return p
    M.act(S, fn); p = fn(pick + 4); A = stick(K, .95, .016, p.palm - p.left * .28 - Z * .005, p.left); P.attach(A, M.rig, 'HandR', A.matrix_world.copy(), p); lie = stick(K, .95, .016, p.palm - p.left * .28 - Z * .005, p.left)
    for o, q in ((A, (1, 0)), (lie, (0, 1))): J.curve(o, 'hide_render', 0, [1, pick + 4], q); J.step(o)
    J.lens((.42, -2.35, .72), (.08, .2, .72), 30, 3, 2.4); draw(S, .8)


def stake(S):
    """He drives the first post in with a stone."""
    K, h, U = camp(S, 43); M = Man(False, 1.0, 0); beat = 16; X = Vector((.16, -.46, 0)); g = h(X.x, X.y)
    sink = lambda f: .03 * max(0, (f - 9) // beat + 1)
    def fn(f):
        u = ((f - 9) % beat) / beat; hi = math.sin(min(1, u / .72) * math.pi / 2) if u < .72 else 1 - ((u - .72) / .28) ** 2; top = X + Z * (g + .86 - sink(f)); p = M.crouch((-.04, .12), 18, h, .40, (14 - 6 * hi, 12 - 6 * hi, 8 - 4 * hi, 8, 14 - 6 * hi), (.16, -.12))
        M.hand(p, 'L', top - Z * .36 - p.fwd * .10 + p.left * .03, p.fwd * .9 - p.left * .25, -p.left, 52, 44); q = M.hand(p, 'R', top + Z * (.10 + .34 * hi) - p.fwd * (.09 + .10 * hi) - p.left * .02, p.fwd * .9 + Z * .25 * hi + p.left * .1, -Z * .95 + p.left * .25, 34, 30); p.palm = q; return p
    M.act(S, fn); fr = list(range(1, S.n + 1, 2)); o = stick(K, 1.02, .026, X + Z * (g - .16)); J.curve(o, 'location', 2, fr, [g - .16 - sink(f) for f in fr]); J.step(o); p = fn(1); st = place('rock', K.stones[1], p.palm + p.fwd * .055 - Z * .030); st.scale = (.062, .062, .052); P.attach(st, M.rig, 'HandR', Matrix.Translation(p.palm + p.fwd * .055 - Z * .030) @ Matrix.Diagonal((.075, .075, .085, 1)), p)
    for i in range(4): stick(K, .9, .02, (.75 + i * .07, -.2 + i * .05, h(.8, 0) + .02), (-.5, .8, .06))
    J.lens((.40, -2.15, .62), (.05, .1, .78), 31, 3, 2.1); draw(S, .8)


def build(S):
    """Sticks, then branches, then mud. The day runs past in three jumps."""
    K, h, U = camp(S, 44); a, b, c = S.f('branches') - 3, S.f('mud', 1) - 3, S.n; C = Vector((.28, 1.15, h(.3, 1.1))); R = random.Random(6); fr = list(range(1, S.n + 1, 2))
    def show(o, on, off=None): J.curve(o, 'hide_render', 0, [0, on] + ([off] if off else []), [1, 0] + ([1] if off else [])); J.step(o)
    w, d, t = .84, 1.05, 1.42; bars = [((-w, -d, 0), (-w, -d, t * .84)), ((w, -d, 0), (w, -d, t * .84)), ((-w - .06, -d, t * .80), (w + .06, -d, t * .82))] + [((x, -d - .08, t * .83), (x * 1.05, d, .02)) for x in (-.8, -.48, -.16, .16, .48, .8)] + [((-w, y, z), (w, y, z)) for y, z in ((-.55, .95), (0, .62), (.5, .33))]
    for i, (p, q) in enumerate(bars): p, q = C + Vector(p), C + Vector(q); show(stick(K, (q - p).length, .024, p, q - p), 1 if i < 2 else 1 + 2 * ((i - 1) * max(1, (a - 8) // 2) // len(bars)), b + 1)
    for i in range(64): x, y = R.uniform(-.85, .85), R.uniform(-1.05, 1.0); z = t * .86 * (1 - (y + 1.05) / 2.1) + .05; o = place('fern', R.choice(K.sprigs), C + Vector((x, y, z))); k = R.uniform(.45, .75); o.scale = (k, k, k); o.rotation_euler = (R.uniform(-.4, .4), .55 + R.uniform(-.2, .2), math.pi / 2 + R.uniform(-.7, .7)); show(o, a + 2 * int(i / 64 * max(1, (b - a) // 2 - 3)), b + 1)
    o = J.prop('hut', C - Z * .03, 0, 1.0, dark=.75); show(o, b + 1)
    M = Man(False, 1.0, 0); X = [((-.95, -.05), 150), ((1.30, .25), 215), ((-.30, -.50), 172)]
    def fn(f):
        i = (f >= a) + (f >= b); at, turn = X[i]; u = math.sin(f * .9); p = M.crouch(at, turn, h, (.46, .50, .38)[i], (14, 10, 8, 4, -4), (.16, -.12)); q = p.O + p.fwd * (.46 + .05 * u) + Z * (p.g + (.95, 1.0, .80)[i] + .05 * u)
        for s_, k in (('L', 1), ('R', -1)): M.hand(p, s_, q + p.left * (.15 + .05 * u * k) * k, p.fwd * .8 + Z * .5, p.fwd * .5 - Z * .6 if i == 2 else -p.left * k, 24, 16)
        return p
    M.act(S, fn); sun = lamp('SPOT', (-5, -4, 6), (.95, .96, 1), 900, .25, to=(.2, .8, .5), spot_size=.9)
    for j, v in ((0, (-5, -1, 5)), (1, (-4, -5, -3)), (2, (6, 8, 5))): J.curve(sun, 'location', j, [1, a, b], v)
    J.step(sun); J.lens((.10, -3.55, 1.02), (.10, .9, .92), 29, 4, 3.9); draw(S, .75)


def roof(S):
    """He sits in the doorway of what he made."""
    K, h, U = camp(S, 45); J.prop('hut', (.12, 1.35, h(0, 1.2) - .03), -8, 1.12, dark=.75); M = Man(False, 1.0, 0)
    M.act(S, lambda f: (lambda p: (M.hand(p, 'L', p.heads()['ShinL'] + Z * .09 - p.left * .03, p.fwd * .8 - Z * .5, -Z, 24, 10), M.hand(p, 'R', p.heads()['ShinR'] + Z * .09 + p.left * .03, p.fwd * .8 - Z * .5, -Z, 24, 10), p)[-1])(M.crouch((.10, -.10), 12, h, .33, (10, 8, 6, 2, mix(10, -16, smooth(10, 34, f))), (.16, .10), .17))); J.lens((.46, -2.6, .52), (.10, .6, .80), 30, 3.4, 2.6); draw(S, .8)


def sky_(S):
    """Looking up past his shoulder: things on skin wings, very high, crossing without a sound."""
    K, h, U = camp(S, 46, ferns=30); M = Man(False, 1.0, 0); fr = None
    def fn(f): p = M.stand((-.34, .1), 168, h(-.3, .1), ((.26, .05, .88), (.26, .05, .88)), -8, mix(16, -20, smooth(6, S.n - 8, f))); p.turn('Neck', p.left, -14); p.turn('Head', p.left, -22); return p
    M.act(S, fn); fly(S, [((-6.5, 9, 14), (2.5, -.5, 0), 4.2), ((8.5, 19, 27), (-2.2, -1.2, .1), 4.4), ((-10, 33, 34), (1.8, -1.5, 0), 4.4), ((6, 46, 37), (-1.0, -2, 0), 4.4)]); J.lens((.22, -1.75, .72), (-.04, 1.9, 3.15), 24, 4, 3.4); draw(S, .8)


def quiet(S):
    """The light going. The hut looks very small."""
    K, h, U = camp(S, 47, .7, 90); J.prop('hut', (-.2, 2.6, h(0, 2.6) - .03), 10, 1.0, dark=.7); M = Man(False, 1.0, 0)
    M.act(S, lambda f: M.stand((.95, 1.9), 60, h(.9, 1.9), ((.26, .06, .88), (.20, .20, 1.0)), 4, -30 + 40 * smooth(8, 40, f))); fly(S, [((9, 46, 26), (-3.4, 0, 0), 2.8)]); J.lens((.0, -3.4, 1.5), (.05, 3, 2.25), 26, 5, 5.5); draw(S, .85)


# ---------- the river ----------
def dusk(S):
    """He walks down to the water."""
    K, h, U = water_side(S); M = Man(); ps = P.mocap(M.rig, '35_01', [.14 + f / 24 * .95 for f in range(0, S.n, 2)]); d = ps[-1].root - ps[0].root; turn = math.degrees(math.atan2(.95, .30) - math.atan2(d.y, d.x)); o0 = ps[0].root.copy(); o0.z = 0; A = Vector((-.62, -1.15, 0))
    def fn(f): p = ps[min(len(ps) - 1, (f - 1) // 2)].copy(); p.root -= o0; p.spin(turn, (0, 0, 0)); p.root += A; p.root.z += h(p.root.x, p.root.y) + .01; p.left = yaw(turn) @ Vector((1, 0, 0)); return p
    M.act(S, fn); J.lens((.02, -3.6, 1.75), (.02, 2.0, 1.45), 28, 3.4, 4); draw(S, 1.25)


def pack_(S):
    """Empties the bottle, then drops in gravel and stones a pinch at a time."""
    K, h, U = water_side(S, seed=6); M = Man(False); pour = S.f('packed') - 10; beat = 20; n = 6
    def fn(f):
        k = 1 - smooth(pour - 10, pour, f); p = M.crouch((-.30, .10), 24, h, .36, (12, 8, 6, 8, 14), (.14, -.08)); C = p.O + p.fwd * .52 + p.left * .05 + Z * (p.g + .50 + .18 * k); th = math.radians(104 * k)
        al = p.fwd * math.cos(th) - Z * math.sin(th) * .9 - p.left * .25; p.palm = M.hand(p, 'L', C + p.left * .05 - al.normalized() * .09, al, -p.left - p.fwd * .15, 50, 42, C + p.left * .34 - Z * .28 - p.fwd * .1)
        u = ((f - pour) % beat) / beat if f > pour else 0; go = 1 - k; top = C + Z * .205 - p.fwd * .02; down = p.O + p.fwd * .52 - p.left * .20 + Z * (p.g + .07); w = smooth(.45, .8, u) * (1 - smooth(.97, 1, u)) if go == 1 else 0
        M.hand(p, 'R', (top - p.left * .10 + p.fwd * .03 + Z * .01).lerp(down, w).lerp(p.heads()['ShinR'] + Z * .09, 1 - go), p.fwd * .7 + p.left * .5 * (1 - w) - Z * (.45 + .3 * w), -Z * .6 + p.left * .6 * (1 - w) - p.fwd * .2, 44, 44); return p
    M.act(S, fn); p0 = fn(S.n - 1); on = [1, pour] + [pour + 6 + beat * i for i in range(1, n)]
    for i in range(n):
        bo = hold_bottle(M, p0, .06 + .15 * i) if i else hold_bottle(M, p0, .01)
        for o in (bo, *bo.children): J.curve(o, 'hide_render', 0, sorted({0, on[i + 1] if i else 1, on[i + 2] if i + 2 < len(on) else S.n + 9}), ([1, 0, 1] if i else [1, 0, 1])); J.step(o)
    R = random.Random(2); c = p0.palm - p0.left * .04
    for i in range(1, n + 2):  # pebbles on their way down
        for j in range(4):
            t = pour + 1 + beat * i + j; o = place('drop', random.choice(K.stones), c); o.scale = (.006, .006, .005); J.curve(o, 'hide_render', 0, [0, t, t + 6], [1, 0, 1]); [J.curve(o, 'location', q, [t, t + 2, t + 4], [c[q] + (Z[q] * e) + R.uniform(-.006, .006) for e in (.21, .16, .06)]) for q in range(3)]; J.step(o)
    res = bpy.data.materials.new('pour'); res.use_nodes = True; b = res.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.35, .42, .45, 1); b.inputs['Alpha'].default_value = .45; b.inputs['Roughness'].default_value = .05; res.surface_render_method = 'BLENDED'; q0 = fn(1); m0 = q0.palm - q0.left * .04 + q0.fwd * .10 - Z * .05
    for i in range(3): v, f_ = [], []; J.Set.rod(v, f_, [(m0 + Vector((U(-.006, .006), U(-.006, .006) - .05 * (1 - (1 - z) ** 2), -z * .62)), -Z, .009 * (1 - .5 * z) * U(.7, 1.2)) for z in (0, .15, .3, .5, .7, .85, 1)], 7); o = soft(obj('pour', v, f_, res)); fr = list(range(1, pour + 8, 2)); J.curve(o, 'hide_render', 0, fr, [int(i_ % 3 != i or f > pour - 12) for i_, f in enumerate(fr)]); J.step(o)
    lamp('SPOT', (1.2, -1.9, 1.9), (.86, .93, 1), 60, .06, to=(-.15, -.25, .7), spot_size=.7); J.lens((.22, -1.72, .98), (-.14, -.10, .74), 36, 3.4, 1.35); draw(S, 1.2)


def shake(S):
    """Rings in the water that he did not make. Then the stones start to jump."""
    t0 = S.f('shake'); hits = [t0 + 2 + 30 * i for i in range(6)]; hits = [f for f in hits if f < S.n]; K, h, U = water_side(S, [(.16, 1.22, f, .3) for f in range(1, t0, 20)] + [(1.6, 3.4, f, .7 + .35 * i) for i, f in enumerate(hits)]); M = Man(False); up = hits[min(1, len(hits) - 1)] + 6
    def fn(f): k = smooth(up, up + 8, f); return filling(M, h, 0, 0, 1 - .6 * k, f, -8 + 44 * k, True)
    M.act(S, fn); hold_bottle(M, fn(1)); R = random.Random(5); fr = list(range(1, S.n + 1, 2))
    for i in range(46):  # loose pebbles that hop at every footstep
        x, y = R.uniform(.05, .90), R.uniform(.30, .92); k = R.uniform(.010, .020); o = place('hop', R.choice(K.stones), (x, y, h(x, y) + k * .4)); o.scale = (k, k, k * .8); z0 = o.location.z; J.curve(o, 'location', 2, fr, [z0 + sum(R.uniform(.4, 1) * .016 * (1 + j * .5) * {0: .6, 2: 1, 4: .4}.get(f - f0 - (f - f0) % 2, 0) for j, f0 in enumerate(hits)) for f in fr]); J.step(o)
    lamp('SPOT', (2.2, -1.4, 1.5), (.86, .93, 1), 70, .06, to=(0, .6, .3), spot_size=.8); J.lens((.86, -.42, .56), (.04, 1.15, .36), 30, 3, 1.5); cam_shake(S, hits); draw(S, 1.25)


def cam_shake(S, hits, k=.006):
    """The set takes the blow: the camera jolts for three pictures after each footfall."""
    c = bpy.context.scene.camera; p = c.location.copy(); fr = list(range(1, S.n + 1, 2)); R = random.Random(9)
    for j in (0, 2): J.curve(c, 'location', j, fr, [p[j] + sum({0: -1, 2: .7, 4: -.35}.get((f - f0) // 2 * 2, 0) * k * (1 + .25 * i) * (1 if j == 2 else R.uniform(-.4, .4)) for i, f0 in enumerate(hits) if f >= f0) for f in fr])
    J.step(c)


def arrive(S):
    """It walks out of the trees on all fours, and goes down to the water."""
    stop = S.n - 40; sp = .052; T = -48; F = yaw(T) @ Vector((0, -1, 0)); E = Vector((1.75, 5.9, 0)) - F * sp * stop; hits = [f for f in range(6, stop + 4, 14)]; K, h, U = water_side(S, [(1.6, 3.4, f, .8) for f in hits[::2]] + [(-1.1, 2.6, S.n - 8, .9)]); B = Beast(); fl = h(1.4, 5) - .02
    def fn(f): a = B.walk(f, (E.x, E.y), T, sp, 1.45, .5, 0, stop, neck=(4, 6, 8, 6), head=4, jaw=3, swing=(0, 0, 0, 0, 5 * math.sin(f / 13)), floor=fl); return a.blend(B.stand((1.75, 5.9), T, jaw=2, floor=fl, **DRINK), smooth(stop + 2, S.n - 4, f)) if f > stop else a
    B.act(S, fn); M = Man(); p = filling(M, h, 0, 0, 1, 0, 34); M.act(S, lambda f: filling(M, h, 0, 0, 0, f, 34)); hold_bottle(M, p); J.lens((.42, -1.95, .72), (.42, 4.2, 2.10), 25, 4, 5.5); cam_shake(S, hits, .008); draw(S, 1.25)


def backing(M, h, f, a, b, at=(-.15, -.10), turn=172):
    """Two slow steps backwards, weight moving before the foot does."""
    L = .44; k1, k2 = smooth(a, a + 22, f), smooth(b, b + 24, f); F = yaw(turn); fwd = F @ Vector((0, -1, 0)); go = L * .5 * (k1 + k2); X = Vector((at[0], at[1], 0)) - fwd * go; p = M.stand((X.x, X.y), turn, h(X.x, X.y) - .05, ((.16, .30, 1.06), (.28, .14, .98)), 9, 6); hips = p.heads()
    for c, k, off, u in (('R', -1, -L * k1, k1), ('L', 1, -L * k2, k2)): t = Vector((at[0], at[1], 0)) + p.left * .13 * k + fwd * (off + .04); t.z = h(t.x, t.y) + .115 + .10 * math.sin(math.pi * u); p.reach('Thigh' + c, 'Shin' + c, 'Foot' + c, t, t + fwd * 1.2 + Z * .6)
    q = p.O + fwd * .34 + p.left * .14 + Z * (p.g + 1.08); p.palm = M.hand(p, 'L', q, fwd * .85 - p.left * .4 + Z * .2, -p.left, 48, 40); return p


STICK_AT = (.02, -.62)


def steps(S):
    """One step back. Then another. From the ground behind him, with the stick waiting."""
    K, h, U = water_side(S, [(-1.1, 2.6, f, .8) for f in range(1, S.n, 36)]); B = Beast(); fl = h(1.4, 5) - .02; a = B.stand((1.75, 5.9), -48, jaw=2, floor=fl, **DRINK); B.act(S, lambda f: a.copy().turn('Neck4', a.ax, 1.4 * math.sin(f / 8)).turn('Jaw', a.ax, 2 + 2 * math.sin(f / 4))); M = Man(); x, y = S.f('step') - 4, S.f('another') - 8; fn = lambda f: backing(M, h, f, x, y); M.act(S, fn); hold_bottle(M, fn(1)); o = place('twig', K.twigs[2], (*STICK_AT, h(*STICK_AT) + .022)); o.scale = (.78, 1.15, 1.15); o.rotation_euler.z = .25; lamp('SPOT', (1.6, -2.2, 1.6), (.86, .93, 1), 46, .06, to=(0, -.5, .1), spot_size=.8); J.lens((-.66, -1.80, .22), (-.42, 1.2, 1.00), 25, 3.2, 1.6); draw(S, 1.25)


def snap(S):
    """The stick."""
    K, h, U = water_side(S); M = Man(False); fn = lambda f: backing(M, h, f, -90, -90 if f > 40 else 1 - 14); hit = 13; M.act(S, lambda f: backing(M, h, f, -90, -11)); z = h(*STICK_AT) + .020; X = Vector((*STICK_AT, z))
    M2 = backing(M, h, 13, -90, -11); foot = M2.heads()['FootL']; X = Vector((foot.x, foot.y + .02, h(foot.x, foot.y) + .016)); whole = stick(K, .74, .015, X - Vector((.49, .02, 0)), (1, .05, .0)); J.curve(whole, 'hide_render', 0, [0, hit], [0, 1]); J.step(whole)
    for q in (1, -1): o = stick(K, .30 if q > 0 else .46, .015, X - Z * .012, (q, .06 * q, .34)); J.curve(o, 'hide_render', 0, [0, hit], [1, 0]); J.step(o)
    R = random.Random(3)
    for i in range(14): o = place('chip', K.stones[i % 6], X); o.scale = (.012, .003, .003); v = Vector((R.uniform(-.5, .5), R.uniform(-.5, .2), R.uniform(.5, 1.3))); fr = list(range(hit, S.n + 1, 2)); [J.curve(o, 'location', j, fr, [X[j] + v[j] * (f - hit) / 24 - (4.9 * ((f - hit) / 24) ** 2 if j == 2 else 0) if j < 2 or X.z + v.z * (f - hit) / 24 - 4.9 * ((f - hit) / 24) ** 2 > X.z - .01 else X.z - .01 for f in fr]) for j in range(3)]; J.curve(o, 'hide_render', 0, [0, hit], [1, 0]); J.step(o)
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o.name.startswith(('fern', 'leaf', 'sprig')) and (o.location - X).length < 1.1: o.hide_render = True
    lamp('SPOT', (1.2, -1.9, .9), (.86, .93, 1), 34, .04, to=X, spot_size=.7); J.lens(X + Vector((-.34, -.78, .20)), X + Vector((-.07, .02, .10)), 34, 4.5, .84); draw(S, 1.25)


def turn(S):
    """It stops drinking. It looks at him."""
    K, h, U = water_side(S, [(-1.0, 2.7, f, .7) for f in (1,)]); B = Beast(); fl = h(1.4, 5) - .02; a = B.stand((1.75, 5.9), -48, jaw=2, floor=fl, **DRINK); hear, go = 9, 37; mid = B.stand((1.75, 5.9), -48, (22, 20, 14, 8), -14, 1, (0, 0, 0, 4, 6), fl); look = B.stand((1.75, 5.9), -48, (30, 26, 14, 0), -10, 1, (6, 8, 10, 12, 14), fl)
    def fn(f): c = a.blend(mid, smooth(go, go + 5, f)).blend(look, smooth(go + 9, go + 15, f)); t = max(0, f - go - 15); c.turn('Head', Z, S.job.get('cock', 34) * smooth(20, 46, t)); c.turn('Neck2', a.ax, 5 * smooth(20, S.n - go - 20, t)); c.turn('Jaw', look.ax, 10 * smooth(84, 110, t)); return c
    B.act(S, fn); lamp('SPOT', (-2.2, .6, 3.4), (.86, .94, 1), 330, .05, to=(-.2, 3.6, 2.2), spot_size=.7); J.lens((-.34, -.95, 1.50), (-.12, 4.0, 1.95), 32, 2.8, 4.3); draw(S, 1.2); sc = bpy.context.scene
    for f, e in ((1, 1.2), (S.n - 22, -30)): sc.view_settings.exposure = e; sc.view_settings.keyframe_insert('exposure', frame=f)
    J.step(sc); S.still = True; c = sc.camera; A, E = Vector((-.34, -.95, 1.50)), fn(120).heads()['Head'] + Vector((-.05, 0, .02)); t0 = Vector((-.12, 4.0, 1.95)); c.rotation_mode = 'QUATERNION'  # creeps towards the eye
    for f in range(1, S.n + 1, 2):
        k = smooth(go + 22, S.n - 20, f); at = A.lerp(E, .50 * k); to = t0.lerp(E + Vector((.20, 0, -.22)), smooth(go + 22, go + 90, f)); c.location = at; c.rotation_quaternion = (to - at).to_track_quat('-Z', 'Y'); c.data.dof.focus_distance = mix(4.3, (E - at).length, smooth(go + 5, go + 30, f)); c.keyframe_insert('location', frame=f); c.keyframe_insert('rotation_quaternion', frame=f); c.data.keyframe_insert('dof.focus_distance', frame=f)
