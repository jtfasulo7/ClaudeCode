"""The edit of the Dyatlov Pass film."""


def table(at, end):
    return [
        ('night', 0, ('dyatlov', 'night'), {}),
        ('ten', at('there') - .15, ('dyatlov', 'ten'), {}),
        ('trek', at('their') - .15, ('dyatlov', 'trek'), {}),
        ('ledge', at('so') - .15, ('dyatlov', 'ledge'), {}),
        ('found', at('weeks') - .2, ('dyatlov', 'found'), {}),
        ('boots', at('boots') - .12, ('dyatlov', 'boots'), {}),
        ('prints', at('nine', 2) - .1, ('dyatlov', 'prints'), {}),
        ('pine', at('at', 1) - .15, ('dyatlov', 'pine'), {}),
        ('lookback', at('as') - .1, ('dyatlov', 'lookback'), {}),
        ('three', at('three') - .15, ('dyatlov', 'three'), {}),
        ('ravine', at('the', 7) - .15, ('dyatlov', 'ravine'), {}),
        ('file', at('the', 8) - .15, ('folder', 'folder'), {'words': (('compelling', 0), ('force', 0), ('more', 1)), 'case': True}),
        ('model', at('sixty') - .2, ('dyatlov', 'model'), {}),
        ('slash', at('so', 1) - .08, ('dyatlov', 'slash'), {}),
        ('run', at('and', 3) - .12, ('dyatlov', 'run'), {}),
        ('tenth', at('and', 4) - .12, ('dyatlov', 'tenth'), {}),
        ('end', end + 1.4, None, {}),
    ]
