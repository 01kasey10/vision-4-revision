"""Every property value embedded in js/data/properties.js must match CoolProp."""
import json
import re
from pathlib import Path

from CoolProp.CoolProp import PropsSI

SRC = (Path(__file__).resolve().parents[2] / 'js' / 'data' / 'properties.js').read_text()


def _table(name):
    return json.loads(re.search(rf'export const {name} = (\{{.*?\}});\n', SRC, re.S).group(1))


def close(a, b, rel=1e-6):
    assert abs(a - b) <= rel * max(abs(b), 1e-12), (a, b)


def test_steam_saturation():
    for kpa, d in _table('STEAM_SAT').items():
        p = float(kpa) * 1e3
        close(d['T'] + 273.15, PropsSI('T', 'P', p, 'Q', 0, 'Water'))
        close(d['vf'], 1 / PropsSI('D', 'P', p, 'Q', 0, 'Water'))
        close(d['vg'], 1 / PropsSI('D', 'P', p, 'Q', 1, 'Water'))
        close(d['hf'], PropsSI('H', 'P', p, 'Q', 0, 'Water') / 1e3)
        close(d['hg'], PropsSI('H', 'P', p, 'Q', 1, 'Water') / 1e3)
        close(d['sf'], PropsSI('S', 'P', p, 'Q', 0, 'Water') / 1e3)
        close(d['sg'], PropsSI('S', 'P', p, 'Q', 1, 'Water') / 1e3)


def test_steam_superheated():
    for key, d in _table('STEAM_SUPERHEATED').items():
        mpa, t = map(float, key.split('_'))
        close(d['h'], PropsSI('H', 'P', mpa * 1e6, 'T', t + 273.15, 'Water') / 1e3)
        close(d['s'], PropsSI('S', 'P', mpa * 1e6, 'T', t + 273.15, 'Water') / 1e3)


def test_r134a_cycle_states():
    for key, d in _table('R134A_CYCLE').items():
        te, pc = map(float, key.split('_'))
        T = te + 273.15
        s1 = PropsSI('S', 'T', T, 'Q', 1, 'R134a')
        close(d['h1'], PropsSI('H', 'T', T, 'Q', 1, 'R134a') / 1e3)
        close(d['s1'], s1 / 1e3)
        close(d['h2'], PropsSI('H', 'P', pc * 1e6, 'S', s1, 'R134a') / 1e3)
        close(d['h3'], PropsSI('H', 'P', pc * 1e6, 'Q', 0, 'R134a') / 1e3)
        close(d['Pe'], PropsSI('P', 'T', T, 'Q', 1, 'R134a') / 1e3)
