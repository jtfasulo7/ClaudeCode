# Story bible: run this before every build

The short version of `story-psychology.md` (why stories hold people), `film-craft.md` (how picture and sound tell it) and `viral-playbook.md` (what the platforms reward). Read those for the reasons and sources. JT's rules come first: 8 hours max per video; story logic beats polish.

## 1. The story (before any picture)
1. **The first line states something that can't be true**, and the picture is moving within half a second. One normal line, then the wrong one ("It's your wife's voice. But she's asleep in the next room.").
2. **Beats join with "but" or "therefore", never "and then".** Each beat is stranger or worse than the last. One reversal near the middle changes what the story is about.
3. **Walk it as if it were real.** For every character, write what they know, want and do next. List every "why didn't they just…" (call for help, look out the window, wake someone, run). Fix each one on screen, ideally by having them try the obvious move and fail, which becomes the next worse beat.
4. **Plant every object before it's used** (the phone with no signal, the office door, the gun). Plant it early, while the viewer is curious.
5. **Show the danger before the character walks toward it** (Hitchcock's bomb). Keep one surprise, at the end.
6. **Keep the threat unseen; show its evidence** (no footprints, a voice that's slightly off). Familiar but wrong beats monstrous.
7. **End a part on a decision about to be made**, not a bang. Decide the next part's answer before posting, and make sure it fits every clue. Open the next part by restating the cliff in one line and answering it within 5 seconds.
8. **Close every loop you open**, unless it is the cliffhanger.

## 2. The words
- **Second person:** present tense; senses and actions, not feelings named ("your hand won't stop shaking", not "you are scared"). "You" always does the sensible thing.
- **Horror pace:** about 2.2 words a second with pauses. Never describe what's already on screen. Leave 1 s of silence before the cliff.

## 3. The picture
- **Emotion first, then story, then rhythm** (Murch). On a phone, where the eye lands comes next.
- **Fix the map and never break it** (the front door is always screen-left). Moving toward a place always means the same screen direction.
- **Let the cut do the acting:** face, then the thing it's looking at (the door, the gun, the finger). Body and silhouette over facial expression.
- **Hold still for dread; move only for a reason.** Push in when a thought lands. Don't let every shot float.
- **Light has a source you can see:** a warm inside against a cold outside, one bright shape per frame, big dark areas the viewer searches. The TV flicker is the only moving light.
- **Doorways and hallways frame 9:16.** Keep the subject off-centre with empty space on one side; the threat lives in that space.
- **Hands and arms (JT, 2026-12-22, every film with people):** before sending anything, crop in on every visible person's hands and arms, in every shot, across several frames. No elbows locked at 90 degrees, no cocked wrists, no hand hidden so the arm ends at the cuff, no floating props: held things sit in a closed fist. The recorded `walk` and `turn` clips have this fault; use `walkArms()` in `src/sheriff/house.ts`.

## 4. The sound
- **Room tone always; silence is designed.** Drop the music and ambience out at the key moment so what's left hits harder.
- **The unseen voice is the scariest thing in the film.** Muffled and distant at first, then closer and drier each time; the last line too close.
- **Carry sound across cuts** (the next knock starts before the cut). Heartbeat and breath when he hides.
- **No stinger on the cliffhanger:** cut to black on a held breath, then true silence.
- **Sound-off test:** the story still reads from the picture alone.

## 5. Platform
- No title card, no slow establishing intro; frame 0 is already the hook.
- A new question, angle or sound hit every 5–8 s.
- Loop the ending into the opening where possible.
- Burn in captions (as a separate layer).
- Part titles plus a pinned comment link the parts of a series.
