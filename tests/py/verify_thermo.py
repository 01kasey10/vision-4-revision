"""Independent recomputation of ENGN2222 Thermodynamics answers.
Ideal-gas answers: numerical integration / root finding. Steam and R134a answers: CoolProp directly
(not the embedded tables), so the embedded data in js/data/properties.js is verified too."""
import math

from CoolProp.CoolProp import PropsSI
from scipy.integrate import quad
from scipy.optimize import brentq

R, cp, cv, k = 0.287, 1.005, 0.718, 1.4
K = lambda c: c + 273.15


def ideal_gas(p):
    V, P1, T1, T2, P3 = p['V'], p['P1'], K(p['T1']), K(p['T2']), p['P3']
    m1 = P1 * V / (R * T1)
    P2 = m1 * R * T2 / V
    m3 = P3 * V / (R * T1)
    return {'m1': m1, 'P2': P2, 'dm': m1 - m3, 'rho': m1 / V}


def polytropic(p):
    m, P1, T1, n, r = p['m'], p['P1'], K(p['T1']), p['n'], p['r']
    V1 = m * R * T1 / P1
    P2 = P1 * r
    V2 = V1 * (P1 / P2) ** (1 / n)
    C = P1 * V1 ** n
    W = quad(lambda V: C / V ** n, V1, V2)[0]
    T2 = P2 * V2 / (m * R)
    dU = m * cv * (T2 - T1)
    return {'T2': T2 - 273.15, 'W': W, 'dU': dU, 'Qh': dU + W}


def open_systems(p):
    if p['variant'] == 'nozzle':
        T1, V1, T2, A2, P2 = K(p['T1']), p['V1'], K(p['T2']), p['A2'] * 1e-4, p['P2']
        V2 = brentq(lambda v: cp * 1000 * T1 + V1 ** 2 / 2 - (cp * 1000 * T2 + v ** 2 / 2), 0, 1e4)
        rho = P2 / (R * T2)
        return {'V2': V2, 'rho2': rho, 'mdot': rho * A2 * V2}
    md, T1, T2, Ql = p['md'], p['T1'], p['T2'], p['Ql']
    W = brentq(lambda W: (-Ql) - W - md * cp * (T2 - T1), -1e9, 1e9)
    return {'W': W, 'dh': cp * (T1 - T2), 'w': W / md}


def second_law(p):
    TH, TL, QH, W = p['TH'], p['TL'], p['QH'], p['W']
    QL = QH - W
    cyc = QH / TH - QL / TL
    verdict = 1 if abs(cyc) < 1e-9 else (0 if cyc < 0 else 2)
    return {'verdict': ('choice', verdict), 'QL': QL, 'cyc': cyc, 'etaC': (QH - QH * TL / TH) / QH}


def carnot(p):
    TH, TL, W, Th2, Tl2 = K(p['TH']), K(p['TL']), p['Wdot'], K(p['Th2']), K(p['Tl2'])
    # reversible: QL/TL = QH/TH and QH = QL + W
    QL = W * TL / (TH - TL)
    QH = QL + W
    eta = (Th2 - Tl2) / Th2  # reversible engine: W/QH with QL/QH = TL/TH
    return {'COPR': QL / W, 'COPHP': QH / W, 'QL': QL, 'eta': eta}


def entropy(p):
    P1, T1, r, etc = p['P1'], p['T1'], p['r'], p['etc']
    Rk = cp * (k - 1) / k  # gas constant consistent with the stated cp and k
    T2s = brentq(lambda T: cp * math.log(T / T1) - Rk * math.log(r), T1, 10 * T1)
    T2 = T1 + (T2s - T1) / etc
    ds = quad(lambda T: cp / T, T1, T2)[0] - R * math.log(r)
    return {'T2s': T2s, 'T2': T2, 'w': cp * (T2 - T1), 'ds': ds}


def brayton(p):
    rp, T1, T3, md = p['rp'], p['T1'], p['T3'], p['md']
    Rk = cp * (k - 1) / k
    T2 = brentq(lambda T: cp * math.log(T / T1) - Rk * math.log(rp), T1, 10 * T1)
    T4 = brentq(lambda T: cp * math.log(T / T3) + Rk * math.log(rp), 1, T3)
    wc, wt = cp * (T2 - T1), cp * (T3 - T4)
    qin = cp * (T3 - T2)
    return {'eta': (wt - wc) / qin, 'wn': wt - wc, 'bwr': wc / wt, 'P': (wt - wc) * md / 1000}


def rankine(p):
    Pb, Tb, Pc = p['Pb'] * 1e6, K(p['Tb']), p['Pc'] * 1e3
    W = 'Water'
    h1 = PropsSI('H', 'P', Pc, 'Q', 0, W) / 1e3
    v1 = 1 / PropsSI('D', 'P', Pc, 'Q', 0, W)
    wp = v1 * (Pb - Pc) / 1e3
    h2 = h1 + wp
    h3 = PropsSI('H', 'P', Pb, 'T', Tb, W) / 1e3
    s3 = PropsSI('S', 'P', Pb, 'T', Tb, W)
    h4 = PropsSI('H', 'P', Pc, 'S', s3, W) / 1e3
    x4 = PropsSI('Q', 'P', Pc, 'S', s3, W)
    wt = h3 - h4
    return {'x4': x4, 'wt': wt, 'eta': (wt - wp) / (h3 - h2), 'md': p['Pnet'] * 1e3 / (wt - wp), 'wp': wp}


def tables(p):
    P, v, Vt = p['P'] * 1e3, p['v'], p['Vt']
    x = PropsSI('Q', 'P', P, 'D', 1 / v, 'Water')
    h = PropsSI('H', 'P', P, 'D', 1 / v, 'Water') / 1e3
    assert 0 < x < 1
    return {'state': ('choice', 0), 'x': x, 'h': h, 'mg': x * Vt / v}


def refrigeration(p):
    Te, Pc, Qc = K(p['Te']), p['Pc'] * 1e6, p['Qcap']
    F = 'R134a'
    h1 = PropsSI('H', 'T', Te, 'Q', 1, F) / 1e3
    s1 = PropsSI('S', 'T', Te, 'Q', 1, F)
    h2 = PropsSI('H', 'P', Pc, 'S', s1, F) / 1e3
    h3 = PropsSI('H', 'P', Pc, 'Q', 0, F) / 1e3
    qL, w = h1 - h3, h2 - h1
    md = Qc / qL
    return {'qL': qL, 'COP': qL / w, 'md': md, 'Win': md * w}


def wall(p):
    import numpy as np
    A, L1, k1, L2, k2, hi, ho, Ti, To = (p[x] for x in ['A', 'L1', 'k1', 'L2', 'k2', 'hi', 'ho', 'Ti', 'To'])
    # nodal network: unknown surface temps T_si, T_12, T_so
    G = [hi * A, k1 * A / L1, k2 * A / L2, ho * A]
    M = np.array([[G[0] + G[1], -G[1], 0], [-G[1], G[1] + G[2], -G[2]], [0, -G[2], G[2] + G[3]]])
    T = np.linalg.solve(M, [G[0] * Ti, 0, G[3] * To])
    q = G[0] * (Ti - T[0])
    return {'q': q, 'Tsi': T[0], 'T12': T[1], 'U': q / (A * (Ti - To))}


VERIFIERS = {
    'thermo.ideal-gas.tank': ideal_gas,
    'thermo.first-law-closed.polytropic': polytropic,
    'thermo.first-law-open.nozzle-turbine': open_systems,
    'thermo.second-law.claimed-engine': second_law,
    'thermo.carnot.engine-fridge-hp': carnot,
    'thermo.entropy.compressor': entropy,
    'thermo.brayton.air-standard': brayton,
    'thermo.rankine.ideal': rankine,
    'thermo.tables.wet-steam': tables,
    'thermo.refrigeration.vapour-compression': refrigeration,
    'thermo.heat-transfer.composite-wall': wall,
}
