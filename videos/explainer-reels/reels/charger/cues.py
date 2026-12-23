# Wireless charger reel. Every hit is something seen landing, clicking or lighting up. The whoosh marks a change of set (mix.py caps it).
END = 61.9
bed("room", 0, END, .2, .05, 1.0)
music("drone", 0, END, .09, 1.0, 1.2)


def clicks(start, n, gap, gain=.16):
    for i in range(n): hit("tick", start + i * gap, gain, cut=.05, fade=.02)


hit("lowhit", 0.0, .5); hit("thud", 0.0, .3)              # a charging phone with nothing touching it
for when in (11.85, 23.26, 27.34, 35.37, 42.19, 49.17, 57.48): hit("whoosh", when, .08)
hit("button", 4.35, .35)                                  # the pad's lid comes off
hit("tick", 8.24, .3); hit("button", 9.1, .3)             # the phone's back slides away
hit("tick", 12.05, .4)                                    # the switch
bed("pulse", 12.2, 17.0, .08, .3, .3)                     # current in the coil
clicks(13.6, 24, .1, .12)                                 # it flips, faster and faster
bed("pulse", 17.1, 21.9, .1, .3, .4)                      # the field
hit("lowhit", 21.98, .4); hit("ring", 21.98, .12)         # the bulb lights
hit("tick", 24.43, .5); hit("lowhit", 24.45, .3)          # Faraday's spark
hit("thud", 27.89, .4)                                    # banana
hit("thud", 28.97, .5)                                    # cactus
hit("thud", 30.38, .35)                                   # duck
bed("pulse", 32.2, 32.75, .1, .1, .2)                     # one pulse goes out
hit("button", 34.64, .4)                                  # the pad shuts off
for when in (36.39, 37.09, 39.11, 40.04, 40.9): hit("ring", when, .13, cut=.6, fade=.3)   # a tug, and the bell
hit("lowhit", 41.05, .35)                                 # stop
hit("tick", 43.5, .4); hit("thud", 43.54, .4)             # the keys land
clicks(44.6, 10, .09, .14); clicks(45.75, 6, .09, .14)    # power sent, power arrived
hit("lowhit", 46.58, .3)                                  # something is taking it
hit("button", 48.38, .4)                                  # the pad cuts out
bed("pulse", 49.4, 51.0, .05, .2, .2)                     # the glasses fill
hit("lowhit", 52.62, .4)                                  # +47%
hit("thud", 55.12, .3)                                    # the phone is set down crooked
hit("lowhit", 57.04, .45)                                 # +80%
hit("tick", 59.04, .4); hit("thud", 59.06, .3)            # it lines up
hit("button", 59.97, .3); hit("button", 60.24, .35)       # MORE, OK
