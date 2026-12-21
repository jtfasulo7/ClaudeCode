# Part 2 (trimmed to end on "I hadn't."). Cuts as in blender/shots_cretaceous2.py.
def part(name, a, length, when, gain, pan=0., speed=1., fade=.25):
    """A slice of a recording, lined up so its first loud moment lands on 'when'. speed below 1 is deeper and slower."""
    x = load(name)[int(a * SR): int((a + length) * SR)]; x = np.interp(np.arange(0, len(x) - 1, speed), np.arange(len(x)), x); first = np.argmax(np.abs(x) > .3 * np.abs(x).max()); x = x[max(0, first - int(.02 * SR)):]; fx.put(swell(x, .005, min(fade, len(x) / SR / 2)), when - .02, gain, pan)
roar_, bite_, flee_, sprint_, hut_, flask_, drink_, fever_, germs_, ill_ = at("then") - .25, 6.0, at("i") - .2, at("ran") + .9, at("at", 1) - .2, at("the", 2) - .15, at("i", 3) - .2, at("i", 4) - .25, at("gravel", 1) - .2, at("the", 6) - .2
clamp, run0 = 158 / 24, at("ran") - .35  # the jaws shut (picture 158 of the film); he is off and running

# night at the river, then the run
bed("rain", 0, fever_, .27, .05, .8); bed("river", 0, sprint_, .17, .05, .4)
for k in range(4): part("foot", 0, 1, 1.9 + .95 * k, .10 + .02 * k, .3, .45, .5)  # its slow steps towards him
part("roar", 0, 4, at("roared") - .05, 1.0, .2, .95, 1.2); part("thunder", 0, 6, at("roared") + .25, .45, -.3, fade=3)
part("lunge", .8, .7, clamp - .32, .55, .2, .85, .2); part("boom", 0, 3.5, clamp, .75, 0, .9, 1.5); part("wings", 5.6, 1.8, clamp + .1, .45, .3, .9, .6)  # the lunge, the weight of the bite, its wings thrashing
part("crunch", 0, 3.5, clamp, .95, .25, .9, .6); part("moan", 10, 2, clamp + .08, .30, .3, 1.35, .6)  # its scream as the jaws close
for k in range(6): part("foot", 0, 1, clamp + .5 + .38 * k, .55 - .07 * k, .3 + .1 * k, .4, .4)  # the rex running off into the dark
part("roar", 0, 4, 9.4, .30, .7, .75, 1.5)
bed("pant", at("i") - .1, hut_ + .3, .22, .3, .6); bed("run", run0, hut_ - .1, .55, .05, .3)
part("roar", 0, 4, at("noise") - .3, .22, -.7, .7, 2); part("roar", 0, 4, at("gone") + 1.2, .09, .7, .65, 2); part("thunder_far", 0, 6, sprint_ + 1.0, .35, .4, fade=3)

# the hut, the bottle
x = load("pant"); n = int((flask_ + 1.5 - hut_) * SR); x = np.tile(x, n // len(x) + 1)[:n]; t = np.arange(n) / SR  # loud for a moment as he gets there, then down under everything
fx.put(swell(x * (.08 + .42 * (1 - np.clip((t - 1.2) / 1.3, 0, 1))), .1, 1.5), hut_ - .1, 1.0)
light_, catch_ = hut_ + 66 / 24, hut_ + 74 / 24  # the lighter flicks; the sticks catch (pictures of the hut shot)
part("lighter", 0, 1, light_, .8, .1); bed("campfire", catch_ - .1, fever_, .32, .7, 1.2)
part("thunder_far", 0, 6, hut_ + .3, .30, -.4, fade=3); part("gravel", 3.2, 1.2, hut_ + .5, .18)
part("rattle", .5, 1.6, at("underneath") - .2, .06, 0, 1.4, .6); part("pour", 0, 2.2, at("drank") - .1, .22, 0, 1.0, .8)

# morning: fever
bed("forest", fever_, total, .12, 1.2, 2.5); bed("groan", germs_, total, .05, 2, 2)
music("score_dread", 0, flee_, .12, 1.5, 1.0); music("score_dread", fever_ + 1, total, .16, 3, 1.5)
