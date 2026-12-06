# 10 — Security Model & Hardening Invariants

- **Status:** `Implemented (v0.2026.13)`
- **Version:** `0.2026.13`
- **Related Docs & Scripts:** [`../reports/security-audit.md`](../reports/security-audit.md), [`../../SECURITY.md`](../../SECURITY.md), [`../../scripts/check_sec.sh`](../../scripts/check_sec.sh), `arca/tests/fuzz/`

---

## Overview & Motivation

Karena Arca mengkompilasi langsung ke C native dan memanggil pustaka C berkinerja tinggi (`libpq`, OpenSSL, `sqlite3`, parser HTTP/JSON biner), satu celah klasik C (*buffer overflow*, *integer overflow*, bypass auth, *command injection*) berpotensi menjadi CVE kritis.

Security model Arca dibangun atas prinsip **"Secure by Default at the Root"**: mitigasi biner, validasi protokol, *constant-time compare*, dan pembatasan input dipasang di compiler/runtime/library inti sehingga seluruh aplikasi pengguna (`0 extern fn`) otomatis mewarisi pertahanan tersebut.

---

## Design & Semantics

### 1. Threat Model & Trust Boundaries
```text
[Untrusted Inputs]                        [Trusted Enforced Core]
 - Kode sumber .arca (IDE / AI)   ------> Parser Depth<=256, loop termination guard
 - `arca.toml` git URL / `--embed-dir` -> Git `--` separator, lockfile SHA verify, C literal escape
 - HTTP requests / RESP / CBOR / MQTT --> 16KB cap, no NUL/bare LF, 1MiB RESP cap, bounds check
 - Passwords / JWT / SQL QueryBuilder --> constant_time_eq, alg:HS256+exp, strict SQL ident & ?
```

### 2. Invariants Keamanan Compiler, Toolchain & Runtime

| Domain | Invariant / Guard Aktif (`v0.2026.13`) | Lokasi Implementasi |
| :--- | :--- | :--- |
| **Binary Mitigations** | Default `-fstack-protector-strong`, `-fPIE`, `-D_FORTIFY_SOURCE=2` (`-O != -O0`); Linux: `-Wl,-z,relro,-z,now,-z,noexecstack` | `arca/crates/arca-cli/src/toolchain.rs` |
| **Codegen Hygiene** | `--embed-dir`: escape literal `\`, `"`, trigraph `?\?`, skip symlink, blokir `..`; sanitasi keyword C param | `arca/crates/arca-backend/src/targets.rs`, `c_codegen/` |
| **Parser DoS Guard** | `MAX_PARSE_DEPTH = 256` (`E0199`) + token advance check pada generic angle bracket loop (`ARCA-SEC-07`) | `arca/crates/arca-parser/src/parser/{mod,types}.rs` |
| **Supply Chain** | Blokir `-` prefix URL/tag, separator `git clone ... -- <url>`, dan verifikasi paksa commit SHA vs `arca.lock` | `arca/crates/arca-cli/src/deps.rs` |
| **C Runtime Memory** | Cek overflow `SIZE_MAX` di `str_replace_copy` & regex; tolak `\u0000`/truncated `\u` JSON; tolak `%00`/uninit stack `urldecode`; `_Thread_local` ring | `arca/library/runtime/{arca_json,arca_rt_extra,arca_string,arca_regex}.c` |
| **HTTP / Client SSRF** | `ARCA_WEB_MAX_HEAD = 16384` (`431`), tolak NUL/bare-LF/duplicate `Host`+`CL`+`TE` (`400`), blok `169.254.0.0/16` & CRLF injection | `libs/arca-web/csrc/{http_server,http_client,http_reply}.c` |
| **Crypto & Auth** | `constant_time_eq` (OpenSSL `CRYPTO_memcmp`), JWT wajib `"alg":"HS256"` & cek `exp`, `OPENSSL_cleanse` MAC buffer | `libs/arca-crypto/csrc/sign.c`, `src/` |
| **Database & Desktop** | Validasi ident strict SQL `[A-Za-z_][A-Za-z0-9_]*` + parameterized `?`/`$1`; WebView IPC via `JSON.parse` | `libs/arca-sqlite`, `libs/arca-pg`, `libs/arca-desk/csrc/` |

### 3. Continuous Security Verification Gates
1. **`./scripts/check_sec.sh`:**
   - Memeriksa `<= 400` baris/file (hard-fail), audit `0 extern fn`, menjalankan **ASan + UBSan Differential Oracle** (`arca-air-eval`), serta menjalankan **`showcases/tests/run_security_tests.sh`** (PoC `SEC-01`..`SEC-05` termasuk HTTP smuggling `431` dan `ArcaKV` OOM `1 MiB` live).
2. **`./arca/tests/fuzz/run_fuzz.sh`:**
   - 3 target fuzzer ASan+UBSan (`fuzz_json_parser`, `fuzz_http_parser`, `fuzz_lexer_parser`) berjalan jutaan iterasi (terverifikasi 0 crash setelah seluruh perbaikan).

---

## Trade-offs & Rejected Alternatives

- **Mengapa memblokir private metadata (`169.254.0.0/16`) default di `http_client.c`, namun RFC 1918 lewat env `ARCA_HTTP_BLOCK_PRIVATE=1`?**
  - *Trade-off:* Router internal lokal & pengembangan test suite (`127.0.0.1`) harus tetap berfungsi secara default tanpa konfigurasi rumit, sementara endpoint IMDS cloud (`169.254.169.254`) nyaris tidak pernah sah dipanggil oleh aplikasi dan bisa diblok permanen secara default.
- **Mengapa tidak menonaktifkan stack canary / FORTIFY agar biner lebih kecil dari `80 KB`?**
  - *Trade-off:* Stack protector + FORTIFY + PIE hanya menambah ~`1–3 KB` di ukuran biner (dari `77–79 KB` menjadi `80 KB`) dengan dampak nyaris nol pada throughput/cold start, sehingga tetap diaktifkan default untuk seluruh `arca build`.

---

## Implementation Notes & References
- Daftar 14 CVE/CWE & PoC lengkap: [`../reports/security-audit.md`](../reports/security-audit.md)
- Skrip gate otomatis: [`../../scripts/check_sec.sh`](../../scripts/check_sec.sh) & [`../../showcases/tests/run_security_tests.sh`](../../showcases/tests/run_security_tests.sh)
- Harnesses fuzzing: `arca/tests/fuzz/{fuzz_json_parser,fuzz_http_parser,fuzz_lexer_parser}.c` & `run_fuzz.sh`
