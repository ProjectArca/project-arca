# Arca Documentation Hub (`v0.2027.01`)

Pusat dokumentasi resmi **ProjectArca** — bahasa pemrograman *systems-to-web* tanpa Garbage Collector dengan Zero-Cost C FFI, kompilasi C/Cranelift/WASM/freestanding, serta modularitas ketat `<= 400` baris per file.

```text
docs/
├── README.md              # Hub utama dokumentasi (halaman ini)
├── llms.txt               # Cheatsheet 1-halaman untuk AI Agent
├── guides/                # Panduan sintaks, modul, arca.toml & CLI
├── design/                # ADR Arsitektur Bahasa (01-10) + Proses RFC
├── planning/              # Roadmap, Goals, Kanban & Change Requests
└── reports/               # Laporan Verifikasi E2E, Benchmark & Security Audit
```

---

## 1. Memulai & Referensi Sintaks (`guides/` + `site/` + AI)
| Dokumen | Deskripsi |
| :--- | :--- |
| [site/index.html](./site/index.html) | Landing page statis ProjectArca (Quick Start, one-line `install.sh`, benchmark jujur, & showcases). |
| [releases/v0.2027.01.md](./releases/v0.2027.01.md) | Release Notes resmi **Arca v0.2027.01** (Public Release Readiness). |
| [llms.txt](./llms.txt) | Referensi padat 1-halaman untuk AI Agent & manusia: sintaks kanonik, stdlib, `libs/*`, anti-hallucination checklist. |
| [guides/README.md](./guides/README.md) | Indeks panduan pengembang Arca. |
| [guides/language-guide.md](./guides/language-guide.md) | Panduan lengkap bahasa: tipe data, `let mut`, `struct`/`extend`, `enum`/`match`, `T ! E`, generics, concurrency & FFI. |
| [guides/libraries.md](./guides/libraries.md) | Referensi lengkap **19 modul internal `std/*`** (built-in) beserta API & resolusi global. |
| [guides/external-libs.md](./guides/external-libs.md) | Panduan instalasi (`arca.toml`), prasyarat OS, & API **15 package eksternal `libs/*`** (Backend, Desktop, IoT & `--no-std`). |
| [guides/modules-and-imports.md](./guides/modules-and-imports.md) | Panduan `import`/`export`, struktur paket `arca.toml`, `[c_sources]`, cache global, & perintah CLI `arca`. |

## 2. Arsitektur Bahasa & Keputusan Desain (`design/`)
| Dokumen | Deskripsi |
| :--- | :--- |
| [design/README.md](./design/README.md) | **Single Source of Truth (*Why & Invariants*):** Indeks `01`–`10`, filosofi *"One Obvious Way"*, status fitur, & Template RFC. |
| [design/01-philosophy-and-goals.md](./design/01-philosophy-and-goals.md) | Visi Go ergonomics + Rust perf, target metrik, & *Non-Goals*. |
| [design/02-syntax-and-grammar.md](./design/02-syntax-and-grammar.md) | EBNF formal, dot-only `.`, aturan tanpa `;`, template literals, batas rekursi `256`. |
| [design/03-type-system.md](./design/03-type-system.md) | Primitif, `struct`, payload `enum` + `E0214`, static/dynamic `interface`, `fn` pointer, generics RFC. |
| [design/04-memory-model.md](./design/04-memory-model.md) | Per-Request Arena, FrameArena NEON, TLS ring buffer, `defer`, `--no-std` zero-GC. |
| [design/05-error-handling.md](./design/05-error-handling.md) | `T ! E` value struct, `?`, `fail()`, `main() -> i32 ! string`, batas `try/catch`. |
| [design/06-ffi-and-boundaries.md](./design/06-ffi-and-boundaries.md) | Zero-Cost C FFI (`[c_sources]` multi-OS), `dlopen`, aturan `0 extern fn` di aplikasi. |
| [design/07-modules-and-packages.md](./design/07-modules-and-packages.md) | Resolusi modul, Git fetcher & `arca.lock` SHA pinning, `~/.arca/{pkg,cache}`. |
| [design/08-compiler-pipeline.md](./design/08-compiler-pipeline.md) | Lexer → Parser → HIR → Type/Borrow → AIR SSA (`mem2reg`) → C/Cranelift/WASM. |
| [design/09-concurrency-and-io.md](./design/09-concurrency-and-io.md) | `SO_REUSEPORT` multi-core `kqueue`, timed polling, `spawn`, serta model IoT & HAL. |
| [design/10-security-model.md](./design/10-security-model.md) | Threat model, binary hardening default, limits HTTP/RESP/parser, `constant_time_eq`, fuzz. |

## 3. Roadmap, Perencanaan & Change Requests (`planning/`)
| Dokumen | Deskripsi |
| :--- | :--- |
| [planning/README.md](./planning/README.md) | Indeks perencanaan, papan tugas, & alur Change Request. |
| [planning/roadmap.md](./planning/roadmap.md) | **Master Roadmap & Engineering Plan (`v0.2026`–`v0.2027+`):** Capaian rilis & rencana Horizon A–C. |
| [planning/goals.md](./planning/goals.md) | North Star specification & protokol loop umpan balik CR. |
| [planning/kanban.md](./planning/kanban.md) | Papan Kanban status tugas proyek (tersinkron dengan `.forge/board_tasks.json`). |
| [planning/change_requests/README.md](./planning/change_requests/README.md) | Arsip seluruh Change Request resmi (`CR-1`..`CR-4`, `Batch A/B`, `SEC-01`, `CR-2027.01-ALL`). |
| [planning/archive-plan-v0.2026.md](./planning/archive-plan-v0.2026.md) | *[Archived]* Rencana sprint historis `v0.2026.12` (Fase 1–5). |

## 4. Laporan Verifikasi, Benchmark & Keamanan (`reports/`)
| Dokumen | Deskripsi |
| :--- | :--- |
| [reports/README.md](./reports/README.md) | Ringkasan laporan & perintah reproduksi audit. |
| [reports/engineering-report.md](./reports/engineering-report.md) | Laporan engineering & bukti uji E2E menyeluruh (`check_arch`, `run_all.sh`, 11 showcases). |
| [reports/benchmark-report.md](./reports/benchmark-report.md) | Benchmark head-to-head **Bun vs. Go vs. Rust vs. Arca** (`v0.2026.13`). |
| [reports/security-audit.md](./reports/security-audit.md) | Laporan audit ofensif, 14 temuan CVE/CWE + PoC, & hasil fuzzing ASan+UBSan. |
