# STYLE LOCK: Lamplight

Saved 2026-12-23 at JT's request, from the study of @theneuroexplainer (`research/theneuroexplainer-study.md`). **Status: onion reel redrawn 2026-12-23 to the Movement rules (`src/lamplight/film.ts`), waiting for JT's verdict. JT on the first draft: visuals about right, movement, cuts and detail not there.** Read "Movement rules" first: they overrule anything below. It does not replace the Bluetooth daylight look. Use it when JT picks it.

**In one line:** a painted close-up in a pool of warm light, then a dive inside it.

**Code:** `src/lamplight/paint.ts` (the look), `onion.ts` (painted props), `index.tsx` (5-second test). **Compare with:** `look/1..4.jpg`.
**Render the test:** `npx remotion render src/lamplight/index.tsx Lamplight out/lamplight/lamplight-test.mp4 --gl=angle --concurrency=1`. Five seconds took about one minute on this laptop.

## Movement rules (round 2, from measuring nine of their reels)
1. **Rest, then whip.** Hold nearly still while one action happens (about 0.7 to 1.5 s), then travel in 3 to 6 frames with blur along the path, and settle. No slow dissolves between places.
2. **A new picture about every 2 s, a fast move about every second.** Check with the same measurement before sending.
3. **A hand does the action:** picks up, twists, pours, presses. Real joints, nails and fingerprint ridges, a shadow on what it touches. Every hand checked close up (hard rule).
4. **One phrase, one action, one lasting change.** The object is never the same when it comes back.
5. **Carry something across every change:** the held object, a shape that matches, or a squash that opens as a cutaway.
6. **Change the viewpoint every shot:** above, side, macro, section, wide. Never the same framing twice running.
7. **Hero props and hands in 3D** (`src/engine/`), insides painted, both under the same light and grade.
8. **Surface detail belongs to the thing:** onion papery skin and root hairs, steel scratches along the grind, skin pores.
9. **Each place has its own light.** Glow colour stays single.
10. 25 to 35 s for new scripts.

## Kit (from the onion redo)
- `hand.ts`: real hand with 15 finger joints (`loadHand`). `grasp()` closes the fingers on a distance function, so give it the true shape of the object, not a ball. A finger that finds nothing copies its neighbour.
- `kitchen.ts`: 3D board, onion that really splits, two knives, hands in sleeves, spray. `loadKitchen()` gives `draw(state, t)` and `project(point)` for labels.
- `snap.ts`: `run()` whips between pictures, `fly` camera keys, `shoot` motion blur.
- `film.ts`: the onion film itself, one picture per phrase. `tears.ts`: the painted insides.
- **Measured:** first draft, a fast move every 16 s and a new picture every 3.8 s. Redo: every 0.9 s and every 1.3 s.
- **Traps:** an overshooting whip shows the picture's edge (scale it up a touch); skin that looks see-through means the triangles face inwards; keep the holding hand behind the blade; droplets need motion blur or they look like beads.
- Needs `public/sheriff/assets/moves_mh/walk.glb` (CC0, not in git).

## Look
- Ground `#0b0d10` (blue-black) for the outside, `#0d0a0e` (warm black) for the inside. Never pure black.
- One warm light from the upper left. `plate()` multiplies it over the whole set, so every layer agrees.
- Top and bottom fade to the ground. The caption sits in the top fade.
- Every shape goes through `solid()`: light falloff, texture, dark soft edge, thin rim. No flat fills.
- Texture is stretched to match the material: wood `[5, .32]`, steel `[6, .12]`, fibres `[.5, 2.2]`.
- Shadow stripes (`blinds: .34`) on outside shots only.
- One glow colour per reel, for the thing that matters (default amber `#ffb84d`). Everything else stays natural.
- At least one layer of small loose detail in every shot: drops, grains, hairs, bubbles.

## Shots
1. **The action**, already happening on frame 0: a real household object, very close.
2. **The dive:** ease in to about 5x, blur, and arrive inside. Paint inside pictures wider than the frame, or their edge shows on arrival.
3. **The inside:** an anatomy-plate cutaway with the glow moving through it.
4. Back out to the object, changed. Repeat two or three times.
- Hide each change in a whip, a dive, steam, a passing hand or a matching shape.
- Something always moves, but it is the action, not the camera.
- Far layers: depth .35, blur 16. Table: .85. Subject: 1. Knife or fingers: 1.06 to 1.15.

## People
Avoid whole people here: painted bodies are this style's weak point. Hands are needed in most shots (rule 3), checked close up. If a person is needed, use the black mannequin as a dark shape with a rim light.

## Words and sound
- 24 to 35 s, 90 to 125 words, 200 to 235 words a minute. Narrator Mark.
- First line tells the viewer to do something, or says what happens when they do.
- Our own captions (`Caption.tsx`, `top={345}`, amber underline). Never the blue box.
- Labels: small capitals, thin line, inside the 110 px side margins and below y 576.
- Our usual drone, plus a close, dry sound for each touch (slice, grain, drip). -14 LUFS.
- Facts need sources. No health cures.
- Cover: blue Movie Night, as always.

## Good first topics
See `idea-bank/lamplight-topics.md`.

## Not tested yet
Hands in this style, and how it does with viewers.

## Learned on the onion reel
- A 1/3-size preview of the whole reel, one frame in 24, takes 25 s. Check that before anything else.
- Tear-shaped drops look like icons in flight. Use round beads with a trail.
- Additive glow turns solid yellow above about 100 specks in one spot.
- Labels: check the right edge at full size against the 110 px margin.
