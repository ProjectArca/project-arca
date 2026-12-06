# CR-2027.02-01 (Batch B) — IoT & Embedded Ecosystem Libraries

Status: **DONE & VERIFIED**

## Scope Completed
- `CR-05` (`IOT-BYTES`):
  - `arca/library/std/bytes.arca` + `arca/library/runtime/arca_bytes.c`: `ByteBuf` (BE/LE 8/16/32-bit, IEEE-754 `f32`/`f64`, slice, hex codec), `crc16_modbus` (`0x4B37`), dan `crc32` (`0xCBF43926`) — `./arca/tests/run_std.sh` **5 of 5 passed**.
  - `libs/arca-cbor/`: RFC 8949 encoder & decoder (`csrc/cbor_shim.c`, `src/lib.arca`) — `./libs/arca-cbor/tests/run_cbor_e2e.sh` **PASS** (`12 checks, 0 failed`, `0 extern fn`).
- `CR-06` (`IOT-MQTT`):
  - `libs/arca-mqtt/`: MQTT v3.1.1/v5.0 client (`csrc/mqtt_net.c` + TLS via `dlopen libssl`, `src/packet.arca`, `src/lib.arca`, LWT, QoS 0/1 `PUBACK`, `PINGREQ`/`PINGRESP`, `reconnect()`) — `./libs/arca-mqtt/tests/run_mqtt_e2e.sh` **PASS** melawan TCP broker lokal (`11 checks, 0 failed`, `0 extern fn`).
- `CR-07` (`IOT-SERIAL`):
  - `libs/arca-serial/`: OS-conditional UART drivers (`csrc/serial_posix.c` POSIX `termios` + `csrc/serial_win.c` Win32 `CreateFileA`/`DCB`/`COMMTIMEOUTS` verified via `zig cc -target x86_64-windows-gnu`) — `./libs/arca-serial/tests/run_serial_e2e.sh` **PASS** via POSIX `pty.openpty()` loopback (`5 checks, 0 failed`, `0 extern fn`).
- `CR-08` (`IOT-HW` & `IOT-MODBUS`):
  - `libs/arca-hw/`: Linux `<linux/gpio.h>` v2, `<linux/i2c-dev.h>`, `<linux/spi/spidev.h>` `ioctl` (`csrc/hw_linux.c` cross-compiled cleanly `-Wall -Wextra -Werror` via `zig cc` untuk `x86_64-linux-gnu` dan `aarch64-linux-gnu`) — `./libs/arca-hw/tests/run_hw_e2e.sh` **PASS** (`4 checks, 0 failed`).
  - `libs/arca-modbus/`: Modbus TCP (`MBAP`) & Modbus RTU (`crc16_modbus` KAT `010300000002c40b`, exception `0x83`) — `./libs/arca-modbus/tests/run_modbus_e2e.sh` **PASS** (`5 checks, 0 failed`, `0 extern fn`).
- `CR-09` (`IOT-HAL`):
  - `libs/arca-hal/`: 6 trait `--no-std` (`DigitalOutput`, `DigitalInput`, `I2c`, `Spi`, `Uart`, `Delay`) + portable SHT31 & BME280 integer drivers (`src/sensors.arca`) — `arca build --no-std --emit-c` (`0 malloc`, `0 extern fn`) + `zig cc -ffreestanding -O2` — `./libs/arca-hal/tests/run_hal_e2e.sh` **PASS**.

## Verification & Repositories
- Seluruh suite `./scripts/check_arch.sh`, `./scripts/check_sec.sh`, `./showcases/tests/run_all.sh`, dan seluruh 12 E2E test `libs/*` PASS 100%.
- Repositori baru di-push ke `ProjectArca/{arca-cbor,arca-mqtt,arca-serial,arca-hw,arca-modbus,arca-hal}`.
