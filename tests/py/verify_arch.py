"""Independent recomputation of ENGN2219 Computer Architecture answers (Python int/bit operations,
exhaustive truth tables, cycle-level pipeline accounting)."""
import itertools
import math


def number_systems(p):
    N, m, pat = p['N'], p['m'], p['pat']
    return {'bin': ('text', format(N, '08b')), 'hex': ('text', format(N, '02X')),
            'tc': ('text', format((-m) & 0xFF, '02X')), 'pat': pat - 256 if pat & 0x80 else pat}


def boolean(p):
    ones = []
    for A, B, C in itertools.product([False, True], repeat=3):
        if eval(p['expr'], {}, {'A': A, 'B': B, 'C': C}):
            ones.append(A * 4 + B * 2 + C)
    pt = p['pt']
    val = eval(p['expr'], {}, {'A': bool(pt & 4), 'B': bool(pt & 2), 'C': bool(pt & 1)})
    return {'mins': ('choice', 0), 'count': len(ones), 'val': int(bool(val))}


def adder(p):
    n, a, b = p['n'], p['a'], p['b']
    mask = (1 << n) - 1
    s = ((a & mask) + (b & mask)) & mask
    signed = s - (1 << n) if s >> (n - 1) else s
    overflow = signed != a + b
    unit = 50 if p['tdel'] == 1 else 30
    return {'res': ('text', format(s, f'0{n}b')), 'signed': signed, 'ovf': ('choice', 1 if overflow else 0),
            'delay': p['nbits'] * 2 * p['tdel'] * unit / 1000}


def pipelining(p):
    d, r, N = p['d'], p['r'], int(p['N'])
    k = len(d)
    Tc = max(d) + r
    # instruction i (0-based) enters stage 0 at cycle i and leaves the last stage at cycle i + k
    finish_cycles = (N - 1) + k
    t_pipe = finish_cycles * Tc
    return {'Tc': Tc, 'lat': k * Tc, 'speed': N * sum(d) / t_pipe, 'tput': 1000 / Tc}


def caches(p):
    C, B, a, addr = p['C'], p['B'], p['a'], p['addr']
    sets = C // (B * a)
    off = int(math.log2(B)); idx = int(math.log2(sets))
    return {'off': off, 'idx': idx, 'tag': 32 - off - idx, 'set': (addr >> off) & (sets - 1),
            'amat': p['hit'] + p['mr'] * p['pen']}


VERIFIERS = {
    'arch.number-systems.conversions': number_systems,
    'arch.boolean.truth-table': boolean,
    'arch.combinational.adder-overflow': adder,
    'arch.pipelining.timing': pipelining,
    'arch.caches.address-amat': caches,
}
