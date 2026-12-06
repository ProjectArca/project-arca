# Arca Language Roadmap & Engineering Plan (`v0.2026` – `v0.2027+`)

Dokumen ini menyatukan status milestone yang sudah selesai, capaian arsitektur saat ini (`v0.2026.13`), dan rencana pengembangan (*roadmap & implementation plan*) ke depan, terhubung langsung dengan keputusan desain di [`design/`](../design/README.md) serta Change Request di [`change_requests/`](./change_requests/README.md).

---

## 1. Milestone Terverifikasi (`Implemented`)

| Fase / Rilis | Fokus Utama | Hasil & Bukti Terukur |
| :--- | :--- | :--- |
| **Fase 1 (`v0.2026.12`)** | Core compiler, `T ! E`, `interface`, Arena, CLI `zig cc` | 19 Rust crates, ASan+UBSan oracle `arca-air-eval`, `--no-std`, `--backend=wasm` |
| **Fase 2–3 (`M1`–`M3`)** | DX, Framework (`arca-web`, `arca-sqlite`, `arca-crypto`, `arca-desk`, `arca-native`) & App Ports | `arca fmt`, `arca lsp`, `lumbung-s3`, `my-ai-router`, `arca-kv`, `arca-notes`, `kilat-js` (`0 extern fn`) |
| **Track 1 (`v0.2027.01`)** | Language Hardening (`let mut` `E0213`, exhaustive `match` `E0214`, `fn` pointers, template `` `...` ``) | `docs/LANGUAGE_GUIDE.md` 100% terverifikasi `arca check --json` |
| **Track 2 (`v0.2027.02`)** | Multi-core `SO_REUSEPORT`, `objs/`/`bins/` cache, `mem2reg` + deterministic C | Warm build `162 ms`, Binary `80 KB`, HTTP `90.8k RPS @c10`, Primes `5 ms` |
| **Track 3 & Batch A (`v0.2026.13`)** | Cross-OS `arca-desk`, Cranelift `--backend=cranelift`, `arca-native` apps, `arca-pg`, `arca-redis`, `arca-validate`, WS | 11 showcase E2E, `oris-vector-db`, `forge-ade-proto`, WebSocket RFC 6455 |
| **Batch B & `CR-2027.01-ALL` F3** | IoT Stack (`std/bytes`, `arca-cbor`, `arca-mqtt`, `arca-serial`, `arca-hw`, `arca-modbus`, `arca-hal`, `ArcaEdge`) | `run_edge_e2e.sh` (Modbus -> SQLite WAL offline -> MQTT CBOR flush) |
| **Security Audit (`SEC-01`..`06`)** | 14 perbaikan CVE/CWE, binary hardening default, 3 fuzzers, `check_sec.sh` & strict `<= 400` lines/file | 0 crash jutaan iterasi fuzz; `./scripts/check_arch.sh` & `./scripts/check_sec.sh` PASS |
| **Public Release (`CR-2027.03-RELEASE`)** | `arca-lsp` + VS Code/Zed, Linux `epoll`, CI/Release workflows + `install.sh`, `docs/design/` + `docs/site/`, Generics (`mono`), Desk/HAL MCU | `3/3` LSP tests, `28_generics.arca` oracle PASS, ARM Cortex-M0+ & RISC-V `--no-std` PASS, `11/11` `run_all.sh` PASS |

---

## 2. Roadmap Horizon Berikutnya (`v0.2027+`)

### Horizon A — Compiler & Language Completeness (`In Progress` -> `Planned / RFC`)
1. **Cranelift Full Parity & Fast Dev Engine ([`08-compiler-pipeline.md`](../design/08-compiler-pipeline.md)):**
   - Memperluas `cranelift_lower.rs` agar mendukung Error Union `ArcaEU_*`, payload enum, `defer`, dan paket FFI `[c_sources]`, sehingga `arca run` dapat mengeksekusi proyek penuh tanpa compiler C dalam `< 150 ms`.
2. **User-Defined Parametric Generics ([`03-type-system.md`](../design/03-type-system.md)):**
   - **Implemented (`v0.2027.01`):** Monomorfisasi eksplisit & inferred `fn<T>`, `struct Box<T>`, `extend Box<T>`, dan `Pair<A, B>` pada level HIR (`arca/crates/arca-hir/src/mono/`). Berikutnya: perluasan koleksi generik murni Arca (`Vec<T>`, `Map<K, V>`) melengkapi `std/collections`.
3. **Diagnostic & LSP Polish:**
   - Code actions otomatis pada `arca-lsp` (mis. auto-import simbol `std/*` dan quick-fix tambah `mut` pada `E0213`).

### Horizon B — Concurrency, Runtime & Package Ecosystem (`Planned / RFC`)
1. **Work-Stealing N:M Task Runtime ([`09-concurrency-and-io.md`](../design/09-concurrency-and-io.md)):**
   - Mematangkan runtime `std/async` / task scheduler terintegrasi dengan `kqueue`/`epoll` timer untuk workload non-HTTP yang membutuhkan ribuan coroutine ringan di atas `spawn`.
2. **Linux/Windows CI & Release Matrix:**
   - Memperluas eksekusi `run_all.sh` dan `run_hw_e2e.sh` pada runner Linux `aarch64`/`x86_64` native selain cross-compile `zig cc`.
3. **Package Registry & Signed Releases (`arca-pkg`):**
   - Mendukung checksum arsip tarbal/release dan signing metadata di samping Git tag pinning (`arca.lock`) di [`07-modules-and-packages.md`](../design/07-modules-and-packages.md).

### Horizon C — Embedded & Production Workload Targets
1. **Direct MCU Target Profiles (`--no-std` + Cortex-M / RISC-V):**
   - Menambahkan profil linker script & contoh firmware `libs/arca-hal` langsung ke target `thumbv7em-none-eabihf` dan `riscv32imac-none-elf` lewat `zig cc`.
2. **Lanjutan Optimasi SQLite Batch & C Backend:**
   - Menurunkan jarak 50k insert SQLite (`40 ms` vs `25 ms` Rust) lewat *statement caching* & *inline C call pruning*.

---

## 3. Aturan Eksekusi Plan untuk Kontributor & AI Agent

Setiap item roadmap baru **wajib** mengikuti alur:
1. Tulis atau perbarui RFC di [`design/`](../design/README.md) dan pastikan tidak melanggar *invariants* (`01`–`10`).
2. Buat Change Request konkret di `docs/change_requests/` lalu catat ke [`kanban.md`](./kanban.md) & `.forge/board_tasks.json`.
3. Implementasikan dengan **`0` stubs/mocks**, **`<= 400` baris/file**, dan **`0 extern fn` di kode aplikasi/test**.
4. Validasi wajib sebelum merge:
   - `./scripts/check_arch.sh`
   - `./scripts/check_sec.sh`
   - `./showcases/tests/run_all.sh`
   - `./showcases/benchmarks/run_benchmarks.sh` (bila menyentuh runtime/codegen/hot path).
