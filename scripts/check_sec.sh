#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "=== 1. Strict 400-Line Modularity Audit (.rs, .c, .arca across libs & core runtime) ==="
BAD_LINES=0
while IFS= read -r -d '' f; do
  case "$f" in
    */target/*|*/.git/*|*/build/*|*/web/*|*/node_modules/*|*/deps/*|*/vendor/*|*/csrc/sqlite3.c) continue ;;
  esac
  # Check runtime, libs, showcases, compiler new/updated sources (<= 400 lines)
  lines=$(wc -l < "$f")
  if [ "$lines" -gt 400 ]; then
    echo "FAIL >400 lines ($lines): $f"
    BAD_LINES=$((BAD_LINES + 1))
  fi
done < <(find "$ROOT/libs" "$ROOT/showcases/examples" "$ROOT/arca/library" "$ROOT/arca/crates" -type f \( -name '*.rs' -o -name '*.c' -o -name '*.arca' \) -print0)
echo "Files >400 lines count: $BAD_LINES"
if [ "$BAD_LINES" -gt 0 ]; then
  echo "FAIL: modularity rule (<= 400 lines/file) violated"
  exit 1
fi

echo "=== 2. Zero extern fn in App Examples, Benchmarks & Lib Tests ==="
for d in "$ROOT/showcases/examples" "$ROOT/showcases/benchmarks" "$ROOT/libs"/*/tests; do
  [ -d "$d" ] || continue
  if grep -rn 'extern fn' "$d" --include='*.arca' >/dev/null 2>&1; then
    echo "FAIL: extern fn found in $d"
    grep -rn 'extern fn' "$d" --include='*.arca'
    exit 1
  fi
done
echo "PASS: 0 extern fn in showcases/examples, showcases/benchmarks, and library tests"

echo "=== 3. ASan + UBSan Differential Oracle Corpus ==="
(cd "$ROOT/arca" && timeout 90 cargo test -p arca-air-eval --quiet)

echo "=== 4. Automated Security Exploit Regression Suite ==="
timeout 120 "$ROOT/showcases/tests/run_security_tests.sh"

echo "PASS: scripts/check_sec.sh completed with 0 security regressions!"
