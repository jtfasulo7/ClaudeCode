# Don't Open the Door, part 1. Story bible: room tone always; silence is designed; her voice comes closer each time; no sting on the cut to black.
def part(name, a, length, when, gain, pan=0., fade=.2):
    x = load(name)[int(a * SR): int((a + length) * SR)]
    fx.put(swell(x, .01, fade), when, gain, pan)
END, STOP, BED = 48.0, 47.0, (25.5, 29.4)

# outside, then the room: wind always, TV and stove until the bedroom, then only her breathing
bed("blizzard", 0, 3.6, .55, .05, .5); bed("windin", 3.2, END, .22, .4, .3); bed("blizzard", 32.5, 37.5, .42, .3, .4)
bed("tv", 3.2, BED[0], .13, .3, .3); bed("fire", 3.2, BED[0], .10, .3, .3)
bed("tv", 40.6, 44.6, .06, .3, .8); bed("fire", 40.6, STOP, .05, .3, .3)  # still cheering, to nobody
part("knock", 0, 1.8, 7.25, .9, -.4, fade=.3)
part("wife_door", 0, 7.5, 9.0, 1.6, -.4, fade=.4)  # muffled, through the front door
for a, b in ((14.0, 17.2), (22.6, 24.8), (37.4, 39.3), (40.6, 42.4)): bed("creak", a, b, .32, .1, .3)
part("dooropen", 0, 3, 25.05, .35, .3, fade=.6)
bed("sleep", BED[0], BED[1] + .4, .55, .2, .5)
bed("heart", 29.4, 32.6, .35, .3, .4); part("holster", 0, 4, 39.6, .6, .2)
part("wife_close", 7.5, 2.1, 42.6, 1.3, -.2, fade=.3)  # too close now, at the crack
bed("heart", 42.4, STOP, .5, .5, .05)
bed("windin", END + .9, total, .28, .8, .5)  # a second of true silence after the cut, then wind
music("drone", 17.4, BED[0], .14, 2, 1); music("drone", 29.3, STOP, .18, 2, .05)
fx.mix[int(STOP * SR): int((END + .9) * SR)] *= (np.linspace(1, 0, int((END + .9) * SR) - int(STOP * SR)) ** 4)[:, None]
