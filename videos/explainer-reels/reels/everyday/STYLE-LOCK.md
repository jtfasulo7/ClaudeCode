# STYLE LOCK: "things you touch every day" series

Locked by JT on 2026-12-21 after the voice reel: "this is a repeatable format". Every reel in this series uses it. Change it only on JT's word.

## THE LOOK: Bluetooth (LOCKED by JT, 2026-12-22 evening)
JT on the Bluetooth reel: "your best explainer one so far. Absolutely fantastic work. You killed it. Please lock in that style for those and do not lose it." Every explainer from now on matches it. It replaces "Look (old, dark)" below. Change it only on JT's word.

**Copy from:** `src/Bluetooth.tsx`, `src/bluetooth/{king,rooms,time}.ts`, `src/props.ts`, `src/worlds.ts`, `src/engine/`. **Compare with:** `look/bluetooth-1..9.jpg`; put the new reel's contact sheet beside them before sending. The code is tagged in git as `style-bluetooth`.

What makes it work:
- **Bright daylight.** `day` on every room: warm sun from the upper left (about `[-0.6, 0.66, 0.6]`), softness .004, sky a pale tint of the wall, NeutralToneMapping, no black background, no grid.
- **Clear, cheerful colour.** One plain plaster wall colour per set (pale teal, warm peach, mint, dusty blue), warm oak, steel and brass, and small saturated red, yellow, green and blue objects.
- **The black glossy mannequin is every person** (`mannequin('#5b8fd0')`), dressed for the part: beard, helmet, fur and cape for the king; lab coats and ties; suits. Costume tells you who it is. No face beyond the profile.
- **Four or five different sets, each built like a real place** and cut to on the word: a person or place first, then the thing, then the idea as a big physical object.
- **Ideas become things you could touch.** 79 channels is a 79-bar instrument with two balls hopping on it; the song is six numbered blocks; Wi-Fi is red bricks; time is an hourglass. Never a flat diagram floating in space.
- **Few objects, many real parts:** screws, keys, vents, seams, legs, wood grain.
- **A joke or a surprise you can see** at frame 0 (the dead blue tooth) and another at the end (the runes locking into the logo).
- **Lens and movement:** fov 27, focus .5, env 1.3 (`fly()` in `src/phone/time.ts`), slow drifting moves inside a set, straight cuts between sets, `blur: 3`, 14 light samples.
- **Story shape:** odd fact, why it exists, how it works, the clever bit, a human twist, a last line that pays off the first.
- **Script:** about 190 spoken words, 60 s. Narrator Mark, `elevenlabs_v4`, stability .5, similarity .8, then `align.py` at speed 1.2. Drone at .09.
- **Cover:** Movie Night blue, two-line question title, the reel's funniest or clearest picture.
- Hands: real grip, straight wrists, bent elbows only where the job needs it. Look at every hand close up.
- The setting changes from reel to reel. Don't reuse the same rooms.
- Sound, captions, text layout and pace below are unchanged.

## Look (old, dark: replaced by the Bluetooth look above)
- Code engine (`src/engine/Stage.tsx`, `look: true`): near-black background, faint grid, vignette.
- **The person is the black mannequin:** a dark silhouette (`rimmed({color:'#15181d'}, '#3f6fa8', 2.2)`), blue rim light, no face detail beyond the profile (brow, nose, lips, chin). Same head geometry as `src/Voice.tsx` / `src/Mint.tsx`. Arms are plain capsules with a shoulder and an elbow; hands are a rounded fist.
- Real objects (glass, toothbrush, phone) are lit normally, so they pop against the mannequin.
- Inside views are cut-away "magnified illustrations": glow hairlines (`glowLine`), small labels on leader lines, one accent colour per reel.
- Opening shot: the mannequin doing the everyday action the question is about, from frame 0.

## Sound
- Music: the same drone in every reel (`public/<reel>/fx/drone.mp3`, md5 ad25bc6f…, copied from the voice reel), `music("drone", 0, END, .09-.10, 1.0, 1.2)`.
- Room tone under everything, a soft whoosh on each set change, one weighty hit on the key word.
- **Whoosh rule (JT, 2026-12-22):** a set-change whoosh is a soft brush under the cut, never louder than the room around it. `scripts/mix.py` caps every `hit("whoosh", …)` at gain 0.08 (was 0.25-0.28), 1 s long, eased in over 0.12 s. Never raise the cap in a cues.py. At most one whoosh per set change, and none on cuts inside a set.
- Narrator: Mark via Higgsfield. Master to -14 LUFS.

## Text layout (research/caption-layout.md)
- Captions: y ≈ 345 px (band 288-576 is reserved for them), 84 px, one phrase at a time.
- Labels only inside `LABEL_ZONE`: x 108-860, y 480-1200. The engine clamps them there.
- No text within 110 px of either side: Instagram zooms the reel to fill the phone and cuts the edges.
- Subject: y 480-1180, a little left of centre. Keep y 1250-1920 and the right-hand button rail free of anything important.
- HARD RULE: captions never overlap any other text. Check the contact sheet for it.

## Pace and finish (added 2026-12-21, from the Speedy Dev and Spare Thought Studios studies)
- A new picture on every phrase: a cut about every 1-1.5 s (theirs is 0.7-1 s, ours was 3-6 s). Use `beat(t, times)` from kit.ts and pass `since` as `Shot.punch` for the small zoom-in on each cut.
- Calm camera inside a shot: long lens (fov 18-26), small drift. Cut, don't fly.
- Finish pass (`look: true`) now adds a contrast curve and black fades at the top and bottom of the frame.
- Depth of field on close-ups: `World.dof: true`, then `Shot.focus` 0.3-1.
- One accent colour per reel on a grey/black base. Source credit labels ("NPR, 2026") and real-document panels are welcome, inside LABEL_ZONE.
