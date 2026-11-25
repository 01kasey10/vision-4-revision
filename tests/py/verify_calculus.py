"""Independent recomputation of every Calculus generator answer using sympy (symbolic limits,
derivatives, integrals, series, dsolve) or Python's complex arithmetic."""
import cmath
import math
from functools import lru_cache

import sympy as sp

x, y, t, n = sp.symbols('x y t n')
NS = {'x': x, 'y': y, 'n': n, 'Rational': sp.Rational, 'sqrt': sp.sqrt, 'exp': sp.exp, 'log': sp.log,
      'sin': sp.sin, 'cos': sp.cos, 'pi': sp.pi, 'oo': sp.oo}


def S(expr):
    return sp.sympify(expr, locals=NS)


def R(v):
    """Exact rational from a JS number (all generator params are short decimals)."""
    return sp.Rational(str(v))


@lru_cache(maxsize=None)
def _limit(py, at):
    return float(sp.limit(S(py), x, S(at)))


@lru_cache(maxsize=None)
def _deriv(py, x0):
    return float(sp.diff(S(py), x).subs(x, R(x0)).evalf(30))


@lru_cache(maxsize=None)
def _integral(py, lo, hi):
    return float(sp.integrate(S(py), (x, S(lo), S(hi))).evalf(30))


def limits(p):
    return {f'L{i + 1}': _limit(it['py'], it['at']) for i, it in enumerate(p['items'])}


def differentiation(p):
    return {f'd{i + 1}': _deriv(it['py'], it['x0']) for i, it in enumerate(p['items'])}


def integration(p):
    return {f'I{i + 1}': _integral(it['py'], it['lo'], it['hi']) for i, it in enumerate(p['items'])}


def applications(p):
    v = p['variant']
    if v == 'box':
        L, W = p['L'], p['W']
        V = x * (L - 2 * x) * (W - 2 * x)
        crit = [c for c in sp.solve(sp.diff(V, x), x) if 0 < float(c) < min(L, W) / 2]
        assert len(crit) == 1
        c = crit[0]
        assert float(sp.diff(V, x, 2).subs(x, c)) < 0
        return {'x': float(c), 'V': float(V.subs(x, c)), 'A': float(((L - 2 * x) * (W - 2 * x)).subs(x, c))}
    if v == 'balloon':
        q, r0, T = p['q'], p['r0'], p['T']
        r = sp.Function('r')(t)
        Vol = sp.Rational(4, 3) * sp.pi * r ** 3
        drdt = sp.solve(sp.Eq(sp.diff(Vol, t), q), sp.diff(r, t))[0].subs(r, r0)
        dSdt = sp.diff(4 * sp.pi * r ** 2, t).subs(sp.diff(r, t), drdt).subs(r, r0)
        rs = sp.symbols('rs', positive=True)
        rT = sp.solve(sp.Eq(sp.Rational(4, 3) * sp.pi * rs ** 3, q * T), rs)[0]
        return {'drdt': float(drdt), 'dSdt': float(dSdt), 'rT': float(rT)}
    k = p['k']
    pts = sorted(float(s) for s in sp.solve(sp.Eq(x ** 2, k * x), x))
    a, b = pts
    A = sp.integrate(k * x - x ** 2, (x, a, b))
    Vx = sp.pi * sp.integrate((k * x) ** 2 - x ** 4, (x, a, b))
    xbar = sp.integrate(x * (k * x - x ** 2), (x, a, b)) / A
    return {'A': float(A), 'V': float(Vx), 'xbar': float(xbar)}


@lru_cache(maxsize=None)
def _converges(py):
    return bool(sp.Sum(S(py), (n, 1, sp.oo)).is_convergent())


def series(p):
    a, pp, q, m, k, b, c = p['a'], p['p'], p['q'], p['m'], p['k'], p['b'], p['c']
    Ssum = sp.summation(a * sp.Rational(pp, q) ** n, (n, m, sp.oo))
    T = sp.summation(1 / (n * (n + k)), (n, 1, sp.oo))
    coeff = 1 / (n * sp.Integer(b) ** n)
    Rad = sp.limit(sp.Abs(coeff / coeff.subs(n, n + 1)), n, sp.oo)
    conv = [_converges(o) for o in p['options']]
    assert conv.count(True) == 1, conv
    return {'S': float(Ssum), 'T': float(T), 'R': float(Rad), 'conv': ('choice', conv.index(True))}


def taylor(p):
    f = S(p['fn'])
    k, nn, x0 = p['k'], p['n'], R(p['x0'])
    ser = sp.series(f, x, 0, max(k, nn) + 1).removeO()
    ck = ser.coeff(x, k)
    Pn = sp.series(f, x, 0, nn + 1).removeO()
    Pv = Pn.subs(x, x0)
    exact = f.subs(x, x0)
    return {'ck': float(ck), 'Pn': float(Pv), 'err': float(sp.Abs(exact - Pv).evalf(30))}


def odes(p):
    Y = sp.Function('Y')
    if p['variant'] == 'first':
        a, b, y0, t1 = R(p['a']), R(p['b']), p['y0'], R(p['t1'])
        sol = sp.dsolve(sp.Eq(Y(t).diff(t) + a * Y(t), b), Y(t), ics={Y(0): y0}).rhs
        yinf = sp.limit(sol, t, sp.oo)
        mid = (y0 + yinf) / 2
        th = sp.nsolve(sol - mid, t, 0.5)
        return {'yinf': float(yinf), 'yT': float(sol.subs(t, t1)), 'th': float(th)}
    pp, q, y0, v0, t1 = p['p'], p['q'], p['y0'], p['v0'], R(p['t1'])
    sol = sp.dsolve(sp.Eq(Y(t).diff(t, 2) + pp * Y(t).diff(t) + q * Y(t), 0), Y(t),
                    ics={Y(0): y0, Y(t).diff(t).subs(t, 0): v0}).rhs
    r = sp.symbols('r')
    roots = sp.roots(r ** 2 + pp * r + q, r)
    if all(rt.is_real for rt in roots):
        kind = 1 if len(roots) == 1 else 0
    else:
        kind = 2 if any(sp.re(rt) != 0 for rt in roots) else 3
    return {'yT': float(sol.subs(t, t1).evalf(30)), 'ypT': float(sol.diff(t).subs(t, t1).evalf(30)), 'kind': ('choice', kind)}


def partial(p):
    a, b, c, x0, y0, ux, uy = p['a'], p['b'], p['c'], p['x0'], p['y0'], p['ux'], p['uy']
    f = a * x ** 2 * y + b * y ** 3 + c * sp.exp(x * y)
    at = {x: x0, y: y0}
    fx, fy = sp.diff(f, x).subs(at), sp.diff(f, y).subs(at)
    un = sp.sqrt(ux ** 2 + uy ** 2)
    m, s, xc = p['m'], p['s'], p['xc']
    g = x ** 3 - 3 * m ** 2 * x + s * y ** 2
    pt = {x: xc, y: 0}
    assert sp.diff(g, x).subs(pt) == 0 and sp.diff(g, y).subs(pt) == 0
    H = sp.hessian(g, (x, y)).subs(pt)
    D = H.det()
    cls = 2 if D < 0 else (0 if H[0, 0] > 0 else 1) if D > 0 else 3
    return {'fx': float(fx), 'grad': float(sp.sqrt(fx ** 2 + fy ** 2)), 'Du': float((fx * ux + fy * uy) / un),
            'fxy': float(sp.diff(f, x, y).subs(at)), 'cls': ('choice', cls)}


def complex_(p):
    z1 = complex(p['a'], p['b'])
    z2 = complex(p['c'], p['d'])
    return {'arg': math.degrees(cmath.phase(z1)), 'mod': abs(z1), 'reQ': (z1 / z2).real, 'imP': (z1 * z2).imag,
            'reN': (z1 ** p['n']).real}


VERIFIERS = {
    'calc.limits.standard': limits,
    'calc.diff.rules': differentiation,
    'calc.int.techniques': integration,
    'calc.apps.optimise-rates-area': applications,
    'calc.series.sums-convergence': series,
    'calc.taylor.maclaurin': taylor,
    'calc.odes.first-second-order': odes,
    'calc.partial.gradient': partial,
    'calc.complex.arithmetic-polar': complex_,
}
