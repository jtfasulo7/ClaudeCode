# Onion reel. Every hit is something seen landing, cutting, bursting or lighting. The whoosh marks a whip (mix.py caps it).
END = 48.76
bed("room", 0, END, .2, .05, 1.0)
music("drone", 0, END, .09, .3, 1.2)


def clicks(start, n, gap, gain=.1):
    for i in range(n): hit("tick", start + i * gap, gain, cut=.05, fade=.02)


def chop(when, gain=.45, bits=7):
    hit("thud", when, gain); clicks(when + .03, bits, .045, gain * .3)


hit("lowhit", 0.0, .38); hit("thud", 0.05, .25)              # the onion comes up to the eye
# one soft whoosh per whip; the hard cuts (17.02, 31.18, 38.9) have none
for when in (1.62, 2.68, 3.56, 4.62, 5.98, 7.16, 8.34, 9.78, 10.88, 12.72, 14.92, 16.2, 17.82, 20.5, 22.16, 23.2, 29.28, 32.42, 34.62, 37.2, 41.85, 43.4, 45.5, 47.42):
    hit("whoosh", when - .12, .06)
chop(3.08, .6, 12)                                        # the cut
hit("lowhit", 3.64, .28); clicks(3.9, 5, .13, .08)         # cry
hit("button", 6.58, .3)                                   # the hand waves the smell away
bed("wind", 7.2, 8.4, .05, .3, .3)                        # gas climbs
chop(9.0, .5); chop(9.36, .4)                             # it only makes it when you cut
for when in (10.1, 10.36, 10.62): chop(when, .28, 4)      # making dinner
bed("pulse", 10.9, 11.36, .06, .1, .1); hit("thud", 11.36, .35); clicks(10.95, 7, .06, .1)  # the drawer runs out and stops
hit("button", 11.98, .25); hit("ring", 12.1, .1, cut=.6, fade=.3)  # the hand takes the knife
clicks(13.4, 8, .13, .11)                                 # each layer is traced
hit("button", 15.38, .3); hit("button", 15.78, .3)        # the balloon is squeezed twice
hit("ring", 16.4, .07, cut=.5, fade=.3)                   # the old edge
clicks(17.12, 8, .09, .16)                                # sawing gets nowhere
hit("thud", 18.05, .28); bed("pulse", 18.1, 19.55, .12, 1.2, .05)  # the edge pushes and pressure builds
hit("thud", 19.6, .6); hit("lowhit", 19.6, .32); clicks(19.63, 20, .04, .12)  # it bursts
bed("wind", 20.5, 23.2, .08, .4, .4)                      # flying with the mist
hit("lowhit", 21.85, .25)                                 # 90
clicks(24.5, 8, .06, .1)                                  # the cells spill
hit("button", 24.8, .3); hit("button", 25.1, .3)          # two enzymes
hit("tick", 26.1, .3); clicks(26.3, 12, .09, .09)         # the first one works
hit("tick", 27.46, .3); hit("lowhit", 28.5, .25)          # and the second: gas
bed("wind", 28.4, 30.5, .06, .6, .5)
hit("lowhit", 30.44, .25); bed("pulse", 30.5, 31.2, .06, .2, .2)  # it reaches the eye and the nerve lights
clicks(31.3, 9, .12, .09)                                 # tears
bed("wind", 32.5, 34.6, .05, .3, .1); hit("button", 32.95, .3); hit("thud", 33.86, .32)  # out of the fridge
chop(35.12, .4, 4); chop(35.92, .55, 20)                  # room temperature, then cold: cold sprays more
hit("ring", 37.5, .1, cut=.8, fade=.5); hit("thud", 38.32, .2)  # the sharp blade glides through
hit("thud", 38.92, .3)                                    # side by side
hit("tick", 40.02, .3); clicks(40.05, 40, .0105, .12); hit("lowhit", 40.14, .28)  # one drop, forty drops
hit("lowhit", 44.04, .25); chop(44.62, .6, 14)            # the knife sets it off
for when in (46.05, 46.32, 46.62, 46.92, 47.2): chop(when, .3, 4)  # chopping
