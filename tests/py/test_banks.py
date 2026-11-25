"""Validates every question-bank file against QUESTION_SCHEMA.md and runs every verification check:
numeric answers via Python expressions, program output by actually running the code."""
import html
import json
import math
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import pytest
import sympy as sp

ROOT = Path(__file__).resolve().parents[2]
BANKS = ROOT / 'data' / 'banks'
INDEX = json.loads((BANKS / 'index.json').read_text())
COURSES = json.loads(subprocess.run(
    ['node', '--input-type=module', '-e', "import {DEFAULT_COURSES} from './js/data/courses.js'; console.log(JSON.stringify(DEFAULT_COURSES))"],
    capture_output=True, text=True, check=True, cwd=ROOT).stdout)
TOPICS = {c['id']: {t['id'] for t in c['topics']} for c in COURSES}

ALL = []
for f in INDEX['files']:
    data = json.loads((BANKS / f).read_text())
    for q in data['questions']:
        ALL.append((f, data['courseId'], q))


def plain(s):
    return html.unescape(re.sub(r'<[^>]+>', '', s)).strip()


def run_py(src):
    with tempfile.TemporaryDirectory() as d:
        r = subprocess.run([sys.executable, '-c', src], capture_output=True, text=True, cwd=d, timeout=60)
    assert r.returncode == 0, r.stderr
    return r.stdout.strip()


def eval_py(expr):
    from CoolProp.CoolProp import PropsSI
    return eval(expr, {'math': math, 'np': np, 'sp': sp, 'PropsSI': PropsSI, '__builtins__': __builtins__})


def num_ok(got, ans):
    v = ans['value']
    tol = max(1e-6 * abs(v), 1e-9)
    return abs(float(got) - v) <= tol


def check_numeric(chk, ans, where):
    if 'python' in chk:
        got = eval_py(chk['python'])
    elif 'run' in chk:
        got = run_py(chk['run'])
        if 'expect' in chk:
            assert got == chk['expect'], f'{where}: output {got!r} != expect {chk["expect"]!r}'
    else:
        raise AssertionError(f'{where}: numeric check needs "python" or "run"')
    if ans['kind'] == 'text':
        assert str(got).strip() == ans['accepted'][0], f'{where}: {got!r} != accepted {ans["accepted"][0]!r}'
    else:
        assert num_ok(got, ans), f'{where}: check gives {got}, answer is {ans["value"]}'


def test_index_lists_every_file():
    files = sorted(p.name for p in BANKS.glob('*.json') if p.name != 'index.json')
    assert sorted(INDEX['files']) == files


def test_ids_unique():
    ids = [q['id'] for _, _, q in ALL]
    assert len(ids) == len(set(ids)), [i for i in ids if ids.count(i) > 1]


@pytest.mark.parametrize('f,course,q', ALL, ids=[q['id'] for _, _, q in ALL])
def test_question(f, course, q):
    where = q['id']
    assert course in TOPICS, f'{where}: unknown course {course}'
    assert q['topicId'] in TOPICS[course], f'{where}: unknown topic {q["topicId"]}'
    assert q['type'] in ('mcq', 'short', 'long')
    assert isinstance(q['prompt'], str) and q['prompt'].strip()
    assert len(q['hints']) == 3 and all(isinstance(h, str) and len(h) > 5 for h in q['hints']), f'{where}: needs 3 hints'
    assert q['solution'] and all(isinstance(s, str) for s in q['solution'])
    chk = q.get('check', {})
    has_code = '<pre><code>' in q['prompt']

    if q['type'] == 'mcq':
        assert len(q['choices']) == 4 and len(set(q['choices'])) == 4, f'{where}: 4 distinct choices'
        assert 0 <= q['answerIndex'] < 4
        if has_code:
            assert 'run' in chk, f'{where}: code question needs a run check'
        if 'run' in chk:
            out = run_py(chk['run'])
            assert out == chk['expect'], f'{where}: output {out!r} != expect {chk["expect"]!r}'
            mode = chk.get('matches', 'choice')
            if mode == 'choice':
                assert plain(q['choices'][q['answerIndex']]) == out, f'{where}: correct choice {plain(q["choices"][q["answerIndex"]])!r} != output {out!r}'
                for i, ch in enumerate(q['choices']):
                    if i != q['answerIndex']:
                        assert plain(ch) != out, f'{where}: a distractor equals the output'
            elif mode == 'index':
                assert out == str([q['answerIndex']]), f'{where}: index check {out} vs answerIndex {q["answerIndex"]}'
        if 'python_index' in chk:
            assert eval_py(chk['python_index']) == q['answerIndex'], f'{where}: python_index disagrees'

    elif q['type'] == 'short':
        ans = q['answer']
        if ans['kind'] == 'numeric':
            assert math.isfinite(ans['value'])
            check_numeric(chk, ans, where)
        else:
            assert ans['kind'] == 'text' and ans['accepted'] and all(a.strip() for a in ans['accepted'])
            if has_code:
                assert 'run' in chk, f'{where}: code question needs a run check'
            if chk:
                check_numeric(chk, ans, where)

    else:
        assert 2 <= len(q['parts']) <= 5
        labels = [p['label'] for p in q['parts']]
        assert len(set(labels)) == len(labels)
        if 'run' in chk:  # optional whole-program check
            assert run_py(chk['run']) == chk['expect'], f'{where}: whole-program output differs'
        for p in q['parts']:
            assert p['prompt'].strip()
            if p['kind'] == 'written':
                assert p['model'].strip() and 2 <= len(p['rubric']) <= 5, f'{where} {p["label"]}: model + 2–5 rubric points'
            else:
                assert p['kind'] == 'numeric'
                ans = p['answer']
                if ans['kind'] == 'numeric':
                    pc = chk.get('parts', {}).get(p['label'])
                    assert pc, f'{where} {p["label"]}: numeric part needs check.parts["{p["label"]}"]'
                    check_numeric(pc, ans, f'{where} {p["label"]}')
                else:
                    assert ans['accepted']
                    pc = chk.get('parts', {}).get(p['label'])
                    if pc:
                        check_numeric(pc, ans, f'{where} {p["label"]}')
