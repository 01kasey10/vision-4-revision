"""Independent recomputation of PHYS1101 generator answers (ODE integration, linear solves, sympy)."""
import math

import numpy as np
import sympy as sp
from scipy.integrate import solve_ivp

g = 9.81


def projectile(p):
    v, th, h = p['v'], math.radians(p['th']), p['h']
    def f(t, s): return [s[2], s[3], 0.0, -g]
    hit = lambda t, s: s[1]
    hit.terminal, hit.direction = True, -1
    sol = solve_ivp(f, (0, 100), [0, h, v * math.cos(th), v * math.sin(th)], events=hit, rtol=1e-12, atol=1e-12, dense_output=True)
    T = sol.t_events[0][-1] if h > 0 else sol.t_events[0][-1]
    s = sol.y_events[0][-1]
    # peak: vy = 0
    tp = v * math.sin(th) / g
    H = sol.sol(tp)[1]
    return {'t': T, 'R': s[0], 'H': H, 'vi': math.hypot(s[2], s[3])}


def table_pulley(p):
    m1, m2, mu, d = p['m1'], p['m2'], p['mu'], p['d']
    a, T = np.linalg.solve([[m1, -1], [m2, 1]], [-mu * m1 * g, m2 * g])
    sol = solve_ivp(lambda t, s: [s[1], a], (0, 100), [0, 0], events=lambda t, s: s[0] - d, rtol=1e-12, atol=1e-13, max_step=0.01)
    tt = sol.t_events[0][0]
    return {'a': a, 'T': T, 'tt': tt, 'vd': a * tt}


def collision(p):
    m1, m2, v1 = p['m1'], p['m2'], p['v1']
    vf = sp.Symbol('vf')
    vfv = sp.solve(sp.Eq(m1 * v1, (m1 + m2) * vf), vf)[0]
    a, b = sp.symbols('a b')
    sols = sp.solve([sp.Eq(m1 * v1, m1 * a + m2 * b), sp.Eq(sp.Rational(1, 2) * m1 * v1 ** 2, sp.Rational(1, 2) * m1 * a ** 2 + sp.Rational(1, 2) * m2 * b ** 2)], [a, b])
    a_, b_ = [s for s in sols if s[1] != 0][0]  # exclude the trivial "no collision" solution
    lost = sp.Rational(1, 2) * m1 * v1 ** 2 - sp.Rational(1, 2) * (m1 + m2) * vfv ** 2
    return {'vf': float(vfv), 'lost': float(lost), 'v1e': float(a_), 'v2e': float(b_)}


def rolling(p):
    k, h, r, th = sp.nsimplify(p['k']), sp.nsimplify(p['h']), sp.nsimplify(p['r']), math.radians(p['th'])
    m, v = sp.symbols('m v', positive=True)
    I = k * m * r ** 2
    vs = sp.solve(sp.Eq(m * sp.Float(g) * h, sp.Rational(1, 2) * m * v ** 2 + sp.Rational(1, 2) * I * (v / r) ** 2), v)[0]
    krot = sp.Rational(1, 2) * I * (vs / r) ** 2
    ktot = krot + sp.Rational(1, 2) * m * vs ** 2
    # incline dynamics: m a = m g sin th - f ; f r = I a / r
    a, f = sp.symbols('a f')
    sol = sp.solve([sp.Eq(m * a, m * g * math.sin(th) - f), sp.Eq(f * r, I * a / r)], [a, f])
    return {'v': float(vs), 'w': float(vs / r), 'frac': float(sp.simplify(krot / ktot)), 'a': float(sol[a])}


def spring(p):
    m, k, A = p['m'], p['k'], p['A']
    f = lambda t, s: [s[1], -k / m * s[0]]
    zero = lambda t, s: s[0]
    zero.direction = 0
    sol = solve_ivp(f, (0, 50 * math.sqrt(m / k) * 2 * math.pi / 6), [A, 0], events=zero, rtol=1e-12, atol=1e-14, dense_output=True)
    tz = sol.t_events[0]
    T = tz[2] - tz[0]
    vmax = abs(sol.y_events[0][0][1])
    th = sp.Symbol('t')
    # time when x = A/2 first: from numerical solution
    from scipy.optimize import brentq
    t_half = brentq(lambda t: sol.sol(t)[0] - A / 2, 0, tz[0])
    return {'T': T, 'vmax': vmax, 'E': 0.5 * m * vmax ** 2, 'vhalf': abs(sol.sol(t_half)[1])}


def string(p):
    T, mu, L, n = p['T'], p['mu'], p['L'], p['n']
    v = math.sqrt(T / mu)
    k = sp.Symbol('k', positive=True)
    # standing-wave condition with fixed ends: sin(kL) = 0 -> n-th positive root
    kn = float(sp.nsolve(sp.sin(k * L), k, (n * math.pi / L) * 1.01))
    k1 = float(sp.nsolve(sp.sin(k * L), k, (math.pi / L) * 1.01))
    f1 = v * k1 / (2 * math.pi)
    return {'v': v, 'f1': f1, 'fn': v * kn / (2 * math.pi), 'lam': 2 * math.pi / kn, 'f4': math.sqrt(4 * T / mu) * k1 / (2 * math.pi)}


def relativity(p):
    b = sp.nsimplify(p['beta'])
    c = 299792458
    gam = 1 / sp.sqrt(1 - b ** 2)
    t = gam * sp.nsimplify(p['tau'])
    return {'gam': float(gam), 't': float(t), 'dist': float(b * c * t * sp.Rational(1, 10 ** 6)), 'Lc': float(p['L0'] / gam),
            'KE': float((gam - 1) * sp.nsimplify(p['mc2']))}


VERIFIERS = {
    'phys.kinematics.projectile': projectile,
    'phys.dynamics.table-pulley': table_pulley,
    'phys.energy-momentum.collision': collision,
    'phys.rotation.rolling': rolling,
    'phys.oscillations.spring-mass': spring,
    'phys.waves.string': string,
    'phys.relativity.dilation': relativity,
}
