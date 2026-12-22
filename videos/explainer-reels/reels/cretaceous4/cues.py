# Part 4: the rescue and home. Cuts as in blender/shots_cretaceous4.py.
def part(name, a, length, when, gain, pan=0., speed=1., fade=.25):
    """A slice of a recording, lined up so its first loud moment lands on 'when'. speed below 1 is deeper and slower."""
    x = load(name)[int(a * SR): int((a + length) * SR)]; x = np.interp(np.arange(0, len(x) - 1, speed), np.arange(len(x)), x); first = np.argmax(np.abs(x) > .3 * np.abs(x).max()); x = x[max(0, first - int(.02 * SR)):]; fx.put(swell(x, .005, min(fade, len(x) / SR / 2)), when - .02, gain, pan)
opened, guns0, guns1, fall_ = at("open") - .08, at("then", 1) + .25, at("down") - .42, at("shook") - .08
home_, moved_, peek, hop = at("home") - .15, at("moved"), at("birds") - .25, at("hidden") - .15

# the clearing by day, until he steps through; it has gone quiet (the birds went in part 3)
bed("forest", 0, at("through", 2) + .3, .10, .05, .3)
part("growl", 0, 4.5, .0, .55, 0, .9, .8)          # frame 0: its breath right over him
part("breath", 0, 3, 1.4, .30, 0, .9, .8)           # his, held
part("portal", 0, 4, opened, .75, -.2)              # the air tears open
bed("swirl", opened + .2, at("through", 2) + .4, .07, .6, .3)   # the portal's hum while it stays open
part("roar", 0, 4, opened + .3, .95, .1, .95, .6)   # it rears at the light
# the recording is two one-second bursts, so the whole firefight is built from them: three lines of fire, burst after burst,
# from the first shot until it goes down (the mixer's ride dips them under each spoken phrase)
import random
R = random.Random(4); G = load("guns"); BURST = [G[int(.25 * SR): int(1.25 * SR)], G[int(6.55 * SR): int(7.55 * SR)]]
for k, (g, pn, start) in enumerate(((.30, -.3, 0), (.25, .25, .35), (.22, 0, .7))):
    t = guns0 + start
    while t < guns1 - .3:
        x = BURST[R.random() < .5][: int(min(1.0, guns1 - t) * SR)]; x = np.interp(np.arange(0, len(x) - 1, R.uniform(.94, 1.06)), np.arange(len(x)), x)
        fx.put(swell(x, .005, .08), t, g * R.uniform(.85, 1.1), pn + R.uniform(-.1, .1)); t += len(x) / SR + R.uniform(.05, .35)
part("roar", 0, 3, at("kept") - .2, .55, 0, .82, .8)  # it comes on anyway
part("fall", 0, 7, fall_, 1.0, .1, .9, 1.5)         # down, and the ground jumps
part("steps", 0, 2.2, at("sorry") - .6, .18, .2)    # Marcus's boots in the mud
part("portal", 0, 4, at("stepped") - .1, .8, 0, .9, 1.0)   # into the light
bed("lab", home_ - .1, total, .16, .2, 1.2)
part("pack", 0, 1.6, moved_ - .05, .55, .15)
part("pack", 1.5, 1.4, peek - .1, .35, .15)
part("chirp", 0, 1.4, peek + .35, .30, .2); part("chirp", 3, 1.6, hop + .4, .35, .15); part("chirp", 7, 1.4, at("so") + .6, .25, -.1)
music("drone", at("knees") - .5, total, .10, 3.0, 1.4)
