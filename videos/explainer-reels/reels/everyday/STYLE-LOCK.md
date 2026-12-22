# STYLE LOCK: "things you touch every day" series

Locked by JT on 2026-12-21 after the voice reel: "this is a repeatable format". Every reel in this series uses it. Change it only on JT's word.

## Daylight test (JT, 2026-12-22, being tried on the phone-number reel; overrides "Look" below for that reel)
- Daylight engine mode (`World.day`), not the near-black background.
- **The black mannequin stays the central figure whenever a human is needed.**
- **Few main objects, each built from lots of real parts.** This is the point JT cares about most: put the work into the objects, not into more sets.
- **The setting changes from reel to reel.** Not the same room and bench every time; pick the place that fits the subject.
- Sound, captions, text layout and pace below are unchanged.

## Look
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
