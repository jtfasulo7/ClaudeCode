# Study: @blink_proof (JT's quality target, 2026-12-22)

Studied for method only: three reels, full-size frames read in the browser, nothing downloaded. JT asked for "objects and environments to have this level of quality and life".
Reels: drone `Dg9TKC6PrdH` (1.8M views, 41.5 s), camera drone `DhHlK0kvaXi` (216K, 55.5 s), cartoon town `DhCcZ5jBsO4` (26.7K, 38.3 s). Their tools are not published; I found no source saying what they use.

## What they do
- **One set, reused.** The same sunlit workbench (pegboard, shelf jars, oscilloscope, parts bins, gridded mat) is in both drone reels. The effort goes into the hero object.
- **Bright, warm, daylight.** Cream desk, window-shaped sun patches, long soft shadows. No black backgrounds outside the night town.
- **One hero object built from many small real parts:** pins, solder blobs, chips with printed names, wires that bend and plug in, screws. The shapes themselves are simple.
- **Everything sits on something and throws a shadow.** Parts float only while being fitted.
- **The camera travels in one move** (wide room to close-up in about 1.5 s), eased; parts slide in from the side with motion blur, hover, then drop into place.
- **Two or three accent colours** (orange, green, blue) on neutral cream. Red means wrong, green means right, also in the caption box.
- **The object works:** propellers spin and blur, the frame tilts, the phone screen shows the drone's own camera.

## Why ours looked flatter
1. The engine's only light was a "dusk sky" with a key light: made for black sets, with no bounce light.
2. The everyday style lock asks for a black mannequin in black space, so there was no environment to be good at.
3. Each reel builds about 12 small sets in one pass, so no single object gets much detail.
4. Not the cause: the laptop. It draws the new look; it only limits speed (no separate graphics card).

## What was added
`World.day` in `src/engine/Stage.tsx`: fixed sun, soft shadows, bounce light taken from the lit set itself, true lens blur, smooth edges. Finished example: the phone-number reel, `src/Phone.tsx` (the first test scene was removed).
