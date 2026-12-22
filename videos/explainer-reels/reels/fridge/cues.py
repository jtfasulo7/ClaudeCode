# Fridge reel: kitchen room tone, a soft cold wind whenever air spills out, the compressor's hum under "pump",
# a whoosh on each change of set, a thud when a door shuts or the jugs go in, a low hit when the power dies.
END = 57.7
bed("room", 0, END, .2, .05, 1.0)
music("drone", 0, END, .09, 1.0, 1.2)
bed("wind", 0.0, 3.6, .3, .02, .6)   # cold open: the cold already pouring onto the feet
hit("thud", 0.05, .3)                # the door's seal letting go
for when in (5.7, 15.7, 25.7, 31.2, 39.3, 44.1): hit("whoosh", when, .28)
bed("pulse", 11.4, 15.8, .12, .3, .5)   # the compressor
bed("wind", 17.8, 25.4, .2, .4, .6)     # an empty fridge spilling its cold
hit("tick", 29.6, .4)     # 3,500
bed("wind", 31.4, 37.0, .12, .4, .3)
hit("thud", 37.1, .4)     # the door shuts
hit("tick", 42.3, .35)    # "no"
hit("lowhit", 45.3, .5)   # the blackout
hit("tick", 48.7, .35); hit("tick", 50.7, .35)
hit("thud", 53.9, .3)     # jugs go in
hit("tick", 55.2, .4)     # a free extra day
