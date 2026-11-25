"""Independent recomputation of MATH2301 answers: networkx for graphs, exhaustive game-tree search for Nim,
direct simulation / enumeration for DFAs."""
import itertools
from functools import lru_cache

import networkx as nx


def graph(p):
    Gr = nx.Graph()
    Gr.add_nodes_from(range(p['n']))
    Gr.add_edges_from(p['E'])
    assert nx.is_connected(Gr)
    odd = sum(1 for _, d in Gr.degree() if d % 2)
    cls = 0 if nx.is_eulerian(Gr) else (1 if nx.has_eulerian_path(Gr) else 2)
    T = nx.minimum_spanning_tree(Gr)
    return {'euler': ('choice', cls), 'sum': sum(d for _, d in Gr.degree()), 'odd': odd,
            'cut': Gr.number_of_edges() - T.number_of_edges()}


@lru_cache(maxsize=None)
def wins(state):
    """True if the player to move wins (normal play) from sorted heap tuple `state`."""
    for i, hp in enumerate(state):
        for take in range(1, hp + 1):
            nxt = list(state); nxt[i] -= take
            if not wins(tuple(sorted(nxt))):
                return True
    return False


def nim(p):
    h = p['h']
    x = h[0] ^ h[1] ^ h[2]
    count = 0
    for i, hp in enumerate(h):
        for take in range(1, hp + 1):
            nxt = list(h); nxt[i] -= take
            if not wins(tuple(sorted(nxt))):
                count += 1
    return {'x': x, 'first': ('choice', 0 if wins(tuple(sorted(h))) else 1), 'wins': count}


def dfa(p):
    delta, acc, word, L = p['delta'], p['acc'], p['word'], p['len']
    def run(w):
        s = 0
        for ch in w:
            s = delta[s][int(ch)]
        return s
    final = run(word)
    count = sum(1 for w in itertools.product('01', repeat=L) if acc[run(w)])
    return {'final': final, 'accept': ('choice', 0 if acc[final] else 1), 'count': count}


VERIFIERS = {
    'ggm.graph-theory.degrees-euler': graph,
    'ggm.games.nim': nim,
    'ggm.automata.dfa-run': dfa,
}
