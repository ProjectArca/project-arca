#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
MAX_LINES=800
VIOLATIONS=0

echo "=== ProjectArca Architecture & Modularity Check ==="
echo "Checking max <= ${MAX_LINES} lines for .rs, .c, .arca files..."

while IFS= read -r -d '' file; do
  lines=$(wc -l < "$file" | tr -d ' ')
  if [ "$lines" -gt "$MAX_LINES" ]; then
    echo "FAIL: $file has $lines lines (limit: $MAX_LINES)"
    VIOLATIONS=$((VIOLATIONS + 1))
  fi
done < <(
  find \
    "$ROOT_DIR/arca/crates" \
    "$ROOT_DIR/arca/library" \
    "$ROOT_DIR"/libs/*/src \
    "$ROOT_DIR"/libs/*/csrc \
    "$ROOT_DIR"/showcases/examples \
    -type f \( -name "*.rs" -o -name "*.c" -o -name "*.arca" \) \
    ! -path "*/vendor/*" \
    ! -name "sqlite3.c" \
    -print0 2>/dev/null
)

if [ "$VIOLATIONS" -gt 0 ]; then
  echo "FAILED: $VIOLATIONS file(s) exceed $MAX_LINES lines."
  exit 1
fi
echo "PASS: All core compiler, stdlib, runtime, and library source files are <= ${MAX_LINES} lines."

echo ""
echo "=== Application extern fn Audit ==="
if [ -d "$ROOT_DIR/showcases/benchmarks" ]; then
  bench_extern=$((grep -rn "extern fn" "$ROOT_DIR/showcases/benchmarks" --include="*.arca" 2>/dev/null || true) | wc -l | tr -d ' ')
  if [ "$bench_extern" -gt 0 ]; then
    echo "FAIL: Found $bench_extern 'extern fn' declaration(s) in showcases/benchmarks/"
    exit 1
  fi
  echo "PASS: 0 'extern fn' in showcases/benchmarks/"
fi

if [ -d "$ROOT_DIR/showcases/examples" ]; then
  ex_extern=$((grep -rn "extern fn" "$ROOT_DIR/showcases/examples" --include="*.arca" 2>/dev/null || true) | wc -l | tr -d ' ')
  if [ "$ex_extern" -gt 0 ]; then
    echo "FAIL: Found $ex_extern 'extern fn' declaration(s) in showcases/examples/"
    exit 1
  fi
  echo "PASS: 0 'extern fn' in showcases/examples/"
fi

echo ""
echo "=== Core Workspace & Language Test Verification ==="
(cd "$ROOT_DIR/arca" && cargo test --workspace)
(cd "$ROOT_DIR/arca" && cargo test -p arca-air-eval)
"$ROOT_DIR/arca/tests/run_std.sh"

echo ""
echo "=== ALL ARCHITECTURE & CORE CHECKS PASSED ==="
