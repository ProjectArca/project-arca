import type { WikiArticle } from './wikiTypes'

const STD_DOCS = 'https://github.com/ProjectArca/project-arca/blob/main/docs/guides/libraries.md'

function stdInstall(modName: string) {
  return {
    label: `Built-in Standard Library (${modName})`,
    snippet: `# Zero external dependencies required.\n# Import directly in any .arca file:\nimport { ... } from "${modName}"`,
    prereqs: 'None — bundled in ~/.arca/library/std/',
  }
}

export const STD_CORE_WIKI_ARTICLES: WikiArticle[] = [
  {
    slug: 'std/alloc',
    title: 'std/alloc',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: 'Manual bump Arena and fixed-block Pool allocators alongside Arca automatic per-request arena reset.',
    paragraphs: [
      'Provides explicit bump-pointer arena handles when you need deterministic manual scratch lifetimes outside HTTP request handlers.',
    ],
    install: stdInstall('std/alloc'),
    apiGroups: [
      {
        title: 'Arena & Pool',
        rows: [
          { symbol: 'Arena.new', signature: 'fn new() -> Arena', description: 'Creates a 4096-byte chunked bump arena.' },
          { symbol: 'Arena.alloc', signature: 'fn alloc(self, size: i64) -> i64', description: 'Allocates aligned bytes inside the arena.' },
          { symbol: 'Arena.reset', signature: 'fn reset(self)', description: 'O(1) rewind of all allocated chunks.' },
          { symbol: 'Arena.destroy', signature: 'fn destroy(self)', description: 'Releases underlying C memory chunks.' },
          { symbol: 'Pool.new', signature: 'fn new(block_size: i64) -> Pool', description: 'Creates a fixed block-size pool descriptor.' },
        ],
      },
    ],
    exampleTitle: 'Manual Bump Arena Lifecycle',
    exampleCode: `import { Arena } from "std/alloc"\n\nfn main() -> i32 {\n    let a = Arena.new()\n    defer a.destroy()\n    let ptr = a.alloc(128)\n    a.reset()\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdalloc`,
  },
  {
    slug: 'std/async',
    title: 'std/async',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: 'Thread-safe one-shot Future synchronization handle for background workers and spawn blocks.',
    paragraphs: ['Allows background threads spawned by your program to signal and deliver i64 results to awaiting callers.'],
    install: stdInstall('std/async'),
    apiGroups: [
      {
        title: 'Future',
        rows: [
          { symbol: 'Future.create', signature: 'fn create() -> Future', description: 'Allocates an empty thread-safe future.' },
          { symbol: 'Future.complete', signature: 'fn complete(self, val: i64)', description: 'Stores result value and wakes waiters.' },
          { symbol: 'Future.wait', signature: 'fn wait(self) -> i64', description: 'Blocks calling thread until completed.' },
        ],
      },
    ],
    exampleTitle: 'Complete & Await a Future',
    exampleCode: `import { Future } from "std/async"\n\nfn main() -> i32 {\n    let f = Future.create()\n    f.complete(42)\n    println(f.wait())\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdasync`,
  },
  {
    slug: 'std/bytes',
    title: 'std/bytes',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: 'Mutable binary ByteBuf with explicit BE/LE codecs, IEEE-754 float packing, hex encoding, CRC-16 Modbus, and CRC-32.',
    paragraphs: [
      'Core binary serialization foundation shared by arca-cbor, arca-mqtt, arca-modbus, arca-serial, and arca-hw. Bounds-checked reads fail cleanly with T ! string.',
    ],
    install: stdInstall('std/bytes'),
    apiGroups: [
      {
        title: 'ByteBuf & Cyclic Redundancy Checks',
        rows: [
          { symbol: 'ByteBuf constructors', signature: 'ByteBuf.new() | .from_str(s) | .from_hex(hx) -> ByteBuf ! string', description: 'Creates empty, UTF-8, or hex-decoded binary buffer.' },
          { symbol: 'Integer/float writers', signature: '.write_u8, .write_u16_be, .write_u16_le, .write_u32_be, .write_f32_le, .write_f64_be, .write_str, .append', description: 'Appends typed endianness values sequentially.' },
          { symbol: 'Cursor readers', signature: '.read_u8() -> i32 ! string, .read_u16_be/le, .read_u32_be, .read_f32_le, .read_f64_be, .read_str(n)', description: 'Bounds-checked binary cursor decoding.' },
          { symbol: 'Inspection & cleanup', signature: '.len(), .pos(), .seek(off), .at(i), .slice(a, b), .to_hex(), .to_str(), .free()', description: 'Cursor positioning, slicing, and release.' },
          { symbol: 'Checksums', signature: 'crc16_modbus(buf: ByteBuf) -> u16 | crc32(buf: ByteBuf) -> u32', description: 'Standard Modbus-RTU 0xA001 CRC-16 and IEEE 802.3 CRC-32.' },
        ],
      },
    ],
    exampleTitle: 'Pack Big-Endian Frame & Verify Modbus CRC-16',
    exampleCode: `import { ByteBuf, crc16_modbus } from "std/bytes"\n\nfn main() -> i32 ! string {\n    let b = ByteBuf.new()\n    defer b.free()\n    b.write_u8(1)\n    b.write_u16_be(0x2400)\n    let crc = crc16_modbus(b)\n    println(\`hex=\${b.to_hex()} crc=\${crc}\`)\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdbytes`,
  },
  {
    slug: 'std/collections',
    title: 'std/collections',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: 'Zero-GC C-backed containers: Vec, List, Queue, Deque, HashMap, StringMap, and HashSet.',
    paragraphs: [
      'Concrete data structures backed by fast C implementations so collections integrate seamlessly with C FFI libraries while avoiding garbage collector pauses.',
    ],
    install: stdInstall('std/collections'),
    apiGroups: [
      {
        title: 'Containers',
        rows: [
          { symbol: 'Vec', signature: '.new(), .push(i64), .pop(), .get(i), .len(), .free()', description: 'Dynamic contiguous integer/handle vector.' },
          { symbol: 'StringMap', signature: '.new(), .set(k, v), .get(k), .contains(k), .remove(k), .key_at(i), .val_at(i), .len(), .free()', description: 'String key-value map with deterministic iteration.' },
          { symbol: 'HashMap', signature: '.new(), .insert(k, i64), .get(k), .contains(k), .remove(k), .len(), .free()', description: 'String-keyed i64 map.' },
          { symbol: 'List / Queue / Deque / HashSet', signature: '.new(), .push*/.pop*/.add/.contains, .len(), .free()', description: 'Linked list, FIFO queue, double-ended deque, and string set.' },
        ],
      },
    ],
    exampleTitle: 'StringMap Lookup & Iteration',
    exampleCode: `import { StringMap } from "std/collections"\n\nfn main() -> i32 {\n    let cfg = StringMap.new()\n    defer cfg.free()\n    cfg.set("host", "127.0.0.1")\n    cfg.set("mode", "prod")\n    println(cfg.get("host"))\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdcollections`,
  },
  {
    slug: 'std/env',
    title: 'std/env',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: 'Read/set process environment variables, access CLI argv arguments, current_dir, and load .env files.',
    paragraphs: ['Simplifies 12-factor configuration with typed .env loading (`void ! string`) and safe fallback lookups.'],
    install: stdInstall('std/env'),
    apiGroups: [
      {
        title: 'Environment & Arguments',
        rows: [
          { symbol: 'get / get_or / set', signature: 'get(k), get_or(k, def) -> string | set(k, v) -> i32', description: 'Read or mutate process environment variables.' },
          { symbol: 'load_dotenv', signature: 'load_dotenv(path: string) -> void ! string', description: 'Parses KEY=VALUE lines from .env file into process env.' },
          { symbol: 'arg_count / args / current_dir', signature: 'arg_count() -> i32, args(i) -> string, current_dir() -> string', description: 'Inspect command-line arguments and working directory.' },
        ],
      },
    ],
    exampleTitle: 'Load .env with Fallback Port',
    exampleCode: `import { get_or, load_dotenv } from "std/env"\n\nfn main() -> i32 {\n    let _r = load_dotenv(".env")\n    let port = get_or("PORT", "8080")\n    println(\`PORT=\${port}\`)\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdenv-stdos--stdprocess`,
  },
  {
    slug: 'std/fs',
    title: 'std/fs',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: 'POSIX and Win32 filesystem operations: read/write/append files, recursive mkdir_all, stat, copy, rename, and list_dir.',
    paragraphs: ['Provides clean file and directory management without platform-specific #ifdef boilerplate.'],
    install: stdInstall('std/fs'),
    apiGroups: [
      {
        title: 'Files & Directories',
        rows: [
          { symbol: 'exists / is_file / is_dir', signature: '(path: string) -> bool', description: 'Checks path existence and entry kind.' },
          { symbol: 'size / modified_ms', signature: '(path: string) -> i64', description: 'File byte size and mtime in milliseconds.' },
          { symbol: 'read / write / append', signature: 'read(p) -> string | write(p, s) -> i32 | append(p, s) -> i32', description: 'Full-file string read, overwrite write, and append.' },
          { symbol: 'mkdir / mkdir_all / list_dir', signature: 'mkdir(p), mkdir_all(p), list_dir(p) -> string', description: 'Create directories recursively and list entries.' },
          { symbol: 'copy / rename / remove / remove_dir', signature: 'copy(src, dst), rename(a, b), remove(p), remove_dir(p)', description: 'Standard file copy, move/rename, and unlink operations.' },
        ],
      },
    ],
    exampleTitle: 'Create Directory and Write / Read File',
    exampleCode: `import { mkdir_all, read, write, exists } from "std/fs"\n\nfn main() -> i32 {\n    mkdir_all("tmp/arca_fs_demo")\n    write("tmp/arca_fs_demo/note.txt", "hello fs")\n    if exists("tmp/arca_fs_demo/note.txt") {\n        println(read("tmp/arca_fs_demo/note.txt"))\n    }\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdfs--stdpath`,
  },
  {
    slug: 'std/http',
    title: 'std/http',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: 'Standard HTTP client helpers (get, post, stream_forward), Response builders, Headers, Cookie, and SSE helpers.',
    paragraphs: ['Ideal for lightweight HTTP calls or SSE forwarding. For high-throughput production multi-core SO_REUSEPORT servers, pair with external package arca-web.'],
    install: stdInstall('std/http'),
    apiGroups: [
      {
        title: 'Client & Response Helpers',
        rows: [
          { symbol: 'get / post', signature: 'get(url) -> string | post(url, content_type, body) -> string', description: 'Perform blocking HTTP/1.1 requests.' },
          { symbol: 'Response', signature: '.ok(), .text(s), .html(s), .json(s), .not_found(), .redirect(loc)', description: 'Constructs typed Response values.' },
          { symbol: 'SSE / stream_forward', signature: 'sse_begin(fd), sse_send(fd, ev, data), stream_forward(fd, url, m, body)', description: 'Server-Sent Events framing and upstream chunk proxy.' },
        ],
      },
    ],
    exampleTitle: 'HTTP Response & GET Helper',
    exampleCode: `import { Response } from "std/http"\n\nfn main() -> i32 {\n    let res = Response.json(\`{"ok":true}\`)\n    println(\`status=\${res.status} body=\${res.body}\`)\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdnet--stdhttp`,
  },
  {
    slug: 'std/io',
    title: 'std/io',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: 'Explicit stdin line reading and unbuffered stdout/stderr writing alongside builtins print() and println().',
    paragraphs: ['Minimal stream I/O helpers for interactive CLIs, UNIX pipeline filters, and stderr diagnostics.'],
    install: stdInstall('std/io'),
    apiGroups: [
      {
        title: 'Standard Streams',
        rows: [
          { symbol: 'read_line', signature: 'fn read_line() -> string', description: 'Reads a single line from standard input.' },
          { symbol: 'stdout_write', signature: 'fn stdout_write(s: string)', description: 'Writes raw text to stdout without automatic newline.' },
          { symbol: 'stderr_write', signature: 'fn stderr_write(s: string)', description: 'Writes raw text to stderr.' },
        ],
      },
    ],
    exampleTitle: 'Write Diagnostic to stderr and stdout',
    exampleCode: `import { stdout_write, stderr_write } from "std/io"\n\nfn main() -> i32 {\n    stderr_write("[boot] initialized\\n")\n    stdout_write("ready\\n")\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdio--stdlog`,
  },
  {
    slug: 'std/json',
    title: 'std/json',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: 'Bounds-checked JSON field extraction, strict string escaping, quoting, and URL encoding/decoding.',
    paragraphs: ['Hardened during CR-2027.02-SEC-01 with strict bounds checks on \\uXXXX escapes and %XX percent decoding—fuzzed for 6.68M+ iterations under ASan with 0 crashes.'],
    install: stdInstall('std/json'),
    apiGroups: [
      {
        title: 'JSON & URL Codec',
        rows: [
          { symbol: 'get', signature: 'fn get(json: string, key: string) -> string', description: 'Extracts value for a top-level JSON key safely.' },
          { symbol: 'escape / quote', signature: 'escape(s: string) -> string | quote(s: string) -> string', description: 'Escapes control/quote bytes and wraps string in JSON quotes.' },
          { symbol: 'url_encode / url_decode', signature: 'url_encode(s) -> string | url_decode(s) -> string', description: 'Safe RFC 3986 percent encoding and bounds-checked decoding.' },
        ],
      },
    ],
    exampleTitle: 'Extract & Escape JSON Safely',
    exampleCode: `import { get, escape, quote } from "std/json"\n\nfn main() -> i32 {\n    let payload = \`{"service":"arca","note":"a\\"b"}\`\n    let svc = get(payload, "service")\n    println(\`{"svc":\${quote(escape(svc))}}\`)\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdjson--stdregex`,
  },
  {
    slug: 'std/log',
    title: 'std/log',
    group: 'std',
    groupLabel: 'Internal std/*',
    badge: 'Built-in stdlib',
    summary: 'Structured NDJSON logging (info_json, warn_json, error_json) and plain human-readable log helpers.',
    paragraphs: ['Emits clean timestamped or single-line NDJSON records suited for containerized stdout/stderr log collectors.'],
    install: stdInstall('std/log'),
    apiGroups: [
      {
        title: 'Loggers',
        rows: [
          { symbol: 'info / warn / failure / debug', signature: '(msg: string)', description: 'Formatted text logs to console.' },
          { symbol: 'info_json / warn_json / error_json', signature: '(msg: string, fields_json: string)', description: 'Emits single-line NDJSON log entries.' },
        ],
      },
    ],
    exampleTitle: 'Emit Structured JSON Production Log',
    exampleCode: `import { info, info_json } from "std/log"\n\nfn main() -> i32 {\n    info("booting telemetry pipeline")\n    info_json("listening", "\\"port\\":8080,\\"tls\\":false")\n    0\n}`,
    docsUrl: `${STD_DOCS}#stdio--stdlog`,
  },
]
