# Every lie makes you taller. Growth has one sound of its own (pop + low hit). The whoosh marks a change of set (mix.py caps it).
# The times below fit the first voice (words-v1.json). at_new() moves each one to the same word in the current voice.
_old, _new = (json.load(open(f, encoding="utf8")) for f in ("reels/lies/words-v1.json", "public/lies/words.json")); assert [w["w"] for w in _old] == [w["w"] for w in _new], "script changed: re-time the cues by hand"
at_new = lambda t: float(np.interp(t, [0] + [w["s"] for w in _old][1:] + [_old[-1]["e"] + 1.4], [0] + [w["s"] for w in _new][1:] + [_new[-1]["e"] + 1.4]))
_hit, _bed = hit, bed
def hit(name, when, *a, **k): _hit(name, at_new(when), *a, **k)
def bed(name, a, b, *r, **k): _bed(name, at_new(a), at_new(b), *r, **k)
END = 95.9
bed("room", 0, END, .2, .05, 1.0)
music("drone", 0, END, .09, 1.0, 1.4)


def clicks(start, n, gap, gain=.16):
    for i in range(n): hit("tick", start + i * gap, gain, cut=.05, fade=.02)


def grow(when, gain=.35):
    hit("button", when, gain); hit("lowhit", when, gain * .8)


hit("thud", 0.0, .6); grow(0.0, .5); clicks(.12, 9, .07, .12)      # head through the awning, bits falling
grow(1.62, .4)                                                    # taller
hit("thud", 3.95, .25)                                            # thumb lands beside the baby
for when in (4.84, 7.42, 9.2, 15.7, 17.8, 24.65, 37.9, 45.1, 53.15, 59.0, 65.4, 72.45, 74.8, 82.9, 85.12, 87.4, 90.55): hit("whoosh", when, .08)
hit("lowhit", 5.99, .5)                                           # the president's eyes open
hit("thud", 7.6, .35)                                             # stuck in the roof
bed("wind", 9.25, 11.1, .1, .2, .3)
for i in range(4): hit("thud", 9.4 + i * .42, .1)                 # wing beats
hit("tick", 11.85, .3)                                            # the ruler
hit("thud", 17.0, .15)                                            # matchbox on the step
bed("room", 17.8, 24.7, .1, .3, .3)
grow(28.14, .4)                                                   # an inch
for when in (29.07, 29.6, 30.2): hit("tick", when, .3); grow(when + .12, .28)
hit("thud", 32.32, .6); hit("lowhit", 32.32, .45); clicks(32.45, 16, .07, .13)   # through the chapel roof
hit("thud", 35.05, .3)                                            # one foot rule
hit("button", 36.6, .4)                                           # the law
for i in range(3): hit("thud", 37.35 + i * .2, .12)
clicks(39.0, 5, .22, .08)
grow(39.7, .4)                                                    # the bather
grow(42.76, .4)                                                   # "I'm fine"
for when, g in ((43.75, .4), (44.1, .45), (44.45, .5)): grow(when, g)
bed("wind", 45.1, 53.1, .08, .4, .4)
hit("button", 46.45, .3)
for when in (47.56, 47.96, 48.98): hit("tick", when, .3)
hit("ring", 52.38, .13, cut=.8, fade=.4)                          # the medal
for when in (54.7, 55.0): grow(when, .3)
grow(55.58, .45); clicks(55.6, 14, .06, .08)                      # confetti
bed("pulse", 56.7, 58.3, .1, .2, .2); hit("lowhit", 58.2, .6)     # up through the clouds
bed("wind", 57.4, 65.4, .11, .5, .3)
hit("lowhit", 60.36, .5)
bed("wind", 65.4, 72.5, .05, .4, .4)
hit("tick", 66.96, .3); hit("tick", 67.14, .22)                   # a tug on the collar
hit("ring", 68.66, .1, cut=1.0, fade=.5)                          # her lantern
bed("wind", 72.5, 74.9, .13, .15, .2)
for i in range(6): hit("tick", 72.6 + i * .38, .22)               # stitch by stitch
bed("wind", 74.9, 82.9, .04, .3, .3)
hit("lowhit", 80.61, .3)                                          # "No"
bed("wind", 82.95, 85.1, .08, .2, .2); clicks(83.0, 14, .14, .08) # letters
hit("ring", 86.52, .09, cut=1.0, fade=.6)
bed("wind", 87.4, 95.6, .06, .5, 1.2)
hit("lowhit", 92.0, .4)
hit("ring", 94.36, .12, cut=1.5, fade=1.0)
