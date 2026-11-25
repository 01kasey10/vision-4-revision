"""Independent recomputation of ASTR1003 answers using SI physics (Newtonian gravity, Planck's law
maximised numerically, Stefan-Boltzmann, inverse-square flux, spherical trigonometry). Physical constants
differ slightly from the rounded classroom values, so this verifier uses a 0.2% tolerance."""
import math

import numpy as np
from scipy.optimize import minimize_scalar

G, MSUN, AU, YR = 6.674e-11, 1.989e30, 1.496e11, 3.156e7
h, c, kB, eV = 6.626e-34, 2.998e8, 1.381e-23, 1.602e-19


def kepler(p):
    a, e, M = p['a'] * AU, p['e'], p['M']
    P = 2 * math.pi * math.sqrt(a ** 3 / (G * MSUN))
    PM = 2 * math.pi * math.sqrt(a ** 3 / (G * MSUN * M))
    return {'P': P / YR, 'q': p['a'] * (1 - e), 'Qa': p['a'] * (1 + e), 'PM': PM / YR, 'v': 2 * math.pi * a / P / 1000}


def light(p):
    T, lam = p['T'], p['lam'] * 1e-9
    planck = lambda l: -(2 * h * c ** 2 / l ** 5) / math.expm1(h * c / (l * kB * T))
    r = minimize_scalar(planck, bounds=(1e-8, 1e-5), method='bounded', options={'xatol': 1e-14})
    return {'lmax': r.x * 1e9, 'E': h * c / lam / eV, 'f': c / lam}


def stellar(p):
    R, T, M, d, dm = p['R'], p['T'], p['M'], p['d'], p['dm']
    sigma, RSUN = 5.670e-8, 6.957e8
    L = 4 * math.pi * (R * RSUN) ** 2 * sigma * T ** 4
    Lsun = 4 * math.pi * RSUN ** 2 * sigma * 5772 ** 4
    flux_ratio = (10 / d) ** 2  # flux at d relative to flux at 10 pc
    m = M - 2.5 * math.log10(flux_ratio)
    return {'L': L / Lsun, 'm': m, 'ratio': 100 ** (dm / 5), 'plx': 1000 / d}


def hubble(p):
    H0, d, v2 = p['H0'], p['d'], p['v2']
    MPC_KM, GYR = 3.086e19, 3.156e16
    v = H0 * d
    return {'v': v, 'z': v / 299792.458, 'dist2': v2 / H0, 'tH': MPC_KM / H0 / GYR}


def celestial(p):
    phi, dec = math.radians(p['lat']), math.radians(p['dec'])
    alt = lambda H: math.degrees(math.asin(math.sin(phi) * math.sin(dec) + math.cos(phi) * math.cos(dec) * math.cos(H)))
    hs = [alt(H) for H in np.linspace(0, 2 * math.pi, 7201)]
    up, low = max(hs), min(hs)
    vis = 0 if low > 0 else (2 if up < 0 else 1)
    return {'up': up, 'low': low, 'vis': ('choice', vis)}


for f in (kepler, light, stellar, hubble):
    f.rel = 2e-3
celestial.rel = 1e-4

VERIFIERS = {
    'astro.kepler.third-law': kepler,
    'astro.light.wien-photon': light,
    'astro.stellar-props.luminosity-magnitude': stellar,
    'astro.cosmology.hubble': hubble,
    'astro.celestial.culmination': celestial,
}
