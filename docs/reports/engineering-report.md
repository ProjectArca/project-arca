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

### K. Milestone 4 Verification (Head-to-Head Benchmark: Bun vs. Go vs. Rust vs. Arca) — REVISI 2026-12-06
> Angka pada bagian ini telah **dikoreksi total** dari laporan sebelumnya. Audit menemukan tiga cacat metodologi di suite lama: (1) `arca build` mengkompilasi tanpa flag optimasi (`zig cc` menautkan `compiler_rt.strlen` statis yang ~17× lebih lambat), (2) load generator HTTP membuka koneksi baru per request sehingga semua runtime mentok ceiling koneksi ~26–29k RPS, (3) timer cold start menjalankan spawn `python3`+`curl` di dalam jendela ukur. Suite baru (`showcases/benchmarks/run_benchmarks.sh`) men-enforce: flag produksi untuk semua runtime (`-O3`/release/`-ldflags -s -w`/`--compile`), keep-alive + validasi 200 + latensi per-request, **interleaved rounds** dengan floor server C single-thread yang diukur kontemporer, median 3 ronde, timer fork/exec (`tools/time_cmd.c`), cold start 5-run, dan larangan menghapus `~/.arca/cache`.
- **Hasil terkoreksi (median):**
  - **HTTP keep-alive:** Rust 60.5k/70.1k RPS (c10/c50, multi-core) > Go 47.7k/58.6k > Bun 46.7k/47.2k ≈ **Arca 48.8k/44.4k** — arca-web (single-thread) mencapai ~89% ceiling fixed-reply single-core (54.9k/61.1k). **Peak RSS Arca terkecil: 4.9 MB** (Rust 5.6, Go 21.2, Bun 44.4).
  - **SQLite WAL:** insert 33 ms / read **20 ms** / 5.36 MB (Rust 26/20/4.23, Bun 43/41/33.98, Go 58/39/13.2) — read setara Rust.
  - **Compute/Crypto:** SHA-256 **76 ms** (menempel batas OpenSSL hw-SHA ~72–75; Bun 73, Go 72, Rust sha2-pure 491) · Primes **7 ms** (Go 4, Rust 5, Bun 7).
  - **Footprint:** binary **77 KB** (terkecil; Rust 1,698 KB, Go 5,414 KB, Bun 60,768 KB) · cold build **1.0 s** (Go 13.7 s, Rust 35.2 s) · warm 742 ms · cold start **8.2 ms** (semua runtime kini single/double-digit ms).
- **Koreksi toolchain yang di-land:** `arca build`/`bench` default `-O3` (flag `-O<level>` tersedia), `run`/`test` tetap `-O0` untuk iterasi cepat; cache runtime per-level optimasi; `ARCA_CACHE_DIR` untuk build hermetik. **Seluruh 19 crate, korpus bahasa 29 program (kini dikompilasi `-O3`), oracle differential, dan 8 tahap E2E lulus di atas backend teroptimasi** (`./scripts/check_arch.sh` + `./showcases/tests/run_all.sh` PASS).
- Rincian lengkap, tabel lama-vs-koreksi, dan analisis trade-off: [`docs/reports/benchmark-report.md`](./benchmark-report.md).

---

### L. CR-2027.01-01 Verification (Language Ergonomics Upgrade & Spec Alignment)
- **SPEC-01 (`CR-01`):** Sinkronisasi [`docs/guides/language-guide.md`](../guides/language-guide.md) dan [`docs/llms.txt`](../llms.txt) dengan perilaku compiler aktual (`.` untuk akses varian enum & method, gaya kanonik `let mut` dan tanpa `;`, `T ! E` + `?` + `fail()` sebagai satu-satunya mekanisme error handling resmi).
- **LANG-05 (`CR-02`):** Dukungan `fn main() -> i32 ! string` dan `fn main() -> void ! string` (wrapper C mencetak `ERROR: <err>` ke `stderr` dan exit `1` saat gagal), serta operator compound assignment `+=`, `-=`, `*=`, `/=` (numerik & konkatenasi `string`). Terverifikasi di `23_compound_assign.arca`, `24_main_error_union.arca`, dan `cli_integration.rs` + `cr_ergonomics_test.rs`.
- **LANG-06 (`CR-03`):**
  - Destructuring payload varian enum pada `match` (`enum Status { Ok, Err(i32) }` -> `Status.Err(code) => code`) dengan representasi struct bertag `{ tag, i, f, s }` di AIR/C backend dan validasi tipe payload di `arca-typechecker` (`25_enum_payload.arca` PASS di native & `arca-air-eval`).
  - Backtick template literal `` `...${expr}...` `` end-to-end (lexer, AST, sub-parser, HIR, typechecker, AIR, runtime `arca_f64_to_str` & `arca_bool_to_str`, C backend, formatter, dan oracle `arca-air-eval`), memungkinkan JSON response tanpa escape `\"` (`26_template_string.arca` PASS).
- **LANG-07 (`CR-04`):** Tipe function pointer kelas satu `fn(A, B) -> R` di parser, typechecker, AIR (`AirValue::FnRef`, `AirInstruction::IndirectCall`), C backend (typedef `ArcaFn_*` topologis & zero-overhead call), `arca-hir` renamer (`extern fn` + `enum_payloads`), serta oracle `arca-air-eval` (`27_fn_pointer.arca` PASS). `libs/arca-web` kini menyediakan `get_fn`, `post_fn`, `put_fn`, `patch_fn`, `delete_fn`, `options_fn`, `any_fn`, `dispatch_fn`, dan `serve` pada `App`/`Router`/`RouteGroup`.
- **APP-REFACTOR (`CR-05`):** Diadopsi di `showcases/benchmarks/http_api/arca/`, `showcases/examples/kilat-js/`, `showcases/benchmarks/compute_crypto/arca/`, `showcases/benchmarks/sqlite_io/arca/`, dan `showcases/tests/lang_features.arca` (seluruhnya `0 extern fn` dan `<= 400` baris/file).

---

### M. Track 1 Verification (`CR-2027.01-02` — Language Hardening & Dogfooding)
- **`let mut` Enforcement (`E0213`) & Enum `match` Exhaustiveness (`E0214`):** Terverifikasi di `cr_ergonomics_test.rs` (`test_let_mut_and_enum_exhaustiveness_enforced`) serta pembaruan seluruh contoh & corpus.
- **Full Dogfooding:** `lumbung-s3`, `my-ai-router`, `arca-kv`, `playground/04_arena_loop.arca` mengadopsi sintaks baru dengan `0 extern fn`. Semua blok Arca di `docs/LANGUAGE_GUIDE.md` lolos `arca check --json` (`[]`).

### N. Track 2 Verification (`CR-2027.02-01` & `CR-2027.02-02` — Performance Parity & Optimization)
- **`arca-web` Multi-Core (`SO_REUSEPORT`):** Worker kqueue multi-core (up to 8 threads), `_Thread_local` 8KB request buffer, fast-path 4KB `send()`, lazy `dlopen` OpenSSL (`libssl.3`), dan lazy extra-worker spawn pasca respons pertama.
- **Benchmark (`./showcases/benchmarks/run_benchmarks.sh`):**
  - **HTTP c50:** **119,073.1 RPS** (`c=10`: **113,788.3 RPS**, `p99 = 0.806 ms`, `Peak RSS = 4.73 MB`) — mengungguli Rust (`111.2k`), Go (`105.2k`), dan Bun (`88.1k`).
  - **Cold Start (median 5):** **3.807 ms** (`first = 7.329 ms`, `min = 3.720 ms`).
  - **Warm Build / Binary:** **241 ms** / **79 KB** (code-gen C deterministik, reachability pruning, cached compiler probe, `bins/` + `objs/` cache).
  - **Compute / Crypto / SQLite:** Primes **5 ms**, SHA-256 **74 ms**, SQLite **31 ms / 20 ms** (`4.59 MB`).
- **Full Regression Gate:** `./scripts/check_arch.sh` (19 crate, `arca-air-eval` corpus, `run_std.sh` 3/3) dan `./showcases/tests/run_all.sh` (8/8 E2E) PASS 100%.

### O. Track 3 Verification (`CR-2027.03-01` — Cross-Platform Desktop, Cranelift & `arca-native` Dogfooding)
- **`DESK-01` (`libs/arca-desk` + `arca-modules`/`arca-cli`):**
  - Dukungan `[c_sources]` bersyarat OS (`files_macos`, `files_linux`, `files_windows`, `flags_*`) teruji di `arca-modules` (20/20 unit+loader tests PASS).
  - Backend nyata `desk_ipc.c`, `desk_linux.c` (GTK3 + WebKitGTK via dynamic loader), dan `desk_win.c` (Win32 + WebView2 COM bridge) lulus kompilasi bersih `zig cc -target x86_64-linux-gnu` dan `zig cc -target x86_64-windows-gnu` tanpa warning/error, serta `arca-notes` macOS IPC E2E (`notes_ipc_test.sh`) tetap PASS.
- **`BACK-02` (`arca-backend` Cranelift `--backend=cranelift`):**
  - Pipeline `AirModule` → `cranelift-object` (`.o`) → link native tanpa melewati compiler C; 8/8 korpus (`01_primitives`, `02_control_flow`, `03_functions`, `04_recursion`, `06_structs`, `16_primes`, `26_template_string`, `27_fn_pointer`) lulus 100% differential parity terhadap backend C dalam `136–204 ms`, beserta `test_cli_cranelift_differential_parity` di `cli_integration.rs` & perbaikan lowering `UnaryOp::Neg` float di `arca-air`.
- **`APP-02` (`libs/arca-native` + `oris-vector-db` + `forge-ade-proto`):**
  - **`oris-vector-db` (`0 extern fn`):** REST HTTP server (`arca-web`), SQLite WAL persistence (`arca-sqlite`), `FrameArena` scratch allocation + ARM NEON SIMD cosine similarity (`arca-native`); terverifikasi via `oris_vector_db_test.sh` (upsert, search cosine `0.998618` / `0.993884`, persistensi post-restart).
  - **`forge-ade-proto` (`0 extern fn`):** 120-frame 60 FPS `Canvas2D` (`clear`, `scissor`, `fill_rect`, `draw_text` rasterizer, `pixel`), `InputLoop` keyboard/cursor dispatch, dan `FrameArena` `O(1)` reset (`used_after_reset: 0`, `peak_bytes: 4096`) terverifikasi via `forge_ade_test.sh`.
- **Timeout Guard & Verifikasi Akhir:**
  - Ditambahkan `arca run --timeout=<secs>` / `ARCA_RUN_TIMEOUT_SECS` serta `ARCA_TEST_TIMEOUT_SECS` (default `30s`) di `arca-cli` (`test_cli_run_timeout_guard` PASS exit `124`), serta `run_with_timeout` pada `scripts/check_arch.sh` & `showcases/tests/run_all.sh`.
  - Setelah seluruh edit final: `DESK_CROSS_PASS`, `./scripts/check_arch.sh` (19 crate, `arca-air-eval`, `run_std.sh`), dan 10/10 tahap `./showcases/tests/run_all.sh` PASS 100%; `./showcases/benchmarks/run_benchmarks.sh` selesai bersih (warm build **52 ms**, binary **79 KB**, cold start median **7.15 ms**, compute **5 ms**, SHA-256 **74 ms**, SQLite **31/20 ms**, HTTP c10 **66.3k RPS** / peak **4.8 MB RSS**).

---

### P. CR-2027.02-01 Batch A Verification (`STD-02`, `LIB-PG`, `LIB-REDIS`, `LIB-VAL`, `WEB-WS`)
- **`CR-01` (`STD-02` — `arca`):**
  - Ditambahkan `library/std/regex.arca` + `library/runtime/arca_regex.c` (`233` baris, POSIX ERE + normalisasi `\d`/`\w`/`\s` linear-time: `Regex.compile`, `.is_match`, `.find`, `.replace_all`, `.free`), plus upgrade `std/env.load_dotenv`, `std/time.{format_iso8601,parse_iso8601}` (`library/runtime/arca_std_ext.c`, `228` baris), dan `std/log.{info_json,warn_json,error_json}`. Terverifikasi di `./arca/tests/run_std.sh` (**4 of 4 passed**, termasuk `regex_env_time_log`).
- **`CR-02` (`LIB-PG` — `libs/arca-pg`):**
  - C shim modular `pg_shim.c` (`318` baris, dynamic `dlopen` `libpq.5.dylib`/`libpq.so.5`), `pg_pool.c` (`112` baris, pool + tx), `pg_builder.c` (`214` baris, placeholder `$1, $2, ...`), serta `src/{lib,result,tx,query,migrator,dsn}.arca` (`50–95` baris/file). `./libs/arca-pg/tests/run_pg_e2e.sh` PASS (**10 checks, 0 failed**, `0 extern fn`; live server test otomatis skip bersih saat `PG_TEST_DSN` belum diset).
- **`CR-03` (`LIB-REDIS` — `libs/arca-redis`):**
  - Client RESP2 pure Arca di atas `std/net` (`src/resp.arca` `111` baris + `src/lib.arca` `98` baris: `PING`, `GET`, `SET`, `SET_EX`, `DEL`, `INCR`, `EXISTS`, `PUBLISH`, `SUBSCRIBE`). `./libs/arca-redis/tests/run_redis_e2e.sh` menembak server `ArcaKV` langsung dan PASS (**15 checks, 0 failed**, `0 extern fn`).
- **`CR-04` (`LIB-VAL` & `WEB-WS` — `libs/arca-validate`, `libs/arca-web`):**
  - `libs/arca-validate` (`src/lib.arca` `151` baris, `0` C code): `Schema.object()`, `.field_str`, `.field_i64`, `.field_email`, `.field_bool`, `.field_regex`, `.validate(json_str)` PASS (**6 checks, 0 failed**, `0 extern fn`).
  - `libs/arca-web`: RFC 6455 WebSocket (`csrc/ws.c` `306` baris, `SHA-1` + `Base64`, auto `Pong`, thread-safe slot table + `src/ws.arca` `50` baris + `ctx.upgrade_ws()`). `./libs/arca-web/tests/run_web_e2e.sh` PASS termasuk handshake `101`, Ping/Pong, echo text, dan close frame (`0 extern fn`).
- **Full Batch A Regression & Modularity Gate:**
  - Seluruh file baru/terubah Batch A tercatat `<= 355` baris/file, `0 extern fn` di seluruh `libs/*/tests/*.arca` dan `showcases/`.
  - `./scripts/check_arch.sh` (19 crate, `arca-air-eval`, `run_std.sh` 4/4) dan `./showcases/tests/run_all.sh` (10/10 tahap) **PASS 100%**.

---

### Q. CR-2027.02-01 Batch B Verification (`CR-05` .. `CR-09` — IoT & Embedded Ecosystem)
- **`CR-05` (`IOT-BYTES` — `arca`, `libs/arca-cbor`):**
  - `library/std/bytes.arca` + `library/runtime/arca_bytes.c`: `ByteBuf` (BE/LE 8/16/32-bit, IEEE-754 `f32`/`f64`, hex codec), `crc16_modbus` (`0x4B37`), dan `crc32` (`0xCBF43926`) — terverifikasi di `./arca/tests/run_std.sh` (**5 of 5 passed**).
  - `libs/arca-cbor`: codec RFC 8949 via `csrc/cbor_shim.c` — `./libs/arca-cbor/tests/run_cbor_e2e.sh` **PASS (`12 checks, 0 failed`, `0 extern fn`)**.
- **`CR-06` (`IOT-MQTT` — `libs/arca-mqtt`):**
  - Client MQTT v3.1.1/v5.0 dengan transport biner aman (`csrc/mqtt_net.c` + TLS `dlopen libssl`), LWT, QoS 0/1 (`PUBACK`), `PINGREQ`/`PINGRESP`, dan `reconnect()` — diuji langsung terhadap broker TCP loop di `./libs/arca-mqtt/tests/run_mqtt_e2e.sh`: **PASS (`11 checks, 0 failed`, `0 extern fn`)**.
- **`CR-07` (`IOT-SERIAL` — `libs/arca-serial`):**
  - Driver UART POSIX `termios` (`csrc/serial_posix.c`) & Win32 `CreateFileA`/`DCB`/`COMMTIMEOUTS` (`csrc/serial_win.c` terkompilasi bersih via `zig cc -target x86_64-windows-gnu`) — diuji langsung via POSIX PTY loopback (`pty.openpty()`) di `./libs/arca-serial/tests/run_serial_e2e.sh`: **PASS (`5 checks, 0 failed`, `0 extern fn`)**.
- **`CR-08` (`IOT-HW` & `IOT-MODBUS` — `libs/arca-hw`, `libs/arca-modbus`):**
  - `libs/arca-hw`: ioctl driver Linux asli `<linux/gpio.h>` v2, `<linux/i2c-dev.h>` / `<linux/i2c.h>`, dan `<linux/spi/spidev.h>` (`csrc/hw_linux.c` terkompilasi bersih `-Wall -Wextra -Werror` via `zig cc` untuk `x86_64-linux-gnu` dan `aarch64-linux-gnu`; non-Linux mengembalikan error kapabilitas OS eksplisit) — `./libs/arca-hw/tests/run_hw_e2e.sh` **PASS (`4 checks, 0 failed`)**.
  - `libs/arca-modbus`: Modbus TCP (MBAP) & Modbus RTU (`crc16_modbus`, exception `0x83`) — KAT `010300000002c40b` & live TCP slave E2E di `./libs/arca-modbus/tests/run_modbus_e2e.sh`: **PASS (`5 checks, 0 failed`)**.
- **`CR-09` (`IOT-HAL` — `libs/arca-hal`):**
  - 6 trait `--no-std` (`DigitalOutput`, `DigitalInput`, `I2c`, `Spi`, `Uart`, `Delay`) + driver integer murni SHT31 & BME280 (`src/sensors.arca`) — lolos `arca build --no-std --emit-c` (0 `arca_runtime.h`, 0 `malloc`, `0 extern fn`), dikompilasi `zig cc -ffreestanding -O2`, dan dieksekusi di `./libs/arca-hal/tests/run_hal_e2e.sh`: **PASS**.

### R. CR-2027.02-SEC-01 Verification (`SEC-01` .. `SEC-06` — Audit Keamanan & Hardening)
- Laporan temuan lengkap, PoC sebelum/sesudah, dan klasifikasi CWE/CVSS v3.1 terdokumentasi di [`docs/reports/security-audit.md`](./security-audit.md) dan [`SECURITY.md`](../../SECURITY.md).
- **14 temuan kerentanan nyata** ditutup (termasuk ASan OOB read `\u` JSON, stack disclosure `urldecode(%ZZ)`, stack overflow parser `256`-depth guard, fuzzer-discovered generic loop DoS `CWE-835`, `--embed-dir` C injection, binary `-fstack-protector-strong`/`-fPIE`/`-D_FORTIFY_SOURCE=2`, `git --` + `arca.lock` SHA verification, HTTP header 16 KB off-by-one/smuggling/CRLF/SSRF, `ArcaKV` 1 MiB cap, `LumbungS3` multipart traversal, `constant_time_eq`/`CRYPTO_memcmp` + JWT `alg:HS256`/`exp`, strict SQL ident, dan Desktop IPC `JSON.parse`).
- **Fuzzing (`./arca/tests/fuzz/run_fuzz.sh 10`):** `fuzz_json_parser` (`6,689,309` iters), `fuzz_http_parser` (`2,342,393` iters), `fuzz_lexer_parser` (`1,893,160` iters) — **0 crash**.
- **Regresi Penuh Pasca-Hardening:** `./scripts/check_arch.sh` (**PASS 100%**), `./scripts/check_sec.sh` (**PASS 100%**), `./showcases/tests/run_all.sh` (**10/10 PASS**), dan seluruh **12 E2E test `libs/*`** **PASS 100%**.

---

### S. CR-2027.01-ALL Verification (`APP-IOT-01` & Strict 400-Line Modularity)
- **Compiler & Modularity Hardening:**
  - Memecah 4 file Rust pra-eksis yang melebihi 400 baris (`ctype.rs`/`ctype_emit.rs`, `cranelift_codegen.rs`/`cranelift_lower.rs`, `toolchain.rs`/`toolchain_exec.rs`, `cli_integration.rs`/`cli_runtime_tests.rs`), menegakkan `MAX_LINES=400` di `scripts/check_arch.sh`, dan memaksa fail di `scripts/check_sec.sh` bila ada file `.rs`/`.c`/`.arca` > 400 baris.
  - Memperbaiki inferensi tipe `HirExpr::Member` (`struct_field_types` & `.err`) di `arca-air` sehingga template literal `` `...${struct.str_field}...` `` dan `.err` selalu terketik dengan benar pada backend C dan Cranelift.
- **Library Enhancements (`arca-web`, `arca-mqtt`):**
  - `libs/arca-web`: Menambahkan `App.next_timeout(ms)` / `Server.next_request_timeout(ms)` berbasis `kqueue` timeout (`<= 387` baris `http_server.c`).
  - `libs/arca-mqtt`: Menambahkan `MqttClient.offline_with_lwt(...)`, `.is_connected()`, dan `.publish_bytes(...)` untuk publikasi payload biner CBOR (termasuk byte `0x00`) dan auto-reconnect deterministik.
- **`showcases/examples/arca-edge` (`0 extern fn`, `<= 400` baris/file) & E2E (`run_edge_e2e.sh`):**
  - Terintegrasi di `./showcases/tests/run_all.sh` (tahap **11 of 11 PASS**): skenario broker MQTT offline -> Modbus TCP polling + SQLite WAL buffering (`queued_count >= 2`) -> broker MQTT hidup + reconnect + flush payload RFC 8949 CBOR valid + `queued_count` turun ke `0` -> validasi `arca-validate` (`400` vs `200`) + verifikasi penulisan coil ke Modbus slave + mode JSON.
- **Verification & Benchmark Gates Final (`v0.2026.13`):**
  - `./scripts/check_arch.sh`: **PASS** (19 crate, `arca-air-eval` ASan+UBSan, `run_std.sh` 5/5, `0` file > 400 baris).
  - `./scripts/check_sec.sh`: **PASS** (SEC-01..SEC-05 live protocol PoC & modularity gate).
  - `./showcases/tests/run_all.sh`: **11/11 PASS 100%**.
  - `./arca/tests/fuzz/run_fuzz.sh 5`: **0 crash** (`fuzz_json_parser` 1.70M, `fuzz_http_parser` 854k, `fuzz_lexer_parser` 616k iters).
  - `./showcases/benchmarks/run_benchmarks.sh`: warm build **162 ms**, binary **80 KB**, HTTP `c=10` **90,754 RPS**, `c=50` **62,412 RPS** (`p99 = 1.68 ms`, `4.8 MB RSS`), Primes **5 ms**, SHA-256 **74 ms**, SQLite **40/27 ms** (`4.62 MB`), cold start **6.96 ms**.

---

### T. `CR-2027.03-RELEASE` Verification (`DX-01`, `DIST-01`, `DOCS-01`, `SYS-01`)
- **`DX-01` (`arca-lsp`, `editors/vscode-arca`, `editors/zed-arca`):**
  - `cargo test -p arca-lsp`: **3 passed; 0 failed** (`test_lsp_dot_completion_struct_and_enum`, `test_lsp_completion_and_semantic_hover`, `test_lsp_daemon_jsonrpc_full_roundtrip_and_cross_file_def`) plus ekstensi VS Code (`extension.ts` `53` baris + TextMate grammar) dan Zed (`extension.toml`, `highlights.scm`).
- **`DIST-01` (`libs/arca-web`, CI/CD & Installer):**
  - Portabilitas `web_poll.h` (`kqueue` macOS + `epoll` Linux) terkompilasi bersih via `zig cc -target x86_64-linux-gnu` & `aarch64-linux-gnu`; `.github/workflows/{ci,release}.yml` & `scripts/install.sh` (`sh scripts/install.sh --dry-run` + SHA-256 local tarball verification) PASS.
- **`DOCS-01` (`docs/design/`, `docs/site/index.html`):**
  - Dokumentasi ADR [`docs/design/`](../design/README.md) (`01`–`10`) dan landing page statis [`docs/site/index.html`](../site/index.html) tersinkronisasi dengan `docs/design/03-type-system.md` (Generics marked `Implemented`).
- **`SYS-01` (User-Defined Generics, Cross-OS `arca-desk`, Bare-Metal `arca-hal`):**
  - HIR Monomorphization modular (`arca/crates/arca-hir/src/mono/{mod,infer,rewrite}.rs` masing-masing `<= 226` baris): mendukung `struct Box<T>`, `extend Box<T>`, `struct Pair<A, B>`, `fn identity<T>`, nested `Box<Box<i64>>`, dan inferensi tipe argumen. Terverifikasi pada `arca/tests/corpus/28_generics.arca` (`language_test` + ASan+UBSan `oracle_corpus`) dan `showcases/tests/lang_features.arca`.
  - `libs/arca-desk`: `desk_linux.c`, `desk_win.c`, dan `desk_ipc.c` terkompilasi bersih `-Wall -Wextra` via `zig cc` untuk `x86_64-linux-gnu` & `x86_64-windows-gnu`; `./showcases/tests/notes_ipc_test.sh` PASS.
  - `libs/arca-hal/examples/esp32_rp2040_blink_sht31.arca` (`0 extern fn`, `--no-std`): lolos `arca build --no-std --emit-c` (0 `arca_runtime.h`/`malloc`/`free`), terkompilasi `zig cc -ffreestanding -O2` untuk `thumb-freestanding-eabi -mcpu=cortex_m0plus` (RP2040) & `riscv32-freestanding-none` (ESP32-C3) tanpa simbol `libc`/`malloc` (`nm -u`), serta PASS di `./libs/arca-hal/tests/run_hal_e2e.sh`.
- **Full Release Gate Verification:**
  - `./scripts/check_arch.sh` (**PASS** — `<= 400` lines/file, `0 extern fn`), `./scripts/check_sec.sh` (**PASS**), `./showcases/tests/run_all.sh` (**11/11 PASS**).
