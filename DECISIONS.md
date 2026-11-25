# Decisions log

Choices made where the spec was silent or ambiguous. Each is the option judged most consistent with the spec.

## Stage 1
- **ES modules need a web server.** Browsers block module scripts on `file://`, so "open locally" works via the bundled `start.sh` / `start.command` / `start.bat` (Python's built-in web server). A notice explains this if `index.html` is double-clicked.
- **Weekly minimum when fewer than 3 courses have content**: stored per week as `min(9, core-set size)`.
- **Long-answer scoring**: mean of part scores (numeric part: 1 − 0.25 × extra attempts, or 0 if never correct; written part: fraction of rubric ticked), minus 0.1 per hint, floor 0; 0 if gave up.
- **"Accuracy"** = mean question score (0–1), so partial credit counts.
- **Unparseable numeric input** (e.g. "ten") does not consume an attempt.
- **MCQ attempts**: a wrong option is disabled; 3 wrong answers end the question.
