"""The edit of the football film."""


def table(at, end):
    cuts = [('cold', 0), ('read', at('first') - .15), ('signals', at('he', 3) - .12), ('freeze', at('now') - .12), ('gap', at('and', 2) - .12), ('burst', at('brown', 1) - .1), ('reset', at('reset') - .15), ('keep', at('same') - .12), ('pocket', at('five') - .12), ('routes', at('higgins') - .25), ('throw', at('burrow', 2) - .15),
            ('catch', at('chase', 4) - .1), ('whole', at("that's", 1) - .1), ('practice', at('and', 5) - .15), ('fail', at('snap') - .1), ('coach', at('coach') - .9)]
    return [(n, t, ('nfl', n), {}) for n, t in cuts] + [('end', end + 1.4, None, {})]
