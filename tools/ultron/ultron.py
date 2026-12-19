"""Ultron: say "Hey Ultron <request>" and Claude Code does it, speaking back what it is doing.

mic -> local Whisper -> wake word "Ultron" -> one long-lived `claude -p` process -> Piper text-to-speech.
"""
import collections, difflib, json, os, queue, re, shutil, subprocess, sys, threading, time
from pathlib import Path

HERE = Path(__file__).parent
ROOT = HERE.parent.parent  # the ClaudeCode folder, so CLAUDE.md, skills and memory apply
SESSION_FILE, LOG_FILE = HERE / ".session", HERE / "ultron.log"
SR, BLOCK = 16000, 512  # 32 ms blocks
SIL_BLOCKS, MAX_BLOCKS = 16, 30 * SR // BLOCK  # 0.5 s of silence ends an utterance; 30 s cap
AWAKE = 10  # seconds after a reply during which no wake word is needed ("yes", follow-ups)
MODEL = os.environ.get("ULTRON_MODEL")  # e.g. "sonnet" for speed; default = your Claude Code default
EFFORT = os.environ.get("ULTRON_EFFORT", "low")  # thinking effort: low is fastest; medium/high for hard tasks
WHISPER = os.environ.get("ULTRON_WHISPER", "tiny.en")  # tiny.en ~0.8 s, base.en ~1.5 s per 5 s of speech (CPU)
MIC = int(os.environ["ULTRON_MIC"]) if os.environ.get("ULTRON_MIC") else None
VOICE = os.environ.get("ULTRON_VOICE", "en_US-norman-medium")  # a file in voices/; see README for others
FX = os.environ.get("ULTRON_FX", "1") == "1"  # lower, slightly metallic voice
YOLO = os.environ.get("ULTRON_ALL_PERMS") == "1"  # set in start.bat
ALLOWED = "Bash,PowerShell,Read,Edit,Write,Glob,Grep,WebSearch,WebFetch,Skill,Agent,mcp__playwright,mcp__firecrawl"
# shortcut: deny list is a speed bump, the real guard is the confirm-first rule in STYLE; tighten when it misfires.
DENIED = "Bash(rm:*),Bash(rmdir:*),Bash(del:*),Bash(git push --force:*),Bash(git reset --hard:*),PowerShell(Remove-Item:*)"
# Hooks off: otherwise SessionStart plugins add context (slower) and reply trailers that would be read aloud.
HOOKS_OFF = json.dumps({"disableAllHooks": True})
STYLE = (
    "You are Ultron, a voice assistant acting on JT's PC. Your words are read aloud by text-to-speech. "
    "Before acting, say one short sentence about what you are about to do. Keep every message to 1-2 plain "
    "spoken sentences: no markdown, lists, code or URLs; say the answer, not how you found it. Questions get "
    "answered directly, like a normal chat. If a request is ambiguous, ask one short question. Before anything "
    "irreversible or outward-facing (deleting, sending a message or email, purchases, posting publicly, "
    "force-pushing, changing account settings), say what you would do, ask 'Confirm?' and do nothing until "
    "the user says yes. Routine commits and pushes follow CLAUDE.md."
)
TOOL_LINES = {"Bash": "Running a command.", "PowerShell": "Running a command.", "Read": "Reading a file.",
              "Edit": "Editing a file.", "Write": "Writing a file.", "WebSearch": "Searching the web.",
              "WebFetch": "Reading a web page.", "Skill": "Using a skill.", "Agent": "Delegating part of this."}
STOP = {"stop", "cancel", "abort", "never mind", "nevermind", "stop that", "stop it", "stop everything"}
RESET = {"new session", "reset", "start over", "forget everything", "new conversation"}

AUDIO, SAY, JOBS = queue.Queue(), queue.Queue(), queue.Queue()
CLAUDE_LOCK = threading.Lock()  # one conversation turn at a time on the shared process
speaking, state = threading.Event(), {"proc": None, "sid": None, "awake": 0.0, "cancel": False}


# ---------- pure helpers (covered by test_ultron.py) ----------
def parse_wake(text):
    """Return (heard_wake_word, rest_of_text). The wake word may be Whisper-garbled ('Altron')."""
    for i, m in enumerate(re.finditer(r"[\w']+", text)):
        if i >= 4:
            break
        if difflib.SequenceMatcher(None, m.group().lower(), "ultron").ratio() >= 0.75:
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


def ultron_fx(a, sr):
    """Pitch and speed down ~9% (the voice is synthesized 8% fast to compensate), plus a faint metallic comb."""
    import numpy as np
    a = np.interp(np.linspace(0, len(a) - 1, int(len(a) * 1.09)), np.arange(len(a)), a)
    o, d1, d2 = a.copy(), int(sr * 0.011), int(sr * 0.023)
    o[d1:] += 0.22 * a[:-d1]
    o[d2:] += 0.12 * a[:-d2]
    return (o / max(1e-6, float(np.abs(o).max())) * 0.9).astype(np.float32)


# ---------- speech out ----------
def say(text, final=False):
    text = for_speech(text)
    if not text:
        return
    print(f"ultron: {text}", flush=True)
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
    from piper import PiperVoice, SynthesisConfig
    voice = PiperVoice.load(str(HERE / "voices" / f"{VOICE}.onnx"))
    cfg = SynthesisConfig(length_scale=0.92 if FX else 1.0)
    list(voice.synthesize("ready", cfg))  # first synthesis is slow; pay for it now

    def speak(text):
        for ch in voice.synthesize(text, cfg):  # one chunk per sentence: the first plays while we wait on the next
            sd.play(ultron_fx(ch.audio_float_array, ch.sample_rate) if FX else ch.audio_float_array, ch.sample_rate)
            sd.wait()
    return speak


def speaker():
    try:
        speak = _piper_speak()
    except Exception as e:
        print(f"(Piper voice unavailable: {e}; using the Windows voice)", flush=True)
        speak = _sapi_speak()
    while True:
        speak(SAY.get())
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
    """Send one message to Claude and speak what comes back. speak=False is a silent warm-up."""
    with CLAUDE_LOCK:
        got_result = False
        for attempt in (0, 1):
            if not state["proc"] or state["proc"].poll() is not None:
                spawn()
            p, last_said = state["proc"], ""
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
                if ev.get("type") == "assistant" and speak:
                    blocks = ev["message"]["content"]
                    said = [b["text"] for b in blocks if b["type"] == "text" and b["text"].strip()]
                    if said:
                        last_said = said[-1]
                        say(last_said)
                    else:
                        for b in blocks:
                            if b["type"] == "tool_use":
                                n = b["name"]
                                line_ = TOOL_LINES.get(n) or ("Working in the browser." if "playwright" in n else
                                                             "Looking that up." if "firecrawl" in n else None)
                                if line_:
                                    say(line_)
                                break
                elif ev.get("type") == "result":
                    got_result = True
                    state["sid"] = ev.get("session_id") or state["sid"]
                    SESSION_FILE.write_text(state["sid"] or "")
                    out = ev.get("result") or ""
                    if speak and ev.get("is_error"):
                        say("That failed. Check the console.", final=True)
                        print(out)
                    elif speak and out.strip() and out.strip() != last_said.strip():
                        say(out, final=True)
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
    segs, _ = whisper.transcribe(audio, language="en", beam_size=1, initial_prompt="Hey Ultron.")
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
        say("Ultron online. Say Hey Ultron, then your request.")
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
