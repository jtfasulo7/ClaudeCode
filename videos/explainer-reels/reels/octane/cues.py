# Octane reel: a quiet garage room tone, the knock itself as a low hit with a metal tick for the ping,
# a whoosh on each change of set, fire under the flame front, the test engine's steady pulse, ticks on the buttons.
END = 71.5
bed("room", 0, END, .2, .05, 1.0)
music("drone", 0, END, .09, 1.0, 1.2)
hit("lowhit", 0.05, .6)    # cold open: the end gas goes off
hit("tick", 0.15, .45); hit("tick", 0.33, .3)
hit("whoosh", 1.0, .25)
for when in (6.8, 7.5, 8.2): hit("tick", when, .3)   # the three grade buttons
for when in (12.9, 31.6, 45.4, 50.1, 62.5): hit("whoosh", when, .28)
hit("thud", 14.6, .3)      # piston crushes the charge
hit("tick", 17.3, .4)      # spark
bed("fire", 18.3, 24.8, .14, .4, .6)
hit("lowhit", 25.1, .55)   # end gas goes off by itself
hit("lowhit", 29.1, .4)    # pressure spike hammers the piston
for i in range(3): hit("tick", 30.9 + i * 0.18, .4 - i * .1)   # the ping
bed("pulse", 32.0, 45.0, .1, .5, .8)   # the 1928 test engine running
bed("fire", 46.0, 49.0, .1, .4, .5)    # turbo
bed("pulse", 51.0, 56.6, .1, .4, .6)   # dyno rollers
hit("thud", 58.4, .3)      # the money pile lands
hit("tick", 68.3, .4)      # finger presses 87
