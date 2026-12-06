# Arca Design Architecture & Decision Records (`docs/design/`)

Direktori ini adalah **Architectural Decision Record (ADR) & Language Design Specification** resmi untuk **ProjectArca**. Jika [`language-guide.md`](../guides/language-guide.md) menjelaskan *apa* sintaks Arca dan [`engineering-report.md`](../reports/engineering-report.md) mencatat *bukti verifikasi*, maka `docs/design/` mendokumentasikan ***mengapa*** Arca dirancang seperti sekarang, ***invariants*** apa yang dijaga, serta *trade-off* yang tidak boleh dilanggar oleh kontributor manusia maupun AI Agent.

---

## Filosofi Inti: *"One Obvious Way"*

Arca menolak proliferasi fitur yang saling tumpang-tindih. Untuk setiap kelas masalah, hanya ada **satu idiom resmi**:
1. **Error handling:** Gunakan Error Union `T ! E` + `?` + `fail(...)` (`try/catch` dibatasi khusus `throw` eksepsional).
2. **Akses member & varian enum:** Hanya operator titik `.` (`Status.Ok`, `Server.bind(8080)`, `c.inc(1)`) — tidak ada `::`.
3. **Mutabilitas & kejelasan state:** Wajib `let mut` untuk reassignment (ditolak `E0213` jika tidak `mut`), blok `{ ... }`, tanpa `;` kanonik.
4. **Batasan FFI (`0 extern fn`):** Aplikasi dan test wajib murni Arca (`0 extern fn`); semua ikatan C tinggal di `arca/library/std/*` dan `libs/*/src/*`.
5. **Modularitas ketat:** Maksimum **400 baris per file** (`.rs`, `.c`, `.arca`) di seluruh compiler, runtime, library, dan showcase (`check_arch.sh` & `check_sec.sh`).

---

## Indeks Spesifikasi Desain

| # | Dokumen | Fokus Utama | Status |
| :--- | :--- | :--- | :--- |
| `01` | [`01-philosophy-and-goals.md`](./01-philosophy-and-goals.md) | Visi Go ergonomics + Rust perf, AI/human readability, & *Non-Goals* | Implemented (`v0.2026.13`) |
| `02` | [`02-syntax-and-grammar.md`](./02-syntax-and-grammar.md) | Grammar EBNF formal, dot-only `.`, `let mut`, template literal, `arca fmt` | Implemented (`v0.2026.13`) |
| `03` | [`03-type-system.md`](./03-type-system.md) | Primitif, struct/extend, enum payload, static vs `dyn` interface, generics RFC | Mixed (`v0.2026.13` / Planned) |
| `04` | [`04-memory-model.md`](./04-memory-model.md) | Per-Request Arena, FrameArena, TLS ring buffer, `--no-std`, zero-GC | Implemented (`v0.2026.13`) |
| `05` | [`05-error-handling.md`](./05-error-handling.md) | `ArcaErrorUnion` / `ArcaEU_*`, `?`, `fail()`, `defer`, `main() -> i32 ! string` | Implemented (`v0.2026.13`) |
| `06` | [`06-ffi-and-boundaries.md`](./06-ffi-and-boundaries.md) | Zero-Cost C FFI, `[c_sources]` bersyarat OS, aturan `0 extern fn` | Implemented (`v0.2026.13`) |
| `07` | [`07-modules-and-packages.md`](./07-modules-and-packages.md) | `import`/`export`, `arca.toml`, `arca.lock` SHA pinning, `~/.arca/{pkg,cache}` | Implemented (`v0.2026.13`) |
| `08` | [`08-compiler-pipeline.md`](./08-compiler-pipeline.md) | Lexer → Parser → HIR → Type/Borrow → AIR SSA → C / WASM / Cranelift | Mixed (`v0.2026.13` / In Progress) |
| `09` | [`09-concurrency-and-io.md`](./09-concurrency-and-io.md) | `spawn`, `kqueue`/`epoll`, `SO_REUSEPORT` multi-core, model IoT & HAL | Mixed (`v0.2026.13` / Planned) |
| `10` | [`10-security-model.md`](./10-security-model.md) | Threat model, hardening binary, limits parser/HTTP, `constant_time_eq`, fuzz | Implemented (`v0.2026.13`) |

> Lihat [`roadmap.md`](../planning/roadmap.md) dan [`archive-plan-v0.2026.md`](../planning/archive-plan-v0.2026.md) untuk jadwal rilis, milestone yang sudah selesai, serta rencana pengembangan `v0.2027+`.

---

## Konvensi Status Dokumen

Setiap file menggunakan salah satu dari tiga status jujur yang diverifikasi langsung terhadap codebase:
- **`Implemented (v0.2026.13)`**: Fitur berjalan end-to-end di `arca-cli`, teruji oleh `scripts/check_arch.sh`, `scripts/check_sec.sh`, atau suite E2E.
- **`In Progress (v0.2027)`**: Sebagian sudah berjalan atau berstatus backend/fitur sekunder yang masih diperluas paritasnya (contoh: `--backend=cranelift` sudah lulus 8/8 korpus namun belum menggantikan backend C untuk FFI penuh).
- **`Planned / RFC`**: Desain atau arah target yang **belum** diimplementasikan di compiler saat ini (contoh: parametric polymorphism/generics penuh, work-stealing runtime penuh untuk `spawn` N:M).

---

## Proses RFC (Request for Comments) Fitur Baru

Setiap perubahan bahasa, perubahan ABI C runtime, atau pelonggaran *invariant* (misalnya batas modularitas, mekanisme memori, atau keamanan) wajib melalui RFC tertulis sebelum implementasi:

```text
  [Draft PR di docs/design/rfcs/] --> [Cek Kesesuaian Invariants 01..10]
                 |                                      |
                 v                                      v
      [Review Manusia / Agent]             [PoC Compiler + E2E Test + Fuzz]
                 |                                      |
                 +-----------------> [Merge + Update Status ke Implemented]
```

### Template RFC Minimum
1. **Metadata:** RFC ID, Judul, Status (`Draft` / `Accepted` / `Rejected`), Target Crate.
2. **Problem Statement:** Mengapa fitur yang ada (`01`–`10`) tidak cukup untuk kasus penggunaan nyata?
3. **Invariant Check:** Apakah proposal menambah sintaks baru, melanggar *One Obvious Way*, menyentuh GC, atau mewajibkan `extern fn` di aplikasi?
4. **Design & Grammar Diff:** Perubahan EBNF, tipe AST/HIR/AIR, dan representasi C/Cranelift.
5. **Alternatives Considered & Rejection Rationale:** Alternatif yang ditolak beserta alasannya.
6. **Verification Plan:** Tes `arca check --json`, oracle `arca-air-eval`, PoC keamanan (`check_sec.sh`), dan E2E showcase.
