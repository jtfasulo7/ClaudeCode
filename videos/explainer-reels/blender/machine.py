"""The safety test: lights fail, a cut-open turbine coasts down, and its last power runs along a cable to the cooling pumps. Metres; turbine along x."""
from kit import *
rnd = random.Random(21); U = rnd.uniform


def test(S):
    n = S.n; fresh(n); fail, turb, pumps = S.f('failed'), S.f('turbine'), S.f('cooling')
    panes = light_mat('panes', (.16, .28, .5), .5)
    conc = mat('conc', (.17, .17, .16), .8, bump=.4, size=2.2, dirt=.5); tile = mat('floor', (.15, .16, .15), .25, bump=.1, size=2, dirt=.5); green = mat('green', (.09, .20, .16), .42, .2, bump=.15, size=1.2, dirt=.4); steel = mat('steel', (.42, .43, .44), .24, .95, bump=.06, size=.6, dirt=.25); dark = mat('dark', (.05, .052, .055), .5, .7, bump=.2, size=.8, dirt=.4); brass = mat('brass', (.36, .25, .10), .35, .9, dirt=.3, size=.6); yellow = mat('yellow', (.42, .28, .04), .5, bump=.1, size=1, dirt=.5)
    box('floor', (70, 40, .2), (10, 4, -.1), tile, 0); boxes('grid', [((x, 4, .003), (.03, 40, .006)) for x in range(-24, 45, 2)] + [((10, y, .003), (70, .03, .006)) for y in range(-14, 24, 2)], dark, 0); box('back', (70, .6, 14), (10, 11, 7), conc, 0)
    boxes('cols', [((x, 10.4, 7), (.9, .8, 14)) for x in range(-22, 45, 6)], conc, .05); boxes('beams', [((10, 10.3, z), (70, .5, .7)) for z in (6.2, 11.5)] + [((x, 2, 13.2), (.5, 18, .9)) for x in range(-22, 45, 6)], dark, .04)
    boxes('panes', [((x + 3 + k * 1.1, 10.66, 9.6), (.98, .05, 2.6)) for x in range(-22, 40, 6) for k in (-1.5, -.5, .5, 1.5)], panes, 0); boxes('mullions', [((x + 3, 10.6, z), (4.4, .06, .08)) for x in range(-22, 40, 6) for z in (8.9, 9.6, 10.3)], dark, 0)
    tubes('wallpipes', [((-24, 9.6, z), (44, 9.6, z), r) for z, r in ((4.1, .28), (4.9, .18), (5.4, .10), (8.6, .34))] + [((x, 9.6, 0), (x, 9.6, 8.6), .2) for x in (-14, -2, 13, 27)], green, 20)
    # Rotor: stages of blades on one shaft, spinning down after the power fails
    spin = [0.0]; w = lambda f: mix(.62, .10, smooth(fail, n * 1.05, f))
    for f in range(1, n + 3): spin.append(spin[-1] + w(f))
    z0 = 2.35; rotor = place('rotor', None, at=(0, 0, z0)); tubes('shaft', [((-6.4, 0, 0), (11.5, 0, 0), .26), ((-5.4, 0, 0), (4.9, 0, 0), .40)], steel, 40, parent=rotor)
    for k in range(14):
        x = -5 + k * .74; r = .95 + .95 * abs(k - 6.5) / 6.5; tubes('disc', [((x - .10, 0, 0), (x + .10, 0, 0), r * .52)], steel, 48, parent=rotor, bevel=.02); v, f, m = [], [], 46
        for i in range(m):
            a = i / m * math.tau; c, s = math.cos(a), math.sin(a); b = len(v)
            for q, tw, ch in ((.5, .35, .17), (1, 1.0, .13)):
                for e, th in ((-1, 0), (0, .02), (1, 0), (0, -.012)): u, t = e * ch * math.cos(tw) , e * ch * math.sin(tw) * .55 + th; v.append((x + u, r * q * c - t * s, r * q * s + t * c))
            f += [(b + j, b + (j + 1) % 4, b + 4 + (j + 1) % 4, b + 4 + j) for j in range(4)] + [(b + 4, b + 5, b + 6, b + 7)]
        obj('blades', v, f, steel, parent=rotor); tubes('band', [((x - .04, 0, 0), (x + .04, 0, 0), r * .5)], brass, 48, parent=rotor)
    drive(rotor, 'rotation_euler', 0, n, lambda f: spin[max(0, min(len(spin) - 1, int(f)))])
    # Casing: lower half whole, upper half cut back to show the blades
    prof = [(1.2, -5.9), (1.25, -5.6), (2.12, -5.3), (2.12, -4.4), (1.55, -1.2), (1.4, -.2), (1.55, .8), (2.12, 4.2), (2.12, 5.1), (1.25, 5.4), (1.2, 5.7)]; shell = []
    for d, m in ((0, steel), (.16, green)): c = lathe('case', [(r + d, x) for r, x in prof], m, (0, 0, z0), 'X', 96, span=.56); c.rotation_euler.x = math.radians(205); shell.append(c)
    boxes('flange', [((-.1, s * 2.1, z0 - .04 + (.28 if s > 0 else -.1)), (11.4, .34, .14)) for s in (-1, 1)], green, .03); tubes('bolts', [((x * .42 - 5.3, -2.18, z0 - .1), (x * .42 - 5.3, -2.18, z0 + .06), .06) for x in range(26)], steel, 8)
    boxes('bed', [((0, 0, .45), (12.5, 3.6, .9)), ((8.6, 0, .6), (4.6, 3.2, 1.2)), ((-6.6, 0, .9), (1.1, 1.6, 1.8)), ((6.1, 0, .9), (.9, 1.6, 1.8))], conc, .06); tubes('bearing', [((x - .4, 0, z0), (x + .4, 0, z0), .75) for x in (-6.5, 6.1)], green, 48, bevel=.05)
    # Generator with cooling ribs
    tubes('gen', [((6.9, 0, z0), (10.9, 0, z0), 1.45)], green, 72, bevel=.1); tubes('ribs', [((x * .28 + 7.1, 0, z0), (x * .28 + 7.2, 0, z0), 1.54) for x in range(14)], dark, 72); tubes('cap', [((10.9, 0, z0), (11.4, 0, z0), .7)], dark, 40, bevel=.05)
    for x, y in ((-3.6, 1.5), (3.6, 1.5)): hose('steam', [(x, y, z0 + 1.7), (x, y + .4, 5.2), (x, y + 2.4, 6.4), (x, 9.6, 6.4)], .48, steel, 20)
    rail = [((x, -3.2, 0), (x, -3.2, 1.05), .025) for x in range(-8, 13)] + [((-8, -3.2, z), (12, -3.2, z), .025) for z in (.55, 1.05)]; tubes('rail', rail, yellow, 10)
    # Cable from generator to pumps, power running along it in pulses that thin out
    run = [(11.2, 0, 1.9), (12.6, -.6, .5), (14.5, -1.4, .12), (17, -1.5, .10), (19.4, -1.1, .12), (20.4, -.7, .9)]; hose('cable', run, .085, dark); hose('cable2', [(x, y + .25, z) for x, y, z in run], .085, dark)
    P = [path([(i * 10, p[k]) for i, p in enumerate(run)]) for k in range(3)]; arc = light_mat('arc', (1, .62, .18), 14)
    for k in range(13):
        o = ball('pulse', .12, arc, sub=2, squash=(2.4, .9, .9)); ph = k / 13
        u = lambda f, ph=ph: ((spin[max(0, min(len(spin) - 1, int(f)))] * .045 + ph) % 1) * 50
        for i in range(3): drive(o, 'location', i, n, lambda f, i=i: P[i](u(f)) + (.02 if i == 2 else 0))
    # Cooling pumps: motor on top, spiral housing below, water shown in a cut pipe
    water = light_mat('water', (.03, .34, 1), 1.25, soft_edge=1.1); bright = light_mat('flow', (.35, .78, 1), 4)
    for k, x in enumerate((21.5, 26.5, 31.5)):
        y = .6 + k * .5; tubes('motor', [((x, y, 3.1), (x, y, 6.0), 1.0)], green, 56, bevel=.08); boxes('fins', [((x + math.cos(a) * 1.04, y + math.sin(a) * 1.04, 4.5), (.05, .05, 2.5)) for a in [i / 30 * math.tau for i in range(30)]], dark, 0); tubes('top', [((x, y, 6), (x, y, 6.35), .72)], dark, 40, bevel=.05); tubes('neck', [((x, y, 2.2), (x, y, 3.1), .5), ((x, y, 2.95), (x, y, 3.15), 1.25), ((x, y, 1.95), (x, y, 2.15), 1.35)], steel, 48, bevel=.02)
        hub = place('hub', None, at=(x, y, 2.65)); boxes('coupling', [((math.cos(a) * .56, math.sin(a) * .56, 0), (.14, .14, .5)) for a in [i / 6 * math.tau for i in range(6)]], yellow, .02).parent = hub; drive(hub, 'rotation_euler', 2, n, lambda f: spin[max(0, min(len(spin) - 1, int(f)))] * 1.15)
        lathe('volute', [(0, .35), (1.2, .4), (1.65, .8), (1.75, 1.2), (1.55, 1.7), (1.2, 2.0), (0, 2.05)], green, (x, y, 0), seg=64); tubes('bolts', [((x + math.cos(a) * 1.12, y + math.sin(a) * 1.12, 2.0), (x + math.cos(a) * 1.12, y + math.sin(a) * 1.12, 2.28), .06) for a in [i / 16 * math.tau for i in range(16)]], steel, 6)
        tubes('out', [((x - .2, y - 1.5, 1.15), (x - .2, y - 3.6, 1.15), .52)], steel, 40); tubes('flg', [((x - .2, y - q, 1.15), (x - .2, y - q - .12, 1.15), .74) for q in (1.7, 3.5)], green, 40, bevel=.02)
    half = lathe('cut', [(.62, -7), (.62, 8)], steel, (27, -3.2, 1.15), 'X', 72, span=.56); half.rotation_euler.x = math.radians(212); tubes('waterbody', [((20, -3.2, 1.15), (35, -3.2, 1.15), .5)], water, 40)
    for k in range(90):
        a, r, v = U(0, math.tau), U(.36, .53), U(.8, 1.3); o = ball('drop', U(.02, .045), bright, (0, -3.2 + math.cos(a) * r, 1.15 + math.sin(a) * r), sub=1, squash=(4, .7, .7)); p0 = U(0, 15); drive(o, 'location', 0, n, lambda f, p0=p0, v=v: 20 + (p0 + spin[max(0, min(len(spin) - 1, int(f)))] * .30 * v) % 15)
    # Light: the hall's lamps trip one after another, leaving moonlight, red lamps and the glow of the cable
    for k, x in enumerate((-12, -6, 0, 6, 12, 18, 24, 30)):
        off = fail + 2 + abs(k - 1) * 4; e = [(1, 1), (off - 3, 1), (off - 2, .25), (off, .8), (off + 1, 0), (n, 0)]; lamp('SPOT', (x, -1, 12.6), (1, .84, .6), [(f, 11000 * q) for f, q in e], .35, to=(x, 0, 0), spot_size=1.7, spot_blend=.6); g = light_mat('bulb', (1, .85, .6), 9); power(g, [(f, 9 * q) for f, q in e]); tubes('bulb', [((x, -1, 12.6), (x, -1, 12.66), .4)], g, 24)
    for x in (-9, 3, 15, 27): lamp('AREA', (x, -10, 11), (.36, .56, 1), [(1, 60), (fail, 60), (fail + 24, 3000)], 5, to=(x + 1, 0, 2))
    for x in (-7, 13.5, 35): g = light_mat('em', (1, .06, .02), 0); power(g, [(1, 0), (fail + 18, 0), (fail + 24, 12), (n, 12)]); box('em', (.3, .12, .18), (x, 10.0, 3.2), g, .02); lamp('POINT', (x, 9.3, 3.2), (1, .07, .03), [(1, 0), (fail + 18, 0), (fail + 24, 170)], .2)
    lamp('POINT', (16.4, -1.4, .9), (1, .6, .2), 260, .4); lamp('POINT', (23.5, -4.2, 1.8), (.1, .45, 1), 420, .6); lamp('POINT', (29, -4.2, 1.8), (.1, .45, 1), 420, .6); lamp('AREA', (0, -6, 5.5), (1, .75, .5), [(1, 0), (fail + 10, 0), (turb, 1500), (n, 1500)], 2, to=(0, 0, 2.3))
    sky((.01, .014, .02), (.01, .014, .02), .6); air((70, 24, 13.5), (10, 0, 6.7), .006, (.8, .88, 1), patchy=(.16, .35, .7), drift=(2, 0, .4), n=n)
    camera([(1, (-9.2, -5.4, 5.4), (-2.6, 0, 3.0)), (fail, (-7.2, -5.2, 5.0), (-1.6, 0, 2.9)), (turb, (-.8, -5.0, 4.6), (2.2, 0, 2.7)), (mix(turb, pumps, .75), (12.5, -8, 3.4), (16, -.8, 1.5)), (pumps + 8, (20.8, -9.8, 3.4), (24, -1.2, 2.5)), (n + 1, (22.6, -10.4, 3.2), (26, -1, 2.7))], n, 27, .002); finish(**S.look, fog_end=60, bloom=.45, steps=2)
