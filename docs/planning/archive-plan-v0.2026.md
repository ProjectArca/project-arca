# [Archived] Arca Master Development Plan (`v0.2026.12`)

> **Catatan Arsip:** Seluruh target Fase 1–5 di dokumen ini (Cranelift fast dev backend, Linux/Windows `arca-desk`, `arca pkg` Git fetcher, dan dogfooding `LumbungS3`/`ForgeADE`) sudah **selesai dan terverifikasi**. Lihat [`roadmap.md`](./roadmap.md) untuk roadmap dan rencana aktif `v0.2027+`.

## 1. Visi & Prinsip Inti
**Arca** adalah bahasa pemrograman *systems-to-web* dengan performa native tanpa Garbage Collector, Zero-Cost C FFI, serta ergonomi ala TypeScript dan Go.
- **No GC Pause:** Per-Request Arena, Per-Frame Arena, dan lightweight borrow/escape check.
- **Anti-Cargo Bloat:** Global Content-Addressed Cache di `~/.arca/cache` dengan auto-trimming 14 hari.
- **Zero-Cost C FFI:** Kompatibel langsung dengan C ABI (`extern fn`, `[c_sources]`).
- **Dogfooding-Driven:** Divalidasi langsung oleh proyek nyata (`MyAiRouter`, `LumbungS3`, `TiraData`, `ForgeADE`, `oris-vector-db`).

---

## 2. Roadmap Fase 1 – Fase 4 (Selesai)
- **Fase 1 (`0.2026.12`) — Core Compiler & Runtime:**
  - C backend anti-UB (`-fno-strict-aliasing -fwrapv`) + `#line` directives.
  - CLI `zig cc`, parser `arca.toml` (`git` deps & `[c_sources]`), `~/.arca/cache`.
  - Error Unions (`T ! E`), `interface` / `implements` / `dyn`, Per-Request Arena, `std/http` Client & SSE.
- **Fase 2 — DX, Tooling & Ekosistem:**
  - `arca-fmt`, `arca-lsp` (`Content-Length` stdio, diagnostics, hover, go-to-definition, dot-completion), VSCode TextMate & Tree-sitter grammars.
  - 5 library ekosistem: `arca-web`, `arca-sqlite`, `arca-crypto`, `arca-desk`, `arca-native`.
- **Fase 3 — Desktop & Full-Stack:**
  - `embed_dir("dist")`, `api.d.ts` auto-codegen (`--emit-dts`), `arca-desk` (`WKWebView` macOS), `arca-notes`.
- **Fase 4 — Multi-Backend & `no_std`:**
  - `--backend=wasm` (WAT), `--no-std` (`-ffreestanding`), Auto C-Import (`c_import.rs`).

---

## 3. Rencana Sprint Berikutnya (Fase 5 — Production Dogfooding)
1. **Cranelift Fast Dev Backend:** Kompilasi dev `< 1 detik` langsung dari AIR tanpa melewati C compiler.
2. **Linux & Windows Support untuk `arca-desk`:** Implementasi `desk_linux.c` (GTK4 + WebKitGTK) dan `desk_win.c` (Win32 + WebView2).
3. **`arca pkg` Git Fetcher:** Otomatisasi `git clone --depth 1 --branch <tag>` ke `~/.arca/pkg` saat `arca build` membaca `[dependencies]` Git URL.
4. **Full Dogfooding Apps:** Porting bertahap `LumbungS3`, `TiraData`, dan `ForgeADE` native di atas `arca-web`, `arca-sqlite`, `arca-crypto`, dan `arca-native`.
