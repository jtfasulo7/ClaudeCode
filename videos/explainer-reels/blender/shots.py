"""The edit: every shot, the moment it starts (from the narration), the scene that draws it, and its settings."""


def table(at, end):
    return [
        ('push', 0, ('plant', 'push'), {}),
        ('press', at('morning') + .12, ('hand', 'press'), {'word': ('pressed', 0)}),
        ('boom', at('seconds') - .25, ('plant', 'boom'), {'word': ('exploded', 0), 'view': 'far'}),
        ('room', at('this') - .15, ('room', 'night'), {}),
        ('turbine', at('if') - .2, ('machine', 'test'), {}),
        ('late', at('but') - .25, ('panel', 'late'), {}),
        ('collapse', at('after') - .15, ('panel', 'collapse'), {}),
        ('dive', at("here's") - .15, ('core', 'dive'), {}),
        ('atoms', at('inside') - .25, ('core', 'atoms'), {}),
        ('soak', at('control') - .25, ('core', 'soak'), {}),
        ('xenon', at('but', 1) - .15, ('core', 'xenon'), {}),
        ('pull', at('so') - .15, ('core', 'pull'), {}),
        ('stop', at('then') - .3, ('hand', 'press'), {'word': ('emergency', 0), 'again': True}),
        ('drop', at('the', 11) - .12, ('core', 'drop'), {}),
        ('flaw', at('but', 2) - .15, ('channel', 'flaw'), {}),
        ('boil', at('water', 1) - .15, ('channel', 'boil'), {}),
        ('hall', at('lifts') - 119 / 30, ('reactor', 'hall'), {}),
        ('open', at('rips') - .05, ('plant', 'boom'), {'word': ('rips', 0), 'view': 'near'}),
        ('folder', at('soviet') - .2, ('folder', 'folder'), {}),
        ('empty', at('operators', 1) - .3, ('room', 'alarm'), {}),
        ('roof', at('firefighters') - .12, ('roof', 'roof'), {}),
        ('lights', at('28') - .2, ('lights', 'lights'), {}),
        ('city', at('a', 7) - .25, ('city', 'city'), {}),
        ('arch', at('forty') - .2, ('arch', 'arch'), {}),
        ('inside', at('and', 3) - .1, ('arch', 'inside'), {}),
        ('end', end + 1.4, None, {}),
    ]
