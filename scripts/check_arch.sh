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
run_with_timeout() {
  local secs="$1"
  shift
  python3 - "$secs" "$@" <<'PY'
import os, signal, subprocess, sys
timeout = int(sys.argv[1])
cmd = sys.argv[2:]
p = subprocess.Popen(cmd, start_new_session=True)
try:
    sys.exit(p.wait(timeout=timeout))
except subprocess.TimeoutExpired:
    try:
        os.killpg(p.pid, signal.SIGKILL)
    except ProcessLookupError:
        pass
    sys.stderr.write(f"TIMEOUT: {' '.join(cmd)} exceeded {timeout}s\n")
    sys.exit(124)
PY
}

export ARCA_RUN_TIMEOUT_SECS="${ARCA_RUN_TIMEOUT_SECS:-30}"
export ARCA_TEST_TIMEOUT_SECS="${ARCA_TEST_TIMEOUT_SECS:-30}"
run_with_timeout 180 bash -c "cd '$ROOT_DIR/arca' && cargo test --workspace"
run_with_timeout 120 bash -c "cd '$ROOT_DIR/arca' && cargo test -p arca-air-eval"
run_with_timeout 60 "$ROOT_DIR/arca/tests/run_std.sh"

echo ""
echo "=== ALL ARCHITECTURE & CORE CHECKS PASSED ==="
