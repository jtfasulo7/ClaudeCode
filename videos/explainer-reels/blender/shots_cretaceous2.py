"""The edit of the Cretaceous film, part 2."""


def table(at, end):
    cuts = [('stare', 0), ('roar', at('then') - .25), ('bite', 6.0)]
    return [(n, t, ('cretaceous2', n), {}) for n, t in cuts] + [('end', at('i') - .2, None, {})]
