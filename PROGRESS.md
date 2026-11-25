# Progress

Resume point for a new session. Run `./run_tests.sh` first; everything listed as done should pass.
Status: **all four stages complete.** Nothing has been pushed online (by request).

## Stage 1 — DONE
Core app (question flow, scoring, weighted selection, storage, export/import), Electronics (10) and Calculus (9) generators, JS + Python tests.

## Stage 2 — DONE
- 85 revision generators in `js/generators/*.js`; one verifier module per course in `tests/py/verify_<course>.py`
  (auto-discovered by `tests/py/test_generators.py`). elec 10, calc 9, phys 7, mech 12, linalg 6, energy 7, thermo 11, sig 10, arch 5, astro 5, ggm 3.
- Question banks `data/banks/*.json` (112 questions): prog 36, syseng 30, arch 12, astro 10, ggm 7, mech 5, thermo 4, linalg 4, energy 4.
- Every topic of every course has content; bank-only topics have ≥3 questions covering mcq/short/long.
- CoolProp property data in `js/data/properties.js`, checked by `tests/py/test_properties.py`.
- Self-review fixes: choice-MCQ wording, double minus signs, a wrong critical-path answer (caught while authoring), missing bank question types.

## Stage 3 — DONE
- Dashboard (`js/views/dashboard.js`, `js/stats.js`): accuracy per course (recent vs lifetime chart), weakest 5, questions per week, all-topics table with selection weights and pick chance, Practise buttons.
- Upcoming courses (`js/data/upcoming.js`, `js/views/upcoming.js`): 5 courses with descriptions, likely topics, prerequisites, readiness score, ranked "revise these first", preview sets (15 verified generators in `js/generators/preview.js`, verifier `tests/py/verify_preview.py`), tracked separately.
- Settings (`js/views/settings.js`, `js/manage.js`): edit courses/topics/weights (renames keep topic ids), add/delete courses, add/edit/delete upcoming courses with a prerequisite picker, graduate an upcoming course into revision, flagged-question review (full snapshot, notes, resolve, export).
- Practice route (`js/views/practice.js`).
- Self-review fixes: per-unit change-of-base answer was inverted (caught by the verifier); Settings attached duplicate click handlers on re-render (graduation could run twice) — now re-renders via the router; chart sizing/labels; floating-point noise in prompt text (new test guards it); a displayed pipe diameter that didn't match the computed one.

## Stage 4 — DONE
- Polish: keyboard shortcuts (A–D / 1–4, N), responsive layout down to phone width, obsolete notices removed.
- `README.md` (run, use, back up, add questions, add courses, tests, layout), `DEPLOY.md` (beginner GitHub Pages guide), `.nojekyll`, CI workflow `.github/workflows/tests.yml`.
- Distributable zip with git history for GitHub Desktop.

## Notes for a new session
- Serve locally: `python3 -m http.server` in the repo root, open http://localhost:8000.
- Python deps for tests: `pip install pytest sympy numpy scipy CoolProp networkx`.
- Full `./run_tests.sh` ≈ 20 min at 200 seeds; `V4R_SEEDS=30 ./run_tests.sh` for a quick pass.
- Bank JSON files are the source of truth (edit directly, see QUESTION_SCHEMA.md).
- Open questions for the owner are in QUESTIONS_FOR_ME.md; design decisions in DECISIONS.md.
