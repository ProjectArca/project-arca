# 06 — Zero-Cost C FFI & Application Boundaries

- **Status:** `Implemented (v0.2026.13)`
- **Version:** `0.2026.13`
- **Related Crates & Config:** `arca-ffi`, `arca-modules`, `arca-cli/src/deps.rs`, `arca-backend/src/c_codegen/`

---

## Overview & Motivation

Memanggil pustaka sistem dalam bahasa modern sering berhadapan dengan dua masalah ekstrem:
- **FFI lambat atau rumit** (`cgo` stack switch, JNI/N-API boxing, `unsafe` menyebar ke mana-mana).
- **Kebocoran C unsafe langsung ke logika bisnis aplikasi**, membuat aplikasi penuh pointer mentah dan mustahil diaudit.

Arca mengombinasikan **Zero-Cost Direct C ABI Calls** dengan **Batas Tegas (`0 extern fn` Rule)**: deklarasi `extern fn` diizinkan di *standard library* dan *official/third-party library wrappers*, namun **dilarang keras di kode aplikasi akhir**.

---

## Design & Semantics

### Arsitektur Batas FFI Dua Lapis

```text
+----------------------------------------------------------------------+
| Layer Aplikasi (`showcases/examples/*`, `tests/*`, App Users)        |
| WAJIB 0 `extern fn` (diaudit oleh check_arch.sh & check_sec.sh)      |
| Menggunakan API typed (`App`, `Database`, `ModbusTcp`, `MqttClient`) |
+----------------------------------+-----------------------------------+
                                   | import { ... } from "arca-sqlite"
                                   v
+----------------------------------------------------------------------+
| Layer Library (`arca/library/std/*`, `libs/*/src/*.arca`)            |
| `extern fn arca_sqlite_open(...) -> i64` + struct wrapper + `?` fail |
+----------------------------------+-----------------------------------+
                                   | direct C call (-O3 link, 0 wrapper trampoline)
                                   v
+----------------------------------------------------------------------+
| Layer Native / C Shim (`libs/*/csrc/*.c`, `arca/library/runtime/`)   |
| `[c_sources]` di `arca.toml`, OS-conditional (`files_linux`, dll.)   |
+----------------------------------------------------------------------+
```

### 1. Deklarasi `extern fn` & `declared_prototype`
- Library mendeklarasikan `extern fn symbol(arg: T) -> R`.
- Di C backend (`arca/crates/arca-backend/src/ctype.rs:124-136`), tipe parameter & kembalian di-resolve langsung dari deklarasi `extern fn` (bukan tebakan nama fungsi) menjadi prototipe C asli.
- Di jalur `-O3`, compiler C meng-inline atau memanggil fungsi C shim secara langsung tanpa *stack switch* maupun alokasi wrapper.

### 2. Konfigurasi `[c_sources]` Lintas-Platform (`arca.toml`)
`arca-modules` mendukung bundel C/Objective-C langsung serta filter OS otomatis (`DESK-01`):
```toml
[c_sources]
files = ["csrc/desk_ipc.c"]
files_macos = ["csrc/desk_macos.m"]
files_linux = ["csrc/desk_linux.c"]
files_windows = ["csrc/desk_win.c"]
include_dirs = ["csrc"]
flags = ["-O2"]
flags_macos = ["-framework", "Cocoa", "-framework", "WebKit"]
```
- Seluruh file C & header di `csrc/`, `include/`, `src/` di-hash untuk menghasilkan objek ter-cache konten di `~/.arca/cache/cs-<hash>/c_<idx>.o` (`arca/crates/arca-cli/src/toolchain.rs:193-260`).
- Flag compiler keras (`-fno-strict-aliasing`, `-fwrapv`, `-fstack-protector-strong`, `-fPIE`, dan `-D_FORTIFY_SOURCE=2` untuk `-O != -O0`) diterapkan ke semua objek C paket secara otomatis.

### 3. Penegakan `0 extern fn` pada Audit CI
- `./scripts/check_arch.sh` dan `./scripts/check_sec.sh` gagal otomatis (*hard fail*) jika menemukan `extern fn` di `showcases/examples/`, `showcases/benchmarks/`, atau `libs/*/tests/`.
- Seluruh 11 showcase aplikasi (termasuk `arca-edge`, `lumbung-s3`, `my-ai-router`, `arca-kv`, `oris-vector-db`, `forge-ade-proto`) berjalan murni dengan **0 `extern fn`**.

### 4. Auto C-Import (`arca-backend/c_import.rs`)
- Tersedia utilitas pembantu ekstrak header C di compiler (`BACK-01`); integrasi penuh binding C otomatis dari header `.h` arbitrer berada pada jalur penyempurnaan bertahap.

---

## Trade-offs & Rejected Alternatives

- **Mengapa memblokir `extern fn` di aplikasi alih-alih mengizinkannya seperti `unsafe { ... }` di Rust?**
  - *Trade-off:* Saat butuh syscall atau pustaka C baru yang belum terbungkus, pengembang harus membuat paket `[c_sources]` atau menambahkannya ke `libs/*`. Namun imbalannya jelas: setiap kode aplikasi (dan setiap kode yang dihasilkan AI Agent) tetap *type-safe*, bebas raw C casting, serta 100% portabel terhadap audit keamanan.
- **Mengapa Dynamic `dlopen` untuk pustaka opsional besar (`libpq`, `libssl` di `arca-mqtt`, WebKitGTK di Linux)?**
  - *Trade-off:* Tambahan ~20–40 baris resolver simbol di C shim, tetapi membuang ketergantungan link-time wajib bila fitur tersebut (mis. TLS/PostgreSQL/GUI) tidak dipakai di lingkungan target, sekaligus memotong *cold start* biner (`6.96 ms` karena `libssl` hanya di-`dlopen` saat `https://` / TLS benar-benar dipanggil!).

---

## Implementation Notes & References
- Manifest parser `[c_sources]` multi-OS: `arca/crates/arca-modules/src/manifest.rs`
- Cache objek `[c_sources]` & dependency C flags: `arca/crates/arca-cli/src/{toolchain,deps}.rs`
- Contoh `dlopen` lazy & shim C produksi: `libs/arca-pg/csrc/pg_shim.c`, `libs/arca-mqtt/csrc/mqtt_net.c`, `libs/arca-desk/csrc/desk_linux.c`, `libs/arca-hw/csrc/hw_linux.c`
