# Ultron

Voice assistant for Claude Code. Say "Hey Ultron, <request>"; it runs the request through one long-lived `claude -p` process in the ClaudeCode folder and speaks back what it is doing and the answer.

Run: double-click `start.bat` (or `py -3.13 ultron.py`). First run downloads the Whisper model.
Test: `py -3.13 test_ultron.py`

- Say "Hey Ultron" alone and it answers "Yes?". For 10 s after each reply you can skip the wake word (e.g. "yes" to a "Confirm?").
- A short beep means it heard the request. "Stop" or "cancel" kills the running task. "New session" starts a fresh conversation. The session is saved in `.session`, so a restart continues it.
- Speech-to-text and the wake word run locally. Only the text of your request goes to Claude, after the wake word.
- `start.bat` sets `ULTRON_ALL_PERMS=1`: Claude runs with `--dangerously-skip-permissions`. Set it to 0 for the allow-list in `ultron.py`.
- Claude runs with hooks off (`disableAllHooks`) so plugin trailers are not read aloud and startup is lighter.

## Latency (measured on this PC, no GPU)

Per simple command: ~0.5 s end-of-speech wait + ~0.8 s transcribe + ~2 s Claude + ~0.3 s voice. Before: a new `claude -p` per command cost ~10 s.
Claude starts once at launch (~6 s warm-up); after "Stop" or "New session" it restarts in the background.

- `ULTRON_WHISPER`: `tiny.en` (default, fastest), `base.en` (more accurate, ~0.7 s slower), `small.en` (~4 s, too slow on CPU).
- `ULTRON_EFFORT`: `low` (default) to `high`. Higher thinks longer on hard requests.
- `ULTRON_MODEL`: `sonnet` (set in `start.bat`) or `haiku` for speed.

## Voice

Piper neural voices run locally from `voices/` (not committed; ~60-120 MB each). The default is `en_US-norman-medium` with `ULTRON_FX=1`, which lowers the pitch ~9% and adds a faint metallic echo. `ULTRON_FX=0` turns that off.

- `ULTRON_VOICE` = a file name in `voices/` without `.onnx`: `en_US-norman-medium`, `en_US-ryan-high` (best quality, ~1 s slower), `en_GB-alan-medium`, `en_GB-northern_english_male-medium`.
- More voices: `py -3.13 -m piper.download_voices <name>` from inside `voices/`. List: https://huggingface.co/rhasspy/piper-voices
- If Piper or the voice file is missing it falls back to the Windows "David" voice.
- This is a similar-feeling synthetic voice, not a clone of the film's actor.

Other env vars: `ULTRON_MIC` (input device index, default is the Windows default mic). Claude's own log goes to `ultron.log`.

Not built yet: on-screen status box, hotkey stop, speaker (voice) check, start at login, speaking sentences while Claude is still writing them.
