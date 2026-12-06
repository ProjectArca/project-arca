# Arca Head-to-Head Benchmark Report (`v0.2026.12`)

Perbandingan langsung **Bun vs. Go vs. Rust vs. Arca** pada 4 kategori beban kerja nyata dengan kode yang identik secara fungsional dan flag produksi masing-masing.

---

## 1. Lingkungan Pengujian & Versi Eksak

- **OS:** macOS `27.2.1` (Build `26B131`, `darwin/arm64`)
- **CPU / RAM:** Apple M1 (8 cores) / 8 GB RAM
- **Bun:** `1.4.2` (`Bun.serve`, `bun:sqlite`, `Bun.CryptoHasher`, `bun build --compile`)
- **Go:** `go1.27.1 darwin/arm64` (`go build -ldflags="-s -w"`, `net/http`, `mattn/go-sqlite3`, `crypto/sha256`)
- **Rust:** `rustc 1.100.1 (20ddd0171 2026-11-25)` (`cargo build --release`, `axum 0.7` + `tokio`, `rusqlite 0.32` bundled, `sha2 0.10`)
- **Arca:** `arca compiler version 0.2026.12 (darwin/arm64)` (`libs/arca-web`, `libs/arca-sqlite`, `libs/arca-crypto`, `0 extern fn`)

## 2. Cara Reproduksi

```bash
./showcases/benchmarks/run_benchmarks.sh
```

Load generator HTTP (`showcases/benchmarks/tools/http_load.c`) dikompilasi dengan `cc -O3 -pthread` dan menembak 3 endpoint identik (`GET /json`, `GET /users/42`, `POST /echo`) setelah 500 request warm-up.

---

## 3. Hasil Pengujian Lengkap

### A. HTTP JSON API & Routing Throughput (`http_api/`)

| Runtime | Concurrency 10 (2,000 req) | Concurrency 50 (3,000 req) | Peak RSS |
| :--- | :--- | :--- | :--- |
| **Arca (`arca-web`)** | **28,530.3 RPS** · p50 `0.346ms` · p95 `0.403ms` · p99 `0.431ms` | **28,311.2 RPS** · p50 `1.758ms` · p95 `1.835ms` · **p99 `1.865ms`** | **3.68 MB** (`3,680 KB`) |
| **Bun (`Bun.serve`)** | **29,324.2 RPS** · p50 `0.339ms` · p95 `0.388ms` · p99 `0.422ms` | **28,701.3 RPS** · p50 `1.718ms` · p95 `1.901ms` · p99 `1.968ms` | 29.22 MB (`29,216 KB`) |
| **Go (`net/http`)** | 26,102.8 RPS · p50 `0.377ms` · p95 `0.469ms` · p99 `0.592ms` | 26,604.7 RPS · p50 `1.862ms` · p95 `2.041ms` · p99 `2.235ms` | 18.86 MB (`18,864 KB`) |
| **Rust (`axum`)** | 27,019.7 RPS · p50 `0.364ms` · p95 `0.452ms` · p99 `0.516ms` | 28,492.7 RPS · p50 `1.739ms` · p95 `1.880ms` · p99 `1.931ms` | **3.70 MB** (`3,696 KB`) |

### B. SQLite Heavy I/O — WAL Mode (`sqlite_io/`)

Skenario: `PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;`, 50.000 transactional inserts + 10.000 indexed point-reads (`sum_len = 107778` terverifikasi identik di keempat bahasa).

| Runtime | 50k Inserts | 10k Point-Reads | Peak RSS |
| :--- | :--- | :--- | :--- |
| **Arca (`arca-sqlite`)** | 48 ms | **21 ms** | 6.67 MB |
| **Bun (`bun:sqlite`)** | 51 ms | 41 ms | 33.78 MB |
| **Go (`go-sqlite3`)** | 66 ms | 38 ms | 13.23 MB |
| **Rust (`rusqlite`)** | **38 ms** | **21 ms** | **4.25 MB** |

### C. Compute & Crypto/Hashing (`compute_crypto/`)

Skenario: SHA-256 payload 1 MB × 100 (`4e29ad18...ea1eb56` terverifikasi identik) & CPU-bound prime counting hingga `200,000` (`17,984` bilangan prima).

| Runtime | SHA-256 (1 MB × 100) | Compute (Primes 200k) |
| :--- | :--- | :--- |
| **Arca (`arca-crypto`)** | 143 ms | 36 ms |
| **Bun (`CryptoHasher`)** | **75 ms** | 7 ms |
| **Go (`crypto/sha256`)** | 77 ms | **5 ms** |
| **Rust (`sha2` pure Rust)** | 503 ms | **5 ms** |

### D. Toolchain, Binary & Runtime Footprint (`footprint/`)

| Runtime | Cold Build | Warm Build | Binary Size | Cold Start (HTTP ready) | Idle RSS |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Arca** | 4,825 ms | 842 ms | **1,050 KB** (~1.0 MB) | 427 ms | 3.45 MB (`3,536 KB`) |
| **Bun** | — | 1,054 ms (`--compile`) | 60,768 KB (~59.3 MB) | **69 ms** | 12.39 MB (`12,688 KB`) |
| **Go** | 10,677 ms | **399 ms** | 5,414 KB (~5.3 MB) | 153 ms | 10.20 MB (`10,448 KB`) |
| **Rust** | — | 2,756 ms | 1,698 KB (~1.7 MB) | 88 ms | **2.83 MB** (`2,896 KB`) |

---

## 4. Analisis Jujur (*Engineering Trade-offs*)

### Keunggulan Arca (`v0.2026.12`)
1. **Binary Terkecil (1,050 KB):** Lebih kecil dari Rust (`1,698 KB`), ~5× lebih kecil dari Go (`5,414 KB`), dan ~58× lebih kecil dari standalone Bun (`60,768 KB`).
2. **Efisiensi RAM & Tail Latency HTTP Setara Rust:** Peak RSS HTTP Arca (`3.68 MB`) setara Rust (`3.70 MB`) — **5× lebih hemat dari Go (`18.86 MB`)** dan **8× lebih hemat dari Bun (`29.22 MB`)**, dengan `p99` terendah pada concurrency 50 (`1.865 ms`).
3. **SQLite WAL I/O Kompetitif:** Point-read `21 ms` menyamai Rust (`21 ms`) dan hampir **2× lebih cepat** dibanding Bun (`41 ms`) & Go (`38 ms`).

### Bottleneck & Rekomendasi Optimasi (`v0.2027+`)
1. **CPU-Bound Loop (`36 ms` vs `5 ms`):** AIR builder saat ini menurunkan variabel lokal `let mut` melalui `Alloca`/`Load`/`Store` di setiap iterasi dan `arca-cli build` belum menerapkan SSA `mem2reg` maupun `-O3` secara default pada C backend. **Rekomendasi:** Implementasikan pass `mem2reg` di `arca-air` + flag `-O3` default di `arca-backend`.
2. **Cold Start Server (`427 ms`):** Inisialisasi awal `App.bind` / `Router` / dyld simbol C masih memakan waktu sebelum loop `accept`. **Rekomendasi:** Lazy-init komponen middleware & aktifkan LTO pada release build.
3. **SHA-256 String Overhead (`143 ms` vs `75 ms`):** `arca_crypto_sha256_hex` memanggil `strlen()` ulang dan mengalokasikan `EVP_MD_CTX` per panggilan. **Rekomendasi:** Gunakan panjang string eksplisit & reuse `EVP_MD_CTX` berbasis TLS.
