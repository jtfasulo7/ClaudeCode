# The crowd is the floor. It drops to nearly nothing when time stops, and the stadium is empty for the joke.
stop, go, run2 = at("now"), at("brown", 1), at("reset"); snap2 = at("but"); joke = at("and", 5) - .15
bed("crowd", 0, stop + .6, .34, .1, .35); bed("crowd", stop + .5, go + .5, .05, .2, .2); bed("crowd", go + .1, joke, .32, .5, .25)
hit("play", at("arrives") - .1, .13, cut=1.3, fade=.6)
hit("play", at("snaps") + .1, .24, cut=1.6, fade=.7); hit("sprint", at("takes"), .25, cut=1.6, fade=.5); hit("sub", stop + .05, .20)
hit("sub", at("gap") - .55, .13); hit("runback", at("cuts") - .5, .22, cut=1.5, fade=.4); hit("sprint", at("cuts") - .2, .40, cut=2.6, fade=.5)
hit("cheer", at("gone") - .9, .42, cut=6.5, fade=2.6); hit("tackle", at("yards") + .35, .30, cut=1.0)
hit("sub", run2 - .3, .10); hit("play", snap2 + .05, .20, cut=1.6, fade=.7); hit("play", at("five") - .05, .10, cut=1.6, fade=.8)
hit("sprint", at("chase", 2), .26, cut=2.2, fade=.6); hit("sub", at("throws") - .45, .14); hit("catch", at("got") - .12, 1.3, cut=.6)
hit("tackle", at("got") + .22, .16, cut=.8); hit("cheer", at("got") - .75, .60, cut=8, fade=3)
hit("whistle", at("snap") - .75, .8); hit("play", at("snap") + .05, .16, cut=1.4, fade=.6); hit("sprint", at("handoff", 1), .25, cut=2.5, fade=.6)
hit("tackle", at("loses") + .02, .36, cut=1.0); hit("catch", at("loses", 1) - .1, .9, cut=.45); hit("catch", at("loses", 1) + .42, .5, cut=.45); hit("catch", at("loses", 1) + .78, .28, cut=.45)
hit("whistle", at("ball", 1) + .35, .7)
music("score_drive", 0, stop + .1, .36, .3, .15); music("score_drive", go - .1, joke, .40, .8, .25); music("score_tuba", joke + .25, total, .62, .3, 1.0)
