#!/usr/bin/env bash
# Runs every check: JS unit/structure tests, then independent Python verification of all generators.
# Requirements: Node 18+, Python 3.10+ with: pip install pytest sympy numpy scipy
set -euo pipefail
cd "$(dirname "$0")"
echo "== JS tests (node --test) =="
node --test tests/js/*.test.mjs
echo
echo "== Python verification (V4R_SEEDS=${V4R_SEEDS:-200} seeds per generator) =="
cd tests/py && python3 -m pytest -q
