# Don't Open the Door, part 2. Silence is designed: the knocking stops, then taps on HER window; her voice twice at the end, hall (right) then door (left).
def part(name, a, length, when, gain, pan=0., fade=.2):
    x = load(name)[int(a * SR): int((a + length) * SR)]
    fx.put(swell(x, .01, fade), when, gain, pan)
END, STOP = 56.4, 55.4
bed("windin", 0, END, .22, .3, .3); bed("windin", 34.3, 37.1, .55, .2, .3)  # the truck, outside
bed("tv", 0, 12.4, .10, .1, .6); bed("tv", 37.0, 50.6, .05, .4, 1.5); bed("fire", 0, 12.4, .08, .1, .6); bed("fire", 37.0, STOP, .14, .4, .3)
bed("heart", 0, 3.4, .4, .05, .8)
part("glass", 0, 1.6, 4.5, .55, .55); part("glass", 0, 1.6, 6.2, .7, .55)
bed("creak", 7.2, 12.5, .32, .2, .3); bed("creak", 42.4, 44.2, .22, .2, .3); bed("creak", 50.6, 52, .25, .1, .3)
part("w_why", 0, 6, 16.3, 1.0, .15); part("w_dog", 0, 4.5, 27.0, 1.0, .15)
part("w_hall", 0, 3.2, 45.1, .75, .5)       # from the bedroom, where she went
part("w_door", 0, 3.4, 48.8, 1.5, -.5)      # and the same words, at the front door
bed("heart", 48.6, STOP, .5, .5, .1)
music("drone", 12.4, 34.3, .12, 2, 1.5); music("drone", 44.0, STOP, .2, 2, .1)
bed("windin", END + .9, total, .26, .8, .5)
fx.mix[int(STOP * SR): int((END + .9) * SR)] *= (np.linspace(1, 0, int((END + .9) * SR) - int(STOP * SR)) ** 4)[:, None]
