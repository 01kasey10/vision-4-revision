"""Independent recomputation of ENGN1217/2217 Mechanics answers: linear equilibrium solves,
numerical shear/moment evaluation, method of joints as a matrix problem, ODE integration, sympy."""
import math

import numpy as np
import sympy as sp
from scipy.integrate import solve_ivp, quad

g = 9.81


def beam_reactions(p):
    L, a, P, w = p['L'], p['a'], p['P'], p['w']
    # unknowns RA, RB: sum Fy, sum M about A (UDL integrated numerically)
    Wtot = quad(lambda x: w, 0, L)[0]
    MA_udl = quad(lambda x: w * x, 0, L)[0]
    RA, RB = np.linalg.solve([[1, 1], [0, L]], [P + Wtot, P * a + MA_udl])
    return {'RA': RA, 'RB': RB, 'MA': P * a + MA_udl}


def _sfbm(L, loads, x):
    """V and M at section x from reactions computed by equilibrium; loads: ('P', a, P) or ('w', w)."""
    Fy = sum(l[2] if l[0] == 'P' else l[1] * L for l in loads)
    MA = sum(l[2] * l[1] if l[0] == 'P' else l[1] * L * L / 2 for l in loads)
    RB = MA / L
    RA = Fy - RB
    V, M = RA, RA * x
    for l in loads:
        if l[0] == 'P' and l[1] < x:
            V -= l[2]; M -= l[2] * (x - l[1])
        if l[0] == 'w':
            V -= l[1] * x; M -= l[1] * x * x / 2
    return V, M, RA, RB


def ss_beam(p):
    L = p['L']
    xs = np.linspace(0, L, 400001)
    if p['variant'] == 'point':
        a, P = p['a'], p['P']
        loads = [('P', a, P)]
        Ms = [_sfbm(L, loads, x)[1] for x in xs[::100]] + [_sfbm(L, loads, a)[1]]
        _, _, RA, RB = _sfbm(L, loads, 0)
        return {'Mmax': max(Ms), 'VL': _sfbm(L, loads, a - 1e-9)[0], 'VR': _sfbm(L, loads, a + 1e-9)[0], 'Mq': _sfbm(L, loads, a / 2)[1]}
    w, xq = p['w'], p['xq']
    loads = [('w', w)]
    Ms = [_sfbm(L, loads, x)[1] for x in xs[::100]]
    V, M, RA, RB = _sfbm(L, loads, xq)
    return {'Mmax': max(Ms), 'Mq': M, 'Vq': V, 'R': RA}


def truss(p):
    L, a, h, P = p['L'], p['a'], p['h'], p['P']
    joints = {'A': (0, 0), 'B': (L, 0), 'C': (a, h)}
    members = [('A', 'C'), ('B', 'C'), ('A', 'B')]
    # unknowns: F_AC, F_BC, F_AB, Ax, Ay, By ; tension positive (pulls on joints)
    rows, rhs = [], []
    loads = {'A': (0, 0), 'B': (0, 0), 'C': (0, -P)}
    for j, (xj, yj) in joints.items():
        rx, ry = [0.0] * 6, [0.0] * 6
        for k, (m1, m2) in enumerate(members):
            if j in (m1, m2):
                o = m2 if j == m1 else m1
                dx, dy = joints[o][0] - xj, joints[o][1] - yj
                ln = math.hypot(dx, dy)
                rx[k] += dx / ln; ry[k] += dy / ln
        if j == 'A':
            rx[3] = 1; ry[4] = 1
        if j == 'B':
            ry[5] = 1
        rows += [rx, ry]; rhs += [-loads[j][0], -loads[j][1]]
    F = np.linalg.solve(np.array(rows), np.array(rhs))
    return {'FAC': F[0], 'FBC': F[1], 'FAB': F[2], 'By': F[5]}


def incline(p):
    m, th, ms, mk = p['m'], math.radians(p['th']), p['ms'], p['mk']
    W = m * g
    N = W * math.cos(th)
    drive = W * math.sin(th)
    slides = drive > ms * N
    fr = mk * N if slides else drive
    a = (drive - mk * N) / m if slides else 0.0
    return {'slide': ('choice', 2 if slides else 0), 'fr': fr, 'Pup': drive + mk * N, 'Pstart': drive + ms * N, 'aDown': a}


def rectilinear(p):
    k, r1, r2, t1, t2 = p['k'], p['r1'], p['r2'], p['t1'], p['t2']
    t = sp.Symbol('t', real=True)
    x = sp.integrate(3 * k * (t - r1) * (t - r2), (t, 0, t))  # x(0) = 0
    v = sp.diff(x, t)
    roots = sorted(float(r) for r in sp.solve(v, t))
    dist = float(sp.integrate(sp.Abs(v), (t, 0, t2)))
    return {'v1': float(v.subs(t, sp.nsimplify(t1))), 'a1': float(sp.diff(v, t).subs(t, sp.nsimplify(t1))), 'tr': roots[-1],
            'disp': float(x.subs(t, t2)), 'dist': dist}


def incline_pulley(p):
    m1, m2, th, mu = p['m1'], p['m2'], math.radians(p['th']), p['mu']
    N = m1 * g * math.cos(th)
    a, T = np.linalg.solve([[m1, -1], [m2, 1]], [-m1 * g * math.sin(th) - mu * N, m2 * g])
    return {'a': a, 'T': T, 'N': N}


def spring_launch(p):
    m, k, dl, mu, s = p['m'], p['k'], p['dl'], p['mu'], p['s']
    # phase 1: spring on smooth surface, x from -dl to 0
    ev = lambda t, y: y[0]
    ev.terminal, ev.direction = True, 1
    sol = solve_ivp(lambda t, y: [y[1], -k / m * y[0]], (0, 10), [-dl, 0], events=ev, rtol=1e-12, atol=1e-14)
    v0 = sol.y_events[0][0][1]
    stop = lambda t, y: y[1]
    stop.terminal, stop.direction = True, -1
    sol2 = solve_ivp(lambda t, y: [y[1], -mu * g], (0, 100), [0, v0], events=stop, rtol=1e-12, atol=1e-14, max_step=0.01, dense_output=True)
    d = sol2.y_events[0][0][0]
    at_s = lambda t, y: y[0] - s
    at_s.terminal = True
    sol3 = solve_ivp(lambda t, y: [y[1], -mu * g], (0, 100), [0, v0], events=at_s, rtol=1e-12, atol=1e-14, max_step=0.01)
    return {'E': 0.5 * k * dl ** 2, 'v0': v0, 'dstop': d, 'vs': sol3.y_events[0][0][1]}


def impulse(p):
    if p['variant'] == 'pulse':
        m, v0, Fm, dt = p['m'], p['v0'], p['Fm'], p['dt']
        F = lambda t: Fm * (t / (dt / 2)) if t <= dt / 2 else Fm * ((dt - t) / (dt / 2))
        J = quad(F, 0, dt, points=[dt / 2])[0]
        return {'J': J, 'v1': v0 + J / m, 'Favg': J / dt}
    m, h1, h2, dt = p['m'], p['h1'], p['h2'], p['dt']
    va, vb = math.sqrt(2 * g * h1), math.sqrt(2 * g * h2)
    J = m * vb - m * (-va)  # up positive
    return {'e': vb / va, 'J': J, 'Favg': J / dt}


def pulley_mass(p):
    M, R, m, h = p['M'], p['R'], p['m'], p['h']
    I = 0.5 * M * R ** 2
    # unknowns a, T, alpha: m g - T = m a ; T R = I alpha ; a = alpha R
    a, T, al = np.linalg.solve([[m, 1, 0], [0, R, -I], [1, 0, -R]], [m * g, 0, 0])
    return {'a': a, 'alpha': al, 'T': T, 'v': math.sqrt(2 * a * h)}


def stepped_bar(p):
    P, d1, d2, L1, L2, E = p['P'] * 1e3, p['d1'] / 1e3, p['d2'] / 1e3, p['L1'], p['L2'], p['E'] * 1e9  # SI
    A1, A2 = math.pi * d1 ** 2 / 4, math.pi * d2 ** 2 / 4
    s1, s2 = P / A1, P / A2
    return {'s1': s1 / 1e6, 's2': s2 / 1e6, 'eps1': s1 / E * 1e6, 'del': (s1 / E * L1 + s2 / E * L2) * 1e3}


def bending(p):
    L, b, h = p['L'], p['b'] / 1e3, p['h'] / 1e3
    y, z = sp.symbols('y z')
    I = float(sp.integrate(sp.integrate(y ** 2, (y, -h / 2, h / 2)), (z, -b / 2, b / 2)))
    if p['central']:
        M = max(_sfbm(L, [('P', L / 2, p['P'] * 1e3)], x)[1] for x in np.linspace(0, L, 2001))
    else:
        M = max(_sfbm(L, [('w', p['w'] * 1e3)], x)[1] for x in np.linspace(0, L, 2001))
    return {'M': M / 1e3, 'I': I * 1e12 / 1e6, 'sig': M * (h / 2) / I / 1e6, 'sq': M * (h / 4) / I / 1e6}


def torsion(p):
    P, N, d, di, L, G = p['P'] * 1e3, p['N'], p['d'] / 1e3, p['di'] / 1e3, p['L'], p['G'] * 1e9
    r, th = sp.symbols('r theta')
    J = float(sp.integrate(sp.integrate(r ** 2 * r, (r, di / 2, d / 2)), (th, 0, 2 * sp.pi)))
    T = P / (2 * math.pi * N / 60)
    return {'T': T, 'J': J * 1e12 / 1e3, 'tau': T * (d / 2) / J / 1e6, 'phi': math.degrees(T * L / (G * J))}


VERIFIERS = {
    'mech.equilibrium.beam-reactions': beam_reactions,
    'mech.shear-moment.ss-beam': ss_beam,
    'mech.trusses.triangle': truss,
    'mech.friction.incline': incline,
    'mech.kinematics.rectilinear': rectilinear,
    'mech.newton.incline-pulley': incline_pulley,
    'mech.work-energy.spring-launch': spring_launch,
    'mech.impulse.pulse-bounce': impulse,
    'mech.rot-dynamics.pulley-mass': pulley_mass,
    'mech.stress-strain.stepped-bar': stepped_bar,
    'mech.beam-bending.rect-section': bending,
    'mech.torsion.shaft': torsion,
}
