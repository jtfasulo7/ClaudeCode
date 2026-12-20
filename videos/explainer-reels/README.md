# Explainer reels

Vertical, narrated 3D explainers drawn entirely in code (Remotion + three.js). `Mold` is the first: how a plastic bottle cap is made.

| Step | Command |
|---|---|
| 1. Write the script, `*key*` words marked | `reels/<name>/script.txt` |
| 2. Record the voice and get the time of every word | `node scripts/voice.mjs <name>` |
| 3. Build the sound effects on those times | `npm run sound` |
| 4. Look at real frames | `node scripts/sheet.mjs Mold out/a.jpg 0 2 4 6` |
| 5. Render to `out/mold.mp4` | `npm run render` |

Scenes read their timing from `words.json` through `at(words, 'word')`, so a new recording re-times the pictures. If a word a scene needs disappears from the script, the render stops and names it.

The voice uses the ElevenLabs key in `tools/instagram-dashboard/.env`, or `ELEVENLABS_API_KEY`. `sound.py` and `Mold.tsx` are specific to this reel; `timing.ts`, `Caption.tsx`, `voice.mjs` and `sheet.mjs` are reusable.

The style rules are in the `explainer-reel` skill (`~/.claude/skills/explainer-reel`).
