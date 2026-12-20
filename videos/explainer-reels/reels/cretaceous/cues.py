# Real recordings, few at a time. No score from the river on: only water, then footsteps, then the stick, then nothing.
def part(name, a, length, when, gain, pan=0., speed=1., fade=.25):
    """A slice of a recording, lined up so its first loud moment lands on 'when'. speed below 1 is deeper and slower."""
    x = load(name)[int(a * SR): int((a + length) * SR)]; x = np.interp(np.arange(0, len(x) - 1, speed), np.arange(len(x)), x); first = np.argmax(np.abs(x) > .3 * np.abs(x).max()); x = x[max(0, first - int(.02 * SR)):]; fx.put(swell(x, .005, min(fade, len(x) / SR / 2)), when - .02, gain, pan)
fr = lambda start, f: start + (f - 1) / 24
land, calls, crawl, bush_, dawn, back, alive = 26.85, 42.21, 48.35, 50.78, at("it", 5) - 1.0, at("back") - .2, at("all") - .2
club, stake, build, sky, quiet, dusk, pack, shake = at("when", 1) - .2, at("that", 1) - .2, at("sticks") - .15, at("all", 1) - .2, at("but") - .15, at("by", 1) - .2, at("i", 13) - .15, at("i", 14) - .2
arrive, river_, snap_, turn_ = at("shake") + 2.6, at("it", 9) - .5, total - 9 - .35, total - 9 + 1.0
flash, crack, black = 25.93, fr(snap_, 13), fr(turn_, 170)

# 2214
bed("lab", 0, flash, .16, .2, .05); part("charge", 0, 6, at("that") - .1, .12, fade=2.5); bed("glitch", at("aiming") - .4, at("then"), .05, .2, .4)
bed("charge", flash - 9.6, at("platform") + .5, .11, 3, .5); bed("charge", at("platform") + .1, flash + .12, .58, 1.3, .04)  # low under the line, surges in the silence before the jump; part("jump", 2.3, 1.5, flash, .85, fade=.3)

# the first night
bed("rain", land, dawn, .27, .05, .5); part("mud", 0, .7, fr(land, 6), .75, speed=.85); part("mud", 1.1, .6, fr(land, 16), .18)
for when, gain, pan in ((land + .1, .55, -.3), (at("dark") + .42, .30, .4), (at("moaned") + .1, .34, .3), (at("answered") + .1, .41, -.3), (at("told") + .12, .85, 0)): part("thunder" if gain > .4 else "thunder_far", 0, 8, when, gain, pan, fade=4)
bed("glitch", at("device") - .2, at("died"), .22, .3, .1); part("die", 1.1, 2.2, at("died"), .13, fade=1.2)
part("moan", 10, 5, at("moaned") + .25, .32, .5, .72, 1.5); part("moan", 14.8, 4.5, at("answered") + .30, .42, -.5, .58, 2); bed("groan", at("something", 1) + 1, dawn, .14, 1, .6)
bed("bush", crawl, bush_, .34, .1, .3); part("bush", 12, 2, bush_, .20)

# the first day
bed("forest", dawn, back, .16, .5, .1); bed("lab", back, alive, .13, .1, .1); bed("glitch", back, alive, .035, .1, .1); bed("forest", alive, dusk, .20, .2, .8)
part("foot", 0, 1, alive + 1.0, .20, .4, .6); part("foot", 0, 1, alive + 2.3, .20, .3, .6)
part("bush", 15, 1.5, at("parents") - .3, .22)
for f in range(9, 75, 16): part("hammer", 1.4 + 1.5 * (f // 16), .8, fr(stake, f), .46)
for k, w in enumerate((0, .28, .55)): part("hammer", 6 + 1.5 * k, .6, build + .15 + w, .16, speed=1.3)
bed("bush", at("branches") - .1, at("mud", 1) - .1, .40, .05, .1); part("mud", 0, .7, at("mud", 1), .30); part("mud", 1.1, .6, at("mud", 1) + .42, .2)
for a, w, p in ((2, .7, -.6), (7.8, 2.0, .6), (11.3, 3.3, -.2)): part("wings", a, .9, sky + w, .30, p, .6)
part("moan", 10, 4, sky + 2.6, .07, .7, 1.25, 1.5)

# the river
bed("river", dusk, crack, .19, .6, .04); bed("river", crack, black, .10, .04, .03)
part("gravel", 3.2, 4, dusk + .1, .26); bed("pour", pack, at("packed") - .4, .20, .1, .1)
for i in range(1, 8): part("pebble", 0, .8, at("packed") - .42 + (5 + 20 * i) / 24, .11 + .02 * (i % 3), speed=1 + .06 * (i % 4))
for i, w in enumerate(fr(at("shake"), 3 + 30 * k) for k in range(3)):
    if w < arrive: part("foot", 0, 1, w, .48 + .14 * i, 0, .55, .5); part("gravel", 8.3, .5, w + .04, .10)
for i, f in enumerate(range(6, 67, 14)): part("foot", 0, 1, fr(arrive, f), .60 + .03 * i, .25 - .08 * i, .62, .5)
bed("drink", river_ - .7, at("took") - .3, .42, .4, .3); bed("drink", at("one", 2) - .4, crack, .30, .3, .02)
part("bush", 24.5, 1.6, at("took") + .1, .10, .4); part("rattle", .5, 2.4, at("took") + .5, .10, .4, .7, 1)
part("gravel", 3.2, 1.2, at("step") + .55, .24); part("gravel", 15.8, 1.2, at("another") + .45, .26)
part("snap", 0, .5, crack, 1.0); part("snap", 1.7, .5, crack + .035, .55)
part("rattle", .5, 3.2, black - 1.15, .60, 0, .62, .05); part("foot", 0, 1, black + .55, .95, 0, .5, .6)

music("score_dread", 0, flash, .14, 1.5, .03); music("score_dread", land + 2.5, dusk, .14, 3, 1.6)
fx.mix[int((flash + .42) * SR): int(land * SR)] = 0  # the gap between the two worlds
