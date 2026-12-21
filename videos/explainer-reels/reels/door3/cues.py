# Don't Open the Door, part 3. Her answer from the hall; nothing from the door, then a laugh; the plow; "Sir... open the door." No sting on the cut.
def part(name, a, length, when, gain, pan=0., fade=.2):
    x = load(name)[int(a * SR): int((a + length) * SR)]
    fx.put(swell(x, .01, fade), when, gain, pan)
END, STOP = 49.6, 48.9
bed("windin", 0, END, .2, .3, .3); bed("windin", 42.7, 47.1, .5, .2, .3)
bed("coals", 0, 21.3, .10, .1, 1.5); bed("coals", 21.3, STOP, .05, 1, .3)
bed("heart", 0, 3.2, .4, .05, .8); bed("heart", 15.4, 20.5, .35, .3, 1.2)
part("w_biscuit", 0, 1.6, 6.6, 1.0, .4)
part("laugh", 0, 2.6, 13.2, 1.3, -.4)       # through the door
part("w_wants", 0, 3.6, 28.9, .75, .1)
bed("plow", 33.0, STOP, .28, 1.5, .3)
bed("creak", 36.4, 40.2, .3, .2, .3)
part("crew", 0, 4.2, 36.8, 1.0, -.3)
part("sir", 0, 2.2, 47.3, 1.5, -.5)          # right at the door now
music("drone", 8.6, 21.0, .14, 2, 1.5); music("drone", 33.0, STOP, .17, 2, .1)
bed("windin", END + .9, total, .26, .8, .5)
fx.mix[int(STOP * SR): int((END + .9) * SR)] *= (np.linspace(1, 0, int((END + .9) * SR) - int(STOP * SR)) ** 4)[:, None]
