"""Independent recomputation of the upcoming-course preview generators."""
import cmath
import math

import numpy as np
from scipy.integrate import quad, solve_ivp
from scipy.optimize import brentq

g = 9.81


def hydrostatics(p):
    rho, H, b = p['rho'], p['H'], p['b']
    pg = rho * g * H
    F = quad(lambda y: rho * g * y * b, 0, H)[0]
    M = quad(lambda y: rho * g * y * b * y, 0, H)[0]
    return {'pg': pg / 1000, 'pa': pg / 1000 + 101.3, 'Fr': F / 1000, 'ycp': M / F}


def bernoulli(p):
    D1, D2, Q = p['D1'] / 1000, p['D2'] / 1000, p['Q']
    V1, V2 = Q / (math.pi * D1 ** 2 / 4), Q / (math.pi * D2 ** 2 / 4)
    p2 = brentq(lambda p2: (0 + 0.5 * 1000 * V1 ** 2) - (p2 + 0.5 * 1000 * V2 ** 2), -1e9, 1e9)  # p1 = 0 datum
    return {'V1': V1, 'V2': V2, 'dp': -p2 / 1000}


def reynolds(p):
    nu, D, V, L = p['nu'], p['D'], p['V'], p['L']
    Re = V * D / nu
    out = {'Re': Re, 'regime': ('choice', 0 if Re < 2300 else 2 if Re > 4000 else 1), 'Vmax': 2300 * nu / D, 'Q': V * math.pi * D ** 2 / 4 * 1000}
    if Re < 2300:
        out['hf'] = 32 * nu * L * V / (g * D ** 2)  # Hagen–Poiseuille
    return out


def wind_power(p):
    rho, v, k, D = p['rho'], p['v'], p['k'], p['D']
    pd = 0.5 * rho * v ** 3
    return {'pd': pd, 'ratio': (0.5 * rho * (k * v) ** 3) / pd, 'P': pd * math.pi * (D / 2) ** 2 / 1e6}


def wind_shear(p):
    h1, v1, h2, a, v2m = p['h1'], p['v1'], p['h2'], p['a'], p['v2m']
    v2 = v1 * (h2 / h1) ** a
    aest = brentq(lambda al: v1 * (h2 / h1) ** al - v2m, -2, 2)
    return {'v2': v2, 'pr': (v2 / v1) ** 3, 'aest': aest}


def tsr(p):
    R, v, lam, Cp = p['R'], p['v'], p['lam'], p['Cp']
    w = brentq(lambda w: w * R / v - lam, 0, 100)
    return {'w': w, 'N': w * 60 / (2 * math.pi), 'tip': w * R, 'P': Cp * 0.5 * 1.225 * math.pi * R ** 2 * v ** 3 / 1e6}


def three_phase(p):
    VL, P, pf = p['VL'], p['P'], p['pf']
    Vph = VL / math.sqrt(3)
    S_phase = P / 3 / pf
    I = S_phase / Vph
    Z = Vph / I * cmath.exp(1j * math.acos(pf))
    S = 3 * Vph * (Vph / Z).conjugate()
    return {'IL': I, 'Vph': Vph, 'Q': S.imag / 1000, 'Zph': abs(Z)}


def per_unit(p):
    Sb, Vb, Z, S2, zx = p['Sb'] * 1e6, p['Vb'] * 1e3, p['Z'], p['S2'] * 1e6, p['zx']
    Zb = Vb ** 2 / Sb
    X_ohm = zx * Zb  # actual ohms, base-independent
    return {'Zb': Zb, 'Ib': Sb / (math.sqrt(3) * Vb), 'zpu': Z / Zb, 'znew': X_ohm / (Vb ** 2 / S2)}


def buck(p):
    Vin, Vout, fs, L, Io = p['Vin'], p['Vout'], p['fs'], p['L'], p['Io']
    D = brentq(lambda d: d * Vin - Vout, 0, 1)  # volt-second balance: D Vin = Vout
    T = 1 / fs
    # simulate one switching period of inductor current starting from the trough
    t_on = D * T
    di_on = (Vin - Vout) / L * t_on
    di_off = -Vout / L * (T - t_on)
    assert abs(di_on + di_off) < 1e-9 * max(1, abs(di_on))
    return {'D': D, 'dI': di_on, 'Imax': Io + di_on / 2, 'Iin': Vout * Io / Vin}


def bandgap(p):
    h, c, e = 6.62607015e-34, 299792458, 1.602176634e-19
    Eg, lam = p['Eg'], p['lam'] * 1e-9
    cut = h * c / (Eg * e) * 1e9
    Eph = h * c / lam / e
    return {'cut': cut, 'Eph': Eph, 'frac': (Eph - Eg) / Eph}


bandgap.rel = 2e-5  # problem uses hc = 1239.84 eV nm (rounded CODATA value)


def iv(p):
    Pmp = p['Vmp'] * p['Imp']
    return {'Pmp': Pmp, 'FF': Pmp / (p['Voc'] * p['Isc']), 'eta': Pmp / (1000 * p['A']) * 100}


def arrays(p):
    Voc, beta, Tmin, Vmax, Pm, Tcell, gam = (p[k] for k in ['Voc', 'beta', 'Tmin', 'Vmax', 'Pm', 'Tcell', 'gam'])
    vc = Voc + Voc * beta / 100 * (Tmin - 25)
    n = 0
    while (n + 1) * vc <= Vmax + 1e-9:
        n += 1
    return {'VocCold': vc, 'N': n, 'Phot': Pm + Pm * gam / 100 * (Tcell - 25)}


def droop(p):
    f0, P1, R1, P2, R2, dPL = 50, p['P1'], p['R1'], p['P2'], p['R2'], p['dPL']
    # unknowns: df, dP1, dP2 ; dP1 = -P1/(R1 f0) df ; dP2 = -P2/(R2 f0) df ; dP1 + dP2 = dPL
    A = np.array([[P1 / (R1 * f0), 1, 0], [P2 / (R2 * f0), 0, 1], [0, 1, 1]])
    df, dP1, dP2 = np.linalg.solve(A, [0, 0, dPL])
    return {'df': df, 'dP1': dP1, 'dP2': dP2}


def rocof(p):
    f0, S, H, dP, flim = 50, p['S'], p['H'], p['dP'], p['flim']
    # swing equation (no governor/damping): (2 H S / f0) df/dt = -dP
    ev = lambda t, y: y[0] - flim
    ev.terminal = True
    sol = solve_ivp(lambda t, y: [-dP * f0 / (2 * H * S)], (0, 1000), [f0], events=ev, max_step=0.01, rtol=1e-12, atol=1e-12)
    return {'Ek': H * S / 1000, 'rocof': dP * f0 / (2 * H * S), 't': sol.t_events[0][0]}


def voltage_rise(p):
    V, R, X, P = p['V'], p['R'], p['X'], p['P']
    Z = complex(R, X)
    Vs = V / math.sqrt(3)  # grid-side phase voltage (reference)

    def rise(Pexp):
        # fixed-point solve of the generator-end phase voltage Vr with unity-pf export Pexp (three-phase)
        Vr = complex(Vs, 0)
        for _ in range(200):
            I = (Pexp / 3) / Vr.conjugate()  # current from generator into the feeder
            Vr = Vs + I * Z
        return (abs(Vr) - Vs) * math.sqrt(3)

    eps = 1e-6
    dV = rise(P * eps) / eps  # linearised (small-signal) rise == the stated approximation
    return {'dV': dV, 'pct': dV / V * 100, 'Qabs': P * R / X / 1e6}


voltage_rise.rel = 1e-4

VERIFIERS = {
    'fluids.hydrostatics.gate': hydrostatics,
    'fluids.bernoulli.contraction': bernoulli,
    'fluids.pipe-flow.reynolds': reynolds,
    'wind.resource.power-density': wind_power,
    'wind.shear.power-law': wind_shear,
    'wind.control.tip-speed-ratio': tsr,
    'powersys.three-phase.balanced-load': three_phase,
    'powersys.per-unit.base-change': per_unit,
    'powersys.dcdc.buck': buck,
    'pv.bandgap.cutoff': bandgap,
    'pv.iv-curve.fill-factor': iv,
    'pv.arrays.string-sizing': arrays,
    'grid.frequency.droop': droop,
    'grid.inertia.rocof': rocof,
    'grid.voltage.rise': voltage_rise,
}
