# 05 — Error Handling Model

- **Status:** `Implemented (v0.2026.13)`
- **Version:** `0.2026.13`
- **Related Crates & Runtime:** `arca-typechecker`, `arca-air`, `arca-backend/src/{ctype,ctype_emit,c_codegen}`, `arca/library/runtime/arca_runtime.c`

---

## Overview & Motivation

Bahasa modern kerap terpecah antara:
- **Exceptions tersembunyi (`throw` everywhere):** Alur kontrol sulit dilacak (baik oleh manusia maupun AI) karena pemanggil tidak melihat titik kegagalan dari signature fungsi.
- **`Result<T, E>` generik berbelit:** Memaksa konstruksi `Ok(...)`/`Err(...)` dan konversi error wrapper berlapis pada kode aplikasi sederhana.

Arca menetapkan **Error Union (`T ! E`)** + postfix **`?`** + **`fail(err)`** + **`defer`** sebagai **satu-satunya mekanisme penanganan error resmi**, yang diturunkan langsung ke *value-type struct* C zero-allocation (`ArcaErrorUnion` / `ArcaEU_<ok>_<err>`).

---

## Design & Semantics

### 1. Sintaks Kanonik `T ! E`, `fail()`, dan `?`
```arca
fn parse_port(raw: i64) -> i32 ! string {
    if raw <= 0 || raw > 65535 {
        return fail(`invalid port: ${raw}`)
    }
    let port: i32 = raw
    port
}

fn boot() -> i32 ! string {
    let port = parse_port(8080)?
    println(`ready on :${port}`)
    0
}
```
- **Inspeksi manual:** `let r = parse_port(0); if r.is_err { println(r.err) } else { ... r.ok }`.
- **Top-level `main()` (`LANG-05`):** `fn main() -> i32 ! string` maupun `fn main() -> void ! string` didukung langsung; wrapper `int main(argc, argv)` hasil C backend mencetak `ERROR: <err>` ke `stderr` dan mengembalikan exit code `1` bila `is_err == true` (`arca/crates/arca-cli/tests/cli_runtime_tests.rs`).

### 2. Representasi ABI di C Backend (Zero Heap Allocation)
Di `arca/crates/arca-backend/src/ctype.rs:81-117`:
1. **`UNIVERSAL_EU` (`ArcaErrorUnion`):** Dipakai bila payload sukses `ok` berupa integer atau boolean (`i8..u64`, `bool`):
   ```c
   typedef struct { bool is_err; int64_t ok; intptr_t err; } ArcaErrorUnion;
   ```
2. **Typed Error Union (`ArcaEU_<ok>_<err>`):** Dipakai bila `ok` berupa struct, `string`, `f64`, atau `void` (`int8_t ok;` sebagai dummy field C untuk `void`), agar `.ok` dan `.err` membawa tipe C aslinya tanpa cast pointer berbahaya (`type punning`).
3. Seluruh struct ini dilewatkan **by value** di C (`is_aggregate_type`), artinya fungsi yang gagal **tidak melakukan `malloc`**.

### 3. `defer` & Jaminan Eksekusi pada `?` dan `return`
Di `arca/crates/arca-air/src/builder/mod.rs` & `expr.rs`:
- `defer expr` dimasukkan ke `ctx.defer_stack` berurutan LIFO (terakhir dideklarasikan, pertama dijalankan).
- Baik saat blok scope berakhir (`drain_scope_defers`), saat eksekusi `return`, **maupun saat error dipropagasikan lebih awal oleh `?` (`lower_try_propagate`)**, AirBuilder otomatis men-drain `defer_stack` tepat sebelum terminator `Ret`!
- Di fungsi bertipe `void ! string` dengan cabang `if` tanpa `else` atau statement akhir `void`, aturan kanonik selalu menyertakan `return` eksplisit di akhir fungsi.

### 4. Batas `try / catch / throw`
- `try { ... } catch e { ... }` menggunakan `setjmp` / `longjmp` dengan batas stack maksimal `ARCA_TRY_MAX = 256` (`arca/library/runtime/arca_runtime.c:105-131`), melempar exit code `70` untuk uncaught exception.
- `AirOptimizer::mem2reg` secara aman melewati fungsi yang memakai `__arca_setjmp` agar tidak terjadi misoptimasi register lintas `longjmp`.
- **Aturan Keras:** Jangan membungkus fungsi `T ! E` dengan `try/catch`; gunakan `.is_err` atau `?`.

---

## Trade-offs & Rejected Alternatives

| Keputusan | Alternatif Ditolak | Alasan Pemilihan |
| :--- | :--- | :--- |
| **`T ! E` return by value** | Exceptions C++ / unwind table DWARF | Predictable control flow pada level signature; nol ukuran tabel unwind (`80 KB` biner) & aman di `--no-std`. |
| **Syntax `T ! E` + `fail(e)`** | `Result<T, E>` generic enum + `Ok`/`Err` | Menghilangkan kebutuhan *wrapping* `Ok(val)` di jalur sukses (*happy path* langsung menulis ekspresi `val`). |
| **Lexical `defer` stack di AIR** | RAII Drop traits otomatis di C | Eksplisit untuk AI/manusia, zero hidden destructor rules, dan terintegrasi langsung dengan `?`. |

---

## Implementation Notes & References
- Parsing `T ! E` & postfix `?`: `arca/crates/arca-parser/src/parser/{types,expr}.rs`
- Lowering `?` + `defer` LIFO: `arca/crates/arca-air/src/builder/{mod,expr}.rs`
- Typed `ArcaEU_*` C ABI generation: `arca/crates/arca-backend/src/{ctype,ctype_emit}.rs`
- `main() -> i32 ! string` wrapper tests: `arca/crates/arca-cli/tests/cli_runtime_tests.rs`
