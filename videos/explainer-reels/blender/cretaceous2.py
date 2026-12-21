"""Cretaceous, part 2: the scenes. Same sets, cast and look as part 1 (cretaceous.py); S as there. Every animal reacts only to what it can see or hear."""
import bpy, math, random
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from kit import *
import puppet as P, jungle as J, cretaceous as C
from cretaceous import Z, yaw, smooth

T = -48                      # the Quetzalcoatlus faces him across the river, as part 1 ended
Q0 = Vector((1.75, 5.9, 0))
HEARD = .35                  # how far its head turns towards the roar
WALK = (40, 129)             # it starts towards him, and stops at the roar (frames of the whole film)
CLAMP = 158                  # the jaws shut on its neck
FPS = 24


def g(S, f):
    """Frame of the whole film for picture f of this shot."""
    return f - S.f('it') + round(1.5 * FPS)


LOOK = dict(neck=(30, 26, 14, 0), head=-10, swing=(6, 8, 10, 12, 14))  # part 1's last pose: looking at him


def alert(B, gf, fl, flinch=0.0, look=0.0):
    """Exactly as part 1 ended (looking at him, head turned to him), then walking his way until the roar.
    flinch: neck snaps up at the sound. look: head turns towards the noise."""
    go = max(0, min(gf, WALK[1]) - WALK[0]); kw = dict(neck=tuple(mix(a, b, flinch) for a, b in zip(LOOK['neck'], (-6, -4, 2, 2))), head=mix(LOOK['head'], 2, flinch), jaw=1,
        swing=tuple(mix(a, b, look) for a, b in zip(LOOK['swing'], (-5, -3, -2, -1, 1))), floor=fl)
    p = B.walk(go, (Q0.x, Q0.y), T, .02, 1.45, .35, 0, 1e9, **kw)
    if gf < WALK[0] + 4: p = B.stand((Q0.x, Q0.y), T, **kw).blend(p, smooth(WALK[0] - 14, WALK[0] + 4, gf))  # stands still at first, as it was, then sets off
    p.turn('Head', Z, 34 * (1 - look)); p.turn('Neck2', p.ax, 5 * (1 - flinch)); p.turn('Jaw', p.ax, 10 * (1 - smooth(0, 30, gf)) + 10 * flinch)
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
    B.act(S, lambda f: alert(B, g(S, f), fl, smooth(R + 3, R + 9, g(S, f)), HEARD * smooth(R + 6, R + 20, g(S, f))))
    X = Rex(); q = alert(B, CLAMP, fl); tg = (q.heads()['Neck2'] + q.heads()['Neck3']) / 2; turn = T - 60; bite = X.onto(h, turn, tg)
    back = X.base(turn, 0, -18, -6, 2, 0); back.root = bite.root - (yaw(turn) @ Vector((0, -1, 0))) * 3.2; back.root.z = bite.root.z
    def fn(f):
        k = smooth(R - 14, R + 2, g(S, f)); r = X.base(turn, 0, -18 - 6 * k, -6 - 4 * k, 2 + 10 * k, 0); r.root = back.root.copy(); return r
    X.act(S, fn); v = Vector((-.62, -.78, .16)).normalized(); cam = tg + v * 13; cam.z = max(cam.z, h(cam.x, cam.y) + 1.0); J.lens(cam, tg + Vector((.8, .6, .4)), 26, 4, (tg - cam).length); C.draw(S, 1.2)


def head_m(r):
    """Where the T-Rex's head is and how it is turned, as one matrix."""
    return Matrix.Translation(r.heads()['Head']) @ r.R['Head'].to_matrix().to_4x4()


def shut_jaw(r, deg):
    """Close the jaws by deg, about the hinge, whatever the head's roll."""
    H = r.heads(); hinge = H['Jaw']; a, b = r.tail('Head', H) - hinge, r.tail('Jaw', H) - hinge; n = a.cross(b).normalized(); c = r.copy(); c.turn('Jaw', n, deg)
    if (c.tail('Jaw') - hinge).angle(a) > b.angle(a): c = r.copy(); c.turn('Jaw', n, -deg)
    return c


def bite(S):
    """It steps in and the open jaws come round its neck. They snap shut. It lifts it off its feet, turns, and runs into the dark with it."""
    K, h, lv = night(S, [(6, .9), (CLAMP - g(S, 0) - 1, 1.2), (S.n - 20, .8)]); fl = h(1.4, 5) - .02; B = C.Beast(); X = Rex(); turn = T - 60
    fwd = yaw(turn) @ Vector((0, -1, 0))
    def quetz(gf):
        p = alert(B, min(gf, CLAMP), fl, 1, HEARD); u = smooth(CLAMP, CLAMP + 6, gf)
        for c, sg in (('L', 1), ('R', -1)):  # wings thrown out, then beating
            beat = math.sin((gf - CLAMP) / 3.2) * u; p.turn('Arm' + c, p.ax, -28 * u); p.turn('Arm' + c, yaw(T) @ Vector((0, 1, 0)), sg * (35 * u + 12 * beat)); p.turn('Fore' + c, yaw(T) @ Vector((0, 1, 0)), sg * 25 * u)
        p.turn('Jaw', p.ax, 14 * u)
        w = S.job.get('whip', 1)
        for k, d in (('Neck4', 14), ('Head', 12)): p.turn(k, Z, w * d * u)  # its head whips away from the bite
        return p
    q = quetz(CLAMP).heads(); tg = q['Neck2'].lerp(q['Neck3'], S.job.get('along', 0))
    at = X.onto(h, turn, tg, 60, 12, hips=(6, 14, 22)); back = at.copy(); back.root = at.root - fwd * 3.2
    sc = bpy.context.scene; shut = 0; S.jawlog = []
    for o, ps in ((B.rig, [quetz(CLAMP + 6)]),): o.animation_data_clear(); P.play(o, ps, [1])
    for j in S.job.get("jaws", (4, 6, 8, 10, 12, 14)):  # close the jaws until the teeth meet the neck, no further
        X.rig.animation_data_clear(); P.play(X.rig, [shut_jaw(at, j)], [1]); sc.frame_set(1); n = touching(X.me, B.me); S.jawlog.append((j, n))
        if n > S.job.get("teeth", 40): break
        shut = j
    B.rig.animation_data_clear(); X.rig.animation_data_clear(); S.shut = shut; grab = shut_jaw(at, shut); hz = at.root.z - (h(at.root.x, at.root.y) - .05)
    # after the bite: lift its head, swing round towards the trees (away from him) and run
    TURN, LIFT, RUN = -65, 16, .34; t0 = CLAMP + 3; frames = range(t0, g(S, S.n) + 40); pos = {t0: Vector((0, 0, 0))}; head = {}
    for f in frames:
        d = TURN * smooth(t0, t0 + 16, f); head[f] = d; v = RUN * smooth(t0, t0 + 14, f); pos[f + 1] = pos[f] + (yaw(turn + d) @ Vector((0, -1, 0))) * v
    def body(f):
        f = max(t0, f); r = grab.copy(); r.turn('Neck', at.ax, -LIFT * smooth(t0, t0 + 8, f)); r.spin(head[f]); r.root += pos[f]; r.root.z = h(r.root.x, r.root.y) - .05 + hz; return r
    STRIDE = 9; keys = [t0 + STRIDE * i for i in range(40)]
    def rex(f):
        gf = g(S, f)
        if gf < CLAMP - 2: return X.stepped(back, at, smooth(CLAMP - 12, CLAMP - 2, gf), h, .7)  # a quick lunge out of the dark
        if gf < t0: return shut_jaw(at, shut * smooth(CLAMP - 2, CLAMP + 1, gf))  # snap
        i = (gf - t0) // STRIDE; k = (gf - t0 - i * STRIDE) / STRIDE; c = body(gf); A, Bh = body(keys[i]).heads(), body(keys[i + 1]).heads()
        for side, (k0, k1) in (('L', (0, .5)), ('R', (.5, 1))):  # one foot at a time, planted when not moving
            u = smooth(k0, k1, k); t = A['Foot' + side].lerp(Bh['Foot' + side], u); t.z = h(t.x, t.y) + .02 + .7 * math.sin(math.pi * u); c.reach('Thigh' + side, 'Shin' + side, 'Foot' + side, t, t + c.R['Hips'] @ Vector((0, -2, 0)) + Z * 2)
        return c
    X.act(S, rex); fr = list(range(1, S.n + 1, 2)); M0 = head_m(at); B.act(S, lambda f: quetz(g(S, f)))
    B.rig.rotation_mode = 'QUATERNION'  # it hangs from the jaws: it moves with the head from the moment they close
    for f in fr:
        gf = g(S, f); D = head_m(rex(f)) @ head_m(shut_jaw(at, shut)).inverted() if gf >= CLAMP + 1 else Matrix(); B.rig.matrix_world = D
        B.rig.keyframe_insert('location', frame=f); B.rig.keyframe_insert('rotation_quaternion', frame=f)
    J.step(B.rig); S.pair = (X, B)
    tg0 = tg; v = Vector((-.62, -.78, .12)).normalized(); cam = tg0 + v * 9.5; cam.z = max(cam.z, h(cam.x, cam.y) + 1.2)
    for o in list(bpy.data.objects):  # nothing between the lens and them
        if o.type == 'MESH' and o.name.startswith(('fern', 'leaf', 'sprig', 'tuft')) and (o.location - cam).length < 3: o.hide_render = True
    J.lens(cam, tg0 + Vector((.3, .3, -.9)), 24, 4, (tg0 - cam).length); C.cam_shake(S, [CLAMP - g(S, 0), CLAMP - g(S, 0) + 40], .01); C.draw(S, 1.25)
