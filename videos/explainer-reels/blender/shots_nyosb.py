"""The edit of the Lake Nyos film, Blender version: the same shots and times as src/Nyos.tsx."""
CUTS = [('open', 0), ('lamp', 3.3), ('village', 6.8), ('tilt', 10.8), ('crater', 13.1), ('cut', 16.9), ('fountain', 36.5), ('spill', 39.1), ('flood', 43.3), ('reach', 51.6),
        ('fire', 54.6), ('lamp2', 56.6), ('cattle', 57.3), ('still', 60.3), ('dawn', 64.1), ('red', 68.2), ('raft', 71.2), ('dusk', 77.3)]


def table(at, end):
    return [(k, t, ('nyos', 'shot'), {'k': k, 't0': t}) for k, t in CUTS] + [('end', end + 2.5, None, {})]
