# Progress

Resume point for a new session. Run `./run_tests.sh` first; everything listed as done should pass.

## Stage 1 — DONE
Core app (question flow, scoring, weighted selection, storage, export/import), Electronics (10) and Calculus (9) generators, JS + Python tests.

## Stage 2 — DONE
- 85 generators in `js/generators/*.js`, one verifier module per course in `tests/py/verify_<course>.py` (auto-discovered by `tests/py/test_generators.py`).
  elec 10, calc 9, phys 7, mech 12, linalg 6, energy 7, thermo 11, sig 10, arch 5, astro 5, ggm 3.
- Question banks in `data/banks/*.json` (~119 questions): prog 36, syseng 30, arch 12, astro 10, ggm 7, mech 5, thermo 4, linalg 4, energy 4. Verified by `tests/py/test_banks.py` (runs every code snippet) and `tests/js/banks.test.mjs`.
- Every topic of every course has content (`tests/js/banks.test.mjs`).
- CoolProp property data in `js/data/properties.js`, checked by `tests/py/test_properties.py`.
- Self-review: full tests; browser smoke test (4 fresh profiles, 36 questions, no console/KaTeX errors); spot-check of 10 questions per course → fixed wording (choice-MCQ phrasing, double minus signs, "1y", "An 4-bit", unnecessary "radians" note), a wrong critical-path answer caught while authoring (syseng-pm-001: 12 days), and missing question types for bank-only topics.

## Stage 3 — NEXT
Dashboard, Upcoming Courses tab (readiness, preview mode), Settings (edit courses/topics/weights, add upcoming courses, graduate), flagged-question review.

## Stage 4
Polish, README, GitHub Pages readiness (no push).

## Notes for a new session
- `python3 -m http.server` in the repo root, then open http://localhost:8000.
- Python deps for tests: `pip install pytest sympy numpy scipy CoolProp networkx`.
- A full `./run_tests.sh` takes ~15–25 min at 200 seeds; use `V4R_SEEDS=30 ./run_tests.sh` for a quick pass.
