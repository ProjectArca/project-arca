# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + React (TypeScript) in `web/`, deployed to Cloudflare Pages (`arca-lang.pages.dev`).

## Users

- Primary (inferred from brief): Systems, backend, and AI-assisted developers evaluating Arca as a fast, zero-GC alternative to Go and Rust for HTTP APIs, embedded SQLite workloads, native GUI/SIMD compute, and post-quantum security.

## Product Purpose

Present the Arca programming language (`v0.2026.12` / `v0.2027` milestone release) on `arca-lang.pages.dev`: communicate Arca's compiled ergonomics and zero-GC performance, showcase verified syntax with a custom-built Arca tokenizer/syntax highlighter, and present audited head-to-head benchmarks against Rust, Go, and Bun.

## Positioning

TypeScript-and-Go readability compiled statically to native C (`zig cc -O3`) and Cranelift machine code without garbage collection: achieving **119,073 RPS** at `c=50` with **4.7 MB Peak RSS**, **79 KB** native binaries, **52–241 ms** warm rebuilds, **3.8–7.1 ms** cold starts, and `0 extern fn` application code.

## Operating Context

Developers read syntax examples, switch between interactive Arca language samples, test live custom syntax highlighting, compare audited keep-alive benchmarks and memory footprints side-by-side against Rust (`axum`+tokio), Go (`net/http`), and Bun, and copy CLI commands to try Arca locally.

## Capabilities and Constraints

- Custom client-side Arca lexer/syntax highlighter (React/TS) built from Arca's actual lexer rules (keywords `fn`, `let`, `mut`, `struct`, `enum`, `extend`, `interface`, `implements`, `match`, `defer`, `fail`, `import`, `export`; types `i32`/`i64`/`f64`/`bool`/`string`/`void`/`dyn`; error union `!` and `?`; backtick template strings `` `...${expr}...` ``; compound assignments; comments).
- Zero unverified or fabricated benchmark claims; all numbers sourced directly from `docs/BENCHMARK_REPORT.md` and audited runs of `./showcases/benchmarks/run_benchmarks.sh`.
- Verified working Arca code examples sourced from `docs/LANGUAGE_GUIDE.md` and `showcases/`.
- Undecided / inferred: English-first technical developer copy with optional bilingual glossary cues (inferred from standard developer landing page conventions after prompt returned no override).

## Evidence on Hand

- Audited benchmark report: `docs/BENCHMARK_REPORT.md` & observed runs (`119,073 RPS` @ `c=50` / `4.7 MB` RSS unloaded M1; `66,307 RPS` @ `c=10`, `52 ms` warm build, `79 KB` binary, `31 ms / 20 ms` SQLite WAL, `74 ms` SHA-256, `5 ms` primes 200k, `3.8–7.1 ms` cold start).
- Language spec & examples: `docs/LANGUAGE_GUIDE.md`, `showcases/examples/kilat-js`, `showcases/examples/lumbung-s3`, `showcases/examples/oris-vector-db`, `showcases/examples/forge-ade-proto`.
- Toolchain & libraries: `arca` (19 Rust crates, C & Cranelift backends), `arca-web`, `arca-sqlite`, `arca-crypto`, `arca-desk`, `arca-native`, `arca-cli-kit`.

## Product Principles

1. Lead with runnable, compiler-checked Arca code and honest, reproducible benchmark methodology — never marketing fluff.
2. Highlighting accuracy mirrors Arca's real grammar (``.`` enum variants, `T ! E`, `let mut`, `` `${expr}` ``, no semicolons).
3. Fast static bundle with zero external heavyweight syntax libraries — everything renders cleanly at desktop and mobile viewports.
