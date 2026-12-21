"""The edit of the Cretaceous film, part 3."""


def table(at, end):
    cuts = [('stand', 0, 'stand'), ('river', at('so') - .15, 'river'), ('drag', at('the', 1) - .15, 'drag_'), ('follow', at('i', 3) - .15, 'follow'), ('clearing', at('it') - .15, 'clearing_'), ('kill', at('but') - .15, 'kill'),
            ('tracks', at('its') - .15, 'tracks'), ('flock', at('birds') - .15, 'flock'), ('cut', at('i', 5) - .15, 'cut'), ('lift', at('then', 1) - .15, 'lift'), ('me', at('they', 1) - .15, 'me')]
    return [(n, t, ('cretaceous3', fn), {}) for n, t, fn in cuts] + [('end', end + 2.6, None, {})]
