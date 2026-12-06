# 01 — Philosophy & Design Goals

- **Status:** `Implemented (v0.2026.13)`
- **Version:** `0.2026.13`
- **Related Docs & Crates:** [`../planning/goals.md`](../planning/goals.md), [`../reports/benchmark-report.md`](../reports/benchmark-report.md), `arca/crates/`

---

## Overview & Motivation

Banyak proyek perangkat lunak modern terjebak dalam dikotomi palsu:
1. **Bahasa sistem klasik (C, C++, Rust):** Performa dan kontrol memori maksimal, tetapi kurva belajar tinggi, waktu kompilasi lambat (*cargo clean build* berpuluh detik), serta kompleksitas *lifetime annotations* untuk aplikasi server/CLI harian.
2. **Bahasa aplikasi terkelola (Go, TypeScript/Bun, Python):** Ergonomi cepat, tetapi membayar overhead runtime Garbage Collector (tail-latency GC pause, RSS memori belasan hingga puluhan MB), atau *FFI bridge tax* saat memanggil pustaka C (`cgo`, N-API).

**Arca** dirancang sebagai bahasa *systems-to-web* dengan tiga sasaran sekaligus:
- **Kecepatan native & jejak kecil ala C/Rust:** Kompilasi ke C teroptimasi (`-O3`, default `arca build`) atau Cranelift native object, biner `~80 KB`, cold start `< 7 ms`, idle RSS `~1.9 MB`, tanpa Garbage Collector.
- **Ergonomi produktif ala Go & TypeScript:** Inferensi tipe lokal, dot syntax seragam, error union ringkas (`T ! E` + `?`), template string `` `...` ``, dan paket manager langsung berbasis `arca.toml`.
- **AI-Agent & Human Readability First:** Tata bahasa kecil, deterministik, bebas makro tersembunyi, diagnostik terstruktur `arca check --json`, serta aturan modularitas file `<= 400` baris agar konteks kode selalu ringkas dibaca manusia maupun agen AI.

---

## Design & Semantics

### Empat Pilar Arsitektur Arca

| Pilar | Keputusan Desain Konkret | Bukti Terukur (`v0.2026.13`) |
| :--- | :--- | :--- |
| **Predictable Latency** | Per-Request Arena (`arca_request_arena`) + FrameArena (`ArcaFrameArena`) + zero-GC | Idle RSS `1.9 MB`, Peak RSS `4.8 MB`, `0 leaks` pada stress test 1.000 req |
| **Zero-Cost C Interop** | Emit langsung simbol C ABI + bundel C via `[c_sources]` | SQLite WAL read `27 ms` (`4.62 MB`), SHA-256 `74 ms`, HTTP `90.8k RPS @c10` |
| **Fast Iteration + Safe Release** | `arca run` (`-O0`) cepat; `arca build` (`-O3` + PIE/SSP + object cache) | Warm build `162 ms` (`bench_http_arca`), Binary `80 KB` |
| **Modular & Auditable** | Batas `<= 400` baris/file (`.rs`, `.c`, `.arca`) + `0 extern fn` di kode aplikasi | Diverifikasi keras pada setiap run `./scripts/check_arch.sh` & `check_sec.sh` |

### Aturan Dasar *"One Obvious Way"*
```text
Masalah                | Cara Resmi Arca                      | Ditolak / Tidak Ada
-----------------------+--------------------------------------+----------------------------
Error & validasi       | T ! E + ? + fail("msg")              | Result<T, E>, unchecked null
Akses method/variant   | Obj.method(), Enum.Variant           | Operator :: (Syntax Error)
Variabel berubah       | let mut x = 0; x += 1                | let x mutasi implisit (E0213)
Loop berulang          | while cond { ... } / loop { ... }    | for i in 0..n
C binding di app       | Import dari libs/* atau std/*        | extern fn di showcases/ atau app
```

### Non-Goals Eksplisit
Arca **secara sadar TIDAK bertujuan** mendukung:
1. **Tracing / Stop-the-World Garbage Collector:** Latensi prediktif untuk web backend & IoT real-time (`--no-std`) diutamakan di atas kenyamanan alokasi siklus objek acak.
2. **Macro Preprocessor / Metaprogramming Tak Terbatas ala Rust `macro_rules!` / C `#define`:** Mempertahankan transparansi 1:1 antara kode sumber yang dibaca AI/manusia dengan AST/AIR.
3. **Multiple Inheritance atau Hierarchy OOP Klasik:** Komposisi via `struct` + `extend` + `interface`/`implements` (static atau `dyn`).
4. **Runtime VM / Interpreter di Biner Produksi:** Biner hasil `arca build` adalah native executable statis/terlink sistem tanpa bundel runtime JS/JIT (terbukti di ukuran biner `80 KB`).

---

## Trade-offs & Rejected Alternatives

- **Mengapa menargetkan C teroptimasi (`zig cc -O3`) sebagai backend utama dibanding LLVM langsung di v0.2026?**
  - *Trade-off:* Bergantung pada toolchain C (`zig cc` / `cc`) dan butuh kehati-hatian ekstra pada sanitasi literal/ABI. Namun keuntungannya sangat besar: kompilasi dingin `5.8 s` (vs `28.8 s` Rust), *cross-compile* Linux/Windows/embedded `-ffreestanding` instan lewat `zig cc`, optimasi C (`-O3 -fno-strict-aliasing -fwrapv`) langsung terwarisi, dan `extern fn` ke `sqlite3.c`/`OpenSSL`/`libpq`/`termios`/`ioctl` nyaris tanpa boilerplate.
  - *Mitigasi dev speed:* Backend Cranelift (`--backend=cranelift`) disiapkan di `arca-backend` untuk iterasi native cepat tanpa C compiler.
- **Mengapa memaksa `0 extern fn` di kode aplikasi dan mengunci batas `<= 400` baris/file?**
  - *Trade-off:* Penulis aplikasi tidak bisa "jalan pintas" menulis deklarasi FFI cepat di `main.arca`, dan kode besar harus dipecah per tanggung jawab. Hasilnya: batas audit keamanan C FFI terkunci di `library/runtime/` dan `libs/*/csrc/`, dan setiap modul mudah diinspeksi dalam satu layar/context window.

---

## Implementation Notes & References
- Target performa & komparasi jujur: [`../reports/benchmark-report.md`](../reports/benchmark-report.md).
- Penegakan arsitektur otomatis: [`../../scripts/check_arch.sh`](../../scripts/check_arch.sh) & [`../../scripts/check_sec.sh`](../../scripts/check_sec.sh).
- Contoh aplikasi dogfooding `0 extern fn`: `showcases/examples/{lumbung-s3, my-ai-router, arca-kv, arca-edge, oris-vector-db, forge-ade-proto}`.
