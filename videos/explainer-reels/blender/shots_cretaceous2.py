"""The edit of the Cretaceous film, part 2."""


def table(at, end):
    cuts = [('stare', 0), ('roar', at('then') - .25), ('bite', 6.0), ('flee', at('i') - .2), ('sprint', at('ran') + .9), ('hut', at('at', 1) - .2), ('flask', at('the', 2) - .15), ('drink', at('i', 3) - .2), ('fever', at('i', 4) - .25), ('germs', at('gravel', 1) - .2), ('ill', at('the', 6) - .2)]
    return [(n, t, ('cretaceous2', n), {}) for n, t in cuts] + [('end', end + 4, None, {})]
