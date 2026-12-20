"""The warning nobody passed on: a report showing the rod and its graphite tip is closed and the lamp goes out. Units: 1 = 10 cm. Marks are lines, not words."""
from kit import *
rnd = random.Random(51); U = rnd.uniform


def folder(S, words=(('flaw', 0), ('three', 0), ('earlier', 0)), case=False):
    n = S.n; fresh(n); flawed, shut, off = [S.f(*w) for w in words]; off += 6
    wood = mat('wood', (.085, .042, .020), .38, bump=.12, size=2.6, dirt=.5, streak=0); paper = mat('paper', (.60, .55, .42), .85, bump=.10, size=1.6, dirt=.16); card = mat('card', (.28, .17, .075), .8, bump=.25, size=1.4, dirt=.35); ink = mat('ink', (.03, .03, .045), .7); redink = mat('redink', (.42, .035, .025), .7); brass = mat('brass', (.42, .30, .12), .3, .95, bump=.05, size=.5, dirt=.3); green = mat('green', (.02, .10, .06), .22, bump=.02, size=1); dark = mat('dark', (.02, .02, .022), .5, .4)
    box('desk', (40, 30, .5), (0, 0, -.25), wood, .02); boxes('grain', [((0, y * 3.1, .002), (40, .02, .01)) for y in range(-5, 6)], dark, 0)
    for k in range(7): o = box('sheet', (2.1, 2.97, .004), (U(-.02, .02), U(-.02, .02), .05 + k * .006), paper, 0); o.rotation_euler.z = U(-.012, .012)
    box('back', (2.3, 3.2, .02), (0, 0, .03), card, .004); z = .0945
    # Drawing: the channel, the absorber, the gap, the graphite, the water under it
    marks = [((-.55, -.1, z), (.012, 1.9, .002)), ((-.05, -.1, z), (.012, 1.9, .002)), ((-.3, .62, z), (.30, .46, .002)), ((-.3, .30, z), (.04, .18, .002))]; marks += [((-.3 + s * .15, -.16, z), (.012, .72, .002)) for s in (-1, 1)] + [((-.3, y, z), (.30, .012, .002)) for y in (.20, -.52)] + [((-.3, -.16 + k * .09, z), (.30, .006, .002)) for k in range(-3, 4)] + [((-.3 + (k % 5 - 2) * .09, -.62 - (k // 5) * .07, z), (.05, .006, .002)) for k in range(25)]
    for i in range(22): y = 1.15 - i * .10; w = U(.55, .72) if i % 6 != 5 else .3; marks.append(((.14 + w / 2, y, z), (w, .016, .002))) if abs(y) < 1.3 and y > -1.2 else None
    marks += [((-.1, 1.30, z), (1.1, .035, .002))]; 
    if case:  # a survey map: contours, the route, nine crosses running from the tent to the ravine
        line = lambda r, cx, cy, k: [[(cx + math.cos(a) * r * (1 + .22 * math.sin(a * 2 + k) + .09 * math.sin(a * 5 + k * 2)), cy + math.sin(a) * r * .8 * (1 + .15 * math.cos(a * 3 + k)), z) for a in [i / 46 * math.tau for i in range(47)]]]
        marks = []; tubes('contour', [(p, q, .0045) for k in range(9) for l in line(.10 + k * .085, -.15, .62, k * .12) for p, q in zip(l, l[1:]) if max(abs(p[0]), abs(q[0])) < 1 and max(abs(p[1]), abs(q[1])) < 1.42], ink, 5); spots = [(-.02, -.14), (.03, -.24), (.01, -.35), (.10, -.60), (.15, -.63), (.20, -.74), (.235, -.76), (.20, -.79), (.24, -.82)]
        tubes('cross', [((x - s, y - s * h, z + .004), (x + s, y + s * h, z + .004), .008) for x, y in spots for s in (.026,) for h in (-1, 1)], redink, 6); tubes('route', [((-.62 + i * .055, 1.2 - i * .105, z), (-.60 + i * .055, 1.16 - i * .105, z), .008) for i in range(11)], redink, 6); marks += [((-.06, .06, z), (.10, .05, .003))] + [((.62, -1.0 - i * .07, z), (U(.3, .55), .014, .002)) for i in range(5)]
    boxes('marks', marks, ink, 0); ring = []; rx, ry = (.10, -.48) if case else (-.3, -.36)
    for i in range(44): a = i / 40 * math.tau; b = (i + 1) / 40 * math.tau; r = .50 + i * .0012; ring.append(((rx + math.cos(a) * r * .72, ry + math.sin(a) * r, z + .006), (rx + math.cos(b) * r * .72, ry + math.sin(b) * r, z + .006), .011))
    tubes('ring', ring, redink, 6)
    for s in (-1, 1): hose('clip', [(s * .35, 1.5, .10), (s * .35, 1.28, .12), (s * .25, 1.28, .12), (s * .25, 1.45, .11)], .012, brass)
    # Cover swings over on its left edge and settles
    piv = place('piv', None, at=(-1.15, 0, .11)); cover = obj('cover', [(x * 2.3 / 12, y, .05 * math.sin(x / 12 * math.pi) * 0) for x in range(13) for y in (-1.6, 1.6)], [(2 * x, 2 * x + 2, 2 * x + 3, 2 * x + 1) for x in range(12)], card, (0, 0, 0), piv); m = cover.modifiers.new('s', 'SOLIDIFY'); m.thickness = .02
    drive(piv, 'rotation_euler', 1, n, lambda f: math.radians(-172 + 172 * smooth(shut - 8, off - 4, f) ** 1.35 - 2.2 * math.exp(-max(0, f - off + 4) / 4) * (f > off - 4) * math.cos((f - off) * .9))); boxes('tape', [((1.15, s * .5, .0), (1.5, .05, .012)) for s in (0,)], redink, 0).parent = piv; box('label', (1.1, .5, .006), (1.15, .75, -.013), paper, 0, piv)
    # Desk things: lamp, glass ashtray, pencil, stacked folders
    lathe('lampfoot', [(0, .0), (.75, .0), (.75, .10), (.2, .18), (.07, .25), (.07, 3.2), (0, 3.2)], brass, (-2.2, 2.6, 0)); shade = tubes('shade', [((-.95, 0, 0), (.95, 0, 0), .48)], green, 48, (-1.5, 2.3, 3.15), bevel=.04); bulb = light_mat('bulb', (1, .80, .52), 6); power(bulb, [(1, 6), (off, 6), (off + 1, 0), (n, 0)]); box('tube', (1.6, .5, .03), (-1.5, 2.2, 2.75), bulb, 0)
    lathe('ash', [(0, .05), (.42, .05), (.50, .30), (.60, .30), (.62, 0), (0, 0)], glass('ashglass', (.7, .8, .78), .05, .35), (2.3, 1.2, 0)); tubes('pencil', [((1.5, -1.5, .06), (2.2, -.1, .06), .045)], mat('pencil', (.42, .07, .04), .4), 6); hose('cig', [(2.2, 1.0, .16), (2.75, 1.4, .34)], .035, paper)
    for k in range(6): o = box('stack', (2.3, 3.2, .16), (-3.6 + U(-.1, .1), .2 + U(-.1, .1), .1 + k * .18), card if k % 2 else mat('card%d' % k, (.16, .13, .10), .8, bump=.2, size=1.2, dirt=.3), .02); o.rotation_euler.z = U(-.08, .08)
    on = lambda e: [(1, e), (off, e), (off + 1, 0), (n, 0)]
    lamp('AREA', (-1.3, 1.9, 2.7), (1, .78, .50), on(95), 1.3, to=(.1, -.3, 0)); lamp('POINT', (-1.5, 2.2, 3.6), (1, .70, .42), on(26), .3); lamp('AREA', (7, 5, 6), (.35, .5, .85), 60, 3, to=(0, 0, 0)); sky((.006, .008, .014), (.006, .008, .014), 1); air((16, 14, 8), (0, 0, 4), .010, (1, .9, .8), patchy=(.5, .35, .7), drift=(.5, 0, .3), n=n)
    camera([(1, (1.3, -4.2, 4.8), (-.05, -.10, .05)), (flawed, (.35, -3.0, 3.7), (-.15, -.22, .05)), (n + 1, (.2, -3.5, 4.2), (0, -.05, .05))], n, 40, .0015, fstop=.35, focus=[(1, 6.4), (flawed, 4.7), (n, 5.4)]); finish(**S.look, fog_end=20, bloom=.35)
