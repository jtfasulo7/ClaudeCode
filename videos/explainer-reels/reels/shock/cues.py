# Car door shock reel. Every hit is something seen landing, clicking or sparking. The whoosh marks a change of set (mix.py caps it).
END = 64.3
bed("room", 0, END, .2, .05, 1.0)
music("drone", 0, END, .09, 1.0, 1.2)


def clicks(start, n, gap, gain=.16):
    for i in range(n): hit("tick", start + i * gap, gain, cut=.05, fade=.02)


def spark(when, gain=.5):
    hit("tick", when, gain); hit("lowhit", when, gain * .8); clicks(when + .05, 4, .045, gain * .4)


spark(0.0, .6)                                            # finger to handle
for when in (13.5, 21.05, 35.26, 41.52, 46.9, 53.89): hit("whoosh", when, .08)
hit("thud", 4.86, .35)                                    # they drop into the seat
clicks(6.35, 10, .06, .1)                                 # charge appears between coat and seat
clicks(8.7, 14, .07, .1)                                  # it changes sides
hit("thud", 11.9, .25)                                    # feet on the ground
hit("tick", 14.6, .3)                                     # the test seat is live
hit("thud", 15.95, .3)
bed("pulse", 17.3, 19.7, .09, .2, .2)                     # the needle climbs
hit("lowhit", 19.65, .45)                                 # 18,000
clicks(23.0, 14, .11, .1)                                 # stuck above the shoes
hit("button", 25.34, .4)                                  # the battery
for i in range(4): hit("thud", 25.5 + i * .35, .16)       # battery footsteps
clicks(28.0, 14, .1, .09)                                 # charge gathers at the fingertip
spark(29.84, .6)                                          # the jump
hit("button", 31.0, .4)                                   # NOT ME
spark(32.48, .5); spark(33.5, .4)                         # the little bolt
bed("pulse", 32.5, 35.2, .1, .1, .2)
hit("lowhit", 37.24, .35)                                 # the height of the tower
hit("tick", 38.38, .3)                                    # the drop leaves the bucket
hit("ring", 39.42, .13, cut=.6, fade=.3)                  # and lands
hit("button", 42.0, .3); hit("button", 44.75, .35)        # the weather house swings
clicks(43.1, 12, .12, .08)                                # charge leaks away
bed("pulse", 46.95, 49.7, .05, .2, .2)                    # the pump runs
spark(50.05, .35)
hit("lowhit", 51.1, .45)                                  # the fumes light
hit("thud", 52.66, .5)                                    # the gate comes down
hit("tick", 55.0, .4)                                     # hand on the metal frame
hit("thud", 57.7, .25)
bed("pulse", 58.92, 60.6, .07, .1, .4)                    # it drains away
hit("tick", 61.1, .3)                                     # finger to handle: nothing
hit("button", 61.93, .35); hit("button", 62.36, .35)      # the car blinks
