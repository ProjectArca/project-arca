# Arca Modules, Imports, Exports, `arca.toml` & CLI Guide

---

## 1. `import` & `export` Syntax

### Named Import
```arca
import { serve, Request, Response } from "std/http"
import { open, exec } from "./db"
```

### Namespace Import
```arca
import http from "std/http"
import crypto from "arca-crypto"
```

### Export Declarations
Gunakan keyword `export` sebelum `fn`, `struct`, `interface`, `enum`, atau `const` agar simbol dapat diimpor oleh modul lain:
```arca
export struct Config {
    port: i32
    host: string
}

export interface Storage {
    fn put(self, key: string, val: string) -> i32
}

export fn default_port() -> i32 {
    8080
}
```

---

## 2. Standard Library Modules (`library/`)
| Layer | Modul | Kegunaan |
| :--- | :--- | :--- |
| **`core`** (`no_std`) | `cmp`, `convert`, `encoding`, `fmt`, `hash`, `iter`, `math`, `mem`, `option`, `panic`, `ptr`, `result`, `string` | Primitif bare-metal, WASM, & allocator dasar |
| **`std`** | `alloc`, `async`, `collections`, `compress`, `config`, `env`, `fs`, `io`, `iterator`, `json`, `log`, `math`, `net`, `os`, `path`, `process`, `random`, `reflect`, `string`, `sync`, `task`, `testing`, `thread`, `time` | CLI, system tools, I/O, work-stealing concurrency |
| **`std/web` & AI** | `std/http` (server + client + SSE), `std/ai` | Web API, LLM router, streaming |

---

## 3. Konfigurasi Proyek (`arca.toml`)
```toml
[package]
name = "mini-lumbung"
version = "0.2026.12"
arca = "0.2026.12"
edition = "2026"

[dependencies]
arca-web = { git = "https://github.com/ProjectArca/arca-web", tag = "0.2026.12" }
arca-sqlite = { git = "https://github.com/ProjectArca/arca-sqlite", tag = "0.2026.12" }
arca-crypto = { git = "https://github.com/ProjectArca/arca-crypto", tag = "0.2026.12" }

# Opsional: bundel kode C/Objective-C langsung ke build pipeline
[c_sources]
files = ["vendor/sqlite3.c", "csrc/shim.c"]
include_dirs = ["vendor", "csrc"]
flags = ["-DSQLITE_THREADSAFE=1", "-O2"]
```
*(Parser mendukung `arca.toml` maupun `Arca.toml` untuk kompatibilitas proyek lama.)*

---

## 4. Global Content-Addressed Cache (`~/.arca/cache`)
- Artefak runtime (`arca_runtime.o`, `http.o`, `socket.o`, `arena.o`) dan objek `[c_sources]` di-cache berdasarkan hash konten di `~/.arca/cache/` agar proyek tidak membengkak dengan folder `target/` per proyek.
- `arca build` menjalankan `auto_trim_cache()` untuk menghapus entri cache yang tidak tersentuh > 14 hari.

---

## 5. Referensi Perintah CLI (`arca`)
| Perintah | Deskripsi |
| :--- | :--- |
| `arca version` | Cetak versi compiler (`0.2026.12`) & target arch |
| `arca init <nama>` | Buat skeleton proyek baru (`arca.toml` + `src/main.arca`) |
| `arca check <file>` | Jalankan lexer, parser, HIR, typechecker & borrowchecker |
| `arca run <file>` | Compile via `zig cc` (atau `--cc=cc`) + `~/.arca/cache` lalu jalankan |
| `arca build <file>` | Build native binary (`build/output`) & C (`build/output.c`) |
| `arca build <file> --backend=wasm` | Emit modul WebAssembly Text (`build/output.wat`) |
| `arca build <file> --no-std` | Emit freestanding C tanpa `arca_runtime.h` (`-ffreestanding`) |
| `arca build <file> --emit-dts` | Hasilkan TypeScript bindings (`build/api.d.ts`) |
| `arca build <file> --embed-dir=dist` | Tanamkan aset statis `dist/` ke dalam binary C (`arca_embedded_asset`) |
| `arca test <dir>` | Jalankan test suite Arca |
| `arca fmt <file>` | Format source code Arca |
| `arca lsp` | Jalankan Language Server (`Content-Length` stdio JSON-RPC 2.0) |
