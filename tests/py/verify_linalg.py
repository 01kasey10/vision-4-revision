"""Independent recomputation of Linear Algebra answers with sympy exact arithmetic."""
import math

import sympy as sp


def systems(p):
    A, b = sp.Matrix(p['A']), sp.Matrix(p['b'])
    x = A.LUsolve(b)
    return {'x': float(x[0]), 'y': float(x[1]), 'z': float(x[2]), 'det': float(A.det())}


def matrix_algebra(p):
    A, B = sp.Matrix(p['A']), sp.Matrix(p['B'])
    i, j, pp, q = p['i'], p['j'], p['p'], p['q']
    return {'ab': float((A * B)[i, j]), 'det': float(A.det()), 'inv': float(A.inv()[pp, q]), 'tr2': float((A * A).trace())}


def determinants(p):
    A, k = sp.Matrix(p['A']), p['k']
    B = A.copy()
    B.row_swap(0, 2)
    B[1, :] = B[1, :] + 2 * B[0, :]
    return {'d': float(A.det()), 'dk': float((k * A).det()), 'dinv': float(A.inv().det()), 'dswap': float(B.det())}


def rank(p):
    M = sp.Matrix(p['M'])
    r = M.rank()
    null = len(M.nullspace())
    col = len(M.columnspace())
    onto, one_to_one = r == M.rows, null == 0
    idx = 0 if (onto and not one_to_one) else 1 if (one_to_one and not onto) else 2 if (onto and one_to_one) else 3
    return {'rank': r, 'nullity': null, 'colspace': col, 'onto': ('choice', idx)}


def transformations(p):
    th, sx, sy, v = sp.rad(p['th']), sp.nsimplify(p['sx']), sp.nsimplify(p['sy']), sp.Matrix(p['v'])
    R = sp.Matrix([[sp.cos(th), -sp.sin(th)], [sp.sin(th), sp.cos(th)]])
    S = sp.diag(sx, sy)
    T = S * R  # rotation first
    Tv = T * v
    return {'Tx': float(Tv[0]), 'Ty': float(Tv[1]), 'm12': float(T[0, 1]), 'det': float(T.det())}


def eigen(p):
    A = sp.Matrix(p['A'])
    ev = A.eigenvects()
    vals = sorted(float(e[0]) for e in ev)
    big = max(ev, key=lambda e: e[0])
    v = big[2][0]
    slope = float(v[1] / v[0]) if v[0] != 0 else float(v[0] / v[1])
    return {'big': vals[-1], 'small': vals[0], 'slope': slope, 'tr': float(sum(e[0] * e[1] for e in ev))}


VERIFIERS = {
    'linalg.systems.gauss-3x3': systems,
    'linalg.matrix.product-inverse': matrix_algebra,
    'linalg.determinants.properties': determinants,
    'linalg.span-basis.rank-nullity': rank,
    'linalg.transformations.rotate-scale': transformations,
    'linalg.eigen.2x2': eigen,
}
