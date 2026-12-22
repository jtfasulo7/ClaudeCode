# Bluetooth reel. Every hit is something seen landing, clicking or hopping. The whoosh marks a change of set (mix.py caps it).
END = 61.1
bed("room", 0, END, .2, .05, 1.0)
music("drone", 0, END, .09, 1.0, 1.2)
hit("lowhit", 0.0, .5); hit("thud", 0.0, .35)             # the dead tooth
hit("thud", 1.8, .3)                                      # the name board comes up
hit("thud", 4.5, .45)                                     # TEMPORARY slaps on
for when in (5.5, 15.4, 22.95, 27.15, 42.0, 48.15, 51.7, 54.5, 57.4): hit("whoosh", when, .08)
hit("tick", 9.95, .45); hit("lowhit", 10.0, .25)          # the plug is pulled
hit("thud", 14.25, .3)                                    # the radio board is set down
hit("button", 15.62, .4)                                  # play


def clicks(start, n, gap, gain=.16):
    for i in range(n): hit("tick", start + i * gap, gain, cut=.05, fade=.02)


for i in range(6): hit("tick", 16.75 + i * .11, .28, cut=.1, fade=.05)     # the song is cut
bed("pulse", 18.1, 21.4, .1, .3, .4)                      # it crosses the room as radio
for i in range(6): hit("tick", 22.1 + i * .06, .3, cut=.1, fade=.05)       # and clicks back together
bed("pulse", 23.5, 27.0, .08, .3, .3)                     # Wi-Fi, then the neighbor
clicks(27.2, 21, .22, .15)                                # the hops
clicks(31.8, 32, .1, .13)                                 # quicker while they are counted
clicks(35.0, 12, .22, .13); clicks(37.6, 10, .3, .16)
hit("thud", 40.2, .5); hit("lowhit", 40.25, .3)           # Wi-Fi lands on the bars
clicks(40.8, 4, .3, .16)
hit("thud", 47.25, .35)                                   # the code-name card
hit("thud", 50.95, .4)                                    # two lands pushed together
hit("thud", 53.4, .4); hit("tick", 53.42, .35)            # phone meets computer
clicks(55.2, 9, .24, .14)                                 # the sand runs
hit("lowhit", 57.15, .35)                                 # out of time
hit("lowhit", 59.2, .5); hit("thud", 59.3, .4)            # the two runes lock into one
