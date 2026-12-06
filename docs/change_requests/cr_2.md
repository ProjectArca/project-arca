# Change Request (CR-2026.12-02) — ProjectArca

## Konteks
Seluruh target Fase 1–4 telah selesai dan diverifikasi (`cargo test --workspace` PASS, 20/20 oracle corpus PASS, PQC OpenSSL 3.5.2 PASS, `stress_test.sh` PASS, dan dokumentasi di `docs/` sudah sinkron).

## Aturan Wajib
1. **Zero Stubs / No Mocks:** Semua fitur harus berjalan nyata dan diverifikasi via test end-to-end.
2. **No Regression:** Wajib pastikan `cargo test --workspace`, `cargo test -p arca-air-eval`, dan `./showcases/tests/run_all.sh` tetap PASS 100%.
3. **Update Docs & Kanban:** Setiap CR yang selesai wajib di-update di `docs/KANBAN.md`, `.forge/board_tasks.json`, dan `docs/REPORT.md`.

---

## Daftar Change Request (Kerjakan Berurutan)

### CR-01 (`PKG-01`): Git Dependency Fetcher Otomatis & `arca.lock`
Saat ini `arca.toml` sudah mem-parsing `[dependencies]` berbasis Git URL, tetapi belum mengunduh otomatis.
- Implementasikan fetcher otomatis di `arca-modules` / `arca-cli` (atau `arca-pkg`):
  - Saat `arca build` / `arca run` menemukan dependency `{ git = "...", tag = "..." }`, otomatis jalankan `git clone --depth 1 --branch <tag>` ke Global Store `~/.arca/pkg/<repo>-<tag>/` (skip jika sudah ada di cache).
  - Resolusi `[c_sources]` dari masing-masing dependency agar otomatis ikut ter-compile dan ter-link.
  - Generate file `arca.lock` berisi URL, tag, dan commit hash untuk build yang deterministik.
- **Verifikasi:** Buat integration test di `arca-cli` yang meng-compile proyek dengan dependency dari repo Git (atau local git repo) dan memastikan artefak tersimpan di `~/.arca/pkg` serta `arca.lock` terbentuk.

### CR-02 (`LANG-03`): Operator Propagasi Error (`?`) untuk `T ! E`
Untuk meningkatkan ergonomi Error Unions sebelum porting proyek besar:
- Tambahkan dukungan postfix operator `?` pada ekspresi bertipe `T ! E` di lexer, parser, typechecker, dan C backend (jika error, langsung early-return error; jika ok, unwrap nilai `T`).
- Jika `T` dan `E` bertipe sama (misal `string ! string`), pastikan ada mekanisme yang tidak ambigu (misal `fail("msg")` atau `Err("msg")` di return error).
- Update `docs/LANGUAGE_GUIDE.md` dan tambahkan test case di `showcases/tests/lang_features.arca`.

### CR-03 (`AUDIT-01`): Audit Memory Leak (`leaks`) pada `mini-lumbung`
Pada laporan sebelumnya, RSS `mini-lumbung` naik dari `2944 KB` ke `5344 KB` setelah 1.000 concurrent requests.
- Jalankan macOS `leaks` pada proses `mini-lumbung` setelah 1.000 concurrent requests (`stress_test.sh`) untuk memastikan kenaikan RSS murni berasal dari SQLite WAL page cache dan bukan memory/FD leak di `arca-web` atau `arca-sqlite`.
- Jika ditemukan leak, perbaiki langsung di C shim terkait.

### CR-04 (`APP-01`): Porting MVP `LumbungS3` Menggunakan `arca.toml` Git Deps
Mulai dogfooding nyata `LumbungS3` di repo/folder terpisah (atau `showcases/examples/lumbung-s3`):
- Gunakan `arca-web`, `arca-sqlite`, dan `arca-crypto` melalui `[dependencies]` di `arca.toml` (menguji langsung hasil `CR-01`).
- Fitur MVP:
  - Bucket management (`PUT /:bucket`, `GET /`).
  - Object upload/download/delete (`PUT /:bucket/:key`, `GET /:bucket/:key`, `DELETE /:bucket/:key`) dengan verifikasi checksum SHA-256 (`ETag`) dan metadata tersimpan di SQLite WAL.
  - Gunakan operator `?` (`CR-02`) untuk error handling yang bersih.
- **Verifikasi:** Tambahkan skrip E2E test (`curl` create bucket → upload file → download & bandingkan checksum `shasum -a 256` → delete → cek SQLite).

---

## Format Laporan Akhir
Laporkan ringkas:
1. Commit hash terbaru per repo (`arca/`, `libs/*`, `showcases/`).
2. Bukti output verifikasi untuk `CR-01`, `CR-02`, `CR-03` (`leaks` report), dan `CR-04`.