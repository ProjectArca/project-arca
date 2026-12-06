# 08 — Compiler Pipeline & Code Generation

- **Status:** `Mixed — Frontend + AIR + C/WASM/LLVM Implemented (v0.2026.13); Cranelift Secondary Dev Backend In Progress (v0.2027)`
- **Version:** `0.2026.13`
- **Related Crates:** `arca-lexer`, `arca-parser`, `arca-ast`, `arca-hir`, `arca-typechecker`, `arca-borrowck`, `arca-air`, `arca-air-eval`, `arca-backend`, `arca-cli`

---

## Overview & Motivation

Compiler Arca dibangun sebagai rangkaian crate Rust kecil terpisah dengan **satu IR tengah bertipe (AIR SSA)** dan **differential oracle evaluator (`arca-air-eval`)** yang memverifikasi kesetaraan semantik antara AIR dan binary hasil backend native di bawah ASan + UBSan.

---

## Design & Semantics

### Diagram Alur Kompilasi End-to-End

```text
 [.arca sources + arca.toml]
       |
       v  (arca-modules: load module graph + transitive [c_sources])
 [arca-lexer] ---> [arca-parser (depth<=256)] ---> [arca-ast]
                                                       |
                                                       v
 [arca-borrowck] <--- [arca-typechecker] <------- [arca-hir]
   (ownership/scope)    (E0213 mut, E0214 match)       |
                                                       v
                                                  [arca-air]
                                       (SSA AirModule + AirVerifier)
                                                       |
                           +---------------------------+---------------------------+
                           |                           |                           |
                           v                           v                           v
                  [AirOptimizer]               [arca-air-eval]          [arca-backend targets]
          mem2reg, const-fold, DCE,       Interpreter Oracle vs C         - Native/C (`zig cc -O3`)
          inlining, escape, monomorph     + ASan & UBSan Corpus           - Cranelift (`--backend=cranelift`)
                                                                          - WASM (`--backend=wasm`, WAT)
                                                                          - Freestanding (`--no-std`)
```

### Karakteristik Tiap Backend

| Backend | Flag CLI | Default OPT | Status | Catatan Teknis |
| :--- | :--- | :--- | :--- | :--- |
| **C / Native** | `arca build` (default), `arca run` | `-O3` (`build`), `-O0` (`run`) | **Production (`v0.2026.13`)** | Codegen deterministik (`ctype.rs`, `c_codegen/`), `--embed-dir`, `--emit-dts`, `--emit-c`. |
| **Cranelift** | `--backend=cranelift` | Speed PIC object | **Secondary / In Progress** | Menurunkan AIR langsung ke `.o` via `cranelift-object` + link runtime C (`cranelift_codegen.rs` + `cranelift_lower.rs`). Lulus 8/8 korpus paritas. |
| **WebAssembly** | `--backend=wasm` | — | **Implemented (Basic)** | Meng-emit modul WAT (`output.wat`) terverifikasi di `cli_integration.rs`. |
| **Freestanding** | `--no-std` | `-ffreestanding` | **Implemented (`v0.2026.13`)** | Tanpa `arca_runtime.h`, 0 `malloc`; teruji pada `libs/arca-hal` (`zig cc -ffreestanding -O2`). |

### Jaminan Kualitas Compiler (`Invariants`)
1. **Strict `<= 400` Lines/File Modularity:** Seluruh file `.rs`, `.c`, dan `.arca` (kecuali vendor pihak ketiga `sqlite3.c`) dijaga `<= 400` baris untuk keterbacaan manusia/AI. File besar seperti `ctype.rs`, `cranelift_codegen.rs`, dan `toolchain.rs` dipecah rapi dengan modul pembantu (`ctype_emit.rs`, `cranelift_lower.rs`, `toolchain_exec.rs`).
2. **Differential Oracle (`arca-air-eval`):** Setiap program pada `tests/corpus/` dievaluasi langsung di interpreter AIR dan dibandingkan byte-per-byte terhadap binary native C yang dikompilasi dengan AddressSanitizer + UndefinedBehaviorSanitizer (`run_corpus_differential_oracle`).
3. **Structured JSON Diagnostics (`arca check --json`):** Mengembalikan `[]` bila bersih atau array `[{"file","line","col","code","message","hint"}]` untuk loop *self-healing* IDE (`arca-lsp`) dan AI Agent.
4. **Timeout Guard:** `arca run --timeout=<secs>` / `ARCA_RUN_TIMEOUT_SECS` mengembalikan exit code `124` bila eksekusi melebihi batas (`toolchain_exec.rs`).

---

## Trade-offs & Rejected Alternatives

- **Mengapa menargetkan C sebagai production backend utama sambil mengembangkan Cranelift paralel?**
  - *Trade-off:* Backend C menambah dependensi runtime compiler eksternal (`zig cc` / `cc`), namun memberi jalur tercepat ke optimasi matang `-O3`, FFI ABI tanpa glue layer, `--no-std` ARM/RISC-V/x86, dan mitigasi biner standar (`-fstack-protector-strong`, PIE). Cranelift sengaja dikembangkan paralel dari AIR yang sama sebagai jalur fast dev compilation murni tanpa parser C.
- **Mengapa menambahkan `arca-air-eval` di workspace?**
  - *Trade-off:* Menambah biaya pemeliharaan interpreter kecil tiap ada instruksi AIR baru (mis. `IndirectCall`, payload enum, template literals), tetapi langsung membuktikan kesahihan semantik IR sebelum/selain perilaku compiler C.

---

## Implementation Notes & References
- Workspace compiler (19 crate): `arca/Cargo.toml`
- Optimizer pass (`mem2reg`, DCE, inlining, monomorphization): `arca/crates/arca-air/src/opt.rs`
- Typed member field inference di AIR: `arca/crates/arca-air/src/builder/{mod,expr,template}.rs`
- C codegen & Cranelift lowering: `arca/crates/arca-backend/src/{c_codegen/,ctype.rs,ctype_emit.rs,cranelift_codegen.rs,cranelift_lower.rs}`
