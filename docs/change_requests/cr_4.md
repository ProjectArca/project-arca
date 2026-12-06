# Change Request (CR-2026.12-04) — Core Architecture Refactor, Modularization & Working Guide

## Latar Belakang Masalah
Seiring cepatnya pertumbuhan fitur di `arca/` (19 crate + C runtime), beberapa file inti (seperti `arca-backend/src/lib.rs`, `arca-cli/src/main.rs`, `arca-parser/src/parser.rs`, dan `arca-lsp/src/lib.rs`) berisiko membengkak menjadi *god-files* (> 500–1.000 baris). File yang terlalu panjang menyulitkan audit, memperlambat *compile time* Rust, dan membuat AI agent rentan memicu regresi saat mengedit satu fitur.

CR ini menetapkan **batas ukuran file yang ketat**, **struktur modul bersih**, serta **Working Guide** resmi agar setiap kontribusi (manusia maupun AI agent) konsisten dan terukur.

---

## Aturan Wajib
1. **Strict Line Limit:** Tidak boleh ada file source (`.rs`, `.c`, `.arca`) di core maupun libs yang melebihi **400 baris** (target ideal: **150–300 baris**). Pengecualian hanya untuk file vendor pihak ketiga (misal `vendor/sqlite3.c`) atau file test corpus.
2. **Pure Refactor First:** Refactor struktur modul tidak boleh mengubah perilaku eksternal.
3. **No Regression:** `cargo test --workspace`, `cargo test -p arca-air-eval`, dan `./showcases/tests/run_all.sh` wajib PASS 100% setelah setiap tahap pemecahan file.

---

## Daftar Change Request (Kerjakan Berurutan)

### CR-01 (`ARCH-01`): Audit & Pecah God-Files di Core Compiler (`arca/crates/`)
Jalankan audit jumlah baris pada seluruh `crates/**/*.rs` dan `library/**/*.{c,arca}`, lalu pecah file yang > 400 baris ke struktur modul yang jelas:

1. **`crates/arca-backend/src/`:**
   - `lib.rs` (entry point & orchestrator tipis)
   - `c_codegen/` → `mod.rs`, `types.rs` (struct/enum/ErrorUnion/ArcaDynFatPtr), `expr.rs`, `stmt.rs`, `emit_runtime.rs` (`#line`, headers)
   - `wasm/` → `mod.rs`, `wat_emit.rs`
   - `dts.rs` (`--emit-dts` TypeScript generator)
   - `embed.rs` (`--embed-dir` static asset bundler)
2. **`crates/arca-cli/src/`:**
   - `main.rs` (parsing argumen CLI & dispatch saja, < 150 baris)
   - `cmd/` → `build.rs`, `run.rs`, `check.rs`, `test.rs`, `init.rs`, `fmt.rs`, `lsp.rs`
   - `toolchain.rs` (deteksi `zig cc`/GCC/Clang, flags anti-UB)
   - `cache.rs` (`~/.arca/cache`, content-addressed hash, auto-trim 14 hari)
3. **`crates/arca-parser/src/`:**
   - `parser.rs` (core cursor & error recovery)
   - `expr.rs` (ekspresi, precedence, postfix `?`)
   - `stmt.rs` (statement, control flow, `try`/`catch`, `defer`)
   - `decl.rs` (`fn`, `struct`, `enum`, `interface`, `implements`, `extend`, `import`/`export`)
   - `types.rs` (parsing tipe, `T ! E`, `dyn Interface`)
4. **`crates/arca-lsp/src/`:**
   - `lib.rs` / `server.rs` (JSON-RPC stdio framing)
   - `handlers/` → `diagnostics.rs`, `hover.rs`, `definition.rs`, `completion.rs`
5. **Crate lainnya (`arca-typechecker`, `arca-air`, `arca-modules`, `arca-ffi`):**
   - Pastikan setiap file > 400 baris dipecah berdasarkan tanggung jawab tunggal (*Single Responsibility Principle*).

### CR-02 (`ARCH-02`): Standarisasi Struktur `library/` & `libs/`
- Pastikan `library/std/` dan `libs/*/` mengikuti pola konsisten:
  - `csrc/` → hanya implementasi C/Obj-C/SIMD + shim tipis (maks 300–400 baris per file).
  - `src/` → wrapper Arca yang ergonomis (typed structs, `extend` methods, `export` publik).
  - `tests/` → minimal 1 integration/E2E test per library.
- Pastikan tidak ada sirkular dependency antar crate di `arca/Cargo.toml` (alur satu arah: `lexer → parser → ast → hir → typechecker → borrowchecker → air → backend`).

### CR-03 (`DOC-02`): Buat `docs/ARCHITECTURE.md` & `docs/WORKING_GUIDE.md`
Buat dua dokumen resmi di `docs/` (dan tautkan dari `docs/README.md`):

1. **`docs/ARCHITECTURE.md`:**
   - Diagram pipeline kompilasi end-to-end (`Source .arca` → `Lexer` → `Parser` → `HIR` → `Typechecker/Borrowchecker` → `AIR (SSA)` → `C / WASM Backend` → `zig cc` → `Native Binary`).
   - Peta 19 crate beserta tanggung jawab masing-masing dan aturan dependensi (crate mana boleh/tidak boleh mengimpor crate lain).
   - Penjelasan arsitektur memory model (Per-Request Arena, Per-Frame Arena) dan Zero-Cost C FFI (`[c_sources]`).
2. **`docs/WORKING_GUIDE.md` (Panduan Kerja Manusia & AI Agent):**
   - **File Size Budget:** Maksimal 400 baris/file (target 150–300 baris). Wajib pecah ke sub-modul sebelum melewati batas.
   - **Boundary Rules:**
     - `extern fn` **hanya** boleh ada di `library/std/*` dan `libs/*`, dilarang di kode aplikasi.
     - Kode C wajib dikompilasi dengan `-fno-strict-aliasing -fwrapv`.
   - **Naming & Style Conventions:** Rust (`cargo fmt`, `clippy`), C (prefix `arca_<mod>_*`), Arca (`arca fmt`).
   - **Definition of Done (DoD) Checklist:**
     1. Tidak ada file baru/teredit yang > 400 baris (kecuali vendor/corpus).
     2. Tidak ada stub/mock return.
     3. `cargo test --workspace` & `cargo test -p arca-air-eval` PASS.
     4. `./showcases/tests/run_all.sh` PASS.
     5. `docs/KANBAN.md` & `docs/REPORT.md` ter-update.

### CR-04 (`TOOL-02`): Tambahkan Skrip Guard Otomatis (`scripts/check_arch.sh`)
Buat skrip ringan `scripts/check_arch.sh` yang bisa dijalankan sebelum commit:
- Mengecek apakah ada file `.rs`, `.c`, atau `.arca` di `arca/crates/` dan `libs/*/src/` yang melebihi **400 baris** (print daftar pelanggar jika ada).
- Mengecek tidak ada `extern fn` di `showcases/examples/*/src/*.arca`.
- Menjalankan `cargo test --workspace`.

---

## Kriteria Verifikasi & Laporan Akhir
Laporkan hasil dengan output asli dari perintah berikut:
1. Output `scripts/check_arch.sh` → **0 file > 400 baris** di core compiler & libs.
2. Output `cargo test --workspace` & `cargo test -p arca-air-eval` → **PASS 100%**.
3. Output `./showcases/tests/run_all.sh` → **PASS 100%**.
4. Daftar file baru (`docs/ARCHITECTURE.md`, `docs/WORKING_GUIDE.md`, `scripts/check_arch.sh`) serta commit hash terbaru.