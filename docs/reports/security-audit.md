# Security Audit & Hardening Report — `CR-2027.02-SEC-01`

**Audit Scope:** Core Compiler (`arca/crates/`), Standard Library & C Runtime (`arca/library/`), Official Ecosystem Libraries (`libs/*`), dan Pure-Arca Production Showcases (`showcases/examples/`).  
**Status:** **REMEDIATED & VERIFIED (`./scripts/check_sec.sh` + `./scripts/check_arch.sh` + Fuzzing PASS)**  
**Security Policy:** [`SECURITY.md`](../../SECURITY.md)

---

## 1. Executive Summary & Severity Breakdown

Audit *white-box* + eksploitasi PoC dinamis + *fuzzing* (`ASan+UBSan`) menemukan dan menutup **14 kerentanan nyata** lintas lapisan runtime C, compiler/codegen/parser, *supply-chain*, protokol jaringan HTTP/RESP, kriptografi, SQL QueryBuilder, dan Desktop WebView IPC, ditambah satu bug *compiler infinite loop DoS* (`CWE-835`) yang ditemukan langsung oleh `fuzz_lexer_parser`.

| Severity | Count | Status |
| :--- | :--- | :--- |
| **Critical / High (CVSS 7.0–8.8)** | 11 | **Fixed & Verified** |
| **Medium (CVSS 5.3–6.5)** | 3 | **Fixed & Verified** |
| **Total Verified Findings** | **14** | **0 Unresolved** |

---

## 2. Detailed Vulnerability Findings, PoCs & Root-Cause Remediations

### SEC-01 — Memory Safety, C Runtime & FFI Shims

1. **`ARCA-SEC-01`: Out-of-Bounds Read Past NUL Terminator in JSON `\uXXXX` Parser (`CWE-125`, CVSS `7.5 High`)**
   - **Lokasi:** `arca/library/runtime/arca_json.c` (`read_string`, L64–L76)
   - **Akar Masalah:** Saat membaca escape `\u`, parser memanggil `hex4(s, &cp)` lalu menjalankan `s += 4;` tanpa memeriksa return value `hex4`. Pada string terpotong/berakhir sebelum 4 digit heksadesimal, pointer `s` melompati closing `"` dan byte `\0`, lalu loop `while (*s && *s != '"')` membaca memori di luar batas string (*heap/stack out-of-bounds read*). Escape `\u0000` juga tidak ditolak (*NUL-byte truncation*).
   - **PoC Sebelum Perbaikan:** Memasukkan buffer `{"a":"\u"\0\0SECRET_MEM"` mengembalikan `ECRET_MEM` (bocor 1 byte tepat setelah `\0`).
   - **Remediasi:** Gagalkan parsing seketika (`return 0`) apabila `!hex4(s, &cp)` atau pasangan surrogate tidak lengkap (`!hex4(s + 2, &lo)`), tolak `cp == 0` (`\u0000`), dan ganti `strcpy`/`strcat` di `arca_json_quote` dengan `memcpy` berbobot panjang eksplisit.

2. **`ARCA-SEC-02`: Uninitialized Stack Memory Disclosure & NUL Injection in `urldecode` (`CWE-457` / `CWE-170`, CVSS `6.5 Medium`)**
   - **Lokasi:** `arca/library/runtime/arca_rt_extra.c` (`urldecode`, L157–L169) & `arca/library/runtime/arca_json.c` (`arca_url_decode`, L245–L248)
   - **Akar Masalah:** Variabel `unsigned int c;` di stack tidak diinisialisasi; ketika `%ZZ` gagal dicocokkan `sscanf(..., "%2x", &c)`, nilai sampah stack ditulis ke string hasil. Selain itu, `%00` menyisipkan byte NUL dan memakai `static char buf[8192]` non-thread-safe.
   - **Remediasi:** Validasi `isxdigit` eksplisit pada kedua digit, tolak nilai `0` (`%00`), gunakan slot `_Thread_local` ring 8x8192 di `arca_rt_extra.c`, dan tolak `%00` di `arca_url_decode`.

3. **`ARCA-SEC-03`: Non-Reentrant `strtok` Race & `strcat` Buffer Hazard in Path Normalization (`CWE-362` / `CWE-120`, CVSS `5.9 Medium`)**
   - **Lokasi:** `arca/library/runtime/arca_rt_extra.c` (`arca_path_normalize`, `arca_path_join`, `hex_encode`, `urlencode`)
   - **Akar Masalah:** `arca_path_normalize` menggunakan `strtok()` global state dan `strcat()` tanpa pengecekan batas sisa kapasitas pada `static char buf[4096]`.
   - **Remediasi:** Diganti pointer-scan reentrant (`strchr`), perhitungan panjang eksplisit sebelum `memcpy`, dan `_Thread_local` 8-slot buffer.

4. **`ARCA-SEC-04`: Integer Multiplication Overflow Guards (`CWE-190`, CVSS `7.3 High`)**
   - **Lokasi:** `arca/library/runtime/arca_string.c` (`arca_str_replace_copy`, L163–L167), `arca/library/runtime/arca_regex.c` (L25–L27, L161), `arca/library/runtime/arca_rt_extra.c` (`str_fill`)
   - **Remediasi:** Ditambahkan validasi batas `SIZE_MAX` sebelum kalkulasi `malloc(flen * (widest + 1) + 1)`, `count * tlen`, dan ukuran buffer regex.

---

### SEC-02 — Compiler, Codegen, Parser & Binary Hardening

5. **`ARCA-SEC-05`: Arbitrary C Code Injection via `--embed-dir` Filenames & Unescaped Control Chars (`CWE-94`, CVSS `8.1 High`)**
   - **Lokasi:** `arca/crates/arca-backend/src/targets.rs` (`emit_embedded_dir_c`, L203–L224) & `arca/crates/arca-backend/src/c_codegen/{mod.rs, types.rs, fn_emit.rs}`
   - **Akar Masalah:** Path file di dalam `--embed-dir` disisipkan mentah ke `if (strcmp(path, "{}") == 0)` sehingga nama file `x");pwn()` memecah literal string C di `output.c`. Symlink di dalam folder juga diikuti ke luar direktori. Selain itu, C reserved keyword pada nama parameter fungsi dan C trigraph `??` di `ConstString` tidak disanitasi.
   - **PoC Sebelum Perbaikan:** `printf hi > 'embed/x");pwn()'` + `arca build --embed-dir=embed --emit-c` menghasilkan baris C tidak ter-escape: `if (strcmp(path, "/x");pwn()") == 0)`.
   - **Remediasi:** Ekstraksi `escape_c_string_literal` (escape `\`, `"`, `\n`, `\r`, `\t`, trigraph `?\?`, serta byte kontrol `\xNN`), skip symlink (`symlink_metadata().file_type().is_symlink()`), tolak segmen `..`, dan sanitasi parameter via `sanitize_c_param`.

6. **`ARCA-SEC-06`: Stack Overflow Crash DoS on Deeply Nested Syntax (`CWE-674`, CVSS `7.5 High`)**
   - **Lokasi:** `arca/crates/arca-parser/src/parser/{mod.rs, expr.rs, stmt.rs, types.rs}`
   - **Akar Masalah:** Rekursi tak terbatas saat mem-parse ekspresi/blok/tipe bertingkat dalam.
   - **PoC Sebelum Perbaikan:** `((((...1...))))` sedalam `4.000` level memicu: `fatal runtime error: stack overflow, aborting` saat `arca check`.
   - **Remediasi:** Guard kedalaman eksplisit `MAX_PARSE_DEPTH = 256` dengan helper `with_depth` (`E0199: Maximum syntax nesting depth (256) exceeded`, keluar bersih kode `1`).

7. **`ARCA-SEC-07`: Infinite Loop DoS on Malformed Generic Type Annotation — Discovered by Fuzzer (`CWE-835`, CVSS `7.5 High`)**
   - **Lokasi:** `arca/crates/arca-parser/src/parser/types.rs` (`parse_single_type`, L115–L124)
   - **Akar Masalah:** Loop `while self.current_token.kind != TokenKind::Greater && ...` tidak berhenti/maju saat `parse_type_annotation()` mengembalikan `None` tanpa token `,`.
   - **PoC (Iterasi Fuzz #79786):** `struct A { x: i3< = extend A { fn f(self) -> i32 { sel.x } }` membuat `arca-cli check` hang tanpa batas waktu.
   - **Remediasi:** Hentikan loop (`break`) jika `parse_type_annotation()` gagal atau posisi token tidak maju (`current_token.span.start == pos`).

8. **`ARCA-SEC-08`: Default Binary Exploit Mitigations (`CWE-693`, CVSS `5.3 Medium`)**
   - **Lokasi:** `arca/crates/arca-cli/src/toolchain.rs` (`SAFE_C_FLAGS`, `HARDENED_C_FLAGS`, `hardened_c_flags`, linker flags)
   - **Remediasi:** Seluruh objek C runtime, `[c_sources]`, dan binary `arca build` (non-freestanding) kini dikompilasi default dengan `-fstack-protector-strong`, `-fPIE`, `-D_FORTIFY_SOURCE=2` (untuk `-O1`/`-O2`/`-O3`/`-Os`/`-Oz`), serta `-pie -Wl,-z,relro,-z,now,-z,noexecstack` pada Linux. Terverifikasi `PIE` via `otool -hv`.

---

### SEC-03 — Supply Chain, Manifest & Lockfile Integrity

9. **`ARCA-SEC-09`: `git` Argument Injection, Package Path Traversal & Unverified Lockfile Commit (`CWE-88` / `CWE-22` / `CWE-353`, CVSS `8.8 High`)**
   - **Lokasi:** `arca/crates/arca-cli/src/deps.rs` (`resolve_dep_dir`, `ensure_deps_fetched`)
   - **Akar Masalah:** `url`, `tag`, dan `dep_name` dari `arca.toml` diteruskan ke `git clone` dan `~/.arca/pkg/<name>-<tag>` tanpa menolak awalan `-` (`--upload-pack=...`), `..`, atau tanpa pemisah `--`; file `arca.lock` juga hanya ditulis ulang tanpa verifikasi commit SHA terhadap cache/clone yang ada.
   - **Remediasi:** Validasi ketat `valid_pkg_segment`, `valid_git_url` (`https://`, `http://`, `ssh://`, `file://`, `git@`, blokir awalan `-` & whitespace/kontrol), `valid_git_tag`, penambahan `--` sebelum argumen repo `git clone`, dan penegakan commit SHA `arca.lock` (menolak build jika commit berubah kecuali `ARCA_LOCK_UPDATE=1`).

---

### SEC-04 — Network, HTTP/RESP Protocol & File Path Hardening

10. **`ARCA-SEC-10`: HTTP Header Limit Off-by-One (`>16 KB` Bypass), NUL/Bare-LF Smuggling & `http_client` CRLF/SSRF (`CWE-444` / `CWE-113` / `CWE-918`, CVSS `8.2 High`)**
    - **Lokasi:** `libs/arca-web/csrc/{http_server.h, http_server.c, http_reply.c, http_client.c}` & `showcases/examples/my-ai-router/src/{db,routes}.arca`
    - **Temuan Nyata Saat PoC Dinamis:** Buffer header awal `8192` membesar 2x menjadi `16384` lalu `cap > ARCA_WEB_MAX_HEAD` bernilai *false* saat `cap == 16384`, sehingga masih tumbuh menjadi `32768` dan meloloskan header `17.000` byte dengan status `200 OK` alih-alih `431`. Selain itu, `http_server.c` menerima bare `\n` dan byte `\0`, sementara `http_client.c` menerima scheme `file://` (jatuh ke host literal), CRLF di `headers`/`method`, dan alamat metadata cloud `169.254.169.254`.
    - **Remediasi:** `ARCA_WEB_MAX_HEAD` dikunci ke `16384` (16 KB) dengan `cap >= ARCA_WEB_MAX_HEAD` & `hdr_len > ARCA_WEB_MAX_HEAD -> 431`, penolakan byte `\0`, bare `\n`, dan duplikat header `Host`/`Content-Length`/`Transfer-Encoding` (`400`), penolakan symlink/`..` di `arca_web_reply_file`, validasi skema strict `http://`/`https://` + CRLF block + pemblokiran metadata `169.254.0.0/16` (dan RFC1918 opt-in `ARCA_HTTP_BLOCK_PRIVATE=1`) di `http_client.c`, serta guard auth admin saat `requireLogin == true` di `MyAiRouter`.

11. **`ARCA-SEC-11`: Path Traversal via Multipart `uploadId`/`partNumber` & Unbounded RESP Memory DoS (`CWE-22` / `CWE-400`, CVSS `8.1 High`)**
    - **Lokasi:** `showcases/examples/lumbung-s3/src/objects.arca` (`handle_object_put`, `handle_multipart_post`) & `showcases/examples/arca-kv/src/main.arca` (`serve_client`)
    - **Remediasi:** `safe_part_token` & validasi integer positif `partNumber` menolak `..`, `/`, dan `\` sebelum menyentuh disk di `LumbungS3`; `ArcaKV` membatasi buffer RESP maksimal `1 MiB` (`1048576` byte) dan membalas `-ERR request too large\r\n` lalu menutup koneksi.

---

### SEC-05 — Cryptography, Auth, SQL QueryBuilder & Desktop IPC

12. **`ARCA-SEC-12`: Non-Constant-Time JWT/Auth Compare, Missing `alg:HS256`/`exp` Enforcement & Secret Erasure (`CWE-208` / `CWE-345`, CVSS `7.5 High`)**
    - **Lokasi:** `libs/arca-crypto/csrc/sign.c` (`arca_crypto_jwt_verify_hs256`, `L222`), `libs/arca-crypto/src/{hash,lib}.arca`, dan `showcases/examples/lumbung-s3/src/{auth,db,objects}.arca`
    - **PoC Sebelum Perbaikan:** Token bertanda tangan dengan header `{"alg":"none"}` dan klaim kedaluwarsa `{"exp":1}` diterima penuh oleh `arca_crypto_jwt_verify_hs256`; signature juga dibandingkan memakai `strcmp()`.
    - **Remediasi:** Ditambahkan `constant_time_eq` berbasis OpenSSL `CRYPTO_memcmp`, diadopsi di seluruh pengecekan Bearer/password/presign `LumbungS3`, diperketat JWT Base64URL + `"alg":"HS256"` + pengecekan klaim `exp > time(NULL)` + `OPENSSL_cleanse` pada MAC/buffer sementara.

13. **`ARCA-SEC-13`: SQL Identifier Column-List Injection (`CWE-89`, CVSS `7.1 High`)**
    - **Lokasi:** `libs/arca-sqlite/csrc/builder.c` & `libs/arca-pg/csrc/pg_builder.c` (`safe_ident` / `pg_safe_ident`)
    - **PoC Sebelum Perbaikan:** `arca_sqlite_qb_new(0, "users", "id FROM sqlite_master UNION SELECT sql")` menghasilkan SQL utuh `"SELECT id FROM sqlite_master UNION SELECT sql FROM users"`.
    - **Remediasi:** Whitelist `[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)?` per token dengan pemisahan koma eksplisit (mengabaikan spasi/kata kunci setelah token sehingga input berbahaya tereduksi menjadi `"SELECT id FROM users"`).

14. **`ARCA-SEC-14`: WebView Desktop IPC `evaluateJavaScript` Code Injection (`CWE-94` / `CWE-79`, CVSS `8.8 High`)**
    - **Lokasi:** `libs/arca-desk/csrc/{desk_bridge.h, desk_ipc.c, desk_macos.m, desk_linux.c, desk_win.c}`
    - **Akar Masalah:** `reqId` dan hasil IPC `res` diformat mentah ke `window.__arca_resolve('%s', %s);` pada `evaluateJavaScript` / `webkit_web_view_evaluate_javascript` / WebView2 `ExecuteScript`.
    - **Remediasi:** Fungsi bersama `arca_desk_format_resolve_js` memvalidasi `req_id` ke `[A-Za-z0-9_-]{1,32}` dan menyandikan seluruh payload ke string JS aman di dalam `JSON.parse("...")`.

---

## 3. Verification, Fuzzing & DevSecOps Gates (`SEC-06`)

| Check / Suite | Command | Result (Post-Fix) |
| :--- | :--- | :--- |
| **Exploit Regression Suite (ASan+UBSan + Live Sockets)** | `./showcases/tests/run_security_tests.sh` | **PASS** (SEC-01, SEC-02, SEC-03, SEC-04, SEC-05, Live ArcaKV `-ERR` & HTTP smuggling/431) |
| **JSON Parser Fuzzer (`ASan+UBSan`)** | `./arca/tests/fuzz/run_fuzz.sh 10` (`fuzz_json_parser`) | **`6,689,309` iterations in 10s, 0 crashes** |
| **HTTP/1.1 Parser Fuzzer (`ASan+UBSan`)** | `./arca/tests/fuzz/run_fuzz.sh 10` (`fuzz_http_parser`) | **`2,342,393` iterations in 10s, 0 crashes** |
| **Lexer & Parser Fuzzer (Rust Release)** | `./arca/tests/fuzz/run_fuzz.sh 10` (`fuzz_lexer_parser`) | **`1,893,160` iterations in 10s, 0 crashes** |
| **Architecture & Workspace Gates** | `./scripts/check_arch.sh` & `./scripts/check_sec.sh` | **PASS 100%** (19 crate, `arca-air-eval`, `run_std.sh` 5/5, `run_security_tests.sh`) |
| **Full Ecosystem & E2E Regression** | `./showcases/tests/run_all.sh` + 12x `libs/*/tests/run_*_e2e.sh` | **PASS 100%** (10/10 showcases + `arca-{pg,redis,validate,web,sqlite,cli-kit,cbor,mqtt,serial,hw,modbus,hal}`) |
