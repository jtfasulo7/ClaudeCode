"""The football film: three plays, each on its own clock (0 = the snap), filmed shot by shot. Places in yards: x across, y downfield from the ball."""
from gridiron import *

OL = {'obrown': (-2.85, -1.0), 'fairchild': (-1.42, -.75), 'karras': (0, -.48), 'risner': (1.42, -.75), 'mims': (2.85, -1.0)}
LINE = {**OL, 'gesicki': (4.25, -.95), 'burrow': (0, -5), 'brown': (-1.35, -5), 'chase': (-17, -.7), 'higgins': (17, -.7), 'young': (9.5, -1.4)}
FRONT = {'williams': (-1.95, .85), 'clark': (.75, .85), 'ezeiruaku': (-4.0, .9), 'gary': (3.9, .9)}
BACK = {'james': (2.9, 4.6), 'winters': (-1.8, 4.6), 'downs': (9.3, 5), 'porter': (-16.6, 6), 'durant': (16.6, 6.5), 'thompson': (-7.5, 13), 'hooker': (7.5, 13)}
WHERE = {**LINE, **FRONT, **BACK}
STANCE = {**{k: 'three' for k in list(OL) + list(FRONT)}, 'karras': 'center', 'gesicki': 'three', 'burrow': 'call', 'brown': 'ready', 'chase': 'split', 'higgins': 'split', 'young': 'split', **{k: 'ready' for k in BACK}}


def make(moves):
    """moves: {name: (way after the snap, acts after the snap)}. Everyone else holds the stance."""
    out = {}
    for k, (x, y) in WHERE.items():
        way, acts = moves.get(k, ([], [])); pre = [w for w in way if w[0] < 0]; way = [w for w in way if w[0] >= 0]
        start = pre if pre else [(-9, x, y)]; last = start[-1]; out[k] = Player(k, start + [(0, *last[1:])] + way, [(-9, STANCE[k])] + ([(-.35, 'gun')] if k == 'burrow' else []) + acts)
    return out


def run_play():
    return make({
        'karras': ([(.5, .15, .25), (1.6, -.25, 1.2), (3, -.6, 2.2)], [(0, 'snap'), (.3, 'block', -14)]), 'risner': ([(.5, 1.15, .1), (1.6, .75, 1.05), (3, .35, 2.1)], [(0, 'block', 22)]), 'clark': ([(.5, .55, 1.15), (1.6, .1, 2.1), (3, -.3, 3.1)], [(0, 'fend')]),
        'mims': ([(.5, 3.2, -.25), (1.6, 4.1, .55), (3, 4.7, 1.2)], [(0, 'block', -38)]), 'gary': ([(.5, 3.95, .6), (1.6, 4.75, 1.3), (3, 5.4, 1.9)], [(0, 'fend', -38)]),
        'fairchild': ([(.5, -1.6, -.05), (1.6, -1.9, .7), (3, -2.2, 1.3)], [(0, 'block', 8)]), 'williams': ([(.5, -1.8, .85), (1.6, -2.1, 1.6), (3, -2.4, 2.2)], [(0, 'fend', 8)]), 'obrown': ([(.5, -3.3, -.2), (1.6, -3.9, .3), (3, -4.2, .8)], [(0, 'block', 20)]), 'ezeiruaku': ([(.5, -3.75, .65), (1.6, -4.25, 1.15), (3, -4.5, 1.6)], [(0, 'fend', 20)]),
        'gesicki': ([(.6, 4.1, 1.2), (1.5, 3.6, 4.0), (3, 2.7, 5.4)], [(0, 'run'), (1.35, 'block', 14)]), 'james': ([(.5, 3.0, 4.5), (1.5, 3.4, 4.85), (3, 2.4, 6.2)], [(.3, 'shuffle'), (1.2, 'fend', 14)]), 'winters': ([(.5, -1.6, 4.4), (1.5, .2, 4.4), (2.4, 1.1, 5.2), (3.2, 2.5, 7.4), (4.4, 4.6, 12.3)], [(.3, 'shuffle'), (1.5, 'run')]),
        'burrow': ([(.4, 0, -5.1), (1.1, .1, -5.15), (2, -.7, -6.3), (3.5, -2.2, -7.3)], [(.12, 'gun'), (.55, 'give'), (1.4, 'back')]), 'brown': ([(.35, -1.25, -4.95), (.95, .0, -4.35), (1.45, 1.3, -2.6), (1.9, 2.1, -.6), (2.25, 2.35, 1.4), (2.75, 3.6, 4.0), (3.4, 5.6, 8.0), (4.3, 7.2, 14.2), (4.8, 7.6, 15.6), (7, 7.7, 15.8)], [(.2, 'run'), (1.02, 'carry'), (4.45, 'slide')]),
        'chase': ([(.6, -16.4, 2.2), (1.5, -16.2, 5), (4.5, -14, 9)], [(0, 'run'), (1.3, 'block', 0)]), 'porter': ([(1.5, -16.3, 5.9), (4.5, -14, 9.9)], [(1.1, 'fend', 0)]), 'higgins': ([(.6, 16.4, 2.2), (1.5, 16.2, 5.4), (4.5, 14.8, 8.8)], [(0, 'run'), (1.3, 'block', 10)]), 'durant': ([(1.5, 16.2, 6.35), (4.5, 14.7, 9.7)], [(1.1, 'fend', 10)]),
        'young': ([(.8, 9.4, 2.2), (1.4, 9.2, 4.1), (4.5, 9.6, 6.6)], [(0, 'run'), (1.1, 'block', -5)]), 'downs': ([(1.4, 9.1, 4.95), (4.5, 9.6, 7.5)], [(.9, 'fend', -5)]),
        'thompson': ([(1, -7.2, 12.8), (2.5, -2.5, 12), (4.3, 5.4, 14.2), (4.8, 6.8, 15.0)], [(.5, 'shuffle'), (1.2, 'run'), (4.45, 'tackle')]), 'hooker': ([(1, 7.6, 12.8), (2.5, 8.0, 13.6), (4.2, 8.2, 15.4), (4.8, 8.2, 16.3)], [(.4, 'shuffle'), (4.2, 'tackle')])})


def pass_play(rush=False):
    wall = {'obrown': (-3.3, -3.7, 26), 'fairchild': (-1.55, -2.5, 8), 'karras': (0, -2.2, 0), 'risner': (1.55, -2.5, -8), 'mims': (3.3, -3.8, -26)}; pair = {'obrown': 'ezeiruaku', 'fairchild': 'williams', 'risner': 'clark', 'mims': 'gary'}; m = {}
    for k, (x, y, a) in wall.items():
        x0, y0 = OL[k]; m[k] = ([(.7, mix(x0, x, .6), mix(y0, y, .6)), (1.6, x, y), (3.2, x * 1.02, y - .35), (5, x * 1.02, y - .6)], [(0, 'snap'), (.25, 'fend', a)] if k == 'karras' else [(0, 'fend', a)])
        if k in pair: dx, dy = -math.sin(R(a)) * .98, math.cos(R(a)) * .98; m[pair[k]] = ([(.35, FRONT[pair[k]][0], .35), (.8, mix(x0, x, .65) + dx, mix(y0, y, .65) + dy), (1.6, x + dx, y + dy), (3.2, x * 1.02 + dx, y - .35 + dy), (5, x * 1.02 + dx, y - .6 + dy)], [(0, 'run'), (.45, 'block', a)])
    m.update({
        'burrow': ([(.35, 0, -5.1), (1.2, 0, -7.4), (1.8, .05, -7.5), (2.4, .05, -6.9), (4, .05, -6.7)], [(.12, 'gun'), (.45, 'back'), (1.15, 'hold'), (2.0, 'cock'), (2.34, 'loose'), (2.55, 'follow'), (3.2, 'stand')]), 'brown': ([(.5, -1.6, -5), (1.2, -2.6, -4.9), (2.4, -6.5, -2.5), (4.5, -8, 1)], [(.4, 'shuffle'), (1.2, 'run')]),
        'chase': ([(.5, -17.2, 1.8), (1.2, -17.8, 6.8), (2.4, -17.5, 16.6), (3.6, -15.6, 26.2), (4.0, -14.7, 29.0), (4.35, -14.1, 30.8), (4.8, -13.8, 31.9), (6.5, -13.8, 32.0)], [(0, 'run'), (3.62, 'reach'), (3.86, 'dive'), (4.42, 'slide')]), 'porter': ([(.4, -16.8, 6.8), (1.2, -16.9, 9.4), (2.4, -16.5, 16.4), (3.6, -14.7, 24.6), (4.3, -13.4, 29.1), (5.2, -12.6, 30.6)], [(0, 'back'), (1.05, 'run'), (3.9, 'reach'), (4.2, 'tackle')]),
        'higgins': ([(.5, 17, 1.8), (1.2, 17, 7.4), (1.65, 16.2, 10.6), (2.1, 12.8, 11.6), (3.6, 1.0, 12.6), (5, -5, 13)], [(0, 'run')]), 'durant': ([(.5, 16.8, 7.6), (1.3, 16.9, 11), (1.8, 16.0, 12.3), (2.4, 12.4, 12.7), (3.6, 3, 13.7), (5, -3.4, 14)], [(0, 'back'), (1.3, 'run')]),
        'young': ([(.8, 9.8, 2.6), (1.5, 11.2, 4.6), (3.5, 19.5, 5.4), (5, 21, 5.6)], [(0, 'run')]), 'downs': ([(.8, 9.5, 5.8), (1.5, 10.6, 6.4), (3.5, 18.2, 6.6), (5, 19.8, 6.7)], [(0, 'back'), (1.2, 'run')]),
        'gesicki': ([(.8, 4.4, 3.2), (1.45, 4.5, 6.4), (1.9, 4.3, 6.3), (5, 4.1, 5.7)], [(0, 'run'), (1.6, 'ready', 180)]), 'james': ([(1, 3.6, 6.4), (1.7, 4.0, 7.6), (5, 3.8, 7.0)], [(0, 'back'), (1.6, 'ready', 0)]), 'winters': ([(1, -2.6, 5.6), (2.4, -5, 4), (4.5, -7, 2.6)], [(0, 'back'), (1.3, 'run')]),
        'thompson': ([(-9, -7.5, 13), (-4.2, -7.3, 12.8), (-1.2, -3.4, 7.4), (1, -2, 6.5), (3, -1.2, 9.5), (5, -1, 10)], [(-4.2, 'run'), (-1.5, 'ready'), (.4, 'back')]), 'hooker': ([(-9, 7.5, 13), (-4.2, 7.4, 13), (-1.2, 2.5, 14.5), (1, 2.8, 15.6), (2.4, 4.6, 15.4), (3.6, 1.2, 16), (5, -5, 21)], [(-4.2, 'shuffle'), (-1.4, 'ready'), (.2, 'back'), (2.4, 'run')])}); 
    if rush: m['fairchild'] = ([(.5, -1.6, -1.6), (1.1, -2.6, -2.0), (4, -2.7, -2.0)], [(0, 'fend'), (.8, 'flat')]); m['williams'] = ([(.35, -1.8, .2), (1.2, -1.6, -1.9), (1.9, -.95, -4.5), (2.3, -.35, -6.0), (3, 0, -6.9)], [(0, 'run'), (1.95, 'reach')])
    return make(m)


def bad_play():
    return make({
        'karras': ([(.6, .1, .2), (3, .1, .3)], [(0, 'snap'), (.5, 'hipshands')]), 'fairchild': ([(.5, -1.5, -.4), (3, -1.5, -.4)], [(.1, 'stand'), (1.2, 'hipshands')]), 'risner': ([(.5, 1.9, -.5), (2.5, 2.2, -.4)], [(0, 'block', -80)]), 'mims': ([(.5, 2.9, -.55), (2.5, 3.15, -.45)], [(0, 'block', 80)]), 'obrown': ([(.5, -2.9, -.6), (3, -2.9, -.6)], [(0, 'ready'), (.45, 'flat')]),
        'williams': ([(.6, -.75, -1.6), (1.1, .35, -3.5), (1.4, .85, -4.1), (1.8, 1.05, -5.0), (4, 1.05, -5.1)], [(0, 'run'), (1.15, 'tackle'), (1.62, 'smother')]), 'clark': ([(.6, .85, -1.4), (1.3, 1.6, -3.4), (2.2, 1.9, -4.0), (4, 2.0, -4.1)], [(0, 'run'), (1.9, 'ready')]), 'gary': ([(.7, 4.4, -2.2), (1.4, 3.0, -4.6), (2.2, 2.7, -5.6), (4, 2.7, -5.7)], [(0, 'run'), (2.0, 'ready')]), 'ezeiruaku': ([(.7, -4.3, -2.2), (1.4, -2.4, -4.2), (2.4, -1.3, -5.0), (4, -1.2, -5.1)], [(0, 'run'), (2.2, 'ready')]),
        'burrow': ([(.4, 0, -5.1), (1.1, -.1, -5.2), (2, -1.2, -6.6), (4, -1.5, -7)], [(.12, 'gun'), (.55, 'give'), (1.35, 'back'), (2.3, 'hipshands')]), 'brown': ([(.35, -1.25, -4.95), (.95, .0, -4.4), (1.28, .85, -4.5), (1.7, 1.05, -5.4), (4, 1.05, -5.6)], [(.2, 'run'), (1.02, 'carry'), (1.32, 'flat')]),
        'gesicki': ([(1, 4.4, -.2), (3, 4.5, .2)], [(0, 'stand')]), 'chase': ([(2, -16.6, 3)], [(0, 'stand')]), 'higgins': ([(2, 16.6, 3)], [(0, 'stand')]), 'james': ([(1.5, 2.5, 1.6), (3, 2.4, -1)], [(0, 'run')]), 'winters': ([(1.5, -1.4, 1.4), (3, -1, -1.2)], [(0, 'run')])})


HELD = (0, .05)
def carried(P, play):
    """Where the ball is at every moment of a play."""
    qb, rb, wr = P['burrow'], P['brown'], P['chase']; spot = Vector((0, .02 * YD, .088)); both = lambda t: (qb.hand(t, 'L', .09) + qb.hand(t, 'R', .09)) / 2
    def track(t):
        if t < .02: return spot, (0, 1, .05), 0
        if t < .34: return arc(spot, both(.34), t, .02, .34, .12), (0, -1, .25), t * 5
        if play == 'pass':
            if t < 2.0: return both(t), (.75, .2, .5), 0
            if t < 2.42: return both(2.0).lerp(qb.hand(t, 'R', .12), smooth(2.0, 2.15, t)) + Vector((0, 0, .03)), (-.35, .9, .25), 0
            a = qb.hand(2.42, 'R', .12); b = (wr.hand(4.2, 'L', .10) + wr.hand(4.2, 'R', .10)) / 2
            if t < 4.2: p, q = arc(a, b, t, 2.42, 4.2), arc(a, b, t + .02, 2.42, 4.2); return p, q - p, t * 9
            return (wr.hand(t, 'L', .10) + wr.hand(t, 'R', .10)) / 2, (1, .3, 0), 0
        if t < .95: return both(t), (.8, .3, .2), 0
        if t < 1.12: return both(t).lerp(rb.tuck(t), smooth(.95, 1.12, t)), (.5, .8, 0), 0
        if play == 'run' or t < 1.42: return rb.tuck(t), (.15, .9, .35), 0
        a = rb.tuck(1.42); u = t - 1.42; w = (.75, .5, .34, .22, .14); z = .085; g = u  # knocked loose: shrinking bounces, then a wobble
        for i, d in enumerate(w):
            if g < d: h = (1.1, .34, .16, .07, .03)[i]; z += 4 * h * (g / d) * (1 - g / d) + (max(0, a.z - .085) * (1 - g / d) ** 2 if not i else 0); break
            g -= d
        s = 1 - math.exp(-u * 1.15); return Vector((a.x + 1.0 * s, a.y - 3.9 * s, z)), (math.cos(u * 7 * math.exp(-u * .5)), math.sin(u * 5 * math.exp(-u * .5)), .9 * math.exp(-u * 1.2) * math.sin(u * 13)), u * 1.2 * math.exp(-u * .7)
    return track


def V(x, y, z): return (x * YD, y * YD, z)


def stage(S, play, beats, near, who=None, day=False):
    """Stadium, players and ball. beats: (frame, play second) pairs; the clock eases between them, so equal seconds freeze the play."""
    kit_n = S.n; fresh(kit_n); P = {'run': run_play, 'pass': pass_play, 'bad': bad_play, 'rush': lambda: pass_play(True)}[play](); c = path(beats) if len(beats) > 1 else (lambda f: beats[0][1]); who = who or list(WHERE); stadium(near, day=day)
    for k, r in cast(who).items(): animate(r, P[k], kit_n, c)
    football(kit_n, c, carried(P, 'pass' if play == 'rush' else play))
    if day: daylight()
    else: floodlights(1.0, kit_n)
    return P, c


def daylight():
    lamp('SUN', (0, 0, 0), (1, .93, .82), 4.2, .01).rotation_euler = (R(48), 0, R(50)); sky((.55, .66, .80), (.10, .24, .55), .75)


def done(S, **k): finish(**{**dict(exposure=.35, bloom=.22, threshold=1.6, fog_end=160), **k}, **S.look)


# ---------- shots ----------
def cold(S):
    """Slow motion from behind: the pocket is closing on Burrow."""
    n = S.n; P, c = stage(S, 'rush', [(1, 1.3), (n, 2.25)], (-5, 5, -12, 0))
    camera([(1, V(-1.75, -10.5, 1.15), V(-.55, -6.0, 1.25)), (n, V(-1.4, -10.0, 1.0), V(-.12, -6.2, 1.3))], n, 32, .003, fstop=2.8, focus=[(1, 3.2), (n, 3.0)]); done(S)


def read(S):
    """Over the quarterback's shoulder, then up until both safeties show."""
    n = S.n; a, b, d = S.f('two'), S.f('fewer'), S.f('he', 2); P, c = stage(S, 'run', [(1, -7.5), (n, -3.6)], (-5, 5, -11, 4))
    for k in ('thompson', 'hooker'): ring(n, c, P[k], ICE, a, b + 14, 1.1, power_=7, size=.95)
    for i, k in enumerate(('williams', 'clark', 'gary', 'ezeiruaku', 'james', 'winters')): ring(n, c, P[k], GOLD, b + i * 3, n + 9, .62, tag=False)
    camera([(1, V(1.3, -8.4, 1.75), V(0, 3, 1.35)), (a - 8, V(1.1, -8.2, 1.9), V(0, 4, 1.4)), (a + 30, V(0, -11.5, 7.4), V(0, 7, .4)), (b + 20, V(0, -9.6, 5.2), V(0, 2.6, .5)), (n, V(-.6, -9.0, 4.4), V(0, 1.6, .6))], n, [(1, 32), (a, 32), (a + 30, 25), (n, 32)], .002); done(S)


def signals(S):
    """Burrow calls it from the front, the snap flies past, the handoff."""
    n = S.n; s, h = S.f('snaps'), S.f('handoff'); P, c = stage(S, 'run', [(1, -2.1), (s - 2, -.03), (s + 1, .02), (h, .98), (n, 1.22)], (-5, 5, -9, 3))
    camera([(1, V(-2.1, -2.9, 1.5), V(0, -5, 1.55)), (s - 14, V(-.6, -2.2, 1.15), V(0, -4.8, 1.25)), (s + 10, V(1.5, -1.9, 1.1), V(-.25, -4.8, 1.1)), (n, V(3.5, -2.7, 1.15), V(.25, -4.7, 1.1))], n, 30, .004, fstop=4); done(S)


def freeze(S):
    """Time stops. The camera swings round the line: double team, then the edge."""
    n = S.n; k, m = S.f('karras', 1), S.f('mims'); P, c = stage(S, 'run', [(1, 1.2), (S.f('freeze') + 3, 1.5), (n + 5, 1.5)], (-5, 7, -8, 6))
    for q, col, a, b in (('karras', ORANGE, k, m + 6), ('risner', ORANGE, S.f('risner'), m + 6), ('clark', ICE, S.f('kenny'), m + 6), ('mims', ORANGE, m, n + 9), ('gary', ICE, m + 12, n + 9)): ring(n, c, P[q], col, a, b, .55, power_=8, size=.34, shift={'karras': -.35, 'risner': .4, 'gary': 1.1, 'mims': -.4}.get(q, 0))
    camera([(1, V(-3.0, -5.2, 1.3), V(.3, -3.0, 1.1)), (k, V(-1.6, -4.4, 3.0), V(.4, 1.0, .7)), (m - 8, V(.4, -3.6, 3.1), V(.45, 1.4, .6)), (m + 22, V(3.2, -4.4, 2.9), V(4.1, .8, .7)), (n, V(3.3, -4.6, 3.1), V(3.8, .8, .7))], n, 30, .0015); done(S)


def gap(S):
    """From behind Brown: the lane between the blocks lights up."""
    n = S.n; g = S.f('gap'); s = S.f('second'); P, c = stage(S, 'run', [(1, 1.5), (s, 1.5), (n, 1.62)], (-4, 8, -7, 7))
    trail(n, [(1.3, -2.2), (2.1, -.6), (2.35, 1.4), (3.6, 4.0), (5.0, 7.0)], GOLD, g - 6, g + 14, width=.16, strength=6)
    camera([(1, V(1.6, -6.6, 3.2), V(2.6, 1.0, .6)), (g + 12, V(1.0, -5.2, 2.0), V(2.4, 1.4, .8)), (n, V(.7, -4.6, 1.7), V(2.4, 1.5, .9))], n, 28, .002); done(S)


def burst(S):
    """Through the hole towards the lens, and away."""
    n = S.n; cut, y = S.f('cuts'), S.f('yards'); P, c = stage(S, 'run', [(1, 1.62), (cut, 2.35), (y, 4.1), (n, 4.95)], (0, 11, 0, 18))
    camera([(1, V(5.2, 7.2, 2.3), V(2.0, -.4, .9)), (cut, V(7.6, 8.6, 1.6), V(3.0, 2.6, 1.0)), (y - 12, V(12.2, 12.6, 1.0), V(6.2, 10.2, 1.0)), (n, V(12.9, 15.0, .7), V(7.6, 15.9, .55))], n, [(1, 44), (cut, 42), (y - 12, 32), (n, 32)], .006, jolts=[(S.f('yards') + 14, .006, 6)]); done(S)


def reset(S):
    """High view: a safety comes down, then the camera goes to Chase alone with his man."""
    n = S.n; a, l, m = S.f('creeps'), S.f('leaves'), S.f('man'); P, c = stage(S, 'pass', [(1, -6.2), (a - 20, -4.5), (S.f('run') + 8, -1.3), (n, -.8)], (-20, -10, -8, 8))
    ring(n, c, P['thompson'], ICE, a - 18, l, 1.1, face=0, power_=7, size=.9); ring(n, c, P['chase'], ORANGE, S.f("ja'marr"), n + 9, .7, power_=8, shift=.5); ring(n, c, P['porter'], ICE, m, n + 9, .7, power_=7)
    camera([(1, V(1, -13, 8.0), V(-1, 5, 0)), (a + 20, V(-2, -11, 7.4), V(-3.5, 8, 0)), (l - 4, V(-5, -10, 6.2), V(-5, 6, .3)), (m, V(-15.4, -5.6, 2.3), V(-16.9, 2.6, .8)), (n, V(-15.8, -5.0, 1.8), V(-16.9, 2.8, .9))], n, 30, .0015); done(S)


def keep(S):
    """Same look at the line, the snap, and Burrow drops back with the ball."""
    n = S.n; b = S.f('but'); P, c = stage(S, 'pass', [(1, -1.5), (b - 6, -.05), (b, .05), (n, 1.35)], (-5, 5, -11, 3))
    camera([(1, V(2.5, -2.7, 1.2), V(0, -4.6, 1.2)), (b, V(2.9, -3.6, 1.0), V(0, -4.6, 1.15)), (n, V(2.5, -5.0, 1.3), V(0, -7.4, 1.3))], n, 30, .004, fstop=4); done(S)


def pocket(S):
    """Above and behind: five men hold a horseshoe around him."""
    n = S.n; w = S.f('wall'); P, c = stage(S, 'pass', [(1, 1.1), (n, 1.85)], (-6, 6, -12, 2)); arcpts = [(3.9 * math.sin(R(a)), -7.0 + 4.3 * math.cos(R(a))) for a in range(-100, 101, 10)]; trail(n, arcpts, ORANGE, w - 8, w + 22, width=.10, arrow=False, strength=6)
    for i, k in enumerate(OL): ring(n, c, P[k], ORANGE, 6 + i * 4, n + 9, .55, tag=False)
    camera([(1, V(3.4, -13.2, 4.4), V(0, -5, .6)), (n, V(-2.6, -13.0, 5.4), V(0, -4.9, .5))], n, 30, .0015); done(S)


def routes(S):
    """Straight-down chalkboard view: each route draws itself as it is named."""
    n = S.n; h, g, b, r = S.f('higgins'), S.f('gesicki'), S.f('both'), S.f('runs'); P, c = stage(S, 'pass', [(1, .25), (h + 24, 1.5), (b, 1.9), (n, 2.3)], None)
    trail(n, [(17, 0), (17, 7), (16.3, 10.7), (12.8, 11.6), (3, 12.4)], ORANGE, h, h + 24, width=.16); trail(n, [(4.25, 0), (4.5, 6.3)], ORANGE, g, g + 16, width=.16); trail(n, [(-17, 0), (-17.8, 6.8), (-17.5, 16.6), (-15.6, 26.2)], GOLD, S.f('chase') - 4, r + 22, width=.26, strength=7)
    for q, col, a, e in (('higgins', ORANGE, h, b + 30), ('gesicki', ORANGE, g, b + 30), ('durant', ICE, b, b + 40), ('james', ICE, b, b + 40), ('chase', GOLD, S.f('chase') - 4, n + 9), ('hooker', ICE, b + 8, n + 9)): ring(n, c, P[q], col, a, e, 1.0, power_=7, tag=q in OFFENSE, size=1.15, shift=-2.2 if q == 'higgins' else 0)
    camera([(1, V(11, -5, 19), V(12, 5, 0)), (b, V(9, -3, 22), V(9.5, 8, 0)), (S.f('chase') + 4, V(-9, -1, 21), V(-10, 10, 0)), (n, V(-13, 3, 19), V(-14, 15, 0))], n, 30, .001); done(S, bloom=.3)


def throw(S):
    """Release beside his hand, then fly with the ball down the field."""
    n = S.n; t = S.f('throws'); e = S.f('grass'); P, c = stage(S, 'pass', [(1, 2.12), (t + 8, 2.44), (e, 3.45), (n, 3.72)], (-22, -8, 14, 34)); tr = carried(P, 'pass'); ks = [(1, V(1.9, -9.2, 1.75), V(-.1, -6.2, 1.75)), (t + 8, V(1.7, -8.8, 1.9), V(-.2, -6, 1.95))]
    for f in range(t + 22, n + 1, 14): p = tr(c(f))[0]; q = Vector(V(-14.3, 29.5, .6)); d = (q - p).normalized(); k = p - d * 1.5 + Vector((.42, 0, .42)); ks.append((f, tuple(k), tuple(p + d * 3)))
    trail(n, [(-14.9 + .9 * math.cos(R(a)), 30.2 + 1.2 * math.sin(R(a))) for a in range(0, 361, 20)], GOLD, S.f('patch') - 10, S.f('patch') + 8, width=.09, arrow=False, strength=6); camera(ks, n, 28, .003); done(S)


def catch(S):
    """Grass level, slow: full stretch."""
    n = S.n; g = S.f('got'); P, c = stage(S, 'pass', [(1, 3.72), (S.f('dives') + 4, 3.95), (g, 4.3), (n, 4.62)], (-20, -8, 24, 37))
    camera([(1, V(-11.6, 34.6, .42), V(-14.9, 28.0, 1.1)), (g, V(-11.2, 34.6, .34), V(-13.6, 31.6, .72)), (n, V(-11.0, 34.9, .36), V(-13.2, 32.5, .42))], n, 34, .004, fstop=4, jolts=[(g + 4, .008, 7)]); done(S)


def whole(S):
    """Frozen at the throw, the whole play at once: every block, every route."""
    n = S.n; b, r = S.f('block'), S.f('route'); P, c = stage(S, 'pass', [(1, 2.42), (n + 4, 2.62)], None)
    for k in OL: ring(n, c, P[k], ORANGE, b - 4, n + 9, .8, tag=False, power_=8)
    for pts, w in (([(17, 0), (17, 7), (16.3, 10.7), (12.8, 11.6), (3, 12.4)], .17), ([(4.25, 0), (4.5, 6.3)], .17), ([(9.5, 0), (9.8, 2.6), (11.2, 4.6), (18.5, 5.4)], .17), ([(-17, 0), (-17.8, 6.8), (-17.5, 16.6), (-15.6, 26.2), (-14.4, 30)], .28)): trail(n, pts, GOLD, r - 6, r + 18, width=w, strength=6)
    ring(n, c, P['chase'], GOLD, S.f('man'), n + 9, 1.3, power_=9); camera([(1, V(14, -22, 12), V(0, 5, 0)), (n, V(-4.5, -26, 20), V(-4, 10, 0))], n, 24, .001); done(S, bloom=.3)


def practice(S):
    """Daylight, empty seats, the same eleven men."""
    n = S.n; P, c = stage(S, 'bad', [(1, -3.6), (n, -.1)], (-5, 5, -11, 3), day=True); camera([(1, V(-5.6, -10.4, 2.2), V(0, -1.5, 1.0)), (n, V(-3.4, -9.4, 1.5), V(.1, -2, 1.0))], n, 30, .004); done(S, exposure=0, bloom=.08)


def fail(S):
    """Nobody blocks anybody."""
    n = S.n; h, w, b, l = S.f('handoff'), S.f('quinnen'), S.f('anybody'), S.f('loses'); P, c = stage(S, 'bad', [(1, -.02), (h + 8, .98), (w, 1.06), (S.f('nobody', 1), 1.17), (b + 12, 1.24), (l + 8, 1.5), (n, 2.5)], (-5, 5, -11, 3), day=True)
    ring(n, c, P['williams'], ICE, w - 6, b, .7, power_=14, face=0); camera([(1, V(-2.8, -8.6, 1.5), V(0, -3.8, 1.1)), (w, V(-1.6, -8.2, 1.4), V(.1, -2.8, 1.1)), (b, V(1.4, -8.8, 1.5), V(.2, -2.0, 1.0)), (l, V(3.6, -8.6, 1.1), V(.8, -4.4, .9)), (n, V(3.4, -9.6, .9), V(1.2, -5.8, .5))], n, 30, .004, jolts=[(l + 4, .012, 7)]); done(S, exposure=0, bloom=.08)


def coach(S):
    """The ball rolls to the lens; the wreckage stands about behind it."""
    n = S.n; P, c = stage(S, 'bad', [(1, 2.5), (n, 5.2)], (-3, 6, -12, -4), day=True); camera([(1, V(2.6, -10.9, .30), V(1.9, -8.0, .35)), (n, V(2.5, -11.4, .42), V(1.6, -7.6, .55))], n, 28, .004, fstop=5.6, focus=[(1, 1.6), (n, 1.9)]); done(S, exposure=0, bloom=.08)
