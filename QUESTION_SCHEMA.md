# Question bank schema

Bank questions live in `data/banks/<courseId>.json`, one file per course, and each file is listed in
`data/banks/index.json` (`{ "files": ["prog.json", "syseng.json"] }`). Use generators (JS) for anything
numeric that can be randomised; use the bank for conceptual, written, programming and astronomy questions.

## File

```json
{
  "courseId": "syseng",
  "questions": [ /* question objects, see below */ ]
}
```

`courseId` and every `topicId` must match the ids in `js/data/courses.js` (e.g. `elec/kvl-kcl`, `calc/taylor`,
`syseng/risk-fmea`, `prog/what-prints`).

## Common fields (all types)

| field      | type     | notes |
|------------|----------|-------|
| `id`       | string   | Unique and stable forever, e.g. `"syseng-fmea-003"`. Never reuse an id. |
| `topicId`  | string   | Topic id within the course. |
| `type`     | `"mcq"` \| `"short"` \| `"long"` | |
| `prompt`   | string   | HTML allowed (`<b>`, `<i>`, `<br>`, `<pre><code>…</code></pre>`). Maths in KaTeX: `$…$` inline, `$$…$$` display. Do **not** use `$` for currency — write `AUD`, `USD`. |
| `figure`   | string   | Optional inline `<svg>`; use `currentColor` so it works in dark mode. |
| `hints`    | string[3] | Exactly 3, progressive: (1) concept, (2) method / first step, (3) near-complete working. |
| `solution` | string[] | Worked solution, one step per entry, ending with the answer. |
| `check`    | object   | Optional for written content; **required for any numeric answer** — see Verification. |

In JSON, every LaTeX backslash must be doubled: `"$\\frac{1}{2}$"`.

## `mcq`

```json
{
  "id": "syseng-vv-001", "topicId": "vv", "type": "mcq",
  "prompt": "Which activity answers the question <i>“did we build the right system?”</i>",
  "choices": ["Verification", "Validation", "Integration testing", "Configuration audit"],
  "answerIndex": 1,
  "hints": ["…", "…", "…"],
  "solution": ["Validation checks the system meets the stakeholders' actual needs in its operational context.", "<b>Answer:</b> Validation"]
}
```
4 choices, exactly one defensibly correct; no “all of the above”, no trick wording. Bank MCQ options are shown in the order written, so vary the position of the correct option.

## `short`

Numeric (checked within ±2% by default; units shown next to the input box):
```json
{ "answer": { "kind": "numeric", "value": 0.35, "unit": "", "tol": 0.02, "absTol": 1e-9 } }
```
Text (case/space-insensitive exact match against any accepted string):
```json
{ "answer": { "kind": "text", "accepted": ["7", "seven"] } }
```
Keep text answers to a single word/number/short token so matching is unambiguous.

## `long`

Two to five parts, each numeric (auto-checked, 3 attempts each) or written (self-marked against a rubric):
```json
{
  "id": "syseng-fmea-002", "topicId": "risk-fmea", "type": "long",
  "prompt": "A pump has the failure modes below …",
  "parts": [
    { "label": "(a)", "kind": "numeric", "prompt": "Compute the RPN of failure mode A.",
      "answer": { "kind": "numeric", "value": 168, "unit": "", "tol": 0.02 } },
    { "label": "(b)", "kind": "written", "prompt": "Which failure mode should be addressed first, and why?",
      "model": "Mode A: it has the highest RPN (168) and a severity of 7 …",
      "rubric": ["Identifies mode A", "Justifies using RPN and/or severity", "Proposes a sensible mitigation"] }
  ],
  "hints": ["…", "…", "…"],
  "solution": ["…"]
}
```
Rubric points must be concrete and independently checkable (2–5 points). Score = mean of part scores, minus hint penalty.

## Verification (required)

`tests/py/test_banks.py` validates every file against this schema and runs every `check`. A question fails the
test suite if a required check is missing or disagrees with the stored answer.

| Question | Required check |
|---|---|
| `short` with a numeric answer | `check.python` **or** `check.run` |
| `long` numeric part | `check.parts["(a)"]` etc. (same forms as above) |
| any question whose prompt contains a code block (`<pre><code>`) | `check.run` |
| conceptual MCQ / text answer / written parts | none (but add one if the answer can be computed) |

Check forms:

- **Expression** — evaluated with `math`, `np` (NumPy), `sp` (SymPy) and `PropsSI` (CoolProp) available; the
  result must equal `answer.value` to 1e-6 relative:
  ```json
  "check": { "python": "0.4*8 + 0.35*7 + 0.25*5" }
  ```
- **Program** — run with Python 3 in an empty temporary directory (so it may create files); stdout is stripped.
  If `expect` is given, stdout must equal it. For numeric answers stdout must then parse to `answer.value`;
  for text answers it must equal `accepted[0]`:
  ```json
  "check": { "run": "x = [1, 2, 3]\nprint(x[::-1])", "expect": "[3, 2, 1]" }
  ```
- **MCQ with a program** — by default (`"matches": "choice"`) stdout must equal the text of the correct choice
  (HTML tags stripped, entities unescaped) and must not equal any distractor. Use `"matches": "index"` when the
  program prints `[answerIndex]` (e.g. it evaluates every option), or `"matches": "none"` when the output only
  supports the answer indirectly (e.g. a "what is the bug" question).
- **MCQ with an expression** — `"python_index": "<expr>"` must evaluate to `answerIndex`.
- **Long questions** — per-part checks go in `check.parts`, keyed by label:
  `"check": { "parts": { "(a)": { "python": "6*5*4" }, "(b)": { "run": "...", "expect": "8" } } }`.
  A long question may also carry a whole-program `run`/`expect`.
- **Auto-checked text parts** — a long part with `"kind": "numeric"` may have a text answer
  (`"answer": {"kind": "text", "accepted": [...]}`); it is auto-marked by text matching.
- **Property data** — thermodynamic property values must be checked against CoolProp, e.g.
  `"check": { "python": "PropsSI('H','T',373.15,'Q',1,'Water')/1000" }`.

Integer answers (counts, program output) should use `"tol": 0, "absTol": 0.5` so only the exact integer is accepted.

Run `./run_tests.sh` (or just `cd tests/py && python3 -m pytest test_banks.py`) after adding questions. The JS test
`tests/js/banks.test.mjs` additionally renders every question with KaTeX and checks that answering correctly scores 1.

## Style

Second-year engineering exam level. State assumptions and units explicitly (“assume ideal gas”, “take g = 9.81 m/s²”). Avoid ambiguous wording and trick questions; if a reasonable student could argue for two options, rewrite it.
