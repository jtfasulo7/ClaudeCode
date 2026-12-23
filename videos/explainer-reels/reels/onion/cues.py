# Onion reel. Every hit is something seen landing, cutting, bursting or lighting. The whoosh marks a dive (mix.py caps it).
END = 48.76
bed("room", 0, END, .2, .05, 1.0)
music("drone", 0, END, .09, .3, 1.2)


def clicks(start, n, gap, gain=.1):
    for i in range(n): hit("tick", start + i * gap, gain, cut=.05, fade=.02)


def chop(when, gain=.45):
    hit("thud", when, gain); clicks(when + .03, 7, .045, gain * .3)


hit("lowhit", 0.0, .38); hit("thud", 0.02, .25)              # the onion comes up to the eye
for when in (5.75, 9.65, 12.55, 16.05, 20.4, 23.1, 29.45, 32.4, 37.0, 41.7): hit("whoosh", when, .08)
chop(3.1, .6)                                             # the cut
hit("lowhit", 3.6, .28)                                    # cry
hit("button", 6.6, .3)                                    # not the smell
chop(7.25, .4); bed("wind", 7.4, 9.8, .05, .4, .5)        # gas climbs
chop(9.0, .4)
bed("pulse", 9.85, 10.9, .06, .2, .2); hit("thud", 10.9, .35)  # the drawer runs out and stops
clicks(10.0, 10, .1, .1)                                  # cutlery rattles
hit("ring", 12.0, .1, cut=.6, fade=.3)                    # the knife comes out
clicks(13.0, 9, .13, .12)                                 # each layer is traced
hit("button", 15.35, .35)                                 # the balloon
hit("thud", 16.55, .3)                                    # the edge lands on the skin
bed("pulse", 17.6, 19.55, .12, 1.4, .05)                  # pressure builds
hit("thud", 19.6, .6); hit("lowhit", 19.6, .32); clicks(19.63, 22, .04, .12)  # it bursts
bed("wind", 20.3, 23.3, .08, .5, .5)                      # flying with the mist
hit("lowhit", 21.95, .25)                                  # 90
clicks(24.4, 8, .06, .1)                                  # the cells spill
hit("button", 24.95, .3); hit("button", 25.3, .3)         # two enzymes
clicks(26.3, 14, .09, .09); hit("tick", 26.35, .3)        # the first one works
hit("tick", 27.65, .3); hit("lowhit", 28.5, .25)          # and the second: gas
bed("wind", 28.4, 30.6, .06, .6, .5)
hit("lowhit", 30.45, .25)                                  # it reaches the eye
bed("pulse", 30.5, 31.6, .06, .2, .3)                      # the nerves light
clicks(31.3, 10, .11, .09)                                # tears
hit("thud", 32.55, .3); bed("wind", 32.5, 34.6, .05, .3, .1)  # the fridge
hit("thud", 35.6, .45); clicks(35.65, 20, .05, .1)        # cold sprays more
hit("ring", 37.55, .1, cut=.8, fade=.5); hit("thud", 38.85, .2)  # the sharp blade glides
hit("thud", 38.98, .3)                                    # side by side
hit("tick", 40.05, .3); clicks(40.05, 40, .0105, .12); hit("lowhit", 40.1, .28)  # one drop, forty drops
hit("thud", 44.1, .25); hit("lowhit", 44.65, .4)          # the knife sets it off
for when in (46.55, 46.85, 47.15, 47.6): hit("thud", when, .32)  # chopping
