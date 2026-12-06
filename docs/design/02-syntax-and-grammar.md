# 02 — Syntax & Grammar

- **Status:** `Implemented (v0.2026.13)`
- **Version:** `0.2026.13`
- **Related Crates:** `arca-lexer`, `arca-ast`, `arca-parser`, `arca-fmt`, `arca-lsp`

---

## Overview & Motivation

Sintaks Arca dirancang agar pembaca berpengalaman TypeScript, Go, maupun Rust dapat membaca kode dalam hitungan menit tanpa kejutan sintaks, sementara compiler (serta formatter `arca fmt`) tetap menjaga satu bentuk kanonik (*zero ambiguity* antara ekspresi, blok, dan interpolasi string).

---

## Design & Semantics

### Ringkasan Grammar Formal (EBNF Konseptual)

```ebnf
Program        := { Item } ;
Item           := ImportDecl | ExternDecl | ConstDecl | StructDecl
                | ExtendDecl | EnumDecl | InterfaceDecl | FnDecl | TestDecl ;

ImportDecl     := "import" ( "{" ImportSpec { "," ImportSpec } "}" | Ident ) "from" StringLit ;
StructDecl     := [ "export" ] "struct" Ident [ "implements" Ident ] "{" { FieldDecl } "}" ;
ExtendDecl     := "extend" Ident "{" { FnDecl } "}" ;
EnumDecl       := [ "export" ] "enum" Ident "{" { VariantDecl } "}" ;
VariantDecl    := Ident [ "(" TypeAnn { "," TypeAnn } ")" ] ;
FnDecl         := [ "export" ] "fn" Ident "(" [ ParamList ] ")" [ "->" TypeAnn ] Block ;

TypeAnn        := PrimType | Ident | TypeAnn "!" TypeAnn
                | "fn" "(" [ TypeAnnList ] ")" "->" TypeAnn
                | "[" TypeAnn "]" | "Option" "<" TypeAnn ">"
                | "ref" "<" TypeAnn ">" | "ptr" "<" TypeAnn ">" | "dyn" Ident ;

Block          := "{" { Stmt } [ Expr ] "}" ;
Stmt           := VarDecl | AssignStmt | ReturnStmt | DeferStmt | BreakContinue | ExprStmt ;
VarDecl        := "let" [ "mut" ] Ident [ ":" TypeAnn ] "=" Expr ;
AssignStmt     := Ident ( "=" | "+=" | "-=" | "*=" | "/=" ) Expr ;
```

### Invariants Sintaks & Perilaku Parser

1. **Dot-Only Uniformity (`.`):**
   - Method instance (`ctx.reply_json(...)`), konstruktor/static function (`App.bind(port)`), namespace modul (`math.sqrt`), dan varian enum (`Status.Ok`, `Status.Err(code)`) **semuanya memakai titik `.`**.
   - Tidak ada `::` di lexer/parser.
2. **Semicolon Opsional — Tanpa `;` Kanonik:**
   - Statement dipisahkan oleh newline dan batas blok `{ ... }`. `arca fmt` menghapus `;` berlebih; `;` hanya dibutuhkan bila dua statement ditulis pada satu baris.
   - *Catat batas parser:* Karena `;` opsional, hindari memulai baris baru tepat dengan tanda kurung buka `(` setelah ekspresi/assignment, sebab lexer/parser dapat menafsirkannya sebagai call `expr(...)`.
3. **Kewajiban `let mut` & Compound Assignment:**
   - Variabel `let x = 1` bersifat immutable secara default; reassignment (`x = 2`, `x += 1`) ditolak pada fase typechecking dengan kode `E0213`.
   - Operator `+=`, `-=`, `*=`, `/=` berlaku pada numerik (`i*`, `u*`, `f*`), dan `+=` juga mendukung konkatenasi `string` (diturunkan ke `arca_strcat`).
4. **Template Literals (`` `...${expr}...` ``):**
   - Token backtick di-scan di `arca-lexer`, dipecah menjadi urutan `TemplatePart::Lit` + `TemplatePart::Expr` melalui sub-parser, dan diturunkan AIR menjadi penggabungan string dengan auto-konversi tipe (`i32`/`i64` -> `arca_int_to_str`, `f32`/`f64` -> `arca_f64_to_str`, `bool` -> `arca_bool_to_str`, `string` langsung).
   - Memungkinkan payload JSON tanpa escape `\"`:
     ```arca
     fn format_reading(id: i64, ok: bool) -> string {
         `{"id":${id},"ok":${ok}}`
     }
     ```
5. **Batas Rekursi Parser (`MAX_PARSE_DEPTH = 256`):**
   - `Parser::with_depth` menjaga parser (`expr`, `stmt`, `types`, `mod`) dari stack overflow C/Rust akibat input korup atau serangan DoS; kedalaman > 256 menghasilkan diagnostik terstruktur `E0199` dan exit non-zero (`arca/crates/arca-parser/src/parser/mod.rs:19`).
6. **Komentar:** Hanya komentar baris `// ...` yang valid secara resmi.
7. **Looping Kanonik:** Hanya `while cond { ... }` dan `loop { ... }`; konstruksi `for x in a..b` sengaja belum/tidak dipakai agar iterasi eksplisit.

---

## Trade-offs & Rejected Alternatives

| Keputusan | Alternatif Ditolak | Rasional Trade-Off |
| :--- | :--- | :--- |
| **Dot `.` untuk enum & static fn** | `Enum::Variant` ala C++/Rust | Mengurangi kebingungan LLM & manusia antara `.` vs `::` saat melakukan chaining maupun import alias. |
| **Backtick `` `...${e}...` `` tanpa makro format** | `format!("{}", x)` atau `printf!` | Lebih bersih untuk payload HTTP/JSON/SQL/HTML tanpa double-escaping `\"`. |
| **Tanpa `;` kanonik + `arca fmt` K&R** | Wajib `;` ala C/Rust | Noise visual turun ~15–20%; risiko *newline call ambiguity* didokumentasikan dan terdeteksi langsung saat `arca check`. |
| **Loop eksplisit `while`/`loop`** | `for..in` iterator trait kompleks di core awal | Meminimalkan hidden allocation/closure saat kompilasi `-ffreestanding` maupun `mem2reg` C codegen. |

---

## Implementation Notes & References
- Lexer & template tokenization: `arca/crates/arca-lexer/src/`
- Recursive descent + Pratt parser & depth guard: `arca/crates/arca-parser/src/parser/{mod,expr,stmt,types,prefix}.rs`
- Formatter kanonik 4-spasi: `arca/crates/arca-fmt/src/`
- Panduan sintaks ringkas AI: [`../guides/language-guide.md`](../guides/language-guide.md) & [`../llms.txt`](../llms.txt)
