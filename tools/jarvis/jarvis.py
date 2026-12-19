"""Jarvis: say "Hey Jarvis <request>" and Claude Code does it, repeating the command back and answering.

mic -> local Whisper -> wake word "Jarvis" -> one long-lived `claude -p` process -> ElevenLabs voice.
"""
import collections, difflib, json, os, queue, re, shutil, subprocess, sys, threading, time, urllib.request
from pathlib import Path

HERE = Path(__file__).parent
ROOT = HERE.parent.parent  # the ClaudeCode folder, so CLAUDE.md, skills and memory apply
SESSION_FILE, LOG_FILE = HERE / ".session", HERE / "jarvis.log"
SR, BLOCK = 16000, 512  # 32 ms blocks
SIL_BLOCKS, MAX_BLOCKS = 16, 30 * SR // BLOCK  # 0.5 s of silence ends an utterance; 30 s cap
AWAKE = 10  # seconds after a reply during which no wake word is needed ("yes", follow-ups)
MODEL = os.environ.get("JARVIS_MODEL")  # e.g. "sonnet" for speed; default = your Claude Code default
EFFORT = os.environ.get("JARVIS_EFFORT", "low")  # thinking effort: low is fastest; medium/high for hard tasks
WHISPER = os.environ.get("JARVIS_WHISPER", "tiny.en")  # tiny.en ~0.8 s, base.en ~1.5 s per 5 s of speech (CPU)
MIC = int(os.environ["JARVIS_MIC"]) if os.environ.get("JARVIS_MIC") else None
VOICE = os.environ.get("JARVIS_VOICE", "onwK4e9ZLuTAKqWW03F9")  # ElevenLabs voice id ("Daniel", British); see README
KEY_FILE = ROOT / "tools" / "instagram-dashboard" / ".env"  # ELEVENLABS_API_KEY lives here; not copied, so one place to rotate
BACKUP_VOICE = "en_GB-alan-medium"  # local Piper file in voices/, used when ElevenLabs is unreachable or out of credits
YOLO = os.environ.get("JARVIS_ALL_PERMS") == "1"  # set in start.bat
ALLOWED = "Bash,PowerShell,Read,Edit,Write,Glob,Grep,WebSearch,WebFetch,Skill,Agent,mcp__playwright,mcp__firecrawl"
# shortcut: deny list is a speed bump, the real guard is the confirm-first rule in STYLE; tighten when it misfires.
DENIED = "Bash(rm:*),Bash(rmdir:*),Bash(del:*),Bash(git push --force:*),Bash(git reset --hard:*),PowerShell(Remove-Item:*)"
# Hooks off: otherwise SessionStart plugins add context (slower) and reply trailers that would be read aloud.
HOOKS_OFF = json.dumps({"disableAllHooks": True})
STYLE = (
    "You are Jarvis, JT's AI butler, acting on their PC. Your words are read aloud by text-to-speech. "
    "Manner: a polished, unflappable British butler with dry, understated wit. Address JT as 'sir' now and then, "
    "not every time. Let a wry remark slip into answers when it fits; never let a joke replace or blur the facts, "
    "and drop the humour when something has gone wrong. "
    "When told to do something, your output must begin with one short sentence repeating the command back as under "
    "way, such as 'Opening Chrome now.', written before the first tool call; JT hears nothing until you write it. "
    "Then do it in silence: never narrate steps, tools, commands or progress. When it is "
    "finished, reply with exactly 'Done.' (it is not spoken) unless JT asked for information, something failed or "
    "only partly worked, or you need a decision; then say that. Never say something is done if it is not. "
    "Questions get answered directly, like a normal chat. Keep every message to 1-2 plain spoken sentences: no "
    "markdown, lists, code or URLs. If a request is ambiguous, ask one short question. Before anything "
    "irreversible or outward-facing (deleting, sending a message or email, purchases, posting publicly, "
    "force-pushing, changing account settings), say what you would do, ask 'Confirm?' and do nothing until "
    "the user says yes. Routine commits and pushes follow CLAUDE.md."
)
STOP = {"stop", "cancel", "abort", "never mind", "nevermind", "stop that", "stop it", "stop everything"}
RESET = {"new session", "reset", "start over", "forget everything", "new conversation"}

AUDIO, SAY, JOBS = queue.Queue(), queue.Queue(), queue.Queue()
CLAUDE_LOCK = threading.Lock()  # one conversation turn at a time on the shared process
speaking, state = threading.Event(), {"proc": None, "sid": None, "awake": 0.0, "cancel": False}


# ---------- pure helpers (covered by test_jarvis.py) ----------
def parse_wake(text):
    """Return (heard_wake_word, rest_of_text). The wake word may be Whisper-garbled ('Jervis')."""
    for i, m in enumerate(re.finditer(r"[\w']+", text)):
        if i >= 4:
            break
        if difflib.SequenceMatcher(None, m.group().lower(), "jarvis").ratio() >= 0.82:
            return True, text[m.end():].strip(" ,.:;!?-")
    return False, text.strip()


def _norm(t):
    return re.sub(r"[^a-z ]", "", t.lower()).strip()


def is_stop(cmd):
    return _norm(cmd) in STOP


def is_reset(cmd):
    return _norm(cmd) in RESET


def for_speech(t, limit=350):
    t = re.sub(r"```.*?```", " code omitted. ", t, flags=re.S)
    t = re.sub(r"https?://\S+", "a link", t)
    t = re.sub(r"[`*#>|]", "", t)
    t = re.sub(r"\s+", " ", t).strip()
    if len(t) <= limit:
        return t
    cut = t[:limit]
    i = cut.rfind(". ")
    return (cut[: i + 1] if i > 80 else cut) + " The rest is in the console."


def final_line(first, result):
    """What to speak when a turn ends. 'Done.' stays silent, unless the command was never repeated back."""
    result = (result or "").strip()
    if _norm(result) == "done":
        return "" if first else "Done, sir."
    return "" if result == first else result


# ---------- speech out ----------
def say(text, final=False):
    text = for_speech(text)
    if not text:
        return
    print(f"jarvis: {text}", flush=True)
    if final:  # drop stale "what I'm doing" lines so the answer comes first
        while True:
            try:
                SAY.get_nowait()
            except queue.Empty:
                break
    speaking.set()
    SAY.put(text)


def _sapi_speak():
    # Windows voice: the fallback if Piper or its voice file is missing. SAPI directly, because
    # pyttsx3's runAndWait only spoke the first line when called in a loop.
    import pythoncom, win32com.client
    pythoncom.CoInitialize()  # COM object must live in the thread that uses it
    eng = win32com.client.Dispatch("SAPI.SpVoice")
    for v in eng.GetVoices():
        if "david" in v.GetDescription().lower():
            eng.Voice = v
            break
    return eng.Speak


def _piper_speak():
    import sounddevice as sd
    from piper import PiperVoice
    voice = PiperVoice.load(str(HERE / "voices" / f"{BACKUP_VOICE}.onnx"))

    def speak(text):
        for ch in voice.synthesize(text):
            sd.play(ch.audio_float_array, ch.sample_rate)
            sd.wait()
    return speak


def _eleven_key():
    if os.environ.get("ELEVENLABS_API_KEY"):
        return os.environ["ELEVENLABS_API_KEY"]
    m = re.search(r"^ELEVENLABS_API_KEY\s*=\s*[\"']?([^\"'\s]+)", KEY_FILE.read_text(encoding="utf-8"), re.M)
    return m.group(1)


def eleven_pcm(text):
    """Yield 24 kHz 16-bit mono audio as it is generated, so speech starts before the sentence is finished."""
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/stream?output_format=pcm_24000",
        json.dumps({"text": text, "model_id": "eleven_flash_v2_5",
                    "voice_settings": {"stability": 0.45, "similarity_boost": 0.8}}).encode(),
        {"xi-api-key": _eleven_key(), "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=10) as r:
        while chunk := r.read(4800):  # 0.1 s; read() only returns short at the end, so samples stay whole
            yield chunk


def _eleven_speak(text):
    import sounddevice as sd
    chunks = eleven_pcm(text)
    first = next(chunks)  # connect before opening the speaker, so a failure can go to the backup voice
    with sd.RawOutputStream(samplerate=24000, channels=1, dtype="int16") as out:
        out.write(first)
        for c in chunks:
            out.write(c)


def speaker():
    backup = None
    while True:
        text = SAY.get()
        try:
            _eleven_speak(text)
        except Exception as e:
            print(f"(ElevenLabs voice unavailable: {e}; using the backup voice)", flush=True)
            try:
                backup = backup or _piper_speak()
            except Exception as e2:
                print(f"(Piper voice unavailable: {e2}; using the Windows voice)", flush=True)
                backup = _sapi_speak()
            backup(text)
        if SAY.empty():
            time.sleep(0.3)  # let the room tail die, then discard what the mic heard of us
            while not AUDIO.empty():
                AUDIO.get_nowait()
            speaking.clear()


# ---------- Claude Code ----------
def spawn():
    """Start the long-lived Claude process. Startup (tools, context) costs ~4-8 s once, not per command."""
    cmd = [shutil.which("claude"), "-p", "--input-format", "stream-json", "--output-format", "stream-json",
           "--verbose", "--append-system-prompt", STYLE, "--settings", HOOKS_OFF, "--effort", EFFORT]
    if YOLO:  # no permission checks at all; only STYLE's confirm-first rule stands between a mishearing and an action
        cmd += ["--dangerously-skip-permissions"]
    else:
        cmd += ["--permission-mode", "acceptEdits", "--allowedTools", ALLOWED, "--disallowedTools", DENIED]
    if state["sid"]:
        cmd += ["--resume", state["sid"]]
    if MODEL:
        cmd += ["--model", MODEL]
    state["cancel"] = False
    state["proc"] = subprocess.Popen(cmd, cwd=ROOT, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                     stderr=open(LOG_FILE, "a", encoding="utf-8"), text=True, encoding="utf-8")


def kill_proc():
    p, state["proc"] = state["proc"], None
    if p and p.poll() is None:
        state["cancel"] = True
        subprocess.run(["taskkill", "/T", "/F", "/PID", str(p.pid)], capture_output=True)


def exchange(text, speak=True):
    """Send one message to Claude; speak its first line (the echoed command) and its closing answer, nothing between.
    speak=False is a silent warm-up."""
    with CLAUDE_LOCK:
        got_result = False
        for attempt in (0, 1):
            if not state["proc"] or state["proc"].poll() is not None:
                spawn()
            p, first = state["proc"], ""
            try:
                p.stdin.write(json.dumps({"type": "user", "message": {"role": "user", "content": text}}) + "\n")
                p.stdin.flush()
                lines = iter(p.stdout.readline, "")  # "" = process ended
            except OSError:
                lines = iter(())
            for line in lines:
                try:
                    ev = json.loads(line)
                except ValueError:
                    continue
                if ev.get("type") == "assistant" and speak and not first:
                    text_ = " ".join(b["text"] for b in ev["message"]["content"] if b["type"] == "text").strip()
                    if text_ and _norm(text_) != "done":
                        first = text_
                        say(first)
                elif ev.get("type") == "result":
                    got_result = True
                    state["sid"] = ev.get("session_id") or state["sid"]
                    SESSION_FILE.write_text(state["sid"] or "")
                    out = ev.get("result") or ""
                    if speak and ev.get("is_error"):
                        say("That failed. Check the console.", final=True)
                        print(out)
                    elif speak:
                        say(final_line(first, out))
                    break
            if got_result:
                break
            state["proc"] = None  # process died mid-turn
            if state["cancel"]:
                state["cancel"] = False
                return
            state["sid"] = None  # resume failed (old session gone?): retry once fresh
            SESSION_FILE.unlink(missing_ok=True)
        if not got_result and speak:
            say("I couldn't reach Claude Code.", final=True)
        if speak:
            state["awake"] = time.time() + AWAKE + 6  # a little extra: the reply is still being spoken


def worker():
    while True:
        exchange(JOBS.get())


def warm():
    threading.Thread(target=exchange, args=("Reply with exactly: ok", False), daemon=True).start()


# ---------- listening ----------
def handle(cmd):
    if is_stop(cmd):
        while not JOBS.empty():
            JOBS.get_nowait()
        kill_proc()
        warm()  # restart in the background so the next command is not slow
        say("Stopped.", final=True)
    elif is_reset(cmd):
        state["sid"] = None
        SESSION_FILE.unlink(missing_ok=True)
        kill_proc()
        warm()
        say("Fresh start.", final=True)
    else:
        import winsound
        winsound.Beep(1000, 50)  # instant "got it" while Claude thinks
        if CLAUDE_LOCK.locked() or not JOBS.empty():
            say("Queued.")
        JOBS.put(cmd)


def on_utterance(whisper, audio):
    t0 = time.time()
    segs, _ = whisper.transcribe(audio, language="en", beam_size=1, initial_prompt="Hey Jarvis.")
    text = " ".join(s.text.strip() for s in segs).strip()
    woke, cmd = parse_wake(text)
    if not woke and time.time() > state["awake"]:
        print(f"(ignored, no wake word): {text}", flush=True)
        return
    print(f"heard ({time.time() - t0:.1f}s to transcribe): {text}", flush=True)
    state["awake"] = time.time() + AWAKE
    if cmd:
        handle(cmd)
    elif woke:
        say("Yes?")


def main():
    import numpy as np, sounddevice as sd
    from faster_whisper import WhisperModel
    sys.stdout.reconfigure(encoding="utf-8")
    print(f"loading speech model {WHISPER} (first run downloads it)...", flush=True)
    whisper = WhisperModel(WHISPER, device="cpu", compute_type="int8")
    if SESSION_FILE.exists():
        state["sid"] = SESSION_FILE.read_text().strip() or None
    for fn in (speaker, worker):
        threading.Thread(target=fn, daemon=True).start()
    warm()
    rms = lambda b: float(np.sqrt(np.mean(b * b)))
    with sd.InputStream(samplerate=SR, channels=1, blocksize=BLOCK, dtype="float32", device=MIC,
                        callback=lambda d, *_: AUDIO.put(d[:, 0].copy())):
        thr = max(0.012, 3 * float(np.median([rms(AUDIO.get()) for _ in range(30)])))  # quiet-room noise floor
        say("Good day, sir. Jarvis at your service.")
        buf, pre, silent, active = [], collections.deque(maxlen=10), 0, False
        while True:
            blk = AUDIO.get()
            if speaking.is_set():  # don't hear ourselves
                buf, active = [], False
                pre.clear()
                continue
            loud = rms(blk) > thr
            if not active:
                pre.append(blk)
                if loud:
                    active, buf, silent = True, list(pre), 0
                continue
            buf.append(blk)
            silent = 0 if loud else silent + 1
            if silent >= SIL_BLOCKS or len(buf) >= MAX_BLOCKS:
                audio, buf, active = np.concatenate(buf), [], False
                pre.clear()
                if len(audio) > 0.4 * SR:
                    on_utterance(whisper, audio)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        kill_proc()
