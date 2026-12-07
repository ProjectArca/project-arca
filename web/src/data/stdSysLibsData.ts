import type { WikiArticle } from './wikiTypes'

const STD_DOCS = 'https://github.com/ProjectArca/project-arca/blob/main/docs/guides/libraries.md'

function stdInstall(modName: string) {
  return {
    label: `Built-in Standard Library (${modName})`,
    snippet: `# Zero external dependencies required.\n# Import directly in any .arca file:\nimport { ... } from "${modName}"`,
    prereqs: 'None — bundled in ~/.arca/library/std/',
  }
}

export const STD_SYS_WIKI_ARTICLES: WikiArticle[] = [
  {
    slug: 'std/net',
    title: 'std/net',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: 'Blocking TCP socket listener and client connection primitives (bind, accept, connect, send, recv, close).',
    paragraphs: ['Forms the portable TCP layer underneath std/http and pure-Arca protocol clients such as arca-redis.'],
    install: stdInstall('std/net'),
    apiGroups: [
      {
        title: 'TCP Sockets',
        rows: [
          { symbol: 'TcpListener', signature: '.bind(port: i32), .accept() -> i32, .close() -> i32', description: 'Bind and accept incoming TCP sockets.' },
          { symbol: 'connect / send / recv / close', signature: 'connect(host, port) -> i32, send(fd, s) -> i32, recv(fd) -> string, close(fd) -> i32', description: 'Client socket I/O helpers.' },
        ],
      },
    ],
    exampleTitle: 'TCP Listener & Connect Pattern',
    exampleCode: `import { TcpListener } from "std/net"\n\nfn main() -> i32 {\n    let ln = TcpListener.bind(18080)\n    ln.close()\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdnet--stdhttp`,
  },
  {
    slug: 'std/os',
    title: 'std/os',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: 'Query host operating system name, CPU architecture, and available CPU cores for worker pools.',
    paragraphs: ['Used by multi-core services (like arca-web) and telemetry agents to size SO_REUSEPORT workers cleanly.'],
    install: stdInstall('std/os'),
    apiGroups: [
      {
        title: 'Host Platform Introspection',
        rows: [
          { symbol: 'name', signature: 'fn name() -> string', description: 'Returns OS name (e.g. "darwin", "linux", "windows").' },
          { symbol: 'arch', signature: 'fn arch() -> string', description: 'Returns CPU arch (e.g. "arm64", "x86_64").' },
          { symbol: 'cpu_count', signature: 'fn cpu_count() -> i32', description: 'Returns logical core count.' },
        ],
      },
    ],
    exampleTitle: 'Print Platform Summary',
    exampleCode: `import { name, arch, cpu_count } from "std/os"\n\nfn main() -> i32 {\n    println(\`\${name()}-\${arch()} (\${cpu_count()} cpus)\`)\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdenv-stdos--stdprocess`,
  },
  {
    slug: 'std/path',
    title: 'std/path',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: 'Safe path manipulation: join, normalize, filename, parent, extension, stem, and is_absolute.',
    paragraphs: ['Normalizes slashes and parent traversal segments consistently across macOS, Linux, and Windows.'],
    install: stdInstall('std/path'),
    apiGroups: [
      {
        title: 'Path Operations',
        rows: [
          { symbol: 'join / normalize', signature: 'join(a, b) -> string | normalize(p) -> string', description: 'Combines and normalizes path segments.' },
          { symbol: 'filename / parent / stem / extension', signature: '(path: string) -> string', description: 'Splits basename, parent dir, stem, and file extension.' },
          { symbol: 'is_absolute', signature: 'fn is_absolute(p: string) -> bool', description: 'Tests whether a path is anchored at root.' },
        ],
      },
    ],
    exampleTitle: 'Join & Inspect Artifact Path',
    exampleCode: `import { join, filename, extension, stem } from "std/path"\n\nfn main() -> i32 {\n    let p = join("dist/bin", "arca.tar.gz")\n    println(\`file=\${filename(p)} stem=\${stem(p)} ext=\${extension(p)}\`)\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdfs--stdpath`,
  },
  {
    slug: 'std/process',
    title: 'std/process',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: 'Spawn subprocesses, capture stdout output, or terminate immediately with an explicit exit code.',
    paragraphs: ['Provides subprocess orchestration for build scripts, CLI wrappers, and test harnesses.'],
    install: stdInstall('std/process'),
    apiGroups: [
      {
        title: 'Subprocess Control',
        rows: [
          { symbol: 'run', signature: 'fn run(cmd: string) -> i32', description: 'Executes command and returns exit status code.' },
          { symbol: 'output', signature: 'fn output(cmd: string) -> string', description: 'Runs command and captures combined text output.' },
          { symbol: 'exit', signature: 'fn exit(code: i32)', description: 'Exits current process with status code.' },
        ],
      },
    ],
    exampleTitle: 'Capture External Tool Version',
    exampleCode: `import { output } from "std/process"\n\nfn main() -> i32 {\n    println(output("uname -s"))\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdenv-stdos--stdprocess`,
  },
  {
    slug: 'std/random',
    title: 'std/random',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: 'OS CSPRNG integers, cryptographically random hex strings, and standard UUID v4 generation.',
    paragraphs: ['Backed directly by getentropy() / CryptGenRandom / /dev/urandom rather than predictable rand().'],
    install: stdInstall('std/random'),
    apiGroups: [
      {
        title: 'CSPRNG Helpers',
        rows: [
          { symbol: 'next_u64', signature: 'fn next_u64() -> i64', description: '64 bits of OS cryptographic entropy.' },
          { symbol: 'hex', signature: 'fn hex(n: i64) -> string', description: 'Generates n random bytes as lowercase hex.' },
          { symbol: 'uuid_v4', signature: 'fn uuid_v4() -> string', description: 'Generates RFC 4122 random UUID v4 string.' },
        ],
      },
    ],
    exampleTitle: 'Generate Request Trace UUID v4',
    exampleCode: `import { uuid_v4, hex } from "std/random"\n\nfn main() -> i32 {\n    println(\`req_id=\${uuid_v4()} token=\${hex(8)}\`)\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdrandom-stdstring-stdtime--stdtesting`,
  },
  {
    slug: 'std/regex',
    title: 'std/regex',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: 'Linear-time POSIX ERE regex engine normalizing \\d/\\w/\\s with compile error checking and ReDoS immunity.',
    paragraphs: ['Avoids backtracking explosion by compiling to deterministic POSIX ERE via library/runtime/arca_regex.c.'],
    install: stdInstall('std/regex'),
    apiGroups: [
      {
        title: 'Regex',
        rows: [
          { symbol: 'Regex.compile', signature: 'fn compile(pattern: string) -> Regex ! string', description: 'Compiles pattern or returns diagnostic error.' },
          { symbol: 'is_match / find / replace_all', signature: '.is_match(s) -> bool, .find(s) -> string, .replace_all(s, repl) -> string', description: 'Linear-time matching and substitution.' },
          { symbol: 'free', signature: 'fn free(self)', description: 'Frees compiled regcomp handle.' },
        ],
      },
    ],
    exampleTitle: 'Compile, Match & Replace Safely',
    exampleCode: `import { Regex } from "std/regex"\n\nfn main() -> i32 ! string {\n    let re = Regex.compile("^v[0-9]+\\\\.[0-9]+")?\n    defer re.free()\n    println(re.is_match("v0.2027"))\n    println(re.find("release v0.2027.01"))\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdjson--stdregex`,
  },
  {
    slug: 'std/string',
    title: 'std/string',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: '25+ high-performance string utilities: split, trim, search, slice, format, case folding, and integer parsing.',
    paragraphs: ['Most frequently imported stdlib module; works seamlessly alongside native == comparisons, + / += concatenation, and backtick ${...} interpolation.'],
    install: stdInstall('std/string'),
    apiGroups: [
      {
        title: 'Inspection, Slicing & Formatting',
        rows: [
          { symbol: 'len / is_empty / eq / trim', signature: 'len(s) -> i64, is_empty(s) -> bool, trim(s) -> string', description: 'Length checks and whitespace trimming.' },
          { symbol: 'contains / starts_with / ends_with / find / rfind / count', signature: 'Searching & substring matching helpers', description: 'Index lookups (-1 when absent) and prefix/suffix predicates.' },
          { symbol: 'sub / slice / left / right / split / split_count', signature: 'Zero-copy/safe substring extraction', description: 'Slice ranges and tokenized split access.' },
          { symbol: 'replace / repeat / lower / upper / format / format2', signature: 'String transformations & {} formatting', description: 'Fast substitution and case conversion.' },
          { symbol: 'to_string / parse_int / parse_i64', signature: 'to_string(i64) -> string | parse_int(s) -> i32 | parse_i64(s) -> i64', description: 'Decimal integer formatting and parsing.' },
        ],
      },
    ],
    exampleTitle: 'Parse CSV Values with trim + split',
    exampleCode: `import { split, trim, parse_i64, upper } from "std/string"\n\nfn main() -> i32 {\n    let raw = "  arca , 2027  "\n    let name = upper(trim(split(raw, ",", 0)))\n    let year = parse_i64(trim(split(raw, ",", 1)))\n    println(\`\${name}-\${year}\`)\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdrandom-stdstring-stdtime--stdtesting`,
  },
  {
    slug: 'std/testing',
    title: 'std/testing',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: 'Typed assertion helpers and pass/fail test report counters used across stdlib and library E2E suites.',
    paragraphs: ['Zero-boilerplate assertions that record checks and print summary reports suitable for CI integration.'],
    install: stdInstall('std/testing'),
    apiGroups: [
      {
        title: 'Assertions & Reporting',
        rows: [
          { symbol: 'assert_eq / assert_eq_str', signature: 'assert_eq(a: i64, b: i64) | assert_eq_str(a: string, b: string)', description: 'Exact integer and string assertions.' },
          { symbol: 'assert_true / assert_false / assert_contains', signature: '(cond, what) / (s, sub)', description: 'Boolean condition and substring assertions.' },
          { symbol: 'checks / failures / report', signature: 'checks() -> i64, failures() -> i64, report(name: string)', description: 'Reads counts and emits summary status.' },
        ],
      },
    ],
    exampleTitle: 'Assert & Report Test Suite',
    exampleCode: `import { assert_eq, assert_eq_str, failures, report } from "std/testing"\n\nfn main() -> i32 {\n    assert_eq(6 * 7, 42)\n    assert_eq_str("arca", "arca")\n    report("core_smoke")\n    if failures() > 0 { return 1 }\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdrandom-stdstring-stdtime--stdtesting`,
  },
  {
    slug: 'std/time',
    title: 'std/time',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: 'Nanosecond/millisecond monotonic clocks, UNIX epoch timestamps, sleep, Instant timers, and ISO-8601 UTC codec.',
    paragraphs: ['Uses CLOCK_MONOTONIC for microbenchmarking via Instant and thread-safe UTC ISO-8601 parsing/formatting.'],
    install: stdInstall('std/time'),
    apiGroups: [
      {
        title: 'Clocks, Timers & ISO-8601',
        rows: [
          { symbol: 'now_ms / now_ns / unix_ms / sleep', signature: 'now_ms() -> i64, now_ns() -> i64, unix_ms() -> i64, sleep(ms: i64)', description: 'Monotonic uptime, wall epoch ms, and portable sleep.' },
          { symbol: 'format_iso8601 / parse_iso8601', signature: 'format_iso8601(ms) -> string | parse_iso8601(s) -> i64 ! string', description: 'UTC RFC 3339 / ISO-8601 timestamp formatting & parsing.' },
          { symbol: 'Instant', signature: 'Instant.now() -> Instant | .elapsed_ms(self) -> i64', description: 'Stopwatch timer helper.' },
        ],
      },
    ],
    exampleTitle: 'Measure Elapsed Time & Format ISO-8601',
    exampleCode: `import { Instant, format_iso8601, unix_ms } from "std/time"\n\nfn main() -> i32 {\n    let t = Instant.now()\n    println(format_iso8601(unix_ms()))\n    println(\`elapsed_ms=\${t.elapsed_ms()}\`)\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdrandom-stdstring-stdtime--stdtesting`,
  },
]
