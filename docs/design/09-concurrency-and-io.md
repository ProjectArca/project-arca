# 09 — Concurrency, Networking & IoT I/O Model

- **Status:** `Mixed — SO_REUSEPORT Multi-Core HTTP, OS Thread spawn, & IoT Drivers Implemented (v0.2026.13); N:M Work-Stealing User-Space Scheduler Planned / RFC`
- **Version:** `0.2026.13`
- **Related Crates & Libs:** `arca-air`, `arca/library/{std/net.arca,runtime/arca_system.c}`, `libs/arca-web`, `libs/arca-mqtt`, `libs/arca-modbus`, `libs/arca-serial`, `libs/arca-hw`, `libs/arca-hal`

---

## Overview & Motivation

Beban kerja target Arca terbagi menjadi dua domain berkebutuhan berbeda:
1. **Backend Web & Layanan TCP Throughput Tinggi:** Membutuhkan pemanfaatan banyak core CPU secara paralel tanpa contention gembok global, namun tetap bebas dari overhead *green-thread stack resizing* saat melayani ratusan ribu koneksi keep-alive.
2. **IoT Edge Gateway & Bare-Metal MCU:** Membutuhkan I/O biner presisi (Modbus, MQTT, Serial UART, Linux `gpiochip`/`i2c`/`spidev`), kemampuan *timed non-blocking polling* (menggabungkan sensor poll + store-and-forward + HTTP server), serta operasi tanpa scheduler sama sekali pada `--no-std`.

---

## Design & Semantics

### 1. Multi-Core Event-Driven Networking (`SO_REUSEPORT` — Implemented)
Di [`libs/arca-web/csrc/http_multicore.c`](../../libs/arca-web/csrc/http_multicore.c):
```text
             [Kernel TCP Listen Queue (SO_REUSEPORT)]
            /                   |                    \
           v                    v                     v
   [Worker Thread 0]    [Worker Thread 1] ... [Worker Thread N-1]
   kqueue / epoll       kqueue / epoll        kqueue / epoll
   TLS Per-Req Arena    TLS Per-Req Arena     TLS Per-Req Arena
   Radix Router fn      Radix Router fn       Radix Router fn
```
- Setiap thread worker membuka listener socket `SO_REUSEPORT` + `O_NONBLOCK` + `TCP_NODELAY` dan event loop non-blocking sendiri lewat abstraksi portabel [`web_poll.h`](../../libs/arca-web/csrc/web_poll.h): `kqueue` pada macOS/BSD dan `epoll` (`epoll_create1` / `EPOLLRDHUP`) pada Linux (`ARCA_WEB_WORKERS`, default `min(ncpu, 8)`).
- **Zero Lock Contention:** Kernel membagi koneksi masuk antar-worker secara langsung; setiap thread punya `arca_request_arena` TLS dan buffer baca `_Thread_local` sendiri.
- **Lazy Scale-Up (`served_first`):** Worker tambahan baru dibuat setelah worker utama melayani respons pertama agar *cold start* biner tetap ultra-cepat (`6.96 ms`).
- **Timed Polling (`App.next_timeout(timeout_ms)`):** Untuk aplikasi gateway single-loop seperti `arca-edge`, `arca_web_next_request_timeout` memblokir di `kevent` maksimal `timeout_ms` lalu mengembalikan kontrol agar loop aplikasi bisa melakukan polling sensor Modbus & flush SQLite WAL -> MQTT secara deterministik.

### 2. Concurrency Primitif (`spawn`) — Status Jujur
- Keyword `spawn { ... }` diturunkan oleh `AirBuilder::lower_spawn` (`arca/crates/arca-air/src/builder/control.rs`) menjadi wrapper `__arca_spawn_wrapper_<id>` dan dijalankan lewat `pthread_create` (`arca_system.c:247` / `arca_collections.c:273`).
- Scheduler N:M *user-space work-stealing* penuh (`std/async` / task coroutine) berstatus **Planned / RFC** untuk iterasi pasca-`v0.2026.13` bila beban kerja membutuhkan ratusan ribu task ter-suspend non-`kqueue` di luar server HTTP.

### 3. Arsitektur I/O IoT & Embedded (`Batch B` + `arca-edge`)
- **Binary Wire Framing (`std/bytes`):** `ByteBuf` (Big/Little Endian u16/u32/f32/f64, hex codec), `crc16_modbus`, dan `crc32`.
- **Protokol Industri & Cloud:**
  - `arca-modbus`: Modbus TCP (MBAP) & RTU (over `arca-serial`).
  - `arca-mqtt`: MQTT v3.1.1 / v5.0 + TLS `dlopen`, LWT, QoS 1 (`PUBACK`), `offline_with_lwt`, dan `publish_bytes` biner aman-NUL.
  - `arca-cbor`: Codec RFC 8949 terkompak.
  - `arca-serial` & `arca-hw`: UART POSIX `termios` / Win32 `DCB` serta Linux `ioctl` (`/dev/gpiochip*`, `/dev/i2c-*`, `/dev/spidev*`).
  - `arca-hal`: 6 trait hardware `--no-std` (`DigitalOutput`, `DigitalInput`, `I2c`, `Spi`, `Uart`, `Delay`) tanpa OS thread/heap.

---

## Trade-offs & Rejected Alternatives

- **Mengapa Share-Nothing Multi-Core `SO_REUSEPORT` Event Loop untuk HTTP dibanding Goroutine-Per-Connection?**
  - *Trade-off:* Handler `arca-web` berjalan sinkron cepat per event worker dan tidak boleh melakukan blocking panjang pada thread HTTP utama tanpa worker terpisah atau `next_timeout`. Sebagai imbalan, overhead per koneksi jauh lebih kecil (Idle RSS `1.9 MB`, `90.8k RPS @c10`), tanpa *scheduler preemption overhead*.
- **Mengapa memisahkan `App.serve()` (multi-core penuh) vs `App.next_timeout(ms)`?**
  - *Trade-off:* Memberi API throughput maksimal untuk microservice murni (`serve()`) sekaligus deterministik single-thread cooperative scheduling untuk Edge IoT (`arca-edge`).

---

## Implementation Notes & References
- `arca-web` multi-core & kqueue timeout: `libs/arca-web/csrc/{http_server,http_multicore}.c`
- `spawn` AIR lowering & pthread runtime: `arca/crates/arca-air/src/builder/control.rs`, `arca/library/runtime/arca_system.c`
- Gateway `arca-edge` (timed `kqueue` + SQLite WAL + Modbus + MQTT + CBOR): `showcases/examples/arca-edge/src/`
- Driver HAL & Linux ioctl: `libs/arca-hal/src/`, `libs/arca-hw/csrc/hw_linux.c`, `libs/arca-serial/csrc/`
