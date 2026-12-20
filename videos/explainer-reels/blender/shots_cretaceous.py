"""The edit of the Cretaceous film, part 1."""


def table(at, end):
    cuts = [('wait', 0), ('team_', at('six') - .25), ('works', at('that') - .2), ('dial', at('we') - .2), ('marcus', at('then') - .2), ('jump', at('and') - .15), ('land', at('i', 2) - .25), ('device', at('it', 1) - .2), ('calls', at('something') - .45), ('crawl', at('i', 3) - .25), ('bush', at('and', 1) - .1),
            ('dawn', at('it', 5) - 1.0), ('memory', at('back') - .2), ('alive', at('all') - .2), ('club', at('when', 1) - .2), ('stake', at('that', 1) - .2), ('build', at('sticks') - .15), ('roof', at('by') - .15), ('sky_', at('all', 1) - .2), ('quiet', at('but') - .15),
            ('dusk', at('by', 1) - .2), ('pack_', at('i', 13) - .15), ('shake', at('i', 14) - .2), ('arrive', at('shake') + 2.6), ('river', at('it', 9) - .5), ('steps', at('one', 2) - .4), ('snap', end - .35), ('turn', end + 1.0)]
    return [(n, t, ('cretaceous', n), {}) for n, t in cuts] + [('end', end + 9, None, {})]
