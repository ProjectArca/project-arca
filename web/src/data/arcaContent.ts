export interface CodeSpecimen {
  id: string
  filename: string
  label: string
  summary: string
  backendNote: string
  code: string
}

export const ARCA_SPECIMENS: CodeSpecimen[] = [
  {
    id: 'http-api',
    filename: 'http_api.arca',
    label: 'HTTP Server (119k RPS)',
    summary: 'Multi-core SO_REUSEPORT kqueue routing with first-class fn pointers and zero-escape JSON templates.',
    backendNote: 'Compiles to 79 KB native binary · 0 extern fn',
    code: `import { get as env_get } from "std/env"
import { parse_int } from "std/string"
import { App } from "arca-web"
import { Context } from "arca-web/context"
import { json_get } from "arca-web/json"

fn handle_json(ctx: Context) -> i32 {
    ctx.reply_json(200, \`{"message":"hello","ok":true}\`)
}

fn handle_user(ctx: Context) -> i32 {
    let id = ctx.param("id")
    ctx.reply_json(200, \`{"id":"\${id}","role":"member"}\`)
}

fn handle_echo(ctx: Context) -> i32 {
    let body = ctx.body()
    let name = json_get(body, "name")
    ctx.reply_json(200, \`{"echo":"\${name}"}\`)
}

fn main() -> i32 ! string {
    let mut port = 8080
    let raw = env_get("PORT")
    if raw != "" { port = parse_int(raw) }

    let app = App.bind(port)?
    app.get_fn("/json", handle_json)
    app.get_fn("/users/:id", handle_user)
    app.post_fn("/echo", handle_echo)
    app.serve()
    0
}`,
  },
  {
    id: 'error-unions',
    filename: 'error_unions.arca',
    label: 'Error Unions (T ! E)',
    summary: 'One obvious way to propagate errors: T ! E with postfix ?, fail(), and block-scoped defer cleanup.',
    backendNote: 'C ABI { is_err, ok, err } · auto stderr exit(1) from main',
    code: `fn divide(a: i64, b: i64) -> i64 ! string {
    if b == 0 {
        return fail("division by zero")
    }
    a / b
}

fn compute(x: i64, y: i64) -> i64 ! string {
    defer println("scope cleanup ran cleanly")
    let mut acc = divide(x, y)?
    acc += 10
    acc * 2
}

fn main() -> i32 ! string {
    let result = compute(84, 2)?
    let msg = \`{"result":\${result},"status":"ok"}\`
    println(msg)
    0
}`,
  },
  {
    id: 'match-fn-ptr',
    filename: 'match_fn_ptr.arca',
    label: 'Match & fn Pointers',
    summary: 'Exhaustive enum payload destructuring (E0214), dot-separated enum variants, and zero-overhead fn(A) -> R values.',
    backendNote: 'Verified by Cranelift & C differential oracle',
    code: `enum Status {
    Ok,
    Retry(i32),
    Failed(string)
}

fn apply(x: i32, f: fn(i32) -> i32) -> i32 {
    f(x)
}

fn bump(n: i32) -> i32 { n * 2 + 1 }

fn handle_status(s: Status) -> i32 {
    match s {
        Status.Ok => 0,
        Status.Retry(ms) => ms,
        Status.Failed(_) => 1,
    }
}

fn main() -> i32 {
    let wait_ms = handle_status(Status.Retry(25))
    let scaled = apply(wait_ms, bump)
    println(\`wait=\${wait_ms},scaled=\${scaled}\`)
    0
}`,
  },
  {
    id: 'oris-simd',
    filename: 'oris_vector_db.arca',
    label: 'SIMD Vector DB',
    summary: 'ARM NEON cosine similarity paired with O(1) FrameArena scratch allocation and SQLite WAL persistence.',
    backendNote: 'libs/arca-native + libs/arca-sqlite · 0 extern fn',
    code: `import { Context } from "arca-web/context"
import { json_escape, json_get } from "arca-web/json"
import { Database } from "arca-sqlite"
import { simd_cosine_ptr, simd_parse_csv_ptr } from "arca-native"
import { FrameArena } from "arca-native/arena"

fn search_inner(db: Database, ctx: Context, dims: i32) -> i32 ! string {
    let qvec = json_get(ctx.body(), "vec")
    let arena = FrameArena.new(65536)
    defer arena.destroy()

    let qbuf = arena.alloc_simd(512)
    let cbuf = arena.alloc_simd(512)
    let _q = simd_parse_csv_ptr(qbuf, dims, qvec)

    let stmt = db.prepare("SELECT id, vec FROM vectors ORDER BY id")?
    let mut best_id = ""
    let mut best_score = -2.0

    while stmt.next_row() {
        let row = stmt.row()
        if simd_parse_csv_ptr(cbuf, dims, row.get_str(1)) > 0 {
            let sim = simd_cosine_ptr(qbuf, cbuf, dims)
            if sim > best_score {
                best_score = sim
                best_id = row.get_str(0)
            }
        }
    }
    stmt.finalize()
    ctx.reply_json(200, \`{"best_id":"\${json_escape(best_id)}","score":\${best_score}}\`)
}`,
  },
  {
    id: 'generics-hal',
    filename: 'generics_hal.arca',
    label: 'Generics & --no-std',
    summary: 'HIR monomorphized Box<T>, Pair<A, B>, fn identity<T>, nested Box<Box<i64>>, and type inference with zero runtime boxing.',
    backendNote: 'Monomorphized in HIR · zero GC · --no-std ready',
    code: `struct Box<T> {
    val: T
}

extend Box<T> {
    fn get(self) -> T {
        self.val
    }
}

struct Pair<A, B> {
    first: A,
    second: B
}

fn identity<T>(x: T) -> T { x }

fn main() -> i32 {
    let bx = Box<i64> { val: 42 }
    let inferred = Box { val: identity("v0.2027.01") }
    let nested = Box<Box<i64>> { val: bx }
    let p = Pair<i64, string> { first: nested.val.get(), second: inferred.get() }
    println(\`\${p.second}:box=\${p.first}\`)
    0
}`,
  },
]

export interface BenchmarkMetricRow {
  runtime: 'Arca' | 'Rust' | 'Go' | 'Bun'
  detail: string
  value: number
  display: string
  unit: string
  secondary?: string
  higherIsBetter: boolean
  isArca?: boolean
}

export interface BenchmarkSuite {
  id: 'http' | 'footprint' | 'sqlite' | 'compute'
  title: string
  subtitle: string
  methodology: string
  rowsPeak: BenchmarkMetricRow[]
  rowsLatest?: BenchmarkMetricRow[]
}

export const BENCHMARK_SUITES: BenchmarkSuite[] = [
  {
    id: 'http',
    title: 'HTTP JSON API & Routing (c=50 keep-alive)',
    subtitle: 'Identical /json, /users/:id, and POST /echo endpoints across interleaved rounds (median of 3).',
    methodology: 'Apple M1 8-core, macOS 27.2.1 · http_load.c keep-alive · 40,000 reqs/round · 0 errors.',
    rowsPeak: [
      { runtime: 'Arca', detail: 'arca-web SO_REUSEPORT (-O3)', value: 119073, display: '119,073', unit: 'RPS', secondary: 'p99 0.81 ms · 4.7 MB peak RSS', higherIsBetter: true, isArca: true },
      { runtime: 'Rust', detail: 'axum 0.7 + tokio (--release)', value: 111208, display: '111,208', unit: 'RPS', secondary: 'p99 0.84 ms · 6.3 MB peak RSS', higherIsBetter: true },
      { runtime: 'Go', detail: 'net/http (-ldflags="-s -w")', value: 105164, display: '105,164', unit: 'RPS', secondary: 'p99 1.78 ms · 20.8 MB peak RSS', higherIsBetter: true },
      { runtime: 'Bun', detail: 'Bun.serve 1.4.2 (--compile)', value: 88082, display: '88,082', unit: 'RPS', secondary: 'p99 1.11 ms · 44.7 MB peak RSS', higherIsBetter: true },
    ],
    rowsLatest: [
      { runtime: 'Arca', detail: 'c=10 throughput · 4.8 MB peak RSS', value: 66307, display: '66,307', unit: 'c=10 RPS', secondary: 'c=50 55.4k under thermal load (96% floor)', higherIsBetter: true, isArca: true },
      { runtime: 'Rust', detail: 'c=10 throughput · 6.3 MB peak RSS', value: 59536, display: '59,536', unit: 'c=10 RPS', secondary: 'c=50 75.2k · p99 1.64 ms', higherIsBetter: true },
      { runtime: 'Bun', detail: 'c=10 throughput · 43.4 MB peak RSS', value: 41834, display: '41,834', unit: 'c=10 RPS', secondary: 'c=50 43.1k · p99 2.48 ms', higherIsBetter: true },
      { runtime: 'Go', detail: 'c=10 throughput · 20.5 MB peak RSS', value: 39201, display: '39,201', unit: 'c=10 RPS', secondary: 'c=50 56.2k · p99 5.61 ms', higherIsBetter: true },
    ],
  },
  {
    id: 'footprint',
    title: 'Warm Build, Binary Footprint & Cold Start',
    subtitle: 'Deterministic C codegen + object cache & lazy dlopen TLS. Measured via fork/exec C harness.',
    methodology: 'Lower is better · Binary size via stat(1) · Cold start measured from spawn() to first HTTP 200.',
    rowsPeak: [
      { runtime: 'Arca', detail: 'Cold start median (5 runs)', value: 3.81, display: '3.81', unit: 'ms', secondary: '79 KB binary · 241 ms warm build', higherIsBetter: false, isArca: true },
      { runtime: 'Rust', detail: 'Cold start median (5 runs)', value: 10.23, display: '10.23', unit: 'ms', secondary: '1,698 KB binary · 1,876 ms warm build', higherIsBetter: false },
      { runtime: 'Go', detail: 'Cold start median (5 runs)', value: 14.40, display: '14.40', unit: 'ms', secondary: '5,414 KB binary · 230 ms warm build', higherIsBetter: false },
      { runtime: 'Bun', detail: 'Cold start median (5 runs)', value: 19.94, display: '19.94', unit: 'ms', secondary: '60,768 KB binary · 196 ms compile', higherIsBetter: false },
    ],
    rowsLatest: [
      { runtime: 'Arca', detail: 'Warm rebuild (http_api)', value: 52, display: '52', unit: 'ms', secondary: '79 KB binary · 7.15 ms cold start', higherIsBetter: false, isArca: true },
      { runtime: 'Go', detail: 'Warm rebuild (http_api)', value: 409, display: '409', unit: 'ms', secondary: '5,414 KB binary · 12.89 ms cold start', higherIsBetter: false },
      { runtime: 'Bun', detail: 'bun build --compile', value: 1414, display: '1,414', unit: 'ms', secondary: '60,768 KB binary · 17.85 ms cold start', higherIsBetter: false },
      { runtime: 'Rust', detail: 'Incremental release rebuild', value: 3320, display: '3,320', unit: 'ms', secondary: '1,698 KB binary · 8.17 ms cold start', higherIsBetter: false },
    ],
  },
  {
    id: 'sqlite',
    title: 'SQLite Heavy I/O (WAL Mode)',
    subtitle: '50,000 transactional inserts + 10,000 indexed point-reads with sum_len checksum verified.',
    methodology: 'PRAGMA journal_mode=WAL; synchronous=NORMAL · SQLite 3.54.0 amalgamation.',
    rowsPeak: [
      { runtime: 'Rust', detail: 'rusqlite 0.32 (50k inserts)', value: 25, display: '25', unit: 'ms', secondary: '19 ms reads · 4.22 MB RSS', higherIsBetter: false },
      { runtime: 'Arca', detail: 'arca-sqlite (50k inserts)', value: 31, display: '31', unit: 'ms', secondary: '20 ms reads · 4.59 MB RSS', higherIsBetter: false, isArca: true },
      { runtime: 'Bun', detail: 'bun:sqlite (50k inserts)', value: 52, display: '52', unit: 'ms', secondary: '45 ms reads · 33.83 MB RSS', higherIsBetter: false },
      { runtime: 'Go', detail: 'mattn/go-sqlite3 (50k inserts)', value: 57, display: '57', unit: 'ms', secondary: '38 ms reads · 13.25 MB RSS', higherIsBetter: false },
    ],
  },
  {
    id: 'compute',
    title: 'Compute Loop & Hardware SHA-256',
    subtitle: '100 × 1 MB SHA-256 digests + prime sieve loop up to 200,000 (17,984 primes).',
    methodology: 'Instant nanosecond clock parity · OpenSSL 3.5.2 EVP SHA-256 · mem2reg AIR optimization.',
    rowsPeak: [
      { runtime: 'Go', detail: 'crypto/sha256 + loop', value: 71, display: '71', unit: 'ms SHA', secondary: '4 ms primes 200k', higherIsBetter: false },
      { runtime: 'Bun', detail: 'CryptoHasher + JSC', value: 73, display: '73', unit: 'ms SHA', secondary: '7 ms primes 200k', higherIsBetter: false },
      { runtime: 'Arca', detail: 'arca-crypto + -O3 loop', value: 74, display: '74', unit: 'ms SHA', secondary: '5 ms primes 200k (tied w/ Rust)', higherIsBetter: false, isArca: true },
      { runtime: 'Rust', detail: 'pure-Rust sha2 crate', value: 483, display: '483', unit: 'ms SHA', secondary: '5 ms primes 200k', higherIsBetter: false },
    ],
  },
]

export const ECOSYSTEM_PACKAGES = [
  { name: 'arca-web', role: 'Multi-core SO_REUSEPORT kqueue/epoll server, radix router, middleware, SSE', status: '119k RPS · 4.7 MB RSS' },
  { name: 'arca-sqlite', role: 'SQLite 3.54.0 WAL default, Pool, Transaction, QueryBuilder, Migrator', status: '31 ms 50k inserts · 20 ms reads' },
  { name: 'arca-crypto', role: 'OpenSSL 3.5.2 hardware SHA-256, AES-256-GCM, Ed25519, ML-DSA-65, ML-KEM-768', status: '74 ms / 100 MB · NIST PQC KAT' },
  { name: 'arca-native', role: 'ARM NEON SIMD vectors, O(1) FrameArena, Canvas2D software/native rasterizer', status: '0 leaks across 120-frame loop' },
  { name: 'arca-desk', role: 'Cross-platform desktop WebView + typed IPC (WKWebView, WebKitGTK, WebView2)', status: 'macOS · Linux · Windows' },
  { name: 'arca-cli-kit', role: 'Subcommands, typed flags, positional args, OS argv/exit-code integration', status: 'Zero external deps' },
]

export const SYNTAX_RULES = [
  {
    title: 'Explicit Mutability (let vs let mut)',
    note: 'Reassignment without mut fails typechecking (E0213). Trailing semicolons are omitted canonically.',
    code: `let port = 8080
let mut retries = 0
retries += 3`,
  },
  {
    title: 'Dot Access Only (No :: Operator)',
    note: 'Static constructors, instance methods, and enum variants all use dot notation uniformly.',
    code: `enum Mode { Fast, Safe(i32) }
let m = Mode.Safe(42)
let db = Database.open("./app.db")?`,
  },
  {
    title: 'Single Error Mechanism: T ! E',
    note: 'No Result<T, E> wrapper. Propagate errors cleanly with ? or return fail("...") up to main().',
    code: `fn parse_port(raw: string) -> i32 ! string {
    if raw == "" { return fail("missing PORT") }
    parse_int(raw)
}`,
  },
  {
    title: 'Backtick JSON Template Literals',
    note: 'Interpolate i32, i64, f64, bool, and string cleanly inside backticks without escaping double quotes.',
    code: `let body = \`{"sha_ms":\${sha_ms},"ok":\${count > 0}}\`
ctx.reply_json(200, body)`,
  },
]
