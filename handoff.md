# Handoff — Sesi ForgeADE (Audit CR-2026.12-03 + LANG-04)

Tanggal: 2026-12-06 · Branch: `main` · Workspace: `/Users/lutfiikbalmajid/hasdev/project-arca`

## Ringkasan
Membaca codebase + docs + CR (cr_1..cr_4), lalu eksekusi CR-2026.12-03. Task 1–3 (audit, LANG-04, std modules) **selesai & terverifikasi hijau**. Task 4–7 (PKG-02, APP-01-FIX, verifikasi penuh, docs/commits) **belum dikerjakan**.

## ✅ Selesai

### 1. Audit inti (temuan kunci)
- String `+`/`==`/`!=` **sudah native**: C backend `crates/arca-backend/src/lib.rs:703-728` (`==`→`arca_strcmp(...)==0`, `+`→`arca_strcat`); oracle `crates/arca-air-eval/src/lib.rs:547-549`.
- `arca_parse_i64` **belum ada**; `arca_parse_int` i32-only (`library/runtime/arca_runtime.c:69`), `arca_int_to_str` i32-only — akar bug overflow presign.
- `std/*` (28 modul) ada tapi **tidak di-load dari file**; simbol berasal dari prelude `crates/arca-typechecker/src/env.rs` + tabel `crates/arca-stdlib/src/lib.rs:94-101`. Resolver hanya resolve import `'.'`-relatif (`resolver.rs:128-135`).
- Bug rekursi tak berujung di `library/std/time.arca` (`now()` memanggil dirinya) — sudah dibetulkan.
- Typechecker TIDAK mengenal `arca_web_*`/`arca_sqlite_*`/`arca_crypto_*`; app kompilasi karena extern fn-nya sendiri. Inilah akar pengulangan extern di semua app.
- Libs (arca-web/sqlite/crypto) sudah typed (struct+extend); gap: constant-time compare, b64/uuid belum diekspos (shim C sudah ada di csrc).
- Resolver deps CLI hanya `git` (`parse_git_dependency`, main.rs:198-205, clone ke `~/.arca/pkg`) — belum ada `path` deps.

### 2. LANG-04 (green, corpus 21/21→23/23)
- `library/runtime/arca_runtime.h/.c`: tambah `int64_t arca_parse_i64(const char*)` (strtoll); `arca_int_to_str` diperluas ke i64 (`%lld`).
- `env.rs` (~101): registrasi `__arca_parse_i64`, `arca_parse_i64`, `parse_i64`.
- `crates/arca-air-eval/src/lib.rs:378`: arm oracle `"__arca_parse_int" | "__arca_parse_i64" | "arca_parse_i64"`.
- `crates/arca-backend/src/lib.rs`: daftar intrinsic (:198-203) + arm emit `__arca_parse_i64` → `arca_parse_i64(...)` (samping arm `__arca_parse_int`, ~:908). **Penting:** tanpa arm emit ini gagal link (implicit declaration) — corpus 17 lolos karena arm lama.
- Test baru: `arca/tests/corpus/21_parse_i64.arca` (jaga komentar dalam file tidak boleh diawali digit/`[`/`-`/`"` — dianggap expected output).
- Perbaikan cache stale: `crates/arca-air-eval/tests/oracle_corpus.rs` — arsip `libarca_runtime_san.a` kini content-hashed FNV-1a (`libarca_runtime_san_{hash}.a`) via `runtime_sources_hash()`; sebelumnya `.a` lama permanent menyebabkan link gagal setelah runtime berubah.

### 3. LANG-04b std modules (green, corpus 23/23)
- Runtime: `int64_t arca_unix_ms(void)` (CLOCK_REALTIME, epoch ms — untuk presign expiry; `arca_time_ms` lama = monotonic, tidak cocok expiry).
- Registrasi typechecker `unix_ms`/`arca_unix_ms` di env.rs (awalnya lupa `.clone()` → error E0382, sudah diperbaiki), arm oracle air-eval, arm emit backend (`unix_ms|arca_unix_ms` di samping `Instant.now` ~:868).
- `library/std/time.arca`: rekursi dibetulkan (`now()`→`arca_time_ns()`, `elapsed_ms/ns` aritmetika nyata), tambah `unix_ms()`, `sleep()`.
- `library/std/fs.arca`: `File.handle` c_void_ptr→i64; `extend File { open/close }` di-wire ke `arca_fs_open/arca_fs_close`.
- Test baru: `arca/tests/corpus/22_unix_ms.arca`.

## Verifikasi yang sudah jalan (semua hijau)
- `cargo test -p arca-cli --test language_test` → 23/23 corpus
- `cargo test -p arca-air-eval --test oracle_corpus` → differential oracle ok
- `cargo check -p arca-typechecker -p arca-air-eval -p arca-backend` bersih
- Binary CLI: `arca/target/debug/arca-cli` (bukan `arca`)

## ⏳ Belum dikerjakan (urutan eksekusi berikutnya)

### 4. PKG-02 (docs/change_requests/cr_3.md)
- **CR-02 inti:** `import { Server } from "arca-web"` end-to-end. Rencana yang sudah disepakati: CLI merge deklarasi AST dependency ke program utama sebelum typecheck (deps sudah ter-link via `[c_sources]` transitif; yang kurang hanya deklarasi `.arca`). Titik masuk: pipeline `run`/`build` CLI (`main.rs:678/804`), resolver dep `main.rs:196-250`.
- Tambah dukungan `path = "..."` deps di `crates/arca-modules/src/manifest.rs` (`parse_git_dependency` :146 hanya `git`) agar E2E monorepo tanpa jaringan (URL git di toml showcase kemungkinan tidak bisa di-clone).
- arca-crypto: ekspos `b64_encode/b64_decode/uuid_v4/random_hex` (shim C sudah ada di csrc/) + tambah `ct_eq` constant-time compare (untuk verifikasi presign). Ikuti pola struct+extend `Digest` di `libs/arca-crypto/src/hash.arca`.

### 5. APP-01-FIX — LumbungS3 (712 baris, 45+ extern → 0 extern)
- Refactor ke modul ≤400 baris/file (aturan cr_4: **file baru/edit ≤400 baris**, `extern fn` dilarang di app code).
- Fix presign GET: signature dihitung tapi **tidak pernah diverifikasi** + overflow i32 (sudah ada `arca_parse_i64`).
- Metadata/tagging/versions & lifecycle evaluate masih stub → real SQLite (libs/arca-sqlite: Database/Statement/Row/Transaction/pool).
- Perhatikan: arena reset per-request, `reply_headers`, pola handler `libs/arca-web/src/*.arca`.

### 6. Verifikasi penuh
- `cargo test --workspace` (catatan cr_1: saat ini `--exclude arca-cli`; language test jalan eksplisit).
- E2E showcases (`showcases/tests/run_all.sh`), `grep -rn "extern fn" showcases/examples/lumbung-s3/src` = 0.

### 7. Docs & commit atomik per repo
- KANBAN/REPORT/board_tasks.json belum di-update; commit terpisah: arca (compiler), libs/arca-crypto, showcases. Perubahan arca belum di-commit; docs/change_requests/*.md sudah staged (cr_1..3) + cr_4.md untracked.

## Catatan environment
- `rbenv` warning di zprofile — abaikan.
- Cache runtime CLI `~/.arca/cache` meng-hash isi source → aman stale; cache oracle sudah diperbaiki via hash.
- Deps showcase ter-cache di `~/.arca/pkg/`.
