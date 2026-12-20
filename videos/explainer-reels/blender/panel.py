"""Close on the control room wall: the clock running nine hours late, then the power needle falling. Units: 1 = 10 cm. The wall faces -y."""
from kit import *
rnd = random.Random(9); U = rnd.uniform


def gauge(x, z, r, mats, angle, n, marks=21, red_from=None):
    """Round instrument: rim, ticks (no digits), needle, glass. angle: function of frame, radians from straight up."""
    rim, face, ink, hand, pane, red = mats
    lathe('rim', [(r * 1.16, 0), (r * 1.16, -r * .16), (r * 1.10, -r * .22), (r * 1.0, -r * .20), (r * .98, -.02)], rim, (x, 0, z), 'Y', 72); lathe('face', [(r, -.03), (0, -.03)], face, (x, 0, z), 'Y', 48)
    boxes('back', [((x, .01, z), (r * 2.5, .06, r * 2.5))], rim, .04)
    for m, pick in ((ink, lambda i: red_from is None or i < red_from), (red, lambda i: red_from is not None and i >= red_from)):
        v, f = [], []
        for i in range(marks):
            if not pick(i): continue
            a = mix(-2.2, 2.2, i / (marks - 1)); long = i % 5 == 0; c, s = math.cos(a), math.sin(a); w, r0 = r * (.016 if long else .009), r * (.74 if long else .82); b = len(v); v += [(x + s * q + c * e, -.045, z + c * q - s * e) for q, e in ((r0, -w), (r0, w), (r * .9, w), (r * .9, -w))]; f.append((b, b + 1, b + 2, b + 3))
        if v: obj('ticks', v, f, m)
    h = obj('needle', [(-r * .022, -.10, -r * .2), (r * .022, -.10, -r * .2), (r * .006, -.10, r * .84), (-r * .006, -.10, r * .84), (-r * .022, -.07, -r * .2), (r * .022, -.07, -r * .2), (r * .006, -.07, r * .84), (-r * .006, -.07, r * .84)], CUBE_N, hand, (x, 0, z)); drive(h, 'rotation_euler', 1, n, angle); lathe('hub', [(r * .09, -.05), (r * .09, -.13), (r * .06, -.16), (0, -.16)], rim, (x, 0, z), 'Y', 32)
    if pane: lathe('glass', [(r * 1.0, -r * .15), (r * .5, -r * .19), (0, -r * .20)], pane, (x, 0, z), 'Y', 48)


CUBE_N = ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0))


def kitbits(n):
    wall = mat('wall', (.155, .195, .165), .5, bump=.12, size=3, dirt=.4, streak=.25); rim = mat('rim', (.022, .023, .025), .34, bump=.08, size=.6, dirt=.3); face = mat('face', (.60, .58, .46), .55, bump=.03, size=1.6, dirt=.28); ink = mat('ink', (.015, .015, .015), .6); hand = mat('hand', (.02, .02, .02), .35); red = mat('red', (.50, .03, .02), .5); pane = glass('glass', (.6, .75, .7), .04, .07); steel = mat('steel', (.34, .35, .34), .32, .9, bump=.08, size=.4, dirt=.3)
    box('wall', (80, 1, 60), (0, .55, 0), wall, 0); boxes('seams', [((x, .04, 0), (.05, .06, 60)) for x in range(-36, 40, 9)] + [((0, .04, z), (80, .06, .05)) for z in (-12.5, 12.5)], rim, 0); tubes('screws', [((x + s * .4, .06, z + t * .5), (x + s * .4, -.04, z + t * .5), .13) for x in range(-36, 40, 9) for z in (-11.8, 0, 11.8) for s in (-1, 1) for t in (-1, 1)], steel, 16)
    return wall, (rim, face, ink, hand, pane, red), steel


def late(S):
    """14:00 to 23:10 in two seconds, while daylight leaves the wall."""
    n = S.n; fresh(n); wall, g, steel = kitbits(n); rim, face, ink, hand, pane, red = g; hours = lambda f: mix(14, 23.166, smooth(S.f('ran') - 8, S.f('late') + 8, f)); r = 5.2
    lathe('crim', [(r * 1.14, 0), (r * 1.14, -.9), (r * 1.08, -1.2), (r * 1.0, -1.1), (r * .99, -.05)], steel, (0, 0, 0), 'Y', 128); lathe('cface', [(r, -.06), (0, -.06)], face, (0, 0, 0), 'Y', 96); v, f = [], []
    for i in range(60):
        a = i / 60 * math.tau; c, s = math.cos(a), math.sin(a); big = i % 5 == 0; w, r0 = (.13, .74) if big else (.035, .86); b = len(v); v += [(s * q * r + c * e, -.08, c * q * r - s * e) for q, e in ((r0, -w), (r0, w), (.93, w), (.93, -w))]; f.append((b, b + 1, b + 2, b + 3))
    obj('marks', v, f, ink)
    for name, l, w, y, per in (('hour', .52, .20, -.25, 12), ('minute', .80, .13, -.38, 1)): h = obj(name, [(-w, y, -.8), (w, y, -.8), (w * .6, y, l * r), (-w * .6, y, l * r)] + [(-w, y + .07, -.8), (w, y + .07, -.8), (w * .6, y + .07, l * r), (-w * .6, y + .07, l * r)], CUBE_N, hand); drive(h, 'rotation_euler', 1, n, lambda f, per=per: hours(f) / per * math.tau)
    sec = boxes('second', [((0, -.50, 1.6), (.06, .04, 6.4))], red, 0); drive(sec, 'rotation_euler', 1, n, lambda f: hours(f) * 37); lathe('pin', [(.32, -.1), (.32, -.6), (.2, -.7), (0, -.7)], rim, (0, 0, 0), 'Y', 40); lathe('cglass', [(r * 1.0, -.95), (r * .5, -1.2), (0, -1.28)], pane, (0, 0, 0), 'Y', 64)
    for i, x in enumerate((-10.2, 10.2)): gauge(x, -1.5, 2.4, g, lambda f, i=i: .3 + i * .4 + .03 * math.sin(f * .7 + i), n)
    for i in range(7): gauge(-9 + i * 3, -11, 1.15, g, lambda f, a=U(-1, 1.4), i=i: a + .05 * math.sin(f * .5 + i), n, 11)
    boxes('row', [((-9 + i * 1.5, -.12, 9.4), (1.2, .3, .6)) for i in range(13) if i not in (2, 7)], mat('off', (.07, .09, .08), .25), .05); boxes('rowon', [((-9 + i * 1.5, -.12, 9.4), (1.2, .3, .6)) for i in (2, 7)], light_mat('on', (1, .45, .1), 1.3), .05)
    # Window light slides across the wall, turns orange, goes; the tube lamp is all that's left
    sun = lamp('SUN', (0, 0, 0), (1, .8, .55), [(1, 3.4), (n * .55, 2.6), (n * .85, 0)], .015); sun.rotation_mode = 'XYZ'; keyval(sun.data, 'color', [(1, (1, .86, .66)), (int(n * .5), (1, .42, .14))])
    for i, k in ((0, (62, 80)), (2, (-38, 34))): drive(sun, 'rotation_euler', i, n, lambda f, k=k: math.radians(mix(k[0], k[1], smooth(4, n * .85, f))))
    boxes('blind', [((x, -26, z), (.5, .3, 70)) for x in range(-70, 71, 7) for z in (0,)] + [((0, -26, z), (150, .3, .5)) for z in range(-35, 60, 9)], rim, 0)
    lamp('AREA', (-3, -11, 13), (.62, 1, .74), [(1, 40), (n * .5, 160), (n, 800)], 5, to=(0, 0, 0)); sky((.02, .03, .03), (.02, .03, .03), .4); air((50, 24, 50), (0, -11, 0), .004, (.9, .95, 1))
    camera([(1, (3.2, -27, -2.5), (0, 0, .6)), (n + 1, (1.2, -20.5, -1.2), (0, 0, .2))], n, 34, .0015, fstop=1.6, focus=[(1, 27), (n, 20.5)]); finish(**S.look, fog_end=70, bloom=.3)


def collapse(S):
    """The big power needle drops almost to nothing, trembles, and the lamps around it die."""
    n = S.n; fresh(n); wall, g, steel = kitbits(n); a, b = S.f('power', 1), S.f('collapsed'); end = b + 13
    def fall(f, hi, lo, late=0.0): k = smooth(a + late, end + late, f); return mix(hi, lo, k * k * .35 + k * .65) + .05 * math.sin(f * 1.1 + hi) * (1 - k) + .09 * k * math.exp(-max(0, f - end - late) / 9) * math.sin((f - end) * 1.15) + .016 * math.sin(f * 2.3 + hi)
    gauge(0, 0, 5.6, g, lambda f: fall(f, .85, -2.02), n, 41, 33)
    for i, (x, z, r, hi, lo) in enumerate(((-10.4, 4.2, 2.6, .9, -1.6), (-10.4, -3.2, 2.6, .3, -1.9), (10.4, 4.2, 2.6, 1.2, -1.4), (10.4, -3.2, 2.6, .7, -1.8))): gauge(x, z, r, g, lambda f, hi=hi, lo=lo, i=i: fall(f, hi, lo, 3 + i * 2), n)
    for i in range(8): gauge(-10.5 + i * 3, -10.2, 1.15, g, lambda f, hi=U(-.2, 1.4), i=i: fall(f, hi, -1.5 - .05 * i, i), n, 11)
    # Lamp rows go dark from the outside in, then two warnings light
    lit = light_mat('lit', (1, 1, 1), 1, per_object=True); sock = []
    for i in range(17):
        for j in range(3):
            x, z = -12 + i * 1.5, 8.6 + j * 1.5; sock.append(((x, .03, z), (x, -.16, z), .46)); o = ball('lamp', .34, lit, (x, -.14, z), squash=(1, .5, 1)); c = rnd.choice([(1, .48, .10), (1, .48, .10), (.3, 1, .45), (.85, 1, .75)]); off = a + 6 + int(18 * (1 - abs(i - 8) / 8) + U(0, 8)); warn = (i, j) in ((5, 1), (11, 1), (8, 1))
            o.color = (*c, 1.6); o.keyframe_insert('color', frame=1); o.color = (*c, 1.6); o.keyframe_insert('color', frame=off); o.color = (*[q * .04 for q in c], .25); o.keyframe_insert('color', frame=off + 2)
            if warn:
                for f in range(b + 6, n + 3, 5): o.color = (1, .05, .02, 7 if ((f - b) // 10) % 2 == 0 else .3); o.keyframe_insert('color', frame=f)
    tubes('socks', sock, g[0], 28); lamp('AREA', (-4, -12, 14), (.66, 1, .76), [(1, 1100), (a + 4, 1100), (a + 8, 420), (a + 11, 950), (b + 4, 900), (n, 800)], 5, to=(0, 0, 0)); lamp('AREA', (12, -10, -8), (.5, .75, 1), 130, 4, to=(0, 0, 0)); lamp('POINT', (0, -3.5, 10), (1, .06, .03), [(1, 0), (b + 5, 0)] + [(f, 420 if ((f - b) // 10) % 2 == 0 else 30) for f in range(b + 6, n + 3, 5)], .6)
    sky((.012, .02, .018), (.012, .02, .018), .5); air((50, 24, 50), (0, -11, 0), .004, (.85, 1, .9)); camera([(1, (-5, -23, 1.2), (.2, 0, 2.2)), (b, (-2.4, -17.5, -.6), (0, 0, 1.0)), (n + 1, (-1.8, -15.5, -1.0), (0, 0, .6))], n, 32, .002, [(b + 2, .0016, 12)], fstop=1.4, focus=[(1, 23.5), (b, 17.6), (n, 15.6)]); finish(**S.look, fog_end=70, bloom=.35)
