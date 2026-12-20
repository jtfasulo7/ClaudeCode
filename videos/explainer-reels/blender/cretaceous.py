"""Cretaceous, part 1: the scenes. Each function builds one set and poses the puppets on it. S gives the length (S.n pictures, 24 a second) and S.f(word), the picture a word starts on."""
import bpy, math, random
from mathutils import Vector, Matrix, Quaternion, noise
from kit import *
import puppet as P, jungle as J
Z = Vector((0, 0, 1))


def yaw(deg): return Quaternion((0, 0, 1), math.radians(deg))


def begin(seed):
    fresh(8); random.seed(seed); J.U = random.Random(seed).uniform; return J.U


# ---------- the cast ----------
class Man:
    """The traveller, with his torn suit, dead device and pack."""
    def __init__(s, pack=True, grime=.8, red=1.0, dark=.46):
        s.rig, s.me = P.load('man'); s.mats = [J.clay(m, .5, .030, .70, .16, dark, grime) for m in s.me.data.materials]; s.rest = P.Pose(s.rig); s.device(red)
        if pack: s.pack = J.prop('pack', (0, 0, 0), dark=.7, grime=.5); P.attach(s.pack, s.rig, 'Chest', Matrix.Translation((0, .23, 1.00)) @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Diagonal((.82, .82, .82, 1)))

    def device(s, red):
        """Box and strap on the outside of his left wrist, with the only strong colour in the film."""
        p = s.rest; H = p.heads(); e = H['HandL']; d = (H['ForeL'] - e).normalized(); w = e + d * .038; n = Vector((.8, -.2, .55)); n = (n - d * d.dot(n)).normalized(); M = Matrix((n.cross(d), d, n)).transposed().to_4x4(); blk = mat('strap', (.014, .014, .015), .55); shell = mat('shell', (.09, .09, .085), .5); s.glow = light_mat('red', (1, .015, .01), 8)
        for nm, sz, off, m in (('case', (.046, .050, .016), .046, shell), ('face', (.034, .036, .004), .055, blk), ('lamp', (.013, .013, .005), .057, s.glow)): o = box(nm, sz, (0, 0, 0), m, .003); P.attach(o, s.rig, 'ForeL', Matrix.Translation(w + n * off) @ M)
        o = lathe('strap', [(.040, -.013), (.045, -.013), (.045, .013), (.040, .013)], blk, seg=28); P.attach(o, s.rig, 'ForeL', Matrix.Translation(w) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()); o = lamp('POINT', (0, 0, 0), (1, .02, .01), .05 * red, .008); P.attach(o, s.rig, 'ForeL', Matrix.Translation(w + n * .095)); s.lamp = o.data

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


# ---------- scenes ----------
def river(S):
    """Evening. He fills the bottle; it stands across the water and has not noticed him."""
    U = begin(4); K = J.Set()
    def bank(x): return .98 + .16 * math.sin(x * .9 + .4) + .06 * math.sin(x * 3.1)
    def far(x): return 3.0 + .40 * math.sin(x * .8 + 4.2) + .14 * math.sin(x * 2.3)
    def back(x): return 7.4 + .5 * math.sin(x * .5)
    def h(x, y):
        d = max(min(y - bank(x), far(x) - y), min(y - back(x), back(x) + 2.6 - y)); z = J.lumps(x, y) * .55
        return (z + .13) * smooth(0, .45, -d) - .02 if d < 0 else -.02 - .5 * smooth(0, .9, d) + z * .45
    dry = lambda x, y: h(x, y) > .03; moss = lambda x, y, s, t: dry(x, y) and noise.noise(Vector((x, y, 3)) * s) > t
    J.ground(K, h); J.water((40, 16), (0, 5, -.045), S.n)
    J.scatter(K.stones, J.spots(2600, (-1.6, 1.8, -1.6, 1.4), lambda x, y: noise.noise(Vector((x, y, 9)) * 1.1) > -.22), (.007, .026), h, .003, 1); J.scatter(K.stones, J.spots(260, (-3.5, 3.5, -1.5, 9), lambda x, y: -.07 < h(x, y) < .05), (.02, .09), h, .015, .4)
    J.scatter(K.twigs, [(.75, .55), (.95, -.35), (.35, -.75), (-.85, -.9), (.6, 3.5), (1.9, 3.5), (-.4, 4.1)], (.5, .95), h, -.012, .08); J.scatter(K.twigs, J.spots(40, (-3, 3, -1.5, 7), dry), (.12, .4), h, -.006, .08)
    J.scatter(K.tufts, J.spots(230, (-2.2, 2.2, -1.6, 1.0), lambda x, y: abs(x + .1) > .62 and moss(x, y, 1.3, -.12)), (.05, .15), h, .02); J.scatter(K.tufts, J.spots(260, (-3.6, 3.6, 2.7, 7.4), lambda x, y: moss(x, y, 1.1, .02)), (.07, .22), h, .03); J.scatter(K.tufts, J.spots(200, (-8, 8, 9.9, 14), dry), (.2, .5), h, .05)
    J.scatter(K.ferns, [(-1.05, .42), (1.12, .42), (-.72, -1.28), (1.5, .1), (-1.5, -.2)], (.34, .48), h); J.scatter(K.ferns, [(-1.3, 3.5), (2.2, 3.3), (2.7, 4.2), (-2.6, 4.4)], (.4, .6), h); J.scatter(K.ferns, J.spots(60, (-9, 9, 10, 17), dry), (.7, 1.6), h)
    J.prop('log', (-1.15, .12, h(-1.15, .12) - .03), 118, .42); J.prop('log', (2.0, 3.75, h(2, 3.7) - .05), 80, .55); J.prop('log', (-2.9, 6.2, .05), 70, .8)
    J.forest(K, [(-6.2, 13.5, .9, 20), (6.4, 12.6, .8, 130)], [(U(-14, 14), U(13, 27), U(4.5, 10)) for _ in range(44)], h)
    B = Beast(); P.play(B.rig, [B.stand((1.75, 5.9), -48, jaw=7, floor=h(1.4, 5) - .02)], [1])
    M = Man(); p = M.crouch((-.42, .18), 128, h); c = p.O + p.fwd * .60 + Z * (p.g + .60) + p.left * .06
    q = M.hand(p, 'L', c + p.left * .03 - p.fwd * .105 + Z * .01, p.fwd * .85 + Z * .12 + p.left * .1, -p.left, 48, 40); kn = p.heads()['ShinR']; M.hand(p, 'R', kn + Z * .085 - p.fwd * .06, p.fwd * .8 - Z * .25 + p.left * .2, -Z + p.fwd * .2)
    P.play(M.rig, [p], [1]); bo = J.bottle(); P.attach(bo, M.rig, 'HandL', Matrix.Translation(q - p.left * .040) @ Matrix.Rotation(.10, 4, 'X'), p)
    J.dome((.16, .20, .28), (.025, .034, .056), .62, .75); lamp('SPOT', (-5, -1, 7.5), (.86, .93, 1), 1500, .12, to=(0, 5, 2.4), spot_size=.9); lamp('SPOT', (-2.4, -1.6, 3.0), (.88, .94, 1), 170, .05, to=(-.2, .5, .3), spot_size=.9); lamp('SPOT', (5.5, 10, 6), (.62, .76, 1), 2200, .15, to=(.6, 5, 3), spot_size=.9); lamp('SPOT', (3.5, 3.5, 5), (.8, .9, 1), 260, .08, to=(.3, .4, 0), spot_size=.7)
    J.lens((.02, -2.85, 2.02), (.02, 2.0, 1.22), 30, 2.4, 4.2); J.wrap(**{**S.look, 'exposure': 1.25})


def bush(S):
    """Night, rain. He hides; lightning shows what is standing behind him."""
    U = begin(11); K = J.Set(); h = lambda x, y: J.lumps(x, y) * .5 * smooth(.4, 2.5, math.hypot(x, y)) - .03
    J.ground(K, h); J.water((1.1, .6), (.20, -1.25, -.028), S.n, ripple=.6)
    J.scatter(K.stones, J.spots(900, (-1.5, 1.5, -2.0, .2), lambda x, y: noise.noise(Vector((x, y, 9)) * 1.3) > -.15), (.008, .030), h, .003, 1); J.scatter(K.stones, [(-1.15, -.15), (-1.45, .35), (1.3, .1), (1.55, -.5), (-1.2, -.95)], (.16, .30), h, .06, .3); J.scatter(K.twigs, J.spots(26, (-1.6, 1.6, -1.9, 1), lambda x, y: True), (.25, .7), h, -.01, .08)
    J.scatter(K.tufts, J.spots(150, (-2.6, 2.6, -2, 3), lambda x, y: math.hypot(x, y) > 1.0 and noise.noise(Vector((x, y, 3)) * 1.2) > -.05), (.06, .18), h, .02)
    J.nest(K, (0, .25, -.02)); J.scatter(K.ferns, [(-1.15, -.55), (1.2, -.45), (-1.5, .1), (1.6, .2), (-.75, -1.75), (.85, -1.7), (-1.9, -.6), (1.9, -.8)], (.5, .75), h); J.scatter(K.ferns, J.spots(70, (-6, 6, 2, 12), lambda x, y: abs(x - .8) > .8), (.7, 1.5), h)
    J.forest(K, [(-2.5, 2.3, .78, 40), (2.6, 2.7, .80, 200), (-4.4, 7.2, .9, 100), (5.2, 6.5, 1.0, 10)], [(x, y, U(5, 9)) for x, y in J.spots(40, (-15, 15, 11, 24), lambda x, y: abs(x) > 2.6 or y > 19)], h)
    B = Beast(.5); P.play(B.rig, [B.stand((2.15, 6.3), -62, (-4, 2, 6, 6), 6, 6)], [1])
    M = Man(grime=1.0, pack=False); p = M.crouch((.05, .12), -38, lambda x, y: -.03, .34, (14, 10, 8, 0, 0), (.16, -.10)); R = p.heads(); p.turn('Neck', Z, 10); p.turn('Head', Z, 16); p.turn('Head', p.left, -20)
    kn = p.heads()['ShinL']; M.hand(p, 'L', kn + Z * .075 - p.left * .05 - p.fwd * .05, p.fwd * .35 - p.left * .8 - Z * .2, -Z - p.fwd * .2, 35, 10); M.hand(p, 'R', kn + Z * .105 - p.left * .20 - p.fwd * .03, p.fwd * .4 + p.left * .7 - Z * .15, -Z - p.fwd * .2, 35, 10)
    P.play(M.rig, [p], [1]); J.rain(S.n, (9, 9, 8), (0, 3.2, 3.2), 2600, .26, (.06, .03), .35, .0014); J.rain(S.n, (2.4, 1.2, 3), (0, -1.5, 1.2), 160, .13, (.06, .03), .35, .0007)
    J.dome((.020, .026, .040), (.008, .010, .016), .8, .7, ((-.06, 1, .42), (.42, .52, .74))); J.bolt((-3.2, 30, 20), (-.9, 30, 9.5), light_mat('bolt', (.80, .88, 1), 30), 5, .085)
    lamp('SPOT', (-5.5, 11, 11), (.74, .85, 1), 5000, .10, to=(.6, 6.5, 4), spot_size=1.0); lamp('SPOT', (-1.5, 2.8, 7), (.74, .85, 1), 700, .10, to=(.5, 7, 3.6), spot_size=.9); lamp('SPOT', (-2.6, -2.8, 3.4), (.80, .88, 1), 480, .05, to=(0, .2, .75), spot_size=.95); lamp('SPOT', (2.8, 4.4, 5), (.66, .78, 1), 450, .08, to=(0, .3, .9), spot_size=.9)
    J.lens((-.02, -3.05, .62), (.05, 1.0, 1.36), 30, 2.2, 3.2); J.wrap(**{**S.look, 'exposure': 1.0})
