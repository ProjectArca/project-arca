# Arca Engineering & Verification Report (`v0.2026.12`)

**Tanggal:** 2026-12-06  
**Status Keseluruhan:** **HIJAU (Verified End-to-End)**

---

## 1. Status Repositori (`ProjectArca`)
| Repositori | Branch | Commit Terakhir | Ringkasan |
| :--- | :--- | :--- | :--- |
| `ProjectArca/arca` | `main` | `1311075` | Core compiler (19 crate), runtime C, LSP, formatter, CLI, examples |
| `ProjectArca/arca-web` | `main` | `828d613` | `kqueue`/`epoll` HTTP server, parser, client proxy, SSE |
| `ProjectArca/arca-sqlite` | `main` | `6812d61` | SQLite 3.54.0 amalgamation asli, pool, prepared stmt, WAL |
| `ProjectArca/arca-crypto` | `main` | `c221628` | OpenSSL 3.5.2: CSPRNG, SHA-256/HMAC, AES-256-GCM, Ed25519, ML-DSA-65, ML-KEM-768 |
| `ProjectArca/arca-desk` | `main` | `2ac6132` | macOS Objective-C `NSWindow` + `WKWebView` + `WKScriptMessageHandler` |
| `ProjectArca/arca-native` | `main` | `f91afb9` | 64-byte `FrameArena`, ARM NEON SIMD, 2D canvas, `kqueue` watcher |
| `ProjectArca/showcases` | `main` | `a37b3d1` | `examples/`, `tests/` (E2E + stress + KAT), `playground/` |

---

## 2. Bukti Verifikasi Terakhir (Command & Output Asli)

### A. Full Rust Workspace Test (`cargo test --workspace`)
- Seluruh **19 crate** lulus tanpa `--exclude`:
  - `arca-cli` (`cli_integration.rs`): **3 passed; 0 failed** (`--backend=wasm`, `--emit-dts`, `--embed-dir`, `[c_sources]`, `~/.arca/cache`)
  - `arca-cli` (`language_test.rs`): **20/20** corpus pass
  - `arca-air-eval` (`oracle_corpus.rs`): **20/20** differential oracle (`AIR == C binary` dengan UBSan) pass
  - `arca-lsp` (`lsp_tests.rs`): **3 passed; 0 failed** (completion, dot-completion, hover, diagnostics, fmt)

### B. SQLite 10,000 Rows E2E (`arca-sqlite`)
- `bench_10k.arca` menulis 10.000 baris ke `/tmp/arca_sqlite_test.db` memakai `vendor/sqlite3.c` asli.
- Verifikasi CLI `sqlite3`:
  - `PRAGMA journal_mode;` → `wal`
  - `SELECT count(*) FROM items;` → `10000`

### C. Cryptography & PQC Known Answer Tests (`arca-crypto` + OpenSSL 3.5.2)
- `SHA-256("hello")`: `2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824` (identik dengan `shasum -a 256`)
- `Ed25519` keygen/sign/verify + 1-byte tamper rejection: `1` (PASS)
- `ML-DSA-65` (FIPS 204) keygen/sign/verify + 1-byte tamper rejection: `1` (PASS)
- `ML-KEM-768` (FIPS 203) & `Hybrid X25519+ML-KEM-768` shared secret match: `1` (PASS)

### D. Concurrency Stress Test & Memory Leak Audit (`stress_test.sh`)
- **1.000 concurrent requests** (`500 POST` + `500 GET` ke `mini-lumbung`) + **100 SSE requests** ke `my-ai-router`: **0 errors**.
- **RSS Memory:**
  - `my-ai-router`: `1632 KB` (sebelum) → `1632 KB` (sesudah)
  - `mini-lumbung`: `2944 KB` (sebelum) → `5344 KB` (sesudah)
- **macOS `leaks` check (`my-ai-router`):** `0 leaks for 0 total leaked bytes`.

### E. `arca-notes` Desktop IPC Round-Trip (`notes_ipc_test.sh`)
- `save_note` → `list_notes` → `delete_note` → verifikasi `sqlite3` count = `0`: **PASS**.
- Linkage binary terverifikasi via `otool -L`: `Cocoa.framework`, `WebKit.framework`, `AppKit.framework`.

### F. CR-2026.12-02 Verification (`CR-01` – `CR-04`)
- **`CR-01` (`PKG-01`):** `test_cli_git_dependency_fetch_and_lockfile` PASS; `arca build` otomatis meng-clone dependency Git ke `~/.arca/pkg/`, menulis `arca.lock`, dan meng-link `[c_sources]` + linker flags transitif.
- **`CR-02` (`LANG-03`):** Postfix `?` & `fail()` lulus di `lang_features.arca` dan `cargo test --workspace`.
- **`CR-03` (`AUDIT-01`):** `leaks` macOS setelah 1.000 concurrent requests pada `mini-lumbung`: `3500 nodes malloced for 468 KB`, **`0 leaks for 0 total leaked bytes`** (kenaikan RSS murni dari SQLite WAL page cache).
- **`CR-04` (`APP-01`):** `lumbung_s3_test.sh` PASS (`PUT /my-bucket`, `GET /`, `PUT /my-bucket/hello.txt`, `GET` SHA-256 `07e77684...` identik dengan `shasum -a 256`, `DELETE`, `sqlite3` count = `0`).

### G. Full-Feature Application Ports (`APP-03` & `APP-04`)
- **`LumbungS3` (`apps/LumbungS3`, branch `feat/arca-port`):**
  - Port penuh 11 tabel SQLite WAL, Auth (register/login/verify/users/role guard), Buckets (CRUD, visibility, versioning), Objects (single PUT, multipart initiate/part/complete/abort, presigned URLs, versionId, delete markers, metadata, tagging), Access Keys (`LBG...`) & CORS rules, Shares & Public Share, Lifecycle rules & evaluate, Metrics, dan SPA static serving.
  - Verifikasi E2E (`curl` + `sqlite3`): **ALL PASS** (`journal_mode = wal`).
- **`MyAiRouter` (`apps/MyAiRouter`, branch `feat/arca-port`):**
  - Port penuh 12 tabel SQLite WAL, Gateway `/v1/chat/completions` (non-streaming & real-time SSE streaming), priority-based fallback & retry ke upstream HTTP/HTTPS (OpenSSL TLS), `/v1/models`, API key auth (`sk-arca-...`), provider connections, combos, proxies, chat sessions, optimizer preview, usage stats/logs, traces, dan backup.
  - Verifikasi E2E (`curl` + local upstream HTTP/SSE + `sqlite3`): **ALL PASS** (`journal_mode = wal`, `fallbackCount = 1`, `totalRequests = 2`).

---

### H. Milestone 1 Verification (`v0.2026.12` Core, Modularity, AI/Human Ergonomics & DX)
- **Strict Modularity (`./scripts/check_arch.sh`):** Seluruh file `.rs`, `.c`, `.arca` pada `arca/crates/`, `arca/library/`, dan `libs/*/{src,csrc}` (di luar vendor `sqlite3.c`) telah dimodularisasi di bawah batas **400 baris/file** (`PASS`).
- **Workspace & Oracle Tests (`./scripts/check_arch.sh`):**
  - `cargo test --workspace` (**19 crate** termasuk `cli_integration` **8/8** [termasuk `arca check --json` & cross-package `import`/`export` dengan 0 `extern fn` di app], `language_test` **25/25** dengan isolated `ARCA_BUILD_DIR`, `arca-backend` **9/9**, `arca-fmt` **3/3**, `arca-lsp` **4/4** termasuk JSON-RPC stdio round-trip): **ALL PASS**.
  - `cargo test -p arca-air-eval` (`oracle_corpus.rs`): **PASS**.
  - `./arca/tests/run_std.sh` (`path_fs`, `string`, `system`): **3 of 3 passed**.
- **AI Diagnostics & Context:**
  - `arca check --json <file>` menghasilkan array JSON terstruktur (`file`, `line`, `col`, `code`, `message`, `hint`).
  - `docs/llms.txt` (~105 baris) ditambahkan sebagai referensi ringkas anti-halusinasi untuk AI Agent.
- **DX & Runtime Fixes (`./showcases/tests/run_all.sh`):**
  - Perbaikan TLS ring buffer di `arca_int_to_str`, `arca_str_split` (`strstr`), `arca_str_replace`, `arca_web_req_header`, `arca_sqlite_col_str`, serta penutupan `stream_fd` SSE di `libs/arca-web/csrc/http_client.c`.
  - `./showcases/tests/run_all.sh` (**7 tahap**: `check` semua file `showcases/`, `lang_features.arca`, Crypto KAT & PQC ML-DSA-65/ML-KEM-768, `arca-notes` IPC, `LumbungS3`, `MyAiRouter` + SSE streaming, `KilatJS`): **ALL PASS (exit 0)**.

---

### I. Milestone 2 Verification (Full-Feature Framework Ports — `arca-web`, `arca-sqlite`, `arca-cli-kit`)
- **Compiler & Runtime Fixes (`arca`):**
  - 3-pass struct resolution di `arca-typechecker` (`checker/{mod.rs,expr.rs}`) + `struct_fields` / `defer` clone pada `return fail(...)` & `?` di `arca-air` (`builder/{mod.rs,expr.rs}`).
  - OS `argc`/`argv` (`arca_set_args`, `std/env.{arg_count,args}`) dan propagasi exit code `fn main() -> i32` di `arca-backend` (`c_codegen/mod.rs`) & `arca_runtime.c`.
- **`libs/arca-web` (`./libs/arca-web/tests/run_web_e2e.sh` — 0 `extern fn` di `e2e_app`):**
  - Radix-tree router (`:param`, `*wildcard`, `.scope("/api/v1")`, `GET/POST/PUT/PATCH/DELETE/OPTIONS`, `404`/`405`), composable middleware (`cors()`, `logger()`, `bearer_auth()`, `rate_limiter()`), `JsonBuilder`, SSE streaming dengan auto-close, `--embed-dir` static files, dan auto per-request arena reset: **PASS**.
- **`libs/arca-sqlite` (`./libs/arca-sqlite/tests/run_sqlite_e2e.sh` — 0 `extern fn` di `e2e_app`):**
  - `Database` (WAL default), `Pool`, `Transaction` (commit + `defer tx.auto_rollback()` pada error union `?`), parameterized `QueryBuilder` (SQLi-safe `select`/`insert`/`update`/`delete`), dan `Migrator` (`_arca_migrations`): **17 checks, 0 failed** + verifikasi CLI `sqlite3` (`wal`, `_arca_migrations=2`, `users=2`, `rolled_back_user=0`).
- **`libs/arca-cli-kit` (`./libs/arca-cli-kit/tests/run_cli_kit_e2e.sh` — 0 `extern fn` di `e2e_app`):**
  - `CliApp`, `Command` subcommands, typed flags (`--port`, `--host`, `-v`), positional args, validasi missing required/invalid flag, auto `--help` & `--version`: **31 unit checks, 0 failed** + OS `argv` & non-zero exit code verification **PASS**.
- **Regresi & Modularitas:**
  - `./scripts/check_arch.sh` (seluruh `.rs`/`.c`/`.arca` <= 400 baris, `cargo test --workspace`, `cargo test -p arca-air-eval`, `arca/tests/run_std.sh` `3 of 3 passed`): **ALL PASS**.
  - `./showcases/tests/run_all.sh` (7 tahap): **ALL PASS**.

---

### J. Milestone 3 Verification (Pure Arca `0 extern fn` Application Ports)
- **Compiler & Stdlib Hardening (`arca`):**
  - Block-scoped `defer` & branch struct/type propagation di `arca-air` (`builder/{control.rs,expr.rs}`), perbaikan stack buffer overflow & escape parsing di `arca_json.c`, `SO_REUSEADDR` + `SIGPIPE` ignore pada `tcp_listen` (`arca_rt_extra.c`), serta `StringMap` (`std/collections`) & `TcpListener` exports (`std/net`).
- **Zero `extern fn` Audit (`./scripts/check_arch.sh`):**
  - `showcases/examples/` turun dari `112` menjadi **`0` `extern fn`** dan kini enforced sebagai **hard FAIL** di `scripts/check_arch.sh` beserta batas `<= 400` baris/file (`PASS`).
- **Aplikasi Pure Arca (`./showcases/tests/run_all.sh` — 8 tahap PASS):**
  - **`lumbung-s3`** (modular 5 file: `main`, `db`, `auth`, `buckets`, `objects`): presigned URL valid `200` / tampered `403` / expired `403`, `/metadata`, `/tagging`, `/versions`, `/api/lifecycle/evaluate` SQLite, multipart upload, & WAL (`PASS`).
  - **`my-ai-router`** (modular 3 file: `main`, `db`, `routes`): multi-provider routing + fallback, `401` auth, `429` rate limiter, SSE streaming `[DONE]`, & WAL (`PASS`).
  - **`arca-kv`** (modular 3 file: `main`, `store`, `resp` + `run_kv_e2e.sh`): TCP RESP2 server (`PING`, `SET`+`EX`, `GET`, `DEL`, `INCR`, `MGET`, `SAVE`, `QUIT`) + disk snapshot persistence setelah restart (`PASS`).
  - **`arca-notes` & `kilat-js`**: `0 extern fn`, build native & E2E (`notes_ipc_test.sh`, `kilat_js_test.sh`) (`PASS`).

---

### K. Milestone 4 Verification (Head-to-Head Benchmark: Bun vs. Go vs. Rust vs. Arca)
- **Suite Reproducible (`./showcases/benchmarks/run_benchmarks.sh`):**
  - **HTTP API (`c=10` & `c=50`):** Arca `28,530 RPS` (`p99 0.431ms`) & `28,311 RPS` (`p99 1.865ms`), Peak RSS `3.68 MB` (setara Rust `3.70 MB`, lebih hemat dari Go `18.86 MB` dan Bun `29.22 MB`).
  - **SQLite WAL (`50k` inserts + `10k` reads):** Arca `48 ms` insert / `21 ms` read (`6.67 MB` RSS), menyamai Rust `21 ms` read.
  - **Compute & Crypto (`1 MB × 100` SHA-256 & `200k` primes):** Arca `143 ms` / `36 ms` (identik SHA-256 `4e29ad18...ea1eb56`, `17984` primes).
  - **Footprint:** Binary rilis Arca `1,050 KB` (terkecil di antara keempat runtime), warm build `842 ms`.
- Laporan lengkap & analisis trade-off tersimpan di [`docs/BENCHMARK_REPORT.md`](./BENCHMARK_REPORT.md).
