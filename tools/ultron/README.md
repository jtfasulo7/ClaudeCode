# Ultron

Voice assistant for Claude Code. Say "Hey Ultron, <request>"; it runs the request through `claude -p` in the ClaudeCode folder and speaks back what it is doing and the answer.

Run: double-click `start.bat` (or `py -3.13 ultron.py`). First run downloads the Whisper model (~140 MB).
Test: `py -3.13 test_ultron.py`

- Say "Hey Ultron" alone and it answers "Yes?". For 10 s after each reply you can skip the wake word (e.g. "yes" to a "Confirm?").
- "Stop" or "cancel" kills the running task. "New session" starts a fresh conversation. The session is saved in `.session`, so a restart continues it.
- Speech-to-text and the wake word run locally. Nothing is sent anywhere until the wake word is heard, and then only the text of your request goes to Claude.
- `start.bat` sets `ULTRON_ALL_PERMS=1`: Claude runs with `--dangerously-skip-permissions`. Set it to 0 for the allow-list in `ultron.py`.
- Voice: `ULTRON_VOICE` = part of an installed Windows voice name (`david` default, or `zira`). More voices: Windows Settings > Time & language > Speech.
- Env vars: `ULTRON_MODEL` (e.g. `sonnet` for speed), `ULTRON_MIC` (input device index, default is the Windows default mic).
- Logs from Claude go to `ultron.log`.

Not built yet: on-screen status box, hotkey stop, speaker (voice) check, start at login.
