# Arca Language & Syntax Reference (`v0.2026.12`)

Arca menggabungkan ergonomi ala **TypeScript & Go** dengan kompilasi statis ke **C / Native / WASM** tanpa Garbage Collector.
Dokumen ini selaras 100% dengan perilaku compiler yang terverifikasi (`arca check --json` pada setiap contoh) dan dengan output `arca fmt`.

---

## 1. Tipe Data Primitif & Komposit
| Kategori | Tipe | Keterangan |
| :--- | :--- | :--- |
| Integer Bertanda | `i8`, `i16`, `i32`, `i64` (`int`) | Dipetakan langsung ke `int8_t`..`int64_t` |
| Integer Tak-Bertanda | `u8`, `u16`, `u32`, `u64` | Dipetakan langsung ke `uint8_t`..`uint64_t` |
| Floating-Point | `f32`, `f64` | `float`, `double` IEEE-754 |
| Lainnya | `bool`, `char`, `string`, `void` | `string` = `const char*` C ABI compatible; backtick `` `...${expr}...` `` untuk interpolasi |
| Komposit | `[T]`, `Option<T>` | Array dan opsional |
| Enum | `enum Name { A, B(T) }` | Varian tanpa payload di-erase ke `i32`; varian ber-payload membawa nilainya |
| Function Pointer | `fn(A, B) -> R` | Tipe fungsi kelas satu (*zero-overhead* pointer fungsi C) |
| Error Union | `T ! E` | Nilai sukses `T` atau error `E` — **satu-satunya mekanisme error resmi** |
| Referensi / Pointer | `ref<T>`, `ptr<T>` | Referensi tercek escape & pointer eksplisit |
| Dynamic Trait | `dyn InterfaceName` | Fat pointer `{ void* data; void* vtable; }` |

> **Tidak ada `Result<T, E>` di Arca.** Penanganan error memakai error union `T ! E` dengan `?` dan `fail(...)` (Bagian 6). `try`/`catch` hanya untuk alur eksepsional berbasis `throw`.

---

## 2. Variabel & Konstanta
```arca
fn main() -> i32 {
    let x = 42              // inferensi tipe
    let mut count: i64 = 100  // anotasi tipe eksplisit
    let mut y = x           // `mut` wajib untuk variabel yang akan di-reassign (gaya kanonik)
    const MAX_CONN = 1024   // konstanta
    y += 1                  // compound assignment: +=, -=, *=, /= (juga += untuk string)
    let json = `{"x":${x},"y":${y},"ok":${y > 40}}`
    println(json)
    0
}
```
- `let mut` **wajib** untuk setiap variabel yang nilainya diubah (reassignment pada `let` tanpa `mut` ditolak typechecker dengan kode `E0213`).
- Operator compound assignment `+=`, `-=`, `*=`, `/=` didukung untuk numerik dan `+=` untuk konkatenasi `string`.
- Template literal backtick `` `...${expr}...` `` menginterpolasi ekspresi `string`/`i32`/`i64`/`f64`/`bool` tanpa perlu escape tanda kutip ganda `"` di dalam JSON.
- Semicolon `;` **tidak dipakai** dalam gaya kanonik (opsional, hanya bila dua statement berada di satu baris).

---

## 3. Fungsi & Control Flow
```arca
fn add(a: i64, b: i64) -> i64 {
    return a + b
}

fn classify(n: i32) -> i32 {
    if n < 0 { -1 } else if n == 0 { 0 } else { 1 }
}

fn loops() {
    let mut i = 0
    while i < 5 {
        i = i + 1
    }

    loop {
        if i >= 10 { break }
        i = i + 1
    }
}
```
- Statement terakhir dari sebuah blok adalah nilai kembalian implisit; `return expr` tetap valid.
- **Tidak ada loop `for x in range`.** Gunakan `while` atau `loop` + `break`/`continue`.

---

## 4. Struct, Enum, Extend & Match
```arca
struct User {
    name: string
    age: i32
}

extend User {
    fn greet(self) -> string {
        "Hello, " + self.name
    }
}

enum Status {
    Ok,
    Err(i32)
}

fn check_status(s: Status) -> i32 {
    match s {
        Status.Ok => 1,
        Status.Err(code) => code,
    }
}
```
- **Akses varian enum memakai titik (`.`)** — sama seperti method static: `Status.Ok`, `Status.Err(42)`.
- **Tidak ada operator `::` di Arca.** Pola `Status::Ok` akan ditolak parser.
- Varian dengan payload (`Err(i32)`) bisa di-destructure langsung di pola `match`: `Status.Err(code) => code`.
- Arm `_ => ...` (wildcard) dan trailing comma didukung.
- `match` pada `enum` wajib **exhaustive** (mencakup seluruh varian atau menyertakan arm `_ => ...`; jika tidak, typechecker menolak dengan `E0214`).

---

## 5. Interface & Static/Dynamic Dispatch
```arca
interface Signer {
    fn algorithm(self) -> string
    fn sign(self, msg: string) -> string
}

struct MlDsa65 implements Signer {
    key_id: string
}

extend MlDsa65 {
    fn algorithm(self) -> string { "ML-DSA-65" }
    fn sign(self, msg: string) -> string { "sig:" + msg }
}

// Static Dispatch (default): di-monomorphize di AIR menjadi fungsi spesifik
fn use_signer(s: Signer) -> string {
    s.algorithm()
}

// Dynamic Dispatch (opt-in): menggunakan fat pointer ArcaDynFatPtr
fn use_dyn_signer(s: dyn Signer) -> string {
    s.algorithm()
}
```
- Pemanggilan: method instance maupun constructor static keduanya memakai `.` (`Database.open(path)`, `App.bind(8080)`, `user.greet()`).

---

## 6. Error Handling (`T ! E`, `?`, `fail()`, `try`/`catch`, `defer`)
```arca
fn divide(a: i64, b: i64) -> i64 ! string {
    if b == 0 {
        return fail("division by zero")   // gaya kanonik; `return "division by zero"` juga diterima
    }
    a / b
}

fn compute(a: i64, b: i64) -> i64 ! string {
    let res = divide(a, b)?  // propagasi error otomatis jika gagal
    res * 2
}

fn main() -> i32 ! string {
    let total = compute(10, 2)?  // `?` bisa dipakai langsung di `main() -> i32 ! string` / `void ! string`
    println(`total=${total}`)
    0
}

fn run_safe() {
    defer println("cleanup!")
    try {
        throw 7
    } catch err {
        println(err)
    }
}
```
- **`T ! E` + `?` + `fail(...)` adalah satu-satunya mekanisme error handling resmi.**
- `try`/`catch` bukan untuk error `T ! E`; hanya untuk nilai `throw` eksplisit.
- `defer cleanup(...)` berjalan saat scope keluar, termasuk saat propagasi `?`.

---

## 7. Zero-Cost C FFI (`extern fn`)
```arca
extern fn arca_sqlite_open(path: string) -> i64
extern fn arca_sqlite_exec(handle: i64, sql: string) -> i32
extern fn arca_sqlite_close(handle: i64)
```
Fungsi `extern fn` dikompilasi langsung menjadi pemanggilan fungsi C tanpa *stack-switching overhead* (seperti `cgo`).
`extern fn` hanya untuk penulis library (`library/std/*`, `libs/*/src/*`) — **kode aplikasi wajib 0 `extern fn`**.

---

## 8. Concurrency & Inline Tests
```arca
fn worker() {
    spawn {
        println("running on work-stealing deque!")
    }
}

test "basic arithmetic" {
    assert(1 + 2 == 3)
}
```

---

## 9. First-Class Function Pointers (`fn(A, B) -> R`)
```arca
fn double_val(x: i32) -> i32 { x * 2 }

fn apply(x: i32, f: fn(i32) -> i32) -> i32 {
    f(x)
}

fn main() -> i32 {
    let op: fn(i32) -> i32 = double_val
    println(apply(21, op))
    0
}
```
Pada `arca-web`, gunakan `app.get_fn("/json", handle_json)` / `api.post_fn(...)` bersama `app.serve()` atau `app.dispatch_fn(ctx)` tanpa *magic number* `rid`.
