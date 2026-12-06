# Arca Language & Syntax Reference (`v0.2026.12`)

Arca menggabungkan ergonomi ala **TypeScript & Go** dengan kompilasi statis ke **C / Native / WASM** tanpa Garbage Collector.

---

## 1. Tipe Data Primitif & Komposit
| Kategori | Tipe | Keterangan |
| :--- | :--- | :--- |
| Integer Bertanda | `i8`, `i16`, `i32`, `i64` (`int`) | Dipetakan langsung ke `int8_t`..`int64_t` |
| Integer Tak-Bertanda | `u8`, `u16`, `u32`, `u64` | Dipetakan langsung ke `uint8_t`..`uint64_t` |
| Floating-Point | `f32`, `f64` | `float`, `double` IEEE-754 |
| Lainnya | `bool`, `char`, `string`, `void` | `string` = `const char*` C ABI compatible |
| Komposit | `[T]`, `Option<T>`, `Result<T, E>` | Array, opsional, dan hasil |
| Error Union | `T ! E` | Nilai sukses `T` atau error `E` (`ArcaErrorUnion`) |
| Referensi / Pointer | `ref<T>`, `ptr<T>` | Referensi tercek escape & pointer eksplisit |
| Dynamic Trait | `dyn InterfaceName` | Fat pointer `{ void* data; void* vtable; }` |

---

## 2. Variabel & Konstanta
```arca
let x = 42;             // inferensi tipe
let y: i64 = 100;       // anotasi tipe eksplisit
const MAX_CONN = 1024;  // konstanta
x = x + 1;              // reassignment variabel lokal
```

---

## 3. Fungsi & Control Flow
```arca
fn add(a: i64, b: i64) -> i64 {
    return a + b;
}

fn classify(n: i32) -> i32 {
    if n < 0 { -1 } else if n == 0 { 0 } else { 1 }
}

fn loops() {
    let i = 0;
    while i < 5 {
        i = i + 1;
    }

    for j in 0..10 {
        println(j);
    }

    loop {
        break;
    }
}
```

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
        Status::Ok => 1,
        _ => 0,
    }
}
```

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

---

## 6. Error Handling (`T ! E`, `?`, `fail()`, `try`/`catch`, `defer`)
```arca
fn divide(a: i64, b: i64) -> i64 ! string {
    if b == 0 {
        return fail("division by zero"); // atau langsung return "division by zero"
    }
    return a / b;
}

fn compute(a: i64, b: i64) -> i64 ! string {
    let res = divide(a, b)?; // propagasi error otomatis jika gagal
    return res * 2;
}

fn run_safe() {
    defer println("cleanup!");
    try {
        let res = divide(10, 2);
        println("ok");
    } catch err {
        println("caught error");
    }
}
```

---

## 7. Zero-Cost C FFI (`extern fn`)
```arca
extern fn arca_sqlite_open(path: string) -> i64
extern fn arca_sqlite_exec(handle: i64, sql: string) -> i32
extern fn arca_sqlite_close(handle: i64)
```
Fungsi `extern fn` dikompilasi langsung menjadi pemanggilan fungsi C tanpa *stack-switching overhead* (seperti `cgo`).

---

## 8. Concurrency & Inline Tests
```arca
fn worker() {
    spawn {
        println("running on work-stealing deque!");
    }
}

test "basic arithmetic" {
    assert(1 + 2 == 3);
}
```
