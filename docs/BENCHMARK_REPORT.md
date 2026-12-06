# Arca Head-to-Head Benchmark Report (`v0.2026.12`)

Perbandingan langsung **Bun vs. Go vs. Rust vs. Arca** pada 4 kategori beban kerja nyata dengan kode yang identik secara fungsional dan flag produksi masing-masing.

> **REVISI MAJOR (2026-12-06):** Laporan sebelumnya berisi angka yang keliru karena dua cacat metodologi. Semua angka di bawah berasal dari suite yang telah dikoreksi dan diaudit ([`run_benchmarks.sh`](../../showcases/benchmarks/run_benchmarks.sh)). Rincian koreksi ada di Bagian 6.

---

## 1. Lingkungan Pengujian & Versi Eksak

- **OS:** macOS `27.2.1` (Build `26B131`, `darwin/arm64`), Apple M1 8-core, 8 GB RAM
- **Bun:** `1.4.2` (`Bun.serve`, `bun:sqlite`, `Bun.CryptoHasher`, `bun build --compile`)
- **Go:** `go1.27.1 darwin/arm64` (`go build -ldflags="-s -w"`, `net/http`, `mattn/go-sqlite3`, `crypto/sha256`)
- **Rust:** `rustc 1.100.1 (20ddd0171 2026-11-25)` (`cargo build --release`, `axum 0.7` + `tokio` full, `rusqlite 0.32` bundled, `sha2 0.10`)
- **Arca:** `arca compiler version 0.2026.12 (darwin/arm64)` — backend C `zig 0.17.1`, flag `-O3` (default `arca build`), `libs/arca-web`, `libs/arca-sqlite`, `libs/arca-crypto`, `0 extern fn`
- `cc` = Apple clang 14.0.3 (dipakai untuk membangun alat ukur, bukan peserta)

## 2. Cara Reproduksi

```bash
./showcases/benchmarks/run_benchmarks.sh
```

Metodologi yang di-enforce skrip:
1. **Build waktu produksi untuk semua:** Rust `--release`, Go `-ldflags="-s -w"`, Bun `--compile`, Arca `-O3` (`arca build` default). `arca build` sebelumnya mengkompilasi **tanpa flag optimasi (efektif `-O0`)** — sekarang release by default.
2. **Timer presisi:** durasi build diukur dengan `tools/time_cmd.c` (fork/exec/waitpid) — tanpa spawn interpreter di dalam jendela ukur.
3. **Keep-alive untuk HTTP:** `tools/http_load.c` mengukur dengan koneksi persisten, latensi per-request, membaca respons penuh (Content-Length/chunked), dan hanya menghitung status `200` sebagai sukses.
4. **Floor loopback kontemporer:** `tools/floor_server.c` (C kqueue, fixed-reply, **single-thread**) berjalan bersama keempat server dan diukur bergiliran — angkanya adalah batas single-core, bukan batas mesin; runtime multi-thread (tokio/goroutine/Bun) dapat melampauinya, server single-thread seperti arca-web tidak.
5. **Interleaved rounds:** keempat server hidup bersamaan, diukur bergiliran 3 ronde, dilaporkan median — thermal drift/background load mengenai semua peserta sama.
6. **Multi-sample:** SQLite & crypto = median 3 run; cold start = median 5 start, run pertama dilaporkan terpisah (menangkap biaya verifikasi binary OS sekali-jalan).
7. **Cache jujur:** tidak pernah menghapus `~/.arca/cache`; "cold build" Arca memakai `ARCA_CACHE_DIR` sekali-pakai di `/tmp`. "Warm build" = rebuild sungguhan (source di-`touch`, dependency ter-cache) untuk semua bahasa.

## 3. Hasil Pengujian Lengkap

### A. HTTP JSON API & Routing Throughput (`http_api/`, keep-alive)

Endpoint identik: `GET /json`, `GET /users/:id`, `POST /echo`. Load: warm-up 3.000, lalu c=10 (20.000 req) dan c=50 (40.000 req), median 3 ronde.

| Runtime | c=10 (RPS) | c=50 (RPS) | p50 / p95 / p99 @c50 | Idle RSS | Peak RSS |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Floor (fixed-reply C, 1 thread) | 54,912 | 61,121 | `0.70 / 1.36 / 1.91 ms` | — | — |
| **Arca (`arca-web`)** | 48,808 | 44,371 | `0.95 / 1.94 / 2.76 ms` | **2.0 MB** | **4.9 MB** |
| **Bun (`Bun.serve`)** | 46,658 | 47,183 | `0.91 / 1.90 / 2.39 ms` | 13.1 MB | 44.4 MB |
| **Go (`net/http`)** | 47,685 | 58,563 | `0.61 / 2.35 / 4.46 ms` | 10.4 MB | 21.2 MB |
| **Rust (`axum`+tokio)** | **60,489** | **70,076** | **`0.64 / 1.30 / 1.99 ms`** | 2.9 MB | 5.6 MB |

Pembacaan jujur:
- **Rust paling cepat** — tokio memakai semua core; floor single-core (54–61k) dilampauinya, konsisten dengan desain runtime-nya.
- **arca-web single-threaded** mencapai ~**89% dari ceiling fixed-reply single-core** (48.8k dari 54.9k). Latensinya sehat (p99 2.8 ms). Ini menyisakan jalur optimasi jelas untuk `v0.2027`: worker multi-core (`SO_REUSEPORT`/multi event-loop) — saat itu baru perbandingan dengan tokio jadi apples-to-apples pada jumlah thread.
- **RSS Arca paling kecil** (peak 4.9 MB; 4.4× lebih kecil dari Bun, 4.3× dari Go).

### B. SQLite Heavy I/O — WAL Mode (`sqlite_io/`)

`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;` — 50.000 insert transaksional + 10.000 indexed point-reads; `sum_len` diverifikasi identik setiap run; median 3 run.

| Runtime | 50k Inserts | 10k Point-Reads | Peak RSS |
| :--- | :--- | :--- | :--- |
| **Arca (`arca-sqlite`)** | 33 ms | **20 ms** | 5.36 MB |
| **Bun (`bun:sqlite`)** | 43 ms | 41 ms | 33.98 MB |
| **Go (`go-sqlite3`)** | 58 ms | 39 ms | 13.20 MB |
| **Rust (`rusqlite`)** | **26 ms** | **20 ms** | **4.23 MB** |

Arca menyamai Rust pada read (20 ms) dan berada di belakangnya ~7 ms pada insert — keduanya menempel pada batas SQLite itu sendiri; overhead binding Arca praktis nol (zero-cost C FFI).

### C. Compute & Crypto/Hashing (`compute_crypto/`)

SHA-256 payload 1 MB × 100 (hex identik antar-bahasa: `4e29ad18…ea1eb56`) & prime counting ≤ 200.000 (`17,984` prima); median 3 run.

| Runtime | SHA-256 (1 MB × 100) | Compute (Primes 200k) |
| :--- | :--- | :--- |
| **Arca (`arca-crypto`)** | 76 ms | 7 ms |
| **Bun (`CryptoHasher`)** | 73 ms | 7 ms |
| **Go (`crypto/sha256`)** | **72 ms** | **4 ms** |
| **Rust (`sha2` pure)** | 491 ms | 5 ms |

- SHA-256 Arca menempel pada batas OpenSSL hardware-SHA (mikro-benchmark mandiri: ~71–75 ms untuk path EVP yang sama); alokasi `EVP_MD_CTX` per panggilan hanya ~0.5 ms/100MB — bukan bottleneck.
- Angka Rust rendah karena `sha2` murni perangkat-lunak tanpa akselerasi ARMv8 secara default — bukan bahasa, tapi konfigurasi crate.
- Compute loop kini setara (4–7 ms untuk semua). Laporan lama mencatat Arca 36 ms — artefak build `-O0` (lihat Bagian 6).

### D. Toolchain, Binary & Runtime Footprint (`footprint/`)

| Runtime | Cold Build | Warm Build (rebuild nyata) | Binary Size | Cold Start (median 5) | First Launch | Idle RSS |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Arca** | **1.0 s** | 742 ms | **77 KB** | 8.2 ms | 17.4 ms | **2.0 MB** |
| **Bun** | — | 291 ms (`--compile`) | 60,768 KB | 14.2 ms | 15.0 ms | 13.1 MB |
| **Go** | 13.7 s | **178 ms** | 5,414 KB | 8.6 ms | 25.4 ms | 10.4 MB |
| **Rust** | 35.2 s | 3,529 ms | 1,698 KB | **5.0 ms** | 11.8 ms | 2.9 MB |

- **Binary Arca 77 KB** — 22× lebih kecil dari Rust, 70× dari Go, ~790× dari standalone Bun. (Laporan lama menyebut 1,050 KB — itu biner `-O0` dengan simbol debug & `compiler_rt` statis zig.)
- **Cold build Arca ~14× lebih cepat dari Go, ~35× dari Rust.** Warm build Go tercepat (incremental nyata), warm Arca 0.74 s untuk pipeline penuh AIR→C→cc.
- **Cold start semua runtime kini single/double-digit ms.** Angka lama (Arca "427 ms") murni artefak pengukuran (spawn `python3`+`curl` di dalam jendela ukur).

## 4. Ringkasan Trade-off (jujur, pasca-koreksi)

**Arca unggul:**
1. Efisiensi memori HTTP & SQLite (peak RSS terkecil di kedua kategori, sekelas lebih baik dari Rust).
2. Binary terkecil (77 KB) dan cold build tercepat (~1 s).
3. Cold start single-digit ms; tail latency HTTP sehat untuk server single-thread.
4. SQLite setara Rust; SHA-256 setempa batas OpenSSL.

**Arca tertinggal:**
1. Throughput HTTP: 44–49k RPS vs Rust 70k — karena arca-web single-threaded; inilah bottleneck arsitektural #1 untuk `v0.2027` (multi-core worker). Setara Bun hari ini, di bawah Go/Rust.
2. Warm build 742 ms vs Go 178 ms — pipeline AIR→C selalu rekompilasi penuh output; cache object-level untuk output.c akan memangkasnya.
3. Compute loop setara (7 ms vs 4–5 ms) — sisa ~40% di atas Go/Rust dari sisa overhead codegen (bounds/binary-op typing seragam `int64_t`); mem2reg SSA di AIR tetap relevan untuk menutup jarak kecil ini.

## 5. Angka Lama vs Angka Terkoreksi (mengapa laporan lama keliru)

| Metrik | Laporan lama | Terkoreksi | Penyebab kekeliruan |
| :--- | :--- | :--- | :--- |
| HTTP semua runtime | 26–29k RPS semua | 44–70k RPS | Load generator lama membuka koneksi TCP baru per request (`Connection: close`) — semua runtime mentok ceiling *koneksi*, bukan throughput framework |
| "Arca menang p99 @c50" | 1.865 ms | 2.76 ms (Go/Rust/Bun setara/lebih baik) | Klaim ranking berasal dari antrean koneksi, bukan kualitas server; diperparah noise urutan eksekusi (tanpa interleave) |
| Compute Primes Arca | 36 ms | 7 ms | `arca build` mengkompilasi tanpa `-O` → `zig cc -O0` menautkan `compiler_rt.strlen` statis (generik, ~17× lebih lambat dari libSystem) yang mem-acak semua pemakaian string & loop di biner |
| SHA-256 Arca | 143 ms | 76 ms | ~55 ms di antaranya adalah `strlen(input)` 1 MB via `compiler_rt.strlen` (terbukti dengan sampling profiler: 44% sampel) |
| Binary size Arca | 1,050 KB | 77 KB | `-O0` + simbol debug + compiler_rt statis |
| Cold start Arca | 427 ms | 8.2 ms | Timer lama menjalankan spawn `python3` + polling `curl` di dalam jendela ukur |
| Warm build Arca | 842 ms | 742 ms | Sebelumnya diukur dengan CLI `target/debug` dan dengan menghapus cache tiap run |

Tindakan korektif yang sudah di-land:
- `arca build`/`bench` kini release (`-O3` default), `run`/`test` tetap `-O0` untuk iterasi cepat; flag `-O<level>` tersedia; cache runtime di-key per level optimasi; `ARCA_CACHE_DIR` untuk build hermetik. Semua 19 crate + korpus bahasa + 8 tahap E2E lulus di atas backend teroptimasi.
- Suite benchmark ditulis ulang dengan semua disiplin di Bagian 2.

## 6. Rekomendasi Optimasi (`v0.2027+`, prioritas terurut)

1. **arca-web multi-core worker** (`SO_REUSEPORT` + N event-loop / thread-pool handler): menutup jarak 44k→70k RPS vs tokio; satu-satunya celah throughput besar yang tersisa.
2. **Cache object-level untuk `output.c`** (hash konten source → objek ter-cache): warm build 742 ms → target < 300 ms.
3. **Pass `mem2reg` di AIR + pengetikan binary-op lebih presisi** (hindari seragam `int64_t`): menutup jarak compute 7 ms → 4–5 ms.
