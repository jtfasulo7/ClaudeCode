# STYLE LOCK: Lamplight

Saved 2026-12-23 at JT's request, from the study of @theneuroexplainer (`research/theneuroexplainer-study.md`). **Status: first full reel drawn 2026-12-23 (onions, `src/lamplight/tears.ts` + `onion-reel.tsx`), waiting for JT's verdict.** It does not replace the Bluetooth daylight look. Use it when JT picks it.

**In one line:** a painted close-up in a pool of warm light, then a dive inside it.

**Code:** `src/lamplight/paint.ts` (the look), `onion.ts` (example), `index.tsx` (5-second test). **Compare with:** `look/1..4.jpg`.
**Render the test:** `npx remotion render src/lamplight/index.tsx Lamplight out/lamplight/lamplight-test.mp4 --gl=angle --concurrency=1`. Five seconds took about one minute on this laptop.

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
- Hide each change in a dive, steam, a passing hand or a matching shape. At most four hard cuts.
- Something always moves: slow push, dust, liquid. No hold over 0.5 s.
- Far layers: depth .35, blur 16. Table: .85. Subject: 1. Knife or fingers: 1.06 to 1.15.

## People
Avoid whole people here: painted bodies are this style's weak point. Fingertips and hands only, checked close up. If a person is needed, use the black mannequin as a dark shape with a rim light.

## Words and sound
- 24 to 35 s, 90 to 125 words, 200 to 235 words a minute. Narrator Mark.
- First line tells the viewer to do something, or says what happens when they do.
- Our own captions (`Caption.tsx`, `top={345}`, amber underline). Never the blue box.
- Labels: small capitals, thin line, inside the 110 px side margins and below y 576.
- Our usual drone, plus a close, dry sound for each touch (slice, grain, drip). -14 LUFS.
- Facts need sources. No health cures.
- Cover: blue Movie Night, as always.

## Good first topics
Things you can hold, with a surprise inside: why onions make you cry (test scene exists), what a match does when it strikes, why bread goes stale, how glue sticks, what soap does to grease.

## Not tested yet
Hands in this style, and how it does with viewers.

## Learned on the onion reel
- A 1/3-size preview of the whole reel, one frame in 24, takes 25 s. Check that before anything else.
- Tear-shaped drops look like icons in flight. Use round beads with a trail.
- Additive glow turns solid yellow above about 100 specks in one spot.
- Labels: check the right edge at full size against the 110 px margin.
