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
4 choices, exactly one defensibly correct; no “all of the above”, no trick wording. The app shuffles nothing in bank MCQs, so vary the position of the correct option.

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

`tests/py/test_banks.py` (Stage 2) validates every file against this schema and runs each `check`:

- Numeric answers — a Python expression evaluated with `math`, `numpy`, `sympy` available:
  ```json
  "check": { "python": "4*6*7" }
  ```
  For long answers give one per numeric part: `"check": { "parts": { "(a)": "4*6*7" } }`.
  The result must match `answer.value` to 1e-6 relative.
- `prog/what-prints` and any question whose answer is program output:
  ```json
  "check": { "run": "x = [1, 2, 3]\nprint(x[::-1])", "expect": "[3, 2, 1]" }
  ```
  The code is executed with Python 3 and its stdout must equal `expect` (which must also be the correct MCQ choice / accepted answer).
- Thermodynamic property data must be checked against CoolProp: `"check": { "python": "PropsSI('H','T',373.15,'Q',1,'Water')/1000" }`.

## Style

Second-year engineering exam level. State assumptions and units explicitly (“assume ideal gas”, “take g = 9.81 m/s²”). Avoid ambiguous wording and trick questions; if a reasonable student could argue for two options, rewrite it.
