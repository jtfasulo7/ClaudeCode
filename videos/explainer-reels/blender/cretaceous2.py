"""Cretaceous, part 2: the scenes. Same sets, cast and look as part 1 (cretaceous.py); S as there. Every animal reacts only to what it can see or hear."""
import bpy, math, random
from mathutils import Vector, Matrix, Quaternion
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


# ---------- the run ----------
_cycle = {}


def run_cycle(M):
    """The recorded run as one seamless stride: the stretch of the clip that best ends where it began, repeated."""
    if 'p' not in _cycle:
        ps = P.mocap(M.rig, '09_01', [i / FPS for i in range(29)]); best = None
        for per in range(12, 22):
            for s in range(0, 29 - per):
                d = sum(ps[s].R[k].rotation_difference(ps[s + per].R[k]).angle for k in ps[s].R)
                if not best or d < best[0]: best = (d, s, per)
        _, s, per = best; _cycle['p'] = (ps[s:s + per + 1], per)
    return _cycle['p']


def running(M, h, t, start, heading, speed=1.0):
    """His pose t pictures (24 a second) into a run that begins at `start` going towards `heading` (degrees, 0 = +y)."""
    cyc, per = run_cycle(M); n = int(t * speed); u = t * speed - n; i, c = n % per, n // per
    a, b = cyc[i], cyc[i + 1]; p = a.blend(b, u); step = cyc[per].root - cyc[0].root; step.z = 0; p.root = p.root + step * c
    d = cyc[-1].root - cyc[0].root; rec = math.degrees(math.atan2(-d.x, d.y)); o0 = cyc[0].root.copy(); o0.z = 0
    p.root -= o0; p.spin(heading - rec, (0, 0, 0)); p.root += Vector((start[0], start[1], 0)); p.root.z += h(p.root.x, p.root.y) - .01; return p


def flee(S):
    """Nothing left at the water but rain. He turns and runs, straight past us, back the way he came."""
    K, h, lv = night(S, [(8, .7)]); M = C.Man(); still = C.backing(M, h, 200, -90, -11); go = S.f('ran') - 8; spin = 7
    o = still.O; side = yaw(172 + 90); half = M.stand((o.x, o.y), 172 + 100, h(o.x, o.y) - .05, ((.30, .1, 1.0), (.30, .1, .95)), 18, 0)
    def fn(f):
        if f < go - 14: c = still.copy(); c.turn('Head', Z, -10 * smooth(4, 16, f)); return c  # frozen, then his eyes go to where it was
        if f < go - 14 + spin: return still.blend(half, smooth(go - 14, go - 14 + spin, f))
        r = running(M, h, f - (go - 14 + spin), (o.x, o.y), 172 + 188 - 180 + 8, 1.15); k = smooth(go - 14 + spin, go - 14 + spin + 5, f); return half.blend(r, k)
    M.act(S, fn); C.hold_bottle(M, still)
    J.lens((-1.25, -3.0, 1.35), (-.05, -.6, 1.15), 26, 3.2, 3.2); C.draw(S, 1.2)


def sprint(S):
    """Black trees, rain, lightning. He comes at us through the trunks and past. Behind him, roars, further each time."""
    U = C.begin(61); clear = lambda x, y: abs(x - .15 * math.sin(y * .4)) < 1.0
    K, h, U = C.thicket(S, 61, clear, [(-1.7, 1.5, .8, 30), (1.9, 3.2, .9, 210), (-2.2, 6.5, 1.0, 120), (2.3, 8.8, .85, 15), (-1.9, 11.5, .95, 80), (2.0, 14, 1.0, 300), (-2.5, 17, .9, 190), (2.6, 19.5, .9, 40)], ferns=110, gap=1.6)
    C.storm(S, [(4, .9), (S.n // 2, 1.0), (S.n - 18, .7)], at=(.2, 1, .5), key=(-6, 14, 12), to=(.5, 8, 2), power_=7000, low=.7, front=380)
    J.rain(S.n, (10, 20, 9), (0, 8, 3.5), 5000, .26, (.06, .03), .36, .0015); J.dome((.14, .18, .26), (.02, .03, .05), .6, .75)
    for a, t, e in (((-4, 4, 7), (0, 9, 0), 1400), ((4, 14, 7), (0, 6, 0), 1100), ((-2.5, -3.5, 3), (0, 3, .9), 260)): lamp('SPOT', a, (.80, .88, 1), e, .12, to=t, spot_size=1.0)  # moonlight down the path
    M = C.Man(); start = (.1, 17.5); fn = lambda f: running(M, h, f + 6, start, 182, 1.2); M.act(S, fn); C.hold_bottle(M, fn(1) if hasattr(fn(1), 'palm') else C.backing(M, h, 200, -90, -11))
    c = J.lens((-1.15, -2.6, .95), (.1, 10, 1.3), 30, 2.8, 12); c.rotation_mode = 'QUATERNION'
    for f in range(1, S.n + 1, 2):
        H = fn(f).heads()['Chest']; to = H + Vector((0, -.6, -.05)); c.rotation_quaternion = (to - c.location).to_track_quat('-Z', 'Y'); c.data.dof.focus_distance = max(.6, (H - c.location).length)
        c.keyframe_insert('rotation_quaternion', frame=f); c.data.keyframe_insert('dof.focus_distance', frame=f)
    J.step(c); C.draw(S, 1.25)


# ---------- the hut ----------
def cyl(name, r, tall, m, seg=24):
    """Closed cylinder standing on its middle."""
    return lathe(name, [(0, -tall / 2), (r, -tall / 2), (r, tall / 2), (0, tall / 2)], m, seg=seg)


HUT = Vector((.12, 1.35, 0))


def hutset(S, night_=True, seed=44):
    """Part 1's clearing and hut. By night in the rain, or a grey morning after."""
    K, h, U = C.thicket(S, seed, lambda x, y: math.hypot(x, y - .6) < 1.9, [(-3.0, 3.6, .9, 40), (3.3, 4.4, 1.0, 200), (-1.4, 8.5, 1.0, 100), (5.6, 8, 1.0, 10)], ferns=60, near=[(-2.1, .2), (2.2, .4), (-1.7, 2.6), (2.0, 2.5)])
    J.prop('hut', (HUT.x, HUT.y, h(HUT.x, HUT.y) - .03), -8, 1.12, dark=.75)
    if night_: lv = C.storm(S, [(3, .8), (S.n // 2, 1.0), (S.n - 10, .7)], at=(.1, 1, .5), key=(-5, -2, 9), to=(.1, 1.2, .5), power_=4500, low=.85, front=420); J.rain(S.n, (8, 8, 8), (0, 1, 3), 2600, .26, (.06, .03), .36, .0015)
    else: C.daylight(low=(.24, .26, .28), high=(.12, .13, .14), strength=.8, key=260); lamp('SPOT', (1.5, -2.5, 2.2), (.9, .93, 1), 120, .3, to=(HUT.x, HUT.y - 1, .2), spot_size=1.0)
    return K, h


def seated(M, h, f, pant=1.0):
    """Sitting in the doorway, knees up, forearms on knees, chest heaving."""
    b = math.sin(f / 24 * 2 * math.pi * 1.6) * pant; p = M.crouch((.10, -.10), 12, h, .33, (16 + 4 * b, 12 + 3 * b, 6, 2, 18 + 4 * b), (.16, .10), .17)
    M.hand(p, 'L', p.heads()['ShinL'] + Z * .09 - p.left * .03, p.fwd * .8 - Z * .5, -Z, 24, 10); M.hand(p, 'R', p.heads()['ShinR'] + Z * .09 + p.left * .03, p.fwd * .8 - Z * .5, -Z, 24, 10); return p


def chambered(at, level=.55, r=.040, tall=.25, germs=0, empty=False):
    """The filter bottle: gravel and grit above a cloth disc, a small chamber of clean water below it, and a cap screwed on at the bottom."""
    o = J.bottle(0, r, tall); o.location = at; hh = tall / 2; R = random.Random(5); fl = -hh + .062
    wm = bpy.data.materials.new('clean'); wm.use_nodes = True; b = wm.node_tree.nodes['Principled BSDF']
    for k, v in (('Base Color', (.55, .72, .78, 1)), ('Roughness', .02), ('Transmission Weight', .9), ('Alpha', .55)): b.inputs[k].default_value = v
    wm.surface_render_method = 'BLENDED'
    if not empty: w = cyl('water', r - .004, fl + hh - .006, wm, seg=32); w.parent = o; w.location = (0, 0, (-hh + .004 + fl) / 2)
    d = cyl('cloth', r - .002, .004, mat('cloth', (.55, .48, .36), .9), seg=32); d.parent = o; d.location = (0, 0, fl)
    g = mat('grit', (.10, .085, .07), .85)
    for i in range(int(520 * level)):
        a, q = R.uniform(0, math.tau), (r - .008) * math.sqrt(R.uniform(0, 1)); s = ball('pebble', R.uniform(.0025, .0045), g, sub=1, squash=(1, R.uniform(.6, 1), R.uniform(.5, .8))); s.parent = o; s.location = (math.cos(a) * q, math.sin(a) * q, fl + .006 + R.uniform(0, 1) * (tall * .6 * level)); s.rotation_euler = (R.uniform(0, 3), R.uniform(0, 3), 0)
    cap = cyl('cap', .022, .016, mat('capblue', (.05, .12, .35), .45), seg=28); cap.parent = o; cap.location = (0, 0, -hh - .006)
    if empty: cap.parent = None; cap.location = Vector(at) + Vector((.09, -.05, -hh + .008 - .125 + .02)); cap.rotation_euler = (.2, .1, 0); o.rotation_euler = (math.pi / 2, 0, .6); o.location = Vector(at) + Vector((0, 0, -.125 + r))  # on its side, cap off, dry
    for i in range(germs):  # what you can't see: specks drifting in the clean water
        s = cyl('germ', .0011, .0028, light_mat('germ', (.4, 1, .55), 3), seg=6); s.parent = o; s.location = (R.uniform(-.026, .026), R.uniform(-.026, .026), R.uniform(-hh + .01, fl - .006)); s.rotation_euler = (R.uniform(0, 3), R.uniform(0, 3), 0)
    return o


def lying(M, h, at, turn, f, shiver=1.0, head=None):
    """On his side on the floor of the hut, knees drawn up, shaking."""
    p = M.stand(at, turn, 0, ((.10, .35, 1.1), (.10, .30, 1.05)), 18, 0); s = .8 * math.sin(f * 2.3) * shiver
    for c in 'LR': p.turn('Thigh' + c, p.left, -55); p.turn('Shin' + c, p.left, 75)
    p.turn('Chest', p.left, 2 * s); ax = p.fwd; q = Quaternion(ax, math.radians(90 + s)); o = Vector((at[0], at[1], .0))
    p.root = o + q @ (p.root - o)
    for k in p.R: p.R[k] = q @ p.R[k]
    H = p.heads(); low = min(v.z for v in H.values()); p.root.z += h(at[0], at[1]) - low + .10
    if head: p.root.x += head[0] - H['Head'].x; p.root.y += head[1] - H['Head'].y
    return p


def hut(S):
    """He makes it. He drops down in the doorway, chest heaving, the bottle beside him."""
    K, h = hutset(S); M = C.Man(); fn = lambda f: seated(M, h, f, 1.0 - .5 * smooth(0, S.n, f)); M.act(S, fn); p = fn(1)
    chambered(p.heads()['FootL'] + p.left * .16 + p.fwd * .18 + Z * (.125 - .02))
    J.lens((.55, -2.9, .85), (.15, .1, .55), 30, 2.8, 2.6); C.draw(S, 1.2)


def flask(S):
    """The bottle in the lightning: the gravel at the top, a little chamber of clean water under it, a cap on the bottom."""
    K, h = hutset(S); M = C.Man(); fn = lambda f: seated(M, h, f, .4); M.act(S, fn); p = fn(1); at = p.heads()['FootL'] + p.left * .16 + p.fwd * .18 + Z * (.125 - .02); chambered(at)
    c = J.lens(at + Vector((.05, -.42, .09)), at + Vector((0, 0, .06)), 50, 6.0, .42); c.rotation_mode = 'QUATERNION'; a, b = S.f('underneath'), S.f('capped')
    for f in range(1, S.n + 1, 2):
        z = mix(.07, -.035, smooth(a - 6, a + 14, f)); z = mix(z, -.12, smooth(b - 4, b + 12, f)); loc = at + Vector((.04, -mix(.42, .30, smooth(0, S.n, f)), z + .02)); to = at + Vector((0, 0, z))
        c.location = loc; c.rotation_quaternion = (to - loc).to_track_quat('-Z', 'Y'); c.data.dof.focus_distance = (to - loc).length; c.keyframe_insert('location', frame=f); c.keyframe_insert('rotation_quaternion', frame=f); c.data.keyframe_insert('dof.focus_distance', frame=f)
    J.step(c); lamp('SPOT', at + Vector((-.6, -.5, .5)), (.8, .9, 1), 25, .03, to=at, spot_size=.6); C.draw(S, 1.2)


def drink(S):
    """I drank every drop: the bottle on its side by his boot, cap off, the little chamber empty."""
    K, h = hutset(S); M = C.Man(); fn = lambda f: seated(M, h, f, .3); M.act(S, fn); p = fn(1); at = p.heads()['FootL'] + p.left * .16 + p.fwd * .18 + Z * (.125 - .02); chambered(at, empty=True)
    J.lens(at + Vector((.10, -.48, .16)), at + Vector((0, 0, -.08)), 45, 5.6, .5); lamp('SPOT', at + Vector((-.6, -.5, .5)), (.8, .9, 1), 25, .03, to=at, spot_size=.6); C.draw(S, 1.2)


def fever(S, push=False):
    """Grey morning. He lies curled up inside the hut, shaking."""
    K, h = hutset(S, False); M = C.Man(False); at = (HUT.x, HUT.y); hd = (HUT.x - .55, HUT.y - 1.35); M.act(S, lambda f: lying(M, h, at, 0, f, head=hd)); H = lying(M, h, at, 0, 1, head=hd).heads()['Head']  # he fell asleep where he sat, in the doorway
    if push:
        c = J.lens(H + Vector((.3, -1.6, .4)), H, 40, 2.4, 1.6); c.rotation_mode = 'QUATERNION'
        for f in (1, S.n): k = smooth(1, S.n, f); loc = H + Vector((mix(.3, .10, k), -mix(1.6, .55, k), mix(.4, .14, k))); c.location = loc; c.rotation_quaternion = (H - loc).to_track_quat('-Z', 'Y'); c.data.dof.focus_distance = (H - loc).length; c.keyframe_insert('location', frame=f); c.keyframe_insert('rotation_quaternion', frame=f); c.data.keyframe_insert('dof.focus_distance', frame=f)
    else: J.lens(H + Vector((.75, -2.5, .75)), H + Vector((.6, 0, -.05)), 30, 3.0, 2.6)
    if S.job.get('wide'): J.lens((0, -.5, 14) if S.job['wide'] == 2 else (2.6, -4.6, 2.8), (0, 0, 0) if S.job['wide'] == 2 else (HUT.x, HUT.y - .8, .3), 28)
    C.draw(S, 1.1)


def germs(S):
    """Gravel stops mud. In the clean water, things too small to see."""
    K, h = hutset(S, False); at = Vector((HUT.x + .55, HUT.y - 1.75, 0)); at.z = h(at.x, at.y) + .125; chambered(at, germs=70)
    c = J.lens(at + Vector((.02, -.40, .10)), at + Vector((0, 0, .07)), 50, 5.0, .41); c.rotation_mode = 'QUATERNION'; a = S.f('stop')
    for f in range(1, S.n + 1, 2):
        k = smooth(a - 4, a + 30, f); to = at + Vector((0, 0, mix(.07, -.10, k))); loc = at + Vector((.02, -mix(.40, .13, k), mix(.10, -.08, k))); c.location = loc; c.rotation_quaternion = (to - loc).to_track_quat('-Z', 'Y'); c.data.dof.focus_distance = (to - loc).length; c.keyframe_insert('location', frame=f); c.keyframe_insert('rotation_quaternion', frame=f); c.data.keyframe_insert('dof.focus_distance', frame=f)
    J.step(c); lamp('SPOT', at + Vector((-.5, -.4, .6)), (1, .97, .9), 30, .03, to=at, spot_size=.6)
    if S.job.get('wide'): J.lens((2.6, -4.6, 2.8), (HUT.x, HUT.y - .8, .3), 28)
    C.draw(S, 1.1)


def ill(S): fever(S, True)
