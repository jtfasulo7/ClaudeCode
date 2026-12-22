# Veto reel: room tone and the series drone; a clock ticking at the desk, a stamp thud on each veto,
# a whoosh on each change of set, ticks as the vote counts land, a low hit when the override becomes law.
END = 71.0
music("drone", 0, END, .09, 1.0, 1.2)
bed("room", 0, END, .12, .5, 1.0)
bed("clock", 0, 6.4, .18, .1, .4)
hit("thud", 0.12, .8)
hit("lowhit", 0.12, .45)
hit("whoosh", 1.0, .25)
hit("thud", 6.68, .55)
bed("clock", 31.6, 41.6, .16, .3, .4)
hit("thud", 42.46, .55)
for when in (7.6, 14.1, 20.6, 24.0, 27.4, 29.3, 47.6, 51.2, 55.1, 60.3, 64.5): hit("whoosh", when, .22)
for when in (25.14, 28.84, 56.34, 58.8): hit("tick", when + .5, .35)
hit("lowhit", 60.42, .4)
