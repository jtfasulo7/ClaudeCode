"""Today: the steel arch over the ruin, then inside it. arch(): 1 unit = 10 m. inside(): metres."""
from kit import *
rnd = random.Random(91); U = rnd.uniform


def arch(S):
    """The arch slides over the ruin as it really did, on rails, then the light goes grey over it."""
    n = S.n; fresh(n); covers = S.f('covers'); skin = mat('skin', (.46, .48, .50), .36, .6, bump=.012, size=.5, dirt=.05, streak=0); rib = mat('rib', (.24, .25, .27), .45, .7, bump=.05, size=1, dirt=.3); conc = mat('conc', (.26, .255, .24), .85, bump=.35, size=1.6, dirt=.5); dark = mat('dark', (.045, .047, .05), .6, .3, bump=.2, size=.8, dirt=.4); rust = mat('rust', (.20, .085, .035), .8, .3, bump=.4, size=.7, dirt=.5); ground = mat('ground', (.13, .125, .105), .9, bump=.6, size=2.2, dirt=.5); snow = mat('grass', (.10, .115, .06), .95, bump=.9, size=.9, dirt=.5)
    box('ground', (400, 400, .2), (0, 60, -.1), snow, 0); box('apron', (46, 44, .03), (0, 6, .015), ground, 0); boxes('rails', [((s * 12.6, 6, .08), (.9, 44, .16)) for s in (-1, 1)], conc, .02); boxes('slabs', [((U(-18, 18), U(-9, -3), .035), (U(1, 3), U(1, 3), .02)) for _ in range(40)], conc, 0)
    # Profile: 25.7 wide and 10.8 tall, standing upright at the feet
    prof = [(-12.85 * math.copysign(abs(math.cos(a)) ** .78, math.cos(a)), 10.8 * math.sin(a) ** .80) for a in [i / 72 * math.pi for i in range(73)]]; L = 16.2; rig = place('arch', None); rows = 28
    for th, m, name in ((0, skin, 'shell'), (-.35, rib, 'lining')):
        v = [(x * (1 + th / 12.85), -L / 2 + j / rows * L, max(0, z * (1 + th / 10.8))) for j in range(rows + 1) for x, z in prof]; k = len(prof); o = obj(name, v, [(j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i) for j in range(rows) for i in range(k - 1)], m, parent=rig); soft(o, 30)
    ribs = []
    for j in range(rows + 1):
        y = -L / 2 + j / rows * L; ribs += [((prof[i][0] * 1.002, y, prof[i][1] * 1.002 + .004), (prof[i + 1][0] * 1.002, y, prof[i + 1][1] * 1.002 + .004), .022) for i in range(len(prof) - 1)]
    ribs += [((prof[i][0] * 1.002, -L / 2, prof[i][1] * 1.002), (prof[i][0] * 1.002, L / 2, prof[i][1] * 1.002), .014) for i in range(0, 73, 3)]; tubes('ribs', ribs, rib, 6, parent=rig)
    # Front face: recessed wall around an opening shaped to the old building
    wall = []
    for i in range(-21, 22):
        x = i * .6; t = min(1, abs(x) / 12.85); top = 10.8 * (max(0, 1 - t ** (2 / .78))) ** (.80 / 2) - .12; low = 6.6 if abs(x) < 4.4 else 3.6 if abs(x) < 8.2 else 0
        if top > low + .1: wall.append(((x, -L / 2 + .5, (top + low) / 2), (.585, .12, top - low)))
    back = []
    for i in range(-21, 22): x = i * .6; t = min(1, abs(x) / 12.85); top = 10.8 * (max(0, 1 - t ** (2 / .78))) ** .40 - .12; back.append(((x, L / 2 - .3, top / 2), (.6, .12, max(.02, top))))
    boxes('back', back, dark, 0).parent = rig
    boxes('face', wall, skin, .01).parent = rig; boxes('faceband', [((0, -L / 2 + .42, z), (w, .05, .06)) for z, w in ((7.6, 17), (8.8, 13.4), (9.8, 8.6))], rib, 0).parent = rig; tubes('trim', [((prof[i][0], -L / 2, prof[i][1]), (prof[i + 1][0], -L / 2, prof[i + 1][1]), .13) for i in range(72)], rib, 10, parent=rig)
    drive(rig, 'location', 1, n, lambda f: 6 + 19 * (1 - smooth(-18, covers + 14, f)))
    # The ruin and its hurried first cover
    boxes('ruin', [((0, 8, 1.8), (9, 9, 3.6)), ((-5.6, 8, 1.2), (3, 8, 2.4)), ((5.8, 8.4, 1.5), (3, 8, 3)), ((0, 9, 4.4), (7, 6, 1.8))], conc, .05); boxes('steps', [((x * 1.0 - 4.5, 3.4, 1.3 + .25 * (x % 3)), (.94, .9, 2.6 + .5 * (x % 3))) for x in range(10)], conc, .03); boxes('sheets', [((x * .7 - 3.5, 6.1, 4.5), (.66, .10, 1.9)) for x in range(11)], rust, .01); boxes('roofsheet', [((x * .7 - 3.5, 8.8, 5.45 + .04 * (x % 2)), (.68, 6.4, .08)) for x in range(11)], rust, .01); tubes('buttress', [((x, 2.9, 0), (x, 5.9, 3.6), .12) for x in (-3.6, -1.2, 1.2, 3.6)], dark, 8); boxes('debris', [((U(-9, 9), U(-1, 3.2), U(.02, .2)), (U(.1, .6), U(.1, .6), U(.1, .4))) for _ in range(160)], conc, .01)
    posts = [((x * 1.2, -5.5, 0), (x * 1.2, -5.5, .38), .016) for x in range(-20, 21)] + [((-24, -5.5, z), (24, -5.5, z), .006) for z in (.09, .18, .27, .36)]; tubes('fence', posts, dark, 6); tubes('masts', [((x, y, 0), (x, y, 4.6), .05) for x, y in ((-15.5, -1), (15.5, -1), (-17, 16), (17, 16))], rib, 8); v, f = [], []
    for _ in range(520):
        x, y, h = U(-90, 90), U(44, 90), U(1, 2.4)
        for k in range(4): r, z = h * (.23 - .045 * k), h * (.10 + .22 * k); b = len(v); v += [(x + math.cos(a) * r * U(.7, 1.2), y + math.sin(a) * r * U(.7, 1.2), z) for a in [i / 7 * math.tau for i in range(7)]] + [(x, y, z + h * .36)]; f += [(b + i, b + (i + 1) % 7, b + 7) for i in range(7)]
    obj('trees', v, f, mat('tree', (.022, .034, .020), .95)); boxes('people', [((x, y, .085), (.035, .03, .17)) for x, y in ((-3.2, -3.8), (-3.05, -3.7), (2.2, -4.2))], dark, .01)
    lamp('SUN', (0, 0, 0), (1, .80, .58), 4.6, .02).rotation_euler = (math.radians(64), 0, math.radians(-48)); sky((.52, .47, .42), (.085, .14, .23), .62, bend=.55); air((160, 120, 16), (0, 30, 7), .0042, (.85, .9, 1), patchy=(.06, .3, .75), drift=(5, 0, 0), n=n, top=(.5, 15))
    camera([(1, (-10.5, -19, 1.6), (-.4, 5, 4.4)), (n + 1, (-6.4, -17.5, 2.0), (.1, 5, 4.9))], n, 29, .0012); finish(**S.look, fog_end=150, bloom=.25)


def inside(S):
    """Under the arch: the shattered hall, the lid still hanging on edge over the pit, and a glow below."""
    n = S.n; fresh(n); conc = mat('conc', (.16, .155, .14), .88, bump=.7, size=1.2, dirt=.55, streak=.35); steel = mat('steel', (.12, .115, .11), .5, .8, bump=.3, size=.7, dirt=.6); rust = mat('rust', (.17, .07, .03), .8, .35, bump=.5, size=.5, dirt=.6); lava = mat('lava', (.030, .026, .024), .34, .1, bump=.9, size=.7, dirt=.4); dust = mat('dustm', (.22, .21, .19), .95, bump=.5, size=.9, dirt=.3)
    R = 8.5; k, rings = 72, [(21, .4), (12, 0), (9.6, -.5), (9.2, -6), (9.8, -14), (9, -22)]; v = [(r * (1 + (U(-.05, .05) if 0 < j < 5 else 0)) * math.cos(i / k * math.tau), r * (1 + (U(-.05, .05) if 0 < j < 5 else 0)) * math.sin(i / k * math.tau), z + U(-.25, .25)) for j, (r, z) in enumerate(rings) for i in range(k)]; obj('pit', v, [(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i) for j in range(len(rings) - 1) for i in range(k)], conc)
    # The lid came down nearly on edge, about fifteen degrees from upright, trailing its channels
    lid = place('lid', None, at=(.8, 2.2, 1.2)); lid.rotation_euler = (math.radians(75), 0, math.radians(24)); tubes('drum', [((0, 0, -1.5), (0, 0, 1.5), R * .93)], steel, 96, parent=lid, bevel=.08); tubes('lip', [((0, 0, .7), (0, 0, 1.2), R * .95)], rust, 96, parent=lid, bevel=.04); st = []
    for _ in range(230): a, r = U(0, math.tau), math.sqrt(rnd.random()) * R * .86; x, y, l = math.cos(a) * r, math.sin(a) * r, U(.6, 5.5); st.append(((x, y, 1.4), (x + U(-.35, .35) * l * .3, y + U(-.35, .35) * l * .3, 1.4 + l), .085))
    tubes('stubs', st, rust, 9, parent=lid); hang = []
    for _ in range(26): a = U(0, math.tau); p = lid.matrix_basis @ Vector((math.cos(a) * R * .9, math.sin(a) * R * .9, 1.2)); hose('cable', [p, p + Vector((U(-.5, .5), U(-.5, .5), -U(1, 3))), p + Vector((U(-1, 1), U(-1, 1), -U(3, 7)))], U(.02, .05), rust)
    for _ in range(420):
        a, r = U(0, math.tau), U(8.6, 19); s = U(.12, 1.1) ** 1.3; o = box('rubble', (s * U(.7, 1.8), s * U(.6, 1.3), s * U(.3, .9)), (math.cos(a) * r, math.sin(a) * r, U(.1, .7)), rnd.choice([conc, conc, dust, rust]), .02 if s > .4 else 0); o.rotation_euler = (U(-.8, .8), U(-.8, .8), U(0, 6))
    boxes('walls', [((x * 2.1, 19 + U(-.4, .4), h / 2), (2.05, .8, h)) for x, h in [(i - 9, U(6, 17)) for i in range(19)]] + [((s * 19, y * 2.1, h / 2), (.8, 2.05, h)) for s in (-1, 1) for y, h in [(i - 3, U(7, 16)) for i in range(11)]], conc, .05); tubes('beams', [((U(-17, 17), U(4, 18), U(9, 16)), (U(-17, 17), U(4, 18), U(2, 12)), U(.08, .2)) for _ in range(34)], rust, 8)
    # New arch lining far above, with the light that gets in
    tubes('lining', [((x, y, 34), (x + 4, y, 34), .14) for x in range(-24, 24, 4) for y in range(-18, 24, 4)] + [((x, -20, 34), (x, 24, 34), .16) for x in range(-24, 25, 4)], steel, 8); box('liner', (70, 70, .3), (0, 0, 35), mat('liner', (.10, .11, .12), .6), 0)
    # Fuel, melted and frozen like candle wax, still warm in the dark below
    ember = light_mat('ember', (1, .20, .03), 1); power(ember, [(f, 1.3 + .4 * math.sin(f * .11)) for f in range(1, n + 2, 4)])
    for _ in range(150): a, r = U(0, math.tau), 8.8 * math.sqrt(rnd.random()); s = U(.5, 1.9); ball('lava', s, lava, (math.cos(a) * r, math.sin(a) * r, -17.6 + U(-.2, .3)), sub=3, squash=(1.3, 1.1, U(.25, .55)))
    cr = []
    for _ in range(60): a, r = U(0, math.tau), 7 * math.sqrt(rnd.random()); p = Vector((math.cos(a) * r, math.sin(a) * r, -17.15)); q = p + Vector((U(-1, 1), U(-1, 1), U(-.1, .2))); cr.append((p, q, U(.02, .06)))
    tubes('cracks', cr, ember, 6); lathe('melt', [(0, -17.8), (9.5, -17.8)], light_mat('melt', (1, .12, .012), .42), seg=40); glow = [(f, 2600 + 700 * math.sin(f * .11)) for f in range(1, n + 2, 4)]; lamp('POINT', (0, -1, -13.5), (1, .30, .07), glow, 2.5); lamp('POINT', (-2, -3, -5), (1, .30, .07), [(f, e * .28) for f, e in glow], 2)
    for x, y, e in ((-9, 8, 1), (6, 14, .7)): lamp('SPOT', (x, y, 33), (.70, .84, 1), 24000 * e, .5, to=(x * .25 + .5, 1, 0), spot_size=.42, spot_blend=.5)
    lamp('AREA', (0, -16, 22), (.45, .60, .85), 1300, 12, to=(0, 3, 0)); sky((.012, .016, .022), (.012, .016, .022), .6); motes = light_mat('mote', (.8, .85, .9), .8); me = ball('mote', 1, motes, (0, 0, -80), sub=1).data
    for _ in range(170):
        o = place('mote', me); o.scale = (U(.008, .02),) * 3; p = (U(-7, 7), U(-13, 6), U(-6, 12)); ph = U(0, 6)
        for i in range(3): drive(o, 'location', i, n, lambda f, i=i, p=p, ph=ph: p[i] + .25 * math.sin(f * .02 + ph + i * 2) + (.004 * f if i == 2 else 0))
    air((44, 44, 52), (0, 0, 8), .012, (.85, .9, 1), patchy=(.10, .32, .7), drift=(2, 0, 1), n=n)
    camera([(1, (-5.5, -16.5, 11.5), (.4, 2, 3.4)), (n * .45, (-3.4, -11.5, 9.2), (.2, .6, -1)), (n + 1, (-1.8, -7.4, 5.6), (.1, -.6, -12))], n, 25, .0015, clip=200); finish(**S.look, fog_end=60, bloom=.5)
