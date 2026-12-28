#!/bin/sh
# Pełne porównanie z cmd i Git Bash w czterech częściach naraz (ok. 40 s, tylko Windows z Gitem).
cd "$(dirname "$0")/.." || exit 1; T=$(mktemp -d)
for s in windows linux; do for i in 1 2; do node tools/porownaj.js $s $i/2 > "$T/$s$i" 2>&1 < /dev/null & done; done; wait
cat "$T"/*; ! grep -q '✗' "$T"/*; k=$?; rm -r "$T"; exit $k
