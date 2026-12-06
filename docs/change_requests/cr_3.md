# Change Request (CR-2026.12-03) — Zero-Extern App Ergonomics & LumbungS3 Refactor

## Latar Belakang Masalah
Implementasi `LumbungS3` saat ini memang berjalan, tetapi masih terasa seperti menulis C dengan sintaks `let`/`fn`:
1. Terdapat **45+ deklarasi `extern fn`** langsung di kode aplikasi (`main.arca`) yang seharusnya dienkapsulasi di `libs/*` dan `std/*`.
2. Manipulasi string masih memakai `arca_strcat(...)` bersarang dan `arca_strcmp(...) == 0`, bukan operator native `+` / `==` dan method string.
3. Handle `db`, `req`, dan `stmt` masih berupa raw `i64` (rawan tertukar di compile-time), bukan typed `struct` (`Database`, `Request`, `Statement`).
4. Terdapat bug & stub di `LumbungS3`: verifikasi presigned URL tidak mengecek signature + overflow `i32` pada timestamp milidetik, serta endpoint `/metadata`, `/tagging`, `/versions`, dan `/api/lifecycle/evaluate` belum menyentuh SQLite.

## Aturan Wajib
1. **ZERO `extern fn` DI KODE APLIKASI:** `grep -c "extern fn"` pada source code `LumbungS3` wajib menghasilkan `0`. Semua `extern fn` hanya boleh hidup di dalam `library/std/*` dan `libs/*`.
2. **ZERO STUBS / NO MOCKS:** Seluruh endpoint `LumbungS3` yang sebelumnya stub wajib terhubung ke tabel SQLite aslinya dan diuji E2E.
3. **NO REGRESSION:** `cargo test --workspace`, `cargo test -p arca-air-eval`, dan `./showcases/tests/run_all.sh` wajib PASS 100%.
4. **UPDATE DOCS:** Sinkronkan perubahan ke `docs/LANGUAGE_GUIDE.md`, `docs/MODULES_AND_IMPORTS.md`, `docs/KANBAN.md`, dan `docs/REPORT.md`.

---

## Daftar Change Request (Kerjakan Berurutan)

### CR-01 (`LANG-04`): Native String Operators (`+`, `==`, `!=`) & `std` Primitives
Hilangkan kebutuhan memanggil `arca_strcat`, `arca_strcmp`, `arca_env_get`, atau `file_*` secara manual lewat `extern fn`:
- **Compiler / C Backend:**
  - Pastikan operator `+` pada `string` meng-emit konkatenasi string (menggunakan arena/runtime helper `arca_strcat`) sehingga `"{\"id\":" + jstr(id) + "}"` valid tanpa nested call.
  - Pastikan operator `==` dan `!=` pada `string` meng-emit perbandingan nilai (`arca_strcmp(a, b) == 0`), bukan perbandingan pointer.
  - Pastikan `arca_parse_i64(s: string) -> i64` tersedia (untuk parsing timestamp milidetik tanpa overflow `i32`).
- **Standard Library (`library/std/`):**
  - Enkapsulasi helper runtime ke modul standar yang bisa di-`import`:
    - `std/string`: `len`, `starts_with`, `ends_with`, `contains`, `slice`, `split`, `from_i64`, `parse_i64`, `parse_i32`.
    - `std/fs`: `mkdir`, `exists`, `remove`.
    - `std/env`: `get`, `get_or`.
    - `std/time`: `now_ms`.
- **Verifikasi:** Tambahkan unit/integration test untuk `string + string`, `string == string`, `string != string`, dan `parse_i64` di `arca-cli` & `showcases/tests/lang_features.arca`.

### CR-02 (`PKG-02`): Typed Wrapper & Export Penuh di `libs/arca-web`, `libs/arca-sqlite`, `libs/arca-crypto`
Pastikan cross-module/package `import` dan `export` berjalan mulus agar aplikasi cukup mengimpor tipe & fungsi tingkat tinggi:
- **`libs/arca-web`:**
  - Bungkus raw handle menjadi `export struct Server`, `export struct Request`, dengan `extend` methods:
    - `Server::bind(port: i32) -> Server ! string`, `srv.next_request() -> Request`, `srv.reset_arena()`.
    - `req.method()`, `req.path()`, `req.query(key)`, `req.header(name)`, `req.body()`, `req.reply(status, content_type, body)`, `req.reply_json(status, body)`, `req.reply_err(status, msg)`, `req.reply_file(...)`, `req.write_body_file(path)`.
  - Export helper: `json_get`, `json_escape`, `url_decode`, `mime_type`, `concat_files`.
- **`libs/arca-sqlite`:**
  - Bungkus raw handle menjadi `export struct Database` dan `export struct Statement`:
    - `Database::open(path: string) -> Database ! string`, `db.exec(sql)`, `db.prepare(sql) -> Statement ! string`.
    - `stmt.bind_str(idx, val)`, `stmt.bind_i64(idx, val)`, `stmt.step() -> bool`, `stmt.col_str(col)`, `stmt.col_i64(col)`, `stmt.col_is_null(col)`, `stmt.finalize()`.
- **`libs/arca-crypto`:**
  - Export fungsi siap pakai: `sha256_hex`, `sha256_file_hex`, `uuid_v4`, `random_hex`, `b64_encode`, `b64_decode` (seluruh `extern fn` tetap internal di dalam `libs/arca-crypto`).
- **Compiler (`arca-modules` / `arca-typechecker`):**
  - Jika selama ini `extern fn` ditulis ulang di aplikasi karena keterbatasan resolusi `import` lintas-package atau `export struct`/`extend` dari dependency di `arca.toml`, perbaiki langsung di compiler sehingga `import { Server, Request } from "arca-web"` bekerja penuh end-to-end.

### CR-03 (`APP-01-FIX`): Refactor `LumbungS3` (0 `extern fn`) + Perbaikan Bug & Stub
Refactor penuh `LumbungS3` menggunakan hasil `CR-01` dan `CR-02`:
- **Clean Architecture:**
  - Hapus **seluruh** deklarasi `extern fn` dari kode `LumbungS3`; ganti dengan `import` dari `arca-web`, `arca-sqlite`, `arca-crypto`, dan `std/*`.
  - Ganti seluruh `arca_strcat(...)` bersarang dengan operator `+`, ganti `str_eq(...)` dengan `==`, dan gunakan typed `Database`, `Request`, `Statement` + `defer stmt.finalize()` + operator `?`.
- **Perbaikan Bug Keamanan (Presigned URL):**
  - Gunakan `parse_i64(exp)` (bukan `i32`).
  - Wajib validasi dua hal pada `GET /objects/:bucket/:key` saat memakai presigned URL:
    1. `time::now_ms() > exp_ms` → kembalikan `403 Forbidden` ("Presigned URL expired").
    2. `sig != expected` → kembalikan `403 Forbidden` ("Invalid signature").
- **Selesaikan Endpoint Stub (Real SQLite):**
  - `GET/PUT/DELETE /objects/:bucket/:key/metadata` → baca/tulis/hapus dari tabel `object_metadata`.
  - `GET/PUT/DELETE /objects/:bucket/:key/tagging` → baca/tulis/hapus dari tabel `object_tags`.
  - `GET /objects/:bucket/:key/versions` → query seluruh versi objek dari tabel `objects` berdasarkan `bucket_id` & `key`.
  - `POST /api/lifecycle/evaluate` → jalankan evaluasi aturan `lifecycle_rules` yang aktif dan hapus objek kadaluwarsa di SQLite + file blob terkait, lalu kembalikan jumlah aksi nyata.

---

## Kriteria Verifikasi & Laporan Akhir
Laporkan hasil dengan output asli dari perintah berikut:
1. `grep -c "extern fn" <path-ke-lumbung-s3>/src/*.arca` → wajib `0`.
2. `cargo test --workspace` & `cargo test -p arca-air-eval` → PASS 100%.
3. Skrip E2E `LumbungS3` yang memverifikasi:
   - Auth, bucket, object CRUD, multipart upload, share link.
   - Presigned URL: valid signature PASS (`200`), tampered signature FAIL (`403`), expired timestamp FAIL (`403`).
   - Metadata, tagging, versioning, dan lifecycle evaluation tersimpan & terverifikasi di SQLite.
4. Daftar commit hash terbaru per repo (`arca/`, `libs/*`, `showcases/`).