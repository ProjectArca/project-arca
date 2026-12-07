import type { WikiArticle } from './wikiTypes'

const EXT_DOCS = 'https://github.com/ProjectArca/project-arca/blob/main/docs/guides/external-libs.md'

export const BACKEND_WIKI_ARTICLES: WikiArticle[] = [
  {
    slug: 'libs/arca-web',
    title: 'arca-web',
    group: 'backend',
    groupLabel: 'Backend & Web',
    badge: 'External C FFI',
    summary:
      'Multi-core SO_REUSEPORT (kqueue macOS / epoll Linux) HTTP/1.1 & RFC 6455 WebSocket server, radix router, middleware, SSE, and --embed-dir static serving.',
    paragraphs: [
      'Powers Arca production HTTP benchmarks (90,754 RPS @ c=10, 62,412 RPS @ c=50, 4.8 MB peak RSS) with per-request arena reset on each request cycle. Supports typed fn(Context) -> i32 handler routing via App and RouteGroup.',
      'Security guards built in: 16 KB HTTP header cap (431), duplicate Content-Length / CL+TE request smuggling rejection (400), CRLF injection rejection, and RFC 6455 SHA-1 + Base64 WebSocket handshake.',
    ],
    install: {
      label: 'Add to arca.toml',
      snippet: `[dependencies]
arca-web = { git = "https://github.com/ProjectArca/arca-web.git", tag = "main" }
# Or monorepo local workspace:
# arca-web = { path = "../libs/arca-web" }`,
      prereqs: 'None (pure C99 + OS kqueue / epoll sockets)',
    },
    apiGroups: [
      {
        title: 'App, Context & Routing',
        rows: [
          { symbol: 'App', signature: 'App.bind(port) -> App ! string, .get_fn/.post_fn/.put_fn/.patch_fn/.delete_fn(pat, fn), .scope(prefix), .serve(), .next_timeout(ms), .dispatch_fn(ctx)', description: 'Multi-core SO_REUSEPORT server & radix router with function-pointer handlers.' },
          { symbol: 'Context', signature: '.param(k), .header(k), .query(k), .body(), .json_str(k), .json_i64(k), .reply_json(code, s), .reply_text, .reply_embedded(p)', description: 'Request parsing and zero-copy per-request response emission.' },
          { symbol: 'Middleware', signature: 'cors(), Cors.with_origin(o), logger(), bearer_auth(tok), rate_limiter(max, win_ms) -> ctx.use_cors/use_auth/use_rate_limit', description: 'Composable security & telemetry middleware helpers.' },
          { symbol: 'WebSocket & SSE', signature: 'ctx.upgrade_ws() -> WsConn ! string (.send, .recv, .close) | ctx.sse() -> SseStream', description: 'RFC 6455 WebSocket frames and Server-Sent Events streaming.' },
          { symbol: 'JsonBuilder', signature: 'JsonBuilder.begin(), .str(k, v), .num(k, n), .flag(k, b), .build() | json_get, json_escape, url_decode', description: 'Safe JSON builder and parser utilities.' },
        ],
      },
    ],
    exampleTitle: 'REST API + Middleware with Zero extern fn',
    exampleCode: `import { App } from "arca-web"
import { Context } from "arca-web/context"
import { cors } from "arca-web/middleware"

fn handle_user(ctx: Context) -> i32 {
    if !ctx.use_cors(cors()) { return 0 }
    let id = ctx.param("id")
    ctx.reply_json(200, \`{"id":"\${id}","ok":true}\`)
}

fn main() -> i32 ! string {
    let app = App.bind(8080)?
    let api = app.scope("/api")
    api.get_fn("/users/:id", handle_user)
    app.serve()
    0
}`,
    verifyCmd: 'bash libs/arca-web/tests/run_web_e2e.sh',
    docsUrl: `${EXT_DOCS}#1-arca-web`,
  },
  {
    slug: 'libs/arca-sqlite',
    title: 'arca-sqlite',
    group: 'backend',
    groupLabel: 'Backend & Web',
    badge: 'External C FFI',
    summary:
      'Bundled SQLite 3.54.0 amalgamation (WAL mode enabled by default) with Pool, Transaction, Statement, QueryBuilder, and Migrator.',
    paragraphs: [
      'Delivers 50,000 transactional inserts in 40 ms and 10,000 point-reads in 27 ms at 4.62 MB peak RSS using parameterized prepared statements and C amalgamation compilation.',
      'QueryBuilder and Migrator prevent SQL injection through strict identifier checks and indexed parameter binding.',
    ],
    install: {
      label: 'Add to arca.toml',
      snippet: `[dependencies]
arca-sqlite = { git = "https://github.com/ProjectArca/arca-sqlite.git", tag = "main" }
# Or monorepo local workspace:
# arca-sqlite = { path = "../libs/arca-sqlite" }`,
      prereqs: 'None (vendor/sqlite3.c bundled)',
    },
    apiGroups: [
      {
        title: 'Database, Pool, Transactions & Builder',
        rows: [
          { symbol: 'Database & Pool', signature: 'Database.open(path) -> Database ! string, .exec(sql), .prepare(sql), .close() | Pool.connect(path, size)', description: 'WAL-mode database handle and connection pool.' },
          { symbol: 'Transaction', signature: 'Transaction.begin(db) -> Transaction ! string, .exec(sql), .commit(), .rollback(), .auto_rollback()', description: 'Lexical defer tx.auto_rollback() transactional guard.' },
          { symbol: 'Statement & Row', signature: '.bind_str, .bind_i64, .bind_f64, .next_row(), .row() -> Row (.get_str, .get_i64, .get_f64, .is_null), .exec(), .finalize()', description: 'Typed bound query execution and row reading.' },
          { symbol: 'QueryBuilder & Migrator', signature: 'QueryBuilder.{select,insert,update,delete}, .where_eq, .query(db), .free() | Migrator.new(db)?.apply(ver, name, sql)', description: 'Structured SQL builder and idempotent _arca_migrations tracker.' },
        ],
      },
    ],
    exampleTitle: 'Transactional Write & Parameterized Query',
    exampleCode: `import { Database } from "arca-sqlite"
import { Transaction } from "arca-sqlite/tx"
import { QueryBuilder } from "arca-sqlite/query"

fn main() -> i32 ! string {
    let db = Database.open("./app.db")?
    let tx = Transaction.begin(db)?
    defer tx.auto_rollback()
    tx.exec("CREATE TABLE IF NOT EXISTS items (id INTEGER PRIMARY KEY, name TEXT)")?
    tx.commit()?

    let qb = QueryBuilder.select("items", "id, name")
    defer qb.free()
    let st = qb.query(db)?
    defer st.finalize()
    while st.next_row() {
        println(st.row().get_str(1))
    }
    db.close()
    0
}`,
    verifyCmd: 'bash libs/arca-sqlite/tests/run_sqlite_e2e.sh',
    docsUrl: `${EXT_DOCS}#2-arca-sqlite`,
  },
  {
    slug: 'libs/arca-pg',
    title: 'arca-pg',
    group: 'backend',
    groupLabel: 'Backend & Web',
    badge: 'External C FFI',
    summary:
      'PostgreSQL client loaded dynamically via dlopen(libpq) with connection Pool, $1/$2 PgQueryBuilder, PgTransaction, PgMigrator, and DSN parser.',
    paragraphs: [
      'Uses dynamic dlopen resolution on libpq.5.dylib / libpq.so.5 so binaries stay small and portable while retaining full PostgreSQL wire performance.',
    ],
    install: {
      label: 'Add to arca.toml',
      snippet: `[dependencies]
arca-pg = { git = "https://github.com/ProjectArca/arca-pg.git", tag = "main" }
# Or monorepo local workspace:
# arca-pg = { path = "../libs/arca-pg" }`,
      prereqs: 'libpq shared library (macOS: brew install libpq; Linux: apt install libpq5)',
    },
    apiGroups: [
      {
        title: 'PostgreSQL APIs',
        rows: [
          { symbol: 'PgDatabase & PgPool', signature: 'PgDatabase.connect(dsn) -> PgDatabase ! string, .exec, .query(sql, params) | PgPool.connect(dsn, max)', description: 'PostgreSQL connection handle and pool.' },
          { symbol: 'PgTransaction', signature: 'PgTransaction.begin(db), .exec, .query, .commit, .rollback, .auto_rollback', description: 'ACID transaction scope with defer rollback support.' },
          { symbol: 'PgParams & PgResult', signature: 'PgParams.new(), .push_str, .push_i64 | PgResult (.row_count, .get_str, .get_i64, .is_null, .free)', description: 'Safe $1, $2 binding parameters and result matrix.' },
          { symbol: 'PgQueryBuilder & PgMigrator', signature: 'PgQueryBuilder.{select,insert,update,delete}, .where_eq, .query(db) | PgMigrator.new(db)?.apply(ver, name, sql)', description: 'PostgreSQL placeholder builder, DSN parser (parse_dsn), and migrations.' },
        ],
      },
    ],
    exampleTitle: 'Query PostgreSQL Users with Parameters',
    exampleCode: `import { PgDatabase } from "arca-pg"
import { PgQueryBuilder } from "arca-pg/query"

fn main() -> i32 ! string {
    let db = PgDatabase.connect("postgres://postgres:postgres@127.0.0.1:5432/app")?
    defer db.close()
    let qb = PgQueryBuilder.select("users", "id, email")
    defer qb.free()
    qb.where_eq("status", "active")
    let res = qb.query(db)?
    defer res.free()
    println(\`rows=\${res.row_count()}\`)
    0
}`,
    verifyCmd: 'bash libs/arca-pg/tests/run_pg_e2e.sh',
    docsUrl: `${EXT_DOCS}#3-arca-pg`,
  },
  {
    slug: 'libs/arca-redis',
    title: 'arca-redis',
    group: 'backend',
    groupLabel: 'Backend & Web',
    badge: 'Pure Arca',
    summary:
      'Pure-Arca streaming RESP2 client over std/net supporting PING, GET, SET, SET_EX, INCR, DEL, EXISTS, PUBLISH, and SUBSCRIBE.',
    paragraphs: [
      'Zero custom C code—built completely in modular Arca modules (lib.arca + resp.arca) over std/net and tested live against ArcaKV.',
    ],
    install: {
      label: 'Add to arca.toml',
      snippet: `[dependencies]
arca-redis = { git = "https://github.com/ProjectArca/arca-redis.git", tag = "main" }
# Or monorepo local workspace:
# arca-redis = { path = "../libs/arca-redis" }`,
      prereqs: 'None (pure Arca over std/net)',
    },
    apiGroups: [
      {
        title: 'Redis RESP2 Client',
        rows: [
          { symbol: 'Redis.connect / close', signature: 'Redis.connect(host: string, port: i32) -> Redis ! string, .close()', description: 'Opens streaming RESP2 TCP connection.' },
          { symbol: 'KV Operations', signature: '.ping(), .get(k) -> string ! string, .set(k, v), .set_ex(k, v, ttl), .incr(k) -> i64 ! string, .del(k), .exists(k)', description: 'Core key-value, expiration, and atomic counter commands.' },
          { symbol: 'Pub/Sub', signature: '.publish(ch, msg) -> i64 ! string, .subscribe(ch) -> string ! string', description: 'Channel publish & subscribe streaming.' },
        ],
      },
    ],
    exampleTitle: 'Cache Session with TTL & Counter',
    exampleCode: `import { Redis } from "arca-redis"

fn main() -> i32 ! string {
    let r = Redis.connect("127.0.0.1", 6379)?
    defer r.close()
    r.set_ex("session:42", "active", 300)?
    let hits = r.incr("hits")?
    println(\`val=\${r.get("session:42")?} hits=\${hits}\`)
    0
}`,
    verifyCmd: 'bash libs/arca-redis/tests/run_redis_e2e.sh',
    docsUrl: `${EXT_DOCS}#4-arca-redis`,
  },
  {
    slug: 'libs/arca-validate',
    title: 'arca-validate',
    group: 'backend',
    groupLabel: 'Backend & Web',
    badge: 'Pure Arca',
    summary:
      'Pure-Arca fluent schema validator for JSON API bodies: string length bounds, integer ranges, emails, booleans, and regex rules.',
    paragraphs: [
      'Designed cleanly for HTTP handler validation: schema rules fail with explicit typed error strings (`void ! string`) so invalid inputs return structured HTTP 400 responses in one line.',
    ],
    install: {
      label: 'Add to arca.toml',
      snippet: `[dependencies]
arca-validate = { git = "https://github.com/ProjectArca/arca-validate.git", tag = "main" }
# Or monorepo local workspace:
# arca-validate = { path = "../libs/arca-validate" }`,
      prereqs: 'None (pure Arca)',
    },
    apiGroups: [
      {
        title: 'Schema Builder & Validator',
        rows: [
          { symbol: 'Schema.object', signature: 'fn object() -> Schema', description: 'Creates an empty JSON object validation schema.' },
          { symbol: 'Field Rules', signature: '.field_str(k, min, max, req), .field_i64(k, min, max), .field_i64_opt(k, min, max), .field_bool(k, req), .field_email(k), .field_regex(k, pat, msg)', description: 'Fluent field validators returning Schema.' },
          { symbol: 'validate / free', signature: '.validate(json_str) -> void ! string | .free()', description: 'Validates payload or returns field error message.' },
        ],
      },
    ],
    exampleTitle: 'Validate Actuator Payload in API Route',
    exampleCode: `import { Schema } from "arca-validate"

fn validate_user(body: string) -> void ! string {
    let s = Schema.object()
        .field_str("name", 2, 40, true)
        .field_email("email")
        .field_i64("age", 18, 120)
    defer s.free()
    s.validate(body)
}`,
    verifyCmd: 'bash libs/arca-validate/tests/run_validate_e2e.sh',
    docsUrl: `${EXT_DOCS}#5-arca-validate`,
  },
  {
    slug: 'libs/arca-crypto',
    title: 'arca-crypto',
    group: 'backend',
    groupLabel: 'Backend & Web',
    badge: 'External C FFI',
    summary:
      'OpenSSL 3.5.2 cryptographic bindings: SHA-256, HMAC-SHA256, AES-256-GCM AEAD, HS256 JWT verify, Ed25519, ML-DSA-65, ML-KEM-768, and CRYPTO_memcmp.',
    paragraphs: [
      'Combines classical primitives with NIST Post-Quantum FIPS 203 (ML-KEM-768) & FIPS 204 (ML-DSA-65) self-tests. Enforces strict HS256 alg/exp validation on JWTs, constant-time token comparison, and OPENSSL_cleanse zeroization.',
    ],
    install: {
      label: 'Add to arca.toml (Pinned Release Tag)',
      snippet: `[dependencies]
arca-crypto = { git = "https://github.com/ProjectArca/arca-crypto.git", tag = "0.2026.13" }
# Or monorepo local workspace:
# arca-crypto = { path = "../libs/arca-crypto" }`,
      prereqs: 'OpenSSL 3 headers & libcrypto (macOS: brew install openssl@3; Linux: apt install libssl-dev)',
    },
    apiGroups: [
      {
        title: 'Digests, Auth & Post-Quantum Crypto',
        rows: [
          { symbol: 'Hashes & HMAC', signature: 'sha256_hex(s), sha256_file_hex(path), hmac_sha256_hex(key, msg)', description: 'Hardware-accelerated EVP SHA-256 & HMAC.' },
          { symbol: 'Auth & Timing Safe', signature: 'jwt_verify_hs256(token, secret) -> string, constant_time_eq(a, b) -> bool, b64_encode, b64_decode', description: 'Constant-time CRYPTO_memcmp comparison & strict HS256+exp JWT verifier.' },
          { symbol: 'Entropy & AEAD', signature: 'uuid_v4(), random_hex(nbytes), Csprng.next_u64(), Aes256Gcm', description: 'OpenSSL RAND_bytes entropy & AES-256-GCM trait.' },
          { symbol: 'PQC & Signatures', signature: 'Ed25519.selftest, MlDsa65.selftest, HybridKem768.new().selftest()', description: 'Ed25519 + NIST ML-DSA-65 + Hybrid X25519+ML-KEM-768 KAT verified.' },
        ],
      },
    ],
    exampleTitle: 'Constant-Time Auth & SHA-256 Verification',
    exampleCode: `import { sha256_hex, constant_time_eq, uuid_v4 } from "arca-crypto"

fn main() -> i32 {
    let hash = sha256_hex("hello")
    let eq = constant_time_eq(hash, "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824")
    println(\`sha_match=\${eq} id=\${uuid_v4()}\`)
    0
}`,
    verifyCmd: 'arca run showcases/tests/crypto_kat.arca',
    docsUrl: `${EXT_DOCS}#6-arca-crypto`,
  },
  {
    slug: 'libs/arca-cli-kit',
    title: 'arca-cli-kit',
    group: 'backend',
    groupLabel: 'Backend & Web',
    badge: 'External C FFI',
    summary:
      'Command & subcommand argument parser with typed flags, positional args, automatic --help/--version generation, and OS argv integration.',
    paragraphs: [
      'Wraps C argv binding so pure Arca binaries can define nested commands (serve, migrate, status) with zero manual argv indexing.',
    ],
    install: {
      label: 'Add to arca.toml',
      snippet: `[dependencies]
arca-cli-kit = { git = "https://github.com/ProjectArca/arca-cli-kit.git", tag = "main" }
# Or monorepo local workspace:
# arca-cli-kit = { path = "../libs/arca-cli-kit" }`,
      prereqs: 'None',
    },
    apiGroups: [
      {
        title: 'CliApp & Command APIs',
        rows: [
          { symbol: 'CliApp.new & command', signature: 'CliApp.new(name, ver, desc) | .command(sub, desc) -> Command', description: 'Initializes CLI parser and registers subcommands.' },
          { symbol: 'Flags & Positionals', signature: '.flag_str(long, short, req, def, desc), .flag_i32(...), .flag_bool(...), .arg(name, req, desc)', description: 'Registers typed options cleanly on root or subcommand.' },
          { symbol: 'Parse & Read Values', signature: '.parse_os() -> bool ! string, .subcommand(), .get_str, .get_i32, .get_i64, .get_bool, .pos(i), .free()', description: 'Returns false if --help/--version printed cleanly.' },
        ],
      },
    ],
    exampleTitle: 'Subcommands & Typed Flags',
    exampleCode: `import { CliApp } from "arca-cli-kit"

fn main() -> i32 ! string {
    let app = CliApp.new("edge-ctl", "0.2027.01", "Gateway control CLI")
    defer app.free()
    let srv = app.command("serve", "Start HTTP API")
    srv.flag_i32("port", "p", false, 8080, "Port")
    if !app.parse_os()? { return 0 }
    println(\`cmd=\${app.subcommand()} port=\${app.get_i32("port")}\`)
    0
}`,
    verifyCmd: 'arca check showcases/examples/arca-edge/src/main.arca',
    docsUrl: `${EXT_DOCS}#7-arca-cli-kit`,
  },
]
