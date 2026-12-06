# 07 — Modules, Packages & Build Cache

- **Status:** `Implemented (v0.2026.13)`
- **Version:** `0.2026.13`
- **Related Crates:** `arca-modules`, `arca-pkg`, `arca-cli/src/{deps,toolchain,toolchain_exec}.rs`

---

## Overview & Motivation

Pengelolaan paket bahasa sistem tradisional kerap menimbulkan dua masalah:
1. Duplikasi `target/` gigabyte per proyek untuk dependency yang sama.
2. Ketergantungan terhadap *supply-chain* tidak terverifikasi (*tag mutability* di Git, atau argumen injeksi CLI `git`).

Arca memisahkan secara bersih **source resolution** (`import`/`export`), **reproducible dependency fetch & lock pinning** (`arca.toml` + `arca.lock` + `~/.arca/pkg`), dan **global content-addressed artifact cache** (`~/.arca/cache`).

---

## Design & Semantics

### 1. Sintaks & Resolusi Modul (`arca-modules`)
- **Named Import:** `import { App } from "arca-web"` atau `import { get as env_get } from "std/env"`.
- **Submodule Package Import:** `import { Context } from "arca-web/context"`, `import { Migrator } from "arca-sqlite/migrator"`.
- **Relative Import:** `import { init_schema } from "./db"`.
- **Namespace Import:** `import math from "std/math"`.
- Hanya simbol dengan prefix **`export`** (`export fn`, `export struct`, `export enum`, `export interface`, `export const`) yang diekspos ke modul pengimpor. Modul `std/*` dan `core/*` di-resolve dari `library/` relatif terhadap compiler atau proyek (`find_library_root`).

### 2. Manifest (`arca.toml`), Git Fetcher & `arca.lock` Verification
```toml
[package]
name = "arca-edge"
version = "0.2027.1"
arca = "0.2026.13"
edition = "2026"

[dependencies]
arca-web = { path = "../../../libs/arca-web" }
# atau Git dependency:
# arca-mqtt = { git = "https://github.com/ProjectArca/arca-mqtt.git", tag = "0.2026.13" }
```
Saat `arca build` / `arca check` / `arca run` berjalan:
1. `find_manifest` mencari `arca.toml` (atau `Arca.toml`) terdekat dari target file.
2. Untuk dependency `git`, `arca/crates/arca-cli/src/deps.rs`:
   - Memvalidasi `valid_pkg_segment` (menolak `-`, `..`, `/`, `\`), `valid_git_url` (`https://`, `http://`, `ssh://`, `file://`, `git@`), dan `valid_git_tag`, lalu menjalankan `git clone --depth 1 --branch <tag> -- <url> ~/.arca/pkg/<name>-<tag>` (`ARCA-SEC-09`).
   - Memverifikasi commit hash Git saat ini terhadap `arca.lock`; jika SHA commit berbeda dari `arca.lock`, build **ditolak** kecuali env `ARCA_LOCK_UPDATE=1` diset secara eksplisit.
   - Mengumpulkan dependency `[c_sources]` secara transitif melalui dependency graph.

### 3. Global Content-Addressed Cache (`~/.arca/cache`) & Object Caching

```text
~/.arca/cache/   (atau $ARCA_CACHE_DIR untuk build hermetik/CI)
├── cc_version.txt          # Probe versi C compiler yang di-cache berdasar fingerprint binary
├── rt-<hash>/              # Objek C runtime per toolchain + OPT_LEVEL + header hash
├── cs-<hash>/              # Objek [c_sources] paket per isi file + flags + include headers
├── objs/out-<hash>.o       # Cache objek terkompilasi dari generated `output.c` (Track 2)
└── bins/bin-<hash>         # Cache biner tertaut akhir (instant copy pada hit penuh)
```
- `auto_trim_cache()` di `arca/crates/arca-cli/src/toolchain.rs:275-295` membersihkan otomatis entri cache yang tidak tersentuh lebih dari 14 hari.
- Penggabungan deterministic C emission (`BTreeMap`/sorted keys) + object cache memangkas **warm build `-O3`** menjadi **`162 ms`** (lebih cepat dari Go `295 ms` dan Rust `2.84 s`).

---

## Trade-offs & Rejected Alternatives

- **Mengapa Global Content-Addressed Cache (`~/.arca/cache`) dibanding folder `target/` lokal per proyek?**
  - *Trade-off:* Butuh kebersihan kunci hash yang menyertakan `compiler_version`, `SAFE_C_FLAGS`, `HARDENED_C_FLAGS`, `opt`, seluruh header, dan konten sumber agar tidak terjadi *stale cache bug*. Namun proyek lokal bebas dari folder `target/` beratus-ratus MB saat punya banyak showcase/service.
- **Mengapa Git Tag + Lockfile SHA di fase awal alih-alih Registry Paket Terpusat?**
  - *Trade-off:* Menghindari ketergantungan pada server registry publik agar `ProjectArca` bisa mengembangkan 15+ paket resmi langsung lewat GitHub, dengan `arca-pkg` tetap tersedia untuk evolusi registry terdesentralisasi berikutnya.

---

## Implementation Notes & References
- Loader modul & resolusi manifest multi-OS: `arca/crates/arca-modules/src/{loader,manifest}.rs`
- Security-hardened fetcher & `arca.lock` verification: `arca/crates/arca-cli/src/deps.rs`
- Object/binary content cache & auto-trim: `arca/crates/arca-cli/src/{toolchain,toolchain_exec}.rs`
- Panduan pengguna: [`../guides/modules-and-imports.md`](../guides/modules-and-imports.md)
