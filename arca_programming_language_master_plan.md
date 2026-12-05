# Arca Programming Language — Master Plan & AI Agent Handoff

> **Target Pembaca:** AI Coding Agent & Core Maintainer (`ProjectArca/arca`, `Haslab-dev`)  
> **Tujuan Dokumen:** Menjadi *single source of truth* untuk arsitektur *compiler*, desain bahasa, *build system*, *roadmap* pengembangan, dan ekosistem *library/framework* Arca.

---

## 1. Visi, Positioning & Prinsip Inti

**Arca** adalah bahasa pemrograman *systems-to-web* yang mengejar **performa native tanpa Garbage Collector ala Rust**, **kontrol eksplisit dan Zero-Cost C FFI ala Zig**, namun tetap memiliki **ergonomi dan kecepatan pengembangan ala TypeScript dan Go**.

### Prinsip Desain Non-Negotiable (Agent Directives)
Saat menulis atau merefaktor kode di repositori Arca, patuhi aturan berikut:
1. **No GC Pause:** Jangan pernah memperkenalkan *tracing Garbage Collector*. Manajemen memori mengandalkan **Per-Request / Per-Frame Arena**, *explicit allocators*, dan *lightweight ownership/borrow checking*.
2. **Hemat Storage (Anti-Cargo Bloat):** Semua artefak *build* dan *dependency* harus mengarah ke **Global Content-Addressed Cache** (`~/.arca/cache`), bukan duplikasi folder `target/` bergiga-giga per proyek.
3. **Zero-Cost C FFI:** Memori *layout* harus kompatibel dengan C ABI. Pemanggilan fungsi C harus tanpa *overhead* *stack-switching* (seperti `cgo` di Go).
4. **Progressive Disclosure:** Di level Web API & aplikasi, *developer* tidak boleh dipaksa menulis *lifetime annotations* rumit (`'a`). Kontrol *low-level* (`@packed`, *raw pointer*, *custom allocator*) bersifat *opt-in*.
5. **Dogfooding-Driven Development:** Setiap fitur bahasa dan *standard library* harus divalidasi langsung dengan mem-porting proyek nyata dari ekosistem Haslab (`MyAiRouter`, `LumbungS3`, `TiraData`, `ForgeADE`, `oris-vector-db`).

---

## 2. Skema Versioning

Arca tidak mengejar mitos "v1.0 stabil". Gunakan kombinasi **ZeroVer + CalVer**:
* **Format Compiler & Stdlib:** `0.YYYY.MM` (contoh: `0.2026.12`, patch: `0.2026.12.1`).
* **Breaking Changes Sintaks:** Ditangani lewat `edition = "YYYY"` di `arca.toml` agar proyek lama tetap bisa di-*compile* tanpa paksaan migrasi instan.
* **Ecosystem Libraries:** Mengikuti *Git tag* yang selaras dengan versi *compiler* (contoh: `tag = "0.2026.12"`).

---

## 3. Arsitektur Compiler & Bahasa

### 3.1 Pipeline Kompilasi
```text
Source (.arca)
  -> arca-lexer
  -> arca-parser (Wajib mendukung Error Recovery untuk LSP)
  -> AST
  -> arca-hir (Type Checking, Name Resolution, Lightweight Borrow/Escape Analysis)
  -> arca-air (Stable SSA Intermediate Representation)
  -> Backends:
      1. C Backend (Aktif / Utama -> dikompilasi via `zig cc` / GCC / Clang)
      2. Cranelift Backend (Fase 4 -> Dev build super cepat < 1 detik)
      3. WebAssembly / WASM Backend (Fase 4 -> Web Frontend & Blockchain)
```

### 3.2 Aturan Keamanan C Backend (Anti-UB)
Karena C hanya berfungsi sebagai *portable assembly*, *C codegen* wajib menghindari *Undefined Behavior* (UB) dari optimasi agresif GCC/Clang:
* Selalu kompilasi hasil C dengan flag aman: `-fno-strict-aliasing -fwrapv`.
* Tanamkan direktif `#line <baris> "<file.arca>"` pada kode C hasil *generate* agar *stack trace* dan *debugger* (GDB/LLDB) tetap menunjuk ke file `.arca`.
* Gunakan **`zig cc`** sebagai *default C compiler backend* yang direkomendasikan agar *cross-compilation* (Linux, macOS, Windows, ARM64, x86_64) berjalan tanpa drama instalasi MSVC/GCC.

### 3.3 Model Memori & Concurrency
* **Per-Request Arena (Web API):** Setiap *HTTP request* otomatis mendapat satu *Arena*. Semua alokasi temporer (*JSON, string, body*) dibebaskan sekaligus dalam $O(1)$ saat *response* selesai.
* **Per-Frame Arena (GUI/Game):** Untuk *render loop* 60–120 FPS (seperti `ForgeADE`), alokasi *layout* & *draw calls* di-`reset()` setiap akhir *frame* tanpa *stutter*.
* **Blocking C FFI Safety:** Jika *work-stealing scheduler* aktif, panggilan C FFI yang bersifat *blocking* (seperti I/O disk atau *query* SQLite berat) harus dilempar ke *blocking thread pool* (`spawn_blocking`) agar tidak menyandera *OS worker thread*.

### 3.4 Desain Interface (Static Default, Dynamic Opt-in)
* **Sintaks:** Bersih seperti TypeScript/Go (`interface Signer { ... }`, `struct MlDsa65 implements Signer { ... }`).
* **Static Dispatch (Default):** `fn handle(s: Signer)` di-*monomorphize* di `arca-air` menjadi fungsi C spesifik per tipe (*zero-cost*, bisa di-*inline* GCC/Clang).
* **Dynamic Dispatch (Opt-in):** `fn handle_all(list: []dyn Signer)` di-*compile* menjadi *fat pointer* di C (`struct { void* data; SignerVTable* vtable; }`).

---

## 4. Sistem Package Manager & Build Cache (`arca.toml`)

### 4.1 Global Content-Addressed Cache
* Lokasi default: `~/.arca/cache` (artefak kompilasi) dan `~/.arca/pkg` (kode sumber *dependency*).
* Semua *package* disimpan berdasarkan *hash* konten dan di-*link* ke proyek (konsep `pnpm`/Zig).
* **Auto-Trimming:** `arca build` secara berkala membersihkan artefak *cache* yang tidak tersentuh > 14 hari atau melebihi batas kuota (default 2 GB).
* **Light Debug Info:** Mode *dev* hanya menyimpan *line tables* tipis agar ukuran *binary* dan *cache* tetap kecil.

### 4.2 Spesifikasi `arca.toml` (Termasuk Native C-Package)
Tidak perlu membangun *central registry* di tahap awal. Gunakan Git URL + Tag/Commit Hash + dukungan *bundling* kode C langsung:

```toml
[package]
name = "my-ai-router"
version = "0.2026.12"
arca = "0.2026.12"
edition = "2026"

[dependencies]
arca-web = { git = "https://github.com/Haslab-dev/arca-web", tag = "0.2026.12" }
arca-crypto = { git = "https://github.com/Haslab-dev/arca-crypto", tag = "0.2026.12" }
arca-sqlite = { git = "https://github.com/Haslab-dev/arca-sqlite", tag = "0.2026.12" }

# Opsional: untuk package yang membungkus library C secara langsung
[c_sources]
files = ["vendor/sqlite3.c"]
include_dirs = ["vendor/include"]
flags = ["-DSQLITE_THREADSAFE=1", "-O2"]
```

---

## 5. Arsitektur Standard Library (3 Lapisan)

| Lapisan | Modul Utama | Target Domain |
| :--- | :--- | :--- |
| **`core`** (`no_std`) | Primitif, `Option`/`Result`/Error Unions, *slices*, *iterators*, `Allocator` interface, matematika dasar. | Bare-metal, OS, *Smart Contracts* (WASM), *Embedded*. |
| **`std`** | `io`, `fs`, `net` (TCP/UDP), `sync` (*channels*, *mutex*), `time`, `env`, `os`, `sql` (Driver/Row interface). | CLI, Desktop, *System Tools*. |
| **`std/web` & `std/crypto`** | `http` (Server/Client + `Handler` interface), `json` (*comptime*), `url`, `crypto` (PQC-first), `log`. | Web API, *Microservices*, Aplikasi Modern. |

---

## 6. Roadmap Pengembangan Bertahap

### Fase 1 (`0.2026.12` – `0.2027.02`): Core Compiler & Dogfooding `MyAiRouter`
* **Compiler:** Tuntaskan *error union types*, *Per-Request Arena*, *static interface dispatch*, dan flag anti-UB di *C codegen*.
* **CLI:** Implementasi `arca run`, `arca build`, `arca test`, `arca.toml` parser, dan integrasi `zig cc`.
* **Stdlib:** Selesaikan `std/http` (server + client + SSE streaming) dan `std/json` dasar.
* **Milestone Validasi:** Porting **`MyAiRouter`** dari Go ke Arca menggunakan `arca-web` dan `arca-crypto` (TLS).

### Fase 2 (`0.2027.03` – `0.2027.05`): DX, LSP, & Heavy I/O (`LumbungS3`, `TiraData`)
* **Tooling:** Rilis `crates/arca-lsp` (`tower-lsp`: *diagnostics*, *hover*, *go-to-definition*), `arca fmt`, ekstensi VSCode (`arca.tmLanguage.json`), dan `tree-sitter-arca`.
* **Build System:** Aktifkan *Global Content-Addressed Cache* (`~/.arca/cache`) dan dukungan `[c_sources]` di `arca.toml`.
* **Milestone Validasi:** Porting **`LumbungS3`** dan **`TiraData`** menggunakan `arca-sqlite` (WAL mode) dan *chunked file streaming*.

### Fase 3 (`0.2027.06` – `0.2027.09`): Desktop Cross-Platform & Native GUI (`ForgeADE`)
* **Compiler:** Implementasi `comptime` *struct introspection* (untuk *typed IPC* & *ORM mapping*) dan *Per-Frame Arena*.
* **Web + Desktop:** Rilis fitur `embed_dir("dist")` untuk membundel hasil `vite build` dan *auto-generator* `api.d.ts`.
* **Milestone Validasi:** Rilis **`arca-desk`** (ala Tauri/Wails) dan mulai eksperimen porting **`ForgeADE` native** serta **`oris-vector-db`** menggunakan **`arca-native`**.

### Fase 4 (`0.2027.10` – `0.2027.12+`): Multi-Backend (WASM, Cranelift) & `no_std`
* **Runtime Decoupling:** Mode `no_std` penuh (*scheduler* & *default allocator* dibuat *opt-in*).
* **New Backends dari AIR:**
  * **WASM Backend:** Untuk *Web Frontend compute modules* dan *Blockchain smart contracts*.
  * **Cranelift Backend:** Untuk *instant dev build* (< 1 detik).
* **Auto C-Import:** Integrasi `libclang` untuk membaca header `.h` secara otomatis (ala `@cImport` Zig).

---

## 7. Master Plan Library & Framework Ekosistem

Semua *library* di bawah ini dirancang tipis di sisi Arca dan memanfaatkan *library* C yang sudah diaudit lewat **Zero-Cost C FFI**.

### 7.1 `arca-web` (Web API & Full-Stack Framework)
* **Tujuan:** Pengganti Bun/Hono dan Go `net/http` untuk *backend* dan *web app* (dipasangkan dengan **Vite** di *frontend*).
* **Fitur MVP:**
  * Radix-tree Router + *Middleware* standar (`CORS`, `Logger`, `Auth`, `RateLimit`) berbasis `std/http` `interface Handler`.
  * *First-class* **SSE (Server-Sent Events)** & *Chunked Streaming* untuk *LLM Gateway*.
  * `embed_dir("dist")`: Menanamkan aset statis hasil `vite build` langsung ke dalam *single binary* Arca.
  * *Auto-Generate* `api.d.ts`: Menghasilkan definisi tipe TypeScript otomatis dari `struct` Arca untuk *end-to-end type safety* dengan Vite.
* **Target Proyek:** `MyAiRouter`, `LumbungS3`, Web Apps Haslab.

### 7.2 `arca-crypto` (PQC-First Security Library)
* **Tujuan:** Kriptografi modern yang siap menghadapi ancaman kuantum (*Post-Quantum Cryptography*). **RSA tidak dijadikan default.**
* **Engine C FFI:** Membungkus **AWS-LC** atau **BoringSSL** (jangan pernah menulis primitif kriptografi dari nol untuk menghindari *side-channel attack*).
* **Fitur MVP:**
  * **TLS 1.3 Hybrid PQC:** Key Exchange **X25519 + ML-KEM-768** (FIPS 203).
  * **Digital Signatures:** **Ed25519** & **ML-DSA** (FIPS 204).
  * **AEAD & Hashing:** **AES-256-GCM**, **ChaCha20-Poly1305**, **BLAKE3**, **Argon2id**.
  * **CSPRNG:** Wrapper langsung ke OS (`getrandom` / `BCryptGenRandom`).
* **Target Proyek:** Semua layanan jaringan, *gateway*, dan autentikasi.

### 7.3 `arca-sqlite` (Embedded Database Library)
* **Tujuan:** Database lokal berkecepatan tinggi tanpa *overhead* ORM berat.
* **Engine C FFI:** Membundel `sqlite3.c` (amalgamation) langsung lewat `[c_sources]` di `arca.toml`.
* **Fitur MVP:**
  * Default *production-ready*: `PRAGMA journal_mode=WAL;`, `PRAGMA synchronous=NORMAL;`, *connection pooling*.
  * *Prepared statements* aman dari SQL Injection.
  * *Typed row mapping* ke `struct` Arca menggunakan `comptime` (tanpa *runtime reflection*).
* **Target Proyek:** `LumbungS3` (metadata), `TiraData` (storage/logs).

### 7.4 `arca-desk` (Cross-Platform Desktop Framework ala Tauri/Wails)
* **Tujuan:** Aplikasi desktop ringan (3–10 MB) dengan UI berbasis **Vite** (HTML/CSS/TS).
* **Engine C FFI:** Membungkus *OS WebView* (WebView2 di Windows, WKWebView di macOS, WebKitGTK di Linux) via `webview/webview` atau API native langsung.
* **Fitur MVP:**
  * Manajemen *window* (ukuran, *title*, *frameless*, *system tray*).
  * **Typed IPC Bridge:** Pemanggilan fungsi Arca dari JS/TS dengan *auto-generated types*.
  * *Dev mode* (terhubung ke Vite HMR) & *Release mode* (memakai `embed_dir`).
* **Target Proyek:** Aplikasi desktop *utility* & *client* GUI Haslab.

### 7.5 `arca-native` (Native GUI & High-Performance Compute)
* **Tujuan:** Aplikasi desktop *native* murni (60–120 FPS) dan pemrosesan data/vektor berat.
* **Engine C FFI:** *Binding* langsung ke *windowing/graphics* (SDL3 / Skia / Win32 / Cocoa / Wayland).
* **Fitur MVP:**
  * **Per-Frame Arena Allocator** bawaan untuk *render loop* bebas *stutter*.
  * Abstraksi *event loop*, *input handling*, dan *OS file watcher*.
  * Utilitas SIMD dan kontrol *memory layout* (`@packed`, *alignment*).
* **Target Proyek:** `ForgeADE` native, `oris-vector-db`, `CortexIndex`.

---

## 8. Rencana Tooling & Editor Support

1. **`crates/arca-lsp`:**
   * Dibangun dengan `tower-lsp` di Rust *workspace* yang sama.
   * Memakai ulang `arca-lexer`, `arca-parser` (dengan *error recovery*), `arca-hir`, dan `arca-diagnostics`.
   * Urutan implementasi: `Diagnostics` -> `Hover` -> `Go-to-Definition` -> `Auto-Completion`.
2. **Syntax Highlighting:**
   * `arca.tmLanguage.json` (TextMate Grammar) -> wajib untuk **VSCode** dan **GitHub**.
   * `tree-sitter-arca` -> wajib untuk **Neovim**, **Zed**, **Helix**, dan **ForgeADE**.
3. **VSCode Extension:**
   * Ekstensi tipis TypeScript (`vscode-languageclient`) yang hanya mendaftarkan `tmLanguage` dan menjalankan *binary* `arca-lsp` lewat `stdio`.
4. **Formatter (`arca fmt`):**
   * *Opinionated formatter* bawaan sejak Fase 2 agar gaya kode konsisten.

---

## 9. Immediate Action Checklist (Sprint Awal untuk AI Agent)

Jika kamu adalah AI Agent yang baru menerima *handoff* ini, fokuskan eksekusi awal pada **Fase 1 (`0.2026.12`)** secara berurutan:

- [ ] **Audit C Codegen:** Pastikan semua kompilasi C menyertakan `-fno-strict-aliasing -fwrapv` dan mulai emit direktif `#line`.
- [ ] **Error Unions:** Selesaikan dukungan *error union types* (`T ! E`) di `arca-hir`, `arca-air`, dan *C Backend*.
- [ ] **Static Interface Dispatch:** Implementasikan *monomorphization* dasar untuk `interface` di `arca-air`.
- [ ] **Per-Request Arena:** Buat modul `ArenaAllocator` di `core` dan integrasikan ke *lifecycle* `http_server` di `std/http`.
- [ ] **CLI & `zig cc`:** Tambahkan deteksi/opsi `zig cc` pada perintah `arca build` dan `arca run`, serta parser awal untuk `arca.toml`.
- [ ] **HTTP Client & SSE:** Lengkapi `std/http` dengan *HTTP Client* dan dukungan *Server-Sent Events (SSE) streaming*.
- [ ] **Vertical Slice Test:** Bangun *prototype* **`MyAiRouter`** di Arca (menerima request HTTP, meneruskan ke *upstream LLM API*, dan mengembalikan *SSE stream* tanpa *memory leak*).