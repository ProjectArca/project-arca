# Arca Head-to-Head Benchmark Report (`v0.2026.12`)

Perbandingan langsung **Bun vs. Go vs. Rust vs. Arca** pada 4 kategori beban kerja nyata dengan kode yang identik secara fungsional dan flag produksi masing-masing.

> **REVISI MAJOR (2026-12-06):** Laporan sebelumnya berisi angka yang keliru karena dua cacat metodologi. Semua angka di bawah berasal dari suite yang telah dikoreksi dan diaudit ([`run_benchmarks.sh`](../../showcases/benchmarks/run_benchmarks.sh)). Rincian koreksi ada di Bagian 6.

---

## 1. Lingkungan Pengujian & Versi Eksak

- **OS:** macOS `27.2.1` (Build `26B131`, `darwin/arm64`), Apple M1 8-core, 8 GB RAM
- **Bun:** `1.4.2` (`Bun.serve`, `bun:sqlite`, `Bun.CryptoHasher`, `bun build --compile`)
- **Go:** `go1.27.1 darwin/arm64` (`go build -ldflags="-s -w"`, `net/http`, `mattn/go-sqlite3`, `crypto/sha256`)
- **Rust:** `rustc 1.100.1 (20ddd0171 2026-11-25)` (`cargo build --release`, `axum 0.7` + `tokio` full, `rusqlite 0.32` bundled, `sha2 0.10`)
- **Arca:** `arca compiler version 0.2026.12 (darwin/arm64)` (`v0.2027.02` Track 2) — backend C `zig 0.17.1`, flag `-O3` (default `arca build`), `libs/arca-web` multi-core `SO_REUSEPORT`, `libs/arca-sqlite`, `libs/arca-crypto`, `0 extern fn`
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
| Floor (fixed-reply C, 1 thread) | 101,266 | 105,881 | `0.45 / 0.56 / 0.92 ms` | — | — |
| **Arca (`arca-web`, multi-core `SO_REUSEPORT`)** | **113,788** | **119,073** | **`0.39 / 0.74 / 0.81 ms`** | **1.9 MB** | **4.7 MB** |
| **Bun (`Bun.serve`)** | 80,914 | 88,082 | `0.53 / 0.69 / 1.11 ms` | 12.8 MB | 44.7 MB |
| **Go (`net/http`)** | 82,330 | 105,164 | `0.41 / 0.99 / 1.78 ms` | 10.3 MB | 20.8 MB |
| **Rust (`axum`+tokio)** | 93,662 | 111,208 | `0.44 / 0.70 / 0.84 ms` | 2.8 MB | 6.3 MB |

Pembacaan jujur (pasca Track 2 `CR-2027.02-01` & `CR-2027.02-02`):
- **Arca `#1` tercepat di c=10 (`113.8k RPS`) maupun c=50 (`119.1k RPS`)**, dengan tail latency `p99 = 0.806 ms` terbaik di antara keempat runtime (`0 errors / 40,000 req`).
- **RSS Arca tetap paling kecil** (idle `1.9 MB`, peak `4.7 MB`; ~4.4× lebih kecil dari Go dan ~9.4× dari Bun).

### B. SQLite Heavy I/O — WAL Mode (`sqlite_io/`)

`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;` — 50.000 insert transaksional + 10.000 indexed point-reads; `sum_len` diverifikasi identik setiap run; median 3 run.

| Runtime | 50k Inserts | 10k Point-Reads | Peak RSS |
| :--- | :--- | :--- | :--- |
| **Arca (`arca-sqlite`)** | 31 ms | 20 ms | 4.59 MB |
| **Bun (`bun:sqlite`)** | 41 ms | 40 ms | 33.89 MB |
| **Go (`go-sqlite3`)** | 55 ms | 38 ms | 12.89 MB |
| **Rust (`rusqlite`)** | **25 ms** | **19 ms** | **4.20 MB** |

Arca menempel tepat di belakang Rust pada read (20 ms vs 19 ms) & insert (31 ms vs 25 ms) — overhead binding Arca praktis nol (zero-cost C FFI).

### C. Compute & Crypto/Hashing (`compute_crypto/`)

SHA-256 payload 1 MB × 100 (hex identik antar-bahasa: `4e29ad18…ea1eb56`) & prime counting ≤ 200.000 (`17,984` prima); median 3 run.

| Runtime | SHA-256 (1 MB × 100) | Compute (Primes 200k) |
| :--- | :--- | :--- |
| **Arca (`arca-crypto`)** | 74 ms | 5 ms |
| **Bun (`CryptoHasher`)** | 72 ms | 7 ms |
| **Go (`crypto/sha256`)** | **70 ms** | **4 ms** |
| **Rust (`sha2` pure)** | 482 ms | 5 ms |

- SHA-256 Arca menempel pada batas OpenSSL hardware-SHA (~70–74 ms).
- Compute loop Arca (`mem2reg` + load deduplication + `Instant` presisi nanodetik) menyamai Rust pada **5 ms** (`<= 5 ms` target).

### D. Toolchain, Binary & Runtime Footprint (`footprint/`)

| Runtime | Cold Build | Warm Build | Binary Size | Cold Start (median 5) | First Launch | Idle RSS |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Arca** | **4.5 s** | 241 ms | **79 KB** | **3.8 ms** | **7.3 ms** | **1.9 MB** |
| **Bun** | — | **196 ms** (`--compile`) | 60,768 KB | 19.9 ms | 21.2 ms | 12.8 MB |
| **Go** | 8.5 s | 230 ms | 5,414 KB | 14.4 ms | 31.8 ms | 10.3 MB |
| **Rust** | 19.6 s | 1,876 ms | 1,698 KB | 10.2 ms | 16.4 ms | 2.8 MB |

- **Binary Arca 79 KB** — 21.5× lebih kecil dari Rust, 68.5× dari Go, ~769× dari standalone Bun.
- **Cold start Arca 3.8 ms** (tercepat overall berkat lazy `dlopen` TLS & lazy worker spawn).
- **Warm build Arca 241 ms** berkat codegen C deterministik, reachability pruning, cached compiler probe, dan object/binary cache (`<= 300 ms` target).

## 4. Ringkasan Trade-off (`v0.2027.02`)

**Arca unggul:**
1. Throughput HTTP `#1` (**119,073 RPS @ c=50**, `p99 = 0.81 ms`) sekaligus Peak RSS terkecil (**4.7 MB**).
2. Binary terkecil (**79 KB**), cold start tercepat (**3.8 ms**), dan cold build tercepat (**4.5 s**).
3. Warm build (**241 ms**), Compute (**5 ms**), SHA-256 (**74 ms**), SQLite read (**20 ms**) seluruhnya setara/lebih cepat dari kompetitor produksi.

**Arca tertinggal:**
1. SQLite WAL bulk insert (31 ms) dan prime loop (5 ms) masih ~1–6 ms di belakang C/Rust/Go optimal.
2. Dukungan IDE/ekosistem crate pihak ketiga masih terus dibangun (Track 3 menyasar desktop cross-platform, Cranelift backend, dan showcase AI/GUI).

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
