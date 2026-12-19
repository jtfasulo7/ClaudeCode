from jarvis import parse_wake, is_stop, is_reset, for_speech, final_line

assert parse_wake("Hey Jarvis, open maxconcreteco.com.") == (True, "open maxconcreteco.com")
assert parse_wake("hey jervis what's the weather") == (True, "what's the weather")
assert parse_wake("Jarvis.") == (True, "")
assert parse_wake("put the jars in the car") == (False, "put the jars in the car")
assert is_stop("Stop.") and is_stop("never mind!") and not is_stop("stop the music player app")
assert is_reset("New session.") and not is_reset("reset my password")
assert "http" not in for_speech("see https://x.com/a now") and "`" not in for_speech("run `ls`")
long = "Sentence number one is here. " * 30
assert len(for_speech(long)) < 420 and for_speech(long).endswith("console.")
assert not parse_wake("Travis called earlier")[0]
assert final_line("Opening Chrome now.", "Done.") == ""  # plain actions end in silence
assert final_line("", "Done.") == "Done, sir."  # never a command with no reply at all
assert final_line("Paris, sir.", "Paris, sir.") == ""  # answers are not repeated
assert final_line("Checking the weather now.", "Forty degrees, sir.") == "Forty degrees, sir."
print("ok")
