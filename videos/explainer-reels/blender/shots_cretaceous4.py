"""The edit of the Cretaceous film, part 4."""


def table(at, end):
    cuts = [('close', 0), ('open_', at('then') - .15), ('light', at('then', 1) - .15), ('fire', at('five') - .15), ('down', at('then', 2) - .15),
            ('marcus', at('first') - .3), ('sorry', at('three') - .2), ('over', at('over') - .2), ('wrist', at('wrist') - .25), ('looked', at('looked') - .3),
            ('hut', at('hut') - .35), ('river', at('river') - .3), ('filter', at('filter') - .3), ('through', at('then', 3) - .15), ('home', at('home') - .15),
            ('moved', at('then', 4) - .15), ('bird', at('one', 2) - .15), ('seven', at('so') - .15)]
    return [(n, t, ('cretaceous4', n), {}) for n, t in cuts] + [('end', end + 2.6, None, {})]
