"""Close-up: a finger presses the emergency button. 1 unit = 10 cm, so a hand is about 2 units long."""
from kit import *
import room
rnd = random.Random(5); U = rnd.uniform


def press(S, word, again=False):
    n = S.n; hit = S.f(*word) + 3; fresh(n)
    skin = mat('skin', (.50, .285, .20), .42, bump=.10, size=1.1, dirt=.13); b = skin.node_tree.nodes['Principled BSDF']; b.inputs['Subsurface Weight'].default_value = .22; b.inputs['Subsurface Radius'].default_value = (.10, .03, .015); nail = mat('nail', (.56, .345, .27), .26); fold = mat('fold', (.41, .215, .148), .5); cloth = room.mat('cloth', (.50, .51, .48), .9, bump=.5, scale=(40, 5, 40), grime=.2)
    plate = mat('plate', (.20, .235, .20), .42, .1, bump=.10, size=2.2, dirt=.35); worn = mat('worn', (.28, .28, .26), .32, .9, bump=.12, size=.5, dirt=.45); black = mat('black', (.02, .021, .022), .35, bump=.05, size=.4, dirt=.2); red = mat('red', (.50, .018, .012), .28, bump=.05, size=.35, dirt=.45)
    # Panel: seams, screws, guard ring, neighbours
    box('desk', (30, 30, 1), (0, 0, -.5), plate, 0); boxes('seams', [((x, 0, .004), (.03, 30, .012)) for x in (-4.2, 2.6, 8)] + [((0, y, .004), (30, .03, .012)) for y in (-3.6, 2.9, 9)], black, 0)
    for x in (-3.9, 2.3, 2.9, 7.7):
        for y in (-3.3, 2.6, 3.2, 8.7): lathe('screw', [(0, .07), (.09, .065), (.13, .03), (.13, 0)], worn, (x, y, 0), seg=20); box('slot', (.2, .025, .02), (x, y, .068), black, 0).rotation_euler.z = U(0, 3)
    lathe('collar', [(1.02, 0), (1.02, .16), (.96, .24), (.78, .26), (.74, .22), (.74, .02)], worn, seg=96); lathe('well', [(.74, .02), (0, .02)], black)
    knob = lathe('button', [(0, .62), (.40, .615), (.56, .58), (.63, .50), (.65, .40), (.65, 0)], red, seg=96); down = .20
    def travel(f): return -down * smooth(hit - 3, hit, f) + .05 * smooth(hit + 6, hit + 14, f)
    drive(knob, 'location', 2, n, travel)
    lens = [light_mat('lampA', c, 0) for c in ((1, .42, .08), (.2, .8, .32), (1, .05, .02))]; power(lens[0], [(1, 1.6)]); power(lens[1], [(1, .9), (hit + 2, .9), (hit + 3, 0)]); power(lens[2], [(1, .05), (hit + 2, .05), (hit + 3, 7)] + [(f, 7 if ((f - hit) // 9) % 2 == 0 else 1.2) for f in range(hit + 6, n + 2, 3)])
    for i in range(7):
        for j in range(8):
            x, y = -7.6 + i * 1.55 + (3.6 if i > 2 else 0), 2.0 - j * 1.45
            if abs(x) < 2.5 or (4.2 < abs(x) < 6.9 and y > -1): continue
            if rnd.random() < .5: lathe('sock', [(.36, 0), (.36, .12), (.30, .15), (.26, .12)], worn, (x, y, 0), seg=32); ball('dome', .25, lens[rnd.choice([0, 0, 1, 1, 2])], (x, y, .1), squash=(1, 1, .55))
            else: lathe('base', [(.34, 0), (.34, .07), (.15, .10)], worn, (x, y, 0), seg=32); tubes('lever', [((x, y, .05), (x + U(-.1, .1), y + rnd.choice([-.35, .35]), .78), .075)], worn, 16)
    # Blank name plate, open flip guard, years of scratches
    box('plateA', (1.9, .62, .03), (0, 1.75, .015), worn, .012); tubes('rivets', [((x, 1.75, .02), (x, 1.75, .055), .035) for x in (-.83, .83)], worn, 12); tubes('hinge', [((1.28, s * .5, .10), (1.28, s * .5 + .3, .10), .06) for s in (-1, .4)], worn, 14); g = box('guard', (.05, 1.9, 1.3), (1.62, 0, .72), glass('guardglass', (.9, .25, .18), .08, .30), .02); g.rotation_euler.y = math.radians(24)
    scr = []
    for _ in range(46): x, y, a = U(-3.6, 2.4), U(.2, 5.5), U(0, 3.1); l = U(.05, .55) * rnd.random(); scr.append(((x, y, .001), (x + math.cos(a) * l, y + math.sin(a) * l, .001), .0035))
    tubes('scratches', scr, worn, 4)
    for x in (-5.4, 5.4): lathe('rim', [(.95, 0), (.95, .3), (.86, .34), (.80, .28)], black, (x, .2, 0), seg=64); lathe('face', [(.8, .12), (0, .12)], mat('dial', (.62, .60, .48), .5), (x, .2, 0)); boxes('ticks', [((x + math.sin(a) * .62, .2 + math.cos(a) * .62, .13), (.02, .02 + .1, .01)) for a in [-1.2 + k * .3 for k in range(9)]], black, 0); tubes('needle', [((x, .0, .16), (x + .25, .72, .16), .015)], mat('ndl', (.5, .03, .02), .4), 8)
    # Hand: index finger straight down the button, the rest curled under
    def bone(a, c, ra, rb): return (a, c, ra, rb, 'x')
    tip, j1, j2, kn = Vector((0, -.06, .74)), Vector((.05, -.42, 1.04)), Vector((.12, -1.02, 1.36)), Vector((.16, -1.98, 1.32)); wr = Vector((.75, -3.75, 1.45))
    P = [bone(tip, j1, .128, .145), bone(j1, j2, .146, .166), bone(j2, kn, .168, .205), bone(j1, j1, .153, .153), bone(j2, j2, .178, .178)]
    for i, (dx, dy, r) in enumerate(((.43, -.08, .165), (.83, -.22, .158), (1.17, -.46, .138))):
        k0 = kn + Vector((dx, dy, -.05 - .06 * i)); k1 = k0 + Vector((-.02, .62 - .06 * i, -.12)); k2 = k1 + Vector((-.05, -.22, -.48)); k3 = k2 + Vector((-.02, -.42, -.02)); P += [bone(k0, k1, r * 1.2, r * 1.08), bone(k1, k2, r * 1.1, r), bone(k2, k3, r, r * .86), bone(k0, wr + Vector((dx * .42, 0, 0)), r * 1.45, .26)]
    P += [bone(kn, wr, .235, .29), bone(kn + Vector((.5, -.5, -.12)), wr + Vector((.3, .2, -.05)), .33, .33)]; t0, t1, t2, t3 = wr + Vector((-.25, .55, -.18)), kn + Vector((-.50, -.42, -.30)), kn + Vector((-.36, .32, -.46)), kn + Vector((.02, .78, -.50)); P += [bone(t0, t1, .30, .22), bone(t1, t2, .205, .18), bone(t2, t3, .176, .135)]
    P += [bone(wr, wr + Vector((.55, -2.2, .12)), .34, .42)]
    h = room.body('hand', [(tuple(a), tuple(c), ra, rb, b) for a, c, ra, rb, b in P], .028, skin, 5)
    dn = (j1 - tip).normalized(); up = Vector((0, .62, .78)); nl = obj('nail', [(math.sin(a) * (.098 + .010 * t), (t - .5) * .235 - .035 * math.cos(a * 1.2) * (1 - t), math.cos(a) * .112 - .112 + .006 * math.sin(t * math.pi)) for t in [j / 10 for j in range(11)] for a in [(-1.02 + i * .17) for i in range(13)]], [(j * 13 + i, j * 13 + i + 1, j * 13 + i + 14, j * 13 + i + 13) for j in range(10) for i in range(12)], nail); soft(nl, 80); ax = (tip - j1).normalized(); nz = (up - ax * up.dot(ax)).normalized(); nl.location = tip + dn * .115 + nz * .1385; nl.rotation_euler = Matrix((ax.cross(nz), ax, nz)).transposed().to_euler(); w = nl.modifiers.new('s', 'SOLIDIFY'); w.thickness = .012
    creases = [nl]
    for c0, c1, at, r, w0, k in ((j1, j2, .0, .150, .9, 3), (j2, kn, .0, .176, 1.0, 4)):
        ax = (c1 - c0).normalized(); nz = (Vector((0, .3, 1)) - ax * ax.z).normalized(); nz = (nz - ax * nz.dot(ax)).normalized(); sx = ax.cross(nz)
        for q in range(k): o0 = c0 + (c1 - c0) * at + ax * (q - (k - 1) / 2) * .042; creases.append(hose('crease', [o0 + sx * math.sin(a) * r + nz * math.cos(a) * r + ax * .010 * math.sin(a * 5 + q) for a in [-w0 + i * w0 / 4 for i in range(9)]], .0040, fold))
    cuff = [bone(wr + Vector((.10, -.45, .02)), wr + Vector((.62, -2.6, .16)), .50, .62)] + [bone(wr + Vector((.10 + math.cos(a) * .40, -.42, .02 + math.sin(a) * .36)), wr + Vector((.12 + math.cos(a) * .41, -.62, .03 + math.sin(a) * .37)), .10, .09) for a in [k / 14 * math.tau for k in range(14)]]; sleeve = room.body('sleeve', [(tuple(a), tuple(c), ra, rb, b) for a, c, ra, rb, b in cuff], .04, cloth, 3)
    rig = place('rig', None)
    for o in [h, sleeve] + creases: o.parent = rig
    lo = .0; rest = max(4, hit - 13)
    def z(f): return 1.25 * (1 - smooth(1, rest, f)) + .10 * (smooth(1, rest, f) - smooth(hit - 5, hit - 2, f)) + travel(f) + .07 * smooth(hit - 12, hit - 6, f) * (1 - smooth(hit - 6, hit - 3, f)) + .006 * math.sin(f * .9)
    drive(rig, 'location', 2, n, z); drive(rig, 'location', 1, n, lambda f: -.9 * (1 - smooth(1, rest, f))); drive(rig, 'rotation_euler', 0, n, lambda f: math.radians(5) * (1 - smooth(1, hit, f)) - math.radians(1.5) * smooth(hit - 3, hit, f))
    # One hard work light, a green spill, red once it's pressed
    lamp('AREA', (-5.5, 5, 8), (1, .84, .62), 1500, 1.4, to=(0, 0, .5)); lamp('AREA', (7, 6, 5), (.45, .85, .68), 420, 3, to=(0, -1, .6)); lamp('POINT', (3.4, 4.6, 2.4), (1, .05, .02), [(1, 0), (hit + 2, 0), (hit + 4, 260)] + [(f, 260 if ((f - hit) // 9) % 2 == 0 else 60) for f in range(hit + 6, n + 2, 3)], .5); sky((.01, .014, .014), (.01, .014, .014), .5)
    air((30, 30, 12), (0, 0, 6), .006, (.8, .95, .85))
    if again: camera([(1, (-4.6, 3.6, 1.5), (0, -.5, .9)), (n + 1, (-3.7, 3.1, 1.25), (0, -.35, .75))], n, 50, .002, [(hit, .004, 5)], fstop=.5 * 2.2, focus=[(1, 5.9), (n, 4.8)])
    else: camera([(1, (2.6, 6.2, 5.2), (.1, -.5, .6)), (hit, (1.5, 4.6, 3.4), (0, -.25, .6)), (n + 1, (1.1, 4.0, 2.9), (0, -.2, .5))], n, 48, .002, [(hit, .004, 5)], fstop=1.1, focus=[(1, 8.6), (hit, 5.3), (n, 4.7)])
    finish(**S.look, fog_end=30, bloom=.35)
