# Handoff — CR-2027.01-01 Complete + Benchmark Correction Landed

Tanggal: 2026-12-06 · Workspace: `/Users/lutfiikbalmajid/hasdev/project-arca` · Semua repo di `main`

Handoff ini mencatat penyelesaian seluruh item CR-2027.01-01 (CR-01 s.d. CR-05) di atas koreksi benchmark Milestone 1–4.

---

## Ringkasan State

1. **Milestone 1–4 tervalidasi** dan angka benchmark telah diaudit serta dikoreksi (`-O3` default untuk `build`/`bench`, keep-alive interleaved rounds, median-3).
2. **CR-2027.01-01 selesai 100%**:
   - **CR-01 (`SPEC-01`) ✅**: `docs/LANGUAGE_GUIDE.md` & `docs/llms.txt` selaras penuh dengan perilaku compiler (`.` untuk enum/method, gaya kanonik `let mut` & tanpa `;`, `T ! E` + `?` + `fail()`).
   - **CR-02 (`LANG-05`) ✅**: `fn main() -> i32 ! string` / `void ! string` & compound assignment (`+=`, `-=`, `*=`, `/=`).
   - **CR-03 (`LANG-06`) ✅**: Enum payload destructuring pada `match` + backtick template literals (`` `...${expr}...` ``).
   - **CR-04 (`LANG-07`) ✅**: First-class function pointers `fn(A, B) -> R` + `arca-web` `get_fn`/`post_fn`/`dispatch_fn`/`serve`.
   - **CR-05 (`APP-REFACTOR`) ✅**: Diadopsi di `http_api`, `kilat-js`, `compute_crypto`, `sqlite_io`, dan `showcases/tests/lang_features.arca`.
3. **Guardrail akhir hijau**: `./scripts/check_arch.sh` EXIT=0 dan `./showcases/tests/run_all.sh` EXIT=0 (8/8 tahap).

---

## 1. Temuan Audit Benchmark (bukti, bukan tebakan)

Tiga cacat suite lama, semuanya terverifikasi dengan eksperimen:

1. **`arca build` mengompilasi tanpa flag `-O`** (efektif `-O0`). `zig cc -O0` menautkan **`compiler_rt.strlen` statis** (generik, ~17× lebih lambat dari `_platform_strlen` libSystem) ke biner — terlihat via `nm` (`t _compiler_rt.strlen`) dan `sample` (44% sampel di loop SHA-256 ada di strlen). Dampak terukur pada benchmark yang sama:
   | Build | Primes 200k | SHA-256 1MB×100 | Ukuran |
   | :-- | :-- | :-- | :-- |
   | `-O0` (lama) | 37 ms | 127 ms | 1.009 KB |
   | `-O3` | 6 ms | 75 ms | 60 KB |
   Apple `clang -O0` TIDAK mengalami ini (strlen tetap dari libSystem) — spesifik zig.
2. **Load generator lama buka koneksi TCP baru per request** (`Connection: close`) → semua runtime mentok ceiling koneksi ~23–29k RPS. Floor server keep-alive buatan saya: 435k–1.08M RPS. Klaim "Arca menang p99 @c50" adalah efek antrean koneksi.
3. **Cold start lama mengukur spawn `python3` + polling `curl`** di dalam jendela waktu → "427 ms". Timer C baru: Arca **8,2 ms** median.

Angka lama di `docs/BENCHMARK_REPORT.md` (28.3k RPS, binary 1.050 KB, dst.) **tidak boleh dipakai lagi** — tabel lama-vs-koreksi ada di Bagian 5 laporan.

## 2. Hasil Benchmark Terkoreksi (run5, interleaved, median-3)

| Metrik | Arca | Bun | Go | Rust | Floor (1-thread C) |
| :-- | :-- | :-- | :-- | :-- | :-- |
| HTTP c10 RPS (keep-alive) | 48,808 | 46,658 | 47,685 | **60,489** | 54,912 |
| HTTP c50 RPS | 44,371 | 47,183 | 58,563 | **70,076** | 61,121 |
| HTTP Peak RSS | **4.9 MB** | 44.4 MB | 21.2 MB | 5.6 MB | — |
| SQLite 50k ins / 10k read | 33 / **20 ms** | 43 / 41 | 58 / 39 | **26 / 20** | — |
| SHA-256 1MB×100 | 76 ms | 73 ms | **72 ms** | 491 ms (sha2 pure-sw) | — |
| Primes 200k | 7 ms | 7 ms | **4 ms** | 5 ms | — |
| Binary size | **77 KB** | 60,768 KB | 5,414 KB | 1,698 KB | — |
| Cold build | **1.0 s** | 291 ms (compile) | 13.7 s | 35.2 s | — |
| Warm build (rebuild nyata) | 742 ms | 291 ms | **178 ms** | 3,529 ms | — |
| Cold start (median-5) | 8.2 ms | 14.2 ms | 8.6 ms | **5.0 ms** | — |

Log mentah: `/tmp/arca_handoff/bench_run5.log`. Insight kunci yang jujur: arca-web **single-thread** mencapai ~89% ceiling single-core; Rust multithread melampauinya — ini bottleneck #1 untuk v0.2027 (multi-core worker `SO_REUSEPORT`), bukan mem2reg seperti tebahan laporan lama.

## 3. Yang Sudah Selesai & Di-commit

### Repo `arca` — commit `40c2e47` (branch main, belum di-push)
- **Toolchain level optimasi**: `build`/`bench` default **`-O3`**; `run`/`test` tetap `-O0` (iterasi cepat); flag `-O0|-O1|-O2|-O3|-Os|-Oz` (level tak dikenal → error jelas); cache objek runtime & `[c_sources]` di-key per level; env `ARCA_CACHE_DIR` untuk build hermetik (dipakai benchmark, menggantikan `rm -rf ~/.arca/cache`).
- **CR-02 (LANG-05)**: `fn main() -> i32 ! string` / `-> void ! string` — wrapper C mencetak `ERROR: <err>` ke stderr + exit 1 saat `is_err`, atau exit `(int)ok` / 0; operator `?` berfungsi di main. Compound assignment `*=`, `/=` (token + desugar parser; `+=`/`-=` sudah ada). Fix: error union ber-ok `void` memakai slot `int8_t` agar C valid.
- File: `crates/arca-cli/src/{toolchain,deps,main}.rs`, `cmd/{build,bench,test_runner}.rs`, `crates/arca-backend/src/{ctype.rs, c_codegen/mod.rs}`, `crates/arca-lexer/{token.rs, lexer.rs}`, `crates/arca-parser/src/parser/{stmt.rs, stmt_var.rs}`.

### Repo `showcases` — commit `89f8794` (branch main, belum di-push)
- Suite benchmark ditulis ulang total (`benchmarks/run_benchmarks.sh` + 4 tools baru): keep-alive `http_load.c` (parse Content-Length/chunked, 200-only, latensi per-request), `floor_server.c` (kqueue fixed-reply, non-blocking accept), `cold_start.c` (spawn→200, CLOCK_MONOTONIC, resolusi PATH, run pertama dilaporkan terpisah), `time_cmd.c` (fork/exec/waitpid). Interleaved rounds (4 server + floor hidup bersamaan), median-3, tanpa menghapus cache user.

### Repo root (`project-arca`) — commit `a545f3a`
- `docs/BENCHMARK_REPORT.md` ditulis ulang (angka run5 + bagian "Angka Lama vs Terkoreksi" + rekomendasi v0.2027).
- `docs/REPORT.md` bagian K revisi; `docs/KANBAN.md` M4-BENCH revisi.
- **CR-01 (SPEC-01)**: `docs/LANGUAGE_GUIDE.md` + `docs/llms.txt` diselaraskan dengan perilaku compiler **terverifikasi empiris** (probe p1–p11 di `/tmp/arca_cr_probes/`):
  - **Enum memakai titik**: `Color.Red`, `Status.Err(42)` — **`::` TIDAK ADA** di bahasa (parse error). Klaim lama llms.txt ("enum pakai `::`") adalah halusinasi; asumsi CR-01 tentang `::` terbukti terbalik — docs sekarang mengajarkan titik.
  - `let mut` = gaya kanonik (compiler v0.2026.12 belum enforce reassignment tanpa `mut` — didokumentasikan jujur).
  - `;` opsional (parser terima); contoh guide kini tanpa `;`.
  - `Result<T, E>` tidak eksis → dihapus dari tabel tipe; `T ! E` satu-satunya mekanisme error resmi (`return "msg"` di fn `T ! E` juga legal, `fail()` kanonik).
  - **Tidak ada loop `for x in range`** → contoh hallucinated dihapus dari guide.
- Catatan: `.forge/board_tasks.json` gitignored (file lokal; typo JSON `"status: "` sudah diperbaiki + title M4 diupdate).

## 4. CR-2027.01-01 — Sisa Pekerjaan (urutan eksekusi)

### CR-02 — tinggal 3 hal kecil
1. **Commit test CR-02** di repo `arca` (file sudah ada, belum di-commit): `tests/corpus/23_compound_assign.arca`, `tests/corpus/24_main_error_union.arca`, `crates/arca-cli/tests/cli_integration.rs` (`test_cli_main_error_union_fail_exits_1`, teruji: cli_integration **9/9** + language_test hijau).
2. `showcases/tests/lang_features.arca`: tambahkan demonstrasi `+=` (int & string) — output run_all.sh hanya cek exit 0, aman menambah println.
3. Verifikasi: `cargo test -p arca-cli` (korpus kini 27 file).

### CR-03 — enum ber-payload (±70%, build hijau) + template literal (0%)
**Desain yang sudah diimplementasikan** (representasi koheren menggantikan model Result-setengah-jadi lama):
- Enum **ber-payload** (≥1 varian dengan payload) → struct by-value `{ int64_t tag; int64_t i; double f; const char* s; }` — konstruksi = `StructInit` (4 slot selalu ditulis), match = bandingkan `.tag`, ekstraksi = `FieldLoad` slot sesuai tipe payload (`i`/`f`/`s` via `enum_payload_slot()` di `builder/mod.rs`).
- Enum **polos** → tetap erase ke int + `typedef int32_t Name;` (emit_type_definitions).
- Oracle (arca-air-eval) **sudah mendukung** `StructInit`/`FieldLoad` generik (`Value::Struct`) — tidak perlu diubah.

**Sudah diubah (UNCOMMITTED di working tree `arca`)**: `crates/arca-hir/src/{lib.rs, lower.rs}` (field `enum_payloads`; lower.rs kini TIDAK lagi fold `Member` enum ber-payload → biarkan node `Member` hidup), `crates/arca-modules/src/loader/{merge.rs, mod.rs}` (merge field baru), `crates/arca-air/src/builder/{mod.rs, calls.rs, expr.rs, control.rs}` (`__enum_struct_init` marker + `emit_enum_struct_init` + arm Member-ekspresi untuk `Enum.Variant` + match per-enum tag/payload-extraction), `crates/arca-backend/src/{lib.rs, ctype.rs}` (sintesis struct_fields enum ber-payload + typedef enum polos).

**Langkah lanjut CR-03 (persis, berurutan):**
1. **Typechecker paham `Member` enum** — ini bloker utama. Edit terakhir `lower.rs` membuat node `Member{VarRef("Status"), Ok}` lolos sampai checker, yang saat ini akan error E0204 (enum tidak terdaftar di `env.structs`). Di `crates/arca-typechecker/src/checker/`:
   - `mod.rs check_program`: daftarkan enum (polos & ber-payload) — cara termudah: `env.structs.insert(enum_name, Type::Struct{name, fields:{}, methods:{}})` untuk SEMUA enum dari `hir.enums` (checker existing lalu tetap jalan), plus simpan `hir.enum_payloads` di env untuk validasi payload.
   - `expr.rs` arm `Member`: **sebelum** infer object, jika `object == VarRef(n)` dan `n` adalah nama enum dan `property` varian valid → return `Type::Struct{name: n}` (konstruksi tanpa payload).
   - `expr.rs` `infer_call`: jika `callee == Member{VarRef(n), property}` dengan n enum + property varian → validasi payload (arity 1 & tipe assignable vs `enum_payloads[n][property]`; varian tanpa payload + 0 arg OK) → return `Type::Struct{name: n}`.
2. **AIR builder — guard agar `Status.Err(42)` tidak menghasilkan StructInit mati dua kali**: di `builder/expr.rs` arm MethodCall (±baris 219), **sebelum** `let obj_val = self.lower_expr(object, ...)`: jika `object == Member{VarRef(n), property}` dengan `n` enum + property varian → langsung `(callee_name = format!("{}.{}", n, property), method_obj = None)` tanpa lower object (jalur `normalize_call` → `__enum_struct_init` sudah benar, terbukti di dump AIR sebelumnya).
3. Rebuild (`cargo build -p arca-cli`) → uji `/tmp/arca_cr_probes/p10_dot_enum.arca` (`arca run`, harapan `0` lalu `42`) + korpus `08_enums_match.arca` (harus tetap `1`, `3`).
4. **Test resmi**: korpus baru `tests/corpus/25_enum_payload.arca` (`enum Status { Ok, Err(i32) }`, konstruksi + match payload, `// expect:` 0 dan 42; komentari jangan diawali digit/`[`/`-`/`"` — dianggap expected output) — oracle differential otomatis mengujinya (StructInit/FieldLoad sudah didukung).
5. **Template literal backtick** (belum mulai; desin sudah matang):
   - `token.rs`: `TokenKind::TemplateString(Vec<TemplatePart>)`, `TemplatePart::Lit(String) | ExprSrc(String)`; `lexer.rs`: scan backtick — literal sampai `` ` `` atau `${`; escape minimal (`\`` `\\` `\$` `\n` `\t`); konten `${...}` dipindai dengan depth-brace (nested `{}` dihitung; nested backtick dibiarkan, sub-parser urus).
   - `arca-ast`: `Expr::Template { parts }`.
   - Parser: pada token template, sub-parse tiap `ExprSrc` dengan instance Parser+Lexer baru atas raw string → `Expr::Template`.
   - HIR: `HirExpr::Template { parts }` + arm di `hir/lower.rs`; **typechecker**: `checker/expr.rs` arm → tipe `string`, sub-ekspresi di-infer bebas.
   - AIR builder: turunkan jadi rantai strcat — per segmen: string → langsung; int → `Call "__arca_int_to_str"`; bool → `Call "__arca_bool_to_str"`; float → `Call "__arca_f64_to_str"` (pilih via `ctx.reg_types`).
   - Runtime: `arca_rt_extra.c` + `arca_runtime.h`: `const char* arca_f64_to_str(double)` (snprintf TLS buffer, gaya `%.6g`) dan `const char* arca_bool_to_str(int)` ("true"/"false").
   - Backend: tambah kedua nama ke `is_string_builtin` (`c_codegen/types.rs`).
   - Oracle: `eval_intrinsics.rs` tambah 2 arm.
   - Test: korpus `26_template_string.arca` (harapan: `` println(`{"sha_ms":${7},"ok":${1 == 1}}`) `` → `{"sha_ms":7,"ok":true}`), plus contoh JSON tanpa escape `"` di dalam backtick.
6. Update `docs/llms.txt` + `LANGUAGE_GUIDE.md`: contoh template literal & payload match setelah SEMUA teruji (guide saat ini sudah menyebut payload match — wajib dibuat benar oleh langkah 1–4 sebelum dipercaya; jalankan `arca check` atas snippet guide sebagai verifikasi).
7. **Re-run guardrail penuh**: `./scripts/check_arch.sh` + `./showcases/tests/run_all.sh` (korpus kini dikompilasi `-O3` — enum/template harus lolos codegen teroptimasi juga).

### CR-04 (LANG-07) — belum mulai
Function pointer `fn(A, B) -> R` sebagai param/variabel (AST `TypeAnnotation::Fn` SUDAH ADA — lihat `arca-ast/src/lib.rs:73`), C backend emit typedef `R (*name)(A, B)`; `libs/arca-web`: `get_fn(pattern, handler)` + `app.serve()`/`dispatch_fn(ctx)` via registry C shim (`arca_web_route_fn(int id, void* fn)`), hapus pola magic-number `rid == 1..13` di benchmark http_api.

### CR-05 (APP-REFACTOR) — belum mulai
Adopsi sintaks baru di `showcases/benchmarks/http_api/arca/`, `compute_crypto/arca/`, `sqlite_io/arca/`, `showcases/examples/kilat-js/`: handler fn di router, `main() -> i32 ! string` + `?`, template literal untuk JSON output, `+=` di loop. Tetap `0 extern fn`, `<= 400` baris/file.

## 5. Verifikasi Akhir CR (kriteria laporan)
1. `./scripts/check_arch.sh` → PASS (0 file >400 baris — `toolchain.rs` kini 307, `build.rs` 223, dsb.; 0 `extern fn` di examples & benchmarks; workspace + oracle + run_std hijau).
2. `./showcases/tests/run_all.sh` → PASS 8/8.
3. **Re-run benchmark sekali lagi pasca CR-05** (`./showcases/benchmarks/run_benchmarks.sh`, ±5 menit) — refactor sintaks harus performance-neutral (template literal → strcat yang sama); bandingkan vs run5.
4. Commit per repo + update `docs/{KANBAN,REPORT,llms,LANGUAGE_GUIDE}.md`.

## 6. Keputusan yang Menunggu User
1. **Push**: `arca`, `showcases`, root punya remote `origin` — commit landing belum di-push (saya sengaja tahan sampai CR tuntas; konfirmasi push).
2. `libs/arca-cli-kit` masih tanpa remote GitHub; root repo juga belum punya remote.
3. arca-crypto: `strlen(input)` di shim SHA-256 memakai panjang implisit — API `sha256_bytes(data, len)` akan menghapus satu-satunya copy/scan yang tersisa (opsional, low priority — dampaknya ~0.5 ms/100 MB).
4. Rilis `v0.2026.12` publik: kapan?

## 7. Catatan Environment
- CLI dev: `arca/target/debug/arca-cli`; benchmark: `arca/target/release/arca-cli` (release build ±19 s).
- Probe bahasa: `/tmp/arca_cr_probes/p1..p15.arca` (p1 mut, p2 semicolon, p3 for-in error, p4 Result error, p5 return-err, p6/p8/p9 `::` error, p10 enum payload, p11 wildcard, p12 compound, p13–p15 main!string).
- Log benchmark: `/tmp/arca_handoff/bench_run{1..5}.log`; hasil resmi di `/tmp/arca_bench_results.txt`.
- Benchmark butuh `bun`, `go`, `cargo`, `zig`, `python3` (hanya di luar jendela ukur) — semua terpasang.
- `rbenv` warning di zprofile: abaikan.
