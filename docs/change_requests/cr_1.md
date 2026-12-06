# Context & Current State — ProjectArca (v0.2026.12)

Kamu sedang melanjutkan pengembangan **Arca Programming Language** beserta ekosistem library dan showcases-nya di workspace lokal ini. Seluruh fondasi Fase 1–4 sudah selesai, terverifikasi end-to-end, dan di-push:

1. **Core Compiler & Runtime (`arca/`, commit `58583ab`):**
   - C backend anti-UB (`-fno-strict-aliasing -fwrapv`) + `#line` directives + 20/20 differential oracle corpus (`arca-air-eval`) PASS.
   - CLI `zig cc` (`--cc=`), `arca.toml` (`git` deps + `[c_sources]`), ZeroVer `0.2026.12`, Global Cache (`~/.arca/cache`, auto-trim 14 hari).
   - Error Unions (`T ! E`), `interface` / `implements` / `dyn` (monomorphization + `ArcaDynFatPtr`), Per-Request Arena (`arca_arena_*` + TLS reset), `std/http` client & SSE streaming.
   - `arca-fmt` (K&R), `arca-lsp` (stdio framing + `definitionProvider`), VSCode & Tree-sitter grammars.
   - `--emit-dts`, `--embed-dir`, `--backend=wasm` (WAT), `--no-std`, dan header extractor `c_import.rs`.
2. **5 Library Independen (`libs/`):**
   - `arca-web` (`828d613`): kqueue/epoll server, HTTP parser, outbound TCP/SSE proxy.
   - `arca-sqlite` (`6812d61`): SQLite 3.54.0 amalgamation asli, WAL mode, verified 10k rows via CLI `sqlite3`.
   - `arca-crypto` (`b94d928`): OpenSSL 3.5.2 (`-lcrypto`), CSPRNG, SHA-256/HMAC, AES-256-GCM, ChaCha20-Poly1305, Ed25519, X25519.
   - `arca-desk` (`2ac6132`): macOS Objective-C asli (`NSWindow`, `WKWebView`, `WKScriptMessageHandler`).
   - `arca-native` (`f91afb9`): 64-byte aligned `FrameArena`, ARM NEON SIMD, kqueue/inotify watcher, 2D canvas, Cocoa `NSWindow`.
3. **Showcases (`showcases/`, commit `590b84a`):**
   - `examples/`: `mini-lumbung`, `my-ai-router`, `arca-notes`.
   - `tests/run_all.sh` & `playground/run_playground.sh` PASS.

---

# Aturan Kerja Ketat (Wajib Dipatuhi)
1. **ZERO STUBS / NO MOCKS:** Dilarang menulis fungsi C atau Arca dummy. Semua implementasi harus memanggil API/library C asli dan diverifikasi dari luar proses.
2. **NO REGRESSION:** Sebelum commit, wajib pastikan `cargo test --workspace` (termasuk `arca-cli`), `cargo test -p arca-air-eval`, dan `./showcases/tests/run_all.sh` tetap PASS 100%.
3. **INDEPENDENT REPOS:** Ingat bahwa `arca/`, `libs/*`, dan `showcases/` adalah repo Git terpisah. Commit di masing-masing repo secara rapi dan atomik.

---

# Misi Sprint Berikutnya: Hardening & Production Readiness

Kerjakan 4 target berikut secara berurutan. Jangan lompat ke target berikutnya sebelum target saat ini terverifikasi lulus:

### Target 1: Real Post-Quantum Cryptography di `libs/arca-crypto`
OpenSSL 3.5.2 sudah mendukung PQC secara native. Pastikan `libs/arca-crypto` tidak hanya memakai Ed25519/X25519:
- Implementasikan **ML-DSA-65** (FIPS 204) di `csrc/sign.c` dan **ML-KEM-768** (FIPS 203) + **Hybrid X25519+ML-KEM-768** di `csrc/kem.c` menggunakan API `EVP_PKEY` asli dari OpenSSL 3.5.2.
- Tambahkan test di `showcases/tests/crypto_kat.arca`: generate keypair ML-DSA-65 → sign → verify (PASS) → tamper 1 byte (FAIL); serta ML-KEM-768 encapsulate/decapsulate menghasilkan shared secret yang identik byte-per-byte.

### Target 2: Integration Tests Penuh untuk `arca-cli`
Saat ini `cargo test --workspace` masih menggunakan `--exclude arca-cli`.
- Perbaiki dan tambahkan integration tests di `arca/crates/arca-cli/tests/` untuk menguji:
  1. `arca build` & `arca run` dengan `--cc=zig` (atau fallback compiler).
  2. Resolusi `arca.toml` (`[c_sources]` dan local/git dependencies) serta pembuatan artefak di `~/.arca/cache`.
  3. `--emit-dts` menghasilkan file `.d.ts` valid dan `--embed-dir` berhasil membundel file statis.
  4. `--backend=wasm` menghasilkan `.wat` valid.
- **Verifikasi:** `cargo test --workspace` (tanpa `--exclude`) harus PASS 100%.

### Target 3: Concurrency Stress Test & Memory Leak Audit (`arca-web` + `mini-lumbung` + `my-ai-router`)
Buktikan bahwa **Per-Request Arena** dan `kqueue`/`epoll` server aman di bawah beban nyata:
- Buat skrip `showcases/tests/stress_test.sh` yang menjalankan `mini-lumbung` dan `my-ai-router`, lalu menembak minimal **1.000 concurrent requests** (mix `POST`/`GET` + SSE streaming).
- Jalankan audit memory leak (gunakan ASan/LSan atau `leaks` di macOS) dan pantau RSS memory sebelum vs sesudah 1.000 request.
- Perbaiki jika ada file descriptor leak, socket hang, atau arena reset bug yang ditemukan.

### Target 4: LSP Auto-Completion & `arca-desk` IPC Round-Trip Test
- Di `arca/crates/arca-lsp`: tambahkan dukungan `completionProvider` dasar (member/field completion setelah tanda titik `.` dan keyword/symbol lokal).
- Di `showcases/examples/arca-notes`: pastikan ada automated test untuk jalur IPC JS ↔ Arca ↔ SQLite (save note → read note → delete note) agar fungsi desktop app teruji tanpa harus klik manual setiap kali.

---

# Format Laporan Akhir
Setelah selesai, laporkan ringkas:
1. Daftar commit baru per repo (`arca/`, `libs/*`, `showcases/`).
2. Output asli dari perintah verifikasi (`cargo test --workspace`, ML-DSA/ML-KEM test, stress test RSS memory, dan `run_all.sh`).
3. Jika ada kendala atau limitasi OS/compiler yang ditemukan, tulis secara jujur.