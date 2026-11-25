# Vision 4 Revision

A calm, offline-capable web app for **weekly engineering revision**. Each week it picks three topics from three
different courses (weighted towards important courses and your weakest topics) and gives you a multiple-choice,
a short-answer and a long-answer question on each. Questions come from **verified generators** (randomised
numbers, answers computed in code and independently re-checked in Python) and **question banks** (checked by
running every code snippet and formula).

It is a static site — HTML, CSS and JavaScript modules, no backend, no build step, no paid APIs — so it can be
hosted free on GitHub Pages forever. All progress stays in your browser.

- 13 revision courses, 93 topics, all with questions: **100 generators** (85 revision + 15 preview) and 112 bank questions
- 5 upcoming courses with readiness scores and 15 preview generators
- Dashboard, weekly streak, flagging, export/import backups, light and dark mode

---

## 1. Running it

### On the web (recommended)
Put it on GitHub Pages — see **[DEPLOY.md](DEPLOY.md)** for a step-by-step guide for beginners. You then just open
`https://<your-username>.github.io/<repo-name>/` in any browser.

### On your own computer
Browsers refuse to run JavaScript modules from `file://` pages, so double-clicking `index.html` shows a
"please use a local server" message. Instead:

| System | Do this |
|---|---|
| macOS | Double-click **`start.command`** (first time: right-click → Open). It needs Python 3; if macOS offers to install "command line developer tools", accept. |
| Windows | Double-click **`start.bat`** (needs Python from python.org or the Microsoft Store). |
| Linux | Run `./start.sh` |
| Anything | In this folder run `python3 -m http.server 8000`, then open <http://localhost:8000> |

Any static web server works (e.g. VS Code's "Live Server" extension).

> Progress is stored per *site address*: `localhost:8000` and your GitHub Pages address keep separate data.
> Use **Settings → Export / Import** to move progress between them.

## 2. Using it

- **This week** — your core set (9 questions). After finishing it, **More questions** generates extra sets.
  The week resets Monday 00:00 (Sydney time). Meeting the minimum each week builds your streak.
- **Answering** — 3 attempts per question (per numeric part for long answers), up to 3 progressive hints
  (concept → method → working), *Give up* shows the full worked solution. Numbers are accepted within ±2%
  and you can type `3.2e-3`, `1/3`, `2*pi`, `sqrt(2)`. Keyboard: A–D answers an MCQ, N goes to the next question.
- **Scoring** — 1.0 for first-attempt correct with no hints, −0.1 per hint, −0.25 per extra attempt, 0 for
  give-up. Long answers average their parts; written parts are self-marked against a model answer and rubric.
- **Dashboard** — accuracy per course and topic (lifetime vs last 10), weakest 5 topics with a *Practise*
  button, questions per week, and each topic's current selection weight.
- **Upcoming courses** — description, likely topics, prerequisite topics ranked "revise these first", a
  readiness score, and **preview** questions on each course's opening concepts (tracked separately).
- **Flag as wrong/unclear** — on every question; review, annotate and export flags in Settings.

All tunable numbers (penalties, tolerance, selection weighting, recent-window size, time zone …) live in
**`js/config.js`**.

## 3. Backing up your data

Your progress lives only in this browser's storage (it is not uploaded anywhere). To keep it safe:

1. **Settings → Export data (JSON)** downloads a file like `vision4revision-backup-2026-11-25.json`.
   Do this regularly and keep the file somewhere safe (cloud drive, email to yourself).
2. To restore (or move to another browser/computer): **Settings → Import from file…** and choose the backup.
   Importing *replaces* the data in that browser.

Clearing browser data / "site data" for the app's address deletes your progress, so export first.

## 4. Adding questions

### Question banks (easiest — no programming)
Banks are JSON files in `data/banks/`, one per course, listed in `data/banks/index.json`. The exact format,
the required verification checks and style rules are in **[QUESTION_SCHEMA.md](QUESTION_SCHEMA.md)** — you can
give that file to another Claude chat and ask it to write questions in that format. Then run the tests
(section 6): every numeric answer must have a Python check and every code snippet is executed.

### Generators (randomised, for anything numeric)
A generator is a JS object in `js/generators/<course>.js`:

```js
const myGen = {
  id: 'phys.waves.doppler', course: 'phys', topic: 'waves', title: 'Doppler shift',
  scenario(rng) {                         // use rng.pick / rng.int only — never Math.random
    const f = rng.pick([400, 500, 600]), v = rng.pick([10, 20, 30]);
    const fo = f * 343 / (343 - v);
    return {
      params: { f, v },                    // everything Python needs to recompute the answers
      intro: L`A source emitting $${f}\,\mathrm{Hz}$ approaches you at $${v}\,\mathrm{m/s}$ (sound 343 m/s).`,
      concept: 'Hint 1: the idea.',
      quantities: {
        fo: { kind: 'numeric', label: 'the observed frequency', value: fo, unit: 'Hz',
              method: 'Hint 2: the method.', working: 'Hint 3: near-complete working.',
              steps: ['Worked solution line 1', 'Line 2'], distractors: [f, f * 343 / (343 + v)] },
      },
      mcq: 'fo', short: 'fo', long: ['fo'],   // which quantities each question type asks for
    };
  },
};
```

Add it to the exported array at the bottom of the file, then add an **independent** Python recomputation in
`tests/py/verify_<course>.py` (`VERIFIERS = {'phys.waves.doppler': lambda p: {'fo': ...}}`). The test suite
refuses generators without a verifier and compares every answer for hundreds of random seeds.

## 5. Adding or changing courses

- **In the app**: *Settings → Revision courses* — change weights (0–4; 0 excludes a course), rename or add
  topics, add whole courses. Renaming a topic keeps its history. These edits are saved in your browser (and in
  your backups). Topics only appear in weekly sets once they have questions (bank or generator) whose
  `courseId`/`topicId` match.
- **Upcoming courses**: *Settings → Upcoming courses* — add a course (name, code, description, topics,
  prerequisite topics), edit it, or **Graduate** it into your revision courses with a weight once completed.
- **Defaults for new installs**: edit `js/data/courses.js` and `js/data/upcoming.js` (*Settings → Reset
  courses to defaults* re-reads `courses.js`).

## 6. Tests and verification

```
./run_tests.sh                      # everything (≈ 20 min at 200 seeds per generator)
V4R_SEEDS=30 ./run_tests.sh         # quick pass
node --test tests/js/*.test.mjs     # JavaScript tests only (~10 s)
```

Requirements: Node 18+ and Python 3.10+ with `pip install pytest sympy numpy scipy CoolProp networkx`.

| Test | What it checks |
|---|---|
| `tests/js/core.test.mjs`, `engine.test.mjs`, `stage3.test.mjs` | number parsing, tolerance, scoring rules, weighted selection (statistically), Sydney week boundaries incl. DST, attempts/hints/give-up, streaks, readiness, previews, graduation, migration |
| `tests/js/generators.test.mjs` | every generator × type × 80 seeds: renders in KaTeX, 3 hints, deterministic, distractors outside tolerance, a 3-s.f. answer is accepted |
| `tests/js/banks.test.mjs` | every bank question renders, scores 1 when answered correctly; every topic has content |
| `tests/py/test_generators.py` | every generator answer recomputed independently (circuit solver, ODE integration, sympy, CoolProp, brute force) |
| `tests/py/test_banks.py` | bank schema + every Python check, every code snippet executed |
| `tests/py/test_properties.py` | embedded steam/R134a property data matches CoolProp |

A GitHub Actions workflow (`.github/workflows/tests.yml`) runs the suite on every push.

## 7. Project layout

```
index.html              app shell            css/style.css        styles (light/dark tokens)
js/config.js            all tunable constants
js/main.js              router               js/views/*.js        pages
js/engine.js            attempts, hints, scoring of one question
js/selection.js         weighted topic selection      js/weekly.js   weekly sets, streaks
js/stats.js             dashboard + readiness         js/manage.js   course/upcoming editing, previews
js/generators/*.js      question generators           data/banks/*.json  question banks
js/data/                default courses, upcoming courses, CoolProp property tables
tests/                  JS and Python tests           vendor/katex   maths rendering (MIT licence)
```

Design notes and assumptions are logged in [DECISIONS.md](DECISIONS.md); open questions in
[QUESTIONS_FOR_ME.md](QUESTIONS_FOR_ME.md).
