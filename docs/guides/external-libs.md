# Arca External Ecosystem Libraries (`libs/*` — Installation & API Reference)

All **15** official external libraries encapsulate native C, OS, and hardware bindings behind typed Arca interfaces so your application keeps **0 `extern fn`** declarations and compiles with Zero-Cost C FFI (`[c_sources]`).

> **Internal Standard Library (`std/*`):** For built-in zero-install modules (`std/string`, `std/fs`, `std/bytes`, etc.), see [`libraries.md`](./libraries.md).

---

## How Installation Works (`arca.toml` + `arca.lock`)

Add dependencies in your project's `arca.toml`. On your first `arca check`, `arca run`, or `arca build`, Arca automatically fetches remote Git packages into `~/.arca/pkg/<name>-<tag>/`, compiles their OS-appropriate `[c_sources]`, and pins the commit SHA in `arca.lock`:

```toml
[package]
name = "my-app"
version = "0.1.0"
arca = "0.2027.01"
edition = "2026"

[dependencies]
# Remote installation (auto-fetched into ~/.arca/pkg/ + pinned in arca.lock):
arca-web = { git = "https://github.com/ProjectArca/arca-web.git", tag = "main" }
arca-crypto = { git = "https://github.com/ProjectArca/arca-crypto.git", tag = "0.2026.13" }

# Or monorepo local path:
# arca-web = { path = "../libs/arca-web" }
```

To refresh a locked Git commit intentionally, run `ARCA_LOCK_UPDATE=1 arca check src/main.arca`.

---

## Backend, Web & Data Libraries (7 Packages)

### 1. `arca-web`
Multi-core `SO_REUSEPORT` (`kqueue` macOS / `epoll` Linux) HTTP/1.1 & RFC 6455 WebSocket server, radix router, middleware, HTTP client proxy, SSE streaming, and embedded static assets (`--embed-dir`).
- **Install (`arca.toml`):**
  ```toml
  [dependencies]
  arca-web = { git = "https://github.com/ProjectArca/arca-web.git", tag = "main" }
  ```
- **Local Path:** `arca-web = { path = "../libs/arca-web" }` · **OS Prereqs:** None (pure POSIX sockets + C99).
- **Exports & Key APIs:**
  - `arca-web`: `App` (`.bind(port)`, `.get_fn(pat, fn)`, `.post_fn`, `.put_fn`, `.patch_fn`, `.delete_fn`, `.scope(prefix)`, `.serve()`, `.next()`, `.next_timeout(ms)`, `.dispatch_fn(ctx)`), `WebApp`
  - `arca-web/context`: `Context` (`.param`, `.header`, `.body`, `.json_str`, `.reply_json`, `.reply_text`, `.reply_embedded`, `.use_cors`, `.use_auth`, `.use_rate_limit`, `.sse()`, `.upgrade_ws()`)
  - `arca-web/middleware`: `cors()`, `Cors.with_origin(o)`, `logger()`, `bearer_auth(tok)`, `rate_limiter(max, win_ms)`
  - `arca-web/json`: `JsonBuilder` (`.begin()`, `.str`, `.num`, `.flag`, `.build()`), `json_get`, `json_escape`, `url_decode`
  - `arca-web/ws` & `arca-web/sse`: `WsConn`, `SseWriter`, `http_call`
- **Verify:** `bash libs/arca-web/tests/run_web_e2e.sh`

### 2. `arca-sqlite`
Embedded SQLite 3.54.0 amalgamation (WAL mode enabled by default, thread-safe), connection pool, transactions, prepared statements, query builder, and schema migrations.
- **Install (`arca.toml`):**
  ```toml
  [dependencies]
  arca-sqlite = { git = "https://github.com/ProjectArca/arca-sqlite.git", tag = "main" }
  ```
- **OS Prereqs:** None (SQLite 3.54.0 C source bundled in `vendor/sqlite3.c`).
- **Exports & Key APIs:**
  - `arca-sqlite`: `Database` (`.open(path)`, `.exec(sql)`, `.prepare(sql)`, `.close()`), `Pool` (`.connect(path, size)`, `.acquire()`, `.release(db)`)
  - `arca-sqlite/tx`: `Transaction` (`.begin(db)`, `.commit()`, `.rollback()`, `.auto_rollback()`)
  - `arca-sqlite/stmt` & `row`: `Statement` (`.bind_str`, `.bind_i64`, `.bind_f64`, `.next_row`, `.row`, `.exec`, `.finalize`), `Row` (`.get_str`, `.get_i64`, `.get_f64`, `.is_null`)
  - `arca-sqlite/query` & `migrator`: `QueryBuilder` (`.select`, `.insert`, `.update`, `.delete`, `.where_eq`, `.order_by`, `.limit`, `.query`, `.exec`, `.free`), `Migrator.new(db)` / `.apply(ver, name, sql)`
- **Verify:** `bash libs/arca-sqlite/tests/run_sqlite_e2e.sh`

### 3. `arca-pg`
PostgreSQL client powered by dynamic `dlopen` on `libpq` (`.dylib`/`.so`), connection pool, parameterized `$1, $2` builder, DSN parser, and migrations.
- **Install (`arca.toml`):**
  ```toml
  [dependencies]
  arca-pg = { git = "https://github.com/ProjectArca/arca-pg.git", tag = "main" }
  ```
- **OS Prereqs:** `libpq` installed at runtime (macOS: `brew install libpq`; Debian/Ubuntu: `apt install libpq5`).
- **Exports & Key APIs:**
  - `arca-pg`: `PgDatabase`, `PgPool`
  - `arca-pg/tx`, `result`, `query`, `migrator`, `dsn`: `PgTransaction`, `PgParams`, `PgResult`, `PgQueryBuilder`, `PgMigrator`, `parse_dsn(dsn)`
- **Verify:** `bash libs/arca-pg/tests/run_pg_e2e.sh`

### 4. `arca-redis`
Pure-Arca streaming RESP2/RESP3 client built on `std/net` for Redis, Valkey, and ArcaKV.
- **Install (`arca.toml`):**
  ```toml
  [dependencies]
  arca-redis = { git = "https://github.com/ProjectArca/arca-redis.git", tag = "main" }
  ```
- **OS Prereqs:** None (pure Arca).
- **Exports & Key APIs:** `Redis` (`.connect(host, port)`, `.ping()`, `.get(k)`, `.set(k, v)`, `.set_ex(k, v, ttl)`, `.incr(k)`, `.del(k)`, `.exists(k)`, `.publish(ch, msg)`, `.subscribe(ch)`, `.close()`), plus `arca-redis/resp` (`RespValue`, `read_resp`, `enc_cmd1..4`).
- **Verify:** `bash libs/arca-redis/tests/run_redis_e2e.sh`

### 5. `arca-validate`
Pure-Arca declarative schema validator for JSON request payloads and configs with zero external C dependencies.
- **Install (`arca.toml`):**
  ```toml
  [dependencies]
  arca-validate = { git = "https://github.com/ProjectArca/arca-validate.git", tag = "main" }
  ```
- **OS Prereqs:** None (pure Arca).
- **Exports & Key APIs:** `Schema` (`.object()`, `.field_str(name, min, max, req)`, `.field_i64(name, min, max)`, `.field_i64_opt`, `.field_bool`, `.field_email`, `.field_regex`, `.validate(json_str)`, `.free()`).
- **Verify:** `bash libs/arca-validate/tests/run_validate_e2e.sh`

### 6. `arca-crypto`
OpenSSL 3.5.2 bindings for constant-time hashing, HMAC, AES-256-GCM AEAD, HS256 JWT verification, Ed25519, and NIST Post-Quantum Cryptography (ML-DSA-65, ML-KEM-768, Hybrid X25519+ML-KEM-768).
- **Install (`arca.toml`):**
  ```toml
  [dependencies]
  arca-crypto = { git = "https://github.com/ProjectArca/arca-crypto.git", tag = "0.2026.13" }
  ```
- **OS Prereqs:** OpenSSL 3 development headers & `libcrypto` (macOS Apple Silicon: `brew install openssl@3`; Linux: `apt install libssl-dev`).
- **Exports & Key APIs:**
  - `arca-crypto`: `sha256_hex`, `sha256_file_hex`, `hmac_sha256_hex`, `b64_encode`, `b64_decode`, `jwt_verify_hs256`, `constant_time_eq`, `uuid_v4`, `random_hex`, `Aes256Gcm`, traits `Signer`/`Aead`/`Kem`
  - `arca-crypto/pqc`: `Ed25519.selftest`, `MlDsa65.selftest`, `HybridKem768.new().selftest()`
  - `arca-crypto/random`: `Csprng.next_u64()`, `uuid_v4()`, `random_hex()`
- **Verify:** `arca run showcases/tests/crypto_kat.arca`

### 7. `arca-cli-kit`
Subcommand and flag parser with automatic `--help`/`--version` generation and direct OS `argv` integration.
- **Install (`arca.toml`):**
  ```toml
  [dependencies]
  arca-cli-kit = { git = "https://github.com/ProjectArca/arca-cli-kit.git", tag = "main" }
  ```
- **OS Prereqs:** None.
- **Exports & Key APIs:** `CliApp.new(name, ver, desc)`, `.command(sub, desc)` (`Command`), `.flag_str`, `.flag_i32`, `.flag_bool`, `.arg`, `.parse_os() -> bool ! string`, `.subcommand()`, `.get_str`, `.get_i64`, `.get_i32`, `.get_bool`, `.pos(i)`, `.free()`.

---

## Desktop & Native UI Libraries (2 Packages)

### 8. `arca-desk`
Cross-platform desktop application shell wrapping native WebViews (`WKWebView` macOS, `WebKitGTK` Linux, `WebView2` Windows) with hardened `JSON.parse` IPC bridges.
- **Install (`arca.toml`):**
  ```toml
  [dependencies]
  arca-desk = { git = "https://github.com/ProjectArca/arca-desk.git", tag = "main" }
  ```
- **OS Prereqs:** macOS: Xcode/CLT (`Cocoa`, `WebKit` frameworks); Linux: WebKitGTK (`libwebkit2gtk-4.1`); Windows: WebView2 Runtime.
- **Exports & Key APIs:** `App.new(title, w, h)`, `.load_html(html)`, `.run()`, `.destroy()`, `WindowConfig`, `arca-desk/ipc` (`IpcBridge.register_handler`, `.dispatch`).
- **Verify:** `bash showcases/tests/notes_ipc_test.sh`

### 9. `arca-native`
Zero-GC native rendering toolkit with O(1) reset `FrameArena`, ARM NEON SIMD vector math, `Canvas2D` bitmap rasterizer, `InputLoop` + `kqueue` file watcher, and Cocoa `NativeWindow`.
- **Install (`arca.toml`):**
  ```toml
  [dependencies]
  arca-native = { git = "https://github.com/ProjectArca/arca-native.git", tag = "main" }
  ```
- **OS Prereqs:** macOS: `Cocoa` & `CoreGraphics` frameworks; Linux: `-lm`; Windows: `user32`.
- **Exports & Key APIs:**
  - `arca-native`: `NativeWindow.open`, `VectorBuffer`, `simd_dot_ptr`, `simd_cosine_ptr`, `simd_parse_csv_ptr`
  - `arca-native/arena`: `FrameArena` (`.new`, `.alloc_simd`, `.used_bytes`, `.peak_bytes`, `.reset`, `.destroy`)
  - `arca-native/canvas`: `Canvas2D` (`.new`, `.clear`, `.scissor`, `.fill_rect`, `.draw_text`, `.pixel`, `.destroy`)
  - `arca-native/input`: `InputLoop` (`.new`, `.push`, `.poll`, `.last_code`, `.last_x`, `.last_y`, `.watch`)
- **Verify:** `bash showcases/tests/oris_vector_db_test.sh && bash showcases/tests/forge_ade_test.sh`

---

## IoT, Edge & Bare-Metal Libraries (6 Packages)

### 10. `arca-mqtt`
MQTT v3.1.1 & v5.0 client with TLS (`dlopen libssl`), LWT, offline queueing/auto-reconnect, QoS 0/1 (`PUBACK`), keepalive ping, and raw binary `ByteBuf` publishing for CBOR/protobuf payloads.
- **Install (`arca.toml`):**
  ```toml
  [dependencies]
  arca-mqtt = { git = "https://github.com/ProjectArca/arca-mqtt.git", tag = "main" }
  ```
- **OS Prereqs:** OpenSSL (`libssl` via `dlopen`) only if calling `connect_tls`.
- **Exports & Key APIs:** `MqttClient` (`.connect`, `.connect_tls`, `.connect_with_lwt`, `.offline_with_lwt`, `.is_connected`, `.reconnect`, `.publish`, `.publish_bytes`, `.subscribe`, `.poll`, `.ping`, `.maybe_keepalive`, `.close`), `MqttMessage`.
- **Verify:** `bash libs/arca-mqtt/tests/run_mqtt_e2e.sh`

### 11. `arca-modbus`
Industrial PLC Modbus TCP (MBAP) and Modbus RTU (CRC-16 over RS-485) client. Automatically pulls transitive dependency `arca-serial`.
- **Install (`arca.toml`):**
  ```toml
  [dependencies]
  arca-modbus = { git = "https://github.com/ProjectArca/arca-modbus.git", tag = "main" }
  ```
- **OS Prereqs:** Same OS serial stack as `arca-serial` for RTU; pure TCP sockets for Modbus TCP.
- **Exports & Key APIs:** `ModbusTcp` (`.connect`, `.read_holding`, `.read_holding_u16`, `.read_input_u16`, `.write_coil`, `.write_register`, `.close`), `ModbusRtu` (`.new(port, timeout_ms)`, `.read_holding_u16`, `.close`), plus `arca-modbus/pdu` helpers.
- **Verify:** `bash libs/arca-modbus/tests/run_modbus_e2e.sh`

### 12. `arca-serial`
Cross-platform UART & RS-485 serial port driver (`termios` on macOS/Linux, Win32 `DCB`/`COMMTIMEOUTS` on Windows).
- **Install (`arca.toml`):**
  ```toml
  [dependencies]
  arca-serial = { git = "https://github.com/ProjectArca/arca-serial.git", tag = "main" }
  ```
- **OS Prereqs:** None beyond OS serial APIs (`/dev/tty*` or `COMx`).
- **Exports & Key APIs:** `SerialPort` (`.open(path, baud)`, `.open_config`, `.write_bytes(buf)`, `.write_str(s)`, `.read_bytes(max, timeout_ms)`, `.flush()`, `.close()`).
- **Verify:** `bash libs/arca-serial/tests/run_serial_e2e.sh`

### 13. `arca-hw`
Linux Edge GPIO (`<linux/gpio.h>` v2 character device), I2C (`<linux/i2c-dev.h>`), and SPI (`<linux/spi/spidev.h>`) `ioctl` driver (non-Linux targets compile cleanly and fail explicitly with OS capability error).
- **Install (`arca.toml`):**
  ```toml
  [dependencies]
  arca-hw = { git = "https://github.com/ProjectArca/arca-hw.git", tag = "main" }
  ```
- **OS Prereqs:** Linux kernel headers (`x86_64`/`aarch64`) for live `/dev/gpiochip*`, `/dev/i2c-*`, `/dev/spidev*`.
- **Exports & Key APIs:** `GpioPin` (`.open`, `.write`, `.read`, `.close`), `I2cBus` (`.open`, `.write_bytes`, `.read_bytes`, `.write_read`, `.close`), `SpiBus` (`.open`, `.transfer`, `.close`).
- **Verify:** `bash libs/arca-hw/tests/run_hw_e2e.sh`

### 14. `arca-cbor`
RFC 8949 Compact Binary Object Representation encoder and cursor decoder, interoperable with `ByteBuf` (`std/bytes`) and `arca-mqtt.publish_bytes`.
- **Install (`arca.toml`):**
  ```toml
  [dependencies]
  arca-cbor = { git = "https://github.com/ProjectArca/arca-cbor.git", tag = "main" }
  ```
- **OS Prereqs:** None.
- **Exports & Key APIs:** `CborDoc` (`.new`, `.from_hex`, `.from_bytes`, `.write_int`, `.write_f64`, `.write_bool`, `.write_null`, `.write_text`, `.write_bytes`, `.write_array`, `.write_map`, `.to_hex`, `.to_bytes`, `.rewind`, `.peek_major`, `.read_int`, `.read_f64`, `.read_bool`, `.read_text`, `.read_bytes`, `.read_array_len`, `.read_map_len`, `.free`).
- **Verify:** `bash libs/arca-cbor/tests/run_cbor_e2e.sh`

### 15. `arca-hal` (`--no-std` Bare-Metal MCU)
Pure Arca embedded hardware abstraction traits and zero-float integer sensor drivers (`SHT31`, `BME280`) designed for `--no-std` firmware targets (ARM Cortex-M0+ RP2040, RISC-V 32 ESP32-C3) with static interface monomorphization and **0 `malloc` / 0 `libc`**.
- **Install (`arca.toml`):**
  ```toml
  [dependencies]
  arca-hal = { git = "https://github.com/ProjectArca/arca-hal.git", tag = "main" }
  ```
- **Build for MCU:**
  ```sh
  arca build --no-std --emit-c src/main.arca
  zig cc -ffreestanding -O2 -target thumb-freestanding-eabi -mcpu=cortex_m0plus -c build/output.c
  # or RISC-V 32 (ESP32-C3):
  zig cc -ffreestanding -O2 -target riscv32-freestanding-none -c build/output.c
  ```
- **Exports & Key APIs:**
  - `arca-hal`: interfaces `DigitalOutput`, `DigitalInput`, `I2c`, `Spi`, `Uart`, `Delay`
  - `arca-hal/sensors`: `Sht31Reading`, `sht31_cmd_measure_high`, `sht31_decode`, `bme280_reg_chip_id`, `bme280_verify_chip_id`, `bme280_decode_adc20`
- **Verify:** `bash libs/arca-hal/tests/run_hal_e2e.sh`
