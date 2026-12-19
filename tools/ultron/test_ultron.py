import numpy as np
from ultron import parse_wake, is_stop, is_reset, for_speech, ultron_fx

assert parse_wake("Hey Ultron, open maxconcreteco.com.") == (True, "open maxconcreteco.com")
assert parse_wake("hey altron what's the weather") == (True, "what's the weather")
assert parse_wake("Ultron.") == (True, "")
assert parse_wake("so then I told him about the electron thing") == (False, "so then I told him about the electron thing")
assert is_stop("Stop.") and is_stop("never mind!") and not is_stop("stop the music player app")
assert is_reset("New session.") and not is_reset("reset my password")
assert "http" not in for_speech("see https://x.com/a now") and "`" not in for_speech("run `ls`")
long = "Sentence number one is here. " * 30
assert len(for_speech(long)) < 420 and for_speech(long).endswith("console.")
x = ultron_fx(np.sin(np.linspace(0, 200, 22050)).astype(np.float32), 22050)
assert abs(len(x) - 22050 * 1.09) < 2 and x.dtype == np.float32 and np.abs(x).max() <= 0.91
print("ok")
