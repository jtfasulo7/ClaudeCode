# Prune reel: bathroom room tone and the series drone; the tap runs at the start, a tick when the clock jumps,
# a whoosh on each change of set, the nerve's pulse while it fires, a pour as water goes into the pores.
END = 66.0
bed("room", 0, 13.0, .22, .05, 1.0)
music("drone", 0, END, .09, 1.0, 1.2)
hit("pour", 0.0, .4, cut=1.0)   # cold open: water running off the pruned fingertip
hit("whoosh", 1.0, .25)
hit("pour", 0.4, .3, cut=3.0)
hit("tick", 4.0, .35)
for when in (13.0, 15.6, 24.2, 39.2, 52.4): hit("whoosh", when, .26)
bed("pulse", 21.7, 23.9, .14, .3, .5)
hit("pour", 25.4, .22, cut=1.6)
bed("pulse", 28.0, 31.2, .14, .3, .5)
hit("tick", 36.8, .3)
hit("tick", 62.1, .35)
