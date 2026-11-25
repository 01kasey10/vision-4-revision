"""Independent recomputation of ENGN2228 Signals answers (sympy integrals, numpy convolution/FFT,
scipy.signal lfilter / residue / buttord, numerical Fourier integrals)."""
import cmath
import math
from fractions import Fraction

import numpy as np
import sympy as sp
from scipy import signal
from scipy.integrate import quad

t = sp.Symbol('t', real=True)


def properties(p):
    a, b, A1, A2, B, al = p['a'], p['b'], p['A1'], p['A2'], p['B'], p['al']
    T1, T2 = Fraction(2, a), Fraction(2, b)
    # LCM of rationals: smallest T that is an integer multiple of both
    T = next(Fraction(k, 1) * T1 for k in range(1, 100) if (Fraction(k, 1) * T1 / T2).denominator == 1)
    x = A1 * sp.cos(a * sp.pi * t) + A2 * sp.sin(b * sp.pi * t)
    Tn = sp.Rational(T.numerator, T.denominator)
    P = sp.integrate(sp.expand(x ** 2), (t, 0, Tn)) / Tn
    E = sp.integrate(B ** 2 * sp.exp(-2 * sp.nsimplify(al) * t), (t, 0, sp.oo))
    return {'T': float(T), 'P': float(P), 'E': float(E)}


def convolution(p):
    y = np.convolve(p['x'], p['h'])
    return {'yk': float(y[p['k']]), 'y0': float(y[0]), 'y4': float(y[4]), 'sum': float(y.sum()), 'len': float(len(y))}


def lti(p):
    a, b, c, n = p['a'], p['b'], p['c'], p['n']
    imp = np.zeros(50); imp[0] = 1
    h = signal.lfilter([b, c], [1, -a], imp)
    step = signal.lfilter([b, c], [1, -a], np.ones(4000))
    stable = 0 if np.all(np.abs(np.roots([1, -a])) < 1) else 1
    return {'h1': h[1], 'hn': h[n], 'dc': step[-1], 'stable': ('choice', stable)}


def fourier_series(p):
    A, T, n = p['A'], sp.nsimplify(p['T']), p['n']
    w0 = 2 * sp.pi / T
    if p['kind'] == 'square':
        x_neg, x_pos = -A, A
        coef = lambda k: (2 / T) * (sp.integrate(x_neg * sp.sin(k * w0 * t), (t, -T / 2, 0)) + sp.integrate(x_pos * sp.sin(k * w0 * t), (t, 0, T / 2)))
        Ptot = (1 / T) * (sp.integrate(A ** 2, (t, -T / 2, T / 2)))
    else:
        xs = 2 * A / T * t
        coef = lambda k: (2 / T) * sp.integrate(xs * sp.sin(k * w0 * t), (t, -T / 2, T / 2))
        Ptot = (1 / T) * sp.integrate(xs ** 2, (t, -T / 2, T / 2))
    b1 = sp.simplify(coef(1))
    return {'f0': float(1 / T), 'bn': float(sp.simplify(coef(n))), 'b1': abs(float(b1)), 'frac': float(b1 ** 2 / 2 / Ptot)}


def _ft(x, w, lo, hi):
    re = quad(lambda s: x(s) * math.cos(w * s), lo, hi, limit=400)[0]
    im = quad(lambda s: -x(s) * math.sin(w * s), lo, hi, limit=400)[0]
    return complex(re, im)


def fourier_transform(p):
    if p['variant'] == 'exp':
        A, a, w0 = p['A'], p['a'], p['w0']
        x = lambda s: A * math.exp(-a * s)
        X = _ft(x, w0, 0, 60 / a)
        E = quad(lambda s: x(s) ** 2, 0, 60 / a)[0]
        return {'mag': abs(X), 'ph': math.degrees(cmath.phase(X)), 'E': E, 'X0': _ft(x, 0, 0, 60 / a).real}
    A, tau, f1 = p['A'], p['tau'], p['f1']
    x = lambda s: A
    X = lambda f: _ft(x, 2 * math.pi * f, -tau / 2, tau / 2)
    from scipy.optimize import brentq
    fz = brentq(lambda f: X(f).real, 0.5 / tau, 1.5 / tau, xtol=1e-12)
    return {'X0': X(0).real, 'fz': fz, 'mag': abs(X(f1))}


def laplace(p):
    p1, p2, b1, b0, t1 = p['p1'], p['p2'], p['b1'], p['b0'], p['t1']
    den = np.polymul([1, 0], np.polymul([1, p1], [1, p2]))
    r, poles, _ = signal.residue([b1, b0], den)
    f = lambda tt: sum((ri * np.exp(pi * tt)).real for ri, pi in zip(r, poles))
    A1 = [ri.real for ri, pi in zip(r, poles) if abs(pi + p1) < 1e-9][0]
    s = sp.Symbol('s')
    F = (b1 * s + b0) / (s * (s + p1) * (s + p2))
    fin = sp.limit(s * F, s, 0)
    return {'fin': float(fin), 'A1': A1, 'ft': f(t1)}


def z_transform(p):
    a, b, n = p['a'], p['b'], p['n']
    den = np.polymul([1, -a], [1, -b])
    imp = np.zeros(20); imp[0] = 1
    h = signal.lfilter([1], den, imp)
    stable = 0 if np.all(np.abs(np.roots(den)) < 1) else 1
    z = 1
    dc = 1 / ((1 - a / z) * (1 - b / z))
    return {'h1': h[1], 'hn': h[n], 'dc': dc, 'stable': ('choice', stable)}


def sampling(p):
    fs, f0, f2 = p['fs'], p['f0'], p['f2']
    N = fs  # 1 second of samples -> 1 Hz bins
    n = np.arange(N)
    def apparent(f):
        X = np.abs(np.fft.rfft(np.cos(2 * np.pi * f * n / fs)))
        return float(np.argmax(X))  # bin index = Hz
    return {'alias': apparent(f0), 'nyq': 2 * max(f0, f2), 'f2a': apparent(f2)}


def butterworth(p):
    fp = p['fp']
    fsb = fp * p['ratio']
    N, Wn = signal.buttord(2 * np.pi * fp, 2 * np.pi * fsb, p['Ap'], p['As'], analog=True)
    fc = Wn / (2 * np.pi)
    b, a = signal.butter(N, Wn, analog=True)
    _, hresp = signal.freqs(b, a, worN=[2 * np.pi * fsb])
    return {'N': float(N), 'fc': fc / 1000, 'Aact': -20 * np.log10(abs(hresp[0]))}


def dft(p):
    X = np.fft.fft(p['x'])
    m = p['m']
    Nn = 2 ** m
    return {'X0': X[0].real, 'X2': X[2].real, 'mag1': abs(X[1]), 'par': float(np.sum(np.abs(X) ** 2)), 'ratio': Nn ** 2 / ((Nn / 2) * m)}


VERIFIERS = {
    'sig.properties.period-power-energy': properties,
    'sig.convolution.discrete': convolution,
    'sig.lti.difference-equation': lti,
    'sig.fourier-series.square-sawtooth': fourier_series,
    'sig.fourier-transform.exp-rect': fourier_transform,
    'sig.laplace.partial-fractions': laplace,
    'sig.z-transform.second-order': z_transform,
    'sig.sampling.aliasing': sampling,
    'sig.filter-design.butterworth': butterworth,
    'sig.dft-fft.four-point': dft,
}
