# Phone reel: a ringing, buzzing phone on frame 0 and again at the end, a rotary dial's clicks, a relay-like tick when
# numbers land, coins, a low hit when the old owner appears. One soft whoosh per change of set (mix.py caps it).
END = 58.9
bed("room", 0, END, .2, .05, 1.0)
music("drone", 0, END, .09, 1.0, 1.2)
hit("ring", 0.0, .42, cut=1.35); hit("thud", 0.0, .35)   # the phone goes off in your hand
hit("lowhit", 1.42, .5)                                   # someone is standing behind you
for when in (2.94, 3.80, 4.84): hit("thud", when - .02, .32)   # 212, 555, 0134
for when in (6.0, 7.8, 12.6, 16.7, 21.5, 23.5, 27.5, 29.5, 31.2, 36.5, 38.6, 47.2, 49.0, 53.8): hit("whoosh", when, .08)
bed("pulse", 8.0, 12.4, .08, .4, .4)                      # the switch room
hit("tick", 12.1, .35)                                    # your wire


def clicks(start, n, gap, gain=.16):
    for i in range(n): hit("tick", start + i * gap, gain, cut=.05, fade=.02)


clicks(17.3, 5, .06)                                      # phones had dials
clicks(18.42, 2, .12, .2); clicks(18.42, 9, .1, .12)      # the race: 2 clicks against 9
clicks(20.2, 2, .1, .2); clicks(20.75, 1, .1, .2); clicks(21.3, 2, .1, .2)   # 2, 1, 2
hit("thud", 25.75, .3)                                    # the number lands at the new carrier
bed("pulse", 27.6, 29.6, .1, .2, .3)
hit("tick", 28.5, .4); hit("tick", 30.5, .35)             # found; lives here
hit("tick", 34.0, .35); hit("ring", 35.5, .13, cut=.9)    # looked up; the shop's phone rings
for i in range(9): hit("tick", 37.65 + i * .1, .14, cut=.12, fade=.06)   # coins
for i in range(3): hit("thud", 39.4 + i * .28, .26)       # a block for each company
hit("tick", 41.1, .4); hit("thud", 43.6, .3)              # 1,000; eight million
hit("lowhit", 44.7, .3)                                   # runs low
hit("thud", 46.6, .42)                                    # the new code lands on top
hit("tick", 48.0, .35)
hit("thud", 49.85, .3)                                    # the number is put down
for i in range(9): hit("tick", 50.35 + i * .15, .12, cut=.08, fade=.04)  # the days go by
hit("lowhit", 53.3, .45)                                  # the stranger
hit("ring", 53.85, .2, cut=1.2); hit("lowhit", 55.75, .35); hit("tick", 56.7, .3)
