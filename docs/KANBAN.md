# Arca Kanban Task Manager

> Tersinkronisasi dengan [`.forge/board_tasks.json`](../.forge/board_tasks.json).

---

## Done (Selesai & Terverifikasi)
- [x] **APP-IOT-01 (`CR-2027.01-ALL` — `v0.2027` Hardening, Modularity & `ArcaEdge` IoT Gateway):** Strict modularity `<= 400` lines/file di seluruh compiler/runtime/libs/showcases (`MAX_LINES=400` di `check_arch.sh` & hard-fail di `check_sec.sh`), perbaikan typed `FieldLoad` + `.err` pada template literal di `arca-air`, `arca-web` `App.next_timeout(ms)`, `arca-mqtt` `offline_with_lwt` + `publish_bytes`, showcase produksi [`showcases/examples/arca-edge`](../showcases/examples/arca-edge) (`0 extern fn`, `<= 400` lines/file), E2E [`run_edge_e2e.sh`](../showcases/tests/run_edge_e2e.sh) (11/11 `run_all.sh`), dan refresh benchmark (`162 ms` warm build, `80 KB` binary, `90.8k RPS` c=10, `6.96 ms` cold start) — `arca`, `arca-web`, `arca-mqtt`, `showcases`, `docs`, `project-arca`
- [x] **CR-2027.02-SEC-01 (`SEC-01` .. `SEC-06` — Offensive Security Audit, PoC & Hardening):** White-box + dynamic ASan/UBSan audit, exploit PoCs, root-cause fixes di compiler/runtime/libs/showcases (`arca_json`, `urldecode`, parser depth `256`, `--embed-dir` C escape, `-fstack-protector-strong`/`-fPIE`/`-D_FORTIFY_SOURCE=2`, `git --` & `arca.lock` SHA verify, HTTP `16KB`/CRLF/SSRF, `constant_time_eq`/`CRYPTO_memcmp` + JWT `alg`/`exp`, strict SQL ident, WebView `JSON.parse` IPC escape), 3 fuzzers & `./scripts/check_sec.sh` — `arca`, `arca-web`, `arca-crypto`, `arca-sqlite`, `arca-pg`, `arca-desk`, `showcases`, `docs`
- [x] **CR-2027.02-01 Batch B (`CR-05` .. `CR-09` — Ekosistem IoT & Embedded):** `std/bytes` (`ByteBuf`, BE/LE/f32/f64, `crc16_modbus`, `crc32`), `libs/arca-cbor` (RFC 8949, 12/12), `libs/arca-mqtt` (MQTT v3.1.1/v5.0 + TLS/LWT/QoS1/reconnect + broker E2E 11/11), `libs/arca-serial` (POSIX `termios` + Win32 `DCB` + PTY loopback E2E 5/5), `libs/arca-hw` (Linux `gpiochip` v2 / `i2c-dev` / `spidev` `ioctl` + `zig cc` ARM64/x86_64 check 4/4), `libs/arca-modbus` (TCP & RTU + slave E2E 5/5), dan `libs/arca-hal` (`--no-std` `interface` + SHT31/BME280 integer drivers, 0 `malloc`) — `arca`, `arca-cbor`, `arca-mqtt`, `arca-serial`, `arca-hw`, `arca-modbus`, `arca-hal`, `docs`
- [x] **CR-2027.02-01 Batch A (`STD-02`, `LIB-PG`, `LIB-REDIS`, `LIB-VAL`, `WEB-WS`):** Fondasi backend & core ecosystem — `std/regex` + `std/env.load_dotenv` + `std/time.{format_iso8601,parse_iso8601}` + `std/log.{info_json,warn_json,error_json}` (`5/5 run_std.sh`), `libs/arca-pg` (`dlopen libpq`, pool, tx, `$1,$2` `PgQueryBuilder`, `PgMigrator`, DSN parser), `libs/arca-redis` (RESP2 streaming vs `ArcaKV`, `15/15`), `libs/arca-validate` (`Schema` pure Arca, `6/6`), dan RFC 6455 WebSocket di `libs/arca-web` (`ctx.upgrade_ws`, `WsConn`) — `arca`, `arca-web`, `arca-pg`, `arca-redis`, `arca-validate`, `project-arca`
- [x] **CR-2027.03-01 (`DESK-01`, `BACK-02`, `APP-02` — Track 3 Ecosystem Completion):** Cross-platform `libs/arca-desk` (`desk_ipc.c`, `desk_linux.c` WebKitGTK, `desk_win.c` WebView2 COM, OS-conditional `[c_sources]` via `arca-modules`), Cranelift native backend (`--backend=cranelift`, 136–204 ms, 8/8 corpus parity), & `arca-native` dogfooding (`oris-vector-db` NEON cosine + `FrameArena` + SQLite persistence, `forge-ade-proto` 120-frame 60-FPS O(1) `FrameArena` reset + `Canvas2D` text/rect + `InputLoop`, `0 extern fn`) — `arca`, `arca-desk`, `arca-native`, `showcases`, `project-arca`
- [x] **CR-2027.02-01 & CR-2027.02-02 (Track 2 Performance Optimization):** `arca-web` multi-core `SO_REUSEPORT` (`119,073 RPS` @c50, `p99=0.81ms`, `4.73 MB RSS`, lazy `dlopen` TLS + lazy worker scale-up → `3.81ms` cold start), deterministic codegen + reachability pruning + cached compiler probe (`241ms` warm build, `79 KB` binary), `mem2reg` + DCE + `Instant` ns (`5ms` primes 200k, `74ms` SHA-256) — `arca`, `arca-web`, `showcases`, `project-arca`
- [x] **CR-2027.01-02 (Track 1 Hardening & Full Dogfooding):** Penegakan `let mut` (`E0213`), *exhaustiveness check* `match enum` (`E0214`), dogfooding `lumbung-s3`, `my-ai-router`, & `arca-kv`, serta verifikasi 100% blok `docs/LANGUAGE_GUIDE.md` via `arca check --json` — `arca`, `showcases`, `project-arca`
- [x] **CR-2027.01-01 (`SPEC-01`, `LANG-05`, `LANG-06`, `LANG-07`, `APP-REFACTOR`):** Language Ergonomics Upgrade & Spec Alignment — sinkronisasi `LANGUAGE_GUIDE.md` & `llms.txt` (`.` untuk enum/method, `let mut`, tanpa `;`, `T ! E`), `fn main() -> i32 ! string` / `void ! string`, compound assignment (`+=`, `-=`, `*=`, `/=`), match enum payload destructuring, backtick template literals `` `...${expr}...` ``, first-class function pointers `fn(A, B) -> R`, `arca-web` `get_fn`/`serve`/`dispatch_fn`, & adopsi di `http_api`, `kilat-js`, `compute_crypto`, `sqlite_io` — `arca`, `arca-web`, `showcases`, `project-arca`
- [x] **M4-BENCH:** Milestone 4 — Head-to-Head Benchmark Suite (`Bun` vs. `Go` vs. `Rust` vs. `Arca` di `showcases/benchmarks/` + `docs/BENCHMARK_REPORT.md`) — **REVISI 2026-12-06:** metodologi lama (build `-O0`, load per-koneksi, timer spawn-interpret) dikoreksi; `arca build` kini release `-O3` by default + flag `-O<level>`; suite baru: interleaved rounds + floor server kontemporer + timer fork/exec + median 3 — `arca`, `showcases`, `project-arca`
- [x] **M3-APPS:** Milestone 3 — Pure Arca (`0 extern fn`) Production App Ports (`lumbung-s3`, `my-ai-router`, `arca-kv` RESP server, `arca-notes`, `kilat-js`) + hard-fail `extern fn` audit in `scripts/check_arch.sh` — `arca`, `arca-web`, `arca-crypto`, `arca-desk`, `showcases`, `project-arca`
- [x] **M2-FRAMEWORKS:** Milestone 2 — Full-Feature Framework Ports (`libs/arca-web` radix-tree + middleware + SSE + `--embed-dir` + arena reset, `libs/arca-sqlite` `Transaction` + `Pool` + `QueryBuilder` + `Migrator`, `libs/arca-cli-kit` subcommands/flags/pos args/`--help` + OS `argv` & `i32` exit code) — `arca`, `arca-web`, `arca-sqlite`, `arca-cli-kit`, `project-arca`
- [x] **M1-MOD:** Strict Modularity `<= 400` lines across all core crates, C runtime, stdlib & `libs/*` + `scripts/check_arch.sh` — `arca`, `project-arca`
- [x] **M1-DIAG:** `arca check --json <file>` (`file`, `line`, `col`, `code`, `message`, `hint`) & `docs/llms.txt` AI cheatsheet — `arca`, `project-arca`
- [x] **M1-DX:** Auto-fetch `git`+`path` deps + cross-package `import`/`export` + comment-preserving `arca fmt` + `arca lsp` stdio JSON-RPC + TLS ring-buffer runtime/web/sqlite fixes — `arca`, `arca-web`, `arca-sqlite`, `showcases`
- [x] **APP-03:** Full-feature port **LumbungS3** (`feat/arca-port`) menggunakan `arca-web` + `arca-sqlite` + `arca-crypto` — `apps/LumbungS3`
- [x] **APP-04:** Full-feature port **MyAiRouter** (`feat/arca-port`) dengan OpenAI/Anthropic/Gemini/Ollama routing, SSE streaming, fallback, & SQLite WAL traces/usage — `apps/MyAiRouter`
- [x] **DOC-01:** Finalisasi dokumentasi lengkap di `docs/` & sinkronisasi `.forge/board_tasks.json` — `project-arca`
- [x] **PKG-01:** Git dependency fetcher otomatis (`~/.arca/pkg`), transitive `[c_sources]`, & `arca.lock` — `arca` (`08a15f5`)
- [x] **LANG-03:** Postfix `?` error propagation operator & `fail()` disambiguation — `arca` (`71cccd0`)
- [x] **AUDIT-01:** Audit `leaks` pada `mini-lumbung` setelah 1.000 concurrent requests (0 leaks) — `showcases` (`eb2fd9c`)
- [x] **APP-01:** Porting MVP `LumbungS3` (`arca-web` + `arca-sqlite` + `arca-crypto` via `arca.toml` Git deps) — `showcases`
- [x] **CORE-01:** Audit C codegen (`-fno-strict-aliasing -fwrapv`, `#line` directives) — `arca` (`db1593b`)
- [x] **CORE-02:** Deteksi `zig cc`, `arca.toml` (`[c_sources]`, `git` deps), ZeroVer `0.2026.12`, `~/.arca/cache` + auto-trim — `arca` (`200eaba`, `131ac1e`)
- [x] **LANG-01:** Error Union types (`T ! E`) end-to-end di parser, typechecker, dan C backend — `arca` (`c6e6653`)
- [x] **LANG-02:** Static & Dynamic Interface Dispatch (`interface`, `implements`, `dyn`, AIR monomorphization) — `arca` (`13b258d`)
- [x] **RT-01:** Per-Request Arena (`arca_arena_*` + TLS reset) & `std/http` Client + SSE streaming — `arca` (`8bc3c83`)
- [x] **LIB-01:** `libs/arca-web` modular (`kqueue`/`epoll` server, HTTP parser, client proxy, SSE) — `arca-web` (`828d613`)
- [x] **LIB-02:** `libs/arca-sqlite` dengan SQLite 3.54.0 amalgamation asli & verifikasi 10k rows — `arca-sqlite` (`6812d61`)
- [x] **LIB-03:** `libs/arca-crypto` dengan OpenSSL 3.5.2 (CSPRNG, SHA-256, AES-256-GCM, Ed25519, ML-DSA-65, ML-KEM-768) — `arca-crypto` (`c221628`)
- [x] **LIB-04:** `libs/arca-desk` Objective-C macOS (`NSWindow`, `WKWebView`, `WKScriptMessageHandler`) — `arca-desk` (`2ac6132`)
- [x] **LIB-05:** `libs/arca-native` (`FrameArena`, ARM NEON SIMD, 2D canvas, `kqueue` watcher, Cocoa `NSWindow`) — `arca-native` (`f91afb9`)
- [x] **TOOL-01:** `arca-fmt`, `arca-lsp` (`Content-Length` stdio + dot-completion), VSCode & Tree-sitter grammars — `arca` (`131ac1e`, `a88c663`, `58583ab`, `13b2839`)
- [x] **BACK-01:** `--emit-dts`, `--embed-dir`, `--backend=wasm` (WAT), `--no-std`, `c_import.rs` — `arca` (`673001e`)
- [x] **TEST-01:** Full `cargo test --workspace` (termasuk `arca-cli` & `arca-air-eval`) — `arca` (`4206ca3`)
- [x] **TEST-02:** `showcases` (examples, KAT PQC, 1,000-req stress test, `arca-notes` IPC round-trip) — `showcases` (`a37b3d1`)

---

## Todo (Sprint Berikutnya)
*(Semua item CR hingga `CR-2027.01-ALL` dan `CR-2027.02-SEC-01` telah selesai dan terverifikasi 100%.)*
