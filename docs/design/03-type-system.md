# 03 — Type System

- **Status:** `Mixed — Core, Interfaces & Enum Payloads Implemented (v0.2026.13); Full Parametric Generics Planned / RFC`
- **Version:** `0.2026.13`
- **Related Crates:** `arca-typechecker`, `arca-hir`, `arca-air`, `arca-backend`

---

## Overview & Motivation

Sistem tipe Arca harus melakukan dua hal sekaligus: **cukup statis** agar ABI C (lebar bit integer, layout struct, pointer fungsi, dan tag error union) diketahui pada waktu kompilasi tanpa *boxing/reflection*, namun **cukup sederhana** sehingga pengguna tidak dibebani oleh kompleksitas lifetime parameter atau *higher-kinded types*.

---

## Design & Semantics

### 1. Tipe Primitif & Koersi Terkontrol
- **Signed Ints:** `i8`, `i16`, `i32`, `i64` (`int` sebagai alias), **Unsigned Ints:** `u8`, `u16`, `u32`, `u64`.
- **Float:** `f32`, `f64` (IEEE-754).
- **Lainnya:** `bool`, `char`, `string` (`const char*`), `void`.
- Literal angka tidak bertipe (`UntypedInt`, `UntypedFloat`) berkoersi otomatis ke tipe target (`i32`, `i64`, `u16`, `f64`). Untuk kompatibilitas kontrol alur ala C di backend saat ini, `bool`/`i32`/`i64` juga diizinkan saling berkoersi pada batas kondisi/parameter tertentu (`arca/crates/arca-typechecker/src/types.rs:132-136`).

### 2. `struct`, `extend`, & Value Semantics
- Data dan perilaku dipisahkan ala Rust/Go: field didefinisikan di `struct`, method di `extend Type { ... }`.
- `TypeChecker` dan `AirBuilder` memetakan field struct secara deterministik agar backend C meng-emit struct bernama bersih (`typedef struct { ... } Mod_Type;`) tanpa vtable tersembunyi untuk struct biasa.

### 3. Enum Tanpa & Dengan Payload + Exhaustive `match`
- **Plain Enum:** `enum Mode { Fast, Safe }` dihapuskan (*type-erased*) di C backend menjadi konstanta tag integer (`typedef int32_t ...`).
- **Payload Enum:** `enum Status { Ok, Err(i32), Msg(string) }` direpresentasikan sebagai *tagged union struct* `{ int64_t tag; int64_t i; double f; const char* s; }` (`arca/crates/arca-backend/src/ctype.rs:216-230`).
- **Exhaustiveness Enforcement (`E0214`):** Setiap ekspresi `match` atas suatu `enum` **wajib** mencakup semua varian atau menyertakan arm wildcard `_ => ...`; varian yang terlewat memicu error `E0214` pada typechecker.

```arca
enum EdgeMode { Live, Offline(i32) }

fn classify(m: EdgeMode) -> i32 {
    match m {
        EdgeMode.Live => 1,
        EdgeMode.Offline(code) => code,
    }
}
```

### 4. Interfaces: Static Monomorphization vs `dyn Interface`
Arca membedakan dua mekanisme polimorfisme perilaku (`LANG-02`):
1. **Static Interface Dispatch (`struct T implements Iface`):** Monomorfisasi pada AIR (`AirOptimizer::monomorphization`) — pemanggilan dipetakan langsung menjadi call fungsi konkret C tanpa pointer indirection. Ini merupakan pola wajib pada target `--no-std` seperti [`libs/arca-hal`](../../libs/arca-hal/src/lib.arca).
2. **Dynamic Trait Object (`dyn InterfaceName`):** Fat pointer `{ void* data; void* vtable; }` yang dibangun di C codegen untuk skenario heterogen pada runtime penuh.

### 5. First-Class Function Pointers (`fn(A, B) -> R`)
- Tipe fungsi kelas satu (`Type::Fn(FnType)`) diturunkan ke `AirValue::FnRef` dan `AirInstruction::IndirectCall`, serta di-emit sebagai typedef pointer fungsi C topologis `ArcaFn_<ret>__<params>` (`arca/crates/arca-backend/src/ctype.rs:181-199`).
- Tidak menangkap state lingkungan (*non-capturing closures* pada target pointer C) sehingga memetakan zero-overhead ke router seperti `app.get_fn("/health", handle_health)` di `arca-web`.

### 6. Roadmap Parametric Generics (`Planned / RFC`)
- Saat ini parser telah memiliki dukungan parsial parsing token `<...>` untuk tipe bawaan (`Option<T>`), serta guard loop tak-terbatas pada `parse_single_type` (`ARCA-SEC-07`), tetapi **user-defined generic functions/structs (`fn map<T>(...)`, `struct Box<T>`) masih berstatus `Planned / RFC`**.
- Rencana desain: monomorfisasi eksplisit di level HIR/AIR setelah typechecking (ala Rust/Zig), bukan *type erasure* dengan boxing ala Java/Go interface runtime.

---

## Trade-offs & Rejected Alternatives

- **Mengapa struct enum seragam `{ tag, i, f, s }` dibanding `union` C mentah ber-nested?**
  - *Trade-off:* Menggunakan ~32 byte lebih lebar per nilai enum ber-payload dibanding C `union` rapat. Namun keuntungannya di awal: eliminasi bug aliasing `strict-aliasing`, kemudahan inspeksi debug, dan kompatibilitas langsung antara C backend (`OUTPUT.C`) dan interpreter differential oracle (`arca-air-eval`) serta Cranelift.
- **Mengapa menunda user-defined Generics hingga pasca-`v0.2026.13`?**
  - *Trade-off:* Koleksi generik di `std/collections` (`IntList`, `StringList`, `StringMap`) saat ini bertipe konkret lewat FFI runtime. Hal ini menjaga waktu cold build (`5.8 s`), warm build (`162 ms`), dan biner (`80 KB`) tetap sangat kecil sambil mematangkan ekosistem library nyata terlebih dahulu.

---

## Implementation Notes & References
- Definisi `Type` & `PrimitiveType`: `arca/crates/arca-typechecker/src/types.rs`
- Exhaustiveness enum (`E0214`) & mutability (`E0213`): `arca/crates/arca-typechecker/src/checker/{enums,stmt,expr}.rs`
- Registrasi typedef C & payload enum: `arca/crates/arca-backend/src/{ctype,ctype_emit}.rs`
- Contoh `--no-std` static interface HAL: `libs/arca-hal/src/{lib,sensors}.arca` & `arca/tests/corpus/25_enum_payload.arca`, `27_fn_pointer.arca`
