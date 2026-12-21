"""Cretaceous, part 3: back to the kill. Same sets, cast and look as parts 1 and 2. S as there.
Why each animal does what it does:
- the carcass: carried off by the rex two nights ago, dropped in a clearing; nothing moves it;
- the small birds: scavengers that have never seen a man, so they keep feeding while he cuts;
- they all lift off at once because the rex is coming back through the trees in front of them (they see and hear it first,
  his head is down over the knife);
- the rex comes back to its kill, along its own old tracks."""
import bpy, math, random
from mathutils import Vector, Matrix, Quaternion
from kit import *
import puppet as P, jungle as J, cretaceous as C, cretaceous2 as C2
from cretaceous import Z, yaw, smooth

FPS = 24
BODY = Vector((.3, 4.4, 0))      # the carcass in the clearing
CT = 90                          # its facing: head towards -x
CROUCH = (1.95, 3.95)             # where he squats to cut, at its south flank, facing north
TRACK = [(.55 + (.32 if i % 2 else -.32), 6.9 + 1.85 * i) for i in range(6)]  # the rex's prints, out the far side


# ---------- walking ----------
_walk = {}


def walk_cycle(M):
    """A recorded walk as one seamless stride."""
    if 'p' not in _walk:
        ps = P.mocap(M.rig, '35_01', [.14 + i / FPS for i in range(44)]); best = None
        for per in range(18, 40):
            for s in range(0, 44 - per):
                d = sum(ps[s].R[k].rotation_difference(ps[s + per].R[k]).angle for k in ps[s].R)
                if not best or d < best[0]: best = (d, s, per)
        _, s, per = best; _walk['p'] = (ps[s:s + per + 1], per)
    return _walk['p']


def walking(M, h, t, start, heading, speed=1.0):
    """t pictures into a walk from `start` towards `heading` (degrees, 0 = +y). As cretaceous2.running."""
    cyc, per = walk_cycle(M); n = int(t * speed); u = t * speed - n; i, c = n % per, n // per
    a, b = cyc[i], cyc[i + 1]; p = a.blend(b, u); step = cyc[per].root - cyc[0].root; step.z = 0; p.root = p.root + step * c
    d = cyc[-1].root - cyc[0].root; rec = math.degrees(math.atan2(-d.x, d.y)); o0 = cyc[0].root.copy(); o0.z = 0
    p.root -= o0; p.spin(heading - rec, (0, 0, 0)); p.root += Vector((start[0], start[1], 0)); p.root.z += h(p.root.x, p.root.y) - .01
    F = yaw(heading - 180); p.fwd, p.left = F @ Vector((0, -1, 0)), F @ Vector((1, 0, 0)); return p


def walk_then_stop(M, h, f, start, heading, stop, speed=1.0, look=0):
    """Walks until picture `stop`, then eases into standing where he got to, facing the same way."""
    w = walking(M, h, min(f, stop), start, heading, speed)
    if f <= stop - 6: return w
    s = M.stand((w.root.x, w.root.y), heading - 180, h(w.root.x, w.root.y), lean=4, look=look * smooth(stop, stop + 20, f)); return w.blend(s, smooth(stop - 6, stop + 8, f))


# ---------- the carcass, the tracks, the birds ----------
def carcass(h):
    """The Quetzalcoatlus as the rex dropped it: belly down, legs splayed, neck flat along the ground, beak open."""
    B = C.Beast(.55, 22000); p = B.stand((BODY.x, BODY.y), CT, (0, 0, 0, 0), 0, 18); H = p.heads(); F = yaw(CT); fwd, left = F @ Vector((0, -1, 0)), F @ Vector((1, 0, 0))
    p.root.z += h(BODY.x, BODY.y) + .30 - H['Body'].z  # the belly on the ground
    H = p.heads(); g = lambda v: Vector((v.x, v.y, h(v.x, v.y)))
    for c, k in (('L', 1), ('R', -1)):
        a = g(H['Palm' + c] + left * .55 * k + fwd * .2); p.reach('Arm' + c, 'Fore' + c, 'Palm' + c, a + Z * .05, a + Z * 1.2 + left * .6 * k)
        b = g(H['Foot' + c] + left * .45 * k - fwd * .25); p.reach('Thigh' + c, 'Shin' + c, 'Foot' + c, b + Z * .05, b + Z * .8 + left * .5 * k)
    for c, k in (('L', 1), ('R', -1)):  # the wings, folded up when it walked, lie slack on the ground beside it
        H = p.heads(); w = H[f'Palm{c}']; p.aim(f'Wing1{c}', g(w + left * k * .45 - fwd * .55) + Z * .05); H = p.heads(); p.aim(f'Wing2{c}', g(H[f'Wing2{c}'] + left * k * .25 - fwd * .9) + Z * .04)
    base = p.heads()['Neck1']; ahead = [base + fwd * (.55 * i) + left * (.18 * math.sin(i * .9)) for i in range(1, 6)]
    for k, t, lift in zip(('Neck1', 'Neck2', 'Neck3', 'Neck4', 'Head'), ahead, (.22, .12, .08, .08, .06)): p.aim(k, g(t) + Z * lift)
    p.turn('Jaw', left, 14)
    P.play(B.rig, [p], [1]); return B, p


def prints(h, at=TRACK, water=True, depth=.012):
    """Three-toed rex prints, 80 cm long, sunk in the mud; rainwater standing in each."""
    mud = mat('wetmud', (.040, .032, .025), .35); pool = mat('pool', (.012, .016, .02), .03) if water else mud
    for i, (x, y) in enumerate(at):
        k = 1 if i % 2 else -1; heading = Vector((.08 * k, 1, 0)).normalized()
        for a, ln, w in ((-24, .46, .11), (0, .52, .12), (24, .46, .11)):
            d = Quaternion((0, 0, 1), math.radians(a)) @ heading; c = Vector((x, y, 0)) + d * ln * .55
            o = ball('toe', 1, pool, sub=2, squash=(w, ln * .5, .02)); o.location = (c.x, c.y, h(c.x, c.y) - depth * .3); o.rotation_euler = (0, 0, math.atan2(-d.x, d.y))
            r = ball('rim', 1, mud, sub=2, squash=(w * 1.35, ln * .58, .03)); r.location = (c.x, c.y, h(c.x, c.y) - .022); r.rotation_euler = o.rotation_euler
        o = ball('heel', 1, pool, sub=2, squash=(.17, .15, .02)); o.location = (x, y, h(x, y) - depth * .3)


def drag(h, a, b, n=24):
    """Two furrows where its wingtips dragged through the mud."""
    mud = mat('furrow', (.012, .014, .016), .05); a, b = Vector((*a, 0)), Vector((*b, 0)); side = (b - a).normalized().cross(Z)
    for s in (-.55, .55):
        for i in range(n):
            u = i / n; c = a.lerp(b, u) + side * (s + .08 * math.sin(u * 7 + s)); d = (b - a) / n
            o = box('furrow', (.11, d.length * .55, .02), (c.x, c.y, h(c.x, c.y) - .006), mud, .01); o.rotation_euler = (0, 0, math.atan2(-d.x, d.y))


def bird(i, m, beak):
    """A crow-sized feathered bird: body, head, beak, tail, two wings hinged at the shoulders."""
    root = bpy.data.objects.new(f'bird{i}', None); bpy.context.collection.objects.link(root); root.rotation_mode = 'XYZ'
    b = ball('bbody', 1, m, sub=2, squash=(.042, .07, .045)); b.parent = root; b.location = (0, 0, .06)
    hd = ball('bhead', .03, m, sub=2); hd.parent = root; hd.location = (0, -.075, .10)
    bk = lathe('beak', [(0, 0), (.011, 0), (0, .04)], beak, seg=8); bk.parent = root; bk.location = (0, -.10, .10); bk.rotation_euler = (math.pi / 2, 0, 0)
    t = box('btail', (.05, .07, .008), (0, .10, .075), m, .002); t.parent = root
    for leg in (-1, 1): l = box('bleg', (.006, .006, .04), (.018 * leg, 0, .02), beak, .001); l.parent = root
    wings = []
    for k in (1, -1):
        w = obj('wing', [(0, -.035, 0), (0, .04, 0), (.15 * k, .05, 0), (.12 * k, -.02, 0)], [(0, 1, 2, 3)], m); w.parent = root; w.location = (.035 * k, 0, .085); w.rotation_mode = 'XYZ'; wings.append((w, k))
    return root, wings


def birds(S, spots, lift=None, away=Vector((.6, .5, 1)), seed=3, size=1.0, speed=(5, 7), spread=(-2, 3)):
    """spots: (x, y, z, facing) on the carcass. They peck at their own pace; at picture `lift` every one of them goes."""
    R = random.Random(seed); m = mat('feather', (.020, .019, .018), .6); bk = mat('beakhorn', (.11, .09, .05), .4); fr = list(range(1, S.n + 1, 2))
    for i, (x, y, z, face) in enumerate(spots):
        o, wings = bird(i, m, bk); ph = R.uniform(0, 30); per = R.uniform(14, 26); go = (lift or 1e9) + R.uniform(*spread); v = (away + Vector((R.uniform(-.4, .4), R.uniform(-.4, .4), R.uniform(-.1, .4)))).normalized() * R.uniform(*speed); o.scale = (size,) * 3
        for f in fr:
            u = ((f + ph) % per) / per; peck = math.sin(u * math.pi) ** 4 if u < .3 else 0; hop = .03 * max(0, math.sin(f / 9 + ph)) * (R.random() < .15)
            t = max(0, f - go) / FPS; up = smooth(0, .25, t)
            o.location = (x + v.x * t, y + v.y * t, z + hop + v.z * t + 2.2 * t * t * up); o.rotation_euler = (-.9 * peck * (1 - up) + .35 * up, 0, math.radians(face) if up < .5 else math.atan2(-v.x, v.y))
            o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_euler', frame=f)
            for w, k in wings:
                flap = math.sin(f * 2.6 + ph) * 1.1 * up; w.rotation_euler = (0, k * mix(.1, .15 - flap, up), k * mix(1.45, 0, up)); w.keyframe_insert('rotation_euler', frame=f)
        J.step(o); [J.step(w) for w, k in wings]


def on_back(p, n, R):
    """n places to stand along the carcass's back and neck: (x, y, z, facing)."""
    H = p.heads(); out = []
    for k in ('Body', 'Body', 'Neck1', 'Neck2', 'Body', 'Neck1', 'Neck3') * 2:
        v = H[k] + Vector((R.uniform(-.25, .25), R.uniform(-.15, .15), 0)); out.append((v.x, v.y, v.z + (.42 if k == 'Body' else .14), R.uniform(0, 360)))
    return out[:n]


def knife():
    """A short fixed blade with a black grip."""
    g = C2.cyl('grip', .014, .11, mat('gripblack', (.02, .02, .02), .5), seg=10); b = box('blade', (.004, .028, .12), (0, 0, .115), mat('steel', (.6, .6, .62), .25, 1.0), .002); b.parent = g; return g


# ---------- sets ----------
def clearing(S, seed=73):
    """The clearing in the forest where it dropped its kill. Prints lead out the far side."""
    path = lambda x, y: abs(x - .55) < .9 and y > 5
    K, h, U = C.thicket(S, seed, lambda x, y: math.hypot(x - .2, y - 4.2) < 4.6 or path(x, y), [(-6.0, 1.8, .95, 40), (6.6, 2.6, .9, 200), (-5.6, 8.6, 1.0, 120), (6.2, 9.0, .95, 15), (-2.6, 13.0, .9, 80), (3.6, 13.6, 1.0, 300), (-4.6, -3.4, .85, 190), (4.8, -3.8, .9, 60)], wet=True, ferns=80)
    C.daylight(low=(.30, .33, .34), high=(.15, .17, .19), strength=.95, key=380); lamp('SUN', (2, -3, 8), (1, .95, .86), 2.2, .05, to=(0, 4, 0))
    return K, h


def cam_keys(c, keys, mm=None):
    """keys: (picture, at, looking at). Eased between keys, a new position every second picture (the film is stop motion)."""
    c.rotation_mode = 'QUATERNION'; keys = sorted(keys, key=lambda k: k[0]); last = keys[-1][0]
    for f in list(range(1, last + 1, 2)) + [last]:
        i = max(j for j in range(len(keys)) if keys[j][0] <= f); a = keys[i]; b = keys[min(i + 1, len(keys) - 1)]; k = smooth(a[0], b[0], f) if b[0] > a[0] else 0
        loc, to = Vector(a[1]).lerp(Vector(b[1]), k), Vector(a[2]).lerp(Vector(b[2]), k); c.location = loc; c.rotation_quaternion = (to - loc).to_track_quat('-Z', 'Y'); c.data.dof.focus_distance = (to - loc).length
        c.keyframe_insert('location', frame=f); c.keyframe_insert('rotation_quaternion', frame=f); c.data.keyframe_insert('dof.focus_distance', frame=f)


# ---------- shots ----------
def stand(S):
    """Two days later, a grey morning. He steps out of the hut, slow, still weak."""
    K, h = C2.hutset(S, False); M = C.Man(); go = 16; start = (.34, -.05)
    M.act(S, lambda f: M.stand(start, 0, h(*start), lean=6).blend(walking(M, h, max(0, f - go), start, 186, .62), smooth(go - 4, go + 8, f)))
    C2.stove(h, ash=True); c = J.lens((2.3, -5.8, 1.5), (.3, -.4, 1.0), 30, 3.2); cam_keys(c, [(1, (2.3, -5.8, 1.5), (.3, -.2, 1.05)), (S.n, (2.2, -5.6, 1.48), (.35, -1.3, 1.0))]); J.step(c); C.draw(S, 1.1)


def river(S):
    """Back at the river by day. He stops at the edge and looks across, where it happened."""
    K, h, U = C.water_side(S); C.daylight(strength=.9, key=420); M = C.Man(); stop = S.n - 22
    M.act(S, lambda f: walk_then_stop(M, h, f, (-1.55, -.75), -58, stop, .8, 6))
    c = J.lens((-2.5, -2.9, 1.55), (1.0, 4.6, .9), 30, 3.2); cam_keys(c, [(1, (-2.5, -2.9, 1.55), (.2, 3.0, .9)), (S.n, (-2.3, -2.7, 1.5), (1.0, 4.6, .9))]); J.step(c); C.draw(S, 1.1)


def drag_(S):
    """On the far bank: two furrows in the mud where its wings dragged, and the rex's prints between them, up into the trees."""
    K, h, U = C.water_side(S); C.daylight(strength=.9, key=420); drag(h, (1.55, 4.3), (.9, 7.3)); prints(h, [(1.3 + (.32 if i % 2 else -.32), 4.6 + 1.85 * i) for i in range(2)], water=True)
    c = J.lens((1.75, 3.2, .45), (1.0, 7.4, .2), 24, 2.8); cam_keys(c, [(1, (1.75, 3.2, .45), (1.2, 6.0, .1)), (S.n, (1.6, 3.7, .55), (.95, 7.6, .3))]); J.step(c); C.draw(S, 1.1)


def follow(S):
    """He follows the furrows into the trees, away from us."""
    clear = lambda x, y: abs(x - .15 * math.sin(y * .4)) < 1.0
    K, h, U = C.thicket(S, 61, clear, [(-2.7, 1.5, .8, 30), (3.3, 3.2, .9, 210), (-2.2, 6.5, 1.0, 120), (3.7, 8.8, .85, 15), (-3.0, 11.5, .95, 80), (3.5, 14, 1.0, 300)], wet=True, ferns=110, gap=1.6)
    C.daylight(low=(.26, .29, .30), high=(.12, .14, .16), strength=.85, key=360); drag(h, (.1, -.5), (.4, 12), 40)
    M = C.Man(); M.act(S, lambda f: walking(M, h, f + 3, (.0, .2), 2, .85))
    c = J.lens((-.55, -2.4, 1.55), (.1, 6, 1.0), 30, 3.2); cam_keys(c, [(1, (-.55, -2.4, 1.55), (.1, 6, 1.0)), (S.n, (-.45, -1.6, 1.55), (.2, 7, 1.0))]); J.step(c); C.draw(S, 1.1)


def clearing_(S):
    """It is lying in a clearing. He stops at the edge."""
    K, h = clearing(S); B, p = carcass(h); prints(h); M = C.Man(); stop = 20
    M.act(S, lambda f: walk_then_stop(M, h, f, (-.5, -.4), 14, stop, .7))
    c = J.lens((-.35, -3.0, 1.75), (.6, 4.4, .4), 28, 3.5); cam_keys(c, [(1, (-.35, -3.0, 1.75), (.5, 4.2, .45)), (S.n, (-.3, -2.5, 1.7), (.6, 4.4, .4))]); J.step(c); C.draw(S, 1.1)


def kill(S):
    """A rex comes back for its kill. He looks at the trees, one side, then the other."""
    K, h = clearing(S); B, p = carcass(h); prints(h); M = C.Man(); at = (-.5, .55)
    M.act(S, lambda f: M.stand(at, 180 + 8, h(*at), lean=4, look=34 * smooth(10, 34, f) - 68 * smooth(50, 80, f)))
    H = M.stand(at, 188, h(*at)).heads()['Head']; c = J.lens(H + Vector((.35, 1.5, -.05)), H, 40, 2.4); cam_keys(c, [(1, H + Vector((.35, 1.55, -.05)), H + Vector((0, 0, -.04))), (S.n, H + Vector((.30, 1.25, -.04)), H + Vector((0, 0, -.03)))]); J.step(c); C.draw(S, 1.1)


def tracks(S):
    """Its prints lead out the far side, full of rainwater. Old."""
    K, h = clearing(S); B, p = carcass(h); prints(h)
    c = J.lens((.35, 6.5, .95), (.55, 11, 0), 24, 3.0); cam_keys(c, [(1, (.35, 6.5, .95), (.55, 11, 0)), (S.n, (.45, 7.6, .75), (.55, 14, .2))]); J.step(c); C.draw(S, 1.1)


def flock(S):
    """Small birds already picking at it."""
    K, h = clearing(S); B, p = carcass(h); birds(S, on_back(p, 11, random.Random(5)), size=1.7)
    H = p.heads()['Body']; c = J.lens(H + Vector((1.3, 2.0, 1.5)), H + Vector((.3, 0, .4)), 32, 3.2); cam_keys(c, [(1, H + Vector((1.35, 2.05, 1.5)), H + Vector((.35, 0, .4))), (S.n, H + Vector((1.15, 1.8, 1.4)), H + Vector((.25, 0, .4)))]); J.step(c); C.draw(S, 1.1)


def cutting(M, h, p, f, saw=1.0, reach=0.0):
    """Squatting at its flank: knife hand sawing at the flank, the other hand holding the hide, or laying a strip on the leaf."""
    q = M.crouch(CROUCH, 180, h, .38, (26, 18, 10, 6, 4), (.12, -.04)); H = p.heads()['Body']; flank = Vector((CROUCH[0] + .05, CROUCH[1] + .40, h(*CROUCH) + .25))
    s = .05 * math.sin(f * 1.3) * saw; leaf = Vector((CROUCH[0] - .30, CROUCH[1] - .25, h(CROUCH[0] - .30, CROUCH[1] - .25) + .05))
    q.palm = M.hand(q, 'R', flank + q.left * -.12 + q.fwd * -.03 + Z * s, q.fwd * .3 - q.left * .4 - Z * .5, -q.left, 55, 35)
    M.hand(q, 'L', (flank + q.left * .16 + Z * .05).lerp(leaf, reach), q.fwd * .8 - Z * .3, -Z, 25, 10); return q


def cut(S):
    """Knife out. One strip. Then another. The birds feed on at the far end; he is nothing to them."""
    K, h = clearing(S); B, p = carcass(h); birds(S, [b for b in on_back(p, 11, random.Random(5)) if b[0] < BODY.x + .1][:6], size=1.7); M = C.Man()
    a, b = S.f('strip'), S.f('another'); lay = lambda f: max(smooth(a - 10, a - 2, f) * (1 - smooth(a + 2, a + 10, f)), smooth(b - 10, b - 2, f) * (1 - smooth(b + 2, b + 10, f)))
    fn = lambda f: cutting(M, h, p, f, 1 - lay(f), lay(f)); M.act(S, fn); kn = knife(); P.attach(kn, M.rig, 'HandR', Matrix.Translation(fn(1).palm) @ Matrix.Rotation(math.pi / 2, 4, 'X'), fn(1))
    lf = ball('leaf', 1, mat('bigleaf', (.05, .09, .03), .5), sub=2, squash=(.22, .14, .005)); lf.location = (CROUCH[0] - .30, CROUCH[1] - .25, h(CROUCH[0] - .30, CROUCH[1] - .25) + .01)
    for i, w in enumerate((a, b)):
        st = box('strip', (.05, .18, .015), (CROUCH[0] - .32 + .06 * i, CROUCH[1] - .25, lf.location.z + .012 + .01 * i), mat('meat', (.20, .06, .05), .55), .006); J.curve(st, 'hide_render', 0, [1, w], [1, 0]); J.step(st)
    if S.job.get('top'): J.lens((.3, 4.0, 9), (.3, 4.01, 0), 30); C.draw(S, 1.1); return
    c = J.lens((3.25, 3.55, 1.2), (1.95, 4.2, .4), 32, 2.8); cam_keys(c, [(1, (3.25, 3.5, 1.2), (1.95, 4.2, .4)), (S.n, (3.1, 3.6, 1.15), (1.9, 4.2, .38))]); J.step(c); C.draw(S, 1.1)


def lift(S):
    """Every bird lifts off at once. Not from him. His head comes up."""
    K, h = clearing(S); B, p = carcass(h); go = S.f('lifted'); birds(S, on_back(p, 11, random.Random(5)), go, Vector((-.2, .3, 1.4)), size=1.7, speed=(2.2, 3.2), spread=(-1, 6))
    M = C.Man(); M.act(S, lambda f: (lambda q: (q.turn('Neck', q.left, -14 * smooth(go + 4, go + 14, f)), q.turn('Head', q.left, -10 * smooth(go + 4, go + 14, f)), q)[-1])(cutting(M, h, p, f, 1 - smooth(go, go + 6, f))))
    c = J.lens((3.9, 2.2, .8), (1.6, 4.4, 1.0), 26, 3.5); cam_keys(c, [(1, (3.9, 2.2, .8), (1.6, 4.4, .9)), (S.n, (3.8, 2.3, .75), (1.6, 4.5, 1.5))]); J.step(c); C.draw(S, 1.1)


def me(S):
    """They weren't scared of me. Beyond the carcass, between the trunks, its head comes out of the shade."""
    K, h = clearing(S); B, p = carcass(h); prints(h); M = C.Man()
    M.act(S, lambda f: (lambda q: (q.turn('Neck', q.left, -16), q.turn('Head', q.left, -12), q)[-1])(cutting(M, h, p, f, 0)))
    X = C2.Rex(.3); far = Vector((2.7, 15.0, 0)); near = Vector((1.5, 12.2, 0))
    def at(v, neck, head, jaw):
        r = X.base(0, 2, neck, head, jaw, 0); d = Vector((v.x - r.root.x, v.y - r.root.y, 0)); r.root += d; r.root.z += h(v.x, v.y) - .05; return r
    A, Bp = at(far, 10, 6, 1), at(near, 14, 8, 3); X.act(S, lambda f: X.stepped(A, Bp, smooth(4, S.n - 6, f), h))
    for o in list(bpy.data.objects):  # nothing between the lens and it but him
        if o.type == 'MESH' and o.name.startswith(('fern', 'leaf', 'sprig', 'tuft')) and 1.5 < o.location.y < 12 and abs(o.location.x - 1.5) < 2.5: o.hide_render = True
    c = J.lens((1.6, 2.35, 1.25), (1.9, 11.5, 3.0), 30, 2.4); cam_keys(c, [(1, (1.6, 2.35, 1.2), (1.95, 4.3, .35)), (14, (1.6, 2.35, 1.2), (1.95, 4.3, .4)), (S.n, (1.65, 2.55, 1.3), (1.5, 12.2, 2.3))]); J.step(c); C.draw(S, 1.1)
