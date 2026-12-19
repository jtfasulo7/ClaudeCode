# Jarvis

Voice assistant for Claude Code. Say "Hey Jarvis, <request>"; it runs the request through one long-lived `claude -p` process in the ClaudeCode folder and speaks the reply.

Run: double-click `start.bat` (or `py -3.13 jarvis.py`). First run downloads the Whisper model.
Test: `py -3.13 test_jarvis.py`

- Say "Hey Jarvis" alone and it answers "Yes?". For 10 s after each reply you can skip the wake word (e.g. "yes" to a "Confirm?").
- For a command it repeats the command back ("Opening Chrome now.") and then works in silence. It speaks again only for an answer, a problem, or a "Confirm?". If it forgot to repeat the command, it says "Done, sir." at the end. Questions are answered directly.
- A short beep means it heard the request. "Stop" or "cancel" kills the running task. "New session" starts a fresh conversation. The session is saved in `.session`, so a restart continues it.
- Speech-to-text and the wake word run locally. Only the text of your request goes to Claude, after the wake word. The text of each spoken reply goes to ElevenLabs.
- `start.bat` sets `JARVIS_ALL_PERMS=1`: Claude runs with `--dangerously-skip-permissions`. Set it to 0 for the allow-list in `jarvis.py`.
- Claude runs with hooks off (`disableAllHooks`) so plugin trailers are not read aloud and startup is lighter.

## Latency (measured on this PC, no GPU)

Per simple command: ~0.5 s end-of-speech wait + ~0.8 s transcribe + ~2 s Claude + ~0.3 s voice (ElevenLabs, first audio). Before: a new `claude -p` per command cost ~10 s.
Claude starts once at launch (~6 s warm-up); after "Stop" or "New session" it restarts in the background.

- `JARVIS_WHISPER`: `tiny.en` (default, fastest), `base.en` (more accurate, ~0.7 s slower), `small.en` (~4 s, too slow on CPU).
- `JARVIS_EFFORT`: `low` (default) to `high`. Higher thinks longer on hard requests.
- `JARVIS_MODEL`: `sonnet` (set in `start.bat`) or `haiku` for speed.

## Voice

ElevenLabs `eleven_flash_v2_5`, streamed. The default voice is "Daniel" (British). The manner and humour come from `STYLE` in `jarvis.py`.

- The key is `ELEVENLABS_API_KEY`, read from `tools/instagram-dashboard/.env` (or the environment). Speech uses that account's credits.
- `JARVIS_VOICE` = an ElevenLabs voice id. "George" (warmer British) is `JBFqnCBsd6RMkjVDRZzb`.
- If ElevenLabs fails (offline, out of credits) it uses the local Piper voice `en_GB-alan-medium` in `voices/` (not committed; get it with `py -3.13 -m piper.download_voices en_GB-alan-medium` from inside `voices/`), then the Windows voice. The console prints why.
- This is a stock British voice with a Jarvis-like manner, not a clone of the film's actor.

Other env vars: `JARVIS_MIC` (input device index, default is the Windows default mic). Claude's own log goes to `jarvis.log`.

Not built yet: on-screen status box, hotkey stop, speaker (voice) check, start at login, speaking sentences while Claude is still writing them.
