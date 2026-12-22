# Voice reel: a quiet room under everything, a soft whoosh on each change of set, the phone's tap at the start, a low thump on "boom".
END = 63.24
bed("room", 0, END, .22, .05, 1.0)
music("drone", 0, END, .10, 1.0, 1.2)
hit("button", 0.15, .5)
for when in (6.05, 11.1, 19.2, 26.1, 40.1, 51.9, 56.4): hit("whoosh", when, .28)
bed("pulse", 26.2, 33.5, .16, .4, .6)        # the bone carrying sound
bed("pulse", 52.4, 56.4, .26, .3, .5)        # ears plugged: the bone, louder
hit("lowhit", 54.25, .55)
