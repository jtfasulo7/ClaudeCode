# Mint reel: a quiet bathroom room tone, a pour at the start and on the sip, a whoosh on each change of set,
# a crisp tick when the cold key lands, the sensors' pulse when they fire, breath, a low burn for chili.
END = 64.4
bed("room", 0, END, .2, .05, 1.0)
music("drone", 0, END, .09, 1.0, 1.2)
hit("tick", 0.03, .55)   # cold open: frost bursts from the lips
hit("wind", 0.0, .3, cut=1.0)
hit("whoosh", 1.0, .25)
hit("pour", 1.1, .35, cut=2.2)
for when in (5.9, 13.3, 54.8): hit("whoosh", when, .28)
hit("tick", 18.3, .4)
bed("pulse", 19.4, 23.8, .16, .3, .5)
bed("pulse", 31.2, 34.8, .12, .3, .5)
hit("pour", 35.8, .35, cut=2.0)
bed("pulse", 41.6, 45.8, .28, .2, .8)        # every sensor at once
bed("wind", 46.0, 48.9, .22, .4, .6)
bed("fire", 49.2, 54.6, .14, .4, .6)
bed("wind", 58.2, 62.8, .14, .6, .8)
