# Part 3: back to the kill. Cuts as in blender/shots_cretaceous3.py.
def part(name, a, length, when, gain, pan=0., speed=1., fade=.25):
    """A slice of a recording, lined up so its first loud moment lands on 'when'. speed below 1 is deeper and slower."""
    x = load(name)[int(a * SR): int((a + length) * SR)]; x = np.interp(np.arange(0, len(x) - 1, speed), np.arange(len(x)), x); first = np.argmax(np.abs(x) > .3 * np.abs(x).max()); x = x[max(0, first - int(.02 * SR)):]; fx.put(swell(x, .005, min(fade, len(x) / SR / 2)), when - .02, gain, pan)
river_, drag_, follow_, clearing_, kill_, tracks_, flock_, cut_, lift_, me_ = at("so") - .15, at("the", 1) - .15, at("i", 3) - .15, at("it") - .15, at("but") - .15, at("its") - .15, at("birds") - .15, at("i", 5) - .15, at("then", 1) - .15, at("they", 1) - .15
up_ = at("lifted")  # every bird goes

# the forest by day; it goes quiet when the birds go (everything there has heard what they heard)
bed("forest", 0, up_ + .3, .14, 1.0, .4); bed("river", river_ - .3, follow_ + .6, .20, .4, 1.0)
bed("steps", .7, river_ - .1, .16, .2, .3); bed("steps", river_, drag_, .14, .1, .3); bed("steps", follow_, clearing_ + .9, .16, .2, .4)
bed("crows", flock_, up_ + .1, .10, .6, .08)  # feeding, not alarmed
for k, t in enumerate([cut_ + 1.4, cut_ + 2.0, cut_ + 2.6, at("strip") - .6, at("strip") - .25, at("another") - .55, at("another") - .2]): part("knife", 0, .5, t, .30 - .02 * k, .1)
part("takeoff", 0, 4, up_ - .05, .85, .2, 1.0, 1.2)
for k in range(4): part("thud", 0, 1.1, me_ + .25 + .75 * k, .28 + .12 * k, -.1, .8, .5)  # it is coming, nearer each step
part("breath", 0, 3, at("me") + .1, .45, 0, .8, 1.0)
music("drone", kill_ - .5, total, .13, 2.5, 1.2)
