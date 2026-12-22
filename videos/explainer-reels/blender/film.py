"""Draws shots of a Blender film. Job file named by FILM_JOB: {"shot": "push", "frames": [1, 40] or "all", "scale": 70, "samples": 24, "dir": where pictures go, "words": words.json, ...}
Pictures are numbered by film frame, so the whole film is one folder. Existing pictures are kept when "resume" is on."""
import bpy, ctypes, hashlib, json, os, sys, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))


def free_gb():
    class M(ctypes.Structure): _fields_ = [('size', ctypes.c_ulong), ('load', ctypes.c_ulong)] + [(k, ctypes.c_ulonglong) for k in ('total', 'free', 'a', 'b', 'c', 'd', 'e')]
    m = M(); m.size = ctypes.sizeof(M); assert ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m)); return m.free / 1e9


def pixels(p):
    """Fingerprint of the picture alone: the rest of a PNG holds timestamps that always differ."""
    b = open(p, 'rb').read(); i = 8; h = hashlib.md5()
    while i < len(b):
        n = int.from_bytes(b[i:i + 4], 'big')
        if b[i + 4:i + 8] == b'IDAT': h.update(b[i + 8:i + 8 + n])
        i += 12 + n
    return h.digest()


log = os.open(os.environ['FILM_JOB'] + '.log', os.O_WRONLY | os.O_CREAT | os.O_TRUNC); os.dup2(log, 1); os.dup2(log, 2)  # the Store build hides Blender's messages
job = json.load(open(os.environ['FILM_JOB'])); out = {'shot': job['shot'], 'frame_s': []}; t0 = time.time()
try:
    import importlib, re; shots = importlib.import_module(job.get('shots', 'shots'))
    words = json.load(open(job['words'], encoding='utf8')); spoken = [(re.sub(r"[^a-z0-9']", '', w['w'].lower()), w['s']) for w in words]
    table = shots.table(lambda text, nth=0: [s for w, s in spoken if w == text][nth], words[-1]['e'])
    cf = f"{os.path.dirname(job['words'])}/../../reels/{os.path.basename(os.path.dirname(job['words']))}/film.json"; cfg = json.load(open(cf)) if os.path.exists(cf) else {}; fps, step = cfg.get('fps', 30), cfg.get('step', 1)  # step 2: every picture is held for two, like stop motion
    grid = lambda t: round(t * fps / step) * step
    i = next(i for i, s in enumerate(table) if s[0] == job['shot']); name, start, (module, func), extra = table[i]; first, last = grid(start), grid(table[i + 1][1]); n = last - first
    class Shot: pass
    S = Shot(); S.n, S.job = n, job; S.f = lambda text, nth=0: round([s for w, s in spoken if w == text][nth] * fps) - first; S.cache = job['cache'] + '/' + name; S.look = {'scale': job.get('scale', 60), 'samples': job.get('samples', 24), 'tile': job.get('tile', '8')}
    getattr(importlib.import_module(module), func)(S, **extra); out['setup_s'] = round(time.time() - t0); out['n'] = n
    sc = bpy.context.scene; os.makedirs(job['dir'], exist_ok=True)
    last = (None, None)
    for f in range(1, n + 1, step) if job['frames'] == 'all' else [x if x > 0 else n + x for x in job['frames']]:
        f -= (f - 1) % step; p = f"{job['dir']}/{first + f - 1:05d}.png"
        if job.get('resume') and os.path.exists(p) and os.path.getsize(p) > 1000: continue
        t = time.time(); sc.frame_set(f); sc.render.filepath = p[:-4] + '.part.png'; bpy.ops.render.render(write_still=True); os.replace(p[:-4] + '.part.png', p); out['frame_s'].append(round(time.time() - t, 1))
        same = pixels(p)  # the camera always drifts, so two equal pictures mean the graphics chip has stopped drawing
        if same == last[0] and not getattr(S, 'still', False): os.remove(p); os.remove(last[1]); raise RuntimeError(f'Blank or repeated picture at {p}')
        last = (same, p); out['least_gb'] = round(min(out.get('least_gb', 99), free_gb()), 1)
        if free_gb() < job.get('min_gb', 1.5): raise MemoryError('LOW MEMORY: stopping so the PC stays healthy; the queue carries on from here')
except Exception: out['error'] = traceback.format_exc()
open(os.environ['FILM_JOB'] + '.done', 'w').write(json.dumps(out))
