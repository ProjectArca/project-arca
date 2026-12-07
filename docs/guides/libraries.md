# Arca Standard Library (`std/*` — Internal Libraries)

All **19** standard library modules ship built into the Arca toolchain (`~/.arca/library/std/` when installed globally, or `arca/library/std/` in-repo). No `arca.toml` dependency entry is required—import them directly with `"std/<module>"`.

> **Note for Bare-Metal (`--no-std`):** Firmware targets compiled with `arca build --no-std` omit OS-dependent `std/*` runtime headers (`libc`/`malloc`) and use interface-driven libraries such as [`arca-hal`](./external-libs.md#15-arca-hal) instead.

---

## Installation & Resolution Order

`std/*` requires **zero external installation**:

```arca
import { len, trim, to_string, parse_i64 } from "std/string"
import { read, write, exists, mkdir_all } from "std/fs"
import { ByteBuf, crc16_modbus, crc32 } from "std/bytes"
```

When `arca` compiles your file, `arca-modules` resolves `"std/<name>"` automatically in order:
1. `--std-dir` / `$ARCA_STD_DIR`
2. `$ARCA_LIB_DIR/std`
3. `./library/std` (in-repo development)
4. Adjacent `library/std` relative to the canonicalized `arca` binary
5. `~/.arca/library/std` (global `install.sh` toolchain directory)

---

## Complete Internal Module Index (19 Modules)

| Module | Primary Exports | Runtime Requirement |
| :--- | :--- | :--- |
| `std/alloc` | `Arena` (`.new`, `.alloc`, `.reset`, `.destroy`), `Pool` | Standard runtime |
| `std/async` | `Future` (`.create`, `.complete`, `.wait`) | Standard runtime + threads |
| `std/bytes` | `ByteBuf`, `crc16_modbus`, `crc32` | Standard runtime |
| `std/collections` | `Vec`, `List`, `Queue`, `Deque`, `HashMap`, `StringMap`, `HashSet` | Standard runtime |
| `std/env` | `get`, `get_or`, `set`, `current_dir`, `arg_count`, `args`, `load_dotenv` | OS environment |
| `std/fs` | `exists`, `is_file`, `is_dir`, `size`, `modified_ms`, `read`, `write`, `append`, `remove`, `remove_dir`, `mkdir`, `mkdir_all`, `rename`, `copy`, `list_dir` | POSIX / Win32 FS |
| `std/http` | `Request`, `Response`, `Router`, `Headers`, `Cookie`, `Middleware`, `WebSocket`, `SSE`, `ServerConfig`, `serve`, `get`, `post`, `sse_begin`, `sse_send`, `stream_forward` | POSIX / Win32 sockets |
| `std/io` | `read_line`, `stdout_write`, `stderr_write` *(plus builtins `print`, `println`)* | Standard I/O |
| `std/json` | `get`, `escape`, `quote`, `url_encode`, `url_decode` | Standard runtime |
| `std/log` | `info`, `warn`, `failure`, `debug`, `info_json`, `warn_json`, `error_json` | Standard I/O |
| `std/net` | `TcpListener` (`.bind`, `.accept`, `.close`), `connect`, `recv`, `send`, `close` | TCP/IP sockets |
| `std/os` | `arch`, `name`, `cpu_count` | OS metadata |
| `std/path` | `join`, `filename`, `parent`, `extension`, `stem`, `normalize`, `is_absolute` | Path strings |
| `std/process` | `run`, `output`, `exit` | OS subprocesses |
| `std/random` | `next_u64`, `hex`, `uuid_v4` | OS CSPRNG |
| `std/regex` | `Regex` (`.compile`, `.is_match`, `.find`, `.replace_all`, `.free`) | Linear-time POSIX ERE shim |
| `std/string` | `len`, `is_empty`, `eq`, `trim`, `contains`, `starts_with`, `ends_with`, `concat`, `join`, `find`, `find_from`, `rfind`, `count`, `sub`, `slice`, `left`, `right`, `split`, `split_count`, `replace`, `repeat`, `lower`, `upper`, `format`, `format2`, `to_string`, `parse_int`, `parse_i64` | Standard runtime |
| `std/testing` | `assert_eq`, `assert_eq_str`, `assert_true`, `assert_false`, `assert_contains`, `checks`, `failures`, `report` | Standard runtime |
| `std/time` | `now_ms`, `now_ns`, `unix_ms`, `sleep`, `format_iso8601`, `parse_iso8601`, `Instant` (`.now`, `.elapsed_ms`) | Monotonic + wall clock |

---

## Module Reference & Usage

### `std/alloc`
Manual bump-arena and fixed-block pool helpers alongside Arca's automatic Per-Request Arena.
```arca
import { Arena, Pool } from "std/alloc"

let arena = Arena.new()
let ptr = arena.alloc(128)
arena.reset()
arena.destroy()
```

### `std/async`
Thread-safe one-shot synchronization handle (`Future`).
```arca
import { Future } from "std/async"

let f = Future.create()
f.complete(42)
let v = f.wait()
```

### `std/bytes`
Mutable binary buffer with explicit big/little-endian codecs, IEEE-754 float packing, hex conversion, Modbus CRC-16, and IEEE CRC-32.
- Constructors: `ByteBuf.new()`, `ByteBuf.from_str(s)`, `ByteBuf.from_hex(hx)` (`ByteBuf ! string`)
- Writers: `.write_u8(v)`, `.write_u16_be(v)`, `.write_u16_le(v)`, `.write_u32_be(v)`, `.write_f32_le(v)`, `.write_f64_be(v)`, `.write_str(s)`, `.append(other)`
- Readers & cursor: `.len()`, `.pos()`, `.seek(off)`, `.at(idx)`, `.read_u8()`, `.read_u16_be()`, `.read_u16_le()`, `.read_u32_be()`, `.read_f32_le()`, `.read_f64_be()`, `.read_str(n)`, `.slice(start, end)`, `.to_hex()`, `.to_str()`, `.free()`
- Checksums: `crc16_modbus(buf) -> u16`, `crc32(buf) -> u32`

### `std/collections`
Concrete C-backed data structures without GC pauses:
- `Vec`: `.new()`, `.push(val)`, `.len()`, `.get(idx)`, `.pop()`, `.free()`
- `List` & `Deque`: `.new()`, `.push_back(v)`, `.push_front(v)`, `.pop_back()`, `.pop_front()`, `.len()`, `.free()`
- `Queue`: `.new()`, `.push(v)`, `.pop()`, `.len()`, `.free()`
- `HashMap`: `.new()`, `.insert(k, v)`, `.get(k)`, `.contains(k)`, `.remove(k)`, `.len()`, `.free()`
- `StringMap`: `.new()`, `.set(k, v)`, `.get(k)`, `.contains(k)`, `.remove(k)`, `.len()`, `.key_at(i)`, `.val_at(i)`, `.free()`
- `HashSet`: `.new()`, `.add(k)`, `.contains(k)`, `.len()`, `.free()`

### `std/env`, `std/os` & `std/process`
- `std/env`: `get(name)`, `get_or(name, fallback)`, `set(name, val)`, `current_dir()`, `arg_count()`, `args(idx)`, `load_dotenv(path)` (`void ! string`)
- `std/os`: `arch()` (`"arm64"`/`"x86_64"`), `name()` (`"darwin"`/`"linux"`/`"windows"`), `cpu_count()`
- `std/process`: `run(cmd) -> i32`, `output(cmd) -> string`, `exit(code)`

### `std/fs` & `std/path`
- `std/fs`: `exists(p)`, `is_file(p)`, `is_dir(p)`, `size(p)`, `modified_ms(p)`, `read(p)`, `write(p, data)`, `append(p, data)`, `remove(p)`, `remove_dir(p)`, `mkdir(p)`, `mkdir_all(p)`, `rename(a, b)`, `copy(src, dst)`, `list_dir(p)`
- `std/path`: `join(a, b)`, `filename(p)`, `parent(p)`, `extension(p)`, `stem(p)`, `normalize(p)`, `is_absolute(p)`

### `std/io` & `std/log`
- `std/io`: `read_line() -> string`, `stdout_write(s)`, `stderr_write(s)` (alongside compiler builtins `print` and `println`).
- `std/log`: text loggers (`info`, `warn`, `failure`, `debug`) and structured NDJSON loggers (`info_json(msg, fields_json)`, `warn_json`, `error_json`).

### `std/json` & `std/regex`
- `std/json`: bounds-checked JSON extractor & escaping (`get(json, key)`, `escape(s)`, `quote(s)`, `url_encode(s)`, `url_decode(s)`).
- `std/regex`: ReDoS-safe regular expressions (`let re = Regex.compile("...")?; re.is_match(s); re.find(s); re.replace_all(s, repl); re.free()`).

### `std/net` & `std/http`
- `std/net`: blocking TCP primitives (`TcpListener.bind(port)`, `.accept()`, `.close()`, `connect(host, port)`, `send(fd, data)`, `recv(fd)`, `close(fd)`).
- `std/http`: lightweight standard HTTP client/server utilities (`get(url)`, `post(url, ct, body)`, `serve(port)`, `Response.json(body)`, `Headers`, `Cookie`, `SSE`, `stream_forward`). For production multi-core `kqueue`/`epoll` services, use [`arca-web`](./external-libs.md#1-arca-web).

### `std/random`, `std/string`, `std/time` & `std/testing`
- `std/random`: `next_u64() -> i64`, `hex(n) -> string`, `uuid_v4() -> string`
- `std/string`: full string manipulation (`len`, `trim`, `contains`, `starts_with`, `ends_with`, `concat`, `join`, `find`, `find_from`, `rfind`, `count`, `sub`, `slice`, `left`, `right`, `split`, `split_count`, `replace`, `repeat`, `lower`, `upper`, `format`, `format2`, `to_string`, `parse_int`, `parse_i64`)
- `std/time`: `now_ms()`, `now_ns()`, `unix_ms()`, `sleep(ms)`, `format_iso8601(ms)`, `parse_iso8601(s)` (`i64 ! string`), and `Instant.now()` / `.elapsed_ms()`
- `std/testing`: `assert_eq`, `assert_eq_str`, `assert_true`, `assert_false`, `assert_contains`, `checks()`, `failures()`, `report(name)`

---

## See Also
- [**External Ecosystem Libraries (`libs/*` — 15 Packages)**](./external-libs.md)
- [**Modules, Packages & `arca.toml` Guide**](./modules-and-imports.md)
- [**Language Guide**](./language-guide.md)
