"""Draws shots of a Blender film. Job file named by FILM_JOB: {"shot": "push", "frames": [1, 40] or "all", "scale": 70, "samples": 24, "dir": where pictures go, "words": words.json, ...}
Pictures are numbered by film frame, so the whole film is one folder. Existing pictures are kept when "resume" is on."""
import bpy, json, os, sys, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
job = json.load(open(os.environ['FILM_JOB'])); out = {'shot': job['shot'], 'frame_s': []}; t0 = time.time()
try:
    import importlib, re; shots = importlib.import_module(job.get('shots', 'shots'))
    words = json.load(open(job['words'], encoding='utf8')); spoken = [(re.sub(r"[^a-z0-9']", '', w['w'].lower()), w['s']) for w in words]
    table = shots.table(lambda text, nth=0: [s for w, s in spoken if w == text][nth], words[-1]['e'])
    i = next(i for i, s in enumerate(table) if s[0] == job['shot']); name, start, (module, func), extra = table[i]; first, last = round(start * 30), round(table[i + 1][1] * 30); n = last - first
    class Shot: pass
    S = Shot(); S.n, S.job = n, job; S.f = lambda text, nth=0: round([s for w, s in spoken if w == text][nth] * 30) - first; S.cache = job['cache'] + '/' + name; S.look = {'scale': job.get('scale', 60), 'samples': job.get('samples', 24), 'tile': job.get('tile', '8')}
    getattr(importlib.import_module(module), func)(S, **extra); out['setup_s'] = round(time.time() - t0); out['n'] = n
    sc = bpy.context.scene; os.makedirs(job['dir'], exist_ok=True)
    for f in range(1, n + 1) if job['frames'] == 'all' else [x if x > 0 else n + x for x in job['frames']]:
        p = f"{job['dir']}/{first + f - 1:05d}.png"
        if job.get('resume') and os.path.exists(p) and os.path.getsize(p) > 1000: continue
        t = time.time(); sc.frame_set(f); sc.render.filepath = p[:-4] + '.part.png'; bpy.ops.render.render(write_still=True); os.replace(p[:-4] + '.part.png', p); out['frame_s'].append(round(time.time() - t, 1))
except Exception: out['error'] = traceback.format_exc()
open(os.environ['FILM_JOB'] + '.done', 'w').write(json.dumps(out))
