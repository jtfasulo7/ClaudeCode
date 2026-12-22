# Phone reel, daylight version. Every hit is something seen landing, clicking or ringing. The whoosh marks a change of set (mix.py caps it).
END = 58.9
bed("room", 0, END, .2, .05, 1.0)
music("drone", 0, END, .09, 1.0, 1.2)
hit("ring", 0.0, .42, cut=1.05); hit("thud", 0.0, .35)    # the phone is already ringing
hit("thud", 1.02, .3)                                     # your hand grabs it
hit("lowhit", 1.42, .5); hit("thud", 1.48, .35)           # so does someone else's
for when in (2.94, 3.80, 4.84): hit("thud", when - .02, .4)   # enamel plates: 212, 555, 0134
for when in (6.0, 7.75, 10.85, 12.6, 16.7, 21.45, 23.5, 27.7, 29.5, 31.2, 33.8, 35.25, 38.6, 41.7, 47.2, 49.0, 53.8): hit("whoosh", when, .08)
hit("thud", 6.55, .35); hit("tick", 7.2, .3)              # the 212 plate lands on the map, New York lights up
bed("pulse", 9.6, 11.0, .09, .4, .2)                      # the front swings open on the switch room
hit("tick", 12.1, .35)                                    # your wire arrives


def clicks(start, n, gap, gain=.16):
    for i in range(n): hit("tick", start + i * gap, gain, cut=.05, fade=.02)


clicks(12.95, 27, .08, .09)                               # 86 pins
clicks(18.42, 2, .12, .2); clicks(18.42, 9, .1, .12)      # the race: 2 clicks against 9
clicks(20.2, 2, .1, .2); clicks(20.75, 1, .1, .2); clicks(21.2, 2, .1, .2)   # 2, 1, 2
hit("lowhit", 21.7, .25)                                  # New York rises
hit("tick", 24.6, .3); hit("tick", 25.75, .4)             # the old SIM out, the new one in
hit("thud", 26.95, .25)                                   # the phone closes
hit("thud", 28.4, .25); hit("tick", 28.8, .35)            # drawer, card
hit("tick", 30.2, .3)
hit("thud", 34.2, .25); hit("tick", 34.6, .35)            # the 800 card
hit("ring", 35.4, .2, cut=1.5)                            # the shop's phone rings
hit("ring", 37.6, .12, cut=.4); hit("thud", 37.62, .35)   # the register opens
for i in range(9): hit("tick", 37.75 + i * .1, .16, cut=.12, fade=.06)   # coins
for i in range(3): hit("thud", 39.75 + i * .28, .26)      # a block of numbers for each company
clicks(39.6, 14, .08, .08)
hit("tick", 41.1, .4); hit("thud", 43.3, .3)              # 1,000; eight million
hit("lowhit", 44.7, .3)                                   # runs low
hit("thud", 46.3, .42)                                    # the new code lands on top
hit("tick", 47.6, .35); hit("tick", 48.1, .35)            # 212 and 646
for i in range(11): hit("tick", 50.35 + i * .22, .12, cut=.08, fade=.04)  # the days go by
hit("lowhit", 53.2, .45); hit("thud", 53.35, .3)          # the stranger picks it up
hit("ring", 53.85, .22, cut=1.0); hit("lowhit", 55.7, .35); hit("tick", 56.95, .35)   # your phone rings again; Dave; his card
