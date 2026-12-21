"""Cretaceous, part 2: the scenes. Same sets, cast and look as part 1 (cretaceous.py); S as there. Every animal reacts only to what it can see or hear."""
import bpy, math, random
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from kit import *
import puppet as P, jungle as J, cretaceous as C
from cretaceous import Z, yaw, smooth

T = -48                      # the Quetzalcoatlus faces him across the river, as part 1 ended
Q0 = Vector((1.75, 5.9, 0))
WALK = (40, 129)             # it starts towards him, and stops at the roar (frames of the whole film)
CLAMP = 172                  # the jaws shut on its neck
FPS = 24


def g(S, f):
    """Frame of the whole film for picture f of this shot."""
    return f - S.f('it') + round(1.5 * FPS)


def alert(B, gf, fl, flinch=0.0, look=0.0):
    """Head up, turned to him, walking his way until the roar. flinch: neck snaps up at the sound. look: head turns towards the noise."""
    go = max(0, min(gf, WALK[1]) - WALK[0]); p = B.walk(go, (Q0.x, Q0.y), T, .02, 1.45, .35, 0, 1e9, neck=(-6 * flinch, -4 * flinch, 2, 2), head=8 - 6 * flinch, jaw=1 + 10 * flinch, swing=(9 - 14 * look, 9 - 12 * look, 6 - 8 * look, 3 - 4 * look, 1), floor=fl)
    return p


class Rex:
    """The T-Rex: 10.4 m nose to tail."""
    def __init__(s, dark=.5):
        s.rig, s.me = P.load('rex'); s.mats = [J.clay(m, .5, .16, .72, .10, dark) for m in s.me.data.materials]

    def base(s, turn, hips=6, neck=0, head=4, jaw=12, roll=0, tail=0):
        ax = yaw(turn) @ Vector((1, 0, 0)); r = P.Pose(s.rig); r.spin(turn); r.turn('Hips', ax, hips); r.turn('Chest', ax, 4); r.turn('Neck', ax, neck); r.turn('Head', ax, head); r.turn('Jaw', ax, jaw)
        for k, d in (('Tail1', -hips), ('Tail2', -3), ('Tail3', -2)): r.turn(k, ax, d); r.turn(k, Z, tail)
        H = r.heads(); r.turn('Head', (r.tail('Head', H) - H['Head']).normalized(), roll); r.ax = ax; return r

    @staticmethod
    def mouth(r, frac=.75):
        H = r.heads(); hinge = H['Jaw']; m = hinge + ((r.tail('Head', H) + r.tail('Jaw', H)) / 2 - hinge) * frac; return m

    def onto(s, h, turn, at, roll=60, jaw=12, frac=.75, hips=(6, 14)):
        """The pose with the neck point `at` sitting frac of the way into its open jaws, feet on the ground."""
        best = None
        for hp in hips:
            for nk in range(-40, 50, 3):
                r = s.base(turn, hp, nk, 4, jaw, roll); d = at - s.mouth(r, frac); d.z = 0; r.root += d; b = Vector((r.root.x, r.root.y, 0)); r.root.z += h(b.x, b.y) - .05
                e = abs(s.mouth(r, frac).z - at.z)
                if not best or e < best[0]: best = (e, r)
        return best[1]

    def stepped(s, a, b, k, h, lift=.5):
        """From pose a to pose b by k (0-1), walking: the left foot moves first, then the right; each stays planted when not moving."""
        c = a.blend(b, smooth(0, 1, k)); A, Bh = a.heads(), b.heads()
        for side, (k0, k1) in (('L', (.1, .55)), ('R', (.45, .9))):
            u = smooth(k0, k1, k); t = A['Foot' + side].lerp(Bh['Foot' + side], u); t.z += lift * math.sin(math.pi * u); c.reach('Thigh' + side, 'Shin' + side, 'Foot' + side, t, t + c.ax.cross(Z) * -2 + Z * 2)
        return c

    def act(s, S, fn):
        fr = list(range(1, S.n + 1, 2)); P.play(s.rig, [fn(f) for f in fr], fr); J.boil(s.mats, fr, .008)


def touching(a, b):
    """How many faces of two posed models cross each other at the current picture."""
    dg = bpy.context.evaluated_depsgraph_get()
    def t(o): e = o.evaluated_get(dg); m = e.matrix_world; return BVHTree.FromPolygons([m @ v.co for v in e.data.vertices], [p.vertices for p in e.data.polygons])
    return len(t(a).overlap(t(b)))


def night(S, strikes, key=(-7, 16, 12), to=(2, 7, 3)):
    """The river after dark, in the rain: part 1's set and storm."""
    K, h, U = C.water_side(S, [(1.6, 3.4, f, .8) for f in range(6, S.n, 30)]); lv = C.storm(S, strikes, key=key, to=to, power_=8000, low=.9, front=420)
    J.rain(S.n, (16, 16, 10), (1, 4, 3), 4000, .26, (.06, .03), .36, .0015); return K, h, lv


def him(S, h):
    """Where part 1 left him: two steps back from the water, bottle in hand, frozen."""
    M = C.Man(); fn = lambda f: C.backing(M, h, 200, -90, -11); M.act(S, fn); C.hold_bottle(M, fn(1)); return M


# ---------- shots ----------
def stare(S):
    """It is looking right at him. Then it starts across, towards him."""
    K, h, lv = night(S, [(S.n - 30, .5)]); fl = h(1.4, 5) - .02; B = C.Beast(); B.act(S, lambda f: alert(B, g(S, f), fl)); him(S, h)
    J.lens((-1.25, -3.0, 1.35), (1.1, 5.4, 3.3), 26, 3.2, 7.5); C.draw(S, 1.2)


def roar(S):
    """Something behind it roars. It stops dead and its head snaps up; the T-Rex is already out of the trees, behind and to its right."""
    K, h, lv = night(S, [(S.f('roared') - 1, 1.1), (S.f('roared') + 14, .6)]); fl = h(1.4, 5) - .02; B = C.Beast(); R = round(5.38 * FPS)
    B.act(S, lambda f: alert(B, g(S, f), fl, smooth(R + 3, R + 9, g(S, f)), .35 * smooth(R + 6, R + 20, g(S, f))))
    X = Rex(); q = alert(B, CLAMP, fl); tg = (q.heads()['Neck2'] + q.heads()['Neck3']) / 2; turn = T - 60; bite = X.onto(h, turn, tg)
    back = X.base(turn, 0, -18, -6, 2, 0); back.root = bite.root - (yaw(turn) @ Vector((0, -1, 0))) * 3.2; back.root.z = bite.root.z
    def fn(f):
        k = smooth(R - 14, R + 2, g(S, f)); r = X.base(turn, 0, -18 - 6 * k, -6 - 4 * k, 2 + 10 * k, 0); r.root = back.root.copy(); return r
    X.act(S, fn); v = Vector((-.62, -.78, .16)).normalized(); cam = tg + v * 13; cam.z = max(cam.z, h(cam.x, cam.y) + 1.0); J.lens(cam, tg + Vector((.8, .6, .4)), 26, 4, (tg - cam).length); C.draw(S, 1.2)


def bite(S):
    """It steps in and the open jaws come round its neck. They shut. It screams and throws its wings out; the T-Rex drags it down."""
    K, h, lv = night(S, [(6, .9), (CLAMP - g(S, 0) - 1, 1.2), (S.n - 20, .8)]); fl = h(1.4, 5) - .02; B = C.Beast(); X = Rex(); turn = T - 60
    fwd = yaw(turn) @ Vector((0, -1, 0))
    def quetz(gf):
        p = alert(B, gf, fl, 1, .35); u = smooth(CLAMP, CLAMP + 10, gf); down = smooth(CLAMP + 14, CLAMP + 70, gf)
        for c, sg in (('L', 1), ('R', -1)):  # wings thrown out, then beating
            beat = math.sin((gf - CLAMP) / 3.2) * u; p.turn('Arm' + c, p.ax, -28 * u); p.turn('Arm' + c, yaw(T) @ Vector((0, 1, 0)), sg * (35 * u + 12 * beat)); p.turn('Fore' + c, yaw(T) @ Vector((0, 1, 0)), sg * 25 * u)
        p.turn('Jaw', p.ax, 24 * u); p.turn('Body', yaw(T) @ Vector((0, -1, 0)), -32 * down); p.root.z -= .25 * down  # pulled over towards the T-Rex
        for k, d in (('Neck3', 8), ('Neck4', 12), ('Head', 8)): p.turn(k, Z, d * down)  # head straining away from the T-Rex as it goes down
        return p
    def square(r):  # how straight the neck runs across the open jaws (1 = straight across)
        H = r.heads(); hinge = H['Jaw']; n = (r.tail('Head', H) - hinge).cross(r.tail('Jaw', H) - hinge).normalized(); return n
    def held(gf, jaw):
        q = quetz(gf); tg = (q.heads()['Neck2'] + q.heads()['Neck3']) / 2; k = smooth(CLAMP - 2, CLAMP + 3, gf); w = (gf - CLAMP) * k
        nd = (q.heads()['Neck3'] - q.heads()['Neck2']).normalized(); tw = turn + 3 * math.sin(w / 5); jw = 12 + (jaw - 12) * k
        return max((X.onto(h, tw, tg, rl, jw, hips=(6, 14, 22)) for rl in range(30, 100, 10)), key=lambda r: abs(square(r).dot(nd)))
    at = held(CLAMP - 2, 12); back = at.copy(); back.root = at.root - fwd * 3.2
    sc = bpy.context.scene; shut = 12  # close the jaws only until the teeth meet the neck
    for j in S.job.get("jaws", (10, 8, 6, 4, 2, 0, -2, -4)):  # not steady: the head turn is chosen afresh for each opening, so try them all
        for o, ps in ((B.rig, [quetz(CLAMP + 6)]), (X.rig, [held(CLAMP + 6, j)])): o.animation_data_clear(); P.play(o, ps, [1])
        sc.frame_set(1); n = touching(X.me, B.me); S.jawlog = getattr(S, "jawlog", []) + [(j, n)]
        if n <= S.job.get("teeth", 60): shut = min(shut, j)
    B.rig.animation_data_clear(); X.rig.animation_data_clear(); S.shut = shut
    B.act(S, lambda f: quetz(g(S, f))); S.pair = (X, B)
    def rex(f):
        gf = g(S, f)
        if gf < CLAMP - 2: return X.stepped(back, at, smooth(CLAMP - 26, CLAMP - 2, gf), h)
        return held(gf, shut)
    X.act(S, rex)
    q0 = quetz(CLAMP).heads(); tg0 = (q0['Neck2'] + q0['Neck3']) / 2; v = Vector((-.62, -.78, .12)).normalized(); cam = tg0 + v * 9.5; cam.z = max(cam.z, h(cam.x, cam.y) + 1.2)
    J.lens(cam, tg0 + Vector((.3, .3, -.9)), 24, 4, (tg0 - cam).length); C.cam_shake(S, [CLAMP - g(S, 0), CLAMP - g(S, 0) + 40], .01); C.draw(S, 1.25)
