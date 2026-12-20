"""The edit of the Trojan Horse film."""


def table(at, end):
    cuts = [('midnight', 0), ('belly', at('but') - .12), ('gaze', at('inside', 1) - .12), ('helen', at('it') - .2), ('fleet', at('a', 4) - .1), ('siege', at('ten') - .2), ('achilles', at('achilles') - .1), ('plan', at('so') - .1), ('build', at('the', 5) - .15), ('climb', at('thirty', 1) - .15), ('dawn', at('at') - .15), ('spear', at('a', 6) - .12),
            ('haul', at('they') - .12), ('feast', at('they', 2) - .12), ('slept', at('they', 4) - .12), ('rope', at('then') - .2), ('turn', at('behind', 1) - .15), ('gates', at('the', 13) - .12), ('ash', at('by', 1) - .12), ('dig', at('did') - .12), ('gift', at('but', 1) - .12)]
    return [(n, t, ('troy', n), {}) for n, t in cuts] + [('end', end + 1.4, None, {})]
