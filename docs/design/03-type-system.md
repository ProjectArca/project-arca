# 03 — Type System

- **Status:** `Implemented (Core, Interfaces, Enum Payloads & User-Defined Parametric Generics — v0.2027.01)`
- **Version:** `0.2027.01`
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

### 6. Parametric Generics (`Implemented — Monomorphization via HIR`)
- Compiler Arca mendukung **user-defined generic structs, `extend` blocks, dan fungsi generik** (`struct Box<T>`, `struct Pair<A, B>`, `extend Box<T> { fn get(self) -> T }`, `fn identity<T>(x: T) -> T`), termasuk argumen tipe bersarang (`Box<Box<i64>>`) dan inferensi argumen tipe otomatis pada pemanggilan/literal (`Box { val: 42 }`, `identity("ok")`).
- Mekanisme implementasi menggunakan **ekspansi monomorfisasi pada level HIR** (`arca/crates/arca-hir/src/mono/`): setiap kombinasi argumen tipe konkret diturunkan menjadi simbol ter-mangle (`Box__i64`, `Pair__i64__string`, `identity__string`) sebelum melewati `TypeChecker`, `BorrowChecker`, `AirBuilder`, backend C, dan oracle ASan+UBSan (`arca-air-eval`) — **tanpa boxing heap maupun cost runtime tambahan**.
- Koleksi FFI di `std/collections` tetap bertipe konkret (`IntList`, `StringList`, `StringMap`) agar ABI C langsung tetap ringkas, sementara struktur generik pengguna memakai representasi nilai monomorfik zero-overhead.

```arca
struct Box<T> { val: T }

extend Box<T> {
    fn get(self) -> T { self.val }
}

fn identity<T>(x: T) -> T { x }
```

---

## Trade-offs & Rejected Alternatives

- **Mengapa struct enum seragam `{ tag, i, f, s }` dibanding `union` C mentah ber-nested?**
  - *Trade-off:* Menggunakan ~32 byte lebih lebar per nilai enum ber-payload dibanding C `union` rapat. Namun keuntungannya di awal: eliminasi bug aliasing `strict-aliasing`, kemudahan inspeksi debug, dan kompatibilitas langsung antara C backend (`OUTPUT.C`) dan interpreter differential oracle (`arca-air-eval`) serta Cranelift.
- **Mengapa memakai monomorfisasi HIR statis dan menunda koleksi generik FFI runtime?**
  - *Trade-off:* Koleksi generik di `std/collections` (`IntList`, `StringList`, `StringMap`) saat ini bertipe konkret lewat FFI runtime untuk menjaga ABI C sederhana. Sementara itu, monomorfisasi HIR untuk `struct<T>` dan `fn<T>` menghasilkan biner kecil tanpa overhead dispatch maupun lifetime polymorphism yang rumit.

---

## Implementation Notes & References
- Definisi `Type` & `PrimitiveType`: `arca/crates/arca-typechecker/src/types.rs`
- Exhaustiveness enum (`E0214`) & mutability (`E0213`): `arca/crates/arca-typechecker/src/checker/{enums,stmt,expr}.rs`
- Registrasi typedef C & payload enum: `arca/crates/arca-backend/src/{ctype,ctype_emit}.rs`
- Monomorphization engine: `arca/crates/arca-hir/src/mono/{mod,rewrite,infer}.rs`
- Contoh `--no-std` static interface HAL & Generics: `libs/arca-hal/src/{lib,sensors}.arca`, `libs/arca-hal/examples/esp32_rp2040_blink_sht31.arca`, `arca/tests/corpus/{25_enum_payload,27_fn_pointer,28_generics}.arca`
