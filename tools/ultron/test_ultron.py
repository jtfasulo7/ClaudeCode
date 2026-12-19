from ultron import parse_wake, is_stop, is_reset, for_speech

assert parse_wake("Hey Ultron, open maxconcreteco.com.") == (True, "open maxconcreteco.com")
assert parse_wake("hey altron what's the weather") == (True, "what's the weather")
assert parse_wake("Ultron.") == (True, "")
assert parse_wake("so then I told him about the electron thing") == (False, "so then I told him about the electron thing")
assert is_stop("Stop.") and is_stop("never mind!") and not is_stop("stop the music player app")
assert is_reset("New session.") and not is_reset("reset my password")
assert "http" not in for_speech("see https://x.com/a now") and "`" not in for_speech("run `ls`")
long = "Sentence number one is here. " * 30
assert len(for_speech(long)) < 420 and for_speech(long).endswith("console.")
print("ok")
