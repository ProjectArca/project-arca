# 04 — Memory Model

- **Status:** `Implemented (v0.2026.13)`
- **Version:** `0.2026.13`
- **Related Crates & Runtime:** `arca-borrowck`, `arca/library/alloc/{arena.c,pool.c}`, `arca/library/runtime/`, `libs/arca-native/csrc/simd_mem.c`, `libs/arca-hal`

---

## Overview & Motivation

Garbage Collector (GC) memberi kenyamanan alokasi bebas, tetapi menuntut runtime background, GC pause, dan footprint memori besar (terlihat pada benchmark: runtime GC memakai idle RSS `10–13 MB` dan peak `21–46 MB`). Sebaliknya, full borrow checker dengan anotasi lifetime eksplisit (`'a`, `'static`) memperlambat penulisan aplikasi web dan CLI.

Arca memilih model **Zero-GC Hybrid Memory Architecture**: menggabungkan kepemilikan berlingkup (*guided ownership & scope drops* via `arca-borrowck` + `defer`), **Per-Request Arena**, **FrameArena 64-byte aligned**, **TLS Ring Buffers** untuk nilai sementara pendek, serta mode **`--no-std`** dengan **0 `malloc`**.

---

## Design & Semantics

### Lapisan Model Memori Arca

```text
+-------------------------------------------------------------------+
| 1. Compile-Time Guard (`arca-borrowck`)                           |
|    Validasi use-after-move, scope tracking, & deterministik `defer`|
+-------------------------------------------------------------------+
| 2. Stack / Scalar / Copy-by-Value                                 |
|    Primitif, plain enum, small struct di register / stack (zero heap)|
+-------------------------------------------------------------------+
| 3. Per-Request Arena (`arca_request_arena`)                       |
|    Web request (`arca-web`): alokasi O(1) bump chunk 16 KB ->     |
|    reset O(1) otomatis tiap `arca_web_next_request` / worker loop |
+-------------------------------------------------------------------+
| 4. Per-Frame Arena (`libs/arca-native` `ArcaFrameArena`)          |
|    Game/GUI/Vector loop: 64-byte aligned (ARM NEON SIMD ready),   |
|    `reset()` me-nolkan `used = 0` di tiap frame 60 FPS (0 leak)   |
+-------------------------------------------------------------------+
| 5. TLS Ring Buffers (`_Thread_local`) & Explicit Handles          |
|    `arca_int_to_str` (32x32B TLS), `arca_rt_extra`/`arca_web`     |
|    (8-slot TLS), + resource handle (`Database`, `ByteBuf`, dll.)  |
|    ditutup deterministik dengan `defer res.close()` / `.free()`   |
+-------------------------------------------------------------------+
| 6. Bare-Metal Mode (`--no-std` / `libs/arca-hal`)                 |
|    0 `malloc`, 0 `free`, 0 `arca_runtime.h` (`-ffreestanding`)    |
+-------------------------------------------------------------------+
```

### Invariants Kunci
1. **Zero-GC Guarantee:** Tidak ada *tracing collector* maupun *stop-the-world thread*. Idle RSS server web produksi (`http_api`) terukur `~1.9 MB` (`4.8 MB` peak pada `c=50`).
2. **Per-Request Arena Reset (`arca_request_arena_reset`):**
   - Implementasi di `arca/library/alloc/arena.c:82-95` memakai pointer `_Thread_local g_tls_request_arena` dengan ukuran chunk default `16 KB` (aligned 8-byte).
   - `arca-web` memanggil `arca_request_arena_reset()` di awal setiap request pada loop `kqueue` (`http_server.c`, `http_multicore.c`), mengembalikan `c->used = 0` di seluruh chunk tanpa membebaskan blok ke OS (`free`) pada jalur panas.
   - **Rule:** Pointer string dari `ctx.arena_str(...)` hanya valid hingga request berikutnya pada thread tersebut; data jangka panjang wajib disimpan di SQLite, map/copy heap (`arca_arena_strdup` tidak boleh dibocorkan lintas request).
3. **FrameArena SIMD-Aligned (`libs/arca-native`):**
   - `ArcaFrameArena` (`libs/arca-native/csrc/simd_mem.c:20-60`) mengalokasikan buffer 64-byte aligned dan menyelaraskan tiap alokasi ke batas 16-byte untuk vektorisasi ARM NEON (`float32x4_t`).
   - Terverifikasi pada showcase `forge-ade-proto` (120 frame 60 FPS): `used_after_reset: 0`, `peak_bytes: 4096`.
4. **TLS Ring Buffer Reentrancy (`SEC-01`):**
   - Helper C sinkron (`arca_int_to_str`, `arca_web_req_header`, `urldecode`, `arca_path_normalize`) memakai slot `_Thread_local` tetap (8 hingga 32 slot per thread), meniadakan *global static race* dan aman dipakai dalam satu ekspresi multi-argumen (`format2` / `template literal`) tanpa saling menimpa antar-thread worker.
5. **Resource Deterministik (`defer`):**
   - Handle C (`Database`, `Statement`, `Schema`, `ByteBuf`, `CborDoc`, `Regex`, `MqttClient`, `ModbusTcp`) mewajibkan `.close()` / `.free()`, dan Arca menyediakan `defer` leksikal sehingga pembersihan tetap jalan walaupun fungsi keluar lebih awal via `?`.
6. **Zero-Heap Mode (`--no-std`):**
   - Saat dikompilasi dengan `arca build --no-std`, compiler tidak menyertakan `arca_runtime.h` maupun `libc` heap allocator (`libs/arca-hal/tests/run_hal_e2e.sh` terverifikasi `0 malloc`, lulus `zig cc -ffreestanding -O2`).

---

## Trade-offs & Rejected Alternatives

- **Mengapa Arena + Guided Borrow Checker dibanding Lifetime `'a` Penuh ala Rust?**
  - *Trade-off:* Kesalahan manusia yang membocorkan handle tak tertutup atau menggunakan pointer arena lintas request tidak sepenuhnya dicegah secara matematis seperti Rust `'a`, dan fungsi pembuat string baru pada jalur non-request (`arca_strcat`) mengalokasikan buffer jangka-pendek. Sebagai gantinya, kode handler HTTP/CLI jauh lebih ringkas dan compile time `~24×` lebih cepat di clean build, sementara audit `leaks` pada `my-ai-router` dan `mini-lumbung` pasca-1.000 concurrent requests membuktikan **`0 leaks for 0 total leaked bytes`**.
- **Mengapa tidak Reference Counting (`Arc`/`Rc`) menyeluruh?**
  - *Trade-off:* Reference counting atomik berulang menambah beban cache line pada worker `SO_REUSEPORT` multi-core dan berisiko *reference cycle*; bump-pointer arena menghindari keduanya.

---

## Implementation Notes & References
- Per-Request Arena allocator: `arca/library/alloc/arena.c`
- Pool allocator: `arca/library/alloc/pool.c`
- Guided borrow/ownership analyzer: `arca/crates/arca-borrowck/src/{checker,state}.rs`
- FrameArena & SIMD: `libs/arca-native/csrc/simd_mem.c`
- Multi-core request reset: `libs/arca-web/csrc/{http_server,http_multicore}.c`
