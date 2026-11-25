"""Runs every JS generator for many seeds (via Node) and checks every answer against an
independent Python recomputation. Set V4R_SEEDS to change the number of seeds per generator."""
import json
import math
import os
import subprocess
from collections import defaultdict
from pathlib import Path

import pytest

import importlib

ROOT = Path(__file__).resolve().parents[2]
VERIFIERS = {}
for _f in sorted(Path(__file__).parent.glob('verify_*.py')):
    VERIFIERS.update(importlib.import_module(_f.stem).VERIFIERS)
SEEDS = int(os.environ.get('V4R_SEEDS', '200'))
REL, ABS = 1e-6, 1e-9


def _load_dump():
    out = subprocess.run(['node', str(ROOT / 'tests' / 'dump_generators.mjs'), str(SEEDS)],
                         capture_output=True, text=True, check=True, cwd=ROOT)
    by = defaultdict(list)
    for rec in json.loads(out.stdout):
        by[rec['genId']].append(rec)
    return by


DUMP = _load_dump()


def test_every_generator_has_a_verifier():
    missing = sorted(set(DUMP) - set(VERIFIERS))
    assert not missing, f'generators without a Python verifier: {missing}'


@pytest.mark.parametrize('gen_id', sorted(VERIFIERS))
def test_generator_answers_match_independent_recomputation(gen_id):
    recs = DUMP.get(gen_id)
    assert recs, f'no dump records for {gen_id}'
    failures = []
    for rec in recs:
        expected = VERIFIERS[gen_id](rec['params'])
        got = rec['quantities']
        if set(expected) != set(got):
            failures.append(f"seed {rec['seed']}: key mismatch py={sorted(expected)} js={sorted(got)}")
            continue
        for k, q in got.items():
            e = expected[k]
            if q['kind'] == 'text':
                norm = lambda z: str(z).strip().lower().replace(' ', '')
                if not (isinstance(e, tuple) and e[0] == 'text' and norm(e[1]) in [norm(a) for a in q['accepted']]):
                    failures.append(f"seed {rec['seed']} {k}: Python {e} not among accepted {q['accepted']}")
            elif q['kind'] == 'choice':
                if not (isinstance(e, tuple) and e[1] == q['correct']):
                    failures.append(f"seed {rec['seed']} {k}: JS correct option {q['correct']} vs Python {e}")
            else:
                v = q['value']
                rel = getattr(VERIFIERS[gen_id], 'rel', REL)  # verifiers using physical constants may set a looser tolerance
                if not (math.isfinite(v) and abs(v - e) <= max(rel * abs(e), ABS)):
                    failures.append(f"seed {rec['seed']} {k}: JS {v!r} vs Python {e!r} params={rec['params']}")
    assert not failures, f'{len(failures)} mismatches, first 10:\n' + '\n'.join(failures[:10])
