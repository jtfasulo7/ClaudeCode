"""Cretaceous, part 4: the rescue, and home. Same sets, cast and look as parts 1-3. S as there.
Why each one does what it does:
- the rex: it came back for its kill and found him at it; its head is down over him when the film opens;
- it rears at the portal (a sudden light and a blast of air right in front of it), roars, and then goes for what came out of it;
- it is shot many times and keeps coming one stride; it falls on its side, away from him (it was turning towards the shooters);
- the team: they know when he is (the lab logs every jump) and where (his device's last signal). They come armed because they know the date;
- the bird: when the flock went, one small one dived into the only dark place near it, his open pack."""
import bpy, math, random
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from kit import *
import puppet as P, jungle as J, cretaceous as C, cretaceous2 as C2, cretaceous3 as C3
from cretaceous import Z, yaw, smooth
from cretaceous3 import cam_keys, clearing, carcass, prints, cutting, CROUCH, BODY

FPS = 24
PORTAL = Vector((2.05, 1.05, 1.22)); PR = 1.12      # the way home opens behind him, a few steps south
BLUE = (.72, .92, 1)                                # the machine's own light, as in part 1
REX_TURN = 4                                        # facing him (south), a little to the west
MOUTH0 = Vector((1.95, 5.25))                       # where its open mouth is when we open: over his head
TEAM = [  # model, colour value, where they stop to fire, pictures after the first one is through
    ('marcus', .62, (2.85, 2.55), 0), ('woman', .55, (1.15, 2.35), 10), ('marcus', .42, (3.75, 2.15), 18), ('woman', .72, (.35, 2.05), 26), ('marcus', .78, (4.45, 1.75), 34)]
MAN_UP = (1.95, 3.95)


# ---------- the film's clock ----------
def G(S, f): return f - S.f('it')                      # picture f of this shot, as a picture of the whole film
def W(S, word, nth=0): return S.f(word, nth) - S.f('it')  # when a word starts, as a picture of the whole film


# ---------- the portal ----------
def portal(S, open_at, at=PORTAL, r=PR, shut=None):
    """A disc of the machine's blue light, torn open in the air: rim, churning core, and the light it throws north."""
    root = bpy.data.objects.new('portal', None); bpy.context.collection.objects.link(root); root.location = at; root.rotation_euler = (math.pi / 2, 0, 0)
    m = bpy.data.materials.new('pcore'); m.use_nodes = True; q = Nodes(m); q.N.clear(); o = q('ShaderNodeOutputMaterial')
    n = q('ShaderNodeTexNoise', {'Vector': q('ShaderNodeTexCoord').outputs['Object'], 'Scale': 2.4, 'Detail': 6, 'Distortion': 1.2}, noise_dimensions='4D'); w = n.inputs['W']
    k = q.span(n.outputs[0], .30, .72, .25, 1.9); e = q('ShaderNodeEmission', {0: (.70, .90, 1, 1), 1: q.calc('MULTIPLY', k, 2.6)}); q.L.new(e.outputs[0], o.inputs[0])
    for f in range(1, S.n + 1, 2): w.default_value = f * .045; w.keyframe_insert('default_value', frame=f)
    J.step(m.node_tree); lathe('pcore', [(0, 0), (r * .985, 0)], m, parent=root)
    rim = light_mat('prim', (.88, .98, 1), 28); prof = [(r + .035 * math.cos(a), .035 * math.sin(a)) for a in [i / 10 * math.tau for i in range(11)]]; lathe('prim', prof, rim, seg=72, parent=root)
    for i, (rr, pw) in enumerate(((.78, 10), (.55, 8), (.3, 12))):  # rings churning inside it
        ring = lathe('pring', [(r * rr + .012 * math.cos(a), .004 + .012 * math.sin(a)) for a in [j / 8 * math.tau for j in range(9)]], light_mat(f'pring{i}', (.85, .97, 1), pw), seg=48, parent=root); ring.rotation_mode = 'XYZ'
        fr = list(range(1, S.n + 1, 2)); J.curve(ring, 'rotation_euler', 2, fr, [f * (.05 + .03 * i) * (-1) ** i for f in fr]); J.curve(ring, 'rotation_euler', 0, fr, [.12 * math.sin(f / 9 + i) for f in fr])
    fr = list(range(1, S.n + 1, 2)); U = random.Random(4)
    def size(f):
        if f < open_at: return .001
        u = (f - open_at) / 10; s = smooth(0, 1, u) * (1 + .10 * math.sin(min(u, 2.5) * 5) * (1 - smooth(1, 2.5, u))) * (1 + .012 * U.uniform(-1, 1))
        if shut is not None and f > shut: s *= 1 - smooth(shut, shut + 8, f)
        return max(.001, s)
    sz = [size(f) for f in fr]
    for j in range(3): J.curve(root, 'scale', j, fr, sz)
    J.step(root); [J.step(c) for c in root.children]
    for kind, off, en, sp in (('AREA', Vector((0, .15, 0)), 900, 2.2), ('POINT', Vector((0, .6, .2)), 220, .5), ('AREA', Vector((0, -.15, 0)), 500, 2.2)):
        l = lamp(kind, at + off, BLUE, 0, sp, to=at + off * 10); J.curve(l.data, 'energy', 0, fr, [en * min(1, s) * U.uniform(.85, 1.05) for s in sz]); J.step(l.data)
    return root


def gust(S, h, at, t0, n=70, seed=6):
    """The air the portal pushes out: leaf litter and grit lifted off the ground and thrown north."""
    R = random.Random(seed); lm = mat('litter', (.05, .045, .028), .8); fr = list(range(1, S.n + 1, 2))
    for i in range(n):
        a = R.uniform(-1.4, 1.4); d = R.uniform(.3, 2.4); x, y = at.x + math.sin(a) * d * 1.4, at.y + .3 + abs(math.cos(a)) * d; z0 = h(x, y) + .005
        o = box('bit', (R.uniform(.02, .05), R.uniform(.03, .07), .002), (x, y, z0), lm, 0); o.rotation_mode = 'XYZ'; v = Vector((math.sin(a) * R.uniform(.8, 2.2), R.uniform(2.5, 5.5), R.uniform(.6, 2.2))); go = t0 + R.uniform(0, 8)
        def at_(f, j):
            t = max(0, f - go) / FPS; s = 1 - math.exp(-1.6 * t); p = (x + v.x * s, y + v.y * s, z0 + v.z * s * .7 - .9 * t * t + 1.2 * t * smooth(0, .1, t))
            return max(p[2], h(p[0], p[1]) + .005) if j == 2 else p[j]
        for j in range(3): J.curve(o, 'location', j, fr, [at_(f, j) for f in fr])
        for j in range(3): J.curve(o, 'rotation_euler', j, fr, [R.uniform(0, 6) + max(0, f - go) * R.uniform(.1, .5) for f in fr])
        J.step(o)


# ---------- the rex ----------
def rex_place(X, h, mouth_xy, turn=REX_TURN, hips=6, neck=0, head=4, jaw=12, tail=0):
    r = X.base(turn, hips, neck, head, jaw, 0, tail); d = Vector((*mouth_xy, 0)) - X.mouth(r); d.z = 0; r.root += d; r.root.z += h(r.root.x, r.root.y) - .05; return r


def lowest(X, pose, h):
    """How far the posed model reaches below the mud (minus = into it)."""
    X.rig.animation_data_clear(); P.play(X.rig, [pose], [1]); sc = bpy.context.scene; sc.frame_set(1); dg = bpy.context.evaluated_depsgraph_get(); e = X.me.evaluated_get(dg); me = e.to_mesh()
    v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); M = np.array(e.matrix_world); w = v @ M[:3, :3].T + M[:3, 3]; e.to_mesh_clear()
    i = np.argsort(w[:, 2])[:300]; X.rig.animation_data_clear(); return min(z - h(x, y) for x, y, z in w[i])


class Beat:
    """The rex's whole part, as a function of the film's picture number, so every shot agrees."""
    def __init__(s, S, X, h):
        s.X, s.h = X, h; s.open = W(S, 'open') + 2; s.fire = W(S, 'gunfire') + 3; s.step = (W(S, 'kept') - 4, W(S, 'coming') + 14); s.fall = (W(S, 'down') - 10, W(S, 'shook') - 2); R = random.Random(11)
        s.A = rex_place(X, h, MOUTH0, neck=18, head=16, jaw=10)       # head down over him
        s.B = rex_place(X, h, MOUTH0 + Vector((0, 1.3)), neck=-26, head=-10, jaw=34)  # reared up at the light, roaring
        s.Bq = rex_place(X, h, MOUTH0 + Vector((0, 1.0)), neck=-14, head=-2, jaw=14)  # facing what came through
        s.C = s.Bq.copy(); fwd = yaw(REX_TURN) @ Vector((0, -1, 0)); s.C.root += fwd * 1.15; s.C.root.z = h(s.C.root.x, s.C.root.y) - .05 + (s.Bq.root.z - h(s.Bq.root.x, s.Bq.root.y) + .05)
        s.hits = sorted({s.fire + R.randrange(0, s.fall[0] - s.fire) for _ in range(60)}); s.side = yaw(REX_TURN) @ Vector((1, 0, 0)); s.fwd = fwd; s._fix = {}

    def fallen(s, u):
        """u 0-1 through the fall: knees go first, then it tips onto its left side, away from him, faster and faster."""
        c = s.C.copy(); kn = smooth(0, .35, u)
        c.turn('Neck', c.ax, -12 * kn + 30 * smooth(.6, 1, u)); c.turn('Head', c.ax, 10 * smooth(.5, 1, u)); c.turn('Jaw', c.ax, -6 * smooth(.6, 1, u))
        a = 88 * smooth(.15, 1, u) ** 1.7; o = Vector((c.root.x, c.root.y, s.h(c.root.x, c.root.y))) + s.side * .9; q = Quaternion(-s.fwd, math.radians(a))
        if (q @ Z).dot(s.side) < 0: q = Quaternion(s.fwd, math.radians(a))
        c.root = o + q @ (c.root - o)
        for k in c.R: c.R[k] = q @ c.R[k]
        c.root.z -= .9 * kn * (1 - smooth(.4, 1, u)); return c

    def at_fall(s, u):
        u = round(u, 2)
        if u not in s._fix: c = s.fallen(u); s._fix[u] = c, lowest(s.X, c, s.h)
        c, low = s._fix[u]; c = c.copy(); c.root.z -= low + (.04 if u > .97 else -.02); return c

    def __call__(s, g):
        X, h = s.X, s.h
        if g < s.open: r = s.A.copy(); r.turn('Chest', r.ax, 1.2 * math.sin(g / 11)); r.turn('Jaw', r.ax, 2 * math.sin(g / 7)); r.turn('Neck', r.ax, 3 * smooth(-30, s.open, g)); return r  # breathing, and coming closer
        if g < s.fire: r = s.A.blend(s.B, smooth(s.open, s.open + 7, g)).blend(s.Bq, smooth(s.open + 38, s.fire, g)); return r
        if g < s.fall[0]:
            r = X.stepped(s.Bq, s.C, smooth(*s.step, g), h, .6) if g > s.step[0] else s.Bq.copy()
            for t in s.hits:
                if 0 <= g - t < 3: k = 1 - (g - t) / 3; r.turn('Chest', r.ax, -3.5 * k); r.turn('Neck', Z, (2.5 if t % 2 else -2.5) * k); r.turn('Head', r.ax, -3 * k)
            r.turn('Jaw', r.ax, 10 + 6 * math.sin(g / 5)); return r
        return s.at_fall(smooth(s.fall[0], s.fall[1], g) if g < s.fall[1] else 1.0)


# ---------- the team ----------
def rifle(m):
    """A short carbine: stock, body, magazine, grip, barrel. Built along +y, the grip at the origin."""
    g = bpy.data.objects.new('rifle', None); bpy.context.collection.objects.link(g)
    for nm, sz, at in (('stock', (.045, .24, .075), (0, -.21, .045)), ('body', (.05, .34, .07), (0, .08, .05)), ('mag', (.03, .055, .15), (0, .10, -.05)), ('grip', (.032, .045, .10), (0, -.005, -.025)), ('rail', (.02, .22, .02), (0, .10, .095))):
        box(nm, sz, at, m, .006).parent = g
    b = C2.cyl('barrel', .011, .30, m, seg=12); b.parent = g; b.rotation_euler = (math.pi / 2, 0, 0); b.location = (0, .39, .055); return g


def aim_pose(M, at, turn, h, pitch=12, lower=0.0):
    """Standing, rifle at the shoulder, pointed `pitch` degrees up. lower 0-1 brings it down to point at the ground."""
    p = M.stand(at, turn, h(*at), ((.24, .02, .86), (.24, .02, .86)), 4, 0); d = (yaw(turn - 35 * lower) @ Quaternion(Vector((1, 0, 0)), math.radians(-mix(pitch, -45, lower))) @ Vector((0, -1, 0))).normalized()
    sh = p.O - p.left * .13 + Z * (p.g + mix(1.36, 1.12, lower)) + p.fwd * mix(.20, .12, lower); right = sh + d * .06; left = right + d * .36 + p.left * .03 - Z * .02
    p.palmR = M.hand(p, 'R', right, -Z * .8 - p.left * .5, -p.left, 62, 40, right - p.left * .30 - p.fwd * .25 - Z * .35)
    p.palmL = M.hand(p, 'L', left, -p.left * .9 + p.fwd * .2, Z, 50, 20, left + p.left * .35 - p.fwd * .2 - Z * .45); p.aim_d = d
    for k, a in (('Neck', -.2 * pitch * (1 - lower)), ('Head', -.25 * pitch * (1 - lower) + 10 * lower)): p.turn(k, p.left, a)
    return p


def walked(M, h, a, b, turn, k, pose):
    """From standing at a to standing at b by k (0-1): the body glides, each foot lifts and plants in turn."""
    a, b = Vector((*a, 0)), Vector((*b, 0)); n = max(2, round((b - a).length / .55)); spots = [a.lerp(b, j / n) for j in range(n + 1)]
    pos = a.lerp(b, smooth(0, 1, k * (n + 1) / n) if n else 1); p = pose((pos.x, pos.y)); rest = pose((0, 0)).heads()
    for c, first in (('L', 1), ('R', 2)):
        off = rest['Foot' + c] - Vector((0, 0, h(0, 0))); src = spots[0]; dst = spots[0]; u = 1.0
        for w in range(first, n + 2, 2):
            lo, hi = (w - 1) / (n + 1), w / (n + 1)
            if k < lo: break
            src, dst, u = (dst, spots[min(w, n)], smooth(lo, hi, k))
        t = src.lerp(dst, u) + off; t.z = h(t.x, t.y) + off.z + .10 * math.sin(math.pi * u); p.reach('Thigh' + c, 'Shin' + c, 'Foot' + c, t, t + p.fwd * 1.2 + Z * .7)
    return p


class Squad:
    """The five of them: out of the portal one after another, a few steps, rifles up, firing in bursts until it falls; then rifles down."""
    def __init__(s, S, h, first, guns=True, down_at=None, only=None):
        s.men = []; gm = mat('gunmetal', (.028, .029, .031), .62); s.first = first; stop = W(S, 'lowered') - 2 if down_at is None else down_at; face = W(S, 'three') - 16
        for i, (model, dk, spot, lag) in enumerate(TEAM):
            if only is not None and i not in only: continue
            M = C.Man(False, .3, 0, dk, model); go = first + lag; start = (PORTAL.x + (spot[0] - PORTAL.x) * .35, PORTAL.y - .05); turn = 180 + math.degrees(math.atan2(-(spot[0] - 2.0) * .15, 1))
            low = (lambda g, stop=stop, i=i: smooth(stop + 4 * i, stop + 4 * i + 14, g) if stop is not None else 0)
            def fn(f, M=M, go=go, start=start, spot=spot, turn=turn, low=low, i=i):
                g = G(S, f); k = smooth(go, go + 34, g); tn = mix(mix(turn, 213, smooth(face, face + 14, g)), 307, smooth(W(S, 'looked') - 40, W(S, 'looked') - 20, g)) if i == 0 else turn; ps = lambda at: aim_pose(M, at, tn, h, 12, low(g))
                return walked(M, h, start, spot, turn, k, ps) if k < 1 else ps(spot)
            M.act(S, fn); p0 = aim_pose(M, spot, turn, h, 12); B = Matrix((p0.aim_d.cross(Z).normalized(), p0.aim_d, p0.aim_d.cross(p0.aim_d.cross(Z)).normalized() * -1)).transposed().to_4x4()
            g = rifle(gm); P.attach(g, M.rig, 'HandR', Matrix.Translation(p0.palmR + Z * .015) @ B, p0); s.men.append((M, go, g))
            # it can only be seen once it is out of the portal: keep it hidden behind the disc until then
            hide = lambda f, go=go: G(S, f) < go - 2
            for o in [M.me, *g.children]: fr = list(range(1, S.n + 1, 2)); J.curve(o, 'hide_render', 0, fr, [hide(f) for f in fr]); J.step(o)
            if guns: s.bursts(S, g, go + 8 + i * 3, i)

    def bursts(s, S, g, start, i):
        """Bursts of three, a muzzle flash on every other picture, until the rex is down."""
        R = random.Random(30 + i); fl = light_mat('flash', (1, .78, .45), 60); fr = list(range(1, S.n + 1, 2)); on = set(); t = start; end = s.end
        while t < end: n = R.choice((2, 3, 3, 4)); on |= {t + 4 * j for j in range(n)}; t += 4 * n + R.choice((6, 8, 10, 14))
        star = ball('flash', 1, fl, (0, .56, .055), g, 1, (.045, .13, .045)); cross = ball('flash2', 1, fl, (0, .55, .055), g, 1, (.11, .03, .11)); l = lamp('POINT', (0, 0, 0), (1, .8, .55), 0, .04); l.parent = g; l.location = (0, .6, .06)
        vis = lambda f: any(0 <= G(S, f) - t < 2 for t in on)
        for o in (star, cross): J.curve(o, 'hide_render', 0, fr, [not vis(f) for f in fr]); J.step(o)
        J.curve(l.data, 'energy', 0, fr, [180 * vis(f) for f in fr]); J.step(l.data)


def set_(S):
    """The clearing as part 3 left it: the carcass, its prints, him crouched at the flank."""
    K, h = clearing(S); B, p = carcass(h); prints(h); S.body = p; return K, h


def him_cutting(S, h, look=1.0, rise=None, turn_to=None):
    """Where part 3 left him: squatting at its flank, knife in hand, head up at the rex. rise: (start, end) film pictures to stand and turn round."""
    M = C.Man(); body = S.body
    def fn(f):
        g = G(S, f); q = cutting(M, h, body, f, 0); q.turn('Neck', q.left, -16 * look); q.turn('Head', q.left, -12 * look)
        if rise and g > rise[0]:
            k = smooth(*rise, g); st = M.stand(MAN_UP, mix(180, turn_to or 180, smooth(rise[0] + 10, rise[1] + 6, g)), h(*MAN_UP), ((.25, .08, .9), (.22, .10, .95)), 6, 0); q = q.blend(st, k)
        return q
    M.act(S, fn); kn = C3.knife(); p1 = fn(1); P.attach(kn, M.rig, 'HandR', Matrix.Translation(p1.palm) @ Matrix.Rotation(math.pi / 2, 4, 'X'), p1); return M


def cam(keys, hits=(), k=.01, mm=24, fstop=3.2):
    """cam_keys, plus a jolt for three pictures after each hit (picture numbers of the shot)."""
    c = J.lens(keys[0][1], keys[0][2], mm, fstop); c.rotation_mode = 'QUATERNION'; keys = sorted(keys, key=lambda q: q[0]); last = keys[-1][0]; R = random.Random(9)
    for f in list(range(1, last + 1, 2)) + [last]:
        i = max(j for j in range(len(keys)) if keys[j][0] <= f); a = keys[i]; b = keys[min(i + 1, len(keys) - 1)]; u = smooth(a[0], b[0], f) if b[0] > a[0] else 0
        loc, to = Vector(a[1]).lerp(Vector(b[1]), u), Vector(a[2]).lerp(Vector(b[2]), u)
        j = sum({0: -1, 2: .7, 4: -.35}.get((f - f0) // 2 * 2, 0) * k for f0 in hits if f >= f0); loc = loc + Vector((R.uniform(-.4, .4) * j, R.uniform(-.4, .4) * j, j))
        c.location = loc; c.rotation_quaternion = (to - loc).to_track_quat('-Z', 'Y'); c.data.dof.focus_distance = (to - loc).length
        c.keyframe_insert('location', frame=f); c.keyframe_insert('rotation_quaternion', frame=f); c.data.keyframe_insert('dof.focus_distance', frame=f)
    J.step(c); J.step(c.data); return c


def hide_near(cam, r=3.0, keep=()):
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o.name.startswith(('fern', 'leaf', 'sprig', 'tuft')) and (o.location - Vector(cam)).length < r: o.hide_render = True


# ---------- shots ----------
def close(S):
    """First picture: its head is right over him, jaws parted, breathing. He can't move."""
    K, h = set_(S); X = C2.Rex(.3); bt = Beat(S, X, h); X.act(S, lambda f: bt(G(S, f))); M = him_cutting(S, h)
    H = bt.A.heads()['Head']; man = Vector((CROUCH[0], CROUCH[1], h(*CROUCH) + .8)); cam = man + Vector((.75, -1.15, -.35)); hide_near(cam, 2.0)
    cam_keys(J.lens(cam, H, 24, 3.2), [(1, cam, H.lerp(man, .25)), (S.n, cam + Vector((-.05, .12, -.02)), H.lerp(man, .3))]); C.draw(S, 1.1)


def open_(S):
    """The air behind him tears open: a disc of blue light, a blast of air. It rears and roars."""
    K, h = set_(S); X = C2.Rex(.3); bt = Beat(S, X, h); X.act(S, lambda f: bt(G(S, f))); M = him_cutting(S, h, 1.0)
    o = S.f('open') - 2; portal(S, o); gust(S, h, PORTAL, S.f('wind') - 4)
    cam = Vector((-1.0, -1.7, 1.4)); to = Vector((2.7, 5.0, 2.3)); hide_near(cam, 3.5)
    globals()['cam']([(1, cam, to), (S.n, cam + Vector((-.3, .1, 0)), to + Vector((0, .2, .2)))], [o + 2], .012, 22, 5); C.draw(S, 1.1)


def light(S):
    """Out of the light, one after another: people, rifles up. The first shots."""
    K, h = set_(S); X = C2.Rex(.3); bt = Beat(S, X, h); X.act(S, lambda f: bt(G(S, f))); M = him_cutting(S, h, .6)
    portal(S, -100); first = W(S, 'then', 1) - 2; Squad.end = bt.fall[0]; Squad(S, h, first)
    cam = Vector((2.6, 6.6, .95)); to = Vector((2.05, 1.2, 1.35)); hide_near(cam, 3)
    cam_keys(J.lens(cam, to, 26, 4), [(1, cam, to), (S.n, cam + Vector((.1, -.3, 0)), to)]); C.draw(S, 1.1)


def fire(S):
    """Wide: five of them in a line, firing. It takes hit after hit, and comes on a stride."""
    K, h = set_(S); X = C2.Rex(.3); bt = Beat(S, X, h); X.act(S, lambda f: bt(G(S, f))); M = him_cutting(S, h, .4)
    portal(S, -100); Squad.end = bt.fall[0]; Squad(S, h, W(S, 'then', 1) - 2)
    cam = Vector((-3.4, .3, 1.5)); to = Vector((2.4, 4.8, 2.5)); hide_near(cam, 3)
    globals()['cam']([(1, cam, to), (S.n, cam + Vector((.5, .3, 0)), to)], [W(S, 'kept') + 2 - G(S, 0), W(S, 'coming') + 8 - G(S, 0)], .006, 22, 6); C.draw(S, 1.1)


def down(S):
    """It goes down on its side, away from him, and the ground jumps under his knees."""
    K, h = set_(S); X = C2.Rex(.3); bt = Beat(S, X, h); X.act(S, lambda f: bt(G(S, f))); M = him_cutting(S, h, .5)
    portal(S, -100); Squad.end = bt.fall[0]; Squad(S, h, W(S, 'then', 1) - 2)
    cam = Vector((-1.9, 2.0, 1.75)); to = Vector((3.0, 7.6, 1.6)); hide_near(cam, 2.5)
    globals()['cam']([(1, cam, to), (S.n, cam + Vector((0, .1, 0)), to + Vector((0, 0, -.4)))], [bt.fall[1] - G(S, 0)], .03, 22, 5); C.draw(S, 1.1)


# ---------- after: Marcus, the way home ----------
FACE_MARCUS = 33   # standing, he turns round to face Marcus


def after(S, rex=True, squad=True):
    """The clearing once it is over: the rex on its side, the team with rifles down, the portal still open."""
    K, h = set_(S); X = None
    if rex: X = C2.Rex(.3); bt = Beat(S, X, h); end = bt.at_fall(1.0); X.act(S, lambda f: end); Squad.end = bt.fall[0]
    else: Squad.end = W(S, 'down')
    portal(S, -100)
    if squad: Squad(S, h, W(S, 'then', 1) - 2, guns=False)
    return K, h


def him_up(S, h, fn=None):
    """On his feet, facing Marcus. fn(pose, film picture) adds what he does."""
    M = C.Man()
    def pose(f):
        p = M.stand(MAN_UP, FACE_MARCUS, h(*MAN_UP), ((.25, .06, .88), (.24, .06, .88)), 3, 0); return fn(p, G(S, f)) if fn else p
    M.act(S, pose); return M


def marcus(S):
    """The first one through lowers his rifle. Marcus, lit from behind by the portal."""
    K, h = after(S); M = him_cutting(S, h, .5); mx = Vector((*TEAM[0][2], h(*TEAM[0][2]) + 1.62))
    c = mx + Vector((-.35, 1.9, -.15)); hide_near(c, 1.6); globals()['cam']([(1, c, mx), (S.n, c + Vector((.05, -.25, 0)), mx)], (), 0, 40, 2.8)
    lamp('SPOT', mx + Vector((-.8, 1.8, .6)), (.86, .93, 1), 22, .05, to=mx, spot_size=.6); C.draw(S, .95)


def sorry(S):
    """He gets up off his knees and turns round. Marcus, three days late, sorry about the decimal."""
    K, h = after(S); r0 = S.f('three') - S.f('it') - 10; M = him_cutting(S, h, .3, (r0, r0 + 26), FACE_MARCUS)
    c = Vector((-.9, 3.6, 1.55)); to = Vector((2.45, 3.2, 1.45)); hide_near(c, 1.8); globals()['cam']([(1, c, to), (S.n, c + Vector((.3, -.05, 0)), to)], (), 0, 30, 3.2); C.draw(S, 1.1)


def over(S):
    """From high up: it is lying on its side, the five of them round it, him and Marcus face to face, the portal still burning."""
    K, h = after(S); him_up(S, h)
    c = Vector((-2.4, -2.2, 4.3)); to = Vector((2.4, 4.6, .8)); globals()['cam']([(1, c, to), (S.n, c + Vector((.5, .6, -.35)), to)], (), 0, 22, 6); C.draw(S, 1.1)


def wrist(S):
    """He lifts his wrist: the dead box that crossed sixty-six million years and called them, once."""
    K, h = after(S, rex=False, squad=False)
    def lift(p, g):
        H = p.O + p.fwd * .34 + p.left * .05 + Z * (p.g + 1.20 + .004 * math.sin(g * .7)); C.Man.hand(Mn, p, 'L', H, -p.left * .95 + p.fwd * .1 + Z * .12, -Z * .5 - p.fwd, 22, 14); p.turn('Neck', p.left, 22); p.turn('Head', p.left, 18); return p
    Mn = C.Man(True, 1.0, 1); Mn.act(S, lambda f: lift(Mn.stand(MAN_UP, FACE_MARCUS, h(*MAN_UP), ((.25, .06, .88), (.24, .06, .88)), 3, 0), G(S, f))); Mn.lamp.energy = 0; dead(Mn)
    bpy.context.scene.frame_set(1); bpy.context.view_layer.update(); Wm = Mn.box.matrix_world; w, n = Wm.translation.copy(), (Wm.to_3x3() @ Z).normalized()
    c = w + n * .36 + Vector((.10, -.10, .05)); globals()['cam']([(1, c, w + Vector((0, 0, .035))), (S.n, c - n * .06, w + Vector((0, 0, .03)))], (), 0, 36, 7); lamp('POINT', w + Vector((.3, -.6, .5)), (.8, .9, 1), 5, .15); C.draw(S, 1.1)


AT_DOOR = (2.05, 1.95)


def looked(S):
    """At the portal he looks back, once, over his shoulder at the clearing."""
    K, h = after(S, rex=False); M = C.Man(); lk = S.f('back') - 2
    def fn(f):
        k = smooth(lk, lk + 10, f); p = M.stand(AT_DOOR, 0, h(*AT_DOOR), ((.26, .05, .88), (.26, .05, .88)), 2, 62 * k); p.turn('Chest', Z, 24 * k); return p
    M.act(S, fn); H = Vector((*AT_DOOR, h(*AT_DOOR) + 1.62)); c = H + Vector((1.1, 2.4, .05)); hide_near(c, 2)
    globals()['cam']([(1, c, H - Vector((0, .3, .05))), (S.n, c + Vector((-.1, -.25, 0)), H)], (), 0, 34, 2.8); lamp('SPOT', c + Vector((.6, .4, .6)), (.86, .93, 1), 40, .05, to=H, spot_size=.6); C.draw(S, 1.1)


def hut(S):
    """The hut, empty."""
    K, h = C2.hutset(S, False); C2.stove(h, ash=True); c = Vector((2.3, -5.6, 1.45)); to = Vector((.3, -.1, 1.0)); globals()['cam']([(1, c, to), (S.n, c + Vector((-.1, .25, 0)), to)], (), 0, 30, 3.2); C.draw(S, 1.1)


def river(S):
    """The river, flat and grey."""
    K, h, U = C.water_side(S); C.daylight(strength=.9, key=420); c = Vector((-2.4, -2.8, 1.5)); to = Vector((.6, 4.4, .9)); globals()['cam']([(1, c, to), (S.n, c + Vector((.15, .2, 0)), to)], (), 0, 30, 3.2); C.draw(S, 1.1)


def filter(S):
    """The bottle filter, standing by the cold fire."""
    K, h = C2.hutset(S, False); C2.stove(h, ash=True); at = Vector((.62, .78, h(.62, .78) + .125 - .01)); C2.chambered(at, .55)
    c = at + Vector((.06, -.46, .10)); globals()['cam']([(1, c, at + Vector((0, 0, .04))), (S.n, c + Vector((0, .1, -.01)), at + Vector((0, 0, .03)))], (), 0, 50, 5); C.draw(S, 1.1)


def through(S):
    """He walks into the light. It takes everything."""
    K, h = after(S, rex=False); M = C.Man(); go = 6
    M.act(S, lambda f: C3.walking(M, h, max(0, f - go), AT_DOOR, 180, .8) if f > go else M.stand(AT_DOOR, 0, h(*AT_DOOR), ((.26, .05, .88), (.26, .05, .88)), 2, 0))
    c = Vector((2.35, 5.2, 1.55)); to = Vector((2.05, 1.05, 1.25)); hide_near(c, 2); globals()['cam']([(1, c, to), (S.n, c + Vector((0, -.6, 0)), to)], (), 0, 28, 4); C.draw(S, 1.1)
    sc = bpy.context.scene; w = S.n - 16
    for f, e in ((1, 0), (w, 0), (w + 6, 2.5), (w + 10, 7), (S.n, 30)): sc.view_settings.exposure = e; sc.view_settings.keyframe_insert('exposure', frame=f)
    J.step(sc); S.still = True


# ---------- home ----------
PACK = Vector((.95, -1.85, 0))


def blanket(M, p):
    """A grey wool blanket round his shoulders."""
    H = p.heads(); o = lathe('blanket', [(.10, .03), (.19, -.06), (.27, -.30), (.31, -.62), (.32, -.70)], J.stuff('wool', (.10, .095, .085), (.17, .16, .14), .95, .08, .5), seg=40)
    P.attach(o, M.rig, 'Chest', Matrix.Translation(H['Neck'] + Z * .02) @ (p.R['Chest'] @ Quaternion(Vector((1, 0, 0)), math.radians(-90))).to_matrix().to_4x4(), p); return o


def pack_on_floor(turn=-30):
    o = J.prop('pack', (PACK.x, PACK.y, 0), turn, .82, dark=.7, grime=.5); bpy.context.view_layer.update(); bb = [o.matrix_world @ Vector(c) for c in o.bound_box]; o.location.z -= min(v.z for v in bb) - .002
    bpy.context.view_layer.update(); bb = [o.matrix_world @ Vector(c) for c in o.bound_box]; return o, max(v.z for v in bb)


def home(S):
    """Home: the lab. A blanket round him, a bowl of something hot in his hands, the team round him."""
    top = C.lab(S, .8); M = C.Man(False, .8, 1, .62); M.lamp.energy = 0; dead(M); at = (.30, -1.45); bowl = None
    def fn(f):
        p = M.stand(at, 14, 0, ((.24, .02, .86), (.24, .02, .86)), 8, 6 * math.sin(f / 40)); b = p.O + p.fwd * .30 + Z * (1.05 + .004 * math.sin(f / 9))
        for c, k in (('L', 1), ('R', -1)): M.hand(p, c, b + p.left * .085 * k, Z * .7 + p.fwd * .3, -p.left * k, 30, 20, b + p.left * .4 * k - p.fwd * .3 - Z * .3)
        p.bowl = b; p.turn('Neck', p.left, 14); p.turn('Head', p.left, 10); return p
    M.act(S, fn); p1 = fn(1); blanket(M, p1)
    bw = lathe('bowl', [(0, .002), (.045, 0), (.072, .048), (.066, .05), (.044, .012), (0, .012)], mat('bowl', (.30, .27, .22), .8), seg=36); P.attach(bw, M.rig, 'HandL', Matrix.Translation(p1.bowl - Z * .03), p1)
    soup = lathe('soup', [(0, .03), (.06, .03)], mat('soup', (.16, .09, .04), .3), seg=30); P.attach(soup, M.rig, 'HandL', Matrix.Translation(p1.bowl - Z * .03), p1)
    pack_on_floor()
    C.team(S, top, [('marcus', (1.25, -.85), 302, .62, {'lean': 4}), ('woman', (-.65, -.75), 54, .55, {'look': 12}), ('marcus', (2.1, 1.9), 60, .40, {'hands': C.WORK}), ('woman', (-2.0, 1.2), -70, .72, {'hands': C.WORK})])
    power(S.glow, [(1, 1.0)]); c = Vector((.15, -4.6, 1.75)); to = Vector((.3, -1.2, 1.25)); globals()['cam']([(1, c, to), (S.n, c + Vector((0, .45, -.05)), to)], (), 0, 32, 3.2); C.draw(S, .75)


def top_at(x, y):
    """Height of whatever is under (x, y)."""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); hit, loc, *_ = bpy.context.scene.ray_cast(dg, Vector((x, y, 3)), Vector((0, 0, -1))); return loc.z if hit else 0


def dead(M):
    """His device is dead: the red lamp is dark plastic now."""
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name.startswith('lamp') and o.parent == M.rig: dl = bpy.data.materials.get('deadlamp') or mat('deadlamp', (.05, .012, .01), .45); o.data.materials.clear(); o.data.materials.append(dl); [setattr(sl, 'material', dl) for sl in o.material_slots]


def bird2():
    """The small bird, built to be seen close: round body, folded wings that can open, fanned tail, glassy eyes, thin legs."""
    fe, dk, bk, eye = J.stuff('plume', (.075, .062, .048), (.17, .14, .11), .7, .02, .4), mat('plumedk', (.035, .03, .025), .7), mat('beakhorn', (.11, .09, .05), .4), mat('eye', (.004, .004, .004), .05)
    root = bpy.data.objects.new('bird', None); bpy.context.collection.objects.link(root); root.rotation_mode = 'XYZ'
    ball('bbody', 1, fe, (0, 0, .075), root, 3, (.048, .075, .050)); ball('bbreast', 1, mat('breast', (.20, .18, .15), .75), (0, -.040, .068), root, 3, (.038, .036, .040)); ball('bhead', .034, fe, (0, -.078, .118), root, 3)
    bkm = lathe('beak', [(0, 0), (.010, 0), (0, .036)], bk, seg=10, parent=root); bkm.location = (0, -.108, .114); bkm.rotation_euler = (math.pi / 2, 0, 0)
    for k in (1, -1): ball('eye', .0065, eye, (.026 * k, -.094, .126), root, 2)
    t = ball('btail', 1, dk, (0, .095, .072), root, 2, (.030, .060, .008)); t.rotation_euler = (-.25, 0, 0)
    for k in (1, -1):
        l = C2.cyl('bleg', .0035, .05, bk, seg=6); l.parent = root; l.location = (.016 * k, -.005, .025)
        for a in (-.5, 0, .5): toe = box('btoe', (.003, .022, .003), (.016 * k + .01 * math.sin(a), -.012 - .01 * math.cos(a), .002), bk, .001); toe.parent = root; toe.rotation_euler = (0, 0, a)
    wings = []
    for k in (1, -1):
        piv = bpy.data.objects.new('wingp', None); bpy.context.collection.objects.link(piv); piv.parent = root; piv.location = (.040 * k, -.025, .098); piv.rotation_mode = 'XYZ'
        ball('wing', 1, dk, (.006 * k, .052, -.012), piv, 2, (.014, .072, .034)); wings.append((piv, k))
    return root, wings


def bird_in(S, at, top, peek, out, down, R=None):
    """The small bird: head up out of the pack at peek, onto the rim at out, down to the floor at down, then looking round."""
    o, wings = bird2(); fr = list(range(1, S.n + 1, 2)); R = R or random.Random(3)
    inside, rim, floor = Vector((at.x, at.y, top - .16)), Vector((at.x, at.y - .05, top - .01)), Vector((at.x + .10, at.y - .42, .0))
    def where(f):
        if f < peek: return inside, 0, 0
        if f < out: u = smooth(peek, out, f); return inside.lerp(rim, u) + Z * .05 * math.sin(math.pi * u), 10 * math.sin(f / 3), 0
        if f < down: u = smooth(out, down, f); q = rim.lerp(floor, u); q.z += .25 * math.sin(math.pi * u); return q, 0, 1
        return floor + Z * .03 * max(0, math.sin((f - down) / 5)) * (R.random() < .2), 40 * math.sin((f - down) / 14) + 25 * math.sin((f - down) / 5.3), 0
    for f in fr:
        q, yaw_, flap = where(f); o.location = q; o.rotation_mode = 'XYZ'; o.rotation_euler = (0, 0, math.radians(180 + yaw_)); o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_euler', frame=f)
        for w, k in wings: w.rotation_euler = (0, -k * flap * .6 * math.sin(f * 2.6), k * flap * 1.25); w.keyframe_insert('rotation_euler', frame=f)
    J.step(o); [J.step(w) for w, k in wings]; return o


def moved(S):
    """His pack on the floor. It moves."""
    top = C.lab(S, .6); o, tp = pack_on_floor(); fr = list(range(1, S.n + 1, 2)); go = S.f('moved') - 2; R = random.Random(2)
    o.rotation_mode = 'XYZ'; base = o.rotation_euler.copy()
    for f in fr:
        k = smooth(go, go + 2, f) * (1 - smooth(go + 14, go + 26, f)); o.rotation_euler = (base.x + .05 * k * math.sin(f * 1.7), base.y + .07 * k * math.sin(f * 2.3 + 1), base.z); o.keyframe_insert('rotation_euler', frame=f)
    J.step(o); power(S.glow, [(1, 1.0)]); c = PACK + Vector((.25, -1.05, .32)); to = PACK + Vector((0, 0, tp * .55)); globals()['cam']([(1, c, to), (S.n, c + Vector((-.02, .15, -.02)), to)], (), 0, 40, 3.5); C.draw(S, .8)


def bird(S):
    """One of the birds hadn't flown: it hid in the pack. It climbs out and looks round the lab."""
    top = C.lab(S, .6); o, tp = pack_on_floor(); power(S.glow, [(1, 1.0)]); lamp('SPOT', PACK + Vector((-.6, -1.2, 1.6)), (.85, 1, .9), 45, .05, to=PACK + Vector((.05, -.3, .1)), spot_size=.9); b = bird_in(S, PACK, tp, S.f('birds') - 6, S.f('flown') + 4, S.f('it') + 2 if False else S.f('hidden') - 4)
    c = PACK + Vector((.42, -1.65, .42)); to = PACK + Vector((.05, -.25, tp * .45)); globals()['cam']([(1, c, to), (S.n, c + Vector((-.05, .2, -.04)), to + Vector((.05, -.1, -.05)))], (), 0, 38, 3.5); C.draw(S, .8)


def seven(S):
    """Seven of them now. He is at the desk going through the numbers, line by line; the bird is on the desk watching."""
    top = C.lab(S, .8); desk = J.prop('desk', (-.42, -2.55, 0), 4, 1.0, size=.06, dull=.5); bpy.context.view_layer.update(); dz = max((desk.matrix_world @ Vector(c)).z for c in desk.bound_box)
    M = C.Man(False, .8, 1, .62); M.lamp.energy = 0; dead(M); sheet = J.stuff('paper', (.40, .39, .34), (.56, .54, .48), .9, .1, .2)
    def fn(f):
        p = M.stand((-.48, -3.30), 186, 0, ((.2, .46, 1.02), (.18, .42, 1.00)), 16, 4 * math.sin(f / 23)); p.turn('Neck', p.left, 14); p.turn('Head', p.left, 16); return p
    M.act(S, fn); box('page', (.21, .30, .002), (-.40, -2.80, dz + .002), sheet, 0); box('page2', (.21, .30, .002), (-.12, -2.74, dz + .003), sheet, 0).rotation_euler.z = .2
    o, wings = bird2(); p1 = fn(1); Hs = p1.heads(); hold = bpy.data.objects.new('perch', None); bpy.context.collection.objects.link(hold)
    sh = Hs['ArmL'] + Z * .075 - p1.left * .02; P.attach(hold, M.rig, 'Chest', Matrix.Translation(sh) @ p1.R['Chest'].to_matrix().to_4x4() @ Matrix.Rotation(math.pi, 4, 'Z'), p1); o.parent = hold; o.location = (0, 0, 0)
    fr = list(range(1, S.n + 1, 2)); J.curve(o, 'rotation_euler', 2, fr, [math.radians(140 + 35 * math.sin(f / 17) + 25 * (f // 30 % 2)) for f in fr]); J.step(o)
    C.team(S, top, [('marcus', (1.05, -3.0), 120, .62, {'lean': 8, 'look': 14}), ('woman', (1.45, -1.15), 150, .55, {'hands': C.WORK, 'lean': 12}), ('marcus', (2.1, 1.9), 60, .40, {'hands': C.WORK}), ('woman', (-2.0, 1.2), -70, .72, {'hands': C.WORK, 'look': 10}), ('marcus', (.75, 3.4), 12, .75, {'look': -20})])
    power(S.glow, [(1, 1.2)]); c = Vector((.25, -4.75, 1.95)); to = Vector((-.40, -3.0, 1.40)); globals()['cam']([(1, c, to), (S.n, c + Vector((-.1, .7, -.15)), to)], (), 0, 30, 4); C.draw(S, .65)
