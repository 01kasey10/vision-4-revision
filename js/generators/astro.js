// ASTR1003 Astronomy generators. Verified by tests/py/verify_astro.py (Newtonian gravity in SI units,
// numerical maximisation of the Planck function, spherical trigonometry).
import { L, fmt, u } from './util.js';

const Q = (label, value, unit, rest) => ({ label, value, unit, kind: 'numeric', ...rest });

const kepler = {
  id: 'astro.kepler.third-law', course: 'astro', topic: 'kepler', title: "Kepler's third law and elliptical orbits",
  scenario(rng) {
    const a = rng.pick([0.5, 1.5, 2.5, 4, 5.2, 9.5, 30]), e = rng.pick([0.05, 0.1, 0.2, 0.3, 0.5]), M = rng.pick([0.5, 1, 2, 3]);
    const P = a ** 1.5, q = a * (1 - e), Qa = a * (1 + e), PM = Math.sqrt(a ** 3 / M), v = (2 * Math.PI * a * 1.496e8) / (P * 3.156e7);
    return {
      params: { a, e, M },
      intro: L`An asteroid orbits the Sun with semi-major axis $a = ${a}\,\mathrm{AU}$ and eccentricity $e = ${e}$. Use $P^2 = a^3/M$ with $P$ in years, $a$ in AU and $M$ in solar masses (planet mass negligible); $1\,\mathrm{AU} = 1.496\times10^8\,\mathrm{km}$, $1\,\mathrm{yr} = 3.156\times10^7\,\mathrm{s}$.`,
      concept: "Kepler's third law (Newton's form): P² = a³/(M₁ + M₂) in years, AU and solar masses. For an ellipse, perihelion r = a(1 − e) and aphelion r = a(1 + e).",
      quantities: {
        P: Q('its orbital period', P, 'yr', { method: L`$P = a^{3/2}$ for an orbit around the Sun.`, working: L`$${a}^{1.5}$`, steps: [L`$P = a^{3/2} = ${a}^{1.5} = ${u(P, 'yr', 4)}$`], distractors: [a ** 2, a ** (2 / 3), a * 1.5] }),
        q: Q('its perihelion distance', q, 'AU', { method: 'r_peri = a(1 − e).', working: L`$${a}(1 - ${e})$`, steps: [L`$r_p = ${a}(1 - ${e}) = ${u(q, 'AU', 4)}$`], distractors: [Qa, a * e, a - e] }),
        Qa: Q('its aphelion distance', Qa, 'AU', { method: 'r_aph = a(1 + e).', working: L`$${a}(1 + ${e})$`, steps: [L`$r_a = ${a}(1 + ${e}) = ${u(Qa, 'AU', 4)}$`], distractors: [q, a + e, a * e * 2] }),
        PM: Q(L`the period of a planet with the same $a$ orbiting a star of $${M}$ solar masses`, PM, 'yr', { method: L`$P = \sqrt{a^3/M}$.`, working: L`$\sqrt{${a}^3/${M}}$`, steps: [L`$P = \sqrt{${a}^3/${M}} = ${u(PM, 'yr', 4)}$`], distractors: [P * M, P / M, Math.sqrt(a ** 3 * M)] }),
        v: Q('its mean orbital speed (treating the orbit as a circle of radius a)', v, 'km/s', { method: 'Circumference ÷ period, in consistent units.', working: L`$2\pi a/P$`, steps: [L`$v = \dfrac{2\pi(${a}\times1.496\times10^8)}{${fmt(P, 4)}\times3.156\times10^7} = ${u(v, 'km/s', 4)}$`], distractors: [v * 1000, (2 * Math.PI * a) / P, 29.8] }),
      },
      mcq: 'P', short: 'v', long: ['P', 'q', 'Qa', 'PM'],
    };
  },
};

const light = {
  id: 'astro.light.wien-photon', course: 'astro', topic: 'light', title: "Wien's law and photon energies",
  scenario(rng) {
    const T = rng.pick([3000, 4500, 5800, 7500, 10000, 20000]), lam = rng.pick([121.6, 486.1, 656.3, 500, 21e7]);
    const lmax = 2.898e-3 / T * 1e9, E = (6.626e-34 * 2.998e8) / (lam * 1e-9) / 1.602e-19, f = 2.998e8 / (lam * 1e-9);
    const isRadio = lam > 1e6;
    return {
      params: { T, lam },
      intro: L`A star behaves as a blackbody with surface temperature $${T}\,\mathrm{K}$. Separately, consider a photon of wavelength $${isRadio ? '21\\,\\mathrm{cm}' : `${lam}\\,\\mathrm{nm}`}$. Use $b = 2.898\times10^{-3}\,\mathrm{m\,K}$, $h = 6.626\times10^{-34}\,\mathrm{J\,s}$, $c = 2.998\times10^8\,\mathrm{m/s}$, $1\,\mathrm{eV} = 1.602\times10^{-19}\,\mathrm{J}$.`,
      concept: "Wien's displacement law: λ_max = b/T — hotter bodies peak at shorter wavelengths. Photon energy E = hf = hc/λ.",
      quantities: {
        lmax: Q("the wavelength of the star's peak emission", lmax, 'nm', { method: L`$\lambda_{max} = b/T$.`, working: L`$2.898\times10^{-3}/${T}$ m`, steps: [L`$\lambda_{max} = \dfrac{2.898\times10^{-3}}{${T}} = ${fmt(lmax * 1e-9, 4)}\,\mathrm{m} = ${u(lmax, 'nm', 4)}$`], distractors: [lmax * 1000, T / 2.898e-3 / 1e9, lmax / 2] }),
        E: Q('the photon energy', E, 'eV', { method: L`$E = hc/\lambda$, then convert J → eV.`, working: L`$\dfrac{(6.626\times10^{-34})(2.998\times10^8)}{\lambda}$`, steps: [L`$E = \dfrac{hc}{\lambda} = ${fmt(E * 1.602e-19, 4)}\,\mathrm{J} = ${u(E, 'eV', 4)}$`], distractors: [E * 1000, (6.626e-34 * 2.998e8) / lam / 1.602e-19, E / 2] }),
        f: Q('the photon frequency', f, 'Hz', { method: L`$f = c/\lambda$.`, working: L`$2.998\times10^8/\lambda$`, steps: [L`$f = ${fmt(f, 4)}\,\mathrm{Hz}$`], distractors: [f / 1e9, 1 / (lam * 1e-9), f * 2 * Math.PI] }),
      },
      mcq: 'lmax', short: 'E', long: ['lmax', 'E', 'f'],
      written: { prompt: 'Explain how the colour of a star relates to its surface temperature using Wien\'s law.', model: 'λ_max ∝ 1/T: cool stars (~3000 K) peak in the infrared/red and look red; Sun-like stars (~5800 K) peak near 500 nm and look yellow-white; hot stars (> 10 000 K) peak in the ultraviolet and look blue-white. Colour (e.g. B − V index) is therefore a thermometer.', rubric: ['λ_max inversely proportional to T', 'Cool → red, hot → blue with examples', 'Colour used as a temperature indicator'] },
    };
  },
};

const stellar = {
  id: 'astro.stellar-props.luminosity-magnitude', course: 'astro', topic: 'stellar-props', title: 'Luminosity, magnitudes and distance',
  scenario(rng) {
    const R = rng.pick([0.5, 1.5, 2, 5, 10, 50]), T = rng.pick([3500, 4500, 6500, 8000, 12000]), M = rng.pick([-1, 0.5, 2, 4.8, 6]), d = rng.pick([20, 50, 100, 250, 1000]), dm = rng.pick([1, 2.5, 5]);
    const Lr = R * R * (T / 5772) ** 4, m = M + 5 * Math.log10(d / 10), ratio = 10 ** (0.4 * dm), plx = 1000 / d;
    return {
      params: { R, T, M, d, dm },
      intro: L`A star has radius $${R}\,R_\odot$, surface temperature $${T}\,\mathrm{K}$ and absolute magnitude $M = ${M}$, and lies $${d}\,\mathrm{pc}$ away. Take $T_\odot = 5772\,\mathrm{K}$.`,
      concept: 'Stefan–Boltzmann: L = 4πR²σT⁴, so L/L☉ = (R/R☉)²(T/T☉)⁴. Distance modulus: m − M = 5 log₁₀(d/10 pc). A magnitude difference Δm corresponds to a brightness ratio 10^{0.4Δm}. Parallax p (arcsec) = 1/d (pc).',
      quantities: {
        L: Q('its luminosity in solar units', Lr, 'L☉', { method: L`$L/L_\odot = (R/R_\odot)^2(T/T_\odot)^4$.`, working: L`$${R}^2(${T}/5772)^4$`, steps: [L`$L/L_\odot = ${R}^2\left(\dfrac{${T}}{5772}\right)^4 = ${fmt(Lr, 4)}$`], distractors: [R * R * (T / 5772) ** 2, R * (T / 5772) ** 4, R ** 4 * (T / 5772) ** 2] }),
        m: Q('its apparent magnitude', m, '', { absTol: 0.02, method: L`$m = M + 5\log_{10}(d/10)$.`, working: L`$${M} + 5\log_{10}(${d}/10)$`, steps: [L`$m = ${M} + 5\log_{10}(${d / 10}) = ${fmt(m, 4)}$`], distractors: [M - 5 * Math.log10(d / 10), M + 5 * Math.log10(d), M + 2.5 * Math.log10(d / 10)] }),
        ratio: Q(`the brightness ratio of two stars whose apparent magnitudes differ by ${dm}`, ratio, '', { method: L`Ratio $= 10^{0.4\Delta m}$ (5 magnitudes = factor 100).`, working: L`$10^{0.4\times${dm}}$`, steps: [L`$10^{0.4\times${dm}} = ${fmt(ratio, 4)}$`], distractors: [2.5 * dm, 10 ** dm, 2 ** dm] }),
        plx: Q('its parallax angle', plx, 'mas', { method: L`$p = 1/d$ arcsec with $d$ in pc.`, working: L`$1/${d}$ arcsec`, steps: [L`$p = 1/${d} = ${fmt(1 / d, 4)}'' = ${u(plx, 'mas', 4)}$`], distractors: [d, 1 / d, plx * 1000] }),
      },
      mcq: 'L', short: 'm', long: ['L', 'm', 'plx', 'ratio'],
    };
  },
};

const hubble = {
  id: 'astro.cosmology.hubble', course: 'astro', topic: 'cosmology', title: "Hubble's law and the Hubble time",
  scenario(rng) {
    const H0 = rng.pick([67, 70, 73]), d = rng.pick([20, 50, 100, 200, 400]), v2 = rng.pick([3000, 7000, 10000, 15000]);
    const v = H0 * d, z = v / 299792.458, dist2 = v2 / H0, tH = 977.8 / H0; // Gyr
    return {
      params: { H0, d, v2 },
      intro: L`Take the Hubble constant as $H_0 = ${H0}\,\mathrm{km\,s^{-1}\,Mpc^{-1}}$, $c = 2.998\times10^5\,\mathrm{km/s}$, $1\,\mathrm{Mpc} = 3.086\times10^{19}\,\mathrm{km}$ and $1\,\mathrm{Gyr} = 3.156\times10^{16}\,\mathrm{s}$. Use the low-redshift approximation $z \approx v/c$.`,
      concept: "Hubble's law: recession velocity v = H₀d. For small redshift z ≈ v/c. The Hubble time 1/H₀ estimates the age of the universe (exact for constant expansion rate).",
      quantities: {
        v: Q(L`the recession velocity of a galaxy $${d}\,\mathrm{Mpc}$ away`, v, 'km/s', { method: L`$v = H_0 d$.`, working: L`$${H0}\times${d}$`, steps: [L`$v = ${H0}\times${d} = ${u(v, 'km/s', 5)}$`], distractors: [d / H0, v / 1000, H0 * d * 3.086] }),
        z: Q('its redshift', z, '', { method: L`$z \approx v/c$.`, working: L`$v/c$`, steps: [L`$z \approx ${fmt(v, 5)}/2.998\times10^5 = ${fmt(z, 4)}$`], distractors: [v / 3e8, z * 2, 1 / z] }),
        dist2: Q(L`the distance of a galaxy receding at $${v2}\,\mathrm{km/s}$`, dist2, 'Mpc', { method: L`$d = v/H_0$.`, working: L`$${v2}/${H0}$`, steps: [L`$d = ${v2}/${H0} = ${u(dist2, 'Mpc', 4)}$`], distractors: [v2 * H0, v2 / 70 === dist2 ? v2 / 50 : v2 / 70, dist2 * 3.26] }),
        tH: Q('the Hubble time 1/H₀', tH, 'Gyr', { method: 'Convert H₀ to s⁻¹ (divide by km per Mpc), invert, convert s → Gyr.', working: L`$H_0 = ${H0}/3.086\times10^{19}\,\mathrm{s^{-1}}$`, steps: [L`$H_0 = \dfrac{${H0}}{3.086\times10^{19}} = ${fmt(H0 / 3.086e19, 4)}\,\mathrm{s^{-1}}$`, L`$1/H_0 = ${fmt(3.086e19 / H0, 4)}\,\mathrm{s} = ${u(tH, 'Gyr', 4)}$`], distractors: [1 / H0, tH * 3.26, 13.8 === tH ? 15 : 13.8] }),
      },
      mcq: 'tH', short: 'v', long: ['v', 'z', 'dist2', 'tH'],
    };
  },
};

const celestial = {
  id: 'astro.celestial.culmination', course: 'astro', topic: 'celestial', title: 'Altitude at culmination and circumpolar stars',
  scenario(rng) {
    const lat = rng.pick([-35.3, -33.9, -42.9, -12.5, 51.5, 40.7, 0]), dec = rng.pick([-75, -60, -45, -20, 0, 20, 45, 70, 85]);
    const up = 90 - Math.abs(lat - dec), low = Math.abs(lat + dec) - 90;
    const circ = low > 0 ? 0 : up < 0 ? 2 : 1;
    const place = { '-35.3': 'Canberra', '-33.9': 'Sydney', '-42.9': 'Hobart', '-12.5': 'Darwin', '51.5': 'London', '40.7': 'New York', '0': 'Quito (equator)' }[String(lat)];
    return {
      params: { lat, dec },
      intro: L`An observer in ${place} is at latitude $${lat}^\circ$. A star has declination $\delta = ${dec}^\circ$.`,
      concept: 'At upper culmination (on the meridian) a star\'s altitude is 90° − |φ − δ|. Its lowest altitude (lower culmination) is |φ + δ| − 90°. A star is circumpolar if it never sets (lowest altitude > 0) and never visible if its highest altitude < 0.',
      quantities: {
        up: Q('the altitude of the star at upper culmination', up, '°', { absTol: 0.05, method: L`$h_{max} = 90^\circ - |\varphi - \delta|$.`, working: L`$90 - |${lat} - (${dec})|$`, steps: [L`$h_{max} = 90^\circ - |${lat} - (${dec})| = ${fmt(up, 4)}^\circ$`, up < 0 ? 'Negative ⇒ the star never rises here.' : ''], distractors: [90 - Math.abs(lat + dec), 90 - Math.abs(dec), Math.abs(lat - dec)] }),
        vis: { kind: 'choice', label: 'how the star behaves for this observer', question: 'How does the star behave for this observer?', options: ['Circumpolar (never sets)', 'Rises and sets', 'Never rises', 'Always exactly on the horizon'], correct: circ === 0 ? 0 : circ === 1 ? 1 : 2,
          method: 'Compute the highest and lowest altitudes.', working: L`$h_{max} = 90 - |\varphi - \delta|$, $h_{min} = |\varphi + \delta| - 90$`,
          steps: [L`$h_{max} = ${fmt(up, 4)}^\circ$, $h_{min} = ${fmt(low, 4)}^\circ$`, circ === 0 ? 'Lowest altitude above the horizon ⇒ circumpolar.' : circ === 2 ? 'Highest altitude below the horizon ⇒ never rises.' : 'Highest above, lowest below the horizon ⇒ rises and sets.'] },
        low: Q('the altitude at lower culmination (negative if below the horizon)', low, '°', { absTol: 0.05, method: L`$h_{min} = |\varphi + \delta| - 90^\circ$.`, working: L`$|${lat} + (${dec})| - 90$`, steps: [L`$h_{min} = |${lat} + (${dec})| - 90^\circ = ${fmt(low, 4)}^\circ$`], distractors: [-low, up - 90, -up] }),
      },
      mcq: 'vis', short: 'up', long: ['up', 'low'],
    };
  },
};

export const ASTRO_GENERATORS = [kepler, light, stellar, hubble, celestial];
