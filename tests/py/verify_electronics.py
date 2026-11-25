"""Independent recomputation of every Electronics generator answer.

Circuits are solved with a generic Modified Nodal Analysis (MNA) solver rather than the
closed-form formulas the JS generators use; transients are integrated numerically with
scipy; filter corners and power-factor correction are found by root-finding.
Each function takes the generator params and returns {quantity_key: value_in_display_units}.
"""
import cmath
import math

import numpy as np
from scipy.integrate import solve_ivp
from scipy.optimize import brentq


# ----------------------------------------------------------------------------- MNA
def mna(n_nodes, elements):
    """Solve a linear DC circuit. Node 0 is ground; nodes 1..n_nodes.
    elements: ('R', a, b, ohms) | ('V', plus, minus, volts) | ('I', frm, to, amps)  [current flows frm -> to through the source]
              ('E', out_p, out_m, ctrl_p, ctrl_m, gain)  [VCVS]
    Returns (v, branch_currents) where v[k] is the voltage of node k (v[0] = 0) and branch currents
    are listed for V and E sources in order (current flowing into the + terminal from the circuit, i.e. through the source from + to -)."""
    vsrc = [e for e in elements if e[0] in ('V', 'E')]
    n, m = n_nodes, len(vsrc)
    A = np.zeros((n + m, n + m))
    z = np.zeros(n + m)

    def stamp(i, j, val):
        if i > 0 and j > 0:
            A[i - 1, j - 1] += val

    k = 0
    for e in elements:
        if e[0] == 'R':
            _, a, b, r = e
            g = 1.0 / r
            stamp(a, a, g); stamp(b, b, g); stamp(a, b, -g); stamp(b, a, -g)
        elif e[0] == 'I':
            _, frm, to, cur = e
            if frm > 0:
                z[frm - 1] -= cur
            if to > 0:
                z[to - 1] += cur
        elif e[0] in ('V', 'E'):
            row = n + k
            p, mn = e[1], e[2]
            if p > 0:
                A[p - 1, row] += 1; A[row, p - 1] += 1
            if mn > 0:
                A[mn - 1, row] -= 1; A[row, mn - 1] -= 1
            if e[0] == 'V':
                z[row] = e[3]
            else:
                _, _, _, cp, cm, gain = e
                if cp > 0:
                    A[row, cp - 1] -= gain
                if cm > 0:
                    A[row, cm - 1] += gain
            k += 1
    x = np.linalg.solve(A, z)
    v = np.concatenate([[0.0], x[:n]])
    return v, x[n:]


# ----------------------------------------------------------------------------- generators
def series_parallel(p):
    Vs, R1, R2, R3 = p['Vs'], p['R1'], p['R2'], p['R3']
    v, _ = mna(2, [('V', 1, 0, Vs), ('R', 1, 2, R1), ('R', 2, 0, R2), ('R', 2, 0, R3)])
    I = (v[1] - v[2]) / R1
    return {'Req': Vs / I / 1e3, 'I': I * 1e3, 'Vp': v[2], 'I2': v[2] / R2 * 1e3, 'I3': v[2] / R3 * 1e3, 'P': Vs * I * 1e3}


def two_node(p):
    v, _ = mna(3, [('V', 1, 0, p['Vs']), ('R', 1, 2, p['R1']), ('R', 2, 0, p['R2']), ('R', 2, 3, p['R3']),
                   ('R', 3, 0, p['R4']), ('I', 0, 3, p['Is'])])
    Va, Vb = v[2], v[3]
    return {'Va': Va, 'Vb': Vb, 'I3': (Va - Vb) / p['R3'] * 1e3, 'P2': Va ** 2 / p['R2'] * 1e3}


def thevenin(p):
    base = [('V', 1, 0, p['Vs']), ('R', 1, 2, p['R1']), ('R', 2, 0, p['R2']), ('R', 2, 3, p['R3'])]
    v, _ = mna(3, base)
    Voc = v[3]
    _, br = mna(3, base + [('V', 3, 0, 0.0)])
    Isc = br[1]  # current through the shorting source from node 3 to ground
    Rth = Voc / Isc
    vL, _ = mna(3, base + [('R', 3, 0, p['RL'])])
    return {'Vth': Voc, 'Rth': Rth / 1e3, 'IN': Isc * 1e3, 'IL': vL[3] / p['RL'] * 1e3, 'Pmax': Voc ** 2 / (4 * Rth) * 1e3}


def transients(p):
    Vs = p['Vs']
    if p['variant'] == 'RC':
        R, C, V0, t1, Vx = p['R'], p['C'], p['V0'], p['t1'], p['Vx']
        f = lambda t, y: [(Vs - y[0]) / (R * C)]
        T = 20 * R * C
        sol = solve_ivp(f, (0, T), [V0], rtol=1e-11, atol=1e-12, dense_output=True)
        tx = brentq(lambda t: sol.sol(t)[0] - Vx, 0, T, xtol=1e-14)
        # time constant: time for the response to cover 1 - 1/e of the step
        tau = brentq(lambda t: sol.sol(t)[0] - (V0 + (Vs - V0) * (1 - math.exp(-1))), 0, T, xtol=1e-14)
        return {'tau': tau * 1e3, 'vC1': sol.sol(t1)[0], 'i0': (Vs - V0) / R * 1e3, 'tx': tx * 1e3}
    R, L, t1, ix = p['R'], p['L'], p['t1'], p['ix']
    f = lambda t, y: [(Vs - R * y[0]) / L]
    T = 30 * L / R
    sol = solve_ivp(f, (0, T), [0.0], rtol=1e-11, atol=1e-14, dense_output=True)
    iinf = sol.sol(T)[0]
    tau = brentq(lambda t: sol.sol(t)[0] - iinf * (1 - math.exp(-1)), 0, T, xtol=1e-15)
    i1 = sol.sol(t1)[0]
    tx = brentq(lambda t: sol.sol(t)[0] - ix, 0, T, xtol=1e-15)
    return {'tau': tau * 1e3, 'iinf': iinf * 1e3, 'i1': i1 * 1e3, 'vL1': Vs - R * i1, 'tx': tx * 1e3}


def series_rlc(p):
    f, Vm, R, L, C = p['f'], p['Vm'], p['R'], p['L'], p['C']
    Zf = lambda fr: R + 1j * 2 * math.pi * fr * L + 1 / (1j * 2 * math.pi * fr * C)
    Z = Zf(f)
    I = Vm / Z
    VC = I / (1j * 2 * math.pi * f * C)
    f0 = brentq(lambda fr: Zf(fr).imag, 1e-3, 1e9, xtol=1e-12, rtol=1e-14)
    return {'Zm': abs(Z), 'th': math.degrees(cmath.phase(Z)), 'Im': abs(I), 'VCm': abs(VC), 'f0': f0}


def ac_power(p):
    V, f, R, X, target = p['V'], p['f'], p['R'], p['X'], p['target']
    w = 2 * math.pi * f
    Z = R + 1j * X
    I = V / Z
    S = V * I.conjugate()
    def pf_with(C):
        Y = 1 / Z + 1j * w * C
        Sn = V * (V * Y).conjugate()
        return Sn.real / abs(Sn), Sn.imag
    C_unity = brentq(lambda C: pf_with(C)[1], 0, 1, xtol=1e-18)
    C = brentq(lambda C: pf_with(C)[0] - target, 0, C_unity, xtol=1e-18)
    return {'I': abs(I), 'P': S.real, 'Q': S.imag, 'pf': S.real / abs(S), 'C': C * 1e6}


def opamps(p):
    A = 1e10
    if p['variant'] == 'inv':
        v, _ = mna(3, [('V', 1, 0, p['Vin']), ('R', 1, 2, p['Rin']), ('R', 2, 3, p['Rf']), ('E', 3, 0, 0, 2, A)])
        return {'gain': v[3] / p['Vin'], 'Vout': v[3], 'If': (v[2] - v[3]) / p['Rf'] * 1e3}
    if p['variant'] == 'noninv':
        v, _ = mna(3, [('V', 1, 0, p['Vin']), ('R', 2, 0, p['Rin']), ('R', 2, 3, p['Rf']), ('E', 3, 0, 1, 2, A)])
        return {'gain': v[3] / p['Vin'], 'Vout': v[3], 'If': (v[2] - v[3]) / p['Rf'] * 1e3}
    v, _ = mna(4, [('V', 1, 0, p['V1']), ('V', 2, 0, p['V2']), ('R', 1, 3, p['R1']), ('R', 2, 3, p['R2']),
                   ('R', 3, 4, p['Rf']), ('E', 4, 0, 0, 3, A)])
    return {'Vout': v[4], 'If': (v[3] - v[4]) / p['Rf'] * 1e3, 'I1': (v[1] - v[3]) / p['R1'] * 1e3}


def diodes(p):
    if p['variant'] == 'cvd':
        v, _ = mna(3, [('V', 1, 0, p['Vs']), ('R', 1, 2, p['R1']), ('V', 2, 3, p['VD']), ('R', 3, 0, p['R2'])])
        I = v[3] / p['R2']
        assert I > 0, 'diode must be forward biased'
        return {'I': I * 1e3, 'V2': v[3], 'PD': p['VD'] * I * 1e3}
    Vs, Vz, Rs, RL = p['Vs'], p['Vz'], p['Rs'], p['RL']
    v, _ = mna(2, [('V', 1, 0, Vs), ('R', 1, 2, Rs), ('V', 2, 0, Vz), ('R', 2, 0, RL)])
    Is = (v[1] - v[2]) / Rs
    IL = v[2] / RL
    Iz = Is - IL
    assert Iz > 0, 'zener must be in breakdown'
    # minimum load: where the unregulated divider output just equals Vz
    RLmin = brentq(lambda r: Vs * r / (Rs + r) - Vz, 1e-6, 1e9, xtol=1e-12)
    return {'Is': Is * 1e3, 'Iz': Iz * 1e3, 'Pz': Vz * Iz * 1e3, 'RLmin': RLmin}


def transistors(p):
    if p['variant'] == 'bjt':
        VCC, R1, R2, RC, RE, b = p['VCC'], p['R1'], p['R2'], p['RC'], p['RE'], p['beta']
        # unknowns VB, IB:  (VCC - VB)/R1 - VB/R2 - IB = 0 ;  VB - 0.7 - (b+1) IB RE = 0
        M = np.array([[-1 / R1 - 1 / R2, -1.0], [1.0, -(b + 1) * RE]])
        rhs = np.array([-VCC / R1, 0.7])
        VB, IB = np.linalg.solve(M, rhs)
        IC, IE = b * IB, (b + 1) * IB
        VCE = VCC - IC * RC - IE * RE
        assert VCE > 0.2
        return {'IB': IB * 1e6, 'IC': IC * 1e3, 'VE': IE * RE, 'VCE': VCE}
    VDD, R1, R2, RD, Vt, kn = p['VDD'], p['R1'], p['R2'], p['RD'], p['Vt'], p['kn']
    v, _ = mna(2, [('V', 1, 0, VDD), ('R', 1, 2, R1), ('R', 2, 0, R2)])
    VG = v[2]
    idsat = lambda vgs: 0.5 * kn * (vgs - Vt) ** 2
    ID = idsat(VG)
    VDS = VDD - ID * RD
    h = 1e-6
    gm = (idsat(VG + h) - idsat(VG - h)) / (2 * h)
    region = 0 if (VG > Vt and VDS >= VG - Vt) else (2 if VG <= Vt else 1)
    return {'ID': ID * 1e3, 'VDS': VDS, 'gm': gm * 1e3, 'region': ('choice', region)}


def rc_filter(p):
    R, C, f = p['R'], p['C'], p['f']
    def H(fr):
        Zc = 1 / (1j * 2 * math.pi * fr * C)
        return Zc / (R + Zc) if p['type'] == 'low' else R / (R + Zc)
    target = 1 / math.sqrt(2)
    fc = brentq(lambda fr: abs(H(fr)) - target, 1e-3, 1e12, xtol=1e-12, rtol=1e-14)
    h = H(f)
    return {'fc': fc, 'dB': 20 * math.log10(abs(h)), 'mag': abs(h), 'ph': math.degrees(cmath.phase(h))}


VERIFIERS = {
    'elec.kvl.series-parallel': series_parallel,
    'elec.nodal.two-node': two_node,
    'elec.thevenin.divider': thevenin,
    'elec.transients.first-order': transients,
    'elec.phasors.series-rlc': series_rlc,
    'elec.ac-power.pf-correction': ac_power,
    'elec.opamps.ideal': opamps,
    'elec.diodes.cvd-zener': diodes,
    'elec.transistors.bias': transistors,
    'elec.filters.first-order-rc': rc_filter,
}
