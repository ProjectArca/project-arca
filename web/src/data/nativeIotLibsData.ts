import type { WikiArticle } from './wikiTypes'

const EXT_DOCS = 'https://github.com/ProjectArca/project-arca/blob/main/docs/guides/external-libs.md'

export const NATIVE_IOT_WIKI_ARTICLES: WikiArticle[] = [
  // === 2 Desktop & Native Packages ===
  {
    slug: 'libs/arca-desk',
    title: 'arca-desk',
    group: 'desktop',
    groupLabel: 'Desktop & Native',
    badge: 'External C FFI',
    summary:
      'Cross-platform WebView desktop apps (macOS WKWebView Cocoa, Linux WebKitGTK, Windows WebView2 COM) with JSON.parse-escaped IPC bridge.',
    paragraphs: [
      'Uses OS-conditional [c_sources] compilation automatically (files_macos, files_linux, files_windows). All JS evaluations escape payloads safely via JSON.parse serialization inside desk_ipc.c.',
    ],
    install: {
      label: 'Add to arca.toml',
      snippet: `[dependencies]
arca-desk = { git = "https://github.com/ProjectArca/arca-desk.git", tag = "main" }
# Or monorepo local workspace:
# arca-desk = { path = "../libs/arca-desk" }`,
      prereqs: 'macOS: Cocoa/WebKit frameworks | Linux: WebKitGTK + libdl | Windows: WebView2 + COM libs',
    },
    apiGroups: [
      {
        title: 'Desktop App & IPC Bridge',
        rows: [
          { symbol: 'App & WindowConfig', signature: 'App.new(title, width, height) -> App, .load_html(html), .run(), .destroy()', description: 'Creates OS-native WebView window and enters GUI event loop.' },
          { symbol: 'IpcBridge', signature: 'IpcBridge.register_handler(ch, fn_ptr), IpcBridge.dispatch(ch, payload_json) -> string', description: 'Routes JS UI actions cleanly into compiled Arca handlers.' },
          { symbol: 'DeskWindow', signature: '.set_title(t), .resize(w, h), .navigate(url), .eval_js(js)', description: 'Programmatic runtime window and WebView manipulation.' },
        ],
      },
    ],
    exampleTitle: 'Desktop Window + Safe IPC Bridge',
    exampleCode: `import { App } from "arca-desk"
import { IpcBridge } from "arca-desk/ipc"

fn main() -> i32 {
    let win = App.new("Arca Notes", 960, 640)
    win.load_html("<h1>Arca Desktop v0.2027.01</h1>")
    win.run()
    win.destroy()
    0
}`,
    verifyCmd: 'bash showcases/tests/notes_ipc_test.sh',
    docsUrl: `${EXT_DOCS}#8-arca-desk`,
  },
  {
    slug: 'libs/arca-native',
    title: 'arca-native',
    group: 'desktop',
    groupLabel: 'Desktop & Native',
    badge: 'External C FFI',
    summary:
      'Zero-GC 64-byte aligned FrameArena (O(1) per-frame reset), ARM NEON SIMD cosine similarity, Canvas2D rasterizer, kqueue watcher & Cocoa NativeWindow.',
    paragraphs: [
      'Proven across both OrisVectorDB (SIMD vector similarity search + SQLite persistence) and ForgeADE Prototype (120-frame 60-FPS loop with used_after_reset == 0 bytes cumulative leak).',
    ],
    install: {
      label: 'Add to arca.toml',
      snippet: `[dependencies]
arca-native = { git = "https://github.com/ProjectArca/arca-native.git", tag = "main" }
# Or monorepo local workspace:
# arca-native = { path = "../libs/arca-native" }`,
      prereqs: 'macOS: Cocoa & CoreGraphics | Linux: libm | Windows: user32',
    },
    apiGroups: [
      {
        title: 'SIMD Vectors, FrameArena & 2D Canvas',
        rows: [
          { symbol: 'FrameArena', signature: 'FrameArena.new(cap), .alloc_simd(bytes), .used_bytes(), .peak_bytes(), .reset(), .destroy()', description: '64-byte SIMD-aligned O(1) per-frame arena.' },
          { symbol: 'SIMD Vector Ops', signature: 'VectorBuffer.alloc(dims), simd_dot_ptr(a, b, d), simd_cosine_ptr(a, b, d), simd_parse_csv_ptr(p, d, s)', description: 'Hardware-accelerated NEON/SIMD dot & cosine distance.' },
          { symbol: 'Canvas2D & InputLoop', signature: 'Canvas2D.new(w, h) (.clear, .fill_rect, .draw_text, .scissor) | InputLoop.new(fps) (.poll, .watch)', description: 'Software pixel rasterizer, bitmap glyph renderer & kqueue watcher.' },
        ],
      },
    ],
    exampleTitle: 'Zero-Leak 60-FPS FrameArena + SIMD Scratch Loop',
    exampleCode: `import { FrameArena } from "arca-native/arena"
import { Canvas2D } from "arca-native/canvas"

fn main() -> i32 {
    let arena = FrameArena.new(4096)
    let canvas = Canvas2D.new(320, 200)
    defer arena.destroy()
    defer canvas.destroy()
    canvas.clear(0xFF111318)
    canvas.fill_rect(12, 12, 120, 32, 0xFFC83E2B)
    arena.reset()
    0
}`,
    verifyCmd: 'bash showcases/tests/oris_vector_db_test.sh && bash showcases/tests/forge_ade_test.sh',
    docsUrl: `${EXT_DOCS}#9-arca-native`,
  },

  // === 6 IoT, Edge & Bare-Metal (--no-std) Packages ===
  {
    slug: 'libs/arca-mqtt',
    title: 'arca-mqtt',
    group: 'iot',
    groupLabel: 'IoT & Bare-Metal',
    badge: 'External C FFI',
    summary:
      'MQTT v3.1.1 / v5.0 client with TLS (dlopen libssl), Last Will & Testament, QoS 0/1 PUBACK, keepalive ping, offline queueing & raw binary publish_bytes.',
    paragraphs: [
      'Designed specifically for industrial edge gateways such as ArcaEdge: instantiate disconnected via offline_with_lwt when broker connectivity starts down, buffer telemetry into SQLite WAL, and reconnect + flush raw RFC 8949 CBOR payloads cleanly.',
    ],
    install: {
      label: 'Add to arca.toml',
      snippet: `[dependencies]
arca-mqtt = { git = "https://github.com/ProjectArca/arca-mqtt.git", tag = "main" }
# Or monorepo local workspace:
# arca-mqtt = { path = "../libs/arca-mqtt" }`,
      prereqs: 'Optional libssl (dlopen) only for TLS connect_tls',
    },
    apiGroups: [
      {
        title: 'MqttClient & Binary Packets',
        rows: [
          { symbol: 'Connect / Reconnect', signature: '.connect(h, p, id), .connect_tls(...), .connect_with_lwt(...), .offline_with_lwt(...), .is_connected(), .reconnect()', description: 'Plain/TLS connections and store-and-forward offline state.' },
          { symbol: 'Publish & Subscribe', signature: '.publish(t, payload, qos, ret), .publish_bytes(t, ByteBuf, qos, ret), .subscribe(t, qos), .poll(ms) -> MqttMessage', description: 'Text & binary CBOR QoS 0/1 packet exchange.' },
          { symbol: 'Keepalive', signature: '.ping(), .maybe_keepalive(), .close()', description: 'PINGREQ/PINGRESP liveness checks.' },
        ],
      },
    ],
    exampleTitle: 'Publish Binary CBOR Payload via MQTT QoS 1',
    exampleCode: `import { MqttClient } from "arca-mqtt"
import { ByteBuf } from "std/bytes"

fn main() -> i32 ! string {
    let cli = MqttClient.connect("127.0.0.1", 1883, "arca-edge")?
    defer cli.close()
    let buf = ByteBuf.from_hex("a16474656d70190108")?
    defer buf.free()
    cli.publish_bytes("telemetry/cbor", buf, 1, false)?
    0
}`,
    verifyCmd: 'bash libs/arca-mqtt/tests/run_mqtt_e2e.sh',
    docsUrl: `${EXT_DOCS}#10-arca-mqtt`,
  },
  {
    slug: 'libs/arca-modbus',
    title: 'arca-modbus',
    group: 'iot',
    groupLabel: 'IoT & Bare-Metal',
    badge: 'External C FFI',
    summary:
      'Industrial PLC Modbus TCP (MBAP header) and Modbus RTU (CRC-16 over RS-485 serial); automatically resolves transitive arca-serial dependency.',
    paragraphs: [
      'Typed register reads (holding/input), coil/register writes, and strict Modbus exception frame decoding (e.g. 0x83 error codes mapped cleanly to T ! string).',
    ],
    install: {
      label: 'Add to arca.toml (Auto-Pulls arca-serial)',
      snippet: `[dependencies]
arca-modbus = { git = "https://github.com/ProjectArca/arca-modbus.git", tag = "main" }
# Or monorepo local workspace:
# arca-modbus = { path = "../libs/arca-modbus" }`,
      prereqs: 'None for Modbus TCP; OS serial permissions for RTU',
    },
    apiGroups: [
      {
        title: 'ModbusTcp & ModbusRtu',
        rows: [
          { symbol: 'ModbusTcp', signature: 'ModbusTcp.connect(host, port), .read_holding_u16(uid, addr), .read_input_u16, .write_coil(uid, addr, on), .write_register, .close', description: 'Industrial TCP MBAP client.' },
          { symbol: 'ModbusRtu', signature: 'ModbusRtu.new(SerialPort, timeout_ms), .read_holding_u16(uid, addr), .verify_rtu_crc, .close', description: 'RS-485 serial RTU framing with CRC-16.' },
          { symbol: 'PDU Helpers (arca-modbus/pdu)', signature: 'calc_rtu_crc16, encode_rtu_adu, encode_mbap_adu, decode_read_regs_pdu', description: 'Pure-Arca PDU builders & decoders.' },
        ],
      },
    ],
    exampleTitle: 'Poll Holding Register & Trigger PLC Coil',
    exampleCode: `import { ModbusTcp } from "arca-modbus"

fn main() -> i32 ! string {
    let plc = ModbusTcp.connect("127.0.0.1", 1502)?
    defer plc.close()
    let temp_x10 = plc.read_holding_u16(1, 0)?
    if temp_x10 > 300 {
        plc.write_coil(1, 0, true)?
    }
    0
}`,
    verifyCmd: 'bash libs/arca-modbus/tests/run_modbus_e2e.sh',
    docsUrl: `${EXT_DOCS}#11-arca-modbus`,
  },
  {
    slug: 'libs/arca-serial',
    title: 'arca-serial',
    group: 'iot',
    groupLabel: 'IoT & Bare-Metal',
    badge: 'External C FFI',
    summary:
      'Cross-platform UART & RS-485 serial port driver backed by POSIX termios (macOS/Linux) and Win32 DCB/COMMTIMEOUTS (Windows).',
    paragraphs: ['Automatically compiles serial_posix.c on macOS/Linux and serial_win.c on Windows via OS-conditional [c_sources].'],
    install: {
      label: 'Add to arca.toml',
      snippet: `[dependencies]
arca-serial = { git = "https://github.com/ProjectArca/arca-serial.git", tag = "main" }
# Or monorepo local workspace:
# arca-serial = { path = "../libs/arca-serial" }`,
      prereqs: 'OS UART device path (e.g. /dev/ttyUSB0, /dev/tty.usbserial, COM3)',
    },
    apiGroups: [
      {
        title: 'SerialPort',
        rows: [
          { symbol: 'open / open_config', signature: 'SerialPort.open(path, baud) -> SerialPort ! string | .open_config(...)', description: 'Opens UART port with 8N1 or custom framing & timeouts.' },
          { symbol: 'write / read / flush / close', signature: '.write_bytes(ByteBuf), .write_str(s), .read_bytes(max, ms) -> ByteBuf ! string, .flush(), .close()', description: 'Timed binary/text UART I/O.' },
        ],
      },
    ],
    exampleTitle: 'Timed Serial Frame Exchange',
    exampleCode: `import { SerialPort } from "arca-serial"

fn main() -> i32 ! string {
    let sp = SerialPort.open("/dev/ttyUSB0", 115200)?
    defer sp.close()
    sp.write_str("PING\\n")?
    let rx = sp.read_bytes(64, 500)?
    defer rx.free()
    println(rx.to_str())
    0
}`,
    verifyCmd: 'bash libs/arca-serial/tests/run_serial_e2e.sh',
    docsUrl: `${EXT_DOCS}#12-arca-serial`,
  },
  {
    slug: 'libs/arca-hw',
    title: 'arca-hw',
    group: 'iot',
    groupLabel: 'IoT & Bare-Metal',
    badge: 'External C FFI',
    summary:
      'Linux Edge character-device ioctl driver for GPIO (<linux/gpio.h> v2), I2C (<linux/i2c-dev.h>), and SPI (<linux/spi/spidev.h>).',
    paragraphs: [
      'Cross-compiles cleanly to x86_64-linux-gnu and aarch64-linux-gnu via zig cc with zero warnings. Non-Linux hosts build safely via hw_unsupported.c stubs returning clear OS errors.',
    ],
    install: {
      label: 'Add to arca.toml',
      snippet: `[dependencies]
arca-hw = { git = "https://github.com/ProjectArca/arca-hw.git", tag = "main" }
# Or monorepo local workspace:
# arca-hw = { path = "../libs/arca-hw" }`,
      prereqs: 'Linux kernel headers & /dev/{gpiochip*,i2c-*,spidev*} at runtime on Raspberry Pi / Linux Edge SBCs',
    },
    apiGroups: [
      {
        title: 'GpioPin, I2cBus & SpiBus',
        rows: [
          { symbol: 'GpioPin', signature: 'GpioPin.open(chip, offset, out), .write(high: bool), .read() -> bool ! string, .close()', description: 'Linux GPIO v2 line request ioctl wrapper.' },
          { symbol: 'I2cBus', signature: 'I2cBus.open(dev, addr), .write_bytes(buf), .read_bytes(n), .write_read(wr, n), .close()', description: 'Linux i2c-dev I2C_RDWR / slave read-write.' },
          { symbol: 'SpiBus', signature: 'SpiBus.open(dev, mode, speed_hz), .transfer(tx: ByteBuf) -> ByteBuf ! string, .close()', description: 'Full-duplex SPI_IOC_MESSAGE transfer.' },
        ],
      },
    ],
    exampleTitle: 'Read Linux I2C Sensor & Toggle GPIO LED',
    exampleCode: `import { GpioPin, I2cBus } from "arca-hw"
import { ByteBuf } from "std/bytes"

fn main() -> i32 ! string {
    let led = GpioPin.open("/dev/gpiochip0", 17, true)?
    defer led.close()
    led.write(true)?
    let bus = I2cBus.open("/dev/i2c-1", 0x76)?
    defer bus.close()
    let data = bus.read_bytes(2)?
    data.free()
    0
}`,
    verifyCmd: 'bash libs/arca-hw/tests/run_hw_e2e.sh',
    docsUrl: `${EXT_DOCS}#13-arca-hw`,
  },
  {
    slug: 'libs/arca-cbor',
    title: 'arca-cbor',
    group: 'iot',
    groupLabel: 'IoT & Bare-Metal',
    badge: 'External C FFI',
    summary:
      'Compact Binary Object Representation (RFC 8949) encoder and cursor decoder compatible with std/bytes ByteBuf and arca-mqtt.publish_bytes.',
    paragraphs: ['Encodes compact binary IoT maps, arrays, integers, floats, text, and raw byte strings without bloated JSON parsing overhead on constrained networks.'],
    install: {
      label: 'Add to arca.toml',
      snippet: `[dependencies]
arca-cbor = { git = "https://github.com/ProjectArca/arca-cbor.git", tag = "main" }
# Or monorepo local workspace:
# arca-cbor = { path = "../libs/arca-cbor" }`,
      prereqs: 'None',
    },
    apiGroups: [
      {
        title: 'CborDoc Codec',
        rows: [
          { symbol: 'Constructors', signature: 'CborDoc.new() | .from_hex(hx) -> CborDoc ! string | .from_bytes(ByteBuf)', description: 'Creates encoder doc or parses CBOR bytes.' },
          { symbol: 'Encoders', signature: '.write_int, .write_f64, .write_bool, .write_null, .write_text, .write_bytes, .write_array, .write_map', description: 'Streams typed RFC 8949 major-type items.' },
          { symbol: 'Decoders & Output', signature: '.to_hex(), .to_bytes(), .rewind(), .peek_major(), .read_int, .read_text, .read_map_len, .free()', description: 'Rewindable typed cursor decoding & cleanup.' },
        ],
      },
    ],
    exampleTitle: 'Encode & Decode RFC 8949 Telemetry Map',
    exampleCode: `import { CborDoc } from "arca-cbor"

fn main() -> i32 ! string {
    let doc = CborDoc.new()
    defer doc.free()
    doc.write_map(2)
    doc.write_text("temp_x10"); doc.write_int(264)
    doc.write_text("ok"); doc.write_bool(true)
    doc.rewind()
    let entries = doc.read_map_len()?
    println(\`cbor_entries=\${entries} hex=\${doc.to_hex()}\`)
    0
}`,
    verifyCmd: 'bash libs/arca-cbor/tests/run_cbor_e2e.sh',
    docsUrl: `${EXT_DOCS}#14-arca-cbor`,
  },
  {
    slug: 'libs/arca-hal',
    title: 'arca-hal',
    group: 'iot',
    groupLabel: 'IoT & Bare-Metal',
    badge: '--no-std HAL',
    summary:
      'Bare-metal --no-std embedded-hal interfaces and zero-float integer SHT31 / BME280 sensor drivers compiling cleanly to ARM Cortex-M0+ & RISC-V 32.',
    paragraphs: [
      'Uses static interface monomorphization (DigitalOutput, DigitalInput, I2c, Spi, Uart, Delay) so embedded binaries contain 0 malloc, 0 free, and 0 libc dependencies.',
    ],
    install: {
      label: 'Add to arca.toml & Compile with --no-std',
      snippet: `[dependencies]
arca-hal = { git = "https://github.com/ProjectArca/arca-hal.git", tag = "main" }
# Or monorepo local workspace:
# arca-hal = { path = "../libs/arca-hal" }`,
      prereqs: 'zig cc (-ffreestanding) for Cortex-M0+ (thumb-freestanding-eabi) or RISC-V (riscv32-freestanding-none)',
      note: 'Compile with: arca build --no-std --emit-c src/main.arca',
    },
    apiGroups: [
      {
        title: 'HAL Traits & Sensor Drivers',
        rows: [
          { symbol: 'Digital & Serial Traits', signature: 'interface DigitalOutput (.set_high, .set_low) | DigitalInput (.is_high) | Uart | Spi | Delay', description: 'Static-dispatch HAL interfaces.' },
          { symbol: 'I2c Trait', signature: '.write_reg(addr, reg, val), .read_reg(addr, reg), .read_u16_be(addr, reg) -> i32', description: 'Zero-allocation register I/O contract.' },
          { symbol: 'SHT31 & BME280 Drivers', signature: 'sht31_cmd_measure_high(), sht31_decode(raw_t, raw_rh) -> Sht31Reading | bme280_decode_adc20', description: 'Deterministic fixed-point integer temperature & humidity math.' },
        ],
      },
    ],
    exampleTitle: 'Bare-Metal GPIO Blink + SHT31 Driver (--no-std)',
    exampleCode: `import { Delay, DigitalOutput, I2c } from "arca-hal"
import { sht31_cmd_measure_high, sht31_decode } from "arca-hal/sensors"

struct LedPin implements DigitalOutput { pin: i32 }
extend LedPin {
    fn set_high(self) -> i32 { self.pin + 100 }
    fn set_low(self) -> i32 { self.pin }
}

fn read_sensor(raw_t: i64, raw_rh: i64) -> i64 {
    let reading = sht31_decode(raw_t, raw_rh)
    if reading.ok { reading.temp_mc } else { -1 }
}`,
    verifyCmd: 'bash libs/arca-hal/tests/run_hal_e2e.sh',
    docsUrl: `${EXT_DOCS}#15-arca-hal---no-std-bare-metal-mcu`,
  },
]
